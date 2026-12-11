import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as arrayHofConcept } from '../array-higher-order-functions/meta'
import { concept as globalObjectConcept } from '../global-object/meta'
import { concept } from './meta'
import { callbackRows, radixRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'map-parseint',
      'radix-range',
      'stop-reading',
      'radix-toint32',
      'hex-prefix',
      'fixes',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it("제목 그대로의 코드: ['1', '2', '3'].map(parseInt)의 각 값은 1, NaN, NaN이다", () => {
    const code =
      "console.log(['1', '2', '3'].map(parseInt).join(','), ['1', '2', '3'].map(parseInt).length);"
    expect(runExample(code)).toEqual(['1,NaN,NaN 3'])
    expect(runExample(STRICT + code)).toEqual(['1,NaN,NaN 3'])
    const values = evalExpr("['1', '2', '3'].map(parseInt)") as number[]
    expect(values[0]).toBe(1)
    expect(values[1]).toBeNaN()
    expect(values[2]).toBeNaN()
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// 모델의 도우미(코드 앞에 붙인다). 도우미 코드는 본문에 싣지 않고 규칙만 산문으로 쓴다.
const DIGITS = "'0123456789abcdefghijklmnopqrstuvwxyz'"
const HELP = {
  '2A': 'function pi(s, r) { return r === 0 ? NaN : parseInt(s, r); }\n',
  '2B': 'function pi(s, r) { const R = r | 0; return R !== 0 && (R < 2 || R > 36) ? parseInt(s, 10) : parseInt(s, r); }\n',
  '2C': 'function pi(s, r) { if ((r | 0) === 1) return /^0/.test(String(s)) ? 0 : NaN; return parseInt(s, r); }\n',
  '3A': `function pi(s, r) { const v = parseInt(s, r); const D = ${DIGITS}.slice(0, r || 10); return String(s).toLowerCase().split('').every((c) => D.includes(c)) ? v : NaN; }\n`,
  '3B': `function pi(s, r) { const D = ${DIGITS}.slice(0, r || 10); const kept = String(s).toLowerCase().split('').filter((c) => D.includes(c)).join(''); return parseInt(kept, r); }\n`,
  '4A': "function pi(s, r) { if (typeof r !== 'number' || !Number.isInteger(r)) return NaN; if (r !== 0 && (r < 2 || r > 36)) return NaN; return parseInt(s, r); }\n",
  '4B': 'function pi(s, r) { let R = Math.trunc(Number(r)); if (Number.isNaN(R)) R = 0; if (R !== 0 && (R < 2 || R > 36)) return NaN; return parseInt(s, R); }\n',
  '5A': 'function pi(s, r) { if (r !== 16) return parseInt(s, r); const m = s.match(/^[0-9a-f]*/i)[0]; return m ? parseInt(m, 16) : NaN; }\n',
  '5B': 'function pi(s, r) { return /^0x/i.test(s) ? parseInt(s.slice(2), 16) : parseInt(s, r); }\n',
} as const

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; output: string[]; subs: Sub[]; count: number; help?: string }

const substitute = (n: number, m: Model) => {
  let code = src(n)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return (m.help ?? '') + code
}

const ARGS = 'function () { return arguments.length; }'
// parseInt( 호출을 pi( 로, .map(parseInt)를 .map(pi)로 바꾸는 모델
const piModel = (id: keyof typeof HELP, calls: number, maps: number, output: string): Model => ({
  id,
  count: calls + maps,
  help: HELP[id],
  output: lines(output),
  subs: [
    ['parseInt(', 'pi(', calls],
    ...(maps ? ([['.map(parseInt)', '.map(pi)', maps]] as Sub[]) : []),
  ],
})

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다(치환 횟수는 count와 같아야 한다).
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: '1A',
      count: 2,
      output: lines('1,2,3 / 1,1,1 / 1 NaN NaN'),
      subs: [
        ['.map(parseInt)', '.map((s) => parseInt(s))', 1],
        [`.map(${ARGS})`, `.map((s) => (${ARGS})(s))`, 1],
      ],
    },
    {
      id: '1B',
      count: 1,
      output: lines('1,NaN,NaN / 2,2,2 / 1 NaN NaN'),
      subs: [[`.map(${ARGS})`, `.map((s, i) => (${ARGS})(s, i))`, 1]],
    },
  ],
  2: [
    piModel('2A', 8, 1, 'NaN 11 3 37 / NaN NaN NaN NaN / NaN,NaN,2,3'),
    piModel('2B', 8, 1, '11 11 3 37 / 11 0 11 11 / 10,10,2,3'),
    piModel('2C', 8, 1, '11 11 3 37 / NaN 0 NaN NaN / 10,NaN,2,3'),
  ],
  3: [
    piModel('3A', 7, 1, 'NaN NaN 255 NaN / 35 35 NaN / 7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7'),
    piModel('3B', 7, 1, '6 NaN 255 15 / 35 35 NaN / 7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7'),
  ],
  4: [piModel('4A', 5, 0, 'NaN NaN NaN / NaN NaN'), piModel('4B', 5, 0, '3 17 11 / NaN NaN')],
  5: [piModel('5A', 7, 0, '16 16 0 0 / 0 0 0'), piModel('5B', 7, 0, '16 16 16 16 / 26 NaN 1')],
  6: [
    {
      id: '6A',
      count: 1,
      output: lines('1,2,3 1,2,3 / 1.5,2,3 / 12,NaN,7 12,NaN,7'),
      subs: [
        ["['12px', '', ' 7'].map(Number)", "['12px', '', ' 7'].map((s) => parseInt(s, 10))", 1],
      ],
    },
    {
      id: '6B',
      count: 1,
      output: lines('1,2,3 1,2,3 / 1.5,NaN,NaN / NaN,0,7 12,NaN,7'),
      subs: [['.map(parseFloat)', '.map((s, i) => (i === 0 ? parseFloat(s) : parseInt(s, i)))', 1]],
    },
  ],
}

