import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  launchBrowser,
  ORIGIN,
  runBrowserExample,
  type RunnerResource,
} from '../../../tests/helpers/run-browser-example'
import { concept as errorHandling } from '../error-handling/meta'
import { concept as eventLoop } from '../event-loop/meta'
import { concept as structuredCloneConcept } from '../structured-clone/meta'
import { concept as typedArray } from '../typed-array/meta'
import { concept } from './meta'
import { globalRows, resultRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 전역 표의 칸, 확인용 코드를 실제로 실행한다. 워커는 호스트 API라
// 브라우저에서 확인한다. cross, syntax, rest, endless는 표준과 다르거나 표준이 시점을 정하지 않은
// Chromium 실측이므로 실패하면 구현이 바뀐 것인지 먼저 본다.

const dir = import.meta.dirname
const read = (...path: string[]) => readFileSync(join(dir, ...path), 'utf8')
const mdx = read('content.mdx')
const exampleOf = (n: number) => concept.examples[n - 1]
const pageSrc = (n: number) => read('examples', exampleOf(n).file)
const workerSrc = (n: number) => read('examples', `${exampleOf(n).id}-worker.js`)
const answerText = (n: number) => exampleOf(n).expectedOutput.join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string) => `\`${value}\``
const linksOf = (text: string) => [
  ...new Set([...text.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])),
]

