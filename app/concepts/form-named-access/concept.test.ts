import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as htmlAttributeDomProperty } from '../html-attribute-dom-property/meta'
import { concept as liveHtmlCollection } from '../live-html-collection/meta'
import { concept as eventHandlerScope } from '../event-handler-scope/meta'
import { concept } from './meta'

// 이 테스트는 Chromium에서 오답 모델(모델대로 고친 예제 원문)을 실제로 실행한다. 어떤 모델이 어느 출력 줄을
// 배제하는지가 이 페이지의 핵심이고, 이름 있는 프로퍼티와 [LegacyOverrideBuiltIns]는 Node에 없는 호스트 동작이다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

// --- 메타 --------------------------------------------------------------------------------------------

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect(concept.slug).toBe('form-named-access')
    expect(concept.order).toBe(372)
    expect(concept.category).toBe('browser')
  })

  it('title·summary·tags에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('goals에 백틱이 없고 summary는 160자 이하다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('예제는 모두 browser 런타임이고 id·file 6개가 순서대로 있다', () => {
    expect(concept.examples.every((e) => e.runtime === 'browser')).toBe(true)
    expect(concept.examples.map((e) => [e.id, e.file])).toEqual([
      ['shadow-attributes', 'shadow-attributes.html'],
      ['own-property', 'own-property.html'],
      ['elements-radio', 'elements-radio.html'],
      ['past-names', 'past-names.html'],
      ['read-write', 'read-write.html'],
      ['method-shadow', 'method-shadow.html'],
    ])
  })
})

// --- 예제 파일 ---------------------------------------------------------------------------------------

