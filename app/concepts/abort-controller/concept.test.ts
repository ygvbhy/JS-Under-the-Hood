import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as domExceptionConcept } from '../dom-exception/meta'
import { concept as eventPropagationConcept } from '../event-propagation-delegation/meta'
import { concept as fetchConcept } from '../fetch/meta'
import { concept as preventDefaultConcept } from '../prevent-default-stop-propagation/meta'
import { concept } from './meta'
import { resultRows, serverRows, timingRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델(모델대로 고친 예제 원문)과 확인용 실행을 실제로 실행한다. 어떤 모델이 어느 출력 줄을
// 배제하는지가 이 페이지의 핵심이고, fetch·AbortSignal·리스너 옵션은 Node vm에 없는 호스트 동작이다.

const dir = import.meta.dirname
const read = (file: string) => readFileSync(join(dir, file), 'utf8')
const readExample = (file: string) => read(join('examples', file))
const mdx = read('content.mdx')
const NUMBERS = [1, 2, 3, 4, 5]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const DATA = readExample('data.json')
const codeLines = (n: number) => src(n).split('\n')

// 본문에 보이는 확인용 실행 코드 원문(본문 코드 블록과 같아야 한다)
const ARRIVED = `const c = new AbortController();
fetch('/data.json', { signal: c.signal }).then((r) => {
  setTimeout(() => {
    c.abort();
    r.json().then(
      (v) => console.log('json', JSON.stringify(v)),
      (e) => console.log('json rejected', e.name),
    );
  }, 300);
});
`

const res = (delayMs: number) => [
  { path: '/data.json', delayMs, status: 200, contentType: 'application/json', body: DATA },
]

// --- 메타와 예제 파일 ----------------------------------------------------------------------------

describe('메타 조건', () => {
  it('slug·order·category·title·summary가 확정값이다(reviewedAt 값은 단언하지 않는다)', () => {
    expect(concept.slug).toBe('abort-controller')
    expect(concept.order).toBe(446)
    expect(concept.category).toBe('async')
    expect(concept.title).toBe(
      'AbortController: 응답을 받은 뒤 abort()하면 왜 fetch 프로미스가 아니라 본문 읽기만 실패할까',
    )
    expect(concept.summary).toBe(
      '응답을 받은 뒤(fetch 프로미스가 이행된 뒤) abort()하면 프로미스는 그대로이고 아직 다 읽지 않은 본문 읽기만 그 사유로 거부됩니다. pending일 때의 중단, 리스너의 signal 옵션, 한 번만 일어나는 abort도 Chromium에서 확인합니다.',
    )
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
  })

  it('title·summary·tags에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('goals가 5개이고 goals·simplifications에 백틱이 없다', () => {
    expect(concept.goals).toHaveLength(5)
    for (const s of [...concept.goals, ...concept.simplifications]) expect(s).not.toContain('`')
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: 'fetch', slug: 'fetch' },
      { label: '프로미스', slug: 'promise' },
      { label: '마이크로태스크 큐', slug: 'microtask-queue' },
      { label: '이벤트 전파와 위임', slug: 'event-propagation-delegation' },
      { label: '타이머', slug: 'timers' },
    ])
    expect(concept.related).toEqual([
      'fetch',
      'promise',
      'microtask-queue',
      'event-propagation-delegation',
      'prevent-default-stop-propagation',
      'timers',
      'dom-exception',
    ])
  })

  it('예제 5개가 browser 런타임이고 id·file·resources·settleMs·expectedOutput이 정한 값이다', () => {
    expect(concept.examples).toEqual([
      {
        id: 'pre-aborted',
        file: 'pre-aborted.js',
        runtime: 'browser',
        expectedOutput: ['true AbortError stop', '1 AbortError true true', '2 string true'],
      },
      {
        id: 'in-flight',
        file: 'in-flight.js',
        runtime: 'browser',
        resources: [{ path: '/data.json', file: 'data.json', delayMs: 500 }],
        settleMs: 800,
        expectedOutput: ['abort true', 'rejected AbortError true', 'microtask'],
      },
      {
        id: 'after-response',
        file: 'after-response.js',
        runtime: 'browser',
        resources: [{ path: '/data.json', file: 'data.json' }],
        expectedOutput: ['fulfilled 200', 'json rejected AbortError true', 'p fulfilled 200'],
      },
      {
        id: 'listener-signal',
        file: 'listener-signal.html',
        runtime: 'browser',
        expectedOutput: ['count 1 2', 'late 0'],
      },
      {
        id: 'abort-event',
        file: 'abort-event.js',
        runtime: 'browser',
        expectedOutput: ['event first, after', 'first'],
      },
    ])
    expect(DATA).toBe('{"n":1}\n')
  })

  it('simplifications가 정한 6개 주제를 다룬다', () => {
    const s = concept.simplifications
    expect(s).toHaveLength(6)
    expect(s[0]).toContain('http://example.test/')
    expect(s[0]).toContain('정확한 ms는 주장하지 않습니다')
    expect(s[0]).toContain('isTrusted가 false')
    expect(s[1]).toContain('AbortSignal.timeout')
    expect(s[1]).toContain('다루지 않습니다')
    expect(s[2]).toContain('dependent signal')
    expect(s[3]).toContain('요청 직후')
    expect(s[4]).toContain('DOMException 개념')
    expect(s[5]).toContain('2026-12-11')
    expect(s[5]).toContain('비규범 note')
  })

  it('참고 자료의 앵커 이름이 정한 값이다', () => {
    expect(concept.references.map((r) => r.url)).toEqual([
      'https://dom.spec.whatwg.org/#interface-abortcontroller',
      'https://dom.spec.whatwg.org/#interface-AbortSignal',
      'https://dom.spec.whatwg.org/#abortsignal-signal-abort',
      'https://dom.spec.whatwg.org/#add-an-event-listener',
      'https://fetch.spec.whatwg.org/#dom-global-fetch',
      'https://fetch.spec.whatwg.org/#abort-fetch',
      'https://developer.mozilla.org/en-US/docs/Web/API/AbortController',
      'https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal',
      'https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#signal',
    ])
  })
})