const quizzes = () =>
  [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((x) => {
    const body = x[1]
    // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
    const source = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
    return {
      example: Number(body.match(/question="예제 (\d+)/)![1]),
      choices: JSON.parse(runInNewContext(`JSON.stringify(${source})`)) as string[],
      answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
      explanation: body.match(/explanation="([^"]*)"/)![1],
    }
  })

type Pair = string[]

// 찾을 글자가 정확히 한 번 있어야 바꾼다.
const rep = (source: string, pairs: Pair[]) =>
  pairs.reduce((s, [from, to]) => {
    expect(s.split(from).length, from).toBe(2)
    return s.replace(from, () => to)
  }, source)

// 워커 대신 같은 페이지에서 워커 코드를 실행하는 대역. pass는 메시지를 넘기는 방법이고,
// late면 보낼 때가 아니라 받을 때 pass를 적용한다.
const fake = (n: number, pass: string, late = false): Pair => [
  `new Worker('/${exampleOf(n).id}-worker.js')`,
  `(() => { const page = new EventTarget(), inner = new EventTarget(), pass = ${pass}; page.postMessage = (d) => { ${late ? '' : 'd = pass(d); '}setTimeout(() => inner.dispatchEvent(new MessageEvent('message', { data: ${late ? 'pass(d)' : 'd'} }))); }; const reply = (d) => { d = pass(d); setTimeout(() => page.dispatchEvent(new MessageEvent('message', { data: d }))); }; setTimeout(() => new Function('addEventListener', 'postMessage', ${JSON.stringify(workerSrc(n))})((t, f) => inner.addEventListener(t, f), reply)); return page; })()`,
]
const SHALLOW = '(d) => (d && typeof d === "object" ? { ...d } : d)'

// name은 "결과와 이유"의 모델 이름, why는 퀴즈 해설의 "~ 생각할 때" 앞 구절, output은 " / "로 이은 출력.
type Model = {
  id: string
  name: string
  why: string
  output: string
  page: Pair[]
  worker: Pair[]
  lead?: string
}

// busy 워커 코드를 페이지의 스레드에서 실행하고 MessageChannel로 전달하는 대역.
const SAME_THREAD: Pair = [
  "new Worker('/busy-worker.js')",
  `(() => { const w = new EventTarget(), c = new MessageChannel(); c.port1.onmessage = (e) => w.dispatchEvent(new MessageEvent('message', { data: e.data })); setTimeout(() => new Function('postMessage', ${JSON.stringify(workerSrc(4))})((d) => c.port2.postMessage(d))); return w; })()`,
]
// 페이지의 반복문을 타이머를 기다리는 것으로 바꾼다. 4C는 대역 안의 while 문이 남도록 이것을 먼저 적용한다.
const AWAIT_LOOP: Pair[] = [
  ['(e) => {', 'async (e) => {'],
  [
    'while (performance.now() < end) {}',
    'await new Promise((r) => setTimeout(r, end - performance.now()));',
  ],
]

// "결과와 이유"에 나오는 순서다.
const MODELS: Model[] = [
  {
    id: '1A',
    name: '같은 객체를 함께 쓴다는',
    why: '같은 객체를 함께 쓴다고',
    output: '2 2 / true',
    page: [fake(1, '(d) => d')],
    worker: [],
  },
  {
    id: '1B',
    name: '겉만 복사하고 안의 배열은 함께 쓴다는',
    why: '겉만 복사하고 안의 배열은 함께 쓴다고',
    output: '2 2 / false',
    page: [fake(1, SHALLOW)],
    worker: [],
  },
  {
    id: '1C',
    name: '워커에서는 받은 객체를 바꿀 수 없다는',
    why: '워커에서는 받은 객체를 바꿀 수 없어 변경이 무시된다고',
    output: '1 1 / false',
    page: [],
    worker: [["  e.data.items.push('배');\n", '']],
  },
  {
    id: '2A',
    name: '워커가 읽을 때의 값이 간다는',
    why: '워커가 읽을 때의 값이 간다고',
    output: '받은 id 3 지금 id 3 / 받은 id 3 지금 id 3',
    page: [fake(2, 'structuredClone', true)],
    worker: [],
  },
  {
    id: '2B',
    name: '워커 파일을 받기 전에 보낸 메시지는 사라진다는',
    why: '워커 파일을 받기 전에 보낸 메시지는 사라진다고',
    output: '',
    page: [
      [
        'worker.postMessage(task);\ntask.id = 2;\nworker.postMessage(task);\ntask.id = 3;',
        'task.id = 3;',
      ],
    ],
    worker: [],
  },
  {
    id: '2C',
    name: '이어서 보내면 마지막 메시지만 간다는',
    why: '이어서 보내면 마지막 메시지만 간다고',
    output: '받은 id 2 지금 id 3',
    page: [['worker.postMessage(task);\ntask.id = 2;', 'task.id = 2;']],
    worker: [],
  },
  {
    id: '3A',
    name: '페이지와 전역을 함께 쓴다는',
    why: '페이지와 전역을 함께 쓴다고',
    output: 'object object number function / number 5',
    page: [
      [
        "new Worker('/global-worker.js')",
        "(() => { const w = new EventTarget(); const s = document.createElement('script'); s.textContent = \"var total = 1;\"; document.head.append(s); setTimeout(() => w.dispatchEvent(new MessageEvent('message', { data: [typeof window, typeof document, typeof count, typeof setTimeout].join(' ') }))); return w; })()",
      ],
    ],
    worker: [],
  },
  {
    id: '3B',
    name: 'DOM만 없고 전역 변수는 함께 쓴다는',
    why: 'DOM만 없고 전역 변수는 함께 쓴다고',
    output: 'undefined undefined number function / number 5',
    page: [
      [
        "new Worker('/global-worker.js')",
        "(() => { const w = new EventTarget(); const s = document.createElement('script'); s.textContent = \"var total = 1;\"; document.head.append(s); setTimeout(() => new Function('postMessage', 'window', 'document', \"postMessage([typeof window, typeof document, typeof count, typeof setTimeout].join(' '));\")((d) => w.dispatchEvent(new MessageEvent('message', { data: d })))); return w; })()",
      ],
    ],
    worker: [],
  },
  {
    id: '3C',
    name: '`window`는 있고 `document`만 없다는',
    why: 'window는 있고 document만 없다고',
    output: 'object undefined undefined function / undefined 5',
    page: [],
    worker: [['var total = 1;', 'self.window = self;\nvar total = 1;']],
  },
  {
    id: '3D',
    name: '브라우저가 주는 API가 하나도 없다는',
    why: '브라우저가 주는 API가 하나도 없다고',
    output: 'undefined undefined undefined undefined / undefined 5',
    page: [],
    worker: [['var total = 1;', 'self.setTimeout = undefined;\nvar total = 1;']],
  },
  {
    id: '4A',
    name: '워커의 반복문도 페이지의 타이머를 막는다는',
    why: '워커의 반복문도 페이지의 타이머를 막는다고',
    output: '워커가 도는 동안 false / 페이지가 도는 동안 false',
    page: [SAME_THREAD],
    worker: [],
  },
  {
    id: '4B',
    name: '페이지의 반복문도 타이머를 막지 않는다는',
    why: '페이지의 반복문도 타이머를 막지 않는다고',
    output: '워커가 도는 동안 true / 페이지가 도는 동안 true',
    page: AWAIT_LOOP,
    worker: [],
  },
  {
    id: '4C',
    name: '워커의 반복문만 페이지의 타이머를 막는다는',
    why: '워커의 반복문만 페이지의 타이머를 막는다고',
    output: '워커가 도는 동안 false / 페이지가 도는 동안 true',
    page: [...AWAIT_LOOP, SAME_THREAD],
    worker: [],
  },
  {
    id: '5A',
    name: '새 메시지가 도는 코드를 끊고 먼저 처리된다는',
    why: '새 메시지가 도는 코드를 끊고 먼저 처리된다고',
    output: '시작 / 중지 받음 / 중간에 멈춤',
    page: [],
    worker: [
      [
        "  while (performance.now() < end && !stopped) {}\n  postMessage(stopped ? '중간에 멈춤' : '끝까지 돎');",
        "  const loop = () => (performance.now() < end && !stopped ? setTimeout(loop) : postMessage(stopped ? '중간에 멈춤' : '끝까지 돎'));\n  loop();",
      ],
    ],
  },
  {
    id: '5B',
    name: '도는 동안 온 메시지는 버려진다는',
    why: '도는 동안 온 메시지는 버려진다고',
    output: '시작 / 끝까지 돎',
    page: [["  if (e.data === '시작') worker.postMessage('중지');\n", '']],
    worker: [],
  },
  {
    id: '5C',
    name: '메시지마다 변수까지 따로 가지고 동시에 처리된다는',
    why: '메시지마다 변수까지 따로 가지고 동시에 처리된다고',
    output: '시작 / 중지 받음 / 끝까지 돎',
    page: [],
    worker: [
      [
        "  while (performance.now() < end && !stopped) {}\n  postMessage(stopped ? '중간에 멈춤' : '끝까지 돎');",
        "  const loop = () => (performance.now() < end ? setTimeout(loop) : postMessage('끝까지 돎'));\n  loop();",
      ],
    ],
  },
  {
    id: '6A',
    name: '둘째 인수를 주어도 원래 버퍼가 그대로라는',
    why: '둘째 인수를 주어도 원래 버퍼가 그대로라고',
    output: '복사한 뒤 8 / 옮긴 뒤 8 / 워커가 받은 크기 8 / 워커가 받은 크기 8',
    page: [['worker.postMessage(moved, [moved]);', 'worker.postMessage(moved);']],
    worker: [],
  },
  {
    id: '6B',
    name: '둘째 인수가 없어도 옮긴다는',
    why: '둘째 인수가 없어도 옮긴다고',
    output: '복사한 뒤 0 / 옮긴 뒤 0 / 워커가 받은 크기 8 / 워커가 받은 크기 8',
    page: [['worker.postMessage(copied);', 'worker.postMessage(copied, [copied]);']],
    worker: [],
  },
  {
    id: '6C',
    name: '옮기면 받는 쪽도 빈 버퍼를 받는다는',
    why: '옮기면 받는 쪽도 빈 버퍼를 받는다고',
    output: '복사한 뒤 8 / 옮긴 뒤 0 / 워커가 받은 크기 8 / 워커가 받은 크기 0',
    page: [
      [
        'worker.postMessage(moved, [moved]);',
        'moved.transfer();\nworker.postMessage(new ArrayBuffer(0));',
      ],
    ],
    worker: [],
  },
  {
    id: '7A',
    name: '`postMessage`가 워커의 예외를 던진다는',
    why: 'postMessage가 워커의 예외를 던진다고',
    output: 'catch',
    page: [
      ['  worker.postMessage([]);\n', '  worker.postMessage([]);\n  throw 0;\n'],
      [
        "  console.log('error 이벤트', e.message.includes('빈 목록'), e.error === null);\n  worker.postMessage(['가']);\n",
        '',
      ],
    ],
    worker: [],
  },
  {
    id: '7B',
    name: '`error` 이벤트에 예외 객체가 들어 있다는',
    why: 'error 이벤트에 예외 객체가 들어 있다고',
    output: 'postMessage 끝 / error 이벤트 true false / 답 2',
    page: [
      [
        '(e) => {\n  e.preventDefault();',
        "(event) => {\n  event.preventDefault();\n  const e = new ErrorEvent('error', { message: event.message, error: new Error('빈 목록') });",
      ],
    ],
    worker: [],
  },
  {
    id: '7C',
    name: '예외가 나면 워커가 끝난다는',
    why: '예외가 나면 워커가 끝난다고',
    output: 'postMessage 끝 / error 이벤트 true true',
    page: [
      ["  worker.postMessage(['가']);\n", "  worker.terminate();\n  worker.postMessage(['가']);\n"],
    ],
    worker: [],
  },
  {
    id: '7E',
    name: '예외가 나면 워커가 처음부터 다시 시작된다는',
    why: '',
    output: 'postMessage 끝 / error 이벤트 true true / 답 1',
    page: [],
    worker: [
      [
        '  if (e.data.length === 0) throw',
        '  if (e.data.length === 0) setTimeout(() => { received = 0; });\n  if (e.data.length === 0) throw',
      ],
    ],
    lead: '`received`가 다시 세어져 ',
  },
  {
    id: '7D',
    name: '예외는 워커 안에만 남고 페이지는 모른다는',
    why: '예외는 워커 안에만 남고 페이지는 모른다고',
    output: 'postMessage 끝',
    page: [
      [
        "  console.log('error 이벤트', e.message.includes('빈 목록'), e.error === null);\n  worker.postMessage(['가']);\n",
        '',
      ],
    ],
    worker: [],
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서. 'ok'는 정답이다. 7E는 퀴즈에 넣지 않는다.
const CHOICES = [
  ['1A', '1B', 'ok', '1C'],
  ['2A', 'ok', '2B', '2C'],
  ['3A', '3B', '3C', 'ok', '3D'],
  ['4A', '4B', '4C', 'ok'],
  ['5A', 'ok', '5B', '5C'],
  ['6A', '6B', 'ok', '6C'],
  ['ok', '7A', '7B', '7C', '7D'],
]

const doc = (code: string) =>
  `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n<script>${code}</script>\n</body>\n</html>`

// 확인용 코드가 함께 쓰는 도우미. W는 Blob 주소의 워커, on은 다음 이벤트 하나, wait는 ms를 기다린다.
const HELPERS =
  "const W=(s)=>new Worker(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));const on=(w,t='message')=>new Promise(r=>w.addEventListener(t,r,{once:true}));const wait=(ms)=>new Promise(r=>setTimeout(r,ms));"
const confirmDoc = (code: string) =>
  doc(`${HELPERS}(async()=>{${code}})().then((v)=>console.log(v))`)

// 확인용 코드(async 함수 본문). 계획 부록의 코드와 같다.
const CONFIRM_CODE = {
  self: 'return (await on(W("postMessage([self===globalThis,Object.prototype.toString.call(self)].join(\' \'))"))).data',
  types:
    "const w=W(\"onmessage=(e)=>postMessage([e.data.m instanceof Map,e.data.d instanceof Date].join(' '))\");w.postMessage({m:new Map([['a',1]]),d:new Date(0)});return (await on(w)).data",
  proto:
    "class Point{constructor(){this.x=1}move(){}}const w=W(\"onmessage=(e)=>postMessage(e.data.x+' '+typeof e.data.move)\");w.postMessage(new Point());class Counter{n=0;up=()=>{this.n++}}let r;try{w.postMessage(new Counter());r='보냄'}catch(e){r=e.name}return (await on(w)).data+' '+r",
  clone:
    "const w=W(\"onmessage=(e)=>postMessage('받음 '+e.data)\");const o=[];for(const v of [{f(){}},document.body]){try{w.postMessage(v);o.push('보냄')}catch(e){o.push(e.name)}}w.postMessage(1);return o.join(' ')+' '+(await on(w)).data",
  late: "const w=W(\"setTimeout(()=>{onmessage=(e)=>postMessage('받음 '+e.data);postMessage('준비')},50)\");w.postMessage('일찍');await on(w);w.postMessage('늦게');return (await on(w)).data",
  early:
    "const w=W(\"const end=performance.now()+100;while(performance.now()<end){}onmessage=(e)=>postMessage('받음 '+e.data)\");w.postMessage('일찍');return (await on(w)).data",
  order:
    'const w=W("onmessage=(e)=>postMessage(e.data)");const o=[];const done=new Promise(r=>{w.onmessage=(e)=>{o.push(e.data);if(o.length===5)r()}});for(let i=0;i<5;i++)w.postMessage(i);await done;return o.join(\' \')',
  detached:
    "const b=new ArrayBuffer(8);const w=W('');w.postMessage(b,[b]);const T=(f)=>{try{f();return 'ok'}catch(e){return e.name}};return [T(()=>new Uint8Array(b)),T(()=>w.postMessage(b,[b]))].join(' ')",
  view: 'const u=new Uint8Array([1,2]);const w=W("onmessage=(e)=>postMessage(e.data.join())");w.postMessage(u,[u.buffer]);let r;try{w.postMessage(new Uint8Array(1),[new Uint8Array(1)])}catch(e){r=e.name}return [u.length,(await on(w)).data,r].join(\' \')',
  endless:
    "const bc=new BroadcastChannel('endless');let n=0;bc.onmessage=()=>{n++};const w=W(\"const bc=new BroadcastChannel('endless');postMessage('시작');let t=performance.now();while(true){if(performance.now()-t>50){t=performance.now();bc.postMessage(1)}}\");await on(w);await wait(200);const a=n;w.terminate();await wait(3000);const b=n;await wait(300);return ['terminate 뒤 신호 '+(b>a),'그 뒤 멈춤 '+(n===b)].join(', ')",
  rest: "const bc=new BroadcastChannel('rest');const o=[];bc.onmessage=(e)=>o.push(e.data);const w=W(\"const bc=new BroadcastChannel('rest');postMessage('시작');const end=performance.now()+400;while(performance.now()<end){}bc.postMessage('반복문 뒤의 코드');postMessage('메시지')\");await on(w);w.onmessage=(e)=>o.push(e.data);await wait(100);w.terminate();await wait(1000);return o.join()",
  dead: "const w=W(\"onmessage=(e)=>postMessage(e.data)\");w.postMessage(1);const a=(await on(w)).data;w.terminate();let r='답 없음';w.onmessage=()=>{r='답 옴'};w.postMessage(2);await wait(200);return a+' '+r",
  slice:
    "const w=W(\"let stop=false;let n=0;const step=()=>{if(stop){postMessage('멈춤');return}n++;if(n===3)postMessage('진행');setTimeout(step)};onmessage=(e)=>{if(e.data==='중지')stop=true;else step()}\");w.postMessage('작업');await on(w);w.postMessage('중지');return (await on(w)).data",
  selfError:
    "const w=W(\"onerror=(m)=>{postMessage('워커 안 '+m.includes('빈 목록'));return true};onmessage=()=>{throw new Error('빈 목록')}\");let p='페이지 없음';w.onerror=()=>{p='페이지 있음'};w.postMessage(1);const r=(await on(w)).data;await wait(100);return r+' '+p",
  bubble:
    "const run=async(cancel)=>{const o=[];const h=(e)=>{o.push('window');e.preventDefault()};addEventListener('error',h);const w=W(\"throw new Error('빈 목록')\");w.addEventListener('error',(e)=>{o.push('worker');if(cancel)e.preventDefault()});await on(w,'error');await wait(100);removeEventListener('error',h);return o.join()};return await run(false)+' '+await run(true)",
  topThrow:
    "const w=W(\"onmessage=(e)=>postMessage('답 '+e.data);throw new Error('처음부터')\");w.onerror=(e)=>e.preventDefault();w.postMessage(1);return (await on(w)).data",
  rejection:
    "const w=W(\"addEventListener('unhandledrejection',()=>postMessage('워커 안'));Promise.reject(new Error('거부'))\");let p='페이지 없음';w.onerror=()=>{p='페이지 있음'};const r=(await on(w)).data;await wait(100);return r+' '+p",
  missing:
    "const e=await on(new Worker('/missing.js'),'error');return e.constructor.name+' '+e.message",
  syntax: "const e=await on(W('let a = ;'),'error');e.preventDefault();return e.constructor.name",
  cross: "try{new Worker('http://other.test/w.js');return '던지지 않음'}catch(e){return e.name}",
  option:
    'const b=new ArrayBuffer(8);const w=W("onmessage=(e)=>postMessage(e.data.byteLength)");w.postMessage(b,{transfer:[b]});return b.byteLength+\' \'+(await on(w)).data',
  errorInfo:
    "const w=W(\"// 1행\\nthrow new Error('빈 목록')\");const e=await on(w,'error');e.preventDefault();return [e.constructor.name,e.message.includes('빈 목록'),e.filename.startsWith('blob:'),e.lineno,String(e.error)].join(' ')",
  asyncThrow:
    "const w=W(\"addEventListener('unhandledrejection',()=>postMessage('워커 안'));onmessage=async()=>{throw new Error('거부')}\");let p='페이지 없음';w.onerror=()=>{p='페이지 있음'};w.postMessage(1);const r=(await on(w)).data;await wait(100);return r+' '+p",
  members:
    "const q=\"[Object.prototype.toString.call(location),Object.prototype.toString.call(navigator),typeof location.reload].join(' ')\";return (await on(W('postMessage('+q+')'))).data+' / '+eval(q)",
  onerrorReturn:
    "const run=async(v)=>{let p='전역에 안 옴';const h=(e)=>{p='전역에 옴';e.preventDefault()};addEventListener('error',h);const w=W(\"throw new Error('빈 목록')\");w.onerror=()=>v;await on(w,'error');await wait(100);removeEventListener('error',h);return p};return await run(true)+', '+await run(false)",
}
type ConfirmName = keyof typeof CONFIRM_CODE

// 이름: [부록의 결과, 그 결과를 적은 본문 문장]
const TERMINATED =
  '`terminate()`는 워커를 더 쓰지 않을 때 부릅니다. `terminate()`를 부르면 그 워커의 메시지는 페이지에 더 오지 않습니다.'
const CONFIRM: Record<ConfirmName, [string, ...string[]]> = {
  self: [
    'true [object DedicatedWorkerGlobalScope]',
    '`self === globalThis`는 `true`였고 `Object.prototype.toString.call(self)`는 `[object DedicatedWorkerGlobalScope]`였습니다',
  ],
  types: ['true true', '`Map`과 `Date`는 받는 쪽에서도 `Map`과 `Date`입니다.'],
  proto: [
    '1 undefined DataCloneError',
    '직접 만든 클래스의 인스턴스는 프로토타입에 있는 메서드를 잃습니다. 화살표 함수 필드처럼 객체가 직접 가진 함수가 있으면 `DataCloneError`입니다.',
  ],
  clone: [
    'DataCloneError DataCloneError 받음 1',
    '직렬화할 수 없는 값을 보내면 `postMessage`가 그 자리에서 `DataCloneError`를 던집니다.',
    '메서드를 가진 객체 `{ f() {} }`와 `document.body`가 그랬고, 그 뒤에 보낸 메시지는 정상으로 갔습니다.',
  ],
  late: ['받음 늦게', "먼저 보낸 `'일찍'`에는 답하지 않고, 그 뒤에 보낸 `'늦게'`에 답했습니다."],
  early: [
    '받음 일찍',
    'Chromium에서는 파일이 처음 실행되면서 바로 등록한 리스너가 그 전에 보낸 메시지도 받았습니다.',
    '하지만 표준에는 워커를 만든 바로 다음 줄에서 `postMessage`를 부르는 예제가 있습니다. 그래서 Chromium만의 동작이라기보다 표준 문구의 빈틈으로 보입니다.',
    "워커가 100ms 동안 반복문을 돈 뒤에 리스너를 등록해도, 먼저 보낸 `'일찍'`을 받았습니다.",
  ],
  order: ['0 1 2 3 4', '`0 1 2 3 4` 순서였습니다'],
  detached: [
    'TypeError DataCloneError',
    '`Uint8Array`를 만들면 `TypeError`였고, 다시 옮기려 하면 `DataCloneError`였습니다',
  ],
  view: [
    '0 1,2 DataCloneError',
    '뷰 자체를 목록에 넣으면 `DataCloneError`였습니다. `u.buffer`를 옮기면 `u.length`도 `0`이 되고 워커는 `1,2`를 받았습니다',
  ],
  endless: [
    'terminate 뒤 신호 true, 그 뒤 멈춤 true',
    '끝이 없는 반복문도 `terminate()` 뒤에 바로 멈추지 않고, 더 돌다가 3초 안에 끝났습니다.',
  ],
  rest: [
    '반복문 뒤의 코드',
    '400ms 동안 도는 반복문 중에 `terminate()`를 불렀더니, 반복문이 끝까지 돌고 그 뒤의 코드까지 실행됐습니다.',
    TERMINATED,
  ],
  dead: ['1 답 없음', TERMINATED],
  slice: ['멈춤', "작업을 `setTimeout`으로 쪼갠 워커는 중간에 온 `'중지'`를 받고 멈췄습니다."],
  selfError: [
    '워커 안 true 페이지 없음',
    '워커 전역의 `onerror`가 `true`를 돌려주자 `Worker` 객체에는 오지 않았습니다.',
  ],
  bubble: [
    'worker,window worker',
    '`Worker` 객체의 리스너가 `preventDefault()`를 부르면 페이지 전역의 `error`에도 가지 않았습니다.',
  ],
  topThrow: ['답 1', '파일 끝에서 예외를 던진 워커도 다음 메시지에 답했습니다.'],
  rejection: [
    '워커 안 페이지 없음',
    '처리되지 않은 거부는 워커의 `unhandledrejection`이 되고 `Worker` 객체에는 오지 않습니다.',
  ],
  missing: [
    'Event undefined',
    '없는 파일의 이벤트는 `ErrorEvent`가 아닌 `Event`여서 `message`가 `undefined`였습니다.',
  ],
  syntax: ['ErrorEvent', 'Chromium은 `ErrorEvent`를 보냅니다.'],
  cross: ['SecurityError', 'Chromium은 `new Worker`에서 `SecurityError`를 던집니다.'],
  option: ['0 8', '`{ transfer: [...] }`를 주면, 목록에 넣은 버퍼는 옮겨집니다.'],
  errorInfo: [
    'ErrorEvent true true 2 null',
    '워커에서 잡히지 않은 예외로 `Worker` 객체에 오는 이벤트는 `ErrorEvent`여서 `message`, `filename`, `lineno`가 있지만 `error`는 `null`입니다.',
  ],
  asyncThrow: ['워커 안 페이지 없음', '`async` 함수 안에서 던진 예외도 거부가 됩니다.'],
  members: [
    '[object WorkerLocation] [object WorkerNavigator] undefined / [object Location] [object Navigator] function',
    '워커의 `location`과 `navigator`는 `WorkerLocation`과 `WorkerNavigator` 객체이고, 페이지에 있는 멤버가 모두 있지는 않습니다. 확인용 코드에서 `typeof location.reload`는 페이지에서 `function`, 워커에서 `undefined`였습니다.',
  ],
  onerrorReturn: [
    '전역에 옴, 전역에 안 옴',
    '`Worker` 객체의 `onerror`에서 반환값으로 취소하려면 `true`가 아니라 `false`를 돌려줘야 합니다. 전역의 `onerror`와 반대입니다. 확인용 코드에서 `worker.onerror`가 `true`를 돌려주자 페이지 전역의 `error`에도 갔고, `false`를 돌려주자 가지 않았습니다.',
  ],
}
const CONFIRM_NAMES = Object.keys(CONFIRM_CODE) as ConfirmName[]
// 기본 시간보다 오래 걸리는 확인용 코드의 settleMs. endless는 따로 실행한다.
const SETTLE: Partial<Record<ConfirmName, number>> = { rest: 3000, endless: 6000 }

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual(['web-worker', 411, 'browser'])
  })

  it('goals에 백틱이 없고 summary는 160자 이하다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toMatch(/처리하지 않은 예외/)
  })

  it('related가 정한 9개이고 본문이 그 9개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'event-loop',
      'timers',
      'global-object',
      'realm',
      'typed-array',
      'structured-clone',
      'error-handling',
      'uncaught-exceptions',
      'window-post-message',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
    expect(concept.prerequisites.map((x) => x.slug)).toEqual(['event-loop', 'global-object'])
  })

  it('"다루지 않는 것" 목록 9개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(9)
    expect(concept.simplifications).toContain(`${items.join(', ')}은 다루지 않습니다.`)
  })

  it.each([eventLoop, structuredCloneConcept, errorHandling, typedArray])(
    '$slug 페이지의 related와 simplifications가 이 페이지를 가리킨다',
    (other) => {
      expect(other.related).toContain(concept.slug)
      expect(other.simplifications.join(' ')).toContain('Web Worker 개념에서 다룹니다')
    },
  )

  it.each([errorHandling, typedArray])('$slug 페이지의 본문이 이 페이지를 링크한다', (other) => {
    expect(linksOf(read('..', other.slug, 'content.mdx'))).toContain(concept.slug)
  })
})

