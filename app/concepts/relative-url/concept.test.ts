import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser, Page } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as urlSearchParams } from '../url-search-params/meta'
import { concept } from './meta'
import { baseRows, inputRows, resultRows } from './tables'

// URL과 문서의 기준 주소는 호스트 API라 오답 모델, 표, 확인용 코드를 Chromium에서 실제로 실행한다.

const dir = import.meta.dirname
const read = (...path: string[]) => readFileSync(join(dir, ...path), 'utf8')
const mdx = read('content.mdx')
const exampleOf = (n: number) => concept.examples[n - 1]
const pageSrc = (n: number) => read('examples', exampleOf(n).file)
const out = (n: number): readonly string[] => exampleOf(n).expectedOutput
const answerText = (n: number) => out(n).join(' | ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string) => `\`${value}\``
const linksOf = (text: string) => [
  ...new Set([...text.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])),
]
const literal = (source: string): unknown =>
  JSON.parse(runInNewContext(`JSON.stringify(${source})`))

const quizzes = () =>
  [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((x) => {
    const body = x[1]
    return {
      example: Number(body.match(/question="예제 (\d+)/)![1]),
      // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
      choices: literal(body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]) as string[],
      answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
    }
  })

// 찾을 글자가 있어야 하고, 여러 번 나오면 모두 바꾼다.
const rep = (source: string, from: string, to: string) => {
  expect(source, from).toContain(from)
  return source.replaceAll(from, () => to)
}

// premise는 배제 문장의 "~ 생각하면" 앞 구절, subs는 계획 부록의 치환, output은 " | "로 이은 출력.
type Model = { id: string; premise: string; subs: [string, string][]; output: string }

const PATH = 'new URL(input, base).pathname'
const HREF = 'new URL(input, base).href'
const URLS = 'new URL(input, base);'
const ARGS = 'new URL(...args)'
const HOST = 'http://example.test'
const BASE_LINE = `${HOST}/ ${HOST}/x/y`

// "결과와 이유"에 나오는 순서다.
const MODELS: Model[] = [
  {
    id: '1A',
    premise: '기준 주소 뒤에 이어 붙인다고',
    subs: [[PATH, String.raw`new URL(base.replace(/\/$/, '') + '/' + input).pathname`]],
    output: '/a/b/c | /a/b/c | /a/b.html/c',
  },
  {
    id: '1B',
    premise: '기준에서는 호스트까지만 쓴다고',
    subs: [[PATH, "new URL('/' + input, base).pathname"]],
    output: '/c | /c | /c',
  },
  {
    id: '1C',
    premise: '확장자가 있어야 파일로 보고 없으면 폴더로 본다고',
    subs: [
      [
        PATH,
        String.raw`new URL(input, /\.\w+$|\/$/.test(new URL(base).pathname) ? base : base + '/').pathname`,
      ],
    ],
    output: '/a/b/c | /a/b/c | /a/c',
  },
  {
    id: '1D',
    premise: '마지막 이름을 입력으로 바꾸되 끝의 `/`는 무시한다고',
    subs: [[PATH, String.raw`new URL(input, base.replace(/\/$/, '')).pathname`]],
    output: '/a/c | /a/c | /a/c',
  },
  {
    id: '2A',
    premise: '맨 앞의 `/`도 기준 경로 안에서 읽는다고',
    subs: [
      [
        HREF,
        String.raw`(/^\/(?!\/)/.test(input) ? new URL(input.slice(1), base) : new URL(input, base)).href`,
      ],
    ],
    output: `${HOST}/a/c | http://c/d | https://c/d`,
  },
  {
    id: '2B',
    premise: '맨 앞의 `//`를 `/`와 같게 읽는다고',
    subs: [[HREF, String.raw`new URL(input.replace(/^\/\//, '/'), base).href`]],
    output: `${HOST}/c | ${HOST}/c/d | https://c/d`,
  },
  {
    id: '2C',
    premise: '기준을 주면 결과는 늘 기준의 호스트 안에 있다고',
    subs: [[HREF, 'new URL(new URL(input, base).pathname, base).href']],
    output: `${HOST}/c | ${HOST}/d | ${HOST}/d`,
  },
  {
    id: '3A',
    premise: '`?`나 `#`으로 시작해도 마지막 항목을 뺀다고',
    subs: [[URLS, "new URL(/^[?#]/.test(input) ? './' + input : input, base);"]],
    output: '["/a/b","",""] | ["/a/","?y=2",""] | ["/a/","","#k"] | ["/a/b","?x=/p/q",""]',
  },
  {
    id: '3B',
    premise: '적지 않은 부분은 모두 기준에서 가져온다고',
    subs: [
      [
        URLS,
        '((r, b) => { const u = new URL(r); if (!/[?]/.test(input)) u.search = b.search; if (!/#/.test(input)) u.hash = b.hash; return u })(new URL(input, base), new URL(base));',
      ],
    ],
    output:
      '["/a/b","?x=/p/q","#h"] | ["/a/b","?y=2","#h"] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q","#h"]',
  },
  {
    id: '3C',
    premise: '쿼리와 해시는 기준에서 가져오지 않는다고',
    subs: [
      [
        URLS,
        "((r) => { const u = new URL(r); if (!/[?]/.test(input)) u.search = ''; return u })(new URL(input, base));",
      ],
    ],
    output: '["/a/b","",""] | ["/a/b","?y=2",""] | ["/a/b","","#k"] | ["/a/b","",""]',
  },
  {
    id: '3D',
    premise: '빈 문자열은 기준 주소를 그대로 돌려준다고',
    subs: [[URLS, "new URL(input === '' ? base : input, base);"]],
    output:
      '["/a/b","",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q","#h"]',
  },
  {
    id: '3E',
    premise: '결과의 경로가 기준과 같으면 쿼리를 둔다고',
    subs: [
      [
        URLS,
        '((u, b) => { if (u.pathname === b.pathname && !/[?]/.test(input)) u.search = b.search; return u })(new URL(input, base), new URL(base));',
      ],
    ],
    output:
      '["/a/b","?x=/p/q",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q",""]',
  },
  {
    id: '3F',
    premise: '기준 문자열의 마지막 `/` 뒤를 잘라 내고 이어 붙인다고',
    subs: [
      [
        URLS,
        String.raw`new URL(/^\w/.test(input) ? base.split('#')[0].replace(/[^/]*$/, '') + input : input, base);`,
      ],
    ],
    output:
      '["/a/b","?x=/p/b",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q",""]',
  },
  {
    id: '4A',
    premise: '기준 전체를 폴더로 보고 거기서 `..`을 센다고',
    subs: [[PATH, "new URL(input, base + '/').pathname"]],
    output: '/a/b/c/d | /a/b/d | /a/b/ | /d',
  },
  {
    id: '4B',
    premise: '남는 `..`이 경로에 그대로 남는다고',
    subs: [[PATH, "(input.startsWith('../../..') ? '/../d' : new URL(input, base).pathname)"]],
    output: '/a/b/d | /a/d | /a/ | /../d',
  },
  {
    id: '4C',
    premise: '`..` 뒤에 `/`가 없으면 폴더가 아니라서 끝에 `/`가 없다고',
    subs: [
      [
        PATH,
        String.raw`((p) => input === '..' ? p.replace(/\/$/, '') : p)(new URL(input, base).pathname)`,
      ],
    ],
    output: '/a/b/d | /a/d | /a | /d',
  },
  {
    id: '5A',
    premise: '기준을 주지 않으면 지금 문서의 주소를 쓴다고',
    subs: [
      [ARGS, 'new URL(args[0], args.length > 1 ? new URL(args[1], location.href) : location.href)'],
    ],
    output: `${HOST}/c | ${HOST}/a/c | ${HOST}/example.test/c | ${HOST}/a/example.test/c | localhost:3000/c`,
  },
  {
    id: '5B',
    premise: '도메인처럼 보이면 `http`를 붙여 읽는다고',
    subs: [
      [
        ARGS,
        String.raw`new URL(/^[\w-]+(\.[\w-]+)+/.test(args[0]) ? 'http://' + args[0] : args[0], ...args.slice(1))`,
      ],
    ],
    output: `TypeError | TypeError | ${HOST}/c | ${HOST}/c | localhost:3000/c`,
  },
  {
    id: '5C',
    premise: '`localhost:3000`을 호스트와 포트로 읽는다고',
    subs: [
      [
        ARGS,
        "new URL(/^localhost:/.test(args[0]) ? 'http://' + args[0] : args[0], ...args.slice(1))",
      ],
    ],
    output: `TypeError | TypeError | TypeError | ${HOST}/a/example.test/c | http://localhost:3000/c`,
  },
  {
    id: '6A',
    premise: '`<base>`는 `#`으로 시작하는 링크를 바꾸지 않는다고',
    subs: [['top1.href);', "new URL('#top', location.href).href);"]],
    output: `${BASE_LINE} | ${HOST}/x/c ${HOST}/#top | ${HOST}/c | ${HOST}/x/c`,
  },
  {
    id: '6B',
    premise: '`<base>`가 `location`과, `location`을 기준으로 준 `new URL`도 바꾼다고',
    subs: [["new URL('c', location.href).href", "new URL('c', document.baseURI).href"]],
    output: `${BASE_LINE} | ${HOST}/x/c ${HOST}/x/y#top | ${HOST}/x/c | ${HOST}/x/c`,
  },
  {
    id: '6C',
    premise: '`<base>`의 주소 전체를 폴더로 본다고',
    subs: [
      ['console.log(page.href,', "console.log(document.baseURI + '/c',"],
      ["new URL('c', document.baseURI).href", "document.baseURI + '/c'"],
    ],
    output: `${BASE_LINE} | ${HOST}/x/y/c ${HOST}/x/y#top | ${HOST}/c | ${HOST}/x/y/c`,
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서('ok'는 정답).
const CHOICES = [
  ['1A', 'ok', '1B', '1D'],
  ['ok', '2B', '2A', '2C'],
  ['3E', '3B', 'ok', '3A'],
  ['4A', 'ok', '4C', '4B'],
  ['5A', '5B', '5C', 'ok'],
  ['6B', '6A', 'ok', '6C'],
]

// 확인용 코드(함수 본문). 계획 부록의 코드와 같다.
const CONFIRM_CODE = {
  segs: String.raw`return ['/a/b','/a/b/','/'].map((p)=>JSON.stringify(new URL('http://example.test'+p).pathname.slice(1).split('/'))).join(' ')`,
  dotsEnd: String.raw`return ['..?q=1','.#k','c.','...'].map((i)=>new URL(i,'http://example.test/a/b/').href).join(' ')`,
  abs: String.raw`return new URL('http://example.test/a/./b/../c').href+' '+new URL('http://example.test/../../c').href`,
  root: String.raw`return new URL('http://example.test').href+' '+new URL('c','http://example.test').href`,
  api: String.raw`return [['users','http://example.test/v1'],['/users','http://example.test/v1/'],['users','http://example.test/v1/']].map(([i,b])=>new URL(i,b).pathname).join(' ')`,
  scheme: String.raw`return new URL('//c/d','https://example.test/a').href+' '+new URL('//c/d','http://example.test/a').href+' '+new URL('/\\c','http://example.test/a/b').href`,
  origin: String.raw`const b='http://example.test/a/';return ['c','/c','//other.test/c','\\\\other.test/c','/\\other.test/c','https://other.test/c','https:other.test/c'].map((i)=>i+' '+(new URL(i,b).origin===new URL(b).origin)).join(', ')`,
  colon: String.raw`const u=new URL('localhost:3000/c');return JSON.stringify([u.protocol,u.host,u.pathname,u.origin])`,
  colonBase: String.raw`const f=(...a)=>{try{return new URL(...a).href}catch(e){return e.name}};return f('localhost:3000/a')+' '+f('c','localhost:3000/a')+' '+f('c','http://localhost:3000/a')+' '+f('#k','localhost:3000/a')`,
  ipLike: String.raw`return ['127.0.0.1:3000/c','1:2','a_b:c'].map((i)=>new URL(i,'http://example.test/a/b').href).join(' ')`,
  colonFix: String.raw`return new URL('./c:d','http://example.test/a/b').href+' '+new URL('c:d','http://example.test/a/b').href`,
  parse: String.raw`return URL.canParse('c')+' '+URL.parse('c')+' '+URL.canParse('c','http://example.test/a/b')+' '+URL.parse('c','http://example.test/a/b').href`,
  undef: String.raw`const f=(...a)=>{try{return new URL(...a).href}catch(e){return e.name}};return f('http://example.test/c',undefined)+' '+f('http://example.test/c',null)+' '+f('http://example.test/c','')+' '+f('c','')`,
  urlObj: String.raw`return new URL('c',new URL('/a/b','http://example.test')).href+' '+new URL('c',location).href`,
  dotInQuery: String.raw`return new URL('c?p=../d#../e','http://example.test/a/b').href`,
  trail: String.raw`return new URL('http://example.test/a').href===new URL('http://example.test/a/').href`,
  baseLate: String.raw`const a=document.createElement('a');a.setAttribute('href','c');document.body.append(a);const r=[a.href];const b=document.createElement('base');b.href='/x/';document.body.append(b);r.push(a.href);return r.join(' ')`,
  badHref: String.raw`const a=document.createElement('a');a.setAttribute('href','http://');return a.href+' '+URL.canParse('http://',document.baseURI)`,
  parts: String.raw`const f=(s)=>{const u=new URL(s);return [u.search,u.hash]};return JSON.stringify([f('http://example.test/a/b?x=1#h'),f('http://example.test/'),f('http://example.test/?#')])`,
  punct: String.raw`return [':c','@c'].map((i)=>new URL(i,'http://example.test/a/b').href).join(' ')`,
  strip: String.raw`return ['c\nd','c d','\u00a0c'].map((i)=>new URL(i,'http://example.test/a/b').href).join(' ')`,
  tab: String.raw`const b='http://example.test/a/',u=new URL('/\t/other.test/c',b);return u.href+' '+(u.origin===new URL(b).origin)`,
}

// 이름: [부록의 결과, 그 결과(를 나눈 조각)로 만든 본문 문장]
type ConfirmName = keyof typeof CONFIRM_CODE
const words = (r: string) => r.split(' ').map(c)
const CONFIRM: Record<ConfirmName, [string, (r: string) => string[]]> = {
  segs: ['["a","b"] ["a","b",""] [""]', (r) => [`나누면 ${words(r).join(', ')}입니다.`]],
  dotsEnd: [
    `${HOST}/a/?q=1 ${HOST}/a/b/#k ${HOST}/a/b/c. ${HOST}/a/b/...`,
    (r) => [
      `\`..?q=1\`, \`.#k\`, \`c.\`, \`...\`을 읽은 \`href\`는 차례로 ${words(r).join(', ')}였습니다.`,
    ],
  ],
  abs: [
    `${HOST}/a/c ${HOST}/c`,
    (r) => {
      const [a, b] = words(r)
      return [
        `\`new URL('http://example.test/a/./b/../c').href\`는 ${a}였고, \`new URL('http://example.test/../../c').href\`는 ${b}였습니다.`,
      ]
    },
  ],
  root: [
    `${HOST}/ ${HOST}/c`,
    (r) => {
      const [a, b] = words(r)
      return [
        `\`new URL('http://example.test').href\`는 ${a}이고, \`new URL('c', 'http://example.test').href\`는 ${b}였습니다.`,
      ]
    },
  ],
  api: [
    '/users /users /v1/users',
    (r) => {
      const [a, b, d] = words(r)
      return [
        `\`new URL('users', 'http://example.test/v1')\`은 ${a}, \`new URL('/users', 'http://example.test/v1/')\`은 ${b}, \`new URL('users', 'http://example.test/v1/')\`은 ${d}였습니다.`,
      ]
    },
  ],
  scheme: [
    'https://c/d http://c/d http://c/',
    (r) => {
      const [a, b, d] = words(r)
      return [
        `기준으로 \`/\\c\`를 읽은 \`href\`는 ${d}였습니다.`,
        `\`new URL('//c/d', 'https://example.test/a').href\`는 ${a}였고, \`new URL('//c/d', 'http://example.test/a').href\`는 ${b}였습니다.`,
      ]
    },
  ],
  origin: [
    String.raw`c true, /c true, //other.test/c false, \\other.test/c false, /\other.test/c false, https://other.test/c false, https:other.test/c false`,
    (r) => {
      const pairs = r.split(', ').map((x) => x.split(' '))
      const of = (v: string) => pairs.filter((x) => x[1] === v).map((x) => c(x[0]))
      return [
        `${of('true').join('와 ')}는 ${c('true')}였습니다. ${of('false').join(', ')}는 ${c('false')}였습니다.`,
      ]
    },
  ],
  colon: [
    '["localhost:","","3000/c","null"]',
    (r) => {
      const [protocol, , pathname, origin] = JSON.parse(r) as string[]
      return [
        `\`protocol\`은 ${c(protocol)}, \`host\`는 빈 문자열, \`pathname\`은 ${c(pathname)}, \`origin\`은 문자열 ${c(origin)}이었습니다.`,
      ]
    },
  ],
  colonBase: [
    'localhost:3000/a TypeError http://localhost:3000/c localhost:3000/a#k',
    (r) => {
      const [a, b, d, e] = words(r)
      return [
        `\`localhost:3000/a\`를 기준으로 \`#k\`를 읽은 \`href\`는 ${e}였습니다.`,
        `\`new URL('localhost:3000/a').href\`는 ${a}였고, \`new URL('c', 'localhost:3000/a')\`는 ${b}였고, \`new URL('c', 'http://localhost:3000/a').href\`는 ${d}였습니다.`,
      ]
    },
  ],
  ipLike: [
    `${HOST}/a/127.0.0.1:3000/c ${HOST}/a/1:2 ${HOST}/a/a_b:c`,
    (r) => [`차례로 ${words(r).join(', ')}였습니다.`],
  ],
  colonFix: [
    `${HOST}/a/c:d c:d`,
    (r) => {
      const [a, b] = words(r)
      return [
        `\`new URL('./c:d', 'http://example.test/a/b').href\`는 ${a}였고, \`new URL('c:d', 'http://example.test/a/b').href\`는 ${b}였습니다.`,
      ]
    },
  ],
  parse: [
    `false null true ${HOST}/a/c`,
    (r) => {
      const [a, b, d, e] = words(r)
      return [
        `\`URL.canParse('c')\`는 ${a}, \`URL.parse('c')\`는 ${b}이었습니다. \`URL.canParse('c', 'http://example.test/a/b')\`는 ${d}였고, \`URL.parse('c', 'http://example.test/a/b').href\`는 ${e}였습니다.`,
      ]
    },
  ],
  undef: [
    `${HOST}/c TypeError TypeError TypeError`,
    (r) => {
      const [a, nul, empty, both] = words(r)
      expect(empty).toBe(nul)
      return [
        `\`new URL('http://example.test/c', undefined).href\`는 ${a}였습니다. 같은 입력에 \`null\`을 주거나 \`''\`를 주면 ${nul}였고, \`new URL('c', '')\`도 ${both}였습니다.`,
      ]
    },
  ],
  urlObj: [
    `${HOST}/a/c ${HOST}/c`,
    (r) => {
      const [a, b] = words(r)
      return [
        `\`new URL('c', new URL('/a/b', 'http://example.test')).href\`는 ${a}였고, \`new URL('c', location).href\`는 ${b}였습니다.`,
      ]
    },
  ],
  dotInQuery: [
    `${HOST}/a/c?p=../d#../e`,
    (r) => [`\`new URL('c?p=../d#../e', 'http://example.test/a/b').href\`는 ${c(r)}였습니다.`],
  ],
  trail: [
    'false',
    (r) => [
      `\`new URL('http://example.test/a').href === new URL('http://example.test/a/').href\`는 ${c(r)}였습니다.`,
    ],
  ],
  baseLate: [
    `${HOST}/c ${HOST}/x/c`,
    (r) => {
      const [a, b] = words(r)
      return [
        `읽은 \`href\`는 ${a}였고, \`href\`가 \`/x/\`인 \`<base>\`를 더 넣은 뒤에는 ${b}였습니다.`,
      ]
    },
  ],
  badHref: [
    'http:// false',
    (r) => {
      const [a, b] = words(r)
      return [
        `\`href\` 프로퍼티는 ${a}였고, \`URL.canParse('http://', document.baseURI)\`는 ${b}였습니다.`,
      ]
    },
  ],
  parts: [
    '[["?x=1","#h"],["",""],["",""]]',
    (r) => {
      const [[search, hash]] = JSON.parse(r) as string[][]
      return [`\`?\`와 \`#\`까지 붙인 ${c(search)}과 ${c(hash)}를 돌려주고`]
    },
  ],
  punct: [
    `${HOST}/a/:c ${HOST}/a/@c`,
    (r) => [`\`:c\`와 \`@c\`를 읽은 \`href\`는 차례로 ${words(r).join(', ')}였습니다.`],
  ],
  strip: [
    `${HOST}/a/cd ${HOST}/a/c%20d ${HOST}/a/%C2%A0c`,
    (r) => [
      `\`'c\\nd'\`, \`'c d'\`, \`'\\u00a0c'\`를 읽은 \`href\`는 차례로 ${words(r).join(', ')}였습니다.`,
    ],
  ],
  tab: ['http://other.test/c false', (r) => [`\`'/\\t/other.test/c'\`도 ${words(r)[1]}였습니다.`]],
}

// 응답을 여러 개 두는 확인용 코드의 문서와 스크립트. 계획 부록과 같다.
const page = (head: string, body: string) =>
  `<!doctype html><html lang="ko"><head><meta charset="utf-8">${head}</head><body>${body}</body></html>`
const L = '<a href="c"></a>'
const B = '<base href="/x/y">'
const ADD_BASE = "const b=document.createElement('base');b.href='/x/y';document.head.append(b)"
const BOTH = "import('./dep.js').then((m)=>[m.u,new Request('./dep.js').url].join(' '))"
const DOCS: Record<string, string> = {
  '/withbase': page(B, L),
  '/a/rel': page('<base href="p/q"><base href="/z/">', L),
  '/a/form': page(B, '<form></form><form action=""></form><form action="c"></form><a href=""></a>'),
  '/a/submit': page(B, '<form action=""><input name="q" value="1"></form>'),
  '/a/script': page('', `${L}<script src="/js/app.js"></script>`),
  '/a/module': page('', `${L}<script type="module" src="/js/m.js"></script>`),
  '/a/dyn': page('', '<script src="/js/dyn.js"></script>'),
  '/a/inline': page(B, "<script>window.r=import('./dep.js').then((m)=>m.u)</script>"),
  '/a/late': page('', `<script>${ADD_BASE};window.r=${BOTH}</script>`),
  '/a/latemodule': page(
    '',
    `<script type="module">window.r=${BOTH}</script><script>${ADD_BASE}</script>`,
  ),
  '/a/samebase': page('<base href="/a/samebase#zz">', L),
}
const JS: Record<string, string> = {
  '/x/w.js': 'postMessage(location.href)',
  '/w/d/worker.js': "postMessage(new Request('c').url)",
  '/js/app.js':
    "window.r=fetch('c').then((x)=>[document.querySelector('a').href,new Request('c').url,x.url].join(' '))",
  '/js/dyn.js': `window.r=${BOTH}`,
  '/js/m.js': "import {u} from './dep.js';window.r=[new Request('c').url,u].join(' ')",
  '/js/dep.js': 'export const u=import.meta.url',
  '/x/dep.js': 'export const u=import.meta.url',
  '/a/dep.js': 'export const u=import.meta.url',
}

async function routed(p: Page) {
  const go = (path: string) => p.goto(HOST + path)
  const at = async <T>(path: string, expression: string) => {
    await go(path)
    return (await p.evaluate(expression)) as T
  }
  const pageSlash: string[] = []
  for (const path of ['/a/b', '/a/b/', '/a/b?x=1#h']) {
    pageSlash.push(await at<string>(path, "document.querySelector('a').href"))
  }
  const pushState = await at<string[]>(
    '/a/b',
    "(()=>{const a=document.querySelector('a');const r=[a.href];history.pushState(null,'','/m/n/');r.push(a.href,document.baseURI);return r})()",
  )
  const fetchBase = await at<string>('/withbase', "fetch('c').then(r=>r.url)")
  const workerFile = await at<string>(
    '/withbase',
    "new Promise(r=>{new Worker('w.js').onmessage=e=>r(e.data)})",
  )
  const baseSelf = await at<string[]>(
    '/a/rel',
    "[document.baseURI,document.querySelector('a').href]",
  )
  const formAction = await at<string[]>(
    '/a/form',
    "[...[...document.forms].map(f=>f.action),document.querySelector('a').href]",
  )
  await go('/a/submit')
  await Promise.all([p.waitForURL('**/*?q=1'), p.evaluate('document.forms[0].submit()')])
  const submit = p.url()
  const external = await at<string>('/a/script', 'window.r')
  const dynamicImport = [
    await at<string>('/a/dyn', 'window.r'),
    await at<string>('/a/inline', 'window.r'),
  ]
  const lateBase = [await at<string>('/a/late', 'window.r')]
  await go('/a/latemodule')
  await p.waitForFunction('window.r')
  lateBase.push((await p.evaluate('window.r')) as string)
  await go('/a/module')
  await p.waitForFunction('window.r')
  const module = (await p.evaluate('window.r')) as string
  const worker = await at<string>(
    '/a/b',
    "new Promise(r=>{new Worker('/w/d/worker.js').onmessage=e=>r(e.data)})",
  )
  const css = (await p.evaluate(
    "new Promise(r=>{const l=document.createElement('link');l.rel='stylesheet';l.href='/s/t/main.css';l.onload=()=>{const q=document.createElement('p');document.body.append(q);r(getComputedStyle(q).backgroundImage)};document.head.append(l)})",
  )) as string
  const click = async (path: string) => {
    await go(path)
    await p.evaluate(
      "window.same=true;const a=document.querySelector('a');a.setAttribute('href','#top');a.click()",
    )
    await p.waitForURL('**/*#top')
    await p.waitForLoadState()
    return [p.url(), await p.evaluate('window.same===true')] as [string, boolean]
  }
  const hashClick = [await click('/withbase'), await click('/a/b'), await click('/a/samebase')]
  return {
    pageSlash,
    pushState,
    fetchBase,
    workerFile,
    baseSelf,
    formAction,
    submit,
    external,
    dynamicImport,
    lateBase,
    module,
    worker,
    css,
    hashClick,
  }
}

const ROUTED = {
  pageSlash: [`${HOST}/a/c`, `${HOST}/a/b/c`, `${HOST}/a/c`],
  pushState: [`${HOST}/a/c`, `${HOST}/m/n/c`, `${HOST}/m/n/`],
  fetchBase: `${HOST}/x/c`,
  workerFile: `${HOST}/x/w.js`,
  baseSelf: [`${HOST}/a/p/q`, `${HOST}/a/p/c`],
  formAction: [`${HOST}/a/form`, `${HOST}/a/form`, `${HOST}/x/c`, `${HOST}/x/y`],
  submit: `${HOST}/a/submit?q=1`,
  external: `${HOST}/a/c ${HOST}/a/c ${HOST}/a/c`,
  dynamicImport: [`${HOST}/js/dep.js ${HOST}/a/dep.js`, `${HOST}/x/dep.js`],
  lateBase: [`${HOST}/a/dep.js ${HOST}/x/dep.js`, `${HOST}/a/dep.js ${HOST}/x/dep.js`],
  module: `${HOST}/a/c ${HOST}/js/dep.js`,
  worker: `${HOST}/w/d/c`,
  css: `url("${HOST}/s/t/c.png")`,
  hashClick: [
    [`${HOST}/x/y#top`, false],
    [`${HOST}/a/b#top`, true],
    [`${HOST}/a/samebase#top`, true],
  ],
}

// 실행한 값으로 만든 본문 문장.
const routedSentences = (r: Awaited<ReturnType<typeof routed>>) => {
  const [slash, slashEnd, slashQuery] = r.pageSlash.map(c)
  const [before, after, baseURI] = r.pushState.map(c)
  const [selfBase, selfLink] = r.baseSelf.map(c)
  const [none, empty, relative, emptyLink] = r.formAction.map(c)
  const external = [...new Set(r.external.split(' '))]
  expect(external).toHaveLength(1)
  const [request, dep] = words(r.module)
  const [imported, requested] = words(r.dynamicImport[0])
  const [lateImport, lateRequest] = words(r.lateBase[0])
  expect(r.lateBase[1]).toBe(r.lateBase[0])
  const [withBase, noBase, sameBase] = r.hashClick.map(([url, same]) => ({
    url: c(url),
    opened: same ? '열리지 않았습니다' : '열렸습니다',
  }))
  return [
    `\`http://example.test/a/b\`로 열면 링크의 \`href\` 프로퍼티는 ${slash}였고, \`http://example.test/a/b/\`로 열면 ${slashEnd}였습니다. \`http://example.test/a/b?x=1#h\`로 열면 ${slashQuery}였습니다.`,
    `\`href\`를 읽었고 ${before}였습니다. \`history.pushState(null, '', '/m/n/')\` 뒤에는 ${after}였고, \`document.baseURI\`는 ${baseURI}였습니다.`,
    `\`fetch('c')\`가 돌려준 응답의 \`url\`은 ${c(r.fetchBase)}였습니다.`,
    `\`document.baseURI\`는 ${selfBase}였고, \`<a href="c">\`의 \`href\`는 ${selfLink}였습니다.`,
    `\`new Worker('w.js')\`가 연 워커의 \`location.href\`는 ${c(r.workerFile)}였습니다.`,
    `차례로 ${none}, ${empty}, ${relative}였습니다.`,
    `\`<a href="">\`의 \`href\` 프로퍼티는 ${emptyLink}였습니다.`,
    `주소는 ${c(r.submit)}이 되었습니다.`,
    `\`<a href="c">\`의 \`href\`와 같은 ${c(external[0])}였습니다.`,
    `\`dep.js\`의 \`import.meta.url\`은 ${dep}였습니다. 같은 모듈 안에서 \`new Request('c').url\`은 ${request}였습니다.`,
    `\`import('./dep.js')\`는 ${imported}를 불러왔고, 같은 파일 안의 \`new Request('./dep.js').url\`은 ${requested}였습니다.`,
    `문서에 적은 \`import('./dep.js')\`는 ${c(r.dynamicImport[1])}를 불러왔습니다.`,
    `\`import()\`는 ${lateImport}를 불러왔고, \`Request\`의 \`url\`은 ${lateRequest}였습니다. 같은 두 호출을 \`<script type="module">\`에 적고, 그 뒤의 일반 \`<script>\`에서 \`<base>\`를 넣어도 결과가 같았습니다.`,
    `워커 안의 \`new Request('c').url\`은 ${c(r.worker)}였습니다.`,
    `\`getComputedStyle(p).backgroundImage\`는 ${c(r.css)}였습니다.`,
    `\`http://example.test/withbase\` 문서에서는 주소가 ${withBase.url}이 되었고 새 문서가 ${withBase.opened}.`,
    `\`http://example.test/a/b\` 문서에서는 ${noBase.url}이 되었고 새 문서가 ${noBase.opened}.`,
    `\`http://example.test/a/samebase\` 문서에서는 ${sameBase.url}이 되었고 새 문서가 ${sameBase.opened}.`,
  ]
}

describe('메타 조건', () => {
  it('slug·order·category·prerequisites', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'relative-url',
      412,
      'browser',
    ])
    expect(concept.prerequisites.map((x) => x.slug)).toEqual(['html-attribute-dom-property'])
  })

  it('summary는 160자 이하이고 goals에 백틱이, 제목·요약·태그에 "객체"가 없다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect([concept.title, concept.summary, ...concept.tags].join(' ')).not.toContain('객체')
  })

  it('related가 정한 6개이고 본문이 그 6개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'html-attribute-dom-property',
      'web-worker',
      'fetch',
      'url-search-params',
      'error-handling',
      'es-modules',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 9개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(9)
    expect(concept.simplifications).toContain(`${items.join(', ')}는 다루지 않습니다.`)
  })

  it('url-search-params 페이지가 이 페이지를 가리킨다', () => {
    expect(urlSearchParams.related).toContain(concept.slug)
    expect(
      urlSearchParams.simplifications.filter((x) =>
        x.includes('상대 주소를 기준 주소로 읽는 규칙은 상대 주소 개념에서 다룹니다.'),
      ),
    ).toHaveLength(1)
    expect(read('..', 'url-search-params', 'content.mdx')).toContain(
      '그 가운데 상대 주소를 기준 주소로 읽는 규칙은 [상대 주소](/concepts/relative-url)에서 다룹니다.',
    )
  })
})

