import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser, Page } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { toRunnerInput } from '../../../tests/helpers/browser-example'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as eventLoop } from '../event-loop/meta'
import { concept as realm } from '../realm/meta'
import { concept as webWorker } from '../web-worker/meta'
import { concept } from './meta'
import { frameRows, resultRows, targetRows } from './tables'

// postMessage와 iframe은 호스트 동작이라 오답 모델, 표, 확인용 코드를 Chromium에서 실제로 실행한다.

const dir = import.meta.dirname
const read = (...path: string[]) => readFileSync(join(dir, ...path), 'utf8')
const mdx = read('content.mdx')
const exampleOf = (n: number) => concept.examples[n - 1]
const exampleFile = (file: string) => read('examples', file)
const pageSrc = (n: number) => exampleFile(exampleOf(n).file)
const out = (n: number): readonly string[] => exampleOf(n).expectedOutput
const answerText = (n: number) => out(n).join(' | ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string | boolean) => `\`${value}\``
const linksOf = (text: string) => [
  ...new Set([...text.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])),
]
const literal = (source: string): unknown =>
  JSON.parse(runInNewContext(`JSON.stringify(${source})`))
// from이 정확히 한 번 있을 때만 바꾼다.
const rep = (source: string, from: string, to: string) => {
  expect(source.split(from), from).toHaveLength(2)
  return source.replace(from, () => to)
}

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

// premise는 배제 문장의 "~ 생각하면" 앞 구절, subs는 계획 부록의 치환, output은 " | "로 이은 출력.
type Model = { id: string; premise: string; subs: [string, string][]; output: string }

const DROP = "'하나', 'http://example.test'"
const SEND = 'window.postMessage(target, target);'
const sendAs = (target: string) => `window.postMessage(target, ${target});`
const TO_SELF = "window.postMessage('가', '*');"
const TO_PARENT = "parent.postMessage('나', '*');"
const FIRST = "child.postMessage('하나', '*');"

