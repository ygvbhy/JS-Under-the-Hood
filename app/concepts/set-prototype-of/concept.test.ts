import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContext, runInContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as objectLiteralProto } from '../object-literal-proto/meta'
import { concept as propertyAttributes } from '../property-attributes/meta'
import { concept as prototypeChain } from '../prototype-chain/meta'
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
      'cycle',
      'object-prototype',
      'non-extensible',
      'primitive-arguments',
      'proxy-cycle',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('console.log의 최상위 인수 중 -0으로 평가되는 것이 없다', () => {
    for (const e of concept.examples) {
      const calls = loggedValues(readExample(e.file))
      expect(calls.length, e.file).toBeGreaterThan(0)
      for (const args of calls) {
        for (const v of args) expect(Object.is(v, -0), e.file).toBe(false)
      }
      for (const args of topLevelArgs(readExample(e.file))) expect(args, e.file).not.toContain('-0')
    }
  })

  it('예제 파일에 for·while·=>·**·.join(이 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\b(for|while)\b/)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toContain('**')
      expect(code, e.file).not.toContain('.join(')
    }
  })

  it('예제 5는 a와 px의 프로퍼티를 읽지 않는다(Object.getPrototypeOf 인수로만 쓴다)', () => {
    const code = src(5)
    expect(code).not.toMatch(/\b(a|px)\s*\.\s*[A-Za-z_$]/)
    expect(code).not.toMatch(/\b(a|px)\s*\[/)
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

  it('순환 검사 범위를 잘못 일반화하는 문구와 접근자 어트리뷰트 이름이 없다', () => {
    for (const bad of ['직접 부모만', '항상 끝까지', '[[Setter]]']) {
      expect(mdx, bad).not.toContain(bad)
      for (const s of concept.simplifications) expect(s, bad).not.toContain(bad)
    }
  })

  it('첫 본문 줄에 __proto__, _, *, 코드 모양의 [[...]](가 없다', () => {
    const first = mdx
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !/^(#|import |export |<|```|[-*>|]|\d+\.)/.test(l))!
    const text = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*_]/g, '')
    expect(first).not.toContain('__proto__')
    expect(first).not.toContain('_')
    expect(first).not.toContain('*')
    expect(first).not.toContain(']](')
    expect(text.length).toBeGreaterThan(0)
  })

  it('h3 7: 순환 검사가 멈추는 조건을 대상을 만나기 전 일반 객체가 아닌 [[GetPrototypeOf]]로 쓴다', () => {
    expect(mdx).toContain(
      '만난 객체의 `[[GetPrototypeOf]]`가 일반 객체의 것이 아니면(Proxy가 그렇습니다) 거기서 끝납니다. 그 전에 대상을 만나지 않았다면',
    )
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
type Model = { id: string; subs: Sub[]; output: string[] }

const CYCLE_REFLECT =
  'Reflect.setPrototypeOf(a, c), Reflect.setPrototypeOf(a, a), Object.getPrototypeOf(a) === Object.prototype'
const NONEXT_REFLECT =
  'Reflect.setPrototypeOf(obj, Object.prototype), Reflect.setPrototypeOf(obj, proto), Object.getPrototypeOf(obj) === Object.prototype'

const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: 'A 순환 검사 없음',
      subs: [
        ['Object.setPrototypeOf(a, c);', '0;', 1],
        [CYCLE_REFLECT, 'true, true, false', 1],
        ['d.__proto__ = g;', '0;', 1],
      ],
      output: ['ok', 'true true false', 'ok'],
    },
    {
      id: 'B 새 프로토타입이 대상이거나 그 직접 프로토타입이 대상일 때만 거부',
      subs: [
        ['Object.setPrototypeOf(a, c);', '0;', 1],
        [CYCLE_REFLECT, 'true, false, false', 1],
      ],
      output: ['ok', 'true false false', 'TypeError'],
    },
    {
      id: 'C __proto__ 대입은 실패를 조용히 무시',
      subs: [['d.__proto__ = g;', '0;', 1]],
      output: ['TypeError', 'false false true', 'ok'],
    },
    {
      id: 'D Reflect는 순환도 만든다',
      subs: [[CYCLE_REFLECT, 'true, true, false', 1]],
      output: ['TypeError', 'true true false', 'TypeError'],
    },
  ],
  2: [
    {
      id: 'A Object.prototype은 확장 불가라서',
      subs: [['Object.isExtensible(Object.prototype)', 'false', 1]],
      output: ['TypeError', 'true false', 'true false'],
    },
    {
      id: 'B 일반 객체 규칙(순환 검사)만',
      subs: [
        ['Object.setPrototypeOf(Object.prototype, bare);', '0;', 1],
        ['Reflect.setPrototypeOf(Object.prototype, bare)', 'true', 1],
        ['Object.getPrototypeOf(Object.prototype) === null', 'false', 1],
      ],
      output: ['ok', 'true true', 'false true'],
    },
    {
      id: 'C Object.setPrototypeOf는 다른 값이면 TypeError 없이 넘어감',
      subs: [['Object.setPrototypeOf(Object.prototype, bare);', '0;', 1]],
      output: ['ok', 'true false', 'true true'],
    },
  ],
  3: [
    {
      id: 'A preventExtensions는 프로퍼티 추가만 막는다',
      subs: [
        ['Object.setPrototypeOf(obj, proto);', '0;', 1],
        [NONEXT_REFLECT, 'true, true, false', 1],
        ['obj.__proto__ = proto;', '0;', 1],
      ],
      output: ['ok', 'true true false', 'ok'],
    },
    {
      id: 'B 확장 불가면 같은 값도 거부',
      subs: [['Reflect.setPrototypeOf(obj, Object.prototype)', 'false', 1]],
      output: ['TypeError', 'false false true', 'TypeError'],
    },
    {
      id: 'C Object.setPrototypeOf와 __proto__ 대입은 실패를 TypeError 없이 넘김',
      subs: [
        ['Object.setPrototypeOf(obj, proto);', '0;', 1],
        ['obj.__proto__ = proto;', '0;', 1],
      ],
      output: ['ok', 'true false true', 'ok'],
    },
  ],
  4: [
    {
      id: 'A 원시 값을 래퍼 객체로 바꿔 돌려준다',
      subs: [
        ['Object.setPrototypeOf(1, null) === 1', 'Object(1) === 1', 1],
        ["typeof Object.setPrototypeOf('s', {})", "typeof Object('s')", 1],
      ],
      output: ['false object', 'TypeError', 'TypeError', 'TypeError'],
    },
    {
      id: 'B null·undefined가 아닌 원시 값이면 프로토타입 인수를 보기 전에 돌려준다',
      subs: [['Object.setPrototypeOf(1, 2);', '0;', 1]],
      output: ['true string', 'ok', 'TypeError', 'TypeError'],
    },
    {
      id: 'C Reflect도 원시 값은 그대로',
      subs: [['Reflect.setPrototypeOf(1, null);', '0;', 1]],
      output: ['true string', 'TypeError', 'TypeError', 'ok'],
    },
  ],
  5: [
    {
      id: 'A Proxy 너머까지 따라가 검사',
      subs: [
        ['console.log(Reflect.setPrototypeOf(a, px));', 'console.log(false);', 1],
        ['Object.getPrototypeOf(a) === px', 'false', 1],
      ],
      output: ['false', 'false true', 'false'],
    },
    {
      id: 'B Proxy가 하나라도 있으면 순환을 검사하지 않음',
      subs: [['console.log(Reflect.setPrototypeOf(m, n));', 'console.log(true);', 1]],
      output: ['true', 'true true', 'true'],
    },
  ],
}

function runModel(n: number, m: Model): string[] {
  let code = src(n)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count)
  return runExample(code)
}

