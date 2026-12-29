import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept } from './meta'
import { creationRows, resultRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 비교 표, 확인용 코드를 실제로 실행한다. 사용자 정의 요소는
// 호스트 동작이라 Node에는 없다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection.split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const lineRefs = (text: string) => [...text.matchAll(/(\d+)행/g)].map((m) => Number(m[1]))

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
  const source = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  return {
    example: Number(body.match(/question="예제 (\d+)/)![1]),
    choices: JSON.parse(runInNewContext(`JSON.stringify(${source})`)) as string[],
    answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
    explanation: body.match(/explanation="([^"]*)"/)![1],
  }
})

// 찾을 글자가 정확히 한 번 있어야 바꾼다.
const rep = (source: string, ...pairs: [string, string][]) =>
  pairs.reduce((s, [from, to]) => {
    expect(s.split(from).length, from).toBe(2)
    return s.replace(from, () => to)
  }, source)

// name은 "결과와 이유"의 모델 이름, why는 퀴즈 해설의 "~ 생각할 때" 앞 구절, output은 " / "로 이은 출력.
type Model = { id: string; name: string; why: string; source: () => string; output: string }

const m = (id: string, name: string, why: string, source: () => string, output: string): Model => ({
  id,
  name,
  why,
  source,
  output,
})

const DEF = "customElements.define('x-card', Card);\n"
const LOG_ATTR = '    console.log(name, oldValue, newValue);'
const CREATE = "document.createElement('x-card')"
const CREATE_LINE = `const el = ${CREATE};`
const DETACHED = "document.createElement('div').append(el);\n"
const TO_Q = "document.getElementById('q').append(el);\n"

