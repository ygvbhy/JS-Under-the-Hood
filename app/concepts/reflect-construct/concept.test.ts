import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as arraySubclassConcept } from '../array-subclass/meta'
import { concept as classInheritanceConcept } from '../class-inheritance/meta'
import { concept as newOperatorConcept } from '../new-operator/meta'
import { concept as promiseMapSetConcept } from '../promise-map-set-subclass/meta'
import { concept as proxyReflectConcept } from '../proxy-reflect/meta'
import { concept } from './meta'
import { resultRows, roleRows, trapRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown

// 오답 모델이 멈추면 "(N번 줄에서 TypeError로 멈춤)" 한 줄을 출력 끝에 붙인다. N은 예제 코드의 줄 번호(스택의 마지막 사용자 코드 줄)이다.
function runModel(code: string): string[] {
  const out: string[] = []
  try {
    runInNewContext(code, { console: { log: (...a: unknown[]) => out.push(format(...a)) } })
  } catch (e) {
    const err = e as Error
    const frames = [...String(err.stack).matchAll(/evalmachine\.<anonymous>:(\d+)/g)]
    out.push(`(${frames.at(-1)![1]}행에서 ${err.constructor.name}로 멈춤)`)
  }
  return out
}

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'reflect-construct',
      'class-target',
      'not-constructor',
      'builtin-date',
      'function-proxy',
      'callable',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['F G function', 'true false true', 'hello'],
      ['D D', 'true true true', 'D field undefined B field'],
      ['TypeError', 'TypeError', 'TypeError', 'a'],
      ['false true undefined', '[object Date] 0', 'true [object Object]', 'true 5'],
      ['8 10 function', '1 true false', '7 true'],
      ['object', 'TypeError', 'function 1', 'TypeError false', 'TypeError'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('제목 그대로의 코드: Reflect.construct(F, [], G)는 F의 인스턴스가 아니고 G의 인스턴스이다', () => {
    const code =
      'function F() {} function G() {} const x = Reflect.construct(F, [], G); console.log(x instanceof F, x instanceof G);'
    expect(runExample(code)).toEqual(['false true'])
    expect(runExample(STRICT + code)).toEqual(['false true'])
  })

  it('함수 줄 번호: 모델이 멈추는 줄이 예제 코드의 해당 줄이다', () => {
    const at = (n: number, line: number) => src(n).split('\n')[line - 1]
    expect(at(1, 15)).toBe('console.log(b.hello());')
    expect(at(3, 20)).toBe("console.log(Reflect.construct(F, { length: 1, 0: 'a' }).x);")
    expect(at(4, 4)).toBe(
      'console.log(Object.prototype.toString.call(d), Date.prototype.getTime.call(d));',
    )
    expect(at(4, 10)).toBe('console.log(Object.getPrototypeOf(h) === Date.prototype, h.getTime());')
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = {
  id: string
  example: number
  output: string[]
  sites: number
  subs: Sub[]
  // 예제 코드 앞에 같은 줄로 붙이는 코드(줄 번호를 바꾸지 않는다)
  prefix?: string
}

const FAKE = (body: string) =>
  `const RC = Reflect.construct; Reflect.construct = function (t, args, nt) { ${body} }; `
const B_LINE = 'const b = Reflect.construct(F, [], G);'

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다(치환 횟수는 sites와 같아야 한다).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    sites: 1,
    output: lines('F F undefined / true true false / (15행에서 TypeError로 멈춤)'),
    subs: [['Reflect.construct(F, [], G)', 'Reflect.construct(F, [])', 1]],
  },
  {
    id: '1B',
    example: 1,
    sites: 1,
    output: lines('G body / F undefined undefined / true false true / hello'),
    subs: [['Reflect.construct(F, [], G)', 'new G()', 1]],
  },
  {
    id: '1C',
    example: 1,
    sites: 1,
    output: lines('F none function / true false true / hello'),
    subs: [[B_LINE, 'const b = Object.create(G.prototype); F.call(b);', 1]],
  },
  {
    id: '1D',
    example: 1,
    sites: 1,
    output: lines('F F undefined / true false true / hello'),
    subs: [[B_LINE, 'const b = new F(); Object.setPrototypeOf(b, G.prototype);', 1]],
  },
  {
    id: '1E',
    example: 1,
    sites: 1,
    output: lines('F G undefined / true false true / hello'),
    subs: [
      [
        B_LINE,
        "const b = Reflect.construct(F, [], Object.defineProperty(function () {}, 'name', { value: 'G' })); Object.setPrototypeOf(b, G.prototype);",
        1,
      ],
    ],
  },
  {
    id: '2A',
    example: 2,
    sites: 1,
    output: lines('D D / true true true / D field D field B field'),
    subs: [['Reflect.construct(B, [], D)', 'new D()', 1]],
  },
  {
    id: '2B',
    example: 2,
    sites: 1,
    output: lines('D B / true true false / D field undefined B field'),
    subs: [['Reflect.construct(B, [], D)', 'Reflect.construct(B, [])', 1]],
  },
  {
    // newTarget 자리에 prototype이 없는 생성자 대용(u)을 확인 없이 넘기고 target만 IsConstructor로 확인한다.
    id: '3A',
    example: 3,
    sites: 0,
    output: lines('TypeError / object / TypeError / a'),
    subs: [],
    prefix: FAKE(
      'RC(function () {}, [], t); const u = function () {}; u.prototype = undefined; return nt === undefined ? RC(t, args) : RC(t, args, u);',
    ),
  },
  {
    id: '3B',
    example: 3,
    sites: 0,
    output: lines('TypeError / TypeError / object / a'),
    subs: [],
    prefix: FAKE('return RC(t, args === undefined ? [] : args, nt === undefined ? t : nt);'),
  },
  {
    id: '3C',
    example: 3,
    sites: 0,
    output: lines('TypeError / TypeError / TypeError / (20행에서 TypeError로 멈춤)'),
    subs: [],
    prefix: FAKE(
      'if (!Array.isArray(args)) throw new TypeError(); return nt === undefined ? RC(t, args) : RC(t, args, nt);',
    ),
  },
  {
    id: '4A',
    example: 4,
    sites: 2,
    output: lines('false true undefined / (4행에서 TypeError로 멈춤)'),
    subs: [
      ['Reflect.construct(Date, [0], G)', 'Reflect.construct(G, [0])', 1],
      ['Reflect.construct(Date, [5], H)', 'Reflect.construct(H, [5])', 1],
    ],
  },
  {
    id: '4B',
    example: 4,
    sites: 3,
    output: lines('true false function / [object Date] 0 / false [object Object] / true 5'),
    subs: [
      ['Reflect.construct(Date, [0], G)', 'new Date(0)', 1],
      ['Reflect.construct(G, [], Date)', 'new G()', 1],
      ['Reflect.construct(Date, [5], H)', 'new Date(5)', 1],
    ],
  },
  {
    id: '4C',
    example: 4,
    sites: 1,
    output: lines(
      'false true undefined / [object Date] 0 / true [object Object] / (10행에서 TypeError로 멈춤)',
    ),
    subs: [['H.prototype = null;', 'H.prototype = Object.prototype;', 1]],
  },
  {
    id: '5A',
    example: 5,
    sites: 1,
    output: lines('8 5 function / 1 true false / 7 true'),
    subs: [['p.call(null, 4)', 'add1.call(null, 4)', 1]],
  },
  {
    id: '5B',
    example: 5,
    sites: 1,
    output: lines('8 10 function / 1 false false / 7 false'),
    subs: [['nt: newTarget }', 'nt: target }', 1]],
  },
  {
    id: '5C',
    example: 5,
    sites: 1,
    output: lines('8 10 function / undefined false true / undefined false'),
    subs: [
      [
        'return { arg: args[0], nt: newTarget };',
        'return Reflect.construct(target, args, newTarget);',
        1,
      ],
    ],
  },
  {
    id: '6A',
    example: 6,
    sites: 2,
    output: lines('function / 1 / function 1 / object / TypeError'),
    subs: [
      ['new Proxy({}, {', 'new Proxy(function () {}, {', 1],
      ['new Proxy(() => 1, {', 'new Proxy(function () { return 1; }, {', 1],
    ],
  },
  {
    id: '6B',
    example: 6,
    sites: 1,
    output: lines('object / TypeError / function 1 / TypeError false / object'),
    subs: [
      [
        '    return 1;\n  },\n});\ntry {\n  console.log(typeof new s());',
        '    return Reflect.construct(function () {}, []);\n  },\n});\ntry {\n  console.log(typeof new s());',
        1,
      ],
    ],
  },
  {
    id: '6C',
    example: 6,
    sites: 1,
    output: lines('object / TypeError / object 1 / TypeError false / TypeError'),
    subs: [['typeof r, r()', "'object', r()", 1]],
  },
]

const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const substitute = (m: Model) => {
  let code = src(m.example)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return (m.prefix ?? '') + code
}
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')
const modelOutput = (id: string) => MODELS.find((m) => m.id === id)!.output.join(' / ')

describe('오답 모델', () => {
  it('모델이 정확히 19개이고 치환 횟수가 정한 값이다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '1C',
      '1D',
      '1E',
      '2A',
      '2B',
      '3A',
      '3B',
      '3C',
      '4A',
      '4B',
      '4C',
      '5A',
      '5B',
      '5C',
      '6A',
      '6B',
      '6C',
    ])
    for (const m of MODELS) {
      expect(
        m.subs.reduce((sum, [, , c]) => sum + c, 0),
        m.id,
      ).toBe(m.sites)
    }
  })

  it('치환한 코드가 모델 출력을 내고(strict 접두에도 같다) 정답과 다른 줄이 있다', () => {
    for (const m of MODELS) {
      const code = substitute(m)
      expect(runModel(code), m.id).toEqual(m.output)
      // 같은 줄에 붙여 줄 번호를 바꾸지 않는다
      expect(runModel("'use strict'; " + code), m.id).toEqual(m.output)
      expect(matrixOf(m), m.id).toContain('×')
    }
  })

  it('줄마다 정답과 같은지(○)·다른지(×) 표시가 정한 값이다', () => {
    expect(Object.fromEntries(MODELS.map((m) => [m.id, matrixOf(m)]))).toEqual({
      '1A': '×××',
      '1B': '×××',
      '1C': '×○○',
      '1D': '×○○',
      '1E': '×○○',
      '2A': '○○×',
      '2B': '××○',
      '3A': '○×○○',
      '3B': '○○×○',
      '3C': '○○○×',
      '4A': '○×××',
      '4B': '×○×○',
      '4C': '○○○×',
      '5A': '×○○',
      '5B': '○××',
      '5C': '○××',
      '6A': '××○×○',
      '6B': '○○○○×',
      '6C': '○○×○○',
    })
  })

  it('모델 3A는 target만 IsConstructor로 확인하고 newTarget 자리에 prototype 없는 생성자를 넘긴다(결과 프로토타입은 Object.prototype)', () => {
    const code =
      'const u = function () {}; u.prototype = undefined; function F() {} console.log(Object.getPrototypeOf(Reflect.construct(F, [], u)) === Object.prototype); try { Reflect.construct(function () {}, [], () => {}); } catch (e) { console.log(e.constructor.name); }'
    expect(runExample(code)).toEqual(['true', 'TypeError'])
  })

  it('모델 1E의 이름만 G인 함수는 G.prototype과 관계없다(본문 안 hello는 프로토타입을 바꾸기 전에는 보이지 않는다)', () => {
    const m = MODELS.find((x) => x.id === '1E')!
    expect(runModel(substitute(m))[0]).toBe('F G undefined')
  })

  it('결과와 이유 절이 모델 이름·출력·○× 표시를 그대로 적고 도우미 함수 코드는 없다', () => {
    for (const n of NUMBERS) {
      const section = mdx
        .split('## 결과와 이유')[1]
        .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
        .split('\n### ')[0]
      for (const m of modelsOf(n)) {
        expect(section, m.id).toContain(`모델 ${m.id}(`)
        expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
        expect(section, m.id).toContain(`(${matrixOf(m)})`)
      }
    }
    const reasons = mdx.split('## 결과와 이유')[1]
    expect(reasons).not.toContain('function (t, args, nt)')
    expect(reasons).not.toMatch(/const RC|u\.prototype/)
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·3·2·0·1이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 3, 2, 0, 1])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o('1B'), answerText(1), o('1D'), o('1E')])
    expect(quizzes[1].choices).toEqual([answerText(2), o('2A'), o('2B')])
    expect(quizzes[2].choices).toEqual([o('3A'), o('3B'), o('3C'), answerText(3)])
    expect(quizzes[3].choices).toEqual([o('4A'), o('4B'), answerText(4), o('4C')])
    expect(quizzes[4].choices).toEqual([answerText(5), o('5A'), o('5B'), o('5C')])
    expect(quizzes[5].choices).toEqual([o('6A'), answerText(6), o('6B'), o('6C')])
    for (const x of quizzes) {
      expect(x.choices[x.answer]).toBe(answerText(x.example))
      expect(new Set(x.choices).size).toBe(x.choices.length)
    }
  })

  it('explanation 속성에는 큰따옴표·역슬래시가 없고 선택지가 된 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const c of x.choices) {
        const m = MODELS.find((mm) => mm.example === x.example && mm.output.join(' / ') === c)
        if (m) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
      }
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 6개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { resultRows, roleRows, trapRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
    })
  })
})

