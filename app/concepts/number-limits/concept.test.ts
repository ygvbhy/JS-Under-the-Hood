import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContext, runInContext, runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as numberPitfalls } from '../number-pitfalls/meta'
import { concept as numberType } from '../number-type/meta'
import { concept } from './meta'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// console.log( 호출마다 괄호 깊이 0의 쉼표로 나눈 최상위 인수 목록(문자열·템플릿 안은 건너뛴다)
function topLevelArgs(code: string): string[][] {
  const calls: string[][] = []
  let from = 0
  for (;;) {
    const at = code.indexOf('console.log(', from)
    if (at < 0) break
    let i = at + 'console.log('.length
    let depth = 0
    let current = ''
    const args: string[] = []
    for (; i < code.length; i++) {
      const ch = code[i]
      if (ch === "'" || ch === '"' || ch === '`') {
        let j = i + 1
        while (code[j] !== ch) j += code[j] === '\\' ? 2 : 1
        current += code.slice(i, j + 1)
        i = j
        continue
      }
      if (ch === '(' || ch === '[' || ch === '{') depth++
      if (ch === ')' || ch === ']' || ch === '}') {
        if (depth === 0) break
        depth--
      }
      if (ch === ',' && depth === 0) {
        args.push(current)
        current = ''
        continue
      }
      current += ch
    }
    args.push(current)
    calls.push(args.map((a) => a.trim()))
    from = i
  }
  return calls
}

// 예제를 실행하면서 console.log의 최상위 인수 값을 그대로 모은다.
function loggedValues(code: string): unknown[][] {
  const calls: unknown[][] = []
  const ctx = createContext({ console: { log: (...a: unknown[]) => calls.push(a) } })
  runInContext(code, ctx)
  return calls
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'smallest-positive',
      'underflow-sign',
      'subnormal-rounding',
      'max-rounding',
      'literal-boundary',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('console.log의 최상위 인수 중 -0으로 평가되는 것이 없다', () => {
    // 탐지기 자체 확인
    expect(topLevelArgs('console.log(-0, Object.is(1, -0), [0, 1], "a,b")')).toEqual([
      ['-0', 'Object.is(1, -0)', '[0, 1]', '"a,b"'],
    ])
    expect(loggedValues('var x = -0; console.log(x, 1)')[0].some((v) => Object.is(v, -0))).toBe(
      true,
    )
    for (const e of concept.examples) {
      const calls = loggedValues(readExample(e.file))
      expect(calls.length, e.file).toBeGreaterThan(0)
      for (const args of calls) {
        for (const v of args) expect(Object.is(v, -0), e.file).toBe(false)
      }
      // 글자 수준에서도 -0이 최상위 인수로 직접 오지 않는다.
      for (const args of topLevelArgs(readExample(e.file))) expect(args, e.file).not.toContain('-0')
    }
  })

  it('예제 파일에 for·while·function·=>·**가 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\b(for|while|function)\b/)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toContain('**')
    }
  })

  it('예제 2는 단항 -를 0이 아닌 나누는 수 2에만 쓴다', () => {
    expect(src(2)).not.toContain('-Number.MIN_VALUE')
    expect(src(2)).not.toContain('-(')
  })
})

