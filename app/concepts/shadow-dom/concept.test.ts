import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as customElements } from '../custom-elements/meta'
import { concept as domManipulation } from '../dom-manipulation/meta'
import { concept as domTreeNodes } from '../dom-tree-nodes/meta'
import { concept as eventPropagation } from '../event-propagation-delegation/meta'
import { concept as getComputed } from '../get-computed-style/meta'
import { concept as liveCollection } from '../live-html-collection/meta'
import { concept as preventDefault } from '../prevent-default-stop-propagation/meta'
import { concept } from './meta'
import { findRows, resultRows, styleRows } from './tables'

// Shadow DOM은 호스트 API라 오답 모델, 표, 확인용 코드를 Chromium에서 실제로 실행한다.

const dir = import.meta.dirname
const read = (...path: string[]) => readFileSync(join(dir, ...path), 'utf8')
const mdx = read('content.mdx')
const exampleOf = (n: number) => concept.examples[n - 1]
const pageSrc = (n: number) => read('examples', exampleOf(n).file)
const out = (n: number): readonly string[] => exampleOf(n).expectedOutput
const answerText = (n: number) => out(n).join(' / ')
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

// 찾을 글자가 정확히 한 번 있어야 바꾼다.
const rep = (source: string, from: string, to: string) => {
  expect(source.split(from).length, from).toBe(2)
  return source.replace(from, () => to)
}

const STRICT = "<script>\n'use strict';\n"
const DISPATCH = (init: string) =>
  `<script>\nconst { dispatchEvent } = EventTarget.prototype;\nEventTarget.prototype.dispatchEvent = function (e) { return dispatchEvent.call(this, new CustomEvent(e.type, ${init})); };\n`

// name은 배제 문장의 모델 이름, why는 퀴즈 해설의 "~ 생각할 때" 앞 구절(빈 값은 퀴즈에 없다),
// sub는 계획 부록의 치환, output은 " / "로 이은 출력, differs는 실제와 달라진다고 든 줄,
// because는 모델 출력의 줄(line(n))로 만든 배제 문장의 근거 부분.
type Model = {
  id: string
  name: string
  why: string
  sub: [string, string]
  output: string
  differs: number[]
  because: (line: (n: number) => string) => string
}

const is = (n: number) => (line: (n: number) => string) => `출력 ${n}번째 줄이 ${line(n)}이므로`
const isBoth = (a: number, b: number) => (line: (n: number) => string) =>
  `출력 ${a}번째 줄이 ${line(a)}이고 ${b}번째 줄이 ${line(b)}이므로`

