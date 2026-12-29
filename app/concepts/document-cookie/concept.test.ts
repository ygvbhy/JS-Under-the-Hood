import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import type { Browser, BrowserContext, Page } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  launchBrowser,
  ORIGIN,
  runBrowserExample,
} from '../../../tests/helpers/run-browser-example'
import { concept as localStorageConcept } from '../local-storage/meta'
import { concept } from './meta'
import { assignRows, resultRows } from './tables'

// 쿠키는 호스트 API라 오답 모델, 대입 표, 확인용 코드를 Chromium에서 실제로 실행한다.
// order는 표준의 권고와 다른 Chromium 실측이므로 실패하면 구현이 바뀐 것인지 먼저 본다.

const dir = import.meta.dirname
const read = (...path: string[]) => readFileSync(join(dir, ...path), 'utf8')
const mdx = read('content.mdx')
const exampleOf = (n: number) => concept.examples[n - 1]
const pageSrc = (n: number) => read('examples', exampleOf(n).file)
const out = (n: number) => exampleOf(n).expectedOutput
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

// document.cookie를 대신하는 대역. 계획 부록의 코드와 같다. 옵션이 없으면 실제 규칙이다.
const JAR = String.raw`(o)=>{
  let jar=[];
  const trim=(s)=>s.replace(/^[ \t]+|[ \t]+$/g,'');
  const set=(text)=>{
    const parts=o.wholeValue?[text]:text.split(';');
    const av=o.wholeValue?[]:parts.slice(1);
    const eq=parts[0].indexOf('=');
    const name=eq<0?'':trim(parts[0].slice(0,eq));
    let value=trim(eq<0?parts[0]:parts[0].slice(eq+1));
    if(o.encode)value=encodeURIComponent(value);
    if(name===''&&value===''){if(o.emptyClears)jar=[];return}
    const attr={};
    for(const a of av){const i=a.indexOf('=');attr[trim(i<0?a:a.slice(0,i)).toLowerCase()]=i<0?'':trim(a.slice(i+1))}
    const domain=attr.domain??'';
    if(domain!==''&&domain!=='example.test')return;
    if('httponly' in attr&&!o.allowHttpOnly)return;
    if('secure' in attr&&!o.allowSecure)return;
    const path=attr.path?.startsWith('/')?attr.path:'/';
    const c={name,value,domain,path,av:av.join(';')};
    const same=(x)=>x.name===name&&(o.nameOnly||(x.domain===domain&&x.path===path));
    const gone=('max-age' in attr&&Number(attr['max-age'])<=0&&!o.ignoreMaxAge)||(o.emptyValueDeletes&&value==='');
    if(o.replaceAll){jar=[c];return}
    if(gone){
      if(o.deleteAllNames)jar=jar.filter((x)=>x.name!==name);
      else if(o.deleteFirst){const i=jar.findIndex((x)=>x.name===name);if(i>=0)jar.splice(i,1)}
      else if(o.deleteLast){const i=jar.findLastIndex((x)=>x.name===name);if(i>=0)jar.splice(i,1)}
      else jar=jar.filter((x)=>!same(x));
      return;
    }
    const i=o.appendAlways?-1:jar.findIndex(same);
    if(i<0)jar.push(c);else if(!o.keepFirst)jar[i]=c;
  };
  Object.defineProperty(document,'cookie',{
    get:()=>jar.filter((c)=>c.path==='/'||o.allowPath).map((c)=>(c.name===''?'':c.name+'=')+(o.decode?decodeURIComponent(c.value):c.value)+(o.showAttributes?(c.av&&';'+c.av):'')).join('; '),
    set:(v)=>{const s=String(v);if(o.manyPairs)s.split(';').forEach(set);else if(o.lastPair)set(s.split(';').at(-1));else set(s)},
  });
}`
const withJar = (n: number, options: string[]) => {
  const o = JSON.stringify(Object.fromEntries(options.map((key) => [key, true])))
  return rep(pageSrc(n), '<script>\n', `<script>\n(${JAR})(${o});\n`)
}

// name은 "결과와 이유"의 모델 이름, why는 퀴즈 해설의 "~ 생각할 때" 앞 구절,
// line은 배제 문장이 드는 출력 줄, output은 " / "로 이은 출력.
type Model = {
  id: string
  options: string[]
  name: string
  why: string
  line: number
  output: string
  tail?: string
}