describe("실행 결과와 'use strict'; 접두", () => {
  it.each(NUMBERS)('예제 %i: expectedOutput과 같고 접두를 붙여도 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Sub = [string, string, number]
type Model = { id: string; helper?: string; subs: Sub[]; output: string[] }

// 크기가 가장 작은 양의 정규 수 미만이면 같은 부호의 0으로 만드는 도우미(비정규 수가 없는 구현 모델)
const FTZ =
  'var __ftz = function (v) { return v !== 0 && Math.abs(v) < 2.2250738585072014e-308 ? 0 * v : v; };'

const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: 'A 가장 음수',
      subs: [['Number.MIN_VALUE', '(-Number.MAX_VALUE)', 4]],
      output: ['-1.7976931348623157e+308 false', 'false -8.988465674311579e+307'],
    },
    {
      id: 'B 비정규 없음',
      helper: FTZ,
      subs: [
        [
          '2.2250738585072014e-308 / 4503599627370496',
          '__ftz(2.2250738585072014e-308 / 4503599627370496)',
          1,
        ],
        ['Number.MIN_VALUE / 2', '__ftz(Number.MIN_VALUE / 2)', 1],
        ['Number.MIN_VALUE', '2.2250738585072014e-308', 4],
      ],
      output: ['2.2250738585072014e-308 true', 'false 0'],
    },
    {
      id: 'C 안전한 정수 하한',
      subs: [['Number.MIN_VALUE', 'Number.MIN_SAFE_INTEGER', 4]],
      output: ['-9007199254740991 false', 'false -4503599627370495.5'],
    },
  ],
  2: [
    {
      id: 'A MIN으로 올림',
      subs: [
        ['Number.MIN_VALUE / 2', 'Number.MIN_VALUE', 1],
        ['Number.MIN_VALUE / -2', '-Number.MIN_VALUE', 1],
      ],
      output: ['false false', 'false false -Infinity'],
    },
    {
      id: 'B 부호를 잃음',
      subs: [['Number.MIN_VALUE / -2', 'Number.MIN_VALUE / 2', 1]],
      output: ['true true', 'true false Infinity'],
    },
    {
      id: 'C NaN',
      subs: [
        ['Number.MIN_VALUE / 2', 'NaN', 1],
        ['Number.MIN_VALUE / -2', 'NaN', 1],
      ],
      output: ['false false', 'false false NaN'],
    },
  ],
  3: [
    {
      id: 'A 가운데는 큰 쪽',
      subs: [['Number.MIN_VALUE * 2.5', 'Number.MIN_VALUE * 3', 1]],
      output: ['5e-324 1e-323 1.5e-323', 'true 0 5e-324'],
    },
    {
      id: 'B 버림',
      subs: [
        ['Number.MIN_VALUE * 0.75', '0', 1],
        ['Number.MIN_VALUE * 1.5', 'Number.MIN_VALUE', 1],
        ['Number.MIN_VALUE * 2.5', 'Number.MIN_VALUE * 2', 1],
        ['3e-324 === 4e-324, 2e-324, 3e-324', '0 === 0, 0, 0', 1],
      ],
      output: ['0 5e-324 1e-323', 'true 0 0'],
    },
    {
      id: 'C 리터럴은 쓴 그대로',
      subs: [['3e-324 === 4e-324, 2e-324, 3e-324', "'3e-324' === '4e-324', '2e-324', '3e-324'", 1]],
      output: ['5e-324 1e-323 1e-323', 'false 2e-324 3e-324'],
    },
  ],
  4: [
    {
      id: 'A 넘으면 무조건 Infinity',
      subs: [
        ['Number.MAX_VALUE + 1 ===', 'Infinity ===', 1],
        ['Number.MAX_VALUE + 9.9e291 ===', 'Infinity ===', 1],
      ],
      output: ['false false', 'Infinity Infinity -Infinity'],
    },
    {
      id: 'B MAX에서 멈춤',
      subs: [
        [
          'Number.MAX_VALUE + 9.9792015476736e291, Number.MAX_VALUE * 2, -Number.MAX_VALUE * 2',
          'Number.MAX_VALUE, Number.MAX_VALUE, -Number.MAX_VALUE',
          1,
        ],
      ],
      output: [
        'true true',
        '1.7976931348623157e+308 1.7976931348623157e+308 -1.7976931348623157e+308',
      ],
    },
    {
      id: 'C 가운데면 MAX 쪽',
      subs: [['Number.MAX_VALUE + 9.9792015476736e291,', 'Number.MAX_VALUE,', 1]],
      output: ['true true', '1.7976931348623157e+308 Infinity -Infinity'],
    },
  ],
  5: [
    {
      id: 'A MAX로 잘림',
      subs: [
        ['1.7976931348623159e308, 1.8e308', 'Number.MAX_VALUE, Number.MAX_VALUE', 1],
        ["Number('1e309'), Number('-1e309')", 'Number.MAX_VALUE, -Number.MAX_VALUE', 1],
      ],
      output: [
        'true 1.7976931348623157e+308 1.7976931348623157e+308',
        '1.7976931348623157e+308 -1.7976931348623157e+308 true',
      ],
    },
    {
      id: 'B 문자열은 NaN',
      subs: [["Number('1e309'), Number('-1e309')", 'NaN, NaN', 1]],
      output: ['true Infinity Infinity', 'NaN NaN true'],
    },
    {
      id: 'D 넘는 리터럴은 Infinity',
      subs: [['1.7976931348623158e308 === Number.MAX_VALUE', 'Infinity === Number.MAX_VALUE', 1]],
      output: ['false Infinity Infinity', 'Infinity -Infinity true'],
    },
  ],
}

function runModel(n: number, m: Model): string[] {
  let code = src(n)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count)
  if (m.helper) code = m.helper + ' ' + code
  return runExample(code)
}