describe('표', () => {
  it('결과 표의 7행이 예제 순서, 제목, expectedOutput과 같다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(7)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('표 둘의 열 머리와 칸 순서', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => ({
      heads: [...table.matchAll(/<th\b[^>]*>\s*\{'([^']+)'\}\s*<\/th>/g)].map((x) => x[1]),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(\w+)\}/g)].map((x) => x[1]),
    }))
    expect(shape).toEqual([
      {
        heads: ['이름', '페이지의 typeof', '워커의 typeof'],
        rows: 'globalRows',
        cells: ['name', 'page', 'worker'],
      },
      { heads: ['예제', '결과'], rows: 'resultRows', cells: ['example', 'output'] },
    ])
  })
})

describe('행 번호', () => {
  // 예제별로 본문에 나오는 순서대로 [파일, 행, 그 행의 코드 조각]
  const P = '페이지'
  const W = '워커'
  const LINES: [string, number, string][][] = [
    [
      [P, 11, 'console.log(e.data.items.length, cart.items.length)'],
      [P, 14, 'worker.postMessage(cart)'],
      [W, 2, "e.data.items.push('배')"],
      [W, 3, 'postMessage(e.data)'],
      [P, 12, 'console.log(e.data === cart)'],
    ],
    [
      [P, 13, 'worker.postMessage(task)'],
      [P, 15, 'worker.postMessage(task)'],
      [P, 14, 'task.id = 2'],
      [P, 16, 'task.id = 3'],
      [W, 2, 'setTimeout(() => postMessage(e.data.id), 100)'],
      [P, 11, "console.log('받은 id '"],
    ],
    [
      [W, 1, 'var total = 1'],
      [P, 8, 'var count = 5'],
      [P, 11, 'console.log(e.data)'],
      [W, 2, 'postMessage([typeof window'],
      [P, 12, 'console.log(typeof total, count)'],
    ],
    [
      [W, 1, "postMessage('시작')"],
      [P, 13, 'ticks = 0'],
      [W, 2, 'performance.now() + 300'],
      [W, 3, 'while (performance.now() < end)'],
      [W, 4, "postMessage('끝')"],
      [P, 16, "console.log('워커가 도는 동안'"],
      [P, 10, 'setInterval'],
      [P, 20, "console.log('페이지가 도는 동안'"],
      [P, 17, 'ticks = 0'],
      [P, 18, 'performance.now() + 300'],
      [P, 19, 'while (performance.now() < end)'],
    ],
    [
      [P, 13, "postMessage('작업')"],
      [W, 8, "postMessage('시작')"],
      [W, 9, 'performance.now() + 200'],
      [W, 10, 'while (performance.now() < end && !stopped)'],
      [P, 11, "postMessage('중지')"],
      [W, 11, "'끝까지 돎'"],
      [W, 5, "postMessage('중지 받음')"],
      [P, 10, 'console.log(e.data)'],
    ],
    [
      [P, 14, "console.log('복사한 뒤'"],
      [P, 13, 'worker.postMessage(copied)'],
      [P, 17, "console.log('옮긴 뒤'"],
      [P, 16, 'worker.postMessage(moved, [moved])'],
      [P, 10, "console.log('워커가 받은 크기'"],
      [W, 2, 'postMessage(e.data.byteLength)'],
    ],
    [
      [P, 18, 'worker.postMessage([])'],
      [P, 19, "console.log('postMessage 끝')"],
      [W, 3, 'received++'],
      [W, 4, "throw new Error('빈 목록')"],
      [P, 14, "console.log('error 이벤트'"],
      [P, 13, 'e.preventDefault()'],
      [P, 15, "worker.postMessage(['가'])"],
      [P, 10, "console.log('답'"],
      [W, 3, 'received++'],
    ],
  ]

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    for (const n of NUMBERS) {
      const sources: Record<string, string[]> = {
        [P]: pageSrc(n).split('\n'),
        [W]: workerSrc(n).split('\n'),
      }
      for (const [file, line, code] of LINES[n - 1]) {
        expect(sources[file][line - 1], `예제 ${n} ${file} ${line}행`).toContain(code)
      }
      // "워커 2행과 3행"처럼 파일 이름이 없는 번호는 앞의 파일을 따른다.
      let file = ''
      const told = [...sectionOf(n).matchAll(/(?:(페이지|워커) )?(\d+)행/g)].map((x) => {
        file = x[1] ?? file
        return [file, Number(x[2])]
      })
      expect(told, `예제 ${n}`).toEqual(LINES[n - 1].map(([f, line]) => [f, line]))
    }
  })

  it('"N행"은 결과와 이유의 예제별 절에만 쓴다', () => {
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(outside).not.toMatch(/\d행/)
  })
})

