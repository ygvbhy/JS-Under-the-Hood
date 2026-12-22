import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { exampleFilesByNumber } from '../../../tests/helpers/result-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept } from './meta'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const testSource = readFileSync(join(dir, 'concept.test.ts'), 'utf8')
const EXAMPLE_IDS = [
  'dot-line-terminator',
  'anchors-multiline',
  'ignore-case',
  'unicode-dot',
  'unicode-class',
  'flags',
]
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput

// 이스케이프 글자는 이 상수를 이어 붙여 만든다(도구 입력에서 실제 문자로 풀리는 사고를 막으려고
// 이 파일 소스에는 백슬래시 다음에 u가 오는 글자를 직접 쓰지 않는다).
const BS = '\\'
const NL = String.fromCharCode(10)
const KELVIN_ESC = `${BS}u212A`
const LONG_S_ESC = `${BS}u017F`
const E_ACUTE_ESC = `${BS}u00E9`
const E_ACUTE_UP_ESC = `${BS}u00C9`
const SMILE = String.fromCodePoint(0x1f600)
const SHARP_S = String.fromCharCode(0xdf)
const GA = String.fromCharCode(0xac00)
const q = (s: string) => `'${s}'`

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 계획의 순서와 파일 이름으로 등록되어 있고 본문의 file= 순서와 같다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual(EXAMPLE_IDS)
    expect(concept.examples.map((e) => e.file)).toEqual(EXAMPLE_IDS.map((id) => `${id}.js`))
    expect([...exampleFilesByNumber(mdx).values()]).toEqual(concept.examples.map((e) => e.file))
  })

  it('예제 파일에 eval이 없고 지시어가 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\beval\b/)
      expect(code.startsWith(STRICT), e.file).toBe(false)
      expect(code.match(/^\s*['"]use strict['"]/gm) ?? [], e.file).toHaveLength(0)
    }
  })

  it('비ASCII 글자는 이모지, 가, ß뿐이고 나머지는 이스케이프 글자 그대로 파일에 있다', () => {
    const allowed = new Set([SMILE, GA, SHARP_S])
    for (const e of concept.examples) {
      const code = readExample(e.file)
      for (const ch of code) {
        if (ch.codePointAt(0)! > 127)
          expect(allowed.has(ch), `${e.file}: U+${ch.codePointAt(0)!.toString(16)}`).toBe(true)
      }
      expect(code, e.file).not.toContain('\t')
      expect(code.endsWith('\n') && !code.endsWith('\n\n'), e.file).toBe(true)
    }
    const escapes: Record<number, string[]> = {
      1: [`${BS}u2028`, `${BS}u2029`, `${BS}u0085`, `${BS}n`, `${BS}r`, `${BS}t`],
      2: [`${BS}u2028`, `${BS}n`],
      3: [KELVIN_ESC, LONG_S_ESC, E_ACUTE_ESC, E_ACUTE_UP_ESC],
      4: [`${BS}u{1F468}`, `${BS}u200D`, `${BS}u{1F469}`, `${BS}u{1F467}`],
      5: [`${BS}uD83D`, `${BS}uDE00`],
    }
    for (const [n, list] of Object.entries(escapes)) {
      for (const esc of list) expect(src(Number(n)), `예제 ${n}`).toContain(esc)
    }
    expect(src(3)).toContain(SHARP_S)
    expect(src(4)).toContain(SMILE)
    expect(src(4)).toContain(GA)
    expect(src(5)).toContain(SMILE)
  })
})

// --- 실행 도구 ---------------------------------------------------------------------------------------

type Run = { lines: string[]; thrown: string | null }

function runModel(code: string): Run {
  const out: string[] = []
  const sandbox = { console: { log: (...a: unknown[]) => out.push(format(...a)) } }
  try {
    runInNewContext(code, sandbox, { timeout: 2000 })
  } catch (e) {
    return { lines: out, thrown: (e as Error).name }
  }
  return { lines: out, thrown: null }
}

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count = 1): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

