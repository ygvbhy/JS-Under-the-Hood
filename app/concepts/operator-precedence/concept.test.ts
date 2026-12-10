import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext, Script } from 'node:vm'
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
const EXAMPLE_IDS = [
  'comma',
  'precedence',
  'grouping',
  'exponent',
  'assignment-target',
  'compound',
  'logical',
]
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// 스크립트를 실행하지 않고 파싱만 해 보고, 던져진 오류 이름(없으면 'ok')을 돌려준다.
function parseResult(code: string): string {
  try {
    new Script(code)
    return 'ok'
  } catch (e) {
    return (e as Error).name
  }
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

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
      expect(code.startsWith(STRICT), e.file).toBe(false)
      expect(code.endsWith('\n') && !code.endsWith('\n\n'), e.file).toBe(true)
    }
  })

  it('예제에 함수 선언·화살표 함수와 console.log 말고는 함수 호출이 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\bfunction\b/)
      expect(code, e.file).not.toContain('=>')
      expect(code.split('console.log(').join(''), e.file).not.toMatch(/[A-Za-z_$][\w$]*\s*\(/)
    }
  })

  it('객체 리터럴은 assignment-target.js에만 있다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      if (e.file === 'assignment-target.js') expect(code).toContain('{ k: 0 }')
      else expect(code, e.file).not.toMatch(/[{}]/)
    }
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
// 예제 파일 원문을 명시 치환(각 치환 문자열이 정확히 한 번 나오는지 단언)한 코드를 실행해 출력을 얻는다.
// T2는 치환이 아니라 "셋째 줄을 문법 오류로 본다"는 파싱 실패 모델이라 출력이 오류 이름 하나이다.

type Model = {
  name: string
  example: number
  // 예제 원문에서 [바꿀 글자, 새 글자] 치환 목록. null이면 파싱 실패 모델(T2).
  subs: [string, string][] | null
  output: string
  // 정답과 다른 자리: "출력 줄 번호.공백으로 나눈 조각 번호"(줄은 1부터, 조각은 0부터)
  differs: string[]
}

