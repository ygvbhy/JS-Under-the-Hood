import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as classlistStyle } from '../classlist-style/meta'
import { concept } from './meta'
import { resultRows, valueRows, type ValueRow } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 값 표의 칸, 확인용 코드를 실제로 실행한다. getComputedStyle은
// 호스트 API라 브라우저에서 확인한다. 출력은 모두 동기라 settleMs는 0이다. 콜론 없는 가상 요소 이름,
// 부모가 display: none인 요소, span의 % 여백은 Chromium 실측이므로 실패하면 구현이 바뀐 것인지 먼저 본다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const lineRefs = (text: string) => [...text.matchAll(/(\d+)행/g)].map((x) => Number(x[1]))
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string) => `\`${value}\``
const linksOf = (text: string) => [
  ...new Set([...text.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])),
]
const prose = () =>
  mdx
    .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
    .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')
    .replaceAll('`', '')

const quizzes = () =>
  [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((x) => {
    const body = x[1]
    // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
    const source = body.match(/choices=\{(\[[\s\S]*?\n\s*\])\}/)![1]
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
type Model = {
  id: string
  name: string
  why: string
  output: string
  pairs: [string, string][]
}

const m = (
  id: string,
  name: string,
  why: string,
  output: string,
  ...pairs: [string, string][]
): Model => ({ id, name, why, output, pairs })

const MODELS: Model[] = [
  m(
    '1A',
    '받은 때의 값을 담은 사본이라는',
    'getComputedStyle이 받은 때의 값을 담은 사본을 준다고',
    '200px 200px / 200px 200px',
    [
      'const style = getComputedStyle(box);',
      'const style = { width: getComputedStyle(box).width };',
    ],
  ),
  m('1B', '적은 값을 그대로 돌려준다는', '적은 값이 그대로 읽힌다고', '50% 25% / 50% 25%', [
    'const style = getComputedStyle(box);',
    "const style = { get width() { return box.style.width || '50%'; } };",
  ]),
  m(
    '1C',
    '요소 자신의 스타일을 바꿀 때만 값이 달라진다는',
    '요소 자신의 스타일을 바꿀 때만 값이 달라진다고',
    '200px 100px / 200px 100px',
    [
      "outer.style.width = '800px';\nconsole.log(before, style.width);",
      "const last = style.width;\nouter.style.width = '800px';\nconsole.log(before, last);",
    ],
  ),
  m(
    '1D',
    '꺼내 둔 값도 함께 바뀐다는',
    '꺼내 둔 값도 함께 바뀐다고',
    '100px 100px / 200px 200px',
    ['console.log(before, style.width);\nouter', 'console.log(style.width, style.width);\nouter'],
    ["'800px';\nconsole.log(before,", "'800px';\nconsole.log(style.width,"],
  ),
  m(
    '2A',
    '`display: none`이어도 `visibility: hidden`처럼 `width`가 px라는',
    'display: none이어도 visibility: hidden처럼 width가 px라고',
    '["100px","400px","rgb(255, 0, 0)"] / ["100px","400px","rgb(255, 0, 0)"]',
    [
      "a.style.display = 'none';\nb.style.display = 'none';",
      "a.style.visibility = 'hidden';\nb.style.visibility = 'hidden';",
    ],
  ),
  m(
    '2B',
    '`display: none`이면 `width`는 `0px`이라는',
    'display: none이면 width가 0px이라고',
    '["100px","400px","rgb(255, 0, 0)"] / ["0px","0px","rgb(255, 0, 0)"]',
    [
      "b.style.display = 'none';\nconsole.log(JSON.stringify([styleA.width, styleB.width,",
      "b.style.display = 'none';\nconsole.log(JSON.stringify([a.offsetWidth + 'px', b.offsetWidth + 'px',",
    ],
  ),
  m(
    '2C',
    '`display: none`이면 값이 모두 빈 문자열이라는',
    'display: none이면 값이 모두 빈 문자열이라고',
    '["100px","400px","rgb(255, 0, 0)"] / ["","",""]',
    [
      "b.style.display = 'none';\nconsole.log(",
      "b.style.display = 'none';\na.remove();\nb.remove();\nconsole.log(",
    ],
  ),
  m(
    '2D',
    '너비를 적지 않으면 `display: none`일 때 `100%`라는',
    '너비를 적지 않으면 display: none일 때 100%라고',
    '["100px","400px","rgb(255, 0, 0)"] / ["25%","100%","rgb(255, 0, 0)"]',
    ['#a { width', '#b { width: 100%; }\n#a { width'],
  ),
  m(
    '3A',
    '문서 밖에서도 `style` 어트리뷰트의 값은 읽힌다는',
    '문서 밖에서도 style 어트리뷰트의 값은 읽힌다고',
    '"rgb(255, 0, 0)" true red / "rgb(255, 0, 0)" true red',
    [
      "const box = document.createElement('div');",
      "const box = document.createElement('div');\ndocument.body.append(box);",
    ],
  ),
  m(
    '3B',
    '문서 밖에서 받은 객체는 계속 비어 있다는',
    '문서 밖에서 받은 객체는 계속 비어 있다고',
    '"" false red / "" false red',
    [
      'document.body.append(box);\nconsole.log(JSON.stringify(style.color), style.length > 0',
      'const empty = { color: style.color, length: style.length };\ndocument.body.append(box);\nconsole.log(JSON.stringify(empty.color), empty.length > 0',
    ],
  ),
  m(
    '3C',
    '문서 밖에서는 기본값이 읽힌다는',
    '문서 밖에서는 기본값이 읽힌다고',
    '"rgb(0, 0, 0)" true red / "rgb(255, 0, 0)" true red',
    [
      'const style = getComputedStyle(box);\nconsole.log(JSON.stringify(style.color), style.length > 0',
      'const style = getComputedStyle(box);\nconst plain = getComputedStyle(document.body);\nconsole.log(JSON.stringify(plain.color), plain.length > 0',
    ],
  ),
  m(
    '3D',
    '문서 밖에서는 적은 값이 그대로 읽힌다는',
    '문서 밖에서는 적은 값이 그대로 읽힌다고',
    '"red" true red / "rgb(255, 0, 0)" true red',
    [
      'console.log(JSON.stringify(style.color), style.length > 0, box.style.color);\ndocument',
      'console.log(JSON.stringify(box.style.color), box.style.length > 0, box.style.color);\ndocument',
    ],
  ),
  m(
    '4A',
    '적은 값을 그대로 돌려준다는',
    '적은 값을 그대로 돌려준다고',
    '2em 50% red / string 2em10 12',
    [
      "const style = getComputedStyle(document.getElementById('box'));",
      'const style = document.styleSheets[0].cssRules[1].style;',
    ],
  ),
  m(
    '4B',
    '`%`도 모두 px로 바뀐다는',
    '%도 모두 px로 바뀐다고',
    '40px 200px rgb(255, 0, 0) / string 40px10 50',
    ['max-width: 50%;', 'max-width: 200px;'],
  ),
  m(
    '4C',
    '숫자를 돌려준다는',
    '숫자를 돌려준다고',
    '40 50% rgb(255, 0, 0) / number 50 50',
    ['console.log(style.marginLeft,', 'const n = parseFloat(style.marginLeft);\nconsole.log(n,'],
    [
      'console.log(typeof style.marginLeft, style.marginLeft + 10,',
      'console.log(typeof n, n + 10,',
    ],
  ),
  m(
    '4D',
    '색은 적은 이름 그대로라는',
    '색은 적은 이름 그대로라고',
    '40px 50% red / string 40px10 50',
    [
      'style.maxWidth, style.color',
      'style.maxWidth, document.styleSheets[0].cssRules[1].style.color',
    ],
  ),
  m(
    '5A',
    '대입하면 요소의 스타일이 바뀐다는',
    '대입하면 요소의 스타일이 바뀐다고',
    '대입됨 / rgb(0, 0, 255) / rgb(0, 0, 255)',
    ["  style.color = 'blue';", "  box.style.color = 'blue';"],
  ),
  m(
    '5B',
    '대입은 오류 없이 무시된다는',
    '대입은 오류 없이 무시된다고',
    '대입됨 / rgb(255, 0, 0) / rgb(0, 0, 255)',
    ["  style.color = 'blue';\n", ''],
  ),
  m(
    '5C',
    '대입하면 `TypeError`라는',
    '대입하면 TypeError라고',
    'TypeError / rgb(255, 0, 0) / rgb(0, 0, 255)',
    ["  style.color = 'blue';", '  Object.freeze([1]).push(2);'],
  ),
  m(
    '5D',
    '받아 둔 객체는 뒤의 변경을 보여 주지 않는다는',
    '받아 둔 객체는 뒤의 변경을 보여 주지 않는다고',
    'NoModificationAllowedError / rgb(255, 0, 0) / rgb(255, 0, 0)',
    ["box.style.color = 'blue';\n", ''],
  ),
  m(
    '6A',
    '둘째 인수를 무시한다는',
    '둘째 인수를 무시한다고',
    'normal|rgb(0, 0, 255) / normal|rgb(0, 0, 255) / rgb(0, 0, 255) 상자',
    ["getComputedStyle(box, '::before')", 'getComputedStyle(box)'],
    ["getComputedStyle(box, '::after')", 'getComputedStyle(box)'],
  ),
  m(
    '6B',
    '`content`는 따옴표 없는 글자라는',
    'content는 따옴표 없는 글자라고',
    '★|rgb(255, 0, 0) / none|rgb(0, 0, 255) / rgb(0, 0, 255) 상자',
    ['[before.content,', "[before.content.replaceAll('\"', ''),"],
  ),
  m(
    '6C',
    '가상 요소의 글자는 `textContent`에 들어 있다는',
    '가상 요소의 글자는 textContent에 들어 있다고',
    '"★"|rgb(255, 0, 0) / none|rgb(0, 0, 255) / rgb(0, 0, 255) ★상자',
    ['box.textContent)', 'before.content.slice(1, -1) + box.textContent)'],
  ),
  m(
    '6D',
    '`content`를 주지 않은 `::after`는 값이 모두 비어 있다는',
    'content를 주지 않은 ::after는 값이 모두 비어 있다고',
    '"★"|rgb(255, 0, 0) / | / rgb(0, 0, 255) 상자',
    ["getComputedStyle(box, '::after')", "getComputedStyle(box, '::nope')"],
  ),
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서. 'ok'는 정답이다.
const CHOICES = [
  ['1A', 'ok', '1B', '1C', '1D'],
  ['2A', '2B', '2C', 'ok', '2D'],
  ['3A', '3B', 'ok', '3C', '3D'],
  ['4A', '4B', '4C', '4D', 'ok'],
  ['ok', '5A', '5B', '5C', '5D'],
  ['6A', '6B', 'ok', '6C', '6D'],
]

const doc = (code: string) =>
  `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n<script>${code}</script>\n</body>\n</html>`

// 확인용 코드가 함께 쓰는 도우미. $는 마크업을 body에 넣고, T는 결과를 문자열로, 오류면 이름을 돌려준다.
const HELPERS = `const T=(f)=>{try{return String(f())}catch(e){return e.name}};const $=(h)=>{document.body.innerHTML=h};
`

// 확인용 코드: 이름 -> [함수 본문, 결과]. 계획 부록의 코드와 결과다.
const CONFIRM = {
  cls: [
    "$('<style>.on{color:red}</style><p id=x>가</p>');const c=getComputedStyle(x);const a=c.color;x.classList.add('on');return [a,c.color].join(' → ')",
    'rgb(0, 0, 0) → rgb(255, 0, 0)',
  ],
  sheet: [
    "$('<style id=s></style><p id=x>가</p>');const c=getComputedStyle(x);const a=c.color;s.textContent='p{color:red}';return [a,c.color].join(' → ')",
    'rgb(0, 0, 0) → rgb(255, 0, 0)',
  ],
  trans: [
    "$('<div id=x style=\"width:100px;transition:width 1s\">가</div>');const c=getComputedStyle(x);c.width;x.style.width='200px';return x.style.width+' '+c.width",
    '200px 100px',
  ],
  take: [
    "$('<p id=x style=\"width:100px;color:red\">가</p>');const {width,color}=getComputedStyle(x);x.style.width='50px';x.style.color='blue';return [width,color].join(' ')",
    '100px rgb(255, 0, 0)',
  ],
  same: ["$('<p id=x>가</p>');return String(getComputedStyle(x)===getComputedStyle(x))", 'false'],
  kinds: [
    "return ['span','a','em','canvas','img src=\"data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7\"','input','button'].map(t=>{$('<div style=\"width:400px\"><'+t+' id=x style=\"width:25%\"></div>');const c=getComputedStyle(x);return t.split(' ')[0]+' '+c.width+' '+c.display}).join(' ; ')",
    'span 25% inline ; a 25% inline ; em 25% inline ; canvas 100px inline ; img 100px inline ; input 100px inline-block ; button 100px inline-block',
  ],
  hiddenVis: [
    "const P=(s,q,t='div',o='')=>{$('<div style=\"width:400px;'+o+'\"><'+t+' id=x style=\"'+s+'\"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return P('width:25%;visibility:hidden','width')",
    '100px',
  ],
  noneFixed: [
    "const P=(s,q,t='div',o='')=>{$('<div style=\"width:400px;'+o+'\"><'+t+' id=x style=\"'+s+'\"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return ['100px','10em','calc(10px + 5px)','25%','auto'].map(v=>v+' ⇒ '+P('font-size:20px;display:none;width:'+v,'width')).join(' ; ')",
    '100px ⇒ 100px ; 10em ⇒ 200px ; calc(10px + 5px) ⇒ 15px ; 25% ⇒ 25% ; auto ⇒ auto',
  ],
  parentNone: [
    "const P=(s,q,t='div',o='')=>{$('<div style=\"width:400px;'+o+'\"><'+t+' id=x style=\"'+s+'\"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return P('width:25%','width','div','display:none')",
    '25%',
  ],
  parentDisplay: [
    "$('<div style=\"display:none\"><p id=x>가</p></div>');return getComputedStyle(x).display+' '+getComputedStyle(x.parentNode).display+' '+x.checkVisibility()",
    'block none false',
  ],
  spanSpace: [
    "const P=(s,q,t='div',o='')=>{$('<div style=\"width:400px;'+o+'\"><'+t+' id=x style=\"'+s+'\"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return ['margin-left','padding-left'].map(q=>q+' '+P(q+':10%',q,'span')+' '+P(q+':10%',q,'div')).join(' ; ')",
    'margin-left 10% 40px ; padding-left 10% 40px',
  ],
  move: [
    '$(\'<div id=o style="width:400px"><p id=x style="width:50%">가</p></div>\');const e=x,c=getComputedStyle(e);const a=c.width;e.remove();const m=c.width;o.append(e);return [a,JSON.stringify(m),c.width].join(\' → \')',
    '200px → "" → 200px',
  ],
  parser: [
    "const d=new DOMParser().parseFromString('<p style=\"color:red\">가</p>','text/html');const p=d.querySelector('p');const c=getComputedStyle(p);const a=[p.isConnected,JSON.stringify(c.color),c.length];document.body.append(p);return [...a,c.color].join(' ')",
    'true "" 0 rgb(255, 0, 0)',
  ],
  colors: [
    "return ['red','#ff0000','rgb(255 0 0)','hsl(0 100% 50%)','rgb(255 0 0 / 50%)','transparent','oklch(0.5 0.1 100)','color-mix(in srgb, red, blue)'].map(v=>{$('<p id=x style=\"color:'+v+'\">가</p>');return v+' ⇒ '+getComputedStyle(x).color}).join(' ; ')",
    'red ⇒ rgb(255, 0, 0) ; #ff0000 ⇒ rgb(255, 0, 0) ; rgb(255 0 0) ⇒ rgb(255, 0, 0) ; hsl(0 100% 50%) ⇒ rgb(255, 0, 0) ; rgb(255 0 0 / 50%) ⇒ rgba(255, 0, 0, 0.5) ; transparent ⇒ rgba(0, 0, 0, 0) ; oklch(0.5 0.1 100) ⇒ oklch(0.5 0.1 100) ; color-mix(in srgb, red, blue) ⇒ color(srgb 0.5 0 0.5)',
  ],
  parse: [
    "return ['100px','25%','auto',''].map(v=>JSON.stringify(v)+' ⇒ '+parseFloat(v)).join(' ; ')",
    '"100px" ⇒ 100 ; "25%" ⇒ 25 ; "auto" ⇒ NaN ; "" ⇒ NaN',
  ],
  writes: [
    "$('<p id=x style=\"color:red\">가</p>');const c=getComputedStyle(x);return [T(()=>c.setProperty('color','blue')),T(()=>c.removeProperty('color')),T(()=>{c.cssText='color:blue'}),T(()=>{c['background-color']='blue'}),T(()=>{c.color='wrong'}),T(()=>{c.color=''}),T(()=>{c.color='blue';return 1})].join(' ')",
    'NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError',
  ],
  unknown: [
    "$('<p id=x>가</p>');const c=getComputedStyle(x);return [T(()=>{c.colour='blue'}),c.colour,T(()=>c.setProperty('colour','blue'))].join(' ')",
    'undefined blue NoModificationAllowedError',
  ],
  strong: [
    "$('<style>#x{color:red}.on{color:blue}</style><p id=x>가</p>');const c=getComputedStyle(x);x.classList.add('on');const a=c.color;x.style.color='blue';return a+' → '+c.color",
    'rgb(255, 0, 0) → rgb(0, 0, 255)',
  ],
  important: [
    "$('<style>p{color:red!important}</style><p id=x style=\"color:blue\">가</p>');return x.style.color+' '+getComputedStyle(x).color",
    'blue rgb(255, 0, 0)',
  ],
  afterColor: [
    "$('<style>#x::after{color:red}</style><p id=x style=\"color:blue\">가</p>');const c=getComputedStyle(x,'::after');return c.content+' '+c.color",
    'none rgb(255, 0, 0)',
  ],
  pseudoCls: [
    "$('<style>#x::before{content:\"★\";color:red}#x.on::before{color:green}</style><p id=x>가</p>');const c=getComputedStyle(x,'::before');const a=c.color;x.style.color='blue';const m=c.color;x.classList.add('on');return [a,m,c.color].join(' → ')",
    'rgb(255, 0, 0) → rgb(255, 0, 0) → rgb(0, 128, 0)',
  ],
  inheritB: [
    "$('<style>#x::before{content:\"★\"}</style><p id=x>가</p>');const c=getComputedStyle(x,'::before');const a=c.color;x.style.color='blue';return a+' → '+c.color",
    'rgb(0, 0, 0) → rgb(0, 0, 255)',
  ],
  quote: ["$('<q id=x>가</q>');return getComputedStyle(x,'::before').content", 'open-quote'],
  colons: [
    "$('<style>#x::marker{color:red}</style><ul><li id=x>가</li></ul>');return ['::marker',':marker'].map(a=>a+' ⇒ '+getComputedStyle(x,a).color).join(' ; ')",
    '::marker ⇒ rgb(255, 0, 0) ; :marker ⇒ ',
  ],
  // 표준 문장대로면 margin이 적용되지 않는 표 칸은 computed value(10%)여야 한다. px는 두 값이 같다.
  td: [
    "return ['10%','10px'].map(v=>{$('<table style=\"width:400px\"><tr><td id=x style=\"margin-left:'+v+'\">가</td></tr></table>');return getComputedStyle(x).marginLeft}).join(' ')",
    '0px 10px',
  ],
  pseudoArg: [
    "$('<style>#x{color:blue}#x::before{content:\"가\";color:red}</style><p id=x>나</p>');const g=(...a)=>{const c=getComputedStyle(x,...a);return c.color+','+(c.length>0)};return ['::before',':before','before','','::nope',':nope',null,undefined].map(a=>a+' ⇒ '+g(a)).join(' ; ')",
    '::before ⇒ rgb(255, 0, 0),true ; :before ⇒ rgb(255, 0, 0),true ; before ⇒ rgb(255, 0, 0),true ;  ⇒ rgb(0, 0, 255),true ; ::nope ⇒ ,false ; :nope ⇒ ,false ; null ⇒ rgb(0, 0, 255),true ; undefined ⇒ rgb(0, 0, 255),true',
  ],
  type: [
    'return Object.prototype.toString.call(getComputedStyle(document.body))',
    '[object CSSStyleDeclaration]',
  ],
} satisfies Record<string, [string, string]>
type ConfirmName = keyof typeof CONFIRM
const CONFIRM_NAMES = Object.keys(CONFIRM) as ConfirmName[]

// 표준의 resolved value 분류를 옮긴 것. 표준과 다르거나 분명하지 않은 경우는 표에 두지 않았다.
const kindOf = ({ html, property, value }: ValueRow): ValueRow['kind'] => {
  const [, tag, style] = html.match(/<(\w+) id="x" style="([^"]*)"/)!
  const display = style.match(/(?:^|; )display: (\w+)/)?.[1]
  const boxed = display !== 'none' && display !== 'contents'
  const used = (yes: boolean) => (yes ? 'used value' : 'computed value')
  if (property === 'color' || property.endsWith('-color')) return 'used value'
  if (property === 'line-height') return used(value !== 'normal')
  if (/^(width|height|margin-|padding-)/.test(property)) {
    // 인라인 span에는 width가 적용되지 않는다. canvas는 적용된다.
    return used(boxed && !(property === 'width' && tag === 'span'))
  }
  if (/^(top|left|right|bottom)$/.test(property)) {
    return used(boxed && /position: (relative|absolute|fixed|sticky)/.test(style))
  }
  return 'computed value'
}

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'get-computed-style',
      376,
      'browser',
    ])
  })

  it('goals에 백틱이 없고 summary는 160자 이하다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 5개이고 본문이 그 5개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'classlist-style',
      'live-html-collection',
      'error-handling',
      'dom-exception',
      'shadow-dom',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 9개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(9)
    expect(concept.simplifications).toContain(`${items.join(', ')}는 다루지 않습니다.`)
  })

  it('classList와 style 페이지의 본문, related, simplifications가 이 페이지를 가리킨다', () => {
    const body = readFileSync(join(dir, '..', 'classlist-style', 'content.mdx'), 'utf8')
    expect(linksOf(body)).toContain(concept.slug)
    expect(classlistStyle.related).toContain(concept.slug)
    expect(classlistStyle.simplifications.join(' ')).toContain('getComputedStyle 개념에서 다룹니다')
  })
})

