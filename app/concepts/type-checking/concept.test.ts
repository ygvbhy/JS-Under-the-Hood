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
  'has-instance',
  'has-instance-assign',
  'primitive-rhs',
  'bound',
  'array-checks',
  'tostring-tags',
  'compare-table',
]
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const compareExpected = concept.examples[6].expectedOutput

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 7개가 계획의 순서와 파일 이름으로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual(EXAMPLE_IDS)
    expect(concept.examples.map((e) => e.file)).toEqual(EXAMPLE_IDS.map((id) => `${id}.js`))
  })

  it('### 예제 N의 file= 순서는 앞 여섯 개와 같고 compare-table은 동작 원리 절에 있다', () => {
    expect([...exampleFilesByNumber(mdx).values()]).toEqual(
      concept.examples.slice(0, 6).map((e) => e.file),
    )
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect(section).toContain('file=./examples/compare-table.js')
    expect(mdx.match(/file=\.\/examples\/compare-table\.js/g)).toHaveLength(1)
  })

  it('예제 파일에 eval·for...of·스프레드·배열 구조 분해·비ASCII 글자가 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\beval\b/)
      expect(code, e.file).not.toMatch(/for\s*\([^)]*\sof\s/)
      expect(code, e.file).not.toContain('...')
      expect(code, e.file).not.toMatch(/const\s*\[/)
      expect(
        code.split('').every((ch) => ch.charCodeAt(0) < 128),
        e.file,
      ).toBe(true)
      expect(code.startsWith(STRICT), e.file).toBe(false)
      expect(code.endsWith('\n') && !code.endsWith('\n\n'), e.file).toBe(true)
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
  it.each([1, 3, 4, 5, 6])('예제 %i: 붙여도 출력이 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('비교표 예제도 붙여도 출력이 같다', () => {
    expect(runExample(src(7))).toEqual(compareExpected)
    expect(runExample(STRICT + src(7))).toEqual(compareExpected)
  })

  it('예제 2: 붙이면 첫 줄의 대입에서 TypeError가 난다', () => {
    expect(runExample(src(2))).toEqual(expectedOf(2))
    const run = runModel(STRICT + src(2))
    expect(run.thrown).toBe('TypeError')
    expect(run.lines).toEqual([])
  })
})

// --- 틀린 모델 -------------------------------------------------------------------------------------
// 예제 파일 원문을 명시 치환(치환 횟수를 단언)한 코드를 실행해 출력을 얻는다.
// 출력은 하드코딩하지 않고 실행으로 얻으며, 퀴즈의 오답은 이 출력과 같아야 한다.

type Model = { name: string; apply: (code: string) => string }

