import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as stringUtf16 } from '../string-utf16/meta'
import { concept as typedArray } from '../typed-array/meta'
import { concept } from './meta'
import { atobRows, byteRows, charRows, resultRows } from './tables'

// btoa, atob, TextEncoder, TextDecoder는 호스트 API라 오답 모델, 표, 확인용 코드를 Chromium에서 실제로 실행한다.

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

const BTOA = 'btoa(text)'
const ENCODE = 'new TextEncoder().encode(text)'
const ATOB = "atob('7ZWc6riA')"
const ATOB4 = 'atob(base64)'
const RETURN4 = 'return atob(base64)'
const PLAIN = 'plain.decode(part)'
const TEXTS = 'JSON.stringify(texts)'
const DECODE6 = 'new TextDecoder().decode(bytes)'
const INVALID = 'InvalidCharacterError'

// "결과와 이유"에 나오는 순서다.
const MODELS: Model[] = [
  {
    id: '1A',
    premise: '`btoa`가 글자를 UTF-8 바이트로 바꾼다고',
    subs: [[BTOA, 'btoa(String.fromCharCode(...new TextEncoder().encode(text)))']],
    output: 'QQ== | w6k= | 4oKs | 7ZWc',
  },
  {
    id: '1B',
    premise: '`btoa`가 ASCII 글자만 받는다고',
    subs: [
      [
        'return btoa(text)',
        String.raw`return /[^\x00-\x7f]/.test(text) ? 'InvalidCharacterError' : btoa(text)`,
      ],
    ],
    output: `QQ== | ${INVALID} | ${INVALID} | ${INVALID}`,
  },
  {
    id: '1C',
    premise: '`btoa`가 windows-1252에 있는 글자를 받는다고',
    subs: [[BTOA, String.raw`btoa(text.replace('€', '\x80'))`]],
    output: `QQ== | 6Q== | gA== | ${INVALID}`,
  },
  {
    id: '1D',
    premise: '`btoa`가 코드 유닛의 아래 8비트만 쓴다고',
    subs: [[BTOA, 'btoa(String.fromCharCode(text.charCodeAt(0) & 255))']],
    output: 'QQ== | 6Q== | rA== | XA==',
  },
  {
    id: '1E',
    premise: '`btoa`가 받을 수 없는 글자를 `?`로 바꾼다고',
    subs: [[BTOA, String.raw`btoa(text.replace(/[^\x00-\xff]/g, '?'))`]],
    output: 'QQ== | 6Q== | Pw== | Pw==',
  },
  {
    id: '2A',
    premise: '코드 유닛 하나가 바이트 하나가 된다고',
    subs: [[ENCODE, 'Uint8Array.from(text, (ch) => ch.charCodeAt(0))']],
    output: '2 2 | 92 0 | 2 XAA=',
  },
  {
    id: '2B',
    premise: '`encode`가 UTF-16의 두 바이트를 돌려준다고',
    subs: [[ENCODE, 'new Uint8Array(Uint16Array.from(text, (ch) => ch.charCodeAt(0)).buffer)']],
    output: '2 4 | 92 213 0 174 | 4 XNUArg==',
  },
  {
    id: '2C',
    premise: '한글 한 글자가 두 바이트(EUC-KR)라고',
    subs: [[ENCODE, 'new Uint8Array([0xc7, 0xd1, 0xb1, 0xdb])']],
    output: '2 4 | 199 209 177 219 | 4 x9Gx2w==',
  },
  {
    id: '2D',
    premise: '문자열의 `length`가 바이트 수라고',
    subs: [['console.log(text.length', 'console.log(bytes.length']],
    output: '6 6 | 237 149 156 234 184 128 | 6 7ZWc6riA',
  },
  {
    id: '3A',
    premise: '`atob`가 원래 글자까지 되돌린다고',
    subs: [[ATOB, `new TextDecoder().decode(Uint8Array.from(${ATOB}, (ch) => ch.charCodeAt(0)))`]],
    output: '2 true | 2 false',
  },
  {
    id: '3B',
    premise: '`atob`가 바이트 둘을 코드 유닛 하나로 합친다고',
    subs: [
      [
        ATOB,
        `${ATOB}.replace(/(.)(.)/gs, (all, a, b) => String.fromCharCode(a.charCodeAt(0) * 256 + b.charCodeAt(0)))`,
      ],
    ],
    output: '3 false | 3 false',
  },
  {
    id: '3C',
    premise: '`TextDecoder`가 바이트마다 글자 하나를 만든다고',
    subs: [['new TextDecoder()', "new TextDecoder('latin1')"]],
    output: '6 false | 6 false',
  },
  {
    id: '4A',
    premise: '`atob`가 형식이 완전한 base64만 받는다고',
    subs: [
      [
        RETURN4,
        String.raw`return /^([\w+/]{4})*([\w+/]{2}==|[\w+/]{3}=)?$/.test(base64) ? atob(base64) : 'InvalidCharacterError'`,
      ],
    ],
    output: `aa | ${INVALID} | ${INVALID} | ${INVALID} | ${INVALID}`,
  },
  {
    id: '4B',
    premise: '`atob`가 모르는 글자를 건너뛴다고',
    subs: [[ATOB4, "atob(base64.replace(/[^A-Za-z0-9+/=]/g, ''))"]],
    output: `aa | a | ${INVALID} | a | aa`,
  },
  {
    id: '4C',
    premise: '`atob`가 `-`와 `_`도 `+`와 `/`로 읽는다고',
    subs: [[ATOB4, "atob(base64.replaceAll('-', '+').replaceAll('_', '/'))"]],
    output: `aa | a | ${INVALID} | a | aa?`,
  },
  {
    id: '4D',
    premise: '`atob`가 공백을 받지 않는다고',
    subs: [[RETURN4, "return / /.test(base64) ? 'InvalidCharacterError' : atob(base64)"]],
    output: `aa | a | ${INVALID} | ${INVALID} | ${INVALID}`,
  },
  {
    id: '4E',
    premise: '`atob`가 길이와 상관없이 `=`을 모두 뗀다고',
    subs: [[ATOB4, "atob(base64.replaceAll('=', ''))"]],
    output: `aa | a | a | a | ${INVALID}`,
  },
  {
    id: '4F',
    premise: '`atob`가 `=`이 하나면 받지 않는다고',
    subs: [[RETURN4, "return /^[^=]*=$/.test(base64) ? 'InvalidCharacterError' : atob(base64)"]],
    output: `${INVALID} | a | ${INVALID} | a | ${INVALID}`,
  },
  {
    id: '5A',
    premise: '디코더가 `stream`이 없어도 앞 조각을 기억한다고',
    subs: [[PLAIN, 'plain.decode(part, { stream: true })']],
    output: '["","한","글"] | ["","한","글"]',
  },
  {
    id: '5B',
    premise: '`stream: true`면 마지막 호출에서 한꺼번에 돌려준다고',
    subs: [[TEXTS, "JSON.stringify(['', '', texts.join('')])"]],
    output: '["�","��","��"] | ["","","한글"]',
  },
  {
    id: '5C',
    premise: '`stream: true`가 결과를 바꾸지 않는다고',
    subs: [[TEXTS, 'JSON.stringify(parts.map((part) => plain.decode(part)))']],
    output: '["�","��","��"] | ["�","��","��"]',
  },
  {
    id: '5D',
    premise: '글자가 잘린 조각마다 � 하나가 들어간다고',
    subs: [[PLAIN, "plain.decode(part).replace(/�+/g, '�')"]],
    output: '["�","�","�"] | ["","한","글"]',
  },
  {
    id: '5E',
    premise: '잘린 바이트가 버려진다고',
    subs: [[PLAIN, "plain.decode(part).replaceAll('�', '')"]],
    output: '["","",""] | ["","한","글"]',
  },
  {
    id: '5F',
    premise: '읽을 수 없는 바이트마다 � 하나가 들어간다고',
    subs: [[PLAIN, "'�'.repeat(part.length)"]],
    output: '["��","��","��"] | ["","한","글"]',
  },
  {
    id: '6A',
    premise: '글자로 바꿨다가 되돌리면 원래 바이트라고',
    subs: [[`new TextEncoder().encode(${DECODE6})`, 'bytes']],
    output: '72 105 255 | 72 105 255 | TypeError',
  },
  {
    id: '6B',
    premise: 'base64를 거쳐도 글자로 읽을 수 없는 바이트는 바뀐다고',
    subs: [['String.fromCharCode(...bytes)', 'String.fromCharCode(...viaText)']],
    output: '72 105 239 191 189 | 72 105 239 191 189 | TypeError',
  },
  {
    id: '6C',
    premise: '`fatal`이 결과를 바꾸지 않는다고',
    subs: [[', { fatal: true }', '']],
    output: '72 105 239 191 189 | 72 105 255 | Hi�',
  },
  {
    id: '6D',
    premise: '읽을 수 없는 바이트가 `?`가 된다고',
    subs: [[DECODE6, `${DECODE6}.replaceAll('�', '?')`]],
    output: '72 105 63 | 72 105 255 | TypeError',
  },
  {
    id: '6E',
    premise: '255가 글자 `ÿ`로 읽힌다고',
    subs: [[DECODE6, "new TextDecoder('latin1').decode(bytes)"]],
    output: '72 105 195 191 | 72 105 255 | TypeError',
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서('ok'는 정답).
const CHOICES = [
  ['1A', 'ok', '1B', '1D'],
  ['2B', '2A', '2D', 'ok'],
  ['ok', '3A', '3C', '3B'],
  ['4F', '4C', 'ok', '4E'],
  ['5F', 'ok', '5D', '5C'],
  ['6A', '6E', '6B', 'ok'],
]

// 확인용 코드(함수 본문). 계획 부록의 코드와 같다.
const CONFIRM_CODE = {
  size: String.raw`return ['M','Ma','Man'].map((s)=>btoa(s)).join(' ')+' '+btoa('a'.repeat(3000)).length`,
  error: String.raw`try{btoa('한')}catch(e){return e.name+' '+e.code+' '+(e instanceof DOMException)}`,
  whole: String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};return f(()=>btoa('한글'))+' '+f(()=>btoa('abc한'))+' '+f(()=>btoa(JSON.stringify({name:'한'})))`,
  conv: String.raw`return btoa(null)+' '+btoa(new Uint8Array([72,105]))+' '+atob('NzIsMTA1')`,
  many: String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};const bytes=Uint8Array.from({length:1e6},(_,i)=>i);const s=Array.from(bytes,(b)=>String.fromCharCode(b)).join('');const back=Uint8Array.from(atob(btoa(s)),(ch)=>ch.charCodeAt(0));return f(()=>String.fromCharCode(...bytes).length)+' '+s.length+' '+(back.length===bytes.length&&back.every((b,i)=>b===bytes[i]))`,
  mapped: String.raw`const m=new Uint8Array([72,105]).map((b)=>String.fromCharCode(b));return m.constructor.name+' '+m.join(',')`,
  latin1: String.raw`const d=new TextDecoder('latin1');return d.encoding+' '+d.decode(new Uint8Array([128]))+' '+String.fromCharCode(128).charCodeAt(0)+' '+d.decode(new Uint8Array([128])).charCodeAt(0)`,
  enc: String.raw`const e=new TextEncoder();return e.encoding+' '+e.encode().length+' '+e.encode(null).length+' '+['A','é','한','😀','한글'.normalize('NFD')].map((s)=>e.encode(s).length).join(' ')`,
  lone: String.raw`return new TextEncoder().encode('\ud83d').join(' ')+' '+new TextEncoder().encode('\ufffd').join(' ')`,
  decArg: String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};return f(()=>new TextDecoder().decode('YQ=='))`,
  flush: String.raw`const d=new TextDecoder();return JSON.stringify([d.decode(new Uint8Array([0xed,0x95]),{stream:true}),d.decode()])`,
  fresh: String.raw`const b=new TextEncoder().encode('한글');return JSON.stringify([b.slice(0,4),b.slice(4)].map((x)=>new TextDecoder().decode(x,{stream:true})))`,
  fatalStream: String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};const b=new TextEncoder().encode('한');const d=new TextDecoder('utf-8',{fatal:true});return f(()=>JSON.stringify(d.decode(b.slice(0,2),{stream:true})))+' '+f(()=>d.decode(b.slice(2)))+' '+f(()=>JSON.stringify(d.decode(b.slice(0,2),{stream:true})))+' '+f(()=>d.decode())`,
  bom: String.raw`const b=new Uint8Array([0xef,0xbb,0xbf,65]);const e=(o)=>new TextEncoder().encode(new TextDecoder('utf-8',o).decode(b)).join(' ');return [e(),e({fatal:true}),e({ignoreBOM:true})].join(' ; ')`,
  api: String.raw`const b=new TextEncoder().encode('한글');const f=(g)=>{try{return String(g())}catch(e){return e.name}};return b.toBase64()+' '+new TextDecoder().decode(Uint8Array.fromBase64('7ZWc6riA'))+' '+f(()=>Uint8Array.fromBase64(null))+' '+atob(null).length`,
  url: String.raw`const b=new Uint8Array([251,255]);return [b.toBase64(),b.toBase64({alphabet:'base64url'}),b.toBase64({alphabet:'base64url',omitPadding:true}),Uint8Array.fromBase64('-_8',{alphabet:'base64url'}).join(',')].join(' ')`,
  query: String.raw`const v=btoa('\u00fb\u00ff\u00fe');return JSON.stringify([v,new URL('http://example.test/?q='+v).searchParams.get('q'),new URLSearchParams({q:v}).toString(),new URL('http://example.test/?q='+v).search,[...atob(' // ')].map((c)=>c.charCodeAt(0)).join(' ')])`,
  urlAtob: String.raw`return atob('YWE_'.replaceAll('-','+').replaceAll('_','/'))`,
  secret: String.raw`return btoa('password')+' '+atob('cGFzc3dvcmQ=')`,
  carry: String.raw`const u=(...x)=>new Uint8Array(x);const d=new TextDecoder();const e=new TextDecoder();return JSON.stringify([d.decode(u(0xea),{stream:true}),d.decode(u(0xb8,0x80)),e.decode(u(0xea)),e.decode(u(0xb8,0x80),{stream:true})])`,
  pad: String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};return ['YWJj====','Y===','===='].map((x)=>f(()=>atob(x))).join(' ')`,
  strip: String.raw`const f=(g)=>{try{return String(g())}catch(e){return e.name}};return f(()=>atob('Y\tQ\f=\r='))+' '+f(()=>atob('Y\vQ'))`,
  notUtf8: String.raw`return new TextDecoder().decode(Uint8Array.from(atob(btoa('é')),(ch)=>ch.charCodeAt(0)))+' '+atob(btoa('é'))`,
}

// 이름: [부록의 결과, 그 결과(를 나눈 조각)로 만든 본문 문장]
type ConfirmName = keyof typeof CONFIRM_CODE
const words = (r: string) => r.split(' ').map(c)
const CONFIRM: Record<ConfirmName, [string, (r: string) => string[]]> = {
  size: [
    'TQ== TWE= TWFu 4000',
    (r) => {
      const [a, b, d, length] = words(r)
      return [
        `\`M\`, \`Ma\`, \`Man\`을 \`btoa\`에 넘긴 결과는 차례로 ${a}, ${b}, ${d}였고, \`a\` 3000개를 넘긴 결과의 길이는 ${length}이었습니다.`,
      ]
    },
  ],
  error: [
    'InvalidCharacterError 5 true',
    (r) => {
      const [name, code, isDom] = words(r)
      return [
        `\`btoa('한')\`이 던진 오류 \`e\`는 \`name\`이 ${name}, \`code\`가 ${code}였고, \`e instanceof DOMException\`은 ${isDom}였습니다.`,
      ]
    },
  ],
  whole: [
    'InvalidCharacterError InvalidCharacterError InvalidCharacterError',
    (r) => {
      const [a, b, d] = words(r)
      expect([b, d]).toEqual([a, a])
      return [
        `\`btoa('한글')\`은 ${a}라는 오류를 냅니다. 확인용 코드에서 \`btoa('한글')\`, \`btoa('abc한')\`, \`btoa(JSON.stringify({ name: '한' }))\`은 모두 ${a}였습니다.`,
      ]
    },
  ],
  conv: [
    'bnVsbA== NzIsMTA1 72,105',
    (r) => {
      const [nul, array, back] = words(r)
      return [
        `\`btoa(null)\`은 \`"null"\`을 적은 ${nul}였고, \`btoa(new Uint8Array([72, 105]))\`는 ${array}이었습니다. \`atob('${r.split(' ')[1]}')\`은 ${back}였습니다.`,
      ]
    },
  ],
  many: [
    'RangeError 1000000 true',
    (r) => {
      const [error, length] = words(r)
      expect(r.split(' ')[2]).toBe('true')
      return [
        `원소가 100만 개인 \`Uint8Array\`를 펼쳐 넘기면 ${error}였습니다.`,
        `\`Array.from(bytes, (b) => String.fromCharCode(b)).join('')\`으로 이은 문자열은 길이가 ${length}이었고, \`btoa\`로 적었다가 되돌린 바이트가 원래와 모두 같았습니다.`,
      ]
    },
  ],
  mapped: [
    'Uint8Array 0,0',
    (r) => {
      const [name, items] = words(r)
      return [`바이트 72, 105에 이 \`map\`을 쓴 결과는 ${name}이고 원소는 ${items}이었습니다.`]
    },
  ],
  latin1: [
    'windows-1252 € 128 8364',
    (r) => {
      const [encoding, char, own, decoded] = words(r)
      return [
        `\`TextDecoder\`에 주는 이름 \`latin1\`은 ${r.split(' ')[0]}를 가리킵니다. 확인용 코드에서 이 디코더의 \`encoding\`은 ${encoding}였고, 바이트 128은 ${char}로 읽혔습니다. \`String.fromCharCode(128).charCodeAt(0)\`은 ${own}이지만, 디코더가 읽은 글자의 \`charCodeAt(0)\`은 ${decoded}였습니다.`,
      ]
    },
  ],
  enc: [
    'utf-8 0 4 1 2 3 4 18',
    (r) => {
      const [encoding, none, nul, a, e, han, face, nfd] = words(r)
      expect([...'한글'.normalize('NFD')]).toHaveLength(6)
      return [
        `\`A\`, \`é\`, \`한\`, \`😀\`의 바이트 수는 차례로 ${a}, ${e}, ${han}, ${face}였고, \`'한글'.normalize('NFD')\`로 풀어 코드 포인트가 6개가 된 문자열은 ${nfd}이었습니다.`,
        `확인용 코드에서 \`encoding\`은 ${encoding}이었습니다. 인수를 주지 않은 \`encode()\`는 빈 문자열을 인코드해 바이트 수가 ${none}이었고, \`encode(null)\`은 문자열 \`"null"\`을 인코드해 ${nul}였습니다.`,
      ]
    },
  ],
  lone: [
    '239 191 189 239 191 189',
    (r) => {
      const bytes = r.split(' ')
      const lone = c(bytes.slice(0, 3).join(' '))
      const replacement = c(bytes.slice(3).join(' '))
      expect(replacement).toBe(lone)
      return [
        `\`encode('\\ud83d')\`의 바이트는 ${lone}였고, \`encode('\\ufffd')\`의 바이트도 ${replacement}였습니다.`,
      ]
    },
  ],
  decArg: [
    'TypeError',
    (r) => [`\`new TextDecoder().decode('YQ==')\`처럼 문자열을 넘기면 ${c(r)}였습니다.`],
  ],
  flush: [
    '["","�"]',
    (r) => [
      `바이트 \`ed 95\`를 \`stream: true\`로 읽은 뒤 \`decode()\`를 부른 두 결과는 ${c(r)}였습니다.`,
    ],
  ],
  fresh: [
    '["한","��"]',
    (r) => [
      `\`'한글'\`의 바이트를 앞 4개와 뒤 2개로 나누고 조각마다 새 디코더를 만들어 \`stream: true\`로 읽은 결과는 ${c(r)}였습니다. 앞 조각에 남은 바이트는 � 없이 사라졌습니다.`,
    ],
  ],
  fatalStream: [
    '"" 한 "" TypeError',
    (r) => [
      `확인용 코드는 \`fatal: true\` 디코더 하나로 \`'한'\`의 앞 2바이트를 \`stream: true\`로, 남은 1바이트를 옵션 없이 읽고, 다시 앞 2바이트를 \`stream: true\`로 읽은 뒤 \`decode()\`를 불렀습니다. 결과는 차례로 ${words(r).join(', ')}였습니다.`,
    ],
  ],
  bom: [
    '65 ; 65 ; 239 187 191 65',
    (r) => {
      const [plain, fatal, keep] = r.split(' ; ').map(c)
      return [
        `확인용 코드는 바이트 \`ef bb bf 41\`을 디코드한 뒤 인코드했습니다. 옵션 없이는 ${plain}, \`fatal: true\`로도 ${fatal}였고, \`ignoreBOM: true\`로는 ${keep}였습니다.`,
      ]
    },
  ],
  api: [
    '7ZWc6riA 한글 TypeError 3',
    (r) => {
      const [base64, text, error, length] = words(r)
      return [
        `\`'한글'\`을 인코드한 바이트의 \`toBase64()\`는 ${base64}였고, \`Uint8Array.fromBase64('${r.split(' ')[0]}')\`를 디코드한 결과는 ${text}이었습니다.`,
        `\`Uint8Array.fromBase64(null)\`은 ${error}였고, \`atob(null)\`은 \`"null"\`을 base64로 읽어 길이가 ${length}인 문자열을 돌려주었습니다.`,
      ]
    },
  ],
  url: [
    '+/8= -_8= -_8 251,255',
    (r) => {
      const [standard, urlSafe, bare, bytes] = words(r)
      return [
        `바이트 251, 255를 담은 배열의 \`toBase64()\`는 ${standard}였고, \`alphabet: 'base64url'\`을 주면 ${urlSafe}, \`omitPadding: true\`까지 주면 ${bare}이었습니다. \`Uint8Array.fromBase64('${r.split(' ')[2]}', { alphabet: 'base64url' })\`의 바이트는 ${bytes}였습니다.`,
      ]
    },
  ],
  query: [
    '["+//+"," // ","q=%2B%2F%2F%2B","?q=+//+","255"]',
    (r) => {
      const [v, got, encoded, search, codes] = JSON.parse(r) as string[]
      return [
        `\`btoa('\\u00fb\\u00ff\\u00fe')\`의 값은 ${c(v)}였고, 이 값을 \`http://example.test/?q=\` 뒤에 붙인 주소의 \`searchParams.get('q')\`는 \`"${got}"\`였습니다. 같은 주소의 \`search\`는 ${c(search)}로 \`+\`가 그대로였습니다.`,
        `공백이 든 \`"${got}"\`를 \`atob\`에 넘기면 공백을 지우므로 오류 없이 다른 바이트가 나옵니다. 결과 글자의 \`charCodeAt(0)\`을 이어 적으면 ${c(codes)} 하나였고, 원래의 바이트 셋이 아닙니다.`,
        `\`new URLSearchParams({ q: v }).toString()\`(\`v\`는 ${c(v)})은 ${c(encoded)}로 \`+\`를 퍼센트 표기로 적었습니다.`,
      ]
    },
  ],
  urlAtob: [
    'aa?',
    (r) => [`\`atob('YWE_'.replaceAll('-', '+').replaceAll('_', '/'))\`의 결과는 ${c(r)}였습니다.`],
  ],
  carry: [
    '["","글","�","��"]',
    (r) => {
      const [first, next, alone, fresh] = (JSON.parse(r) as string[]).map((x) =>
        c(JSON.stringify(x)),
      )
      return [
        `\`ea\`를 \`stream: true\`로 읽고 \`b8 80\`을 옵션 없이 읽은 두 결과는 ${first}, ${next}이었습니다. 거꾸로 \`ea\`를 옵션 없이 읽고 \`b8 80\`을 \`stream: true\`로 읽은 두 결과는 ${alone}, ${fresh}였습니다.`,
      ]
    },
  ],
  pad: [
    'InvalidCharacterError InvalidCharacterError InvalidCharacterError',
    (r) => {
      const names = [...new Set(words(r))]
      expect(names).toHaveLength(1)
      return [`\`YWJj====\`, \`Y===\`, \`====\`은 모두 ${names[0]}였습니다.`]
    },
  ],
  strip: [
    'a InvalidCharacterError',
    (r) => {
      const [removed, kept] = words(r)
      return [
        `탭, FF, CR을 끼운 \`atob('Y\\tQ\\f=\\r=')\`는 ${removed}였고, 세로 탭을 끼운 \`atob('Y\\vQ')\`는 ${kept}였습니다.`,
      ]
    },
  ],
  notUtf8: [
    '� é',
    (r) => {
      const [decoded, binary] = words(r)
      return [
        `확인용 코드에서 \`6Q==\`을 이렇게 읽은 결과는 ${decoded}였고, \`atob('6Q==')\`는 ${binary}였습니다.`,
      ]
    },
  ],
  secret: [
    'cGFzc3dvcmQ= password',
    (r) => {
      const [encoded, plain] = words(r)
      return [
        `\`btoa('password')\`는 ${encoded}였고, \`atob('${r.split(' ')[0]}')\`는 ${plain}였습니다.`,
      ]
    },
  ],
}

