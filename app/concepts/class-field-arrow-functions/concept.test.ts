import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept } from './meta'
import { resultRows, summaryRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 4개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'field-arrow-this',
      'own-per-instance',
      'initializer-this',
      'subclass-shadow',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Sub = [string, string, number]
type Model = { id: string; output: string[]; subs: Sub[] }

const substitute = (n: number, subs: Sub[]) => {
  let code = src(n)
  for (const [from, to, count] of subs) code = rep(code, from, to, count)
  return code
}

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다. 1A는 TypeError로 멈춰 출력이 없다.
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: '1A',
      output: [],
      subs: [
        ['inc = () => {', 'inc() {', 1],
        ['  };\n  peek', '  }\n  peek', 1],
      ],
    },
    {
      id: '1B',
      output: ['NaN NaN 0', 'true true true'],
      subs: [
        [
          '  inc = () => {\n    this.count += 1;\n    return this.count;\n  };\n',
          '  inc = outerInc;\n',
          1,
        ],
        [
          'class Counter {',
          'const outerInc = () => {\n  this.count += 1;\n  return this.count;\n};\nclass Counter {',
          1,
        ],
      ],
    },
  ],
  2: [
    {
      id: '2C',
      output: ['false true false true', 'true true', '2 1 ["count"]'],
      subs: [['inc = () => ++this.count;', 'inc() { return ++this.count; }', 1]],
    },
    {
      id: '2D',
      output: ['true false false true', 'false true', '2 1 ["count"]'],
      subs: [
        [
          '  count = 0;\n',
          "  count = 0;\n  constructor() { Object.defineProperty(this, 'inc', { enumerable: false }); }\n",
          1,
        ],
      ],
    },
  ],
  3: [
    {
      id: '3A',
      output: ['true true', 'true false', 'false'],
      subs: [
        [
          '  plain = function () {\n    return this;\n  };',
          '  plain = function () {\n    return this;\n  }.bind(this);',
          1,
        ],
      ],
    },
    {
      id: '3B',
      output: ['false false', 'true true', 'true'],
      subs: [
        ['  arrow = () => this;', '  arrow = outerArrow;', 1],
        ['class Probe {', 'const outerArrow = () => this;\nclass Probe {', 1],
      ],
    },
  ],
  4: [
    {
      id: '4D',
      output: ['child method child+base method function', 'false child method', 'child field'],
      subs: [
        [
          "  greet = () => 'base field';\n  hello() {",
          "  greet() {\n    return 'base field';\n  }\n  hello() {",
          1,
        ],
      ],
    },
    {
      id: '4E',
      output: ['base field child+base method function', 'true child method', 'child field'],
      subs: [
        [
          'class Child extends Base {',
          "Base.prototype.greet = () => 'base field';\nclass Child extends Base {",
          1,
        ],
      ],
    },
    {
      id: '4F',
      output: ['base field child+base method undefined', 'true child method', 'base field'],
      subs: [["  greet = () => 'child field';", "  greet() {\n    return 'child field';\n  }", 1]],
    },
  ],
}

// 모델마다 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['××', '×○'],
  2: ['×××', '○○×'],
  3: ['○××', '×○○'],
  4: ['××○', '×○○', '○○×'],
}