describe('표와 본문', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    // 표에는 백틱과 태그의 꺾쇠를 쓰지 않는다.
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) =>
      x[1].replaceAll('`', '').replace(/<(\w+)>/g, '$1'),
    )
    expect(headings).toHaveLength(6)
    expect(resultRows.map(({ example, output }) => ({ example, output }))).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('결과 표의 이유와 입력 표의 머리글', () => {
    expect(resultRows.map((x) => x.reason)).toEqual([
      '기준 경로의 마지막 항목을 빼고 붙입니다.',
      '입력의 시작에 따라 기준에서 가져오는 것이 다릅니다.',
      '기준의 해시는 가져오지 않고, 쿼리는 #과 빈 문자열일 때 남습니다.',
      '마지막 항목을 먼저 뺀 뒤에 ..이 하나씩 더 뺍니다.',
      '스킴이 없는 입력은 기준이 있어야 읽습니다.',
      'base 요소는 문서의 기준 주소를 바꿉니다.',
    ])
    const table = mdx.match(/<table\b(?:(?!<\/table>)[\s\S])*inputRows/)![0]
    expect([...table.matchAll(/<code>\{'([^']+)'\}<\/code>/g)].map((x) => x[1])).toEqual([
      '/a/b?x=1#h',
      '/a/b/?x=1#h',
    ])
  })

  it('표 셋의 칸 순서', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => [
      table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      [...table.matchAll(/<t[hd]\b[^>]*>\s*(?:<code>)?\{row\.(\w+)/g)].map((x) => x[1]),
    ])
    expect(shape).toEqual([
      ['inputRows', ['input', 'file', 'dir']],
      ['baseRows', ['code', 'value']],
      ['resultRows', ['example', 'output', 'reason']],
    ])
  })

  it('동작 원리의 절 7개, 퀴즈 6개, 흔한 오해 4개의 제목', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      '이름으로 시작하면 기준 경로의 마지막 항목을 빼고 붙인다',
      '입력의 시작이 기준에서 가져올 것을 정한다',
      '..은 경로의 항목을 하나 뺀다',
      '기준 주소가 없으면 오류다',
      '문서의 기준 주소는 base 요소가 바꾼다',
      '외부 스크립트의 fetch는 문서가, import는 그 파일이 기준이다',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes().map((q) => q.example)).toEqual(NUMBERS)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      '상대 주소는 기준 주소 뒤에 이어 붙는다',
      '기준 주소를 주지 않으면 지금 페이지가 기준이 된다',
      '기준 주소를 주면 결과는 그 사이트 안에 있다',
      '<base>가 있어도 #top 같은 페이지 안 링크는 지금 문서를 가리킨다',
    ])
  })

  it('표준 인용은 원문 한 문장이다', () => {
    expect(mdx.split('\n').filter((line) => line.startsWith('> '))).toEqual([
      '> `Remove path’s last item, if any.`',
    ])
  })

  it('실행 결과에 직접 묶이지 않는 규칙 문장', () => {
    has(
      [
        '- 이름이나 `.`, `..`으로 시작하면 스킴, 호스트, 포트, 경로를 가져오고 경로의 마지막 항목을 뺍니다.',
        '- `/` 하나로 시작하면 스킴, 호스트, 포트를 가져오고 경로는 처음부터 씁니다.',
        '- `//`로 시작하면 스킴만 가져오고 그 뒤를 호스트로 읽습니다(예제 2).',
        '- `https://c/d`처럼 스킴과 `//`를 함께 적으면 기준에서 가져오는 것이 없습니다.',
        '- `?`로 시작하면 스킴, 호스트, 포트, 경로를 가져오고 쿼리는 새로 씁니다.',
        '- `#`으로 시작하면 스킴, 호스트, 포트, 경로, 쿼리를 가져오고 해시를 새로 씁니다.',
        '- 빈 문자열이면 스킴, 호스트, 포트, 경로, 쿼리를 가져오고 해시는 없습니다.',
      ].join('\n'),
      '스킴을 적지 않은 입력에서, 입력이 `#`으로 시작하거나 빈 문자열이면 기준의 쿼리를 둡니다. `?`로 시작하면 입력의 쿼리를 씁니다. 그 밖의 입력은 기준의 쿼리를 쓰지 않습니다. 결과의 경로가 기준과 같아도 그렇습니다(예제 3의 `b`). 기준의 해시는 어느 경우에도 가져오지 않습니다.',
      '입력의 경로에서 `..`은 그때까지 만든 경로의 마지막 항목을 하나 뺍니다. `.`은 아무것도 넣지 않습니다.',
      '항목이 없을 때의 `..`은 뺄 것이 없을 뿐 오류가 아닙니다.',
      '`new URL`은 기준을 주지 않아도 문서의 주소를 대신 쓰지 않습니다. 스킴이 없는 입력을 기준 없이 읽으면 `TypeError`입니다(예제 5).',
      '`action`이 없거나 빈 문자열인 폼은 다릅니다. 누른 버튼에 `formaction`이 없으면 이런 폼은 문서의 주소로 보냅니다.',
      '`#top`처럼 같은 문서 안을 가리키려고 적은 링크도 `<base>`를 기준으로 읽습니다.',
      '이 주소와 문서의 주소를 해시를 빼고 비교해, 다르면 누를 때 새 문서를 열고 같으면 열지 않습니다.',
      "외부 스크립트 파일 안에서 `fetch('c')`나 `new Request('c')`를 써도 기준은 문서의 기준 주소입니다.",
      '`c`처럼 이름으로 시작하는 상대 주소는 기준 주소의 경로에서 마지막 항목을 빼고 그 자리에 붙기 때문입니다. `/a/b/`의 마지막 항목은 빈 문자열이라서 `b`가 남습니다.',
      '스킴, 호스트, 포트를 묶은 것이 출처(origin)입니다.',
      '`?` 뒤의 `x=1`은 쿼리(query)이고, `#` 뒤의 `h`는 조각(fragment)입니다. 주소를 읽어 만든 URL 객체의 `search`와 `hash`는 `?`와 `#`까지 붙인 `?x=1`과 `#h`를 돌려주고, 쿼리나 조각이 없거나 비어 있으면 빈 문자열을 돌려줍니다. 이 페이지에서는 조각을 `hash`에서 온 이름인 해시라고 부릅니다.',
      '첫째 항목은 나머지 전부에 해당합니다. 비어 있지 않고, `/`, `\\`, `?`, `#`으로 시작하지 않고, 스킴으로도 읽히지 않는 입력은 영문자나 숫자로 시작하지 않아도 첫째 항목의 규칙으로 읽습니다.',
      "입력의 시작은 글자를 정리한 뒤에 봅니다. 앞뒤의 스페이스와 제어 문자(U+0000~U+001F)를 지우고, 탭과 줄바꿈은 가운데 있어도 지웁니다. 그래서 `'  c  '`는 `'c'`와 결과가 같습니다. 지우는 범위는 `trim()`과 다릅니다. NBSP(U+00A0) 같은 다른 공백 문자는 지우지 않습니다.",
      '이 값과 `/\\other.test/c`는 `//`로 시작하지 않는데도 다른 출처입니다.',
      '이름에 점이 있는지는 상관없습니다(예제 1의 `b.html`).',
      '빼는 것은 주소 문자열의 마지막 `/` 뒤가 아니라 경로의 항목입니다. 그래서 쿼리 안의 `/`는 세지 않습니다(예제 3).',
      '`v1` 아래의 주소를 만들려면 기준을 `/`로 끝내고 입력을 `/`로 시작하지 않습니다.',
      '`c`처럼 이름으로 시작하는 링크가 가리키는 곳이 달라집니다.',
      '`c:d`는 `c`로 시작하지만 `c`를 스킴으로 읽습니다.',
      '`http`와 `https`에서는 쿼리와 해시가 시작되기 전의 `\\`를 `/`와 같게 읽으므로 `//c`처럼 읽습니다.',
      '입력의 스킴이 `http`나 `https`이면서 기준의 스킴과 같고 뒤에 `//`가 없을 때 상대 주소로 읽습니다. 이때는 스킴과 `:`을 뗀 나머지를 위의 규칙으로 읽습니다.',
      "`\\`를 `/`와 같게 읽어 `'/c'`와 결과가 같습니다. `'c//d'`의 이어진 `/`는 하나로 줄지 않고, 가운데에 빈 항목이 남습니다.",
      '외부에서 받은 값은 시작 글자로 거르지 않고, 읽은 결과의 `origin`을 기대하는 출처와 비교합니다.',
      '입력 경로의 마지막 항목이 `.`이나 `..`이면 결과의 경로는 `/`로 끝납니다. 뒤에 `?`나 `#`이 와도 같습니다.',
      "`%2e`로 적은 점도 `.`과 같게 읽습니다. 그래서 표의 `'%2e%2e/c'`는 `'../c'`와 결과가 같습니다.",
      '쿼리와 해시 안의 `..`은 그대로입니다.',
      '스킴이 없는 입력 가운데 `#`으로 시작하는 것만 읽을 수 있습니다.',
      '영문자로 시작해 영문자, 숫자, `+`, `-`, `.`만 이어진 뒤에 `:`이 오면, 그 앞을 스킴으로 읽습니다.',
      '기준에 `undefined`를 주면 주지 않은 것과 같습니다.',
      '`action`에 상대 주소를 적은 폼, [fetch](/concepts/fetch)는 문서의 기준을 씁니다.',
      '링크는 비어 있어도 문서의 기준을 따릅니다.',
      '`location.href`와 `document.URL`은 `<base>`로 바뀌지 않습니다. `new URL`은 `<base>`를 보지 않고 넘겨받은 기준만 씁니다.',
      '`<base>`의 `href`는 문서의 주소를 기준으로 읽고, `href`가 있는 첫 `<base>`만 씁니다.',
      '`<base>`의 주소에 해시가 있으면 그 해시 대신 `#top`이 붙습니다.',
      '주소를 바꾸면 기준도 바뀌고 상대 주소를 적은 링크의 결과가 달라질 수 있습니다.',
      '`fetch`와 `Request`가 쓰는 기준은 문서마다, 워커마다 하나이고, 어느 스크립트 파일에 적었는지는 상관없습니다.',
      '안의 `fetch`와 `Request`는 워커 파일의 주소가 기준입니다.',
      '외부 CSS 파일 안의 `url()`은 CSS 파일의 주소가 기준입니다.',
      "외부 모듈 파일 안의 `import './dep.js'`는 그 모듈 파일의 주소가 기준입니다.",
      '`import()`도 코드가 든 파일이 기준이고, 모듈이 아닌 외부 스크립트에서도 같습니다.',
      '`src` 없이 문서 안에 직접 적은 `<script>`의 `import()`는 문서의 기준을 씁니다.',
      '이런 `<script>`의 `import()`가 쓰는 기준은 브라우저가 그 `<script>`를 준비할 때 정해지고, 그 뒤에 `<base>`를 넣어도 바뀌지 않습니다. 준비는 보통 문서를 읽다가 `</script>`에 이르렀을 때 합니다. `fetch`와 `Request`는 부를 때의 기준을 씁니다.',
      "`'dep.js'`처럼 이름만 쓴 `import`는 상대 주소로 읽지 않습니다.",
      '처럼 파일을 여는 주소 자체는 문서의 기준으로 읽습니다.',
      '1번째 줄의 `b`는 마지막 항목 `b`를 빼고 `b`를 붙여 경로가 기준과 같지만, 기준의 쿼리와 해시는 없습니다. 2번째 줄의 `?y=2`는 경로를 두고 쿼리를 새로 씁니다. 3번째 줄의 `#k`는 경로와 쿼리를 두고 해시를 새로 씁니다. 4번째 줄의 빈 문자열은 경로와 쿼리를 두고 해시는 없습니다.',
      '이름으로 시작하면 기준 경로의 마지막 항목을 뺀 자리에 붙습니다.',
      "링크의 `href`는 문서의 기준 주소로 읽지만, `new URL('/c')`는 `TypeError`입니다(예제 5).",
      '`//c/d`나 `https://c/d`는 다른 호스트의 주소가 됩니다(예제 2).',
      '이 주소와 지금 문서의 주소가 해시를 빼고도 다르면, 누를 때 새 문서를 엽니다.',
    )
  })

  it('도입부, 입력 표 아래 문단, "결과와 이유"의 값이 expectedOutput·표와 같다', () => {
    const [a, b, html] = out(1).map(c)
    has(`경로는 ${a}이고, \`http://example.test/a/b/\`일 때는 ${b}입니다(예제 1).`)
    expect(sectionOf(1)).toContain(`\`c\`를 붙여 ${a}입니다`)
    expect(sectionOf(1)).toContain(`그것만 빠지고 ${b}가 됩니다`)
    expect(sectionOf(1)).toContain(`빠지고 ${html}입니다`)
    const [d1, d2, d3, d4] = out(4).map(c)
    for (const text of [
      `넣지 않아 ${d1}입니다`,
      `\`b\`를 빼서 ${d2}입니다`,
      `남아 ${d3}입니다`,
      `뺄 것이 없어 ${d4}입니다`,
    ]) {
      expect(sectionOf(4)).toContain(text)
    }
    for (const [i, head] of ['`/c`는', '기준 `/a/b`를', '`example.test/c`에는'].entries()) {
      expect(sectionOf(5)).toMatch(new RegExp(`${head}[^.]*${c(out(5)[i])}입니다`))
    }
    const [href, baseURI] = out(6)[0].split(' ').map(c)
    expect(sectionOf(6)).toContain(
      `\`location.href\`는 ${href} 그대로이고 \`document.baseURI\`는 ${baseURI}입니다`,
    )
    const path = (line: string) => c(new URL(line).pathname)
    const [link] = out(6)[1].split(' ')
    expect(sectionOf(6)).toContain(`마지막 항목을 빼고 붙어 ${path(link)}이고`)
    expect(sectionOf(6)).toContain(`\`location.href\`를 주었으므로 ${path(out(6)[2])}입니다`)
    expect(sectionOf(6)).toContain(`\`document.baseURI\`를 주었으므로 ${path(out(6)[3])}입니다`)

    const row = (input: string) => inputRows.find((x) => x.input === input)!
    const same = (x: string, y: string) =>
      expect([row(x).file, row(x).dir]).toEqual([row(y).file, row(y).dir])
    has(`\`'https:c'\`는 ${c(row("'https:c'").file)}가 됩니다.`)
    same(String.raw`'\\c'`, "'/c'")
    same("'%2e%2e/c'", "'../c'")
    same("'  c  '", "'c'")
    expect(row("'c//d'").file).toContain('/c//d')
  })

  // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
  const LINES: [number, string][][] = [
    [
      [9, "'http://example.test/a/b')"],
      [10, "'http://example.test/a/b/')"],
      [11, "'http://example.test/a/b.html')"],
    ],
    [
      [8, 'const base ='],
      [9, "['/c', '//c/d', 'https://c/d']"],
      [10, 'console.log'],
    ],
    [
      [8, '?x=/p/q#h'],
      [9, "['b', '?y=2', '#k', '']"],
      [11, 'console.log'],
    ],
    [
      [8, 'const base ='],
      [9, "['./d', '../d', '..', '../../../d']"],
      [10, 'console.log'],
    ],
    [
      [15, "read('/c')"],
      [16, "read('c', '/a/b')"],
      [17, "read('example.test/c')"],
      [18, "read('example.test/c', 'http://example.test/a/b')"],
      [19, "read('localhost:3000/c'"],
    ],
    [
      [5, '<base href="/x/y">'],
      [13, 'location.href, document.baseURI'],
      [14, 'page.href, top1.href'],
      [8, 'href="c"'],
      [9, 'href="#top"'],
      [15, "new URL('c', location.href)"],
      [16, "new URL('c', document.baseURI)"],
    ],
  ]

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    for (const n of NUMBERS) {
      const source = pageSrc(n).split('\n')
      for (const [line, code] of LINES[n - 1]) {
        expect(source[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      const told = [...sectionOf(n).matchAll(/(\d+)행/g)].map((x) => Number(x[1]))
      expect(told, `예제 ${n}`).toEqual(LINES[n - 1].map(([line]) => line))
    }
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(outside).not.toMatch(/\d행/)
  })
})

