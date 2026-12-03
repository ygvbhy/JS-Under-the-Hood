import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { exampleFilesByNumber } from '../../../tests/helpers/result-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as matchAll } from '../match-all/meta'
import { concept as regexpLastindex } from '../regexp-lastindex/meta'
import { concept as stringReplaceSplit } from '../string-replace-split/meta'
import { concept as symbol } from '../symbol/meta'
import { concept } from './meta'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const EXAMPLE_IDS = [
  'reject-regexp',
  'is-regexp',
  'replace-method',
  'other-methods',
  'regexp-own',
  'string-pattern',
  'replaceall-no-g',
]
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// 새 vm 컨텍스트에서 실행하고 console.log 출력을 ' / '로 잇는다(탐침용, 테스트 전역을 건드리지 않는다).
const probe = (code: string) => runExample(code).join(' / ')

// 모델 실행: 오류로 멈추면 그때까지의 출력 뒤에 최상위 코드의 줄 번호로 '(N번 줄에서 X로 멈춤)'을 붙인다.
function runModel(code: string): string {
  const out: string[] = []
  const sandbox = { console: { log: (...args: unknown[]) => out.push(format(...args)) } }
  try {
    runInNewContext(code, sandbox, { timeout: 2000 })
  } catch (e) {
    const err = e as Error
    const frames = [...String(err.stack).matchAll(/<anonymous>:(\d+):\d+/g)]
    out.push(`(${frames.at(-1)![1]}번 줄에서 ${err.name}로 멈춤)`)
  }
  return out.join(' / ')
}

// 모델: String.prototype 메서드 하나를 fnSrc((원래 메서드, 문자열 this, ...인수) => 값)로 바꾼다.
// 접두 코드는 예제 1번 줄과 같은 줄에 붙여 예제의 줄 번호를 바꾸지 않는다.
const wrap = (name: string, fnSrc: string) =>
  `{ const o = String.prototype.${name}; const f = ${fnSrc}; String.prototype.${name} = function (...a) { return f(o, String(this), ...a); }; }`
const withModel = (n: number, ...prefixes: string[]) => runModel(`${prefixes.join(' ')} ${src(n)}`)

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

  it('예제 파일에 비ASCII 글자, eval, Function(, String.prototype, Number.prototype이 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(
        code.split('').every((ch) => ch.charCodeAt(0) < 128),
        e.file,
      ).toBe(true)
      expect(code, e.file).not.toMatch(/\beval\b/)
      expect(code, e.file).not.toMatch(/\bFunction\s*\(/)
      expect(code, e.file).not.toContain('String.prototype')
      expect(code, e.file).not.toContain('Number.prototype')
    }
  })
})