// 모델마다 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['×××', '××○', '○○×', '○×○'],
  2: ['○○×', '×××', '×○○'],
  3: ['×××', '○×○', '×○×'],
  4: ['×○○○', '○×○○', '○○○×'],
  5: ['××○', '○○×'],
}
const MODEL_COUNT: Record<number, number> = { 1: 4, 2: 3, 3: 3, 4: 3, 5: 2 }

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델의 출력과 정답과의 줄별 일치 행렬', (n) => {
    expect(MODELS[n]).toHaveLength(MODEL_COUNT[n])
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

  it('정답 위치가 한 곳에 몰려 있지 않다', () => {
    expect(new Set(quizzes.map((x) => x.answer)).size).toBeGreaterThan(1)
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

// 식을 setup 뒤에서 실행해 값(String) 또는 오류 이름을 돌려준다.
function probe(setup: string, expr: string): string {
  const out = runExample(
    `${setup}\ntry { console.log(String(${expr})); } catch (e) { console.log(e.name); }`,
  )
  expect(out).toHaveLength(1)
  return out[0]
}

type Cell = { expr: string; result: string; cell: string }
const RETURNS_TARGET = '대상을 그대로 돌려줌'
const PROBE_ROWS: {
  first: string
  setup: string
  object: Cell
  reflect: Cell
  reason: string
}[] = [
  {
    first: '일반 객체에 지금과 같은 값',
    setup: 'var o = {};',
    object: {
      expr: 'Object.setPrototypeOf(o, Object.prototype) === o',
      result: 'true',
      cell: RETURNS_TARGET,
    },
    reflect: { expr: 'Reflect.setPrototypeOf(o, Object.prototype)', result: 'true', cell: 'true' },
    reason: '처음 검사에서 같은 값이면 바로 성공',
  },
  {
    first: '확장할 수 없는 대상에 다른 값',
    setup: 'var o = Object.preventExtensions({}); var p = {};',
    object: { expr: 'Object.setPrototypeOf(o, p)', result: 'TypeError', cell: 'TypeError' },
    reflect: { expr: 'Reflect.setPrototypeOf(o, p)', result: 'false', cell: 'false' },
    reason: '확장할 수 없으면 실패(예제 3)',
  },
  {
    first: 'Proxy가 없는 체인에서 순환이 생기는 값',
    setup: 'var a = {}; var b = Object.create(a);',
    object: { expr: 'Object.setPrototypeOf(a, b)', result: 'TypeError', cell: 'TypeError' },
    reflect: { expr: 'Reflect.setPrototypeOf(a, b)', result: 'false', cell: 'false' },
    reason: '새 프로토타입의 체인에서 대상을 만나면 실패(예제 1)',
  },
  {
    first: 'Object.prototype에 다른 값',
    setup: 'var bare = Object.create(null);',
    object: {
      expr: 'Object.setPrototypeOf(Object.prototype, bare)',
      result: 'TypeError',
      cell: 'TypeError',
    },
    reflect: {
      expr: 'Reflect.setPrototypeOf(Object.prototype, bare)',
      result: 'false',
      cell: 'false',
    },
    reason: '같은 값만 허용하는 SetImmutablePrototype(예제 2)',
  },
  {
    first: 'null·undefined가 아닌 원시 값 대상(프로토타입 인수는 객체나 null)',
    setup: '',
    object: { expr: 'Object.setPrototypeOf(1, null) === 1', result: 'true', cell: RETURNS_TARGET },
    reflect: { expr: 'Reflect.setPrototypeOf(1, null)', result: 'TypeError', cell: 'TypeError' },
    reason:
      'Object.setPrototypeOf는 원시 값이면 그대로 돌려주고, Reflect.setPrototypeOf는 대상이 객체가 아니면 TypeError(예제 4)',
  },
  {
    first: '프로토타입 인수가 객체도 null도 아님',
    setup: '',
    object: { expr: 'Object.setPrototypeOf({}, 2)', result: 'TypeError', cell: 'TypeError' },
    reflect: { expr: 'Reflect.setPrototypeOf({}, 2)', result: 'TypeError', cell: 'TypeError' },
    reason: '두 함수 모두 프로토타입 인수가 객체나 null이 아니면 TypeError',
  },
  {
    first: '대상이 null이나 undefined',
    setup: '',
    object: {
      expr: 'Object.setPrototypeOf(undefined, {})',
      result: 'TypeError',
      cell: 'TypeError',
    },
    reflect: { expr: 'Reflect.setPrototypeOf(null, {})', result: 'TypeError', cell: 'TypeError' },
    reason:
      'Object.setPrototypeOf는 RequireObjectCoercible, Reflect.setPrototypeOf는 대상이 객체가 아님',
  },
]

describe('정리표', () => {
  const rows = tableBody(mdx, ['경우', 'Object.setPrototypeOf', 'Reflect.setPrototypeOf', '이유'])

  it('행이 7개이고 첫 칸·이유 칸이 정한 값과 같다', () => {
    expect(rows).toHaveLength(7)
    expect(rows.map((r) => r[0])).toEqual(PROBE_ROWS.map((r) => r.first))
    expect(rows.map((r) => r[3])).toEqual(PROBE_ROWS.map((r) => r.reason))
  })

  it.each(PROBE_ROWS.map((r, i) => [i + 1, r] as const))(
    '%i행: 두 함수 칸이 탐침 식의 실행 결과와 같다',
    (i, r) => {
      expect(probe(r.setup, r.object.expr), `${i}행 Object`).toBe(r.object.result)
      expect(probe(r.setup, r.reflect.expr), `${i}행 Reflect`).toBe(r.reflect.result)
      expect(rows[i - 1][1]).toBe(r.object.cell)
      expect(rows[i - 1][2]).toBe(r.reflect.cell)
    },
  )

  it('같은 값이면 성공은 예외가 있다: false를 돌려주는 트랩이 있는 Proxy', () => {
    expect(
      probe(
        '',
        'Reflect.setPrototypeOf(new Proxy({}, { setPrototypeOf() { return false; } }), Object.prototype)',
      ),
    ).toBe('false')
  })

  it('Proxy가 끼면 Object.setPrototypeOf도 순환을 만든다(예제 5와 같은 배치)', () => {
    expect(
      probe(
        'var a = {}; var b = Object.create(a); var px = new Proxy(b, {});',
        'Object.setPrototypeOf(a, px) === a && Object.getPrototypeOf(px) === a',
      ),
    ).toBe('true')
  })
})

describe('본문의 확인용 코드', () => {
  const CYCLE =
    'var a = {}; var b = Object.create(a); var px = new Proxy(b, {}); Reflect.setPrototypeOf(a, px);'

  it('순환 체인에서 없는 키를 찾으면 Node에서는 a.nope·in·대입 모두 RangeError(접두를 붙여도 같다)', () => {
    for (const prefix of ['', STRICT]) {
      expect(probe(prefix + CYCLE, 'a.nope')).toBe('RangeError')
      expect(probe(prefix + CYCLE, "'nope' in a")).toBe('RangeError')
      expect(probe(prefix + CYCLE, '(a.nope = 1)')).toBe('RangeError')
    }
    expect(mdx).toContain(
      "`a.nope`, `'nope' in a`, `a.nope = 1`을 실행하면 Node에서는 셋 다 RangeError였습니다",
    )
  })

  it('배열과 함수도 같은 값이면 true, 순환이면 false', () => {
    expect(
      probe(
        'var arr = []; var child = Object.create(arr);',
        'Reflect.setPrototypeOf(arr, Array.prototype) + " " + Reflect.setPrototypeOf(arr, child)',
      ),
    ).toBe('true false')
    expect(
      probe(
        'function f() {} var fc = Object.create(f);',
        'Reflect.setPrototypeOf(f, Function.prototype) + " " + Reflect.setPrototypeOf(f, fc)',
      ),
    ).toBe('true false')
  })

  it('체인에 __proto__ 접근자가 없는 객체에 대입하면 오류 없이 자기 프로퍼티가 생긴다', () => {
    expect(
      probe(
        'var bare = Object.create(null); bare.__proto__ = bare;',
        'Object.getPrototypeOf(bare) === null && Object.hasOwn(bare, "__proto__")',
      ),
    ).toBe('true')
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

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'set-prototype-of',
    )
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('related에 연관 개념 5개가 있다', () => {
    for (const slug of [
      'prototype-chain',
      'property-attributes',
      'proxy-reflect',
      'object-literal-proto',
      'error-handling',
    ]) {
      expect(concept.related).toContain(slug)
    }
  })
})

const read = (slug: string) => readFileSync(join(dir, '..', slug, 'content.mdx'), 'utf8')
const LINK = '[프로토타입 바꾸기](/concepts/set-prototype-of)'

describe('연결', () => {
  it('본문이 앞 순서 3페이지와 뒤 순서 object-literal-proto를 링크한다', () => {
    for (const slug of ['prototype-chain', 'property-attributes', 'proxy-reflect']) {
      expect(mdx).toContain(`](/concepts/${slug})에서`)
    }
    expect(mdx).toContain('](/concepts/proxy-reflect#실패-알림-비교-표)')
    expect(mdx).toContain('](/concepts/object-literal-proto)에서 다룹니다')
  })

  it('prototype-chain: 본문·simplifications 문장과 related', () => {
    expect(read('prototype-chain')).toContain(`\`Object.setPrototypeOf\`는 ${LINK}에서 다룹니다.`)
    expect(
      prototypeChain.simplifications.some((s) =>
        s.includes('Object.setPrototypeOf는 프로토타입 바꾸기 개념에서 다룹니다.'),
      ),
    ).toBe(true)
    expect(prototypeChain.related).toContain('set-prototype-of')
  })

  it('property-attributes: 본문 문장 두 곳과 related', () => {
    const text = read('property-attributes')
    expect(text).toContain('확장 가능 여부(새 프로퍼티를 가질 수 있는지 등)를 끕니다.')
    expect(text).toContain(
      `\`Object.preventExtensions\`는 프로퍼티 쪽에서는 새 프로퍼티 추가만 막습니다. 확장할 수 없는 객체는 프로토타입을 다른 값으로 바꿀 수도 없는데, 이는 ${LINK}에서 다룹니다.`,
    )
    expect(propertyAttributes.related).toContain('set-prototype-of')
  })

  it('object-literal-proto: 본문 두 곳, simplifications 두 곳, related', () => {
    const text = read('object-literal-proto')
    expect(text).toContain(
      `(확인용 코드. 두 경우를 \`__proto__\` 대입으로 보이는 예제는 ${LINK}에 있습니다)`,
    )
    expect(text).toContain(
      `\`Object.setPrototypeOf\`와 \`Reflect.setPrototypeOf\`는 ${LINK}에서 다룹니다.`,
    )
    expect(
      objectLiteralProto.simplifications.some((s) =>
        s.includes('예제는 프로토타입 바꾸기 개념에 있습니다.'),
      ),
    ).toBe(true)
    expect(
      objectLiteralProto.simplifications.some((s) =>
        s.includes(
          'Object.setPrototypeOf와 Reflect.setPrototypeOf는 프로토타입 바꾸기 개념에서 다룹니다.',
        ),
      ),
    ).toBe(true)
    expect(objectLiteralProto.related).toContain('set-prototype-of')
  })
})