const MODELS: Model[] = [
  m(
    '1A',
    '등록해도 `new`할 수 없다는',
    'HTMLElement를 상속한 클래스는 등록해도 new할 수 없다고',
    () => rep(src(1), ['new Card().localName', 'new HTMLElement().localName']),
    'TypeError / true false / TypeError / true false',
  ),
  m(
    '1B',
    '등록하지 않아도 `new`할 수 있다는',
    '등록하지 않아도 new할 수 있다고',
    () =>
      rep(
        src(1),
        [
          'class Card extends HTMLElement {}\n',
          "class Card extends HTMLElement {}\nclass Any extends HTMLElement {}\ncustomElements.define('x-any', Any);\n",
        ],
        ['new Card().localName', "(new Any(), 'x-card')"],
      ),
    'x-card / true false / x-card / true false',
  ),
  m(
    '1C',
    '등록하면 연결되지 않은 요소도 바뀐다는',
    '등록하면 연결되지 않은 요소도 바뀐다고',
    () => rep(src(1), [DEF, `${DEF}customElements.upgrade(early);\n`]),
    'TypeError / true false / x-card / true true',
  ),
  m(
    '1D',
    '등록 전의 요소는 `HTMLElement`가 아니라는',
    '등록 전의 요소는 HTMLElement가 아니라고',
    () => rep(src(1), [`early = ${CREATE}`, "early = document.createElementNS(null, 'x-card')"]),
    'TypeError / false false / x-card / true false',
  ),
  m(
    '2A',
    '새 요소로 바꿔 끼운다는',
    '등록하면 새 요소로 바꿔 끼운다고',
    () =>
      rep(src(2), [
        DEF,
        `a.remove();\n${DEF}document.body.append(new Card());\ndocument.body.lastChild.id = 'a';\n`,
      ]),
    'define / constructor false / defined / false 1 false false / constructor false / true',
  ),
  m(
    '2B',
    '스크립트가 끝난 뒤 업그레이드한다는',
    '업그레이드가 스크립트가 끝난 뒤라고',
    () => rep(src(2), [DEF, "queueMicrotask(() => customElements.define('x-card', Card));\n"]),
    'define / defined / true 1 false false / false / constructor true / constructor false',
  ),
  m(
    '2C',
    '연결되지 않은 요소도 바로 업그레이드한다는',
    '연결되지 않은 요소도 바로 업그레이드된다고',
    () => rep(src(2), [DEF, `${DEF}customElements.upgrade(b);\n`]),
    'define / constructor true / constructor false / defined / true 1 true true / true',
  ),
  m(
    '2D',
    '이미 만든 요소는 바뀌지 않는다는',
    '이미 만든 요소는 바뀌지 않는다고',
    () => rep(src(2), [DEF, "customElements.define('x-other', Card);\n"]),
    'define / defined / true 1 false false / false',
  ),
  m(
    '3A',
    '파서가 자식까지 만든 뒤 생성자를 부른다는',
    '파서가 자식까지 만든 뒤 생성자를 부른다고',
    () =>
      rep(src(3), [
        '</script>\n<x-card>글</x-card>',
        "document.currentScript.insertAdjacentHTML('afterend', '<x-card>글</x-card>');\n</script>",
      ]),
    'constructor 1 / connected 1 / next / constructor 1 / connected 1 / 1',
  ),
  m(
    '3B',
    '`connectedCallback`은 자식까지 만든 뒤 불린다는',
    'connectedCallback은 자식까지 만든 뒤 불린다고',
    () =>
      rep(src(3), [
        "  connectedCallback() {\n    console.log('connected', this.childNodes.length);",
        "  connectedCallback() {\n    console.log('connected', 1);",
      ]),
    'constructor 1 / connected 1 / next / constructor 0 / connected 1 / 1',
  ),
  m(
    '3C',
    '업그레이드에서도 자식이 없다는',
    '업그레이드에서도 자식이 없다고',
    () => rep(src(3), ['<body>\n<x-card>글</x-card>', '<body>\n<x-card></x-card>']),
    'constructor 0 / connected 0 / next / constructor 0 / connected 0 / 1',
  ),
  m(
    '3D',
    '등록보다 앞에 있는 요소는 그대로라는',
    '등록보다 앞에 있는 요소는 그대로라고',
    () =>
      rep(
        src(3),
        ['<body>\n<x-card>글</x-card>', '<body>\n<x-other>글</x-other>'],
        ['[1].childNodes', '[0].childNodes'],
      ),
    'next / constructor 0 / connected 0 / 1',
  ),
  m(
    '4A',
    '모든 어트리뷰트에 불린다는',
    '모든 어트리뷰트에 불린다고',
    () => rep(src(4), ["['name'];", "['name', 'color'];"]),
    'constructor / name null 가 / color null red / connected / set / name 가 가 / color red blue / name 가 null / end',
  ),
  m(
    '4B',
    '값이 달라질 때만 불린다는',
    '값이 달라질 때만 불린다고',
    () =>
      rep(src(4), [
        LOG_ATTR,
        '    if (oldValue !== newValue) console.log(name, oldValue, newValue);',
      ]),
    'constructor / name null 가 / connected / set / name 가 null / end',
  ),
  m(
    '4C',
    '처음부터 있던 어트리뷰트에는 불리지 않는다는',
    '처음부터 있던 어트리뷰트에는 불리지 않는다고',
    () =>
      rep(src(4), [LOG_ATTR, '    if (oldValue !== null) console.log(name, oldValue, newValue);']),
    'constructor / connected / set / name 가 가 / name 가 null / end',
  ),
  m(
    '4D',
    '스크립트가 끝난 뒤 모아서 불린다는',
    '스크립트가 끝난 뒤 모아서 불린다고',
    () =>
      rep(src(4), [LOG_ATTR, '    queueMicrotask(() => console.log(name, oldValue, newValue));']),
    'constructor / connected / set / end / name null 가 / name 가 가 / name 가 null',
  ),
  m(
    '5A',
    '옮길 때는 불리지 않는다는',
    '옮길 때는 불리지 않는다고',
    () => rep(src(5), [TO_Q, '']),
    'constructor / div / connected p / p / q / disconnected false',
  ),
  m(
    '5B',
    '문서에 넣을 때마다 생성자가 다시 실행된다는',
    '문서에 넣을 때마다 생성자가 다시 실행된다고',
    () =>
      rep(src(5), [
        "    console.log('connected', this.parentNode.id);",
        "    console.log('constructor');\n    console.log('connected', this.parentNode.id);",
      ]),
    'constructor / div / constructor / connected p / p / disconnected true / constructor / connected q / q / disconnected false',
  ),
  m(
    '5C',
    '연결되지 않은 요소에 넣어도 불린다는',
    '연결되지 않은 요소에 넣어도 connectedCallback이 불린다고',
    () => rep(src(5), [DETACHED, `${DETACHED}el.connectedCallback();\n`]),
    'constructor / connected  / div / connected p / p / disconnected true / connected q / q / disconnected false',
  ),
  m(
    '5D',
    '`disconnectedCallback`은 떼어 낸 직후 불린다는',
    'disconnectedCallback이 떼어 낸 직후 불린다고',
    () => rep(src(5), [TO_Q, `el.remove();\n${TO_Q}`]),
    'constructor / div / connected p / p / disconnected false / connected q / q / disconnected false',
  ),
  m(
    '6A',
    '어디서나 자식이 생긴다는',
    '어디서나 자식이 생긴다고',
    () => rep(src(6), [CREATE, 'new Card()']),
    '1 / 1 / true 1',
  ),
  m(
    '6B',
    '`createElement`가 오류를 던진다는',
    'createElement가 오류를 던진다고',
    () =>
      rep(
        src(6),
        [CREATE, `${CREATE};\n  throw new DOMException('', 'NotSupportedError')`],
        ["  console.log('error', event.error.name);\n", ''],
      ),
    '1 / 1 / catch NotSupportedError',
  ),
  m(
    '6C',
    '자식만 버려지고 `Card`로 만들어진다는',
    '자식만 버려지고 Card로 만들어진다고',
    () => rep(src(6), [CREATE_LINE, 'const el = new Card();\n  el.replaceChildren();']),
    '1 / 1 / true 0',
  ),
  m(
    '6D',
    '오류가 보고되어도 `Card`로 만들어진다는',
    '오류가 보고되어도 Card로 만들어진다고',
    () => rep(src(6), [CREATE_LINE, `${CREATE};\n  const el = new Card();`]),
    '1 / 1 / error NotSupportedError / true 1',
  ),
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'custom-elements',
      395,
      'browser',
    ])
  })

  it('title·summary·tags에 "객체"가 없고 goals에 백틱이 없으며 summary는 160자 이하다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 8개이고 본문이 그 8개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'class-inheritance',
      'reflect-construct',
      'dom-manipulation',
      'script-async-defer',
      'template-element',
      'uncaught-exceptions',
      'dom-exception',
      'shadow-dom',
    ])
    const links = [...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])
    expect([...new Set(links)].sort()).toEqual([...concept.related].sort())
  })
})

