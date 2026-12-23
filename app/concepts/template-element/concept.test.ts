import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept } from './meta'
import { resultRows, targetRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 비교 표, 확인용 코드를 실제로 실행한다. template의 파싱과
// 노드 문서는 호스트 동작이라 Node에는 없다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection.split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const lineRefs = (text: string) =>
  [...new Set([...text.matchAll(/(\d+)행/g)].map((m) => Number(m[1])))].sort((a, b) => a - b)

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'template-element',
      378,
      'browser',
    ])
  })

  it('title·summary·tags에 "객체"가 없고 goals에 백틱이 없으며 summary는 160자 이하다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 7개이고 본문 링크는 모두 related 안에 있다', () => {
    expect(concept.related).toEqual([
      'dom-manipulation',
      'script-async-defer',
      'dom-tree-nodes',
      'live-html-collection',
      'event-propagation-delegation',
      'event-handler-scope',
      'custom-elements',
    ])
    const links = [...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1])
    expect(links.length).toBeGreaterThan(0)
    for (const slug of links) expect(concept.related).toContain(slug)
  })
})

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
  const source = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  return {
    example: Number(body.match(/question="예제 (\d+)/)![1]),
    choices: JSON.parse(runInNewContext(`JSON.stringify(${source})`)) as string[],
    answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
  }
})

describe('퀴즈와 표', () => {
  it('퀴즈가 예제마다 하나씩 있고 정답이 expectedOutput이며 정답 위치가 섞여 있다', () => {
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    for (const q of quizzes) expect(q.choices[q.answer]).toBe(answerText(q.example))
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(2)
  })

  it('결과 표의 행이 expectedOutput을 " / "로 이은 것과 같다', () => {
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows.map((r) => r.output)).toEqual(NUMBERS.map(answerText))
  })

  it('비교 표의 열 머리와 칸이 식, 자식, contents 순서다', () => {
    const table = mdx.split('<Wide>')[1].split('</Wide>')[0]
    expect([...table.matchAll(/\{'([^']+)'\}/g)].map((m) => m[1])).toEqual([
      '식',
      '자식',
      'contents',
    ])
    expect(table).toContain('{targetRows.map((row) => (')
    const cells = table.matchAll(/<t[hd][^>]*>\s*(?:<code>)?\{row\.(\w+)\}/g)
    expect([...cells].map((m) => m[1])).toEqual(['expression', 'child', 'contents'])
  })
})

