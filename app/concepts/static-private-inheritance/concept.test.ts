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
  'static-private',
  'class-name',
  'instance-private',
  'private-method',
  'brand-check',
  'static-block',
]
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput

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
})

// --- 실행 도구 ---------------------------------------------------------------------------------------

type Run = { lines: string[]; thrown: string | null; line: number | null }

// 잡히지 않은 예외로 끝나는 모델도 그때까지의 출력과 예외 종류, 스택 맨 위의 줄을 얻는다.
function runModel(code: string): Run {
  const out: string[] = []
  const sandbox = { console: { log: (...a: unknown[]) => out.push(format(...a)) } }
  try {
    runInNewContext(code, sandbox, { timeout: 2000 })
  } catch (e) {
    const error = e as Error
    const where = /evalmachine\.<anonymous>:(\d+)/.exec(error.stack ?? '')
    return { lines: out, thrown: error.name, line: where ? Number(where[1]) : null }
  }
  return { lines: out, thrown: null, line: null }
}

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count = 1): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 퀴즈에 적는 형태: 잡히지 않은 TypeError는 호출한 줄을 말로 적는다.
function quizText(run: Run, callLine?: number): string {
  if (run.thrown === null) return run.lines.join(' / ')
  expect(run.thrown).toBe('TypeError')
  expect(run.lines).toEqual([])
  return `아무것도 출력하지 않고 ${callLine}번 줄의 호출에서 TypeError로 멈춘다`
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
// callLine: 잡히지 않은 TypeError로 멈추는 모델이 퀴즈에 적는 "호출한 줄"(원래 예제의 줄 번호)

// quiz: false는 출력만 단언하고 퀴즈 오답에는 쓰지 않는 모델이다(다른 모델과 출력이 같거나 본문에만 쓴다).
type Model = { name: string; apply: (code: string) => string; callLine?: number; quiz?: false }

const SUB_RESTATE =
  'class Sub extends Counter {\n  static #count = 0;\n  static inc() {\n    return ++this.#count;\n  }\n}'

const MODELS: Record<number, Model[]> = {
  1: [
    {
      name: 'A1: static private도 체인으로 함께 쓴다',
      apply: (c) => rep(c, 'return ++this.#count;', 'return ++Counter.#count;'),
    },
    {
      name: 'A2: 서브클래스가 static private의 복사본을 받는다',
      apply: (c) => rep(c, 'class Sub extends Counter {}', SUB_RESTATE),
    },
  ],
  2: [
    {
      name: 'B1: 클래스 이름으로 써도 서브클래스에는 따로 생긴다',
      apply: (c) =>
        rep(
          c,
          'class Sub extends Counter {}',
          'class Sub extends Counter {\n  static #count = 0;\n  static inc() {\n    return ++Sub.#count;\n  }\n}',
        ),
    },
    {
      name: 'B2: 클래스 이름으로 써도 서브클래스에서는 실패한다',
      apply: (c) => rep(c, 'return ++Counter.#count;', 'return ++this.#count;'),
      callLine: 8,
    },
  ],
  3: [
    {
      name: 'C1: 서브클래스 인스턴스는 부모의 private 필드를 받지 않는다',
      // 한 줄로 바꿔 호출한 줄 번호(18)를 그대로 둔다.
      apply: (c) =>
        rep(
          c,
          'class Child extends Base {}',
          'class Child { getId() { return Base.prototype.getId.call(this); } }',
        ),
      callLine: 18,
    },
    {
      name: 'C2: private 필드도 체인으로 찾는다',
      apply: (c) =>
        rep(
          c,
          '    return this.#id;',
          '    let o = this;\n    while (o !== null && !(#id in o)) o = Object.getPrototypeOf(o);\n    return o.#id;',
        ),
    },
  ],
  4: [
    {
      name: 'D1: private 메서드는 프로토타입의 숨은 문자열 키 프로퍼티다',
      apply: (c) => {
        const code = rep(c, '  #secret() {', "  ['#secret']() {")
        return rep(code, 'this.#secret', "this['#secret']", 2)
      },
    },
    {
      name: 'D1s: private 메서드는 프로토타입의 숨은 심벌 키 프로퍼티다',
      apply: (c) => {
        let code = rep(c, 'class Box {', "const secret = Symbol('secret');\nclass Box {")
        code = rep(code, '  #secret() {', '  [secret]() {')
        return rep(code, 'this.#secret', 'this[secret]', 2)
      },
      quiz: false,
    },
    {
      name: 'D2: private 메서드도 private 필드처럼 대입할 수 있다',
      apply: (c) =>
        rep(
          c,
          "  #secret() {\n    return 'hidden';\n  }\n",
          "  #secret = function () {\n    return 'hidden';\n  };\n",
        ),
    },
  ],
  5: [
    {
      name: 'E1: #x in은 instanceof와 같다',
      apply: (c) => rep(c, '#x in o', 'o instanceof Point'),
    },
    {
      name: "E2: #x in은 문자열 키 '#x'를 찾는다",
      apply: (c) => rep(c, '#x in o', "'#x' in o"),
      quiz: false,
    },
    {
      name: 'E3: #x in은 프로토타입 체인을 따라 찾는다',
      apply: (c) =>
        rep(
          c,
          '    return #x in o;',
          '    while (o !== null && !(#x in o)) o = Object.getPrototypeOf(o);\n    return o !== null;',
        ),
    },
  ],
  6: [
    {
      name: 'F1: static 블록은 static 필드가 모두 정해진 뒤에 실행된다',
      apply: (c) =>
        rep(
          c,
          "  static {\n    mark('block ' + (this === Config));\n  }\n  static b = mark('b');\n",
          "  static b = mark('b');\n  static {\n    mark('block ' + (this === Config));\n  }\n",
        ),
    },
    {
      name: 'F2: static 블록은 서브클래스를 만들 때 다시 실행된다',
      apply: (c) =>
        rep(
          c,
          'class Sub extends Config {}',
          "class Sub extends Config {\n  static {\n    mark('block ' + (this === Config));\n  }\n}",
        ),
    },
  ],
}

const answerText = (n: number) => expectedOf(n).join(' / ')
const modelText = (n: number, m: Model) => quizText(runModel(m.apply(src(n))), m.callLine)

describe('틀린 모델', () => {
  it('치환 없이 같은 실행기로 돌리면 expectedOutput과 같다(실행기 대조)', () => {
    for (const n of NUMBERS) {
      const run = runModel(src(n))
      expect(run.thrown, `예제 ${n}`).toBeNull()
      expect(run.lines, `예제 ${n}`).toEqual(expectedOf(n))
    }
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
    expect(out(1, 0)).toBe('1 true true / 2 / 3')
    expect(out(1, 1)).toBe('1 true true / 1 / 2')
    expect(out(2, 0)).toBe('1 1 2')
    expect(out(2, 1)).toBe('아무것도 출력하지 않고 8번 줄의 호출에서 TypeError로 멈춘다')
    expect(out(3, 0)).toBe('아무것도 출력하지 않고 18번 줄의 호출에서 TypeError로 멈춘다')
    expect(out(3, 1)).toBe('7 true / TypeError 7')
    expect(out(4, 0)).toBe('hidden hidden / undefined changed')
    expect(out(4, 1)).toBe('hidden hidden / undefined changed')
    expect(out(4, 2)).toBe('hidden TypeError / undefined changed')
    expect(out(5, 0)).toBe('true true / true true true false / false')
    expect(out(5, 1)).toBe('false false / true false false false / TypeError')
    expect(out(5, 2)).toBe('true true / true false true false / TypeError')
    expect(out(6, 0)).toBe('a,b,block true,after / a b false a')
    expect(out(6, 1)).toBe('a,block true,b,after,block false / a b false a')
  })

  it('잡히지 않은 TypeError(B2, C1)는 스택 맨 위 줄이 메서드 본문 4번 줄이고, 원래 예제의 호출 줄이 N번 줄이다', () => {
    for (const [n, i, callLine, callee] of [
      [2, 1, 8, 'Sub.inc()'],
      [3, 0, 18, 'c.getId()'],
    ] as const) {
      const run = runModel(MODELS[n][i].apply(src(n)))
      expect(run.thrown, `예제 ${n}`).toBe('TypeError')
      expect(run.lines, `예제 ${n}`).toEqual([])
      expect(run.line, `예제 ${n}`).toBe(4)
      expect(MODELS[n][i].callLine).toBe(callLine)
      expect(src(n).split('\n')[callLine - 1], `예제 ${n}`).toContain(callee)
      // 4번 줄은 원래 예제에서도 private 요소를 읽는 메서드 본문이다.
      expect(src(n).split('\n')[3], `예제 ${n}`).toMatch(/#(count|id)/)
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
  return { block: body, choices, answer, example }
})

describe('퀴즈', () => {
  it('퀴즈가 예제 1~6마다 하나씩 6개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    expect([...exampleFilesByNumber(mdx).keys()]).toEqual(NUMBERS)
  })

  it('선택지와 정답 위치가 계획과 같다', () => {
    expect(quizzes.map((q) => q.choices)).toEqual([
      ['1 true true / 2 / 3', '1 true true / 1 / 2', '1 true true / TypeError / 2'],
      ['1 1 2', '1 2 3', '아무것도 출력하지 않고 8번 줄의 호출에서 TypeError로 멈춘다'],
      [
        '7 true / TypeError TypeError',
        '7 true / TypeError 7',
        '아무것도 출력하지 않고 18번 줄의 호출에서 TypeError로 멈춘다',
      ],
      [
        'hidden TypeError / TypeError hidden',
        'hidden hidden / undefined changed',
        'hidden TypeError / undefined changed',
      ],
      [
        'true true / true true true false / false',
        'true true / true false true false / TypeError',
        'true true / true false false false / TypeError',
      ],
      [
        'a,b,block true,after / a b false a',
        'a,block true,b,after / a b false a',
        'a,block true,b,after,block false / a b false a',
      ],
    ])
    expect(quizzes.map((q) => q.answer)).toEqual([2, 1, 0, 0, 2, 1])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지는 실제 출력이고 선택지에 중복이 없다', (n) => {
    const quiz = quizzes.find((q) => q.example === n)!
    expect(quiz.answer).toBeLessThan(quiz.choices.length)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 오답 선택지 집합은 모델 출력 집합과 같다', (n) => {
    const quiz = quizzes.find((q) => q.example === n)!
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].filter((m) => m.quiz !== false).map((m) => modelText(n, m))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
    expect(fromModels).toHaveLength(wrong.length)
  })

  it('정답 위치(answer)가 예제마다 모두 같지는 않다', () => {
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(1)
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없고 오답 모델을 짚는다', () => {
    for (const q of quizzes) {
      expect(q.block, `예제 ${q.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      expect(q.block, `예제 ${q.example}`).toContain('모델')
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

describe('private 요소 위치 표', () => {
  const rows = tableBody(mdx, [
    '요소',
    '더해지는 객체와 시점',
    '서브클래스(또는 그 인스턴스)에서 읽으면',
    '근거',
  ])

  it('행이 5개이고 첫 칸이 계획과 같다', () => {
    expect(rows).toHaveLength(5)
    expect(rows.map((r) => r[0])).toEqual([
      '인스턴스 private 필드 #id',
      'private 메서드 #secret()',
      'static private 필드 static #count',
      'static private 메서드 static #helper()',
      'static public 필드 static a',
    ])
    expect(rows.map((r) => r[3])).toEqual([
      '예제 3',
      '예제 4(서브클래스 부분은 확인용 코드)',
      '예제 1',
      '—(확인용 코드)',
      '예제 6',
    ])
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
  const probe = (setup: string, expr: string) =>
    runInNewContext(
      `${setup}\ntry { JSON.stringify(${expr}); } catch (e) { e.name; }`,
      {},
    ) as string

  it('static private 메서드도 this가 서브클래스이면 TypeError이다(표 4행)', () => {
    const setup = `class H { static #helper() { return 'h'; } static run() { return this.#helper(); } }
    class HS extends H {}`
    expect(probe(setup, 'H.run()')).toBe('"h"')
    expect(probe(setup, 'HS.run()')).toBe('TypeError')
  })

  it('static private 필드도 같다(표 3행)이고 static public 필드는 체인으로 읽힌다(표 5행)', () => {
    const setup = `class H { static #n = 1; static a = 'a'; static rd() { return this.#n; } }
    class HS extends H {}`
    expect(probe(setup, 'H.rd()')).toBe('1')
    expect(probe(setup, 'HS.rd()')).toBe('TypeError')
    expect(probe(setup, 'HS.a')).toBe('"a"')
    expect(probe(setup, "Object.hasOwn(HS, 'a')")).toBe('false')
  })

  it('private 메서드 함수는 인스턴스끼리 공유된다(NOTE)', () => {
    const setup = 'class S { #m() {} static same(a, b) { return a.#m === b.#m; } }'
    expect(probe(setup, 'S.same(new S(), new S())')).toBe('true')
  })

  it('부모의 private 메서드와 필드는 서브클래스 인스턴스에서 쓸 수 있다(표 1·2행)', () => {
    const setup = `class A { #p() { return 1; } #f = 2; static r(o) { return o.#p(); } static f(o) { return o.#f; } }
    class B extends A {}`
    expect(probe(setup, 'A.r(new B())')).toBe('1')
    expect(probe(setup, 'A.f(new B())')).toBe('2')
  })

  it('#x in은 객체가 아니면 TypeError이다(null 포함)', () => {
    const setup = 'class K { #x; static t(o) { return #x in o; } }'
    expect(probe(setup, 'K.t(null)')).toBe('TypeError')
    expect(probe(setup, 'K.t(new K())')).toBe('true')
  })

  it('서브클래스에 같은 철자의 static #count만 선언해도 부모의 inc는 TypeError이다(Private Name 정체성)', () => {
    const setup = `class Counter { static #count = 0; static inc() { return ++this.#count; } }
    class Sub extends Counter { static #count = 0; }`
    expect(probe(setup, 'Counter.inc()')).toBe('1')
    expect(probe(setup, 'Sub.inc()')).toBe('TypeError')
  })

  it('부모 생성자 안에서 #id in this는 서브클래스 인스턴스에서 true이다', () => {
    const setup = `class P { #id = 1; constructor() { this.has = #id in this; } }
    class Q extends P {}`
    expect(probe(setup, 'new Q().has')).toBe('true')
  })

  it('부모 생성자가 다른 객체를 return하면 파생 클래스의 #x는 그 객체에 더해진다(다루지 않는 것)', () => {
    const setup = `class Ret { constructor(o) { return o; } }
    class Stamp extends Ret { #x = 1; static has(o) { return #x in o; } }
    const plain = {};
    new Stamp(plain);`
    expect(probe(setup, 'Stamp.has(plain)')).toBe('true')
    expect(probe(setup, 'plain instanceof Stamp')).toBe('false')
    // 같은 객체에 다시 더하면 TypeError다.
    expect(probe(setup, 'new Stamp(plain)')).toBe('TypeError')
  })

  it("private 메서드는 문자열 키 '#secret'으로 찾을 수 없다", () => {
    const setup = "class Q { #secret() { return 1; } static get(o) { return o['#secret']; } }"
    // JSON.stringify(undefined)는 undefined를 돌려준다.
    expect(probe(setup, 'Q.get(new Q())')).toBeUndefined()
  })

  it('서브클래스 본문에서 부모의 #id를 쓰면 실행 전에 SyntaxError이다', () => {
    const code = 'class A { #x = 1; } class B extends A { m() { return this.#x; } }'
    expect(() => runInNewContext(code)).toThrowError(
      expect.objectContaining({ name: 'SyntaxError' }),
    )
  })
})

// --- 메타와 본문 조건 ----------------------------------------------------------------------------

describe('메타와 본문 조건', () => {
  it('summary에 "객체"가 있어 홈의 "객체" 검색에 걸린다', () => {
    expect(filterConcepts([concept], '객체').map((c) => c.slug)).toEqual([
      'static-private-inheritance',
    ])
  })

  it('order는 247이고 summary는 160자 이하이며 category는 objects, reviewedAt은 2026-11-30이다', () => {
    expect(concept.order).toBe(247)
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-11-30')
  })

  it('goals가 4개이고 백틱이 없으며 simplifications가 7개이다', () => {
    expect(concept.goals).toHaveLength(4)
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.simplifications).toHaveLength(7)
  })

  it('영어 인용문은 PrivateMethodOrAccessorAdd NOTE의 첫 문장뿐이다', () => {
    const quotes = [...mdx.matchAll(/^> (\S.*)$/gm)].map((m) => m[1])
    expect(quotes).toEqual([
      'The values for private methods and accessors are shared across instances.',
    ])
  })

  it('독자용 본문에 "테스트"와 eval이 없고 문단이 import·export로 시작하지 않는다', () => {
    expect(mdx).not.toContain('테스트')
    expect(mdx).not.toMatch(/\beval\b/)
    expect(mdx).not.toMatch(/^(import|export)\b/m)
  })

  it('"브랜드 검사"가 명세 본문의 용어가 아니라 TC39 제안에서 온 통용어라고 밝힌다', () => {
    expect(mdx).toContain('"브랜드 검사"')
    expect(mdx).toContain('명세 본문의 용어는 아니지만')
    expect(mdx).toContain('Ergonomic brand checks for Private Fields')
  })

  it('동작 원리의 h3 8개가 계획과 같다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect([...section.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      'private 요소는 객체 자신에게서만 찾는다',
      'static private은 클래스 객체 하나에만 있다',
      '클래스 이름으로 쓰면 같은 값을 공유한다',
      '인스턴스 private은 생성자가 그 객체에 더한다',
      'private 메서드는 프로토타입에 없고 바꿀 수 없다',
      '#x in은 그 이름이 객체에 있는지 본다',
      'static 블록은 클래스 평가 때 한 번 실행된다',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('동작 원리에 계획의 링크 6개가 모두 있다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    for (const link of [
      '[try/catch/finally](/concepts/error-handling)',
      '[클래스의 getter와 setter](/concepts/class-accessors)',
      '[this 바인딩](/concepts/this-binding)',
      '[클래스 상속과 super](/concepts/class-inheritance)',
      '[클래스는 함수다](/concepts/class-basics)',
      '[프로토타입 체인](/concepts/prototype-chain)',
    ]) {
      expect(section, link).toContain(link)
    }
  })

  it('흔한 오해 Callout 4개의 제목이 계획과 같다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      'static private 필드도 static 메서드처럼 상속된다',
      'private 필드는 서브클래스에서 쓸 수 없다',
      'private 메서드는 프로토타입에 숨겨진 메서드다',
      '#x in은 instanceof와 같다',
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