describe('메타 조건', () => {
  it('slug·order·category·prerequisites', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'btoa-text-encoder',
      413,
      'browser',
    ])
    expect(concept.prerequisites.map((x) => x.slug)).toEqual(['string-utf16', 'typed-array'])
  })

  it('summary는 160자 이하이고 goals에 백틱이, 제목·요약·태그에 "객체"가 없다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect([concept.title, concept.summary, ...concept.tags].join(' ')).not.toContain('객체')
  })

  it('related가 정한 6개이고 본문이 그 6개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'string-utf16',
      'typed-array',
      'url-search-params',
      'spread-destructuring',
      'error-handling',
      'dom-exception',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 8개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(8)
    expect(concept.simplifications).toContain(`${items.join(', ')}는 다루지 않습니다.`)
  })

  it('typed-array와 string-utf16 페이지가 이 페이지를 가리킨다', () => {
    expect(typedArray.related).toContain(concept.slug)
    expect(stringUtf16.related).toContain(concept.slug)
    expect(typedArray.simplifications).toContain(
      '바이트를 base64 문자열로 바꾸고 되돌리는 방법은 btoa와 TextEncoder 개념에서 다룹니다.',
    )
    expect(read('..', 'typed-array', 'content.mdx')).toContain(
      '프로퍼티 키 목록의 순서도 다루지 않습니다. 바이트를 base64 문자열로 바꾸고 되돌리는 방법은 [btoa와 TextEncoder](/concepts/btoa-text-encoder)에서 다룹니다.',
    )
    expect(read('..', 'string-utf16', 'content.mdx')).toContain(
      '문제가 생길 수 있습니다. 문자열을 UTF-8 바이트로 바꾸는 방법은 [btoa와 TextEncoder](/concepts/btoa-text-encoder)에서 다룹니다. `isWellFormed`는',
    )
  })
})