const out = (n: number) => runExample(src(n))
const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('역할 표', () => {
  it('데이터 파일로 그리고 region 이름이 정한 값이며 5행이다', () => {
    expect(mdx).toContain('{roleRows.map((row) => (')
    expect(mdx).toContain('aria-label="역할 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(roleRows.map((r) => r.item)).toEqual([
      '실행되는 본문과 필드 초기화',
      'new.target',
      '새 객체의 프로토타입(기반 생성자, 또는 newTarget으로 객체를 만드는 내장 생성자가 새 객체를 만들 때)',
      '내부 슬롯',
      '결과 값',
    ])
    expect(roleRows.map((r) => r.decider.split('.')[0].split(' ')[0])).toEqual([
      'target',
      'newTarget',
      'newTarget의',
      'target',
      'target의',
    ])
    for (const r of roleRows) for (const v of Object.values(r)) noBacktick(v)
  })

  it('1행(본문·필드 초기화는 target): G 본문은 실행되지 않고 D의 필드 초기화도 일어나지 않는다', () => {
    expect(out(1)).not.toContain('G body')
    expect(out(2)[2]).toBe('D field undefined B field')
    expect(roleRows[0].evidence).toContain('G body')
    expect(roleRows[0].evidence).toContain('d2.y')
  })

  it('2행(new.target은 newTarget): 예제 1의 1번째 줄 두 번째 값 G, 예제 2의 1번째 줄 D D', () => {
    expect(out(1)[0].split(' ')[1]).toBe('G')
    expect(out(2)[0]).toBe('D D')
  })

  it('3행(프로토타입은 newTarget의 prototype, 객체가 아니면 target 종류의 기본값): 예제 1의 hello·early, 예제 4의 4번째 줄', () => {
    expect(out(1)[0].split(' ')[2]).toBe('function')
    expect(out(1)[2]).toBe('hello')
    expect(out(4)[3]).toBe('true 5')
    expect(
      evalExpr(
        'function F() {} function H() {} H.prototype = null; Object.getPrototypeOf(Reflect.construct(F, [], H)) === Object.prototype',
      ),
    ).toBe(true)
  })

  it('4행(내부 슬롯은 target): 예제 4의 2번째·3번째 줄', () => {
    expect(out(4)[1]).toBe('[object Date] 0')
    expect(out(4)[2].split(' ').slice(1).join(' ')).toBe('[object Object]')
  })

  it('5행(결과 값은 target의 [[Construct]]): 본문이 돌려준 객체와 construct 트랩의 결과', () => {
    expect(out(5)[1]).toBe('1 true false')
    expect(
      evalExpr(
        'function F() { return { custom: true }; } function K() {} const r = Reflect.construct(F, [], K); r.custom === true && !(r instanceof K)',
      ),
    ).toBe(true)
  })
})

