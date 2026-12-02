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

// 린트·타입 검사가 읽지 못하는 패턴(앞 참조·자기 참조·없는 그룹 번호)은 문자열로 만들어 쓴다.
const re = (source: string, flags?: string) => new RegExp(source, flags)
const supportsModifiers = (() => {
  try {
    new RegExp('(?i:a)')
    return true
  } catch {
    return false
  }
})()
const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const EXAMPLE_IDS = [
  'numbering',
  'non-capturing',
  'repeat-last',
  'not-participating',
  'reset-each-repeat',
  'backreference',
  'named-groups',
]
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// --- 메타와 예제 파일 조건 -------------------------------------------------------------------------

describe('메타', () => {
  it('slug·order·category·reviewedAt이 계획과 같다', () => {
    expect(concept.slug).toBe('regexp-capture-groups')
    expect(concept.order).toBe(293)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-12-02')
  })

  it("summary는 160자 이하이고 '객체'가 title·summary·tags에 없어 '객체' 검색에 나오지 않는다", () => {
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
    expect(concept.title).not.toContain('객체')
    expect(concept.summary).not.toContain('객체')
    expect(concept.tags.some((t) => t.includes('객체'))).toBe(false)
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })
})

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

  it('예제 파일에 eval·Function 생성자·비ASCII 글자가 없고 파일 끝이 줄바꿈 하나이다', () => {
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

  it('뒤 순서 개념(이터레이터·심벌·스프레드·for...of·클래스·matchAll·replace)을 예제에 쓰지 않는다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(
        /Symbol|\.\.\.|\bfor\s*\(|\bclass\b|\bnew\b|matchAll|\.replace\(|\.split\(|\*\/|\/\w*\*/,
      )
    }
  })
})

// --- 실행 도구 -------------------------------------------------------------------------------------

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

// 코드를 새 컨텍스트에서 실행해 마지막 문장의 완료 값을 돌려준다.
const value = (code: string) => runInNewContext(code, {}) as unknown

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count = 1): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// exec 결과를 표 칸 표기로 쓴다(undefined를 그대로 쓰고 null은 null).
function show(r: unknown): string {
  if (r === null) return 'null'
  return `[${(r as unknown[]).map((v) => (v === undefined ? 'undefined' : JSON.stringify(v))).join(',')}]`
}

// 표 칸의 백슬래시는 JSX 문자열 식 안이라 짝으로만 나와야 한다. 짝을 풀면 JS 문자열 해석과 같다.
const PAIRS_ONLY = /^(?:[^\\]|\\\\)*$/
function unescapePairs(cell: string): string {
  expect(cell, '백슬래시는 짝으로만 나와야 한다').toMatch(PAIRS_ONLY)
  return cell.replace(/\\\\/g, '\\')
}