const matrixOf = (n: number, m: Model) =>
  expectedOf(n)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')

describe('오답 모델', () => {
  it('모델이 정확히 13개이고 치환 횟수가 정한 값이다', () => {
    const all = NUMBERS.flatMap((n) => MODELS[n])
    expect(all.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '2C',
      '3A',
      '3B',
      '4A',
      '4B',
      '5A',
      '5B',
      '6A',
      '6B',
    ])
    expect(all.map((m) => m.count)).toEqual([2, 1, 9, 9, 9, 8, 8, 5, 5, 7, 7, 1, 1])
    for (const m of all) {
      const sites = m.subs.reduce((sum, [, , occurrences]) => sum + occurrences, 0)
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

  it('모델 2C는 예제 1에서는 정답과 같은 출력을 내서 예제 1로는 가려지지 않는다', () => {
    const code =
      HELP['2C'] + rep(rep(src(1), 'parseInt(', 'pi(', 3), '.map(parseInt)', '.map(pi)', 1)
    expect(runExample(code)).toEqual(expectedOf(1))
  })

  it('모델 3A·3B는 1번 줄에서만 정답과 다르다', () => {
    expect(matrixOf(3, MODELS[3][0])).toBe('×○○')
    expect(matrixOf(3, MODELS[3][1])).toBe('×○○')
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

  it('결과와 이유 절에는 도우미 함수 코드가 없고 이름만 규칙과 함께 나온다', () => {
    const section = mdx.split('## 결과와 이유')[1]
    expect(section).not.toContain('function ')
    expect(section).not.toMatch(/Math\.trunc|slice\(|\.test\(|\.match\(/)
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

const modelOutput = (n: number, id: string) =>
  MODELS[n].find((m) => m.id === id)!.output.join(' / ')

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·2·1·2·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 2, 0])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = MODELS[n].length + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    expect(new Set(MODELS[n].map((m) => m.output.join(' / ')))).toEqual(new Set(wrong))
  })

  it('선택지의 순서가 정한 대로이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o(1, '1A'), answerText(1), o(1, '1B')])
    expect(quizzes[1].choices).toEqual([answerText(2), o(2, '2A'), o(2, '2B'), o(2, '2C')])
    expect(quizzes[2].choices).toEqual([o(3, '3A'), o(3, '3B'), answerText(3)])
    expect(quizzes[3].choices).toEqual([o(4, '4A'), answerText(4), o(4, '4B')])
    expect(quizzes[4].choices).toEqual([o(5, '5A'), o(5, '5B'), answerText(5)])
    expect(quizzes[5].choices).toEqual([answerText(6), o(6, '6A'), o(6, '6B')])
  })

  it('explanation 속성에는 큰따옴표가 없고 퀴즈에 든 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const m of MODELS[x.example]) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 6개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { callbackRows, radixRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      // 본문 예제 제목과 같은 문구이다
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
    })
  })
})

describe('기수 변환표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 9개이다', () => {
    expect(mdx).toContain('{radixRows.map((row) => (')
    expect(mdx).toContain('aria-label="기수 변환표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(radixRows).toHaveLength(9)
  })

  it.each(radixRows.map((r) => [r.arg, r] as const))(
    '%s: ToInt32 결과가 int32이고 parseInt("11", 둘째 인수)가 value이다',
    (_arg, row) => {
      expect(String(evalExpr(`(${row.arg}) | 0`))).toBe(row.int32)
      expect(String(evalExpr(`parseInt('11', ${row.arg})`))).toBe(row.value)
    },
  )

  it('쓰이는 기수 칸이 ToInt32 결과와 맞는다', () => {
    for (const r of radixRows) {
      const n = Number(r.int32)
      if (n === 0) expect(r.radix).toBe('10(0x로 시작하면 16)')
      else if (n === 16) expect(r.radix).toBe('16(0x 접두사 허용)')
      else if (n >= 2 && n <= 36) expect(r.radix).toBe(String(n))
      else expect(r.radix).toBe('없음(NaN을 돌려줌)')
    }
  })
})

