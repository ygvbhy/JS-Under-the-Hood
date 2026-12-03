import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/'
const HTML = 'https://html.spec.whatwg.org/multipage/'

export const concept = {
  slug: 'event-handler-scope',
  title: '이벤트 핸들러 어트리뷰트의 스코프: onclick 안의 open()은 왜 window.open이 아닐까',
  summary:
    'onclick 어트리뷰트 문자열은 요소, form owner, document, 전역을 차례로 바깥 스코프로 둔 함수가 됩니다. 그 안의 type·q·open이 가리키는 값, event 매개변수, 프로퍼티 대입·body onload·unscopables의 차이를 봅니다.',
  category: 'browser',
  order: 385,
  tags: [
    'onclick',
    '이벤트 핸들러',
    '이벤트 핸들러 어트리뷰트',
    '인라인 이벤트 핸들러',
    'form owner',
    'NewObjectEnvironment',
    'WithBaseObject',
    'Symbol.unscopables',
    'unscopables',
    'body onload',
    'document.open',
  ],
  goals: [
    '이벤트 핸들러 어트리뷰트의 문자열이 매개변수 event 하나를 받는 함수가 되고, 함수 자신의 매개변수와 지역 변수 다음으로 이름이 요소, form owner, document, 전역 순으로 찾아진다는 것을 설명할 수 있다.',
    'form owner가 없는 요소, form 어트리뷰트로 form owner를 정한 요소, 프로퍼티에 대입한 함수에서 이름이 찾아지는 범위가 어떻게 다른지 예측할 수 있다.',
    '이름만으로 부른 메서드의 this가 그 이름을 찾은 객체 환경 레코드의 WithBaseObject인 이유를 설명할 수 있다.',
    '핸들러 안의 대입이 요소의 프로퍼티를 바꾸는 경우, body의 onload가 전역 스코프만 갖는 이유, Symbol.unscopables 때문에 이름만으로 찾아지지 않는 메서드를 구분해 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '이벤트 전파와 위임', slug: 'event-propagation-delegation' },
    { label: '실행 컨텍스트', slug: 'execution-context' },
    { label: '스코프 체인', slug: 'scope-chain' },
    { label: 'HTML 어트리뷰트와 DOM 프로퍼티', slug: 'html-attribute-dom-property' },
  ],
  related: [
    'event-propagation-delegation',
    'execution-context',
    'scope-chain',
    'html-attribute-dom-property',
    'prevent-default-stop-propagation',
    'this-binding',
    'symbol',
    'dom-manipulation',
    'realm',
    'form-named-access',
  ],
  examples: [
    {
      id: 'scope-chain',
      file: 'scope-chain.html',
      runtime: 'browser',
      expectedOutput: ['T hi u', 'true false P', 'undefined DOC string'],
    },
    {
      id: 'event-parameter',
      file: 'event-parameter.html',
      runtime: 'browser',
      expectedOutput: ['function 1', 'function onclick(event) {', 'go x'],
    },
    {
      id: 'scope-boundary',
      file: 'scope-boundary.html',
      runtime: 'browser',
      expectedOutput: [
        'undefined true',
        'undefined submit true',
        'object button',
        'undefined undefined c',
      ],
    },
    {
      id: 'live-element',
      file: 'live-element.html',
      runtime: 'browser',
      expectedOutput: ['undefined', 'changed false', 'string'],
    },
    {
      id: 'body-onload',
      file: 'body-onload.html',
      runtime: 'browser',
      expectedOutput: ['B true', 'function true', 'undefined true false'],
    },
    {
      id: 'unscopables',
      file: 'unscopables.html',
      runtime: 'browser',
      expectedOutput: ['string function undefined undefined function', 'true true'],
    },
  ],
  simplifications: [
    '이벤트 핸들러 어트리뷰트는 ECMAScript가 아니라 호스트(브라우저)가 정하는 동작입니다. 예제의 실행 결과는 http://example.test에서 연 문서를 Chromium에서 실행한 값이며 다른 브라우저는 확인하지 않았습니다. 예제의 click 이벤트는 click()으로 일으킵니다.',
    'body의 onload에서 Chromium은 표준과 다르게 동작하는 경로가 있습니다. 확인용으로 따로 실행했을 때, 스크립트가 document.body.onload를 먼저 읽을 때만 onload가 body와 document 스코프로 컴파일되어 title이 body의 값이고 open이 document.open이었습니다. 스크립트가 아무것도 읽지 않거나 window.onload를 먼저 읽으면 표준대로 전역 스코프뿐이었습니다. 예제 5는 document.body.onload를 읽지 않습니다.',
    'with 문 자체는 다루지 않습니다. 이 페이지의 설명은 [[IsWithEnvironment]]가 true인 객체 환경 레코드(NewObjectEnvironment)만 근거로 하며, window.event와 Window의 id·name 이름 접근도 다루지 않습니다.',
    '이벤트를 디스패치할 때 핸들러의 this가 currentTarget이 되는 것은 이벤트 전파와 위임 개념에서, 핸들러의 반환값 처리(return false)는 기본 동작과 전파 막기 개념에서 다룹니다. 예제 2의 go는 go.onclick(...)이라는 메서드 호출 때문에 this가 된 값이며 디스패치 때의 this를 보이는 것이 아닙니다.',
    "핸들러 함수의 name 프로퍼티는 다루지 않습니다. 표준 알고리즘은 이름을 붙이는 단계(SetFunctionName)를 부르지 않으므로 표준대로라면 함수에 자기 name 프로퍼티가 없지만, 따로 확인한 Chromium에서는 자기 name이 'onclick'이었습니다.",
    'form 어트리뷰트는 button, input 같은 listed 요소에만 적용됩니다(img는 form-associated이지만 listed가 아닙니다). form 어트리뷰트가 있는 listed 요소는 조상 form 대신 그 어트리뷰트 값을 id로 가진 form을 form owner로 삼으며, 그런 form이 없을 때의 결과(확인용 실행에서 form 안의 버튼도 form owner가 없었습니다)와 파서의 form element pointer는 다루지 않습니다.',
    "핸들러 안에서 var f = createElement; f('p')처럼 떼어 낸 호출이 TypeError인 것은 예제로 싣지 않고 따로 Chromium에서 확인한 결과이며, 원인은 WebIDL 연산이 undefined인 this를 전역 객체로 바꾼 뒤 그 객체가 인터페이스를 구현하는지 확인하는 단계입니다. 함수를 만든 뒤 요소를 다른 form으로 옮겨도 스코프의 form이 바뀌지 않는 것(함수를 만들기 전에 옮기면 옮긴 form이 쓰임)도 예제로 싣지 않고 따로 Chromium에서 확인한 결과입니다. form owner를 갖는 요소의 전체 목록은 다루지 않습니다. 확인용 실행에서 form 안의 div와 label은 q가 undefined였고 img, fieldset, output은 object였습니다.",
    'document.open()이 일찍 끝나는 조건은 다루지 않으며, 예제는 open을 실제로 부르지 않고 어느 함수인지만 비교합니다.',
    'Window의 onerror가 받는 다섯 매개변수, 본문 파싱 오류 보고, sandbox와 browsing context가 없을 때 핸들러가 null이 되는 경우, [[ScriptOrModule]], Window에 반영되는 body 핸들러의 전체 목록, CSP와 Trusted Types의 인라인 핸들러 차단은 다루지 않습니다.',
    'Symbol.unscopables는 well-known 심벌이라는 것만 심벌 개념과 같게 쓰고, 어떤 이름이 unscopable인지의 목록은 예제가 쓰는 이름(append, remove, getAttribute)만 말합니다. 예제는 append만 두 unscopables 객체에서 직접 확인하고, remove가 Element의 unscopables에서 true이고 document에 없다는 것은 따로 Chromium에서 확인했습니다.',
    '명세 링크는 현재 초안과 현재 표준을 가리킵니다. 영어 인용은 짧은 두 문장만 쓰고 알고리즘 단계는 풀어 썼습니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — getting the current value of the event handler',
      url: `${HTML}webappapis.html#getting-the-current-value-of-the-event-handler`,
    },
    {
      label: 'WHATWG HTML — internal raw uncompiled handler',
      url: `${HTML}webappapis.html#internal-raw-uncompiled-handler`,
    },
    {
      label: 'WHATWG HTML — form owner',
      url: `${HTML}form-control-infrastructure.html#form-owner`,
    },
    {
      label: 'WHATWG HTML — the form attribute',
      url: `${HTML}form-control-infrastructure.html#attr-fae-form`,
    },
    { label: 'WHATWG HTML — The form element', url: `${HTML}forms.html#the-form-element` },
    {
      label: 'WHATWG HTML — Window-reflecting body element event handler set',
      url: `${HTML}webappapis.html#window-reflecting-body-element-event-handler-set`,
    },
    { label: 'WHATWG HTML — The body element', url: `${HTML}sections.html#the-body-element` },
    {
      label: 'WHATWG HTML — document.open()',
      url: `${HTML}dynamic-markup-insertion.html#dom-document-open`,
    },
    {
      label: 'ECMAScript 명세 — Object Environment Records',
      url: `${SPEC}sec-object-environment-records`,
    },
    { label: 'ECMAScript 명세 — NewObjectEnvironment', url: `${SPEC}sec-newobjectenvironment` },
    {
      label: 'ECMAScript 명세 — WithBaseObject',
      url: `${SPEC}sec-object-environment-records-withbaseobject`,
    },
    { label: 'ECMAScript 명세 — Well-Known Symbols', url: `${SPEC}sec-well-known-symbols` },
    { label: 'WebIDL — [Unscopable]', url: 'https://webidl.spec.whatwg.org/#Unscopable' },
    {
      label: 'MDN — Symbol.unscopables',
      url: `${MDN}Web/JavaScript/Reference/Global_Objects/Symbol/unscopables`,
    },
    {
      label: 'MDN — HTML 전역 어트리뷰트의 이벤트 핸들러 어트리뷰트',
      url: `${MDN}Web/HTML/Reference/Global_attributes#list_of_global_event_handler_attributes`,
    },
    { label: 'MDN — Document.open()', url: `${MDN}Web/API/Document/open` },
  ],
  reviewedAt: '2026-12-02',
} satisfies ConceptMeta
