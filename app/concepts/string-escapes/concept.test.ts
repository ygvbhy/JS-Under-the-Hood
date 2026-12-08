import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as dataTypes } from '../data-types/meta'
import { concept as numberStringConversion } from '../number-string-conversion/meta'
import { concept as strictMode } from '../strict-mode/meta'
import { concept } from './meta'
import { resultRows, summaryRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const tablesSource = readFileSync(join(dir, 'tables.ts'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// 백슬래시 하나. 4자리 유니코드 이스케이프 표기가 도구 입력에서 실제 문자로 풀리는 사고를 피하려고 코드로 만든다.
const BS = String.fromCharCode(92)
const U4 = BS + 'u0041'

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 본문을 Function 생성자로 컴파일해 ok 또는 오류 이름을 돌려준다(소스를 읽는 단계의 오류만 본다).
function compile(body: string): string {
  const out = runExample(
    `try { new Function(${JSON.stringify(body)}); console.log('ok'); } catch (e) { console.log(e.name); }`,
  )
  expect(out).toHaveLength(1)
  return out[0]
}

// 소스 조각 src(예: 따옴표 문자열이나 템플릿)를 sloppy 본문과 strict 본문으로 각각 컴파일한다.
const compileBoth = (source: string): [string, string] => [
  compile('return ' + source + ';'),
  compile("'use strict'; return " + source + ';'),
]

// 식의 값을 sloppy mode 스크립트로 평가해 출력 문자열을 돌려준다.
function value(expr: string, prefix = ''): string {
  const out = runExample(`${prefix}console.log(${expr});`)
  expect(out).toHaveLength(1)
  return out[0]
}

// 스크립트를 실행하다 던져진 오류의 이름(던지지 않으면 'none')
function errorName(code: string): string {
  try {
    runExample(code)
    return 'none'
  } catch (e) {
    return (e as Error).name
  }
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'same-value',
      'legacy-octal',
      'strict-only',
      'directive-prologue',
      'always-errors',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('예제에 화살표 함수·class·JSON·charCodeAt·String.raw·.length가 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toMatch(/\bclass\b/)
      expect(code, e.file).not.toMatch(/JSON/)
      expect(code, e.file).not.toContain('charCodeAt')
      expect(code, e.file).not.toContain('String.raw')
      expect(code, e.file).not.toContain('.length')
    }
  })

  it('예제 1 원문과 tables.ts에 4자리 유니코드 이스케이프 표기가 글자 그대로 있다', () => {
    expect(src(1)).toContain(U4)
    expect(tablesSource).toContain(U4)
  })
})