describe("'use strict'; 접두 검사", () => {
  it.each(NUMBERS)('예제 %i: 붙여도 출력이 같고 expectedOutput과 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 퀴즈 -------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  return { block: body, question, choices, answer, example }
})

// IsRegExp 모델(startsWith의 검사). real이 명세 순서이고 나머지는 퀴즈 Q2의 틀린 모델이다.
const HELPERS =
  "const isObj = (a) => a !== null && (typeof a === 'object' || typeof a === 'function'); " +
  "const slot = (a) => { try { RegExp.prototype.exec.call(a, ''); return true; } catch { return false; } };"
const IS_REGEXP = {
  // 명세: 객체가 아니면 false, Symbol.match가 undefined가 아니면 ToBoolean, 아니면 내부 슬롯
  real: '(a) => { if (!isObj(a)) return false; const m = a[Symbol.match]; if (m !== undefined) return !!m; return slot(a); }',
  // Q2 A: 내부 슬롯만 본다
  slotOnly: '(a) => slot(a)',
  // Q2 B: Symbol.match만 본다(undefined면 정규식이 아님)
  matchOnly: '(a) => isObj(a) && !!a[Symbol.match]',
  // Q2 C: GetMethod처럼 undefined나 null이면 슬롯을 본다
  getMethodStyle:
    '(a) => { if (!isObj(a)) return false; const m = a[Symbol.match]; if (m !== undefined && m !== null) return !!m; return slot(a); }',
}
const startsWithModel = (isRegExp: string) =>
  `${HELPERS} ` +
  wrap(
    'startsWith',
    `((isRe) => (o, s, a) => { if (isRe(a)) throw new TypeError('x'); return o.call(s, String(a)); })(${isRegExp})`,
  )

// 같은 방식의 모델로 정답(명세 모델)이 expectedOutput을 재현하는지 먼저 본다.
const CORRECT: Record<number, () => string> = {
  2: () => withModel(2, startsWithModel(IS_REGEXP.real)),
}

// 오답 선택지: 계획 Q1~Q7의 모델을 코드로 정의해 예제 원문을 실행한 결과
const WRONG: Record<number, () => string[]> = {
  1: () => [
    // A: startsWith·includes가 정규식을 패턴으로 검사한다
    withModel(
      1,
      wrap(
        'startsWith',
        "(o, s, a) => (a instanceof RegExp ? new RegExp('^(?:' + a.source + ')').test(s) : o.call(s, a))",
      ),
      wrap('includes', '(o, s, a) => (a instanceof RegExp ? a.test(s) : o.call(s, a))'),
    ),
    // B: indexOf처럼 인수를 ToString으로 바꿔 비교한다
    withModel(
      1,
      wrap('startsWith', '(o, s, a) => o.call(s, String(a))'),
      wrap('includes', '(o, s, a) => o.call(s, String(a))'),
    ),
    // C: indexOf도 정규식을 패턴으로 검사한다(search)
    withModel(
      1,
      wrap('indexOf', '(o, s, a) => (a instanceof RegExp ? s.search(a) : o.call(s, a))'),
    ),
  ],
  2: () => [
    withModel(2, startsWithModel(IS_REGEXP.slotOnly)),
    withModel(2, startsWithModel(IS_REGEXP.matchOnly)),
    withModel(2, startsWithModel(IS_REGEXP.getMethodStyle)),
  ],
  3: () => {
    // 일반 값은 심벌 메서드를 찾지 않고 ToString하는 모델(replace·replaceAll 둘 다)
    const toStringIfNotRegExp = '(o, s, p, r) => o.call(s, p instanceof RegExp ? p : String(p), r)'
    return [
      // A: 정규식만 위임한다
      withModel(3, wrap('replace', toStringIfNotRegExp), wrap('replaceAll', toStringIfNotRegExp)),
      // B: replaceAll은 위임하지 않고 ToString한다
      withModel(3, wrap('replaceAll', toStringIfNotRegExp)),
      // C: 심벌 메서드에 두 번째 인수를 넘기지 않는다
      withModel(
        3,
        ...['replace', 'replaceAll'].map((name) =>
          wrap(
            name,
            "(o, s, p, r) => { const m = p !== null && typeof p === 'object' ? p[Symbol.replace] : undefined; return typeof m === 'function' ? m.call(p, s) : o.call(s, p, r); }",
          ),
        ),
      ),
    ]
  },
  4: () => [
    // A: split이 limit을 넘기지 않는다
    withModel(
      4,
      wrap(
        'split',
        "(o, s, p, l) => { const m = typeof p === 'object' ? p[Symbol.split] : undefined; return typeof m === 'function' ? m.call(p, s) : o.call(s, p, l); }",
      ),
    ),
    // B: split만 위임하고 search·match는 ToString한 문자열을 글자 그대로 찾는다
    withModel(
      4,
      wrap('search', '(o, s, p) => s.indexOf(String(p))'),
      wrap('match', '(o, s, p) => { const t = String(p); return s.indexOf(t) < 0 ? null : [t]; }'),
    ),
    // C: 위임된 결과를 limit 길이로 자른다
    withModel(
      4,
      wrap(
        'split',
        "(o, s, p, l) => { const m = typeof p === 'object' ? p[Symbol.split] : undefined; return typeof m === 'function' ? m.call(p, s, l).slice(0, l) : o.call(s, p, l); }",
      ),
    ),
  ],
  5: () => [
    // A: 정규식이면 자기 프로퍼티를 무시하고 내장 검색(새 정규식은 자기 프로퍼티가 없다)
    withModel(
      5,
      wrap(
        'replace',
        '(o, s, p, r) => (p instanceof RegExp ? o.call(s, new RegExp(p.source, p.flags), r) : o.call(s, p, r))',
      ),
    ),
    // B: undefined로 덮으면 상속한 메서드로 돌아간다
    withModel(
      5,
      wrap(
        'replace',
        '(o, s, p, r) => (p instanceof RegExp && p[Symbol.replace] === undefined ? RegExp.prototype[Symbol.replace].call(p, s, r) : o.call(s, p, r))',
      ),
    ),
    // C: RegExp.prototype에 Symbol.replace가 없고 replace는 자기 프로퍼티 Symbol.replace만 본다
    withModel(
      5,
      'const rr = RegExp.prototype[Symbol.replace]; delete RegExp.prototype[Symbol.replace];',
      wrap(
        'replace',
        "(o, s, p, r) => { if (p instanceof RegExp) { const m = Object.prototype.hasOwnProperty.call(p, Symbol.replace) ? p[Symbol.replace] : undefined; return typeof m === 'function' ? m.call(p, s, r) : rr.call(p, s, r); } return o.call(s, p, r); }",
      ),
    ),
  ],
  6: () => [
    // A: search도 문자열을 글자 그대로 찾는다
    withModel(6, wrap('search', '(o, s, p) => s.indexOf(String(p))')),
    // B: split도 문자열을 정규식 패턴으로 읽는다
    withModel(6, wrap('split', '(o, s, p) => o.call(s, new RegExp(p))')),
    // C: 패턴으로 읽을 수 없으면 글자 그대로 찾는다
    withModel(
      6,
      wrap(
        'search',
        '(o, s, p) => { let re; try { re = new RegExp(p); } catch { return s.indexOf(String(p)); } return o.call(s, re); }',
      ),
    ),
  ],
  7: () => [
    // A: Symbol.match와 무관하게 정규식이면 g를 검사한다
    withModel(
      7,
      wrap(
        'replaceAll',
        "(o, s, p, r) => { if (p instanceof RegExp && !p.global) throw new TypeError('x'); return o.call(s, p, r); }",
      ),
    ),
    // B: IsRegExp가 false이면 정규식을 ToString해 글자 그대로 찾는다
    withModel(
      7,
      wrap(
        'replaceAll',
        '(o, s, p, r) => (p instanceof RegExp && p[Symbol.match] === false ? o.call(s, String(p), r) : o.call(s, p, r))',
      ),
    ),
    // C: replaceAll이므로 g 없는 정규식도 모두 바꾼다
    withModel(
      7,
      wrap(
        'replaceAll',
        "(o, s, p, r) => (p instanceof RegExp && p[Symbol.match] === false ? o.call(s, new RegExp(p.source, 'g'), r) : o.call(s, p, r))",
      ),
    ),
  ],
}

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 7개 있고 예제 번호가 본문 예제와 같다', () => {
    expect(quizzes).toHaveLength(7)
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it('정답 위치(answer)가 mdx와 같다', () => {
    expect(quizzes.map((x) => x.answer)).toEqual([2, 3, 3, 1, 2, 0, 3])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지는 실제 출력이고 선택지에 중복이 없다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    expect(quiz.choices).toHaveLength(4)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 오답 선택지는 모델 계산 값 3개와 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = WRONG[n]()
    expect(fromModels).toHaveLength(3)
    expect(new Set(fromModels)).toEqual(new Set(wrong))
    for (const m of fromModels) expect(m, '모델 출력은 정답과 달라야 한다').not.toBe(answerText(n))
  })

  it('예제 2: IsRegExp를 명세 순서로 쓴 모델은 expectedOutput을 재현한다', () => {
    expect(CORRECT[2]()).toBe(answerText(2))
  })

  it('예제 2의 Q2 A는 3번 줄에서 출력 없이 멈추고 예제 7의 Q7 A는 TypeError 출력 뒤 4번 줄에서 멈춘다', () => {
    expect(WRONG[2]()[0]).toBe('(3번 줄에서 TypeError로 멈춤)')
    expect(WRONG[7]()[0]).toBe('TypeError / (4번 줄에서 TypeError로 멈춤)')
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 탐침: 본문 주장의 실행 근거 ---------------------------------------------------------------------

describe('탐침', () => {
  it('위임된 메서드의 this는 인수 자신이다', () => {
    expect(
      probe(
        `var o = { [Symbol.replace]() { return this === o; } }; console.log('a'.replace(o, 'b'));`,
      ),
    ).toBe('true')
  })

  it('Symbol.replace가 null이면 없는 것으로 보고 ToString 경로로 간다', () => {
    expect(
      probe(
        `console.log('a-b'.replace({ [Symbol.replace]: null, toString() { return '-'; } }, '+'));`,
      ),
    ).toBe('a+b')
  })

  it('Symbol.replace가 함수가 아닌 값(1)이면 TypeError이다', () => {
    expect(
      probe(
        `try { 'a'.replace({ [Symbol.replace]: 1 }, 'b'); } catch (e) { console.log(e.name); }`,
      ),
    ).toBe('TypeError')
  })

  it("'a'.endsWith(/a/)는 TypeError이다", () => {
    expect(probe(`try { 'a'.endsWith(/a/); } catch (e) { console.log(e.name); }`)).toBe('TypeError')
  })

  it('Symbol.match가 0인 정규식은 startsWith를 통과해 ToString한 /a/를 찾는다', () => {
    expect(
      probe(
        `var r = /a/; r[Symbol.match] = 0; console.log('/a/x'.startsWith(r), 'abc'.startsWith(r));`,
      ),
    ).toBe('true false')
  })

  it('Symbol.match를 함수가 아닌 값으로 덮으면 match는 TypeError, undefined·null이면 메서드 없음 경로', () => {
    expect(
      probe(
        `var t = (v) => { var r = /a/; r[Symbol.match] = v; try { var m = 'a/a/'.match(r); return m && m.index; } catch (e) { return e.name; } };` +
          `var f = { [Symbol.match]: true, toString() { return 'a'; } };` +
          `var tf; try { 'abc'.match(f); } catch (e) { tf = e.name; }` +
          `console.log(t(false), t(true), tf, t(undefined), t(null));`,
      ),
    ).toBe('TypeError TypeError TypeError 1 1')
  })

  it("search·match에 문자열을 주면 정규식 패턴으로 읽힌다: 'a.c'.match('.').index === 0", () => {
    expect(probe(`console.log('a.c'.match('.').index === 0, 'a.c'.search('.'));`)).toBe('true 0')
  })

  // 정리표의 행마다 최소 한 개의 탐침. Symbol.xxx 읽기 횟수는 getter로 센다.
  const COUNT = (sym: string, ret: string) =>
    `var n = 0; var o = { get [Symbol.${sym}]() { n++; return ${ret}; }`
  const ROWS: { cells: string[]; probe: string; expected: string }[] = [
    {
      cells: [
        'replace',
        '호출하지 않음',
        'Symbol.replace',
        '인수를 문자열로 바꿔 글자 그대로 찾음',
      ],
      // IsRegExp를 부르면 Symbol.match를 읽는다: 읽기 0회. 메서드가 없으면 점 글자 그대로
      probe:
        `${COUNT('match', 'true')}, [Symbol.replace]() { return 'X'; } };` +
        `console.log('abc'.replace(o, 'z'), n); console.log('a.c'.replace('.', '!'));`,
      expected: 'X 0 / a!c',
    },
    {
      cells: [
        'replaceAll',
        '인수가 객체이면 호출함. true이면 flags 프로퍼티를 읽어 undefined·null이거나 g가 없으면 TypeError',
        'Symbol.replace',
        '인수를 문자열로 바꿔 글자 그대로 찾음',
      ],
      // true + g 없음·undefined·null TypeError, true + g 있음 위임, false면 g 검사 없이 위임, 문자열은 글자 그대로
      probe:
        `var t = (m, f) => { try { return 'a'.replaceAll({ [Symbol.match]: m, flags: f, [Symbol.replace]() { return 'X'; } }, 'b'); } catch (e) { return e.name; } };` +
        `console.log(t(true, ''), t(true, undefined), t(true, null), t(true, 'g'), t(false, ''), 'a.c.'.replaceAll('.', '!'));`,
      expected: 'TypeError TypeError TypeError X X a!c!',
    },
    {
      cells: [
        'split',
        '호출하지 않음',
        'Symbol.split',
        '인수를 문자열로 바꿔 글자 그대로 구분자로 씀',
      ],
      probe:
        `${COUNT('match', 'true')}, [Symbol.split]() { return 'S'; } };` +
        `console.log('a-b'.split(o), n); console.log(JSON.stringify('a.c'.split('.')));`,
      expected: 'S 0 / ["a","c"]',
    },
    {
      cells: [
        'search',
        '호출하지 않음',
        'Symbol.search',
        '인수를 문자열로 바꾼 값을 패턴으로(undefined이면 빈 패턴으로) 정규식을 만들어 그 정규식의 Symbol.search를 부름',
      ],
      // 읽기 0회, 문자열 인수는 RegExpCreate로 만든 정규식의 Symbol.search로 넘어간다, 잘못된 패턴은 SyntaxError
      probe:
        `${COUNT('match', 'true')}, [Symbol.search]() { return 9; } };` +
        `console.log('abc'.search(o), n);` +
        `var u = /b/; u[Symbol.search] = undefined; console.log('abc'.search(u), 'a/b/c'.search(u), 'xundefined'.search(undefined));` +
        `var seen; RegExp.prototype[Symbol.search] = function (s) { seen = this; return 7; };` +
        `console.log('a.c'.search('.'), seen instanceof RegExp, seen.source);` +
        `try { 'a+b'.search('+'); } catch (e) { console.log(e.name); }`,
      expected: '9 0 / -1 1 0 / 7 true . / SyntaxError',
    },
    {
      cells: [
        'match',
        '호출하지 않음',
        'Symbol.match',
        '인수를 문자열로 바꾼 값을 패턴으로(undefined이면 빈 패턴으로) 정규식을 만들어 그 정규식의 Symbol.match를 부름',
      ],
      // match는 Symbol.match를 GetMethod로 한 번 읽는다: IsRegExp까지 불렀다면 2회
      probe:
        `${COUNT('match', "function () { return 'M'; }")} };` +
        `console.log('abc'.match(o), n);` +
        `var u = /b/; u[Symbol.match] = undefined; var m = 'a/b/c'.match(u); console.log('abc'.match(u), m.index, JSON.stringify('abc'.match()));` +
        `var seen; RegExp.prototype[Symbol.match] = function (s) { seen = this; return 7; };` +
        `console.log('a.c'.match('.'), seen instanceof RegExp, seen.source);` +
        `try { 'a+b'.match('+'); } catch (e) { console.log(e.name); }`,
      expected: 'M 1 / null 1 [""] / 7 true . / SyntaxError',
    },
    {
      cells: [
        'startsWith, endsWith, includes',
        '호출함. true이면 TypeError',
        '찾지 않음',
        '인수를 문자열로 바꿔 글자 그대로 씀',
      ],
      // Symbol.match가 true이면 셋 다 TypeError, 아니면 ToString. replace·split·search 심벌은 읽지 않는다
      probe:
        `var n = 0; var hit = { get [Symbol.replace]() { n++; }, get [Symbol.split]() { n++; }, get [Symbol.search]() { n++; } };` +
        `var t = (name, a) => { try { return 'ab'[name](a); } catch (e) { return e.name; } };` +
        `var bad = { [Symbol.match]: true, toString() { return 'a'; } };` +
        `console.log(t('startsWith', bad), t('endsWith', bad), t('includes', bad));` +
        `var ok = Object.create(hit, { toString: { value() { return 'b'; } } });` +
        `console.log(t('startsWith', { toString() { return 'a'; } }), t('endsWith', ok), t('includes', ok), n);`,
      expected: 'TypeError TypeError TypeError / true true true 0',
    },
    {
      cells: ['indexOf', '호출하지 않음', '찾지 않음', '인수를 문자열로 바꿔 글자 그대로 찾음'],
      // Symbol.match 읽기 0회, 정규식은 '/a/'로, Symbol.match가 true인 객체도 TypeError 없이 ToString
      probe:
        `${COUNT('match', 'true')}, toString() { return 'a'; } };` +
        `console.log('x/a/'.indexOf(/a/), 'abc'.indexOf(o), n);`,
      expected: '1 0 0',
    },
  ]

  it('정리표 행이 7개이고 머리 아래 칸이 계획의 문구와 같다', () => {
    const rows = tableBody(mdx, [
      '메서드',
      '정규식 검사(IsRegExp)',
      '찾는 심벌 메서드',
      '메서드가 없을 때',
    ])
    expect(rows).toEqual(ROWS.map((r) => r.cells))
  })

  it.each(ROWS.map((r) => [r.cells[0], r] as const))(
    '정리표 %s 행의 주장은 실행 결과와 같다',
    (_, r) => {
      expect(probe(r.probe)).toBe(r.expected)
    },
  )
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  const rows = tableBody(mdx, ['예제', '결과'])

  it('행이 7개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(7)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })

  it('첫 칸이 예제 절의 ### 예제 N 제목과 같다', () => {
    const examples = mdx.slice(mdx.indexOf('\n## 예제\n'), mdx.indexOf('\n## 결과와 이유\n'))
    const titles = [...examples.matchAll(/^### (예제 \d+: .*)$/gm)].map((m) => m[1])
    expect(titles).toHaveLength(7)
    expect(rows.map((r) => r[0])).toEqual(titles)
  })

  it('region 래퍼의 aria-label이 표 2개에 있다', () => {
    expect(mdx.match(/role="region"/g)).toHaveLength(2)
    for (const label of ['메서드별 규칙 정리표', '예제 결과 표']) {
      expect(mdx).toMatch(
        new RegExp(
          `role="region"\\s+aria-label="${label}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })
})

// --- 메타와 본문 조건 ----------------------------------------------------------------------------

describe('메타', () => {
  it('summary는 160자 이하이고 summary·tags·title에 "객체"가 없다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('simplifications에 단계 번호 문장과 ES2026·V8 판 차이 문장이 있다', () => {
    expect(concept.simplifications.some((s) => s.includes('단계 번호'))).toBe(true)
    expect(concept.simplifications.some((s) => s.includes('ES2026') && s.includes('V8'))).toBe(true)
  })

  it('related와 prerequisites slug가 레지스트리에 있다', () => {
    const slugs = new Set(listConcepts().map((c) => c.slug))
    for (const slug of concept.related) expect(slugs.has(slug), slug).toBe(true)
    for (const p of concept.prerequisites) expect(slugs.has(p.slug), p.slug).toBe(true)
  })
})

describe('본문 조건', () => {
  it('도입 첫 문단에 _와 *가 없다', () => {
    const first = mdx.split(/\n\s*\n/)[0]
    expect(first.length).toBeGreaterThan(0)
    expect(first).not.toMatch(/[_*]/)
  })

  it('동작 원리의 h3 제목 순서가 계획과 같다', () => {
    const principle = mdx.slice(mdx.indexOf('## 동작 원리'), mdx.indexOf('\n## 예제\n'))
    expect([...principle.matchAll(/^### (.*)$/gm)].map((m) => m[1])).toEqual([
      '정규식을 거부하는 메서드',
      'IsRegExp는 Symbol.match를 먼저 본다',
      '심벌 메서드에 일을 넘기는 메서드',
      '정규식도 같은 경로를 지난다',
      '메서드가 없을 때: 글자 그대로와 정규식으로 만들기',
      'replaceAll은 두 규칙을 함께 쓴다',
      '메서드별 규칙 정리하기',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('Note 번호와 명세 단계 번호 표기가 없고 "명세 단계상" 문구가 있다', () => {
    expect(mdx).not.toMatch(/Note\s*\d/)
    expect(mdx).not.toMatch(/단계\s*\d/)
    expect(mdx).toContain('명세 단계상')
  })
})

// --- 연결 --------------------------------------------------------------------------------------------

describe('연결', () => {
  const PHRASE = '문자열 메서드의 심벌 위임'
  const LINK = '/concepts/string-symbol-delegation'
  const norm = (s: string) => s.replace(/\s+/g, ' ')
  const srsMdx = norm(readFileSync(join(dir, '..', 'string-replace-split', 'content.mdx'), 'utf8'))

  it.each([
    ['string-replace-split', stringReplaceSplit],
    ['regexp-lastindex', regexpLastindex],
    ['match-all', matchAll],
    ['symbol', symbol],
  ])('%s: related에 slug가 있다', (_, meta) => {
    expect(meta.related).toContain('string-symbol-delegation')
  })

  it('string-replace-split meta: 세 문장이 심벌 위임 개념을 가리킨다', () => {
    const s = stringReplaceSplit.simplifications
    expect(
      s.some(
        (t) =>
          t.includes('Symbol.replace·Symbol.split 메서드가 없으면 문자열로 바뀐 뒤') &&
          t.includes(`${PHRASE} 개념에서 다룹니다`),
      ),
    ).toBe(true)
    expect(
      s.some(
        (t) =>
          t.includes('IsRegExp가 먼저 Symbol.match를 확인한다는 점은') &&
          t.includes(`${PHRASE} 개념에서 다룹니다`),
      ),
    ).toBe(true)
    expect(
      s.some(
        (t) =>
          t.includes('search와 match는 다루지 않으며') &&
          t.includes(`문자열 인수를 정규식으로 만드는 방식은 ${PHRASE} 개념에서 다룹니다`),
      ),
    ).toBe(true)
  })

  it('string-replace-split 본문: 11행 문장과 Callout 두 곳에 링크가 있고 별도 개념 문구가 남지 않는다', () => {
    expect(srsMdx).toContain(
      `(\`Symbol.replace\`, \`Symbol.split\`)은 [${PHRASE}](${LINK})에서 다룹니다.`,
    )
    expect(srsMdx).toContain(`(그리고 [${PHRASE}](${LINK})에서 다루는 \`match\`, \`search\`)`)
    expect(srsMdx).not.toContain('별도 개념이라 이 페이지에서 다루지 않습니다')
    expect(srsMdx).not.toContain('이 페이지에서 다루지 않는 `match`, `search`')
  })

  it('string-replace-split meta: Symbol.replace 관련 문장에 "별도 개념이라 다루지 않습니다"가 남지 않는다', () => {
    for (const t of stringReplaceSplit.simplifications) {
      if (t.includes('Symbol.replace')) expect(t).not.toContain('별도 개념이라 다루지 않습니다')
    }
  })

  it('regexp-lastindex·match-all·symbol meta 문장이 심벌 위임 개념을 가리킨다', () => {
    expect(
      regexpLastindex.simplifications.some((t) =>
        t.includes(
          `replace·split·search와 match가 심벌 메서드를 거쳐 정규 표현식 쪽 검색을 부르는 방식은 ${PHRASE} 개념에서 다룹니다`,
        ),
      ),
    ).toBe(true)
    expect(
      matchAll.simplifications.some((t) =>
        t.includes(`match와 search가 심벌 메서드에 일을 넘기는 방식은 ${PHRASE} 개념에서 다룹니다`),
      ),
    ).toBe(true)
    expect(
      symbol.simplifications.some((t) =>
        t.includes(
          `Symbol.match·Symbol.replace·Symbol.split·Symbol.search는 ${PHRASE} 개념에서 다루고`,
        ),
      ),
    ).toBe(true)
  })
})
