import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as classlistStyle } from '../classlist-style/meta'
import { concept as domManipulation } from '../dom-manipulation/meta'
import { concept as errorObjects } from '../error-objects/meta'
import { concept as liveHtmlCollection } from '../live-html-collection/meta'
import { concept as structuredClone } from '../structured-clone/meta'
import { concept as typeChecking } from '../type-checking/meta'
import { concept } from './meta'

// 이 테스트는 Chromium에서 오답 모델(모델대로 고친 예제 원문)을 실제로 실행한다. 어떤 모델이 어느 출력 줄을
// 배제하는지가 이 페이지의 핵심이고, DOMException을 던지는 DOM 메서드와 Error.isError는 Node에 없는 호스트 동작이다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]

// --- 메타 --------------------------------------------------------------------------------------------

describe('메타 조건', () => {
  it('slug·order·category·reviewedAt', () => {
    expect(concept.slug).toBe('dom-exception')
    expect(concept.order).toBe(473)
    expect(concept.category).toBe('browser')
    expect(concept.reviewedAt).toBe('2026-12-04')
  })

  it('title·summary·tags에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('goals에 백틱이 없다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
  })

  it('summary는 160자 이하다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('예제는 모두 browser 런타임이고 id·file 7개가 순서대로 있다', () => {
    expect(concept.examples.every((e) => e.runtime === 'browser')).toBe(true)
    expect(concept.examples.map((e) => [e.id, e.file])).toEqual([
      ['same-name', 'same-name.js'],
      ['prototype-chain', 'prototype-chain.js'],
      ['name-getter', 'name-getter.js'],
      ['constructor-code', 'constructor-code.js'],
      ['api-errors', 'api-errors.js'],
      ['is-error', 'is-error.js'],
      ['subclass-name', 'subclass-name.js'],
    ])
  })
})

// --- 예제 파일 ---------------------------------------------------------------------------------------

describe('예제 파일', () => {
  const sources = concept.examples.map((e) => [e.file, readExample(e.file)] as const)

  // message는 구현이 정하는 문장이라 출력에 쓰지 않는다.
  it.each(sources)('%s: .message를 쓰지 않는다', (_file, source) => {
    expect(source).not.toContain('.message')
  })

  // 클래스는 이 페이지보다 앞 순서 개념이다. 클래스 본문의 strict mode를 보이는 예제 7만 클래스를 쓴다.
  it.each(sources)(
    '%s: 화살표 함수가 없고, 클래스는 예제 7(subclass-name.js)에만 있다(장 순서)',
    (file, source) => {
      expect(source).not.toContain('=>')
      if (file !== 'subclass-name.js') expect(source).not.toContain('class ')
    },
  )
})

// --- 퀴즈 --------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  return { choices, answer, example }
})
const quizOf = (n: number) => quizzes.find((q) => q.example === n)!

describe('퀴즈 정답', () => {
  it('퀴즈가 예제 1~7 순서로 7개 있다', () => {
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지가 expectedOutput을 " / "로 이은 문자열이다', (n) => {
    const quiz = quizOf(n)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
  })

  it('정답 위치(answer)가 예제마다 모두 같지는 않다', () => {
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(1)
  })
})

// --- 오답 모델(Chromium) -----------------------------------------------------------------------------

type Id = 'A' | 'B' | 'C'
type Sub = { from: string; to: string; count: number }
type ModelDef = { id: Id; subs: Sub[]; helper?: string }
type Model = ModelDef & { output: string }

const countOf = (text: string, part: string) => text.split(part).length - 1

// 문자열 치환: 치환마다 실제 횟수가 count와 같아야 한다. 전부 바꾼다.
function applySubs(source: string, subs: Sub[]): string {
  let result = source
  for (const sub of subs) {
    expect(countOf(result, sub.from), `${sub.from} → ${sub.to}`).toBe(sub.count)
    result = result.split(sub.from).join(sub.to)
  }
  return result
}