describe('예제 파일', () => {
  const sources = concept.examples.map((e) => [e.file, readExample(e.file)] as const)

  // message는 구현이 정하는 문장이라 출력에 쓰지 않는다. async/await·try…catch는 뒤 순서 개념이다.
  it.each(sources)('%s: .message·await·try가 없다', (_file, source) => {
    expect(source).not.toMatch(/\.message|\bawait\b|\btry\b/)
  })

  it.each(sources)('%s: async 함수·for...of·spread가 없다(장 순서)', (_file, source) => {
    expect(source).not.toMatch(/\basync\b|for\s*\(.*\bof\b|\.\.\./)
  })

  it('예제 코드의 행 번호가 본문이 가리키는 행과 같다', () => {
    // 예제 2
    expect(codeLines(2)[6]).toBe('  c.abort();')
    expect(codeLines(2)[7]).toBe("  queueMicrotask(() => console.log('microtask'));")
    expect(codeLines(2)[8]).toBe("  console.log('abort', c.signal.aborted);")
    // 예제 3
    expect(codeLines(3)[3]).toBe("  console.log('fulfilled', r.status);")
    expect(codeLines(3)[4]).toBe('  const body = r.json();')
    expect(codeLines(3)[5]).toBe('  c.abort();')
    expect(codeLines(3)[11]).toBe('  .then(() => p)')
    expect(codeLines(3)[12]).toBe("  .then((r) => console.log('p fulfilled', r.status));")
    // 예제 4(html 문서 전체의 행)
    const l4 = codeLines(4)
    expect(l4[12]).toBe('b.click();')
    expect(l4[13]).toBe('c.abort();')
    expect(l4[14]).toBe('b.click();')
    expect(l4[17]).toBe("b.addEventListener('click', () => { late += 1; }, { signal: c.signal });")
    expect(l4[18]).toBe('b.click();')
    // 예제 5
    expect(codeLines(5)[3]).toBe("c.abort('first');")
    expect(codeLines(5)[4]).toBe("log.push('after');")
    expect(codeLines(5)[5]).toBe("c.abort('second');")
  })
})

// --- 오답 모델과 확인용 실행(Chromium) ---------------------------------------------------------------

const FAKE5A =
  "const c = { signal: new EventTarget(), abort(r) { this.signal.reason = r; this.signal.dispatchEvent(new Event('abort')); } };"
const FAKE5B =
  "const c = { signal: new EventTarget(), abort(r) { if (this.signal.reason === undefined) { this.signal.reason = r; queueMicrotask(() => this.signal.dispatchEvent(new Event('abort'))); } } };"

type Model = {
  id: string
  example: number
  claim: string
  subs: [from: string, to: string, count: number][]
  sites: number
  delayMs: number | null // 가짜 서버 지연(null이면 경로 없음)
  settleMs: number
  output: string
  matrix: string
}

const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    claim: '이미 중단된 signal은 무시되고 요청이 간다',
    subs: [
      ['{ signal: c1.signal }', '{}', 1],
      ['{ signal: c2.signal }', '{}', 1],
    ],
    sites: 2,
    delayMs: 0,
    settleMs: 300,
    output: 'true AbortError stop',
    matrix: '○××',
  },
  {
    id: '1B',
    example: 1,
    claim: '사유를 주어도 fetch는 새 AbortError DOMException으로 거부한다',
    subs: [
      [
        "(e) => {\n  console.log('2'",
        "(e) => {\n  e = new DOMException('', 'AbortError');\n  console.log('2'",
        1,
      ],
    ],
    sites: 1,
    delayMs: null,
    settleMs: 300,
    output: 'true AbortError stop / 1 AbortError true true / 2 object false',
    matrix: '○○×',
  },
  {
    id: '2A',
    example: 2,
    claim: '프로미스가 pending일 때의 abort는 fetch에 영향이 없다',
    subs: [['{ signal: c.signal }', '{}', 1]],
    sites: 1,
    delayMs: 500,
    settleMs: 1200,
    output: 'abort true / microtask / fulfilled 200',
    matrix: '○××',
  },
  {
    id: '2B',
    example: 2,
    claim: '중단하면 사유와 상관없이 새 AbortError로 거부한다',
    subs: [
      [
        "(e) => console.log('rejected'",
        "(e) => (e = new DOMException('', 'AbortError'), console.log('rejected'",
        1,
      ],
      ['e === c.signal.reason),\n);', 'e === c.signal.reason)),\n);', 1],
    ],
    sites: 2,
    delayMs: 500,
    settleMs: 1200,
    output: 'abort true / rejected AbortError false / microtask',
    matrix: '○×○',
  },
  {
    id: '2C',
    example: 2,
    claim: 'fetch의 거부는 abort()가 끝난 뒤 나중에 일어난다',
    subs: [
      [
        "(e) => console.log('rejected', e.name, e === c.signal.reason),",
        "(e) => setTimeout(() => console.log('rejected', e.name, e === c.signal.reason), 0),",
        1,
      ],
    ],
    sites: 1,
    delayMs: 500,
    settleMs: 1200,
    output: 'abort true / microtask / rejected AbortError true',
    matrix: '○××',
  },
  {
    id: '3A',
    example: 3,
    claim: '응답을 받은 뒤의 abort는 아무것도 하지 않는다',
    subs: [['  c.abort();\n', '', 1]],
    sites: 1,
    delayMs: 0,
    settleMs: 300,
    output: 'fulfilled 200 / json {"n":1} / p fulfilled 200',
    matrix: '○×○',
  },
  {
    id: '3B',
    example: 3,
    claim: '응답을 받은 뒤의 abort는 fetch 프로미스와 본문 읽기를 모두 거부한다',
    subs: [
      [
        '  .then(() => p)\n',
        '  .then(() => (c.signal.aborted ? Promise.reject(c.signal.reason) : p))\n',
        1,
      ],
      [
        "  .then((r) => console.log('p fulfilled', r.status));",
        "  .then((r) => console.log('p fulfilled', r.status), (e) => console.log('p rejected', e.name));",
        1,
      ],
    ],
    sites: 2,
    delayMs: 0,
    settleMs: 300,
    output: 'fulfilled 200 / json rejected AbortError true / p rejected AbortError',
    matrix: '○○×',
  },
  {
    id: '4A',
    example: 4,
    claim: 'signal은 등록할 때만 확인한다',
    subs: [['{ count += 1; }, { signal: c.signal });', '{ count += 1; });', 1]],
    sites: 1,
    delayMs: null,
    settleMs: 300,
    output: 'count 2 2 / late 0',
    matrix: '×○',
  },
  {
    id: '4B',
    example: 4,
    claim: '이미 중단된 signal이어도 리스너는 추가된다',
    subs: [['{ late += 1; }, { signal: c.signal });', '{ late += 1; });', 1]],
    sites: 1,
    delayMs: null,
    settleMs: 300,
    output: 'count 1 2 / late 1',
    matrix: '○×',
  },
  {
    id: '4C',
    example: 4,
    claim: 'abort하면 그 대상의 click 리스너가 모두 제거된다',
    subs: [['{ other += 1; });', '{ other += 1; }, { signal: c.signal });', 1]],
    sites: 1,
    delayMs: null,
    settleMs: 300,
    output: 'count 1 1 / late 0',
    matrix: '×○',
  },
  {
    id: '5A',
    example: 5,
    claim: 'abort할 때마다 사유를 바꾸고 이벤트를 다시 보낸다',
    subs: [['const c = new AbortController();', FAKE5A, 1]],
    sites: 1,
    delayMs: null,
    settleMs: 300,
    output: 'event first, after, event second / second',
    matrix: '××',
  },
  {
    id: '5B',
    example: 5,
    claim: 'abort 이벤트는 abort() 뒤에 나중에 발생한다',
    subs: [['const c = new AbortController();', FAKE5B, 1]],
    sites: 1,
    delayMs: null,
    settleMs: 300,
    output: 'after / first',
    matrix: '×○',
  },
]