// "결과와 이유"에 나오는 순서다.
const MODELS: Model[] = [
  {
    id: '1A',
    premise: '받는 쪽 출처가 틀리면 그 자리에서 오류가 난다고',
    subs: [[`child.postMessage(${DROP});`, "throw new DOMException('', 'SecurityError');"]],
    output: 'SecurityError | 받음 둘',
  },
  {
    id: '1B',
    premise: '둘째 인수가 달라도 메시지는 간다고',
    subs: [[DROP, "'하나', '*'"]],
    output: '오류 없음 | 받음 하나 | 받음 둘',
  },
  {
    id: '1C',
    premise: '출처가 틀린 메시지는 내용 없이 간다고',
    subs: [[DROP, "null, '*'"]],
    output: '오류 없음 | 받음 null | 받음 둘',
  },
  {
    id: '1D',
    premise: '`sandbox` iframe에는 어떤 메시지도 가지 않는다고',
    subs: [["child.postMessage('둘', '*');", '']],
    output: '오류 없음',
  },
  {
    id: '2A',
    premise: '둘째 인수의 경로까지 받는 문서의 주소와 같아야 한다고',
    subs: [[SEND, sendAs("target.endsWith('/any/path') ? 'http://nope.test' : target")]],
    output: 'example.test SyntaxError | 받음 / | 받음 *',
  },
  {
    id: '2B',
    premise: '둘째 인수의 스킴은 비교하지 않는다고',
    subs: [[SEND, sendAs("target.replace('https:', 'http:')")]],
    output:
      'example.test SyntaxError | 받음 http://example.test/any/path | 받음 https://example.test | 받음 / | 받음 *',
  },
  {
    id: '2C',
    premise: '호스트 이름만 적어도 된다고',
    subs: [[SEND, sendAs("target === 'example.test' ? '*' : target")]],
    output: '받음 http://example.test/any/path | 받음 example.test | 받음 / | 받음 *',
  },
  {
    id: '2D',
    premise: '`/`는 주소가 아니라서 오류라고',
    subs: [[SEND, sendAs("target === '/' ? 'x' : target")]],
    output: 'example.test SyntaxError | / SyntaxError | 받음 http://example.test/any/path | 받음 *',
  },
  {
    id: '2E',
    premise: '메시지는 부른 자리에서 바로 전달된다고',
    subs: [
      [
        SEND,
        "if (target === 'example.test') window.postMessage(target, target);\n    if (!target.startsWith('https')) dispatchEvent(new MessageEvent('message', { data: target }));",
      ],
    ],
    output: '받음 http://example.test/any/path | example.test SyntaxError | 받음 / | 받음 *',
  },
  {
    id: '3A',
    premise: '`e.origin`은 iframe을 품은 문서의 출처라고',
    subs: [
      [
        'JSON.stringify(e.origin), e.origin === location.origin',
        'JSON.stringify(location.origin), location.origin === location.origin',
      ],
    ],
    output: '"http://example.test" true | true false',
  },
  {
    id: '3B',
    premise: '`e.origin`은 값 `null`이라고',
    subs: [['JSON.stringify(e.origin)', 'JSON.stringify(null)']],
    output: 'null false | true false',
  },
  {
    id: '3C',
    premise: '`e.origin`은 보낼 때 적은 둘째 인수라고',
    subs: [['JSON.stringify(e.origin)', "JSON.stringify('*')"]],
    output: '"*" false | true false',
  },
  {
    id: '3D',
    premise: '`e.source`는 메시지를 받은 창이라고',
    subs: [['e.source === child, e.source === window', 'window === child, window === window']],
    output: '"null" false | false true',
  },
  {
    id: '4A',
    premise: '`window.postMessage`는 부모에게 보낸다고',
    subs: [[TO_SELF, "parent.postMessage('가', '*');"]],
    output: '부모: 가 | 부모: 나',
  },
  {
    id: '4B',
    premise: '자기 창에 보낸 메시지는 오지 않는다고',
    subs: [[TO_SELF, '']],
    output: '부모: 나',
  },
  {
    id: '4C',
    premise: '`parent.postMessage`는 부모와 자식 모두에게 간다고',
    subs: [[TO_PARENT, `${TO_PARENT}\n  window.postMessage('나', '*');`]],
    output: '부모: 나 | 부모: 자식이 받은 가 | 부모: 자식이 받은 나',
  },
  {
    id: '4D',
    premise: "`'*'`로 보내면 부모와 자식 모두에게 간다고",
    subs: [
      [TO_SELF, `${TO_SELF}\n  parent.postMessage('가', '*');`],
      [TO_PARENT, `${TO_PARENT}\n  window.postMessage('나', '*');`],
    ],
    output: '부모: 가 | 부모: 나 | 부모: 자식이 받은 가 | 부모: 자식이 받은 나',
  },
  {
    id: '5A',
    premise: '받는 쪽이 준비될 때까지 메시지가 기다린다고',
    subs: [
      [FIRST, ''],
      [
        "if (e.data === '준비됨') e.source.postMessage('둘', e.origin);",
        "if (e.data === '준비됨') {\n    e.source.postMessage('하나', e.origin);\n    e.source.postMessage('둘', e.origin);\n  }",
      ],
    ],
    output: '준비됨 | 받음 하나 | 받음 둘',
  },
  {
    id: '5B',
    premise: '열리지 않은 iframe에 보내면 오류라고',
    subs: [[FIRST, "console.log('InvalidStateError');"]],
    output: 'InvalidStateError | 준비됨 | 받음 둘',
  },
  {
    id: '5C',
    premise: '`e.source`는 메시지를 받은 창이라고',
    subs: [["e.source.postMessage('둘', e.origin)", "window.postMessage('둘', e.origin)"]],
    output: '준비됨 | 둘',
  },
  {
    id: '6A',
    premise: '`startsWith`는 출처가 같을 때만 `true`라고',
    subs: [['origin.startsWith(trusted)', 'origin === trusted']],
    output: 'true true true | false false true | false false true',
  },
  {
    id: '6B',
    premise: '`includes`는 호스트 이름이 같을 때만 `true`라고',
    subs: [["origin.includes('shop.test')", "new URL(origin).host === 'shop.test'"]],
    output: 'true true true | false true false | false false false',
  },
  {
    id: '6C',
    premise: '`shop.test`로 시작하는 호스트는 같은 출처라고',
    subs: [['origin === trusted', 'origin.startsWith(trusted)']],
    output: 'true true true | true true true | false false true',
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서('ok'는 정답).
const CHOICES = [
  ['1A', 'ok', '1B', '1D'],
  ['2E', '2A', 'ok', '2D'],
  ['3A', 'ok', '3D', '3C'],
  ['4A', '4B', '4D', 'ok'],
  ['5A', '5B', 'ok', '5C'],
  ['ok', '6A', '6C', '6B'],
]

// 확인용 코드(async 함수의 본문). 계획 부록의 코드와 같다.
const F = String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};`
const SBX = String.raw`const mk=(js)=>new Promise((r)=>{const i=document.createElement('iframe');i.sandbox='allow-scripts';i.srcdoc='<script>'+js+'<\/script>';i.onload=()=>r(i);document.body.append(i)});`
const CONFIRM_CODE = {
  access:
    F +
    SBX +
    String.raw`const w=(await mk('')).contentWindow;return [f(()=>w.document),f(()=>w.location.href),f(()=>w.origin),typeof w.postMessage].join(' ')`,
  clone: String.raw`const o={n:1};const p=new Promise((r)=>addEventListener('message',r,{once:true}));postMessage(o,'/');o.n=2;const e=await p;return [e.data.n,e.data===o,e.source===window,e.origin].join(' ')`,
  realmOf: String.raw`const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const f=document.createElement('iframe');f.srcdoc="<script>addEventListener('message',(e)=>parent.postMessage([e.data instanceof Object,e.data instanceof parent.Object].join(' '),'*'));parent.postMessage('준비됨','*')<\/script>";const ready=next();document.body.append(f);await ready;const got=next();f.contentWindow.postMessage({n:1},'*');return await got`,
  later: String.raw`const l=[];const p=new Promise((r)=>addEventListener('message',(e)=>{l.push(e.data);if(e.data==='둘')r()}));postMessage('하나','/');l.push('다음 줄');postMessage('둘','/');await p;return l.join(' ')`,
  bad:
    F +
    String.raw`return [f(()=>postMessage(()=>1,'/')),f(()=>postMessage(document.body,'/')),f(()=>postMessage(()=>1,'https://nope.test'))].join(' ')`,
  twoNull:
    SBX +
    String.raw`const got=[];const p=new Promise((r)=>addEventListener('message',(e)=>{got.push(e);if(got.length===2)r()}));const a=await mk("parent.postMessage('a','*')");const b=await mk("parent.postMessage('b','*')");await p;const [x,y]=got;return [x.origin,y.origin,x.source===a.contentWindow,y.source===b.contentWindow,x.source===y.source].join(' ')`,
  stay: String.raw`const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const f=document.createElement('iframe');f.srcdoc="<script>addEventListener('message',(e)=>parent.postMessage('받음 '+e.data,'*'));parent.postMessage('준비됨','*')<\/script>";const ready=next();document.body.append(f);const w=f.contentWindow;const before=w.document;await ready;const got=next();w.postMessage('둘','*');return [w===f.contentWindow,w.document===before,await got].join(' ')`,
  opaqueSelf:
    SBX +
    String.raw`const p=new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));mk("const l=[];addEventListener('message',(e)=>{l.push(e.data);if(e.data==='끝')parent.postMessage(l.join(' '),'*')});postMessage('빗금','/');postMessage('생략');postMessage('끝','*')");return await p`,
  srcdocOrigin: String.raw`const p=new Promise((r)=>addEventListener('message',(e)=>r(e),{once:true}));const f=document.createElement('iframe');f.srcdoc="<script>parent.postMessage(location.origin+' '+self.origin,'*')<\/script>";document.body.append(f);const e=await p;return e.data+' '+e.origin`,
  srcdocCompare: String.raw`${SBX}const f=document.createElement('iframe');f.srcdoc="<script>addEventListener('message',(e)=>parent.postMessage([e.origin===location.origin,e.origin===self.origin].join(' '),'*'));parent.postMessage('준비됨','*')<\/script>";const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const ready=next();document.body.append(f);await ready;const got=next();await mk("parent.frames[0].postMessage('x','*')");return await got`,
  omitCross: String.raw`${SBX}const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const f=await mk("const l=[];addEventListener('message',(e)=>{if(e.data==='끝')parent.postMessage(l.join(' '),'*');else l.push(e.data)})");const w=f.contentWindow;const got=next();w.postMessage('생략');w.postMessage('빈 객체',{});w.postMessage('별표','*');w.postMessage('끝','*');return await got`,
  lateListener: String.raw`postMessage('먼저 보냄','/');return await new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}))`,
  blankNow: String.raw`const f=document.createElement('iframe');f.srcdoc='<p>넣은 문서</p>';document.body.append(f);return f.contentWindow.document.URL`,
  opaqueTarget: String.raw`const t=(o)=>{try{postMessage(1,o);return '오류 없음'}catch(e){return e.name}};return ['localhost:3000','about:blank','example.test:80'].map(t).join(' ')`,
  blankOrigin: String.raw`const f=document.createElement('iframe');document.body.append(f);const w=f.contentWindow;return [w.location.href,w.location.origin,w.origin,typeof w.location.origin].join(' ')`,
  earlyInline: String.raw`const next=(ok)=>new Promise((r)=>addEventListener('message',function h(e){if(ok(e.data)){removeEventListener('message',h);r(e.data)}}));const f=document.createElement('iframe');f.srcdoc="<script>const l=[];addEventListener('message',(e)=>{if(e.data==='끝')parent.postMessage(l.join(', '),'*');else l.push(e.data)});parent.postMessage('준비됨','*')<\/script>";const ready=next((d)=>d==='준비됨');document.body.append(f);const w=f.contentWindow;w.postMessage('일찍','*');await ready;const got=next(()=>true);w.postMessage('준비 뒤','*');w.postMessage('끝','*');return await got`,
  slash: String.raw`const p=new Promise((r)=>addEventListener('message',r,{once:true}));postMessage(1,'/');const e=await p;return [e.origin==='http://example.test',e.origin==='http://example.test/',e.origin===location.origin,e.origin===location.href].join(' ')`,
  option: String.raw`const l=[];const p=new Promise((r)=>addEventListener('message',(e)=>{l.push(e.data);if(e.data==='끝')r()}));postMessage('다름',{targetOrigin:'https://example.test'});postMessage('같음',{targetOrigin:'http://example.test'});postMessage('빈 객체',{});postMessage('끝','*');await p;return l.join(', ')`,
}

// 이름: [부록의 결과, 그 결과(를 나눈 조각)로 만든 본문 문장]
type ConfirmName = keyof typeof CONFIRM_CODE
const words = (r: string) => r.split(' ').map(c)
const CONFIRM: Record<ConfirmName, [string, (r: string) => string[]]> = {
  access: [
    'SecurityError SecurityError SecurityError function',
    (r) => {
      const [doc, href, origin, type] = words(r)
      return [
        `\`document\`, \`location.href\`, \`origin\`을 읽으니 차례로 ${doc}, ${href}, ${origin}였고, \`typeof\`로 본 \`postMessage\`는 ${type}이었습니다.`,
      ]
    },
  ],
  clone: [
    '1 false true http://example.test',
    (r) => [
      `받은 쪽에서 \`e.data.n\`, \`e.data === o\`, \`e.source === window\`, \`e.origin\`은 차례로 ${words(r).join(', ')}였습니다.`,
    ],
  ],
  realmOf: [
    'true false',
    (r) => {
      const [own, parents] = words(r)
      return [
        `iframe 안에서 \`e.data instanceof Object\`는 ${own}, \`e.data instanceof parent.Object\`는 ${parents}였습니다.`,
      ]
    },
  ],
  later: ['다음 줄 하나 둘', (r) => [`기록된 순서는 ${c(r)}이었습니다.`]],
  bad: [
    'DataCloneError DataCloneError DataCloneError',
    (r) => [
      `\`postMessage(() => 1, '/')\`, \`postMessage(document.body, '/')\`, \`postMessage(() => 1, 'https://nope.test')\`는 차례로 ${words(r).join(', ')}였습니다.`,
    ],
  ],
  twoNull: [
    'null null true true false',
    (r) => {
      const [x, y] = r.split(' ')
      const [, , first, second, same] = words(r)
      expect([y, second]).toEqual([x, first])
      return [
        `두 \`e.origin\`은 모두 문자열 \`"${x}"\`이었습니다. 첫째 \`source\`가 첫째 iframe의 창인지는 ${first}, 둘째 \`source\`가 둘째 iframe의 창인지도 ${second}였고, 두 \`source\`가 같은지는 ${same}였습니다.`,
      ]
    },
  ],
  stay: [
    'true false 받음 둘',
    (r) => {
      const [sameWindow, sameDocument, ...reply] = r.split(' ')
      return [
        `\`w === f.contentWindow\`는 ${c(sameWindow)}, \`w.document === before\`는 ${c(sameDocument)}였습니다(\`f\`는 iframe 요소). 문서는 바뀌었지만 \`w\`로 보낸 \`'둘'\`에는 ${c(reply.join(' '))}이 돌아왔습니다.`,
      ]
    },
  ],
  opaqueSelf: ['빗금 생략 끝', (r) => [`\`'끝'\`을 \`'*'\`로 보내니 ${c(r)}을 모두 받았습니다.`]],
  srcdocOrigin: [
    'null http://example.test http://example.test',
    (r) => {
      const [, self, origin] = words(r)
      return [
        `\`location.origin\`과 \`self.origin\`을 보내니 문자열 \`"${r.split(' ')[0]}"\`과 ${self}였고, 그 메시지의 \`e.origin\`은 ${origin}였습니다.`,
      ]
    },
  ],
  srcdocCompare: [
    'true false',
    (r) => {
      const [location, self] = words(r)
      return [
        `확인용 코드에서 \`srcdoc\` iframe이 다른 \`sandbox="allow-scripts"\` iframe의 메시지를 받으니 \`e.origin === location.origin\`은 ${location}, \`e.origin === self.origin\`은 ${self}였습니다.`,
      ]
    },
  ],
  omitCross: [
    '별표',
    (r) => [
      `확인용 코드에서 부모가 \`sandbox="allow-scripts"\` iframe에 \`'생략'\`을 둘째 인수 없이, \`'빈 객체'\`를 \`{}\`로, \`'별표'\`를 \`'*'\`로 보내니 iframe이 받은 것은 ${c(r)}였습니다.`,
    ],
  ],
  lateListener: [
    '먼저 보냄',
    (r) => [
      `확인용 코드에서 자기 창에 \`'먼저 보냄'\`을 보내고 다음 줄에서 리스너를 달았더니 ${c(r)}을 받았습니다.`,
    ],
  ],
  blankNow: [
    'about:blank',
    (r) => [
      `확인용 코드에서 \`srcdoc\` iframe을 넣자마자 읽은 창의 문서 주소는 ${c(r)}였습니다. 이때 보낸 메시지는 빈 문서로 가고, 그 문서에는 리스너가 없습니다(예제 5).`,
    ],
  ],
  opaqueTarget: [
    'SyntaxError SyntaxError SyntaxError',
    (r) => [
      `확인용 코드에서 \`'localhost:3000'\`, \`'about:blank'\`, \`'example.test:80'\`을 둘째 인수로 주니 Chromium은 차례로 ${words(r).join(', ')}를 던졌습니다.`,
    ],
  ],
  blankOrigin: [
    'about:blank null http://example.test string',
    (r) => {
      const [href, location, self] = words(r)
      expect(r.split(' ')[3]).toBe('string')
      return [
        `확인용 코드에서 \`src\` 없는 iframe의 \`location.href\`, \`location.origin\`, \`self.origin\`은 차례로 ${href}, ${location}, ${self}였고, ${location}은 문자열입니다.`,
      ]
    },
  ],
  earlyInline: [
    '준비 뒤',
    (r) => [
      `확인용 코드에서 \`srcdoc\` 문서의 인라인 스크립트가 곧바로 리스너를 달게 하고, iframe을 넣자마자 \`'일찍'\`을, 준비 신호를 받은 뒤 \`'준비 뒤'\`를 \`'*'\`로 보내니 그 문서가 받은 것은 ${c(r)}였습니다.`,
    ],
  ],
  slash: [
    'true false true false',
    (r) => [
      `\`'http://example.test'\`, \`'http://example.test/'\`, \`location.origin\`, \`location.href\`와 \`===\`로 비교한 결과는 차례로 ${words(r).join(', ')}였습니다.`,
    ],
  ],
  option: ['같음, 빈 객체, 끝', (r) => [`받은 것은 ${c(r)}이었습니다.`]],
}