// js 예제를 감싼다. 첫 줄 앞에 도우미와 `try { `를, 마지막 줄 끝에 catch를 붙여 줄 번호를 원문과 같게 둔다.
// STOP 줄은 e.stack의 `example.js:줄:열` 프레임 중 도우미 영역(1번 줄이고 열 ≤ 도우미 길이 + 7)이 아닌 첫 프레임이다.
function wrap(source: string, helper = ''): string {
  const lines = source.replace(/\n$/, '').split('\n')
  lines[0] = `${helper} try { ${lines[0]}`
  const helperEnd = helper.length + 7
  lines[lines.length - 1] +=
    ` } catch (__e) { var __re = /example\\.js:(\\d+):(\\d+)/g, __m, __l = '?';` +
    ` while ((__m = __re.exec(String(__e.stack)))) {` +
    ` if (!(__m[1] === '1' && +__m[2] <= ${helperEnd})) { __l = __m[1]; break; } }` +
    ` console.log('STOP ' + __l + ' ' + __e.name); }`
  return `${lines.join('\n')}\n`
}

function toOutputText(lines: string[]): string[] {
  return lines.map((line) => {
    const m = line.match(/^STOP (\S+) (\w+)$/)
    return m ? `(${m[1]}번 줄에서 ${m[2]}로 멈춤)` : line
  })
}

// 도우미(계획 2절의 모델 정의를 그대로 옮김)
const NAMES = [
  'IndexSizeError',
  'HierarchyRequestError',
  'WrongDocumentError',
  'InvalidCharacterError',
  'NoModificationAllowedError',
  'NotFoundError',
  'NotSupportedError',
  'InUseAttributeError',
  'InvalidStateError',
  'SyntaxError',
  'InvalidModificationError',
  'NamespaceError',
  'InvalidAccessError',
  'TypeMismatchError',
  'SecurityError',
  'NetworkError',
  'AbortError',
  'URLMismatchError',
  'QuotaExceededError',
  'TimeoutError',
  'InvalidNodeTypeError',
  'DataCloneError',
  'EncodingError',
  'NotReadableError',
  'UnknownError',
  'ConstraintError',
  'DataError',
  'TransactionInactiveError',
  'ReadOnlyError',
  'VersionError',
  'OperationError',
  'NotAllowedError',
  'OptOutError',
]
const QS = 'var __q = Document.prototype.querySelector;'
const REPLACE_CTOR = (body: string) =>
  `var __D = DOMException; DOMException = function (m, n) { ${body} }; DOMException.prototype = __D.prototype; DOMException.SYNTAX_ERR = __D.SYNTAX_ERR;`
const IS_ERROR_SUBS: Sub[] = [{ from: 'Error.isError(', to: '__isErr(', count: 4 }]