describe('본문', () => {
  const prose = mdx
    .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
    .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')

  it.each([
    /복사/,
    /아무것도 실행되지 않/,
    /innerHTML`?만/,
    /테스트/,
    /script element를 다시 부릅니다/,
  ])('금지 표현 %s', (p) => {
    expect(prose).not.toMatch(p)
  })

  it('표준 인용이 정한 11개와 정확히 같다', () => {
    expect([...mdx.matchAll(/^> `(.*)`$/gm)].map((m) => m[1])).toEqual([
      'The template contents of a template element are not children of the element itself.',
      "Each Document not created by this algorithm thus gets a single Document to act as its proxy for owning the template contents of all its template elements, so that they aren't in a browsing context and thus remain inert (e.g. scripts do not run).",
      'If element is not connected, then return.',
      "The cloning steps for script elements given node, copy, and subtree are to set copy's already started to node's already started.",
      'For each node of staticNodeList: if node is connected, then run the post-connection steps with node.',
      "If the parser's script target document is the Document, then set the element's already started to true. (fragment case)",
      "Wait until element's node document is fully active.",
      "If document's browsing context is null, or document's active sandboxing flag set has its sandboxed scripts browsing context flag set, then return null.",
      "It is also possible, as a result of DOM manipulation, for a template element to contain Text nodes and element nodes; however, having any is a violation of the template element's content model, since its content model is defined as nothing.",
      'Setting innerHTML on a template element will replace all the nodes in its template contents rather than its children.',
      "If the node is a template element, then let the node instead be the template element's template contents (a DocumentFragment node).",
    ])
  })

  // [예제, 행, 그 행의 코드 조각]
  const LINES: [number, number, string][] = [
    [1, 5, '<div hidden>'],
    [1, 6, '<template id="t">'],
    [1, 9, "document.querySelectorAll('.x').length"],
    [1, 10, 't.content.childNodes.length'],
    [1, 11, "t.content.querySelectorAll('.x')"],
    [2, 10, 'list.append(t.content.cloneNode(true))'],
    [2, 11, 'list.append(t.content.cloneNode(true))'],
    [2, 13, 'list.append(t.content)'],
    [2, 15, 'list.append(t.content.cloneNode(true))'],
    [3, 8, "console.log('start')"],
    [3, 9, 't.content.cloneNode(true)'],
    [3, 10, "console.log('cloned')"],
    [3, 11, 'document.body.append(copy)'],
    [3, 12, "console.log('appended')"],
    [3, 13, 't.innerHTML = t.innerHTML'],
    [3, 14, 'document.body.append(t.content.cloneNode(true))'],
    [3, 15, "console.log('end')"],
    [4, 11, 'inert.defaultView === null'],
    [4, 12, 't.content.cloneNode(true)'],
    [4, 13, 'p.ownerDocument === inert'],
    [4, 14, 'document.body.append(p)'],
    [4, 15, 'p.ownerDocument === document'],
    [4, 16, 'document.importNode(t.content, true)'],
    [4, 17, 'q.ownerDocument === document'],
    [5, 10, 't.append(p)'],
    [5, 11, "document.querySelectorAll('.x').length"],
    [5, 12, 'console.log(t.innerHTML)'],
    [5, 13, "t.innerHTML = '<i>나</i><i>다</i>'"],
    [5, 15, "t.textContent = ''"],
    [6, 5, '<div id="d">'],
    [6, 6, '<template id="t">'],
    [6, 7, '<template id="u"><p>가</p>'],
    [6, 10, 'for (const id of'],
    [6, 14, 'rows.append('],
    [6, 15, 'console.log(rows.innerHTML)'],
  ]

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 모든 행 번호가 목록과 같다', () => {
    for (const [n, line, code] of LINES) {
      expect(src(n).split('\n')[line - 1], `예제 ${n} ${line}행`).toContain(code)
    }
    for (const n of NUMBERS) {
      expect(lineRefs(sectionOf(n)), `예제 ${n}`).toEqual(
        LINES.filter((x) => x[0] === n).map((x) => x[1]),
      )
    }
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(lineRefs(outside)).toEqual([])
  })

  it('"결과와 이유" 설명 문단의 값이 예제 출력과 같다', () => {
    // 배제 목록 위의 문단. 값은 expectedOutput의 줄을 공백으로 나눠 쓴다.
    const prose = (n: number) => sectionOf(n).split('\n- ')[0]
    const values = (n: number) => expectedOf(n).map((line) => line.split(' '))
    const pick = (value: string, yes: string, no: string) => (value === 'true' ? yes : no)
    const has = (n: number, ...sentences: string[]) => {
      for (const sentence of sentences) expect(prose(n), `예제 ${n}`).toContain(sentence)
    }

    const [[a], [child, content], [fromT, fromContent]] = values(1)
    has(
      1,
      `\`p\`만 걸려 \`${a}\`입니다`,
      `자식은 \`${child}\`개이고, 6행에 적은 \`p\`는 contents에 있어 \`${content}\`개입니다`,
      `\`t\`에서 부른 검색은 \`${fromT}\`개, \`t.content\`에서 부른 검색은 \`${fromContent}\`개입니다`,
    )

    const [first, second, third] = values(2)
    expect(second[1]).toBe('0')
    expect(third).toEqual(second)
    has(
      2,
      `\`li\`가 \`${first[0]}\`개 있고 contents에는 \`${first[1]}\`개가 남습니다`,
      `목록은 \`${second[0]}\`개가 되고 contents는 빕니다`,
      '값이 그대로입니다',
    )

    // 예제 3은 출력 단어와 그 단어를 찍는 행 번호를 본다.
    const [start, cloned, ran, appended, end] = expectedOf(3)
    const lineOf = (word: string) =>
      src(3)
        .split('\n')
        .findIndex((line) => line.startsWith(`console.log('${word}')`)) + 1
    has(
      3,
      `${lineOf(start)}행의 \`${start}\`입니다`,
      `뒤의 ${lineOf(cloned)}행`,
      `\`${ran}\`이고`,
      `출력 4번째 줄은 ${lineOf(appended)}행`,
      `${lineOf(end)}행의 \`${end}\`입니다`,
    )

    const [doc, clone, inserted, imported] = values(4)
    has(
      4,
      `지금 문서${pick(doc[0], '이고', '가 아니고')}(\`${doc[0]}\`)`,
      `${pick(doc[1], '같은', '다른')} 문서를 쓰며(\`${doc[1]}\`)`,
      `\`null\`${pick(doc[2], '입니다', '이 아닙니다')}(\`${doc[2]}\`)`,
      `contents와 ${pick(clone[0], '같은', '다른')} 문서에 속하고 연결되어 ${pick(clone[1], '있습니다', '있지 않습니다')}`,
      `지금 문서로 ${pick(inserted[0], '바뀌고', '바뀌지 않고')} ${pick(inserted[1], '연결됩니다', '연결되지 않습니다')}`,
      `지금 문서에 속${pick(imported[0], '하지만', '하지 않고')} 연결되어 ${pick(imported[1], '있습니다', '있지 않습니다')}`,
    )

    const [appendedCounts, , assigned, cleared] = values(5)
    const letter = expectedOf(5)[1].replace(/<[^>]*>/g, '')
    expect([appendedCounts[2], cleared[0]]).toEqual(['1', '0'])
    has(
      5,
      `자식 \`${appendedCounts[0]}\`개, contents의 노드 \`${appendedCounts[1]}\`개이고`,
      '자식으로 넣은 `p`가 걸립니다',
      `\`${letter}\`의 \`p\`가 나옵니다`,
      `자식은 그대로 \`${assigned[0]}\`개이고 contents의 노드는 \`${assigned[1]}\`개로 바뀝니다`,
      `자식만 비고 contents는 \`${cleared[1]}\`개가 남습니다`,
    )

    // 예제 6의 2·3번째 줄은 문단에 값 없이 서술로만 적혀 있다.
    const [inDiv, inTemplate, afterP] = expectedOf(6)
    expect(inTemplate).toContain('<tr>')
    expect(inTemplate).not.toContain('<tbody>')
    expect(afterP).not.toContain('<tr>')
    has(
      6,
      `\`${inDiv}\`만 남습니다`,
      '처음 시작 태그라 남고 `tbody`는 만들어지지 않습니다',
      '"in body"로 정해 `tr`과 `td` 태그가 무시됩니다',
    )
  })
})