// "결과와 이유"에 나오는 순서다. why가 빈 모델은 퀴즈에 넣지 않는다.
const MODELS: Model[] = [
  {
    id: '1A',
    options: ['replaceAll'],
    name: '대입은 저장된 쿠키 전체를 바꾼다는',
    why: '대입이 저장된 쿠키 전체를 바꾼다고',
    line: 2,
    output: 'lang=ko / theme=dark / theme=light',
  },
  {
    id: '1B',
    options: ['appendAlways'],
    name: '대입은 늘 뒤에 이어 붙인다는',
    why: '대입이 늘 뒤에 이어 붙인다고',
    line: 3,
    output: 'lang=ko / lang=ko; theme=dark / lang=ko; theme=dark; theme=light',
  },
  {
    id: '1C',
    options: ['keepFirst'],
    name: '같은 이름이 있으면 새 값은 무시된다는',
    why: '같은 이름이 있으면 새 값이 무시된다고',
    line: 3,
    output: 'lang=ko / lang=ko; theme=dark / lang=ko; theme=dark',
  },
  {
    id: '2A',
    options: ['manyPairs'],
    name: '세미콜론으로 나눈 쿠키가 모두 저장된다는',
    why: '세미콜론으로 나눈 쿠키가 모두 저장된다고',
    line: 1,
    output: 'lang=ko; theme=dark / lang=ko; theme=dark; size=big',
  },
  {
    id: '2B',
    options: ['wholeValue'],
    name: '세미콜론 뒤까지 모두 값이라는',
    why: '세미콜론 뒤까지 모두 값이라고',
    line: 2,
    output: 'lang=ko; theme=dark / lang=ko; theme=dark; theme=dark; size=big; theme=dark',
  },
  {
    id: '2C',
    options: ['lastPair'],
    name: '마지막 쌍만 저장된다는',
    why: '마지막 쌍만 저장된다고',
    line: 1,
    output: 'theme=dark / theme=dark; size=big',
  },
  {
    id: '3A',
    options: ['showAttributes'],
    name: '속성까지 읽힌다는',
    why: '속성까지 읽힌다고',
    line: 1,
    output: 'lang=ko; Max-Age=60; Path=/',
  },
  {
    id: '3B',
    options: ['allowPath', 'allowHttpOnly', 'allowSecure'],
    name: '속성은 읽는 데 영향을 주지 않는다는',
    why: '속성이 읽는 데 영향을 주지 않는다고',
    line: 1,
    output: 'lang=ko; cart=3; sid=abc; token=xyz',
  },
  {
    id: '3C',
    options: ['allowPath'],
    name: '`Path`가 문서의 경로에 맞지 않아도 읽힌다는',
    why: 'Path가 문서의 경로에 맞지 않아도 읽힌다고',
    line: 1,
    output: 'lang=ko; cart=3',
  },
  {
    id: '3D',
    options: ['allowHttpOnly'],
    name: '스크립트로 `HttpOnly` 쿠키를 만들고 읽을 수 있다는',
    why: '',
    line: 1,
    output: 'lang=ko; sid=abc',
  },
  {
    id: '3E',
    options: ['allowSecure'],
    name: '안전하지 않은 연결의 문서에서도 `Secure` 쿠키가 저장되고 읽힌다는',
    why: '',
    line: 1,
    output: 'lang=ko; token=xyz',
  },
  {
    id: '4A',
    options: ['emptyClears'],
    name: '빈 문자열을 대입하면 모두 지워진다는',
    why: '빈 문자열을 대입하면 모두 지워진다고',
    line: 1,
    output: '[] / [theme=] / []',
  },
  {
    id: '4B',
    options: ['emptyValueDeletes'],
    name: '값을 비우면 지워진다는',
    why: '값을 비우면 지워진다고',
    line: 2,
    output: '[lang=ko; theme=dark] / [lang=ko] / [lang=ko]',
  },
  {
    id: '4C',
    options: ['ignoreMaxAge'],
    name: '`Max-Age=0`은 수명 제한이 없다는 뜻이라는',
    why: 'Max-Age=0이 수명 제한이 없다는 뜻이라고',
    line: 3,
    output: '[lang=ko; theme=dark] / [lang=ko; theme=] / [lang=ko; theme=]',
  },
  {
    id: '5A',
    options: ['nameOnly'],
    name: '이름이 같으면 같은 쿠키라는',
    why: '이름이 같으면 같은 쿠키라고',
    line: 1,
    output: '[lang=en] / [] / [] / []',
    tail: ' 이것은 개정 초안과 Chromium의 규칙에 따른 배제이고, RFC 6265의 글자대로면 쿠키가 하나입니다.',
  },
  {
    id: '5B',
    options: ['deleteAllNames'],
    name: '지우는 대입은 이름이 같은 쿠키를 모두 지운다는',
    why: '지우는 대입이 이름이 같은 쿠키를 모두 지운다고',
    line: 2,
    output: '[lang=ko; lang=en] / [] / [] / []',
  },
  {
    id: '5C',
    options: ['deleteFirst'],
    name: '지우는 대입은 이름이 같은 것 중 먼저 만든 쿠키를 지운다는',
    why: '',
    line: 2,
    output: '[lang=ko; lang=en] / [lang=en] / [] / []',
  },
  {
    id: '5D',
    options: ['deleteLast'],
    name: '지우는 대입은 이름이 같은 것 중 나중에 만든 쿠키를 지운다는',
    why: '지우는 대입이 이름이 같은 것 중 나중에 만든 쿠키를 지운다고',
    line: 3,
    output: '[lang=ko; lang=en] / [lang=ko] / [] / []',
  },
  {
    id: '6A',
    options: ['wholeValue'],
    name: '값의 세미콜론도 저장된다는',
    why: '값의 세미콜론도 저장된다고',
    line: 1,
    output: 'memo=a;b=c / memo=a%3Bb%3Dc / a;b=c null',
  },
  {
    id: '6B',
    options: ['encode'],
    name: '브라우저가 넣을 때 변환한다는',
    why: '브라우저가 넣을 때 변환한다고',
    line: 2,
    output: 'memo=a / memo=a%253Bb%253Dc / a%3Bb%3Dc null',
  },
  {
    id: '6C',
    options: ['decode'],
    name: '브라우저가 읽을 때 되돌린다는',
    why: '브라우저가 읽을 때 되돌린다고',
    line: 2,
    output: 'memo=a / memo=a;b=c / a;b=c null',
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서. 'ok'는 정답이다.
const CHOICES = [
  ['1A', 'ok', '1B', '1C'],
  ['2A', '2C', 'ok', '2B'],
  ['3A', '3B', '3C', 'ok'],
  ['4A', '4B', '4C', 'ok'],
  ['ok', '5A', '5B', '5D'],
  ['6A', 'ok', '6B', '6C'],
]

// 한 문서에서 끝나는 확인용 코드(async 함수 본문). 계획 부록의 코드와 같다.
const CONFIRM_CODE = {
  accessor:
    "const d=Object.getOwnPropertyDescriptor(Document.prototype,'cookie');return [typeof d.get,typeof d.set,Object.hasOwn(document,'cookie')].join(' ')",
  snapshot:
    "document.cookie='a=1';const before=document.cookie;document.cookie='b=2';return before+' / '+document.cookie",
  order: "document.cookie='a=1';document.cookie='b=2';document.cookie='a=9';return document.cookie",
  upper: "document.cookie='a=1';document.cookie='A=2; MAX-AGE=60';return document.cookie",
  noEqual: "document.cookie='a=1';document.cookie='a; Max-Age=0';return document.cookie",
  expires:
    "document.cookie='a=1';document.cookie='a=; Expires=Thu, 01 Jan 1970 00:00:00 GMT';return '['+document.cookie+']'",
  both: "document.cookie='a=1; Max-Age=60; Expires=Thu, 01 Jan 1970 00:00:00 GMT';return document.cookie",
  badMaxAge: "document.cookie='a=1; Max-Age=0.5';await wait(800);return document.cookie",
  append:
    "document.cookie='a=1; Domain=example.test';document.cookie+='; b=2';return document.cookie",
  appendLife:
    "document.cookie='a=1; Max-Age=1';document.cookie+='; b=2';await wait(1300);return document.cookie",
  blank:
    "document.cookie='a=1';const f=document.createElement('iframe');document.body.append(f);return f.contentDocument.URL+' '+f.contentDocument.cookie",
  lapse:
    "document.cookie='a=1; Max-Age=1';const now=document.cookie;await wait(1300);return now+' / ['+document.cookie+']'",
  split:
    "document.cookie='t=x=y';return JSON.stringify(Object.fromEntries(document.cookie.split('; ').map((c)=>c.split('='))))",
  includes: "document.cookie='grid=1';return document.cookie.includes('id=')",
  badDecode:
    "document.cookie='p=100%';try{return decodeURIComponent(document.cookie.slice(2))}catch(e){return e.name}",
  tooLong:
    "document.cookie='a='+'x'.repeat(4095);const ok=document.cookie.length;document.cookie='b='+'x'.repeat(4096);return ok+' '+document.cookie.length",
  sameValue:
    "document.cookie='a=1';document.cookie='b=2';document.cookie='a=1';return document.cookie",
  httpOnlyIgnored: "document.cookie='a=1';document.cookie='a=2; HttpOnly';return document.cookie",
  secureIgnored: "document.cookie='a=1';document.cookie='a=2; Secure';return document.cookie",
  parser:
    "document.cookie='a=1';const d=new DOMParser().parseFromString('<p>','text/html');const r='['+d.cookie+']';d.cookie='b=2';return d.URL+' '+r+' '+document.cookie",
  domainAdded:
    "document.cookie='a=1';document.cookie='a=; Max-Age=0; Domain=example.test';return document.cookie",
}

// 문서를 옮겨 다니는 확인용 코드. go는 이동, js는 그 문서에서 식을 실행한다(결과 0은 적지 않는다).
type Step = ['go' | 'js', string]
const go = (url: string): Step => ['go', url]
const js = (expression: string): Step => ['js', expression]
const HTTP = `${ORIGIN}/`
const HTTPS = 'https://example.test/'
const LOCALHOST = 'http://localhost/'
const WALKS = {
  pathFrame: [
    go(HTTP),
    js(
      "new Promise((r)=>{document.cookie='a=1; Path=/shop';const f=document.createElement('iframe');f.src='/shop';f.onload=()=>r('['+document.cookie+'] '+f.contentDocument.cookie);document.body.append(f)})",
    ),
  ],
  server: [
    go(`${HTTP}login`),
    js('document.cookie'),
    js(
      "(document.cookie='sid=x',document.cookie='sid=; Max-Age=0',fetch('/echo').then((r)=>r.text()))",
    ),
  ],
  pathMatch: [
    go(HTTP),
    js("(document.cookie='a=1; Path=/shop','['+document.cookie+']')"),
    go(`${HTTP}shop`),
    js('document.cookie'),
    go(`${HTTP}shop/cart`),
    js('document.cookie'),
    go(`${HTTP}shopping`),
    js("'['+document.cookie+']'"),
  ],
  defaultPath: [
    go(`${HTTP}shop/cart`),
    js("(document.cookie='a=1',document.cookie)"),
    go(HTTP),
    js("'['+document.cookie+']'"),
    js("(document.cookie='a=; Max-Age=0',0)"),
    go(`${HTTP}shop/list`),
    js('document.cookie'),
    go(HTTP),
    js("(document.cookie='a=; Max-Age=0; Path=/shop',0)"),
    go(`${HTTP}shop/list`),
    js("'['+document.cookie+']'"),
  ],
  port: [
    go(HTTP),
    js("(document.cookie='a=1',localStorage.setItem('a','1'),document.cookie)"),
    go('http://example.test:8080/'),
    js("document.cookie+' '+localStorage.getItem('a')"),
  ],
  subdomain: [
    go(HTTP),
    js("(document.cookie='a=1; Domain=example.test',document.cookie='b=2',document.cookie)"),
    go('http://www.example.test/'),
    js('document.cookie'),
  ],
  secureHttps: [
    go(HTTPS),
    js("(document.cookie='a=1; Secure',document.cookie)"),
    go(HTTP),
    js("(document.cookie='a=; Max-Age=0','['+document.cookie+']')"),
    go(HTTPS),
    js('document.cookie'),
  ],
  localhost: [
    go(LOCALHOST),
    js("(document.cookie='a=1; Secure',document.cookie)"),
    js(
      "(document.cookie='a=; Max-Age=0; Secure',document.cookie='b=1; Domain=localhost',document.cookie='b=2',document.cookie)",
    ),
  ],
  sandbox: [
    go(HTTP),
    js(
      "new Promise((r)=>{addEventListener('message',(e)=>r(e.data));const f=document.createElement('iframe');f.sandbox='allow-scripts';f.src='/report';document.body.append(f)})",
    ),
  ],
  // FILE은 임시 폴더의 빈 HTML 파일 주소로 바꾼다.
  file: [go('FILE'), js("(document.cookie='a=1','['+document.cookie+']')")],
}
const REPORT =
  "<!doctype html><script>const o=[];try{document.cookie;o.push('읽힘')}catch(e){o.push(e.name)}try{document.cookie='a=1';o.push('넣음')}catch(e){o.push(e.name)}parent.postMessage(o.join(' '),'*')</script>"

// 이름: [부록의 결과, 그 결과를 적은 본문 문장]
type ConfirmName = keyof typeof CONFIRM_CODE | keyof typeof WALKS
const CONFIRM: Record<ConfirmName, [string, ...string[]]> = {
  accessor: [
    'function function false',
    '`Document.prototype`의 `cookie`에는 `get`과 `set` 함수가 있었고, `document` 객체에는 `cookie`라는 자기 프로퍼티가 없었습니다.',
  ],
  snapshot: ['a=1 / a=1; b=2', '`before`는 `a=1`이었고, 다시 읽은 값은 `a=1; b=2`였습니다.'],
  order: ['b=2; a=9', 'Chromium에서는 `b=2; a=9`였고'],
  upper: ['a=1; A=2', '`A=2; MAX-AGE=60`을 대입하면 `a=1; A=2`가 읽혔습니다.'],
  noEqual: ['a=1', '`a; Max-Age=0`을 대입해도 `a=1`이 남았습니다.'],
  expires: ['[]', '`a=; Expires=Thu, 01 Jan 1970 00:00:00 GMT`를 대입하면 `a=1`이 지워졌습니다.'],
  both: ['a=1', '`a=1; Max-Age=60`에 지난 `Expires`를 함께 붙여도 `a=1`이 읽혔습니다.'],
  badMaxAge: ['a=1', '`a=1; Max-Age=0.5`를 대입하고 0.8초 뒤에 읽어도 `a=1`이 남아 있었습니다.'],
  append: [
    'a=1; a=1',
    '`a=1; Domain=example.test`에 같은 코드를 실행하자 `a=1; a=1`이 읽혔습니다.',
  ],
  appendLife: [
    'a=1',
    "`a=1; Max-Age=1`에 `+= '; b=2'`를 실행하자 1.3초 뒤에도 `a=1`이 남아 있었습니다.",
  ],
  blank: [
    'about:blank a=1',
    '바깥 문서에 `a=1`을 넣고 그 안에 만든 `src` 없는 iframe의 문서에서 읽으면 `a=1`이었습니다.',
  ],
  lapse: ['a=1 / []', '`a=1; Max-Age=1`은 대입한 직후에는 읽혔고, 1.3초 뒤에는 읽히지 않았습니다.'],
  split: ['{"t":"x"}', "`t=x=y`를 `split('=')`로 나눠 둘째 항목을 값으로 쓰면 `x`만 남았고"],
  includes: ['true', "`grid=1`만 있는데도 `document.cookie.includes('id=')`는 `true`였습니다."],
  badDecode: ['URIError', '`p=100%`의 값을 `decodeURIComponent`에 넘기면 `URIError`였습니다.'],
  tooLong: [
    '4097 4097',
    '값이 4095바이트인 쿠키는 저장됐고, 값이 4096바이트인 `b` 쿠키는 저장되지 않았습니다.',
  ],
  sameValue: ['a=1; b=2', '`a=1; b=2`로 순서가 그대로였습니다.'],
  httpOnlyIgnored: ['a=1', '`a=2; HttpOnly`를 대입하면 `a=1`이 남았습니다.'],
  secureIgnored: ['a=1', '`a=2; Secure`를 대입하면 `a=1`이 읽혔습니다.'],
  domainAdded: ['a=1', '`a=; Max-Age=0; Domain=example.test`를 대입해도 `a=1`이 남았습니다.'],
  parser: [
    'http://example.test/ [] a=1',
    '`DOMParser`로 만든 문서는 앞의 경우입니다. 확인용 코드에서 `http://example.test/`에 `a=1`이 있을 때 `DOMParser`로 만든 문서에서 읽으면 빈 문자열이었고, 그 문서에 `b=2`를 대입해도 원래 문서의 쿠키는 `a=1` 그대로였습니다.',
  ],
  pathFrame: [
    '[] a=1',
    '다만 `Path`는 쿠키를 숨기는 수단이 아닙니다. 확인용 코드에서 `http://example.test/` 문서가 `/shop` 문서를 iframe으로 열고 그 문서의 `document.cookie`를 읽으면 `a=1`이 읽혔습니다.',
  ],
  server: [
    'theme=dark / sid=s1; theme=dark',
    '스크립트에는 `theme=dark`만 읽혔습니다.',
    '서버가 받은 쿠키는 `sid=s1; theme=dark`였습니다.',
  ],
  pathMatch: [
    '[] / a=1 / a=1 / []',
    '그 문서에서는 읽히지 않았고, `/shop`과 `/shop/cart` 문서에서는 `a=1`이 읽혔습니다. `/shopping` 문서에서는 읽히지 않았습니다.',
  ],
  defaultPath: [
    'a=1 / [] / a=1 / []',
    '경로가 `/shop`이 되어 `/` 문서에서는 읽히지 않았습니다. `/` 문서에서 `a=; Max-Age=0`을 대입해도 남아 있었고, `Path=/shop`을 붙여 대입하자 지워졌습니다.',
  ],
  port: [
    'a=1 / a=1 null',
    '`http://example.test:8080/`에서도 읽혔습니다.',
    '값은 포트가 다른 문서에서 `null`이었습니다.',
  ],
  subdomain: ['a=1; b=2 / a=1', '`www.example.test` 문서에서는 `a=1`만 읽혔습니다.'],
  secureHttps: [
    'a=1 / [] / a=1',
    '`a=; Max-Age=0`을 대입한 뒤에도 `https` 문서에서 `a=1`로 읽혔습니다.',
  ],
  localhost: [
    'a=1 / b=2',
    '확인용 코드의 `a=1; Secure`가 저장되고 읽혔습니다.',
    '`b` 쿠키는 하나였고 `b=2`만 읽혔습니다.',
  ],
  sandbox: ['SecurityError SecurityError', '읽기와 대입 모두 이름이 `SecurityError`인'],
  file: ['[]', '`file:`로 연 문서에 `a=1`을 대입하고 읽으면 빈 문자열이었습니다.'],
}

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'document-cookie',
      449,
      'browser',
    ])
  })

  it('goals에 백틱이 없고 summary는 160자 이하다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 4개이고 본문이 그 4개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'local-storage',
      'property-attributes',
      'global-object',
      'dom-exception',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 9개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(9)
    expect(concept.simplifications).toContain(`${items.join(', ')}은 다루지 않습니다.`)
  })

  it('표준과 다른 Chromium 결과를 적은 simplifications 항목에 순서와 about:blank가 있다', () => {
    const item = concept.simplifications.find((x) => x.startsWith('Chromium 결과가 표준과 다른'))
    expect(item).toContain('순서')
    expect(item).toContain('about:blank')
  })

  it('local-storage 페이지가 이 페이지를 가리킨다', () => {
    expect(localStorageConcept.related).toContain(concept.slug)
    expect(localStorageConcept.simplifications).toContain(
      '쿠키는 document.cookie 개념에서 다룹니다.',
    )
    expect(linksOf(read('..', 'local-storage', 'content.mdx'))).toContain(concept.slug)
  })
})