const MODELS: Record<number, ModelDef[]> = {
  1: [
    {
      id: 'A',
      subs: ['a', 'b'].flatMap((v) =>
        ['SyntaxError', 'DOMException', 'Error'].map((c) => ({
          from: `${v} instanceof ${c}`,
          to: `${v}.name === ${c}.name`,
          count: 1,
        })),
      ),
    },
    {
      id: 'B',
      subs: [
        {
          from: 'a instanceof SyntaxError',
          to: '(a instanceof SyntaxError || a instanceof DOMException)',
          count: 1,
        },
      ],
    },
    {
      id: 'C',
      subs: [
        {
          from: 'a instanceof Error',
          to: '(a instanceof Error && !(a instanceof DOMException))',
          count: 1,
        },
      ],
    },
  ],
  2: [
    { id: 'A', subs: [], helper: 'Object.setPrototypeOf(DOMException, Error);' },
    {
      id: 'B',
      subs: [],
      helper: 'Object.setPrototypeOf(DOMException.prototype, Object.prototype);',
    },
    {
      id: 'C',
      subs: [
        {
          from: 'Object.prototype.toString.call(e)',
          to: "'[object ' + e.name + ']'",
          count: 1,
        },
      ],
    },
  ],
  3: [
    {
      id: 'A',
      subs: [],
      helper: `${QS} document.querySelector = function (s) { try { return __q.call(this, s); } catch (x) { Object.defineProperty(x, 'name', { value: x.name, writable: true, enumerable: false, configurable: true }); throw x; } };`,
    },
    {
      id: 'B',
      subs: [],
      helper:
        "var __d = Object.getOwnPropertyDescriptor(DOMException.prototype, 'name'); var __w = new WeakMap(); Object.defineProperty(DOMException.prototype, 'name', { get: function () { return __w.has(this) ? __w.get(this) : __d.get.call(this); }, set: function (v) { __w.set(this, v); }, enumerable: true, configurable: true });",
    },
    {
      id: 'C',
      subs: [
        {
          from: "e.name = 'TypeError';",
          to: "(function () { 'use strict'; e.name = 'TypeError'; })();",
          count: 1,
        },
      ],
    },
  ],
  4: [
    {
      id: 'A',
      subs: [],
      helper: `var __N = ${JSON.stringify(NAMES)}; ${REPLACE_CTOR("if (__N.indexOf(n === undefined ? 'Error' : n) < 0) throw new TypeError('bad name'); return new __D(m, n);")}`,
    },
    {
      id: 'B',
      subs: [],
      helper: REPLACE_CTOR("return new __D(m, n === undefined ? 'DOMException' : n);"),
    },
    {
      id: 'C',
      subs: [
        {
          from: 'a instanceof SyntaxError',
          to: "(a instanceof SyntaxError || a.name === 'SyntaxError')",
          count: 1,
        },
      ],
    },
  ],
  5: [
    {
      id: 'A',
      subs: [],
      helper: `${QS} document.querySelector = function (s) { if (arguments.length === 0) throw new DOMException('', 'TypeError'); return __q.call(this, s); };`,
    },
    {
      id: 'B',
      subs: [],
      helper: `${QS} document.querySelector = function (s) { if (arguments.length === 0) throw new DOMException('', 'SyntaxError'); return __q.call(this, s); };`,
    },
    {
      id: 'C',
      subs: [],
      helper: `${QS} document.querySelector = function (s) { return __q.call(this, arguments.length ? s : 'undefined'); };`,
    },
  ],
  6: [
    {
      id: 'A',
      subs: IS_ERROR_SUBS,
      helper: 'function __isErr(v) { return v instanceof Error; }',
    },
    {
      id: 'B',
      subs: IS_ERROR_SUBS,
      helper:
        "function __isErr(v) { return typeof v === 'object' && v !== null && 'name' in v && 'message' in v; }",
    },
    {
      id: 'C',
      subs: [],
      helper:
        'var __ie = Error.isError; Error.isError = function (v) { return !(v instanceof DOMException) && __ie(v); };',
    },
  ],
  7: [
    {
      id: 'A',
      subs: [
        { from: "this.name = 'MyError';", to: "Reflect.set(this, 'name', 'MyError');", count: 1 },
      ],
    },
    {
      id: 'B',
      subs: [
        {
          from: "Object.defineProperty(e, 'name', { value: 'X' });",
          to: "Object.defineProperty(Object.preventExtensions(e), 'name', { value: 'X' });",
          count: 1,
        },
      ],
    },
    {
      id: 'C',
      subs: [{ from: 'e.code', to: "new DOMException('', e.name).code", count: 1 }],
    },
  ],
}