const rep = (code: string, from: string, to: string, count: number) => {
  expect(code.split(from).length - 1, from).toBe(count)
  return code.split(from).join(to)
}
const substitute = (m: Model) => {
  let code = src(m.example)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count)
  return code
}
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (m.output.split(' / ')[i] === line ? '○' : '×'))
    .join('')
const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const modelOutput = (id: string) => MODELS.find((m) => m.id === id)!.output

describe('오답 모델과 확인용 실행(Chromium)', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  const run = async (
    file: string,
    source: string,
    delayMs: number | null,
    settleMs: number,
  ): Promise<string[]> =>
    runBrowserExample(browser, {
      kind: file.endsWith('.html') ? 'html' : 'js',
      source,
      resources: delayMs === null ? [] : res(delayMs),
      settleMs,
    })

  // 모든 모델과 확인용 실행을 한 번에 병렬로 실행하고 결과를 공유한다.
  let cache: Promise<{
    models: Record<string, string[]>
    arrived: string[]
    undef: string[]
    callTime: string[]
  }> | null = null
  const runAll = () => {
    cache ??= (async () => {
      const modelRuns = MODELS.map(async (m) => [
        m.id,
        await run(concept.examples[m.example - 1].file, substitute(m), m.delayMs, m.settleMs),
      ])
      const [arrived, undef, callTime, ...models] = await Promise.all([
        run('arrived.js', ARRIVED, 0, 700),
        run(
          'undef.js',
          'const c = new AbortController(); c.abort(undefined); console.log(c.signal.reason.name);',
          null,
          300,
        ),
        // json()이 호출할 때만 signal을 본다는 모델: fetch는 signal을 받지 않고, 5행의 호출 시점에는 아직 중단 전이다
        run(
          'after-response.js',
          rep(
            rep(src(3), '{ signal: c.signal }', '{}', 1),
            'const body = r.json();',
            'const body = c.signal.aborted ? Promise.reject(c.signal.reason) : r.json();',
            1,
          ),
          0,
          300,
        ),
        ...modelRuns,
      ])
      return {
        arrived: arrived as string[],
        undef: undef as string[],
        callTime: callTime as string[],
        models: Object.fromEntries(models as [string, string[]][]),
      }
    })()
    return cache
  }

  it('모델이 정확히 12개이고 치환 횟수가 정한 값이다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '2C',
      '3A',
      '3B',
      '4A',
      '4B',
      '4C',
      '5A',
      '5B',
    ])
    for (const m of MODELS) {
      expect(
        m.subs.reduce((sum, [, , c]) => sum + c, 0),
        m.id,
      ).toBe(m.sites)
      // 치환이 실제로 코드를 바꾼다
      expect(substitute(m), m.id).not.toBe(src(m.example))
    }
  })

  it('각 모델의 실제 Chromium 출력이 정한 값이고 줄마다 정답과 같은지(○)·다른지(×) 표시가 정한 값이다', async () => {
    const { models } = await runAll()
    for (const m of MODELS) {
      expect(models[m.id].join(' / '), m.id).toBe(m.output)
      expect(matrixOf(m), m.id).toBe(m.matrix)
      expect(matrixOf(m), m.id).toContain('×')
    }
  }, 30_000)

  it('확인용 실행: 본문에 보이는 코드 원문이 실행한 코드와 같고 출력은 json rejected AbortError이다', async () => {
    const { arrived } = await runAll()
    expect(arrived).toEqual(['json rejected AbortError'])
    const fence = mdx.match(/```js\n(const c = new AbortController\(\);\nfetch[\s\S]*?)```/)![1]
    expect(fence).toBe(ARRIVED)
    expect(mdx).toContain('출력은 `json rejected AbortError`입니다.')
  }, 30_000)

  it('확인용 실행: abort(undefined)도 signal.reason.name이 AbortError이다', async () => {
    const { undef } = await runAll()
    expect(undef).toEqual(['AbortError'])
    expect(mdx).toContain(
      '확인용 실행: `c.abort(undefined)`를 부른 뒤 `c.signal.reason.name`도 `AbortError`입니다.',
    )
  }, 30_000)

  it('json()이 호출할 때 signal을 본다는 모델은 예제 3에서 모델 3A와 같은 출력이다(구별되지 않음)', async () => {
    const { callTime, models } = await runAll()
    expect(callTime).toEqual(models['3A'])
    expect(callTime.join(' / ')).toBe(modelOutput('3A'))
    expect(mdx).toContain(
      '`json()`은 호출할 때 `signal`을 보고 이미 시작한 읽기는 끝까지 간다는 모델도',
    )
  }, 30_000)

  it('결과와 이유 절이 모델 이름·출력·○× 표시를 그대로 적고 도우미 코드는 없다', () => {
    const reasons = mdx.split('## 결과와 이유')[1]
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      for (const m of modelsOf(n)) {
        expect(section, m.id).toContain(`모델 ${m.id}(${m.claim})`)
        expect(section, m.id).toContain(`\`${m.output}\``)
        expect(section, m.id).toContain(`(${m.matrix})`)
      }
    }
    expect(reasons).not.toContain('this.signal.dispatchEvent')
    expect(reasons).not.toContain('new EventTarget')
  })

  it('예제 3의 3A 모델은 6행의 c.abort();를 지운다(치환 횟수 1)', () => {
    const m = MODELS.find((x) => x.id === '3A')!
    expect(substitute(m)).not.toContain('c.abort()')
  })
})

