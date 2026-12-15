import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as operatorPrecedence } from '../operator-precedence/meta'
import { concept as primitiveMethods } from '../primitive-methods/meta'
import { concept as shortCircuit } from '../short-circuit-evaluation/meta'
import { concept as taggedTemplates } from '../tagged-templates/meta'
import { concept } from './meta'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const readPage = (slug: string) => readFileSync(join(dir, '..', slug, 'content.mdx'), 'utf8')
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

// 식을 setup 뒤에서 실행해 값(String) 또는 오류 이름을 돌려준다.
function probe(setup: string, expr: string): string {
  const out = runExample(
    `${setup}\ntry { console.log(String(${expr})); } catch (e) { console.log(e.name); }`,
  )
  expect(out).toHaveLength(1)
  return out[0]
}

// sloppy mode와 strict mode 모두에서 같은 결과여야 하는 확인용 코드
function probeBoth(setup: string, expr: string): string {
  const sloppy = probe(setup, expr)
  expect(probe(STRICT + setup, expr), `strict: ${expr}`).toBe(sloppy)
  return sloppy
}

// 본문을 Function 생성자로 컴파일해 ok 또는 오류 이름을 돌려주는 식
const compileExpr = (body: string) =>
  `(function () { try { new Function('a', ${JSON.stringify(body)}); return 'ok'; } catch (e) { return e.name; } })()`

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'skip-chain',
      'parentheses',
      'call-this',
      'syntax-errors',
      'delete-typeof',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('예제 파일에 화살표 함수·class·JSON·스프레드가 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toMatch(/\bclass\b/)
      expect(code, e.file).not.toMatch(/JSON/)
      expect(code, e.file).not.toMatch(/\.\.\./)
    }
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

  it('과잉 일반화와 시점 오류 문구가 없다', () => {
    for (const bad of [
      /\?\.(는|를 쓰면)[^.\n]*오류(를 막|가 나지 않)/,
      /실행하면 SyntaxError/,
      /대입·증감·`?new`?·태그드 템플릿에는 쓸 수 없/,
      /괄호(는|가) 결과를 바꾸지 않/,
      /`?new`? 바로 뒤(?!가 아니어도)/,
    ]) {
      expect(mdx, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
    }
  })

  it('명세 절 번호(13.3.9 같은 표기)와 sec- 앵커 이름이 본문에 없다', () => {
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?\b/)
    expect(mdx).not.toContain('sec-')
  })

  it('첫 본문 줄이 확정 문안이고 [...](...) 모양, _, *가 없다', () => {
    const first = mdx
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !/^(#|import |export |<|```|[-*>|]|\d+\.)/.test(l))!
    expect(first).toBe(
      '`a`가 `null`일 때 `a?.[k()]`를 평가하면 `k()`는 한 번도 호출되지 않고, `(a?.b).c`처럼 괄호로 감싸면 TypeError가 납니다.',
    )
    expect(first).not.toMatch(/\[[^\]]+\]\([^)]*\)/)
    expect(first).not.toContain('_')
    expect(first).not.toContain('*')
  })

  it('MDX 본문 문단에서 {와 }는 인라인 코드 안에만 있다', () => {
    const prose = mdx
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<div\b[\s\S]*?<\/div>/g, '')
      .replace(/```[\s\S]*?```(?!`)/g, '')
    for (const line of prose.split('\n')) {
      expect(line.replace(/(`+)[\s\S]*?\1/g, ''), line).not.toMatch(/[{}]/)
    }
  })

  it('SyntaxError를 소스를 읽는 단계의 오류로 쓴다', () => {
    expect(mdx).toContain('소스를 읽는(컴파일하는) 단계에서 SyntaxError입니다')
    expect(mdx).toContain('이 오류는 코드가 실행되기 전에 정해지므로')
  })

  it('한정 문구(괄호 없이, 읽기 결과, 체인 범위)가 있다', () => {
    expect(mdx).toContain('태그드 템플릿의 태그로 괄호 없이 쓰면')
    expect(mdx).toContain('왼쪽이 `null`·`undefined`가 아니면 괄호가 있어도 읽기 결과는 같습니다')
    expect(mdx).toContain('체인은 이어지는 `.`·`[]`·`()`까지입니다')
  })

  it('typeof의 특례와 옵셔널 식의 평가를 구분해 쓴다', () => {
    expect(mdx).toContain(
      '피연산자가 선언되지 않은 이름 자체, 즉 해석할 수 없는 참조일 때의 특례입니다',
    )
    expect(mdx).toContain('피연산자는 이름이 아니라 OptionalExpression이고')
    expect(mdx).toContain(
      "피연산자의 값이 `undefined`이면 `typeof`가 `'undefined'`를 돌려주는 일반 동작",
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

const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: 'A 바로 다음 한 단계만 건너뛴다',
      subs: [
        ['return a?.b.c(key());', 'return (a?.b).c(key());', 1],
        ['return a?.b[key()].d;', 'return (a?.b)[key()].d;', 1],
      ],
      output: ['undefined TypeError TypeError 1', 'undefinedx 1', '1 1'],
    },
    {
      id: 'B 키 식과 인수는 먼저 평가하고 접근·호출만 건너뛴다',
      subs: [
        ['return a?.[key()];', 'var k = key(); return a?.[k];', 1],
        ['return a?.b.c(key());', 'var k = key(); return a?.b.c(k);', 1],
        ['return a?.b[key()].d;', 'var k = key(); return a?.b[k].d;', 1],
      ],
      output: ['undefined undefined undefined 3', 'undefinedx 1', '1 1'],
    },
    {
      id: 'C 식 전체를 건너뛴다',
      subs: [['return a?.b + key();', 'return a == null ? undefined : a.b + key();', 1]],
      output: ['undefined undefined undefined 0', 'undefined 0', '1 1'],
    },
  ],
  2: [
    {
      id: 'A 괄호로 감싸도 같은 체인이다',
      subs: [
        ['return (a?.b).c;', 'return a?.b.c;', 1],
        ['return (o?.x).y;', 'return o?.x.y;', 1],
      ],
      output: ['undefined undefined undefined', '1 1'],
    },
    {
      id: 'B 건너뛴 체인의 결과는 왼쪽 값(null)이다',
      subs: [
        ['return a?.b.c;', 'return a == null ? a : a.b.c;', 1],
        ['return (a?.b).c;', 'return (a == null ? a : a.b).c;', 1],
        ['return (a?.b)?.c;', 'var t = a == null ? a : a.b; return t == null ? t : t.c;', 1],
      ],
      output: ['null TypeError null', '1 1'],
    },
  ],
  3: [
    {
      id: 'A ?.()로 부르면 this를 잃는다',
      subs: [['q.fn?.(), q?.fn(), (q?.fn)()', '(0, q.fn)(), q?.fn(), (q?.fn)()', 1]],
      output: ['false true true false', 'TypeError 0 undefined'],
    },
    {
      id: 'B 괄호로 감싸면 this를 잃는다',
      subs: [['(q?.fn)()', '(0, q?.fn)()', 1]],
      output: ['true true false false', 'TypeError 0 undefined'],
    },
    {
      id: 'C 함수가 아니면 ?.()는 undefined',
      subs: [['return g?.();', "return typeof g === 'function' ? g() : undefined;", 1]],
      output: ['true true true false', 'undefined 0 undefined'],
    },
    {
      id: 'D falsy면 건너뛴다',
      subs: [["return ''?.length;", "return '' ? ''.length : undefined;", 1]],
      output: ['true true true false', 'TypeError undefined undefined'],
    },
  ],
  4: [
    {
      id: 'A 대입 대상으로 쓸 수 있다',
      subs: [
        [
          "tryCompile('a?.b = 1;'), tryCompile('a?.b++;'), tryCompile('[a?.b] = [1];')",
          "tryCompile('a.b = 1;'), tryCompile('a.b++;'), tryCompile('[a.b] = [1];')",
          1,
        ],
      ],
      output: ['ok ok ok', 'SyntaxError SyntaxError ok', 'ok ok SyntaxError'],
    },
    {
      id: 'B 태그드 템플릿도 체인에 이어 쓸 수 있다',
      subs: [["tryCompile('a?.b`x`;')", "tryCompile('a.b`x`;')", 1]],
      output: ['SyntaxError SyntaxError SyntaxError', 'SyntaxError ok ok', 'ok ok SyntaxError'],
    },
    {
      id: 'C 괄호로 감싸도 new와 태그드 템플릿은 안 된다',
      subs: [
        [
          "tryCompile('new (a?.b)();'), tryCompile('(a?.b)`x`;')",
          "tryCompile('new a?.b();'), tryCompile('a?.b`x`;')",
          1,
        ],
      ],
      output: [
        'SyntaxError SyntaxError SyntaxError',
        'SyntaxError SyntaxError ok',
        'SyntaxError SyntaxError SyntaxError',
      ],
    },
    {
      id: 'D 괄호로 감싸면 대입도 된다',
      subs: [["tryCompile('(a?.b) = 1;')", "tryCompile('(a.b) = 1;')", 1]],
      output: ['SyntaxError SyntaxError SyntaxError', 'SyntaxError SyntaxError ok', 'ok ok ok'],
    },
  ],
  5: [
    {
      id: 'A ?.는 선언되지 않은 이름도 막는다',
      subs: [
        [
          'return notDeclared?.x;',
          "return typeof notDeclared === 'undefined' ? undefined : notDeclared.x;",
          1,
        ],
        [
          'return typeof notDeclared?.x;',
          "return typeof (typeof notDeclared === 'undefined' ? undefined : notDeclared.x);",
          1,
        ],
      ],
      output: ['true true false', 'undefined undefined undefined'],
    },
    {
      id: 'B typeof를 앞에 붙이면 ReferenceError가 나지 않는다',
      subs: [
        [
          'return typeof notDeclared?.x;',
          "return typeof notDeclared === 'undefined' ? 'undefined' : typeof notDeclared?.x;",
          1,
        ],
      ],
      output: ['true true false', 'ReferenceError undefined undefined'],
    },
    {
      id: 'C 건너뛴 delete는 false다',
      subs: [['delete a?.b,', 'false,', 1]],
      output: ['false true false', 'ReferenceError ReferenceError undefined'],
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
  1: ['×○○', '×○○', '○×○'],
  2: ['×○', '×○'],
  3: ['×○', '×○', '○×', '○×'],
  4: ['×○○', '○×○', '○○×', '○○×'],
  5: ['○×', '○×', '×○'],
}
const MODEL_COUNT: Record<number, number> = { 1: 3, 2: 2, 3: 4, 4: 4, 5: 3 }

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

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    MODELS[n].forEach((m, i) => {
      expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
      expect(section, m.id).toContain(`(${SAME_AS_ANSWER[n][i]})`)
    })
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

  it('선택지 개수가 4·3·5·5·4개이다', () => {
    expect(quizzes.map((x) => x.choices.length)).toEqual([4, 3, 5, 5, 4])
  })

  it('정답 위치(1부터)가 퀴즈 1~5에서 2·3·1·4·3번째이다', () => {
    expect(quizzes.map((x) => x.answer + 1)).toEqual([2, 3, 1, 4, 3])
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('행이 5개이고 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    const rows = tableBody(mdx, ['예제', '결과'])
    expect(rows).toHaveLength(5)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

describe('정리표', () => {
  const rows = tableBody(mdx, ['식', '결과', '이유'])

  it('행이 7개이고 칸이 정한 값과 같다', () => {
    expect(rows).toEqual([
      ['a?.b.c(k())', 'undefined(k 호출 없음)', '체인 전체를 건너뜀'],
      ['a?.b + k()', "'undefinedx'처럼 k가 호출됨", '+는 체인 바깥'],
      ['(a?.b).c', 'TypeError', '괄호가 체인을 끊음'],
      ['q.fn?.()', 'this가 q', '프로퍼티 참조로 호출'],
      ['(a?.b) = 1', 'SyntaxError', '괄호로 감싸도 대입 대상이 될 수 없음'],
      ['delete a?.b', 'true', '참조가 아닌 값의 delete'],
      ['notDeclared?.x', 'ReferenceError', '찾지 못한 왼쪽 이름의 값을 꺼내다 던짐'],
    ])
  })

  it('행마다 탐침을 실행해 sloppy·strict 모두 같은 결과이다(1·2행은 호출 횟수, 4행은 this === q)', () => {
    const setupK = "var a = null; var calls = 0; function k() { calls = calls + 1; return 'x'; }"
    // 1행: 건너뛰어 undefined이고 k는 0번
    expect(probeBoth(setupK, "String(a?.b.c(k())) + ' ' + calls")).toBe('undefined 0')
    // 2행: +는 체인 바깥이라 k가 1번 불리고 undefinedx
    expect(probeBoth(setupK, "String(a?.b + k()) + ' ' + calls")).toBe('undefinedx 1')
    // 3행
    expect(probeBoth('var a = null;', '(a?.b).c')).toBe('TypeError')
    // 4행: this === q
    expect(probeBoth('var q = { fn() { return this === q; } };', 'q.fn?.()')).toBe('true')
    // 5행: 소스를 읽는 단계의 오류
    expect(probeBoth('', compileExpr('(a?.b) = 1;'))).toBe('SyntaxError')
    // 6행
    expect(probeBoth('var a = null;', 'delete a?.b')).toBe('true')
    // 7행
    expect(probeBoth('', 'notDeclared?.x')).toBe('ReferenceError')
  })

  it('표 위의 aria-label과 조건 문장이 있다', () => {
    expect(mdx).toContain(
      'aria-label="옵셔널 체이닝 결과 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
    expect(mdx).toContain(
      '조건은 `a`가 `null`, `q`가 메서드 `fn`을 가진 객체, `notDeclared`가 선언되지 않은 이름일 때입니다.',
    )
  })
})

// --- 본문의 확인용 코드 ----------------------------------------------------------------------------

describe('본문의 확인용 코드', () => {
  it('1. a?.b 다음 줄의 템플릿은 SyntaxError이고 a.b 다음 줄의 템플릿은 ok이다', () => {
    expect(probeBoth('', compileExpr('a?.b\n`c`'))).toBe('SyntaxError')
    expect(probeBoth('', compileExpr('a.b\n`c`'))).toBe('ok')
    expect(mdx).toContain(
      "``new Function('a', 'a?.b\\n`c`')``는 SyntaxError를 던지고, ``new Function('a', 'a.b\\n`c`')``는 오류 없이 함수를 만듭니다.",
    )
  })

  it('3. a가 null이면 new (a?.b)()와 (a?.b)`x`는 실행 시 TypeError이다', () => {
    expect(probeBoth('var a = null;', 'new (a?.b)()')).toBe('TypeError')
    expect(probeBoth('var a = null;', '(a?.b)`x`')).toBe('TypeError')
    expect(mdx).toContain(
      '괄호로 감싼 `new`와 태그가 `ok`인 것은 문법 검사를 통과한다는 뜻일 뿐입니다. 확인용 코드로 `a`가 `null`일 때 `new (a?.b)()`와 `` (a?.b)`x` ``를 실행하면 괄호 안이 `undefined`라서 둘 다 TypeError입니다.',
    )
  })

  it('2. strict 접두에서 얼린 fr의 delete fr?.k는 TypeError이다', () => {
    expect(probe(STRICT + 'var fr = Object.freeze({ k: 1 });', 'delete fr?.k')).toBe('TypeError')
    expect(mdx).toContain('`delete fr?.k`를 쓰면 TypeError입니다')
  })

  it('4. new와 인수 목록 사이의 ?.와 인수 목록 없는 new a?.b는 SyntaxError이고 new a()?.b는 ok이다', () => {
    expect(probeBoth('', compileExpr('new a.b?.c();'))).toBe('SyntaxError')
    expect(probeBoth('', compileExpr('new a?.();'))).toBe('SyntaxError')
    expect(probeBoth('', compileExpr('new a?.b;'))).toBe('SyntaxError')
    expect(probeBoth('', compileExpr('new a()?.b;'))).toBe('ok')
    expect(mdx).toContain(
      '옵셔널 체인 뒤의 템플릿을 문법에서 빼는 대신 생성 규칙을 두고 early error로 막은 이유는',
    )
    expect(mdx).toContain(
      '확인용 코드로 컴파일하면 `new a.b?.c()`와 `new a?.()`도 SyntaxError입니다. 인수 목록을 생략한 `new a?.b`도 마찬가지입니다. 인수 목록까지 끝난 `new a()` 뒤에 잇는 `new a()?.b`는 문법에 맞아 오류 없이 함수가 만들어집니다.',
    )
  })

  it("5. 예제 4의 아홉 본문은 첫 줄에 'use strict';를 넣어 컴파일해도 결과가 같다", () => {
    const bodies = [...readExample('syntax-errors.js').matchAll(/tryCompile\('([^']*)'\)/g)].map(
      (m) => m[1],
    )
    expect(bodies).toHaveLength(9)
    for (const b of bodies) {
      expect(probe('', compileExpr(STRICT + b)), b).toBe(probe('', compileExpr(b)))
    }
    expect(mdx).toContain(
      '예제 4의 결과는 strict mode와 무관합니다. 확인용 코드로 아홉 본문 각각의 첫 줄에',
    )
  })

  it('6. o = {}일 때 o?.b.c는 TypeError이고 o?.b?.c는 undefined이다', () => {
    expect(probeBoth('var o = {};', 'o?.b.c')).toBe('TypeError')
    expect(probeBoth('var o = {};', 'o?.b?.c')).toBe('undefined')
    expect(mdx).toContain('`?.`가 보는 것은 바로 왼쪽 값 하나뿐입니다.')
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
      'optional-chaining',
    )
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('선행 개념 label이 각 페이지 title의 콜론 앞부분과 같고 order가 앞선다', () => {
    const all = listConcepts()
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'short-circuit-evaluation',
      'function-calls',
      'this-binding',
    ])
    for (const p of concept.prerequisites) {
      const target = all.find((c) => c.slug === p.slug)!
      expect(p.label).toBe(target.title.split(':')[0])
      expect(target.order).toBeLessThan(concept.order)
    }
  })

  it('related에 연관 개념 13개가 있다', () => {
    expect(concept.related).toEqual([
      'short-circuit-evaluation',
      'operator-precedence',
      'typeof-operator',
      'property-keys',
      'function-definitions',
      'function-calls',
      'automatic-semicolon-insertion',
      'strict-mode',
      'primitive-methods',
      'this-binding',
      'tagged-templates',
      'spread-destructuring',
      'error-handling',
    ])
  })

  it('references가 명세 앵커 13개와 MDN이고 라벨에 절 번호가 없다', () => {
    expect(concept.references).toHaveLength(14)
    for (const r of concept.references) expect(r.label).not.toMatch(/\d+\.\d+/)
    expect(
      concept.references.filter((r) => r.url.startsWith('https://tc39.es/ecma262/#sec-')),
    ).toHaveLength(13)
  })
})

describe('연결', () => {
  it('본문이 앞 순서 페이지는 보았습니다, 뒤 순서 페이지는 다룹니다로 링크한다', () => {
    expect(mdx).toContain('[단축 평가](/concepts/short-circuit-evaluation)에서 보았습니다')
    expect(mdx).toContain('[원시 값의 메서드 호출](/concepts/primitive-methods)에서')
    expect(mdx).toContain('[this](/concepts/this-binding)에서 보았습니다')
    expect(mdx).toContain('[this](/concepts/this-binding)의 예제 11에서 보았습니다')
    expect(mdx).toContain('[함수 호출](/concepts/function-calls)에서 보았습니다')
    expect(mdx).toContain('[함수를 정의하는 방법](/concepts/function-definitions)에서 보았습니다')
    expect(mdx).toContain(
      '[strict mode](/concepts/strict-mode)에서 본 것처럼 strict mode에서 지울 수 없는 프로퍼티를 `delete`하면 TypeError이므로',
    )
    expect(mdx).toContain('[프로퍼티 키](/concepts/property-keys)에서 보았습니다')
    expect(mdx).toContain('[typeof 연산자](/concepts/typeof-operator)에서 본')
    expect(mdx).toContain(
      '[세미콜론 자동 삽입](/concepts/automatic-semicolon-insertion)에서 보았습니다',
    )
    expect(mdx).toContain('[태그드 템플릿](/concepts/tagged-templates)에서 다룹니다')
    expect(mdx).toContain('[try/catch/finally](/concepts/error-handling)에서 다룹니다')
    expect(mdx).toContain('[스프레드와 디스트럭처링](/concepts/spread-destructuring)에서 다룹니다')
  })

  it('연결 페이지의 새 문장이 있다(short-circuit-evaluation·primitive-methods·tagged-templates)', () => {
    expect(shortCircuit.simplifications).toContain(
      '명세는 ?.를 연산자가 아니라 OptionalChain 문법으로 정의하지만, 이 페이지는 편의상 네 가지를 함께 ‘연산자’라고 부릅니다. ?.[]와 ?.(), 괄호로 체인이 끊기는 경우((a?.b).c)는 옵셔널 체이닝 개념에서 다룹니다.',
    )
    expect(primitiveMethods.simplifications).toContain(
      '옵셔널 체이닝은 기준 값이 null·undefined일 때 undefined를 돌려준다는 것만 다룹니다. ?.() 호출 형태와 나머지 식을 평가하지 않는 동작은 옵셔널 체이닝 개념에서 다룹니다.',
    )
    expect(readPage('primitive-methods')).toContain(
      '`?.`의 나머지 동작은 [옵셔널 체이닝](/concepts/optional-chaining)에서 다룹니다.',
    )
    expect(taggedTemplates.simplifications).toContain(
      '옵셔널 체이닝 뒤의 태그드 템플릿(SyntaxError)은 옵셔널 체이닝 개념에서 다루고, 꼬리 호출 위치는 다루지 않습니다.',
    )
  })

  it('operator-precedence 본문이 옵셔널 체이닝 페이지로 연결되고 다루지 않는 목록에서 빠졌다', () => {
    const op = readPage('operator-precedence')
    expect(op).toContain('[옵셔널 체이닝](/concepts/optional-chaining)')
    expect(op).not.toContain('옵셔널 체이닝, ')
  })

  it('연결한 네 페이지의 related에 optional-chaining이 있다', () => {
    for (const c of [shortCircuit, primitiveMethods, taggedTemplates, operatorPrecedence]) {
      expect(c.related, c.slug).toContain('optional-chaining')
    }
  })
})