describe.concurrent('Chromium 실행', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  // 파일 전체에서 동시에 여는 페이지를 8개까지로 한다.
  let active = 0
  const waiting: (() => void)[] = []
  const limit = async <T>(task: () => Promise<T>) => {
    if (active >= 8) await new Promise<void>((resolve) => waiting.push(resolve))
    else active += 1
    try {
      return await task()
    } finally {
      const next = waiting.shift()
      if (next) next()
      else active -= 1
    }
  }
  const run = (source: string, kind: 'html' | 'js' = 'html') =>
    limit(() => runBrowserExample(browser, { kind, source, resources: [], settleMs: 100 }))

  it('페이지 스크립트 맨 앞에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await Promise.all(
      NUMBERS.map((n) => run(rep(pageSrc(n), '<script>\n', "<script>\n'use strict';\n"))),
    )
    expect(outputs).toEqual(NUMBERS.map(out))
  }, 30_000)

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string>> | undefined
  const modelOutputs = () =>
    (modelRun ??= Promise.all(
      MODELS.map(async (x) => {
        const source = x.subs.reduce((s, sub) => rep(s, ...sub), pageSrc(Number(x.id[0])))
        return [x.id, (await run(source)).join(' | ')]
      }),
    ).then(Object.fromEntries))

  it('오답 모델 22개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(22)
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈 선택지의 순서와 정답이 모델의 출력과 맞는다', async () => {
    const outputs = await modelOutputs()
    expect(quizzes()).toEqual(
      NUMBERS.map((n) => {
        const ids = CHOICES[n - 1]
        return {
          example: n,
          choices: ids.map((id) => (id === 'ok' ? answerText(n) : outputs[id])),
          answer: ids.indexOf('ok'),
        }
      }),
    )
  }, 30_000)

  it('배제 문장이 모델의 출력과, 처음 달라지는 줄의 번호와 실제 값을 든다', async () => {
    const outputs = await modelOutputs()
    for (const n of NUMBERS) {
      const bullets = sectionOf(n)
        .split('\n')
        .filter((line) => line.startsWith('- '))
      expect(bullets, `예제 ${n}`).toEqual(
        modelsOf(n).map((x) => {
          const i = outputs[x.id]
            .split(' | ')
            .findIndex((line: string, at: number) => line !== out(n)[at])
          return `- ${x.premise} 생각하면 출력이 ${c(outputs[x.id])}이어야 합니다. 실제 ${i + 1}번째 줄은 ${c(out(n)[i])}입니다.`
        }),
      )
    }
  }, 30_000)

  it('입력 표 22행이 두 기준으로 읽은 href와 같다', async () => {
    expect(inputRows).toHaveLength(22)
    expect(inputRows.map((row) => literal(row.input))).toEqual([
      'c',
      'b',
      './c',
      '../c',
      '../../c',
      '/c',
      '//c',
      'c/',
      '.',
      '..',
      '',
      '?q=1',
      '#k',
      'c?q=1#k',
      '/c/../d',
      '%2e%2e/c',
      'c//d',
      'http:c',
      'https:c',
      'c:d',
      '\\c',
      '  c  ',
    ])
    const values = await run(
      inputRows
        .flatMap(({ input }) =>
          ['b', 'b/'].map(
            (end) => `console.log(new URL(${input}, '${HOST}/a/${end}?x=1#h').href);`,
          ),
        )
        .join('\n'),
      'js',
    )
    expect(values).toEqual(inputRows.flatMap((row) => [row.file, row.dir]))
  }, 30_000)

  it('기준 표 9행의 식을 계산한 값이 같다', async () => {
    expect(baseRows).toHaveLength(9)
    const values = await run(
      [
        `<!doctype html><html lang="ko"><head><meta charset="utf-8">${B}</head><body>${L}<form action="c"></form><script>`,
        ...baseRows.map(({ code }) => `console.log(String(${code}));`),
        '</script></body></html>',
      ].join('\n'),
    )
    expect(values).toEqual(baseRows.map((row) => row.value))
  }, 30_000)

  it('확인용 코드 22개의 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    const names = Object.keys(CONFIRM_CODE) as ConfirmName[]
    expect(names).toHaveLength(22)
    const results = await Promise.all(
      names.map(async (name) => {
        const lines = await run(`console.log(String((()=>{${CONFIRM_CODE[name]}})()))`, 'js')
        return [name, lines.join('\n')] as const
      }),
    )
    expect(Object.fromEntries(results)).toEqual(
      Object.fromEntries(names.map((name) => [name, CONFIRM[name][0]])),
    )
    for (const [name, result] of results) {
      for (const sentence of CONFIRM[name][1](result)) {
        expect(mdx, name).toContain(sentence)
      }
    }
  }, 30_000)

  it('응답을 여러 개 두는 확인용 코드 14개의 결과가 부록과 같고, 본문에 있다', async () => {
    const results = await limit(async () => {
      const context = await browser.newContext()
      try {
        await context.route('**/*', (route) => {
          const path = new URL(route.request().url()).pathname
          const css = path.endsWith('.css')
          return route.fulfill({
            contentType: JS[path] ? 'text/javascript' : css ? 'text/css' : 'text/html',
            body:
              JS[path] ?? (css ? 'p{background-image:url(c.png)}' : (DOCS[path] ?? page('', L))),
          })
        })
        return await routed(await context.newPage())
      } finally {
        await context.close()
      }
    })
    expect(Object.keys(results)).toHaveLength(14)
    expect(results).toEqual(ROUTED)
    has(...routedSentences(results))
  }, 30_000)

  it('리디렉션된 스크립트, 워커, CSS 파일은 마지막에 응답한 주소가 기준이다', async () => {
    // route.fulfill로는 리디렉션 뒤의 요청에 응답할 수 없어 서버를 연다. /r1/의 파일을 /r2/로 보낸다.
    const files: Record<string, [string, string]> = {
      '/a/doc': ['text/html', page('', '<p></p><script src="/r1/s.js"></script>')],
      '/r2/s.js': ['text/javascript', "window.r=import('./dep.js').then((m)=>m.u)"],
      '/r2/dep.js': ['text/javascript', 'export const u=import.meta.url'],
      '/r2/w.js': ['text/javascript', "postMessage(new Request('c').url)"],
      '/r2/s.css': ['text/css', 'p{background-image:url(c.png)}'],
    }
    const server = createServer((request, response) => {
      const path = request.url!
      if (path.startsWith('/r1/')) {
        response.writeHead(302, { location: path.replace('/r1/', '/r2/') }).end()
        return
      }
      const [type, body] = files[path] ?? ['text/plain', '']
      response.writeHead(files[path] ? 200 : 404, { 'content-type': type }).end(body)
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
    try {
      const values = await limit(async () => {
        const p = await browser.newPage()
        try {
          await p.goto(`${origin}/a/doc`)
          return [
            await p.evaluate('window.r'),
            await p.evaluate("new Promise(r=>{new Worker('/r1/w.js').onmessage=e=>r(e.data)})"),
            await p.evaluate(
              "new Promise(r=>{const l=document.createElement('link');l.rel='stylesheet';l.href='/r1/s.css';l.onload=()=>r(getComputedStyle(document.querySelector('p')).backgroundImage);document.head.append(l)})",
            ),
          ]
        } finally {
          await p.close()
        }
      })
      expect(values).toEqual([`${origin}/r2/dep.js`, `${origin}/r2/c`, `url("${origin}/r2/c.png")`])
    } finally {
      server.closeAllConnections()
      server.close()
    }
    expect(
      concept.simplifications.filter((x) =>
        x.includes('리디렉션되면 요청한 주소가 아니라 마지막에 응답한 주소가 기준입니다'),
      ),
    ).toHaveLength(1)
  }, 30_000)
})
