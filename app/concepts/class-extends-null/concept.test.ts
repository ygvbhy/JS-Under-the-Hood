import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as classInheritanceConcept } from '../class-inheritance/meta'
import { concept as setPrototypeOfConcept } from '../set-prototype-of/meta'
import { concept } from './meta'
import { compareRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown

// 오답 모델이 멈추면 "(N행에서 TypeError로 멈춤)" 한 줄을 출력 끝에 붙인다. N은 예제 코드의 줄 번호(스택의 마지막 사용자 코드 줄)이다.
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
  it('예제 4개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'basic',
      'super-call',
      'ctor-return',
      'null-proto-parent',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['defined function', 'TypeError', 'true null'],
      ['start > arg > TypeError'],
      ['ReferenceError', 'true hi undefined'],
      ['true true', 'true undefined'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('제목 그대로의 코드: new N()은 TypeError이다', () => {
    const code =
      'class N extends null {} let r; try { new N(); r = "no"; } catch (e) { r = e.name; } console.log(r);'
    expect(runExample(code)).toEqual(['TypeError'])
    expect(runExample(STRICT + code)).toEqual(['TypeError'])
  })

  it('행 번호: 모델이 멈추거나 덧붙는 행이 예제 코드의 해당 행이다', () => {
    const at = (n: number, line: number) => src(n).split('\n')[line - 1]
    expect(at(1, 1)).toBe('class N extends null {}')
    expect(at(1, 2)).toBe("console.log('defined', typeof N);")
    expect(at(2, 4)).toBe("    super((steps += ' > arg'));")
    expect(at(3, 11)).toBe('    return Object.create(M.prototype);')
    expect(at(3, 17)).toBe('const m = new M();')
    expect(at(4, 5)).toBe('const c = new C();')
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; example: number; output: string[]; subs: Sub[]; name?: string }

// 모델은 모두 예제 코드를 같은 줄 안에서 고쳐 실제로 실행한 값이다(멈춤 행 번호가 원본과 같다).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: lines('defined function / true null'),
    subs: [['class N extends null {}', 'class N {} Object.setPrototypeOf(N.prototype, null);', 1]],
  },
  {
    id: '1B',
    example: 1,
    output: lines('(1행에서 TypeError로 멈춤)'),
    subs: [['class N extends null {}', 'class N extends 42 {}', 1]],
  },
  {
    id: '1C',
    example: 1,
    output: lines('defined function / TypeError / false null'),
    subs: [
      [
        "console.log('defined', typeof N);",
        "Object.setPrototypeOf(N, null); console.log('defined', typeof N);",
        1,
      ],
    ],
  },
  {
    id: '2A',
    example: 2,
    output: lines('start > TypeError'),
    subs: [['super((steps', 'throw new TypeError(); super((steps', 1]],
  },
  {
    id: '2B',
    example: 2,
    output: lines('start > arg > after super'),
    subs: [['extends null', 'extends Object', 1]],
  },
  {
    id: '3A',
    example: 3,
    output: lines('object / true hi undefined'),
    subs: [['class A extends null {', 'class A {', 1]],
  },
  {
    id: '3B',
    example: 3,
    output: lines('TypeError / true hi undefined'),
    subs: [['constructor() {}', 'constructor() { super(); }', 1]],
  },
  {
    id: '3C',
    example: 3,
    output: lines('ReferenceError / (17행에서 TypeError로 멈춤)'),
    subs: [['    return Object.create', '    super(); return Object.create', 1]],
  },
  {
    id: '3D',
    example: 3,
    output: lines('ReferenceError / true hi function'),
    subs: [['class M extends null {', 'class M {', 1]],
  },
  {
    id: '4A',
    name: '`C.prototype`의 프로토타입이 `null`인 파생 클래스는 만들 수 없다',
    example: 4,
    output: lines('true true / (5행에서 TypeError로 멈춤)'),
    subs: [
      [
        'const c = new C();',
        'if (Object.getPrototypeOf(C.prototype) === null) throw new TypeError(); const c = new C();',
        1,
      ],
    ],
  },
  {
    id: '4B',
    name: '클래스를 정의할 때 `F.prototype`이 `null`이면 `C.prototype`의 프로토타입으로 `Object.prototype`을 대신 쓴다',
    example: 4,
    output: lines('false true / true function'),
    subs: [['F.prototype = null;', 'F.prototype = Object.prototype;', 1]],
  },
]

const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const substitute = (m: Model) => {
  let code = src(m.example)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return code
}
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')
const modelOutput = (id: string) => MODELS.find((m) => m.id === id)!.output.join(' / ')

describe('오답 모델', () => {
  it('모델이 정확히 11개이고 예제마다 정한 모델이 있다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '1C',
      '2A',
      '2B',
      '3A',
      '3B',
      '3C',
      '3D',
      '4A',
      '4B',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([3, 2, 4, 2])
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
      '1A': '○××',
      '1B': '×××',
      '1C': '○○×',
      '2A': '×',
      '2B': '×',
      '3A': '×○',
      '3B': '×○',
      '3C': '○×',
      '3D': '○×',
      '4A': '○×',
      '4B': '××',
    })
  })

  it('모델 1C: N 자신의 [[Prototype]]을 null로 바꿔도 new N()은 TypeError라 출력 2번째 줄은 정답과 같다', () => {
    const m = MODELS.find((x) => x.id === '1C')!
    expect(runModel(substitute(m))[1]).toBe(expectedOf(1)[1])
  })

  it('결과와 이유 절이 모델 이름·출력·○× 표시를 그대로 적고 확인용 모델 코드는 없다', () => {
    const reasons = mdx.split('## 결과와 이유')[1]
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      for (const m of modelsOf(n)) {
        expect(section, m.id).toContain(`모델 ${m.id}(`)
        if (m.name) expect(section, m.id).toContain(`모델 ${m.id}(${m.name})`)
        expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
        expect(section, m.id).toContain(`(${matrixOf(m)})`)
      }
    }
    expect(reasons).not.toMatch(/setPrototypeOf/)
  })

  it('모델 4B의 이름이 퀴즈 explanation에도 같은 규칙으로 적혀 있다', () => {
    expect(quizzes[3].explanation).toContain(
      '클래스를 정의할 때 F.prototype이 null이면 C.prototype의 프로토타입으로 Object.prototype을 대신 쓴다고 보면(모델 4B)',
    )
  })

  it('모델 이름이 동작 원리·퀴즈·흔한 오해에서 가리키는 모델이 실제로 있다', () => {
    const ids = new Set(MODELS.map((m) => m.id))
    for (const [, id] of mdx.matchAll(/모델 (\d[A-D])/g)) expect(ids.has(id), id).toBe(true)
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
  it('퀴즈가 예제마다 하나씩 4개 있고 정답 위치(0부터)가 1·0·2·1이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o('1B'), answerText(1), o('1A'), o('1C')])
    expect(quizzes[1].choices).toEqual([answerText(2), o('2A'), o('2B')])
    expect(quizzes[2].choices).toEqual([o('3A'), o('3B'), answerText(3), o('3D')])
    expect(quizzes[3].choices).toEqual([o('4A'), answerText(4), o('4B')])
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

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 4개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { compareRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(4)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
      noBacktick(r.example)
      noBacktick(r.output)
    })
  })
})

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글이 정한 값이며 3행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['만드는 방법', '결과', '체인', 'toString', '근거'])
      expect(mdx).toContain(`{'${h}'}`)
    expect(compareRows).toHaveLength(3)
    for (const r of compareRows) for (const v of Object.values(r)) noBacktick(v)
  })

  it('1행: new N()은 TypeError(예제 1의 출력 2번째 줄)', () => {
    const r = compareRows[0]
    expect(r.how).toBe('new N() (extends null, 기본 생성자)')
    expect(r.result).toBe(expectedOf(1)[1])
    expect([r.chain, r.toString, r.evidence]).toEqual(['-', '-', '예제 1'])
  })

  it('2행: return Object.create(M.prototype)은 M의 인스턴스이고 체인은 M.prototype 다음 null, toString이 없다(예제 3)', () => {
    const r = compareRows[1]
    expect(r.how).toBe('생성자에서 return Object.create(M.prototype) (extends null)')
    const [instanceOf, hello, toStr] = expectedOf(3)[1].split(' ')
    expect(instanceOf).toBe('true')
    expect(hello).toBe('hi')
    expect(toStr).toBe('undefined')
    expect(r.result).toBe('M의 인스턴스')
    expect(r.toString).toBe('없음')
    expect(r.chain).toBe('M.prototype 다음 null')
    expect(r.evidence).toBe('예제 3')
    const more = runExample(
      src(3) +
        '\nconsole.log(Object.getPrototypeOf(m) === M.prototype, Object.getPrototypeOf(M.prototype));',
    )
    expect(more.at(-1)).toBe('true null')
  })

  it('3행: prototype 프로퍼티가 null인 F를 extends한 C는 C의 인스턴스이고 체인은 C.prototype 다음 null, toString이 없다(예제 4)', () => {
    const r = compareRows[2]
    expect(r.how).toBe('new C() (prototype 프로퍼티가 null인 생성자 함수 F를 extends)')
    const [instanceOf, toStr] = expectedOf(4)[1].split(' ')
    expect(instanceOf).toBe('true')
    expect(toStr).toBe('undefined')
    expect(r.result).toBe('C의 인스턴스')
    expect(r.toString).toBe('없음')
    expect(r.chain).toBe('C.prototype 다음 null')
    expect(r.evidence).toBe('예제 4')
    expect(expectedOf(4)[0]).toBe('true true')
    const more = runExample(src(4) + '\nconsole.log(Object.getPrototypeOf(c) === C.prototype);')
    expect(more.at(-1)).toBe('true')
  })

  it('표 아래 문단이 Object.create(null)을 prototype-chain 예제 10으로 넘긴다', () => {
    expect(mdx).toContain(
      '`Object.create(null)`로 만든 객체에도 `toString`이 없다는 것은 [프로토타입 체인](/concepts/prototype-chain)의 예제 10에서 확인합니다.',
    )
    const chainExamples = readFileSync(join(dir, '..', 'prototype-chain', 'meta.ts'), 'utf8')
    expect(chainExamples).toContain("id: 'null-prototype'")
    const code = readFileSync(
      join(dir, '..', 'prototype-chain', 'examples', 'null-prototype.js'),
      'utf8',
    )
    expect(code).toContain("'toString' in dict")
  })
})

