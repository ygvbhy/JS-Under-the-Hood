import type { ConceptMeta } from '~/lib/concepts'

const DOM = 'https://dom.spec.whatwg.org/#'
const FETCH = 'https://fetch.spec.whatwg.org/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/API/'

export const concept = {
  slug: 'abort-controller',
  title:
    'AbortController: 응답을 받은 뒤 abort()하면 왜 fetch 프로미스가 아니라 본문 읽기만 실패할까',
  summary:
    '응답을 받은 뒤(fetch 프로미스가 이행된 뒤) abort()하면 프로미스는 그대로이고 아직 다 읽지 않은 본문 읽기만 그 사유로 거부됩니다. pending일 때의 중단, 리스너의 signal 옵션, 한 번만 일어나는 abort도 Chromium에서 확인합니다.',
  category: 'async',
  order: 446,
  tags: [
    'AbortController',
    'AbortSignal',
    'abort',
    'AbortError',
    'signal',
    'fetch 중단',
    '리스너 제거',
    'abort 이벤트',
    'abort reason',
  ],
  goals: [
    'AbortController의 abort()가 signal에 사유를 정하고 abort 이벤트를 한 번 동기로 보낸다는 것과, 이미 중단된 signal에 다시 abort해도 사유와 이벤트가 바뀌지 않는다는 것을 설명할 수 있다.',
    'fetch 프로미스가 아직 pending일 때 중단하면 프로미스가 abort() 호출 안에서 그 사유로 거부되고, 이미 중단된 signal이면 요청을 보내는 단계로 가지 않고 거부된다는 것을 예측할 수 있다.',
    'fetch 프로미스가 이행된 뒤에 중단하면 프로미스는 그대로이고, 본문을 아직 다 읽지 않았으면 본문 읽기가 그 사유로 거부된다는 것을 설명할 수 있다.',
    '중단 시점에 따라 fetch 프로미스와 본문 읽기가 각각 어떻게 되는지 구분할 수 있다.',
    'addEventListener의 signal 옵션이 중단 때 그 리스너를 제거하고, 이미 중단된 signal로는 리스너를 추가하지 않는다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: 'fetch', slug: 'fetch' },
    { label: '프로미스', slug: 'promise' },
    { label: '마이크로태스크 큐', slug: 'microtask-queue' },
    { label: '이벤트 전파와 위임', slug: 'event-propagation-delegation' },
    { label: '타이머', slug: 'timers' },
  ],
  related: [
    'fetch',
    'promise',
    'microtask-queue',
    'event-propagation-delegation',
    'prevent-default-stop-propagation',
    'timers',
    'dom-exception',
  ],
  examples: [
    {
      id: 'pre-aborted',
      file: 'pre-aborted.js',
      runtime: 'browser',
      expectedOutput: ['true AbortError stop', '1 AbortError true true', '2 string true'],
    },
    {
      id: 'in-flight',
      file: 'in-flight.js',
      runtime: 'browser',
      resources: [{ path: '/data.json', file: 'data.json', delayMs: 500 }],
      settleMs: 800,
      expectedOutput: ['abort true', 'rejected AbortError true', 'microtask'],
    },
    {
      id: 'after-response',
      file: 'after-response.js',
      runtime: 'browser',
      resources: [{ path: '/data.json', file: 'data.json' }],
      expectedOutput: ['fulfilled 200', 'json rejected AbortError true', 'p fulfilled 200'],
    },
    {
      id: 'listener-signal',
      file: 'listener-signal.html',
      runtime: 'browser',
      expectedOutput: ['count 1 2', 'late 0'],
    },
    {
      id: 'abort-event',
      file: 'abort-event.js',
      runtime: 'browser',
      expectedOutput: ['event first, after', 'first'],
    },
  ],
  simplifications: [
    '예제는 Playwright Chromium에서 실행한 결과이고 문서 주소는 http://example.test/입니다. 가짜 서버가 /data.json에 {"n":1}을 상태 200으로 응답합니다. 예제 2는 응답을 500ms 늦추고 100ms 뒤에 중단하는데, 이 지연은 예제 코드에 보이지 않는 숨은 조건이며 정확한 ms는 주장하지 않습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API이고, 예제 4의 click()이 일으키는 이벤트는 isTrusted가 false인 합성 이벤트입니다.',
    'AbortSignal.timeout과 AbortSignal.any, throwIfAborted, 요청 본문(업로드) 취소, 서비스 워커, 스트림 API, response.clone()과 중단, 다른 API의 signal 지원, 같은 함수를 signal과 함께 다시 등록하는 경우는 다루지 않습니다. 이미 거부된 fetch 프로미스(예: 네트워크 오류로 거부된 경우)에 abort하는 경우도 다루지 않으며, 그 프로미스도 같은 프로미스 규칙으로 바뀌지 않습니다. 중단이 네트워크 연결을 실제로 끊는지도 다루지 않습니다.',
    'fetch는 넘긴 signal을 따르는 요청 자신의 signal(표준의 dependent signal)에 중단 단계를 걸어 둡니다. 본문은 이를 "넘긴 signal에 건다"로 줄여 썼습니다. 거부 값이 넘긴 signal의 사유와 같은 값인 것도 이 signal이 사유를 그대로 받기 때문입니다. abort 이벤트를 먼저 보내고 요청 signal의 중단 단계를 나중에 실행하는 순서는 다루지 않습니다.',
    '요청 직후에 동기로 abort하는 예제는 쓰지 않았습니다. 요청이 실행기의 가짜 서버에 도착하는지가 실행마다 달라, 실행기가 요청되지 않은 리소스로 실패하는 경우가 있었기 때문입니다. 표준에서는 그때도 fetch 프로미스가 아직 pending이므로 사유로 거부됩니다. 네트워크 응답이 도착했지만 프로미스가 아직 이행되지 않은 때의 중단도 예제로 만들지 않고 표준 문장으로만 밝힙니다.',
    'DOMException은 DOMException 개념에서, 프로미스의 상태와 이행·거부 규칙은 프로미스 개념에서, 마이크로태스크의 실행 순서는 마이크로태스크 큐 개념에서 다룹니다.',
    '표준 링크는 WHATWG 리빙 스탠더드이고 인용은 2026-12-11에 읽은 문장입니다. "no-op" 문장은 표준의 규범 단계가 아니라 비규범 note입니다.',
  ],
  references: [
    { label: 'DOM 표준 — AbortController', url: `${DOM}interface-abortcontroller` },
    { label: 'DOM 표준 — AbortSignal', url: `${DOM}interface-AbortSignal` },
    { label: 'DOM 표준 — signal abort', url: `${DOM}abortsignal-signal-abort` },
    { label: 'DOM 표준 — add an event listener', url: `${DOM}add-an-event-listener` },
    { label: 'Fetch 표준 — fetch() 메서드', url: `${FETCH}dom-global-fetch` },
    { label: 'Fetch 표준 — abort a fetch() call', url: `${FETCH}abort-fetch` },
    { label: 'MDN — AbortController', url: `${MDN}AbortController` },
    { label: 'MDN — AbortSignal', url: `${MDN}AbortSignal` },
    {
      label: 'MDN — EventTarget.addEventListener()의 signal 옵션',
      url: `${MDN}EventTarget/addEventListener#signal`,
    },
  ],
  reviewedAt: '2026-12-11',
} satisfies ConceptMeta
