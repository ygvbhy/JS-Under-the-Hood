import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { exampleFilesByNumber } from '../../../tests/helpers/result-tables'
import {
  JS_DOCUMENT,
  launchBrowser,
  runBrowserExample,
} from '../../../tests/helpers/run-browser-example'
import { concept as equalityOperators } from '../equality-operators/meta'
import { concept as liveHtmlCollection } from '../live-html-collection/meta'
import { concept as newOperator } from '../new-operator/meta'
import { concept as relationalComparison } from '../relational-comparison/meta'
import { concept as shortCircuitEvaluation } from '../short-circuit-evaluation/meta'
import { concept as toPrimitive } from '../to-primitive/meta'
import { concept as typeCoercion } from '../type-coercion/meta'
import { concept as typeofOperator } from '../typeof-operator/meta'
import { concept } from './meta'
import { rules } from './rules'

// 기존 브라우저 개념의 concept.test.ts는 Node에서 브라우저 예제를 실행하지 않지만, 이 테스트는 Chromium에서
// 오답 모델(모델대로 고친 예제 원문)과 정리표를 실제로 실행한다. 어떤 모델이 어느 출력 줄을 배제하는지가 이
// 페이지의 핵심이고, Node에는 [[IsHTMLDDA]] 슬롯을 가진 객체가 없어 Node vm으로는 계산할 수 없기 때문이다.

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
    expect(concept.slug).toBe('document-all')
    expect(concept.order).toBe(365)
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
      ['three-exceptions', 'three-exceptions.js'],
      ['real-collection', 'real-collection.js'],
      ['nullish-vs-falsy', 'nullish-vs-falsy.js'],
      ['other-comparisons', 'other-comparisons.js'],
      ['callable', 'callable.js'],
      ['legacy-detection', 'legacy-detection.js'],
    ])
  })
})

// --- 예제 파일 ---------------------------------------------------------------------------------------

describe('예제 파일', () => {
  const sources = concept.examples.map((e) => [e.file, readExample(e.file)] as const)

  it.each(sources)('%s: 비ASCII·eval·Function 생성자·JSON·try가 없다', (_file, source) => {
    expect([...source].every((c) => c.charCodeAt(0) < 128)).toBe(true)
    expect(source).not.toMatch(/\beval\b/)
    expect(source).not.toMatch(/new Function/)
    expect(source).not.toMatch(/\bFunction\(/)
    expect(source).not.toMatch(/JSON/)
    expect(source).not.toMatch(/\btry\b/)
  })

  it('실행기의 최소 문서(JS_DOCUMENT)의 요소는 html, head, meta, body, script 다섯 개다', () => {
    const tags = [...JS_DOCUMENT.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)/g)].map((m) => m[1])
    expect(tags).toEqual(['html', 'head', 'meta', 'body', 'script'])
  })
})

// --- 퀴즈 --------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const explanation = body.match(/explanation="([^"]*)"/)![1]
  const example = Number(question.match(/예제 (\d+)/)![1])
  return { choices, answer, explanation, example }
})
const quizOf = (n: number) => quizzes.find((q) => q.example === n)!
const wrongChoices = (n: number) => quizOf(n).choices.filter((_, i) => i !== quizOf(n).answer)

describe('퀴즈 정답', () => {
  const files = exampleFilesByNumber(mdx)

  it('예제 번호가 1~6이고 파일이 meta.examples와 같은 순서다', () => {
    expect([...files.keys()]).toEqual(NUMBERS)
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    expect(NUMBERS.map((n) => files.get(n))).toEqual(concept.examples.map((e) => e.file))
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답 선택지가 expectedOutput을 " / "로 이은 문자열이다', (n) => {
    const quiz = quizOf(n)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
    expect(quiz.choices.filter((c) => c === answerText(n))).toHaveLength(1)
  })

  it('정답 위치(answer)가 예제마다 모두 같지는 않다', () => {
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(1)
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const quiz of quizzes) {
      expect(quiz.explanation).not.toContain('"')
      expect(quiz.explanation).not.toContain('\\')
    }
    for (const m of mdx.matchAll(/explanation="([^"]*)"/g)) expect(m[1]).not.toContain('\\')
  })
})

// --- 오답 모델(Chromium) -----------------------------------------------------------------------------

// 공통 접두는 원문 1번 줄 앞(같은 줄)에 붙어 줄 번호가 원문과 같다. 치환은 원문에만 적용한다.
const PREFIX =
  "var __plain = function (i) { return document.all(i); }; Object.defineProperty(__plain, 'length', { value: document.all.length }); var __obj = {}; var __undef = undefined; try { "