describe('표와 본문', () => {
  it('본문과 simplifications가 말하는 toBase64의 시작 버전과 용어의 출처', () => {
    const versions = mdx.match(/두 메서드는 (.+부터) 있습니다/)![1]
    expect(versions).toBe('Chrome과 Edge 140, Safari 18.2, Firefox 133, Node 25부터')
    expect(concept.simplifications.filter((x) => x.includes(`${versions} 있습니다`))).toHaveLength(
      1,
    )
    expect(concept.simplifications).toContain(
      '바이너리 문자열(binary string)은 MDN이 쓰는 이름입니다. WHATWG Infra 표준은 이런 문자열을 isomorphic string이라고 하고, 바이트와 서로 바꾸는 것을 isomorphic encode와 isomorphic decode라고 부릅니다.',
    )
  })

  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같고 이유가 고정이다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(headings).toHaveLength(6)
    expect(resultRows.map(({ example, output }) => ({ example, output }))).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
    expect(resultRows.map((x) => x.reason)).toEqual([
      'btoa는 글자 하나를 바이트 하나로 봅니다.',
      'TextEncoder는 글자를 UTF-8 바이트로 바꿉니다.',
      'atob의 결과는 글자 하나가 바이트 하나인 문자열입니다.',
      '공백을 지운 길이가 4의 배수일 때만 끝의 =을 뗍니다.',
      'stream: true면 끝나지 않은 바이트를 같은 디코더의 다음 호출로 넘깁니다.',
      'UTF-8로 읽을 수 없는 바이트는 U+FFFD가 되어 원래 값으로 돌아오지 않습니다.',
    ])
  })

  it('표 넷의 rows 이름, 칸 순서, 이름표, 열 머리글', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => [
      table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      [...table.matchAll(/<t[hd]\b[^>]*>\s*(?:<code>)?\{row\.(\w+)/g)].map((x) => x[1]),
      [...table.matchAll(/<th scope="row"[^>]*>\s*(?:<code>)?\{row\.(\w+)/g)].map((x) => x[1]),
      [...table.matchAll(/<th scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((x) =>
        [...x[1].matchAll(/\{'([^']+)'\}/g)].map((y) => y[1]).join(''),
      ),
    ])
    expect(shape).toEqual([
      [
        'charRows',
        ['char', 'point', 'btoa', 'utf8'],
        ['char'],
        ['글자', '코드 포인트', 'btoa(글자)', 'UTF-8 바이트를 base64로'],
      ],
      [
        'atobRows',
        ['input', 'atob', 'bytes'],
        ['input'],
        ['입력', 'atob', 'Uint8Array.fromBase64의 바이트'],
      ],
      [
        'byteRows',
        ['bytes', 'text', 'fatal'],
        ['bytes'],
        ['바이트(16진)', 'decode', 'fatal: true'],
      ],
      ['resultRows', ['example', 'output', 'reason'], [], ['예제', '출력', '이유']],
    ])
    expect([...mdx.matchAll(/aria-label="([^"(]+)\(/g)].map((x) => x[1])).toEqual([
      '글자와 두 가지 base64 표',
      '입력과 되돌린 결과 표',
      '바이트와 디코드한 글자 표',
      '예제 결과 표',
    ])
  })

  it('동작 원리의 절 9개, 퀴즈 6개, 흔한 오해 4개의 제목', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## ')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      'base64는 바이트를 글자로 적는다',
      'btoa는 글자 하나를 바이트 하나로 본다',
      '글자는 TextEncoder로 바이트를 만든 뒤 적는다',
      'atob는 바이트까지만 되돌린다',
      'atob는 채움이 없어도 읽지만 아무 글자나 받지는 않는다',
      '나뉜 바이트는 stream으로 이어 읽는다',
      'UTF-8로 읽을 수 없는 바이트는 디코드하면 되돌릴 수 없다',
      'toBase64와 fromBase64는 바이트를 바로 주고받는다',
      '이 페이지가 다루지 않는 것',
    ])
    expect(quizzes().map((q) => q.example)).toEqual(NUMBERS)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      'btoa에 글자를 넘기면 UTF-8로 바꿔 준다',
      '오류가 나지 않았으면 결과도 UTF-8이다',
      'base64로 바꾸면 내용을 숨길 수 있다',
      '바이트는 TextDecoder로 글자로 바꿔 두었다가 되돌리면 된다',
    ])
  })

  it('표준 인용은 원문 한 문장이다', () => {
    expect(mdx.split('\n').filter((line) => line.startsWith('> '))).toEqual([
      '> `The btoa(data) method must throw an "InvalidCharacterError" DOMException if data contains any character whose code point is greater than U+00FF.`',
    ])
  })

  it('실행 결과에 직접 묶이지 않는 규칙 문장', () => {
    has(
      '`btoa`는 글자 하나를 바이트 하나로 적는데, U+00FF보다 큰 글자는 바이트 하나에 담을 수 없어 오류를 냅니다.',
      '이 페이지에서 글자는 코드 포인트(글자에 붙은 번호) 하나를 뜻합니다.',
      '바이트는 0부터 255까지의 값 하나입니다.',
      '글자 하나가 바이트 하나를 나타내고 코드 포인트가 모두 U+00FF 이하인 문자열을 바이너리 문자열(binary string)이라고 부릅니다.',
      'base64는 바이트 3개를 6비트씩 넷으로 나눠 글자 4개로 적습니다. 쓰는 글자는 영문 대문자와 소문자, 숫자, `+`, `/`의 64가지입니다. 마지막 묶음의 바이트가 3개보다 적으면 모자란 자리를 `=`로 채웁니다.',
      '그래서 바이트가 `n`개이면 결과의 길이는 `4 * Math.ceil(n / 3)`입니다.',
      'base64는 암호화가 아닙니다. 정해진 방법으로 적은 것이라 누구나 되돌릴 수 있습니다.',
      '`btoa`는 넘겨받은 문자열의 n번째 코드 포인트를 그대로 n번째 바이트의 값으로 쓰고, 그 바이트들을 base64로 적습니다. UTF-8로 바꾸는 단계가 없습니다.',
      '`data`에 코드 포인트가 U+00FF보다 큰 글자가 하나라도 있으면 `btoa`는 `InvalidCharacterError`를 던져야 한다는 뜻입니다.',
      "문자열의 일부만 U+00FF보다 커도 결과는 없습니다. 앞에서 본 `btoa('abc한')`처럼 전체가 오류입니다.",
      'U+00FF 이하이면 오류가 없지만, 결과가 UTF-8 바이트를 적은 것과 같다는 뜻은 아닙니다.',
      '`e`와 U+0301로 적은 `é`는 U+0301이 U+00FF보다 커서 오류입니다.',
      '문자열이 아닌 인수는 먼저 문자열로 바뀝니다.',
      '바이트 72, 105가 아니라 배열을 문자열로 바꾼 글자가 적힌 것입니다.',
      'UTF-8은 코드 포인트마다 바이트를 1개에서 4개까지 씁니다. 문자열의 `length`는 바이트 수가 아니라 코드 유닛 수입니다.',
      '그런데 바이트가 아주 많으면 인수가 너무 많아 `RangeError`가 납니다. 몇 개부터인지는 엔진과 호출 상황에 따라 다릅니다.',
      "바이너리 문자열을 만들 때 `new TextDecoder('latin1')`을 쓰면 안 됩니다.",
      '`encode`는 이것을 U+FFFD(대체 문자 �)의 바이트로 바꿉니다.',
      '그 문자열의 글자 하나가 바이트 하나이고, 코드 포인트가 바이트의 값입니다. 곧 바이너리 문자열이며, UTF-8로 디코드한 글자가 아닙니다.',
      '`Uint8Array.from(문자열, 함수)`는 문자열의 글자마다 함수를 불러 그 결과를 요소로 넣습니다.',
      '적을 때는 글자 → `TextEncoder` → 바이트 → `String.fromCharCode` → 바이너리 문자열 → `btoa`의 순서이고, 되돌릴 때는 `atob` → 바이너리 문자열 → `charCodeAt` → 바이트 → `TextDecoder` → 글자의 순서입니다.',
      [
        '`atob`는 다음 순서로 입력을 읽습니다(예제 4).',
        '',
        '1. 탭, LF, FF, CR, 스페이스를 지웁니다. 가운데 있어도 지웁니다. NBSP는 지우지 않습니다.',
        '2. 남은 길이가 4의 배수일 때만 끝의 `=` 하나나 둘을 뗍니다.',
        '3. 남은 길이를 4로 나눈 나머지가 1이면 오류입니다.',
        '4. 영문자, 숫자, `+`, `/`가 아닌 글자가 있으면 오류입니다.',
        '5. 6비트씩 읽어 바이트를 만들고, 8비트가 되지 않고 남는 비트는 버립니다.',
        '',
        '오류는 `InvalidCharacterError`입니다. 끝의 `=`을 뗄지는 1단계를 마친 뒤의 길이로 정해집니다.',
      ].join('\n'),
      '`=`이 아예 없는 `YQ`는 읽습니다. `YQ==`과 `YR==`은 5단계에서 버리는 비트만 달라 결과가 같습니다.',
      'base64url은 주소와 파일 이름에 쓰려고 `+` 대신 `-`, `/` 대신 `_`를 쓰는 표기입니다. `atob`는 이 두 글자를 받지 않습니다. `atob`에 넘기려면 `+`와 `/`로 바꿉니다.',
      'base64 값을 주소의 쿼리에 그대로 붙이고 [URLSearchParams](/concepts/url-search-params)로 읽으면 `+`가 공백이 됩니다.',
      '`decode`를 옵션 없이 부르면 그 호출에서 읽기를 끝냅니다. 끝까지 완성되지 않은 바이트는 U+FFFD가 되고, 다음 호출은 새로 시작합니다. `decode(part, { stream: true })`는 끝나지 않은 바이트를 같은 `TextDecoder` 객체의 다음 호출로 넘깁니다. 다음 호출은 옵션이 없어도 넘겨받은 바이트부터 이어 읽습니다(예제 5).',
      '이어 읽으려면 같은 객체를 써야 합니다.',
      '마지막 호출은 `stream` 없이 부릅니다. 그러지 않으면 끝에 남은 바이트가 결과에 나타나지 않습니다.',
      '`stream: true`가 잇는 것은 끝나지 않은 바이트뿐이고, 원래 잘못된 바이트는 그대로 U+FFFD가 됩니다.',
      'U+FFFD의 개수는 잘린 자리마다 하나로도, 바이트마다 하나로도 정해지지 않습니다. 시작 바이트 뒤에 맞게 이어지다가 더 이어질 수 없게 되면 거기까지가 하나이고, 시작이 될 수 없는 바이트는 하나마다 하나입니다. 시작 바이트에 따라 바로 뒤에 올 수 있는 바이트의 범위가 다릅니다. `ed` 뒤에는 `80`부터 `9f`까지만 올 수 있어, `ed a0 bd`는 `ed`에서 끊기고 남은 `a0`과 `bd`가 하나씩이라 3개입니다. `c0`은 시작이 될 수 없는 바이트라 `c0 80`은 2개입니다.',
      "`new TextDecoder('utf-8', { fatal: true })`는 U+FFFD를 넣는 대신 `TypeError`를 던집니다. `stream: true`와 함께 쓰면 아직 끝나지 않은 바이트는 오류가 아닙니다. 끝나지 않은 채로 마지막 호출을 하면 `TypeError`입니다.",
      '올바른 UTF-8이어도 디코드한 뒤 인코드한 바이트가 원래와 다를 수 있습니다. BOM은 파일 맨 앞에 붙어 인코딩을 알리는 글자 U+FEFF이고, UTF-8 바이트로는 `ef bb bf`입니다. `TextDecoder`는 맨 앞의 BOM을 기본으로 빼고, `ignoreBOM: true`를 주면 남깁니다. `fatal: true`도 BOM을 오류로 보지 않습니다.',
      '`decode`는 버퍼나 뷰를 받습니다.',
      '글자를 바이트로 바꾸는 일은 여전히 `TextEncoder`가 합니다.',
      '문자열을 넘기고 기본 옵션을 쓴 경우, 위 입력 표의 입력 15개 가운데 `fromBase64`와 `atob`가 받는 것은 같았습니다. 오류의 종류는 `SyntaxError`로 다릅니다. 문자열이 아닌 인수의 처리도 다릅니다. `fromBase64`는 문자열로 바꾸지 않고 `TypeError`를 던집니다.',
      '두 메서드는 Chrome과 Edge 140, Safari 18.2, Firefox 133, Node 25부터 있습니다(2026-12-30에 본 MDN의 호환성 표). 직접 실행한 Node 24.23에는 없었습니다.',
      '길이가 4의 배수여도 떼는 `=`은 둘까지입니다.',
      '이럴 때는 원소마다 글자를 만들어 잇습니다.',
      '`Array.from` 대신 `bytes.map((b) => String.fromCharCode(b))`을 쓰면 안 됩니다. `Uint8Array`의 `map`은 결과도 `Uint8Array`라서, 만든 글자를 다시 숫자로 바꿔 담습니다.',
      '1단계에서 지우는 글자는 정해져 있습니다.',
      'UTF-8 바이트를 적은 base64라면, 바이트를 꺼내 디코드해 글자로 되돌립니다.',
      "`btoa('é')`의 `6Q==`처럼 UTF-8이 아닌 바이트를 적은 것은 이 방법으로 되돌릴 수 없습니다.",
      '1번째 줄의 `A`(U+0041)와 2번째 줄의 `é`(U+00E9)는 U+00FF 이하라 그 값의 바이트 하나를 적습니다. 3번째 줄의 `€`(U+20AC)와 4번째 줄의 `한`(U+D55C)은 U+00FF보다 커서 `InvalidCharacterError`입니다.',
      '`한`과 `글`의 UTF-8 바이트가 3개씩 나옵니다. 출력 3번째 줄은 13행입니다. 12행에서 바이트마다 글자 하나를 만들었으므로 길이는 `6`이고, 6바이트를 base64로 적으면 8글자입니다.',
      '11행과 12행은 디코드 없이 바이트를 base64로 적고 풀어 `72 105 255`가 그대로입니다.',
      '글자 칸은 JavaScript 문자열 리터럴입니다.',
      '입력 칸은 JavaScript 문자열 리터럴이고, `atob` 칸의 큰따옴표는 `JSON.stringify`가 붙인 것입니다.',
      '바이트는 16진수이고, 글자 칸의 큰따옴표는 `JSON.stringify`가 붙인 것입니다.',
      '"출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 파일의 N번째 행입니다.',
      "`'한글'`의 6바이트를 2바이트씩 셋으로 나눠 두 가지 방법으로 읽습니다.",
    )
  })

  it('풀이 문장, 예제 설명, 퀴즈 해설', () => {
    has(
      "`'e\\u0301'`은 화면에서 `é`처럼 한 글자로 보이지만, `e`와 결합 문자 U+0301로 된 글자 둘입니다.",
      'base64는 바이트를 영문자와 숫자 같은 글자로 적는 방법이고, UTF-8은 글자를 바이트로 바꾸는 방식의 하나입니다. 글자를 UTF-8 바이트로 바꾸는 것을 인코드, UTF-8 바이트를 글자로 읽는 것을 디코드라고 합니다. 바이트를 base64 글자로 바꾸는 것은 "base64로 적는다", 되돌리는 것은 "base64를 푼다"고 구별해 씁니다. 표준과 MDN은 base64로 적고 푸는 것도 encode와 decode라고 부르지만, 이 페이지는 UTF-8 변환과 구별하려고 나눠 씁니다.',
      '이 `=`를 채움 글자(padding)라고 합니다.',
      '`new TextEncoder().encode(text)`는 `text`를 UTF-8 바이트가 담긴 `Uint8Array`([TypedArray](/concepts/typed-array))로 바꿉니다(예제 2).',
      '`TextEncoder`가 쓰는 인코딩은 UTF-8 하나이고',
      '`btoa`는 문자열을 받으므로 바이트를 다시 바이너리 문자열로 바꿔야 합니다. `String.fromCharCode(...bytes)`는 바이트를 인수로 펼쳐([스프레드](/concepts/spread-destructuring)) 값이 같은 글자를 이어 붙입니다.',
      '짝을 이루지 못한 서로게이트를 짝 없는 서로게이트라고 합니다',
      '`atob`는 base64를 풀어 문자열을 돌려줍니다.',
      '함수가 `ch.charCodeAt(0)`을 돌려주면 글자의 값, 곧 바이트가 담깁니다. 이 바이트를 `new TextDecoder().decode(bytes)`로 읽습니다.',
      '`-`와 `_`는 base64url의 글자입니다.',
      '네트워크에서처럼 바이트를 나눠 받으면 글자 하나의 바이트가 두 조각에 걸칠 수 있습니다.',
      'UTF-8에서 글자의 첫 바이트를 시작 바이트, 뒤따르는 바이트를 이어지는 바이트라고 합니다.',
      `이런 바이트를 \`TextDecoder\`로 읽으면 그 자리가 U+FFFD가 됩니다. 다시 인코드하면 U+FFFD의 바이트 \`${out(6)[0].split(' ').slice(2).join(' ')}\`가 나오고 원래 바이트는 알 수 없습니다(예제 6).`,
      'ECMAScript 2026은 `Uint8Array.prototype.toBase64`와 `Uint8Array.fromBase64`를 추가했습니다. 바이트를 바로 base64로 적고 풀기 때문에 바이너리 문자열이 필요 없습니다.',
      "예제의 `<script>` 첫 줄에 `'use strict';`를 붙여도 출력이 같습니다.",
      '255는 UTF-8에 나올 수 없는 바이트입니다.',
    )
    expect([...mdx.matchAll(/explanation="([^"]+)"/g)].map((x) => x[1])).toEqual([
      'btoa는 글자의 코드 포인트를 그대로 바이트 값으로 씁니다. é는 U+00E9라서 바이트 하나에 담기고, U+00FF보다 큰 €와 한은 InvalidCharacterError입니다.',
      '문자열의 length는 코드 유닛 수라서 2이고, UTF-8은 한글 한 글자에 바이트 3개를 써서 6바이트입니다. 바이트마다 글자 하나인 문자열의 길이도 6입니다.',
      "atob의 결과는 바이트 하나가 글자 하나인 6글자 문자열이라 '한글'과 다릅니다. 바이트를 꺼내 TextDecoder로 읽으면 '한글'이 됩니다.",
      '공백을 지운 길이가 4의 배수일 때만 끝의 =을 뗍니다. YQ=은 길이가 3이라 오류이고, _는 atob가 받는 글자가 아닙니다.',
      'stream이 없으면 호출마다 읽기를 끝내므로 잘린 바이트가 U+FFFD가 됩니다. stream: true면 끝나지 않은 바이트를 같은 디코더의 다음 호출로 넘깁니다.',
      '255는 디코드하면 U+FFFD가 되고, 인코드하면 239 191 189입니다. base64는 바이트를 그대로 적어 255가 돌아옵니다. fatal: true 디코더는 TypeError를 던집니다.',
    ])
  })

  it('흔한 오해 본문 4개', () => {
    const e = charRows.find((x) => x.char === "'é'")!
    const bodies = [...mdx.matchAll(/<Callout type="misconception"[^>]*>([\s\S]*?)<\/Callout>/g)]
    expect(bodies.map((x) => x[1].trim())).toEqual([
      '`btoa`는 글자의 코드 포인트를 그대로 바이트 값으로 씁니다. U+00FF보다 큰 글자가 있으면 오류입니다(예제 1).',
      `\`btoa('é')\`는 ${c(e.btoa)}이고, \`é\`의 UTF-8 바이트를 적은 것은 ${c(e.utf8)}입니다(글자와 두 가지 base64를 비교한 표).`,
      '누구나 `atob`로 되돌립니다. base64는 암호화가 아닙니다.',
      'UTF-8로 읽을 수 없는 바이트는 U+FFFD가 되어 원래 값으로 돌아오지 않습니다(예제 6).',
    ])
  })

  it('예제 1의 두 번째 글자는 U+00E9 하나이고, 글자 표의 코드 포인트가 리터럴과 같다', () => {
    const list = literal(pageSrc(1).match(/for \(const text of (\[[^\]]*\])/)![1]) as string[]
    expect(list.map((x) => [...x].map((ch) => ch.codePointAt(0)))).toEqual([
      [0x41],
      [0xe9],
      [0x20ac],
      [0xd55c],
    ])
    const pointOf = (text: string) =>
      [...text]
        .map((ch) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
        .join(' ')
    expect(charRows.map((x) => x.point)).toEqual(
      charRows.map((x) => pointOf(literal(x.char) as string)),
    )
  })

  it('입력 표에서 atob와 fromBase64가 받는 입력이 같고 오류의 종류가 다르다', () => {
    for (const row of atobRows) {
      if (row.atob === 'InvalidCharacterError') {
        expect(row.bytes, row.input).toBe('SyntaxError')
      } else {
        const codes = [...(JSON.parse(row.atob) as string)].map((ch) => ch.charCodeAt(0))
        expect(row.bytes, row.input).toBe(JSON.stringify(codes))
      }
    }
  })

  it('도입부와 동작 원리의 값이 expectedOutput·표와 같다', () => {
    const e = charRows.find((x) => x.char === "'é'")!
    expect(e.btoa).toBe(out(1)[1])
    has(
      `\`btoa('é')\`는 오류 없이 ${c(out(1)[1])}입니다(예제 1).`,
      `\`é\`(${e.point})를 \`btoa\`에 넘기면 ${c(e.btoa)}이고, \`é\`의 UTF-8 바이트를 base64로 적으면 ${c(e.utf8)}입니다.`,
    )
    const base64 = out(2)[2].split(' ')[1]
    expect(pageSrc(3)).toContain(`atob('${base64}')`)
    has(
      `그래서 \`atob('${base64}')\`의 결과는 \`'한글'\`이 아닙니다(예제 3).`,
      `${c(base64)}는 예제 2의 결과입니다.`,
    )
    const [full, short] = ['YWE=', 'YQ=']
    has(
      `${c(full)}은 길이가 ${full.length}라서 \`=\`을 떼고 읽습니다. ${c(short)}은 길이가 ${short.length}이라서 \`=\`을 떼지 못하고, 남은 \`=\`이 4단계에서 오류가 됩니다.`,
    )
  })

  it('예제 5의 조각과 � 개수, 그 이유', () => {
    const bytes = [...new TextEncoder().encode('한글')].map((x) => x.toString(16))
    const [first, second, third] = [0, 2, 4].map((i) => bytes.slice(i, i + 2))
    const counts = (JSON.parse(out(5)[0]) as string[]).map((x) => x.length)
    expect(out(5)[0]).toBe(JSON.stringify(counts.map((n) => '�'.repeat(n))))
    const [a, b, d] = counts.map((n) => `${n}개`)
    has(
      `\`stream\` 없이 읽은 예제 5의 세 조각은 �가 차례로 ${a}, ${b}, ${d}입니다.`,
      `첫 조각 ${c(first.join(' '))}는 시작 바이트와 이어지는 바이트가 맞게 온 채로 입력이 끝나 ${a}입니다.`,
      `둘째 조각 ${c(second.join(' '))}는 글자의 시작이 될 수 없는 ${c(second[0])}에 1개, 입력이 끝난 ${c(second[1])}에 1개입니다.`,
      `셋째 조각 ${c(third.join(' '))}은 둘 다 시작이 될 수 없어 ${d}입니다.`,
      `조각마다 �가 ${a}, ${b}, ${d}입니다.`,
      `첫 조각의 ${c(first.join(' '))}는 14행의 호출에서 남고, 둘째 조각의 ${c(second[0])}와 합쳐 \`한\`이 됩니다. 남은 ${c(second[1])}는 셋째 조각의 ${c(third.join(' '))}과 합쳐 \`글\`이 됩니다.`,
    )
    expect(JSON.parse(out(5)[1])).toEqual(['', '한', '글'])
  })

  it('"결과와 이유"의 값이 expectedOutput과 같다', () => {
    const says = (n: number, ...sentences: string[]) => {
      for (const sentence of sentences) expect(sectionOf(n), `예제 ${n}`).toContain(sentence)
    }
    expect(out(1).slice(2)).toEqual([INVALID, INVALID])
    says(1, `U+00FF보다 커서 ${c(out(1)[2])}입니다.`)

    const [units, count] = out(2)[0].split(' ')
    const [length, base64] = out(2)[2].split(' ')
    says(
      2,
      `\`text.length\`는 코드 유닛 수 ${c(units)}이고 \`bytes.length\`는 ${c(count)}입니다.`,
      `길이는 ${c(length)}이고, ${length}바이트를 base64로 적으면 ${base64.length}글자입니다.`,
    )

    const [binaryLength, same] = out(3)[0].split(' ')
    const [byteLength, decoded] = out(3)[1].split(' ')
    expect([same, decoded]).toEqual(['false', 'true'])
    says(
      3,
      `길이가 ${c(binaryLength)}이고 \`'한글'\`과 다릅니다.`,
      `꺼낸 바이트는 ${c(byteLength)}개이고, 11행에서 UTF-8로 디코드한 글자는 \`'한글'\`과 같습니다.`,
    )

    const [a, b, error, d, last] = out(4)
    expect(pageSrc(4)).toContain("['YWE=', 'YQ', 'YQ=', 'Y Q', 'YWE_']")
    says(
      4,
      `1번째 줄의 \`YWE=\`은 길이가 4라 \`=\`을 떼고 ${c(a)}가 됩니다.`,
      `2번째 줄의 \`YQ\`는 \`=\`이 없어도 ${c(b)}입니다.`,
      `3번째 줄의 \`YQ=\`은 길이가 3이라 \`=\`이 남아 ${c(error)}입니다.`,
      `4번째 줄의 \`Y Q\`는 스페이스를 지워 ${c(d)}입니다.`,
      `5번째 줄의 \`YWE_\`는 \`_\`가 있어 ${c(last)}입니다.`,
    )

    const [viaText, viaBase64, thrown] = out(6)
    says(
      6,
      `인코드하면 ${c(viaText.split(' ').slice(2).join(' '))}입니다.`,
      `base64로 적고 풀어 ${c(viaBase64)}가 그대로입니다.`,
      `255에서 ${c(thrown)}를 던집니다.`,
    )
  })

  // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
  const LINES: [number, string][][] = [
    [[15, "['A', 'é', '€', '한']) console.log(read(text))"]],
    [
      [10, 'console.log(text.length, bytes.length)'],
      [11, "console.log(bytes.join(' '))"],
      [13, 'console.log(binary.length, btoa(binary))'],
      [12, 'const binary = String.fromCharCode(...bytes)'],
    ],
    [
      [9, "console.log(binary.length, binary === '한글')"],
      [8, "const binary = atob('7ZWc6riA')"],
      [12, "console.log(bytes.length, text === '한글')"],
      [10, 'const bytes = Uint8Array.from(binary'],
      [11, 'new TextDecoder().decode(bytes)'],
    ],
    [[15, "['YWE=', 'YQ', 'YQ=', 'Y Q', 'YWE_']) console.log(read(base64))"]],
    [
      [11, 'parts.map((part) => plain.decode(part))'],
      [9, 'const parts ='],
      [10, 'const plain = new TextDecoder()'],
      [18, 'console.log(JSON.stringify(texts))'],
      [14, 'stream.decode(parts[0], { stream: true })'],
    ],
    [
      [10, "console.log(viaText.join(' '))"],
      [9, 'const viaText ='],
      [13, "console.log(viaBase64.join(' '))"],
      [11, 'const base64 = btoa('],
      [12, 'const viaBase64 ='],
      [17, 'console.log(e.name)'],
      [15, '{ fatal: true }).decode(bytes)'],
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
    has(`위 입력 표의 입력 ${atobRows.length}개 가운데`)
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
  // 오류면 오류의 이름을 돌려주는 도움 함수
  const F = 'const f = (g) => { try { return g() } catch (e) { return e.name } };'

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

  it('오답 모델 29개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(29)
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

  it('배제 문장 29줄이 모델의 출력과, 처음 달라지는 줄의 번호와 실제 값을 든다', async () => {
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

  it('글자 표 10행의 코드 포인트와 두 base64가 실행 결과와 같다', async () => {
    expect(charRows.map((x) => x.char)).toEqual([
      "'A'",
      "'~'",
      String.raw`'\u0080'`,
      "'é'",
      "'ÿ'",
      "'Ā'",
      "'€'",
      "'한'",
      "'😀'",
      String.raw`'e\u0301'`,
    ])
    const values = await run(
      [
        F,
        ...charRows.flatMap(({ char }) => [
          `console.log([...${char}].map((ch) => 'U+' + ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')).join(' '));`,
          `console.log(f(() => btoa(${char})));`,
          `console.log(btoa(String.fromCharCode(...new TextEncoder().encode(${char}))));`,
        ]),
      ].join('\n'),
      'js',
    )
    expect(values).toEqual(charRows.flatMap((x) => [x.point, x.btoa, x.utf8]))
  }, 30_000)

  it('입력 표 15행의 atob와 fromBase64가 실행 결과와 같다', async () => {
    expect(atobRows.map((x) => x.input)).toEqual([
      "'YQ=='",
      "'YWE='",
      "'YQ'",
      "'YQ='",
      "'YR=='",
      String.raw`' Y\nQ '`,
      String.raw`'Y\u00a0Q'`,
      "'Y'",
      "'YWJj'",
      "'YWJjZA'",
      "'YWJj='",
      "'YQ==YQ=='",
      "'YWE/'",
      "'YWE_'",
      "''",
    ])
    const values = await run(
      [
        F,
        ...atobRows.flatMap(({ input }) => [
          `console.log(f(() => JSON.stringify(atob(${input}))));`,
          `console.log(f(() => JSON.stringify([...Uint8Array.fromBase64(${input})])));`,
        ]),
      ].join('\n'),
      'js',
    )
    expect(values).toEqual(atobRows.flatMap((x) => [x.atob, x.bytes]))
  }, 30_000)

  it('바이트 표 10행의 decode와 fatal이 실행 결과와 같다', async () => {
    expect(byteRows.map((x) => x.bytes)).toEqual([
      '41',
      'ed 95 9c',
      'ed 95',
      'ed 95 41',
      '95 9c',
      'ff',
      'c0 80',
      'ed a0 bd',
      'f0 9f 98 80',
      'f0 9f 98',
    ])
    const values = await run(
      [
        F,
        ...byteRows.flatMap((row) => {
          const array = `new Uint8Array([${row.bytes
            .split(' ')
            .map((x) => `0x${x}`)
            .join(', ')}])`
          return [
            `console.log(JSON.stringify(new TextDecoder().decode(${array})));`,
            `console.log(f(() => JSON.stringify(new TextDecoder('utf-8', { fatal: true }).decode(${array}))));`,
          ]
        }),
      ].join('\n'),
      'js',
    )
    expect(values).toEqual(byteRows.flatMap((x) => [x.text, x.fatal]))
  }, 30_000)

  it('확인용 코드 23개의 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    const names = Object.keys(CONFIRM_CODE) as ConfirmName[]
    expect(names).toHaveLength(23)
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
})