describe('독자용 본문 문구', () => {
  it('content.mdx와 simplifications에 eval과 테스트라는 말이 없다', () => {
    expect(mdx).not.toMatch(/\beval\b/i)
    expect(mdx).not.toContain('테스트')
    for (const s of concept.simplifications) {
      expect(s).not.toMatch(/\beval\b/i)
      expect(s).not.toContain('테스트')
    }
  })

  it('시점 오류 문구와 판 이력이 없다', () => {
    for (const bad of [/실행하면 SyntaxError/, /ES20\d\d/, /\bES\d{1,2}\b/]) {
      expect(mdx, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
    }
  })

  it('명세 절 번호(13.3.9 같은 표기)와 sec- 앵커 이름이 본문에 없다', () => {
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?\b/)
    expect(mdx).not.toContain('sec-')
  })

  it('첫 본문 줄이 확정 문안이고 백슬래시·따옴표·[...](...) 모양, _, *가 없다', () => {
    const first = mdx
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !/^(#|import |export |<|```|[-*>|]|\d+\.)/.test(l))!
    expect(first).toBe(
      '문자열 리터럴 안에서 백슬래시로 시작하는 이스케이프 시퀀스가 값의 어떤 코드 유닛이 되는지, 그리고 어떤 형태가 strict mode에서 거부되는지는 명세의 문법이 정합니다.',
    )
    expect(first).not.toMatch(/\[[^\]]+\]\([^)]*\)/)
    for (const ch of ['_', '*', BS, "'", '"', '<', '&']) expect(first).not.toContain(ch)
  })

  it('MDX 본문 문단에서 {와 }는 인라인 코드 안에만 있다', () => {
    const prose = mdx
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<div\b[\s\S]*?<\/div>/g, '')
      .replace(/```[\s\S]*?```(?!`)/g, '')
    for (const line of prose.split('\n')) {
      if (line.startsWith('import ')) continue
      expect(line.replace(/(`+)[\s\S]*?\1/g, ''), line).not.toMatch(/[{}]/)
    }
  })

  it('Callout 안의 인라인 코드에 공백이 없다', () => {
    const callouts = [...mdx.matchAll(/<Callout\b[\s\S]*?<\/Callout>/g)].map((m) => m[0])
    expect(callouts).toHaveLength(3)
    for (const c of callouts) {
      for (const code of c.matchAll(/(`+)([\s\S]*?)\1/g)) expect(code[2], c).not.toMatch(/\s/)
    }
  })

  it('SyntaxError를 소스를 읽는 단계의 오류로 쓴다', () => {
    expect(mdx).toContain('소스를 읽는(컴파일하는) 단계에서 SyntaxError입니다')
    expect(mdx).toContain('early error는 소스를 읽는 단계에서 정해지는 오류입니다')
  })

  it('한정 문구(세 자리, \\0의 조건, 템플릿 대비, 태그 없는 템플릿)가 있다', () => {
    expect(mdx).toContain('첫 자리가 0~3일 때만 읽으므로 최대 `' + BS + '377`')
    expect(mdx).toContain('10진 숫자(0~9)가 오지 않으면')
    expect(mdx).toContain('`' + BS + '0`(뒤에 10진 숫자가 없을 때)')
    expect(mdx).toContain('sloppy mode에서도 소스를 읽는 단계에서 SyntaxError입니다')
    expect(mdx).toContain('태그 없는 템플릿에 NotEscapeSequence가 있으면 SyntaxError')
    expect(mdx).toContain('이 페이지의 템플릿은 모두 태그가 없는 템플릿입니다')
  })

  it('예제 4를 Strict Mode Code의 Function 생성자 조항으로 설명하고 노트는 보조로만 든다', () => {
    expect(mdx).toContain(
      'Function 생성자에 넘긴 함수 코드는 마지막 인자인 본문이 Use Strict Directive를 담은 지시어 프롤로그로 시작하면 strict mode 코드입니다',
    )
    expect(mdx).toContain('노트(규범이 아닌 설명)에서 `function invalid()')
    expect(mdx).toContain('지시어보다 앞에 쓴 문자열 리터럴도 strict 코드에 속합니다')
    expect(mdx).not.toMatch(/\bNote\b/)
  })
})

describe("실행 결과와 'use strict'; 접두", () => {
  it.each([1, 3, 4, 5])('예제 %i: expectedOutput과 같고 접두를 붙여도 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('예제 2: expectedOutput과 같고, 접두를 붙이면 소스를 읽는 단계에서 SyntaxError이다', () => {
    expect(runExample(src(2))).toEqual(expectedOf(2))
    expect(errorName(STRICT + src(2))).toBe('SyntaxError')
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Sub = [string, string, number]
type Model = { id: string; output: string[]; run?: () => string[] }

const subRun = (n: number, subs: Sub[]) => () => {
  let code = src(n)
  for (const [from, to, count] of subs) code = rep(code, from, to, count)
  return runExample(code)
}

// 예제 2의 모델 B: 백슬래시 뒤 숫자를 10진수 코드 포인트로 읽는다(\101 → \u{65}). 치환 횟수는 8이다.
const decimalCodeRun = () => {
  let count = 0
  const code = src(2).replace(/\\(\d+)/g, (_m, d: string) => {
    count += 1
    return BS + 'u{' + Number(d).toString(16) + '}'
  })
  expect(count).toBe(8)
  return runExample(code)
}

// 컴파일 모델은 엔진을 바꿀 수 없으므로 생성 규칙을 바꾼 결과를 줄 전체 상수로 둔다(근거는 모델마다 주석).
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: 'A 모르는 이스케이프는 백슬래시를 남긴다',
      run: subRun(1, [["'\\q'", "'\\\\q'", 2]]),
      output: ['true true true true', 'false true true true', 'true true'],
    },
    {
      id: 'B 백슬래시 두 개 뒤의 101도 8진수 이스케이프로 읽는다',
      // 3번 줄의 '\\101' === 을 '\\\101' === 로 바꾼다. 8진수 이스케이프는 sloppy mode에서만 쓸 수 있다.
      run: subRun(1, [["'\\\\101' === ", "'\\\\\\101' === ", 1]]),
      output: ['true true true true', 'true false true true', 'false true'],
    },
  ],
  2: [
    {
      id: 'A 8진수 이스케이프는 항상 세 자리까지 읽는다',
      run: subRun(2, [["'\\400' ===", "'\\u{100}' ===", 2]]),
      output: ['A true true true', 'false true true'],
    },
    {
      id: 'B 백슬래시 뒤 숫자는 10진수 코드 포인트다',
      run: decimalCodeRun,
      output: ['e false false false', 'false false false'],
    },
  ],
  3: [
    {
      // \0(뒤에 10진 숫자가 없을 때)을 EscapeSequence에서 LegacyOctalEscapeSequence로 옮긴 문법이다.
      // 레거시 형태는 strict mode 코드에서 SyntaxError이므로 2번 줄만 strict 열이 바뀐다.
      // 3·4번 줄(\00, \08)은 원래 레거시 규칙이고 1·5번 줄(\101, \8)과 6번 줄(\q)은 \0 규칙과 무관해서 같다.
      id: 'A 0으로 시작하면 모두 레거시 8진수 이스케이프다',
      output: [
        "'\\101' ok SyntaxError",
        "'\\0' ok SyntaxError",
        "'\\00' ok SyntaxError",
        "'\\08' ok SyntaxError",
        "'\\8' ok SyntaxError",
        "'\\q' ok ok",
      ],
    },
    {
      // \0 규칙에서 뒤에 10진 숫자가 오지 않아야 한다는 조건을 없애고, 뒤 숫자는 그냥 글자로 읽는 문법이다.
      // \00은 NUL 뒤에 글자 0, \08은 NUL 뒤에 글자 8이 되고 둘 다 레거시 형태가 아니므로 strict mode에서도 ok이다.
      // 1번 줄(\101)과 5번 줄(\8)은 0으로 시작하지 않아서 같고, 2번 줄(\0)과 6번 줄(\q)도 같다.
      id: 'B \\0은 뒤 글자와 상관없이 NUL이다',
      output: [
        "'\\101' ok SyntaxError",
        "'\\0' ok ok",
        "'\\00' ok ok",
        "'\\08' ok ok",
        "'\\8' ok SyntaxError",
        "'\\q' ok ok",
      ],
    },
    {
      // NonOctalDecimalEscapeSequence(\8, \9)를 NonEscapeCharacter처럼 읽어 SV가 글자 8이고 early error도 없는 문법이다.
      // 그래서 5번 줄(\8)만 strict 열이 ok이고, 나머지 줄은 \8과 무관해서 같다.
      id: 'C \\8과 \\9는 8진수가 아니므로 strict mode에서도 허용된다',
      output: [
        "'\\101' ok SyntaxError",
        "'\\0' ok ok",
        "'\\00' ok SyntaxError",
        "'\\08' ok SyntaxError",
        "'\\8' ok ok",
        "'\\q' ok ok",
      ],
    },
  ],
  4: [
    {
      // strict가 지시어 뒤부터라면 지시어보다 앞의 '\101'은 sloppy로 읽혀 첫 본문도 ok이다. 둘째 본문은 원래 ok.
      // strict-mode의 설명(판정된 함수 코드는 지시어보다 앞의 매개변수 목록까지 통째로 strict)이 이미 배제한 모델이다.
      id: 'A strict는 지시어 뒤부터다',
      output: ['ok ok'],
    },
    {
      // 'use strict' 문자열이 본문 어디에 있든 strict라면 0; 뒤의 'use strict'도 지시어이므로 둘째 본문도 SyntaxError이다.
      // strict-mode의 예제 1(앞에 다른 문이 오면 'use strict'가 지시어가 아님)이 이미 배제한 모델이다.
      id: "B 'use strict' 문자열은 본문 어디에 있든 strict로 만든다",
      output: ['SyntaxError SyntaxError'],
    },
  ],
  5: [
    {
      // x와 u를 NonEscapeCharacter로 보면 \x4는 글자 x와 4, \u{110000}은 글자 u와 {110000}이라 어느 모드에서도 ok이다.
      // 템플릿 3줄은 \101, \0, \q뿐이라 x·u 규칙과 무관해서 정답과 같다.
      id: 'A x나 u 뒤가 맞지 않으면 \\q처럼 그 글자로 읽는다',
      output: [
        "'\\x4' ok ok",
        "'\\u{110000}' ok ok",
        '`\\101` SyntaxError SyntaxError',
        '`\\0` ok ok',
        '`\\q` ok ok',
      ],
    },
    {
      // 템플릿도 따옴표 문자열과 같은 규칙이면 \101은 sloppy mode에서 ok이고 strict mode에서만 SyntaxError이다.
      // 따옴표 문자열 2줄과 \0, \q 줄은 두 문법의 결과가 같아서 정답과 같다.
      id: 'B 템플릿도 따옴표 문자열과 같은 규칙이다',
      output: [
        "'\\x4' SyntaxError SyntaxError",
        "'\\u{110000}' SyntaxError SyntaxError",
        '`\\101` ok SyntaxError',
        '`\\0` ok ok',
        '`\\q` ok ok',
      ],
    },
  ],
}

// 모델마다 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['○×○', '○○×'],
  2: ['○×', '××'],
  3: ['○×○○○○', '○○××○○', '○○○○×○'],
  4: ['×', '×'],
  5: ['××○○○', '○○×○○'],
}
const MODEL_COUNT: Record<number, number> = { 1: 2, 2: 2, 3: 3, 4: 2, 5: 2 }

// 줄 끝의 결과(ok·SyntaxError 한두 개)를 뗀 소스 부분
const stripResults = (line: string) => line.replace(/( (ok|SyntaxError)){1,2}$/, '')

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델의 출력과 정답과의 줄별 일치 행렬', (n) => {
    expect(MODELS[n]).toHaveLength(MODEL_COUNT[n])
    const matrix = MODELS[n].map((m) => {
      const out = m.run ? m.run() : m.output
      expect(out, m.id).toEqual(m.output)
      expect(out, m.id).toHaveLength(expectedOf(n).length)
      return out.map((line, i) => (line === expectedOf(n)[i] ? '○' : '×')).join('')
    })
    expect(matrix).toEqual(SAME_AS_ANSWER[n])
  })

  it.each([3, 5])('예제 %i: 컴파일 모델은 줄마다 정답과 같은 소스 조각을 가진다', (n) => {
    for (const m of MODELS[n]) {
      expect(m.output.map(stripResults), m.id).toEqual(expectedOf(n).map(stripResults))
    }
  })

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    MODELS[n].forEach((m, i) => {
      expect(section, m.id).toContain(m.output.join(' / '))
      expect(section, m.id).toContain(`(${SAME_AS_ANSWER[n][i]})`)
    })
  })

  it('결과와 이유 절이 정답 출력의 줄 증거를 적는다', () => {
    for (const n of [3, 4, 5]) {
      const section = mdx
        .split('## 결과와 이유')[1]
        .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
        .split('\n### ')[0]
      for (const line of expectedOf(n)) expect(section, line).toContain(line.split(' ')[0])
    }
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다(따옴표 종류나 백슬래시 표기에 의존하지 않는다).
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 5개 있다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = MODEL_COUNT[n] + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].map((m) => m.output.join(' / '))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
  })

  it('정답 위치(1부터)가 퀴즈 1~5에서 2·1·3·2·3번째이다', () => {
    expect(quizzes.map((x) => x.answer + 1)).toEqual([2, 1, 3, 2, 3])
  })

  it('explanation 속성에는 큰따옴표가 없고 question·explanation이 백슬래시를 글자 그대로 쓴다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
    }
    // 예제 3 explanation은 백슬래시 하나짜리 표기(8진수 이스케이프 \101)를 그대로 쓴다.
    expect(quizzes[2].explanation).toContain(BS + '101')
    expect(quizzes[2].explanation).not.toContain(BS + BS)
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 5개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { resultRows, summaryRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows).toHaveLength(5)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
    })
  })
})