const SUFFIX =
  "\n} catch (e) { console.log('STOP ' + (e.stack.match(/example\\.js:(\\d+)/) || [])[1] + ' ' + e.name); }"

type Sub = { from: string; to: string; count: number; lines?: number[] }
type Model = { id: 'A' | 'B' | 'C' | 'U'; subs: Sub[]; output: string }

const countOf = (text: string, part: string) => text.split(part).length - 1

// 줄 단위 치환: 치환마다 실제 횟수가 count와 같아야 한다.
function applySubs(source: string, subs: Sub[]): string {
  const lines = source.split('\n')
  for (const sub of subs) {
    let total = 0
    lines.forEach((line, i) => {
      if (sub.lines && !sub.lines.includes(i + 1)) return
      total += countOf(line, sub.from)
      lines[i] = line.split(sub.from).join(sub.to)
    })
    expect(total, `${sub.from} → ${sub.to}`).toBe(sub.count)
  }
  return lines.join('\n')
}

const wrap = (source: string) => PREFIX + source + SUFFIX

function toOutputText(lines: string[]): string[] {
  return lines.map((line) => {
    const m = line.match(/^STOP (\S+) (\w+)$/)
    return m ? `(${m[1]}번 줄에서 ${m[2]}로 멈춤)` : line
  })
}

const ALL = 'document.all'
const toUndef = (count: number): Sub => ({ from: ALL, to: '__undef', count })
const TAGS = "document.getElementsByTagName('*')"

const MODELS: Record<number, Omit<Model, 'output'>[]> = {
  1: [
    { id: 'A', subs: [{ from: ALL, to: '__plain', count: 5 }] },
    { id: 'B', subs: [{ from: ALL, to: '__obj', count: 5 }] },
    { id: 'C', subs: [{ from: ALL, to: '__plain', count: 4, lines: [2, 3] }] },
    { id: 'U', subs: [toUndef(5)] },
  ],
  2: [
    { id: 'A', subs: [toUndef(5)] },
    { id: 'B', subs: [{ from: '===', to: '==', count: 2, lines: [1] }] },
    { id: 'C', subs: [{ from: ALL, to: TAGS, count: 5 }] },
    { id: 'U', subs: [toUndef(5)] },
  ],
  3: [
    { id: 'A', subs: [toUndef(1)] },
    {
      id: 'B',
      subs: [
        { from: "all ?? 'nullish'", to: "(all == null ? 'nullish' : all)", count: 1 },
        { from: 'all?.length', to: '(all == null ? undefined : all.length)', count: 1 },
      ],
    },
    { id: 'C', subs: [{ from: ALL, to: '__plain', count: 1 }] },
    { id: 'U', subs: [toUndef(1)] },
  ],
  4: [
    { id: 'A', subs: [toUndef(4)] },
    { id: 'B', subs: [{ from: `${ALL} ==`, to: `Boolean(${ALL}) ==`, count: 3 }] },
    { id: 'C', subs: [{ ...toUndef(1), lines: [3] }] },
    { id: 'U', subs: [toUndef(4)] },
  ],
  5: [
    { id: 'A', subs: [{ from: `typeof ${ALL},`, to: 'typeof __plain,', count: 1, lines: [1] }] },
    { id: 'B', subs: [{ from: `${ALL}(`, to: '__obj(', count: 2, lines: [2] }] },
    { id: 'C', subs: [toUndef(4)] },
    { id: 'U', subs: [toUndef(4)] },
  ],
  6: [
    { id: 'A', subs: [{ from: `if (${ALL})`, to: 'if (__plain)', count: 1, lines: [1] }] },
    { id: 'B', subs: [toUndef(3)] },
    {
      id: 'C',
      subs: [{ from: ALL, to: "document.body.getElementsByTagName('*')", count: 2, lines: [7] }],
    },
    { id: 'U', subs: [toUndef(3)] },
  ],
}

