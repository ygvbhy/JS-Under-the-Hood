import type { ConceptMeta } from '~/lib/concepts'

const URL_STANDARD = 'https://url.spec.whatwg.org/'
const HTML = 'https://html.spec.whatwg.org/multipage/'
const DOM = 'https://dom.spec.whatwg.org/'
const MDN = 'https://developer.mozilla.org/'

export const concept = {
  slug: 'relative-url',
  title: '상대 주소: 기준이 /a/b일 때 c는 왜 /a/b/c가 아니라 /a/c일까',
  summary:
    'c처럼 이름으로 시작하는 상대 주소는 기준 주소의 경로에서 마지막 항목을 뺀 자리에 붙습니다. 끝의 /, ..과 //, ?와 #, 기준 주소가 없을 때의 오류, base 요소가 바꾸는 것을 URL·HTML 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 412,
  tags: [
    '상대 주소',
    '상대 경로',
    '상대 URL',
    '절대 주소',
    '기준 주소',
    'base URL',
    'new URL',
    'URL.canParse',
    'base 태그',
    'document.baseURI',
    '슬래시',
    'trailing slash',
  ],
  goals: [
    '기준 주소의 끝에 /가 있을 때와 없을 때의 결과를 예측할 수 있다.',
    '입력의 시작을 보고 기준에서 무엇을 가져오는지 설명할 수 있다.',
    '기준 주소가 필요한 경우와 오류가 나는 경우를 구분할 수 있다.',
    '링크, 요청, new URL이 어떤 기준을 쓰는지 구분할 수 있다.',
    'base 요소가 바꾸는 것과 바꾸지 않는 것을 예측할 수 있다.',
  ],
  prerequisites: [{ label: 'HTML 어트리뷰트와 DOM 프로퍼티', slug: 'html-attribute-dom-property' }],
  related: [
    'html-attribute-dom-property',
    'web-worker',
    'fetch',
    'url-search-params',
    'error-handling',
    'es-modules',
  ],
  examples: [
    {
      id: 'slash',
      file: 'slash.html',
      runtime: 'browser',
      expectedOutput: ['/a/c', '/a/b/c', '/a/c'],
    },
    {
      id: 'start',
      file: 'start.html',
      runtime: 'browser',
      expectedOutput: ['http://example.test/c', 'http://c/d', 'https://c/d'],
    },
    {
      id: 'query',
      file: 'query.html',
      runtime: 'browser',
      expectedOutput: [
        '["/a/b","",""]',
        '["/a/b","?y=2",""]',
        '["/a/b","?x=/p/q","#k"]',
        '["/a/b","?x=/p/q",""]',
      ],
    },
    {
      id: 'dots',
      file: 'dots.html',
      runtime: 'browser',
      expectedOutput: ['/a/b/d', '/a/d', '/a/', '/d'],
    },
    {
      id: 'nobase',
      file: 'nobase.html',
      runtime: 'browser',
      expectedOutput: [
        'TypeError',
        'TypeError',
        'TypeError',
        'http://example.test/a/example.test/c',
        'localhost:3000/c',
      ],
    },
    {
      id: 'base',
      file: 'base.html',
      runtime: 'browser',
      expectedOutput: [
        'http://example.test/ http://example.test/x/y',
        'http://example.test/x/c http://example.test/x/y#top',
        'http://example.test/c',
        'http://example.test/x/c',
      ],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-29에 받은 WHATWG URL·HTML 표준입니다. 예제와 표는 macOS의 WebKit에서도 같았고, 주소가 여러 개 필요한 확인용 코드 열넷은 Chromium에서만 확인했습니다. Firefox는 확인하지 않았습니다.',
    '호스트와 IP 주소를 읽는 규칙, 포트와 사용자 정보, 퍼센트 표기로 바꾸는 규칙, file:·data:·mailto: 주소를 기준으로 쓰기, URL의 프로퍼티에 대입하기, import map, <base>의 target과 CSP의 base-uri, 읽을 수 없는 주소를 적은 <base>, src 없는 iframe의 기준 주소는 다루지 않습니다.',
    "new URL(…).pathname.slice(1).split('/')은 표준의 경로 목록을 흉내 낸 것이고, 표준 안의 목록을 직접 읽은 것은 아닙니다.",
    '문서의 기준 주소는 http로 연 보통 문서를 기준으로 설명합니다.',
    '스크립트, 워커, CSS 파일의 주소가 기준이라는 설명은 그 파일의 요청이 리디렉션되지 않을 때입니다. 리디렉션되면 요청한 주소가 아니라 마지막에 응답한 주소가 기준입니다(Chromium 156에서 확인).',
    'try...catch와 e.name은 try/catch/finally 개념, 쿼리 안의 이름과 값은 URLSearchParams 개념, fetch는 fetch 개념, 모듈 지정자는 ES 모듈 개념에서 다룹니다.',
    '책 범위 밖의 주제이며, URL, 링크, fetch, console은 ECMAScript가 아니라 브라우저(ECMAScript 명세가 말하는 호스트 환경)가 제공하는 API입니다.',
  ],
  references: [
    { label: 'WHATWG URL — relative state', url: `${URL_STANDARD}#relative-state` },
    { label: 'WHATWG URL — 경로 줄이기(shorten)', url: `${URL_STANDARD}#shorten-a-urls-path` },
    { label: 'WHATWG URL — path state', url: `${URL_STANDARD}#path-state` },
    { label: 'WHATWG URL — API URL parser', url: `${URL_STANDARD}#api-url-parser` },
    {
      label: 'WHATWG HTML — form의 action',
      url: `${HTML}form-control-infrastructure.html#dom-fs-action`,
    },
    {
      label: 'WHATWG HTML — 문서의 기준 주소',
      url: `${HTML}urls-and-fetching.html#document-base-url`,
    },
    { label: 'WHATWG HTML — base 요소', url: `${HTML}semantics.html#the-base-element` },
    { label: 'WHATWG HTML — API base URL', url: `${HTML}webappapis.html#api-base-url` },
    { label: 'WHATWG DOM — baseURI', url: `${DOM}#dom-node-baseuri` },
    { label: 'MDN — URL() 생성자', url: `${MDN}ko/docs/Web/API/URL/URL` },
    { label: 'MDN — base 요소', url: `${MDN}ko/docs/Web/HTML/Reference/Elements/base` },
    {
      label: 'MDN — 상대 참조 해석하기(영어)',
      url: `${MDN}en-US/docs/Web/API/URL_API/Resolving_relative_references`,
    },
  ],
  reviewedAt: '2026-12-30',
} satisfies ConceptMeta