describe('본문', () => {
  it.each([
    /그 자리에서 끝/,
    /즉시 끝/,
    /아무것도 공유하지/,
    /모두 페이지로/,
    /테스트/,
    /처리하기 전에 돌아/,
    /거나,? `terminate\(\)`를 부릅니다/,
    /처리하지 않은 예외/,
  ])('금지 표현 %s', (p) => {
    expect(mdx).not.toMatch(p)
  })

  it('동작 원리의 절 7개, 퀴즈 7개, 흔한 오해 4개', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      '워커는 파일 하나를 따로 실행한다',
      '전역이 따로다',
      '메시지는 보내는 순간에 직렬화된다',
      'ArrayBuffer는 복사하지 않고 옮길 수 있다',
      '이벤트 루프도 따로다',
      '잡히지 않은 예외는 Worker 객체의 error 이벤트가 된다',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes()).toHaveLength(7)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      '워커와 페이지는 같은 객체를 함께 쓴다',
      '중지 메시지를 보내면 도는 반복문이 멈춘다',
      'postMessage를 try로 감싸면 워커의 예외를 잡는다',
      '워커에서도 document로 요소를 바꿀 수 있다',
    ])
  })

  it('표준 인용은 세 조각이다', () => {
    const quoted = mdx.split('\n').filter((line) => line.startsWith('> '))
    expect(quoted.map((line) => line.match(/^> `(.*)`$/)?.[1])).toEqual([
      'Let serializeWithTransferResult be StructuredSerializeWithTransfer(message, transfer). Rethrow any exceptions.',
      'Each agent has an associated event loop, which is unique to that agent.',
      'provided none of the agents sharing the thread have an Agent Record whose [[CanBlock]] field is true.',
    ])
  })

  it('도입부와 "결과와 이유"의 값이 expectedOutput과 같다', () => {
    const [length, original] = exampleOf(1).expectedOutput[0].split(' ')
    const same = exampleOf(1).expectedOutput[1]
    has(
      `돌려받은 배열의 길이는 ${c(length)}인데 원래 객체 \`cart\`의 배열은 길이가 ${c(original)} 그대로`,
    )
    expect(sectionOf(1)).toContain(
      `\`e.data.items.length\`는 ${c(length)}, \`cart.items.length\`는 ${c(original)}입니다`,
    )
    expect(sectionOf(1)).toContain(`다른 객체이므로 ${c(same)}입니다`)
    const got = exampleOf(2).expectedOutput.map((line) => line.split(' 지금 id '))
    expect(sectionOf(2)).toContain(
      `1번째 줄은 ${c(got[0][0])}, 2번째 줄은 ${c(got[1][0])}이고, \`task.id\`는 출력할 때 읽으므로 둘 다 ${c(got[0][1])}`,
    )
    expect(sectionOf(7)).toContain(`${c(exampleOf(7).expectedOutput[2])}입니다`)
  })
})