// 스크립트를 실행하다 던져진 오류의 이름(vm 컨텍스트의 오류라 instanceof로는 비교할 수 없다)
function errorName(code: string): string {
  try {
    runExample(code)
    return 'none'
  } catch (e) {
    return (e as Error).name
  }
}

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델 출력과 정답과의 줄별 일치 행렬', (n) => {
    const matrix = MODELS[n].map((m) => {
      const code = substitute(n, m.subs)
      for (const prefix of ['', STRICT]) {
        if (m.id === '1A') {
          expect(errorName(prefix + code), m.id).toBe('TypeError')
        } else {
          expect(runExample(prefix + code), m.id).toEqual(m.output)
        }
      }
      return expectedOf(n)
        .map((line, i) => (m.output[i] === line ? '○' : '×'))
        .join('')
    })
    expect(matrix).toEqual(SAME_AS_ANSWER[n])
  })

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    MODELS[n].forEach((m, i) => {
      if (m.id === '1A') {
        expect(section, m.id).toContain('TypeError로 멈춰 출력이 없습니다(××)')
      } else {
        expect(section, m.id).toContain(m.output.join(' / '))
        expect(section, m.id).toContain(`(${SAME_AS_ANSWER[n][i]})`)
      }
      expect(section, m.id).toContain(`모델 ${m.id}(`)
    })
  })

  it('모델 1B와 3B는 스크립트 최상위 this가 전역 객체라는 전제를 밝힌다', () => {
    expect(mdx).toContain(
      '모델 1B와 3B는 스크립트 최상위의 `this`가 전역 객체라는 전제에서 나온 출력입니다.',
    )
    expect(concept.simplifications.join('\n')).toContain(
      '결과와 이유의 모델 1B와 3B는 스크립트 최상위의 this가 전역 객체라는 전제의 출력입니다.',
    )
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

const ONE_A_CHOICE = 'TypeError로 멈추고 아무것도 출력하지 않는다'

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 4개 있고 정답 위치(0부터)가 1·2·0·1이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 2, 0, 1])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = MODELS[n].length + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].map((m) => (m.id === '1A' ? ONE_A_CHOICE : m.output.join(' / ')))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
  })

  it('explanation 속성에는 큰따옴표가 없고 모델 이름을 모두 든다', () => {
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
  it('데이터 파일로 그리고(rows.map), 행이 4개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { resultRows, summaryRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows).toHaveLength(4)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
    })
  })
})

describe('정리표', () => {
  // 클래스 본문의 한 멤버 선언을 넣고 prototype·인스턴스·하위 클래스로 확인용 코드를 실행해 표의 칸 문구로 바꾼다.
  function probe(decl: string) {
    const out = runExample(
      `class B { ${decl} }
class S extends B { n() { return 'sub'; } check() { return typeof super.n; } }
const a = new B();
const b = new B();
const d = a.n;
const detached = d() === a ? 'instance' : d() === undefined ? 'undefined' : 'other';
console.log(JSON.stringify({
  ownA: Object.hasOwn(a, 'n'),
  enumA: a.propertyIsEnumerable('n'),
  ownProto: Object.hasOwn(B.prototype, 'n'),
  enumProto: B.prototype.propertyIsEnumerable('n'),
  same: a.n === b.n,
  detached: detached,
  override: new S().n() === 'sub' ? 'sub' : 'shadowed',
  superType: new S().check(),
}));`,
    )
    expect(out).toHaveLength(1)
    const p = JSON.parse(out[0]) as {
      ownA: boolean
      enumA: boolean
      ownProto: boolean
      enumProto: boolean
      same: boolean
      detached: string
      override: string
      superType: string
    }
    const where = p.ownA
      ? `인스턴스의 자기 프로퍼티(${p.enumA ? '열거됨' : '열거되지 않음'})`
      : p.ownProto
        ? `prototype(${p.enumProto ? '열거됨' : '열거되지 않음'})`
        : '없음'
    return {
      where,
      perInstance: p.same ? '아니오' : '예',
      detached: p.detached === 'instance' ? '그 인스턴스' : p.detached,
      override: p.override === 'sub' ? '하위 클래스 메서드가 쓰인다' : '필드에 가려진다',
      superLookup: p.superType === 'function' ? '부모 메서드를 찾는다' : '찾지 못한다',
    }
  }

  it('행이 3개이고 종류가 정한 순서이다', () => {
    expect(mdx).toContain('{summaryRows.map((row) => (')
    expect(summaryRows.map((r) => r.kind)).toEqual([
      '메서드 m() {}',
      '화살표 함수 필드 f = () => {}',
      '일반 함수 필드 g = function () {}',
    ])
  })

  it('행마다 칸이 확인용 코드를 실행한 결과와 같다(일반 함수 필드의 열거 가능 포함)', () => {
    const decls = ['n() { return this; }', 'n = () => this;', 'n = function () { return this; };']
    summaryRows.forEach((row, i) => {
      const { where, perInstance, detached, override, superLookup } = probe(decls[i])
      expect(
        {
          where: row.where,
          perInstance: row.perInstance,
          detached: row.detached,
          override: row.override,
          superLookup: row.superLookup,
        },
        row.kind,
      ).toEqual({ where, perInstance, detached, override, superLookup })
    })
    expect(summaryRows[2].where).toContain('열거됨')
  })

  it('표 앞에 마지막 두 열의 전제와 찾지 못한다 조건 문장이 있다', () => {
    expect(mdx).toContain(
      '마지막 두 열은 각 행의 형태를 부모 클래스에 두고 하위 클래스에 같은 이름 메서드를 정의했을 때이며, "찾지 못한다"는 부모 prototype 체인에 같은 이름이 없을 때입니다.',
    )
    expect(mdx).toContain("{'떼어 내 객체 없이 부를 때 this'}")
  })
})