describe('정리표', () => {
  const FORMS = [
    BS + 'n',
    BS + 'x41',
    U4,
    BS + 'u{41}',
    BS + 'q',
    BS + '0',
    BS + '101',
    BS + '00',
    BS + '08',
    BS + '8',
    BS + 'x4',
    BS + 'u{110000}',
  ]

  it('행이 12개이고 형태가 정한 순서이며 \\0 행에만 조건이 적혀 있다', () => {
    expect(mdx).toContain('{summaryRows.map((row) => (')
    expect(summaryRows.map((r) => r.form)).toEqual(FORMS)
    expect(summaryRows.filter((r) => r.note !== undefined).map((r) => [r.form, r.note])).toEqual([
      [BS + '0', '뒤에 10진 숫자가 없을 때'],
    ])
  })

  it('행마다 따옴표 문자열은 sloppy·strict 본문으로, 템플릿은 두 본문 모두로 컴파일한 결과와 같다', () => {
    for (const row of summaryRows) {
      const [sloppy, strict] = compileBoth(`'${row.form}'`)
      expect([sloppy, strict], row.form).toEqual([row.sloppy, row.strict])
      const [tSloppy, tStrict] = compileBoth('`' + row.form + '`')
      expect(tSloppy, `${row.form} 템플릿 sloppy`).toBe(row.template)
      expect(tStrict, `${row.form} 템플릿 strict`).toBe(row.template)
    }
  })

  it('표 위의 aria-label과 열 머리가 있다', () => {
    expect(mdx).toContain(
      'aria-label="문자열 이스케이프 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
    for (const h of [
      '형태',
      '따옴표 문자열, sloppy mode',
      '따옴표 문자열, strict mode',
      '태그 없는 템플릿',
    ]) {
      expect(mdx).toContain(`{'${h}'}`)
    }
  })
})

// --- 본문의 확인용 코드 ----------------------------------------------------------------------------

describe('본문의 확인용 코드', () => {
  it('SingleEscapeCharacter 아홉 글자의 값', () => {
    const cases: [string, number][] = [
      ['b', 8],
      ['f', 12],
      ['n', 10],
      ['r', 13],
      ['t', 9],
      ['v', 11],
      ["'", 39],
      ['"', 34],
      [BS, 92],
    ]
    for (const [c, code] of cases) {
      expect(value(`('${BS}${c}').charCodeAt(0)`), c).toBe(String(code))
    }
    expect(mdx).toContain('`\'`, `"`, `' + BS + '`, `b`, `f`, `n`, `r`, `t`, `v`의 아홉 글자')
  })

  it('x·u 뒤가 맞지 않는 \\x4와 \\u12는 어느 모드에서나 SyntaxError이다', () => {
    expect(compileBoth(`'${BS}x4'`)).toEqual(['SyntaxError', 'SyntaxError'])
    expect(compileBoth(`'${BS}u12'`)).toEqual(['SyntaxError', 'SyntaxError'])
    expect(mdx).toContain('`' + BS + 'x4`나 `' + BS + 'u12`')
  })

  it('\\u{...}의 상한은 0x10FFFF이고 앞자리 0의 개수에 제한이 없다', () => {
    expect(compileBoth(`'${BS}u{10FFFF}'`)).toEqual(['ok', 'ok'])
    expect(compileBoth(`'${BS}u{110000}'`)).toEqual(['SyntaxError', 'SyntaxError'])
    for (const zeros of ['000041', '00000000000041']) {
      expect(value(`'${BS}u{${zeros}}' === 'A'`), zeros).toBe('true')
    }
    expect(mdx).toContain('이 상한 안에서 앞자리 0의 개수에는 제한이 없습니다')
  })

  it('레거시 8진수 이스케이프의 자릿수와 값(\\00, \\01, \\08, \\9)', () => {
    expect(value(`'${BS}00' === '${BS}x00'`)).toBe('true')
    expect(value(`'${BS}01' === '${BS}x01'`)).toBe('true')
    expect(value(`'${BS}08' === '${BS}x008'`)).toBe('true')
    expect(value(`'${BS}9' === '9'`)).toBe('true')
    expect(value(`'${BS}777' === '${BS}77' + '7'`)).toBe('true')
    expect(compileBoth(`'${BS}9'`)).toEqual(['ok', 'SyntaxError'])
    expect(compileBoth(`'${BS}01'`)).toEqual(['ok', 'SyntaxError'])
    expect(mdx).toContain('`' + BS + '00`과 `' + BS + '01`은 두 자리입니다')
    expect(mdx).toContain('첫 자리가 `0`이고 그 뒤에 `8`이나 `9`가 올 때')
    expect(mdx).toContain('NUL 이스케이프가 아니라 한 자리 레거시 8진수 이스케이프입니다')
  })

  it('템플릿의 \\1은 어느 모드에서나 SyntaxError이고 \\u{10FFFF}는 ok이다', () => {
    expect(compileBoth('`' + BS + '1`')).toEqual(['SyntaxError', 'SyntaxError'])
    expect(compileBoth('`' + BS + 'u{10FFFF}`')).toEqual(['ok', 'ok'])
  })

  it('예제 3의 소스 문자열은 백슬래시 하나로 컴파일되고 출력에도 그대로 나온다', () => {
    expect(src(3)).toContain(`check("'${BS}${BS}101'");`)
    expect(expectedOf(3)[0]).toBe(`'${BS}101' ok SyntaxError`)
    expect(mdx).toContain('`check("\'' + BS + BS + '101\'")`')
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·order·category가 로드맵 확정값이다', () => {
    expect(concept.title).toBe(
      `문자열 이스케이프: '${BS}101'은 왜 sloppy mode에서는 'A'이고 strict mode에서는 SyntaxError일까`,
    )
    expect(concept.order).toBe(178)
    expect(concept.category).toBe('fundamentals')
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'string-escapes',
    )
  })

  it('goals와 simplifications에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
    for (const s of concept.simplifications) expect(s).not.toContain('`')
  })

  it('simplifications가 sloppy 전제, 컴파일 방식, 모델 계산, 다루지 않는 범위를 밝힌다', () => {
    const all = concept.simplifications.join('\n')
    expect(all).toContain('예제 2는 sloppy mode 스크립트를 전제합니다')
    expect(all).toContain('ES 모듈은 ES 모듈 개념에서 다룹니다')
    expect(all).toContain('Function 생성자로 본문을 컴파일해 SyntaxError 여부만 봅니다')
    expect(all).toContain('엔진을 고쳐 실행한 값이 아닙니다')
    expect(all).toContain('식별자·정규식·JSON 문자열의 이스케이프는 다루지 않습니다')
    expect(all).toContain('데이터 타입 개념에서 보았습니다')
    expect(all).toContain('문자열 길이와 UTF-16 개념에서')
    expect(all).toContain('태그드 템플릿 개념에서 다룹니다')
  })

  it('선행 개념 label이 각 페이지 title의 콜론 앞부분과 같고 order가 앞선다', () => {
    const all = listConcepts()
    expect(concept.prerequisites.map((p) => p.slug)).toEqual(['data-types', 'strict-mode'])
    for (const p of concept.prerequisites) {
      const target = all.find((c) => c.slug === p.slug)!
      expect(p.label).toBe(target.title.split(':')[0])
      expect(target.order).toBeLessThan(concept.order)
    }
  })

  it('related에 연관 개념 8개가 있다', () => {
    expect(concept.related).toEqual([
      'data-types',
      'strict-mode',
      'number-string-conversion',
      'function-definitions',
      'string-utf16',
      'tagged-templates',
      'es-modules',
      'error-handling',
    ])
  })

  it('references가 명세 앵커 8개와 MDN 2개이고 라벨에 절 번호가 없다', () => {
    expect(concept.references).toHaveLength(10)
    for (const r of concept.references) expect(r.label).not.toMatch(/\d+\.\d+/)
    expect(
      concept.references.filter((r) => r.url.startsWith('https://tc39.es/ecma262/#')),
    ).toHaveLength(8)
    expect(
      concept.references.filter((r) => r.url.startsWith('https://developer.mozilla.org/ko/')),
    ).toHaveLength(2)
  })
})

