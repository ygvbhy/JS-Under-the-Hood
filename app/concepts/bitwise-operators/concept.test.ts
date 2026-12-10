import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as bigintConcept } from '../bigint/meta'
import { concept as operatorPrecedenceConcept } from '../operator-precedence/meta'
import { concept as typeCoercionConcept } from '../type-coercion/meta'
import { concept } from './meta'
import { bitRows, resultRows, summaryRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 명세의 ToInt32·ToUint32를 옮긴 함수(탐침용). 비교 대상 v는 ToNumber를 먼저 거친다.
const TWO32 = 2 ** 32
function toUint32(v: unknown): number {
  const n = Number(v)
  if (Number.isNaN(n) || n === 0 || n === Infinity || n === -Infinity) return 0
  const i = Math.trunc(n)
  return ((i % TWO32) + TWO32) % TWO32
}
function toInt32(v: unknown): number {
  const u = toUint32(v)
  return u >= 2 ** 31 ? u - TWO32 : u
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'truncate',
      'wrap',
      'convert',
      'bits',
      'shift',
      'precedence',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('제목 그대로의 코드: 3.7 | 0은 3이고 2 ** 32 | 0은 0이다', () => {
    const code = 'console.log(3.7 | 0, 2 ** 32 | 0);'
    expect(runExample(code)).toEqual(['3 0'])
    expect(runExample(STRICT + code)).toEqual(['3 0'])
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// 모델의 도우미(코드 앞에 붙인다)
const HELP = {
  sat: 'function sat(x) { x = Math.trunc(Number(x)); if (x !== x) return 0; return Math.max(-2147483648, Math.min(2147483647, x)); }\n',
  and: 'function and(a, b) { return (a < 0 || b < 0 ? -1 : 1) * (Math.abs(a) & Math.abs(b)); }\n',
  shl: 'function shl(a, b) { return b >= 32 ? 0 : a << b; }\n',
}

// [원문, 바꿀 문자열, 원문이 나오는 횟수, 바뀌는 자리 수(생략하면 횟수와 같다)]
type Sub = [string, string, number, number?]
type Model = {
  id: string
  output: string[]
  subs: Sub[]
  count: number
  help?: string
}

const substitute = (n: number, m: Model) => {
  let code = src(n)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return (m.help ?? '') + code
}

const W1 = 'console.log((2 ** 31 - 1) | 0, 2 ** 31 | 0);'
const W2 = 'console.log(2 ** 32 | 0, (2 ** 32 + 5) | 0, (-(2 ** 31) - 1) | 0);'
const W3 = 'console.log(1e10 | 0, 2 ** 53 | 0);'

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다(치환 횟수는 count와 같아야 한다).
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: '1A',
      count: 4,
      output: lines('3 -4 / 3 -4 / -4 -3'),
      // -3.7을 먼저 바꿔야 3.7 | 0이 -3.7 | 0의 일부와 겹치지 않는다.
      subs: [
        ['-3.7 | 0', 'Math.floor(-3.7)', 1],
        ['3.7 | 0', 'Math.floor(3.7)', 1],
        ['~~-3.7', 'Math.floor(-3.7)', 1],
        ['~~3.7', 'Math.floor(3.7)', 1],
      ],
    },
    {
      id: '1B',
      count: 2,
      output: lines('3 -3 / 3.7 -3.7 / -4 -3'),
      subs: [['~~', '+', 2]],
    },
  ],
  2: [
    {
      id: '2A',
      count: 7,
      output: lines(
        '2147483647 2147483648 / 4294967296 4294967301 -2147483649 / 10000000000 9007199254740992',
      ),
      subs: [
        [W1, 'console.log(Math.trunc(2 ** 31 - 1), Math.trunc(2 ** 31));', 1, 2],
        [
          W2,
          'console.log(Math.trunc(2 ** 32), Math.trunc(2 ** 32 + 5), Math.trunc(-(2 ** 31) - 1));',
          1,
          3,
        ],
        [W3, 'console.log(Math.trunc(1e10), Math.trunc(2 ** 53));', 1, 2],
      ],
    },
    {
      id: '2B',
      count: 7,
      help: HELP.sat,
      output: lines(
        '2147483647 2147483647 / 2147483647 2147483647 -2147483648 / 2147483647 2147483647',
      ),
      subs: [
        [W1, 'console.log(sat(2 ** 31 - 1), sat(2 ** 31));', 1, 2],
        [W2, 'console.log(sat(2 ** 32), sat(2 ** 32 + 5), sat(-(2 ** 31) - 1));', 1, 3],
        [W3, 'console.log(sat(1e10), sat(2 ** 53));', 1, 2],
      ],
    },
  ],
  3: [
    {
      id: '3A',
      count: 2,
      help: HELP.sat,
      output: lines('0 2147483647 -2147483648 / 0 0 1 / 12 0 16 7'),
      subs: [
        ['-Infinity | 0', 'sat(-Infinity)', 1],
        ['Infinity | 0', 'sat(Infinity)', 1],
      ],
    },
    {
      id: '3B',
      count: 4,
      output: lines('0 0 0 / 0 0 1 / 12 12 16 7'),
      subs: [
        ["'12' | 0", "(parseInt('12') | 0)", 1],
        ["'12px' | 0", "(parseInt('12px') | 0)", 1],
        ["'0x10' | 0", "(parseInt('0x10') | 0)", 1],
        ["' 7 ' | 0", "(parseInt(' 7 ') | 0)", 1],
      ],
    },
  ],
  4: [
    {
      id: '4A',
      count: 3,
      output: lines('1 7 6 / -5 6 1 / 255 2'),
      subs: [
        ['~5', '-(5)', 1],
        ['~-6', '-(-6)', 1],
        ['~-1', '-(-1)', 1],
      ],
    },
    {
      id: '4B',
      count: 2,
      help: HELP.and,
      output: lines('1 7 6 / -6 5 0 / -1 -6'),
      subs: [
        ['-1 & 255', 'and(-1, 255)', 1],
        ['-6 & 7', 'and(-6, 7)', 1],
      ],
    },
  ],
  5: [
    {
      id: '5A',
      count: 5,
      output: lines('1073741824 2147483648 4294967296 8589934592 / -4 -3 15 / -1 4294967295 0.5'),
      subs: [
        ['1 << 30', '2 ** (30)', 1],
        ['1 << 31', '2 ** (31)', 1],
        ['1 << 32', '2 ** (32)', 1],
        ['1 << 33', '2 ** (33)', 1],
        ['1 << -1', '2 ** (-1)', 1],
      ],
    },
    {
      id: '5B',
      count: 5,
      help: HELP.shl,
      output: lines('1073741824 -2147483648 0 0 / -4 -3 15 / -1 4294967295 -2147483648'),
      subs: [
        ['1 << 30', 'shl(1, 30)', 1],
        ['1 << 31', 'shl(1, 31)', 1],
        ['1 << 32', 'shl(1, 32)', 1],
        ['1 << 33', 'shl(1, 33)', 1],
        ['1 << -1', 'shl(1, -1)', 1],
      ],
    },
    {
      id: '5C',
      count: 3,
      output: lines('1073741824 -2147483648 1 2 / -4 -2 15 / -1 4294967295 -2147483648'),
      subs: [
        ['-8 >> 1', 'Math.trunc(-8 / 2 ** 1)', 1],
        ['-5 >> 1', 'Math.trunc(-5 / 2 ** 1)', 1],
        ['-1 >> 0', 'Math.trunc(-1 / 2 ** 0)', 1],
      ],
    },
  ],
  6: [
    {
      id: '6A',
      count: 1,
      output: lines('true true / 6 1 / true 3 1'),
      subs: [['n & 1 === 0', '(n & 1) === 0', 1]],
    },
    {
      id: '6B',
      count: 1,
      output: lines('0 true / 5 1 / true 3 1'),
      subs: [['1 + 2 << 1', '1 + (2 << 1)', 1]],
    },
    {
      id: '6C',
      count: 3,
      output: lines('0 true / 6 0 / true 2 0'),
      subs: [
        ['1 | 4 & 2', '(1 | 4) & 2', 1],
        ['1 ^ 3 & 2', '(1 ^ 3) & 2', 1],
        ['1 | 1 ^ 1', '(1 | 1) ^ 1', 1],
      ],
    },
    {
      id: '6D',
      count: 1,
      output: lines('0 true / 6 1 / 1 3 1'),
      subs: [['1 << 2 === 4', '1 << (2 === 4)', 1]],
    },
  ],
}

const matrixOf = (n: number, m: Model) =>
  expectedOf(n)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')

describe('오답 모델', () => {
  it('모델이 정확히 15개이고 치환 횟수가 정한 값이다', () => {
    const all = NUMBERS.flatMap((n) => MODELS[n])
    expect(all.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '3A',
      '3B',
      '4A',
      '4B',
      '5A',
      '5B',
      '5C',
      '6A',
      '6B',
      '6C',
      '6D',
    ])
    expect(all.map((m) => m.count)).toEqual([4, 2, 7, 7, 2, 4, 3, 2, 5, 5, 3, 1, 1, 3, 1])
    for (const m of all) {
      const sites = m.subs.reduce((sum, [, , occurrences, s]) => sum + (s ?? occurrences), 0)
      expect(sites, m.id).toBe(m.count)
    }
  })

  it.each(NUMBERS)('예제 %i: 치환한 코드가 모델 출력을 내고 정답과 다른 줄이 있다', (n) => {
    for (const m of MODELS[n]) {
      const code = substitute(n, m)
      for (const prefix of ['', STRICT]) {
        expect(runExample(prefix + code), m.id).toEqual(m.output)
      }
      expect(matrixOf(n, m), m.id).toContain('×')
    }
  })

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    for (const m of MODELS[n]) {
      expect(section, m.id).toContain(`모델 ${m.id}(`)
      expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
      expect(section, m.id).toContain(`(${matrixOf(n, m)})`)
    }
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

// 퀴즈 오답에 쓰인 모델(6B는 결과와 이유에서만 다룬다)
const quizModels = (n: number) => MODELS[n].filter((m) => m.id !== '6B')
const modelOutput = (n: number, id: string) =>
  MODELS[n].find((m) => m.id === id)!.output.join(' / ')

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·2·1·2·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 2, 0])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = quizModels(n).length + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    expect(new Set(quizModels(n).map((m) => m.output.join(' / ')))).toEqual(new Set(wrong))
  })

  it('선택지의 순서가 정한 대로이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o(1, '1A'), answerText(1), o(1, '1B')])
    expect(quizzes[1].choices).toEqual([answerText(2), o(2, '2A'), o(2, '2B')])
    expect(quizzes[2].choices).toEqual([o(3, '3A'), o(3, '3B'), answerText(3)])
    expect(quizzes[3].choices).toEqual([o(4, '4A'), answerText(4), o(4, '4B')])
    expect(quizzes[4].choices).toEqual([o(5, '5A'), o(5, '5B'), answerText(5), o(5, '5C')])
    expect(quizzes[5].choices).toEqual([answerText(6), o(6, '6A'), o(6, '6C'), o(6, '6D')])
  })

  it('explanation 속성에는 큰따옴표가 없고 퀴즈에 든 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const m of quizModels(x.example)) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 6개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { bitRows, resultRows, summaryRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      // 본문 예제 제목과 같은 문구이다
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
    })
  })
})