// 출처가 여러 개인 확인용 코드의 응답. 자식은 받은 것을 모아 '끝'이 오면 부모에게 돌려준다.
const page = (body: string) =>
  `<!doctype html><html lang="ko"><head><meta charset="utf-8"></head><body>${body}</body></html>`
const script = (js: string) => page(`<script>${js}</script>`)
const CHILD = `const got=[];addEventListener('message',(e)=>{if(e.data==='끝')parent.postMessage(got,'*');else got.push(e.data)});parent.postMessage('준비됨','*')`
const DOCS: Record<string, string> = {
  'http://example.test/': page(''),
  'http://example.test/child': script(CHILD),
  'http://other.test/child': script(CHILD),
  'http://other.test:8080/child': script(CHILD),
  'http://third.test/child': script(CHILD),
  'http://other.test/moved': script(`location.replace('http://third.test/child')`),
  'http://example.test.evil.test/child': script(`parent.postMessage('속임','*')`),
  'http://other.test/leave': script(
    `parent.postMessage('처음','*');location.replace('http://evil.test/in')`,
  ),
  'http://evil.test/in': script(`parent.postMessage('바뀜','*')`),
  'http://evil.test/': page(''),
  'http://example.test/receiver': script(
    `addEventListener('message',(e)=>parent.postMessage([e.origin,e.source===parent,e.data],'*'));parent.postMessage('준비됨','*')`,
  ),
}
// 조건에 맞는 다음 메시지를 기다린다.
const NEXT = `const next=(ok=()=>true)=>new Promise((r)=>{const h=(e)=>{if(ok(e)){removeEventListener('message',h);r(e)}};addEventListener('message',h)});`
// set으로 꾸민 iframe을 넣고 안의 문서가 보낸 '준비됨'을 기다린다. e는 그 메시지, w는 iframe의 창이다.
const open = (set: string) =>
  `${NEXT}const f=document.createElement('iframe');${set};const p=next((e)=>e.data==='준비됨');document.body.append(f);const e=await p;const w=f.contentWindow;`
// 끝 표시를 보내고 자식이 그때까지 받은 것을 돌려받는다.
const COLLECT = `const q=next((e)=>Array.isArray(e.data));w.postMessage('끝','*');const received=(await q).data;`
const swapCode = (sandbox: string) =>
  `${NEXT}const f=document.createElement('iframe');${sandbox}f.src='http://other.test/leave';const got=[];const q=new Promise((r)=>addEventListener('message',(e)=>{got.push([e.data,e.origin,e.source===f.contentWindow].join(' '));if(got.length===2)r()}));document.body.append(f);await q;return got`

// 이름: [문서 주소, 확인용 코드, 부록의 결과, 그 결과로 만든 본문 문장]
const ROUTED: Record<string, [string, string, unknown, (r: never) => string[]]> = {
  moved: [
    'http://example.test/',
    `${open("f.src='http://other.test/moved'")}w.postMessage('비밀','http://other.test');w.postMessage('새 출처','http://third.test');w.postMessage('별표','*');${COLLECT}return [e.origin,received.join(', ')]`,
    ['http://third.test', '새 출처, 별표'],
    ([origin, received]: string[]) => [
      `자식이 보낸 메시지의 \`e.origin\`은 ${c(origin)}였고, 자식이 받은 것은 ${c(received)}였습니다.`,
    ],
  ],
  fake: [
    'http://example.test/',
    `${NEXT}const f=document.createElement('iframe');f.src='http://example.test.evil.test/child';const q=next();document.body.append(f);const e=await q;return [e.origin,e.origin.startsWith('http://example.test'),e.origin==='http://example.test']`,
    ['http://example.test.evil.test', true, false],
    ([origin, starts, same]: string[]) => [
      `\`e.origin\`은 ${c(origin)}였습니다. \`e.origin.startsWith('http://example.test')\`는 ${c(starts)}였고 \`e.origin === 'http://example.test'\`는 ${c(same)}였습니다.`,
    ],
  ],
  embed: [
    'http://evil.test/',
    `${open("f.src='http://example.test/receiver'")}const q=next((e)=>Array.isArray(e.data));w.postMessage('삭제','http://example.test');return (await q).data`,
    ['http://evil.test', true, '삭제'],
    ([origin, fromParent, data]: string[]) => [
      `받은 쪽에서 \`e.origin\`은 ${c(origin)}, \`e.source === parent\`는 ${c(fromParent)}, \`e.data\`는 ${c(data)}였습니다.`,
    ],
  ],
  swapPlain: [
    'http://example.test/',
    swapCode(''),
    ['처음 http://other.test true', '바뀜 http://evil.test true'],
    ([first, second]: string[]) => [`보통 iframe에서 ${c(first)}, ${c(second)}였습니다.`],
  ],
  swapSandbox: [
    'http://example.test/',
    swapCode("f.sandbox='allow-scripts';"),
    ['처음 null true', '바뀜 null true'],
    ([first, second]: string[]) => [
      `\`sandbox="allow-scripts"\` iframe에서는 ${c(first)}, ${c(second)}였습니다.`,
    ],
  ],
  early: [
    'http://example.test/',
    `${NEXT}const f=document.createElement('iframe');f.src='http://other.test/child';const ready=next((e)=>e.data==='준비됨');document.body.append(f);const w=f.contentWindow;const at=[w.document.URL,w.origin];w.postMessage('일찍','http://other.test');await ready;w.postMessage('준비 뒤','http://other.test');${COLLECT}return [...at,received.join(', ')]`,
    ['about:blank', 'http://example.test', '준비 뒤'],
    ([url, origin, received]: string[]) => [
      `확인용 코드에서 \`http://example.test/\`가 \`http://other.test/child\`를 iframe에 넣자마자 읽은 창의 문서 주소와 출처는 ${c(url)}, ${c(origin)}였습니다. 그때 \`'일찍'\`을, 준비 신호를 받은 뒤 \`'준비 뒤'\`를 \`'http://other.test'\`로 보내니 자식이 받은 것은 ${c(received)}였습니다.`,
    ],
  ],
  accessOther: [
    'http://example.test/',
    `${open("f.src='http://other.test/child'")}const t=(g)=>{try{return String(g())}catch(e){return e.name}};return [t(()=>w.document),t(()=>w.location.href),typeof w.postMessage]`,
    ['SecurityError', 'SecurityError', 'function'],
    ([doc, href, type]: string[]) => [
      `그 창의 \`document\`, \`location.href\`를 읽으니 ${c(doc)}, ${c(href)}였고, \`typeof postMessage\`는 ${c(type)}이었습니다.`,
    ],
  ],
}
const WARNING =
  "Failed to execute 'postMessage' on 'DOMWindow': The target origin provided ('https://example.test') does not match the recipient window's origin ('http://example.test')."