describe('콜백 비교표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 4개이며 결과 칸이 map 실행 결과이다', () => {
    expect(mdx).toContain('{callbackRows.map((row) => (')
    expect(mdx).toContain('aria-label="콜백 비교표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(callbackRows.map((r) => r.callback)).toEqual([
      'parseInt',
      'Number',
      'parseFloat',
      '(s) => parseInt(s, 10)',
    ])
    for (const r of callbackRows) {
      expect(evalExpr(`['1', '2', '3'].map(${r.callback}).join(',')`), r.callback).toBe(r.result)
    }
  })
})

describe('표 데이터', () => {
  it('세 표의 칸에 백틱이 없다', () => {
    for (const r of resultRows) expect(r.example + r.output).not.toContain('`')
    for (const r of radixRows) expect(r.arg + r.int32 + r.radix + r.value).not.toContain('`')
    for (const r of callbackRows) {
      expect(r.callback + r.params + r.index + r.result).not.toContain('`')
    }
  })
})

// --- 확인용 탐침 ---------------------------------------------------------------------------------------

describe('본문의 확인용 코드(탐침)', () => {
  const thrown = (code: string) =>
    `try { ${code}; console.log('no error'); } catch (e) { console.log(e instanceof TypeError); }`

  it('parseInt(Symbol(), 1)은 기수가 범위 밖이어도 TypeError이다(ToString이 먼저)', () => {
    for (const prefix of ['', STRICT]) {
      expect(runExample(prefix + thrown('parseInt(Symbol(), 1)'))).toEqual(['true'])
    }
    // 문자열을 먼저 바꾸는 순서: 부수 효과 기록
    const code = `const log = [];
parseInt({ toString() { log.push('s'); return '1'; } }, { valueOf() { log.push('r'); return 10; } });
console.log(log.join(''));`
    expect(runExample(code)).toEqual(['sr'])
  })

  it('기수 undefined·null·NaN·0은 모두 10진수이다', () => {
    expect(evalExpr("parseInt('11', null)")).toBe(11)
    expect(evalExpr("parseInt('11', undefined)")).toBe(11)
    expect(evalExpr("parseInt('11', NaN)")).toBe(11)
    expect(evalExpr("parseInt('11', Infinity)")).toBe(11)
  })

  it('기수가 범위 밖이면 문자열의 내용과 상관없이 NaN이다', () => {
    expect(evalExpr("parseInt('', 1)")).toBeNaN()
    expect(evalExpr("parseInt('0', 1)")).toBeNaN()
    expect(evalExpr("parseInt('abc', 37)")).toBeNaN()
    expect(evalExpr("parseInt('3', 2)")).toBeNaN()
  })

  it('두 NaN의 원인: parseInt("2", 1)은 기수 범위 밖, parseInt("3", 2)는 읽은 것이 없음', () => {
    expect(evalExpr("parseInt('2', 1)")).toBeNaN()
    expect(evalExpr("parseInt('11', 2)")).toBe(3)
    expect(evalExpr("parseInt('3', 2)")).toBeNaN()
  })

  it("parseInt('1.5'), parseInt('1_000'), parseInt('1 2')는 모두 1이다", () => {
    expect(evalExpr("[parseInt('1.5'), parseInt('1_000'), parseInt('1 2')].join(',')")).toBe(
      '1,1,1',
    )
  })

  it("0x: parseInt('0x', 10)은 0, parseInt('0x', 36)은 33, parseInt('0x')와 parseInt('0x', 16)은 NaN", () => {
    expect(evalExpr("parseInt('0x', 10)")).toBe(0)
    expect(evalExpr("parseInt('0x', 36)")).toBe(33)
    expect(evalExpr("parseInt('0x')")).toBeNaN()
    expect(evalExpr("parseInt('0x', 16)")).toBeNaN()
  })

  it("0x 조건은 ToInt32 결과: '16', 16.9, 4294967312는 모두 16이다", () => {
    expect(
      evalExpr(
        "[parseInt('0x10', '16'), parseInt('0x10', 16.9), parseInt('0x10', 4294967312)].join(',')",
      ),
    ).toBe('16,16,16')
    expect(evalExpr("parseInt('11', -4294967280)")).toBe(17)
    expect(evalExpr("parseInt('11', 2 ** 32 + 16)")).toBe(17)
  })

  it('기수가 BigInt나 Symbol이면 ToNumber에서 TypeError이다', () => {
    for (const prefix of ['', STRICT]) {
      expect(runExample(prefix + thrown("parseInt('11', 2n)"))).toEqual(['true'])
      expect(runExample(prefix + thrown("parseInt('11', Symbol())"))).toEqual(['true'])
    }
  })

  it("부호는 떼어 두었다가 결과의 부호가 된다: parseInt('-5')는 -5", () => {
    expect(evalExpr("parseInt('-5')")).toBe(-5)
    expect(evalExpr("parseInt(' +5')")).toBe(5)
  })

  it('Number는 앞뒤 공백과 줄 바꿈을 지우고 읽는다', () => {
    expect(evalExpr("[Number('7 '), Number('\\n7\\t'), Number(' 7')].join(',')")).toBe('7,7,7')
    expect(evalExpr("parseInt(' 7')")).toBe(7)
  })

  it('ToInt32 나머지가 2의 31제곱 이상이면 음수가 되어 범위 밖이다', () => {
    expect(evalExpr("parseInt('11', 2 ** 31 + 16)")).toBeNaN()
    expect(evalExpr('(2 ** 31 + 16) | 0')).toBe(-2147483632)
  })

  it('길이와 동일성: parseInt.length 2, parseFloat.length 1, Number.length 1', () => {
    expect(evalExpr('[parseInt.length, parseFloat.length, Number.length].join(",")')).toBe('2,1,1')
  })

  it('map은 콜백에 세 인수를 넘기고 배열은 같은 배열이다', () => {
    const code = `const a = ['a', 'b'];
console.log(a.map(function (v, i, o) { return arguments.length + ':' + i + ':' + (o === a); }).join(','));`
    expect(runExample(code)).toEqual(['3:0:true,3:1:true'])
  })

  it('thisArg를 줘도 parseInt 결과는 같다', () => {
    expect(evalExpr("['1', '2', '3'].map(parseInt, null).join(',')")).toBe('1,NaN,NaN')
  })

  it('화살표 함수·Number·parseFloat는 인덱스를 쓰지 않는다', () => {
    expect(evalExpr("['12px', '', ' 7'].map(Number).join(',')")).toBe('NaN,0,7')
    expect(evalExpr("['12px', '', ' 7'].map((s) => parseInt(s, 10)).join(',')")).toBe('12,NaN,7')
  })

  // 본문의 "확인용 코드:" 문장마다 대응 탐침(위 테스트)이 있고, 문장이 본문에 그대로 있다.
  const SHOWN = [
    '`parseInt(Symbol(), 1)`은 기수가 범위 밖인데도 TypeError',
    "`parseInt('11', null)`은 11입니다",
    "`parseInt('-5')`는 -5입니다",
    "`parseInt('1.5')`, `parseInt('1_000')`, `parseInt('1 2')`는 모두 1입니다",
    "`parseInt('11', 2n)`은 TypeError입니다",
    "`parseInt('11', 2 ** 31 + 16)`은 기수가 음수가 되어 NaN입니다",
    "`parseInt('0x', 10)`은 0이고 `parseInt('0x', 36)`은 33입니다",
    "`parseInt('0x')`와 `parseInt('0x', 16)`은 NaN입니다",
    "`parseInt('0x10', '16')`, `parseInt('0x10', 16.9)`, `parseInt('0x10', 4294967312)`는 모두 16입니다",
    "`Number('7 ')`과 `Number('\\n7\\t')`은 7입니다",
  ]

  it('본문의 확인용 코드 값이 탐침과 같은 문장으로 적혀 있다', () => {
    for (const s of SHOWN) expect(mdx, s).toContain(s)
  })

  it('"확인용 코드:" 표시가 10곳이고 각각 위 SHOWN 문장 하나에 대응한다', () => {
    const segments = mdx.split('확인용 코드:').slice(1)
    expect(segments).toHaveLength(10)
    segments.forEach((seg, i) => {
      expect(seg.trimStart().startsWith(SHOWN[i]), SHOWN[i]).toBe(true)
    })
  })

  it('본문의 큰따옴표 영문 인용문은 ES2026판과 현재 초안에 똑같이 있는 문장뿐이다', () => {
    const allowed = [
      'callback is called with three arguments: the value of the element, the index of the element, and the object being traversed.',
      'the extra arguments are evaluated by the call and then ignored by the function.',
    ]
    const quotes = [...mdx.matchAll(/"([A-Za-z][ -!#-~]*\.)"/g)].map((m) => m[1])
    expect(quotes).toEqual(allowed)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const FORBIDDEN = [
    /테스트/,
    /\beval\b/,
    /버그/,
    /잘못 해석/,
    /map이[^.]*기수를 넘/,
    /기수에 없는 숫자/,
    /문자열과 상관없이/,
    /radixMV|trimmedString|numberString|stripPrefix/,
    /length가 [12]/,
    /앞쪽 공백은 허용/,
    /숫자일 필요가 없/,
    /부호[^.]*를 건너뛴/,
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

  it('첫 문단에 ** 가 없다', () => {
    const first = mdx.split('\n\n')[1]
    expect(first.startsWith("`['1', '2', '3'].map(parseInt)`의 결과는")).toBe(true)
    expect(first).not.toContain('**')
  })

  it('goals·simplifications에 백틱이 없다', () => {
    for (const s of [...concept.goals, ...concept.simplifications]) expect(s).not.toContain('`')
  })

  it('필수 링크가 본문에 있다', () => {
    for (const slug of [
      'global-object',
      'array-higher-order-functions',
      'bitwise-operators',
      'type-coercion',
      'arguments-object',
    ]) {
      expect(mdx, slug).toContain(`](/concepts/${slug})`)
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
    expect(concept.order).toBe(281)
    expect(concept.category).toBe('fundamentals')
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'parseint-radix',
    )
  })

  it('related가 정한 9개이다', () => {
    expect(concept.related).toEqual([
      'global-object',
      'array-higher-order-functions',
      'bitwise-operators',
      'type-coercion',
      'arguments-object',
      'arrow-functions',
      'number-string-conversion',
      'symbol',
      'bigint',
    ])
  })
})

describe('다른 개념과의 연결', () => {
  const readMdx = (slug: string) => readFileSync(join(dir, '..', slug, 'content.mdx'), 'utf8')

  it('global-object: 본문 문장과 related', () => {
    expect(readMdx('global-object')).toContain(
      '기수가 0이 아닌데 2에서 36 사이를 벗어나면 `NaN`입니다. 기수가 ToInt32로 바뀌는 규칙과 `map`이 콜백에 넘긴 인덱스가 기수가 되는 경우는 [parseInt의 기수](/concepts/parseint-radix)에서 다룹니다.',
    )
    expect(globalObjectConcept.related).toContain('parseint-radix')
  })

  it('array-higher-order-functions: related', () => {
    expect(arrayHofConcept.related).toContain('parseint-radix')
  })
})
