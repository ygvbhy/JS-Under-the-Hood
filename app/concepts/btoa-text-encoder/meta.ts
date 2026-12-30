import type { ConceptMeta } from '~/lib/concepts'

const HTML = 'https://html.spec.whatwg.org/multipage/'
const INFRA = 'https://infra.spec.whatwg.org/'
const ENCODING = 'https://encoding.spec.whatwg.org/'
const RFC = 'https://www.rfc-editor.org/rfc/'
const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/'

export const concept = {
  slug: 'btoa-text-encoder',
  title: "btoa와 TextEncoder: btoa('한글')은 왜 오류일까",
  summary:
    'btoa는 글자 하나를 바이트 하나로 보므로 U+00FF보다 큰 글자가 있으면 오류를 냅니다. TextEncoder로 UTF-8 바이트를 만들어 base64로 적고, atob와 TextDecoder로 되돌리는 과정을 HTML·Encoding 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 413,
  tags: [
    'btoa',
    'atob',
    'base64',
    'base64url',
    'TextEncoder',
    'TextDecoder',
    'UTF-8',
    '인코딩',
    '디코딩',
    '바이트',
    '한글 깨짐',
    'toBase64',
  ],
  goals: [
    'btoa가 오류를 내는 글자와 내지 않는 글자를 구분할 수 있다.',
    '글자를 UTF-8 바이트로 바꿔 base64로 적고 되돌리는 순서를 설명할 수 있다.',
    'atob가 받는 입력과 오류를 내는 입력을 예측할 수 있다.',
    '나뉜 바이트를 디코드할 때 글자가 깨지는 이유와 막는 방법을 설명할 수 있다.',
    '바이트를 글자로 읽어 두면 안 되는 경우를 구분할 수 있다.',
  ],
  prerequisites: [
    { label: '문자열 길이와 UTF-16', slug: 'string-utf16' },
    { label: 'TypedArray', slug: 'typed-array' },
  ],
  related: [
    'string-utf16',
    'typed-array',
    'url-search-params',
    'spread-destructuring',
    'error-handling',
    'dom-exception',
  ],
  examples: [
    {
      id: 'limit',
      file: 'limit.html',
      runtime: 'browser',
      expectedOutput: ['QQ==', '6Q==', 'InvalidCharacterError', 'InvalidCharacterError'],
    },
    {
      id: 'utf8',
      file: 'utf8.html',
      runtime: 'browser',
      expectedOutput: ['2 6', '237 149 156 234 184 128', '6 7ZWc6riA'],
    },
    {
      id: 'decode',
      file: 'decode.html',
      runtime: 'browser',
      expectedOutput: ['6 false', '6 true'],
    },
    {
      id: 'forgiving',
      file: 'forgiving.html',
      runtime: 'browser',
      expectedOutput: ['aa', 'a', 'InvalidCharacterError', 'a', 'InvalidCharacterError'],
    },
    {
      id: 'stream',
      file: 'stream.html',
      runtime: 'browser',
      expectedOutput: ['["�","��","��"]', '["","한","글"]'],
    },
    {
      id: 'binary',
      file: 'binary.html',
      runtime: 'browser',
      expectedOutput: ['72 105 239 191 189', '72 105 255', 'TypeError'],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-30에 받은 WHATWG HTML·Infra·Encoding 표준, RFC 4648, ECMAScript 명세 초안입니다. 예제·표·확인용 코드는 macOS의 WebKit에서도 같았고, Firefox는 확인하지 않았습니다.',
    'UTF-8이 아닌 인코딩으로 디코드하기, TextDecoderStream과 TextEncoderStream, encodeInto와 setFromBase64, data: 주소, Blob과 FileReader, Node의 Buffer, unescape를 쓰는 옛 방법, JWT의 구조는 다루지 않습니다.',
    '바이너리 문자열(binary string)은 MDN이 쓰는 이름입니다. WHATWG Infra 표준은 이런 문자열을 isomorphic string이라고 하고, 바이트와 서로 바꾸는 것을 isomorphic encode와 isomorphic decode라고 부릅니다.',
    '함수 호출 하나에 넘길 수 있는 인수의 개수는 ECMAScript 명세가 정하지 않고 엔진과 호출 상황에 따라 다릅니다.',
    'toBase64와 fromBase64는 ES2026의 기능이고 Chrome과 Edge 140, Safari 18.2, Firefox 133, Node 25부터 있습니다(2026-12-30에 본 MDN의 호환성 표).',
    '스프레드는 스프레드와 디스트럭처링 개념, Uint8Array는 TypedArray 개념, 코드 유닛은 문자열 길이와 UTF-16 개념, try...catch는 try/catch/finally 개념, DOMException은 DOMException 개념에서 다룹니다.',
    '책 범위 밖의 주제이며, btoa, atob, TextEncoder, TextDecoder, console은 ECMAScript가 아니라 브라우저가 제공하는 API입니다. Node도 같은 이름의 API를 제공하지만 이 페이지의 결과는 Chromium의 것입니다.',
  ],
  references: [
    { label: 'WHATWG HTML — btoa', url: `${HTML}webappapis.html#dom-btoa` },
    { label: 'WHATWG HTML — atob', url: `${HTML}webappapis.html#dom-atob` },
    { label: 'WHATWG Infra — forgiving-base64 decode', url: `${INFRA}#forgiving-base64-decode` },
    { label: 'WHATWG Encoding — TextEncoder의 encode', url: `${ENCODING}#dom-textencoder-encode` },
    { label: 'WHATWG Encoding — TextDecoder의 decode', url: `${ENCODING}#dom-textdecoder-decode` },
    { label: 'WHATWG Encoding — UTF-8 decoder', url: `${ENCODING}#utf-8-decoder` },
    { label: 'RFC 4648 — Base 64', url: `${RFC}rfc4648.html#section-4` },
    {
      label: 'ECMAScript 명세 — Uint8Array.prototype.toBase64',
      url: `${SPEC}sec-uint8array.prototype.tobase64`,
    },
    {
      label: 'ECMAScript 명세 — Uint8Array.fromBase64',
      url: `${SPEC}sec-uint8array.frombase64`,
    },
    { label: 'MDN — btoa()', url: `${MDN}ko/docs/Web/API/Window/btoa` },
    { label: 'MDN — atob()', url: `${MDN}ko/docs/Web/API/Window/atob` },
    {
      label: 'MDN — TextDecoder의 decode()(영어)',
      url: `${MDN}en-US/docs/Web/API/TextDecoder/decode`,
    },
    {
      label: 'MDN — Uint8Array.prototype.toBase64()(영어)',
      url: `${MDN}en-US/docs/Web/JavaScript/Reference/Global_Objects/Uint8Array/toBase64`,
    },
  ],
  reviewedAt: '2026-12-30',
} satisfies ConceptMeta