// 모델별로 계획 때 예상한 출력(퀴즈 오답 선택지의 값). 실행 결과가 이것과 달라지면 테스트를 약하게 하지 말고 근거를 다시 본다.
const MODEL_OUTPUT: Record<number, Record<'A' | 'B' | 'C' | 'U', string>> = {
  1: {
    A: 'function / false false / false true',
    B: 'object / false false / false true',
    C: 'undefined / false false / false true',
    U: 'undefined / true true / true false',
  },
  2: {
    A: 'true false / [object Undefined] / (3번 줄에서 TypeError로 멈춤)',
    B: 'true true / [object HTMLAllCollection] / 5 HTML',
    C: 'false false / [object HTMLCollection] / 5 HTML',
    U: 'true false / [object Undefined] / (3번 줄에서 TypeError로 멈춤)',
  },
  3: {
    A: 'false undefined / false true / false',
    B: 'false undefined / false true / true',
    C: 'true 5 / true false / true',
    U: 'false undefined / false true / false',
  },
  4: {
    A: 'false false / false false / false false',
    B: 'false false / true true / true false',
    C: 'true false / false false / false false',
    U: 'false false / false false / false false',
  },
  5: {
    A: 'function function / HTML SCRIPT',
    B: 'undefined function / (2번 줄에서 TypeError로 멈춤)',
    C: '(1번 줄에서 TypeError로 멈춤)',
    U: '(1번 줄에서 TypeError로 멈춤)',
  },
  6: {
    A: 'old browser branch / HTML HEAD META BODY SCRIPT',
    B: 'standard branch / (7번 줄에서 TypeError로 멈춤)',
    C: 'standard branch / SCRIPT',
    U: 'standard branch / (7번 줄에서 TypeError로 멈춤)',
  },
}

// 결과와 이유의 줄별 배제: 예제별, 출력 줄별로 정답과 같은 출력을 내는 모델(배제하지 못하는 모델).
const SAME_AS_ANSWER: Record<number, string[][]> = {
  1: [['C', 'U'], ['U'], ['U']],
  2: [['C'], ['B'], ['B', 'C']],
  3: [['C'], ['A', 'B', 'U'], ['B', 'C']],
  4: [['C'], ['A', 'C', 'U'], ['B']],
  5: [['B'], ['A']],
  6: [['B', 'C', 'U'], ['A']],
}

