import type { ConceptMeta } from '~/lib/concepts'

const URL_STANDARD = 'https://url.spec.whatwg.org/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/'

export const concept = {
  slug: 'url-search-params',
  title: "URLSearchParams: 'q=a+b'를 읽으면 왜 '+'가 공백이 될까",
  summary:
    'URLSearchParams는 쿼리의 +를 공백으로 읽고, 공백을 +로 씁니다. decodeURIComponent와 다른 점, url.search의 %20이 +로 바뀌는 때, 같은 이름의 여러 값과 잘못된 % 표기를 읽는 규칙을 URL 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 447,
  tags: [
    'URLSearchParams',
    'URL',
    'searchParams',
    '쿼리 문자열',
    'query string',
    '퍼센트 인코딩',
    'application/x-www-form-urlencoded',
    'encodeURIComponent',
    'decodeURIComponent',
    '%20',
    'getAll',
  ],
  goals: [
    '쿼리의 +와 %2B가 각각 무엇으로 읽히는지 형식의 규칙으로 설명할 수 있다.',
    '값에 +나 &가 들어 있을 때 깨지지 않게 쿼리를 만드는 방법을 선택할 수 있다.',
    'searchParams를 바꿀 때 주소의 쿼리 표기가 어떻게 바뀌는지 예측할 수 있다.',
    '같은 이름의 여러 값과 잘못된 % 표기를 읽은 결과를 예측할 수 있다.',
  ],
  prerequisites: [{ label: '전역 객체', slug: 'global-object' }],
  related: [
    'global-object',
    'iterable-for-of',
    'fetch',
    'error-handling',
    'form-data',
    'relative-url',
  ],
  examples: [
    {
      id: 'plus',
      file: 'plus.html',
      runtime: 'browser',
      expectedOutput: ['a b', 'a b', 'a+b', 'a+b'],
    },
    {
      id: 'write',
      file: 'write.html',
      runtime: 'browser',
      expectedOutput: ['C___', 'C++_&_D', 'C++_&_D', 'q=C%2B%2B+%26+D'],
    },
    {
      id: 'rewrite',
      file: 'rewrite.html',
      runtime: 'browser',
      expectedOutput: ['?q=a%20b&x=~', 'a b ?q=a%20b&x=~', '?q=a+b&x=%7E&r=1', '?q=a+b'],
    },
    {
      id: 'multi',
      file: 'multi.html',
      runtime: 'browser',
      expectedOutput: ['a ["a","b"] 3', 't=a&u=c&t=b&t=d', 't=x&u=c', 'null u=c'],
    },
    {
      id: 'malformed',
      file: 'malformed.html',
      runtime: 'browser',
      expectedOutput: ['100% %zz', '3 fffd', 'q=100%25&r=%25zz&s=a%EF%BF%BDb', 'URIError URIError'],
    },
    {
      id: 'link',
      file: 'link.html',
      runtime: 'browser',
      expectedOutput: ['null 1', '?page=1 page=2', '3 2', '?page=2 true'],
    },
  ],
  simplifications: [
    '예제와 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-23에 받은 WHATWG URL·HTML 표준입니다. 다른 브라우저는 확인하지 않았습니다.',
    'URL 파서의 다른 부분(호스트, 경로, 해시), sort, 순회하면서 항목을 지우는 경우, has와 delete의 둘째 인수, fetch의 body로 넘기기, 짝이 맞지 않는 서로게이트, UTF-8이 아닌 문서의 쿼리, 받는 서버가 쿼리를 읽는 규칙은 다루지 않습니다.',
    'URL 파서 가운데 상대 주소를 기준 주소로 읽는 규칙은 상대 주소 개념에서 다룹니다.',
    '주소는 모두 http 주소로 확인했고, special이 아닌 scheme의 주소는 다루지 않습니다.',
    '받는 서버가 쿼리의 +를 공백으로 읽는지는 서버가 정합니다.',
    '예제 2의 show 함수는 이어진 공백을 보이려고 공백을 _로 바꾸는 도구입니다.',
    'try...catch와 e.name은 try/catch/finally 개념에서 다룹니다.',
    'URL, URLSearchParams, console은 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API입니다.',
  ],
  references: [
    {
      label: 'WHATWG URL — application/x-www-form-urlencoded parser',
      url: `${URL_STANDARD}#concept-urlencoded-parser`,
    },
    {
      label: 'WHATWG URL — application/x-www-form-urlencoded serializer',
      url: `${URL_STANDARD}#concept-urlencoded-serializer`,
    },
    {
      label: 'WHATWG URL — application/x-www-form-urlencoded percent-encode set',
      url: `${URL_STANDARD}#application-x-www-form-urlencoded-percent-encode-set`,
    },
    { label: 'WHATWG URL — percent-decode', url: `${URL_STANDARD}#percent-decode` },
    {
      label: 'WHATWG URL — URLSearchParams 초기화',
      url: `${URL_STANDARD}#urlsearchparams-initialize`,
    },
    {
      label: 'WHATWG URL — URLSearchParams update',
      url: `${URL_STANDARD}#concept-urlsearchparams-update`,
    },
    { label: 'WHATWG URL — search setter', url: `${URL_STANDARD}#dom-url-search` },
    { label: 'WHATWG URL — query state', url: `${URL_STANDARD}#query-state` },
    {
      label: 'WHATWG HTML — form 제출의 Mutate action URL',
      url: 'https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#submit-mutate-action',
    },
    {
      label: 'ECMAScript — decodeURIComponent',
      url: 'https://tc39.es/ecma262/#sec-decodeuricomponent-encodeduricomponent',
    },
    { label: 'MDN — URLSearchParams', url: `${MDN}API/URLSearchParams` },
    {
      label: 'MDN — URLSearchParams() 생성자',
      url: `${MDN}API/URLSearchParams/URLSearchParams`,
    },
    { label: 'MDN — URL.searchParams', url: `${MDN}API/URL/searchParams` },
  ],
  reviewedAt: '2026-12-23',
} satisfies ConceptMeta