// 모델별로 계획 때 예상한 출력(퀴즈 오답 선택지의 값). 실행 결과가 이것과 달라지면 테스트를 약하게 하지 말고 근거를 다시 본다.
const MODEL_OUTPUT: Record<number, Record<Id, string>> = {
  1: {
    A: 'SyntaxError SyntaxError / true true / false false / false false',
    B: 'SyntaxError SyntaxError / true true / true false / true true',
    C: 'SyntaxError SyntaxError / false true / true false / false true',
  },
  2: {
    A: 'true / true / true true / [object DOMException] true',
    B: 'true / false / false true / [object DOMException] false',
    C: 'true / true / false true / [object SyntaxError] true',
  },
  3: {
    A: 'true function undefined / TypeError / TypeError true',
    B: 'false function function / TypeError / TypeError true',
    C: 'false function undefined / (9번 줄에서 TypeError로 멈춤)',
  },
  4: {
    A: '(2번 줄에서 TypeError로 멈춤)',
    B: 'SyntaxError 12 true / DOMException 0 / NotAllowedError 0 NoSuchName 0 / false true SyntaxError: m',
    C: 'SyntaxError 12 true / Error 0 / NotAllowedError 0 NoSuchName 0 / true true SyntaxError: m',
  },
  5: {
    A: 'SyntaxError 12 true / InvalidCharacterError 5 true / HierarchyRequestError 3 true / TypeError 0 true / SyntaxError 12 true SyntaxError 12 true / SyntaxError true false',
    B: 'SyntaxError 12 true / InvalidCharacterError 5 true / HierarchyRequestError 3 true / SyntaxError 12 true / SyntaxError 12 true SyntaxError 12 true / SyntaxError true false',
    C: 'SyntaxError 12 true / InvalidCharacterError 5 true / HierarchyRequestError 3 true / undefined / SyntaxError 12 true SyntaxError 12 true / SyntaxError true false',
  },
  6: {
    A: 'true true / true true / true false',
    B: 'true true / true true / true true',
    C: 'false true / false true / true false',
  },
  7: {
    A: 'X X: m 12 / no error / OkError 0 true OkError: m',
    B: '(2번 줄에서 TypeError로 멈춤)',
    C: 'X X: m 0 / TypeError / OkError 0 true OkError: m',
  },
}

// 결과와 이유의 줄별 배제: 예제별, 출력 줄별로 정답과 같은 출력을 내는 모델(배제하지 못하는 모델).
const SAME_AS_ANSWER: Record<number, string[][]> = {
  1: [['A', 'B', 'C'], ['C'], ['B', 'C'], ['B']],
  2: [['A', 'B', 'C'], ['A', 'C'], ['B', 'C'], ['A']],
  3: [['C'], [], ['A', 'B']],
  4: [['B', 'C'], ['C'], ['B', 'C'], ['B']],
  5: [['A', 'B', 'C'], ['A', 'B', 'C'], ['A', 'B', 'C'], [], ['A', 'B', 'C'], ['A', 'B', 'C']],
  6: [['A', 'B'], ['C'], ['A', 'C']],
  7: [['A'], ['C'], ['A', 'C']],
}

