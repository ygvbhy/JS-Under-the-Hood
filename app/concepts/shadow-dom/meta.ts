import type { ConceptMeta } from '~/lib/concepts'

const DOM = 'https://dom.spec.whatwg.org/'
const SHADOW = 'https://drafts.csswg.org/css-shadow-1/'
const CASCADE = 'https://drafts.csswg.org/css-cascade-5/'
const MDN = 'https://developer.mozilla.org/'

export const concept = {
  slug: 'shadow-dom',
  title: 'Shadow DOM: 바깥의 p { color: red }는 왜 shadow 안의 p에 적용되지 않을까',
  summary:
    '문서의 p 규칙은 shadow tree 안의 p에 걸리지 않습니다. 그래도 호스트의 color처럼 상속되는 값은 안으로 전해질 수 있습니다. slot에 들어간 요소, 바깥 리스너가 받는 target, composed를 DOM·CSS 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 396,
  tags: [
    'Shadow DOM',
    'attachShadow',
    'shadowRoot',
    'slot',
    ':host',
    'composed',
    'composedPath',
    '웹 컴포넌트',
    '캡슐화',
  ],
  goals: [
    '문서의 규칙이 shadow 안의 요소에 걸리는지 예측할 수 있다.',
    '안으로 전해지는 값과 전해지지 않는 값을 구분할 수 있다.',
    '안쪽 요소를 찾는 방법을 고를 수 있다.',
    'slot에 들어간 요소에 어느 쪽 스타일이 걸리는지 설명할 수 있다.',
    '바깥 리스너가 받는 target과 이벤트가 오는지를 예측할 수 있다.',
  ],
  prerequisites: [
    { label: 'DOM 트리와 노드 종류', slug: 'dom-tree-nodes' },
    { label: '이벤트 전파와 위임', slug: 'event-propagation-delegation' },
    { label: '사용자 정의 요소', slug: 'custom-elements' },
  ],
  related: [
    'dom-tree-nodes',
    'live-html-collection',
    'get-computed-style',
    'template-element',
    'event-propagation-delegation',
    'custom-elements',
    'dom-exception',
  ],
  examples: [
    {
      id: 'style',
      file: 'style.html',
      runtime: 'browser',
      expectedOutput: ['밖 rgb(255, 0, 0) rgba(0, 0, 0, 0)', '안 rgb(0, 0, 0) rgb(255, 255, 0)'],
    },
    {
      id: 'inherit',
      file: 'inherit.html',
      runtime: 'browser',
      expectedOutput: ['rgb(0, 128, 0) 0px'],
    },
    {
      id: 'find',
      file: 'find.html',
      runtime: 'browser',
      expectedOutput: ['0 0', 'false true', 'true'],
    },
    {
      id: 'slot',
      file: 'slot.html',
      runtime: 'browser',
      expectedOutput: [
        '안 rgb(0, 0, 255) rgb(255, 255, 0)',
        '이름 rgb(255, 0, 0) rgba(0, 0, 0, 0)',
        'true true false',
      ],
    },
    {
      id: 'target',
      file: 'target.html',
      runtime: 'browser',
      expectedOutput: ['안 save save', '호스트 host save', '문서 host save'],
    },
    {
      id: 'composed',
      file: 'composed.html',
      runtime: 'browser',
      expectedOutput: ['b 문서 캡처', 'b 호스트', 'b 문서', 'c 문서 캡처', 'c 호스트', '끝'],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-29에 받은 WHATWG DOM 표준, CSS Shadow Module Level 1 편집자 초안, CSS Cascade Level 5입니다. 예제 6개는 macOS의 WebKit에서도 결과가 같았고, 확인용 코드 둘(버튼의 기본 글자색, 보이지 않는 자식의 계산값)은 달랐습니다. Firefox는 확인하지 않았습니다.',
    '선언적 Shadow DOM(shadowrootmode), 스타일시트를 함께 쓰는 adoptedStyleSheets, ::part와 :host-context(), slot을 코드로 배정하는 방법과 slotchange 이벤트, 포커스와 delegatesFocus, 폼과 접근성, input처럼 브라우저가 가진 내부 shadow tree, shadow root의 복제와 직렬화는 다루지 않습니다.',
    '이벤트는 주로 shadow 안의 요소에서 시작한 경우로 설명합니다. slot에 들어간 요소에서 시작한 이벤트는 경로와 어느 리스너가 불리는지를 확인하고, 그때 target이 정해지는 과정은 설명하지 않습니다.',
    'shadow root 안에 또 shadow root가 있는 경우는 다루지 않습니다.',
    '예제의 클릭은 사용자가 누르는 대신 click()으로 만듭니다.',
    '스타일을 계산하는 방법과 펼친 트리(flat tree)를 만드는 순서는 단순화해 설명합니다.',
    '책 범위 밖의 주제이며, Shadow DOM, 이벤트, console은 ECMAScript가 아니라 브라우저(ECMAScript 명세가 말하는 호스트 환경)가 제공하는 API입니다.',
  ],
  references: [
    { label: 'WHATWG DOM — Shadow tree', url: `${DOM}#shadow-trees` },
    { label: 'WHATWG DOM — attachShadow()', url: `${DOM}#dom-element-attachshadow` },
    { label: 'WHATWG DOM — retargeting', url: `${DOM}#retarget` },
    { label: 'WHATWG DOM — 이벤트 디스패치', url: `${DOM}#concept-event-dispatch` },
    { label: 'CSS Shadow — 선택자와 트리', url: `${SHADOW}#selectors-data-model` },
    { label: 'CSS Shadow — 펼친 트리', url: `${SHADOW}#flattening` },
    { label: 'CSS Cascade 5 — Cascade Context', url: `${CASCADE}#cascade-context` },
    {
      label: 'MDN — shadow DOM 사용하기',
      url: `${MDN}ko/docs/Web/API/Web_components/Using_shadow_DOM`,
    },
    {
      label: 'MDN — template과 slot 사용하기(영어)',
      url: `${MDN}en-US/docs/Web/API/Web_components/Using_templates_and_slots`,
    },
    { label: 'MDN — Event.composed(영어)', url: `${MDN}en-US/docs/Web/API/Event/composed` },
  ],
  reviewedAt: '2026-12-29',
} satisfies ConceptMeta
