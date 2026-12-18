import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { runExample } from '../../../tests/helpers/run-example'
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

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'set-adder',
      'missing-adder',
      'adder-timing',
      'promise-species',
      'promise-resolve',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('예제 파일에 async·await·화살표 함수·JSON·스프레드·for 반복이 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\basync\b/)
      expect(code, e.file).not.toMatch(/\bawait\b/)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toMatch(/JSON/)
      expect(code, e.file).not.toMatch(/\.\.\./)
      expect(code, e.file).not.toMatch(/for\s*\(/)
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

  it('금지 문구가 없다(Map·Set species, catch·finally species, 생성자가 아닐, instanceof 검사)', () => {
    for (const bad of [
      /Map·Set도 species/,
      /catch[^.\n]*species로/,
      /finally[^.\n]*species로/,
      /생성자가 아닐/,
      /instanceof로 (검사|확인)합니다/,
    ]) {
      expect(mdx, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
    }
  })

  it('명세 절 번호(27.2.5.4 같은 표기)와 sec- 앵커 이름이 본문에 없다', () => {
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?\b/)
    expect(mdx).not.toContain('sec-')
  })

  it('첫 본문 줄에 [...](...) 모양, _, *가 없다', () => {
    const first = mdx
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !/^(#|import |export |<|```|[-*>|]|\d+\.)/.test(l))!
    expect(first).not.toMatch(/\[[^\]]+\]\([^)]*\)/)
    expect(first).not.toContain('_')
    expect(first).not.toContain('*')
  })

  it('MDX 본문 문단에서 {와 }는 인라인 코드 안에만 있다', () => {
    const prose = mdx
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<div\b[\s\S]*?<\/div>/g, '')
      .replace(/```[\s\S]*?```/g, '')
    for (const line of prose.split('\n')) {
      expect(line.replace(/`[^`]*`/g, ''), line).not.toMatch(/[{}]/)
    }
  })

  it('확정 문안(정적 메서드, await, Map·Set species)이 그대로 있다', () => {
    expect(mdx).toContain(
      '`MyP.all([])`처럼 정적 메서드를 하위 클래스로 부르면 결과도 하위 클래스 프로미스입니다.',
    )
    expect(mdx).toContain(
      '호출한 생성자로 결과 프로미스를 만드는 단계는 [Promise 정적 메서드](/concepts/promise-static-methods)의 공통 뼈대에서 보았습니다.',
    )
    expect(mdx).toContain(
      '하위 클래스 프로미스를 await하면 어떤 경로를 타는지는 [async/await](/concepts/async-await)에서 다룹니다.',
    )
    expect(mdx).toContain(
      '`Map`과 `Set`에도 `this`를 돌려주는 `Symbol.species` 접근자가 있지만, ES2026판 명세에서 이 접근자를 읽는 `Map`·`Set`의 메서드는 없습니다. 새 `Set`을 돌려주는 ES2025판의 `union` 같은 메서드도 species를 읽지 않고 `Set.prototype`을 프로토타입으로 결과를 만듭니다.',
    )
  })

  it('PromiseResolve와 catch·finally 문장을 정한 말로 쓴다', () => {
    expect(mdx).toContain('`x`가 프로미스이고 `x.constructor`를 읽은 값이 `C`와 SameValue이면')
    expect(mdx).toContain('`p`의 `then`을 불러 그 결과를 돌려줍니다')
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
      id: 'A 생성자는 덮어쓴 메서드를 부르지 않는다',
      subs: [
        ["    calls.push('add ' + v);\n", '', 1],
        ["    calls.push('set ' + k);\n", '', 1],
      ],
      output: ['0:', '2 true', '0: 2'],
    },
    {
      id: 'B 중복은 add를 부르기 전에 걸러진다',
      subs: [['new LogSet([1, 2, 2])', 'new LogSet([1, 2])', 1]],
      output: ['2:add 1,add 2', '2 true', '2:set a,set b 2'],
    },
  ],
  2: [
    {
      id: 'A 함수가 아니면 Set.prototype.add를 쓴다',
      subs: [['NoAdd.prototype.add = undefined;\n', '', 1]],
      output: ['ok', '0 0', 'ok'],
    },
    {
      id: 'B 원소를 넣을 때만 add를 찾는다',
      subs: [['new NoAdd([]);', 'new NoAdd();', 1]],
      output: ['TypeError', '0 0', 'ok'],
    },
  ],
  3: [
    {
      id: 'A 생성자 본문이 끝난 뒤 add가 불린다',
      subs: [
        [
          '    super(items);\n    this.count = 0;\n',
          '    super();\n    this.count = 0;\n    if (items) items.forEach((v) => this.add(v));\n',
          1,
        ],
      ],
      output: ['2 2 2', '3 3 3', '0 1'],
    },
    {
      id: 'B 필드로 둔 add도 생성 중에 불린다',
      subs: [['var f = new FieldAdd([1]);', 'var f = new FieldAdd();\nf.add(1);', 1]],
      output: ['2 0 2', '3 1 3', '1 1'],
    },
    {
      id: 'C 생성 중에는 덮어쓴 add를 부르지 않는다',
      subs: [
        [
          '    super(items);\n',
          '    super();\n    if (items) items.forEach((v) => Set.prototype.add.call(this, v));\n',
          1,
        ],
      ],
      output: ['0 0 2', '1 1 3', '0 1'],
    },
  ],
  4: [
    {
      id: 'A then은 늘 Promise를 만든다',
      subs: [
        [
          'var q = p.then(function (x) { return x; });',
          'var q = Promise.prototype.then.call(Promise.resolve(p), function (x) { return x; });',
          1,
        ],
      ],
      output: ['1 true false', 'true false false'],
    },
    {
      id: 'B then은 species가 아니라 constructor를 그대로 쓴다',
      subs: [['  static get [Symbol.species]() {\n    return Promise;\n  }\n', '', 1]],
      output: ['2 true true', 'true true true'],
    },
  ],
  5: [
    {
      id: 'A 프로미스면 그대로 돌려준다',
      subs: [
        [
          'class MyP extends Promise {}\n',
          'var origResolve = Promise.resolve;\nPromise.resolve = function (x) { if (x instanceof Promise) return x; return origResolve.call(this, x); };\nclass MyP extends Promise {}\n',
          1,
        ],
      ],
      output: ['true true', 'true true false'],
    },
    {
      id: 'B instanceof로 검사한다',
      subs: [
        [
          'class MyP extends Promise {}\n',
          'var origResolve = Promise.resolve;\nPromise.resolve = function (x) { if (x instanceof this) return x; return origResolve.call(this, x); };\nclass MyP extends Promise {}\n',
          1,
        ],
      ],
      output: ['true true', 'true false true'],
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
  1: ['×○×', '×○○'],
  2: ['×○×', '○○×'],
  3: ['××○', '○○×', '××○'],
  4: ['×○', '○×'],
  5: ['××', '×○'],
}
const MODEL_COUNT: Record<number, number> = { 1: 2, 2: 2, 3: 3, 4: 2, 5: 2 }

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

  it('정답 위치(1부터)가 퀴즈 1~5에서 2·1·3·1·3번째이다', () => {
    expect(quizzes.map((x) => x.answer + 1)).toEqual([2, 1, 3, 1, 3])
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
  const rows = tableBody(mdx, ['연산', '찾는 것', '하위 클래스에서 일어나는 일'])

  it('행이 6개이고 첫 칸이 정한 값과 같다', () => {
    expect(rows).toHaveLength(6)
    expect(rows.map((r) => r[0])).toEqual([
      'new Set(iterable)',
      'new Map(iterable)',
      'then',
      'catch·finally',
      'Promise.resolve(x)',
      'Map·Set의 메서드',
    ])
  })

  it('나머지 칸이 정한 값과 같다', () => {
    expect(rows.map((r) => r.slice(1))).toEqual([
      ['새 인스턴스의 add(한 번)', '프로토타입에 정의한 add가 항목마다 불림'],
      ['새 인스턴스의 set(한 번)', '프로토타입에 정의한 set이 항목마다 불림'],
      [
        'this의 constructor와 그 Symbol.species',
        'species 생성자로 결과를 만듦(기본은 하위 클래스)',
      ],
      ['this의 then', 'then이 돌려준 값을 결과로 돌려줌'],
      [
        'x의 constructor',
        'x가 프로미스이고 x.constructor가 호출한 생성자(this)와 같으면 x 그대로, 아니면 새 프로미스',
      ],
      ['없음', 'species를 읽지 않음(ES2026판 명세)'],
    ])
  })

  it('표 위치의 aria-label이 있다', () => {
    expect(mdx).toContain(
      'aria-label="내장 생성자가 하위 클래스의 메서드를 찾는 곳 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
  })
})

// --- 본문의 확인용 코드 ----------------------------------------------------------------------------

describe('본문의 확인용 코드', () => {
  const ITER_LOG =
    "var log = []; var it = { [Symbol.iterator]: function () { log.push('iter'); return [][Symbol.iterator](); } };"

  it('1. add getter는 한 번 불리고 size는 3이다', () => {
    const setup =
      "var gets = 0; class G extends Set {} Object.defineProperty(G.prototype, 'add', { get: function () { gets = gets + 1; return Set.prototype.add; } }); var g = new G([1, 2, 3]);"
    expect(probeBoth(setup, 'gets + " " + g.size')).toBe('1 3')
    expect(mdx).toContain('접근자(getter)는 한 번만 불리고 `size`는 3입니다')
  })

  it('2. add·set을 찾는 것이 이터레이터를 얻기 전이다(Set은 get add,iter, Map은 get set,iter)', () => {
    const map = `${ITER_LOG} class GM extends Map {} Object.defineProperty(GM.prototype, 'set', { get: function () { log.push('get set'); return Map.prototype.set; } }); new GM(it);`
    const set = `${ITER_LOG} class GS extends Set {} Object.defineProperty(GS.prototype, 'add', { get: function () { log.push('get add'); return Set.prototype.add; } }); new GS(it);`
    expect(probeBoth(map, 'log.join(",")')).toBe('get set,iter')
    expect(probeBoth(set, 'log.join(",")')).toBe('get add,iter')
    expect(mdx).toContain('기록은 `get add,iter` 순서이고')
    expect(mdx).toContain('`get set,iter` 순서입니다')
  })

  it('3. new Map([1])은 TypeError이고 set이 함수가 아닌 Map 하위 클래스의 new NoSet([])도 TypeError이다', () => {
    expect(probeBoth('', 'new Map([1])')).toBe('TypeError')
    expect(
      probeBoth('class NoSet extends Map {} NoSet.prototype.set = undefined;', 'new NoSet([])'),
    ).toBe('TypeError')
    expect(mdx).toContain('`new Map([1])`을 실행하면 TypeError입니다')
    expect(mdx).toContain(
      '`set`이 함수가 아닌 `Map` 하위 클래스의 `new NoSet([])`도 TypeError입니다',
    )
  })

  it('4. 덮어쓴 then의 반환값이 catch·finally의 결과가 된다', () => {
    const setup =
      'var marker = {}; class U extends Promise { then() { return marker; } } var u = U.resolve(1);'
    expect(probeBoth(setup, 'u.catch(function () {}) === marker')).toBe('true')
    expect(probeBoth(setup, 'u.finally(function () {}) === marker')).toBe('true')
    expect(mdx).toContain(
      '`u.catch(f) === marker`와 `u.finally(f) === marker`를 실행하면 둘 다 true입니다',
    )
  })

  it('5. species를 Promise로 바꾼 클래스의 then 결과는 Promise.prototype을 프로토타입으로 가진다', () => {
    const setup =
      'class PlainThen extends Promise { static get [Symbol.species]() { return Promise; } }'
    expect(
      probeBoth(
        setup,
        'Object.getPrototypeOf(PlainThen.resolve(1).then(function () {})) === Promise.prototype',
      ),
    ).toBe('true')
    expect(mdx).toContain(
      '`Object.getPrototypeOf(PlainThen.resolve(1).then(f)) === Promise.prototype`을 실행하면 true',
    )
  })

  it('6. mp.constructor = Promise 뒤 Promise.resolve(mp) === mp는 true, MyP.resolve(mp) === mp는 false이고 프로토타입은 그대로다', () => {
    const setup = 'class MyP extends Promise {} var mp = MyP.resolve(1); mp.constructor = Promise;'
    expect(probeBoth(setup, 'Promise.resolve(mp) === mp')).toBe('true')
    expect(probeBoth(setup, 'MyP.resolve(mp) === mp')).toBe('false')
    expect(probeBoth(setup, 'Object.getPrototypeOf(mp) === MyP.prototype')).toBe('true')
    expect(mdx).toContain('`mp.constructor = Promise`로 `mp`에 자기 프로퍼티를 두면')
    expect(mdx).toContain(
      '`Promise.resolve(mp) === mp`가 true가 되고 `MyP.resolve(mp) === mp`는 false가 됩니다',
    )
  })

  it('7. constructor가 Promise인 thenable은 프로미스가 아니므로 Promise.resolve(o) === o는 false이고 결과는 프로미스이다', () => {
    const setup = 'var o = { constructor: Promise, then(res) { res(1); } };'
    expect(probeBoth(setup, 'Promise.resolve(o) === o')).toBe('false')
    expect(probeBoth(setup, 'Promise.resolve(o) instanceof Promise')).toBe('true')
    expect(mdx).toContain('`{ constructor: Promise, then(res) { res(1); } }`인 객체 `o`')
    expect(mdx).toContain(
      '`Promise.resolve(o) === o`는 false이고, 결과는 프로미스입니다(`Promise.resolve(o) instanceof Promise`는 true)',
    )
  })

  it('8. MyP.all([])과 MyP.race([])의 결과는 MyP이다', () => {
    const setup = 'class MyP extends Promise {}'
    expect(probeBoth(setup, 'MyP.all([]) instanceof MyP')).toBe('true')
    expect(probeBoth(setup, 'MyP.race([]) instanceof MyP')).toBe('true')
    expect(mdx).toContain(
      '`MyP.all([]) instanceof MyP`와 `MyP.race([]) instanceof MyP`를 실행하면 둘 다 true입니다',
    )
  })

  it('9. new G()와 new G(null) 뒤에도 add getter 횟수는 1 그대로이다', () => {
    const setup =
      "var gets = 0; class G extends Set {} Object.defineProperty(G.prototype, 'add', { get: function () { gets = gets + 1; return Set.prototype.add; } }); new G([1, 2, 3]); new G(); new G(null);"
    expect(probeBoth(setup, 'gets')).toBe('1')
    expect(mdx).toContain('getter가 불린 횟수는 늘지 않고 1 그대로이므로')
  })

  it('10. 빈 이터러블이면 add를 부르지 않는다', () => {
    const setup =
      'var calls = 0; class L extends Set { add(v) { calls = calls + 1; return super.add(v); } } new L([]);'
    expect(probeBoth(setup, 'calls')).toBe('0')
    expect(mdx).toContain('빈 이터러블이면 찾기만 하고 부르지 않습니다')
    expect(mdx).toContain('`new L([])`를 실행하면 0번입니다')
  })

  it('11. 생성 중 add가 기록한 this.count는 NaN,NaN이다', () => {
    const setup =
      'var rec = []; class X extends Set { constructor(items) { super(items); this.count = 0; } add(v) { this.count = this.count + 1; rec.push(String(this.count)); return super.add(v); } } new X([1, 2]);'
    expect(probeBoth(setup, 'rec.join(",")')).toBe('NaN,NaN')
    expect(mdx).toContain('기록이 `NaN,NaN`입니다')
  })

  it('12. species가 생성자가 아니거나 constructor가 객체가 아니면 then은 TypeError이다', () => {
    const setup = 'class B extends Promise { static get [Symbol.species]() { return () => {}; } }'
    expect(probeBoth(setup, 'B.resolve(1).then(function () {})')).toBe('TypeError')
    expect(
      probeBoth('var p = Promise.resolve(1); p.constructor = 1;', 'p.then(function () {})'),
    ).toBe('TypeError')
    expect(mdx).toContain(
      '생성자이면 그 값을 쓰고, 생성자가 아니면 TypeError를 던집니다. `constructor`가 `undefined`도 객체도 아니어도 TypeError입니다.',
    )
    expect(mdx).toContain('`B.resolve(1).then(function () {})`를 실행하면 TypeError이고')
    expect(mdx).toContain('`p.then(function () {})`를 실행해도 TypeError입니다')
  })

  it('13. 생성자 시그니처를 바꾼 Fixed는 resolve와 then에서 TypeError이다', () => {
    const setup =
      'class Fixed extends Promise { constructor(ms) { super(function (res) { res(ms); }); } }'
    expect(probeBoth(setup, 'Fixed.resolve(1)')).toBe('TypeError')
    expect(probeBoth(setup, 'new Fixed(5).then(function () {})')).toBe('TypeError')
    expect(mdx).toContain(
      '`class Fixed extends Promise { constructor(ms) { super(function (res) { res(ms); }); } }`',
    )
    expect(mdx).toContain(
      '`Fixed.resolve(1)`과 `new Fixed(5).then(function () {})`를 실행했을 때 둘 다 TypeError입니다',
    )
  })

  it('14. private 필드는 super() 뒤에 정의되어 add가 super() 안에서 #n을 쓰면 TypeError이다', () => {
    const setup = 'class Pv extends Set { #n = 0; add(v) { this.#n++; return super.add(v); } }'
    expect(probeBoth(setup, 'new Pv([1])')).toBe('TypeError')
    expect(probeBoth(setup, 'new Pv().size')).toBe('0')
    expect(mdx).toContain('private 필드(`#n`)도 `super()`가 돌아온 뒤에 정의됩니다')
    expect(mdx).toContain(
      '`new Pv([1])`은 `add`가 `super()` 안에서 `#n`이 생기기 전에 불려 TypeError',
    )
    expect(mdx).toContain('`new Pv().size`는 0입니다')
  })

  it('15. "덮"은 메서드 재정의에만 쓰고 값 대입에는 쓰지 않는다', () => {
    expect(mdx).toContain(
      '`add`를 같은 이름으로 다시 정의하고(이 페이지에서는 이것을 덮어쓴다고 부릅니다)',
    )
    expect(mdx).toContain(
      '덮어써도 `Set.prototype.add`는 그대로 있고, 프로토타입 체인에서 하위 클래스의 `add`가 먼저 찾아질 뿐입니다.',
    )
    expect(mdx).not.toMatch(/(0으로|0을|값을|count를)[^.\n]{0,10}덮/)
    expect(mdx).not.toMatch(/덮은|덮었/)
  })

  it('보충. Promise와 하위 클래스의 Symbol.species, mp의 constructor와 instanceof', () => {
    const setup = 'class MyP extends Promise {} var mp = MyP.resolve(1);'
    expect(probeBoth(setup, 'Promise[Symbol.species] === Promise')).toBe('true')
    expect(probeBoth(setup, 'MyP[Symbol.species] === MyP')).toBe('true')
    expect(probeBoth(setup, 'mp.constructor === MyP')).toBe('true')
    expect(probeBoth(setup, 'mp instanceof Promise')).toBe('true')
    expect(mdx).toContain(
      '`Promise[Symbol.species] === Promise`와 `MyP[Symbol.species] === MyP`를 실행하면 둘 다 true입니다',
    )
    expect(mdx).toContain('확인용 코드로 `mp instanceof Promise`를 실행하면 true입니다')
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
      'promise-map-set-subclass',
    )
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('선행 개념 label이 각 페이지 title의 콜론 앞부분과 같고 order가 앞선다', () => {
    const all = listConcepts()
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'class-inheritance',
      'array-subclass',
      'set-map',
      'promise',
    ])
    for (const p of concept.prerequisites) {
      const target = all.find((c) => c.slug === p.slug)!
      expect(p.label).toBe(target.title.split(':')[0])
      expect(target.order).toBeLessThan(concept.order)
    }
  })

  it('related에 연관 개념 12개가 있다', () => {
    expect(concept.related).toEqual([
      'class-inheritance',
      'class-basics',
      'array-subclass',
      'symbol',
      'set-map',
      'promise',
      'promise-static-methods',
      'async-await',
      'error-handling',
      'reflect-construct',
      'group-by',
      'set-methods',
    ])
  })

  it('references의 명세 앵커 중 %는 %25로 인코딩되어 있다', () => {
    const urls = concept.references.map((r) => r.url)
    expect(urls).toContain('https://tc39.es/ecma262/#sec-get-map-%25symbol.species%25')
    expect(urls).toContain('https://tc39.es/ecma262/#sec-get-set-%25symbol.species%25')
    for (const r of concept.references) expect(r.label).not.toMatch(/\d+\.\d+/)
  })
})