// 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['××', '××', '××'],
  2: ['××', '○×', '××'],
  3: ['×○', '××', '○×'],
  4: ['×○', '○×', '○×'],
  5: ['××', '○×', '×○'],
}

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델 3개의 출력과 정답과의 줄별 일치 행렬', (n) => {
    expect(MODELS[n]).toHaveLength(3)
    const matrix = MODELS[n].map((m) => {
      const out = runModel(n, m)
      expect(out, m.id).toEqual(m.output)
      return out.map((line, i) => (line === expectedOf(n)[i] ? '○' : '×')).join('')
    })
    expect(matrix).toEqual(SAME_AS_ANSWER[n])
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  return { block: body, choices, answer, example }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 5개 있다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답 3개는 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    expect(quiz.choices).toHaveLength(4)
    expect(new Set(quiz.choices).size).toBe(4)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].map((m) => m.output.join(' / '))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('정리표', () => {
  const rows = tableBody(mdx, ['식', '결과', '이유'])
  // -0은 문자열 변환이 '0'이 되므로 Object.is로 가려 '-0'으로 쓴다.
  const show = (v: unknown) => (Object.is(v, -0) ? '-0' : String(v))

  it('행이 13개이다', () => {
    expect(rows).toHaveLength(13)
  })

  it.each(Array.from({ length: 13 }, (_, i) => i))(
    '행 %i: 결과 칸이 식을 실행한 값과 같다',
    (i) => {
      expect(show(runInNewContext(rows[i][0], {}))).toBe(rows[i][1])
    },
  )

  it('본문 전체에 **가 없다', () => {
    expect(mdx).not.toContain('**')
  })
})

describe('결과 표', () => {
  it('행이 5개이고 결과 칸이 expectedOutput과 같다', () => {
    const rows = tableBody(mdx, ['예제', '결과'])
    expect(rows).toHaveLength(5)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

// --- 경계 리터럴 ---------------------------------------------------------------------------------------

describe('경계 리터럴', () => {
  it('2.2250738585072014e-308은 2^-1022이다(2를 1022번 곱하면 1)', () => {
    let x = 2.2250738585072014e-308
    for (let i = 0; i < 1022; i++) x *= 2
    expect(x).toBe(1)
  })

  it('9.9792015476736e291은 2^970이다(2로 970번 나누면 1)', () => {
    let x = 9.9792015476736e291
    for (let i = 0; i < 970; i++) x /= 2
    expect(x).toBe(1)
  })

  it('Number.MAX_VALUE를 2로 971번 나누면 2^53 - 1이다', () => {
    let x = Number.MAX_VALUE
    for (let i = 0; i < 971; i++) x /= 2
    expect(x).toBe(2 ** 53 - 1)
  })

  it('두 리터럴은 Node가 그 값을 출력하는 숫자열이다', () => {
    expect(String(2.2250738585072014e-308)).toBe('2.2250738585072014e-308')
    expect(String(9.9792015476736e291)).toBe('9.9792015476736e+291')
  })

  it('가운데 값 MAX_VALUE + 2^970은 ...5807937로 시작하고 두 리터럴은 그 양쪽에 있다', () => {
    const mid = (2n ** 53n - 1n) * 2n ** 971n + 2n ** 970n
    expect(mid.toString().startsWith('1797693134862315807937')).toBe(true)
    // 1.7976931348623158e308 = 17976931348623158 × 10^292
    const low = 17976931348623158n * 10n ** 292n
    const high = 17976931348623159n * 10n ** 292n
    expect(low < mid).toBe(true)
    expect(mid < high).toBe(true)
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain('number-limits')
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('related에 선행·연관 개념 4개가 있다', () => {
    for (const slug of [
      'number-type',
      'number-string-conversion',
      'number-pitfalls',
      'equality-operators',
    ]) {
      expect(concept.related).toContain(slug)
    }
  })
})

describe('연결', () => {
  it('number-pitfalls: simplifications에 문장이 있고 related에 slug가 있다', () => {
    expect(
      numberPitfalls.simplifications.some((s) =>
        s.includes('Number.MAX_VALUE와 MIN_VALUE, 비정규 수는 숫자의 한계값 개념에서 다룹니다.'),
      ),
    ).toBe(true)
    expect(numberPitfalls.related).toContain('number-limits')
  })

  it('number-type: 본문 링크가 정확히 1번이고 related에 slug가 있다', () => {
    const typeMdx = readFileSync(join(dir, '..', 'number-type', 'content.mdx'), 'utf8')
    expect(typeMdx.split('[숫자의 한계값](/concepts/number-limits)')).toHaveLength(2)
    expect(numberType.related).toContain('number-limits')
  })
})