describe('표', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('표 둘의 열 머리와 칸 순서', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => ({
      heads: [...table.matchAll(/<th\b[^>]*>\s*(?:\{'([^']+)'\}|([^<{}]+?))\s*<\/th>/g)].map(
        (x) => x[1] ?? x[2],
      ),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(\w+)\}/g)].map((x) => x[1]),
    }))
    expect(shape).toEqual([
      {
        heads: ['상황과 선언', '읽은 속성', '읽은 값', '값의 종류'],
        rows: 'valueRows',
        cells: ['label', 'property', 'value', 'kind'],
      },
      { heads: ['예제', '결과'], rows: 'resultRows', cells: ['example', 'output'] },
    ])
  })

  it('값 표의 종류 칸이 표준의 분류와 같고 label이 겹치지 않는다', () => {
    expect(valueRows).toHaveLength(24)
    expect(new Set(valueRows.map((row) => row.label)).size).toBe(24)
    expect(valueRows.map((row) => [row.label, row.kind])).toEqual(
      valueRows.map((row) => [row.label, kindOf(row)]),
    )
  })

  it('label에 적은 선언이 실행하는 마크업에 있다', () => {
    for (const { label, html } of valueRows) {
      for (const [declaration] of label.matchAll(/[a-z-]+: [^,]+/g)) {
        expect(html, label).toContain(declaration.replace(/(인.*| 부모.*)$/, ''))
      }
    }
  })
})