describe('연결', () => {
  it('본문이 앞 순서 페이지는 보았습니다, 뒤 순서 페이지는 다룹니다로 링크한다', () => {
    expect(mdx).toContain('](/concepts/class-inheritance)에서')
    expect(mdx).toContain(
      '](/concepts/class-inheritance#필드-초기화-순서)의 필드 초기화 순서 절과 그 페이지의 예제 7에서 보았습니다',
    )
    expect(mdx).toContain('[클래스는 함수다](/concepts/class-basics)에서 보았습니다')
    expect(mdx).toContain('](/concepts/array-subclass)에서 보았고')
    expect(mdx).toContain('well-known 심벌은 [심벌](/concepts/symbol)에서 보았습니다')
    expect(mdx).toContain('](/concepts/set-map)에서')
    expect(mdx).toContain(
      '](/concepts/promise)에서 `Promise.resolve(inner) === inner`가 true인 것을 보았는데',
    )
    expect(mdx).toContain('](/concepts/promise)의 `finally` 절에서 보았습니다')
    expect(mdx).toContain('](/concepts/promise-static-methods)에서 보았습니다')
    expect(mdx).toContain('](/concepts/error-handling)에서')
    expect(mdx).toContain('](/concepts/async-await)에서 다룹니다')
  })
})