// --- 본문의 확인용 코드 ----------------------------------------------------------------------------

describe('본문의 확인용 코드', () => {
  it('화살표 필드에 call과 bind를 써도 this는 그대로라 5 5 5이다', () => {
    const out = runExample(
      `class A { x = 5; g = () => this.x; }
const g = new A().g;
console.log(g(), g.call({ x: 9 }), g.bind({ x: 7 })());`,
    )
    expect(out).toEqual(['5 5 5'])
  })

  it('prototype의 dec를 열거 가능으로 바꿔도 Object.keys(a)는 그대로다(자기 프로퍼티가 아니라서 빠진다)', () => {
    const code = rep(
      src(2),
      'const a = new Counter();',
      "Object.defineProperty(Counter.prototype, 'dec', { enumerable: true });\nconst a = new Counter();",
      1,
    )
    expect(runExample(code)[2]).toBe('2 1 ["count","inc"]')
    expect(mdx).toContain(
      '메서드 `dec`는 `a`의 자기 프로퍼티가 아니라 `Counter.prototype`에 있으므로 목록에 없습니다. `Object.keys`는 자기 프로퍼티만 나열합니다.',
    )
    expect(mdx).not.toContain('열거되지 않아 목록에 없습니다')
  })

  it('Node의 CommonJS 파일에서 최상위 this는 module.exports이고 ES 모듈에서는 undefined라 모델 1B는 TypeError다', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'class-field-arrow-'))
    const run = (name: string, code: string) => {
      const path = join(tmp, name)
      writeFileSync(path, code)
      try {
        return execFileSync(process.execPath, [path], {
          encoding: 'utf8',
          stdio: ['ignore', 'pipe', 'pipe'],
        }).trim()
      } catch (e) {
        return String((e as { stderr: string }).stderr)
      }
    }
    try {
      expect(
        run('lit.cjs', 'const o = { m: () => this }; console.log(o.m() === module.exports);'),
      ).toBe('true')
      expect(run('lit.mjs', 'const o = { m: () => this }; console.log(o.m() === undefined);')).toBe(
        'true',
      )
      const code = substitute(1, MODELS[1].find((m) => m.id === '1B')!.subs)
      expect(run('m1b.cjs', code)).toBe('NaN NaN 0\ntrue true true')
      expect(run('m1b.mjs', code)).toMatch(/TypeError: Cannot read properties of undefined/)
    } finally {
      rmSync(tmp, { recursive: true, force: true })
    }
  })

  it('객체 리터럴의 화살표 함수는 바깥 this이고 필드의 화살표 함수는 인스턴스이다', () => {
    const out = runExample(
      `const o = { m: () => this };
class K { m = () => this; }
const k = new K();
console.log(o.m() === globalThis, k.m() === k);`,
    )
    expect(out).toEqual(['true true'])
  })

  it('부모 필드 이름이 toString이면 super.toString은 Object.prototype의 것이다', () => {
    const out = runExample(
      `class B { toString = () => 'x'; }
class S extends B { t() { return super.toString === Object.prototype.toString; } }
console.log(new S().t());`,
    )
    expect(out).toEqual(['true'])
  })

  it('일반 함수 필드: 인스턴스마다 새 함수이고 prototype에 없으며 메서드를 가리고 super로 찾지 못한다', () => {
    const out = runExample(
      `class B { g = function () { return 'base field'; }; }
class S extends B { g() { return 'child method'; } c() { return typeof super.g; } }
const a = new B();
const b = new B();
const s = new S();
console.log(a.g === b.g, Object.hasOwn(B.prototype, 'g'), Object.hasOwn(a, 'g'), s.g(), s.c());`,
    )
    expect(out).toEqual(['false false true base field undefined'])
  })

  it('하위 클래스 메서드가 오버라이드하면 쓰이고 부모 prototype에서 찾으면 function이다', () => {
    const out = runExample(
      `class B { c() { return 'base'; } }
class S extends B { c() { return 'child'; } d() { return typeof super.c; } }
console.log(new S().c(), new S().d());`,
    )
    expect(out).toEqual(['child function'])
  })
  it('static 필드의 초기화 식에서 this는 클래스 자신이다(다루지 않는 범위의 근거)', () => {
    expect(
      runExample(
        'class S { static f = () => this; } const f = S.f; console.log(f() === S, Object.hasOwn(S, "f"));',
      ),
    ).toEqual(['true true'])
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const FORBIDDEN = [
    /this를 (묶|바인딩|캡처)/,
    /캡처/,
    /복사/,
    /공유/,
    /메모리/,
    /성능/,
    /테스트/,
    /\beval\b/,
  ]

  it('mdx·simplifications·goals에 금지 표현이 없다', () => {
    for (const bad of FORBIDDEN) {
      expect(mdx, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
    }
  })

  it('명세 절 번호 표기와 sec- 앵커 이름이 본문에 없다', () => {
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?\b/)
    expect(mdx).not.toContain('sec-')
  })

  it('Callout이 3개이고 제목이 정한 문구이다', () => {
    const titles = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)"/g)].map((m) => m[1])
    expect(titles).toEqual([
      '클래스 필드에 두면 어떤 함수든 this가 인스턴스로 고정된다',
      '화살표 필드도 메서드처럼 prototype에 하나 있다',
      '하위 클래스에서 같은 이름 메서드를 정의하면 부모의 화살표 필드를 덮어쓴다',
    ])
  })

  it('초기화 함수가 이 페이지가 붙인 이름이고 명세는 [[Initializer]]에 저장한다고 밝힌다', () => {
    expect(mdx).toContain(
      '`[[Initializer]]`에 저장합니다. 이 페이지는 이 함수를 초기화 함수라고 부르겠습니다',
    )
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·order·category가 확정값이다', () => {
    expect(concept.title).toBe(
      '클래스 필드의 화살표 함수: 메서드는 떼면 this를 잃는데 필드의 화살표 함수는 왜 안 잃을까',
    )
    expect(concept.order).toBe(251)
    expect(concept.category).toBe('objects')
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'class-field-arrow-functions',
    )
  })

  it('goals와 simplifications에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
    for (const s of concept.simplifications) expect(s).not.toContain('`')
  })

  it('simplifications가 초기화 함수, 모델 1B·3B의 전제, 다루지 않는 범위를 밝힌다', () => {
    const all = concept.simplifications.join('\n')
    expect(all).toContain(
      '필드 정의 레코드의 [[Initializer]]에 저장하고, 이 페이지는 초기화 함수라고 부릅니다',
    )
    expect(all).toContain('ES 모듈로 실행하면 모델 1B는 TypeError로 멈춥니다')
    expect(all).toContain('static 필드(초기화 식의 this가 클래스 자신)의 화살표 함수, private 필드')
  })

  it('선행 개념 label이 각 페이지 title의 콜론 앞부분과 같고 order가 앞선다', () => {
    const all = listConcepts()
    expect(concept.prerequisites.map((p) => p.slug)).toEqual(['class-basics', 'arrow-functions'])
    for (const p of concept.prerequisites) {
      const target = all.find((c) => c.slug === p.slug)!
      expect(p.label).toBe(target.title.split(':')[0])
      expect(target.order).toBeLessThan(concept.order)
    }
  })

  it('related가 정한 8개이고 본문 링크의 slug가 모두 related에 있다', () => {
    expect(concept.related).toEqual([
      'class-basics',
      'arrow-functions',
      'this-binding',
      'class-accessors',
      'class-computed-keys',
      'class-inheritance',
      'strict-mode',
      'es-modules',
    ])
    const linked = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z-]+)\)/g)].map((m) => m[1]))
    for (const slug of linked) expect(concept.related, slug).toContain(slug)
  })
})