// --- 퀴즈 ----------------------------------------------------------------------------------------------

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
  it('퀴즈가 예제마다 하나씩 5개 있고 정답 위치(0부터)가 0·1·2·1·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([0, 1, 2, 1, 0])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([answerText(1), o('1A'), o('1B')])
    expect(quizzes[1].choices).toEqual([o('2A'), answerText(2), o('2B'), o('2C')])
    expect(quizzes[2].choices).toEqual([o('3A'), o('3B'), answerText(3)])
    expect(quizzes[3].choices).toEqual([o('4A'), answerText(4), o('4B'), o('4C')])
    expect(quizzes[4].choices).toEqual([answerText(5), o('5A'), o('5B')])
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
        const m = MODELS.find((mm) => mm.example === x.example && mm.output === c)
        if (m) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
      }
    }
  })
})

// --- 표 --------------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 5개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { resultRows, serverRows, timingRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(5)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
      noBacktick(r.example)
      noBacktick(r.output)
    })
  })
})

describe('중단 시점 표', () => {
  it('데이터 파일로 그리고 region 이름이 정한 값이며 4행이다', () => {
    expect(mdx).toContain('{timingRows.map((row) => (')
    expect(mdx).toContain('aria-label="중단 시점 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(timingRows).toHaveLength(4)
    for (const r of timingRows) for (const v of Object.values(r)) noBacktick(v)
    expect(timingRows.map((r) => r.moment)).toEqual([
      'fetch를 부르기 전(이미 중단된 signal)',
      'fetch 프로미스가 pending일 때',
      '이행된 뒤, 본문을 다 읽기 전',
      '본문을 다 읽은 뒤',
    ])
  })

  it('1행(부르기 전): 예제 1의 두 프로미스가 그 사유로 거부된다', () => {
    expect(timingRows[0].promise).toBe('요청을 보내는 단계로 가지 않고 그 사유로 거부')
    expect(timingRows[0].body).toBe('(Response 없음)')
    expect(timingRows[0].evidence).toBe('예제 1')
    expect(expectedOf(1)).toEqual([
      'true AbortError stop',
      '1 AbortError true true',
      '2 string true',
    ])
  })

  it('2행(pending일 때): 예제 2에서 거부가 abort() 호출 안에서 일어난다(출력 순서)', () => {
    expect(timingRows[1].promise).toBe('abort() 호출 안에서 그 사유로 거부')
    expect(timingRows[1].evidence).toBe('예제 2')
    expect(expectedOf(2)).toEqual(['abort true', 'rejected AbortError true', 'microtask'])
  })

  it('3행(이행된 뒤): 예제 3은 json()만 거부하고 확인용 실행도 같다', async () => {
    expect(timingRows[2].promise).toBe('이행된 그대로')
    expect(timingRows[2].body).toBe('그 사유로 거부')
    expect(timingRows[2].evidence).toBe('예제 3, 확인용 실행')
    expect(expectedOf(3)[1]).toBe('json rejected AbortError true')
    expect(expectedOf(3)[2]).toBe('p fulfilled 200')
  })

  it('4행(다 읽은 뒤)은 실행이 아니라 표준 조건과 프로미스 규칙이다: 이미 이행된 프로미스에 reject해도 효과가 없다', () => {
    expect(timingRows[3].evidence).toBe('표준의 readable 조건과 프로미스 규칙')
    expect(
      runExample(
        'new Promise((res, rej) => { res(1); rej(2); }).then((v) => console.log("f", v), (e) => console.log("r", e));',
      ),
    ).toEqual(['f 1'])
    expect(mdx).toContain(
      '이 경우는 어느 모델에서나 출력이 같아 실행 증거가 되지 않으므로 예제로 보이지 않았습니다.',
    )
  })
})

describe('가짜 서버 조건 표', () => {
  it('데이터 파일로 그리고 region 이름이 정한 값이며 meta의 resources와 같다', () => {
    expect(mdx).toContain('{serverRows.map((row) => (')
    expect(mdx).toContain(
      'aria-label="가짜 서버 조건 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
    expect(serverRows).toHaveLength(2)
    for (const r of serverRows) for (const v of Object.values(r)) noBacktick(v)
    const delays = concept.examples.flatMap((e) =>
      'resources' in e && e.resources
        ? e.resources.map((r) => {
            const { status = 200, delayMs = 0 } = r as { status?: number; delayMs?: number }
            return { path: r.path, status, delay: delayMs }
          })
        : [],
    )
    // 예제 2(500ms)와 예제 3(0ms)
    expect(delays).toEqual([
      { path: '/data.json', status: 200, delay: 500 },
      { path: '/data.json', status: 200, delay: 0 },
    ])
    expect(serverRows.map((r) => [r.path, r.status, r.delay, r.body, r.used])).toEqual([
      ['/data.json', '200', '0ms', 'data.json', '예제 3, 확인용 실행'],
      ['/data.json', '200', '500ms', 'data.json', '예제 2'],
    ])
  })

  it('data.json 코드 블록을 파일에서 가져온다', () => {
    expect(mdx).toContain('```json file=./examples/data.json')
  })
})

// --- 표준 인용과 본문 주장 -------------------------------------------------------------------------------

describe('표준 인용', () => {
  it('인용은 2026-12-11에 읽은 문장 그대로이고 note는 규범 단계와 구별해 밝힌다', () => {
    expect(mdx).toContain('> If signal is aborted, then return.')
    expect(mdx).toContain('> Reject promise with error.')
    expect(mdx).toContain('> This is a no-op if promise has already fulfilled.')
    expect(mdx).toContain('> If listener’s signal is non-null and is aborted, then return.')
    expect(mdx).toContain('규범 단계는 다음 문장입니다.')
    expect(mdx).toContain('바로 아래에는 비규범 note가 있습니다.')
    expect(mdx).toContain('note는 풀이일 뿐 규칙이 아닙니다.')
    const noop = mdx.split('\n\n').findIndex((p) => p.startsWith('> This is a no-op'))
    const reject = mdx.split('\n\n').findIndex((p) => p.startsWith('> Reject promise'))
    expect(noop - reject).toBe(2)
  })

  it('표준 인용은 이 네 문장뿐이고 단계 번호·변수 이름 표기가 없다', () => {
    const quotes = mdx.split('\n').filter((l) => l.startsWith('> '))
    expect(quotes).toHaveLength(4)
    expect(mdx).not.toMatch(/locallyAborted|processResponse|requestObject/)
  })
})

describe('본문 서술 조건', () => {
  const FORBIDDEN = [
    /테스트/,
    /\beval\b/,
    /\d+번 줄/,
    /연결을 끊/,
    /응답(이)? 오기 전/,
    /응답 (전|후)\b/,
    /요청을 취소/,
    /\bawait\b|\basync\b|\btry\b/,
    /for\.\.\.of|\.\.\.\w/,
    /메모리에|엔진이 저장/,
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

  it('줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적는다', () => {
    const rule =
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.'
    expect(mdx).toContain(rule)
    expect(mdx.split(rule)).toHaveLength(2)
    expect(mdx.indexOf(rule)).toBeGreaterThan(mdx.indexOf('## 예제'))
    expect(mdx.indexOf(rule)).toBeLessThan(mdx.indexOf('### 예제 1:'))
    expect(mdx).not.toMatch(/\d+번 줄/)
    expect(mdx).not.toMatch(/(?<!출력 |\d|~)\d+(~\d+)?번째 줄/)
  })

  it('"응답을 받은 뒤"는 첫머리에서 fetch 프로미스가 이행된 뒤로 정의하고 경계는 이행 여부라고 쓴다', () => {
    const intro = mdx.split('## 동작 원리')[0]
    expect(intro).toContain(
      '이 페이지에서 "응답을 받은 뒤"는 fetch 프로미스가 `Response`로 이행된 뒤를 뜻합니다. 예제에서는 `then` 콜백 안이 그 시점입니다. 네트워크 응답이 도착했는지가 아니라 프로미스가 이행됐는지가 기준입니다.',
    )
    expect(mdx).toContain(
      '여기서 경계는 네트워크 응답이 도착했는지가 아니라 프로미스가 이행됐는지입니다.',
    )
    // 본문에서 "응답을 받은 뒤"는 정의 이후 제목·모델 이름·정의된 뜻으로만 쓴다(Callout 제목 포함 전체를 센다)
    for (const p of mdx.split('\n\n')) {
      if (!p.includes('응답을 받은 뒤')) continue
      expect(p, p.slice(0, 30)).toMatch(
        /이 페이지에서|모델 3|확인용 실행|응답을 받은 뒤의 abort|응답을 받고|<Callout|\? 이행|응답을 받은 뒤\(/,
      )
    }
  })

  it('"abort()하면 프로미스가 거부된다"는 항상 pending 조건과 함께 쓴다(Callout 제목에서만 조건 없이)', () => {
    expect(mdxBody).not.toMatch(/abort\(\)하면 fetch 프로미스가 거부된다/)
    expect(mdx).toContain('프로미스가 아직 pending일 때만 그렇습니다.')
    expect(mdx).toContain(
      'fetch 프로미스가 아직 pending이면 `abort()`가 부르는 단계 안에서 프로미스를 사유로 거부합니다(예제 2).',
    )
  })

  it('"오류 상태" 서술은 모두 readable 조건과 함께 있다', () => {
    const paras = mdx.split('\n\n').filter((p) => p.includes('오류 상태'))
    expect(paras.length).toBeGreaterThan(0)
    for (const p of paras) expect(p).toContain('readable')
  })

  it('네트워크 동작을 단정하지 않고 표준 단계의 순서로만 쓴다', () => {
    expect(mdx).toContain(
      '이것은 표준이 정한 단계의 순서이고, 실제 네트워크에서 무슨 일이 있었는지는 이 페이지가 다루지 않습니다.',
    )
    expect(mdx).toContain('요청을 보내는 fetch 알고리즘을 부르기 전의 일입니다.')
  })

  it('pending이지만 응답이 도착한 경우는 표준 문장으로만 밝히고 예제로 만들지 않는다', () => {
    expect(mdx).toContain(
      '그래서 네트워크 응답이 도착했어도 프로미스를 이행하는 단계가 아직 돌지 않았다면 `abort()`가 프로미스를 거부합니다.',
    )
    expect(mdx).toContain('예제로 만들지 않고 표준의 문장으로만 밝힙니다(단순화 목록).')
  })

  it('본문이 이미 도착했는지는 확인하지 않았다고 밝히고 Streams 표준으로 풀어 쓰지 않는다', () => {
    expect(mdx).toContain('도착했는지를 따로 확인한 것은 아닙니다.')
    expect(mdx).toContain('그 이유를 Streams 표준으로 풀어 쓰지 않고')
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
    expect(first).toBe(
      '`fetch(url, { signal })`가 돌려준 프로미스가 이행된 뒤에 `abort()`하면 프로미스는 이행된 그대로이고, 아직 다 읽지 않은 본문을 읽는 `json()`이 중단 사유로 거부됩니다.',
    )
    const withoutLinks = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    expect(withoutLinks.replace(/[`*_]/g, '').trim()).toBe(withoutLinks.replace(/`/g, '').trim())
    expect(first).not.toMatch(/[*_]/)
    expect(mdx).not.toContain('**')
  })

  it('필수 링크가 본문에 있다(DOMException은 링크로, 뒤 순서 개념은 본문에서 풀지 않는다)', () => {
    for (const [slug, name] of [
      ['fetch', 'fetch'],
      ['promise', '프로미스'],
      ['dom-exception', 'DOMException'],
      ['microtask-queue', '마이크로태스크 큐'],
      ['event-propagation-delegation', '이벤트 전파와 위임'],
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

  it('끼운 문장 뒤의 지시어 확인: 확인용 실행 문장 바로 다음 문장이 "이때·이렇게"로 시작하지 않는다', () => {
    for (const seg of mdx.split('확인용 실행:').slice(1)) {
      const rest = seg.split(/(?<=입니다\.)\s+/)[1] ?? ''
      expect(rest.startsWith('이때') || rest.startsWith('이렇게'), rest.slice(0, 20)).toBe(false)
    }
    // 규범 note 소개 문장 뒤에도 지시어로 시작하는 문장이 없다
    for (const seg of mdx.split('note는 풀이일 뿐 규칙이 아닙니다.').slice(1)) {
      expect(seg.trimStart().startsWith('이'), seg.slice(0, 20)).toBe(true) // 다음 문장은 "이미 이행된…"으로 시작
      expect(seg.trimStart().startsWith('이때')).toBe(false)
    }
  })

  it('본문의 확인용 실행 표시가 두 곳이고 각각 정한 문장이다', () => {
    expect(mdx.split('확인용 실행').length - 1).toBeGreaterThanOrEqual(2)
    expect(mdx.split('확인용 실행:')).toHaveLength(2)
  })

  it('"응답이 도착한 뒤" 같은 응답 도착 기준은 이행 여부와 함께만 쓴다', () => {
    for (const p of mdx.split('\n\n')) {
      if (!/응답이 도착|응답이 .*도착했/.test(p)) continue
      expect(p, p.slice(0, 40)).toMatch(/이행/)
    }
  })

  it('예제 절 첫머리에 가짜 서버 조건·지연이 숨은 조건이라고 밝힌다', () => {
    expect(mdx).toContain('예제 코드만 봐서는 알 수 없는 숨은 조건이라 아래 표에 보입니다.')
    expect(mdx).toContain(
      '정확한 ms는 주장하지 않고, 지연이 중단 시점보다 길다는 순서만 조건입니다.',
    )
  })
})

describe('흔한 오해', () => {
  it('Callout이 네 개이고 제목이 정한 값이다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)">/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      'abort()하면 fetch 프로미스가 거부된다',
      '응답을 받은 뒤의 abort()는 아무 효과가 없다',
      'signal 옵션은 등록할 때만 본다',
      'abort()를 다시 부르면 사유가 바뀌고 이벤트가 다시 난다',
    ])
  })

  it('각 Callout이 반박 근거(예제 출력 줄)와 모델을 든다', () => {
    const bodies = [...mdx.matchAll(/<Callout[^>]*>([\s\S]*?)<\/Callout>/g)].map((m) => m[1])
    expect(bodies).toHaveLength(4)
    expect(bodies[0]).toContain('p fulfilled 200')
    expect(bodies[0]).toContain('모델 3B')
    expect(bodies[1]).toContain('json rejected AbortError true')
    expect(bodies[1]).toContain('모델 3A')
    expect(bodies[2]).toContain('count 1 2')
    expect(bodies[2]).toContain('late 0')
    for (const id of ['4A', '4B', '4C']) expect(bodies[2]).toContain(`모델 ${id}`)
    expect(bodies[3]).toContain('모델 5A')
    expect(bodies[3]).toContain('사유도 이벤트도 처음 그대로입니다')
  })
})

// --- 다른 개념과의 연결 ------------------------------------------------------------------------------------

describe('다른 개념과의 연결', () => {
  const fetchMdx = readFileSync(join(dir, '..', 'fetch', 'content.mdx'), 'utf8')
  const domExceptionMdx = readFileSync(join(dir, '..', 'dom-exception', 'content.mdx'), 'utf8')
  const link = '[AbortController](/concepts/abort-controller)'

  it('fetch 본문이 새 페이지로 링크하고 본문 오류 상태는 아직 다 읽지 않았을 때로 한정한다', () => {
    expect(fetchMdx).toContain(`요청 중단(${link})`)
    expect(fetchMdx).toContain(
      '이미 이행됐으면 `p`는 그대로 두고, 본문을 아직 다 읽지 않았으면 본문을 오류 상태로 만듭니다. 중단하는 예제는 [AbortController](/concepts/abort-controller)에서 다룹니다.',
    )
  })

  it('dom-exception 본문이 fetch 중단의 AbortError를 새 페이지로 가리킨다', () => {
    expect(domExceptionMdx).toContain(
      `프로미스 거부로 받는 \`DOMException\`(fetch를 중단해 받는 AbortError는 ${link}에서 다룹니다)`,
    )
  })

  it('네 개념의 meta가 이 개념을 related로 가리키고 simplifications가 개념 이름으로 연결한다', () => {
    for (const other of [
      fetchConcept,
      domExceptionConcept,
      eventPropagationConcept,
      preventDefaultConcept,
    ]) {
      expect(other.related, other.slug).toContain('abort-controller')
    }
    expect(fetchConcept.simplifications).toContain(
      '요청 옵션(method·headers·body·redirect 등), CORS는 다루지 않으며, 예제는 모두 기본 옵션으로 요청합니다. 요청 중단(AbortController)은 AbortController 개념에서 다룹니다.',
    )
    expect(domExceptionConcept.simplifications.join('\n')).toContain(
      '프로미스 거부로 받는 DOMException(fetch를 중단해 받는 AbortError는 AbortController 개념에서 다룹니다)',
    )
    expect(eventPropagationConcept.simplifications).toContain(
      'once, passive 같은 리스너 등록 옵션은 다루지 않고, signal 옵션은 AbortController 개념에서 다룹니다.',
    )
    expect(preventDefaultConcept.simplifications).toContain(
      'handleEvent 메서드를 가진 객체 리스너, returnValue와 cancelBubble의 setter는 다루지 않습니다. signal 옵션은 AbortController 개념에서 다룹니다.',
    )
  })
})
