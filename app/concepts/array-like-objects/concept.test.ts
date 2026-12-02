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
const EXAMPLE_IDS = [
  'borrow-map',
  'length-only',
  'push-pop',
  'missing-index',
  'from-map-fn',
  'strings',
  'arguments-slice',
  'concat',
]
const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 8개가 계획의 순서와 파일 이름으로 등록되어 있고 모두 ecmascript이다', () => {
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

  it('뒤 순서 개념(이터레이터·심벌·스프레드·for...of·클래스)을 예제에 쓰지 않는다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/Symbol|\.\.\.|\bfor\s*\(|\bclass\b|\bnew\b/)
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

// 코드를 새 컨텍스트에서 실행해 마지막 문장의 완료 값을 돌려준다(JSON 문자열로 비교하기 쉽게 쓴다).
const value = (code: string) => runInNewContext(code, {}) as unknown
const json = (code: string) => JSON.stringify(value(code))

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

// 인덱스 키(정수 문자열)의 개수를 길이로 보는 모델의 도구
const COUNT_KEYS = `const countKeys = (o) => Object.keys(o).filter((k) => /^[0-9]+$/.test(k)).length;`

const MODELS: Record<string, Model> = {
  M1A: {
    name: 'M1A: length와 인덱스가 있으면 배열로 취급된다(al이 진짜 배열)',
    example: 1,
    subs: [["const al = { 0: 'a', 1: 'b', length: 2 };", "const al = ['a', 'b'];"]],
    output: 'function true / ["A","B"] true / ["a","b"] true',
    differs: ['1.0', '1.1'],
  },
  M1B: {
    name: 'M1B: 빌려 쓴 map은 this와 같은 일반 객체를 돌려준다',
    example: 1,
    prefix: `const plainMap = (o, f) => { const r = { length: o.length }; for (let i = 0; i < o.length; i++) r[i] = f(o[i]); return r; };`,
    subs: [['Array.prototype.map.call(', 'plainMap(']],
    output: 'undefined false / {"0":"A","1":"B","length":2} false / ["a","b"] true',
    differs: ['2.0', '2.1'],
  },
  M2A: {
    name: 'M2A: 인덱스 키의 개수를 길이로 본다',
    example: 2,
    prefix: `${COUNT_KEYS} const sliceByCount = (o) => Array.from({ length: countKeys(o) }, (v, i) => o[i]);`,
    subs: [['Array.prototype.slice.call(', 'sliceByCount(', 3]],
    output: '["a","b"] / ["a","b","c"] / ["a","b",null]',
    differs: ['1.0', '2.0', '3.0'],
  },
  M2B: {
    name: 'M2B: length가 숫자가 아니면 0으로 본다',
    example: 2,
    prefix: `const sliceNumberOnly = (o) => Array.prototype.slice.call(Object.assign({}, o, { length: typeof o.length === 'number' ? o.length : 0 }));`,
    subs: [['Array.prototype.slice.call(', 'sliceNumberOnly(', 3]],
    output: '[] / [] / ["a","b"]',
    differs: ['2.0'],
  },
  M3A: {
    name: 'M3A: 인덱스 키의 개수를 길이로 보고 그 자리에 쓴다',
    example: 3,
    prefix: `${COUNT_KEYS} const pushByCount = (o, item) => { const n = countKeys(o); o[n] = item; o.length = n + 1; return n + 1; }; const popByCount = (o) => { const n = countKeys(o); if (n === 0) { o.length = 0; return undefined; } const v = o[n - 1]; delete o[n - 1]; o.length = n - 1; return v; };`,
    subs: [
      ['Array.prototype.push.call(', 'pushByCount(', 2],
      ['Array.prototype.pop.call(', 'popByCount(', 2],
    ],
    output:
      '1 {"0":"x","length":1} / {"0":"a","1":"b","length":2} / b {"0":"a","length":1} / {"length":0}',
    differs: ['2.0'],
  },
  M3B: {
    name: 'M3B: pop은 length가 없는 객체를 바꾸지 않는다',
    example: 3,
    prefix: `const popIfLength = (o) => ('length' in o ? Array.prototype.pop.call(o) : undefined);`,
    subs: [['Array.prototype.pop.call(', 'popIfLength(', 2]],
    output: '1 {"0":"x","length":1} / {"0":"a","3":"b","length":4} / b {"0":"a","length":1} / {}',
    differs: ['4.0'],
  },
  M4A: {
    name: 'M4A: 빌려 쓴 map도 빈 인덱스를 undefined로 읽는다',
    example: 4,
    prefix: `const mapByGet = (o, f) => { const r = []; for (let i = 0; i < o.length; i++) r[i] = f(o[i], i, o); return r; };`,
    subs: [['Array.prototype.map.call(', 'mapByGet(']],
    output: 'TypeError',
    differs: ['1.0', '1.1', '2.0', '2.1', '3.0', '3.1'],
  },
  M4B: {
    name: 'M4B: Array.from도 빈 인덱스를 건너뛴다',
    example: 4,
    prefix: `const fromSkip = (o) => { const r = Array(o.length); for (let i = 0; i < o.length; i++) if (i in o) r[i] = o[i]; return r; };`,
    subs: [
      ['Array.from(sparse)', 'fromSkip(sparse)'],
      ['Array.from({ length: 3 })', 'fromSkip({ length: 3 })'],
    ],
    output: '[null,"B",null] false / [null,"b",null] false / false false',
    differs: ['2.1', '3.1'],
  },
  M5A: {
    name: 'M5A: Array(3).map도 콜백을 부른다',
    example: 5,
    subs: [['Array(3).map(', 'Array.from({ length: 3 }).map(']],
    output: '[0,2,4] / [0,2,4] / ["undefined","undefined"]',
    differs: ['2.0'],
  },
  M5B: {
    name: 'M5B: Array.from({ length })도 빈 인덱스라 mapFn을 부르지 않는다',
    example: 5,
    prefix: `const fromSkip = (o, f) => { const r = Array(o.length); for (let i = 0; i < o.length; i++) if (i in o) r[i] = f(o[i], i); return r; };`,
    subs: [['Array.from(', 'fromSkip(', 2]],
    output: '[null,null,null] / [null,null,null] / [null,null]',
    differs: ['1.0', '3.0'],
  },
  M6C: {
    name: 'M6C: 빌려 쓴 indexOf도 문자열처럼 부분 문자열을 찾는다',
    example: 6,
    subs: [["Array.prototype.indexOf.call(word, 'bc')", "word.indexOf('bc')"]],
    output: '["aa","bb","cc"] / a-b-c 1 1 / TypeError / TypeError / abc',
    differs: ['2.1'],
  },
  M6B: {
    name: 'M6B: sloppy mode라 쓰기 실패는 조용히 무시된다',
    example: 6,
    subs: [['catch (e) { console.log(e.name); }', 'catch (e) { }', 2]],
    output: '["aa","bb","cc"] / a-b-c -1 1 / abc',
    differs: ['3.0', '4.0', '5.0'],
  },
  M7A: {
    name: 'M7A: 빌려 쓴 slice는 arguments와 같은 일반 객체를 돌려준다',
    example: 7,
    prefix: `const plainCopy = (o) => { const r = { length: o.length }; for (let i = 0; i < o.length; i++) r[i] = o[i]; return r; };`,
    subs: [['Array.prototype.slice.call(arguments)', 'plainCopy(arguments)']],
    output: '{"0":"a","1":"b","length":2} false false',
    differs: ['1.0', '1.1'],
  },
  M7B: {
    name: 'M7B: slice.call은 arguments 자체를 배열로 바꾼다',
    example: 7,
    subs: [
      ['function list() {', 'function list(...arguments_) {'],
      ['Array.prototype.slice.call(arguments)', 'arguments_'],
      ['Array.isArray(arguments)', 'Array.isArray(arguments_)'],
    ],
    output: '["a","b"] true true',
    differs: ['1.2'],
  },
  M8A: {
    name: 'M8A: concat은 유사 배열도 펼친다',
    example: 8,
    prefix: `const concatSpread = (...items) => { const r = []; for (const it of items) { if (typeof it === 'object' && 'length' in it) for (let i = 0; i < it.length; i++) r.push(it[i]); else r.push(it); } return r; };`,
    subs: [
      ["['x'].concat(al, ['y'])", "concatSpread(['x'], al, ['y'])"],
      ["Array.prototype.concat.call(al, ['y'])", "concatSpread(al, ['y'])"],
    ],
    output: '4 false b / 3 false',
    differs: ['1.0', '1.1', '1.2', '2.0', '2.1'],
  },
  M8B: {
    name: 'M8B: concat은 인수만 판정하고 this는 늘 펼친다',
    example: 8,
    prefix: `const concatThisSpread = (o, ...args) => Array.prototype.concat.call(Array.from(o), ...args);`,
    subs: [["Array.prototype.concat.call(al, ['y'])", "concatThisSpread(al, ['y'])"]],
    output: '3 true y / 3 false',
    differs: ['2.0', '2.1'],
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

  it('모델은 16개이고 예제당 2개씩 있다', () => {
    expect(MODEL_KEYS).toEqual(NUMBERS.flatMap((n) => [n === 6 ? 'M6C' : `M${n}A`, `M${n}B`]))
    for (const n of NUMBERS) {
      expect(MODEL_KEYS.filter((k) => MODELS[k].example === n)).toHaveLength(2)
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

  it('오류로 멈추는 모델은 M4A뿐이고 TypeError이다', () => {
    for (const k of MODEL_KEYS) {
      expect(modelRun(k).thrown, k).toBe(k === 'M4A' ? 'TypeError' : null)
    }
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
  it('퀴즈가 예제마다 하나씩 8개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes).toHaveLength(8)
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it('정답 위치(answer)가 계획과 같다', () => {
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 0, 2, 1, 0])
  })

  it('오류로 멈추는 모델이 있는 예제 4의 질문에만 오류 이름 표기 규칙이 있다', () => {
    const rule = '실행이 오류로 멈추면 출력되지 않은 줄 자리에 오류 이름을 적었습니다'
    quizzes.forEach((x) => {
      if (x.example === 4) expect(x.question, `예제 ${x.example}`).toContain(rule)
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

  it('선택지 순서와 글자가 계획의 퀴즈 표와 같다', () => {
    const t = modelText
    const a = answerText
    expect(quizzes.map((x) => x.choices)).toEqual([
      [t('M1A'), a(1), t('M1B')],
      [a(2), t('M2A'), t('M2B')],
      [t('M3A'), t('M3B'), a(3)],
      [t('M4A'), a(4), t('M4B')],
      [a(5), t('M5A'), t('M5B')],
      [t('M6C'), t('M6B'), a(6)],
      [t('M7A'), a(7), t('M7B')],
      [a(8), t('M8A'), t('M8B')],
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

  it('행이 8개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(8)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

// 정리표의 행마다 해당 탐침으로 칸 문구의 근거를 대조한다.
describe('빌려 쓴 배열 메서드 정리표', () => {
  const header = ['메서드', '읽는 대상', '빈 인덱스', '결과']
  const rows = tableBody(mdx, header)
  const LABEL = '빌려 쓴 배열 메서드 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)'

  it('머리 행이 4열이고 aria-label이 region 래퍼에 있다', () => {
    expect(mdx).toContain(`aria-label="${LABEL}"`)
    const wrapper = mdx.match(
      /<div\s[^>]*role="region"[^>]*aria-label="빌려 쓴 배열 메서드 정리표[^"]*"[^>]*>/,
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
    expect(rows).toEqual([
      [
        'map',
        'this의 length와 인덱스',
        '건너뛰고 결과에도 빈 인덱스로 남김',
        '새 배열(길이는 this의 length)',
      ],
      [
        'filter',
        'this의 length와 인덱스',
        '건너뜀',
        '콜백의 반환값이 truthy인 요소만 앞에서부터 모은 새 배열',
      ],
      ['slice', 'this의 length와 인덱스', '건너뛰고 결과에도 빈 인덱스로 남김', '새 배열'],
      ['indexOf', 'this의 length와 인덱스', '건너뜀(비교하지 않음)', '찾은 인덱스, 없으면 -1'],
      ['join', 'this의 length와 인덱스', '읽고 빈 문자열로 씀', '문자열'],
      [
        'push',
        'this의 length',
        '읽지 않음',
        'length 위치부터 쓰고 length를 고침, 새 length를 돌려줌',
      ],
      [
        'pop',
        'this의 length와 마지막 인덱스',
        '마지막 인덱스가 비어 있으면 undefined를 돌려줌',
        '마지막 인덱스를 지우고 length를 줄임, length가 0이면 length에 0을 씀',
      ],
      [
        'concat',
        'this와 인수가 배열인지',
        '읽지 않음',
        '유사 배열은 펼치지 않고 요소 하나로 담은 새 배열',
      ],
      [
        'Array.from',
        '인수의 length와 인덱스',
        '읽고 undefined를 넣음',
        'Array로 만든 새 배열(인덱스마다 프로퍼티가 생김)',
      ],
    ])
    expect(rows.map((r) => r[0])).toEqual([
      'map',
      'filter',
      'slice',
      'indexOf',
      'join',
      'push',
      'pop',
      'concat',
      'Array.from',
    ])
  })

  // 읽은 키를 기록하는 Proxy: get·has 트랩으로 문자열 키만 모은다(심벌 키는 따로 센다).
  function spy(target: object) {
    const reads: string[] = []
    const has: string[] = []
    const symbols: string[] = []
    const proxy = new Proxy(target, {
      get(t, k, r) {
        if (typeof k === 'symbol') symbols.push(String(k))
        else reads.push(k)
        return Reflect.get(t, k, r)
      },
      has(t, k) {
        has.push(String(k))
        return Reflect.has(t, k)
      },
    })
    return { proxy, reads, has, symbols }
  }
  const sparse = () => ({ 1: 'b', length: 3 }) as Record<string, unknown>
  const A = Array.prototype
  const isHole = (arr: unknown[], i: number) => !(i in arr)

  it('행 1 map: length와 인덱스만 읽고, 빈 인덱스는 콜백 없이 결과에도 비어 있으며 길이는 this의 length이다', () => {
    const s = spy({ 0: 'a', 1: 'b', 5: 'f', length: 2 })
    const out = A.map.call(s.proxy, (v: string) => v + v)
    expect(s.reads).toEqual(['length', '0', '1'])
    expect(s.has).toEqual(['0', '1'])
    expect(out).toEqual(['aa', 'bb'])
    let calls = 0
    const holey = A.map.call(sparse(), (v: string) => (calls++, v)) as string[]
    expect(calls).toBe(1)
    expect(holey.length).toBe(3)
    expect([isHole(holey, 0), isHole(holey, 1), isHole(holey, 2)]).toEqual([true, false, true])
    expect(Array.isArray(holey)).toBe(true)
  })

  it('행 2 filter: 빈 인덱스에서 콜백을 부르지 않고 참인 값만 앞에서부터 모은다', () => {
    let calls = 0
    const out = A.filter.call({ length: 3, 1: 'b', 2: 'c' }, (s: string) => (calls++, s !== 'c'))
    expect(calls).toBe(2)
    expect(JSON.stringify(out)).toBe('["b"]')
    expect(Array.isArray(out)).toBe(true)
    const s = spy({ 0: 'a', 5: 'f', length: 1 })
    A.filter.call(s.proxy, () => true)
    expect(s.reads).toEqual(['length', '0'])
  })

  it('행 3 slice: 빈 인덱스는 건너뛰고 결과에도 비어 있으며, length는 ToLength로 읽는다', () => {
    const out = A.slice.call(sparse()) as unknown[]
    expect(out.length).toBe(3)
    expect([isHole(out, 0), isHole(out, 1), isHole(out, 2)]).toEqual([true, false, true])
    expect(Array.isArray(out)).toBe(true)
    // 본문: length가 -1이면 []이고 1.9이면 길이 1
    expect(json("Array.prototype.slice.call({ length: -1, 0: 'a' })")).toBe('[]')
    expect(json("Array.prototype.slice.call({ length: 1.9, 0: 'a', 1: 'b' })")).toBe('["a"]')
    // 본문: 예제 2의 extraKey에서 읽힌 키는 length, 0, 1뿐이다
    const s = spy({ 0: 'a', 1: 'b', 5: 'f', length: 2 })
    A.slice.call(s.proxy)
    expect(s.reads).toEqual(['length', '0', '1'])
    expect(s.has).toEqual(['0', '1'])
  })

  it('행 4 indexOf: 빈 인덱스는 비교하지 않고 찾은 인덱스나 -1을 돌려준다', () => {
    expect(A.indexOf.call(sparse(), undefined)).toBe(-1)
    expect(A.indexOf.call(sparse(), 'b')).toBe(1)
    expect(A.indexOf.call({ 0: 'a', length: 1 }, 'z')).toBe(-1)
    const s = spy({ 0: 'a', 5: 'f', length: 1 })
    A.indexOf.call(s.proxy, 'z')
    expect(s.reads).toEqual(['length', '0'])
  })

  it('행 5 join: 빈 인덱스를 has 없이 읽고 빈 문자열로 쓰며 문자열을 돌려준다', () => {
    const s = spy(sparse())
    expect(A.join.call(s.proxy, '-')).toBe('-b-')
    expect(s.reads).toEqual(['length', '0', '1', '2'])
    expect(s.has).toEqual([])
  })

  it('행 6 push: 인덱스를 읽지 않고 length 위치에 쓰고 length를 고치며 새 length를 돌려준다', () => {
    const boom = {
      get 0(): string {
        throw new Error('인덱스를 읽었다')
      },
      length: 1,
    } as Record<string, unknown>
    expect(A.push.call(boom, 'x', 'y')).toBe(3)
    expect(Object.getOwnPropertyDescriptor(boom, '1')?.value).toBe('x')
    expect(Object.getOwnPropertyDescriptor(boom, '2')?.value).toBe('y')
    expect(boom.length).toBe(3)
  })

  it('행 7 pop: 마지막 인덱스가 비어 있으면 undefined를 돌려주고 length를 줄이며, length가 0이면 length에 0을 쓴다', () => {
    const o = { length: 2, 0: 'a' } as Record<string, unknown>
    expect(A.pop.call(o)).toBeUndefined()
    expect(JSON.stringify(o)).toBe('{"0":"a","length":1}')
    const e: Record<string, unknown> = {}
    expect(A.pop.call(e)).toBeUndefined()
    expect(JSON.stringify(e)).toBe('{"length":0}')
    const s = spy({ 0: 'a', 1: 'b', length: 2 })
    expect(A.pop.call(s.proxy)).toBe('b')
    expect(s.reads).toEqual(['length', '1'])
  })

  it('행 8 concat: 유사 배열은 this든 인수든 펼치지 않고 length를 읽지 않으며, 결과는 새 배열이다', () => {
    const boom = {
      get length(): number {
        throw new Error('length를 읽었다')
      },
      0: 'a',
    }
    const viaArg = [].concat(boom as never) as unknown[]
    expect(viaArg.length).toBe(1)
    expect(viaArg[0]).toBe(boom)
    const viaThis = A.concat.call(boom, ['y']) as unknown[]
    expect(viaThis.length).toBe(2)
    expect(viaThis[0]).toBe(boom)
    expect(Array.isArray(viaThis)).toBe(true)
    // 본문: 인수 없이 this만 넘겨도 길이 1이고 [0]이 this 자체이다(계획의 사실 확인)
    const al = { 0: 'a', 1: 'b', length: 2 }
    const alone = A.concat.call(al) as unknown[]
    expect(alone.length).toBe(1)
    expect(alone[0]).toBe(al)
  })

  it('행 9 Array.from: length와 인덱스를 has 없이 읽고 undefined를 넣어 Array를 만들며, mapFn은 값과 인덱스만 받는다', () => {
    const s = spy({ 1: 'b', 5: 'f', length: 3 })
    const out = Array.from(s.proxy as ArrayLike<string>) as unknown[]
    expect(s.reads).toEqual(['length', '0', '1', '2'])
    expect(s.has).toEqual([])
    expect(s.symbols).toEqual(['Symbol(Symbol.iterator)'])
    expect(out.length).toBe(3)
    expect(0 in out).toBe(true)
    expect(out[0]).toBeUndefined()
    expect(Object.getPrototypeOf(out)).toBe(Array.prototype)
    const argLists: unknown[][] = []
    Array.from({ length: 2 }, (...args) => argLists.push(args))
    expect(argLists).toEqual([
      [undefined, 0],
      [undefined, 1],
    ])
  })
})

// --- 본문이 근거로 쓰는 실행 사실 ---------------------------------------------------------------------

describe('본문의 실행 근거', () => {
  const al = () => ({ 0: 'a', 1: 'b', length: 2 }) as Record<string, unknown>

  it('본문에 파일 없는 js 코드 블록이 없다(출력을 주장하는 코드는 examples에 둔다)', () => {
    expect(mdx).not.toMatch(/^```js\s*$/m)
  })

  it('유사 배열 객체의 프로토타입은 Object.prototype이라 map이 없고, al.map()을 부르면 TypeError이다', () => {
    const o = al()
    expect(Object.getPrototypeOf(o)).toBe(Object.prototype)
    expect((o as { map?: unknown }).map).toBeUndefined()
    expect(() => (o as unknown as { map: () => void }).map()).toThrow(TypeError)
    expect(Array.isArray(o)).toBe(false)
  })

  it('프로토타입을 Array.prototype으로 바꾼 유사 배열 객체는 map이 함수여도 Array.isArray는 false이고, 프로토타입이 null인 배열은 true이다', () => {
    const o = Object.setPrototypeOf({ 0: 'a', length: 1 }, Array.prototype)
    expect(Array.isArray(o)).toBe(false)
    expect(typeof (o as { map?: unknown }).map).toBe('function')
    expect(Array.isArray(Object.setPrototypeOf([], null))).toBe(true)
  })

  it('이름을 쓴 메서드(map·filter·slice·indexOf·join·push·pop·reverse·concat)는 유사 배열에 빌려 써도 오류가 없다', () => {
    for (const name of [
      'map',
      'filter',
      'slice',
      'indexOf',
      'join',
      'push',
      'pop',
      'reverse',
      'concat',
    ]) {
      const method = (Array.prototype as unknown as Record<string, (...a: unknown[]) => unknown>)[
        name
      ]
      const args =
        name === 'map' || name === 'filter' ? [() => true] : name === 'indexOf' ? ['a'] : ['x']
      expect(() => method.call(al(), ...args), name).not.toThrow()
    }
  })

  it('map·filter·slice·concat은 this가 배열이 아니면 constructor를 읽지 않는다', () => {
    let reads = 0
    const o = {
      0: 'a',
      length: 1,
      get constructor() {
        reads++
        return Object
      },
    }
    A_call(o)
    expect(reads).toBe(0)
    function A_call(x: object) {
      Array.prototype.map.call(x, (v: unknown) => v)
      Array.prototype.filter.call(x, () => true)
      Array.prototype.slice.call(x)
      Array.prototype.concat.call(x)
    }
    // 대조: this가 배열이면 constructor를 읽는다
    const arr = [1]
    Object.defineProperty(arr, 'constructor', {
      get() {
        reads++
        return Array
      },
    })
    arr.map((v) => v)
    expect(reads).toBe(1)
  })

  it('arguments는 배열이 아니고 Array.prototype을 체인에 갖지 않는다', () => {
    expect(value('(function () { return Array.isArray(arguments); })()')).toBe(false)
    expect(value('(function () { return typeof arguments.join; })()')).toBe('undefined')
  })

  it('문자열 String 객체: 인덱스와 length는 writable·configurable이 모두 false이다', () => {
    const w = Object('abc') as string
    for (const key of ['0', '1', '2', 'length']) {
      const d = Object.getOwnPropertyDescriptor(w, key)!
      expect([key, d.writable, d.configurable]).toEqual([key, false, false])
    }
  })

  it('Object("abc")에 push를 부르면 TypeError이고 w[3]은 d, w.length는 3이다(새 인덱스는 쓰이고 length에서 실패)', () => {
    const w = Object('abc') as unknown as Record<string, unknown>
    expect(() => Array.prototype.push.call(w, 'd')).toThrow(TypeError)
    expect(w[3]).toBe('d')
    expect(w.length).toBe(3)
    // 길이·인수 개수와 상관없이 length를 쓰는 단계에서 실패한다
    expect(() => Array.prototype.push.call('', 'x')).toThrow(TypeError)
    expect(() => Array.prototype.push.call('a')).toThrow(TypeError)
  })

  it('this가 배열이어도 push는 인덱스를 쓴 뒤 length를 쓴다', () => {
    const sets: string[] = []
    const p = new Proxy([] as unknown[], {
      set(t, k, v) {
        sets.push(String(k))
        return Reflect.set(t, k, v)
      },
    })
    p.push('x')
    expect(sets).toEqual(['0', 'length'])
  })

  it('reverse.call(Object("ab"))는 인덱스 0에서 TypeError이고, 길이 1 이하의 문자열은 오류가 없다', () => {
    const w = Object('ab')
    expect(() => Array.prototype.reverse.call(w)).toThrow(TypeError)
    expect(Object.getOwnPropertyDescriptor(w, '0')?.writable).toBe(false)
    expect(() => Array.prototype.reverse.call('a')).not.toThrow()
    expect(() => Array.prototype.reverse.call('')).not.toThrow()
  })

  it('원시 문자열에 push·reverse를 빌려 쓰면 sloppy mode와 strict mode 모두 TypeError이고 문자열은 그대로이다', () => {
    const code =
      "const w = 'abc'; let n = ''; try { Array.prototype.push.call(w, 'd'); } catch (e) { n += e.name; } try { Array.prototype.reverse.call(w); } catch (e) { n += e.name; } n + w;"
    expect(value(code)).toBe('TypeErrorTypeErrorabc')
    expect(value(STRICT + code)).toBe('TypeErrorTypeErrorabc')
  })

  it('읽는 메서드는 문자열에서 동작한다(map·join·indexOf)', () => {
    expect(json("Array.prototype.map.call('abc', (c) => c + c)")).toBe('["aa","bb","cc"]')
    expect(value("Array.prototype.join.call('abc', '-')")).toBe('a-b-c')
    expect(value("Array.prototype.indexOf.call('abc', 'c')")).toBe(2)
  })

  it('빌려 쓴 indexOf는 요소(한 글자)를 엄격 동등 비교해 -1이고, 문자열 자신의 indexOf는 부분 문자열을 찾아 1이다', () => {
    expect(Array.prototype.indexOf.call('abc', 'bc')).toBe(-1)
    expect('abc'.indexOf('bc')).toBe(1)
  })

  it('JSON.stringify는 예제 3의 정수 키를 length보다 앞에 두며 Object.keys와 같은 순서이다', () => {
    const gap = { 0: 'a', length: 3 } as Record<string, unknown>
    Array.prototype.push.call(gap, 'b')
    expect(Object.keys(gap)).toEqual(['0', '3', 'length'])
    expect(JSON.stringify(gap)).toBe('{"0":"a","3":"b","length":4}')
  })

  it('JSON.stringify는 빈 인덱스와 undefined를 모두 null로 쓴다', () => {
    expect(JSON.stringify(Array(2))).toBe('[null,null]')
    expect(JSON.stringify([undefined, undefined])).toBe('[null,null]')
  })

  it('예제 5 둘째 줄: Array(3).map은 콜백을 한 번도 부르지 않는다', () => {
    let calls = 0
    Array(3).map(() => calls++)
    expect(calls).toBe(0)
  })

  it('흔한 오해 Callout의 모델 문장이 모델 출력과 같다', () => {
    expect(modelLines('M1B')[1]).toBe('{"0":"A","1":"B","length":2} false')
    expect(modelLines('M3A')[1]).toContain('"1":"b"')
  })
})

// --- 결과와 이유의 모델 문장 ------------------------------------------------------------------------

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
      ['M1A', '배열로 취급된다고'],
      ['M1B', '일반 객체를 돌려준다고'],
    ],
    2: [
      ['M2A', '인덱스 키의 개수를 길이로 본다고'],
      ['M2B', '숫자가 아니면 0으로 본다고'],
    ],
    3: [
      ['M3A', '인덱스 키의 개수를 길이로 보고 그 자리에 쓴다고'],
      ['M3B', '없는 객체를 바꾸지 않는다고'],
    ],
    4: [
      ['M4A', '`undefined`로 읽는다고'],
      ['M4B', '빈 인덱스를 건너뛴다고'],
    ],
    5: [
      ['M5A', '콜백을 부른다고'],
      ['M5B', '부르지 않는다고'],
    ],
    6: [
      ['M6C', '부분 문자열을 찾는다고'],
      ['M6B', '조용히 무시된다고'],
    ],
    7: [
      ['M7A', '일반 객체를 돌려준다고'],
      ['M7B', '자체를 배열로 바꾼다고'],
    ],
    8: [
      ['M8A', '유사 배열도 펼친다고'],
      ['M8B', '`this`는 늘 펼친다고'],
    ],
  }

  it.each(NUMBERS)(
    '예제 %i: 절에 모델이라면 문장이 있고 백틱 안의 값이 모델 실행 출력과 같다',
    (n) => {
      const parts = subsection(n).split('모델이라면')
      const expected = SENTENCES[n]
      expect(parts.length - 1).toBe(expected.length)
      expected.forEach(([key, phrase], i) => {
        expect(parts[i], `예제 ${n} 문장 ${i + 1}: ${phrase}`).toContain(phrase)
        const quoted = parts[i + 1].match(/`([^`]+)`/)![1]
        expect(quoted, `예제 ${n} 문장 ${i + 1}`).toBe(modelText(key))
        expect(quoted, `예제 ${n} 문장 ${i + 1}: 정답과 달라야 한다`).not.toBe(answerText(n))
      })
    },
  )

  it('정답과 다른 줄을 밝힌 문장이 differs와 같다(예제 1·2·3·5·8의 "뿐이다" 서술)', () => {
    // 각 모델이 정답과 다른 줄 번호(1부터)의 집합
    const lineSet = (key: string) => [
      ...new Set(
        differingPositions(expectedOf(MODELS[key].example), modelLines(key)).map(
          (p) => p.split('.')[0],
        ),
      ),
    ]
    expect(lineSet('M1A')).toEqual(['1'])
    expect(lineSet('M1B')).toEqual(['2'])
    expect(lineSet('M2A')).toEqual(['1', '2', '3'])
    expect(lineSet('M2B')).toEqual(['2'])
    expect(lineSet('M3A')).toEqual(['2'])
    expect(lineSet('M3B')).toEqual(['4'])
    expect(lineSet('M5A')).toEqual(['2'])
    expect(lineSet('M5B')).toEqual(['1', '3'])
    expect(lineSet('M6C')).toEqual(['2'])
    expect(lineSet('M6B')).toEqual(['3', '4', '5'])
    expect(lineSet('M8A')).toEqual(['1', '2'])
    expect(lineSet('M8B')).toEqual(['2'])
  })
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
  it('제목이 계획과 같고 title에 "객체"가 있어 홈의 "객체" 검색에 걸린다(navigation 순위 변경의 근거)', () => {
    expect(concept.title).toBe('유사 배열 객체: 배열이 아닌데 왜 빌려 쓴 배열 메서드는 동작할까')
    expect(filterConcepts([concept], '객체')).toEqual([concept])
  })

  it('slug·order·category·reviewedAt·examples 수와 summary 길이가 계획과 같다', () => {
    expect(concept.slug).toBe('array-like-objects')
    expect(concept.order).toBe(274)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-12-01')
    expect(concept.examples).toHaveLength(8)
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary.length).toBe(159)
  })

  it('goals가 4개이고 백틱이 없으며 simplifications가 7개이다', () => {
    expect(concept.goals).toHaveLength(4)
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.simplifications).toHaveLength(7)
  })

  it('선수 개념과 관련 개념이 계획과 같다', () => {
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'this-binding',
      'arrow-functions',
      'array-index-length',
      'array-higher-order-functions',
    ])
    expect(concept.related).toEqual([
      'array-index-length',
      'array-higher-order-functions',
      'array-method-pitfalls',
      'array-subclass',
      'arrow-functions',
      'arguments-object',
      'this-binding',
      'primitive-methods',
      'iterable-for-of',
      'live-html-collection',
      'string-utf16',
      'symbol',
      'json',
      'error-handling',
      'property-order',
      'type-checking',
      'realm',
    ])
  })

  it('본문 링크의 대상 폴더가 모두 존재하고 related에 들어 있다', () => {
    const slugs = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1]))
    expect(slugs.size).toBeGreaterThan(0)
    for (const slug of slugs) {
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
      expect(concept.related, slug).toContain(slug)
    }
  })

  it('simplifications의 개념 이름 언급이 실제 페이지 제목의 앞부분과 같다', () => {
    const text = concept.simplifications.join('\n')
    for (const name of ['배열은 객체다', '문자열 길이와 UTF-16', 'HTMLCollection은 살아 있다']) {
      expect(text).toContain(`'${name}' 개념`)
    }
    for (const name of [
      '이터러블과 for...of',
      '내장 생성자 상속',
      '프로퍼티 순서',
      'JSON',
      'try/catch/finally',
    ]) {
      expect(text).toContain(`${name} 개념`)
    }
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

  it('동작 원리의 h3 10개가 계획과 같다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect([...section.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      '객체 리터럴로 만든 유사 배열 객체는 Array.prototype을 상속하지 않는다',
      '유사 배열 객체에서 map·slice·push는 this의 length와 인덱스 키만 다룬다',
      '결과 배열은 this가 아니라 ArraySpeciesCreate가 만든다',
      'push와 pop은 length를 직접 읽고 고친다',
      'Array.from은 length만큼 인덱스를 읽어 새 배열을 만든다',
      '빈 인덱스는 메서드마다 다르다',
      '문자열에는 읽는 메서드를 빌려 쓸 수 있다',
      'concat은 유사 배열을 펼치지 않는다',
      '빌려 쓴 배열 메서드 정리하기',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('흔한 오해 Callout 4개의 제목이 계획과 같고 백틱이 없다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      '빌려 쓴 map의 결과도 유사 배열 객체다',
      'map·slice는 인덱스 키의 개수를 길이로 본다',
      'push는 마지막 요소 바로 뒤에 넣는다',
      'Array.from({ length: 3 })도 Array(3)처럼 빈 인덱스만 있다',
    ])
    for (const t of titles) expect(t).not.toContain('`')
  })

  it('제목(#)에 맨 중괄호를 쓰지 않는다(MDX가 빈 JSX 식으로 읽어 지운다). Callout 제목은 JSX 속성 문자열이라 괜찮다', () => {
    const headings = [...mdx.matchAll(/^#{2,4} (.*)$/gm)].map((m) => m[1])
    for (const h of headings) expect(h.replace(/`[^`]*`/g, ''), h).not.toMatch(/[{}]/)
  })

  it('일반화 금지 구절이 본문과 메타에 없다("배열 메서드는 모두", "모든 배열 메서드", "항상")', () => {
    const all = `${mdx}\n${concept.summary}\n${concept.goals.join('\n')}\n${concept.simplifications.join('\n')}`
    for (const phrase of ['배열 메서드는 모두', '모든 배열 메서드', '항상']) {
      expect(all, phrase).not.toContain(phrase)
    }
  })

  it('금지 구절(틀린 주장 자체)이 본문에 없다', () => {
    for (const phrase of [
      '인덱스 키의 개수를 길이로 봅니다',
      '문자열에 쓰는 메서드는 TypeError',
      '배열 메서드는 빈 인덱스를 건너뜁니다',
      'TypeError가 변경을 막았',
    ]) {
      expect(mdx, phrase).not.toContain(phrase)
    }
  })

  it('백틱·JSX 문자열 밖의 평문에 **가 없다(마크다운 강조로 읽혀 사라진다)', () => {
    expect(proseOnly(mdx)).not.toContain('**')
  })

  it('본문에 명세 절 번호가 없다', () => {
    expect(mdx).not.toMatch(/\b(?:7|10|23)\.\d+(?:\.\d+)+/)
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
      '객체 리터럴로 만든 유사 배열 객체에는 map 메서드가 없는데, 왜 Array.prototype의 map을 빌려 쓰면 동작하고 진짜 배열까지 돌려줄까요?',
    )
  })
})