const rep = (source: string, ...pairs: [string, string][]) =>
  pairs.reduce((s, [from, to]) => {
    expect(s, from).toContain(from)
    return s.replaceAll(from, () => to)
  }, source)

const DEF = "const t = document.getElementById('t');"
const DQ = "document.querySelectorAll('.x').length"

// template을 보통 요소로 바꾸고 content가 자기 자신을 가리키게 한다
const plain = (source: string, extra = '') => {
  const template = /<template id="t">([\s\S]*?)<\/template>/
  expect(source).toMatch(template)
  return rep(
    source.replace(template, (_, inner: string) => `<div id="t"${extra}>${inner}</div>`),
    [DEF, `${DEF}\nObject.defineProperty(t, 'content', { get() { return t; } });`],
  )
}

// contents를 다른 문맥에서 파싱한 결과로 바꾼다
const parsedAs = (tag: string) =>
  rep(src(6), [
    'for (const id of',
    `for (const id of ['t', 'u']) {
  const e = document.getElementById(id);
  const d = document.createElement('${tag}');
  d.innerHTML = id === 't' ? '<tr><td>1</td></tr>' : '<p>가</p><tr><td>1</td></tr>';
  e.content.replaceChildren(...d.childNodes);
}
for (const id of`,
  ])

// id, 본문의 모델 이름, 고친 예제, 출력(" / "로 이음), 퀴즈 선택지인지
type Model = { id: string; name: string; source: () => string; output: string; quiz: boolean }

const m = (id: string, name: string, source: () => string, output: string, quiz = true): Model => ({
  id,
  name,
  source,
  output,
  quiz,
})