// --- 확인용 코드와 본문 설명 값 --------------------------------------------------------------------

describe('확인용 코드', () => {
  // 본문의 "확인용 코드:" 문장 순서와 1:1이다(문장 → 같은 코드를 실행한 값).
  const probes: { sentence: string; code: string; value: unknown }[] = [
    {
      sentence:
        '`new (Function.prototype)()`은 TypeError이고 `typeof Function.prototype`은 `function`입니다.',
      code: "let r; try { new (Function.prototype)(); r = 'no' } catch (e) { r = e.constructor.name } [r, typeof Function.prototype].join(' ')",
      value: 'TypeError function',
    },
    {
      sentence:
        '`class N extends null {}` 뒤에 `Object.setPrototypeOf(N, Object)`로 `N` 자신의 `[[Prototype]]`을 `Object`로 바꾸면 `typeof new N()`은 `object`이고 그 결과에서 `[[Prototype]]` 체인을 두 번 따라가면 `null`입니다.',
      code: 'class N extends null {} Object.setPrototypeOf(N, Object); [typeof new N(), Object.getPrototypeOf(Object.getPrototypeOf(new N())) === null].join(" ")',
      value: 'object true',
    },
    {
      // 두 번째 문장의 변형(new.target.prototype)은 M2·T로 나란히 실행한다. 본문에서는 M의 return만 바꾼 것이다.
      sentence:
        '예제 3의 `M`(생성자에서 `Object.create(M.prototype)`을 return)을 `class S extends M { hi() {} }`로 상속하면 `new S()`의 결과 `s`는 `S`의 인스턴스가 아니어서 `s instanceof S`가 `false`이고 `S`의 메서드 `hi`도 없어 `typeof s.hi`가 `undefined`입니다. `M`의 생성자가 `Object.create(new.target.prototype)`을 return하도록 바꾸면 `s instanceof S`가 `true`, `typeof s.hi`가 `function`, `s instanceof M`도 `true`입니다.',
      code: [
        'class M extends null { constructor() { return Object.create(M.prototype); } } class S extends M { hi() {} } const s = new S();',
        'class M2 extends null { constructor() { return Object.create(new.target.prototype); } } class T extends M2 { hi() {} } const u = new T();',
        '[s instanceof S, typeof s.hi, u instanceof T, typeof u.hi, u instanceof M2].join(" ")',
      ].join(' '),
      value: 'false undefined true function true',
    },
  ]

  it('본문의 "확인용 코드:" 표시가 3곳이고 각각 정한 문장으로 시작한다', () => {
    const segments = mdx.split('확인용 코드:').slice(1)
    expect(segments).toHaveLength(3)
    expect(probes).toHaveLength(3)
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

  it('확인용 모델: 부모 생성자가 extends에 쓴 값(null)이라면 위 코드에서 TypeError여야 하지만 실제는 object이다', () => {
    const base = 'class N extends null {} Object.setPrototypeOf(N, Object); '
    const model = base + 'throw new TypeError(); typeof new N()'
    expect(runModel(model)).toEqual(['(1행에서 TypeError로 멈춤)'])
    expect(evalExpr(base + 'typeof new N()')).toBe('object')
    // 모델의 TypeError 예측은 setPrototypeOf를 하지 않은 N에는 맞다
    expect(
      evalExpr(
        "class N extends null {} let r; try { new N(); r = 'no' } catch (e) { r = e.constructor.name } r",
      ),
    ).toBe('TypeError')
  })

  it('setPrototypeOf는 본문에서 확인용 코드 문단에만 나오고, 그 문단이 프로토타입 바꾸기로 링크한다', () => {
    const paras = mdx.split('\n\n').filter((p) => p.includes('setPrototypeOf'))
    expect(paras).toHaveLength(1)
    expect(paras[0]).toContain('확인용 코드:')
    expect(paras[0]).toContain('[프로토타입 바꾸기](/concepts/set-prototype-of)')
  })

  it('본문 설명 값: 클래스 자신의 [[Prototype]]은 extends가 없는 클래스에서도 Function.prototype이고 extends B이면 B이다', () => {
    expect(
      evalExpr(
        'class B {} class D extends B {} [Object.getPrototypeOf(class {}) === Function.prototype, Object.getPrototypeOf(D) === B, Object.getPrototypeOf(D.prototype) === B.prototype].join(" ")',
      ),
    ).toBe('true true true')
  })

  it('본문 설명 값: Function.prototype은 호출할 수 있고(예외 없이 undefined) typeof가 function이다', () => {
    expect(evalExpr('Function.prototype() === undefined')).toBe(true)
  })

  it('본문 설명 값: super()는 호출 시점의 클래스 자신의 [[Prototype]]에서 부모 생성자를 읽는다', () => {
    expect(
      evalExpr(
        'class N extends null { constructor() { Object.setPrototypeOf(N, Object); super(); } } typeof new N()',
      ),
    ).toBe('object')
    expect(
      evalExpr(
        "class N extends null { constructor() { super(); } } let r; try { new N(); r = 'no' } catch (e) { r = e.constructor.name } r",
      ),
    ).toBe('TypeError')
  })

  it('Node 24 탐침(단순화 목록 6): super(...)의 인수를 평가하는 도중 바꾼 [[Prototype]]을 부모 생성자로 쓴다', () => {
    // 명세대로(인수 평가 전에 부모 생성자를 꺼냄)라면 첫 식은 TypeError, 둘째 식은 object여야 한다.
    expect(
      evalExpr(
        'class P extends null { constructor() { super(Object.setPrototypeOf(P, Object)); } } typeof new P()',
      ),
    ).toBe('object')
    expect(
      evalExpr(
        "class P extends Object { constructor() { super(Object.setPrototypeOf(P, Function.prototype)); } } let r; try { new P(); r = 'no' } catch (e) { r = e.constructor.name } r",
      ),
    ).toBe('TypeError')
    expect(mdx).toContain(
      '(인수를 평가하는 도중에 클래스 자신의 `[[Prototype]]`을 바꾸면 Node 24는 이 순서와 다른 결과를 냅니다. 단순화 목록에서 밝힙니다)',
    )
    expect(mdx).toContain(
      '부모 생성자를 꺼내는 그때의 `N` 자신의 `[[Prototype]]`입니다(명시적 `super(...)`라면 명세상 인수를 평가하기 전입니다)',
    )
    expect(concept.simplifications[5]).toBe(
      '명세는 super(...)의 인수를 평가하기 전에 부모 생성자를 꺼내지만, Node 24에서는 인수를 평가하는 도중에 클래스 자신의 [[Prototype]]을 바꾸면 바뀐 값을 씁니다. 이 페이지의 예제는 인수를 평가하는 동안 [[Prototype]]을 바꾸지 않으므로 이 차이에 영향을 받지 않습니다.',
    )
    // 이 내용은 본문이 아니라 단순화 목록에만 쓴다(본문의 setPrototypeOf 문단은 한 곳)
    expect(mdx).not.toMatch(/setPrototypeOf\(P/)
  })

  it('본문 설명 값(결과와 이유 예제 4): 생성자 함수를 직접 부르면 F.prototype이 null일 때 Object.prototype이 쓰이지만 new C()의 인스턴스는 C.prototype을 쓴다', () => {
    expect(
      evalExpr(
        'function F(){}; F.prototype = null; Object.getPrototypeOf(new F()) === Object.prototype',
      ),
    ).toBe(true)
    expect(
      evalExpr(
        'function F(){}; F.prototype = null; class C extends F {}; Object.getPrototypeOf(new C()) === C.prototype',
      ),
    ).toBe(true)
    expect(mdx).toContain(
      '`new F()`처럼 생성자 함수를 직접 부를 때는 `F.prototype`이 객체가 아니면 `Object.prototype`이 쓰이지만([프로토타입 체인](/concepts/prototype-chain)), `new C()`의 인스턴스 프로토타입은 newTarget인 `C`의 `prototype`에서 오므로 `F.prototype`은 관여하지 않습니다.',
    )
    const reasons = mdx.split('## 결과와 이유')[1]
    expect(reasons.split(/\n### 예제 4\n/)[1].split('\n### ')[0]).toContain('`new F()`처럼')
  })

  it('본문 설명 값(동작 원리 1): 생성자여도 prototype 프로퍼티가 객체도 null도 아니면 정의할 때 TypeError이고 null이면 통과한다', () => {
    expect(
      evalExpr(
        "function G(){}; G.prototype = 42; let r; try { class H extends G {}; r = 'no' } catch (e) { r = e.constructor.name } r",
      ),
    ).toBe('TypeError')
    expect(
      evalExpr(
        "function G(){}; G.prototype = null; let r; try { class H extends G {}; r = 'ok' } catch (e) { r = e.constructor.name } r",
      ),
    ).toBe('ok')
    expect(mdx).toContain(
      '값이 생성자여도 그 `prototype` 프로퍼티가 객체도 `null`도 아니면 정의할 때 TypeError이고, 예제 4의 `F.prototype = null`은 이 검사를 통과합니다.',
    )
  })

  it('본문 설명 값: 파생 생성자의 return은 세 갈래(객체 / undefined는 ReferenceError / 그 밖의 값은 TypeError)이다', () => {
    const t = (ret: string) =>
      evalExpr(
        `class P extends null { constructor() { ${ret} } } let r; try { r = typeof new P() } catch (e) { r = e.constructor.name } r`,
      )
    expect(t('return Object.create(P.prototype);')).toBe('object')
    expect(t('return undefined;')).toBe('ReferenceError')
    expect(t('')).toBe('ReferenceError')
    expect(t('return 1;')).toBe('TypeError')
    expect(t("return 'a';")).toBe('TypeError')
    expect(t('return null;')).toBe('TypeError')
    expect(t('return () => 1;')).toBe('function')
  })

  it('본문 설명 값(단순화 목록 4): return한 객체에는 인스턴스 필드와 private 요소가 설치되지 않는다', () => {
    expect(
      evalExpr(
        "class M extends null { x = 1; constructor() { return Object.create(M.prototype); } } 'x' in new M()",
      ),
    ).toBe(false)
    expect(
      evalExpr(
        'class M extends null { #p = 1; static has(o) { return #p in o; } constructor() { return Object.create(M.prototype); } } M.has(new M())',
      ),
    ).toBe(false)
  })

  it('본문 설명 값: 예제 3의 출력 1번째 줄 ReferenceError는 extends null이 파생 클래스라서이고, extends를 지우면 object이다', () => {
    expect(expectedOf(3)[0]).toBe('ReferenceError')
    expect(modelOutput('3A').split(' / ')[0]).toBe('object')
  })

  it('본문 설명 값: 예제 1·4는 둘 다 파생 클래스이고 체인 끝은 null이며, 부모 생성자로 꺼낸 값이 생성자인지가 다르다', () => {
    expect(expectedOf(1)[2]).toBe('true null')
    expect(expectedOf(4)[0]).toBe('true true')
    expect(expectedOf(4)[1]).toBe('true undefined')
  })
})

describe('오류 메시지(V8)', () => {
  const MSG_N = 'Super constructor null of N is not a constructor'
  const MSG_D = 'Super constructor null of D is not a constructor'
  const CODE = [
    'class N extends null {}',
    'try { new N(); } catch (e) { console.log(e.message); }',
    'class D extends Object {}',
    'Object.setPrototypeOf(D, Function.prototype);',
    'try { new D(); } catch (e) { console.log(e.message); }',
  ].join('\n')

  it('본문이 적은 문구가 본문과 1:1이다', () => {
    expect(mdx).toContain(`\`${MSG_N}\``)
    expect(mdx).toContain(`\`${MSG_D}\``)
    expect(mdx.match(/Super constructor null of \w+ is not a constructor/g)?.sort()).toEqual([
      MSG_D,
      MSG_N,
    ])
  })

  it('Node 24 vm에서 실측한 문구가 본문과 같다(Object를 부모로 정의한 D도 같은 형식)', () => {
    expect(runExample(CODE)).toEqual([MSG_N, MSG_D])
    expect(runExample(STRICT + CODE)).toEqual([MSG_N, MSG_D])
  })

  describe('Chromium', () => {
    let browser: Browser
    beforeAll(async () => {
      browser = await launchBrowser()
    }, 30_000)
    afterAll(async () => {
      await browser?.close()
    })

    it('Chromium에서 실측한 문구도 같다', async () => {
      const out = await runBrowserExample(browser, {
        kind: 'js',
        source: CODE,
        resources: [],
        settleMs: 300,
      })
      expect(out).toEqual([MSG_N, MSG_D])
    }, 30_000)
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-11 현재 초안(tc39.es/ecma262)에서 문자 그대로 확인했고, ES2026판과 같은 문장만 쓴다.
  it('두 판 공통 문장 4개만 인용한다', () => {
    expect(mdx).toContain('"If superclass is null, then"')
    expect(mdx).toContain(
      '> `This branch behaves similarly to constructor(...args) { super(...args); }`',
    )
    expect(mdx).toContain('> `If IsConstructor(func) is false, throw a TypeError exception.`')
    expect(mdx).toContain(
      '"does not have a [[Construct]] internal method; it cannot be used as a constructor with the new operator."',
    )
    // 영어 인용은 위 4개뿐이다(변수 이름이 들어간 다른 단계는 풀어 쓴다)
    expect(mdx).not.toMatch(/ctorFunc|protoParent|ctorParent|superCtor|GetSuperConstructor/)
  })

  it('기본 생성자 NOTE는 비규범이라고 밝히고 규범 단계를 바로 뒤에 둔다', () => {
    expect(mdx).toContain('명세의 비규범 NOTE')
    const para = mdx.split('\n\n').find((p) => p.includes('NOTE는 설명일 뿐'))!
    expect(para).toContain('NOTE는 설명일 뿐 규범이 아니고, 규범 단계는 아래 문장입니다.')
    expect(mdx.indexOf('NOTE는 설명일 뿐')).toBeLessThan(mdx.indexOf('If IsConstructor(func)'))
    expect(mdx.indexOf('This branch behaves')).toBeLessThan(mdx.indexOf('NOTE는 설명일 뿐'))
    // spread는 뒤 순서라 설명은 spread 없이 풀어 쓴다
    expect(mdx).toContain('받은 인수를 그대로 넘겨 `super()`를 부르는 생성자와 비슷하게 동작한다')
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

  const FORBIDDEN = [/테스트/, /\beval\b/, /\d+번 줄/]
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

  it('용어: 클래스 자신의 [[Prototype]]·prototype 프로퍼티·N.prototype의 프로토타입을 구별하는 금지 패턴이 0건이다(Callout 제목 포함)', () => {
    const TERMS = [
      /(^|[^.\w])프로토타입이 null인 (부모 )?생성자/,
      /클래스의 프로토타입/,
      /N 자신의 프로토타입/,
      /자신의 프로토타입/,
      /클래스의 \[\[Prototype\]\]/,
      /그 시점의/,
    ]
    const texts = [mdx, ...concept.simplifications, ...concept.goals, concept.summary]
    for (const re of TERMS) for (const t of texts) expect(t, String(re)).not.toMatch(re)
  })

  it('TypeError의 원인을 프로토타입이 null이라서·null을 상속할 수 없어서로 쓰지 않는다(Callout 제목 제외)', () => {
    expect(mdxBody).not.toMatch(/null이라서 TypeError|null을 상속할 수 없/)
    expect(mdxBody).not.toMatch(/extends null은 extends 하지 않은 것과 같/)
    for (const s of [...concept.simplifications, ...concept.goals, concept.summary])
      expect(s).not.toMatch(/null이라서 TypeError|null을 상속할 수 없/)
    // 원인은 부모 생성자로 꺼낸 클래스의 [[Prototype]]이 생성자가 아니라는 것으로 쓴다
    expect(mdx).toContain('원인은 클래스 `N` 자신의 `[[Prototype]]`이 생성자가 아니라는 것입니다.')
    expect(mdx).toContain(
      'TypeError의 원인은 부모 생성자로 꺼낸 클래스 자신의 `[[Prototype]]`(`Function.prototype`)이 생성자가 아니라는 것입니다.',
    )
  })

  it('장 순서: 본문·예제에 배열 메서드·JSON·Reflect를 쓰지 않고 예제는 setPrototypeOf도 쓰지 않는다', () => {
    expect(mdx).not.toMatch(/\.push\(|\.join\(|JSON\.|Reflect\./)
    for (const e of concept.examples)
      expect(readExample(e.file)).not.toMatch(/\.push\(|\.join\(|JSON\.|setPrototypeOf|Reflect\./)
  })

  it('오류 이름은 e.name만 출력하고 예제에서 메시지를 출력하지 않는다', () => {
    for (const e of concept.examples) expect(readExample(e.file)).not.toMatch(/\.message/)
  })

  it('파생 생성자 return의 세 갈래를 모두 쓴다', () => {
    const para = mdx.split('\n\n').find((p) => p.includes('파생 생성자의 결과는 세 갈래입니다'))!
    expect(para).toContain('본문이 객체를 return하면 그 객체가 결과입니다.')
    expect(para).toContain('본문이 `undefined`를 돌려주면')
    expect(para).toContain('ReferenceError입니다.')
    expect(para).toContain('객체도 `undefined`도 아닌 값을 return하면 TypeError입니다.')
  })

  it('필수 링크가 본문에 있다', () => {
    for (const [slug, name] of [
      ['class-inheritance', '클래스 상속과 super'],
      ['set-prototype-of', '프로토타입 바꾸기'],
      ['prototype-chain', '프로토타입 체인'],
      ['error-handling', 'try/catch/finally'],
    ]) {
      expect(mdx, slug).toContain(`[${name}](/concepts/${slug})`)
    }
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
        '`class N extends null {}`은 오류 없이 정의되지만, `new N()`을 부르면 TypeError가 납니다.',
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

  it('산문(코드 블록·인라인 코드·JSX 밖)에 맨 중괄호와 <가 없고 제목에도 중괄호가 없다', () => {
    const prose = mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^import .*$/gm, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<div\b[\s\S]*?<\/div>/g, '')
      .replace(/<\/?Callout\b[^>]*>/g, '')
      .replace(/`[^`\n]*`/g, '')
    expect(prose).not.toMatch(/[{}<]/)
    for (const h of mdx.match(/^#{2,3} .*$/gm)!) expect(h, h).not.toMatch(/[{}]/)
  })

  it('JSX 문자열 머리글은 홑따옴표 문자열이고 안에 홑따옴표가 없다', () => {
    for (const m of mdx.matchAll(/<th scope="col"[^>]*>\s*\{(['"])([\s\S]*?)\1\}\s*<\/th>/g)) {
      if (m[1] === "'") expect(m[2]).not.toContain("'")
    }
  })

  it('끼운 문장 뒤의 지시어 확인: 확인용 코드 문장 바로 다음 문장이 "이때·이렇게·그래서"로 시작하지 않는다', () => {
    for (const seg of mdx.split('확인용 코드:').slice(1)) {
      const rest = seg.split(/(?<=입니다\.)\s+/)[1] ?? ''
      expect(/^(이때|이렇게|그래서|이는|이 )/.test(rest.trimStart()), rest.slice(0, 20)).toBe(false)
    }
  })

  it('h2가 정한 3개이고 h3가 설명 축 6개·예제 4개·결과 절 6개 순서이다', () => {
    expect(mdx.match(/^## .*$/gm)).toEqual(['## 동작 원리', '## 예제', '## 결과와 이유'])
    const principle = mdx.split('## 동작 원리')[1].split('## 예제')[0]
    expect(principle.match(/^### .*$/gm)).toEqual([
      '### 정의는 성공하고 `N.prototype`의 프로토타입과 `N` 자신의 `[[Prototype]]`이 정해진다',
      '### 그래도 파생 클래스다',
      '### 부모 생성자로 꺼낸 Function.prototype이 생성자가 아니다',
      '### 오류 메시지의 null',
      '### `N.prototype`의 프로토타입이 null이어서가 아니다',
      '### 생성자를 직접 써도',
    ])
    // 비교 표는 축 6 끝
    expect(principle.indexOf('{compareRows.map')).toBeGreaterThan(
      principle.indexOf('### 생성자를 직접 써도'),
    )
    const reasons = mdx.split('## 결과와 이유')[1]
    expect(reasons.match(/^### .*$/gm)).toEqual([
      '### 결과 표',
      '### 예제 1',
      '### 예제 2',
      '### 예제 3',
      '### 예제 4',
      '### 흔한 오해',
    ])
  })

  it('흔한 오해 Callout이 3개이고 제목이 정한 값이다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)">/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      'N.prototype의 프로토타입이 null이라서 인스턴스를 만들 수 없다',
      'extends null은 아무것도 상속하지 않는 기반 클래스와 같다',
      '생성자를 직접 쓰면 super()가 알아서 불린다',
    ])
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug·title·summary가 확정값이고 제목·요약·태그에 "객체"가 없다', () => {
    expect(concept.slug).toBe('class-extends-null')
    expect(concept.order).toBe(242)
    expect(concept.category).toBe('objects')
    expect(concept.title).toBe(
      'class extends null: class N extends null {}은 왜 new N()이 TypeError일까',
    )
    expect(concept.summary).toBe(
      'extends null은 클래스를 파생 클래스로 만들어, 기본 생성자·super()가 부모 생성자로 꺼낸 클래스 자신의 [[Prototype]] Function.prototype이 생성자가 아니라 TypeError가 납니다. N.prototype의 프로토타입이 null이어서가 아닙니다.',
    )
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect(concept.tags).toEqual([
      'extends null',
      'class',
      '파생 클래스',
      'super',
      '기본 생성자',
      'ConstructorKind',
      'Function.prototype',
      'TypeError',
      'ReferenceError',
    ])
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: '클래스 상속과 super', slug: 'class-inheritance' },
      { label: '클래스 기초', slug: 'class-basics' },
      { label: '프로토타입 체인', slug: 'prototype-chain' },
      { label: 'new 연산자', slug: 'new-operator' },
    ])
    expect(concept.related).toEqual([
      'class-inheritance',
      'class-basics',
      'prototype-chain',
      'new-operator',
      'set-prototype-of',
      'error-handling',
      'reflect-construct',
    ])
  })

  it('goals가 5개이고 단순화 목록이 정한 6개 주제를 다룬다', () => {
    expect(concept.goals).toHaveLength(5)
    expect(concept.simplifications).toHaveLength(6)
    const s = concept.simplifications
    expect(s[0]).toContain("'use strict';")
    expect(s[0]).toContain('try/catch/finally 개념에서 다룹니다')
    expect(s[1]).toContain('Node 24와 Chromium에서 실측한 V8의 문구')
    expect(s[1]).toContain('다른 엔진은 확인하지 않았습니다')
    expect(s[2]).toContain('프로토타입 바꾸기 개념에서 다루며')
    expect(s[2]).toContain('Reflect.construct와 함수 프록시 개념에서 다룹니다')
    expect(s[3]).toContain('인스턴스 필드와 private 요소가 설치되지 않습니다')
    expect(s[4]).toContain('비규범')
    expect(s[4]).toContain('현재 초안')
    expect(s[5]).toContain('Node 24에서는')
  })

  it('참고 자료의 명세 앵커 이름이 정한 값이고 MDN은 앵커 없는 페이지 URL이다', () => {
    const urls = concept.references.map((r) => r.url)
    for (const a of [
      'sec-runtime-semantics-classdefinitionevaluation',
      'sec-super-keyword-runtime-semantics-evaluation',
      'sec-getsuperconstructor',
      'sec-ecmascript-function-objects-construct-argumentslist-newtarget',
      'sec-properties-of-the-function-prototype-object',
      'sec-isconstructor',
    ]) {
      expect(urls, a).toContain(`https://tc39.es/ecma262/#${a}`)
    }
    expect(urls).toContain(
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/extends',
    )
  })

  it('related slug가 모두 실제 개념 폴더이다', () => {
    for (const slug of [...concept.related, ...concept.prerequisites.map((p) => p.slug)]) {
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
    }
  })
})

describe('다른 개념과의 연결', () => {
  const readFile = (slug: string, file: string) => readFileSync(join(dir, '..', slug, file), 'utf8')
  const LINK = '[class extends null](/concepts/class-extends-null)'

  it('class-inheritance가 새 페이지로 링크하고 simplifications가 개념 이름으로 가리킨다', () => {
    expect(readFile('class-inheritance', 'content.mdx')).toContain(
      `이 클래스로 인스턴스를 만들 때 TypeError가 나는 이유는 ${LINK}에서 다룹니다.`,
    )
    expect(classInheritanceConcept.simplifications.join('\n')).toContain(
      '그 클래스로 인스턴스를 만들 때의 동작(TypeError)은 class extends null 개념에서 다룹니다.',
    )
    expect(classInheritanceConcept.related).toContain('class-extends-null')
  })

  it('set-prototype-of가 새 페이지로 링크하고 simplifications가 개념 이름으로 가리킨다', () => {
    expect(readFile('set-prototype-of', 'content.mdx')).toContain(
      `모듈 네임스페이스 객체의 프로토타입도 다루지 않습니다. 클래스의 \`extends null\`은 ${LINK}에서 다룹니다.`,
    )
    expect(setPrototypeOfConcept.simplifications.join('\n')).toContain(
      '모듈 네임스페이스 객체의 프로토타입은 다루지 않고, 클래스의 extends null은 class extends null 개념에서 다룹니다.',
    )
    expect(setPrototypeOfConcept.related).toContain('class-extends-null')
  })
})