const MODELS: Record<number, Model[]> = {
  1: [
    {
      name: 'H1: 메서드를 무시하고 체인만 비교한다',
      apply: (c) =>
        rep(
          rep(c, 'static [Symbol.hasInstance]', 'static hasInstance', 2),
          '{ [Symbol.hasInstance]: (value)',
          '{ hasInstance: (value)',
        ),
    },
    {
      name: 'H2: 반환값에 ToBoolean을 적용하지 않는다',
      apply: (c) =>
        rep(
          c,
          '{} instanceof Truthy, null instanceof Truthy',
          'Truthy[Symbol.hasInstance]({}), Truthy[Symbol.hasInstance](null)',
        ),
    },
  ],
  2: [
    {
      name: 'A1: 대입이 결과를 바꾼다',
      apply: (c) =>
        rep(
          c,
          'Any[Symbol.hasInstance] = () => true;',
          'Object.defineProperty(Any, Symbol.hasInstance, { value: () => true });',
        ),
    },
    {
      name: 'A2: 정의도 막힌다',
      apply: (c) =>
        rep(c, 'Object.defineProperty(Some,', 'Object.defineProperty(Object.freeze(Some),'),
    },
  ],
  3: [
    {
      name: 'P1: 원시 값을 래퍼로 바꾼다',
      apply: (c) =>
        rep(
          rep(
            rep(c, "'a' instanceof String", "Object('a') instanceof String"),
            '1 instanceof Number',
            'Object(1) instanceof Number',
          ),
          '1 instanceof (() => {})',
          'Object(1) instanceof (() => {})',
        ),
    },
    {
      name: 'P2: 화살표 함수도 prototype을 가진다',
      apply: (c) => rep(c, '(() => {})', '(function () {})', 2),
    },
  ],
  4: [
    {
      name: 'B1: bind할 때 prototype을 복사한다',
      apply: (c) =>
        rep(
          c,
          'const Bound = Book.bind(null);',
          'const Bound = function () {}; Bound.prototype = Book.prototype;',
        ),
    },
    {
      name: 'B2: 이미 만든 객체도 새 prototype을 따라간다',
      apply: (c) =>
        rep(c, 'Book.prototype = {};', 'Object.setPrototypeOf(b, (Book.prototype = {}));'),
    },
  ],
  5: [
    {
      name: 'M1: isArray도 체인을 본다',
      apply: (c) =>
        rep(
          c,
          'Array.isArray(real), Array.isArray(fake), Array.isArray(proto)',
          'real instanceof Array, fake instanceof Array, proto instanceof Array',
        ),
    },
    {
      name: 'M2: instanceof가 배열 판정이다',
      apply: (c) =>
        rep(
          c,
          'real instanceof Array, fake instanceof Array, proto instanceof Array',
          'Array.isArray(real), Array.isArray(fake), Array.isArray(proto)',
        ),
    },
  ],
  6: [
    {
      name: 'T1: toStringTag를 무시한다',
      apply: (c) =>
        rep(
          rep(c, "[Symbol.toStringTag]: 'Array'", "[Symbol('tag')]: 'Array'"),
          'list[Symbol.toStringTag]',
          "list[Symbol('tag')]",
        ),
    },
    {
      name: 'T2: null과 undefined도 객체로 바꾼다',
      apply: (c) =>
        rep(c, 'tag(null), tag(undefined)', 'tag(Object(null)), tag(Object(undefined))'),
    },
  ],
}

const answerText = (n: number) => expectedOf(n).join(' / ')
// 오류로 멈춘 모델은 출력된 줄 뒤에 오류 이름을 마지막 "줄"로 덧붙인다.
const modelRun = (n: number, m: Model): Run => runModel(m.apply(src(n)))
const modelLines = (n: number, m: Model): string[] => {
  const run = modelRun(n, m)
  return run.thrown === null ? run.lines : [...run.lines, run.thrown]
}
const modelText = (n: number, m: Model) => modelLines(n, m).join(' / ')