const MODELS: Model[] = [
  m(
    '1A',
    '보통 자식인데 숨겨져서 못 찾는다는',
    () =>
      rep(plain(src(1), ' hidden'), [
        DQ,
        "[...document.querySelectorAll('.x')].filter((e) => e.getClientRects().length > 0).length",
      ]),
    '0 / 1 1 / 1 1',
  ),
  m(
    '1B',
    '자식인데 문서 검색만 건너뛴다는',
    () =>
      rep(plain(src(1), ' hidden'), [
        DQ,
        "[...document.querySelectorAll('.x')].filter((e) => !t.contains(e)).length",
      ]),
    '1 / 1 1 / 1 1',
  ),
  m(
    '1C',
    '문서 검색이 contents도 찾는다는',
    () => rep(src(1), [DQ, `${DQ} + t.content.querySelectorAll('.x').length`]),
    '2 / 0 1 / 0 1',
  ),
  m(
    '1D',
    '쓰기 전까지 글자로 둔다는',
    () => rep(src(1), [DEF, `${DEF}\nt.content.replaceChildren(t.innerHTML);`]),
    '1 / 0 1 / 0 0',
  ),
  m(
    '2A',
    'contents를 넣어도 남는다는',
    () => rep(src(2), ['list.append(t.content);', 'list.append(t.content.cloneNode(true));']),
    '4 2 / 6 2 / 8 2',
  ),
  m(
    '2B',
    '프래그먼트 자신이 자식 하나가 된다는',
    () =>
      rep(
        src(2),
        ['list.append(t.content.cloneNode(true));', "list.append(document.createElement('div'));"],
        ['list.append(t.content);', "list.append(document.createElement('div'));"],
      ),
    '2 2 / 3 2 / 4 2',
  ),
  m(
    '2C',
    '`cloneNode`도 원본을 옮긴다는',
    () => rep(src(2), ['t.content.cloneNode(true)', 't.content']),
    '2 0 / 2 0 / 2 0',
  ),
  m('3A', '파싱할 때 실행된다는', () => plain(src(3)), 'run / start / cloned / appended / end'),
  m(
    '3B',
    '넣어도 실행되지 않는다는',
    () =>
      rep(src(3), ["console.log('start');", "t.innerHTML = t.innerHTML;\nconsole.log('start');"]),
    'start / cloned / appended / end',
  ),
  m(
    '3C',
    '복제할 때 실행된다는',
    () =>
      rep(src(3), [
        'const copy = t.content.cloneNode(true);',
        'const copy = t.content.cloneNode(true).firstChild;\ndocument.body.append(copy);\ncopy.remove();',
      ]),
    'start / run / cloned / appended / end',
  ),
  m(
    '3D',
    '`innerHTML`로 다시 채워도 실행된다는',
    () => rep(src(3), ['t.innerHTML = t.innerHTML;\n', '']),
    'start / cloned / run / appended / run / end',
  ),
  m(
    '3E',
    '넣은 뒤 나중에 실행된다는',
    () =>
      rep(src(3), ['document.body.append(copy);', 'setTimeout(() => document.body.append(copy));']),
    'start / cloned / appended / end / run',
    false,
  ),
  m(
    '4A',
    'contents도 지금 문서에 속한다는',
    () =>
      rep(
        src(4),
        ['const inert = t.content.ownerDocument;', 'const inert = document;'],
        ['u.content.ownerDocument', 'document'],
        [
          'const p = t.content.cloneNode(true).firstChild;',
          'const p = document.importNode(t.content, true).firstChild;',
        ],
      ),
    'true true false / true false / true true / true false',
  ),
  m(
    '4B',
    '`template`마다 문서가 따로 있다는',
    () =>
      rep(src(4), ['u.content.ownerDocument', "document.implementation.createHTMLDocument('')"]),
    'false false true / true false / true true / true false',
  ),
  m(
    '4C',
    '`cloneNode` 복제본이 지금 문서에 속한다는',
    () => rep(src(4), ['t.content.cloneNode(true)', 'document.importNode(t.content, true)']),
    'false true true / false false / true true / true false',
  ),
  m(
    '4D',
    '`importNode`가 문서에 넣는다는',
    () =>
      rep(src(4), [
        'const q = document.importNode(t.content, true).firstChild;',
        'const q = document.importNode(t.content, true).firstChild;\ndocument.body.append(q);',
      ]),
    'false true true / true false / true true / true true',
  ),
  m(
    '4E',
    '넣어도 노드 문서가 그대로라는',
    () =>
      rep(
        src(4),
        ['document.body.append(p);', 'const before = p.ownerDocument;\ndocument.body.append(p);'],
        ['p.ownerDocument === document', 'before === document'],
      ),
    'false true true / true false / false true / true false',
    false,
  ),
  m(
    '5A',
    '`append`가 contents에 넣는다는',
    () => rep(src(5), ['t.append(p);', 't.content.append(p);']),
    '0 2 0 / <p class="x">가</p><p class="x"></p> / 0 2 / 0 2',
  ),
  m(
    '5B',
    '`innerHTML`이 자식을 읽고 쓴다는',
    () =>
      rep(
        src(5),
        [
          'console.log(t.innerHTML);',
          "console.log([...t.children].map((e) => e.outerHTML).join(''));",
        ],
        [
          "t.innerHTML = '<i>나</i><i>다</i>';",
          "t.replaceChildren(document.createElement('i'), document.createElement('i'));",
        ],
      ),
    '1 1 1 / <p class="x"></p> / 2 1 / 0 1',
  ),
  m(
    '5C',
    '`textContent`가 contents를 비운다는',
    () => rep(src(5), ["t.textContent = '';", "t.content.textContent = '';"]),
    '1 1 1 / <p class="x">가</p> / 1 2 / 1 0',
  ),
  m(
    '5D',
    '`template`의 자식도 검색에 안 걸린다는',
    () =>
      rep(src(5), [
        DQ,
        "[...document.querySelectorAll('.x')].filter((e) => !e.closest('template')).length",
      ]),
    '1 1 0 / <p class="x">가</p> / 1 2 / 0 2',
  ),
  m('6A', '`div`처럼 파싱한다는', () => parsedAs('div'), '1 / 1 / <p>가</p>1 / 1'),
  m(
    '6B',
    '적은 그대로 남는다는',
    () =>
      rep(src(6), [
        'for (const id of',
        `document.getElementById('u').content.replaceChildren(...['p', 'tr'].map((n) => document.createElement(n)));
document.getElementById('u').content.firstChild.textContent = '가';
document.getElementById('u').content.lastChild.innerHTML = '<td>1</td>';
for (const id of`,
      ]),
    '1 / <tr><td>1</td></tr> / <p>가</p><tr><td>1</td></tr> / <tr><td>1</td></tr>',
  ),
  m(
    '6C',
    '`table`처럼 `tbody`를 만든다는',
    () => parsedAs('table'),
    '1 / <tbody><tr><td>1</td></tr></tbody> / <p>가</p><tbody><tr><td>1</td></tr></tbody> / <tbody><tr><td>1</td></tr></tbody>',
  ),
]

// 비교 표의 식과 실행 코드. read는 결과 문자열을 만드는 식, write는 '새'를 넣는 문장이다.
const TARGET_CODE: Record<string, { read: string } | { write: string }> = {
  't.childNodes': { read: "[...t.childNodes].map((n) => n.textContent).join('')" },
  't.content.childNodes': { read: "[...t.content.childNodes].map((n) => n.textContent).join('')" },
  "t.querySelectorAll('.x')": {
    read: "[...t.querySelectorAll('.x')].map((n) => n.textContent).join('')",
  },
  "t.content.querySelectorAll('.x')": {
    read: "[...t.content.querySelectorAll('.x')].map((n) => n.textContent).join('')",
  },
  "document.querySelectorAll('.x')": {
    read: "[...document.querySelectorAll('.x')].map((n) => n.textContent).join('')",
  },
  't.innerHTML 읽기': { read: 't.innerHTML' },
  't.outerHTML 읽기': { read: 't.outerHTML' },
  't.textContent 읽기': { read: 't.textContent' },
  't.append(새)': { write: "t.append('새')" },
  't.content.append(새)': { write: "t.content.append('새')" },
  "t.innerHTML = '<i>새</i>'": { write: "t.innerHTML = '<i>새</i>'" },
  "t.textContent = '새'": { write: "t.textContent = '새'" },
  "t.insertAdjacentHTML('beforeend', '<i>새</i>')": {
    write: "t.insertAdjacentHTML('beforeend', '<i>새</i>')",
  },
}

