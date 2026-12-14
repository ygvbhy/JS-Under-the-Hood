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
  'literal-forms',
  'other-forms',
  'no-accessor',
  'json-parse',
  'assign-vs-spread',
  'assignment',
  'duplicate',
]
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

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

  it('예제 파일에 eval·비ASCII 글자가 없고 파일 끝이 줄바꿈 하나이다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\beval\b/)
      expect(
        code.split('').every((ch) => ch.charCodeAt(0) < 128),
        e.file,
      ).toBe(true)
      expect(code.startsWith(STRICT), e.file).toBe(false)
      expect(code.endsWith('\n') && !code.endsWith('\n\n'), e.file).toBe(true)
    }
  })

  it('예제 4의 JSON 텍스트 문자열과 리터럴 원문은 같은 글자이다', () => {
    const code = src(4)
    const text = code.match(/JSON\.parse\('(.*)'\);/)![1]
    const literal = code.match(/const literal = (.*);/)![1]
    expect(text).toBe('{"__proto__": {"shared": 1}}')
    expect(literal).toBe(text)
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
// 오류로 멈춘 모델은 출력된 줄 뒤에 오류 이름을 마지막 줄로 덧붙인다.

type Model = {
  name: string
  example: number
  apply: (code: string) => string
  output: string
  // 정답과 다른 줄 번호(1부터)
  differs: number[]
}

const MODELS: Record<string, Model> = {
  L1: {
    name: 'L1: __proto__는 보통 키(식별자·문자열 키도 계산된 키처럼)',
    example: 1,
    apply: (c) =>
      rep(
        rep(c, '{ __proto__: base }', "{ ['__proto__']: base }"),
        "{ '__proto__': base }",
        "{ ['__proto__']: base }",
      ),
    output: 'undefined true false / undefined true false / undefined true true',
    differs: [1, 2],
  },
  L2: {
    name: 'L2: 키 글자가 __proto__면 계산된 키도 프로토타입',
    example: 1,
    apply: (c) => rep(c, "{ ['__proto__']: base }", '{ __proto__: base }'),
    output: 'hi false true / hi false true / hi false true',
    differs: [3],
  },
  O1: {
    name: 'O1: 객체가 아닌 값은 보통 프로퍼티로 남는다',
    example: 2,
    apply: (c) => rep(c, '{ __proto__: 5 }', "{ ['__proto__']: 5 }"),
    output: 'true true / undefined true true / function true true',
    differs: [1],
  },
  O2: {
    name: 'O2: 단축 표기·메서드도 __proto__: 값처럼',
    example: 2,
    apply: (c) =>
      rep(
        rep(c, '{ __proto__ }', '{ __proto__: __proto__ }'),
        "{ __proto__() { return 'method'; } }",
        "{ __proto__: function () { return 'method'; } }",
      ),
    output: 'true false / hi false true / function false false',
    differs: [2, 3],
  },
  S1: {
    name: 'S1: 리터럴도 대입처럼 접근자를 거친다',
    example: 3,
    apply: (c) =>
      rep(
        c,
        'const literal = { __proto__: base };',
        'const literal = {}; literal.__proto__ = base;',
      ),
    output: 'false / undefined true / undefined true',
    differs: [2],
  },
  S2: {
    name: 'S2: 대입도 접근자 없이 프로토타입을 정한다',
    example: 3,
    apply: (c) => rep(c, 'assigned.__proto__ = base;', 'Object.setPrototypeOf(assigned, base);'),
    output: 'false / hi false / hi false',
    differs: [3],
  },
  J1: {
    name: 'J1: JSON.parse도 리터럴처럼 프로토타입을 정한다',
    example: 4,
    apply: (c) =>
      rep(c, 'JSON.parse(\'{"__proto__": {"shared": 1}}\')', '{"__proto__": {"shared": 1}}'),
    output: '1 false false / 1 false / {} {}',
    differs: [1, 3],
  },
  J2: {
    name: 'J2: 따옴표 키 리터럴도 JSON처럼 자기 프로퍼티',
    example: 4,
    apply: (c) =>
      rep(
        c,
        'const literal = {"__proto__": {"shared": 1}};',
        'const literal = {["__proto__"]: {"shared": 1}};',
      ),
    output:
      'undefined true true / undefined true / {"__proto__":{"shared":1}} {"__proto__":{"shared":1}}',
    differs: [2, 3],
  },
  A1: {
    name: 'A1: 스프레드도 assign처럼 대입한다',
    example: 5,
    apply: (c) => rep(c, '{ ...parsed }', 'Object.assign({}, parsed)'),
    output: '1 false 7 / 1 false 7 / true undefined',
    differs: [2],
  },
  A2: {
    name: 'A2: assign도 스프레드처럼 정의한다',
    example: 5,
    apply: (c) => rep(c, 'Object.assign({}, parsed)', '{ ...parsed }'),
    output: 'undefined true 7 / undefined true 7 / false undefined',
    differs: [1, 3],
  },
  B1: {
    name: 'B1: 대괄호 대입은 계산된 키처럼 정의한다',
    example: 6,
    apply: (c) =>
      rep(
        c,
        'plain[key] = base;',
        'Object.defineProperty(plain, key, { value: base, writable: true, enumerable: true, configurable: true });',
      ),
    output: 'undefined true / false true / undefined true true',
    differs: [1, 2],
  },
  B2: {
    name: 'B2: null 프로토타입 객체에서도 접근자가 불린다',
    example: 6,
    apply: (c) => rep(c, 'Object.create(null)', 'Object.create(Object.prototype)'),
    output: 'base false / true false / base false false',
    differs: [3],
  },
  D1: {
    name: 'D1: 이름이 같으면 형태와 상관없이 SyntaxError',
    example: 7,
    apply: (c) =>
      rep(
        rep(c, '["__proto__"]: null', '"__proto__": null'),
        'null, __proto__ }',
        'null, __proto__: __proto__ }',
      ),
    output: 'SyntaxError / SyntaxError / SyntaxError / SyntaxError / ["__proto__"] 2',
    differs: [3, 4],
  },
  D2: {
    name: 'D2: JSON 텍스트도 중복 금지 규칙을 따른다',
    example: 7,
    apply: (c) =>
      rep(
        c,
        'JSON.parse(\'{"__proto__": 1, "__proto__": 2}\')',
        'new Function(\'return {"__proto__": 1, "__proto__": 2};\')()',
      ),
    output: 'SyntaxError / SyntaxError / ok / ok / SyntaxError',
    differs: [5],
  },
}

const MODEL_KEYS = Object.keys(MODELS)
const modelRun = (key: string): Run => runModel(MODELS[key].apply(src(MODELS[key].example)))
const modelLines = (key: string): string[] => {
  const run = modelRun(key)
  return run.thrown === null ? run.lines : [...run.lines, run.thrown]
}
const modelText = (key: string) => modelLines(key).join(' / ')

describe('틀린 모델', () => {
  it('치환 없이 같은 실행기로 돌리면 expectedOutput과 같다(실행기 대조)', () => {
    for (const n of NUMBERS) {
      const run = runModel(src(n))
      expect(run.thrown, `예제 ${n}`).toBeNull()
      expect(run.lines, `예제 ${n}`).toEqual(expectedOf(n))
    }
  })

  it('치환 모델은 14개이고 예제당 2개씩 있다', () => {
    expect(MODEL_KEYS).toEqual([
      'L1',
      'L2',
      'O1',
      'O2',
      'S1',
      'S2',
      'J1',
      'J2',
      'A1',
      'A2',
      'B1',
      'B2',
      'D1',
      'D2',
    ])
    for (const n of NUMBERS) {
      expect(MODEL_KEYS.filter((k) => MODELS[k].example === n)).toHaveLength(2)
    }
  })

  it.each(MODEL_KEYS)(
    '%s: 출력이 계획 3단계의 값과 같고 정답과 다른 줄이 정확히 계획과 같다',
    (key) => {
      const m = MODELS[key]
      expect(modelText(key), m.name).toBe(m.output)
      const lines = modelLines(key)
      const expected = expectedOf(m.example)
      expect(lines).toHaveLength(expected.length)
      const differing = expected.flatMap((line, i) => (lines[i] !== line ? [i + 1] : []))
      expect(differing, m.name).toEqual(m.differs)
    },
  )

  it('D2만 오류로 멈추고 나머지 모델은 끝까지 실행된다', () => {
    for (const k of MODEL_KEYS) {
      expect(modelRun(k).thrown, k).toBe(k === 'D2' ? 'SyntaxError' : null)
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
  it('퀴즈가 예제마다 하나씩 7개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes).toHaveLength(7)
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it('정답 위치(answer)가 계획과 같다', () => {
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 0, 2, 1])
  })

  it('예제 7 퀴즈 질문에 오류 이름 표기 규칙이 있다', () => {
    expect(quizzes[6].question).toContain('오류로 멈추면 그 줄 자리에 오류 이름을 씁니다')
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

  it('선택지 순서가 계획 3단계 표와 같다', () => {
    const t = modelText
    const a = answerText
    expect(quizzes.map((x) => x.choices)).toEqual([
      [t('L1'), a(1), t('L2')],
      [a(2), t('O1'), t('O2')],
      [t('S1'), t('S2'), a(3)],
      [t('J1'), a(4), t('J2')],
      [a(5), t('A1'), t('A2')],
      [t('B1'), t('B2'), a(6)],
      [t('D1'), a(7), t('D2')],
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
      expect(r[0]).toMatch(new RegExp(`^예제 ${i + 1}: `))
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

describe('형태별 정리표', () => {
  const header = ['쓰는 방식', '명세 경로', '프로토타입', '자기 프로퍼티', '예제']
  const rows = tableBody(mdx, header)

  it('머리 행이 5열이고 aria-label이 region 래퍼에 있다', () => {
    const label = '쓰는 방식별 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)'
    expect(mdx).toContain(`aria-label="${label}"`)
    const wrapper = mdx.match(
      /<div\s[^>]*role="region"[^>]*aria-label="쓰는 방식별 정리표[^"]*"[^>]*>/,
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

  it('행이 8개이고 예제 열이 계획과 같다', () => {
    expect(rows).toHaveLength(8)
    for (const r of rows) expect(r).toHaveLength(5)
    expect(rows.map((r) => r[4])).toEqual([
      '예제 1',
      '예제 2',
      '예제 1·2',
      '예제 4',
      '예제 5',
      '예제 5·6',
      '예제 6',
      '예제 3·6',
    ])
  })

  // 각 행의 형태를 vm에서 실행해 [프로토타입이 바뀌었나, 자기 __proto__ 프로퍼티가 생겼나]를 얻는다.
  // 한 행에 형태가 여럿이면 모두 같은 결과여야 한다.
  const PRELUDE = `
    const base = { greet: 'hi' };
    const src = JSON.parse('{"__proto__": {"shared": 1}, "id": 7}');
    const r = (o, before = Object.prototype) => [
      Object.getPrototypeOf(o) !== before,
      Object.hasOwn(o, '__proto__'),
    ];
  `
  const behaviors = (body: string): [boolean, boolean][] =>
    JSON.parse(
      runInNewContext(`JSON.stringify((() => { ${PRELUDE} ${body} })())`, {}) as string,
    ) as [boolean, boolean][]
  const cell = ([changed, own]: [boolean, boolean]) => [
    changed ? '바뀜' : '그대로',
    own ? '생김' : '없음',
  ]

  const ROW_CODE: string[] = [
    // 1: { __proto__: obj }, { '__proto__': obj }
    `return [r({ __proto__: base }), r({ '__proto__': base })];`,
    // 2: { __proto__: 5 }
    `return [r({ __proto__: 5 })];`,
    // 3: 계산된 키, 단축 표기, 메서드
    `const __proto__ = base;
     return [r({ ['__proto__']: base }), r({ __proto__ }), r({ __proto__() {} })];`,
    // 4: JSON.parse 텍스트
    `return [r(JSON.parse('{"__proto__": {"shared": 1}}'))];`,
    // 5: 객체 스프레드(src에 자기 __proto__ 프로퍼티)
    `return [r({ ...src })];`,
    // 6: 값이 객체인 Object.assign, o.__proto__ =, o[key] =
    `const key = '__proto__';
     const a = {}; a.__proto__ = base;
     const b = {}; b[key] = base;
     return [r(Object.assign({}, src)), r(a), r(b)];`,
    // 7: o.__proto__ = 5
    `const o = {}; o.__proto__ = 5; return [r(o)];`,
    // 8: 체인에 접근자가 없는 객체에 대입(Object.create(null) 대상)
    `const dict = Object.create(null); dict.__proto__ = base; return [r(dict, null)];`,
  ]

  it.each(ROW_CODE.map((code, i) => [i + 1, code] as const))(
    '행 %i: 프로토타입·자기 프로퍼티 칸이 형태를 실행한 결과와 같다',
    (rowNo, code) => {
      const results = behaviors(code)
      const distinct = new Set(results.map((x) => x.join(',')))
      expect(distinct.size, `행 ${rowNo}의 형태들이 서로 다른 결과를 낸다`).toBe(1)
      const row = rows[rowNo - 1]
      expect([row[2], row[3]]).toEqual(cell(results[0]))
    },
  )

  it('행 8은 접근자를 지운 상태의 대입도 같은 결과이다', () => {
    const results = runInNewContext(
      `${PRELUDE.replace('const base', 'var base')}
       delete Object.prototype.__proto__;
       const a = {}; a.__proto__ = base;
       JSON.stringify([r(a)]);`,
      {},
    ) as string
    expect(cell((JSON.parse(results) as [boolean, boolean][])[0])).toEqual([rows[7][2], rows[7][3]])
  })

  it('행 7은 strict mode에서도 오류 없이 그대로이다', () => {
    expect(
      runInNewContext(
        `'use strict'; try { const o = {}; o.__proto__ = 5; Object.getPrototypeOf(o) === Object.prototype && !Object.hasOwn(o, '__proto__') ? 'ok' : 'changed'; } catch (e) { e.name; }`,
        {},
      ),
    ).toBe('ok')
  })
})

// --- 본문이 근거로 쓰는 실행 사실 ---------------------------------------------------------------------

describe('본문의 실행 근거', () => {
  // 식 하나를 새 컨텍스트에서 평가해 JSON 문자열 또는 예외 이름을 돌려준다.
  const probe = (body: string) =>
    runInNewContext(`try { JSON.stringify((() => { ${body} })()); } catch (e) { e.name; }`, {}) as
      string | undefined
  const strictProbe = (body: string) =>
    runInNewContext(`'use strict'; try { ${body}; 'ok'; } catch (e) { e.name; }`, {}) as string

  it('본문에 파일 없는 js 코드 블록이 없다(출력을 주장하는 코드는 examples에 둔다)', () => {
    expect(mdx.match(/```js\n/g)).toBeNull()
  })

  it('프로토타입 쪽 데이터 프로퍼티 __proto__는 그대로이고, 쓰기 가능이면 자식에 자기 프로퍼티가 생기며 쓰기 불가면 대입이 실패한다', () => {
    expect(
      probe(`
        const parent = JSON.parse('{"__proto__": 0}');
        const child = Object.create(parent);
        child.__proto__ = { k: 1 };
        const ro = {};
        Object.defineProperty(ro, '__proto__', { value: 0, writable: false, configurable: true });
        const roChild = Object.create(ro);
        roChild.__proto__ = { k: 1 };
        return [
          parent.__proto__, Object.hasOwn(child, '__proto__'), child.k,
          Object.getPrototypeOf(child) === parent, Object.hasOwn(roChild, '__proto__'), roChild.__proto__,
        ];`),
    ).toBe('[0,true,null,true,false,0]')
    expect(
      strictProbe(`
        const ro = {};
        Object.defineProperty(ro, '__proto__', { value: 0, writable: false, configurable: true });
        Object.create(ro).__proto__ = {}`),
    ).toBe('TypeError')
  })

  it('다른 이름의 중복은 strict mode에서도 오류가 아니고, 디스트럭처링 대입 패턴에는 __proto__ 중복 규칙이 적용되지 않는다', () => {
    expect(strictProbe(`const o = { a: 1, a: 2 }; if (o.a !== 2) throw new Error('x')`)).toBe('ok')
    expect(
      strictProbe(`new Function('"use strict"; let x, y; ({ __proto__: x, __proto__: y } = {});')`),
    ).toBe('ok')
    expect(strictProbe(`new Function('return { __proto__: null, __proto__: null };')`)).toBe(
      'SyntaxError',
    )
  })

  it('자기 데이터 프로퍼티 __proto__가 먼저 찾아지면 대입은 그 값만 바꾸고 프로토타입은 그대로이다', () => {
    expect(
      probe(`
        const base = { k: 1 };
        const parsed = JSON.parse('{"__proto__": {"shared": 1}}');
        parsed.__proto__ = base;
        const spread = { ...JSON.parse('{"__proto__": 0}') };
        spread.__proto__ = base;
        const child = Object.create(JSON.parse('{"__proto__": 0}'));
        child.__proto__ = base;
        return [
          Object.getPrototypeOf(parsed) === Object.prototype, parsed.__proto__ === base,
          Object.getPrototypeOf(spread) === Object.prototype, Object.hasOwn(spread, '__proto__'),
          Object.hasOwn(child, '__proto__'), child.k,
        ];`),
    ).toBe('[true,true,true,true,true,null]')
  })

  it('setter 호출 수: 리터럴 0, 대입 1, Object.assign 1, 스프레드 0', () => {
    expect(
      probe(`
        const desc = Object.getOwnPropertyDescriptor(Object.prototype, '__proto__');
        let calls = 0;
        Object.defineProperty(Object.prototype, '__proto__', {
          get: desc.get,
          set(value) { calls++; desc.set.call(this, value); },
          configurable: true,
        });
        const base = {};
        const parsed = JSON.parse('{"__proto__": {"shared": 1}}');
        const counts = [];
        const count = (f) => { const before = calls; f(); counts.push(calls - before); };
        count(() => ({ __proto__: base }));
        count(() => { const o = {}; o.__proto__ = base; });
        count(() => Object.assign({}, parsed));
        count(() => ({ ...parsed }));
        return counts;
      `),
    ).toBe('[0,1,1,0]')
  })

  it('값 식은 평가된다: { __proto__: (n++, 5) } 뒤 n은 1이고 키는 0개이다', () => {
    expect(
      probe('let n = 0; const o = { __proto__: (n++, 5) }; return [n, Object.keys(o).length];'),
    ).toBe('[1,0]')
    expect(mdx).toContain('값 식은 평가되지만')
  })

  it('{ __proto__: null }은 프로토타입이 null이다', () => {
    expect(probe('return Object.getPrototypeOf({ __proto__: null }) === null;')).toBe('true')
    expect(mdx).toContain('`Object.getPrototypeOf({ __proto__: null })`은 `null`')
  })

  it('{ __proto__: undefined }는 프로토타입을 바꾸지 않고 자기 프로퍼티도 없다', () => {
    expect(
      probe(`const o = { __proto__: undefined };
        return [Object.getPrototypeOf(o) === Object.prototype, Object.hasOwn(o, '__proto__')];`),
    ).toBe('[true,false]')
  })

  it('{ get __proto__() {} }는 자기 접근자 프로퍼티를 만든다', () => {
    expect(
      probe(`const o = { get __proto__() { return 1; } };
        const d = Object.getOwnPropertyDescriptor(o, '__proto__');
        return [typeof d.get, d.set === undefined, Object.getPrototypeOf(o) === Object.prototype];`),
    ).toBe('["function",true,true]')
    expect(mdx).toContain('`{ get __proto__() {} }`는 자기 접근자 프로퍼티를 만듭니다')
  })

  it('{ __proto__: null, get __proto__() {} }는 SyntaxError 없이 컴파일된다', () => {
    expect(
      probe("new Function('return { __proto__: null, get __proto__() {} };'); return 'ok';"),
    ).toBe('"ok"')
  })

  it('이스케이프를 쓴 문자열 키도 키의 값이 __proto__라서 프로토타입을 정한다', () => {
    // 소스에 백슬래시 x5f 이스케이프가 그대로 들어가도록 TS 문자열에서 백슬래시를 두 번 쓴다
    const code =
      "const base = { a: 1 }; const o = { '\\x5f_proto__': base }; return [Object.getPrototypeOf(o) === base, Object.hasOwn(o, '__proto__')];"
    expect(code).toContain('\\x5f_proto__')
    expect(probe(code)).toBe('[true,false]')
  })

  it('reviver를 넘긴 JSON.parse도 자기 프로퍼티를 만든다', () => {
    expect(
      probe(`const o = JSON.parse('{"__proto__": {"a": 1}}', (k, v) => v);
        return [Object.hasOwn(o, '__proto__'), Object.getPrototypeOf(o) === Object.prototype];`),
    ).toBe('[true,true]')
  })

  it('확장할 수 없는 객체에 __proto__를 대입하면 sloppy·strict 모두 TypeError이다', () => {
    const body = 'const o = Object.preventExtensions({}); o.__proto__ = {}'
    expect(probe(`${body}; return 'ok';`)).toBe('TypeError')
    expect(strictProbe(body)).toBe('TypeError')
  })

  it('프로토타입 순환을 만드는 대입은 TypeError이다', () => {
    expect(
      probe("const a = {}; const b = {}; b.__proto__ = a; a.__proto__ = b; return 'ok';"),
    ).toBe('TypeError')
  })

  it('strict mode에서 o.__proto__ = 5는 오류가 없다', () => {
    expect(strictProbe('const o = {}; o.__proto__ = 5')).toBe('ok')
  })

  it('Object.prototype.__proto__ 접근자의 속성', () => {
    expect(
      probe(`const d = Object.getOwnPropertyDescriptor(Object.prototype, '__proto__');
        return [d.enumerable, d.configurable, typeof d.get, typeof d.set];`),
    ).toBe('[false,true,"function","function"]')
  })

  it('확인용 코드는 정의 문장이 다른 쓰임보다 먼저 나온다', () => {
    const def = mdx.indexOf('확인용 코드라고 부릅니다')
    expect(def).toBeGreaterThanOrEqual(0)
    expect(mdx.indexOf('확인용 코드')).toBe(def)
    expect(mdx.indexOf('확인용 코드', def + 1)).toBeGreaterThan(def)
  })
})

// --- 결과와 이유의 모델 문장 ------------------------------------------------------------------------

// "결과와 이유"의 "### 예제 N" 절에서 "모델이라면" 문장을 찾아, 문장이 말하는 줄의 값이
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
  const ORD = '(?:첫|둘째|셋째|넷째|다섯째)'
  const ORDINAL: Record<string, number> = { 첫: 0, 둘째: 1, 셋째: 2, 넷째: 3, 다섯째: 4 }
  // [모델 키, 모델 앞 문장에 있어야 하는 구절] — 본문에 나오는 순서
  const SENTENCES: Record<number, [string, string][]> = {
    1: [
      ['L1', '식별자·문자열 키도 계산된 키처럼'],
      ['L2', '계산된 키도 프로토타입을 정한다고'],
    ],
    2: [
      ['O1', '객체가 아닌 값은 보통 프로퍼티로 남는다고'],
      ['O2', '단축 표기와 메서드도 `__proto__: 값`처럼'],
    ],
    3: [
      ['S1', '리터럴도 대입처럼 접근자를 거친다고'],
      ['S2', '대입도 접근자 없이 프로토타입을 정한다고'],
    ],
    4: [
      ['J1', '`JSON.parse`도 리터럴처럼 프로토타입을 정한다고'],
      ['J2', '따옴표 키 리터럴도 JSON처럼'],
    ],
    5: [
      ['A1', '스프레드도 `Object.assign`처럼 대입한다고'],
      ['A2', '`Object.assign`도 스프레드처럼 정의한다고'],
    ],
    6: [
      ['B1', '대괄호 대입은 계산된 키처럼 정의한다고'],
      ['B2', 'null 프로토타입 객체에서도 접근자가 불린다고'],
    ],
    7: [
      ['D1', '이름이 같으면 형태와 상관없이 SyntaxError라고'],
      ['D2', 'JSON 텍스트도 중복 금지 규칙을 따른다고'],
    ],
  }

  it.each(NUMBERS)('예제 %i: 절에 모델이라면 문장이 있고 줄 값이 모델 실행 출력과 같다', (n) => {
    const text = subsection(n)
    expect(text).toContain('모델이라면')
    // 첫 문장은 "모델(…)이라면"처럼 괄호로 모델을 풀어 쓸 수 있다
    const parts = text.split(/모델\)?이라면/)
    const expected = SENTENCES[n]
    expect(parts.length - 1).toBe(expected.length)
    expected.forEach(([key, phrase], i) => {
      expect(parts[i], `예제 ${n} 문장 ${i + 1}: ${phrase}`).toContain(phrase)
      const tail = parts[i + 1]
      const run = modelRun(key)
      const pairs = [
        ...tail.matchAll(new RegExp(`(${ORD} 줄(?:과 ${ORD} 줄)*)이 \`([^\`]+)\``, 'g')),
      ]
      if (run.thrown !== null) {
        // D2: 오류로 멈추므로 멈춘 줄 자리에 오류 이름이 온다
        expect(key).toBe('D2')
        expect(tail).toContain(`다섯째 줄 자리에 \`${run.thrown}\`가 옵니다`)
        expect(run.lines).toHaveLength(4)
        return
      }
      expect(pairs.length, `예제 ${n} 문장 ${i + 1}`).toBeGreaterThan(0)
      const found = new Set<number>()
      for (const [, ordinals, value] of pairs) {
        for (const o of ordinals.matchAll(new RegExp(ORD, 'g'))) {
          const idx = ORDINAL[o[0]]
          found.add(idx + 1)
          expect(value, `예제 ${n} 문장 ${i + 1}: ${o[0]} 줄`).toBe(run.lines[idx])
          expect(value, `예제 ${n} 문장 ${i + 1}: 정답과 달라야 한다`).not.toBe(expectedOf(n)[idx])
        }
      }
      // 문장이 든 줄은 이 모델이 정답과 다른 줄의 전부이다(일부만 들면 모델이 구별되지 않을 수 있다)
      expect([...found].sort(), `예제 ${n} 문장 ${i + 1}`).toEqual(MODELS[key].differs)
    })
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
  it('title에 "객체"가 있어 홈의 "객체" 검색에 걸린다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([concept])
    expect(concept.title).toContain('객체')
  })

  it('order는 421이고 summary는 160자 이하이며 category는 objects, reviewedAt은 2026-12-01이다', () => {
    expect(concept.order).toBe(421)
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-12-01')
  })

  it('goals가 4개이고 백틱이 없으며 simplifications가 7개이다', () => {
    expect(concept.goals).toHaveLength(4)
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.simplifications).toHaveLength(7)
  })

  it('선수 개념과 관련 개념이 계획과 같다', () => {
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'prototype-chain',
      'property-keys',
      'spread-destructuring',
      'json',
    ])
    expect(concept.related).toEqual([
      'prototype-chain',
      'json',
      'spread-destructuring',
      'property-keys',
      'property-attributes',
      'function-definitions',
      'arrow-functions',
      'function-name',
      'error-handling',
      'new-operator',
      'set-prototype-of',
      'super-property-assignment',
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

  it('동작 원리의 h3 9개가 계획과 같다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect([...section.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      '리터럴의 `__proto__: 값`은 프로퍼티가 아니라 프로토타입을 정한다',
      '계산된 키·단축 표기·메서드는 자기 프로퍼티를 만든다',
      '리터럴은 `Object.prototype`의 접근자를 부르지 않는다',
      'JSON.parse는 같은 글자를 리터럴로 평가하면서 이 처리를 끈다',
      '객체 스프레드는 정의하고 `Object.assign`은 대입한다',
      '대입에는 `__proto__`를 위한 특별 규칙이 없다',
      '`__proto__: 값`을 두 번 쓰면 SyntaxError',
      '쓰는 방식마다 정리하기',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('흔한 오해 Callout 4개의 제목이 계획과 같다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      '객체 리터럴의 __proto__는 __proto__라는 이름의 프로퍼티를 만든다',
      '리터럴의 __proto__도 Object.prototype의 접근자가 처리한다',
      'JSON.parse의 결과는 같은 글자의 객체 리터럴과 같다',
      'Object.assign 한 번으로 Object.prototype이 바뀐다',
    ])
  })

  it('제목과 Callout 제목에 맨 중괄호를 쓰지 않는다(MDX가 빈 JSX 식으로 읽어 지운다)', () => {
    const headings = [...mdx.matchAll(/^#{2,4} (.*)$/gm)].map((m) => m[1])
    const callouts = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)"/g)].map((m) => m[1])
    for (const h of [...headings, ...callouts]) {
      expect(h.replace(/`[^`]*`/g, ''), h).not.toMatch(/[{}]/)
    }
  })

  it('금지 구절이 본문에 없다', () => {
    for (const phrase of [
      '부록 B',
      'Annex B',
      '리터럴도 setter',
      '리터럴은 setter를 부',
      'Object.prototype을 오염',
      '따옴표를 쓰면 보통',
      '아무 일도 일어나지',
      '만날 때만',
      '엔진은 괄호',
      '같은 Set',
      '처음 만난 프로퍼티를 씁니다',
      '평가한 값을 결과로 삼는다',
    ]) {
      expect(mdx, phrase).not.toContain(phrase)
    }
  })

  it('백틱 밖의 평문에 __proto__가 없다(마크다운 강조로 읽혀 밑줄이 사라진다)', () => {
    expect(proseOnly(mdx)).not.toContain('__proto__')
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
      '같은 글자로 쓴 객체가 객체 리터럴에서는 프로토타입을 정하고 JSON.parse에서는 평범한 프로퍼티가 되는 까닭을 이 페이지에서 확인합니다.',
    )
  })
})