describe('연결', () => {
  const all = listConcepts()

  it('본문 링크가 모두 존재하는 개념을 가리킨다', () => {
    const slugs = new Set(all.map((c) => c.slug))
    for (const m of mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)) {
      expect(slugs.has(m[1]), m[1]).toBe(true)
    }
  })

  it('앞 순서 개념은 보았습니다, 뒤 순서 개념은 다룹니다로 가리킨다', () => {
    for (const m of mdx.matchAll(
      /\]\(\/concepts\/([a-z0-9-]+)\)(에서|의 예제 \d+에서)? ?(보았습니다|다룹니다)?/g,
    )) {
      const target = all.find((c) => c.slug === m[1])!
      if (m[3] === '보았습니다') expect(target.order, m[0]).toBeLessThan(concept.order)
      if (m[3] === '다룹니다') expect(target.order, m[0]).toBeGreaterThan(concept.order)
    }
    expect(mdx).toContain('[데이터 타입](/concepts/data-types)에서 보았습니다')
    expect(mdx).toContain('[strict mode](/concepts/strict-mode)에서 보았습니다')
    expect(mdx).toContain('[strict mode](/concepts/strict-mode)의 예제 3에서도 썼고')
    expect(mdx).toContain(
      '[숫자와 문자열의 변환 규칙](/concepts/number-string-conversion)의 예제 4에서 보았습니다',
    )
    expect(mdx).toContain('[함수를 정의하는 방법](/concepts/function-definitions)에서 보았습니다')
    expect(mdx).toContain('[문자열 길이와 UTF-16](/concepts/string-utf16)에서 다룹니다')
    expect(mdx).toContain('[태그드 템플릿](/concepts/tagged-templates)에서 다룹니다')
    expect(mdx).toContain('[ES 모듈](/concepts/es-modules)에서 다룹니다')
    expect(mdx).toContain('[try/catch/finally](/concepts/error-handling)에서 다룹니다')
  })

  it('연결한 세 페이지의 related와 새 문장이 있다(data-types·strict-mode·number-string-conversion)', () => {
    for (const c of [dataTypes, strictMode, numberStringConversion]) {
      expect(c.related, c.slug).toContain('string-escapes')
    }
    expect(dataTypes.simplifications.join('\n')).toContain(
      '그 밖의 이스케이프 규칙(따옴표와 템플릿의 차이 포함)은 문자열 이스케이프 개념에서 다룹니다.',
    )
    expect(strictMode.simplifications.join('\n')).toContain(
      '8진수 이스케이프 시퀀스는 문자열 이스케이프 개념에서 다룹니다.',
    )
    expect(numberStringConversion.simplifications.join('\n')).toContain(
      '문자열 안의 8진수 이스케이프는 문자열 이스케이프 개념에서 다룹니다.',
    )
  })
})