describe('표와 퀴즈', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    expect(mdx).toContain('{resultRows.map((row) => (')
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('비교 표의 열 머리와 칸 순서', () => {
    const table = mdx.split('<Wide>')[1].split('</Wide>')[0]
    expect([...table.matchAll(/\{'([^']+)'\}/g)].map((x) => x[1])).toEqual([
      '만드는 방법',
      '자식 수',
      '어트리뷰트 a',
      'isConnected',
    ])
    expect(table).toContain('{creationRows.map((row) => (')
    const cells = table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(\w+)\}/g)
    expect([...cells].map((x) => x[1])).toEqual(['method', 'children', 'attribute', 'isConnected'])
  })

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
    const LINES: [number, string][][] = [
      [
        [14, 'console.log(make());'],
        [9, 'new Card()'],
        [16, 'early instanceof HTMLElement'],
        [15, `const early = ${CREATE}`],
        [17, "customElements.define('x-card', Card)"],
        [18, 'console.log(make());'],
        [19, `${CREATE} instanceof Card`],
      ],
      [
        [16, "console.log('define')"],
        [17, "customElements.define('x-card', Card)"],
        [13, 'this === a'],
        [18, "console.log('defined')"],
        [19, 'a.memo'],
        [8, 'a.memo = 1'],
        [9, `const b = ${CREATE}`],
        [20, 'document.body.append(b)'],
        [13, 'this === a'],
        [21, 'b instanceof Card'],
      ],
      [
        [16, "customElements.define('x-card', Card)"],
        [5, '<x-card>글</x-card>'],
        [10, "console.log('constructor'"],
        [13, "console.log('connected'"],
        [17, "console.log('next')"],
        [19, '<x-card>글</x-card>'],
        [21, '[1].childNodes.length'],
      ],
      [
        [20, "customElements.define('x-card', Card)"],
        [5, '<x-card name="가" color="red">'],
        [11, "console.log('constructor')"],
        [17, 'console.log(name, oldValue, newValue)'],
        [14, "console.log('connected')"],
        [8, "observedAttributes = ['name']"],
        [22, "console.log('set')"],
        [23, "setAttribute('name', '가')"],
        [24, "setAttribute('color', 'blue')"],
        [25, "removeAttribute('name')"],
        [26, "console.log('end')"],
      ],
      [
        [21, 'const el = new Card()'],
        [11, "console.log('constructor')"],
        [22, "document.createElement('div').append(el)"],
        [23, "console.log('div')"],
        [24, "getElementById('p').append(el)"],
        [14, "console.log('connected'"],
        [25, "console.log('p')"],
        [26, "getElementById('q').append(el)"],
        [17, "console.log('disconnected'"],
        [14, "console.log('connected'"],
        [27, "console.log('q')"],
        [28, 'el.remove()'],
        [17, "console.log('disconnected'"],
        [11, "console.log('constructor')"],
      ],
      [
        [18, "querySelector('x-card').childNodes.length"],
        [17, "customElements.define('x-card', Card)"],
        [5, '<x-card></x-card>'],
        [14, "this.append('글')"],
        [19, 'new Card().childNodes.length'],
        [21, CREATE],
        [7, "addEventListener('error'"],
        [9, "console.log('error'"],
        [22, 'el instanceof Card'],
        [24, "console.log('catch'"],
      ],
    ]
    for (const n of NUMBERS) {
      for (const [line, code] of LINES[n - 1]) {
        expect(src(n).split('\n')[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      expect(lineRefs(sectionOf(n)), `예제 ${n}`).toEqual(LINES[n - 1].map((x) => x[0]))
    }
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(lineRefs(outside)).toEqual([])
  })
})

describe('본문', () => {
  const prose = mdx
    .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
    .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')

  it.each([/새 요소로 바뀝니다/, /생성자에는 자식이 없/, /HTML을 읽으며/])('금지 표현 %s', (p) => {
    expect(prose).not.toMatch(p)
  })

  it('표준 인용이 정한 2개와 정확히 같다', () => {
    expect([...mdx.matchAll(/^> `(.*)`$/gm)].map((x) => x[1])).toEqual([
      "Let definition be the item in registry's custom element definition set with constructor equal to NewTarget. If there is no such item, then throw a TypeError.",
      'Effectively, they are delayed until "just before returning to user script".',
    ])
  })
})

const doc = (body: string) =>
  `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n${body}\n</body>\n</html>`
const s = (code: string) => `<script>${code}</script>`

// 비교 표: 행 이름으로 실행 코드를 찾는다.
const C_ROW = `class Card extends HTMLElement{constructor(){super();console.log([this.childNodes.length,this.getAttribute('a')??'-',this.isConnected].join(' '))}connectedCallback(){console.log('conn '+this.childNodes.length)}}`
const D = `customElements.define('x-card',Card);`
const M = `<x-card a="1">글</x-card>`
const MARK = "console.log('--');"
const T = `<template id="t">${M}</template>`
// 등록한 뒤에 만드는 방법
const AFTER_DEFINE: Record<string, string> = {
  'new Card()': doc(s(C_ROW + D + 'new Card()')),
  "document.createElement('x-card')": doc(s(C_ROW + D + CREATE)),
  '페이지의 HTML 파서': doc(s(C_ROW + D) + M),
  '문서에 연결된 div의 innerHTML': doc('<div id="d"></div>' + s(C_ROW + D + `d.innerHTML='${M}'`)),
  '연결되지 않은 div의 innerHTML': doc(
    s(C_ROW + D + `const v=document.createElement('div');v.innerHTML='${M}'`),
  ),
  '지금 문서에 속한 요소의 cloneNode(true)': doc(
    M + s(C_ROW + D + MARK + "document.querySelector('x-card').cloneNode(true)"),
  ),
  'document.importNode(t.content, true)': doc(
    T + s(C_ROW + D + MARK + 'document.importNode(t.content,true)'),
  ),
}
const CREATION_CODE: Record<string, string> = {
  ...AFTER_DEFINE,
  '등록할 때 문서에 있던 요소': doc(M + s(C_ROW + D)),
  '등록 전에 만들어 등록 뒤 문서에 넣은 요소': doc(
    s(
      C_ROW +
        `const e=${CREATE};e.setAttribute('a','1');e.append('글');` +
        D +
        MARK +
        'document.body.append(e)',
    ),
  ),
  't.content.cloneNode(true)를 문서에 넣기': doc(
    T + s(C_ROW + D + `const c=t.content.cloneNode(true);${MARK}document.body.append(c)`),
  ),
}