describe('행 번호', () => {
  // 예제별로 출력 줄 순서대로, 그 줄을 출력한 console.log의 행
  const PRINTED_BY = [
    [18, 20],
    [17, 20],
    [11, 13],
    [14, 15],
    [18, 20, 22],
    [16, 17, 18],
  ]

  it('"출력 N번째 줄은 M행"의 M이 그 줄을 출력한 console.log의 행이다', () => {
    for (const n of NUMBERS) {
      const rows = PRINTED_BY[n - 1]
      expect(rows, `예제 ${n}`).toHaveLength(expectedOf(n).length)
      for (const row of rows) expect(src(n).split('\n')[row - 1]).toContain('console.log(')
      const told = [...sectionOf(n).matchAll(/출력 (\d)번째 줄은 (\d+)행/g)].map((x) => [
        Number(x[1]),
        Number(x[2]),
      ])
      expect(told, `예제 ${n}`).toEqual(rows.map((row, i) => [i + 1, row]))
    }
  })

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
    const LINES: [number, string][][] = [
      [
        [18, 'console.log(before, style.width)'],
        [15, 'const style = getComputedStyle(box)'],
        [16, 'const before = style.width'],
        [17, "box.style.width = '25%'"],
        [18, 'console.log(before, style.width)'],
        [20, 'console.log(before, style.width)'],
        [19, "outer.style.width = '800px'"],
      ],
      [
        [17, 'console.log(JSON.stringify('],
        [20, 'console.log(JSON.stringify('],
        [18, "a.style.display = 'none'"],
        [19, "b.style.display = 'none'"],
      ],
      [
        [11, 'console.log(JSON.stringify(style.color)'],
        [8, "document.createElement('div')"],
        [9, "box.style.color = 'red'"],
        [10, 'getComputedStyle(box)'],
        [13, 'console.log(JSON.stringify(style.color)'],
        [12, 'document.body.append(box)'],
      ],
      [
        [14, 'console.log(style.marginLeft'],
        [7, 'margin-left: 2em; max-width: 50%; color: red'],
        [15, 'console.log(typeof style.marginLeft'],
      ],
      [
        [18, 'console.log(e.name)'],
        [15, "style.color = 'blue'"],
        [16, "console.log('대입됨')"],
        [18, 'console.log(e.name)'],
        [20, 'console.log(style.color)'],
        [6, '#box { color: red; }'],
        [22, 'console.log(style.color)'],
        [21, "box.style.color = 'blue'"],
      ],
      [
        [16, 'console.log([before.content'],
        [7, "#box::before { content: '★'; color: red; }"],
        [17, 'console.log([after.content'],
        [6, '#box { color: blue; }'],
        [18, 'box.textContent'],
      ],
    ]
    for (const n of NUMBERS) {
      const lines = src(n).split('\n')
      for (const [line, code] of LINES[n - 1]) {
        expect(lines[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      expect(lineRefs(sectionOf(n)), `예제 ${n}`).toEqual(LINES[n - 1].map((x) => x[0]))
    }
  })

  it('"N행"은 결과와 이유의 예제별 절에만 쓴다', () => {
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(lineRefs(outside)).toEqual([])
  })
})

describe('본문', () => {
  it.each([/항상 px/, /늘 px/, /인라인 요소면/, /화면에 보이면/, /테스트/])('금지 표현 %s', (p) => {
    expect(prose()).not.toMatch(p)
  })

  it('"계산된 값"은 앞 페이지와 잇는 문장에만 쓴다', () => {
    expect(mdx.split('계산된 값')).toHaveLength(2)
    has(
      '[classList와 style](/concepts/classlist-style)에서 "계산된 값"이라고 부른 것이 resolved value입니다. CSS의 computed value와는 다른 말입니다.',
    )
  })

  it('동작 원리의 절 8개, 퀴즈 6개, 흔한 오해 4개', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      '받아 둔 객체는 살아 있다',
      '돌려주는 값은 resolved value다',
      'display: none이면 배치한 값이 없다',
      '문서에 연결되지 않은 요소는 값이 비어 있다',
      '값은 문자열이고 적은 모양과 다를 수 있다',
      '읽기 전용이다',
      '둘째 인수로 가상 요소를 읽는다',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes()).toHaveLength(6)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      'getComputedStyle은 그 순간의 스타일을 담은 사본을 준다',
      'width는 언제나 px로 읽힌다',
      'display가 none으로 읽히지 않으면 화면에 있다',
      'getComputedStyle이 돌려준 객체에 대입하면 스타일이 바뀐다',
    ])
  })

  it('표준 인용은 세 조각이다', () => {
    const quoted = mdx.split('\n').filter((line) => line.startsWith('> '))
    expect(quoted.map((line) => line.match(/^> `(.*)`$/)?.[1])).toEqual([
      'Return a live CSSStyleProperties object with the following properties:',
      'If the property applies to the element or pseudo-element and the resolved value of the display property is not none or contents, then the resolved value is the used value. Otherwise the resolved value is the computed value.',
      'If the readonly flag is set, then throw a NoModificationAllowedError exception.',
    ])
  })
})