// "결과와 이유"에 나오는 순서다.
const MODELS: Model[] = [
  {
    id: '1A',
    name: '문서의 스타일이 shadow 안에도 적용된다는',
    why: '문서의 스타일이 shadow 안에도 적용된다고',
    sub: [
      'const show = (p) => {',
      "root.prepend(document.querySelector('style').cloneNode(true));\nconst show = (p) => {",
    ],
    output: '밖 rgb(255, 0, 0) rgba(0, 0, 0, 0) / 안 rgb(255, 0, 0) rgb(255, 255, 0)',
    differs: [2],
    because: is(2),
  },
  {
    id: '1B',
    name: 'shadow 안의 스타일이 밖에도 적용된다는',
    why: 'shadow 안의 스타일이 밖에도 적용된다고',
    sub: [
      'const show = (p) => {',
      "document.head.append(root.querySelector('style').cloneNode(true));\nconst show = (p) => {",
    ],
    output: '밖 rgb(255, 0, 0) rgb(255, 255, 0) / 안 rgb(0, 0, 0) rgb(255, 255, 0)',
    differs: [1],
    because: is(1),
  },
  {
    id: '1C',
    name: 'shadow 안이 문서의 일부라 스타일이 서로 섞인다는',
    why: 'shadow 안이 문서의 일부라 스타일이 서로 섞인다고',
    sub: [
      '<script>\n',
      "<script>\nElement.prototype.attachShadow = function () { const box = document.createElement('div'); this.append(box); Object.defineProperty(this, 'shadowRoot', { value: box }); return box; };\n",
    ],
    output: '밖 rgb(255, 0, 0) rgb(255, 255, 0) / 안 rgb(255, 0, 0) rgb(255, 255, 0)',
    differs: [1, 2],
    because: isBoth(1, 2),
  },
  {
    id: '1D',
    name: 'shadow 안에는 `style` 요소도 적용되지 않는다는',
    why: '',
    sub: ['const show = (p) => {', "root.querySelector('style').remove();\nconst show = (p) => {"],
    output: '밖 rgb(255, 0, 0) rgba(0, 0, 0, 0) / 안 rgb(0, 0, 0) rgba(0, 0, 0, 0)',
    differs: [2],
    because: is(2),
  },
  {
    id: '2A',
    name: '바깥 스타일은 아무것도 전해지지 않는다는',
    why: '바깥 스타일은 아무것도 전해지지 않는다고',
    sub: [
      "root.innerHTML = '<p>안</p>';",
      "root.innerHTML = '<style>p { all: initial; }</style><p>안</p>';",
    ],
    output: 'rgb(0, 0, 0) 0px',
    differs: [1],
    because: is(1),
  },
  {
    id: '2B',
    name: '호스트에 준 스타일이 모두 전해진다는',
    why: '호스트에 준 스타일이 모두 전해진다고',
    sub: [
      "root.innerHTML = '<p>안</p>';",
      "root.innerHTML = '<style>p { all: inherit; }</style><p>안</p>';",
    ],
    output: 'rgb(0, 128, 0) 1px',
    differs: [1],
    because: is(1),
  },
  {
    id: '3A',
    name: 'shadow 안의 요소가 호스트의 자식이라는',
    why: '안쪽 요소가 호스트의 자식이라고',
    sub: [
      '<script>\n',
      "<script>\nElement.prototype.attachShadow = function () { Object.defineProperty(this, 'shadowRoot', { value: this }); return this; };\n",
    ],
    output: '1 1 / true true / true',
    differs: [1, 2],
    because: isBoth(1, 2),
  },
  {
    id: '3B',
    name: 'shadow 안의 요소는 문서에 연결되지 않는다는',
    why: '안쪽 요소가 문서에 연결되지 않는다고',
    sub: [
      "const inner = root.querySelector('p');",
      "const inner = root.querySelector('p');\nObject.defineProperty(inner, 'isConnected', { value: root.parentNode !== null });",
    ],
    output: '0 0 / false false / true',
    differs: [2],
    because: is(2),
  },
  {
    id: '3C',
    name: '문서에서 찾을 수 없어도 호스트는 안쪽 요소를 포함한다는',
    why: '문서에서는 찾을 수 없어도 호스트는 안쪽 요소를 포함한다고',
    sub: [
      "const inner = root.querySelector('p');",
      "const inner = root.querySelector('p');\nhost.contains = (node) => { for (let n = node; n; n = n.parentNode ?? n.host) if (n === host) return true; return false; };",
    ],
    output: '0 0 / true true / true',
    differs: [2],
    because: is(2),
  },
  {
    id: '4A',
    name: 'slot에 들어간 요소가 shadow 안으로 옮겨진다는',
    why: 'slot에 들어간 요소가 shadow 안으로 옮겨진다고',
    sub: [
      "show(root.querySelector('b'));",
      "const first = root.querySelector('b');\nroot.querySelector('slot').replaceWith(title);\nshow(first);",
    ],
    output:
      '안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(0, 0, 255) rgb(255, 255, 0) / false true false',
    differs: [2, 3],
    because: isBoth(2, 3),
  },
  {
    id: '4B',
    name: 'shadow 안의 `b` 규칙이 slot에 들어간 요소에도 걸려 문서의 규칙을 이긴다는',
    why: 'shadow 안의 b 규칙이 slot에 들어간 요소에도 걸려 문서의 규칙을 이긴다고',
    sub: [
      'b { color: blue; background-color: yellow; }',
      'b, ::slotted(b) { color: blue !important; background-color: yellow !important; }',
    ],
    output:
      '안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(0, 0, 255) rgb(255, 255, 0) / true true false',
    differs: [2],
    because: is(2),
  },
  {
    id: '4C',
    name: 'slot이 없어도 호스트의 자식은 모두 보인다는',
    why: '',
    sub: ['<slot name="title"></slot>', '<slot name="title"></slot><slot></slot>'],
    output:
      '안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(255, 0, 0) rgba(0, 0, 0, 0) / true true true',
    differs: [3],
    because: is(3),
  },
  {
    id: '4D',
    name: 'shadow 안의 `b` 규칙도 걸리지만 겹치는 속성만 문서의 규칙에 진다는',
    why: 'shadow 안의 b 규칙도 걸리지만 겹치는 속성만 문서의 규칙에 진다고',
    sub: [
      'b { color: blue; background-color: yellow; }',
      'b, ::slotted(b) { color: blue; background-color: yellow; }',
    ],
    output:
      '안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(255, 0, 0) rgb(255, 255, 0) / true true false',
    differs: [2],
    because: is(2),
  },
  {
    id: '5A',
    name: '`target`은 어디서나 실제로 누른 요소라는',
    why: 'target이 어디서나 실제로 누른 요소라고',
    sub: ['e.target.id,', 'e.composedPath()[0].id,'],
    output: '안 save save / 호스트 save save / 문서 save save',
    differs: [2, 3],
    because: isBoth(2, 3),
  },
  {
    id: '5B',
    name: '클릭은 shadow 밖으로 나오지 않는다는',
    why: '클릭이 shadow 밖으로 나오지 않는다고',
    sub: [
      "root.querySelector('button').click();",
      "root.addEventListener('click', (e) => e.stopPropagation());\nroot.querySelector('button').click();",
    ],
    output: '안 save save',
    differs: [2, 3],
    because: (line) => `출력 1번째 줄 ${line(1)} 뒤의 2번째, 3번째 줄이 없으므로`,
  },
  {
    id: '5C',
    name: '안에서도 `target`이 호스트라는',
    why: '안에서도 target이 호스트라고',
    sub: ['e.target.id,', '(e.target.getRootNode().host ?? e.target).id,'],
    output: '안 host save / 호스트 host save / 문서 host save',
    differs: [1],
    because: is(1),
  },
  {
    id: '6A',
    name: '`bubbles`면 밖으로 나온다는',
    why: 'bubbles면 밖으로 나온다고',
    sub: ['<script>\n', DISPATCH('{ bubbles: e.bubbles, composed: e.bubbles }')],
    output: 'a 문서 캡처 / a 호스트 / a 문서 / b 문서 캡처 / b 호스트 / b 문서 / 끝',
    differs: [1],
    because: (line) => `${c('a')}의 줄이 더해지고 ${c('c')}의 줄이 없어지며, ${is(1)(line)}`,
  },
  {
    id: '6B',
    name: '`composed`면 문서까지 버블링한다는',
    why: 'composed면 문서까지 버블링한다고',
    sub: ['<script>\n', DISPATCH('{ bubbles: e.bubbles || e.composed, composed: e.composed }')],
    output: 'b 문서 캡처 / b 호스트 / b 문서 / c 문서 캡처 / c 호스트 / c 문서 / 끝',
    differs: [6],
    because: (line) => `출력이 7줄이 되고 6번째 줄이 ${line(6)}이므로`,
  },
  {
    id: '6C',
    name: '`bubbles`가 없으면 밖의 리스너는 하나도 불리지 않는다는',
    why: '',
    sub: ['<script>\n', DISPATCH('{ bubbles: e.bubbles, composed: e.composed && e.bubbles }')],
    output: 'b 문서 캡처 / b 호스트 / b 문서 / 끝',
    differs: [4],
    because: (line) => `${c('c')}의 두 줄이 없어져 ${is(4)(line)}`,
  },
  {
    id: '6D',
    name: '`composed`여도 `bubbles`가 없으면 경로가 호스트에서 끝난다는',
    why: 'composed여도 bubbles가 없으면 경로가 호스트에서 끝난다고',
    sub: [
      "() => console.log(type, '문서 캡처')",
      "(e) => { if (e.bubbles) console.log(type, '문서 캡처'); }",
    ],
    output: 'b 문서 캡처 / b 호스트 / b 문서 / c 호스트 / 끝',
    differs: [4],
    because: (line) => `${c('c 문서 캡처')} 줄이 없어져 ${is(4)(line)}`,
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서('ok'는 정답)와 해설의 첫 문장.
const CHOICES = [
  ['1A', '1B', 'ok', '1C'],
  ['2A', 'ok', '2B'],
  ['3A', '3B', '3C', 'ok'],
  ['ok', '4A', '4B', '4D'],
  ['5A', '5B', 'ok', '5C'],
  ['6A', 'ok', '6B', '6D'],
]
const LEADS = [
  '문서의 p 규칙과 shadow 안의 p 규칙은 각자 자기 트리의 p만 찾습니다.',
  'color는 상속되는 속성이라 규칙이 없는 안쪽 p에 호스트의 값이 전해지고, border는 상속되지 않습니다.',
  '문서의 검색과 contains는 shadow tree 안을 보지 않지만, 호스트가 문서에 있으므로 안쪽 p는 연결되어 있습니다.',
  'slot에 들어간 b는 여전히 호스트의 자식이라 문서의 b 규칙만 받고, 자리가 없는 i는 보이지 않습니다.',
  'target은 리스너가 있는 트리에서 볼 수 있는 요소라 안에서는 버튼, 밖에서는 호스트입니다. composedPath()는 open이라 어디서나 버튼부터 보입니다.',
  'a는 composed가 없어 shadow 밖으로 나오지 않고, c는 bubbles가 없어 문서의 버블 리스너만 빠집니다.',
]
const ORDINALS = ['첫 번째', '두 번째', '세 번째', '네 번째']

// 확인용 코드(함수 본문). 계획 부록의 코드와 같다.
const HELP =
  "const mk=(id)=>{const d=document.createElement('div');if(id)d.id=id;document.body.append(d);return d};const css=(t)=>{const s=document.createElement('style');s.textContent=t;document.head.append(s)};"
const CONFIRM_CODE = {
  closed: String.raw`const h=mk();const r=h.attachShadow({mode:'closed'});r.innerHTML='<p>안</p>';return h.shadowRoot+' '+r.querySelector('p').textContent`,
  closedPath: String.raw`const h=mk();const r=h.attachShadow({mode:'closed'});r.innerHTML='<button>b</button>';let o;h.addEventListener('click',(e)=>{o=e.composedPath()[0]===h});r.querySelector('button').click();return o`,
  twice: String.raw`const h=mk();h.attachShadow({mode:'open'});try{h.attachShadow({mode:'open'});return '됨'}catch(e){return e.name}`,
  names: String.raw`return ['div','p','span','section','input','img','a','button','ul','li','x-none'].map((n)=>{try{document.createElement(n).attachShadow({mode:'open'});return n+' 됨'}catch(e){return n+' '+e.name}}).join(', ')`,
  hostRule: String.raw`const h=mk('h');const r=h.attachShadow({mode:'open'});const o=[];for(const [a,b] of [['',''],['!important','!important'],['!important',''],['','!important']]){document.head.querySelector('style')?.remove();css('#h{color:red'+a+'}');r.innerHTML='<style>:host{color:blue'+b+'}</style>';o.push(getComputedStyle(h).color)}return o.join(' / ')`,
  inheritStop: String.raw`css('#h{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>i{color:blue}</style><p>1</p><button>2</button><a href=x>3</a><i>4</i>';return [...r.querySelectorAll('p,button,a,i')].map((e)=>getComputedStyle(e).color).join(' / ')`,
  registered: String.raw`css('@property --c{syntax:"*";inherits:false}#h{--c:red;--d:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<p>안</p>';const s=getComputedStyle(r.querySelector('p'));return '['+s.getPropertyValue('--c')+'] ['+s.getPropertyValue('--d')+']'`,
  unassigned: String.raw`const h=mk();h.innerHTML='<b>글</b>';h.attachShadow({mode:'open'});return '['+getComputedStyle(h.firstChild).color+']'`,
  twoSlots: String.raw`const h=mk();h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot><slot></slot>';return [...r.querySelectorAll('slot')].map((s)=>s.assignedNodes().length).join()`,
  blankText: String.raw`const h=mk();h.innerHTML='\n';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot><i>기본</i></slot>';return r.querySelector('i').offsetWidth>0`,
  detached: String.raw`const h=document.createElement('div');const r=h.attachShadow({mode:'open'});r.innerHTML='<p>안</p>';const p=r.querySelector('p');const a=p.isConnected;document.body.append(h);return a+' '+p.isConnected`,
  disabled: String.raw`customElements.define('x-no',class extends HTMLElement{static disabledFeatures=['shadow']});try{document.createElement('x-no').attachShadow({mode:'open'});return '됨'}catch(e){return e.name}`,
  captureTarget: String.raw`const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<button id=s>b</button>';const o=[];document.addEventListener('click',(e)=>o.push('문서 캡처 '+e.target.id),true);r.addEventListener('click',(e)=>o.push('안 '+e.target.id));r.querySelector('button').click();return o.join(' / ')`,
  slottedEvent: String.raw`const h=mk('h');h.innerHTML='<b id=light>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot>';const o=[];r.addEventListener('a',(e)=>o.push('안 '+e.target.id));h.addEventListener('a',(e)=>o.push('호스트 '+e.target.id));document.addEventListener('a',(e)=>o.push('문서 '+e.target.id));h.firstChild.dispatchEvent(new CustomEvent('a',{bubbles:true}));return o.join(' / ')`,
  hostLow: String.raw`css('div{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>:host(#h){color:blue}</style>';return getComputedStyle(h).color`,
  hostAlone: String.raw`const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<style>:host{color:blue}</style><p>안</p>';return getComputedStyle(h).color+' '+getComputedStyle(r.querySelector('p')).color`,
  slotted: String.raw`const h=mk();h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<style>::slotted(b){color:blue}</style><slot></slot>';const a=getComputedStyle(h.firstChild).color;css('b{color:red}');return a+' / '+getComputedStyle(h.firstChild).color`,
  slotInherit: String.raw`const h=mk();h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<style>div{color:blue}</style><div><slot></slot></div>';return getComputedStyle(h.firstChild).color`,
  fallback: String.raw`const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<slot><i>기본</i></slot>';const i=r.querySelector('i');const a=i.offsetWidth>0;h.innerHTML='<b>글</b>';return a+' '+(i.offsetWidth>0)`,
  custom: String.raw`css('#h{--c:rgb(1, 2, 3)}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>p{color:var(--c)}</style><p>안</p>';return getComputedStyle(r.querySelector('p')).color`,
  delegate: String.raw`const h=mk();h.id='h';const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';let o;document.addEventListener('click',(e)=>{o=String(e.target.closest('button'))+' '+(e.composedPath()[0].tagName)});r.querySelector('button').click();return o`,
  cleared: String.raw`const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';const b=r.querySelector('button');const x=new Event('x',{bubbles:true});const y=new Event('y',{bubbles:true,composed:true});b.dispatchEvent(x);b.dispatchEvent(y);return x.target+' '+(y.target===h)`,
  phase: String.raw`const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';const o=[];h.addEventListener('c',(e)=>o.push(e.eventPhase));r.addEventListener('c',(e)=>o.push('안'));r.querySelector('button').dispatchEvent(new Event('c',{composed:true}));return o.join()`,
  composedOf: String.raw`const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<input type=checkbox>';const i=r.querySelector('input');const o=[];for(const t of ['click','input','change'])r.addEventListener(t,(e)=>o.push(t+' '+e.composed));i.click();return o.join(', ')`,
  ctor: String.raw`customElements.define('x-card',class extends HTMLElement{constructor(){super();this.attachShadow({mode:'open'}).innerHTML='<p>카드</p>'}});const c=document.createElement('x-card');return (c instanceof customElements.get('x-card'))+' '+c.shadowRoot.textContent+' '+c.childNodes.length`,
  template: String.raw`const t=document.createElement('template');t.innerHTML='<p>복제</p>';const h=mk();h.attachShadow({mode:'open'}).append(t.content.cloneNode(true));return h.shadowRoot.innerHTML`,
  related: String.raw`const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<input id=a><input id=b>';const o=[];r.addEventListener('focusin',(e)=>o.push('안 '+e.target.id+' '+e.composed));h.addEventListener('focusin',(e)=>o.push('호스트 '+e.target.id));const [a,b]=r.querySelectorAll('input');a.focus();b.focus();return o.join(' / ')`,
  namedBlank: String.raw`const h=mk();h.innerHTML='\n';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot name=t><i>기본</i></slot>';return r.querySelector('i').offsetWidth>0`,
  inheritKeyword: String.raw`css('#h{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>button{color:inherit}</style><button>2</button>';return getComputedStyle(r.querySelector('button')).color`,
  lastItem: String.raw`const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';let o;h.addEventListener('click',(e)=>{o=e.composedPath().at(-1)===window});r.querySelector('button').click();return o`,
  relatedHost: String.raw`const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<b>글</b>';const o=[];r.addEventListener('mouseover',()=>o.push('안'));h.addEventListener('mouseover',()=>o.push('호스트'));for(const relatedTarget of [h,document.body])r.querySelector('b').dispatchEvent(new MouseEvent('mouseover',{bubbles:true,composed:true,relatedTarget}));return o.join(' / ')`,
  nested: String.raw`css('#h{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>div{color:blue}</style><div><p>안</p></div>';return getComputedStyle(r.querySelector('p')).color`,
  slottedQuiet: String.raw`const h=mk('h');h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot>';const o=[];document.addEventListener('a',()=>o.push('문서 캡처'),true);for(const t of [h,document])t.addEventListener('a',()=>o.push(t===h?'호스트':'문서'));h.firstChild.dispatchEvent(new CustomEvent('a'));return o.join(' / ')`,
  slotPath: String.raw`const h=mk('h');h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot>';let o;h.addEventListener('a',(e)=>{o=e.composedPath().map((x)=>x===r?'shadow root':x===window?'window':x.nodeName).join(' → ')});h.firstChild.dispatchEvent(new CustomEvent('a',{bubbles:true}));return o`,
  sameId: String.raw`const a=mk('x');const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<p id=x></p>';return (document.getElementById('x')===a)+' '+r.getElementById('x').tagName`,
  light: String.raw`const h=mk();h.innerHTML='<b>글</b>';const w=h.firstChild.offsetWidth>0;h.attachShadow({mode:'open'});return w+' '+(h.firstChild.offsetWidth>0)+' '+h.innerHTML`,
}

// 이름: [부록의 결과, 그 결과(을 나눈 조각)로 만든 본문 문장]
type ConfirmName = keyof typeof CONFIRM_CODE
const slash = (r: string) => r.split(' / ')
const CONFIRM: Record<ConfirmName, [string, (r: string) => string[]]> = {
  closed: [
    'null 안',
    (r) => {
      const [root, text] = r.split(' ')
      return [
        `확인용 코드에서 \`closed\`로 붙인 뒤 \`host.shadowRoot\`는 ${c(root)}이었지만, \`attachShadow\`가 돌려준 값으로는 안쪽 \`p\`의 글 ${c(text)}을 읽었습니다.`,
      ]
    },
  ],
  closedPath: [
    'true',
    (r) => [
      `\`closed\`로 붙이고 호스트의 리스너에서 \`composedPath()[0]\`이 호스트인지 비교하면 ${c(r)}였습니다.`,
    ],
  ],
  twice: [
    'NotSupportedError',
    (r) => [`이미 붙인 요소에 \`attachShadow\`를 다시 불러도 ${c(r)}입니다.`],
  ],
  names: [
    'div 됨, p 됨, span 됨, section 됨, input NotSupportedError, img NotSupportedError, a NotSupportedError, button NotSupportedError, ul NotSupportedError, li NotSupportedError, x-none 됨',
    (r) => {
      const pairs = r.split(', ').map((x) => x.split(' '))
      const ok = pairs.filter((x) => x[1] === '됨').map((x) => c(x[0]))
      const no = pairs.filter((x) => x[1] !== '됨')
      return [
        `확인용 코드에서 ${ok.slice(0, -1).join(', ')}과 등록하지 않은 사용자 정의 요소 이름인 ${ok.at(-1)}에는 붙었고, ${no.map((x) => c(x[0])).join(', ')}에서는 ${c(no[0][1])}였습니다.`,
      ]
    },
  ],
  hostRule: [
    'rgb(255, 0, 0) / rgb(0, 0, 255) / rgb(255, 0, 0) / rgb(0, 0, 255)',
    (r) => {
      const [normal, both, outer, inner] = slash(r)
      return [
        `양쪽 모두 \`!important\`가 없으면 ${c(normal)}, 양쪽 모두 \`!important\`면 ${c(both)}, 바깥만 \`!important\`면 ${c(outer)}, 안쪽만 \`!important\`면 ${c(inner)}였습니다.`,
      ]
    },
  ],
  inheritStop: [
    'rgb(255, 0, 0) / rgb(0, 0, 0) / rgb(0, 0, 238) / rgb(0, 0, 255)',
    (r) => {
      const [p, button, a, i] = slash(r).map(c)
      return [`글자색은 \`p\`가 ${p}, \`button\`이 ${button}, \`a\`가 ${a}, \`i\`가 ${i}였습니다.`]
    },
  ],
  registered: [
    '[] [red]',
    (r) => [
      `\`--c\`의 값은 빈 문자열이었고 등록하지 않은 \`--d\`의 값은 ${c(r.slice(4, -1))}였습니다.`,
    ],
  ],
  unassigned: [
    '[]',
    () => [
      'slot 없는 shadow root를 붙인 호스트의 `b`를 `getComputedStyle`로 읽으면 `color`는 빈 문자열이었습니다.',
    ],
  ],
  twoSlots: [
    '1,0',
    (r) => [`이름 없는 slot 두 개의 \`assignedNodes().length\`는 ${c(r)}이었습니다.`],
  ],
  blankText: ['false', (r) => [`텍스트 노드가 배정되어 기본 내용이 보이지 않았습니다(${c(r)}).`]],
  detached: [
    'false true',
    (r) => {
      const [before, after] = r.split(' ').map(c)
      return [
        `호스트의 안쪽 \`p\`는 ${before}였고, 호스트를 \`body\`에 넣은 뒤에는 ${after}였습니다.`,
      ]
    },
  ],
  disabled: [
    'NotSupportedError',
    (r) => [`그 요소에는 붙일 수 없고, 확인용 코드에서 ${c(r)}였습니다.`],
  ],
  captureTarget: [
    '문서 캡처 h / 안 s',
    (r) => {
      const [outer, inner] = slash(r).map((x) => c(x.split(' ').at(-1)!))
      return [
        `\`target\`의 \`id\`는 호스트의 ${outer}였고, 안쪽 리스너에서는 버튼의 ${inner}였습니다.`,
      ]
    },
  ],
  slottedEvent: [
    '안 light / 호스트 light / 문서 light',
    (r) => [`리스너가 ${slash(r).map(c).join(', ')}를 차례로 남겼습니다.`],
  ],
  hostLow: ['rgb(255, 0, 0)', (r) => [`명시도가 낮지만 이때도 ${c(r)}이었습니다.`]],
  hostAlone: [
    'rgb(0, 0, 255) rgb(0, 0, 255)',
    (r) => [`호스트와 안쪽 \`p\`의 글자색이 모두 ${c(r.slice(0, (r.length - 1) / 2))}였습니다.`],
  ],
  slotted: [
    'rgb(0, 0, 255) / rgb(255, 0, 0)',
    (r) => {
      const [alone, outer] = slash(r).map(c)
      return [
        `\`::slotted(b) { color: blue }\`만 있을 때 글자색은 ${alone}였고, 문서에 \`b { color: red }\`를 더하면 ${outer}이었습니다.`,
      ]
    },
  ],
  slotInherit: [
    'rgb(0, 0, 255)',
    (r) => [`배정된 \`b\`가 slot의 색을 상속해 글자색이 ${c(r)}였습니다.`],
  ],
  fallback: [
    'true false',
    (r) => {
      const [before, after] = r.split(' ').map(c)
      return [
        `\`i\`는 처음에는 보였고(${before}), 호스트에 \`<b>글</b>\`을 넣은 뒤에는 보이지 않았습니다(${after}).`,
      ]
    },
  ],
  custom: [
    'rgb(1, 2, 3)',
    (r) => [`안쪽의 \`p { color: var(--c); }\`가 읽어 글자색이 ${c(r)}이었습니다.`],
  ],
  delegate: [
    'null BUTTON',
    (r) => {
      const [closest, tag] = r.split(' ').map(c)
      return [
        `\`e.target.closest('button')\`은 ${closest}이었고, 그때 \`composedPath()[0].tagName\`은 ${tag}이었습니다.`,
      ]
    },
  ],
  cleared: [
    'null true',
    (r) => [
      `밖으로 나오지 않은 이벤트의 \`target\`은 끝난 뒤 ${c(r.split(' ')[0])}이었고, 밖으로 나온 이벤트의 \`target\`은 호스트였습니다.`,
    ],
  ],
  phase: ['2', (r) => [`\`eventPhase\`는 타깃 단계를 뜻하는 ${c(r)}였습니다.`]],
  composedOf: [
    'click true, input true, change false',
    (r) => {
      const [[click, yes], [input], [change, no]] = r.split(', ').map((x) => x.split(' '))
      return [
        `${c(click)}과 ${c(input)}의 \`composed\`는 ${c(yes)}, ${c(change)}는 ${c(no)}였습니다.`,
      ]
    },
  ],
  ctor: [
    'true 카드 0',
    (r) => {
      const [, text, count] = r.split(' ').map(c)
      return [
        `등록한 클래스의 인스턴스였고 \`shadowRoot.textContent\`는 ${text}, \`childNodes.length\`는 ${count}이었습니다.`,
      ]
    },
  ],
  template: ['<p>복제</p>', (r) => [`\`shadowRoot.innerHTML\`은 ${c(r)}였습니다.`]],
  related: [
    '안 a true / 호스트 h / 안 b true',
    (r) => {
      const [first, host] = slash(r).map((x) => x.split(' '))
      expect(host[0]).toBe('호스트')
      return [
        `\`focusin\`의 \`composed\`는 두 번 모두 ${c(first[2])}였지만 호스트의 리스너는 ${c(first[1])} 때만 불렸습니다.`,
      ]
    },
  ],
  namedBlank: [
    'true',
    (r) => [`이름 있는 slot에는 줄바꿈이 배정되지 않아 기본 내용이 보였습니다(${c(r)}).`],
  ],
  inheritKeyword: ['rgb(255, 0, 0)', (r) => [`이 버튼의 글자색은 ${c(r)}이었습니다.`]],
  lastItem: ['true', () => ['확인용 코드에서 마지막 항목은 `window`였습니다.']],
  relatedHost: [
    '안 / 안 / 호스트',
    () => [
      '안쪽 요소에서 `relatedTarget`이 호스트인 `mouseover`를 보내도 호스트의 리스너는 불리지 않았고, `relatedTarget`이 `body`이면 불렸습니다.',
    ],
  ],
  nested: [
    'rgb(0, 0, 255)',
    () => [
      'shadow 안의 `div`에 `color: blue`를 주고 그 안에 `p`를 두면 `p`의 글자색은 `rgb(0, 0, 255)`였습니다. 가까운 부모인 `div`의 값을 상속하기 때문입니다.',
    ],
  ],
  slottedQuiet: [
    '문서 캡처',
    () => [
      '`bubbles`도 켜지 않으면 문서의 캡처 리스너만 불렸고, 호스트와 문서의 버블 리스너는 불리지 않았습니다.',
    ],
  ],
  slotPath: [
    'B → SLOT → shadow root → DIV → BODY → HTML → #document → window',
    () => ['`b`, `slot`, shadow root, 호스트, `body`, `html`, 문서, `window` 순서였습니다.'],
  ],
  sameId: [
    'true P',
    (r) => [
      `\`document.getElementById('x')\`는 문서의 \`div\`였고 \`root.getElementById('x')\`는 태그 이름이 ${c(r.split(' ')[1])}인 안쪽 요소였습니다.`,
    ],
  ],
  light: [
    'true false <b>글</b>',
    (r) => {
      const [before, after, html] = r.split(' ').map(c)
      return [
        `\`b\`의 \`offsetWidth > 0\`이 ${before}였다가 뒤에 ${after}가 되었고, \`innerHTML\`은 ${html} 그대로였습니다.`,
      ]
    },
  ],
}

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual(['shadow-dom', 396, 'browser'])
  })

  it('goals에 백틱이 없고 summary는 160자 이하다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 7개이고 본문이 그 7개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'dom-tree-nodes',
      'live-html-collection',
      'get-computed-style',
      'template-element',
      'event-propagation-delegation',
      'custom-elements',
      'dom-exception',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 8개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    // simplifications는 마크다운이 아니라서 백틱이 없고 태그 이름에 꺾쇠를 쓰지 않는다.
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) =>
      x[1].replaceAll('`', '').replace(/<(\w+)>/g, '$1'),
    )
    expect(items).toHaveLength(8)
    expect(concept.simplifications).toContain(`${items.join(', ')}는 다루지 않습니다.`)
  })

  it('simplifications가 WebKit에서 다른 결과 두 가지를 적었다', () => {
    const item = concept.simplifications.find((x) => x.includes('WebKit'))
    expect(item).toContain('버튼의 기본 글자색')
    expect(item).toContain('보이지 않는 자식의 계산값')
  })

  it.each([
    [customElements, 'Shadow DOM은 Shadow DOM 개념에서 다룹니다.'],
    [
      eventPropagation,
      'Shadow DOM에서 target이 바뀌는 것(리타기팅)과 composed는 Shadow DOM 개념에서 다룹니다.',
    ],
    [preventDefault, 'Shadow DOM과 composed는 Shadow DOM 개념에서 다룹니다.'],
    [domTreeNodes, 'Shadow DOM은 Shadow DOM 개념에서 다룹니다.'],
    [domManipulation, 'Shadow DOM은 Shadow DOM 개념에서 다룹니다.'],
    [liveCollection, '섀도 트리에서 요소를 찾는 것은 Shadow DOM 개념에서 다룹니다.'],
    [getComputed, 'shadow tree 안의 요소에서 읽은 값은 Shadow DOM 개념에서 다룹니다.'],
  ])('$slug 페이지가 이 페이지를 가리킨다', (other, sentence) => {
    expect(other.related).toContain(concept.slug)
    expect(other.simplifications.filter((x) => x.includes(sentence))).toHaveLength(1)
  })

  it.each(['custom-elements', 'event-propagation-delegation', 'get-computed-style'])(
    '%s 본문에 링크가 있다',
    (slug) => {
      expect(linksOf(read('..', slug, 'content.mdx'))).toContain(concept.slug)
    },
  )
})