// 오답 모델 3개(A·B·C)의 출력이 퀴즈의 오답 선택지가 되는 대응.
const WRONG_IDS = ['A', 'B', 'C'] as const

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
            ...MODELS[n].map((m) => run(wrap(applySubs(base, m.subs)))),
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
    '예제 %i: 퀴즈의 오답 3개가 A·B·C 모델 출력 집합과 같다',
    async (n) => {
      const { models } = await runAll()
      const outputs = WRONG_IDS.map((id) => models[n].find((m) => m.id === id)!.output)
      expect(wrongChoices(n)).toHaveLength(3)
      expect([...wrongChoices(n)].sort()).toEqual([...outputs].sort())
      expect(wrongChoices(n)).not.toContain(answerText(n))
    },
    30_000,
  )

  it.each(NUMBERS)(
    '예제 %i: 출력 줄별로 정답과 같은 출력을 내는 모델이 결과와 이유의 배제 목록과 같다',
    async (n) => {
      const { models } = await runAll()
      const expected = expectedOf(n)
      const actual = expected.map((line, i) =>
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

// --- 정리표 ------------------------------------------------------------------------------------------

describe('정리표', () => {
  const unquote = (v: string) => (/^'.*'$/.test(v) ? v.slice(1, -1) : v)

  it('rules.ts가 8행이다', () => {
    expect(rules).toHaveLength(8)
  })

  it('본문은 rules.map으로 그리고 머리 4칸이 계획의 문구와 같다', () => {
    expect(mdx).toContain('{rules.map(')
    const labels = ['식', 'document.all일 때', 'undefined였다면', '정하는 규칙']
    const header = mdx.slice(mdx.indexOf('### 식별 정리표'), mdx.indexOf('{rules.map('))
    const cells = [...header.matchAll(/<th scope="col"[^>]*>\s*\{'([^']*)'\}\s*<\/th>/g)].map(
      (m) => m[1],
    )
    expect(cells).toEqual(labels)
  })

  it('각 행의 식을 Chromium에서 평가한 값이 칸의 값과 같다', async () => {
    const browser = await launchBrowser()
    try {
      const source = rules
        .map(
          (r) => `console.log(String(${r.expr}), String(${r.expr.split(ALL).join('(void 0)')}));`,
        )
        .join('\n')
      for (const r of rules) expect(r.expr).toContain(ALL)
      const lines = await runBrowserExample(browser, {
        kind: 'js',
        source,
        resources: [],
        settleMs: 0,
      })
      expect(lines).toHaveLength(rules.length)
      lines.forEach((line, i) => {
        expect(line.split(' '), rules[i].expr).toEqual([
          unquote(rules[i].withAll),
          unquote(rules[i].withUndefined),
        ])
      })
    } finally {
      await browser.close()
    }
  }, 30_000)
})

// --- 결과 표 -----------------------------------------------------------------------------------------

describe('결과 표', () => {
  const rows = tableBody(mdx, ['예제', '결과'])

  it('행이 6개이고 첫 칸이 예제 N으로 시작하며 결과 칸이 expectedOutput과 같다', () => {
    expect(rows).toHaveLength(6)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })

  it('첫 칸이 예제 절의 ### 예제 N 제목과 같다', () => {
    const examples = mdx.slice(mdx.indexOf('\n## 예제\n'), mdx.indexOf('\n## 결과와 이유\n'))
    const titles = [...examples.matchAll(/^### (예제 \d+: .*)$/gm)].map((m) => m[1])
    expect(titles).toHaveLength(6)
    expect(rows.map((r) => r[0])).toEqual(titles)
  })
})

// --- 본문 --------------------------------------------------------------------------------------------

describe('본문', () => {
  const h2 = [...mdx.matchAll(/^## (.+)$/gm)].map((m) => m[1])

  it('필수 h2 3개가 순서대로 있다', () => {
    expect(h2).toEqual(['동작 원리', '예제', '결과와 이유'])
  })

  it('동작 원리의 h3 7개 제목과 순서가 고정되어 있다', () => {
    const section = mdx.slice(mdx.indexOf('\n## 동작 원리\n'), mdx.indexOf('\n## 예제\n'))
    const h3 = [...section.matchAll(/^### (.+)$/gm)].map((m) => m[1])
    expect(h3).toEqual([
      'document.all은 HTMLAllCollection이다',
      '[[IsHTMLDDA]]가 바꾸는 세 곳',
      'typeof는 [[Call]]보다 슬롯을 먼저 본다',
      '예외가 없는 곳',
      '왜 이런 예외가 있나',
      '식별 정리표',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('도입 첫 문단에 *·_가 없다', () => {
    const intro = mdx
      .replace(/^import .*\n/gm, '')
      .split(/\n\s*\n/)
      .find((block) => block.trim() !== '')!
    expect(intro).toContain('typeof document.all')
    expect(intro).not.toMatch(/[*_]/)
  })

  it('없는 연산 이름과 금지 표현이 없고 "Normative Optional"이 큰따옴표로 있다', () => {
    for (const word of ['IsUndefined', 'IsNull', 'JSON', '테스트']) expect(mdx).not.toContain(word)
    expect(mdx).toContain('"Normative Optional"')
  })

  it('정리표 region 래퍼와 결과 표 region 래퍼의 aria-label이 있다', () => {
    expect(mdx.match(/role="region"/g)).toHaveLength(2)
    for (const label of ['식별 정리표', '예제 결과 표']) {
      expect(mdx).toMatch(
        new RegExp(
          `role="region"\\s+aria-label="${label}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })
})

// --- 연결 --------------------------------------------------------------------------------------------

describe('연결', () => {
  const PHRASE = 'document.all 개념에서 다룹니다'
  const linked = [
    typeofOperator,
    shortCircuitEvaluation,
    equalityOperators,
    typeCoercion,
    relationalComparison,
  ]

  it.each(linked.map((c) => [c.slug, c] as const))(
    '%s: simplifications가 document.all 개념으로 가리키고 미루는 문장이 없다',
    (_slug, c) => {
      expect(c.simplifications.some((s) => s.includes(PHRASE))).toBe(true)
      for (const s of c.simplifications) {
        if (s.includes('document.all')) expect(s).not.toContain('다루지 않습니다')
      }
    },
  )

  it.each(
    [...linked, liveHtmlCollection, toPrimitive, newOperator].map((c) => [c.slug, c] as const),
  )('%s: related에 document-all이 있다', (_slug, c) => {
    expect(c.related).toContain('document-all')
  })

  it.each(['to-primitive', 'new-operator'])('%s 본문에 document.all 링크가 있다', (slug) => {
    const text = readFileSync(join(dir, '..', slug, 'content.mdx'), 'utf8')
    expect(text).toContain('[document.all](/concepts/document-all)')
  })

  it('proxy-reflect 본문이 프록시의 typeof 결과를 [[Call]] 유무로 설명한다', () => {
    const text = readFileSync(join(dir, '..', 'proxy-reflect', 'content.mdx'), 'utf8')
    expect(text).toContain('프록시에서 `typeof`의 결과는 `[[Call]]` 유무로 정해지고')
  })
})