const MODELS: Record<string, Model> = {
  C1: {
    name: 'C1: 쉼표 연산자는 첫 식의 값을 남긴다',
    example: 1,
    subs: [["const v = (s += 'a', s += 'b', 3);", "const v = (s += 'a');\ns += 'b';"]],
    output: 'a [ab]',
    differs: ['1.0'],
  },
  C2: {
    name: 'C2: 쉼표 앞의 식은 평가하지 않는다',
    example: 1,
    subs: [["const v = (s += 'a', s += 'b', 3);", 'const v = 3;']],
    output: '3 []',
    differs: ['1.1'],
  },
  P1: {
    name: 'P1: 곱셈의 피연산자를 먼저 평가한다',
    example: 2,
    subs: [
      [
        "const r = (s += 'a', 1) + (s += 'b', 2) * (s += 'c', 3);",
        "const m = (s += 'b', 2) * (s += 'c', 3);\nconst r = (s += 'a', 1) + m;",
      ],
    ],
    output: '7 bca',
    differs: ['1.1'],
  },
  P2: {
    name: 'P2: 우선순위 없이 왼쪽부터 묶는다',
    example: 2,
    subs: [
      [
        "const r = (s += 'a', 1) + (s += 'b', 2) * (s += 'c', 3);",
        "const r = ((s += 'a', 1) + (s += 'b', 2)) * (s += 'c', 3);",
      ],
    ],
    output: '9 abc',
    differs: ['1.0'],
  },
  G1: {
    name: 'G1: 괄호 안의 피연산자를 먼저 평가한다',
    example: 3,
    subs: [
      [
        "const r2 = (t += 'a', 2) * ((t += 'b', 3) + (t += 'c', 4));",
        "const g = (t += 'b', 3) + (t += 'c', 4);\nconst r2 = (t += 'a', 2) * g;",
      ],
    ],
    output: '9 abc 14 bca',
    differs: ['1.3'],
  },
  G2: {
    name: 'G2: 괄호는 묶음을 바꾸지 않는다',
    example: 3,
    subs: [
      [
        "((s += 'a', 1) + (s += 'b', 2)) * (s += 'c', 3)",
        "(s += 'a', 1) + (s += 'b', 2) * (s += 'c', 3)",
      ],
      [
        "(t += 'a', 2) * ((t += 'b', 3) + (t += 'c', 4))",
        "(t += 'a', 2) * (t += 'b', 3) + (t += 'c', 4)",
      ],
    ],
    output: '7 abc 10 abc',
    differs: ['1.0', '1.2'],
  },
  E1: {
    name: 'E1: 오른쪽부터 묶으면 피연산자도 오른쪽부터 평가한다',
    example: 4,
    subs: [
      [
        "const r = (s += 'a', 2) ** (s += 'b', 3) ** (s += 'c', 2);",
        "const c = (s += 'c', 2);\nconst b = (s += 'b', 3);\nconst r = (s += 'a', 2) ** (b ** c);",
      ],
    ],
    output: '512 cba / 64 3 9',
    differs: ['1.1'],
  },
  E2: {
    name: 'E2: 지수 연산자도 왼쪽부터 묶는다',
    example: 4,
    subs: [
      [
        "const r = (s += 'a', 2) ** (s += 'b', 3) ** (s += 'c', 2);",
        "const r = ((s += 'a', 2) ** (s += 'b', 3)) ** (s += 'c', 2);",
      ],
    ],
    output: '64 abc / 64 3 9',
    differs: ['1.0'],
  },
  T1: {
    name: 'T1: 대입은 오른쪽을 평가한 뒤 왼쪽 대상을 평가한다',
    example: 5,
    subs: [["(s += 'a', o).k = (s += 'b', 1);", "const v = (s += 'b', 1);\n(s += 'a', o).k = v;"]],
    output: 'ba 1',
    differs: ['1.0'],
  },
  T2: {
    name: 'T2: 괄호로 감싼 쉼표 식에서는 프로퍼티에 대입할 수 없다(셋째 줄을 문법 오류로 본다)',
    example: 5,
    subs: null,
    output: 'SyntaxError',
    differs: ['1.0', '1.1'],
  },
  A1: {
    name: 'A1: 복합 대입은 오른쪽을 평가한 뒤 왼쪽 값을 읽는다',
    example: 6,
    subs: [['a += (a = 10);', 'const v = (a = 10);\na = a + v;']],
    output: '20 20',
    differs: ['1.0'],
  },
  A2: {
    name: 'A2: 식 안의 대입은 같은 식의 나중 읽기에 보이지 않는다',
    example: 6,
    subs: [
      ['a += (a = 10);', 'const oldA = a;\na = oldA + (a = 10);'],
      ['b = (b = 10) + b;', 'const oldB = b;\nb = (b = 10) + oldB;'],
    ],
    output: '11 11',
    differs: ['1.1'],
  },
  L1: {
    name: 'L1: && 쪽 피연산자를 먼저 평가한다',
    example: 7,
    subs: [
      [
        "const r = (s += 'a', true) || (s += 'b', false) && (s += 'c', true);",
        "const x = (s += 'b', false) && (s += 'c', true);\nconst r = (s += 'a', true) || x;",
      ],
    ],
    output: 'true ba',
    differs: ['1.1'],
  },
  L2: {
    name: 'L2: 두 연산자를 왼쪽부터 묶는다',
    example: 7,
    subs: [
      [
        "const r = (s += 'a', true) || (s += 'b', false) && (s += 'c', true);",
        "const r = ((s += 'a', true) || (s += 'b', false)) && (s += 'c', true);",
      ],
    ],
    output: 'true ac',
    differs: ['1.1'],
  },
}

const MODEL_KEYS = Object.keys(MODELS)
const T2_PARSE_PROBE = 'let a = 1; (0, a) = 5;'

function modelRun(key: string): Run {
  const m = MODELS[key]
  if (m.subs === null) {
    // 파싱 실패 모델: 쉼표 식 자체에 대입하는 코드가 문법 오류로 멈추는 것이 그 출력이다.
    const name = parseResult(T2_PARSE_PROBE)
    return { lines: [], thrown: name === 'ok' ? null : name }
  }
  let code = src(m.example)
  for (const [from, to] of m.subs) code = rep(code, from, to)
  return runModel(code)
}
const modelLines = (key: string): string[] => {
  const run = modelRun(key)
  return run.thrown === null ? run.lines : [...run.lines, run.thrown]
}
const modelText = (key: string) => modelLines(key).join(' / ')

// 정답과 다른 자리를 "줄.조각" 목록으로 구한다(조각은 공백으로 나눈 단어).
function differingPositions(expected: string[], actual: string[]): string[] {
  const result: string[] = []
  const lineCount = Math.max(expected.length, actual.length)
  for (let i = 0; i < lineCount; i++) {
    const a = (expected[i] ?? '').split(' ').filter(Boolean)
    const b = (actual[i] ?? '').split(' ').filter(Boolean)
    for (let j = 0; j < Math.max(a.length, b.length); j++) {
      if (a[j] !== b[j]) result.push(`${i + 1}.${j}`)
    }
  }
  return result
}

