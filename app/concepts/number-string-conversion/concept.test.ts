import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext, Script } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { exampleFilesByNumber } from '../../../tests/helpers/result-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as bigint } from '../bigint/meta'
import { concept as numberType } from '../number-type/meta'
import { concept as typeCoercion } from '../type-coercion/meta'
import { concept } from './meta'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const EXAMPLE_IDS = [
  'hex-sign',
  'decimal',
  'literal-vs-string',
  'legacy-octal',
  'exponent-boundary',
  'shortest',
  'negative-zero',
]
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const J = (v: unknown) => JSON.stringify(v)

function parseResult(code: string): string {
  try {
    new Script(code)
    return 'ok'
  } catch (e) {
    return (e as Error).name
  }
}

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 예제 원문의 Number( 호출을 모델 함수 호출로 바꿔 실행한다.
function runWithModel(n: number, modelSource: string, count: number): string {
  const code = `const model = ${modelSource};\n` + rep(src(n), 'Number(', 'model(', count)
  return runExample(code).join(' / ')
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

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

describe('예제 파일 조건', () => {
  it('예제 7개가 계획의 순서와 파일 이름으로 등록되어 있고 모두 ecmascript이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual(EXAMPLE_IDS)
    expect(concept.examples.map((e) => e.file)).toEqual(EXAMPLE_IDS.map((id) => `${id}.js`))
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('### 예제 N의 file= 순서가 등록 순서와 같다', () => {
    expect([...exampleFilesByNumber(mdx).keys()]).toEqual(NUMBERS)
    expect([...exampleFilesByNumber(mdx).values()]).toEqual(concept.examples.map((e) => e.file))
  })

  it('예제 파일에 eval·Function·비ASCII 글자가 없고 파일 끝이 줄바꿈 하나이다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\beval\b/)
      expect(code, e.file).not.toMatch(/\bFunction\b/)
      expect(
        code.split('').every((ch) => ch.charCodeAt(0) < 128),
        e.file,
      ).toBe(true)
      expect(code.endsWith('\n') && !code.endsWith('\n\n'), e.file).toBe(true)
    }
  })

  it('console.log의 최상위 인수 중 -0 자체인 것이 없다(Object.is 안의 -0은 허용)', () => {
    // 탐지기 자체 확인
    expect(topLevelArgs('console.log(-0, Object.is(1, -0), [0, 1], "a,b")')).toEqual([
      ['-0', 'Object.is(1, -0)', '[0, 1]', '"a,b"'],
    ])
    for (const e of concept.examples) {
      const calls = topLevelArgs(readExample(e.file))
      expect(calls.length, e.file).toBeGreaterThan(0)
      for (const args of calls) expect(args, e.file).not.toContain('-0')
    }
    expect(topLevelArgs(src(7))[1]).toEqual([
      "Object.is(Number('-0'), -0)",
      'Object.is(Number(String(-0)), -0)',
    ])
  })
})

describe("'use strict'; 접두 검사", () => {
  it.each([1, 2, 3, 5, 6, 7])('예제 %i: 붙여도 출력이 같고 expectedOutput과 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('예제 4: sloppy 출력은 expectedOutput이고 strict 접두를 붙이면 SyntaxError이다', () => {
    expect(runExample(src(4))).toEqual(expectedOf(4))
    expect(parseResult(src(4))).toBe('ok')
    expect(parseResult(STRICT + src(4))).toBe('SyntaxError')
  })
})

// --- 숫자 → 문자열 값의 자릿수 후보 유일성 -------------------------------------------------------------

// 가장 작은 자릿수 k에서 그 값으로 되돌아오는 k자리 숫자열 후보(s0±9 범위의 k자리 정수)
function candidates(x: number): string[] {
  for (let k = 1; k <= 17; k++) {
    const [mant, exp] = x.toExponential(k - 1).split('e')
    const e = Number(exp)
    const s0 = BigInt(mant.replace('.', ''))
    const found: string[] = []
    for (let d = -9n; d <= 9n; d++) {
      const s = s0 + d
      if (s < 10n ** BigInt(k - 1) || s >= 10n ** BigInt(k)) continue
      if (Number(`${s}e${e - k + 1}`) === x) found.push(s.toString())
    }
    if (found.length > 0) return found
  }
  return []
}