describe('트랩 표', () => {
  it('데이터 파일로 그리고 region 이름이 정한 값이며 2행이다', () => {
    expect(mdx).toContain('{trapRows.map((row) => (')
    expect(mdx).toContain('aria-label="트랩 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(trapRows).toHaveLength(2)
    expect(trapRows.map((r) => r.internal)).toEqual(['[[Call]]', '[[Construct]]'])
    expect(trapRows.map((r) => r.reflectFn)).toEqual(['Reflect.apply', 'Reflect.construct'])
    for (const r of trapRows) for (const v of Object.values(r)) noBacktick(v)
  })

  it('apply 트랩은 (target, thisArg, 인수 배열), construct 트랩은 (target, 인수 배열, newTarget)을 받는다', () => {
    const code = `
      const t = function (x) { return x; };
      let applyArgs, constructArgs;
      const p = new Proxy(t, {
        apply() { applyArgs = [...arguments]; return 0; },
        construct() { constructArgs = [...arguments]; return {}; },
      });
      p.call('this', 1);
      const nt = function () {};
      Reflect.construct(p, [2], nt);
      applyArgs.length === 3 && applyArgs[0] === t && applyArgs[1] === 'this' && Array.isArray(applyArgs[2]) && applyArgs[2][0] === 1 &&
        constructArgs.length === 3 && constructArgs[0] === t && Array.isArray(constructArgs[1]) && constructArgs[1][0] === 2 && constructArgs[2] === nt
    `
    expect(evalExpr(code)).toBe(true)
  })

  it('프록시가 [[Call]]·[[Construct]]를 갖는 조건은 대상이다: 예제 6, 그리고 Reflect.apply·new가 같은 트랩을 부른다', () => {
    expect(out(6)).toEqual(expectedOf(6))
    const code = `
      let hits = 0;
      const p = new Proxy(function () {}, { apply() { hits++; return 1; }, construct() { hits += 10; return {}; } });
      p(); p.call(null); Reflect.apply(p, null, []); new p(); Reflect.construct(p, []);
      hits
    `
    expect(evalExpr(code)).toBe(23)
  })
})

// --- 확인용 코드 -----------------------------------------------------------------------------------

describe('확인용 코드', () => {
  // 본문의 "확인용 코드:" 문장 순서와 1:1이다(문장 → 같은 코드를 실행한 값).
  const P5 = readExample('function-proxy.js').replace(/console\.log/g, 'void')
  const probes: { sentence: string; code: string; value: unknown }[] = [
    {
      sentence: '`function F() {}`일 때 `Reflect.construct(F, [], undefined)`는 TypeError입니다.',
      code: "function F() {} try { Reflect.construct(F, [], undefined); 'no' } catch (e) { e.constructor.name }",
      value: 'TypeError',
    },
    {
      sentence:
        '`function F() {}`와 `const m = { f() {} }.f; m.prototype = {};`일 때 `Reflect.construct(F, [], m)`은 TypeError입니다.',
      code: "function F() {} const m = { f() {} }.f; m.prototype = {}; try { Reflect.construct(F, [], m); 'no' } catch (e) { e.constructor.name }",
      value: 'TypeError',
    },
    {
      sentence:
        '`function F() { return { custom: true }; }`와 `function K() {}`일 때 `Object.getPrototypeOf(Reflect.construct(F, [], K)) === Object.prototype`은 true입니다.',
      code: 'function F() { return { custom: true }; } function K() {} Object.getPrototypeOf(Reflect.construct(F, [], K)) === Object.prototype',
      value: true,
    },
    {
      sentence:
        '`class B0 {}`, `class D0 extends B0 {}`, `function G0() {}`일 때 `Reflect.construct(D0, [], G0)`의 프로토타입은 `G0.prototype`이고 `instanceof D0`와 `instanceof B0`는 둘 다 false입니다.',
      code: "class B0 {} class D0 extends B0 {} function G0() {} const x = Reflect.construct(D0, [], G0); [Object.getPrototypeOf(x) === G0.prototype, x instanceof D0, x instanceof B0].join(' ')",
      value: 'true false false',
    },
    {
      sentence:
        '`function F() {}`와 `function H() {}`, `H.prototype = null;`일 때 `Object.getPrototypeOf(Reflect.construct(F, [], H)) === Object.prototype`은 true입니다.',
      code: 'function F() {} function H() {} H.prototype = null; Object.getPrototypeOf(Reflect.construct(F, [], H)) === Object.prototype',
      value: true,
    },
    {
      sentence:
        '`function G() {}`일 때 `Reflect.construct(Array, [], G)`, `Reflect.construct(Map, [], G)`, `Reflect.construct(Error, [], G)`의 프로토타입은 모두 `G.prototype`입니다.',
      code: 'function G() {} [Array, Map, Error].every((C) => Object.getPrototypeOf(Reflect.construct(C, [], G)) === G.prototype)',
      value: true,
    },
    {
      sentence:
        '그중 `Array`로 만든 `a`에 `a[3] = 1`을 하면 `a.length`는 `4`이고 `Array.isArray(a)`는 true입니다.',
      code: "function G() {} const a = Reflect.construct(Array, [], G); a[3] = 1; [a.length, Array.isArray(a), Object.getPrototypeOf(a) === G.prototype].join(' ')",
      value: '4 true true',
    },
    {
      sentence:
        '`Reflect.construct(Proxy, [{}, {}], G)`의 프로토타입은 `G.prototype`이 아니라 `Object.prototype`입니다',
      code: "function G() {} const p = Reflect.construct(Proxy, [{}, {}], G); [Object.getPrototypeOf(p) === G.prototype, Object.getPrototypeOf(p) === Object.prototype].join(' ')",
      value: 'false true',
    },
    {
      sentence:
        '`Reflect.apply({}, null, [])`와 `Reflect.apply(Math.max, null)`은 둘 다 TypeError이고, `Reflect.apply(Math.max, null, { length: 2, 0: 1, 1: 3 })`은 `3`입니다.',
      code: "const t = (f) => { try { f(); return 'no' } catch (e) { return e.constructor.name } }; [t(() => Reflect.apply({}, null, [])), t(() => Reflect.apply(Math.max, null)), Reflect.apply(Math.max, null, { length: 2, 0: 1, 1: 3 })].join(' ')",
      value: 'TypeError TypeError 3',
    },
    {
      sentence: '예제 5의 `p`에 `Reflect.apply(p, null, [5])`는 `12`이며 `apply` 트랩을 거칩니다.',
      code: P5 + '\nReflect.apply(p, null, [5])',
      value: 12,
    },
    {
      sentence:
        "`class C {}`를 감싼 `new Proxy(C, {})`의 `typeof`는 `function`이고, 그 프록시를 호출하면 TypeError입니다. 같은 클래스를 감싸고 `apply` 트랩이 `'trap'`을 돌려주는 `new Proxy(C, { apply() { return 'trap'; } })`를 호출하면 `trap`입니다.",
      code: "class C {} const p = new Proxy(C, {}); let r; try { p(); r = 'no' } catch (e) { r = e.constructor.name } [typeof p, r, new Proxy(C, { apply() { return 'trap'; } })()].join(' ')",
      value: 'function TypeError trap',
    },
  ]

  it('본문의 "확인용 코드:" 표시가 11곳이고 각각 정한 문장으로 시작한다', () => {
    const segments = mdx.split('확인용 코드:').slice(1)
    expect(segments).toHaveLength(probes.length)
    segments.forEach((seg, i) => {
      expect(seg.trimStart().startsWith(probes[i].sentence), probes[i].sentence).toBe(true)
    })
  })

  it.each(probes.map((p, i) => [i + 1, p] as const))(
    '%i번째 확인용 코드: 실행한 값이 본문과 같다(strict 접두에도 같다)',
    (_i, p) => {
      expect(evalExpr(p.code)).toBe(p.value)
      expect(evalExpr("'use strict'; " + p.code)).toBe(p.value)
    },
  )

  it('본문 설명 값: 예제 1의 b.early는 function이고 본문이 끝난 뒤 프로토타입을 바꾸면 undefined이다', () => {
    expect(out(1)[0].split(' ')[2]).toBe('function')
    expect(modelOutput('1E').split(' / ')[0].split(' ')[2]).toBe('undefined')
  })

  it('본문 설명 값: 클래스의 필드 초기화는 D의 생성자에서 일어나 Reflect.construct(B, [], D)에는 없다', () => {
    expect(out(2)[2]).toBe('D field undefined B field')
  })

  it('본문 설명 값: 취소하지 않은 함수 프록시의 p.call은 apply 트랩을 거치고 new의 newTarget은 프록시 자신이다', () => {
    expect(out(5)).toEqual(['8 10 function', '1 true false', '7 true'])
  })

  it('두 판(ES2026·현재 초안)에 같은 비규범 NOTE 문장을 인용하고 규범은 ProxyCreate라고 밝힌다', () => {
    // 2026-12-11 tc39.es 초안과 ES2026 HTML을 대조해 두 판에 같은 문장임을 확인했다.
    const quote =
      'A Proxy exotic object only has a [[Call]] internal method if the initial value of its [[ProxyTarget]] internal slot is an object that has a [[Call]] internal method.'
    expect(mdx).toContain(`> ${quote}`)
    const para = mdx.split('\n\n').find((p) => p.includes('비규범 NOTE'))!
    expect(para).toContain('ProxyCreate')
    expect(para).toContain('규범은 ProxyCreate의 단계')
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적는다', () => {
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).not.toMatch(/\d+번 줄/)
    expect(mdx).not.toMatch(/(?<!출력 |\d|~)\d+(~\d+)?번째 줄/)
  })

  const FORBIDDEN = [
    /테스트/,
    /\beval\b/,
    /argumentsList|thisArgument|intrinsicDefaultProto/,
    /Reflect\.construct\(target, args/,
    /setPrototypeOf/,
    /\.\.\.args/,
    /메모리에|엔진이 저장/,
    /보통 객체/,
    /예외 처리 개념/,
  ]
  // 흔한 오해의 제목은 틀린 주장을 인용한 것이라 Callout title 속성은 지우고 검사한다.
  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')

  it('mdx·simplifications·goals·summary에 금지 표현이 없다', () => {
    for (const bad of FORBIDDEN) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
      expect(concept.summary, String(bad)).not.toMatch(bad)
    }
  })

  it('장 순서: 본문에 spread·for...of·JSON·setPrototypeOf를 쓰지 않는다(예제 파일도 같다)', () => {
    const all = [mdx, ...concept.examples.map((e) => readExample(e.file))].join('\n')
    expect(all).not.toMatch(/\.\.\.|for \(const|\bJSON\b|setPrototypeOf/)
  })

  it('본문에 엔진·성능 이야기와 명세 절 번호가 없다', () => {
    expect(mdx).not.toMatch(/엔진|시간 복잡도/)
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d+(?:\.\d+)+/)
  })

  it('"F의 인스턴스가 아니다"는 조건과 함께 쓴다(첫 문단·동작 원리)', () => {
    expect(mdx.split('\n\n')[1]).toContain('서로 관계없는 두 함수')
    expect(mdx).toContain(
      '앞 절의 "인스턴스가 아니다"는 newTarget의 `prototype`에서 시작하는 체인에 `F.prototype`이 없을 때의 결과입니다.',
    )
    expect(concept.goals[1]).toContain(
      'newTarget.prototype에서 시작하는 프로토타입 체인에 F.prototype이 있어',
    )
  })

  it('프로토타입 규칙은 기반 생성자·내장 생성자가 새 객체를 만들 때와 객체가 아닐 때의 기본값으로 한정한다', () => {
    expect(mdx).toContain(
      '기반 생성자(함수 선언·함수 표현식, `extends`가 없는 클래스)의 `[[Construct]]`는 먼저 새 객체를 만듭니다.',
    )
    expect(mdx).toContain('그 값이 객체이면 새 객체의 프로토타입으로 씁니다')
    expect(mdx).toContain('`Date`가 정해 둔 기본 프로토타입을 씁니다')
    expect(mdx).toContain(
      'target이 파생 클래스이면 새 객체를 target이 직접 만들지 않고, `super()`를 거쳐 newTarget을 그대로 받은 기반 생성자가 만듭니다. 그래도 새 객체의 프로토타입은 newTarget의 `prototype`이므로 결론은 같습니다.',
    )
  })

  it('"new G()와 같다"와 "프로토타입만 바꾼다"는 사실로 쓰지 않는다(모델·Callout 제목에서만)', () => {
    for (const s of mdxBody.split(/(?<=[.!?])\s+|\n/)) {
      if (/new G\(\)|new D\(\)/.test(s) && /같다/.test(s)) expect(s, s).toContain('모델')
      if (/프로토타입만 바꾼다/.test(s)) expect(s, s).toMatch(/모델|본문이 끝난 뒤/)
    }
    expect(concept.summary).not.toMatch(/new G\(\)|프로토타입만/)
  })

  it('호출·new 가능 여부는 "대상이 [[Call]]·[[Construct]]를 가졌는지"로 쓴다(함수인지로 쓰지 않는다)', () => {
    expect(mdx).toContain('프록시가 `[[Call]]`을 갖는지는 트랩이 아니라 대상이 정합니다.')
    expect(mdx).toContain('호출하면 TypeError를 던지는 `[[Call]]`을 가진 값')
    expect(mdx).not.toMatch(/대상이 함수(이|인)/)
  })

  it('원시 값 return 대비는 함수 선언·표현식으로 만든 기반 생성자로 한정하고 new 연산자 예제 3을 링크한다', () => {
    expect(mdx).toContain(
      '함수 선언이나 함수 표현식으로 만든 기반 생성자가 원시 값을 return하면 그 값을 무시하고 새 객체를 돌려주는 것과 다릅니다([new 연산자](/concepts/new-operator)의 예제 3).',
    )
  })

  it('첫 문단이 정한 문장으로 시작하고 `*`·`_`가 없다(test:build의 firstProseLine과 같은 조건)', () => {
    let inFence = false
    let first = ''
    for (const raw of mdx.split('\n')) {
      const line = raw.trim()
      if (line.startsWith('```')) inFence = !inFence
      if (inFence || !line || /^(#|import |export |<|```|[-*>|]|\d+\.)/.test(line)) continue
      first = line
      break
    }
    expect(
      first.startsWith(
        '서로 관계없는 두 함수 `F`와 `G`에서 `Reflect.construct(F, [], G)`는 `F`의 본문을 실행해 객체를 만드는데, 그 객체는 `F`의 인스턴스가 아니라 `G`의 인스턴스입니다.',
      ),
    ).toBe(true)
    const withoutLinks = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    expect(withoutLinks.replace(/[`*_]/g, '').trim()).toBe(withoutLinks.replace(/`/g, '').trim())
    expect(first).not.toMatch(/[*_]/)
    expect(mdx).not.toContain('**')
  })

  it('goals·simplifications에 백틱이 없다', () => {
    for (const s of [...concept.goals, ...concept.simplifications]) expect(s).not.toContain('`')
  })

  it('필수 링크가 본문에 있다', () => {
    for (const [slug, name] of [
      ['new-operator', 'new 연산자'],
      ['class-inheritance', '클래스 상속과 super'],
      ['proxy-reflect', 'Proxy와 Reflect'],
      ['type-checking', '타입 확인 방법'],
      ['array-like-objects', '유사 배열 객체'],
      ['arrow-functions', '화살표 함수와 메서드 축약'],
      ['typeof-operator', 'typeof 연산자'],
      ['error-handling', 'try/catch/finally'],
    ]) {
      expect(mdx, slug).toContain(`[${name}](/concepts/${slug})`)
    }
  })

  it('산문(코드 블록·인라인 코드·JSX·import 줄 밖)에 맨 <가 없다', () => {
    const prose = mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^import .*$/gm, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<\/?(div|table|thead|tbody|tr|th|td|Callout)\b[^>]*>/g, '')
      .replace(/`[^`\n]*`/g, '')
    expect(prose).not.toContain('<')
  })

  it('JSX 문자열 머리글은 홑따옴표 문자열이고 안에 홑따옴표가 없다', () => {
    for (const m of mdx.matchAll(/<th scope="col"[^>]*>\s*\{(['"])([\s\S]*?)\1\}\s*<\/th>/g)) {
      if (m[1] === "'") expect(m[2]).not.toContain("'")
    }
  })

  it('끼운 문장 뒤의 지시어 확인: 확인용 코드 문장 바로 다음 문장이 "이때·이렇게·그래서"로 시작하지 않는다', () => {
    for (const seg of mdx.split('확인용 코드:').slice(1)) {
      const rest = seg.split(/(?<=입니다\.)\s+/)[1] ?? ''
      expect(rest.startsWith('이때') || rest.startsWith('이렇게'), rest.slice(0, 20)).toBe(false)
    }
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug·title·summary가 확정값이다', () => {
    expect(concept.slug).toBe('reflect-construct')
    expect(concept.order).toBe(308)
    expect(concept.category).toBe('objects')
    expect(concept.title).toBe(
      'Reflect.construct와 함수 프록시: Reflect.construct(F, [], G)로 만든 객체는 왜 F의 인스턴스가 아닐까',
    )
    expect(concept.summary).toBe(
      'Reflect.construct(F, 인수 목록, G)는 F의 본문을 new.target이 G인 채로 실행하고 새 객체의 프로토타입을 G.prototype에서 읽습니다. 함수 프록시의 apply·construct 트랩과, 호출·new 가능 여부를 대상이 정하는 것도 확인합니다.',
    )
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
    // 제목에 '객체'가 있어 홈 검색에서 잡힌다
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).toContain('reflect-construct')
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: 'new 연산자', slug: 'new-operator' },
      { label: '클래스 상속과 super', slug: 'class-inheritance' },
      { label: 'Proxy와 Reflect', slug: 'proxy-reflect' },
      { label: '타입 확인 방법', slug: 'type-checking' },
      { label: 'Date', slug: 'date' },
    ])
    expect(concept.related).toEqual([
      'new-operator',
      'class-inheritance',
      'proxy-reflect',
      'type-checking',
      'typeof-operator',
      'arrow-functions',
      'array-like-objects',
      'date',
      'prototype-chain',
      'array-subclass',
      'promise-map-set-subclass',
      'realm',
      'error-handling',
    ])
  })

  it('goals가 5개이고 단순화 목록이 정한 6개 주제를 다룬다', () => {
    expect(concept.goals).toHaveLength(5)
    expect(concept.simplifications).toHaveLength(6)
    expect(concept.simplifications[0]).toContain("'use strict';")
    expect(concept.simplifications[0]).toContain('try/catch/finally 개념에서 다룹니다')
    expect(concept.simplifications[1]).toContain(
      'get·set·has·ownKeys 트랩은 Proxy와 Reflect 개념에서 다루고',
    )
    expect(concept.simplifications[2]).toContain('realm은 realm 개념에서 다룹니다')
    expect(concept.simplifications[3]).toContain('파생 클래스')
    expect(concept.simplifications[4]).toContain('엔진의 저장 방식이 아닙니다')
    expect(concept.simplifications[5]).toContain('현재 초안')
  })

  it('참고 자료의 명세 앵커 이름이 정한 값이다', () => {
    const urls = concept.references.map((r) => r.url)
    for (const a of [
      'sec-reflect.construct',
      'sec-reflect.apply',
      'sec-construct',
      'sec-ordinarycreatefromconstructor',
      'sec-getprototypefromconstructor',
      'sec-ecmascript-function-objects-construct-argumentslist-newtarget',
      'sec-proxy-object-internal-methods-and-internal-slots-call-thisargument-argumentslist',
      'sec-proxy-object-internal-methods-and-internal-slots-construct-argumentslist-newtarget',
      'sec-proxycreate',
      'sec-date',
      'sec-ordinaryhasinstance',
    ]) {
      expect(urls, a).toContain(`https://tc39.es/ecma262/#${a}`)
    }
  })

  it('newTarget가 객체가 아닌 prototype이면 target 종류의 기본값을 쓴다(단순화 목록 3의 전제: 한 realm)', () => {
    expect(
      evalExpr(
        'function H() {} H.prototype = null; Object.getPrototypeOf(Reflect.construct(Date, [5], H)) === Date.prototype',
      ),
    ).toBe(true)
  })
})

describe('다른 개념과의 연결', () => {
  const readFile = (slug: string, file: string) => readFileSync(join(dir, '..', slug, file), 'utf8')
  const SENTENCE = 'Reflect.construct와 함수 프록시 개념에서 다룹니다'

  it('다섯 개념의 meta가 이 개념을 related로 가리키고 simplifications가 개념 이름으로 연결한다', () => {
    for (const c of [
      proxyReflectConcept,
      newOperatorConcept,
      classInheritanceConcept,
      arraySubclassConcept,
      promiseMapSetConcept,
    ]) {
      expect(c.related, c.slug).toContain('reflect-construct')
      expect(c.simplifications.join('\n'), c.slug).toContain(SENTENCE)
    }
  })

  it('proxy-reflect·promise-map-set-subclass 본문이 새 페이지로 링크한다', () => {
    const link = '[Reflect.construct와 함수 프록시](/concepts/reflect-construct)'
    expect(readFile('proxy-reflect', 'content.mdx')).toContain(link)
    expect(readFile('promise-map-set-subclass', 'content.mdx')).toContain(link)
  })
})