const template = (inner: string) => `<template id="t">${inner}</template>`

describe('Chromium 실행', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  const run = (source: string) =>
    runBrowserExample(browser, { kind: 'html', source, resources: [], settleMs: 0 })

  const runAll = async (sources: string[]) => {
    const results: string[][] = []
    for (let i = 0; i < sources.length; i += 6) {
      results.push(...(await Promise.all(sources.slice(i, i + 6).map(run))))
    }
    return results
  }

  // markup 문서에서 t, logs(console.log 기록), wait(ms)를 준비하고 body를 실행해 return 값을 받는다.
  const inPage = async <T>(markup: string, body: string): Promise<T> => {
    const page = await browser.newPage()
    try {
      await page.setContent(`<!doctype html><body>${markup}`)
      return (await page.evaluate(`(async () => {
        const t = document.getElementById('t');
        const logs = [];
        console.log = (...a) => logs.push(a.join(' '));
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const next = (el, type) => new Promise((r) => el.addEventListener(type, r, { once: true }));
        ${body}
      })()`)) as T
    } finally {
      await page.close()
    }
  }

  it('마지막 <script>에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await runAll(
      NUMBERS.map((n) => {
        const at = src(n).lastIndexOf('<script>\n')
        expect(at, `예제 ${n}`).toBeGreaterThan(-1)
        return `${src(n).slice(0, at)}<script>"use strict";\n${src(n).slice(at + 9)}`
      }),
    )
    expect(outputs).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('오답 모델의 출력이 예상한 값이고, 퀴즈 오답과 결과와 이유의 배제 줄이 그 값이다', async () => {
    const outputs = await runAll(MODELS.map((x) => x.source()))
    expect(MODELS).toHaveLength(24)
    expect(Object.fromEntries(MODELS.map((x, i) => [x.id, outputs[i].join(' / ')]))).toEqual(
      Object.fromEntries(MODELS.map((x) => [x.id, x.output])),
    )
    for (const n of NUMBERS) {
      const models = MODELS.filter((x) => x.id.startsWith(String(n)))
      expect(new Set([answerText(n), ...models.map((x) => x.output)]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
      expect([...quizzes[n - 1].choices].sort(), `예제 ${n}`).toEqual(
        [answerText(n), ...models.filter((x) => x.quiz).map((x) => x.output)].sort(),
      )
      // 모델마다 실제와 갈리는 줄 하나를 값과 함께 적는다.
      const cited = [
        ...sectionOf(n).matchAll(/^- (.*) 모델은 출력 (\d)번째 줄이 `(.*)`이므로 배제됩니다\.$/gm),
      ]
      expect(
        cited.map((c) => c[1]),
        `예제 ${n}`,
      ).toEqual(models.map((x) => x.name))
      models.forEach((x, i) => {
        const line = Number(cited[i][2]) - 1
        expect(cited[i][3], x.id).toBe(x.output.split(' / ')[line])
        expect(cited[i][3], x.id).not.toBe(expectedOf(n)[line])
      })
    }
  }, 60_000)

  it('비교 표의 두 칸이 Chromium 결과와 같다', async () => {
    expect(Object.keys(TARGET_CODE)).toEqual(targetRows.map((row) => row.expression))
    const rows = await Promise.all(
      Object.entries(TARGET_CODE).map(async ([expression, code]) => {
        const [child, contents] = await inPage<[string, string]>(
          template('<b class="x">안</b>'),
          `const own = document.createElement('b');
           own.className = 'x';
           own.textContent = '자';
           t.append(own);
           ${
             'read' in code
               ? // 읽는 행은 결과에 든 글자를 그 글자가 있는 열에 적는다.
                 `const r = ${code.read};
                  return ['자', '안'].map((c) => [...r].filter((x) => x === c).join(''));`
               : `${code.write};
                  return [[...t.childNodes].map((n) => n.textContent).join(''), t.content.textContent];`
           }`,
        )
        return { expression, child: child || '-', contents: contents || '-' }
      }),
    )
    expect(rows).toEqual(targetRows)
  }, 30_000)

  it('확인용 코드: contents의 생성, 부모, 표시, 복제, 중첩, 자식', async () => {
    const [created, orphan, shown, nested, childScript, detached] = await Promise.all([
      inPage<[number, string]>(
        '',
        `const n = document.createElement('template');
         n.innerHTML = '<tr><td>1</td></tr>';
         return [n.childNodes.length, n.content.firstChild.nodeName];`,
      ),
      inPage<[string, boolean]>(
        template('<p>a</p>'),
        'return [String(t.content.parentNode), t.content.isConnected];',
      ),
      inPage<[number, string]>(
        template('<p>a</p>'),
        `t.style.display = 'block';
         return [t.offsetHeight, String(document.querySelector('p'))];`,
      ),
      inPage<number[]>(
        template('<p>a</p><template><p>b</p></template>'),
        `const counts = [t.cloneNode().content.childNodes.length, t.cloneNode(true).content.childNodes.length];
         document.body.append(t.content.cloneNode(true));
         return [...counts, document.querySelectorAll('p').length];`,
      ),
      inPage<string[]>(
        template(''),
        `const make = (x) => {
           const s = document.createElement('script');
           s.textContent = "console.log('" + x + "')";
           return s;
         };
         t.content.append(make('contents'));
         console.log('1');
         t.append(make('child'));
         console.log('2');
         return logs;`,
      ),
      inPage<number[]>(
        '',
        `const n = document.createElement('template');
         n.append(document.createElement('p'));
         const before = document.querySelectorAll('p').length;
         document.body.append(n);
         return [before, document.querySelectorAll('p').length];`,
      ),
    ])

    expect(mdx).toContain(
      `요소의 \`childNodes.length\`는 \`${created[0]}\`이고 \`content.firstChild.nodeName\`은 \`"${created[1]}"\`입니다`,
    )
    expect(mdx).toContain(`부모가 \`${orphan[0]}\`이며 \`isConnected\`가 \`${orphan[1]}\`입니다`)
    expect(mdx).toContain(
      `\`t.offsetHeight\`는 \`${shown[0]}\`이고 \`document.querySelector('p')\`는 \`${shown[1]}\`입니다`,
    )
    expect(mdx).toContain(
      `\`t.cloneNode().content.childNodes.length\`는 \`${nested[0]}\`이고 \`t.cloneNode(true).content.childNodes.length\`는 \`${nested[1]}\`입니다`,
    )
    expect(mdx).toContain(
      `실행한 뒤 \`document.querySelectorAll('p').length\`는 \`${nested[2]}\`입니다`,
    )
    expect(childScript).toEqual(['1', 'child', '2'])
    expect(mdx).toContain(
      '`script`를 `t.content.append`하면 실행되지 않고, `t.append`하면 그 자리에서 실행됩니다',
    )
    expect(mdx).toContain(
      `\`document.querySelectorAll('p').length\`는 \`${detached[0]}\`이고, 그 \`template\`을 문서에 넣으면 \`${detached[1]}\`입니다`,
    )
  }, 30_000)

  it('확인용 코드: 리스너와 onclick', async () => {
    const markup = `<b onclick="console.log('attr')">x</b>`
    const [inContents, inDocument] = await inPage<[string[], string[]]>(
      template(markup),
      `const b = t.content.firstChild;
       b.addEventListener('click', () => console.log('listener'));
       b.click();
       const first = logs.splice(0);
       const copy = t.content.cloneNode(true).firstChild;
       document.body.append(copy);
       copy.click();
       return [first, logs];`,
    )
    expect(mdx).toContain(`\`${markup}\`의 \`b\`에`)
    expect(mdx).toContain(`\`click()\`하면 \`${inContents.join()}\`만 출력됩니다`)
    expect(mdx).toContain(
      `복제본을 \`document.body\`에 넣고 \`click()\`하면 \`${inDocument.join()}\`만 출력됩니다`,
    )
  }, 30_000)

  // onerror 어트리뷰트는 핸들러 자체가 막힐 수 있어 리스너로 센다.
  const IMG = '<img src="">'
  const LISTEN = "addEventListener('error', () => console.log('error'))"

  it('확인용 코드: img의 error 시점', async () => {
    const [cloned, imported] = await Promise.all([
      // append 뒤의 error는 이벤트를 기다린다.
      inPage<[string[], string[]]>(
        template(IMG),
        `const a = t.content.cloneNode(true);
         const img = a.firstChild;
         img.${LISTEN};
         await wait(100);
         const before = logs.slice();
         const failed = next(img, 'error');
         document.body.append(a);
         await failed;
         await wait(100);
         return [before, logs];`,
      ),
      // src=""의 error 태스크는 먼저 예약되므로 100ms 타이머보다 앞선다.
      inPage<string[]>(
        template(IMG),
        `const a = document.importNode(t.content, true);
         a.firstChild.${LISTEN};
         await wait(100);
         return logs;`,
      ),
    ])
    expect(cloned).toEqual([[], ['error']])
    expect(imported).toEqual(['error'])
    expect(mdx).toContain(`\`${IMG}\`를 contents에 적고`)
    expect(mdx).toContain(
      '`t.content.cloneNode(true)`의 복제본은 100ms를 기다려도 `error`가 나오지 않고, 지금 문서의 요소에 `append`한 뒤에 나옵니다',
    )
    expect(mdx).toContain('넣지 않아도 100ms 안에 `error`가 나옵니다')
  }, 30_000)

  it('확인용 코드: 연결되지 않은 div에 넣은 img, onclick, script', async () => {
    const [img, click, script] = await Promise.all([
      inPage<[string[], boolean]>(
        template(IMG),
        `const d = document.createElement('div');
         const a = t.content.cloneNode(true);
         a.firstChild.${LISTEN};
         const failed = next(a.firstChild, 'error');
         d.append(a);
         await failed;
         return [logs, d.isConnected];`,
      ),
      inPage<string[]>(
        template(`<b onclick="console.log('attr')">x</b>`),
        `const d = document.createElement('div');
         d.append(t.content.cloneNode(true));
         d.firstChild.click();
         return logs;`,
      ),
      inPage<string[]>(
        template("<script>console.log('run')</script>"),
        `const d = document.createElement('div');
         d.append(t.content.cloneNode(true));
         console.log('div');
         document.body.append(d);
         console.log('end');
         return logs;`,
      ),
    ])
    expect(img[0]).toEqual(['error'])
    expect(click).toEqual(['attr'])
    expect(script).toEqual(['div', 'run', 'end'])
    expect(mdx).toContain(
      `\`img\`의 \`error\`가 나오고, 그때 \`div\`의 \`isConnected\`는 \`${img[1]}\`입니다. \`click()\`하면 \`onclick\`도 실행됩니다`,
    )
    expect(mdx).toContain('`script`는 실행되지 않다가, 그 `div`를 문서에 넣을 때 실행됩니다')
  }, 30_000)

  it('확인용 코드: 파싱 방식과 shadowrootmode', async () => {
    const innerHTML = (markup: string) => inPage<string>(template(markup), 'return t.innerHTML;')
    const text = '가<tr><td>1</td></tr>'
    const style = '<style></style><tr><td>1</td></tr>'
    const td = '<td>1</td>'
    const col = '<col><tr><td>1</td></tr>'
    const shadow = '<div><template shadowrootmode="open"><p>a</p></template></div>'
    const [kept, inDiv, colOut, shadowOut] = await Promise.all([
      Promise.all([text, style, td].map(innerHTML)),
      inPage<string>(`<div id="d">${td}</div>`, "return document.getElementById('d').innerHTML;"),
      innerHTML(col),
      // 선언적 Shadow DOM은 문서 파싱에서 확인해야 해서 예제 실행기로 연다.
      run(
        `<!doctype html><body>${shadow}<script>console.log(document.querySelectorAll('template').length)</script>`,
      ),
    ])
    expect(kept).toEqual([text, style, td])
    expect(mdx).toContain(`\`${text}\`과 \`${style}\`을 적으면 그대로 남습니다`)
    expect(mdx).toContain(
      `\`${td}\`도 \`template\`에서는 남고, \`div\`에 적으면 \`${inDiv}\`만 남습니다`,
    )
    expect(mdx).toContain(`\`${col}\`을 적으면 \`col\`이 모드를 정해 \`${colOut}\`만 남습니다`)
    const assigned = await inPage<number>(
      '',
      `document.body.innerHTML = ${JSON.stringify(shadow)};
       return document.querySelectorAll('template').length;`,
    )
    expect(mdx).toContain(
      `문서에서 \`${shadow}\`를 파싱하면 \`document.querySelectorAll('template').length\`는 \`${shadowOut.join()}\`이고, 같은 마크업을 \`innerHTML\`로 넣으면 \`${assigned}\`입니다`,
    )
  }, 30_000)

  it('확인용 코드: browsing context가 없는 문서에 연결한 script', async () => {
    const [connected, noView, before, moved, after] = await inPage<
      [boolean, boolean, string[], [boolean, string[]], string[]]
    >(
      template("<script>console.log('run')</script>"),
      `const other = document.implementation.createHTMLDocument('');
       other.body.append(t.content.cloneNode(true));
       const script = other.body.firstChild;
       const connected = script.isConnected;
       const before = logs.slice();
       document.body.append(script);
       const moved = [script.ownerDocument === document && script.isConnected, logs.slice()];
       // 대조군: 같은 script의 새 복제본을 지금 문서에 넣는다.
       document.body.append(t.content.cloneNode(true));
       return [connected, other.defaultView === null, before, moved, logs];`,
    )
    expect([noView, before, moved, after]).toEqual([true, [], [true, []], ['run']])
    expect(mdx).toContain('`script`는 browsing context가 있는 문서에 연결되어야 합니다')
    expect(mdx).toContain(`\`script\`의 \`isConnected\`는 \`${connected}\`이지만 실행되지 않습니다`)
    expect(mdx).toContain('그 `script`를 나중에 지금 문서로 옮겨도 실행되지 않습니다')
  }, 30_000)

  it('확인용 코드: 중첩 template의 노드 문서', async () => {
    const [innerSame, outerSame] = await inPage<boolean[]>(
      template('<template><p>a</p></template>'),
      `const inner = t.content.firstChild;
       return [inner.ownerDocument === inner.content.ownerDocument, t.ownerDocument === t.content.ownerDocument];`,
    )
    expect([innerSame, outerSame]).toEqual([true, false])
    expect(mdx).toContain(
      'contents 안에 적은 `template`은 이미 이 별도의 문서에 속하므로, 자신의 contents와 노드 문서가 같습니다',
    )
  }, 30_000)

  it('확인용 코드: display: none인 요소와 후손의 검색', async () => {
    const [div, p, found] = await inPage<[string, string, boolean[]]>(
      '<div hidden><p>가</p></div>',
      `const div = document.querySelector('div');
       const p = document.querySelector('p');
       return [getComputedStyle(div).display, getComputedStyle(p).display, [div !== null, p !== null]];`,
    )
    expect(div).toBe('none')
    expect(p).not.toBe('none')
    expect(found).toEqual([true, true])
    expect(mdx).toContain('`display: none`인 요소와 그 후손도 검색에 걸립니다')
  }, 30_000)

  it('확인용 코드: 모드를 바꾸지 않는다는 태그를 tr 앞에 둔 결과', async () => {
    const tags = 'base basefont bgsound link meta noframes script style template title'.split(' ')
    const voids = ['base', 'basefont', 'bgsound', 'link', 'meta']
    // [본문에 적는 이름, tr 앞에 둘 마크업]
    const before: [string, string][] = [
      ['글자', '가'],
      ['주석', '<!--a-->'],
      ...tags.map((tag): [string, string] => [
        `\`${tag}\``,
        voids.includes(tag) ? `<${tag}>` : `<${tag}>${tag === 'title' ? 'a' : ''}</${tag}>`,
      ]),
    ]
    const results = await Promise.all(
      before.map(([, markup]) =>
        inPage<string>(template(`${markup}<tr><td>1</td></tr>`), 'return t.innerHTML;'),
      ),
    )
    const names = (stays: boolean) =>
      before.filter((_, i) => results[i].includes('<tr>') === stays).map(([name]) => name)
    const lost = names(false)
    const [text, ...kept] = names(true)

    expect(text).toBe('글자')
    expect(mdx).toContain(
      `표준에서 글자와 주석, ${before
        .slice(2)
        .map(([name]) => name)
        .join(', ')} 시작 태그는 이 모드를 바꾸지 않습니다`,
    )
    expect(mdx).toContain(`Chromium은 이 목록의 ${lost.join(', ')}에서 표준과 다릅니다`)
    expect(lost).toHaveLength(5)
    const listed = `${lost.join(', ').replaceAll('`', '')}이 표준과 다르게 처리되는 것은`
    expect(concept.simplifications.filter((x) => x.startsWith(listed))).toHaveLength(1)
    expect(mdx).toContain('나머지 네 태그도 `tr` 앞에 적으면 뒤의 `tr`이 남지 않습니다')
    expect(mdx).toContain(`${kept.join(', ')}을 앞에 적으면 표준대로 \`tr\`이 남습니다`)
    const title = before.findIndex(([name]) => name === '`title`')
    expect(mdx).toContain(
      `\`${before[title][1]}<tr><td>1</td></tr>\`을 적으면 \`${results[title]}\`이 됩니다`,
    )
  }, 30_000)

  it('첫 시작 태그별 삽입 모드 목록이 파싱 결과와 맞는다', async () => {
    const section = mdx.split('### 첫 시작 태그가')[1].split('\n### ')[0]
    expect(section.match(/^- .*$/gm)).toEqual([
      '- `caption`, `colgroup`, `tbody`, `tfoot`, `thead`는 "in table"',
      '- `col`은 "in column group"',
      '- `tr`은 "in table body"',
      '- `td`, `th`는 "in row"',
      '- 그 밖의 시작 태그는 "in body"',
    ])
    // [적은 것, 남는 것]: 모드마다 뒤따르는 태그의 처리가 다르다.
    const cases = [
      // in table: tr 앞에 tbody가 생긴다
      ['<caption>a</caption><tr></tr>', '<caption>a</caption><tbody><tr></tr></tbody>'],
      ['<tbody></tbody><tr></tr>', '<tbody></tbody><tbody><tr></tr></tbody>'],
      ['<colgroup></colgroup><tr></tr>', '<colgroup></colgroup><tbody><tr></tr></tbody>'],
      ['<thead></thead><tr></tr>', '<thead></thead><tbody><tr></tr></tbody>'],
      ['<tfoot></tfoot><tr></tr>', '<tfoot></tfoot><tbody><tr></tr></tbody>'],
      // in column group: tr이 무시된다
      ['<col><tr></tr>', '<col>'],
      // in table body: tbody 없이 tr이 남는다
      ['<tr></tr><tr></tr>', '<tr></tr><tr></tr>'],
      // in row: tr 시작 태그가 무시되고 td만 이어진다
      ['<td>1</td><tr><td>2</td>', '<td>1</td><td>2</td>'],
      ['<th>1</th><tr><th>2</th>', '<th>1</th><th>2</th>'],
      // in body: tr이 무시된다
      ['<p></p><tr></tr>', '<p></p>'],
    ]
    const results = await Promise.all(
      cases.map(([markup]) => inPage<string>(template(markup), 'return t.innerHTML;')),
    )
    expect(results).toEqual(cases.map((c) => c[1]))
  }, 30_000)
})