describe('비트열 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 14개이다', () => {
    expect(mdx).toContain('{bitRows.map((row) => (')
    expect(bitRows).toHaveLength(14)
  })

  it.each(bitRows.map((r) => [r.expr, r] as const))(
    '%s: 식을 실행한 값이 value이고 비트열이 (v >>> 0).toString(2)를 32자리로 채운 것이다',
    (_expr, row) => {
      const v = runInNewContext(row.expr) as number
      expect(String(v)).toBe(row.value)
      const bits = (v >>> 0).toString(2).padStart(32, '0').match(/.{8}/g)!.join(' ')
      expect(row.bits).toBe(bits)
    },
  )

  it('note는 마지막 행에만 있다', () => {
    bitRows.forEach((r, i) => {
      if (i === bitRows.length - 1) expect(r.note).toBe('부호 없는 비트열로 읽음')
      else expect(r.note, r.expr).toBeUndefined()
    })
  })
})

describe('정리표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 5개이며 연산자 칸이 정한 순서이다', () => {
    expect(mdx).toContain('{summaryRows.map((row) => (')
    expect(summaryRows.map((r) => r.op)).toEqual(['&, |, ^', '~', '<<', '>>', '>>>'])
  })
})

describe('표 데이터', () => {
  it('세 표의 칸에 백틱이 없다', () => {
    for (const r of resultRows) expect(r.example + r.output).not.toContain('`')
    for (const r of bitRows) expect(r.expr + r.bits + r.value + (r.note ?? '')).not.toContain('`')
    for (const r of summaryRows) expect(r.op + r.convert + r.result).not.toContain('`')
  })
})