describe('예제 파일', () => {
  const sources = concept.examples.map((e) => [e.file, readExample(e.file)] as const)

  it.each(sources)('%s: try·catch·addEventListener가 없다(장 순서)', (_file, source) => {
    expect(source).not.toMatch(/\btry\b/)
    expect(source).not.toMatch(/\bcatch\b/)
    expect(source).not.toContain('addEventListener')
  })

  it.each(sources)('%s: <script>와 </script>가 각각 한 줄씩이다', (_file, source) => {
    const lines = source.split('\n')
    expect(lines.filter((l) => l === '<script>')).toHaveLength(1)
    expect(lines.filter((l) => l === '</script>')).toHaveLength(1)
  })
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
  it('퀴즈가 예제 1~6 순서로 6개 있다', () => {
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
type ModelDef = { id: Id; subs: Sub[]; pre?: string }
type Model = ModelDef & { output: string }

const countOf = (text: string, part: string) => text.split(part).length - 1

// 줄 단위 치환: 치환마다 실제 횟수가 count와 같아야 한다. lines는 <script>와 </script> 사이 줄만 넘긴다.
function applySubs(lines: string[], subs: Sub[]): string[] {
  const result = [...lines]
  for (const sub of subs) {
    let total = 0
    result.forEach((line, i) => {
      total += countOf(line, sub.from)
      result[i] = line.split(sub.from).join(sub.to)
    })
    expect(total, `${sub.from} → ${sub.to}`).toBe(sub.count)
  }
  return result
}

// html 예제를 감싼다. <script> 줄 끝에 도우미와 `try {`를, </script> 바로 앞 줄 끝에 catch를 붙여 줄 번호를 원문과
// 같게 둔다. STOP 줄은 e.stack의 프레임 중 <script> 줄(도우미가 던진 곳)이 아닌 첫 줄이다.
function wrap(source: string, subs: Sub[] = [], pre = ''): string {
  const lines = source.split('\n')
  const open = lines.indexOf('<script>')
  const close = lines.indexOf('</script>')
  const body = applySubs(lines.slice(open + 1, close), subs)
  const catchPart =
    ` } catch (e) { console.log('STOP ' + (e.stack.match(/example\\.test\\/:(\\d+):\\d+/g) || [])` +
    `.map(function (s) { return s.split(':')[1]; })` +
    `.filter(function (n) { return n !== '${open + 1}'; })[0] + ' ' + e.name); }`
  body[body.length - 1] += catchPart
  return [...lines.slice(0, open), `<script>${pre}try {`, ...body, ...lines.slice(close)].join('\n')
}

function toOutputText(lines: string[]): string[] {
  return lines.map((line) => {
    const m = line.match(/^STOP (\S+) (\w+)$/)
    return m ? `(${m[1]}번 줄에서 ${m[2]}로 멈춤)` : line
  })
}

// 도우미(실행 스크립트 run-models2.mjs의 코드를 그대로 옮김)
const SET =
  "function __set(o,k,v,strict){var d=Object.getOwnPropertyDescriptor(o,k);if(d&&'value' in d&&!d.writable){if(strict)throw new TypeError('ro');return;}o[k]=v;}"
const OWN =
  "function __own(t){var own={};return new Proxy(t,{set:function(_,k,v){own[k]=v;return true;},get:function(_,k){if(k in own)return own[k];var v=t[k];return typeof v==='function'?v.bind(t):v;}});}"
const TREE =
  'function __tree(t){var past={};return new Proxy(t,{get:function(_,k){var v=t[k];if(v instanceof Element){past[k]=v;return v;}if(v===undefined&&past[k]&&past[k].isConnected)return past[k];return v;}});}'
const PG = (proto: string, key: string) =>
  `Object.getOwnPropertyDescriptor(${proto}.prototype, '${key}').get.call(form)`
const FORM_LINE = "var form = document.getElementById('f');"

const MODELS: Record<number, ModelDef[]> = {
  1: [
    {
      id: 'A',
      subs: [
        {
          from: 'form.action.tagName',
          to: `${PG('HTMLFormElement', 'action')}.tagName`,
          count: 1,
        },
        { from: 'form.id.tagName', to: `${PG('Element', 'id')}.tagName`, count: 1 },
      ],
    },
    {
      id: 'B',
      subs: [{ from: 'form.id.tagName', to: `${PG('Element', 'id')}.tagName`, count: 1 }],
    },
    {
      id: 'C',
      subs: [],
      pre: 'delete HTMLFormElement.prototype.action; delete Element.prototype.id;',
    },
  ],
  2: [
    {
      id: 'A',
      subs: [{ from: 'form.toString.tagName', to: 'Object.prototype.toString.tagName', count: 1 }],
    },
    {
      id: 'B',
      subs: [
        { from: 'typeof toString', to: "typeof document.getElementById('toString')", count: 1 },
      ],
    },
  ],
  3: [
    {
      id: 'A',
      subs: [{ from: 'form.size', to: "form.querySelector('[name=size]')", count: 4 }],
    },
    {
      id: 'B',
      subs: [{ from: 'form.size', to: "document.getElementsByName('size')", count: 4 }],
    },
    {
      id: 'C',
      subs: [
        {
          from: 'typeof form.elements.length',
          to: "typeof form.elements.namedItem('length')",
          count: 1,
        },
      ],
    },
  ],
  4: [
    {
      id: 'A',
      subs: ['a', 'b', 'c', 'd'].map((k, i) => ({
        from: `form.${k}`,
        to: `form.elements.${k}`,
        count: [3, 1, 2, 1][i],
      })),
    },
    { id: 'B', subs: [{ from: 'var b = form.elements.b;', to: 'var b = form.b;', count: 1 }] },
    {
      id: 'C',
      subs: [{ from: FORM_LINE, to: "var form = __tree(document.getElementById('f'));", count: 1 }],
      pre: TREE,
    },
  ],
  5: [
    {
      id: 'A',
      subs: [
        { from: "form.action = '/next';", to: "__set(form, 'action', '/next', false);", count: 1 },
        {
          from: "form.action = '/strict';",
          to: "__set(form, 'action', '/strict', true);",
          count: 1,
        },
        { from: "form.q = 'x';", to: "__set(form, 'q', 'x', false);", count: 1 },
      ],
      pre: SET,
    },
    {
      id: 'B',
      subs: [{ from: FORM_LINE, to: "var form = __own(document.getElementById('f'));", count: 1 }],
      pre: OWN,
    },
    {
      id: 'C',
      subs: [
        { from: 'form.action.tagName', to: `${PG('HTMLFormElement', 'action')}.tagName`, count: 2 },
      ],
    },
  ],
  6: [
    {
      id: 'A',
      subs: [
        { from: 'typeof form.submit,', to: 'typeof HTMLFormElement.prototype.submit,', count: 1 },
      ],
    },
    {
      id: 'B',
      subs: [
        {
          from: 'typeof form.elements.namedItem',
          to: `typeof ${PG('HTMLFormElement', 'elements')}.namedItem`,
          count: 1,
        },
      ],
    },
    {
      id: 'C',
      subs: [
        { from: 'typeof form.submit,', to: 'typeof HTMLFormElement.prototype.submit,', count: 1 },
        {
          from: 'typeof form.elements.namedItem',
          to: `typeof ${PG('HTMLFormElement', 'elements')}.namedItem`,
          count: 1,
        },
      ],
    },
  ],
}

// 모델별로 계획 때 예상한 출력(퀴즈 오답 선택지의 값). 실행 결과가 이것과 달라지면 테스트를 약하게 하지 말고 근거를 다시 본다.
const MODEL_OUTPUT: Record<number, Record<string, string>> = {
  1: {
    A: 'undefined /go / undefined f / true string',
    B: 'INPUT /go / undefined f / true string',
    C: 'INPUT /go / INPUT f / false undefined',
  },
  2: {
    A: 'true false false / undefined function false',
    B: 'true false false / INPUT object false',
  },
  3: {
    A: 'true / [object HTMLInputElement] undefined M / false / object number INPUT',
    B: 'true / [object NodeList] 2 undefined / true / object number INPUT',
    C: 'true / [object RadioNodeList] 2 L / true / object object INPUT',
  },
  4: {
    A: 'false true true / true true / true true',
    B: 'true true true / false true / true true',
    C: 'true true true / true true / false false',
  },
  5: {
    A: 'INPUT /go / (14번 줄에서 TypeError로 멈춤)',
    B: 'undefined /go / undefined /go / string',
    C: 'undefined /next / undefined /strict / object',
  },
  6: {
    A: 'function undefined / function undefined / function / false',
    B: 'object function / function undefined / function / false',
    C: 'function function / function undefined / function / false',
  },
}

// 결과와 이유의 줄별 배제: 예제별, 출력 줄별로 정답과 같은 출력을 내는 모델(배제하지 못하는 모델).
const SAME_AS_ANSWER: Record<number, string[][]> = {
  1: [['B', 'C'], ['C'], ['A', 'B']],
  2: [['A', 'B'], []],
  3: [['A', 'B', 'C'], ['C'], ['B', 'C'], ['A', 'B']],
  4: [
    ['B', 'C'],
    ['A', 'C'],
    ['A', 'B'],
  ],
  5: [[], [], ['C']],
  6: [[], ['A', 'B', 'C'], ['A', 'B', 'C'], ['A', 'B', 'C']],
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
      await runBrowserExample(browser, { kind: 'html', source, resources: [], settleMs: 0 }),
    )

  // 모든 모델과 감싼 원문을 한 번에 병렬 실행하고 결과를 공유한다.
  let cache: Promise<{
    wrapped: Record<number, string[]>
    models: Record<number, Model[]>
  }> | null = null
  const runAll = () => {
    cache ??= (async () => {
      const wrapped: Record<number, string[]> = {}
      const models: Record<number, Model[]> = {}
      await Promise.all(
        NUMBERS.map(async (n) => {
          const base = src(n)
          const [plain, ...results] = await Promise.all([
            run(wrap(base)),
            ...MODELS[n].map((m) => run(wrap(base, m.subs, m.pre))),
          ])
          wrapped[n] = plain
          models[n] = MODELS[n].map((m, i) => ({ ...m, output: results[i].join(' / ') }))
        }),
      )
      return { wrapped, models }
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
})

// --- 연결 --------------------------------------------------------------------------------------------

describe('연결', () => {
  it('html-attribute-dom-property: simplifications가 form 컨트롤의 이름 접근 개념으로 가리킨다', () => {
    expect(
      htmlAttributeDomProperty.simplifications.some((s) =>
        s.includes('form 컨트롤의 이름 접근 개념에서'),
      ),
    ).toBe(true)
  })

  it.each(
    [htmlAttributeDomProperty, eventHandlerScope, liveHtmlCollection].map(
      (c) => [c.slug, c] as const,
    ),
  )('%s: related에 form-named-access가 있다', (_slug, c) => {
    expect(c.related).toContain('form-named-access')
  })

  it('event-handler-scope 본문에 form-named-access 링크가 있다', () => {
    const text = readFileSync(join(dir, '..', 'event-handler-scope', 'content.mdx'), 'utf8')
    expect(text).toContain('](/concepts/form-named-access)')
  })
})