describe("'use strict'; 접두 검사", () => {
  it.each(NUMBERS)('예제 %i: 붙여도 출력이 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 틀린 모델 -------------------------------------------------------------------------------------
// 예제 파일 원문을 명시 치환(각 치환 문자열이 정확히 count번 나오는지 단언)한 코드를 실행해 출력을 얻는다.
// 오류로 멈추는 모델의 출력은 "출력된 줄 + 오류 이름"이다(퀴즈 질문의 표기 규칙).

type Model = {
  name: string
  example: number
  // 앞에 붙이는 모델 함수 정의(예제 줄 번호를 밀지 않도록 한 줄 앞에 둔다)
  prefix?: string
  // 예제 원문에서 [바꿀 글자, 새 글자, 출현 횟수] 치환 목록
  subs: [string, string, number?][]
  output: string
  // 정답과 다른 자리: "출력 줄 번호.공백으로 나눈 조각 번호"(줄은 1부터, 조각은 0부터)
  differs: string[]
}

const MODELS: Record<string, Model> = {
  M1A: {
    name: 'M1A: 번호를 닫는 괄호 순서로 매긴다',
    example: 1,
    prefix: 'const closeOrder = (r) => [r[0], r[2], r[3], r[1]];',
    subs: [
      [
        "const m = /((\\d+)-(\\d+))/.exec('tel 12-345');",
        "const m = closeOrder(/((\\d+)-(\\d+))/.exec('tel 12-345'));",
      ],
    ],
    output: '["12-345","12","345","12-345"] 4',
    differs: ['1.0'],
  },
  M1B: {
    name: 'M1B: 안쪽 그룹은 캡처하지 않는다',
    example: 1,
    subs: [['/((\\d+)-(\\d+))/', '/((?:\\d+)-(?:\\d+))/']],
    output: '["12-345","12-345"] 2',
    differs: ['1.0', '1.1'],
  },
  M2A: {
    name: 'M2A: (?: )도 캡처한다',
    example: 2,
    subs: [
      ['/(?:ab)+/', '/(ab)+/'],
      ['/(?:a)(b)/', '/(a)(b)/'],
    ],
    output: '["abab","ab"] / ["abab","ab"] / ["ab","a","b"]',
    differs: ['1.0', '3.0'],
  },
  M2B: {
    name: 'M2B: (?: )는 값 없이 번호만 차지한다',
    example: 2,
    prefix: 'const slot = (r) => [r[0], undefined, ...r.slice(1)];',
    subs: [
      ["JSON.stringify(/(?:ab)+/.exec('abab'))", "JSON.stringify(slot(/(?:ab)+/.exec('abab')))"],
      ["JSON.stringify(/(?:a)(b)/.exec('ab'))", "JSON.stringify(slot(/(?:a)(b)/.exec('ab')))"],
    ],
    output: '["abab",null] / ["abab","ab"] / ["ab",null,"b"]',
    differs: ['1.0', '3.0'],
  },
  M3A: {
    name: 'M3A: 반복마다 값이 쌓인다',
    example: 3,
    prefix: 'const pile = (m, re) => [m[0], ...[...m[0].matchAll(re)].map((x) => x[1])];',
    subs: [
      ["/(\\w)+/.exec('abc')", "pile(/(\\w)+/.exec('abc'), /(\\w)/g)"],
      ["/(?:(\\d)-)+/.exec('1-2-3-')", "pile(/(?:(\\d)-)+/.exec('1-2-3-'), /(\\d)-/g)"],
    ],
    output: '["abc","a","b","c"] / ["1-2-3-","1","2","3"]',
    differs: ['1.0', '2.0'],
  },
  M3B: {
    name: 'M3B: 첫 반복의 값이 남는다',
    example: 3,
    prefix: 'const first = (m, re) => [m[0], re.exec(m[0])[1]];',
    subs: [
      ["/(\\w)+/.exec('abc')", "first(/(\\w)+/.exec('abc'), /(\\w)/)"],
      ["/(?:(\\d)-)+/.exec('1-2-3-')", "first(/(?:(\\d)-)+/.exec('1-2-3-'), /(\\d)-/)"],
    ],
    output: '["abc","a"] / ["1-2-3-","1"]',
    differs: ['1.0', '2.0'],
  },
  M4A: {
    name: 'M4A: 참여하지 않은 그룹은 빠지고 번호가 당겨진다',
    example: 4,
    prefix: 'const squeeze = (r) => r.filter((v) => v !== undefined);',
    subs: [
      ["/(a)|(b)/.exec('b')", "squeeze(/(a)|(b)/.exec('b'))"],
      ["/(x)?y/.exec('y')", "squeeze(/(x)?y/.exec('y'))"],
    ],
    output: '2 false undefined true / 1 true',
    differs: ['1.0', '1.1', '1.2', '2.0'],
  },
  M4B: {
    name: 'M4B: 참여하지 않은 그룹은 빈 문자열이 된다',
    example: 4,
    prefix: "const blank = (r) => Array.from(r, (v) => (v === undefined ? '' : v));",
    subs: [
      ["/(a)|(b)/.exec('b')", "blank(/(a)|(b)/.exec('b'))"],
      ["/(x)?y/.exec('y')", "blank(/(x)?y/.exec('y'))"],
    ],
    output: '3 false b true / 2 false',
    differs: ['1.1', '2.1'],
  },
  M5A: {
    name: 'M5A: 한 번 캡처한 값은 다음 반복에서 참여하지 않아도 남는다',
    example: 5,
    prefix:
      'const lingering = (m, re) => { const r = Array(m.length).fill(undefined); r[0] = m[0]; for (const ch of m[0]) re.exec(ch).forEach((v, i) => { if (i > 0 && v !== undefined) r[i] = v; }); return r; };',
    subs: [
      ["/(?:(a)|(b))+/.exec('ab')", "lingering(/(?:(a)|(b))+/.exec('ab'), /(a)|(b)/)"],
      ["/(?:(a)|b)+/.exec('ab')", "lingering(/(?:(a)|b)+/.exec('ab'), /(a)|b/)"],
    ],
    output: 'ab false b / ab false',
    differs: ['1.1', '2.1'],
  },
  M5B: {
    name: 'M5B: 첫 반복의 값만 남는다',
    example: 5,
    prefix: 'const firstOnly = (m, re) => { const r = re.exec(m[0][0]); r[0] = m[0]; return r; };',
    subs: [
      ["/(?:(a)|(b))+/.exec('ab')", "firstOnly(/(?:(a)|(b))+/.exec('ab'), /(a)|(b)/)"],
      ["/(?:(a)|b)+/.exec('ab')", "firstOnly(/(?:(a)|b)+/.exec('ab'), /(a)|b/)"],
    ],
    output: 'ab false undefined / ab false',
    differs: ['1.1', '1.2', '2.1'],
  },
  M6A: {
    name: 'M6A: 역참조 자리에 그 그룹의 괄호 안 패턴을 그대로 쓴다',
    example: 6,
    subs: [
      ['/(\\w)\\1/', '/(\\w)\\w/'],
      ['/(a)?b\\1c/', '/(a)?bac/'],
    ],
    output: 'true true xy / TypeError',
    differs: ['1.1', '1.2', '2.0', '2.1'],
  },
  M6B: {
    name: 'M6B: 값이 없는 그룹의 역참조는 매치에 실패한다',
    example: 6,
    subs: [['/(a)?b\\1c/', '/(a)b\\1c/']],
    output: 'true false zz / TypeError',
    differs: ['2.0', '2.1'],
  },
  M7A: {
    name: 'M7A: 이름 있는 그룹은 번호를 받지 않는다',
    example: 7,
    prefix:
      'const unnumbered = (r) => { const c = r.slice(0, 1); c.groups = r.groups; return c; };',
    subs: [
      [
        "const m = /(?<y>\\d+)-(?<mo>\\d+)/.exec('2024-11');",
        "const m = unnumbered(/(?<y>\\d+)-(?<mo>\\d+)/.exec('2024-11'));",
      ],
    ],
    output: '{"y":"2024","mo":"11"} undefined false / zz z true undefined',
    differs: ['1.1', '1.2'],
  },
  M7B: {
    name: 'M7B: groups는 Object.prototype을 프로토타입으로 가진다',
    example: 7,
    prefix:
      'const proto = (r) => { Object.setPrototypeOf(r.groups, Object.prototype); return r; };',
    subs: [
      [
        "const m = /(?<y>\\d+)-(?<mo>\\d+)/.exec('2024-11');",
        "const m = proto(/(?<y>\\d+)-(?<mo>\\d+)/.exec('2024-11'));",
      ],
    ],
    output: '{"y":"2024","mo":"11"} 2024 true / zz z false undefined',
    differs: ['2.2'],
  },
}

const MODEL_KEYS = Object.keys(MODELS)

function modelRun(key: string): Run {
  const m = MODELS[key]
  let code = src(m.example)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count ?? 1)
  return runModel(`${m.prefix ?? ''}\n${code}`)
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

  it('모델은 14개이고 예제당 2개씩 있다', () => {
    expect(MODEL_KEYS).toEqual(NUMBERS.flatMap((n) => [`M${n}A`, `M${n}B`]))
    for (const n of NUMBERS) {
      expect(MODEL_KEYS.filter((k) => MODELS[k].example === n)).toHaveLength(2)
    }
  })

  it.each(MODEL_KEYS)('%s: 출력이 퀴즈 오답과 같고 정답과 다른 자리가 정확히 같다', (key) => {
    const m = MODELS[key]
    expect(modelText(key), m.name).toBe(m.output)
    expect(differingPositions(expectedOf(m.example), modelLines(key)), m.name).toEqual(m.differs)
  })

  it('오류로 멈추는 모델은 M6A와 M6B뿐이고 TypeError이다', () => {
    for (const k of MODEL_KEYS) {
      expect(modelRun(k).thrown, k).toBe(k === 'M6A' || k === 'M6B' ? 'TypeError' : null)
    }
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  // 선택지는 JS 문자열이다. 백슬래시를 짝으로만 쓰는지 확인하고 해석한다.
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) =>
    unescapePairs(c[1]),
  )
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
    expect(quizzes.map((x) => x.answer)).toEqual([0, 2, 1, 0, 2, 1, 0])
  })

  it('오류로 멈추는 모델이 있는 예제 6의 질문에만 오류 이름 표기 규칙이 있다', () => {
    const rule = '실행이 오류로 멈추면 출력되지 않은 줄 자리에 오류 이름을 적었습니다'
    quizzes.forEach((x) => {
      if (x.example === 6) expect(x.question, `예제 ${x.example}`).toContain(rule)
      else expect(x.question, `예제 ${x.example}`).not.toContain(rule)
    })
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

  it('선택지 순서와 글자가 계획과 같다', () => {
    const t = modelText
    const a = answerText
    expect(quizzes.map((x) => x.choices)).toEqual([
      [a(1), t('M1A'), t('M1B')],
      [t('M2A'), t('M2B'), a(2)],
      [t('M3A'), a(3), t('M3B')],
      [a(4), t('M4A'), t('M4B')],
      [t('M5A'), t('M5B'), a(5)],
      [t('M6A'), a(6), t('M6B')],
      [a(7), t('M7A'), t('M7B')],
    ])
  })

  it('explanation 속성에는 큰따옴표가 없고 파일 끝까지 이어진다(백슬래시는 홑으로 쓴다)', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"]*"\s*$/)
    }
  })

  it('예제 6의 설명 속성에 홑 백슬래시 역참조 표기가 있다', () => {
    const q6 = quizzes.find((x) => x.example === 6)!
    expect(q6.block).toContain('\\1은 그 시점에')
    expect(q6.block).not.toContain('\\\\1')
  })
})