// 확인용 코드: 이름 -> [문서, 계획 부록에 적은 출력]
const TRY = `const t=(n,f)=>{try{console.log(n+' => '+f())}catch(e){console.log(n+' => throws '+e.name+' DOMException='+(e instanceof DOMException))}};`
const ON_ERROR = `addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name)});`
const C_D = `class Card extends HTMLElement{constructor(){super();console.log('ctor '+this.childNodes.length)}connectedCallback(){console.log('conn '+this.childNodes.length+' '+this.isConnected)}disconnectedCallback(){console.log('disc '+this.isConnected)}};`
const C_E =
  `class Card extends HTMLElement{static observedAttributes=['a'];constructor(){super();console.log('ctor '+[this.childNodes.length,this.getAttribute('a'),this.isConnected])}attributeChangedCallback(){console.log('attr '+[this.childNodes.length,this.getAttribute('a'),this.isConnected])}connectedCallback(){console.log('conn '+[this.childNodes.length,this.getAttribute('a'),this.isConnected])}};` +
  D
const APPENDS = `class Card extends HTMLElement{constructor(){super();this.append('자')}};${D}`
const EMPTY = `class Card extends HTMLElement{};`
const CONTENT = `document.getElementById("t").content`

const CONFIRM = {
  c_start: [
    doc(
      s(
        TRY +
          `class P extends HTMLElement{constructor(){console.log('start');super();console.log('end')}};t('new P',()=>new P().localName)`,
      ),
    ),
    ['start', 'new P => throws TypeError DOMException=false'],
  ],
  c_misc: [
    doc(
      '<x-card></x-card><xcard></xcard>' +
        s(
          TRY +
            `class Card extends HTMLElement{};t('x-card',()=>document.querySelector('x-card').constructor.name);t('xcard',()=>document.querySelector('xcard').constructor.name);t('new HTMLElement',()=>new HTMLElement());t('new HTMLDivElement',()=>new HTMLDivElement());t('proto before',()=>Object.getPrototypeOf(document.querySelector('x-card'))===HTMLElement.prototype);t('define xcard',()=>customElements.define('xcard',Card));t('define',()=>customElements.define('x-card',Card));t('proto after',()=>Object.getPrototypeOf(document.querySelector('x-card'))===Card.prototype);t('same name',()=>customElements.define('x-card',class extends HTMLElement{}));t('same class',()=>customElements.define('x-other',Card));class Sub extends Card{};t('new Sub',()=>new Sub());customElements.define('x-sub',Sub);t('new Sub after',()=>new Sub().localName);class Para extends HTMLParagraphElement{};t('define para',()=>customElements.define('x-para',Para));t('new Para',()=>new Para());t('get',()=>customElements.get('x-card')===Card)`,
        ),
    ),
    [
      'x-card => HTMLElement',
      'xcard => HTMLUnknownElement',
      'new HTMLElement => throws TypeError DOMException=false',
      'new HTMLDivElement => throws TypeError DOMException=false',
      'proto before => true',
      'define xcard => throws SyntaxError DOMException=true',
      'define => undefined',
      'proto after => true',
      'same name => throws NotSupportedError DOMException=true',
      'same class => throws NotSupportedError DOMException=true',
      'new Sub => throws TypeError DOMException=false',
      'new Sub after => x-sub',
      'define para => undefined',
      'new Para => throws TypeError DOMException=false',
      'get => true',
    ],
  ],
  c_upgrade: [
    doc(
      s(
        TRY +
          `const e=${CREATE};${EMPTY}${D}t('before',()=>e instanceof Card);customElements.upgrade(e);t('after',()=>(e instanceof Card)+' '+e.isConnected)`,
      ),
    ),
    ['before => false', 'after => true false'],
  ],
  c_captured: [
    doc(
      s(
        TRY +
          `let n=0;class Card extends HTMLElement{static get observedAttributes(){n++;return ['a']}connectedCallback(){console.log('old')}attributeChangedCallback(k){console.log('attr',k)}};${D}Card.prototype.connectedCallback=()=>console.log('new');const e=new Card();document.body.append(e);e.setAttribute('a','1');e.setAttribute('b','1');console.log(n);e.connectedCallback()`,
      ),
    ),
    ['old', 'attr a', '1', 'new'],
  ],
  c_nochildfix: [
    doc(
      s(
        `class Card extends HTMLElement{connectedCallback(){console.log('conn',this.childNodes.length)}}`,
      ) +
        `<x-card>글</x-card>` +
        s(D),
    ),
    ['conn 1'],
  ],
  c_attr_ctor: [
    doc(
      s(
        TRY +
          `addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name+' '+(e.error instanceof DOMException))});class Card extends HTMLElement{constructor(){super();this.setAttribute('a','1')}};${D}t('new',()=>new Card().getAttribute('a'));t('create',()=>${CREATE}.constructor.name)`,
      ),
    ),
    ['new => 1', 'error NotSupportedError true', 'create => HTMLUnknownElement'],
  ],
  c_ctor_parser: [
    doc(
      s(ON_ERROR + APPENDS) +
        '<x-card>글</x-card>' +
        s(
          `{const e=document.querySelector('x-card');console.log(e.constructor.name,e.textContent)}`,
        ),
    ),
    ['error NotSupportedError', 'HTMLUnknownElement 글'],
  ],
  c_ctor_inner: [
    doc(
      s(
        ON_ERROR +
          APPENDS +
          `const d=document.createElement('div');d.innerHTML='<x-card>글</x-card>';console.log(d.firstChild.constructor.name,d.textContent)`,
      ),
    ),
    ['Card 글자'],
  ],
  c_template: [
    doc(
      '<template id="t"><x-card>글</x-card></template>' +
        s(
          TRY +
            `class Card extends HTMLElement{connectedCallback(){console.log('connected')}};${D}t('contents',()=>${CONTENT}.firstChild instanceof Card);const cl=${CONTENT}.cloneNode(true);t('clone',()=>cl.firstChild instanceof Card);t('import',()=>document.importNode(${CONTENT},true).firstChild instanceof Card);document.body.append(cl);t('appended',()=>document.querySelector('x-card') instanceof Card)`,
        ),
    ),
    ['contents => false', 'clone => false', 'import => true', 'connected', 'appended => true'],
  ],
  c_same: [
    doc(
      '<div id="p"></div>' +
        s(
          `class Card extends HTMLElement{connectedCallback(){console.log('connected')}disconnectedCallback(){console.log('disconnected')}};${D}const e=new Card();p.append(e);console.log('--');p.append(e);console.log('--');p.innerHTML='';`,
        ),
    ),
    ['connected', '--', 'disconnected', 'connected', '--', 'disconnected'],
  ],
  c_failed_upgrade: [
    doc(
      '<x-card></x-card>' +
        s(
          `addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name+' '+e.error.message)});class Card extends HTMLElement{constructor(){super();throw new RangeError('x')}};${D}console.log('after define');const e=document.querySelector('x-card');console.log(e instanceof Card, e.matches(':defined'))`,
        ),
    ),
    ['error RangeError x', 'after define', 'true false'],
  ],
  d_open: [
    doc(
      '<x-card id="e">' +
        s(C_D + D) +
        '뒤글</x-card>' +
        s(`console.log('after '+document.getElementById('e').childNodes.length)`),
    ),
    ['ctor 1', 'conn 1 true', 'after 2'],
  ],
  d_tplInner: [
    doc(
      s(
        C_D +
          D +
          `const t=document.createElement('template');t.innerHTML='<x-card>a</x-card>';console.log(t.content.firstChild instanceof Card)`,
      ),
    ),
    ['false'],
  ],
  d_otherDoc: [
    doc(
      s(
        C_D +
          D +
          `const o=document.implementation.createHTMLDocument('');const d=o.createElement('div');d.innerHTML='<x-card>a</x-card>';console.log(d.firstChild instanceof Card)`,
      ),
    ),
    ['false'],
  ],
  d_moveDetached: [
    doc(
      s(
        C_D +
          D +
          `const e=new Card(),a=document.createElement('div'),b=document.createElement('div');a.append(e);b.append(e);console.log('-- to doc');document.body.append(e);console.log('-- to detached');a.append(e)`,
      ),
    ),
    ['ctor 0', '-- to doc', 'conn 0 true', '-- to detached', 'disc false'],
  ],
  d_noAttrCb: [
    doc(
      s(
        `let n=0;class A extends HTMLElement{static get observedAttributes(){n++;return ['a']}};customElements.define('x-a',A);console.log(n);class B extends HTMLElement{static get observedAttributes(){n++;return ['a']}attributeChangedCallback(){}};customElements.define('x-b',B);console.log(n)`,
      ),
    ),
    ['0', '1'],
  ],
  e_parserAttr: [doc(s(C_E) + M), ['ctor 0,,false', 'attr 0,1,false', 'conn 0,1,true']],
  e_upgradeAttr: [doc(M + s(C_E)), ['ctor 1,1,true', 'attr 1,1,true', 'conn 1,1,true']],
  e_write: [
    doc(s(C_E + `document.write('${M}')`)),
    ['ctor 0,,false', 'attr 0,1,false', 'conn 0,1,true'],
  ],
  e_reserved: [
    doc(
      s(
        `for(const n of ['font-face','annotation-xml','Card','card','x-Card','1-a','x-']){try{customElements.define(n,class extends HTMLElement{});console.log(n+' ok')}catch(e){console.log(n+' '+e.name)}}`,
      ),
    ),
    [
      'font-face SyntaxError',
      'annotation-xml SyntaxError',
      'Card SyntaxError',
      'card SyntaxError',
      'x-Card SyntaxError',
      '1-a SyntaxError',
      'x- ok',
    ],
  ],
  e_adjacentCtorChild: [
    doc(
      s(
        `class K extends HTMLElement{constructor(){super();this.append('자')}};customElements.define('x-k',K);document.body.insertAdjacentHTML('beforeend','<x-k></x-k>');console.log(document.querySelector('x-k') instanceof K)`,
      ),
    ),
    ['true'],
  ],
  // 아래는 부록 뒤에 더 확인한 것
  f_clone: [
    doc(
      s(
        APPENDS +
          `const c=new Card().cloneNode(true);console.log(c instanceof Card,c.childNodes.length)`,
      ),
    ),
    ['true 2'],
  ],
  f_ns: [
    doc(
      s(
        ON_ERROR +
          APPENDS +
          `const e=document.createElementNS('http://www.w3.org/1999/xhtml','x-card');console.log(e instanceof Card,e.constructor.name)`,
      ),
    ),
    ['error NotSupportedError', 'false HTMLUnknownElement'],
  ],
  g_upgradeDetached: [
    doc(s(`const e=${CREATE};e.setAttribute('a','1');` + C_E + 'customElements.upgrade(e)')),
    ['ctor 0,1,false', 'attr 0,1,false'],
  ],
  g_tplInDoc: [
    doc(
      '<template id="t"></template>' +
        s(
          C_D +
            D +
            `const e=document.getElementById('t');e.innerHTML='<x-card>a</x-card>';console.log(e.cloneNode(true).content.firstChild instanceof Card)`,
        ),
    ),
    ['false'],
  ],
  g_cloneDetached: [
    doc(
      s(
        C_ROW +
          D +
          `const d=document.createElement('div');d.innerHTML='${M}';${MARK}const c=d.cloneNode(true);console.log(d.ownerDocument===document,d.isConnected,c.firstChild instanceof Card)`,
      ),
    ),
    ['1 1 false', '--', '1 1 false', 'true false true'],
  ],
  g_innerOtherDoc: [
    doc(
      s(
        C_ROW +
          D +
          `const o=document.implementation.createHTMLDocument('');o.body.innerHTML='${M}';console.log(o.body.isConnected,o.body.firstChild instanceof Card)`,
      ),
    ),
    ['true false'],
  ],
  g_htmlElement: [
    doc(
      s(
        TRY +
          `customElements.define('x-html',HTMLElement);t('get',()=>customElements.get('x-html')===HTMLElement);t('new',()=>new HTMLElement())`,
      ),
    ),
    ['get => true', 'new => throws TypeError DOMException=false'],
  ],
  g_newTarget: [
    doc(
      s(
        TRY +
          EMPTY +
          D +
          `t('construct',()=>Reflect.construct(HTMLElement,[],Card) instanceof Card)`,
      ),
    ),
    ['construct => true'],
  ],
  // 단순화 목록에 적은 나머지 검사와, 생성자가 던진 예외
  g_nodeDocument: [
    doc(
      s(
        ON_ERROR +
          `const o=document.implementation.createHTMLDocument('');class Card extends HTMLElement{constructor(){super();o.adoptNode(this)}};${D}console.log(${CREATE}.constructor.name)`,
      ),
    ),
    ['error NotSupportedError', 'HTMLUnknownElement'],
  ],
  g_localName: [
    doc(
      s(
        ON_ERROR +
          `class B extends HTMLElement{};customElements.define('x-b',B);class Card extends HTMLElement{constructor(){super();return new B()}};${D}console.log(${CREATE}.constructor.name)`,
      ),
    ),
    ['error NotSupportedError', 'HTMLUnknownElement'],
  ],
  g_throw: [
    doc(
      s(
        ON_ERROR +
          TRY +
          `class Card extends HTMLElement{constructor(){super();throw new RangeError('x')}};${D}t('create',()=>${CREATE}.constructor.name);t('new',()=>new Card())`,
      ) +
        '<x-card></x-card>' +
        s(`console.log(document.querySelector('x-card').constructor.name)`),
    ),
    [
      'error RangeError',
      'create => HTMLUnknownElement',
      'new => throws RangeError DOMException=false',
      'error RangeError',
      'HTMLUnknownElement',
    ],
  ],
} satisfies Record<string, [string, string[]]>
type ConfirmName = keyof typeof CONFIRM