describe('오답 모델 실행(Chromium)', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  const run = async (source: string) =>
    toOutputText(
      await runBrowserExample(browser, { kind: 'js', source, resources: [], settleMs: 0 }),
    )

  // 모든 모델과 감싼 원문을 한 번에 병렬 실행하고 결과를 공유한다.
  let cache: Promise<{
    wrapped: Record<number, string[]>
    strict: Record<number, string[]>
    models: Record<number, Model[]>
  }> | null = null
  const runAll = () => {
    cache ??= (async () => {
      const wrapped: Record<number, string[]> = {}
      const strict: Record<number, string[]> = {}
      const models: Record<number, Model[]> = {}
      await Promise.all(
        NUMBERS.map(async (n) => {
          const base = src(n)
          // 지시어는 1번 줄 맨 앞(도우미와 try 앞)에 둬야 지시어로 읽힌다.
          const [plain, strictOut, ...results] = await Promise.all([
            run(wrap(base)),
            run(`'use strict'; ${wrap(base)}`),
            ...MODELS[n].map((m) => run(wrap(applySubs(base, m.subs), m.helper))),
          ])
          wrapped[n] = plain
          strict[n] = strictOut
          models[n] = MODELS[n].map((m, i) => ({ ...m, output: results[i].join(' / ') }))
        }),
      )
      return { wrapped, strict, models }
    })()
    return cache
  }

  it.each(NUMBERS)(
    '예제 %i: 치환 없는 감싼 원문의 출력이 expectedOutput과 같다',
    async (n) => {
      const { wrapped } = await runAll()
      expect(wrapped[n]).toEqual(expectedOf(n))
    },
    30_000,
  )

  it.each(NUMBERS)(
    '예제 %i: 각 모델의 출력이 예상한 값이다',
    async (n) => {
      const { models } = await runAll()
      const actual = Object.fromEntries(models[n].map((m) => [m.id, m.output]))
      expect(actual).toEqual(MODEL_OUTPUT[n])
    },
    30_000,
  )

  it.each(NUMBERS)(
    '예제 %i: 퀴즈 선택지 집합이 정답 + 모델 출력과 같다(중복 없음)',
    async (n) => {
      const { models } = await runAll()
      const expected = [answerText(n), ...models[n].map((m) => m.output)]
      expect(new Set(expected).size).toBe(expected.length)
      expect([...quizOf(n).choices].sort()).toEqual([...expected].sort())
    },
    30_000,
  )

  it.each(NUMBERS)(
    '예제 %i: 출력 줄별로 정답과 같은 출력을 내는 모델이 결과와 이유의 배제 목록과 같다',
    async (n) => {
      const { models } = await runAll()
      const actual = expectedOf(n).map((line, i) =>
        models[n]
          .filter((m) => m.output.split(' / ')[i] === line)
          .map((m) => m.id)
          .sort(),
      )
      expect(actual).toEqual(SAME_AS_ANSWER[n])
    },
    30_000,
  )

  // 예제 3만 sloppy mode에 기대므로 strict mode에서는 모델 3C(strict 대입)와 같은 출력이 된다.
  it.each(NUMBERS)(
    '예제 %i: strict mode로 실행하면 예제 3만 달라지고 모델 3C와 같다',
    async (n) => {
      const { strict } = await runAll()
      expect(strict[n].join(' / ')).toBe(n === 3 ? MODEL_OUTPUT[3].C : answerText(n))
    },
    30_000,
  )
})

// --- 연결 --------------------------------------------------------------------------------------------

const readConceptFile = (slug: string, file: string) =>
  readFileSync(join(dir, '..', slug, file), 'utf8')

describe('연결', () => {
  const pages = [
    { c: errorObjects, meta: 'DOMException과 Error.isError는 DOMException 개념에서 다룹니다.' },
    {
      c: structuredClone,
      meta: 'DOMException 자체(이름·코드·WebIDL 정의)는 DOMException 개념에서 다룹니다.',
    },
    { c: classlistStyle, meta: 'DOMException 자체는 DOMException 개념에서 다룹니다.' },
    { c: domManipulation, meta: 'DOMException 자체는 DOMException 개념에서, 오류 처리는' },
    {
      c: liveHtmlCollection,
      meta: '잘못된 선택자가 던지는 SyntaxError DOMException은 DOMException 개념에서 다룹니다.',
    },
    { c: typeChecking, meta: 'Error.isError는 DOMException 개념에서 다룹니다.' },
  ]

  it.each(pages.map((p) => [p.c.slug, p] as const))(
    '%s: simplifications가 DOMException 개념으로 가리키고 related에 dom-exception이 있다',
    (_slug, p) => {
      expect(p.c.simplifications.some((s) => s.includes(p.meta))).toBe(true)
      expect(p.c.related).toContain('dom-exception')
    },
  )

  it.each([
    [
      'error-objects',
      '`DOMException`과 `Error.isError`는 [DOMException](/concepts/dom-exception)에서 다룹니다.',
    ],
    [
      'classlist-style',
      "`e.name`만 `'SyntaxError'`입니다([DOMException](/concepts/dom-exception)).",
    ],
    ['type-checking', '`Error.isError`는 [DOMException](/concepts/dom-exception)에서 다룹니다.'],
  ])('%s 본문에 DOMException 개념 링크 문장이 있다', (slug, sentence) => {
    expect(readConceptFile(slug, 'content.mdx')).toContain(sentence)
  })
})
