import type { ConceptMeta } from '~/lib/concepts'

const RFC = 'https://httpwg.org/specs/rfc6265.html'
const DRAFT = 'https://datatracker.ietf.org/doc/html/draft-ietf-httpbis-rfc6265bis-22'
const MDN = 'https://developer.mozilla.org/'

export const concept = {
  slug: 'document-cookie',
  title: 'document.cookie: 대입했는데 왜 앞의 쿠키가 지워지지 않을까',
  summary:
    'document.cookie에 한 번 대입하면 많아야 쿠키 하나가 저장되거나 지워지고, 이름이 다른 쿠키는 바뀌지 않습니다. 한 번에 하나만 저장되는 것, 속성과 HttpOnly 쿠키가 읽히지 않는 것, 도메인과 경로를 맞춰 지우는 방법을 쿠키 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 449,
  tags: [
    'document.cookie',
    '쿠키',
    'cookie',
    'Max-Age',
    'Path',
    'Domain',
    'HttpOnly',
    'Secure',
    'encodeURIComponent',
  ],
  goals: [
    '쿠키를 대입한 뒤에 읽히는 쿠키를 예측할 수 있다.',
    '한 번의 대입에서 저장되는 부분을 구분할 수 있다.',
    '읽히지 않는 쿠키와 저장되지 않은 쿠키를 구분할 수 있다.',
    '쿠키를 지우는 대입을 쓸 수 있다.',
    '특수 문자가 든 값을 넣고 읽는 방법을 고를 수 있다.',
  ],
  prerequisites: [
    { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
    { label: 'localStorage', slug: 'local-storage' },
  ],
  related: ['local-storage', 'property-attributes', 'global-object', 'dom-exception'],
  examples: [
    {
      id: 'assign',
      file: 'assign.html',
      runtime: 'browser',
      expectedOutput: ['lang=ko', 'lang=ko; theme=dark', 'lang=ko; theme=light'],
    },
    {
      id: 'one-pair',
      file: 'one-pair.html',
      runtime: 'browser',
      expectedOutput: ['lang=ko', 'lang=ko; theme=dark'],
    },
    {
      id: 'attributes',
      file: 'attributes.html',
      runtime: 'browser',
      expectedOutput: ['lang=ko'],
    },
    {
      id: 'remove',
      file: 'remove.html',
      runtime: 'browser',
      expectedOutput: ['[lang=ko; theme=dark]', '[lang=ko; theme=]', '[lang=ko]'],
    },
    {
      id: 'same-name',
      file: 'same-name.html',
      runtime: 'browser',
      expectedOutput: ['[lang=ko; lang=en]', '[lang=ko]', '[lang=ko]', '[]'],
    },
    {
      id: 'read',
      file: 'read.html',
      runtime: 'browser',
      expectedOutput: ['memo=a', 'memo=a%3Bb%3Dc', 'a;b=c null'],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-29에 받은 WHATWG HTML 표준, RFC 6265, 그 개정 초안 22판(draft-ietf-httpbis-rfc6265bis-22)입니다. macOS의 WebKit(Safari 27.3.1과 같은 버전)에서는 순서와 기본 동작 일부만 확인했고, 예제 전체를 다른 브라우저에서 실행하지는 않았습니다.',
    'SameSite와 다른 사이트 요청에 쿠키가 실리는 규칙, 제3자 쿠키와 쿠키 분할, 서버의 Set-Cookie 형식, __Host-와 __Secure- 접두사, 쿠키 개수의 한도와 브라우저가 쿠키를 지우는 때, 수명의 상한, Expires에 쓰는 날짜 형식, Cookie Store API, 보안 조언은 다루지 않습니다.',
    '이 페이지에 나오는 규칙 가운데 Domain을 적었는지로 쿠키를 구분하는 것, 안전하지 않은 문서에서 대입한 Secure 쿠키를 무시하는 것과 있던 Secure 쿠키를 바꾸지 못하는 것, 이름 없는 쿠키, 이름과 값의 4096바이트 한도는 개정 초안에만 있고 RFC 6265는 다릅니다.',
    'Chromium 결과가 표준과 다른 곳을 본문에서 밝힙니다. 이미 있는 쿠키에 다른 값을 다시 대입한 뒤의 순서는 쿠키 표준이 권하는 순서와 다르고, 주소가 about:blank인 iframe에서는 HTML 표준과 달리 쿠키가 읽힙니다.',
    '예제 실행 환경에서는 응답 헤더를 정할 수 없고 문서의 경로를 바꿀 수 없어, 서버가 만든 쿠키와 다른 경로의 문서는 확인용 코드로 따로 확인했습니다.',
    'encodeURIComponent와 decodeURIComponent, 잘못된 입력에 대한 decodeURIComponent의 오류는 전역 객체 개념에서, 접근자 프로퍼티는 프로퍼티 어트리뷰트와 접근자 개념에서 다룹니다.',
    'document.cookie와 console은 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API이며, 책 범위 밖의 주제입니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — document.cookie',
      url: 'https://html.spec.whatwg.org/multipage/dom.html#dom-document-cookie',
    },
    { label: 'RFC 6265 — Storage Model', url: `${RFC}#storage-model` },
    { label: 'RFC 6265 — Cookie 헤더', url: `${RFC}#cookie` },
    { label: '개정 초안 22판 — Set-Cookie 해석', url: `${DRAFT}#section-5.6` },
    { label: '개정 초안 22판 — Storage Model', url: `${DRAFT}#section-5.7` },
    { label: '개정 초안 22판 — 쿠키 문자열을 만드는 규칙', url: `${DRAFT}#section-5.8.3` },
    { label: 'MDN — Document.cookie(영어)', url: `${MDN}en-US/docs/Web/API/Document/cookie` },
    { label: 'MDN — HTTP 쿠키', url: `${MDN}ko/docs/Web/HTTP/Guides/Cookies` },
    { label: 'MDN — Set-Cookie', url: `${MDN}ko/docs/Web/HTTP/Reference/Headers/Set-Cookie` },
  ],
  reviewedAt: '2026-12-29',
} satisfies ConceptMeta