describe('Chromium 실행', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  const runAll = async (sources: string[]) => {
    const results: string[][] = []
    for (let i = 0; i < sources.length; i += 4) {
      results.push(
        ...(await Promise.all(
          sources
            .slice(i, i + 4)
            .map((source) =>
              runBrowserExample(browser, { kind: 'html', source, resources: [], settleMs: 0 }),
            ),
        )),
      )
    }
    return results
  }

  it('모든 <script>에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await runAll(
      NUMBERS.map((n) => {
        expect(src(n).match(/<script/g), `예제 ${n}`).toHaveLength(
          src(n).split('<script>\n').length - 1,
        )
        return src(n).replaceAll('<script>\n', '<script>"use strict";\n')
      }),
    )
    expect(outputs).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('오답 모델의 출력이 예상한 값이고, 퀴즈 선택지와 해설, 배제 문장이 그 값이다', async () => {
    const run = await runAll(MODELS.map((x) => x.source()))
    expect(MODELS).toHaveLength(24)
    const outputs = Object.fromEntries(MODELS.map((x, i) => [x.id, run[i].join(' / ')]))
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))

    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(2)
    const ORDINALS = ['첫', '두', '세', '네', '다섯']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )

      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델을 정한다.
      const { choices, answer, explanation } = quizzes[n - 1]
      const told = [
        ...explanation.matchAll(/(첫|두|세|네|다섯) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
      ].map((x) => ({ index: ORDINALS.indexOf(x[1]), why: x[2] }))
      expect(
        told.map((x) => x.index),
        `예제 ${n}`,
      ).toEqual([0, 1, 2, 3, 4].filter((i) => i !== answer))
      expect(told.map((x) => x.why).sort(), `예제 ${n}`).toEqual(models.map((x) => x.why).sort())
      const expected = [0, 1, 2, 3, 4].map((i) => {
        if (i === answer) return answerText(n)
        const why = told.find((x) => x.index === i)!.why
        return outputs[models.find((x) => x.why === why)!.id]
      })
      expect(choices, `예제 ${n}`).toEqual(expected)

      // 모델마다 실제와 갈리는 줄 하나를 값과 함께 적는다. 값이 빈칸으로 끝나는 줄은 말로 적는다.
      const cited = [
        ...sectionOf(n).matchAll(
          /^- (.*) 모델은 출력 (\d)번째 줄이 (?:`(.*)`|`(.*)` 뒤에 빈칸이 있는 줄)이므로 배제됩니다\.$/gm,
        ),
      ]
      expect(
        cited.map((c) => c[1]),
        `예제 ${n}`,
      ).toEqual(models.map((x) => x.name))
      models.forEach((x, i) => {
        const line = Number(cited[i][2]) - 1
        const value = cited[i][3] ?? `${cited[i][4]} `
        expect(value, x.id).toBe(outputs[x.id].split(' / ')[line])
        expect(value, x.id).not.toBe(expectedOf(n)[line])
      })
    }
  }, 30_000)

  it('비교 표의 세 칸이 Chromium 결과와 같다', async () => {
    const methods = creationRows.map((row) => row.method)
    expect([...methods].sort()).toEqual(Object.keys(CREATION_CODE).sort())
    const outputs = await runAll(methods.map((method) => CREATION_CODE[method]))
    const rows = methods.map((method, i) => {
      // '--' 뒤(없으면 처음)의 첫 줄이 생성자가 읽은 값이다.
      const [children, attribute, isConnected] = outputs[i][outputs[i].indexOf('--') + 1].split(' ')
      return { method, children, attribute, isConnected }
    })
    expect(rows).toEqual(creationRows)

    // 표 위 문장: 첫 행부터 importNode 행까지가 등록한 뒤에 만드는 경우다.
    const last = 'document.importNode(t.content, true)'
    expect(methods.slice(0, methods.indexOf(last) + 1).sort()).toEqual(
      Object.keys(AFTER_DEFINE).sort(),
    )
    expect(mdx).toContain(
      `\`${methods[0]}\`부터 \`${last}\`까지의 행은 등록한 뒤에 만드는 경우입니다`,
    )
  }, 30_000)

  it('확인용 코드의 결과가 같고, 본문 문장이 그 결과와 맞는다', async () => {
    const names = Object.keys(CONFIRM) as ConfirmName[]
    const run = await runAll(names.map((name) => CONFIRM[name][0] as string))
    const out = Object.fromEntries(names.map((name, i) => [name, run[i]])) as Record<
      ConfirmName,
      string[]
    >
    expect(out).toEqual(Object.fromEntries(names.map((name) => [name, CONFIRM[name][1]])))

    const has = (...sentences: string[]) => {
      for (const sentence of sentences) expect(mdx).toContain(sentence)
    }
    const code = (value: string | number) => `\`${value}\``
    // "이름 => 값" 줄에서 값, "throws X"면 X
    const val = (name: ConfirmName, key: string) =>
      out[name].find((line) => line.startsWith(`${key} => `))!.slice(key.length + 4)
    const thrown = (name: ConfirmName, key: string) => val(name, key).match(/^throws (\w+)/)![1]
    const is = (value: string) => value === 'true'

    has(
      `${code(out.c_start[0])}만 출력되고 ${code(thrown('c_start', 'new P'))}가 납니다`,
      `${code('new HTMLElement()')}는 등록과 무관하게 ${code(thrown('c_misc', 'new HTMLElement'))}입니다`,
      `${code('HTMLElement')} 자체를 ${code('define')}으로 등록해도 ${code('new HTMLElement()')}는 ${code(thrown('g_htmlElement', 'new'))}입니다`,
      `${code('new Sub()')}가 ${code(thrown('c_misc', 'new Sub'))}이고, ${code('Sub')}를 ${code(val('c_misc', 'new Sub after'))}로 등록하면 만들어집니다`,
      `등록은 되지만 ${code('new Para()')}는 ${code(thrown('c_misc', 'new Para'))}입니다`,
      `등록 전의 ${code('<x-card>')}는 ${code('constructor.name')}이 ${code(val('c_misc', 'x-card'))}이고, ${code('-')}가 없는 ${code('<xcard>')}는 ${code(val('c_misc', 'xcard'))}입니다`,
    )
    expect([val('c_misc', 'proto before'), val('c_misc', 'proto after')]).toEqual(['true', 'true'])
    has(
      `프로토타입은 ${code('define')} 전에는 ${code('HTMLElement.prototype')}이고 뒤에는 ${code('Card.prototype')}입니다`,
    )
    expect(thrown('c_misc', 'same class')).toBe(thrown('c_misc', 'same name'))
    has(`다시 등록하면 ${code(thrown('c_misc', 'same name'))}인 ${code('DOMException')}입니다`)

    const tried = new Map(out.e_reserved.map((line) => line.split(' ') as [string, string]))
    tried.set('xcard', thrown('c_misc', 'define xcard'))
    const rejected = ['xcard', 'Card', 'card', 'x-Card', '1-a', 'font-face', 'annotation-xml']
    expect(
      [...tried]
        .filter(([, r]) => r !== 'ok')
        .map(([name]) => name)
        .sort(),
    ).toEqual([...rejected].sort())
    const accepted = [...tried].filter(([, r]) => r === 'ok').map(([name]) => name)
    has(
      `${code('define')}에 ${rejected.map(code).join(', ')}을 주면 모두 ${code(tried.get('Card')!)}이고, ${accepted.map(code).join()}는 등록됩니다`,
    )

    has(`요소를 문서에 넣으면 ${out.c_captured[0] === 'old' ? '처음의' : '바꾼'} 콜백이 불립니다`)
    const [without, withCallback] = out.d_noAttrCb.map(Number)
    has(
      `없는 클래스를 등록하면 ${without === 0 ? '불리지 않고' : '불리고'}, 있는 클래스를 등록하면 ${['영', '한', '두'][withCallback - without]} 번 불립니다`,
    )

    const [after, connected] = val('c_upgrade', 'after').split(' ')
    has(
      `${code('e instanceof Card')}가 ${code(val('c_upgrade', 'before'))}이고, ${code('customElements.upgrade(e)')} 뒤에는 ${code(after)}이며 ${code('isConnected')}는 ${code(connected)}입니다`,
    )

    // e_* 의 줄은 "콜백 자식수,a,isConnected"
    const read = (line: string) => line.split(' ')[1].split(',')
    const [ctor, attr, conn] = out.e_parserAttr.map(read)
    expect(ctor[1]).toBe('')
    has(
      `생성자에서는 자식 ${code(ctor[0])}개에 어트리뷰트가 없습니다`,
      `${code('attributeChangedCallback')}에서는 자식 ${code(attr[0])}개, ${code('a')}는 ${code(attr[1])}, ${code('isConnected')}는 ${code(attr[2])}이고, ${code('connectedCallback')}에서는 ${code('isConnected')}가 ${code(conn[2])}가 되지만 자식은 아직 ${code(conn[0])}개입니다`,
    )
    expect(out.e_write).toEqual(out.e_parserAttr)
    has(`${code('document.write')}로 같은 마크업을 넣어도 같은 값입니다`)
    const CALLBACK: Record<string, string> = {
      ctor: '생성자',
      attr: code('attributeChangedCallback'),
      conn: code('connectedCallback'),
    }
    has(
      `업그레이드에서는 ${out.e_upgradeAttr.map((line) => CALLBACK[line.split(' ')[0]]).join(', ')}의 순서입니다`,
    )
    // 연결되지 않은 요소의 업그레이드에는 conn 줄이 없다.
    expect(out.g_upgradeDetached.map((line) => line.split(' ')[0])).toEqual(['ctor', 'attr'])
    has(
      `문서에 연결되지 않은 요소를 ${code('customElements.upgrade()')}로 업그레이드하면 ${CALLBACK.conn}은 불리지 않습니다`,
    )

    expect(out.d_open.slice(0, 2).map((line) => line.split(' ')[1])).toEqual(['1', '1'])
    has(
      `자식은 ${code('script')} 하나이고 파싱이 그 요소를 지난 뒤에는 ${code(out.d_open[2].split(' ')[1])}개입니다`,
      `${code(out.c_nochildfix[0].split(' ')[1])}이 출력됩니다`,
    )

    expect(is(val('c_template', 'contents'))).toBe(false)
    expect(out.d_tplInner).toEqual(['false'])
    expect(out.d_otherDoc).toEqual(['false'])
    // 연결된 다른 문서의 요소에서는 실행되지 않고, 연결되지 않은 지금 문서의 요소에서는 실행된다.
    expect(out.g_innerOtherDoc).toEqual(['true false'])
    const [cloned, clonedAttr, clonedConnected] = out.g_cloneDetached[2].split(' ')
    has(
      `를 복제하면, 생성자에서 자식은 ${code(cloned)}개, ${code('a')}는 ${code(clonedAttr)}, ${code('isConnected')}는 ${code(clonedConnected)}입니다`,
    )
    // ctor 줄이 없으므로 생성자가 실행되지 않았다.
    expect(out.g_tplInDoc).toEqual(['false'])
    has(`${code('template')}의 contents에 들어가는 요소의 생성자는 실행되지 않습니다`)
    has(
      `${code('define')} 뒤에도 ${code('Card')}의 인스턴스가 ${is(val('c_template', 'contents')) ? '됩니다' : '아닙니다'}. ${code('t.innerHTML')}로 채워도 같습니다`,
      `${code('x-card')}도 ${code('Card')}가 아닙니다`,
    )
    expect([is(val('c_template', 'clone')), is(val('c_template', 'appended'))]).toEqual([
      false,
      true,
    ])
    has(
      `복제본도 아직 ${code('Card')}가 아니고, ${code('document.body.append')}로 문서에 넣으면 업그레이드됩니다`,
    )
    expect(is(val('c_template', 'import'))).toBe(true)
    has(`넣지 않아도 바로 ${code('Card')}입니다`)

    // c_same의 두 번째 구간이 같은 부모에 다시 넣은 것
    expect(out.c_same.join(' ').split(' -- ')[1]).toBe('disconnected connected')
    has(`같은 부모에 다시 ${code('append')}해도 두 콜백이 불립니다`)
    expect(out.d_moveDetached.slice(0, 2)).toEqual(['ctor 0', '-- to doc'])
    has(
      `연결되지 않은 부모에서 연결되지 않은 부모로 옮기면 콜백이 없고, 문서에 연결된 자리에서 연결되지 않은 부모로 옮기면 ${code('disconnectedCallback')}만 불리며 ${code('isConnected')}는 ${code(out.d_moveDetached[4].split(' ')[1])}입니다`,
    )

    has(
      `${code('new')}로 만들면 ${code('a')}가 ${code(val('c_attr_ctor', 'new'))}이고, ${code('createElement')}로 만들면 오류가 보고되고 ${code(val('c_attr_ctor', 'create'))}가 나옵니다`,
    )
    const [parsedClass, parsedText] = out.c_ctor_parser[1].split(' ')
    has(`오류가 보고되고 그 요소는 ${code(parsedClass)}이며 글자는 ${code(parsedText)}입니다`)
    const [innerClass, innerText] = out.c_ctor_inner[0].split(' ')
    has(`${code(innerClass)}가 되고 글자는 ${code(innerText)}입니다`)
    expect(out.e_adjacentCtorChild).toEqual(['true'])
    has(`${code('insertAdjacentHTML')}로 넣은 요소도 그 클래스의 인스턴스입니다`)
    // 복제는 검사 없이 업그레이드되고, createElementNS도 검사하므로 본문은 범위를 한정한다.
    has(
      `${code('innerHTML')}로 넣은 요소와 복제본도 업그레이드되는 경로입니다`,
      `이 페이지에서 본 방법 가운데 이 검사는 ${code('createElement')}와 페이지의 HTML 파서에만 있습니다`,
    )
  }, 30_000)
})