// --- 결과 표 ---------------------------------------------------------------------------------------

describe('결과 표', () => {
  const rows = tableBody(mdx, ['예제', '결과'])

  it('행이 7개이고 첫 칸이 예제 N으로 시작하며 `<`가 없고 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(7)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[0]).not.toContain('<')
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

// --- 캡처 그룹 정리표 ------------------------------------------------------------------------------
// 칸은 JSX 문자열이라 정규식 백슬래시를 겹으로 쓴다. 겹을 풀어 실제로 실행해 칸의 결과·이유를 대조한다.

describe('캡처 그룹 정리표', () => {
  const header = ['패턴', '문자열', 'exec 결과', '이유']
  const rows = tableBody(mdx, header)
  const LABEL = '캡처 그룹 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)'
  const EXPECTED = [
    ['/((a)(b))/', "'ab'", '["ab","ab","a","b"]', '캡처 그룹의 여는 괄호 순서로 번호를 매긴다'],
    ['/(?:a)(b)/', "'ab'", '["ab","b"]', '(?: )는 번호를 받지 않는다'],
    ['/(\\w)+/', "'abc'", '["abc","c"]', '마지막 반복에서의 값이 남는다'],
    ['/(a)|(b)/', "'b'", '["b",undefined,"b"]', '참여하지 않은 갈래의 그룹은 undefined'],
    ['/(a)?b/', "'b'", '["b",undefined]', '0번 반복한 그룹도 undefined'],
    [
      '/(?:(a)|b)+/',
      "'ab'",
      '["ab",undefined]',
      '마지막 반복이 시작될 때 그 그룹을 지우고 참여하지 않았다',
    ],
    ['/(\\w)\\1/', "'ab'", 'null', '역참조는 캡처한 문자열과 같은 글자를 요구한다'],
    [
      '/(a)?b\\1/',
      "'b'",
      '["b",undefined]',
      '역참조 시점에 값이 없는 그룹이면 빈 문자열처럼 통과한다',
    ],
  ]

  it('region 래퍼의 aria-label이 계획과 같고 region이 2개이다', () => {
    expect(mdx).toContain(`aria-label="${LABEL}"`)
    expect(mdx.match(/role="region"/g)).toHaveLength(2)
    expect(mdx.match(/좁은 화면에서는 가로로 스크롤할 수 있습니다/g)).toHaveLength(2)
    const wrapper = mdx.match(
      /<div\s[^>]*role="region"[^>]*aria-label="캡처 그룹 정리표[^"]*"[^>]*>/,
    )
    expect(wrapper).not.toBeNull()
    const after = mdx.slice(mdx.indexOf(wrapper![0]))
    expect(after.indexOf('<table')).toBeGreaterThan(0)
    expect(after.indexOf('<table')).toBeLessThan(after.indexOf('</div>'))
  })

  it('표 마크업의 칸 문자열 리터럴에 <가 없고 정규식 백슬래시가 JSX 소스에 겹으로 있다', () => {
    for (const m of mdx.matchAll(/^[ \t]*<table\b[\s\S]*?<\/table>/gm)) {
      expect(m[0]).not.toMatch(/\{\s*['"`][^'"`]*</)
    }
    expect(mdx).toContain("{'/(\\\\w)+/'}")
    expect(mdx).toContain("{'/(\\\\w)\\\\1/'}")
    expect(mdx).toContain("{'/(a)?b\\\\1/'}")
  })

  it('머리 행이 4열이고 행이 8개이며 칸이 계획의 표와 글자까지 같다', () => {
    expect(rows).toHaveLength(8)
    expect(rows.map((r) => r.map(unescapePairs))).toEqual(EXPECTED)
  })

  it.each(EXPECTED.map((r, i) => [i + 1, r] as const))(
    '행 %i: 패턴을 실행한 결과가 칸과 같다',
    (i) => {
      const [pattern, input, result] = rows[i - 1].map(unescapePairs)
      const run = value(`(${pattern}).exec(${input})`)
      expect(show(run)).toBe(result)
    },
  )

  it('행 4·5·6: undefined는 배열의 자기 프로퍼티이거나(참여하지 않은 그룹) 지워진 칸이다', () => {
    const m = /(a)|(b)/.exec('b')!
    expect(Object.hasOwn(m, 1)).toBe(true)
    expect(1 in m).toBe(true)
    const q = /(a)?b/.exec('b')!
    expect(q.length).toBe(2)
    expect(Object.hasOwn(q, 1)).toBe(true)
    const r = /(?:(a)|b)+/.exec('ab')!
    expect(r[0]).toBe('ab')
    expect(r[1]).toBeUndefined()
  })
})

// --- 본문 탐침 -------------------------------------------------------------------------------------
// 본문의 확인용 코드와 단정마다 실행으로 대조한다.

describe('본문 탐침', () => {
  it('\\w와 \\d는 ASCII 영문자·숫자·밑줄과 0-9에만 매치하고 \\d는 u·iu·v 플래그에서도 같다', () => {
    expect(/^\w$/.test('_')).toBe(true)
    expect(/^\w$/.test('é')).toBe(false)
    expect(/^\d$/.test('7')).toBe(true)
    expect(/^\d$/.test('٣')).toBe(false)
    expect(/^\d$/.test('_')).toBe(false)
    expect(/\d/u.test('٣')).toBe(false)
    expect(/\d/iu.test('٣')).toBe(false)
    expect(re('\\d', 'v').test('٣')).toBe(false)
  })

  it('결과 길이는 캡처 그룹 수 + 1이고 번호는 여는 괄호 순서다', () => {
    const m = /((a)(b))/.exec('ab')!
    expect([...m]).toEqual(['ab', 'ab', 'a', 'b'])
    expect(m.length).toBe(4)
    const named = /(?<x>a)(b)(?<y>c)/.exec('abc')!
    expect([...named]).toEqual(['abc', 'a', 'b', 'c'])
    expect({ ...named.groups }).toEqual({ x: 'a', y: 'c' })
  })

  it('탐색 괄호는 번호를 받지 않는다', () => {
    expect([...(/(?!x)(b)/.exec('b') as RegExpExecArray)]).toEqual(['b', 'b'])
  })

  // 패턴 수정자를 지원하지 않는 엔진에서는 건너뛴 것이 테스트 결과에 드러난다
  it.skipIf(!supportsModifiers)('패턴 수정자 괄호는 번호를 받지 않는다', () => {
    expect([...(new RegExp('(?i:a)(b)').exec('Ab') as RegExpExecArray)]).toEqual(['Ab', 'b'])
  })

  it('최종 매치가 되지 않은 경로의 그룹 매치는 흔적을 남기지 않는다', () => {
    expect([...(/(a)?ab/.exec('ab') as RegExpExecArray)]).toEqual(['ab', undefined])
    expect([...(/(a)x|ab/.exec('ab') as RegExpExecArray)]).toEqual(['ab', undefined])
  })

  it('남는 값은 시간상 가장 늦은 그룹 매치가 아니라 최종 매치의 마지막 반복이다', () => {
    expect([...(/(\w)+c/.exec('abc') as RegExpExecArray)]).toEqual(['abc', 'b'])
  })

  it('\\0은 역참조가 아니라 NUL 이스케이프이다', () => {
    expect(re('(a)\\0').test('a\0')).toBe(true)
  })

  it('\\w는 i와 u를 함께 쓰면 범위가 달라진다', () => {
    expect(/\w/iu.test('\u017f')).toBe(true)
    expect(/\w/i.test('\u017f')).toBe(false)
    expect(/\w/u.test('\u017f')).toBe(false)
    expect(/\w/iu.test('\u212a')).toBe(true)
  })

  it('실패한 반복 시도는 캡처에 흔적을 남기지 않는다', () => {
    expect([...(/(?:(a)|b)+/.exec('ac') as RegExpExecArray)]).toEqual(['a', 'a'])
  })

  it('+는 많이 반복하는 쪽을 먼저, +?는 적게 반복하는 쪽을 먼저 시도한다', () => {
    expect([...(/(\w)+/.exec('abc') as RegExpExecArray)]).toEqual(['abc', 'c'])
    expect([...(/(\w)+?/.exec('abc') as RegExpExecArray)]).toEqual(['a', 'a'])
  })

  it('최소 반복 횟수를 채운 뒤 위치를 옮기지 않는 반복은 실패로 처리된다', () => {
    expect([...(/(a?)+/.exec('b') as RegExpExecArray)]).toEqual(['', ''])
  })

  it('명세 노트의 반복 예: 마지막 반복에서 참여하지 않은 그룹은 앞 반복에서 값이 있어도 undefined이다', () => {
    const m = /(z)((a+)?(b+)?(c))*/.exec('zaacbbbcac')!
    expect(m.length).toBe(6)
    expect([...m]).toEqual(['zaacbbbcac', 'z', 'ac', 'a', undefined, 'c'])
    expect(Object.hasOwn(m, 4)).toBe(true)
  })

  it('역참조: 앞 참조·자기 참조는 시점에 값이 없으면 빈 문자열처럼 통과한다', () => {
    expect([...(re('\\1(a)').exec('aa') as RegExpExecArray)]).toEqual(['a', 'a'])
    expect([...(re('(a\\1)+').exec('aaaa') as RegExpExecArray)]).toEqual(['aaaa', 'a'])
    expect([...(re('(?:(a)|b\\1)+').exec('abba') as RegExpExecArray)]).toEqual(['abba', 'a'])
    // 반복 시작 시 지우지 않는 모델(\1이 'a'를 요구) = /(?:(a)|ba)+/ 라면 ['a', 'a']
    expect([.../(?:(a)|ba)+/.exec('abba')!]).toEqual(['a', 'a'])
    expect(/(a)?b\1c/.test('bc')).toBe(true)
    expect(/(a)b\1c/.test('bc')).toBe(false)
  })

  it('부록 B: 캡처 그룹 수보다 큰 \\n은 8진 이스케이프이고 u 플래그에서는 SyntaxError이다', () => {
    expect(re('(a)\\2').test('a\x02')).toBe(true)
    expect(() => re('(a)\\2', 'u')).toThrow(SyntaxError)
    expect(() => re('(a)\\2', 'v')).toThrow(SyntaxError)
  })

  it('groups: 이름 있는 그룹이 있으면 프로토타입 null, 없으면 undefined, 참여하지 않은 이름도 자기 프로퍼티', () => {
    const m = /(?<a>x)?y/.exec('y')!
    expect(Object.getPrototypeOf(m.groups)).toBeNull()
    expect(Object.hasOwn(m.groups!, 'a')).toBe(true)
    expect(m.groups!.a).toBeUndefined()
    expect(/(\d+)/.exec('7')!.groups).toBeUndefined()
    expect(Object.hasOwn(/(a)|(b)/.exec('b')!, 1)).toBe(true)
  })

  it('\\k<이름>은 이름 있는 그룹의 번호 역참조와 같은 매치를 한다', () => {
    expect(/(?<ch>\w)\k<ch>/.exec('xyzzy')![0]).toBe('zz')
    expect(/(\w)\1/.exec('xyzzy')![0]).toBe('zz')
  })
})

// --- 본문 문구 -------------------------------------------------------------------------------------

describe('본문 문구', () => {
  it('일반화 금지어가 없다', () => {
    for (const w of ['괄호마다', '모든 괄호', '항상', '마지막으로 매치한', '테스트']) {
      expect(mdx, w).not.toContain(w)
    }
  })

  it('h2가 동작 원리·예제·결과와 이유이고 h3 제목에 <가 없다', () => {
    const h2 = [...mdx.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    expect(h2).toEqual(['동작 원리', '예제', '결과와 이유'])
    for (const m of mdx.matchAll(/^### (.+)$/gm)) expect(m[1]).not.toContain('<')
  })

  it('첫 줄이 백틱으로 시작하지 않는다', () => {
    expect(mdx.startsWith('`')).toBe(false)
  })
})