describe("'use strict'; 접두 검사", () => {
  it.each(NUMBERS)('예제 %i: 붙여도 출력이 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 틀린 모델 -------------------------------------------------------------------------------------
// 예제 파일 원문을 명시 치환(치환 횟수를 단언)한 코드를 실행해 출력을 얻는다.
// 출력은 하드코딩하지 않고 실행으로 얻으며, 퀴즈의 오답은 이 출력과 같아야 한다.
// quiz: false는 출력만 단언하고 퀴즈 오답에는 쓰지 않는 모델이다(본문 문장에만 쓴다).

type Model = { name: string; apply: (code: string) => string; quiz?: false }

// 예제 3에서 i가 붙은 test 9곳을 각각 횟수 1로 바꾼다. method는 양쪽에 적용할 변환이다.
const CASE_SITES: { pattern: string; flags: string; text: string }[] = [
  { pattern: 'abc', flags: 'i', text: 'ABC' },
  { pattern: 'ABC', flags: 'i', text: 'abc' },
  { pattern: E_ACUTE_ESC, flags: 'i', text: E_ACUTE_UP_ESC },
  { pattern: 'k', flags: 'i', text: KELVIN_ESC },
  { pattern: 'k', flags: 'iu', text: KELVIN_ESC },
  { pattern: 's', flags: 'i', text: LONG_S_ESC },
  { pattern: 's', flags: 'iu', text: LONG_S_ESC },
  { pattern: SHARP_S, flags: 'i', text: 'SS' },
  { pattern: SHARP_S, flags: 'iu', text: 'SS' },
]
const caseModel = (method: string) => (code: string) =>
  CASE_SITES.reduce(
    (acc, s) =>
      rep(
        acc,
        `/${s.pattern}/${s.flags}.test(${q(s.text)})`,
        `${q(s.text)}.${method}().includes(${q(s.pattern)}.${method}())`,
      ),
    code,
  )

const MODELS: Record<number, Model[]> = {
  1: [
    {
      name: 'M1: .은 \\n만 빼고 매치한다',
      apply: (c) => rep(c, '/a.b/.test', `/a[^${BS}n]b/.test`, 6),
    },
    {
      name: 'M2: .은 NEL을 포함한 다섯 문자를 뺀다',
      apply: (c) =>
        rep(c, '/a.b/.test', `/a[^${BS}n${BS}r${BS}u2028${BS}u2029${BS}u0085]b/.test`, 6),
    },
  ],
  2: [
    {
      name: 'N1: m 플래그가 .도 줄바꿈과 매치시킨다',
      apply: (c) => rep(c, '/a.b/m.', '/a.b/ms.'),
    },
    {
      name: 'N2: $는 문자열 끝의 줄바꿈 바로 앞에서도 매치한다',
      apply: (c) => rep(c, `/a$/.test('a${BS}n')`, `/a(?=${BS}n?$)/.test('a${BS}n')`),
    },
  ],
  3: [
    { name: 'I1: i 플래그는 양쪽을 toLowerCase해 비교한다', apply: caseModel('toLowerCase') },
    {
      name: 'I2: i 플래그는 문자열 전체를 toUpperCase해 비교한다',
      apply: caseModel('toUpperCase'),
      quiz: false,
    },
    {
      name: 'I3: u는 i의 비교 방식을 바꾸지 않는다',
      apply: (c) => rep(c, '/iu.', '/i.', 3),
    },
    {
      name: 'I4: u 없는 i도 toUpperCase 결과를 예외 없이 쓴다',
      apply: (c) =>
        rep(
          c,
          `/s/i.test(${q(LONG_S_ESC)})`,
          `${q(LONG_S_ESC)}.toUpperCase() === 's'.toUpperCase()`,
        ),
      quiz: false,
    },
    {
      name: 'I5: u 없는 i는 ASCII만 대소문자를 무시한다',
      apply: (c) =>
        rep(
          c,
          `/${E_ACUTE_ESC}/i.test(${q(E_ACUTE_UP_ESC)})`,
          `${q(E_ACUTE_UP_ESC)} === ${q(E_ACUTE_ESC)}`,
        ),
      quiz: false,
    },
  ],
  4: [
    {
      name: 'U1: .은 u 없이도 코드 포인트 하나와 매치한다',
      apply: (c) => {
        let code = rep(c, '/^.$/.test(smile)', '/^.$/u.test(smile)')
        code = rep(code, '/^..$/.test(', '/^..$/u.test(')
        code = rep(code, 'match(/./)', 'match(/./u)')
        return rep(code, `/^.$/.test(${q(GA)})`, `/^.$/u.test(${q(GA)})`)
      },
    },
    {
      name: 'U3: u는 .의 매치 단위를 바꾸지 않는다',
      apply: (c) => rep(rep(rep(c, '/u.', '/.', 4), '/./u)', '/./)'), '/./gu)', '/./g)'),
    },
    {
      name: 'G: u가 있으면 .은 화면에 보이는 한 글자(자소 클러스터)와 매치한다',
      apply: (c) => rep(rep(c, '/^.$/u.test(family)', 'true'), 'family.match(/./gu).length', '1'),
      quiz: false,
    },
  ],
  5: [
    {
      name: 'C1: u 없이도 문자 클래스는 이모지 하나를 담는다',
      apply: (c) => {
        let code = rep(c, `/^[${SMILE}]$/.test(`, `/^[${SMILE}]$/u.test(`)
        code = rep(code, `/^[${SMILE}]+$/.test(smile)`, `/^[${SMILE}]+$/u.test(smile)`)
        code = rep(code, `/^[${SMILE}]+$/.test('`, `/^[${SMILE}]+$/u.test('`)
        return rep(code, `/[${SMILE}]/.test('`, `/[${SMILE}]/u.test('`)
      },
    },
    {
      name: 'C2: u는 문자 클래스에 영향이 없다',
      apply: (c) => rep(c, '/u.test', '/.test', 3),
    },
  ],
  6: [
    {
      name: 'F1: flags는 쓴 순서 그대로다',
      apply: (c) =>
        rep(
          rep(c, 're.flags,', "'yusmig',"),
          "new RegExp('a', flags).flags",
          "(new RegExp('a', flags), flags)",
        ),
    },
    {
      name: 'F4: 중복 플래그는 하나로 합쳐진다',
      apply: (c) =>
        rep(c, "new RegExp('a', flags)", "new RegExp('a', [...new Set(flags)].join(''))"),
    },
  ],
}

const answerText = (n: number) => expectedOf(n).join(' / ')
function modelRun(n: number, m: Model): Run {
  const run = runModel(m.apply(src(n)))
  expect(run.thrown, m.name).toBeNull()
  return run
}
const modelText = (n: number, m: Model) => modelRun(n, m).lines.join(' / ')

describe('틀린 모델', () => {
  it('치환 없이 같은 실행기로 돌리면 expectedOutput과 같다(실행기 대조)', () => {
    for (const n of NUMBERS) {
      const run = runModel(src(n))
      expect(run.thrown, `예제 ${n}`).toBeNull()
      expect(run.lines, `예제 ${n}`).toEqual(expectedOf(n))
    }
  })

  it('치환 모델은 16개이다(본문 근거만인 flags getter 모델은 치환이 아니다)', () => {
    expect(NUMBERS.flatMap((n) => MODELS[n])).toHaveLength(16)
  })

  for (const n of NUMBERS) {
    it.each(MODELS[n].map((m) => [m.name, m] as const))(
      `예제 ${n} %s: 출력이 정답과 다르다`,
      (_name, m) => {
        expect(modelText(n, m)).not.toBe(answerText(n))
      },
    )
  }

  // 실행으로 얻은 모델 출력이 계획의 값과 같은지 확인한다.
  it('모델 출력이 계획 3절의 값과 같다', () => {
    const out = (n: number, i: number) => modelText(n, MODELS[n][i])
    expect(out(1, 0)).toBe('false true / true true true / true true')
    expect(out(1, 1)).toBe('false true / false false false / false true')
    expect(out(2, 0)).toBe('false true false true / true false true / ["a","b","c"]')
    expect(out(2, 1)).toBe('false true false true / false true true / ["a","b","c"]')
    expect(out(3, 0)).toBe(
      'false true true true / true true k true / false false S / false false SS',
    )
    expect(out(3, 1)).toBe('false true true true / false false k true / true true S / true true SS')
    expect(out(3, 2)).toBe(
      'false true true true / false false k true / false false S / false false SS',
    )
    expect(out(3, 3)).toBe(
      'false true true true / false true k true / true true S / false false SS',
    )
    expect(out(3, 4)).toBe(
      'false true true false / false true k true / false true S / false false SS',
    )
    expect(out(4, 0)).toBe('2 true true / false false / 2 2 / true true / false 5')
    expect(out(4, 1)).toBe('2 false false / true true / 1 1 / true true / false 8')
    expect(out(4, 2)).toBe('2 false true / true false / 1 2 / true true / true 1')
    expect(out(5, 0)).toBe('true true / true false / false false false')
    expect(out(5, 1)).toBe('false false / true true / true true true')
    expect(out(6, 0)).toBe(
      'yusmig a true false / false function / gsy / sm SyntaxError SyntaxError',
    )
    expect(out(6, 1)).toBe('gimsuy a true false / false function / gsy / ms g SyntaxError')
  })

  it('I2·I4(본문 문장의 모델)의 출력이 본문 문장과 맞는다', () => {
    const lines = (i: number) => modelRun(3, MODELS[3][i]).lines
    const i1 = lines(0)
    const i2 = lines(1)
    const i4 = lines(3)
    // I1: 켈빈 기호가 'k'와 같아져 둘째 줄 첫 값이 true
    expect(i1[1].split(' ')[0]).toBe('true')
    expect(mdx).toContain(
      '양쪽을 `toLowerCase`해 비교한다면 둘째 줄의 첫 값이 `true`였을 것입니다.',
    )
    expect(mdx).toContain("이 글자는 `'k'`와 같아졌을 것입니다")
    // I2: 셋째·넷째 줄이 모두 true라서 실제 출력(false)이 이 모델을 배제한다
    expect(i2[2]).toBe('true true S')
    expect(i2[3]).toBe('true true SS')
    expect(mdx).toContain('이 줄은 문자열 전체를 `toUpperCase`해 비교하는 규칙을 배제하지만')
    // I4: 셋째 줄 첫 값만 true가 된다
    expect(i4[2]).toBe('true true S')
    expect(i4.slice(0, 2)).toEqual(['false true true true', 'false true k true'])
    expect(mdx).toContain('이 결과를 그대로 쓰는 규칙이었다면 셋째 줄 첫 값이 `true`였을 것입니다.')
    // I5: 첫 줄 넷째 값만 false가 된다
    expect(modelRun(3, MODELS[3][4]).lines[0]).toBe('false true true false')
    expect(mdx).toContain(
      '예외 없이 `toUpperCase` 결과를 그대로 쓰는 규칙이었다면 매치했을 것입니다.',
    )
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
  it('퀴즈가 예제 1~6마다 하나씩 6개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    expect([...exampleFilesByNumber(mdx).keys()]).toEqual(NUMBERS)
  })

  it('선택지와 정답 위치가 계획과 같다', () => {
    expect(quizzes.map((x) => x.choices)).toEqual([
      [
        'false true / true true true / true true',
        'false true / false false false / true true',
        'false true / false false false / false true',
      ],
      [
        'false true false true / false false true / ["a","b","c"]',
        'false true false true / true false true / ["a","b","c"]',
        'false true false true / false true true / ["a","b","c"]',
      ],
      [
        'false true true true / true true k true / false false S / false false SS',
        'false true true true / false false k true / false false S / false false SS',
        'false true true true / false true k true / false true S / false false SS',
      ],
      [
        '2 false false / true true / 1 1 / true true / false 8',
        '2 false true / true false / 1 2 / true true / false 5',
        '2 true true / false false / 2 2 / true true / false 5',
      ],
      [
        'false true / true true / false true false',
        'true true / true false / false false false',
        'false false / true true / true true true',
      ],
      [
        'yusmig a true false / false function / gsy / sm SyntaxError SyntaxError',
        'gimsuy a true false / false function / gsy / ms g SyntaxError',
        'gimsuy a true false / false function / gsy / ms SyntaxError SyntaxError',
      ],
    ])
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 0, 2])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지는 실제 출력이고 선택지에 중복이 없다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    expect(quiz.answer).toBeLessThan(quiz.choices.length)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 오답 선택지 집합은 모델 출력 집합과 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].filter((m) => m.quiz !== false).map((m) => modelText(n, m))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
    expect(fromModels).toHaveLength(wrong.length)
  })

  it('예제 3·4 퀴즈 explanation이 U+00E9 줄과 가족 이모지 줄이 배제하는 모델을 짚는다', () => {
    const e3 = quizzes.find((x) => x.example === 3)!.block
    const e4 = quizzes.find((x) => x.example === 4)!.block
    expect(e3).toContain('ASCII 글자만 대소문자를 무시한다고 보는 모델은 배제됩니다')
    expect(e4).toContain('화면에 보이는 한 글자 단위로 본다고 하는 모델은 배제됩니다')
  })

  it('정답 위치(answer)가 예제마다 모두 같지는 않다', () => {
    expect(new Set(quizzes.map((x) => x.answer)).size).toBeGreaterThan(1)
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없고 오답 모델을 짚는다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      expect(x.block, `예제 ${x.example}`).toContain('모델')
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  const rows = tableBody(mdx, ['예제', '결과'])

  it('행이 6개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(6)
    rows.forEach((r, i) => {
      expect(r[0]).toMatch(new RegExp(`^예제 ${i + 1}: `))
      expect(r[1]).toBe(expectedOf(i + 1).join(' / '))
    })
  })
})

describe('플래그 표', () => {
  const rows = tableBody(mdx, ['플래그', 'getter', '바꾸는 것', '다루는 곳'])

  it('행이 8개이고 첫 열이 flags getter의 순서 dgimsuvy이다', () => {
    expect(rows).toHaveLength(8)
    expect(rows.map((r) => r[0]).join('')).toBe('dgimsuvy')
    expect(rows.map((r) => r[1])).toEqual([
      'hasIndices',
      'global',
      'ignoreCase',
      'multiline',
      'dotAll',
      'unicode',
      'unicodeSets',
      'sticky',
    ])
    expect(rows.map((r) => r[3])).toEqual([
      '다루지 않음',
      '정규 표현식의 g 플래그',
      '예제 3',
      '예제 2',
      '예제 1',
      '예제 3·4·5',
      '다루지 않음',
      '정규 표현식의 g 플래그',
    ])
    expect(rows[5][2]).toBe(
      '패턴과 문자열의 한 칸을 코드 포인트로 보고, i의 비교 규칙을 simple case folding으로 바꾼다. 패턴 문법도 달라진다(코드 포인트 이스케이프와 유니코드 속성 이스케이프를 쓸 수 있고 부록 B의 웹 호환 문법은 쓸 수 없음, 이 페이지에서는 다루지 않음)',
    )
    // tableBody는 칸 안의 JSX 조각을 공백으로 잇는다(렌더 결과에는 공백이 없다)
    expect(rows[3][2]).toBe('^ 는 줄 끝 문자 바로 뒤, $ 는 바로 앞에서도 성공한다')
  })
})

describe('표 마크업', () => {
  it('표가 region 래퍼 안에 있고 칸에 <가 없다', () => {
    expect(mdx.match(/role="region"/g)).toHaveLength(2)
    expect(mdx.match(/좁은 화면에서는 가로로 스크롤할 수 있습니다/g)).toHaveLength(2)
    for (const m of mdx.matchAll(/^[ \t]*<table\b[\s\S]*?<\/table>/gm)) {
      expect(m[0]).not.toMatch(/\{\s*['"`][^'"`]*</)
    }
  })
})

// --- 본문이 근거로 쓰는 실행 사실 ---------------------------------------------------------------------

describe('본문의 실행 근거', () => {
  // 식 하나를 새 컨텍스트에서 평가해 JSON 문자열 또는 예외 이름을 돌려준다.
  // 줄 끝 문자 같은 글자는 sandbox 변수로 넘긴다(소스에 이스케이프 글자를 쓰지 않으려고).
  const sandbox = () => ({
    NL,
    VT: String.fromCharCode(0x0b),
    FF: String.fromCharCode(0x0c),
    KELVIN: String.fromCharCode(0x212a),
    SMILE,
    ZWJ_FAMILY: String.fromCodePoint(0x1f468, 0x200d, 0x1f469, 0x200d, 0x1f467),
    CR: String.fromCharCode(0x0d),
    LS: String.fromCharCode(0x2028),
    PS: String.fromCharCode(0x2029),
    BS,
  })
  const probe = (expr: string) =>
    runInNewContext(`try { JSON.stringify(${expr}); } catch (e) { e.name; }`, sandbox()) as
      string | undefined

  it('세로 탭과 폼 피드도 .이 매치한다(줄 끝 문자가 아니다)', () => {
    expect(probe("/a.b/.test('a' + VT + 'b')")).toBe('true')
    expect(probe("/a.b/.test('a' + FF + 'b')")).toBe('true')
    expect(mdx).toContain(`${BS}u000B`)
    expect(mdx).toContain(`${BS}u000C`)
  })

  it('s 플래그가 있으면 .이 CR·LS·PS와도 매치한다(예제 1이 보이지 않는 세 문자)', () => {
    for (const ch of ['CR', 'LS', 'PS']) {
      expect(probe(`/a.b/.test('a' + ${ch} + 'b')`)).toBe('false')
      expect(probe(`/a.b/s.test('a' + ${ch} + 'b')`)).toBe('true')
    }
  })

  it('u가 있으면 패턴 문법이 달라진다(플래그 표 u행)', () => {
    expect(probe("new RegExp(BS + 'u{3}').test('uuu')")).toBe('true')
    expect(probe("new RegExp(BS + 'u{3}', 'u').test(String.fromCharCode(3))")).toBe('true')
    expect(probe("new RegExp(BS + 'p{L}').test('p{L}')")).toBe('true')
    expect(probe("new RegExp(BS + 'p{L}', 'u').test('a')")).toBe('true')
    expect(probe("new RegExp(BS + '-').test('-')")).toBe('true')
    expect(probe("new RegExp(BS + '-', 'u')")).toBe('SyntaxError')
  })

  it('v의 문자 클래스는 코드 포인트 여러 개로 된 문자열과도 매치하고 v를 쓴 정규식의 unicode는 false이다', () => {
    expect(probe("new RegExp('^' + BS + 'p{RGI_Emoji}$', 'v').test(ZWJ_FAMILY)")).toBe('true')
    expect(probe("new RegExp('^' + BS + 'p{RGI_Emoji}$', 'u')")).toBe('SyntaxError')
    expect(probe("new RegExp('^[' + BS + 'q{abc}]$', 'v').test('abc')")).toBe('true')
    expect(probe('[/a/v.unicode, /a/v.unicodeSets]')).toBe('[false,true]')
  })

  it('m이 없어도 있어도 끝 줄바꿈 앞의 $ 동작이 본문과 같다', () => {
    expect(probe("/x$/m.test('x' + NL)")).toBe('true')
    expect(probe("/x$/.test('x' + NL)")).toBe('false')
  })

  it('ZWJ 가족 이모지는 코드 포인트 5개라 /^.$/u는 false이고 match(/./gu)는 5개이다', () => {
    expect(probe('/^.$/u.test(ZWJ_FAMILY)')).toBe('false')
    expect(probe('ZWJ_FAMILY.match(/./gu).length')).toBe('5')
    expect(probe('ZWJ_FAMILY.length')).toBe('8')
  })

  it('본문 가족 이모지 이스케이프 문자열이 예제 4의 family 리터럴과 글자까지 같다', () => {
    const literal = src(4).match(/const family = '([^']*)'/)![1]
    expect(literal).toBe(
      [`${BS}u{1F468}`, `${BS}u200D`, `${BS}u{1F469}`, `${BS}u200D`, `${BS}u{1F467}`].join(''),
    )
    expect(mdx).toContain(`\`'${literal}'\`는 화면에는 한 글자처럼 보이지만`)
    expect(runInNewContext(`'${literal}'`)).toBe(sandbox().ZWJ_FAMILY)
  })

  it('v 플래그에서도 .은 코드 포인트 하나와 매치하고 u와 v를 함께 주면 SyntaxError이다', () => {
    expect(probe('/^.$/v.test(SMILE)')).toBe('true')
    expect(probe("new RegExp('a', 'uv')")).toBe('SyntaxError')
  })

  it('[a-z]는 켈빈 기호와 i만으로는 매치하지 않고 iu에서는 매치한다', () => {
    expect(probe('/[a-z]/i.test(KELVIN)')).toBe('false')
    expect(probe('/[a-z]/iu.test(KELVIN)')).toBe('true')
  })

  it('dotAll은 RegExp.prototype에서 undefined이고 보통 객체에 getter를 부르면 TypeError이다', () => {
    expect(probe('RegExp.prototype.dotAll')).toBeUndefined()
    expect(probe("typeof RegExp.prototype.dotAll === 'undefined'")).toBe('true')
    expect(probe("Object.getOwnPropertyDescriptor(RegExp.prototype, 'dotAll').get.call({})")).toBe(
      'TypeError',
    )
    expect(probe("Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags').get.call(1)")).toBe(
      'TypeError',
    )
  })

  it('d 플래그의 indices는 매치의 시작·끝 위치이다', () => {
    expect(probe("/b/d.exec('ab').indices")).toBe('[[1,2]]')
  })

  it('패턴 수정자는 패턴 일부의 값만 바꾸고 flags는 그대로이다(ES2025, 다루지 않는 것)', () => {
    expect(probe("/a(?s:.)b/.test('a' + NL + 'b')")).toBe('true')
    expect(probe('/a(?s:.)b/.flags')).toBe('""')
    expect(probe("/(?m:^b)/.test('a' + NL + 'b')")).toBe('true')
    expect(probe("/(?i:k)/.test('K')")).toBe('true')
    expect(probe("/(?-i:a)/i.test('A')")).toBe('false')
  })

  it('본문이 가리키는 확인용 코드 문구가 본문에 있다', () => {
    expect(mdx).toContain('확인용 코드')
    expect(mdx).toContain("`new RegExp('a', 'uv')`")
  })
})

// --- 결과와 이유의 모델 문장 ------------------------------------------------------------------------

// "결과와 이유"의 "### 예제 N" 절에서 "모델이라면 …" 문장을 모두 찾아, 문장이 말하는 줄의 값이
// 해당 틀린 모델의 실행 출력의 같은 줄과 같은지 대조한다. 문장의 순서는 본문에 나오는 순서다.
describe('결과와 이유의 모델 문장', () => {
  const resultSection = mdx.slice(mdx.indexOf('## 결과와 이유'))
  const subsection = (n: number) => {
    const m = resultSection.match(
      new RegExp(`^### 예제 ${n}$([\\s\\S]*?)(?=^### |^## |(?![\\s\\S]))`, 'm'),
    )
    expect(m, `예제 ${n} 절`).not.toBeNull()
    return m![1]
  }
  const ORDINAL: Record<string, number> = {
    첫: 0,
    둘째: 1,
    셋째: 2,
    넷째: 3,
    다섯째: 4,
    마지막: -1,
  }
  // [MODELS[n]의 인덱스, 모델 앞 문장 끝에 있어야 하는 구절] — 본문에 나오는 순서
  const SENTENCES: Record<number, [number, string][]> = {
    1: [
      [0, 'LF 하나뿐이라고 보는 '],
      [1, 'NEL까지 줄 끝 문자라고 보는 '],
    ],
    2: [
      [0, '`.`도 바꾼다고 보는 '],
      [1, '끝의 줄바꿈 앞에서도 성공한다고 보는 '],
    ],
    3: [
      [4, 'ASCII 글자만 대소문자를 무시하는 '],
      [0, '`toLowerCase`해 비교하는 '],
      [1, '`toUpperCase`해 비교하는 '],
      [2, '비교 방식을 바꾸지 않는다는 '],
    ],
    4: [
      [1, '매치 단위를 바꾸지 않는다는 '],
      [0, '코드 포인트 하나와 매치한다는 '],
      [2, '(자소 클러스터)와 매치한다는 '],
    ],
    5: [
      [0, '이모지 하나를 담는다고 보는 '],
      [1, '문자 클래스에 영향이 없다는 '],
    ],
    6: [
      [0, '쓴 순서 그대로라는 '],
      [1, '하나로 합쳐진다는 '],
    ],
  }

  it.each(NUMBERS)('예제 %i: 모델 문장의 줄 값이 모델 실행 출력의 같은 줄과 같다', (n) => {
    const parts = subsection(n).split('모델이라면')
    const expected = SENTENCES[n]
    expect(parts.length - 1).toBe(expected.length)
    expected.forEach(([modelIndex, phrase], i) => {
      expect(parts[i].endsWith(phrase), `예제 ${n} 문장 ${i + 1}: ${phrase}`).toBe(true)
      let tail = parts[i + 1]
      const end = tail.indexOf('입니다.')
      if (end >= 0) tail = tail.slice(0, end)
      const pairs = [...tail.matchAll(/(첫|둘째|셋째|넷째|다섯째|마지막) 줄이 `([^`]+)`/g)]
      expect(pairs.length, `예제 ${n} 문장 ${i + 1}`).toBeGreaterThan(0)
      const lines = modelRun(n, MODELS[n][modelIndex]).lines
      for (const [, ordinal, value] of pairs) {
        const idx = ORDINAL[ordinal] < 0 ? lines.length - 1 : ORDINAL[ordinal]
        expect(value, `예제 ${n} 문장 ${i + 1}: ${ordinal} 줄`).toBe(lines[idx])
        // 정답 출력과 같은 줄이면 그 모델을 구별하지 못하는 값이다
        expect(value, `예제 ${n} 문장 ${i + 1}: 정답과 달라야 한다`).not.toBe(
          expectedOf(n)[idx < 0 ? 0 : idx],
        )
      }
    })
  })
})

// --- 메타와 본문 조건 ----------------------------------------------------------------------------

describe('메타와 본문 조건', () => {
  it('summary에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('order는 291이고 summary는 160자 이하이며 category는 objects, reviewedAt은 2026-11-30이다', () => {
    expect(concept.order).toBe(291)
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-11-30')
  })

  it('goals가 4개이고 백틱이 없으며 simplifications가 7개이다', () => {
    expect(concept.goals).toHaveLength(4)
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.simplifications).toHaveLength(7)
  })

  it('선수 개념과 관련 개념이 계획과 같다', () => {
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'regexp-lastindex',
      'string-utf16',
      'property-attributes',
    ])
    expect(concept.related).toEqual([
      'regexp-lastindex',
      'string-utf16',
      'match-all',
      'string-replace-split',
      'property-attributes',
      'prototype-chain',
      'regexp-capture-groups',
      'regexp-word-boundary',
    ])
  })

  it('영어 인용문은 Canonicalize NOTE의 한 문장뿐이다', () => {
    const quotes = [...mdx.matchAll(/^> (\S.*)$/gm)].map((m) => m[1])
    expect(quotes).toEqual([
      'The simple mapping always maps to a single code point, so it does not map, for example, ß (U+00DF LATIN SMALL LETTER SHARP S) to ss or SS.',
    ])
  })

  it('독자용 본문에 "테스트"와 eval이 없고 문단이 import·export로 시작하지 않는다', () => {
    expect(mdx).not.toContain('테스트')
    expect(mdx).not.toMatch(/\beval\b/)
    expect(mdx).not.toMatch(/^(import|export)\b/m)
  })

  it('content.mdx와 concept.test.ts에 줄 끝 문자·NEL·ZWJ·켈빈 기호 같은 글자가 실제 문자로 없다', () => {
    const chars = [0x2028, 0x2029, 0x0085, 0x200d, 0x212a, 0x017f, 0xe9, 0xc9, 0x0b, 0x0c].map(
      (c) => String.fromCodePoint(c),
    )
    for (const [name, text] of [
      ['content.mdx', mdx],
      ['concept.test.ts', testSource],
    ] as const) {
      for (const ch of chars) {
        expect(text.includes(ch), `${name}: U+${ch.codePointAt(0)!.toString(16)}`).toBe(false)
      }
    }
  })

  it('동작 원리의 h3 7개가 계획과 같다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect([...section.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      '.은 줄 끝 문자를 뺀 문자와 매치한다',
      'm 플래그는 ^와 $가 성공하는 위치만 바꾼다',
      'i 플래그는 비교하기 전에 글자를 바꾼다',
      'u 플래그는 한 칸을 코드 포인트로 바꾼다',
      'u가 없으면 문자 클래스도 코드 유닛을 담는다',
      'flags는 정해진 순서로 만든 문자열이다',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('동작 원리에 계획의 링크 4종이 있고 도입에 error-handling 링크가 있다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    for (const link of [
      '[정규 표현식의 g 플래그](/concepts/regexp-lastindex)',
      '[문자열 길이와 UTF-16](/concepts/string-utf16)',
      '[프로퍼티 어트리뷰트와 접근자](/concepts/property-attributes)',
      '[matchAll](/concepts/match-all)',
    ]) {
      expect(section, link).toContain(link)
    }
    const intro = mdx.slice(0, mdx.indexOf('## 동작 원리'))
    expect(intro).toContain('[try/catch/finally](/concepts/error-handling)')
  })

  it('흔한 오해 Callout 4개의 제목이 계획과 같다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      'm 플래그를 붙이면 .이 줄바꿈과 매치된다',
      '$는 문자열 끝의 줄바꿈 바로 앞에서도 매치된다',
      'i 플래그는 양쪽을 toLowerCase해 비교한다',
      'u 플래그를 붙이면 .이 화면에 보이는 한 글자와 매치된다',
    ])
  })

  it('제목과 Callout 제목에 맨 중괄호를 쓰지 않는다(MDX가 빈 JSX 식으로 읽어 지운다)', () => {
    const headings = [...mdx.matchAll(/^#{2,4} (.*)$/gm)].map((m) => m[1])
    const callouts = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)"/g)].map((m) => m[1])
    for (const h of [...headings, ...callouts]) {
      expect(h.replace(/`[^`]*`/g, ''), h).not.toMatch(/[{}]/)
    }
  })
})