describe('메타 조건', () => {
  it('slug·order·category·prerequisites', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'window-post-message',
      414,
      'browser',
    ])
    expect(concept.prerequisites.map((x) => x.slug)).toEqual(['event-loop', 'relative-url'])
  })

  it('summary는 160자 이하이고 goals에 백틱이, 제목·요약·태그에 "객체"가 없다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).toBe(
      'postMessage의 둘째 인수는 받는 문서의 출처와 메시지를 전달할 때 비교하고, 다르면 조용히 버립니다. 받는 쪽이 origin과 source로 보낸 쪽을 확인하는 방법과 iframe이 열리기 전에 보낸 메시지를 HTML 표준과 Chromium으로 확인합니다.',
    )
    expect([concept.title, concept.summary, ...concept.tags].join(' ')).not.toContain('객체')
  })

  it('related가 정한 7개이고 본문이 그 7개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'event-loop',
      'relative-url',
      'web-worker',
      'structured-clone',
      'dom-exception',
      'error-handling',
      'realm',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 7개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(7)
    expect(concept.simplifications).toContain(`${items.join(', ')}는 다루지 않습니다.`)
  })

  it('web-worker·event-loop·realm 페이지가 이 페이지를 가리킨다', () => {
    for (const other of [webWorker, eventLoop, realm]) {
      expect(other.related, other.slug).toContain(concept.slug)
    }
    expect(read('..', 'web-worker', 'content.mdx')).toContain(
      '워커의 `postMessage`는 그 워커를 만든 쪽에 메시지를 보냅니다. 창에 보내는 메시지는 [window.postMessage](/concepts/window-post-message)에서 다룹니다.',
    )
    expect(read('..', 'event-loop', 'content.mdx')).toContain(
      '`postMessage`의 둘째 인수와, 받은 쪽이 보낸 쪽을 확인하는 방법은 [window.postMessage](/concepts/window-post-message)에서 다룹니다.',
    )
    expect(realm.simplifications).toContain(
      '창 사이에 메시지를 보내는 postMessage는 window.postMessage 개념에서 다룹니다.',
    )
  })
})