describe('본문의 예제 값', () => {
  it('도입부와 "결과와 이유"의 값이 expectedOutput과 같다', () => {
    const [first, second] = expectedOf(1).map((line) => line.split(' '))
    const [shown, hidden] = expectedOf(2).map((line) => JSON.parse(line) as string[])
    const [margin, max, ...color] = expectedOf(4)[0].split(' ')
    const [type, joined, sum] = expectedOf(4)[1].split(' ')
    has(
      `${c('style.width')}를 읽으면 ${c(first[0])}입니다`,
      `같은 ${c('style')}에서 다시 읽으면 ${c(first[1])}입니다(예제 1)`,
      `25%의 기준이 달라져 ${c(second[1])}가 읽힙니다`,
      `400px의 25%인 ${c(shown[0])}, 너비를 적지 않은 ${c('b')}는 ${c(shown[1])}이고, ${c('a')}의 색은 ${c(shown[2])}입니다`,
      `computed value인 ${c(hidden[0])}와 ${c(hidden[1])}가 읽힙니다`,
      `${c('margin-left: 2em')}은 ${c(margin)}로, 색 이름 ${c('red')}는 ${c(color.join(' '))}으로 읽힙니다(예제 4)`,
      `${c('max-width: 50%')}는 ${c(max)} 그대로입니다`,
      `${c('typeof')}는 ${c(type)}이라 ${c('+ 10')}은 문자열을 이어 ${c(joined)}이 됩니다`,
      `꺼내 더하면 ${c(sum)}입니다`,
    )
  })
})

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

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string[]>> | undefined
  const modelOutputs = () =>
    (modelRun ??= runAll(MODELS.map((x) => rep(src(Number(x.id[0])), ...x.pairs))).then((run) =>
      Object.fromEntries(MODELS.map((x, i) => [x.id, run[i]])),
    ))

  it('모든 <script>에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await runAll(
      NUMBERS.map((n) => rep(src(n), ['<script>\n', "<script>\n'use strict';\n"])),
    )
    expect(outputs).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('값 표 24행의 읽은 값이 Chromium 결과와 같다', async () => {
    const code = `for (const [html, property] of ${JSON.stringify(
      valueRows.map((row) => [row.html, row.property]),
    ).replaceAll('</', '<\\/')}) {
  document.body.innerHTML = html
  console.log(getComputedStyle(document.getElementById('x')).getPropertyValue(property))
}`
    const [values] = await runAll([doc(code)])
    expect(valueRows.map((row, i) => [row.label, values[i]])).toEqual(
      valueRows.map((row) => [row.label, row.value]),
    )
  }, 30_000)

  it('오답 모델 24개의 출력이 예상한 값이고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const run = await modelOutputs()
    expect(MODELS).toHaveLength(24)
    const outputs = Object.fromEntries(MODELS.map((x) => [x.id, run[x.id].join(' / ')]))
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈 선택지의 순서와 해설, 배제 문장이 모델의 출력과 맞는다', async () => {
    const run = await modelOutputs()
    const all = quizzes()
    expect(all.map((q) => q.example)).toEqual(NUMBERS)
    const ORDINALS = ['첫', '두', '세', '네', '다섯']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      const order = CHOICES[n - 1]
      const { choices, answer, explanation } = all[n - 1]
      expect(answer, `예제 ${n}`).toBe(order.indexOf('ok'))
      expect(choices, `예제 ${n}`).toEqual(
        order.map((id) => (id === 'ok' ? answerText(n) : run[id].join(' / '))),
      )
      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델과 같아야 한다.
      const told = [
        ...explanation.matchAll(/(첫|두|세|네|다섯) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
      ].map((x) => [ORDINALS.indexOf(x[1]), x[2]])
      expect(told, `예제 ${n}`).toEqual(
        order.flatMap((id, i) => (id === 'ok' ? [] : [[i, models.find((x) => x.id === id)!.why]])),
      )

      // 모델마다 실제와 갈리는 첫 줄을 든다.
      const cited = sectionOf(n).match(/^- .* 모델은 출력 .*배제됩니다\.$/gm)
      expect(cited, `예제 ${n}`).toEqual(
        models.map((x) => {
          const actual = expectedOf(n)
          const output = run[x.id]
          let line = 0
          while (line < output.length && output[line] === actual[line]) line += 1
          return `- ${x.name} 모델은 출력 ${line + 1}번째 줄이 \`${output[line]}\`이므로 배제됩니다.`
        }),
      )
    }
  }, 30_000)

  it('확인용 코드의 결과가 부록과 같고, 본문 문장이 그 결과와 맞는다', async () => {
    const run = await runAll(
      CONFIRM_NAMES.map((name) => doc(`${HELPERS}console.log((()=>{${CONFIRM[name][0]}})())`)),
    )
    const out = Object.fromEntries(
      CONFIRM_NAMES.map((name, i) => [name, run[i].join('\n')]),
    ) as Record<ConfirmName, string>
    expect(out).toEqual(Object.fromEntries(CONFIRM_NAMES.map((name) => [name, CONFIRM[name][1]])))

    const [black, red] = out.cls.split(' → ')
    expect(out.sheet).toBe(out.cls)
    const [tookWidth, ...tookColor] = out.take.split(' ')
    const [styleWidth, readWidth] = out.trans.split(' ')
    const kinds = out.kinds.split(' ; ').map((x) => x.split(' '))
    const named = (width: string) => {
      const names = kinds.filter((x) => x[1] === width).map((x) => c(x[0]))
      return names.join(', ')
    }
    const displayed = (display: string) =>
      kinds.filter((x) => x[1] === '100px' && x[2] === display).map((x) => c(x[0]))
    const spanSpace = out.spanSpace.split(' ; ').map((x) => x.split(' '))
    expect(spanSpace.map((x) => x[0])).toEqual(['margin-left', 'padding-left'])
    const [, inSpan, inDiv] = spanSpace[0]
    expect(spanSpace[1].slice(1)).toEqual([inSpan, inDiv])
    const fixed = Object.fromEntries(out.noneFixed.split(' ; ').map((x) => x.split(' ⇒ ')))
    const [display, parentDisplay] = out.parentDisplay.split(' ')
    const [detachedWidth, emptyWidth, againWidth] = out.move.split(' → ')
    expect(againWidth).toBe(detachedWidth)
    const [connected, emptyColor, emptyLength, ...parsed] = out.parser.split(' ')
    const colors = Object.fromEntries(out.colors.split(' ; ').map((x) => x.split(' ⇒ ')))
    expect([colors['#ff0000'], colors['rgb(255 0 0)'], colors['hsl(0 100% 50%)']]).toEqual([
      colors.red,
      colors.red,
      colors.red,
    ])
    const numbers = Object.fromEntries(out.parse.split(' ; ').map((x) => x.split(' ⇒ ')))
    const writes = new Set(out.writes.split(' '))
    expect([...writes]).toEqual(['NoModificationAllowedError'])
    const [error] = writes
    const [noError, colour, setColour] = out.unknown.split(' ')
    expect([noError, setColour]).toEqual(['undefined', error])
    const [afterClass, afterStyle] = out.strong.split(' → ')
    const [importantStyle, ...importantRead] = out.important.split(' ')
    const [pseudoRed, pseudoKept, pseudoGreen] = out.pseudoCls.split(' → ')
    expect(pseudoKept).toBe(pseudoRed)
    const [afterContent, ...afterColor] = out.afterColor.split(' ')
    const pseudoArg = Object.fromEntries(out.pseudoArg.split(' ; ').map((x) => x.split(' ⇒ ')))
    expect(pseudoArg['::nope']).toBe(',false')
    expect(pseudoArg.before).toBe(pseudoArg['::before'])
    const [plainBefore, blueBefore] = out.inheritB.split(' → ')
    const colons = Object.fromEntries(out.colons.split(' ; ').map((x) => x.split(' ⇒ ')))
    expect(colons[':marker']).toBe('')
    expect(out.type).toBe('[object CSSStyleDeclaration]')
    expect(concept.simplifications.join(' ')).toContain('확인한 이름은 CSSStyleDeclaration')

    has(
      `${c('color')}가 ${c(black)}에서 ${c(red)}으로 바뀌었습니다. 비어 있던`,
      `먼저 받아 둔 객체의 ${c('color')}가 ${c(black)}에서 ${c(red)}으로 바뀌었습니다.\n`,
      `${styleWidth.replace('200px', '100px')}에서 ${styleWidth}로 바꾼 바로 다음에 다시 읽으면 ${c(readWidth)}였습니다`,
      `${c('width')}와 ${c('color')}는 ${c(tookWidth)}, ${c(tookColor.join(' '))} 그대로였습니다`,
      `${c('===')}로 비교하면 ${c(out.same)}였습니다`,
      `${named('25%')}은 ${c('display: none')}이 아닌데도 ${c('25%')}였습니다`,
      // 이미지를 보여 주지 못하고 alt 글만 그리는 img는 대체 요소가 아니라서 조건을 함께 적는다.
      `${named('100px').replace(c('img'), `${c('src')}로 이미지를 불러온 ${c('img')}`)}은 ${c('100px')}였습니다`,
      `${displayed('inline').join('와 이미지를 불러온 ')}는 ${c('display')}가 ${c('inline')}이어도 대체 요소이고, ${displayed('inline-block').join('과 ')}은 브라우저 기본 스타일에서 ${c('display')}가 ${c('inline-block')}이라`,
      `${c('visibility: hidden')}을 준 상자는 ${c(out.hiddenVis)}였습니다`,
      `${c('width: 100px')}가 ${c(fixed['100px'])}로, ${c('width: 10em')}이 ${c(fixed['10em'])}로 읽혔습니다`,
      `Chromium에서 ${c(out.parentNone)}였습니다`,
      `${c('display')}를 읽으면 ${c(display)}이었고, 부모의 ${c('display')}는 ${c(parentDisplay)}이었습니다`,
      `${c('span')}에서 ${c(inSpan)}를 돌려주었습니다. 같은 선언의 ${c('div')}는 ${c(inDiv)}였습니다`,
      `${c('p')}는 ${c(detachedWidth)}였고, 문서에서 빼면 같은 객체에서 ${c(emptyWidth)}, 다시 부모에 넣으면 ${c(againWidth)}였습니다`,
      `${c('isConnected')}가 ${c(connected)}였지만 ${c('color')}가 ${c(emptyColor)}, ${c('length')}가 ${c(emptyLength)}이었습니다`,
      `같은 객체에서 ${c(parsed.join(' '))}이 읽혔습니다`,
      `${c('#ff0000')}, ${c('rgb(255 0 0)')}, ${c('hsl(0 100% 50%)')}도 ${c(colors.red)}으로 읽혔고, ${c('rgb(255 0 0 / 50%)')}는 ${c(colors['rgb(255 0 0 / 50%)'])}였습니다`,
      `${c('oklch(0.5 0.1 100)')}은 ${c(colors['oklch(0.5 0.1 100)'])} 그대로 읽혔습니다`,
      `${c("'100px'")}가 ${c(numbers['"100px"'])}, ${c("'25%'")}가 ${c(numbers['"25%"'])}, ${c("'auto'")}와 ${c("''")}는 ${c(numbers['"auto"'])}이었습니다`,
      `대입이 모두 ${c(error)}였습니다`,
      `보통 프로퍼티 ${c('colour')}가 생겼고, 다시 읽으면 ${c(colour)}였습니다. ${c("c.setProperty('colour', 'blue')")}는 ${c(setColour)}였습니다`,
      `${c('on')} 클래스를 더해도 ${c('color')}는 ${c(afterClass)}이었고`,
      `${c("'blue'")}를 대입하자 ${c(afterStyle)}가 되었습니다`,
      `${c('style.color')}가 ${c(importantStyle)}인데도 읽은 값은 ${c(importantRead.join(' '))}이었습니다`,
      `${c('content')}는 ${c(afterContent)}, ${c('color')}는 ${c(afterColor.join(' '))}이었습니다`,
      `${c('::before')}의 색은 ${c(pseudoRed)} 그대로였고`,
      `${c("'blue'")}를 대입하자 ${c(plainBefore)}에서 ${c(blueBefore)}로 바뀌었습니다`,
      `${c('q')} 요소의 ${c('::before')}는 규칙을 적지 않아도 ${c(out.quote)}였습니다`,
      `${c("'::marker'")}로는 ${c(colons['::marker'])}, ${c("':marker'")}로는 빈 문자열이 읽혔습니다`,
      `${c("'::nope'")}처럼 콜론으로 시작하지만 브라우저가 가상 요소로 읽지 못하는 값을 주면 빈 문자열이 읽힙니다`,
      `${c('div')} 안의 ${c('p')}는 ${c(display)}이었습니다`,
      `클래스를 더하자 ${c(pseudoGreen)}이 되었습니다`,
    )
  }, 30_000)
})