describe('표와 본문', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('표 셋의 열 머리와 칸 순서', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => ({
      heads: [...table.matchAll(/<th\b[^>]*>\s*\{'([^']+)'\}\s*<\/th>/g)].map((x) => x[1]),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*(?:<code>)?\{row\.(\w+)/g)].map((x) => x[1]),
    }))
    expect(shape).toEqual([
      { heads: ['코드', '값'], rows: 'findRows', cells: ['code', 'value'] },
      {
        heads: ['문서의 규칙', 'color', 'border-top-width'],
        rows: 'styleRows',
        cells: ['rule', 'color', 'border'],
      },
      { heads: ['예제', '결과'], rows: 'resultRows', cells: ['example', 'output'] },
    ])
  })

  it('동작 원리의 절 7개, 퀴즈 6개, 흔한 오해 4개의 제목과 본문', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      'shadow root는 따로 있는 트리의 뿌리다',
      '보통 선택자는 자기 트리 안에서 찾는다',
      '상속되는 값은 안으로 전해질 수 있다',
      'slot에 들어가도 호스트의 자식이다',
      '바깥 리스너에는 target이 호스트로 보인다',
      'shadow 안에서 보낸 이벤트는 composed가 아니면 밖으로 나오지 않는다',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes().map((q) => q.example)).toEqual(NUMBERS)
    const callouts = [
      ...mdx.matchAll(
        /<Callout type="misconception" title="([^"]+)">\n\n([\s\S]*?)\n\n<\/Callout>/g,
      ),
    ].map((x) => [x[1], x[2]])
    expect(callouts).toEqual([
      [
        '바깥 스타일은 shadow 안에 아무 영향도 주지 않는다',
        '문서의 `p` 규칙은 걸리지 않지만, 안쪽 요소와 그 사이의 조상에 그 속성을 정하는 규칙이 없으면 호스트의 상속되는 값이 전해집니다(예제 2, 규칙 표).',
      ],
      [
        'slot에 들어간 요소는 shadow 안의 요소가 된다',
        '여전히 호스트의 자식이고 문서의 규칙이 걸립니다(예제 4).',
      ],
      [
        'bubbles를 켜면 이벤트가 문서까지 올라간다',
        'shadow 안의 요소에서 보낸 이벤트는 `composed`도 켜야 밖으로 나옵니다(예제 6).',
      ],
      [
        'closed로 만들면 아무도 안을 볼 수 없다',
        '`host.shadowRoot`가 `null`이 되고 바깥 리스너의 `composedPath()`에서 안쪽이 빠지지만, `attachShadow`가 돌려준 값을 가진 코드는 안을 읽고 바꿀 수 있습니다.',
      ],
    ])
  })

  it('표준 인용은 원문 한 문장이다', () => {
    expect(mdx.split('\n').filter((line) => line.startsWith('> '))).toEqual([
      "> `A shadow root's get the parent algorithm, given event, returns null if event's composed flag is unset and shadow root is the root of event's path's first event path item's invocation target; otherwise shadow root's host.`",
    ])
  })

  it.each([
    /테스트/,
    /완전히 (격리|숨)/,
    /복사/,
    /closed면 접근할 수 없/,
    /나오면서 (`?target`?이 )?바뀝니다/,
    /경로가 호스트에서 끝납니다/,
    /\d\.\d+절|§/,
  ])('금지 표현 %s', (p) => {
    expect(mdx).not.toMatch(p)
  })

  it('"아무 영향도"는 흔한 오해의 제목에만 쓴다', () => {
    expect(mdx.replace(/title="[^"]*"/g, '')).not.toContain('아무 영향도')
  })

  it('도입부와 "결과와 이유"의 값이 expectedOutput과 같다', () => {
    has(`shadow 안의 \`p\`는 검은색입니다(예제 1).`)
    expect(out(1)[1]).toContain('안 rgb(0, 0, 0) ')
    expect(sectionOf(1)).toContain(c(out(1)[0].slice('밖 rgb(255, 0, 0) '.length)))
    const [color, width] = out(2)[0].split(/ (?=\d+px)/)
    expect(sectionOf(2)).toContain(`${c(color)}을 받고`)
    expect(sectionOf(2)).toContain(`폭이 ${c(width)}입니다`)
    const [found, children] = out(3)[0].split(' ')
    const [contains, connected] = out(3)[1].split(' ')
    expect(sectionOf(3)).toContain(`\`p\`가 ${c(found)}개이고`)
    expect(sectionOf(3)).toContain(`\`host.children.length\`도 ${c(children)}입니다`)
    expect(sectionOf(3)).toContain(
      `\`contains\`는 ${c(contains)}이지만 \`isConnected\`는 shadow를 넘어 문서까지 올라가 ${c(connected)}입니다`,
    )
    const [, inner, path] = out(5)[0].split(' ')
    const host = out(5)[1].split(' ')[1]
    expect(sectionOf(5)).toContain(`\`target\`이 버튼 ${c(inner)}입니다`)
    expect(sectionOf(5)).toContain(`\`target\`이 호스트 ${c(host)}입니다`)
    expect(sectionOf(5)).toContain(`세 줄 모두 ${c(path)}입니다`)
    expect(sectionOf(6)).toContain(c(out(6).at(-1)!))
    // 색과 보임을 말로 풀어 쓴 문장
    expect(sectionOf(1)).toContain('바깥 `p`는 6행의 문서 규칙을 받아 빨간색이고')
    expect(sectionOf(1)).toContain(
      '안쪽 `p`는 15행의 규칙으로 배경이 노란색이고, 6행의 규칙은 걸리지 않습니다',
    )
    expect(sectionOf(4)).toContain(
      'shadow 안의 규칙을 받아 파란 글자와 노란 배경이고, 6행의 문서 규칙은 걸리지 않습니다',
    )
    expect(sectionOf(4)).toContain(
      '6행의 `b` 규칙만 받아 빨간 글자이고, shadow 안의 규칙에는 걸리지 않아 배경이 투명합니다',
    )
    expect(sectionOf(4)).toContain(
      '`memo`는 이름 없는 slot이 없어 배정되지 않으므로 보이지 않습니다',
    )
  })

  it('실행 결과에 직접 묶이지 않는 규칙 문장', () => {
    has(
      '문서의 `p` 규칙은 문서의 트리에서만 `p`를 찾고, shadow 안의 `p`는 문서와 따로 있는 트리에 있기 때문입니다.',
      'shadow root는 호스트의 자식이 아니라 따로 있는 트리의 뿌리입니다.',
      '`closed`여도 돌려받은 값을 가진 코드는 안을 계속 읽고 바꿀 수 있습니다.',
      '`::slotted()`도 `:host`처럼 `!important`가 없는 선언끼리 겹치면 바깥이 이깁니다.',
      '`p`나 `.a` 같은 보통 선택자는 자기가 속한 트리 하나에서 요소를 찾습니다.',
      'shadow 안에서 바깥의 호스트나 slot에 들어온 요소를 가리키는 전용 선택자(`:host`, `::slotted()`)는 따로 있고 뒤에서 다룹니다.',
      '`color` 같은 속성은 요소에 그 값을 정하는 규칙이 없으면 부모의 값을 씁니다. 이것이 상속(inheritance)입니다.',
      '펼친 트리는 호스트의 원래 자식 대신 shadow tree의 내용을 호스트 아래에 넣은 트리이고, 이 트리에서 shadow tree 맨 위 요소의 부모는 호스트입니다.',
      '`*`도 안쪽 `p`를 고르는 것이 아니라 호스트에 걸립니다.',
      '안쪽 요소에 그 속성을 정하는 규칙이 있으면 상속값 대신 그 규칙의 값을 씁니다. 브라우저가 기본으로 넣는 스타일 규칙도 마찬가지입니다.',
      '작성자가 적은 선언끼리 겹치면, 이 페이지에 나오는 기준은 `!important`인지, 어느 트리의 선언인지, 명시도(specificity, 선택자가 얼마나 구체적인지) 순서로 비교합니다. 한쪽만 `!important`면 `!important`가 이깁니다. 둘 다 `!important`가 없으면 바깥이 이기고, 둘 다 `!important`면 안쪽이 이깁니다. 명시도는 같은 트리의 선언끼리 비교할 때 봅니다.',
      '붙일 수 있는 HTML 요소는 사용자 정의 요소로 쓸 수 있는 이름을 가진 요소(등록하지 않아도 됩니다)와 `article`, `aside`, `blockquote`, `body`, `div`, `footer`, `h1`부터 `h6`, `header`, `main`, `nav`, `p`, `section`, `span`입니다. 그 밖의 요소에 붙이면 이름이 `NotSupportedError`인 오류가 납니다.',
      'HTML에 적어 만든 선언적 shadow root에는 예외가 있지만, 이 페이지에서는 다루지 않습니다.',
      '`<slot name="title">`처럼 이름 있는 slot은 `slot="title"`인 자식을 받습니다. 이름 없는 `<slot>`은 `slot` 어트리뷰트가 없거나 빈 자식과 텍스트 노드를 받습니다. 이름이 같은 slot이 여럿이면 트리 순서로 첫 slot만 받습니다.',
      '배정되어도 DOM에서 그 요소의 부모는 그대로 호스트입니다.',
      '상속은 펼친 트리를 따르고, 펼친 트리에서 배정된 요소의 부모는 slot입니다.',
      '리스너가 있는 트리에서 볼 수 있는 요소로 `target`을 바꾸는 이 규칙을 리타기팅(retargeting)이라고 합니다. 이벤트가 밖으로 나오면서 한 번 바뀌는 것이 아니라 리스너가 달린 노드(`currentTarget`)마다 정해지므로, 같은 노드에 단 리스너들은 같은 `target`을 받습니다.',
      'shadow 안의 요소에서 보낸 이벤트는 `composed`가 꺼져 있으면 shadow root에서 경로가 끝나고, 켜져 있으면 호스트로 이어집니다.',
      '`focusin`이나 `mouseover`처럼 상대 요소(`relatedTarget`)가 있는 이벤트는, 그 요소가 같은 shadow tree 안에 있거나 호스트 자신이면 `composed`가 켜져 있어도 shadow root에서 끝납니다.',
      '`composed`는 경로가 shadow 밖까지 이어지는지를 정하고, `bubbles`는 버블 순회에서 조상의 리스너를 부르는지를 정합니다.',
      '배정된 요소는 문서의 트리에 있지만, 거기서 보낸 이벤트의 경로는 shadow tree를 거칩니다. 배정된 요소의 다음 항목이 부모인 호스트가 아니라 배정된 slot이기 때문입니다.',
      '이 shadow root는 이벤트를 보낸 요소가 속한 트리의 뿌리가 아니므로, 위에 인용한 문장의 조건에 맞지 않아 `composed`가 꺼져 있어도 경로가 호스트와 문서까지 이어집니다.',
      '디스패치가 끝난 뒤의 `target`도 다릅니다.',
    )
  })

  // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
  const LINES: [number, string][][] = [
    [
      [20, "show(document.getElementById('outside'))"],
      [6, 'p { color: red; }'],
      [15, 'background-color: yellow'],
      [21, "show(root.querySelector('p'))"],
      [15, 'background-color: yellow'],
      [6, 'p { color: red; }'],
    ],
    [
      [16, 'console.log(color, borderTopWidth)'],
      [6, 'color: green; border: 1px solid'],
      [14, "root.innerHTML = '<p>안</p>'"],
    ],
    [
      [13, 'host.children.length'],
      [14, 'host.contains(inner), inner.isConnected'],
      [15, "host.shadowRoot.querySelector('p') === inner"],
    ],
    [
      [21, "show(root.querySelector('b'))"],
      [16, 'b { color: blue; background-color: yellow; }'],
      [6, 'b { color: red; }'],
      [22, 'show(title)'],
      [15, "title.slot = 'title'"],
      [16, '<slot name="title">'],
      [6, 'b { color: red; }'],
      [23, 'title.parentNode === host'],
    ],
    [
      [18, '.click()'],
      [15, "root.addEventListener('click'"],
      [16, "host.addEventListener('click'"],
      [17, "document.addEventListener('click'"],
      [13, 'console.log(where'],
      [15, "root.addEventListener('click'"],
      [16, "host.addEventListener('click'"],
      [17, "document.addEventListener('click'"],
    ],
    [
      [13, 'for (const type of'],
      [17, '}'],
      [18, "new CustomEvent('a'"],
      [19, "new CustomEvent('b'"],
      [20, "new CustomEvent('c'"],
      [21, "console.log('끝')"],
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
  })

  it('"N행"은 결과와 이유의 예제별 절에만 쓴다', () => {
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(outside).not.toMatch(/\d행/)
  })

  it('"출력 N번째 줄"이 예제의 출력 줄을 차례로 가리킨다', () => {
    const pattern = /출력 (\d+)번째 줄(?:부터 (\d+)번째 줄까지는|과 (\d+)번째 줄은|은)/g
    for (const n of NUMBERS) {
      const prose = sectionOf(n).split('\n- ')[0]
      const told = [...prose.matchAll(pattern)].flatMap((x) => {
        const from = Number(x[1])
        const to = Number(x[2] ?? x[3] ?? x[1])
        return Array.from({ length: to - from + 1 }, (_, i) => from + i)
      })
      expect(told, `예제 ${n}`).toEqual(out(n).map((_, i) => i + 1))
    }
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
      NUMBERS.map((n) => run(rep(pageSrc(n), '<script>\n', STRICT))),
    )
    expect(outputs).toEqual(NUMBERS.map(out))
  }, 30_000)

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string>> | undefined
  const modelOutputs = () =>
    (modelRun ??= Promise.all(
      MODELS.map(async (x) => {
        const lines = await run(rep(pageSrc(Number(x.id[0])), ...x.sub))
        return [x.id, lines.join(' / ')]
      }),
    ).then(Object.fromEntries))

  it('오답 모델 20개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(20)
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈 선택지의 순서, 정답, 해설이 모델의 출력과 맞는다', async () => {
    const outputs = await modelOutputs()
    const expected = NUMBERS.map((n) => {
      const ids = CHOICES[n - 1]
      const reasons = ids
        .map((id, i) => [id, i] as const)
        .filter(([id]) => id !== 'ok')
        .map(([id, i], order) => {
          const { why } = MODELS.find((x) => x.id === id)!
          return `${ORDINALS[i]}${order === 0 ? ' 선택지는' : '는'} ${why} 생각할 때`
        })
      return {
        example: n,
        choices: ids.map((id) => (id === 'ok' ? answerText(n) : outputs[id])),
        answer: ids.indexOf('ok'),
        explanation: `${LEADS[n - 1]} ${reasons.join(', ')} 나옵니다.`,
      }
    })
    expect(quizzes()).toEqual(expected)
  }, 30_000)

  it('배제 문장이 모델 출력의 줄을 들고, 그 줄은 실제와 다르다', async () => {
    const outputs = await modelOutputs()
    for (const n of NUMBERS) {
      const bullets = sectionOf(n)
        .split('\n')
        .filter((line) => line.startsWith('- '))
      expect(bullets, `예제 ${n}`).toEqual(
        modelsOf(n).map((x) => {
          const lines = outputs[x.id].split(' / ')
          return `- ${x.name} 모델은 ${x.because((i) => c(lines[i - 1]))} 배제됩니다.`
        }),
      )
      for (const x of modelsOf(n)) {
        const lines = outputs[x.id].split(' / ')
        for (const i of x.differs)
          expect(lines[i - 1], `${x.id} ${i}번째 줄`).not.toBe(out(n)[i - 1])
      }
    }
    // 줄이 늘거나 없어진다고 적은 모델
    const lines = (id: string): string[] => outputs[id].split(' / ')
    const starts = (id: string, head: string) => lines(id).filter((x) => x.startsWith(head)).length
    expect(lines('5B')).toHaveLength(1)
    expect([starts('6A', 'a ') > 0, starts('6A', 'c ')]).toEqual([true, 0])
    expect(lines('6B')).toHaveLength(7)
    expect([starts('6C', 'c '), out(6).filter((x) => x.startsWith('c ')).length]).toEqual([0, 2])
    expect(lines('6D')).not.toContain('c 문서 캡처')
  }, 30_000)

  it('스타일 표 8행이 문서의 규칙 하나를 두고 읽은 값과 같다', async () => {
    expect(styleRows).toHaveLength(8)
    const rows = await Promise.all(
      styleRows.map(async ({ rule }) => {
        const [color, border] = await run(
          `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${rule}</style></head><body><div id="host"></div><script>const root=document.getElementById('host').attachShadow({mode:'open'});root.innerHTML='<p id="inner">안</p>';const s=getComputedStyle(root.getElementById('inner'));console.log(s.color);console.log(s.borderTopWidth);</script></body></html>`,
        )
        return { rule, color, border }
      }),
    )
    expect(rows).toEqual(styleRows)
  }, 30_000)

  it('찾기 표 14행의 식을 계산한 값이 같다', async () => {
    expect(findRows).toHaveLength(14)
    const values = await run(
      [
        '<!doctype html><html lang="ko"><head><meta charset="utf-8"></head><body><div id="host"></div><script>',
        "const host=document.getElementById('host');const root=host.attachShadow({mode:'open'});root.innerHTML='<p id=\"inner\">안</p>';const inner=root.querySelector('p');",
        ...findRows.map(({ code }) => `console.log(String(${code}));`),
        '</script></body></html>',
      ].join('\n'),
    )
    expect(values).toEqual(findRows.map((row) => row.value))
  }, 30_000)

  it('확인용 코드 36개의 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    const names = Object.keys(CONFIRM_CODE) as ConfirmName[]
    expect(names).toHaveLength(36)
    const results = await Promise.all(
      names.map(async (name) => {
        const lines = await run(
          `${HELP}\nconsole.log(String((()=>{${CONFIRM_CODE[name]}})()))`,
          'js',
        )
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
})