describe('표와 본문', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('표 둘의 열 머리와 칸 순서', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => ({
      heads: [...table.matchAll(/<th\b[^>]*>\s*\{'([^']+)'\}\s*<\/th>/g)].map((x) => x[1]),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(\w+)/g)].map((x) => x[1]),
    }))
    expect(shape).toEqual([
      {
        heads: ['대입한 문자열', '읽은 값', '이유'],
        rows: 'assignRows',
        cells: ['assign', 'read', 'why'],
      },
      { heads: ['예제', '결과'], rows: 'resultRows', cells: ['example', 'output'] },
    ])
  })

  it('동작 원리의 절 7개, 퀴즈 6개, 흔한 오해 4개', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      '대입은 쿠키 하나를 저장하고, 읽기는 맞는 쿠키를 모아 준다',
      '첫 세미콜론 뒤는 모두 속성이다',
      '저장되지 않는 쿠키와 저장됐지만 읽히지 않는 쿠키',
      '지우려면 이름, 도메인, 경로를 맞춰 Max-Age=0을 대입한다',
      '값은 변환해서 넣고, 이름으로 찾아 되돌린다',
      '쿠키를 쓸 수 없는 문서와 함께 쓰는 문서',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes()).toHaveLength(6)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      'document.cookie에 대입하면 전체가 바뀐다',
      '세미콜론으로 이어 여러 쿠키를 한 번에 저장한다',
      '빈 값을 대입하면 쿠키가 지워진다',
      'document.cookie에 보이지 않으면 쿠키가 없다',
    ])
  })

  it('표준 인용은 원문 한 문장이다', () => {
    expect(mdx.split('\n').filter((line) => line.startsWith('> '))).toEqual([
      `> \`Otherwise, the user agent must act as it would when receiving a set-cookie-string for the document's URL via a "non-HTTP" API, consisting of the new value encoded as UTF-8.\``,
    ])
  })

  it.each([/테스트/, /경로가 다르면/, /절대/, /\d\.\d+절|§/, /http 문서에서는 `?Secure/])(
    '금지 표현 %s',
    (p) => {
      expect(mdx).not.toMatch(p)
    },
  )

  it('도입부와 "동작 원리"의 예제 값이 expectedOutput과 같다', () => {
    const [first, both] = out(1)
    has(
      `\`document.cookie\`에 ${c(first)}를 대입하고 이어서 ${c(both.split('; ')[1])}를 대입하면, 읽은 값은 ${c(both)}입니다`,
      `예제 5처럼 ${c(out(5)[0].slice(1, -1))}이 읽히는 상태`,
    )
    const [, , got] = out(6)
    const [value, none] = got.split(' ')
    expect(sectionOf(6)).toContain(`값을 되돌려 ${c(value)}를 주고`)
    expect(sectionOf(6)).toContain(`항목이 없어 ${c(none)}입니다`)
  })

  // 예제 5의 Domain이 무시된다는 문장은 "다른 주소" 테스트가 본다.
  it('실행 결과에 직접 묶이지 않는 규칙 문장', () => {
    has(
      '이 대입은 읽히는 문자열을 통째로 바꾸는 것이 아니라 쿠키 하나를 저장하거나 지우라는 요청입니다.',
      '이름, 도메인, 경로가 같은 쿠키를 대입하면 있던 쿠키를 새것이 대신합니다(예제 1).',
      '쿠키 이름은 대소문자를 구분합니다.',
      '쿠키 표준은 경로가 긴 쿠키부터, 경로의 길이가 같으면 먼저 만든 쿠키부터 놓도록 권하고, 같은 쿠키를 다시 대입하면 처음 만든 시각을 이어받게 합니다.',
      '첫 `;` 뒤는 모두 속성으로 읽히므로, 맨 앞의 `이름=값`만 다시 대입됩니다(예제 2). 읽은 문자열에는 속성이 없으므로, 이때 대입되는 쿠키에도 `Max-Age`, `Path`, `Domain`이 없습니다. 그래서 맨 앞 쿠키에 정해 둔 수명이 없어지거나, 같은 이름의 쿠키가 하나 더 생길 수 있습니다.',
      '이름 없는 쿠키를 저장하는 `a` 행과 `Secure`를 붙인 대입을 무시하는 행은 개정 초안의 규칙입니다. RFC 6265는 `=`이 없는 대입을 무시하고, `Secure` 쿠키는 저장하되 안전하지 않은 연결에서는 읽히지 않게 합니다.',
      '문서의 경로가 쿠키의 경로와 같거나 그 아래일 때만 읽힙니다. 문서의 경로에 맞지 않는 쿠키는 저장되어 있어도 읽히지 않습니다(예제 3).',
      '`Path`를 적지 않거나 `/`로 시작하지 않는 값을 적으면 기본 경로(default path)가 쓰입니다. 기본 경로는 문서의 경로에서 마지막 `/` 앞까지이고, 그 앞에 남는 것이 없으면 `/`입니다.',
      '안전하지 않은 연결의 문서에서 `Secure`를 붙여 대입하면 개정 초안과 Chromium은 그 대입을 무시합니다. RFC 6265는 저장하되 읽을 때 뺍니다.',
      '`Domain`을 적은 쿠키는 하위 도메인의 문서에서도 읽히고, 적지 않은 쿠키는 만든 호스트에서만 읽힙니다.',
      '개정 초안은 이름과 값의 길이를 합해 4096바이트를 넘으면 무시합니다.',
      '`0` 이하이면 만료 시각이 지난 것이 되어 쿠키가 지워집니다.',
      '`Max-Age`와 `Expires`를 함께 적으면 `Max-Age`가 이깁니다.',
      'HTML 표준은 두 가지 문서에서 읽으면 빈 문자열을 주고 대입은 무시하게 합니다. 브라우징 컨텍스트(문서를 보여 주는 탭이나 iframe)가 없는 문서와, 주소가 `http`나 `https`가 아닌 문서입니다.',
      '`com`처럼 여러 사람이 그 아래에 도메인을 등록하는 도메인을 공용 접미사(public suffix)라고 합니다. 하위 도메인이 맞더라도 공용 접미사를 적은 쿠키는 브라우저가 무시할 수 있습니다.',
      '쿠키 표준에서 공용 접미사를 적은 쿠키를 거절하는 브라우저는, 그 접미사가 문서의 호스트와 똑같으면 쿠키를 무시하는 대신 `Domain`을 적지 않은 것으로 다룹니다.',
      'RFC 6265는 쿠키 하나에 이름, 값, 속성의 길이를 합해 적어도 4096바이트까지 지원하도록 권하고, 어느 크기를 넘는 쿠키를 저장하지 않는 것도 허용합니다.',
      '이름이 빈 쿠키(개정 초안)는 값만 나옵니다.',
      '쿠키는 포트를 구분하지 않습니다.',
      [
        '- 빈 문자열은 저장할 이름도 값도 없어 아무것도 바꾸지 않습니다.',
        '- `theme=`은 값이 빈 `theme` 쿠키를 저장합니다.',
        '- `theme=; Max-Age=0`은 `theme` 쿠키를 지웁니다.',
      ].join('\n'),
    )
  })

  it('흔한 오해 4개의 제목과 본문', () => {
    const callouts = [
      ...mdx.matchAll(
        /<Callout type="misconception" title="([^"]+)">\n\n([\s\S]*?)\n\n<\/Callout>/g,
      ),
    ].map((x) => [x[1], x[2]])
    expect(callouts).toEqual([
      [
        'document.cookie에 대입하면 전체가 바뀐다',
        '한 번의 대입은 많아야 쿠키 하나를 저장하거나 지웁니다(예제 1).',
      ],
      [
        '세미콜론으로 이어 여러 쿠키를 한 번에 저장한다',
        '`; `로 이어진 것은 읽을 때 나오는 모양입니다. 대입에서는 첫 세미콜론 뒤가 속성입니다(예제 2).',
      ],
      [
        '빈 값을 대입하면 쿠키가 지워진다',
        '값이 빈 쿠키가 남습니다. 지우려면 `Max-Age=0`을 붙입니다(예제 4).',
      ],
      [
        'document.cookie에 보이지 않으면 쿠키가 없다',
        '문서의 경로에 맞지 않는 쿠키는 저장되어 있어도 읽히지 않습니다(예제 3). 서버가 만든 `HttpOnly` 쿠키도 저장되어 요청에 실리지만 스크립트에는 읽히지 않습니다.',
      ],
    ])
  })

  it('대입 표의 이유 18칸', () => {
    expect(assignRows.map((row) => [row.assign, row.why])).toEqual([
      ['a=1', '이름은 a, 값은 1이다'],
      ['a = 1', '이름과 값 앞뒤의 공백은 뗀다'],
      ['a=x y', '값 안의 공백은 남는다'],
      ['a=x=y', '첫 =에서만 나눈다'],
      ['a=사과', '영문이 아닌 글자도 저장된다'],
      ['a=%41', '퍼센트 표기를 풀지 않는다'],
      ['a=', '값이 빈 쿠키다'],
      ['a', '이름이 비고 값이 a인 쿠키다(개정 초안)'],
      ['', '저장할 이름도 값도 없어 무시된다'],
      ['a=1; b=2', 'b는 모르는 속성이라 무시된다'],
      ['a=1, b=2', '쉼표는 나누는 글자가 아니다'],
      ['a=1; Max-Age=60', '속성은 읽히지 않는다'],
      ['a=1; Max-Age=0', '만료된 쿠키라 남지 않는다'],
      ['a=1; Path=/shop', '저장되지만 이 문서의 경로에 맞지 않는다'],
      ['a=1; HttpOnly', '스크립트로는 만들 수 없어 무시된다'],
      ['a=1; Secure', '안전하지 않은 연결의 문서라 무시된다(개정 초안)'],
      ['a=1; Domain=other.test', '이 문서의 호스트에 맞지 않는 도메인이라 무시된다'],
      ['a=1; PATH=/shop', '속성 이름은 대소문자를 구분하지 않는다'],
    ])
  })

  // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
  const LINES: [number, string][][] = [
    [
      [9, 'console.log(document.cookie)'],
      [8, "'lang=ko'"],
      [11, 'console.log(document.cookie)'],
      [10, "'theme=dark'"],
      [13, 'console.log(document.cookie)'],
      [12, "'theme=light'"],
      [10, "'theme=dark'"],
    ],
    [
      [9, 'console.log(document.cookie)'],
      [8, "'lang=ko; theme=dark'"],
      [12, 'console.log(document.cookie)'],
      [10, "'theme=dark'"],
      [11, "+= '; size=big'"],
    ],
    [
      [12, 'console.log(document.cookie)'],
      [8, 'Max-Age=60; Path=/'],
      [9, 'cart=3; Path=/shop'],
      [10, 'HttpOnly'],
      [11, 'Secure'],
    ],
    [
      [12, 'show()'],
      [11, "document.cookie = ''"],
      [14, 'show()'],
      [13, "'theme='"],
      [16, 'show()'],
      [15, 'theme=; Max-Age=0'],
    ],
    [
      [11, 'show()'],
      [9, 'Domain=example.test'],
      [10, "'lang=en'"],
      [13, 'show()'],
      [12, "'lang=; Max-Age=0'"],
      [10, "'lang=en'"],
      [15, 'show()'],
      [14, "'lang=; Max-Age=0'"],
      [17, 'show()'],
      [16, 'Max-Age=0; Domain=example.test'],
      [9, 'Domain=example.test'],
    ],
    [
      [15, 'console.log(document.cookie)'],
      [14, "'memo=a;b=c'"],
      [17, 'console.log(document.cookie)'],
      [16, 'encodeURIComponent'],
      [18, "get('memo'), get('me')"],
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
    for (const n of NUMBERS) {
      const prose = sectionOf(n).split('\n- ')[0]
      const told = [...prose.matchAll(/출력 (\d+)번째 줄은/g)].map((x) => Number(x[1]))
      // 출력이 한 줄인 예제는 번호 없이 "한 줄"이라고 쓴다.
      if (out(n).length === 1) expect(prose).toMatch(/^\n?출력은 \d+행의 한 줄입니다\./)
      else expect(told, `예제 ${n}`).toEqual(out(n).map((_, i) => i + 1))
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
  const run = (source: string, settleMs = 300) =>
    limit(() => runBrowserExample(browser, { kind: 'html', source, resources: [], settleMs }))

  // 모든 http·https 요청에 응답하는 새 컨텍스트에서 페이지 하나를 연다.
  const withPage = <T>(
    bodyOf: (url: URL) => string,
    task: (page: Page, context: BrowserContext) => Promise<T>,
  ) =>
    limit(async () => {
      const context = await browser.newContext()
      try {
        await context.route('**/*', async (route) => {
          const url = new URL(route.request().url())
          if (url.pathname === '/echo') {
            const { cookie = '' } = await route.request().allHeaders()
            return route.fulfill({ contentType: 'text/plain', body: cookie })
          }
          return route.fulfill({
            contentType: 'text/html; charset=utf-8',
            headers:
              url.pathname === '/login'
                ? { 'set-cookie': 'sid=s1; HttpOnly; Path=/\ntheme=dark; Path=/' }
                : {},
            body: bodyOf(url),
          })
        })
        return await task(await context.newPage(), context)
      } finally {
        await context.close()
      }
    })

  const COLLECT = "window.__logs=[];console.log=(...a)=>window.__logs.push(a.map(String).join(' '))"
  const logs = async (page: Page) =>
    ((await page.evaluate('window.__logs')) as string[]).join(' / ')

  it('페이지 스크립트 맨 앞에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await Promise.all(
      NUMBERS.map((n) => run(rep(pageSrc(n), '<script>\n', "<script>\n'use strict';\n"))),
    )
    expect(outputs).toEqual(NUMBERS.map(out))
  }, 30_000)

  it('옵션 없는 대역은 예제의 출력과 대입 표의 값이 실제와 같다', async () => {
    const outputs = await Promise.all(NUMBERS.map((n) => run(withJar(n, []))))
    expect(outputs).toEqual(NUMBERS.map(out))

    const rows = await withPage(
      () => '<!doctype html>',
      async (page) => {
        await page.goto(HTTP)
        return page.evaluate(
          `${JSON.stringify(assignRows.map((row) => row.assign))}.map((v)=>((document)=>{(${JAR})({});document.cookie=v;return document.cookie})({}))`,
        )
      },
    )
    expect(rows).toEqual(assignRows.map((row) => row.read))
  }, 30_000)

  it('대입 표 18행이 쿠키가 없는 문서에서 한 번 대입하고 읽은 값과 같다', async () => {
    expect(assignRows).toHaveLength(18)
    const rows = await withPage(
      () => '<!doctype html>',
      async (page, context) => {
        await page.goto(HTTP)
        const got: unknown[] = []
        for (const { assign } of assignRows) {
          await context.clearCookies()
          got.push(
            await page.evaluate(`(document.cookie=${JSON.stringify(assign)},document.cookie)`),
          )
        }
        return got
      },
    )
    expect(rows).toEqual(assignRows.map((row) => row.read))
  }, 30_000)

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string>> | undefined
  const modelOutputs = () =>
    (modelRun ??= Promise.all(
      MODELS.map(async (x) => {
        const lines = await run(withJar(Number(x.id[0]), x.options))
        return [x.id, lines.join(' / ')]
      }),
    ).then(Object.fromEntries))

  it('오답 모델 21개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(21)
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
    const ORDINALS = ['첫', '두', '세', '네']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      const order = CHOICES[n - 1]
      const { choices, answer, explanation } = all[n - 1]
      expect(answer, `예제 ${n}`).toBe(order.indexOf('ok'))
      expect(choices, `예제 ${n}`).toEqual(
        order.map((id) => (id === 'ok' ? answerText(n) : outputs[id])),
      )
      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델과 같아야 한다.
      const told = [
        ...explanation.matchAll(/(첫|두|세|네) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
      ].map((x) => [ORDINALS.indexOf(x[1]), x[2]])
      expect(told, `예제 ${n}`).toEqual(
        order.flatMap((id, i) => (id === 'ok' ? [] : [[i, models.find((x) => x.id === id)!.why]])),
      )

      const sentences = models.map((x) => {
        const value = outputs[x.id].split(' / ')[x.line - 1]
        expect(value, `${x.id} ${x.line}번째 줄`).not.toBe(out(n)[x.line - 1])
        return `- ${x.name} 모델은 출력 ${x.line}번째 줄이 ${c(value)}이므로 배제됩니다.${x.tail ?? ''}`
      })
      expect(
        sectionOf(n)
          .split('\n')
          .filter((line) => line.startsWith('- ')),
        `예제 ${n}`,
      ).toEqual(sentences)
    }
  }, 30_000)

  it('한 문서의 확인용 코드 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    const names = Object.keys(CONFIRM_CODE) as (keyof typeof CONFIRM_CODE)[]
    const outputs = await Promise.all(
      names.map((name) =>
        run(
          `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n<script>const wait=(ms)=>new Promise((r)=>setTimeout(r,ms));(async()=>{${CONFIRM_CODE[name]}})().then((v)=>console.log(v))</script>\n</body>\n</html>`,
          CONFIRM_CODE[name].includes('await wait(') ? 2200 : 300,
        ),
      ),
    )
    expect(Object.fromEntries(names.map((name, i) => [name, outputs[i].join('\n')]))).toEqual(
      Object.fromEntries(names.map((name) => [name, CONFIRM[name][0]])),
    )
    for (const name of names) has(...CONFIRM[name].slice(1))
  }, 30_000)

  it('문서를 옮겨 다니는 확인용 코드 결과가 부록과 같고, 그 문장이 본문에 있다', async () => {
    const names = Object.keys(WALKS) as (keyof typeof WALKS)[]
    const temp = mkdtempSync(join(tmpdir(), 'document-cookie-'))
    try {
      const file = join(temp, 'empty.html')
      writeFileSync(file, '<!doctype html>')
      const outputs = await Promise.all(
        names.map((name) =>
          withPage(
            (url) => (url.pathname === '/report' ? REPORT : '<!doctype html><body></body>'),
            async (page) => {
              const got: string[] = []
              for (const [kind, value] of WALKS[name]) {
                if (kind === 'go') {
                  await page.goto(value === 'FILE' ? pathToFileURL(file).href : value)
                } else {
                  const result = await page.evaluate(value)
                  if (result !== 0) got.push(String(result))
                }
              }
              return got.join(' / ')
            },
          ),
        ),
      )
      expect(Object.fromEntries(names.map((name, i) => [name, outputs[i]]))).toEqual(
        Object.fromEntries(names.map((name) => [name, CONFIRM[name][0]])),
      )
      for (const name of names) has(...CONFIRM[name].slice(1))
    } finally {
      rmSync(temp, { recursive: true, force: true })
    }
  }, 30_000)

  it('다른 주소에서는 예제 3과 5의 출력이 본문에 적은 대로 달라진다', async () => {
    const extra = 'token=xyz'
    const secure = `${answerText(3)}; ${extra}`
    const otherHost = '[lang=en] / [] / [] / []'
    const cases: [number, string, string][] = [
      [3, LOCALHOST, secure],
      [3, HTTPS, secure],
      [5, LOCALHOST, otherHost],
      [5, 'http://other.test/', otherHost],
    ]
    const outputs = await Promise.all(
      cases.map(([n, url]) =>
        withPage(
          () => pageSrc(n),
          async (page) => {
            await page.addInitScript(COLLECT)
            await page.goto(url)
            return logs(page)
          },
        ),
      ),
    )
    expect(outputs).toEqual(cases.map(([, , expected]) => expected))
    has(
      `\`http://localhost\`나 \`https\` 주소에서는 예제 3에서 ${c(extra)}가 함께 읽힙니다.`,
      `예제 5는 \`Domain=example.test\`를 쓰므로, \`http://localhost\`처럼 호스트가 다른 문서에서는 그 대입이 무시되어 ${c(otherHost)}가 나옵니다.`,
    )
  }, 30_000)

  it('예제 1을 새로고침하면 남은 쿠키 때문에 출력이 달라진다', async () => {
    const [before, after] = await withPage(
      () => pageSrc(1),
      async (page) => {
        await page.addInitScript(COLLECT)
        await page.goto(HTTP)
        const first = await logs(page)
        await page.reload()
        return [first, await logs(page)]
      },
    )
    expect(before).toBe(answerText(1))
    expect(after.split(' / ')[0]).toBe(out(1).at(-1))
    has('쿠키는 새로고침해도 남으므로 다시 실행하면 출력이 달라질 수 있습니다.')
  }, 30_000)
})