describe('표와 본문', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같고 이유가 고정이다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(headings).toHaveLength(6)
    expect(resultRows.map(({ example, output }) => ({ example, output }))).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
    expect(resultRows.map((x) => x.reason)).toEqual([
      '받는 문서의 출처가 둘째 인수의 출처와 다르면 메시지를 버리고 오류로 알리지 않습니다.',
      '둘째 인수에서는 출처만 쓰고, 주소로 읽을 수 없으면 SyntaxError입니다.',
      'allow-same-origin이 없는 sandbox iframe은 출처가 불투명해서 e.origin이 문자열 "null"이고, source는 보낸 창입니다.',
      '메시지는 점 앞에 적은 창 하나로 갑니다.',
      '일찍 보낸 메시지는 빈 문서로 가서 나중에 열린 문서가 받지 못하고, 준비 신호 뒤에 보낸 메시지는 받습니다.',
      'startsWith와 includes는 다른 출처도 통과시킵니다.',
    ])
  })

  it('표 셋의 rows 이름, 칸 순서, 이름표, 열 머리글', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => [
      table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      [...table.matchAll(/<t[hd]\b[^>]*>\s*(?:<code>)?\{row\.(\w+)/g)].map((x) => x[1]),
      [...table.matchAll(/<th scope="row"[^>]*>\s*(?:<code>)?\{row\.(\w+)/g)].map((x) => x[1]),
      [...table.matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((x) =>
        [...x[1].matchAll(/\{(?:'([^']*)'|"([^"]*)")\}/g)].map((y) => y[1] ?? y[2]).join(''),
      ),
    ])
    expect(shape).toEqual([
      ['targetRows', ['target', 'result'], ['target'], ['둘째 인수', '결과']],
      [
        'frameRows',
        ['frame', 'origin', 'slash', 'other', 'star'],
        ['frame'],
        ['iframe', '부모가 받은 e.origin', "'/'", "'http://other.test'", "'*'"],
      ],
      ['resultRows', ['example', 'output', 'reason'], [], ['예제', '출력', '이유']],
    ])
    expect([...mdx.matchAll(/aria-label="([^"(]+)\(/g)].map((x) => x[1])).toEqual([
      '둘째 인수와 결과 표',
      'iframe과 출처 표',
      '예제 결과 표',
    ])
  })

  it('동작 원리의 절 8개, 퀴즈 6개, 흔한 오해 4개의 제목', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      '출처가 다른 창의 내용은 읽을 수 없지만 메시지는 보낼 수 있다',
      '받는 쪽 출처는 메시지를 전달할 때 비교한다',
      String.raw`'\*'는 받는 창의 출처를 따지지 않는다`,
      '받는 쪽은 origin과 source로 보낸 쪽을 확인한다',
      '메시지는 점 앞의 창으로 간다',
      '메시지는 태스크로 오고 값은 보낼 때 정해진다',
      '받는 문서가 준비되기 전에 보낸 메시지는 놓친다',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes().map((q) => q.example)).toEqual(NUMBERS)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      '받는 쪽 출처가 틀리면 오류로 알 수 있다',
      "'*'로 보내면 모든 창에 간다",
      'e.origin이 믿는 주소로 시작하면 우리 사이트다',
      'iframe을 넣고 바로 보내도 열리면 받는다',
    ])
  })

  it('표준 인용은 원문 한 문장이다', () => {
    expect(mdx.split('\n').filter((line) => line.startsWith('> '))).toEqual([
      "> `If the targetOrigin argument is not a single literal U+002A ASTERISK character (*) and targetWindow's associated Document's origin is not same origin with targetOrigin, then return.`",
    ])
  })

  it('권하는 리스너의 코드 블록', () => {
    expect([...mdx.matchAll(/^```js\n([\s\S]*?)^```$/gm)].map((x) => x[1])).toEqual([
      [
        '// 출처가 불투명하지 않은 iframe용. origin이 "null"인 iframe은 origin으로 가릴 수 없다',
        "addEventListener('message', (e) => {",
        "  if (e.origin !== 'https://shop.test') return",
        '  if (e.source !== iframe.contentWindow) return',
        "  if (typeof e.data !== 'string') return",
        '  // 여기서 e.data를 쓴다',
        '})',
        '',
      ].join('\n'),
    ])
  })

  it('도입부 세 문단', () => {
    const intro = mdx.split('## 동작 원리')[0].trim().split('\n\n').slice(1)
    expect(intro).toEqual([
      "부모 페이지가 iframe에 `'하나'`를 보내면서 받는 쪽 출처를 `'http://example.test'`로 적었습니다. `postMessage`를 부른 자리에는 오류가 없는데 iframe은 `'하나'`를 받지 못하고, 받는 쪽을 가리지 않는다고 적어 보낸 `'둘'`은 받습니다(예제 1). iframe은 페이지 안에 다른 문서를 넣어 보여 주는 요소이고, `postMessage`의 둘째 인수가 받는 쪽 출처를 적는 자리입니다. 출처는 주소 꼴로 적지만 경로는 쓰이지 않습니다(예제 2).",
      '예제 1의 부모 주소는 `http://example.test/`이지만, iframe 안 문서의 출처는 문자열로 적으면 `"null"`입니다. 출처(origin)는 주소의 스킴, 호스트, 포트를 합한 것입니다. iframe에 붙인 `sandbox` 속성은 안의 문서가 할 수 있는 일을 제한하는데, 값에 `allow-same-origin`이 없으면 안의 문서가 주소와 상관없는 출처를 갖습니다. iframe에 넣을 HTML은 `srcdoc` 속성에 직접 적었습니다. 부모는 `contentWindow`(iframe 안의 창)로 메시지를 보내고, iframe 안의 코드는 `parent`(자기를 품은 바깥 창)로 답합니다.',
      'HTML 표준은 받는 창의 문서 출처가 둘째 인수의 출처와 다르면 정보가 새지 않게 메시지를 버리라고 정합니다. 표준의 단계에서 비교는 `postMessage`를 부른 뒤의 태스크에서 하므로, 버려졌다는 것을 부른 쪽에 오류로 알리지 않습니다. 태스크는 이벤트 루프가 하나씩 꺼내 실행하는 작업 단위입니다. 다만 둘째 인수를 주소로 읽을 수 없거나 첫째 인수로 준 값을 직렬화(다른 곳에서 다시 만들 수 있는 기록으로 바꾸는 일)할 수 없으면 그 자리에서 오류가 납니다. `postMessage`, iframe, `console.log`는 ECMAScript 언어가 아니라 브라우저가 제공하는 것입니다.',
    ])
  })

  it('실행 결과에 직접 묶이지 않는 규칙 문장', () => {
    has(
      [
        '`postMessage`를 부른 자리에서 하는 일은 다음과 같습니다.',
        '',
        '1. 둘째 인수가 `/`이면 부른 쪽의 출처로 바꿉니다.',
        '2. `/`도 `*`도 아니면 기준 주소 없이 주소로 읽고 출처만 남깁니다. 읽을 수 없으면 `SyntaxError` DOMException을 던집니다.',
        '3. 값을 직렬화합니다. 직렬화는 값의 내용을 다른 곳에서 다시 만들 수 있는 기록으로 바꾸는 것입니다. 직렬화에서 난 예외는 부른 쪽에 다시 던집니다.',
        '4. 태스크를 큐에 넣고 돌아옵니다.',
        '',
        '태스크에서는 먼저 출처를 비교합니다.',
      ].join('\n'),
      '둘째 인수가 `*`가 아니고 받는 창의 문서 출처가 둘째 인수의 출처와 같지 않으면 거기서 끝낸다는 뜻입니다. 끝내지 않은 경우에만 받는 창에 `message` 이벤트가 일어납니다. 그래서 둘째 인수를 주소로 읽을 수 있고 값을 직렬화할 수 있으면, 받는 쪽과 다른 출처를 적어도 부른 자리에는 오류가 없고 받는 쪽에는 이벤트가 없습니다(예제 1).',
      '비교하는 때가 태스크라는 것은 표준의 단계를 근거로 한 설명이고, 예제의 실행 결과로 가린 것은 아닙니다.',
      '직렬화가 비교보다 먼저라는 것은 실행으로 보입니다.',
      '셋째 호출은 받는 쪽과 다른 출처를 적었지만, 비교하기 전에 함수를 직렬화하는 데서 오류가 났습니다.',
      "둘째 인수에서는 출처만 씁니다. 경로와 쿼리는 비교하지 않고, 기본 포트를 적거나 대문자로 적어도 같은 출처입니다(예제 2). 스킴이 없는 `'example.test'`나 `'/any/path'`는 주소로 읽을 수 없어 `SyntaxError`입니다.",
      '아래 표는 보낸 창과 받는 창이 모두 `http://example.test/`일 때의 결과입니다.',
      '`/`는 부른 쪽과 같은 출처라는 뜻입니다. 둘째 인수를 생략하거나 `undefined`를 주면 `/`를 준 것과 같습니다. `{ targetOrigin }` 꼴의 객체로 주어도 됩니다.',
      '출처가 달라 버려진 것은 코드에서 알 수 없지만, Chromium은 개발자 도구 콘솔에 경고를 남깁니다.',
      '경고는 표준이 정한 동작이 아닙니다.',
      '`*`를 적어도 메시지가 가는 곳은 `postMessage`를 부른 대상 창 하나입니다. 다른 점은 그 창의 문서가 어느 출처인지 따지지 않는다는 것뿐입니다.',
      "처음 출처를 적은 `'비밀'`은 버려졌고, `'*'`로 보낸 메시지와 새 출처를 적은 메시지는 옮겨 간 문서에 갔습니다. 그래서 표준은 비밀이 든 메시지에 `*`를 쓰지 말라고 합니다.",
      "불투명한 출처는 `\"null\"`로 적히는데, `'null'`은 주소로 읽을 수 없어 둘째 인수로 쓸 수 없습니다. 다른 출처의 창에서 불투명한 출처의 문서로 보낼 때는 `'*'`만 통합니다. 반면 불투명한 출처도 자기 자신과는 같은 출처라서, 자기 창에 보낼 때는 `/`와 생략도 됩니다.",
      '`sandbox`에 `allow-same-origin`이 없는 iframe의 문서는 불투명한 출처(opaque origin)를 갖습니다. 불투명한 출처는 스킴, 호스트, 포트로 이루어지지 않고, 문자열로 적으면 `"null"`입니다. 값 `null`이 아니라 문자 네 개로 된 문자열입니다.',
      '주소로 정해지는 출처는 스킴, 호스트, 포트 가운데 하나만 달라도 다릅니다.',
      '메시지를 보내는 `postMessage`는 출처가 달라도 쓸 수 있습니다.',
      '`e.origin`은 `postMessage`를 부른 쪽의 출처를 적은 문자열이고, `e.source`는 부른 쪽의 창입니다(예제 3).',
      '창을 가리킬 수 있으면 출처가 달라도 누구나 메시지를 보낼 수 있습니다.',
      '그러므로 받는 쪽이 `e.origin`을 확인하지 않으면 어느 출처의 문서가 보냈는지 가리지 못합니다.',
      '`e.origin`은 믿는 출처와 `===`로 비교합니다. `e.origin`의 끝에는 `/`가 없습니다.',
      '앞부분만 비교하거나 포함 여부를 보면 다른 출처가 통과합니다(예제 6).',
      '`"null"`은 어느 한 iframe을 가리키지 않습니다. 서로 다른 불투명한 출처는 같은 출처가 아니지만, 문자열로 적으면 모두 `"null"`입니다.',
      "`'/'`, `'http://other.test'`, `'*'` 열은 부모가 그 둘째 인수로 보낸 메시지를 iframe이 받았으면 `O`, 받지 못했으면 `X`입니다.",
      '표의 `srcdoc` 문서는 품은 문서와 출처가 같습니다. 그런데 `srcdoc` 문서의 `location.origin`은 주소 `about:srcdoc`에서 나온 값이라 실제 출처와 다릅니다.',
      '`origin`은 어느 출처의 문서가 보냈는지, `source`는 어느 창이 보냈는지를 알려 줍니다. 창이 같아도 안의 문서는 바뀔 수 있습니다.',
      '보통 iframe은 다른 출처의 문서로 옮겨 가면 `source`가 같아도 `e.origin`이 달라집니다. `allow-same-origin`이 없는 `sandbox` iframe도 옮겨 가면 출처가 다른 불투명한 출처로 바뀝니다. 하지만 `e.origin`은 둘 다 `"null"`이라 달라진 것이 보이지 않고, `source`도 그대로입니다. 그래서 이런 `sandbox` iframe의 메시지는 `source`로 어느 iframe인지까지만 가릴 수 있고, 안의 문서가 처음 그 문서인지는 알 수 없습니다. 부모가 이런 iframe에 보낼 때는 `\'*\'`를 쓸 수밖에 없으므로 비밀을 보내지 않습니다.',
      '표준은 출처를 확인한 뒤에도 데이터의 모양이 기대한 것인지 확인하라고 합니다.',
      '출처가 불투명하지 않은 iframe을 위한 코드입니다. 확인을 모두 넣었다고 해서 안전이 보장되는 것은 아닙니다.',
      '`창.postMessage(...)`에서 메시지를 받는 창은 코드를 부른 창이 아니라 점(`.`) 앞에 적은 창입니다. iframe 안에서 `window.postMessage`는 자기 창에, `parent.postMessage`는 부모 창에 보냅니다(예제 4). 점 없이 `postMessage(...)`로 쓰면 자기 창에 보냅니다. 받는 쪽의 `e.source`는 부른 코드의 창입니다.',
      '`postMessage`는 메시지가 처리되기를 기다리지 않습니다.',
      '부른 코드의 다음 줄이 먼저 실행되고, 같은 창에 보낸 두 메시지는 보낸 순서대로 왔습니다.',
      '값은 부르는 순간에 직렬화합니다.',
      '받은 객체는 원래 객체가 아니라 받는 창의 realm에서 새로 만든 객체입니다.',
      '직렬화할 수 없는 함수와 DOM 요소는 앞의 확인용 코드처럼 `DataCloneError`입니다.',
      '놓치지 않으려면 iframe의 스크립트가 리스너를 단 뒤 준비됐다고 먼저 알리고, 부모는 그 신호를 받은 뒤에 보냅니다. 표준도 이 방법을 권합니다. 예제 5의 리스너는 흐름만 보이려고 보낸 쪽을 확인하지 않은 줄인 코드입니다. 출처가 불투명한 iframe의 준비 신호에는 `e.origin`으로 답할 수 없습니다. `e.origin`이 `"null"`이라 둘째 인수로 주면 `SyntaxError`이기 때문입니다. `\'*\'`로 답할 수밖에 없으므로 답에 비밀을 담지 않습니다.',
      "예제의 모든 `<script>` 첫 줄에 `'use strict';`를 붙여도 출력이 같습니다. 예제 문서의 주소는 `http://example.test/`이고, 출력은 부모 문서(iframe이 없으면 그 문서)의 `console.log`가 찍은 것입니다.",
      '따로 적지 않으면 `http://example.test/` 문서에서 실행했습니다.',
      '확인용 코드에서 `sandbox="allow-scripts"` iframe의 `contentWindow`를 얻어',
      '확인용 코드에서 `http://example.test/` 문서가 `http://other.test/child`를 iframe에 넣고 그 창의',
      "확인용 코드에서 `'다름'`은 `{ targetOrigin: 'https://example.test' }`로, `'같음'`은 `{ targetOrigin: 'http://example.test' }`로, `'빈 객체'`는 `{}`로, `'끝'`은 `'*'`로 자기 창에 보냈습니다.",
      '생략은 `*`와 다릅니다.',
      "확인용 코드에서 `postMessage('x', 'https://example.test')`를 부르니 경고",
      "확인용 코드에서 `http://example.test/`는 `http://other.test/moved`를 iframe에 넣었고, 안의 문서는 `http://third.test/child`로 옮겨 갔습니다. 옮겨 간 뒤에 부모가 `'비밀'`을 `'http://other.test'`로, `'새 출처'`를 `'http://third.test'`로, `'별표'`를 `'*'`로 보냈습니다.",
      "확인용 코드에서 `sandbox=\"allow-scripts\"` iframe이 자기 창에 `'빗금'`을 `'/'`로, `'생략'`을 둘째 인수 없이,",
      "확인용 코드에서 `http://evil.test/` 문서가 `http://example.test/receiver`를 iframe에 넣고 `'삭제'`를 보냈습니다.",
      '확인용 코드에서 자기 창에 보낸 메시지의 `e.origin`을',
      '확인용 코드에서 `http://example.test/`가 `http://example.test.evil.test/child`를 iframe에 넣고 메시지를 받으니',
      '확인용 코드에서 `sandbox="allow-scripts"` iframe 두 개가 부모에게 메시지를 하나씩 보내니',
      '아래 표는 부모가 `http://example.test/`일 때 iframe 종류마다 확인한 결과입니다.',
      '확인용 코드에서 `srcdoc` iframe이 `location.origin`과 `self.origin`을 보내니',
      '실제 출처와 다릅니다. 확인용 코드에서 `srcdoc` iframe이',
      '주소가 `about:blank`인 문서도 그렇습니다.',
      '표의 넷째 행처럼 부모와 출처가 같은 문서에 `allow-scripts`와 `allow-same-origin`을 함께 주면, 안의 문서가 `sandbox` 속성을 지우고 자신을 다시 열어 제한을 벗어날 수 있다고 HTML 표준이 경고합니다. 부모와 출처가 같은 문서라면 `e.origin`을 얻으려고 `allow-same-origin`을 더하지 않습니다.',
      "확인용 코드에서 `http://other.test/leave`를 iframe에 넣으니, 이 문서는 `'처음'`을 보내고 `http://evil.test/in`으로 옮겨 갔고 옮겨 간 문서는 `'바뀜'`을 보냈습니다. 부모가 `e.data`, `e.origin`, `e.source === iframe.contentWindow`를 이어 적은 값은",
      '아래는 이 페이지가 권하는 리스너의 모양입니다. `source` 확인은 iframe이 여러 개일 때 어느 것이 보냈는지 가리려고 더했습니다. `iframe`은 메시지를 보내는 iframe 요소를 담은 변수이고,',
      "확인용 코드에서 자기 창에 `'하나'`를 `'/'`로 보내고, 다음 줄에서 `'다음 줄'`을 기록하고, `'둘'`을 `'/'`로 보냈습니다.",
      '확인용 코드에서 `{ n: 1 }`인 객체 `o`를 자기 창에 보낸 뒤 `o.n = 2`를 실행했습니다.',
      '확인용 코드에서 부모가 `srcdoc` iframe에 `{ n: 1 }`을 보내니,',
      "확인용 코드에서 `srcdoc` iframe을 넣자마자 `contentWindow`를 `w`에, `w.document`를 `before`에 담았습니다. 자식이 `'준비됨'`을 보낸 뒤에 확인하니",
      '출력 1번째 줄은 14행입니다.',
      '출력 1번째 줄은 10행입니다.',
      '출력 1번째 줄은 8행이 찍은 것으로,',
      '출력 세 줄은 11행이 9행의 주소를 차례로 비교한 것입니다.',
      '마지막 항목은 표준과 Chromium이 다릅니다. 스킴을 빼고 적은 `localhost:3000`은 스킴이 `localhost`인 주소로 읽힙니다. 표준의 단계대로면 출처가 달라 오류 없이 버려집니다.',
      '받는 쪽 출처는 `http://`나 `https://`부터 적습니다.',
      '메시지는 보낼 때 창에 있던 문서로 갑니다. iframe을 넣은 직후에는 넣으려는 문서가 아직 열리지 않아, 창에는 빈 문서가 있습니다.',
      '이때 보낸 메시지는 빈 문서로 가고, 그 문서에는 리스너가 없습니다(예제 5).',
      '나중에 열린 문서는 리스너를 얼마나 빨리 달든 일찍 보낸 메시지를 받지 못합니다. HTML 표준에서 메시지를 전달하는 태스크는 보낼 때의 문서에 묶이고, 그 문서가 다른 문서로 바뀌면 실행되지 않습니다.',
      '출처가 다른 문서를 넣을 때 받는 쪽 출처를 바르게 적으면, 일찍 보낸 메시지는 출처 비교에서도 걸립니다. `sandbox`가 없으면 처음의 빈 문서는 부모와 출처가 같기 때문입니다.',
      '문서가 이미 열려 있으면 메시지가 전달될 때 리스너가 있는지가 중요합니다. 보낼 때는 없어도 됩니다.',
      '전달될 때 리스너가 없으면 놓치고, 나중에 달아도 다시 오지 않습니다.',
      '창을 가리키는 값이 낡아서 놓치는 것은 아닙니다. `contentWindow`와 `e.source`는 안의 문서가 바뀐 뒤에도 같은 값이고, 그 안의 전역 객체만 문서와 함께 바뀔 수 있습니다.',
      '이런 문서에서 `location.origin`과 비교하면 출처가 불투명한 문서가 보낸 메시지가 통과합니다. 확인용 코드에서 `srcdoc` iframe이 다른 `sandbox="allow-scripts"` iframe의 메시지를 받으니 `e.origin === location.origin`은 `true`, `e.origin === self.origin`은 `false`였습니다. 그래서 `srcdoc`이나 `about:blank` 문서에서 자기와 같은 출처가 보낸 메시지인지 볼 때는 `location.origin`이 아니라 `self.origin`과 비교합니다. `self.origin`도 `"null"`인 문서에서는 이 비교로 가릴 수 없습니다.\n',
      '"출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제의 HTML 파일의 N번째 행, "자식 N행"은 `child.js`의 N번째 행입니다. 여러 출력 줄을 한 줄로 적을 때는 줄 사이를 `|`로 잇습니다.',
    )
    const delay = concept.examples[4].resources![0]
    expect(delay).toEqual({ path: '/child.js', file: 'child.js', delayMs: 100 })
  })

  it('예제 설명, 퀴즈 해설, 흔한 오해 본문', () => {
    has(
      '부모가 `sandbox` iframe에 메시지 두 개를 보냅니다. iframe은 받은 메시지를 부모에게 돌려보냅니다.',
      '자기 창에 메시지를 보내면서 둘째 인수를 바꿔 봅니다. 메시지의 내용은 둘째 인수에 적은 문자열과 같습니다.',
      '`sandbox` iframe이 부모에게 메시지를 보냅니다. 부모는 `e.origin`과 `e.source`를 확인합니다.',
      'iframe의 스크립트가 자기 창과 부모 창에 메시지를 하나씩 보냅니다. 자기 창에서 받은 메시지는 부모에게 알립니다.',
      "부모는 iframe을 넣자마자 `'하나'`를 보내고, iframe이 `'준비됨'`을 보내면 `'둘'`로 답합니다. 자식 스크립트 파일의 응답은 100ms 늦습니다. 늦추지 않고 실행해도 출력은 같았습니다.",
      '믿는 출처 하나와 주소 문자열 셋을 세 가지 방법으로 비교합니다. 메시지를 보내지 않고 문자열 비교만 합니다.',
    )
    expect(
      [...mdx.matchAll(/explanation=(?:"([^"]+)"|\{\s*'([^']+)'\s*\})/g)].map((x) => x[1] ?? x[2]),
    ).toEqual([
      '받는 문서의 출처와 둘째 인수의 출처가 다르면 부른 자리에 오류 없이 메시지가 버려집니다. 둘째 인수가 *인 메시지는 전달됩니다.',
      'SyntaxError는 부른 자리에서 나고 메시지는 그 뒤의 태스크에서 옵니다. 경로는 비교하지 않고, 스킴이 다른 https 주소로 보낸 것은 버려집니다.',
      'allow-same-origin이 없는 sandbox iframe은 출처가 불투명해서 e.origin이 문자열 "null"이고, 부모의 location.origin과 다릅니다. e.source는 메시지를 보낸 창, 곧 iframe의 창입니다.',
      "'가'는 iframe 자신에게, '나'는 부모에게 갑니다. iframe이 '가'를 받아 다시 보낸 메시지는 '나'보다 뒤에 부모에게 옵니다.",
      "'하나'는 그때 창에 있던 빈 문서로 가서, 나중에 열린 문서는 받지 못합니다. 준비 신호를 받은 뒤에 보낸 '둘'은 iframe이 받아 돌려보냅니다.",
      'startsWith는 뒤에 다른 호스트 이름이 붙은 주소를, includes는 앞에 글자가 붙은 주소를 통과시킵니다.',
    ])
    const bodies = [...mdx.matchAll(/<Callout type="misconception"[^>]*>([\s\S]*?)<\/Callout>/g)]
    expect(bodies.map((x) => x[1].trim())).toEqual([
      '둘째 인수를 주소로 읽을 수 있고 첫째 인수로 준 값을 직렬화할 수 있으면, 출처가 달라 버려져도 오류도 이벤트도 없습니다(예제 1).',
      '`*`를 적어도 점 앞의 창 하나에 갑니다. 그 창의 출처를 따지지 않을 뿐입니다(예제 4).',
      '`https://shop.test.evil.test`도 `https://shop.test`로 시작합니다(예제 6).',
      '메시지는 보낼 때 창에 있던 문서로 가므로, 뒤에 열린 문서는 받지 못합니다(예제 5).',
    ])
  })

  it('simplifications의 실측 환경, 콘솔 경고, 비교하는 때, 안전 항목', () => {
    for (const item of [
      '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-30에 받은 WHATWG HTML 표준입니다. 예제 5, 출처가 여러 개 필요한 확인용 코드, 콘솔 경고, iframe과 출처 표는 Chromium에서만 확인했고 나머지는 macOS의 WebKit에서도 같았습니다. Firefox는 확인하지 않았습니다.',
      '받는 쪽 출처가 다를 때 콘솔에 경고가 남는 것은 Chromium의 동작이고 표준이 정한 것이 아닙니다.',
      '받는 쪽 출처를 비교하는 때가 메시지를 전달할 때라는 설명은 표준의 단계를 근거로 적은 것이고, 예제의 실행 결과로 가린 것이 아닙니다.',
      '본문의 "부른 쪽"과 "부른 코드의 창"은 표준의 incumbent settings object를 가리키고, 보통 postMessage를 호출한 스크립트의 창과 같습니다.',
      '표준에서는 보낼 때의 문서가 다른 문서로 바뀌면 메시지를 전달하는 태스크가 실행되지 않습니다. Chromium에서는 부하를 줬을 때, 부모가 iframe의 창에 직접 단 리스너에 문서가 막 바뀐 뒤 이벤트가 온 경우가 드물게 있었습니다. 새 문서의 스크립트가 단 리스너가 받은 적은 없었습니다.',
      '표준은 보낸 쪽의 출처와 데이터의 모양을 확인하라고 권하고, 이 확인만으로 안전이 보장되지는 않습니다.',
    ]) {
      expect(concept.simplifications).toContain(item)
    }
  })

  it('"결과와 이유"의 풀이가 expectedOutput과 같다', () => {
    const says = (n: number, ...sentences: string[]) => {
      for (const sentence of sentences) expect(sectionOf(n), `예제 ${n}`).toContain(sentence)
    }
    const line = (n: number, at: number) => pageSrc(n).split('\n')[at - 1]

    expect(line(1, 16)).toContain(`console.log('${out(1)[0]}')`)
    expect(out(1)[1]).toBe('받음 둘')
    says(
      1,
      "출력 1번째 줄은 16행입니다. 15행의 `postMessage`가 오류 없이 돌아와 다음 줄이 실행됐습니다. `'하나'`는 둘째 인수의 출처 `http://example.test`가 iframe 문서의 불투명한 출처와 달라 버려집니다.",
      `출력 2번째 줄은 11행이 찍은 것으로, 20행에서 \`'*'\`를 적어 보낸 \`'${out(1)[1].split(' ')[1]}'\`을 iframe이 8행에서 돌려보낸 것입니다.`,
    )

    const [bad, error] = out(2)[0].split(' ')
    const sent = out(2)
      .slice(1)
      .map((x) => x.replace('받음 ', ''))
    expect(sent).toEqual(['http://example.test/any/path', '/', '*'])
    says(
      2,
      `\`'${bad}'\`는 주소로 읽을 수 없어 12행이 ${c(error)}를 던지고, 14행이 부른 자리에서 바로 출력합니다.`,
      `2번째 줄은 경로가 달라도 출처가 같은 주소, 3번째 줄은 ${c(sent[1])}, 4번째 줄은 ${c(sent[2])}를 둘째 인수로 보낸 메시지입니다. \`'https://example.test'\`로 보낸 메시지는 스킴이 달라 버려져 출력이 없습니다.`,
    )

    const [origin, same] = out(3)[0].split(' ')
    expect(out(3)[1]).toBe('true false')
    says(
      3,
      `iframe 문서의 출처는 불투명해서 \`e.origin\`이 문자열 ${c(origin)}이고, 부모의 \`location.origin\`은 \`http://example.test\`라 비교는 ${c(same)}입니다.`,
      '`e.source`는 15행에서 `postMessage`를 부른 iframe의 창이므로 `child`와 같고 부모의 `window`와는 다릅니다.',
    )

    expect(out(4)).toEqual(['부모: 나', '부모: 자식이 받은 가'])
    says(
      4,
      "13행의 `parent.postMessage`가 부모에게 보낸 `'나'`입니다. 12행의 `window.postMessage`가 보낸 `'가'`는 iframe 자신이 받습니다. 출력 2번째 줄은 iframe이 `'가'`를 받는 태스크에서 11행이 부모에게 보낸 메시지라, 먼저 큐에 들어간 `'나'`보다 뒤에 옵니다.",
    )

    expect(out(5)).toEqual(['준비됨', '받음 둘'])
    says(
      5,
      "16행이 보낸 `'하나'`는 그때 창에 있던 빈 문서로 가고, 그 문서에는 리스너가 없습니다. 나중에 열린 문서는 리스너를 얼마나 빨리 달든 `'하나'`를 받지 못합니다.",
      `출력 1번째 줄은 자식 2행이 보낸 \`'${out(5)[0]}'\`을 9행이 찍은 것입니다. 출력 2번째 줄은 10행이 보낸 \`'둘'\`을 자식 1행이 받아 돌려보낸 것입니다.`,
    )

    expect(out(6)).toEqual(['true true true', 'false true true', 'false false true'])
    says(
      6,
      '1번째 줄의 `https://shop.test`는 세 비교가 모두 `true`입니다. 2번째 줄의 `https://shop.test.evil.test`는 `===`만 `false`입니다. 믿는 출처로 시작하고 `shop.test`를 포함하기 때문입니다. 3번째 줄의 `https://myshop.test`는 `shop.test`를 포함해 `includes`만 `true`입니다.',
    )
  })

  // 예제별로 본문에 나오는 순서대로 [파일, 행, 그 행의 코드 조각]. 파일이 '자식'이면 child.js다.
  const LINES: ['' | '자식', number, string][][] = [
    [
      ['', 16, "console.log('오류 없음')"],
      ['', 15, "child.postMessage('하나', 'http://example.test')"],
      ['', 11, 'console.log(e.data)'],
      ['', 20, "child.postMessage('둘', '*')"],
      ['', 8, "parent.postMessage('받음 ' + e.data, '*')"],
    ],
    [
      ['', 14, "console.log(target + ' ' + e.name)"],
      ['', 12, 'window.postMessage(target, target)'],
      ['', 14, "console.log(target + ' ' + e.name)"],
      ['', 9, "console.log('받음 ' + e.data)"],
    ],
    [
      ['', 10, 'console.log(JSON.stringify(e.origin)'],
      ['', 11, 'console.log(e.source === child, e.source === window)'],
      ['', 15, "parent.postMessage('안녕', '*')"],
    ],
    [
      ['', 8, "console.log('부모: ' + e.data)"],
      ['', 13, "parent.postMessage('나', '*')"],
      ['', 12, "window.postMessage('가', '*')"],
      ['', 11, "parent.postMessage('자식이 받은 ' + e.data, '*')"],
    ],
    [
      ['', 16, "child.postMessage('하나', '*')"],
      ['자식', 2, "parent.postMessage('준비됨', '*')"],
      ['', 9, 'console.log(e.data)'],
      ['', 10, "e.source.postMessage('둘', e.origin)"],
      ['자식', 1, "parent.postMessage('받음 ' + e.data, '*')"],
    ],
    [
      ['', 11, 'console.log(origin === trusted'],
      ['', 9, 'const origins ='],
    ],
  ]

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    for (const n of NUMBERS) {
      for (const [file, line, code] of LINES[n - 1]) {
        const source = file === '' ? pageSrc(n) : exampleFile('child.js')
        expect(source.split('\n')[line - 1], `예제 ${n} ${file}${line}행`).toContain(code)
      }
      const told = [...sectionOf(n).matchAll(/(자식 )?(\d+)행/g)].map((x) => [
        x[1] ? '자식' : '',
        Number(x[2]),
      ])
      expect(told, `예제 ${n}`).toEqual(LINES[n - 1].map(([file, line]) => [file, line]))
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
  // 예제 n의 명세(resources, settleMs)로 고친 소스를 실행한다.
  const run = (n: number, edit: (source: string) => string, editResource = (x: string) => x) =>
    limit(() => {
      const example = exampleOf(n)
      if (example.runtime !== 'browser') throw new Error('browser 예제가 아닙니다')
      const input = toRunnerInput(example, exampleFile)
      return runBrowserExample(browser, {
        ...input,
        source: edit(input.source),
        resources: input.resources.map((r) =>
          'body' in r ? { ...r, body: editResource(r.body) } : r,
        ),
      })
    })
  // DOCS의 문서를 주소대로 응답하는 페이지 하나를 연다.
  const withPage = <T>(task: (p: Page) => Promise<T>) =>
    limit(async () => {
      const context = await browser.newContext()
      try {
        await context.route('**/*', (route) => {
          const body = DOCS[route.request().url()]
          return body === undefined
            ? route.abort()
            : route.fulfill({ contentType: 'text/html; charset=utf-8', body })
        })
        return await task(await context.newPage())
      } finally {
        await context.close()
      }
    })
  const evaluate = <T = unknown>(p: Page, body: string) =>
    p.evaluate(`(async()=>{${body}})()`) as Promise<T>

  it('모든 <script>와 child.js 맨 앞에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const strict = (source: string) => {
      const count = source.split('<script>\n').length - 1
      expect(count + source.split("<script src='/child.js'>").length - 1).toBe(
        source.split('<script').length - 1,
      )
      return source.replaceAll('<script>\n', "<script>\n'use strict';\n")
    }
    const outputs = await Promise.all(
      NUMBERS.map((n) => run(n, strict, (body) => `'use strict';\n${body}`)),
    )
    expect(outputs).toEqual(NUMBERS.map(out))
  }, 30_000)

  it('예제 5는 자식 스크립트의 응답을 늦추지 않아도 출력이 같다', async () => {
    const example = exampleOf(5)
    if (example.runtime !== 'browser') throw new Error('browser 예제가 아닙니다')
    const input = toRunnerInput(example, exampleFile)
    const resources = input.resources.map((r) => ('body' in r ? { ...r, delayMs: 0 } : r))
    expect(resources).toHaveLength(1)
    expect(await limit(() => runBrowserExample(browser, { ...input, resources }))).toEqual(out(5))
  }, 30_000)

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string>> | undefined
  const modelOutputs = () =>
    (modelRun ??= Promise.all(
      MODELS.map(async (x) => {
        const edit = (source: string) => x.subs.reduce((s, sub) => rep(s, ...sub), source)
        return [x.id, (await run(Number(x.id[0]), edit)).join(' | ')]
      }),
    ).then(Object.fromEntries))

  it('오답 모델 23개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(23)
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

  it('배제 문장 23줄이 모델의 출력과, 처음 달라지는 줄의 번호와 실제 값을 든다', async () => {
    const outputs = await modelOutputs()
    for (const n of NUMBERS) {
      const bullets = sectionOf(n)
        .split('\n')
        .filter((line) => line.startsWith('- '))
      expect(bullets, `예제 ${n}`).toEqual(
        modelsOf(n).map((x) => {
          const lines = outputs[x.id].split(' | ')
          let i = 0
          while (i < lines.length && lines[i] === out(n)[i]) i += 1
          const actual =
            i < out(n).length
              ? `실제 ${i + 1}번째 줄은 ${c(out(n)[i])}입니다.`
              : `실제로는 ${i + 1}번째 줄이 없습니다.`
          return `- ${x.premise} 생각하면 출력이 ${c(outputs[x.id])}이어야 합니다. ${actual}`
        }),
      )
    }
  }, 30_000)

  it('둘째 인수 표 17행이 실행 결과와 같다', async () => {
    expect(targetRows.map((x) => x.target)).toEqual([
      "'http://example.test'",
      "'http://example.test/'",
      "'http://example.test/any/path?q=1'",
      "'http://example.test:80'",
      "'HTTP://EXAMPLE.TEST'",
      "'https://example.test'",
      "'http://example.test:8080'",
      "'http://www.example.test'",
      "'/'",
      "'*'",
      '(생략)',
      'undefined',
      "'example.test'",
      "'//example.test'",
      "'/any/path'",
      "'null'",
      "''",
    ])
    const results = await withPage(async (p) => {
      await p.goto('http://example.test/')
      const list: string[] = []
      for (const { target } of targetRows) {
        const args = target === '(생략)' ? "'값'" : `'값',${target}`
        // 뒤에 '*'로 보낸 표시가 올 때까지 오지 않은 메시지는 버려진 것이다.
        list.push(
          await evaluate<string>(
            p,
            `${NEXT}const got=[];const end=next((e)=>{got.push(e.data);return e.data==='표시'});let error;try{window.postMessage(${args})}catch(e){error=e.name}window.postMessage('표시','*');await end;return error??(got.includes('값')?'전달됨':'버려짐')`,
          ),
        )
      }
      return list
    })
    expect(results).toEqual(targetRows.map((x) => x.result))
  }, 30_000)

  it('iframe과 출처 표 6행의 모든 칸이 실행 결과와 같다', async () => {
    expect(frameRows.map((x) => x.frame)).toEqual([
      'src="/child"',
      'srcdoc="…"',
      'sandbox="allow-scripts" src="/child"',
      'sandbox="allow-scripts allow-same-origin" src="/child"',
      'src="http://other.test/child"',
      'src="http://other.test:8080/child"',
    ])
    const results = await withPage(async (p) => {
      const list: typeof frameRows = []
      for (const { frame } of frameRows) {
        await p.goto('http://example.test/')
        const attributes = [...frame.matchAll(/([a-z]+)="([^"]*)"/g)]
        expect(attributes.map((x) => x[0]).join(' ')).toBe(frame)
        const set = attributes
          .map(([, name, value]) => {
            const actual = name === 'srcdoc' ? `<script>${CHILD}</script>` : value
            return `f.setAttribute(${JSON.stringify(name)},${JSON.stringify(actual)})`
          })
          .join(';')
        const [origin, received] = await evaluate<[string, string[]]>(
          p,
          `${open(set)}for(const t of ['/','http://other.test','*'])w.postMessage(t,t);${COLLECT}return [e.origin,received]`,
        )
        const mark = (target: string) => (received.includes(target) ? 'O' : 'X')
        list.push({
          frame,
          origin: JSON.stringify(origin),
          slash: mark('/'),
          other: mark('http://other.test'),
          star: mark('*'),
        })
      }
      return list
    })
    expect(results).toEqual(frameRows)
  }, 30_000)

  it('확인용 코드 18개의 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    const names = Object.keys(CONFIRM_CODE) as ConfirmName[]
    expect(names).toHaveLength(18)
    const results = await Promise.all(
      names.map((name) =>
        withPage(async (p) => {
          await p.goto('http://example.test/')
          return [name, await evaluate<string>(p, CONFIRM_CODE[name])] as const
        }),
      ),
    )
    expect(Object.fromEntries(results)).toEqual(
      Object.fromEntries(names.map((name) => [name, CONFIRM[name][0]])),
    )
    for (const [name, result] of results) {
      for (const sentence of CONFIRM[name][1](result)) expect(mdx, name).toContain(sentence)
    }
  }, 30_000)

  it('출처가 여러 개인 확인용 코드의 결과가 부록과 같고, 본문에 있다', async () => {
    const entries = Object.entries(ROUTED)
    const results = await Promise.all(
      entries.map(([name, [url, code]]) =>
        withPage(async (p) => {
          await p.goto(url)
          return [name, await evaluate(p, code)] as const
        }),
      ),
    )
    expect(Object.fromEntries(results)).toEqual(
      Object.fromEntries(entries.map(([name, [, , expected]]) => [name, expected])),
    )
    for (const [name, result] of results) {
      for (const sentence of ROUTED[name][3](result as never)) {
        expect(mdx, name).toContain(sentence)
      }
    }
  }, 30_000)

  it('받는 쪽 출처가 다르면 Chromium이 콘솔에 경고를 남긴다', async () => {
    const message = await withPage(async (p) => {
      await p.goto('http://example.test/')
      const warned = p.waitForEvent('console')
      await evaluate(p, "postMessage('x','https://example.test')")
      const got = await warned
      return [got.type(), got.text()]
    })
    expect(message).toEqual(['warning', WARNING])
    has(`경고 ${c(message[1])}가 남았습니다.`)
  }, 30_000)
})