// --- 확인용 탐침 ---------------------------------------------------------------------------------------

describe('본문의 확인용 코드(탐침)', () => {
  const VALUES: unknown[] = [
    0,
    3.7,
    -3.7,
    2 ** 31,
    2 ** 31 - 1,
    -(2 ** 31) - 1,
    2 ** 32 + 5,
    1e10,
    -1e10,
    2 ** 53,
    2 ** 53 + 2,
    1e300,
    NaN,
    Infinity,
    -Infinity,
    '12',
    '12px',
    ' 7 ',
    '0x10',
    null,
    undefined,
    true,
    -0.5,
  ]

  it('값 23개에서 v | 0과 ~~v는 toInt32(v)와 같고 ~v는 -toInt32(v) - 1과 같다', () => {
    expect(VALUES).toHaveLength(23)
    for (const v of VALUES) {
      const n = v as number
      expect(n | 0, String(v)).toBe(toInt32(v))
      expect(~~n, String(v)).toBe(toInt32(v))
      expect(~n, String(v)).toBe(-toInt32(v) - 1)
    }
  })

  it('>> 조건: 값 14개 × 횟수 8개에서 v >> k가 Math.floor(toInt32(v) / 2 ** (toUint32(k) % 32))와 같다', () => {
    const vs = [
      -70,
      -8,
      -5,
      -3.7,
      -1,
      0,
      3.7,
      70,
      2 ** 31,
      2 ** 32,
      -(2 ** 31) - 1,
      1e10,
      NaN,
      Infinity,
    ]
    const ks = [0, 1, 5, 31, 32, 33, -1, 64.5]
    expect(vs).toHaveLength(14)
    expect(ks).toHaveLength(8)
    for (const v of vs) {
      for (const k of ks) {
        expect(v >> k, `${v} >> ${k}`).toBe(Math.floor(toInt32(v) / 2 ** (toUint32(k) % 32)))
      }
    }
  })

  it('조건을 뺀 반례: -3.7 >> 0, -8 >> 33, 2 ** 31 >> 1', () => {
    expect(-3.7 >> 0).toBe(-3)
    expect(Math.floor(-3.7)).toBe(-4)
    expect(-8 >> 33).toBe(-4)
    expect(Math.floor(-8 / 2 ** 33)).toBe(-1)
    expect((2 ** 31) >> 1).toBe(-1073741824)
    expect(Math.floor(2 ** 31 / 2)).toBe(1073741824)
  })

  it('>>>의 왼쪽 값: 4294967288 >>> 28이 15이고 ToUint32(-8)이 4294967288이며 -8 >>> 28도 15이다', () => {
    expect(4294967288 >>> 28).toBe(15)
    expect(toUint32(-8)).toBe(4294967288)
    expect(-8 >>> 0).toBe(4294967288)
    expect(-8 >>> 28).toBe(15)
    // 그 비트열은 ToInt32(-8)의 비트열과 같다
    expect(toUint32(-8) | 0).toBe(-8)
  })

  it('Math.trunc와 다른 입력: NaN과 -0', () => {
    expect(Math.trunc(NaN)).toBeNaN()
    expect(NaN | 0).toBe(0)
    expect(Object.is(-0.5 | 0, 0)).toBe(true)
    expect(Object.is(Math.trunc(-0.5), -0)).toBe(true)
    expect(Object.is(Math.trunc(-0), -0)).toBe(true)
    expect(Object.is(-0 | 0, 0)).toBe(true)
  })

  it('Symbol() | 0은 TypeError이다', () => {
    const code = `try { Symbol() | 0; console.log('no error'); } catch (e) { console.log(e instanceof TypeError); }`
    expect(runExample(code)).toEqual(['true'])
    expect(runExample(STRICT + code)).toEqual(['true'])
  })

  it('10n >>> 1n은 TypeError이고 ~~Object(10n)은 bigint 10n이다', () => {
    const code = `try { 10n >>> 1n; console.log('no error'); } catch (e) { console.log(e instanceof TypeError); }
const w = ~~Object(10n);
console.log(typeof w, w === 10n);`
    expect(runExample(code)).toEqual(['true', 'bigint true'])
    expect(runExample(STRICT + code)).toEqual(['true', 'bigint true'])
  })

  it('~2 ** 2는 파싱 단계 SyntaxError이고 (~2) ** 2는 9이다', () => {
    // 새 Function은 이 SyntaxError 확인에만 쓴다.
    expect(() => new Function('return ~2 ** 2')).toThrow(SyntaxError)
    expect((~2) ** 2).toBe(9)
    expect(~1 === -2).toBe(true)
  })

  it('2 ** 32 | 0은 0이고 2 ** (32 | 0)은 4294967296이다', () => {
    expect((2 ** 32) | 0).toBe(0)
    expect(2 ** (32 | 0)).toBe(4294967296)
  })

  it('BigInt: ~~10n은 10n이고 10n | 0은 TypeError이다', () => {
    const code = `console.log(~~10n === 10n);
try { 10n | 0; console.log('no error'); } catch (e) { console.log(e instanceof TypeError); }`
    expect(runExample(code)).toEqual(['true', 'true'])
    expect(runExample(STRICT + code)).toEqual(['true', 'true'])
  })

  it('나머지: -1 % 32는 -1이고 (-(2 ** 31) - 1) % 2 ** 32는 -2147483649이다', () => {
    expect(-1 % 32).toBe(-1)
    expect((-(2 ** 31) - 1) % 2 ** 32).toBe(-2147483649)
    // 0 이상의 나머지는 31과 2147483647
    expect(toUint32(-1) % 32).toBe(31)
    expect(toUint32(-(2 ** 31) - 1)).toBe(2147483647)
  })

  it('우선순위: 1 << 2 === 4, 1 << (2 === 4), ~1 === -2, ~-3.7', () => {
    const code = `console.log(1 << 2 === 4, 1 << (2 === 4), ~1 === -2, ~-3.7);`
    expect(runExample(code)).toEqual(['true 1 true 2'])
    expect(runExample(STRICT + code)).toEqual(['true 1 true 2'])
  })

  // 본문의 "확인용 코드:" 문장마다 대응 탐침(위 테스트)이 있고, 문장이 본문에 그대로 있다.
  const SHOWN = [
    '`-1 % 32`는 -1입니다',
    '`Symbol() | 0`은 TypeError',
    '`~~10n`이 오류 없이 `10n`이지만 `10n | 0`은 TypeError',
    '`Math.trunc(NaN)`은 NaN이고 `NaN | 0`은 0',
    '`Object.is(Math.trunc(-0.5), -0)`, `Object.is(Math.trunc(-0), -0)`, `Object.is(-0.5 | 0, 0)`, `Object.is(-0 | 0, 0)`이 모두 true',
    '`(-(2 ** 31) - 1) % 2 ** 32`는 -2147483649',
    '`~-3.7`은 2',
    '`-3.7 >> 0`은 -3인데 `Math.floor(-3.7)`은 -4',
    '`-8 >> 33`은 -4',
    '`2 ** 31 >> 1`은 -1073741824인데',
    '내림하면 1073741824입니다',
    '`4294967288 >>> 28`도 15',
    '`~1 === -2`는 true',
  ]

  it('본문의 확인용 코드 값이 탐침과 같은 문장으로 적혀 있다', () => {
    for (const s of SHOWN) expect(mdx, s).toContain(s)
  })

  it('"확인용 코드:" 표시가 10곳이고 각각 위 탐침에 대응한다', () => {
    const markers = [...mdx.matchAll(/확인용 코드: ([^\n]*)/g)].map((m) => m[1])
    expect(markers).toHaveLength(10)
    // 표시마다 위 SHOWN 문장 가운데 하나 이상을 포함한다
    for (const marker of markers) {
      expect(
        SHOWN.some((s) => marker.includes(s)),
        marker,
      ).toBe(true)
    }
  })

  it('본문의 큰따옴표 인용문은 ES2026판과 현재 초안에 똑같이 있는 문장뿐이다', () => {
    const allowed = [
      'The most significant bit is propagated.',
      'Vacated bits are filled with zero.',
      "The mathematical value of the result is exactly representable as a 32-bit two's complement bit string.",
    ]
    const quotes = [...mdx.matchAll(/"([A-Z][ -!#-~]*\.)"/g)].map((m) => m[1])
    expect(quotes).toEqual([allowed[0], allowed[1]])
    for (const q of quotes) expect(allowed).toContain(q)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const FORBIDDEN = [
    /테스트/,
    /\beval\b/,
    /메모리/,
    /저장/,
    /복사/,
    /반올림/,
    /ToFixedSizeInteger|ToIntegerOrInfinity/,
    /2로 나눈 몫/,
    /비트 연산자(는|가)[^.]*===보다/,
    /Math\.(floor|trunc)(\(x\))?와 같/,
    /~x는 -x/,
    /-x - 1/,
    /BigInt가 아니면/,
    /명세가 쓴 문장이 아니라/,
    /예제 6에 쓴 연산자만/,
    /값이 32비트 정수 범위 안/,
  ]
  // 흔한 오해의 제목은 틀린 주장을 인용한 것이라 Callout title 속성은 지우고 검사한다.
  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')

  it('mdx·simplifications·goals에 금지 표현이 없다', () => {
    for (const bad of FORBIDDEN) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
    }
  })

  it('산문(코드 블록·인라인 코드·JSX·import 줄 밖)에 맨 <가 없다', () => {
    const prose = mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^import .*$/gm, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<\/?(div|table|thead|tbody|tr|th|td|Callout)\b[^>]*>/g, '')
      .replace(/`[^`\n]*`/g, '')
    expect(prose).not.toContain('<')
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category가 확정값이다', () => {
    expect(concept.order).toBe(77)
    expect(concept.category).toBe('fundamentals')
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'bitwise-operators',
    )
  })

  it('related가 정한 9개이다', () => {
    expect(concept.related).toEqual([
      'operator-precedence',
      'type-coercion',
      'number-type',
      'number-string-conversion',
      'math',
      'bigint',
      'to-primitive',
      'global-object',
      'equality-operators',
    ])
  })
})

describe('다른 개념과의 연결', () => {
  const readMdx = (slug: string) => readFileSync(join(dir, '..', slug, 'content.mdx'), 'utf8')

  it('operator-precedence: 본문 문장, simplifications, related', () => {
    expect(readMdx('operator-precedence')).toContain(
      '비트·시프트 연산자가 피연산자를 바꾸는 규칙과, 이 연산자들이 `===`·`+`와 섞이거나 서로 섞일 때 묶이는 방식은 [비트 연산자](/concepts/bitwise-operators)에서 다룹니다.',
    )
    expect(operatorPrecedenceConcept.simplifications.join('\n')).toContain(
      '비트 연산자 개념에서 다룹니다',
    )
    expect(operatorPrecedenceConcept.related).toContain('bitwise-operators')
  })

  it('bigint: 본문 문장, simplifications, related', () => {
    expect(readMdx('bigint')).toContain(
      'Number의 `<<`는 결과를 32비트 부호 있는 정수로 만들지만([비트 연산자](/concepts/bitwise-operators))',
    )
    expect(bigintConcept.simplifications.join('\n')).toContain('비트 연산자 개념에서 다룹니다')
    expect(bigintConcept.related).toContain('bitwise-operators')
  })

  it('type-coercion: simplifications, related', () => {
    expect(typeCoercionConcept.simplifications.join('\n')).toContain(
      '비트 연산자가 피연산자를 바꾸는 규칙은 비트 연산자 개념에서',
    )
    expect(typeCoercionConcept.related).toContain('bitwise-operators')
  })
})