describe('자릿수 후보 유일성', () => {
  const VALUES = [
    1e20,
    1e21,
    12e20,
    0.00000123,
    1e-7,
    1.23e-7,
    0.1,
    2 ** 63,
    1.5,
    11e19,
    5e-7,
    1e-6,
  ]

  it.each(VALUES.map((x) => [String(x), x] as const))(
    '%s: 가장 작은 자릿수의 후보가 하나뿐이다',
    (_, x) => {
      expect(candidates(x)).toHaveLength(1)
    },
  )

  it('9223372036854775808은 2의 63제곱이다', () => {
    expect(9223372036854775808).toBe(2 ** 63)
  })

  it('반례: 0.1 + 0.2는 후보가 둘 이상이라 계산이 비유일을 잡는다', () => {
    expect(0.1 + 0.2).toBe(0.30000000000000004)
    expect(candidates(0.1 + 0.2).length).toBeGreaterThanOrEqual(2)
  })

  it('탐침: (1e-6).toPrecision(30)은 1e-6보다 작은데 String(0.000001)은 소수 표기이다', () => {
    // 30자리 문자열을 Number로 되돌리면 같은 double이 되므로 문자열 자체로 "10^-6보다 작음"을 본다.
    const precise = (1e-6).toPrecision(30)
    expect(Number(precise)).toBe(1e-6)
    expect(precise).toMatch(/^9\.9999\d*e-7$/)
    expect(String(0.000001)).toBe('0.000001')
    expect(String(1e-7)).toBe('1e-7')
  })

  it('본문의 n 값: 0.s × 10^n 꼴의 n은 1e20이 21, 1e21이 22, 0.000001이 -5, 1e-7이 -6이다', () => {
    const n = (x: number) => Number(x.toExponential().split('e')[1]) + 1
    expect([1e20, 1e21, 0.000001, 1e-7].map(n)).toEqual([21, 22, -5, -6])
  })

  it('확인용 표본: 무작위 비트의 유한한 Number는 숫자열이 17자리 이하이고 되돌리면 같은 값이다', () => {
    // 고정 시드 xorshift32로 64비트 패턴을 만들어 재현 가능하게 한다.
    let seed = 0x9e3779b9
    const next = () => {
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      return seed >>> 0
    }
    const view = new DataView(new ArrayBuffer(8))
    let checked = 0
    for (let i = 0; i < 20000; i++) {
      view.setUint32(0, next())
      view.setUint32(4, next())
      const x = view.getFloat64(0)
      if (!Number.isFinite(x) || Object.is(x, -0)) continue
      const digits = Math.abs(x).toExponential().split('e')[0].replace('.', '')
      expect(digits.length).toBeLessThanOrEqual(17)
      expect(Object.is(Number(String(x)), x)).toBe(true)
      checked++
    }
    expect(checked).toBeGreaterThan(19000)
  })
})

// --- 퀴즈 모델 -------------------------------------------------------------------------------------

// 가장 짧은 숫자열과 지수를 얻어(toExponential()) 값이 [lo, hi) 안이면 정수/소수 표기, 아니면 지수 표기로 쓴다.
function writeNumber(x: number, lo: number, hi: number): string {
  const [mant, exp] = x.toExponential().split('e')
  return layout(mant.replace('.', ''), Number(exp), x >= lo && x < hi)
}
function layout(digits: string, e: number, plain: boolean): string {
  const k = digits.length
  if (!plain) {
    return `${digits[0]}${k > 1 ? '.' + digits.slice(1) : ''}e${e < 0 ? '-' : '+'}${Math.abs(e)}`
  }
  if (e >= k - 1) return digits + '0'.repeat(e - k + 1)
  if (e >= 0) return `${digits.slice(0, e + 1)}.${digits.slice(e + 1)}`
  return `0.${'0'.repeat(-e - 1)}${digits}`
}
// toExponential(16)의 17자리 숫자열을 그대로 정수/소수 표기로 편다.
function expandPrecision17(x: number): string {
  const [mant, exp] = x.toExponential(16).split('e')
  return layout(mant.replace('.', ''), Number(exp), true)
}

const EX5_VALUES = [1e20, 1e21, 12e20, 0.00000123, 1e-7, 0.000000123]
const ex5Text = (lo: number, hi: number) => {
  const w = EX5_VALUES.map((x) => J(writeNumber(x, lo, hi)))
  return `${w.slice(0, 3).join(' ')} / ${w.slice(3).join(' ')}`
}

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  return { block: body, question, choices, answer, example }
})