describe('틀린 모델', () => {
  it('치환 없이 같은 실행기로 돌리면 expectedOutput과 같다(실행기 대조)', () => {
    for (const n of NUMBERS) {
      const run = runModel(src(n))
      expect(run.thrown, `예제 ${n}`).toBeNull()
      expect(run.lines, `예제 ${n}`).toEqual(expectedOf(n))
    }
  })

  it('모델은 14개이고 예제당 2개씩 있으며 치환 모델의 치환 글자는 각각 정확히 한 번 나온다', () => {
    expect(MODEL_KEYS).toEqual([
      'C1',
      'C2',
      'P1',
      'P2',
      'G1',
      'G2',
      'E1',
      'E2',
      'T1',
      'T2',
      'A1',
      'A2',
      'L1',
      'L2',
    ])
    for (const n of NUMBERS) {
      expect(MODEL_KEYS.filter((k) => MODELS[k].example === n)).toHaveLength(2)
    }
    for (const k of MODEL_KEYS) {
      const m = MODELS[k]
      if (m.subs === null) continue
      // 모든 치환을 적용하는 동안 rep가 각 글자의 출현 횟수가 1인지 단언한다
      let code = src(m.example)
      for (const [from, to] of m.subs) {
        expect(code.split(from).length - 1, `${k}: ${from}`).toBe(1)
        code = rep(code, from, to)
      }
    }
  })

  it.each(MODEL_KEYS)(
    '%s: 출력이 계획의 퀴즈 표와 같고 정답과 다른 자리가 정확히 계획과 같다',
    (key) => {
      const m = MODELS[key]
      expect(modelText(key), m.name).toBe(m.output)
      expect(differingPositions(expectedOf(m.example), modelLines(key)), m.name).toEqual(m.differs)
    },
  )

  it('T2만 오류로 멈추고 나머지 모델은 끝까지 실행된다', () => {
    for (const k of MODEL_KEYS) {
      expect(modelRun(k).thrown, k).toBe(k === 'T2' ? 'SyntaxError' : null)
    }
  })

  it('T2: 실제 예제 5 원문은 파싱되고, 쉼표 식 자체에 대입하는 코드는 파싱에서 SyntaxError이다', () => {
    expect(parseResult(src(5))).toBe('ok')
    expect(parseResult(T2_PARSE_PROBE)).toBe('SyntaxError')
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
  return { block: body, question, choices, answer, example }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 7개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes).toHaveLength(7)
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it('정답 위치(answer)가 계획과 같다', () => {
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 2, 0, 1])
  })

  it('예제 5 퀴즈 질문에 오류 이름 표기 규칙이 있다', () => {
    expect(quizzes[4].question).toContain(
      '문법 오류로 스크립트가 실행되지 않으면 오류 이름만 씁니다',
    )
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지는 실제 출력이고 선택지에 중복이 없다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    expect(quiz.choices).toHaveLength(3)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 오답 선택지 집합은 모델 출력 집합과 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODEL_KEYS.filter((k) => MODELS[k].example === n).map(modelText)
    expect(new Set(fromModels)).toEqual(new Set(wrong))
    expect(fromModels).toHaveLength(wrong.length)
  })

  it('선택지 순서와 글자가 계획의 퀴즈 표와 같고 본문에 있다', () => {
    const t = modelText
    const a = answerText
    const expected = [
      [t('C1'), a(1), t('C2')],
      [a(2), t('P1'), t('P2')],
      [t('G2'), t('G1'), a(3)],
      [t('E1'), a(4), t('E2')],
      [t('T1'), t('T2'), a(5)],
      [a(6), t('A1'), t('A2')],
      [t('L2'), a(7), t('L1')],
    ]
    expect(quizzes.map((x) => x.choices)).toEqual(expected)
    // 모델 실행이 아니라 계획의 표 글자 그대로도 같아야 한다
    expect(quizzes.map((x) => x.choices)).toEqual([
      ['a [ab]', '3 [ab]', '3 []'],
      ['7 abc', '7 bca', '9 abc'],
      ['7 abc 10 abc', '9 abc 14 bca', '9 abc 14 abc'],
      ['512 cba / 64 3 9', '512 abc / 64 3 9', '64 abc / 64 3 9'],
      ['ba 1', 'SyntaxError', 'ab 1'],
      ['11 20', '20 20', '11 11'],
      ['true ac', 'true a', 'true ba'],
    ])
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  const rows = tableBody(mdx, ['예제', '결과'])

  it('행이 7개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(7)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

describe('묶음과 평가 순서 정리표', () => {
  const header = ['식', '묶이는 방식', '평가와 적용 순서', '결과']
  const rows = tableBody(mdx, header)
  const LABEL = '묶음과 평가 순서 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)'

  it('머리 행이 4열이고 aria-label이 region 래퍼에 있다', () => {
    expect(mdx).toContain(`aria-label="${LABEL}"`)
    const wrapper = mdx.match(
      /<div\s[^>]*role="region"[^>]*aria-label="묶음과 평가 순서 정리표[^"]*"[^>]*>/,
    )
    expect(wrapper).not.toBeNull()
    const after = mdx.slice(mdx.indexOf(wrapper![0]))
    expect(after.indexOf('<table')).toBeGreaterThan(0)
    expect(after.indexOf('<table')).toBeLessThan(after.indexOf('</div>'))
  })

  it('표 마크업의 칸 문자열 리터럴에 <가 없고 region이 2개이다', () => {
    expect(mdx.match(/role="region"/g)).toHaveLength(2)
    expect(mdx.match(/좁은 화면에서는 가로로 스크롤할 수 있습니다/g)).toHaveLength(2)
    for (const m of mdx.matchAll(/^[ \t]*<table\b[\s\S]*?<\/table>/gm)) {
      expect(m[0]).not.toMatch(/\{\s*['"`][^'"`]*</)
    }
  })

  it('행이 9개이고 칸이 계획의 표와 글자까지 같다', () => {
    expect(rows).toHaveLength(9)
    for (const r of rows) expect(r).toHaveLength(4)
    expect(rows).toEqual([
      ['1 + 2 * 3', '1 + (2 * 3)', '1 → 2 → 3 → * → +', '7'],
      ['(1 + 2) * 3', '(1 + 2) * 3', '1 → 2 → + → 3 → *', '9'],
      ['10 - 4 - 3', '(10 - 4) - 3', '10 → 4 → 왼쪽 - → 3 → 오른쪽 -', '3'],
      ['2 ** 3 ** 2', '2 ** (3 ** 2)', '2 → 3 → 2 → 오른쪽 ** → 왼쪽 **', '512'],
      ['-2 ** 2', '묶을 수 없음', '파싱 단계 오류(스크립트 전체가 실행되지 않음)', 'SyntaxError'],
      ['(-2) ** 2', '(-2) ** 2', '2 → 단항 - → 2 → **', '4'],
      ['++a ** 2 (a가 1)', '(++a) ** 2', 'a 읽기 → ++ → 2 → **', '4'],
      [
        'true || false && true',
        'true || (false && true)',
        'true → || 판정(오른쪽은 평가하지 않음)',
        'true',
      ],
      ['a += (a = 10) (a가 1)', 'a += (a = 10)', 'a 읽기(1) → 10 → a = 10 → +=', '11'],
    ])
  })

  it('표 바로 위에 화살표 설명 문장이 있다', () => {
    expect(mdx).toContain(
      '화살표는 명세가 정한 피연산자 평가와 연산 적용의 차례입니다. 쉼표 기록이 보여 주는 것은 이 가운데 피연산자 평가뿐입니다.',
    )
  })

  // 결과 칸: 각 행의 식을 vm에서 실행한 값과 같다(5행은 파싱 단계의 SyntaxError)
  const RESULT_CODE: (string | null)[] = [
    '1 + 2 * 3',
    '(1 + 2) * 3',
    '10 - 4 - 3',
    '2 ** 3 ** 2',
    null,
    '(-2) ** 2',
    'let a = 1; ++a ** 2',
    'true || false && true',
    'let a = 1; a += (a = 10); a',
  ]

  it.each(RESULT_CODE.map((code, i) => [i + 1, code] as const))(
    '행 %i: 결과 칸이 식을 실행한 결과와 같다',
    (rowNo, code) => {
      const row = rows[rowNo - 1]
      if (code === null) {
        expect(row[0]).toBe('-2 ** 2')
        expect(parseResult('-2 ** 2')).toBe('SyntaxError')
        expect(row[3]).toBe('SyntaxError')
        return
      }
      expect(String(runInNewContext(code, {}))).toBe(row[3])
    },
  )

  // 피연산자 평가 차례: 숫자·true·false 리터럴을 (s += 'N,', N)으로 감싸 쉼표 기록을 남기고,
  // 기록을 ','로 나눈 목록이 칸을 ' → '로 나눈 조각 중 숫자·true·false인 것의 목록과 같은지 본다.
  // 묶이는 방식 칸의 식도 같은 결과·같은 기록이어야 한다.
  const wrap = (expr: string) =>
    expr.replace(/\b(\d+|true|false)\b/g, (lit) => `(s += '${lit},', ${lit})`)
  const record = (expr: string) =>
    runInNewContext(`let s = ''; const r = ${wrap(expr)}; JSON.stringify([r, s])`, {}) as string
  const recorded = (expr: string) =>
    (JSON.parse(record(expr)) as [unknown, string])[1].split(',').filter(Boolean)
  const isOperand = (piece: string) => /^(\d+|true|false)$/.test(piece)

  it.each([1, 2, 3, 4, 6, 8])('행 %i: 피연산자 평가 차례가 기록과 같다', (rowNo) => {
    const row = rows[rowNo - 1]
    const fromCell = row[2].split(' → ').filter(isOperand)
    expect(recorded(row[0]), row[0]).toEqual(fromCell)
    // 묶이는 방식 칸의 식도 같은 결과와 같은 기록이다
    expect(record(row[1]), row[1]).toBe(record(row[0]))
  })

  it('7행과 9행과 연산자 자리는 본문 설명과 같은 글자로만 대조한다', () => {
    expect(rows[6][2]).toBe('a 읽기 → ++ → 2 → **')
    expect(rows[8][2]).toBe('a 읽기(1) → 10 → a = 10 → +=')
    expect(rows.map((r) => r[2].split(' → ').filter((p) => !isOperand(p)))).toEqual([
      ['*', '+'],
      ['+', '*'],
      ['왼쪽 -', '오른쪽 -'],
      ['오른쪽 **', '왼쪽 **'],
      ['파싱 단계 오류(스크립트 전체가 실행되지 않음)'],
      ['단항 -', '**'],
      ['a 읽기', '++', '**'],
      ['|| 판정(오른쪽은 평가하지 않음)'],
      ['a 읽기(1)', 'a = 10', '+='],
    ])
  })
})

// --- 본문이 근거로 쓰는 실행 사실 ---------------------------------------------------------------------

describe('본문의 실행 근거', () => {
  // 코드를 새 컨텍스트에서 실행해 마지막 문장의 완료 값을 돌려준다.
  const value = (code: string) => runInNewContext(code, {}) as unknown

  it('본문에 파일 없는 js 코드 블록이 없다(출력을 주장하는 코드는 examples에 둔다)', () => {
    expect(mdx.match(/```js\n/g)).toBeNull()
  })

  it('쉼표 연산자: let x = (1, 2)의 x는 2이고 let x = 1, 2;는 SyntaxError이다', () => {
    expect(value('let x = (1, 2); x')).toBe(2)
    expect(parseResult('let x = 1, 2;')).toBe('SyntaxError')
    expect(mdx).toContain('`let x = (1, 2)`')
    expect(mdx).toContain('`let x = 1, 2;`')
  })

  it('단항 식을 통째로 감싸지 않고 ** 왼쪽에 쓰면 SyntaxError이다(피연산자만 감싼 -(2) ** 2 포함)', () => {
    for (const code of [
      '-(2) ** 2',
      '-2 ** 2',
      '+2 ** 2',
      '!true ** 2',
      '~2 ** 2',
      'typeof 2 ** 2',
      'void 0 ** 2',
      'delete 1 ** 2',
    ]) {
      expect(parseResult(code), code).toBe('SyntaxError')
    }
    expect(mdx).toContain('`-2 ** 2`')
    expect(mdx).toContain('`typeof 2 ** 2`')
    expect(mdx).toContain('`-(2) ** 2`')
  })

  it('-(2 ** 2)는 -4이고, 그런 SyntaxError가 든 스크립트는 앞줄의 console.log도 실행되지 않는다', () => {
    expect(runInNewContext('-(2 ** 2)')).toBe(-4)
    const out: string[] = []
    let name = ''
    try {
      runInNewContext('console.log(1);\n-2 ** 2;', {
        console: { log: (...a: unknown[]) => out.push(a.join(' ')) },
      })
    } catch (e) {
      name = (e as Error).name
    }
    expect(name).toBe('SyntaxError')
    expect(out).toEqual([])
    expect(mdx).toContain('`-(2 ** 2)`')
    expect(mdx).toContain('한 줄도 실행되지 않습니다')
  })

  it('객체 피연산자의 valueOf만으로 기록하면 a + b * c는 bca이다(흔한 오해 1의 단서)', () => {
    const log = runInNewContext(
      "const log = []; const mk = (n, v) => ({ valueOf() { log.push(n); return v; } }); const r = mk('a', 1) + mk('b', 2) * mk('c', 3); r + ' ' + log.join('')",
    )
    expect(log).toBe('7 bca')
    expect(mdx).toContain('기록이 `bca`가 됩니다')
  })

  it('괄호를 치거나 오른쪽에 쓰거나 증감 연산자이면 ** 왼쪽에 와도 허용된다', () => {
    expect(value('(-2) ** 2')).toBe(4)
    expect(value('2 ** -2')).toBe(0.25)
    expect(value('let a = 1; ++a ** 2')).toBe(4)
    expect(value('let a = 3; --a ** 2')).toBe(4)
    expect(value('let a = 1; a++ ** 2')).toBe(1)
    expect(mdx).toContain('`++a ** 2`')
  })

  it('10 - (4 - 3)은 9이다', () => {
    expect(value('10 - (4 - 3)')).toBe(9)
  })

  it('쉼표 식 자체에는 대입할 수 없지만 그 결과 객체의 프로퍼티에는 대입할 수 있다', () => {
    expect(parseResult('let a = 1; (0, a) = 5;')).toBe('SyntaxError')
    expect(parseResult("let s = ''; const o = {}; (s += 'a', o).k = 1;")).toBe('ok')
  })

  it('구조 분해 할당은 오른쪽을 먼저, 단순 대입은 왼쪽 대상을 먼저 평가한다', () => {
    const pre = "let s = ''; const o = { k: 0 }; "
    expect(value(pre + "[(s += 'a', o).k] = (s += 'b', [1]); s + ' ' + o.k")).toBe('ba 1')
    expect(value(pre + "(s += 'a', o).k = (s += 'b', 1); s + ' ' + o.k")).toBe('ab 1')
    expect(mdx).toContain("`[(s += 'a', o).k] = (s += 'b', [1])`")
    expect(mdx).toContain('`ba`')
  })

  it('논리 연산자의 단축은 그 연산자의 오른쪽 피연산자만 건너뛴다', () => {
    expect(
      value(
        "let s = ''; const r = (s += 'a', false) && (s += 'b', true) || (s += 'c', 1); r + ' ' + s",
      ),
    ).toBe('1 ac')
  })

  it('2 ** -2 ** 2는 파싱 단계의 SyntaxError이다', () => {
    expect(() => new Script('2 ** -2 ** 2')).toThrow(SyntaxError)
    expect(mdx).toContain('`2 ** -2 ** 2`')
  })

  it("연산 적용은 묶음을 따른다(정리표 '평가와 적용 순서' 칸 1~4행의 근거)", () => {
    const pre =
      'const log = []; const ev = (n, v) => (log.push(n), { valueOf() { log.push(n.toUpperCase()); return v; } }); '
    const run = (expr: string) => value(pre + `const r = ${expr}; r + ' ' + log.join('')`)
    expect(run("ev('a', 1) + ev('b', 2) * ev('c', 3)")).toBe('7 abcBCA')
    expect(run("(ev('a', 1) + ev('b', 2)) * ev('c', 3)")).toBe('9 abABcC')
    expect(run("ev('a', 10) - ev('b', 4) - ev('c', 3)")).toBe('3 abABcC')
    expect(run("ev('a', 2) ** ev('b', 3) ** ev('c', 2)")).toBe('512 abcBCA')
  })

  it('확인용 코드는 정의 문장이 다른 쓰임보다 먼저 나온다', () => {
    const def = mdx.indexOf('확인용 코드라고 부릅니다')
    expect(def).toBeGreaterThanOrEqual(0)
    expect(mdx.indexOf('확인용 코드')).toBe(def)
    expect(mdx.indexOf('확인용 코드', def + 1)).toBeGreaterThan(def)
  })
})

// --- 결과와 이유의 모델 문장 ------------------------------------------------------------------------

// "결과와 이유"의 "### 예제 N" 절에서 "모델이라면" 문장을 찾아, 문장이 말하는 모델의 출력(백틱 안)이
// 틀린 모델의 실행 출력과 같은지 대조한다. 문장의 순서는 본문에 나오는 순서다.
describe('결과와 이유의 모델 문장', () => {
  const resultSection = mdx.slice(mdx.indexOf('## 결과와 이유'))
  const subsection = (n: number) => {
    const m = resultSection.match(
      new RegExp(`^### 예제 ${n}$([\\s\\S]*?)(?=^### |^## |(?![\\s\\S]))`, 'm'),
    )
    expect(m, `예제 ${n} 절`).not.toBeNull()
    return m![1]
  }
  // [모델 키, 모델 앞 문장에 있어야 하는 구절] — 본문에 나오는 순서
  const SENTENCES: Record<number, [string, string][]> = {
    1: [
      ['C1', '쉼표 연산자가 첫 식의 값을 남긴다고'],
      ['C2', '쉼표 앞의 식은 평가하지 않는다고'],
    ],
    2: [
      ['P1', '곱셈의 피연산자를 먼저 평가한다고'],
      ['P2', '우선순위 없이 왼쪽부터 묶는다고'],
    ],
    3: [
      ['G2', '괄호는 묶음을 바꾸지 않는다고'],
      ['G1', '괄호 안의 피연산자를 먼저 평가한다고'],
    ],
    4: [
      ['E1', '오른쪽부터 묶으면 피연산자도 오른쪽부터 평가한다고'],
      ['E2', '지수 연산자도 왼쪽부터 묶는다고'],
    ],
    5: [
      ['T1', '오른쪽을 먼저 평가한 뒤 왼쪽 대상을 평가한다고'],
      ['T2', '괄호로 감싼 쉼표 식에서는 프로퍼티에 대입할 수 없다고'],
    ],
    6: [
      ['A1', '복합 대입이 오른쪽을 평가한 뒤 왼쪽 값을 읽는다고'],
      ['A2', '식 안의 대입은 같은 식의 나중 읽기에 보이지 않는다고'],
    ],
    7: [
      ['L2', '두 연산자를 왼쪽부터 묶는다고'],
      ['L1', '`&&` 쪽 피연산자를 먼저 평가한다고'],
    ],
  }

  it.each(NUMBERS)(
    '예제 %i: 절에 모델이라면 문장이 있고 백틱 안의 값이 모델 실행 출력과 같다',
    (n) => {
      const text = subsection(n)
      const parts = text.split('모델이라면')
      const expected = SENTENCES[n]
      expect(parts.length - 1).toBe(expected.length)
      expected.forEach(([key, phrase], i) => {
        expect(parts[i], `예제 ${n} 문장 ${i + 1}: ${phrase}`).toContain(phrase)
        const quoted = parts[i + 1].match(/`([^`]+)`/)![1]
        // 예제 4는 첫 줄 값만 문장에 쓴다(둘째 줄은 모든 모델에서 같다)
        const needle = n === 4 ? modelLines(key)[0] : modelText(key)
        expect(quoted, `예제 ${n} 문장 ${i + 1}`).toBe(needle)
        expect(quoted, `예제 ${n} 문장 ${i + 1}: 정답과 달라야 한다`).not.toBe(
          n === 4 ? expectedOf(n)[0] : answerText(n),
        )
      })
    },
  )
})

// --- 메타와 본문 조건 ----------------------------------------------------------------------------

// 마크다운 서식으로 읽히지 않는 평문만 남긴다(코드 펜스, JSX 블록·태그, 인라인 코드, {'...'} 문자열 제거).
function proseOnly(text: string): string {
  return text
    .replace(/^```[\s\S]*?^```/gm, '')
    .replace(/<div\b[\s\S]*?<\/div>/g, '')
    .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
    .replace(/<\/?Callout\b[^>]*>/g, '')
    .replace(/`[^`\n]*`/g, '')
    .replace(/\{\s*'[^']*'\s*\}/g, '')
}

describe('메타와 본문 조건', () => {
  it('summary와 tags에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(concept.summary).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('order는 75이고 summary는 160자 이하이며 category는 fundamentals, reviewedAt은 2026-12-01이다', () => {
    expect(concept.order).toBe(75)
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.category).toBe('fundamentals')
    expect(concept.reviewedAt).toBe('2026-12-01')
  })

  it('goals가 4개이고 백틱이 없으며 simplifications가 7개이다', () => {
    expect(concept.goals).toHaveLength(4)
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.simplifications).toHaveLength(7)
  })

  it('선수 개념과 관련 개념이 계획과 같다', () => {
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'expressions-statements',
      'increment-decrement',
      'short-circuit-evaluation',
      'typeof-operator',
    ])
    expect(concept.related).toEqual([
      'increment-decrement',
      'short-circuit-evaluation',
      'typeof-operator',
      'expressions-statements',
      'relational-comparison',
      'function-calls',
      'this-binding',
      'primitives-and-objects',
      'spread-destructuring',
      'optional-chaining',
      'destructuring-assignment',
      'bitwise-operators',
    ])
  })

  it('영어 인용문이 없다(> 인용 줄 0개, 평문에 영어 단어 5개 이상의 연속 0개)', () => {
    expect(mdx.match(/^> .*$/gm) ?? []).toHaveLength(0)
    const longEnglish = proseOnly(mdx).match(/[A-Za-z]+(?:[ ,]+[A-Za-z]+){4,}/g) ?? []
    expect(longEnglish).toEqual([])
  })

  it('독자용 본문에 "테스트"와 eval이 없고 문단이 import·export로 시작하지 않는다', () => {
    expect(mdx).not.toContain('테스트')
    expect(mdx).not.toMatch(/\beval\b/)
    expect(mdx).not.toMatch(/^(import|export)\b/m)
  })

  it('동작 원리의 h3 8개가 계획과 같다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect([...section.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      '쉼표 연산자는 왼쪽부터 평가하고 마지막 값을 남긴다',
      '묶음과 피연산자 평가 순서와 연산 적용은 서로 다른 규칙이다',
      '괄호는 묶음을 바꾸고 피연산자 평가 순서는 바꾸지 않는다',
      '결합 방향도 묶는 방식이다',
      '구조 분해가 아닌 대입은 왼쪽 대상을 먼저 평가한다',
      '논리 연산자도 묶음과 평가 순서가 따로다',
      '묶음과 평가 순서 정리하기',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('흔한 오해 Callout 4개의 제목이 계획과 같다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      '우선순위가 높은 연산자의 피연산자가 먼저 평가된다',
      '괄호 안의 피연산자가 괄호 밖 왼쪽 피연산자보다 먼저 평가된다',
      '오른쪽부터 묶는 지수 연산자는 피연산자도 오른쪽부터 평가한다',
      '복합 대입 a += x는 x를 평가한 뒤 a를 읽는다',
    ])
  })

  it('제목과 Callout 제목에 맨 중괄호를 쓰지 않는다(MDX가 빈 JSX 식으로 읽어 지운다)', () => {
    const headings = [...mdx.matchAll(/^#{2,4} (.*)$/gm)].map((m) => m[1])
    const callouts = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)"/g)].map((m) => m[1])
    for (const h of [...headings, ...callouts]) {
      expect(h.replace(/`[^`]*`/g, ''), h).not.toMatch(/[{}]/)
    }
  })

  it('금지 구절(틀린 주장 자체)이 본문에 없다', () => {
    for (const phrase of [
      '괄호 안을 먼저 평가합니다',
      '### 대입은 왼쪽 대상을 먼저 평가한다',
      '오른쪽 피연산자부터 평가합니다',
      '우선순위가 높은 연산자의 피연산자를 먼저 평가합니다',
      '모든 단항 연산자를 괄호 없이',
      '곱셈을 먼저 실행',
      "같은 '왼쪽 먼저'",
    ]) {
      expect(mdx, phrase).not.toContain(phrase)
    }
  })

  it('백틱·JSX 문자열 밖의 평문에 **가 없다(마크다운 강조로 읽혀 사라진다)', () => {
    expect(proseOnly(mdx)).not.toContain('**')
  })

  it('본문에 명세 절 번호가 없다', () => {
    expect(mdx).not.toMatch(/\(13\./)
    expect(mdx).not.toMatch(/\b13\.\d+(?:\.\d+)*/)
  })

  it('첫 평문 줄에서 ` * _를 지워도 그대로이다(test:build의 firstProseLine과 같은 조건)', () => {
    let inFence = false
    let first = ''
    for (const raw of mdx.split('\n')) {
      const line = raw.trim()
      if (line.startsWith('```')) inFence = !inFence
      if (inFence || !line || /^(#|import |export |<|```|[-*>|]|\d+\.)/.test(line)) continue
      first = line
      break
    }
    expect(first).not.toBe('')
    const withoutLinks = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    expect(withoutLinks.replace(/[`*_]/g, '').trim()).toBe(withoutLinks)
    expect(first).toBe(
      '곱셈이 덧셈보다 먼저 묶인다면, 덧셈의 왼쪽 피연산자는 왜 곱셈의 피연산자보다 먼저 평가될까요?',
    )
  })
})
