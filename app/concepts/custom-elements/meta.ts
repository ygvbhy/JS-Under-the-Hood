import type { ConceptMeta } from '~/lib/concepts'

const HTML = 'https://html.spec.whatwg.org/multipage/'
const DOM = 'https://dom.spec.whatwg.org/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/'

export const concept = {
  slug: 'custom-elements',
  title: '사용자 정의 요소: HTMLElement를 상속한 클래스는 왜 등록하기 전에 new하면 TypeError일까',
  summary:
    'HTMLElement를 상속한 클래스는 태그 이름에 등록해야 new할 수 있습니다. 이미 있던 요소가 같은 요소인 채로 업그레이드되는 과정, 생성자와 콜백이 불리는 시점, 파서가 만들 때 자식이 아직 없는 이유를 HTML 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 395,
  tags: [
    '사용자 정의 요소',
    '커스텀 요소',
    'custom elements',
    'customElements',
    'define',
    'HTMLElement',
    '업그레이드',
    'connectedCallback',
    'disconnectedCallback',
    'attributeChangedCallback',
    'observedAttributes',
    '웹 컴포넌트',
  ],
  goals: [
    '클래스를 태그 이름에 등록하기 전에 new가 TypeError인 이유를 설명할 수 있다.',
    '등록할 때 문서에 있던 요소와 연결되지 않은 요소가 어떻게 되는지 예측할 수 있다.',
    '요소를 만드는 방법에 따라 생성자와 connectedCallback에서 자식과 어트리뷰트를 볼 수 있는지 구분할 수 있다.',
    '요소를 옮기거나 어트리뷰트를 바꿀 때 어떤 콜백이 언제 불리는지 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스 상속과 super', slug: 'class-inheritance' },
    { label: 'DOM 조작', slug: 'dom-manipulation' },
  ],
  related: [
    'class-inheritance',
    'reflect-construct',
    'dom-manipulation',
    'script-async-defer',
    'template-element',
    'uncaught-exceptions',
    'dom-exception',
    'shadow-dom',
  ],
  examples: [
    {
      id: 'define',
      file: 'define.html',
      runtime: 'browser',
      expectedOutput: ['TypeError', 'true false', 'x-card', 'true false'],
    },
    {
      id: 'upgrade',
      file: 'upgrade.html',
      runtime: 'browser',
      expectedOutput: [
        'define',
        'constructor true',
        'defined',
        'true 1 true false',
        'constructor false',
        'true',
      ],
    },
    {
      id: 'parser',
      file: 'parser.html',
      runtime: 'browser',
      expectedOutput: ['constructor 1', 'connected 1', 'next', 'constructor 0', 'connected 0', '1'],
    },
    {
      id: 'attributes',
      file: 'attributes.html',
      runtime: 'browser',
      expectedOutput: [
        'constructor',
        'name null 가',
        'connected',
        'set',
        'name 가 가',
        'name 가 null',
        'end',
      ],
    },
    {
      id: 'move',
      file: 'move.html',
      runtime: 'browser',
      expectedOutput: [
        'constructor',
        'div',
        'connected p',
        'p',
        'disconnected true',
        'connected q',
        'q',
        'disconnected false',
      ],
    },
    {
      id: 'constructor-children',
      file: 'constructor-children.html',
      runtime: 'browser',
      expectedOutput: ['1', '1', 'error NotSupportedError', 'false 0'],
    },
  ],
  simplifications: [
    '예제와 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-23에 받은 WHATWG HTML·DOM 표준입니다. 다른 브라우저는 확인하지 않았습니다.',
    '이 페이지의 "등록 목록"은 표준의 custom element registry를, "등록"은 customElements.define으로 이름과 클래스를 그 목록에 넣는 것을 풀어 쓴 말입니다.',
    '이 페이지의 "페이지의 HTML 파서"는 페이지를 불러오며 문서를 읽는 파서(document.write로 넣은 글자를 읽는 것 포함)를 가리킵니다. innerHTML이 쓰는 파서는 포함하지 않습니다.',
    '이름 규칙은 줄여서 적었습니다. 표준은 요소 이름으로 쓸 수 있는 문자열이어야 한다는 조건도 두며, 예약된 이름은 annotation-xml, font-face처럼 예만 들었습니다.',
    '기존 태그를 확장하는 방식(extends 옵션과 is), 폼 연결 요소와 ElementInternals, adoptedCallback, connectedMoveCallback과 moveBefore, whenDefined, new CustomElementRegistry()와 customelementregistry 어트리뷰트, 생성자가 던진 오류로 업그레이드가 실패한 요소, 접근성은 다루지 않습니다.',
    '예제는 문서 하나와 그 문서의 등록 목록(customElements)만 씁니다.',
    '전역 error 리스너, preventDefault(), e.name은 결과를 보이는 도구로만 쓰며, 잡히지 않은 예외 개념과 DOMException 개념에서 다룹니다.',
    'createElement와 페이지의 HTML 파서가 하는 결과 검사는 어트리뷰트, 자식, 부모만 적었습니다. 표준은 노드 문서(node document)와 local name도 검사하고, 생성자가 던진 예외도 호출한 쪽에 던지지 않고 보고한 뒤 HTMLUnknownElement를 만듭니다.',
    '콜백이 불리는 시점은 본문에 적은 DOM API와 HTML 파서에 한정합니다. 사용자가 편집해 바뀐 경우처럼 다른 경로는 다루지 않습니다.',
    'new.target과 super()는 클래스 상속과 super 개념에서 다룹니다.',
    'Shadow DOM은 Shadow DOM 개념에서 다룹니다.',
    '예제의 console과 이 페이지의 DOM API는 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API입니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — HTML element constructors',
      url: `${HTML}dom.html#html-element-constructors`,
    },
    {
      label: 'WHATWG HTML — customElements.define()',
      url: `${HTML}custom-elements.html#dom-customelementregistry-define`,
    },
    {
      label: 'WHATWG HTML — valid custom element name',
      url: `${HTML}custom-elements.html#valid-custom-element-name`,
    },
    {
      label: 'WHATWG HTML — upgrade an element',
      url: `${HTML}custom-elements.html#concept-upgrade-an-element`,
    },
    {
      label: 'WHATWG HTML — Custom element reactions',
      url: `${HTML}custom-elements.html#custom-element-reactions`,
    },
    {
      label: 'WHATWG HTML — Requirements for custom element constructors and reactions',
      url: `${HTML}custom-elements.html#custom-element-conformance`,
    },
    {
      label: 'WHATWG HTML — create an element for the token',
      url: `${HTML}parsing.html#create-an-element-for-the-token`,
    },
    { label: 'WHATWG DOM — create an element', url: `${DOM}#concept-create-element` },
    { label: 'WHATWG DOM — insert', url: `${DOM}#concept-node-insert` },
    { label: 'WHATWG DOM — remove', url: `${DOM}#concept-node-remove` },
    { label: 'WHATWG DOM — clone a single node', url: `${DOM}#clone-a-single-node` },
    { label: 'WHATWG DOM — importNode()', url: `${DOM}#dom-document-importnode` },
    { label: 'MDN — CustomElementRegistry', url: `${MDN}API/CustomElementRegistry` },
    {
      label: 'MDN — 사용자 정의 요소 사용하기',
      url: `${MDN}API/Web_components/Using_custom_elements`,
    },
  ],
  reviewedAt: '2026-12-23',
} satisfies ConceptMeta