// 오답 선택지(모델 계산으로 재계산)
const sameValue = (a: unknown, b: unknown) => Object.is(a, b)
const WRONG: Record<number, () => string[]> = {
  1: () => [
    runWithModel(
      1,
      '(s) => { const m = s.match(/^([+-]?)(.*)$/); const v = Number(m[2]); return m[1] === "-" ? -v : v; }',
      6,
    ),
    runWithModel(
      1,
      '(s) => { const m = s.match(/^([+-]?)(.*)$/); if (m[1] === "-" && /^0[xbo]/i.test(m[2])) return NaN; const v = Number(m[2]); return m[1] === "-" ? -v : v; }',
      6,
    ),
    runWithModel(1, '(s) => (/^[+-]?0[xbo]/i.test(s) ? NaN : Number(s))', 6),
  ],
  2: () => [
    runWithModel(2, '(s) => (/^\\s|\\s$/.test(s) ? NaN : Number(s))', 7),
    runExample(rep(src(2), 'Number(', 'parseFloat(', 7)).join(' / '),
    runWithModel(2, '(s) => (/\\./.test(s) && !/\\d\\.\\d/.test(s) ? NaN : Number(s))', 7),
  ],
  3: () => [
    runWithModel(3, '(s) => (/^\\d+(_\\d+)*$/.test(s) ? Number(s.split("_").join("")) : NaN)', 4),
    runWithModel(3, '(s) => Number(s.replace(/infinity/i, "Infinity"))', 4),
    runWithModel(3, '(s) => Number(s.split("_").join(""))', 4),
  ],
  4: () => [
    runWithModel(4, '(s) => (/^0[0-7]+$/.test(s) ? parseInt(s, 8) : Number(s))', 2),
    runExample(rep(src(4), '(010,', '(10,', 1)).join(' / '),
    parseResult(STRICT + src(4)),
  ],
  5: () => [ex5Text(0, 1e21), ex5Text(1e-6, 1e20), ex5Text(1e-5, 1e21)],
  6: () => [
    `${J((0.1).toFixed(55))} ${0.10000000000000001 === 0.1} / ${J((2 ** 63).toFixed(0))} ${2 ** 63 % 1000} ${2 ** 63 === 9223372036854776000}`,
    `${J(expandPrecision17(0.1))} ${0.10000000000000001 === 0.1} / ${J(expandPrecision17(2 ** 63))} ${2 ** 63 % 1000} ${2 ** 63 === 9223372036854776000}`,
    `${J(writeNumber(0.1, 0, 1e18))} ${0.10000000000000001 === 0.1} / ${J(writeNumber(2 ** 63, 0, 1e18))} ${2 ** 63 % 1000} ${2 ** 63 === 9223372036854776000}`,
  ],
  7: () => {
    const keep = (x: number) => (sameValue(x, -0) ? '-0' : String(x))
    const folded = (s: string) => {
      const v = Number(s)
      return v === 0 ? 0 : v
    }
    const line1 = (f: (x: number) => string) => [-0, -0, -0].map((x) => J(f(x))).join(' ')
    return [
      `${line1(keep)} / ${sameValue(Number('-0'), -0)} ${sameValue(Number(keep(-0)), -0)}`,
      `${line1(String)} / ${sameValue(folded('-0'), -0)} ${sameValue(folded(String(-0)), -0)}`,
      `${line1(String)} / ${sameValue(Number('-0'), -0)} ${sameValue(-0, -0)}`,
    ]
  },
}

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 7개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes).toHaveLength(7)
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it('정답 위치(answer)가 mdx와 같다', () => {
    expect(quizzes.map((x) => x.answer)).toEqual([1, 1, 0, 2, 1, 2, 0])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지는 실제 출력이고 선택지에 중복이 없다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    expect(quiz.choices).toHaveLength(4)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 오답 선택지는 모델 계산 값 3개와 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = WRONG[n]()
    expect(fromModels).toHaveLength(3)
    expect(new Set(fromModels)).toEqual(new Set(wrong))
    for (const m of fromModels) expect(m, `모델 출력은 정답과 달라야 한다`).not.toBe(answerText(n))
  })

  it('예제 5: 올바른 경계 (1e-6, 1e21)의 모델 표기는 expectedOutput과 같다', () => {
    expect(ex5Text(1e-6, 1e21)).toBe(answerText(5))
  })

  it('예제 6: 지수 모델의 표기는 toExponential()과 같고 17자리 모델은 toPrecision(17)의 숫자열이다', () => {
    expect(writeNumber(2 ** 63, 0, 1e18)).toBe((2 ** 63).toExponential())
    expect((0.1).toPrecision(17)).toBe('0.10000000000000001')
    expect((2 ** 63).toPrecision(17)).toBe('9.2233720368547758e+18')
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('정리표 1: 문자열을 숫자로 읽는 규칙', () => {
  const rows = tableBody(mdx, ['형태', '식', '결과'])

  it('행이 11개이다', () => {
    expect(rows).toHaveLength(11)
  })

  it.each(Array.from({ length: 11 }, (_, i) => i))(
    '행 %i: 결과 칸이 식을 실행한 값과 같다',
    (i) => {
      expect(String(runInNewContext(rows[i][1], {}))).toBe(rows[i][2])
    },
  )
})

describe('정리표 2: 숫자를 문자열로 쓰는 규칙', () => {
  const rows = tableBody(mdx, ['경우', '식', '결과'])

  it('행이 8개이다', () => {
    expect(rows).toHaveLength(8)
  })

  it.each(Array.from({ length: 8 }, (_, i) => i))(
    '행 %i: 결과 칸이 JSON.stringify(식의 값)과 같다',
    (i) => {
      expect(JSON.stringify(runInNewContext(rows[i][1], {}))).toBe(rows[i][2])
    },
  )
})

describe('결과 표', () => {
  const rows = tableBody(mdx, ['예제', '결과'])

  it('행이 7개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(7)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })

  it('region 래퍼의 aria-label이 표 3개에 있다', () => {
    expect(mdx.match(/role="region"/g)).toHaveLength(3)
    for (const label of [
      '문자열을 숫자로 읽는 규칙 정리표',
      '숫자를 문자열로 쓰는 규칙 정리표',
      '예제 결과 표',
    ]) {
      expect(mdx).toMatch(
        new RegExp(
          `role="region"\\s+aria-label="${label}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })
})

// --- 메타와 본문 조건 ----------------------------------------------------------------------------

describe('메타', () => {
  it('summary는 160자 이하이고 summary·tags·title에 "객체"가 없다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('goals에 백틱이 없고 reviewedAt은 사용자 승인일이다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.reviewedAt).toBe('2026-12-03')
  })

  it('related와 prerequisites slug가 레지스트리에 있다', () => {
    const slugs = new Set(listConcepts().map((c) => c.slug))
    for (const slug of concept.related) expect(slugs.has(slug), slug).toBe(true)
    for (const p of concept.prerequisites) expect(slugs.has(p.slug), p.slug).toBe(true)
  })
})

describe('본문 조건', () => {
  it("'부록 B'가 없다", () => {
    expect(mdx).not.toContain('부록 B')
  })

  it('도입 첫 문단에 _와 *가 없다', () => {
    const first = mdx.split(/\n\s*\n/)[0]
    expect(first.length).toBeGreaterThan(0)
    expect(first).not.toMatch(/[_*]/)
  })

  it('h3 제목 순서가 계획과 같다', () => {
    expect([...mdx.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      '문자열 전체가 숫자 문법에 맞아야 한다',
      '부호는 10진 표기에만 붙는다',
      '소스 코드의 숫자 리터럴과는 다른 문법이다',
      '숫자는 자릿수가 가장 적은 숫자열로 쓴다',
      '지수 표기로 바뀌는 경계는 자릿수의 위치가 정한다',
      "-0은 '0'이 된다",
      '두 방향의 규칙 정리하기',
      '이 페이지가 다루지 않는 것',
      '예제 1: 접두사 표기와 부호',
      '예제 2: 공백, 소수점, 지수가 있는 10진 문자열',
      '예제 3: 리터럴 문법과 문자열 문법이 갈리는 곳: 구분자와 Infinity',
      '예제 4: 앞자리 0: 레거시 8진수 리터럴과 문자열',
      '예제 5: 지수 표기로 바뀌는 경계',
      '예제 6: 출력은 자릿수가 가장 적은 숫자열이다',
      "예제 7: -0은 '0'이 된다",
      '결과 표',
      '예제 1',
      '예제 2',
      '예제 3',
      '예제 4',
      '예제 5',
      '예제 6',
      '예제 7',
      '흔한 오해',
    ])
  })

  it('parseInt는 본문 전체에서 한 문단에만 나온다', () => {
    const paragraphs = mdx.split(/\n\s*\n/).filter((p) => p.includes('parseInt'))
    expect(paragraphs).toHaveLength(1)
  })
})

describe('연결 4곳', () => {
  const PHRASE = '숫자와 문자열의 변환 규칙 개념에서 다룹니다'

  it.each([
    ['type-coercion', typeCoercion],
    ['number-type', numberType],
    ['bigint', bigint],
  ])('%s: simplifications에 문장이 있고 related에 slug가 있다', (_, meta) => {
    expect(meta.simplifications.some((s) => s.includes(PHRASE))).toBe(true)
    expect(meta.related).toContain('number-string-conversion')
  })

  it('global-object 본문에 링크가 있다', () => {
    const globalObject = readFileSync(join(dir, '..', 'global-object', 'content.mdx'), 'utf8')
    expect(globalObject).toContain('](/concepts/number-string-conversion)')
  })
})