describe('본문 문장', () => {
  const last = (line: string) => line.split(' ').at(-1)!

  it('예제 2~7 "결과와 이유"의 출력 줄 번호와 값이 expectedOutput과 같다', () => {
    const out = (n: number) => exampleOf(n).expectedOutput
    const [, , missing, timer] = out(3)[0].split(' ')
    const [total, count] = out(3)[1].split(' ')
    const [start, done, stop] = out(5)
    const [copied, moved, received, again] = out(6).map(last)
    expect(again).toBe(received)
    const [posted, event, reply] = out(7)
    // 예제 번호 순서. 예제 1의 값은 위의 테스트가 본다.
    const sentences = [
      ['출력 1번째 줄은 페이지 11행', '출력 2번째 줄은 페이지 12행'],
      ['두 출력 줄은 모두 페이지 11행'],
      [
        '출력 1번째 줄은 페이지 11행이 워커 2행',
        `페이지의 \`count\`도 없어 ${c(missing)}이며, \`setTimeout\`은 있어 ${c(timer)}입니다`,
        `출력 2번째 줄은 페이지 12행입니다. 페이지에는 \`total\`이 없어 ${c(total)}이고 \`count\`는 ${c(count)}입니다`,
      ],
      [
        '출력 1번째 줄인 페이지 16행',
        `타이머가 두 번 이상 실행되었으므로 ${c(last(out(4)[0]))}입니다`,
        '두 번 이상인지 보는 이유는, 타이머가 막혀 있었더라도 반복문이 끝난 뒤에 밀린 콜백 하나가 먼저 실행될 수 있기 때문입니다.',
        '출력 2번째 줄은 페이지 20행',
        `타이머 콜백이 실행되지 못해 ${c(last(out(4)[1]))}입니다`,
      ],
      [
        `워커 8행에서 ${c(start)}을 보내고`,
        `페이지 11행은 ${c(start)}을 받고`,
        '`stopped`는 `false`인 채이고',
        `워커 11행이 ${c(done)}을 보냅니다`,
        `워커 5행이 ${c(stop)}을 보냅니다`,
        '세 출력 줄은 모두 페이지 10행',
      ],
      [
        '출력 1번째 줄은 페이지 14행',
        `\`copied\`는 ${c(copied)}바이트 그대로`,
        '출력 2번째 줄은 페이지 17행',
        `\`moved\`는 떼어져 ${c(moved)}입니다`,
        '출력 3번째와 4번째 줄은 페이지 10행',
        `두 번 모두 ${c(received)}입니다`,
      ],
      [
        '뒤의 태스크에서 오므로',
        `출력 1번째 줄은 페이지 19행의 ${c(posted)}입니다`,
        '`received`를 `1`로 늘리고',
        '출력 2번째 줄인 페이지 14행',
        `${c(event.replace('error 이벤트 ', ''))}입니다`,
        '출력 3번째 줄은 페이지 10행',
        `\`received\`가 ${c(last(reply))}가 되어 ${c(reply)}입니다`,
      ],
    ]
    for (const n of NUMBERS) {
      for (const sentence of sentences[n - 1]) {
        expect(sectionOf(n), `예제 ${n}`).toContain(sentence)
      }
    }
  })

  it('실행 결과에 묶이지 않는 "동작 원리"의 문장', () => {
    has(
      '`file:`로 연 페이지에서도 Chromium에서는 옆의 파일로 워커를 만들 수 없으므로',
      '타이머와 `fetch`는 있습니다.',
      '예제 4에서는 워커가 반복문을 도는 동안에도 페이지의 타이머가 실행됩니다.',
      '`typeof`가 같아도 같은 것은 아닙니다. 페이지의 `postMessage`는 창에 메시지를 보내는 `window.postMessage`이고, 워커의 `postMessage`는 그 워커를 만든 쪽에 메시지를 보냅니다.',
      '그래서 워커는 페이지와 스레드를 함께 쓰지 않습니다.',
      '명세는 또 멈춰 기다리는 중이 아닌 agent가 스레드를 혼자 쓰면 결국 실행을 이어 가고, 스레드를 함께 쓰는 agent들은 그중 하나가 결국 실행을 이어 가도록 구현이 보장해야 한다고 정합니다. 페이지가 스레드를 다른 agent와 함께 쓰더라도 그중에 워커는 없으므로, 워커가 반복문을 돈다고 해서 페이지가 멈추지는 않습니다.',
      '다만 이 규칙은 "결국"까지만 보장하고, 두 코드가 같은 순간에 실행된다고 보장하지는 않습니다.',
      '이 단계를 워커의 실행과 나란히(in parallel) 하라고 정합니다.',
      '`postMessage`는 워커의 처리를 기다리지 않고 돌아옵니다. 워커에서 잡히지 않은 예외는 먼저 워커에서 보고되고, 페이지에는 나중에 `error` 이벤트를 보내는 태스크로 옵니다.',
      [
        '1. 워커 전역의 `error` 이벤트가 됩니다.',
        '2. 여기서 취소되지 않으면 페이지의 `Worker` 객체에 `error` 이벤트가 옵니다.',
        '3. 여기서도 취소되지 않으면 페이지 전역의 `error`로 보고됩니다.',
      ].join('\n'),
      '`try`로 잡히는 것은 보낼 수 없는 값의 `DataCloneError`처럼 `postMessage`를 부른 자리에서 난 예외입니다.',
    )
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
  const run = (source: string, settleMs: number, resources: RunnerResource[] = []) =>
    limit(() => runBrowserExample(browser, { kind: 'html', source, resources, settleMs }))

  const script = (path: string, body: string, status = 200): RunnerResource => ({
    path,
    delayMs: 0,
    status,
    contentType: 'text/javascript; charset=utf-8',
    body,
  })
  // 워커를 쓰지 않게 바꾼 소스에는 워커 파일을 등록하지 않는다.
  const runExample = (n: number, page: string, worker: string, settleMs = 800) => {
    const path = `/${exampleOf(n).id}-worker.js`
    return run(page, settleMs, page.includes(path) ? [script(path, worker)] : [])
  }

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string>> | undefined
  const modelOutputs = () =>
    (modelRun ??= Promise.all(
      MODELS.map(async (x) => {
        const n = Number(x.id[0])
        const out = await runExample(n, rep(pageSrc(n), x.page), rep(workerSrc(n), x.worker), 1500)
        return [x.id, out.join(' / ')]
      }),
    ).then(Object.fromEntries))

  it('페이지의 <script>와 워커 파일에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await Promise.all(
      NUMBERS.map((n) =>
        runExample(
          n,
          rep(pageSrc(n), [['<script>\n', "<script>\n'use strict';\n"]]),
          `'use strict';\n${workerSrc(n)}`,
        ),
      ),
    )
    expect(outputs).toEqual(NUMBERS.map((n) => exampleOf(n).expectedOutput))
  }, 30_000)

  it('오답 모델 24개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(24)
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈 선택지의 순서와 해설, 배제 문장이 모델의 출력과 맞는다', async () => {
    const outputs = await modelOutputs()
    const all = quizzes()
    expect(all.map((q) => q.example)).toEqual(NUMBERS)
    const ORDINALS = ['첫', '두', '세', '네', '다섯']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      const order = CHOICES[n - 1]
      const { choices, answer, explanation } = all[n - 1]
      expect(answer, `예제 ${n}`).toBe(order.indexOf('ok'))
      expect(choices, `예제 ${n}`).toEqual(
        order.map((id) => (id === 'ok' ? answerText(n) : outputs[id] || '(출력 없음)')),
      )
      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델과 같아야 한다.
      const told = [
        ...explanation.matchAll(/(첫|두|세|네|다섯) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
      ].map((x) => [ORDINALS.indexOf(x[1]), x[2]])
      expect(told, `예제 ${n}`).toEqual(
        order.flatMap((id, i) => (id === 'ok' ? [] : [[i, models.find((x) => x.id === id)!.why]])),
      )

      expect(sectionOf(n).match(/^- .* 모델은 .*배제됩니다\.$/gm), `예제 ${n}`).toEqual(
        models.map((x) =>
          outputs[x.id]
            ? `- ${x.name} 모델은 ${x.lead ?? ''}출력이 \`${outputs[x.id]}\`이므로 배제됩니다.`
            : `- ${x.name} 모델은 아무것도 출력되지 않으므로 배제됩니다.`,
        ),
      )
    }
  }, 30_000)

  it('전역 표 16행이 페이지와 워커의 typeof 결과와 같다', async () => {
    const names = JSON.stringify(globalRows.map((row) => row.name))
    const [out] = await run(
      confirmDoc(
        `const N=${names};const d=(await on(W('postMessage('+JSON.stringify(N)+'.map(n=>typeof globalThis[n]))'))).data;return JSON.stringify(N.map((name,i)=>({name,page:typeof globalThis[name],worker:d[i]})))`,
      ),
      1500,
    )
    expect(globalRows).toHaveLength(16)
    expect(globalRows).toEqual(JSON.parse(out))
  }, 30_000)

  // 이 코드들은 워커의 오류를 Chromium이 pageerror로도 알려 실행기가 실패로 본다. 코드를 바꾸지 않고
  // 페이지를 직접 열어 돌려받은 값만 본다.
  const RAW: ConfirmName[] = ['bubble', 'rejection', 'asyncThrow', 'onerrorReturn']
  const runRaw = async (code: string) => {
    const page = await browser.newPage()
    try {
      await page.route('**/*', (route) =>
        route.fulfill({ contentType: 'text/html', body: doc('') }),
      )
      await page.goto(ORIGIN)
      return [String(await page.evaluate(`(async()=>{${HELPERS}${code}})()`))]
    } finally {
      await page.close()
    }
  }

  const confirm = async (names: ConfirmName[]) => {
    const outputs = await Promise.all(
      names.map((name) =>
        RAW.includes(name)
          ? limit(() => runRaw(CONFIRM_CODE[name]))
          : run(
              confirmDoc(CONFIRM_CODE[name]),
              SETTLE[name] ?? 1500,
              name === 'missing' ? [script('/missing.js', '', 404)] : [],
            ),
      ),
    )
    expect(Object.fromEntries(names.map((name, i) => [name, outputs[i].join('\n')]))).toEqual(
      Object.fromEntries(names.map((name) => [name, CONFIRM[name][0]])),
    )
    for (const name of names) has(...CONFIRM[name].slice(1))
  }

  it('확인용 코드의 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    await confirm(CONFIRM_NAMES.filter((name) => name !== 'endless'))
  }, 30_000)

  it('끝이 없는 반복문은 terminate() 뒤에도 더 돌다가 끝난다', async () => {
    await confirm(['endless'])
  }, 60_000)
})
