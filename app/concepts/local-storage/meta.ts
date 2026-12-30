import type { ConceptMeta } from '~/lib/concepts'

const STORAGE = 'https://html.spec.whatwg.org/multipage/webstorage.html'
const WEBIDL = 'https://webidl.spec.whatwg.org/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/'

export const concept = {
  slug: 'local-storage',
  title: 'localStorage: 값을 바꾼 창에는 왜 storage 이벤트가 오지 않을까',
  summary:
    'storage 이벤트는 값을 바꾼 localStorage를 가진 창을 빼고, 출처가 같은 나머지 창(다른 탭, iframe, 바깥 창)에 옵니다. 이벤트가 오지 않는 호출, 넣은 값이 문자열로 바뀌는 것, 없는 키를 읽은 결과를 HTML 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 448,
  tags: [
    'localStorage',
    'sessionStorage',
    'storage 이벤트',
    'StorageEvent',
    '웹 스토리지',
    'Web Storage',
    'getItem',
    'setItem',
    'QuotaExceededError',
    'iframe',
    '탭 사이 통신',
  ],
  goals: [
    '값을 바꿨을 때 어느 창에 storage 이벤트가 오는지 예측할 수 있다.',
    'storage 이벤트가 오지 않는 호출을 구분할 수 있다.',
    '불리언과 객체를 저장하고 원래 값으로 읽는 방법을 선택할 수 있다.',
    '없는 키와 length 같은 이름의 키를 읽은 결과를 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '이벤트 루프와 태스크 큐', slug: 'event-loop' },
    { label: 'JSON', slug: 'json' },
  ],
  related: [
    'event-loop',
    'json',
    'realm',
    'type-coercion',
    'error-handling',
    'dom-exception',
    'document-cookie',
    'indexed-db',
  ],
  examples: [
    {
      id: 'other-window',
      file: 'other-window.html',
      runtime: 'browser',
      expectedOutput: ['false dark dark', 'iframe theme null dark'],
    },
    {
      id: 'via-frame',
      file: 'via-frame.html',
      runtime: 'browser',
      expectedOutput: ['false dark dark', 'parent theme null dark'],
    },
    {
      id: 'changes',
      file: 'changes.html',
      runtime: 'browser',
      expectedOutput: [
        'end 0',
        '["n",null,"1"]',
        '["n","1","2"]',
        '["n","2",null]',
        '["a",null,"1"]',
        '["b",null,"2"]',
        '[null,null,null]',
      ],
    },
    {
      id: 'stale',
      file: 'stale.html',
      runtime: 'browser',
      expectedOutput: ['end 2', 'null 1 2', '1 2 2'],
    },
    {
      id: 'strings',
      file: 'strings.html',
      runtime: 'browser',
      expectedOutput: ['string yes no', '[object Object]', '{"name":"kim"}'],
    },
    {
      id: 'access',
      file: 'access.html',
      runtime: 'browser',
      expectedOutput: ['dark dark', 'null undefined', '2 10', 'null SyntaxError'],
    },
  ],
  simplifications: [
    '예제와 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-23에 받은 WHATWG HTML·Web IDL 표준입니다. 다른 브라우저는 확인하지 않았습니다.',
    '저장할 수 있는 양의 정확한 크기, 사생활 보호 모드, 브라우저가 저장한 값을 지우는 때, 다른 사이트 안에 넣은 iframe의 저장소(저장소 분할), 뒤로·앞으로 가기를 위해 보관한 문서(bfcache)의 이벤트, 여러 탭이 동시에 읽고 쓸 때의 경쟁, window.open으로 연 탭의 sessionStorage 상세, 키의 순서, StorageEvent를 직접 만들기, IndexedDB, 보안 조언은 다루지 않습니다.',
    '예제는 한 탭 안의 iframe으로 이벤트를 보입니다. 출처가 같은 다른 탭의 결과는 탭을 여러 개 열어 따로 확인했습니다.',
    'HTML 표준은 storage 이벤트를 보낼 대상을 Storage 객체로 정하므로, 글자대로 읽으면 localStorage를 한 번도 읽지 않은 창은 대상이 아닙니다. Chromium은 storage 리스너만 등록한 창에도 이벤트를 보냈습니다. 예제 1~4에서 이벤트를 받는 창은 모두 자기 localStorage를 먼저 읽습니다.',
    '표준은 Storage 객체를 창이 아니라 문서마다 둡니다. 이 페이지의 예제에서는 창과 문서가 하나씩 짝이라 구분하지 않았습니다.',
    'DOMException의 종류를 name으로 가리는 방법은 DOMException 개념에서, try...catch와 e.name은 try/catch/finally 개념에서 다룹니다. QuotaExceededError는 DOMException을 잇는 파생 인터페이스라는 것까지만 적습니다.',
    '쿠키는 document.cookie 개념에서 다룹니다.',
    'IndexedDB의 트랜잭션은 IndexedDB 개념에서 다룹니다.',
    'localStorage, sessionStorage, storage 이벤트, console은 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API이며, 책 범위 밖의 주제입니다.',
  ],
  references: [
    { label: 'WHATWG HTML — The Storage interface', url: `${STORAGE}#the-storage-interface` },
    { label: 'WHATWG HTML — broadcast storage', url: `${STORAGE}#concept-storage-broadcast` },
    { label: 'WHATWG HTML — setItem()', url: `${STORAGE}#dom-storage-setitem` },
    { label: 'WHATWG HTML — localStorage getter', url: `${STORAGE}#dom-localstorage` },
    {
      label: 'WHATWG HTML — The StorageEvent interface',
      url: `${STORAGE}#the-storageevent-interface`,
    },
    {
      label: 'WHATWG HTML — similar-origin window agent 얻기',
      url: 'https://html.spec.whatwg.org/multipage/webappapis.html#obtain-similar-origin-window-agent',
    },
    {
      label: 'WHATWG HTML — auxiliary browsing context 만들기',
      url: 'https://html.spec.whatwg.org/multipage/document-sequences.html#creating-a-new-auxiliary-browsing-context',
    },
    {
      label: 'Web IDL — named property visibility algorithm',
      url: `${WEBIDL}#dfn-named-property-visibility`,
    },
    {
      label: 'Web IDL — legacy platform object [[Set]]',
      url: `${WEBIDL}#legacy-platform-object-set`,
    },
    { label: 'Web IDL — DOMString으로의 변환', url: `${WEBIDL}#js-DOMString` },
    {
      label: 'WPT — webstorage/storage_builtins(메서드 이름에 대입)',
      url: 'https://github.com/web-platform-tests/wpt/blob/master/webstorage/storage_builtins.window.js',
    },
    { label: 'MDN — Window.localStorage', url: `${MDN}API/Window/localStorage` },
    { label: 'MDN — StorageEvent', url: `${MDN}API/StorageEvent` },
    {
      label: 'MDN — Window: storage 이벤트(영어)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event',
    },
  ],
  reviewedAt: '2026-12-23',
} satisfies ConceptMeta
