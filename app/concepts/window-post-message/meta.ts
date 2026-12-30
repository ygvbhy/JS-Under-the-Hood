import type { ConceptMeta } from '~/lib/concepts'

const HTML = 'https://html.spec.whatwg.org/multipage/'
const MDN = 'https://developer.mozilla.org/'

export const concept = {
  slug: 'window-post-message',
  title: 'window.postMessage: 받는 쪽 주소가 틀리면 왜 오류 없이 사라질까',
  summary:
    'postMessage의 둘째 인수는 받는 문서의 출처와 메시지를 전달할 때 비교하고, 다르면 조용히 버립니다. 받는 쪽이 origin과 source로 보낸 쪽을 확인하는 방법과 iframe이 열리기 전에 보낸 메시지를 HTML 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 414,
  tags: [
    'postMessage',
    'window.postMessage',
    'targetOrigin',
    'message 이벤트',
    'event.origin',
    'event.source',
    'iframe',
    'sandbox',
    '출처',
    'origin',
    '교차 출처',
    '창 사이 통신',
  ],
  goals: [
    '받는 쪽 출처가 맞지 않을 때와 주소로 읽을 수 없을 때의 결과를 구분할 수 있다.',
    '둘째 인수로 적은 값마다 메시지가 전달되는지 예측할 수 있다.',
    '받은 메시지의 출처와 보낸 창을 확인하는 코드를 설명할 수 있다.',
    '어느 창에 메시지가 가는지 예측할 수 있다.',
    'iframe이 열리기 전에 보낸 메시지를 놓치는 이유와 막는 방법을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '이벤트 루프와 태스크 큐', slug: 'event-loop' },
    { label: '상대 주소', slug: 'relative-url' },
  ],
  related: [
    'event-loop',
    'relative-url',
    'web-worker',
    'structured-clone',
    'dom-exception',
    'error-handling',
    'realm',
  ],
  examples: [
    {
      id: 'drop',
      file: 'drop.html',
      runtime: 'browser',
      settleMs: 800,
      expectedOutput: ['오류 없음', '받음 둘'],
    },
    {
      id: 'target',
      file: 'target.html',
      runtime: 'browser',
      expectedOutput: [
        'example.test SyntaxError',
        '받음 http://example.test/any/path',
        '받음 /',
        '받음 *',
      ],
    },
    {
      id: 'origin',
      file: 'origin.html',
      runtime: 'browser',
      settleMs: 800,
      expectedOutput: ['"null" false', 'true false'],
    },
    {
      id: 'whose',
      file: 'whose.html',
      runtime: 'browser',
      settleMs: 800,
      expectedOutput: ['부모: 나', '부모: 자식이 받은 가'],
    },
    {
      id: 'ready',
      file: 'ready.html',
      runtime: 'browser',
      resources: [{ path: '/child.js', file: 'child.js', delayMs: 100 }],
      settleMs: 800,
      expectedOutput: ['준비됨', '받음 둘'],
    },
    {
      id: 'check',
      file: 'check.html',
      runtime: 'browser',
      expectedOutput: ['true true true', 'false true true', 'false false true'],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-30에 받은 WHATWG HTML 표준입니다. 예제 5, 출처가 여러 개 필요한 확인용 코드, 콘솔 경고, iframe과 출처 표는 Chromium에서만 확인했고 나머지는 macOS의 WebKit에서도 같았습니다. Firefox는 확인하지 않았습니다.',
    'window.open으로 연 창과 opener, MessageChannel과 BroadcastChannel, transfer로 옮기기, messageerror 이벤트, document.domain, 서비스 워커의 메시지, about:blank나 localhost:3000처럼 읽을 수는 있지만 출처가 불투명한 주소를 둘째 인수로 주기는 다루지 않습니다.',
    '받는 쪽 출처가 다를 때 콘솔에 경고가 남는 것은 Chromium의 동작이고 표준이 정한 것이 아닙니다.',
    '받는 쪽 출처를 비교하는 때가 메시지를 전달할 때라는 설명은 표준의 단계를 근거로 적은 것이고, 예제의 실행 결과로 가린 것이 아닙니다.',
    '예제 5는 자식 스크립트 파일의 응답을 100ms 늦춥니다. 늦추지 않고 실행해도 Chromium에서 출력이 같았습니다.',
    '본문의 "부른 쪽"과 "부른 코드의 창"은 표준의 incumbent settings object를 가리키고, 보통 postMessage를 호출한 스크립트의 창과 같습니다.',
    '표준에서는 보낼 때의 문서가 다른 문서로 바뀌면 메시지를 전달하는 태스크가 실행되지 않습니다. Chromium에서는 부하를 줬을 때, 부모가 iframe의 창에 직접 단 리스너에 문서가 막 바뀐 뒤 이벤트가 온 경우가 드물게 있었습니다. 새 문서의 스크립트가 단 리스너가 받은 적은 없었습니다.',
    '표준은 보낸 쪽의 출처와 데이터의 모양을 확인하라고 권하고, 이 확인만으로 안전이 보장되지는 않습니다.',
    '태스크는 이벤트 루프와 태스크 큐 개념, 직렬화는 Web Worker와 structuredClone 개념, 출처를 이루는 스킴과 호스트는 상대 주소 개념, DOMException은 DOMException 개념, try...catch는 try/catch/finally 개념에서 다룹니다.',
    '책 범위 밖의 주제이며, postMessage, iframe, console은 ECMAScript가 아니라 브라우저가 제공하는 API입니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — window.postMessage의 단계',
      url: `${HTML}web-messaging.html#window-post-message-steps`,
    },
    { label: 'WHATWG HTML — Authors', url: `${HTML}web-messaging.html#authors` },
    { label: 'WHATWG HTML — Opaque origin', url: `${HTML}browsers.html#concept-origin-opaque` },
    {
      label: 'WHATWG HTML — MessageEvent의 origin',
      url: `${HTML}comms.html#dom-messageevent-origin`,
    },
    {
      label: 'WHATWG HTML — iframe의 sandbox 속성',
      url: `${HTML}iframe-embed-object.html#attr-iframe-sandbox`,
    },
    { label: 'MDN — Window: postMessage()', url: `${MDN}ko/docs/Web/API/Window/postMessage` },
    { label: 'MDN — MessageEvent', url: `${MDN}ko/docs/Web/API/MessageEvent` },
    {
      label: 'MDN — MessageEvent의 origin(영어)',
      url: `${MDN}en-US/docs/Web/API/MessageEvent/origin`,
    },
  ],
  reviewedAt: '2026-12-30',
} satisfies ConceptMeta