describe('틀린 모델', () => {
  it('치환 없이 같은 실행기로 돌리면 expectedOutput과 같다(실행기 대조)', () => {
    for (const n of [...NUMBERS, 7]) {
      const run = runModel(src(n))
      expect(run.thrown, `예제 ${n}`).toBeNull()
      expect(run.lines, `예제 ${n}`).toEqual(expectedOf(n))
    }
  })

  it('치환 모델은 12개이다', () => {
    expect(NUMBERS.flatMap((n) => MODELS[n])).toHaveLength(12)
  })

  for (const n of NUMBERS) {
    it.each(MODELS[n].map((m) => [m.name, m] as const))(
      `예제 ${n} %s: 출력이 정답과 다르다`,
      (_name, m) => {
        expect(modelText(n, m)).not.toBe(answerText(n))
      },
    )
  }

  it('모델 출력이 계획 3절의 값과 같다', () => {
    const out = (n: number, i: number) => modelText(n, MODELS[n][i])
    expect(out(1, 0)).toBe('false false true / false false / TypeError')
    expect(out(1, 1)).toBe('true false false / yes yes / true false object')
    expect(out(2, 0)).toBe('true true / false false function / true true')
    expect(out(2, 1)).toBe('false false / false false function / TypeError')
    expect(out(3, 0)).toBe('true true true / TypeError TypeError / TypeError false TypeError')
    expect(out(3, 1)).toBe('false true false / TypeError TypeError / false false false')
    expect(out(4, 0)).toBe('object true / true true / true false')
    expect(out(4, 1)).toBe('undefined false / true true / true true')
    expect(out(5, 0)).toBe('true true false / true true false / true true false / false true')
    expect(out(5, 1)).toBe('true false true / true false true / true true false / false true')
    expect(out(6, 0)).toBe(
      '[object Null] [object Undefined] [object Number] [object String] / [object Arguments] [object Function] [object Error] / [object Array] [object Number] [object Object] / [object Object] false [object Array] true',
    )
    expect(out(6, 1)).toBe(
      '[object Object] [object Object] [object Number] [object String] / [object Arguments] [object Function] [object Error] / [object Array] [object Number] [object Object] / [object Array] false [object List] true',
    )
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
  it('퀴즈가 예제 1~6마다 하나씩 6개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes).toHaveLength(6)
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect([...exampleFilesByNumber(mdx).keys()]).toEqual(NUMBERS)
  })

  it('정답 위치(answer)가 계획과 같다', () => {
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 0, 2])
  })

  it('예제 2 퀴즈 질문에 sloppy mode가 들어 있다', () => {
    expect(quizzes[1].question).toContain('sloppy mode')
  })

  it('예제 1·2 퀴즈 질문에 오류 이름 표기 규칙이 있다', () => {
    for (const i of [0, 1]) {
      expect(quizzes[i].question).toContain(
        '실행이 오류로 멈추면 출력되지 않은 줄 자리에 오류 이름을 적었습니다',
      )
    }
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
    const fromModels = MODELS[n].map((m) => modelText(n, m))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
    expect(fromModels).toHaveLength(wrong.length)
  })

  it('선택지 순서가 계획 3절 표와 같다', () => {
    const t = (n: number, i: number) => modelText(n, MODELS[n][i])
    const a = answerText
    expect(quizzes.map((x) => x.choices)).toEqual([
      [t(1, 0), a(1), t(1, 1)],
      [a(2), t(2, 0), t(2, 1)],
      [t(3, 0), t(3, 1), a(3)],
      [t(4, 0), a(4), t(4, 1)],
      [a(5), t(5, 0), t(5, 1)],
      [t(6, 0), t(6, 1), a(6)],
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

  it('행이 6개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(6)
    rows.forEach((r, i) => {
      expect(r[0]).toMatch(new RegExp(`^예제 ${i + 1}: `))
      expect(r[1]).toBe(expectedOf(i + 1).join(' / '))
    })
  })
})

describe('비교표', () => {
  const header = [
    '값',
    'typeof',
    'instanceof Array',
    'Array.isArray',
    'Object.prototype.toString',
    'constructor === Array',
  ]
  const rows = tableBody(mdx, header)

  it('머리 행이 6열이고 aria-label이 계획과 같다', () => {
    expect(mdx).toContain(
      'aria-label="확인 방법 비교표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
  })

  it('행 6개가 compare-table 예제 출력의 JSON과 칸 단위로 같다', () => {
    expect(rows).toHaveLength(compareExpected.length)
    expect(rows).toHaveLength(6)
    rows.forEach((r, i) => {
      const expected = (JSON.parse(compareExpected[i]) as unknown[]).map((v) => String(v))
      expect(r, `행 ${i + 1}`).toHaveLength(6)
      expect(r, `행 ${i + 1}`).toEqual(expected)
    })
  })

  it('실행기로 얻은 출력 줄도 같은 JSON이다', () => {
    const lines = runExample(src(7))
    expect(lines.map((l) => (JSON.parse(l) as unknown[]).map((v) => String(v)))).toEqual(rows)
  })
})

describe('표 마크업', () => {
  it('표가 region 래퍼 안에 있고 칸의 문자열 리터럴에 <가 없다', () => {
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
  const probe = (expr: string) =>
    runInNewContext(`try { JSON.stringify(${expr}); } catch (e) { e.name; }`, {}) as
      string | undefined
  const strictProbe = (body: string) =>
    runInNewContext(`'use strict'; try { ${body}; 'ok'; } catch (e) { e.name; }`, {}) as string

  it('strict mode에서 상속만 한 함수에 Symbol.hasInstance를 대입하면 TypeError이다', () => {
    expect(strictProbe('function H() {} H[Symbol.hasInstance] = () => true')).toBe('TypeError')
  })

  it('클래스 static과 객체 리터럴의 Symbol.hasInstance는 writable이고 대입하면 결과가 바뀐다', () => {
    expect(
      probe(`(() => {
        class Even { static [Symbol.hasInstance](v) { return v % 2 === 0; } }
        const d = Object.getOwnPropertyDescriptor(Even, Symbol.hasInstance);
        return [d.writable, d.configurable];
      })()`),
    ).toBe('[true,true]')
    expect(
      probe(`(() => {
        class Even { static [Symbol.hasInstance](v) { return v % 2 === 0; } }
        const before = 2 instanceof Even;
        Even[Symbol.hasInstance] = () => false;
        return [before, 2 instanceof Even];
      })()`),
    ).toBe('[true,false]')
    expect(
      probe(`(() => {
        const one = { [Symbol.hasInstance]: (v) => v === 1 };
        const before = 1 instanceof one;
        one[Symbol.hasInstance] = () => false;
        return [before, 1 instanceof one];
      })()`),
    ).toBe('[true,false]')
  })

  it('화살표 함수가 오른쪽이면 왼쪽이 원시 값일 때 false, 객체일 때 TypeError이다', () => {
    expect(probe('1 instanceof (() => {})')).toBe('false')
    expect(probe('({}) instanceof (() => {})')).toBe('TypeError')
  })

  it('서브클래스를 bind하면 부모의 static Symbol.hasInstance가 먼저 찾아진다', () => {
    const setup = `class Base { static [Symbol.hasInstance]() { return this === B; } }
      class Sub extends Base {}
      const B = Sub.bind(null);`
    expect(probe(`(() => { ${setup} return 1 instanceof B; })()`)).toBe('true')
    expect(probe(`(() => { ${setup} return Object.getPrototypeOf(B) === Base; })()`)).toBe('true')
  })

  it('Array.prototype·Function.prototype는 자기 생성자의 instanceof가 false이다', () => {
    expect(probe('Array.prototype instanceof Array')).toBe('false')
    expect(probe('Function.prototype instanceof Function')).toBe('false')
    expect(probe('typeof Function.prototype')).toBe('"function"')
  })

  it('Function.prototype의 Symbol.hasInstance 메서드 name과 Date.prototype 태그', () => {
    expect(probe('Function.prototype[Symbol.hasInstance].name')).toBe('"[Symbol.hasInstance]"')
    expect(probe('Object.prototype.toString.call(Date.prototype)')).toBe('"[object Object]"')
  })

  it('bound 함수 확인은 원시 값 확인보다 먼저라서 Even.bind(null)에는 원시 값도 true이다', () => {
    expect(
      probe(`(() => {
        class Even { static [Symbol.hasInstance](v) { return v % 2 === 0; } }
        return 2 instanceof Even.bind(null);
      })()`),
    ).toBe('true')
    expect(mdx).toContain('`2 instanceof Even.bind(null)`')
  })

  it('정의한 쓰기 불가 프로퍼티에는 대입해도 값이 안 바뀐다(defineProperty 뒤 대입)', () => {
    expect(
      probe(`(() => {
        function Some() {}
        Object.defineProperty(Some, Symbol.hasInstance, { value: () => true });
        Some[Symbol.hasInstance] = () => false;
        const d = Object.getOwnPropertyDescriptor(Some, Symbol.hasInstance);
        return [({}) instanceof Some, d.writable];
      })()`),
    ).toBe('[true,false]')
  })

  it('Function.prototype의 Symbol.hasInstance는 enumerable이 false이고 배열은 자기 constructor가 없다', () => {
    expect(
      probe('Object.getOwnPropertyDescriptor(Function.prototype, Symbol.hasInstance).enumerable'),
    ).toBe('false')
    expect(probe("Object.hasOwn([], 'constructor')")).toBe('false')
    expect(mdx).toContain('`enumerable`도 `false`입니다(확인용 코드)')
    expect(mdx).toContain('자기 `constructor` 프로퍼티가 없어서(확인용 코드)')
  })

  it('Function.prototype을 상속한 호출 불가 객체는 false, 메서드 없는 객체는 TypeError로 두 경로가 갈린다', () => {
    expect(probe('({}) instanceof Object.create(Function.prototype)')).toBe('false')
    expect(probe('Function.prototype[Symbol.hasInstance].call({}, {})')).toBe('false')
    expect(probe('({}) instanceof Object.setPrototypeOf({}, null)')).toBe('TypeError')
    expect(mdx).toContain(
      '`({}) instanceof Object.create(Function.prototype)`이 `false`, 확인용 코드',
    )
  })

  it('Symbol.hasInstance 값이 undefined면 메서드가 없는 것으로 보고 함수 아닌 값이면 TypeError이다', () => {
    expect(
      probe(`(() => {
        function N() {}
        Object.defineProperty(N, Symbol.hasInstance, { value: undefined });
        return new N() instanceof N;
      })()`),
    ).toBe('true')
    expect(probe('({}) instanceof { [Symbol.hasInstance]: 1 }')).toBe('TypeError')
    expect(mdx).toContain('값이 `undefined`나 `null`이면 메서드가 없는 것으로 보고')
  })

  it('real.constructor를 대입해도 Array.prototype.constructor와 다른 배열은 그대로이다', () => {
    expect(
      probe(`(() => {
        const real = [];
        real.constructor = Object;
        return [Object.hasOwn(real, 'constructor'), Array.prototype.constructor === Array, [].constructor === Array];
      })()`),
    ).toBe('[true,true,true]')
    expect(mdx).toContain('`Array.prototype.constructor`는 바뀌지 않으므로')
  })

  it('취소된 프록시는 Array.isArray와 Object.prototype.toString에서 TypeError이다', () => {
    const revoked = 'const r = Proxy.revocable([], {}); r.revoke();'
    expect(probe(`(() => { ${revoked} return Array.isArray(r.proxy); })()`)).toBe('TypeError')
    expect(probe(`(() => { ${revoked} return Object.prototype.toString.call(r.proxy); })()`)).toBe(
      'TypeError',
    )
    expect(mdx).toContain('취소된 프록시이면 TypeError')
  })

  it('확인용 코드는 정의 문장이 다른 쓰임보다 먼저 나온다', () => {
    const def = mdx.indexOf('확인용 코드라고 부릅니다')
    expect(def).toBeGreaterThanOrEqual(0)
    expect(mdx.indexOf('확인용 코드')).toBe(def)
    const next = mdx.indexOf('확인용 코드', def + 1)
    expect(next).toBeGreaterThan(def)
  })
})

// --- 결과와 이유의 모델 문장 ------------------------------------------------------------------------

// "결과와 이유"의 "### 예제 N" 절에서 "모델이라면 …" 문장을 모두 찾아, 문장이 말하는 줄의 값이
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
  const ORDINAL: Record<string, number> = {
    첫: 0,
    둘째: 1,
    셋째: 2,
    넷째: 3,
    다섯째: 4,
    마지막: -1,
  }
  // [MODELS[n]의 인덱스, 모델 앞 문장 끝에 있어야 하는 구절] — 본문에 나오는 순서
  const SENTENCES: Record<number, [number, string][]> = {
    1: [
      [0, '프로토타입 체인만 비교하는 '],
      [1, '메서드의 반환값을 그대로 쓰는 '],
    ],
    2: [
      [0, '대입이 결과를 바꾸는 '],
      [1, '정의도 막힌다는 '],
    ],
    3: [
      [0, '원시 값을 래퍼로 바꾸는 '],
      [1, '화살표 함수도 `prototype`을 가진다는 '],
    ],
    4: [
      [0, '`prototype`이 복사된다는 '],
      [1, '새 `prototype`을 따라간다는 '],
    ],
    5: [
      [0, '`Array.isArray`도 프로토타입 체인을 본다는 '],
      [1, '`instanceof`가 배열 판정이라는 '],
    ],
    6: [
      [0, '`Symbol.toStringTag`를 무시하는 '],
      [1, '객체로 바꾼 뒤 태그를 정하는 '],
    ],
  }

  it.each(NUMBERS)('예제 %i: 모델 문장의 줄 값이 모델 실행 출력의 같은 줄과 같다', (n) => {
    const parts = subsection(n).split('모델이라면')
    const expected = SENTENCES[n]
    expect(parts.length - 1).toBe(expected.length)
    expected.forEach(([modelIndex, phrase], i) => {
      expect(parts[i].endsWith(phrase), `예제 ${n} 문장 ${i + 1}: ${phrase}`).toBe(true)
      let tail = parts[i + 1]
      const end = tail.indexOf('입니다.')
      if (end >= 0) tail = tail.slice(0, end)
      const pairs = [...tail.matchAll(/(첫|둘째|셋째|넷째|다섯째|마지막) 줄이 `([^`]+)`/g)]
      const run = modelRun(n, MODELS[n][modelIndex])
      if (run.thrown !== null) {
        expect(parts[i + 1], `예제 ${n} 문장 ${i + 1}: 오류로 멈춤`).toContain(
          '대신 `TypeError`로 멈춥니다',
        )
        expect(run.thrown).toBe('TypeError')
      } else {
        expect(pairs.length, `예제 ${n} 문장 ${i + 1}`).toBeGreaterThan(0)
      }
      const lines = run.lines
      for (const [, ordinal, value] of pairs) {
        const idx = ORDINAL[ordinal] < 0 ? lines.length - 1 : ORDINAL[ordinal]
        expect(value, `예제 ${n} 문장 ${i + 1}: ${ordinal} 줄`).toBe(lines[idx])
        // 정답과 같은 줄을 들면 그 모델을 구별하지 못하는 값이다
        expect(value, `예제 ${n} 문장 ${i + 1}: 정답과 달라야 한다`).not.toBe(expectedOf(n)[idx])
      }
    })
  })

  it('예제 3은 오른쪽 값을 먼저 모두 검사하는 규칙을 모델이 아닌 문장으로 쓴다', () => {
    const text = subsection(3)
    const phrase = '오른쪽 값을 먼저 모두 검사하는 규칙이었다면'
    expect(text).toContain(phrase)
    const sentence = text.slice(text.indexOf(phrase)).split('.')[0]
    expect(sentence).not.toContain('모델이라면')
    expect(sentence).toContain('셋째 줄 마지막 값도 `TypeError`였을 것입니다')
  })
})

// --- 메타와 본문 조건 ----------------------------------------------------------------------------

describe('메타와 본문 조건', () => {
  it('title·summary·tags에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(concept.title).not.toContain('객체')
    expect(concept.summary).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
  })

  it('order는 302이고 summary는 160자 이하이며 category는 objects, reviewedAt은 2026-11-30이다', () => {
    expect(concept.order).toBe(302)
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-11-30')
  })

  it('simplifications 2번째가 JSON.stringify와 객체를 원시 값으로를, 3번째가 undefined·null을 언급한다', () => {
    expect(concept.simplifications[1]).toContain('JSON.stringify')
    expect(concept.simplifications[1]).toContain('객체를 원시 값으로')
    expect(concept.simplifications[2]).toContain('undefined·null')
  })

  it('도입부가 보통 함수를 정의하고 본문에 "일반 함수"가 없다', () => {
    const intro = mdx.slice(0, mdx.indexOf('## 동작 원리'))
    expect(intro).toContain(
      '이 페이지에서 보통 함수는 자기 `Symbol.hasInstance` 없이 `Function.prototype`의 메서드를 상속한 함수를 말합니다',
    )
    expect(mdx).not.toContain('일반 함수')
    expect(mdx).not.toContain('일반 `function')
  })

  it('goals가 4개이고 백틱이 없으며 simplifications가 7개이다', () => {
    expect(concept.goals).toHaveLength(4)
    for (const g of concept.goals) expect(g).not.toContain('`')
    expect(concept.simplifications).toHaveLength(7)
  })

  it('선수 개념과 관련 개념이 계획과 같다', () => {
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'prototype-chain',
      'symbol',
      'this-binding',
    ])
    expect(concept.related).toEqual([
      'prototype-chain',
      'symbol',
      'array-subclass',
      'array-index-length',
      'this-binding',
      'typeof-operator',
      'property-attributes',
      'strict-mode',
      'error-objects',
      'error-handling',
      'proxy-reflect',
      'class-basics',
      'to-primitive',
      'data-types',
      'realm',
      'dom-exception',
    ])
  })

  it('영어 인용문은 Function.prototype[%Symbol.hasInstance%] NOTE의 한 문장뿐이다', () => {
    const quotes = [...mdx.matchAll(/^> (\S.*)$/gm)].map((m) => m[1])
    expect(quotes).toEqual([
      'A constructor function can control which objects are recognized as its instances by instanceof by exposing a different %Symbol.hasInstance% method on the function.',
    ])
  })

  it('독자용 본문에 "테스트"와 eval이 없고 문단이 import·export로 시작하지 않는다', () => {
    expect(mdx).not.toContain('테스트')
    expect(mdx).not.toMatch(/\beval\b/)
    expect(mdx).not.toMatch(/^(import|export)\b/m)
  })

  it('동작 원리의 h3 9개가 계획과 같다', () => {
    const section = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('## 예제'))
    expect([...section.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      'instanceof는 오른쪽 값의 Symbol.hasInstance 메서드를 부른다',
      '상속만 한 Symbol.hasInstance는 대입으로 바뀌지 않는다',
      '원시 값과 맞지 않는 오른쪽 값',
      'bind로 만든 함수는 기본 규칙에서 원래 함수에 다시 묻는다',
      'Array.isArray는 그 객체가 배열인지 본다',
      'Object.prototype.toString은 값의 종류와 Symbol.toStringTag로 태그를 정한다',
      'constructor 비교는 상속한 프로퍼티를 읽는다',
      '확인 방법마다 보는 것이 다르다',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('흔한 오해 Callout 4개의 제목이 계획과 같다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      'instanceof는 오른쪽 값의 prototype이 체인에 있는지만 본다',
      '보통 함수에 Symbol.hasInstance를 대입하면 instanceof가 바뀐다',
      'Object.prototype.toString이 [object Array]면 배열이다',
      'constructor === Array로 배열인지 알 수 있다',
    ])
  })

  it('제목과 Callout 제목에 맨 중괄호를 쓰지 않는다(MDX가 빈 JSX 식으로 읽어 지운다)', () => {
    const headings = [...mdx.matchAll(/^#{2,4} (.*)$/gm)].map((m) => m[1])
    const callouts = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)"/g)].map((m) => m[1])
    for (const h of [...headings, ...callouts]) {
      expect(h.replace(/`[^`]*`/g, ''), h).not.toMatch(/[{}]/)
    }
  })

  it('명세 연산 이름에 매개변수 목록을 붙이지 않는다', () => {
    expect(mdx.match(/(InstanceofOperator|OrdinaryHasInstance)\s*\(/g) ?? []).toHaveLength(0)
  })

  it('금지 구절이 본문에 없다', () => {
    const body = mdx.replace(/<Callout\b[^>]*title="[^"]*"/g, '<Callout')
    for (const phrase of [
      '체인만 본다',
      '체인만 보므로',
      '없을 때만',
      '대입으로 바꿀 수 없',
      '내부 슬롯으로 태그',
    ]) {
      expect(body, phrase).not.toContain(phrase)
    }
  })
})
