import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const HTML = 'https://html.spec.whatwg.org/multipage/'
const IDL = 'https://webidl.spec.whatwg.org/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/'

export const concept = {
  slug: 'form-named-access',
  title: 'form 컨트롤의 이름 접근: form.action은 왜 input 요소일까',
  summary:
    'form.이름은 컨트롤을 name·id로 읽게 하는데, 이 이름이 action·id 같은 내장 속성과 toString까지 가립니다. window와의 차이, RadioNodeList, 옛 이름, 대입이 닿는 곳과 피하는 법을 봅니다.',
  category: 'browser',
  order: 372,
  tags: [
    'form',
    'form.action',
    'form.elements',
    'name 어트리뷰트',
    'named property getter',
    'LegacyOverrideBuiltIns',
    'RadioNodeList',
    'past names map',
    'HTMLFormElement',
    '이름 있는 프로퍼티',
    'legacy platform object',
    'form.submit',
  ],
  goals: [
    'form 안 컨트롤의 name이나 id가 form의 프로퍼티 이름이 되고, 그 이름이 action·id 같은 내장 속성과 Object.prototype의 메서드까지 가리는 이유를 [LegacyOverrideBuiltIns]로 설명할 수 있다.',
    'window의 이름 접근과 달리 form의 이름 있는 프로퍼티가 form 자신의 프로퍼티라는 것, 같은 이름의 컨트롤이 여럿이면 RadioNodeList를 돌려주고 바꾼 이름은 past names map으로 닿는다는 것을 예측할 수 있다.',
    'form.이름에 대입한 값이 프로토타입에서 setter가 있는 접근자(IDL 속성)에 닿을 때만 반영되는 이유를 설명하고, 가려진 submit·elements를 getAttribute·form.elements·프로토타입 호출로 피하는 방법을 고를 수 있다.',
  ],
  prerequisites: [
    { label: 'HTML 어트리뷰트와 DOM 프로퍼티', slug: 'html-attribute-dom-property' },
    { label: 'HTMLCollection은 살아 있다', slug: 'live-html-collection' },
    { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
  ],
  related: [
    'html-attribute-dom-property',
    'live-html-collection',
    'property-attributes',
    'prototype-chain',
    'strict-mode',
    'typeof-operator',
  ],
  examples: [
    {
      id: 'shadow-attributes',
      file: 'shadow-attributes.html',
      runtime: 'browser',
      expectedOutput: ['INPUT /go', 'INPUT f', 'true string'],
    },
    {
      id: 'own-property',
      file: 'own-property.html',
      runtime: 'browser',
      expectedOutput: ['true false false', 'INPUT function false'],
    },
    {
      id: 'elements-radio',
      file: 'elements-radio.html',
      runtime: 'browser',
      expectedOutput: ['true', '[object RadioNodeList] 2 L', 'true', 'object number INPUT'],
    },
    {
      id: 'past-names',
      file: 'past-names.html',
      runtime: 'browser',
      expectedOutput: ['true true true', 'true true', 'true true'],
    },
    {
      id: 'read-write',
      file: 'read-write.html',
      runtime: 'browser',
      expectedOutput: ['INPUT /next', 'INPUT /strict', 'object'],
    },
    {
      id: 'method-shadow',
      file: 'method-shadow.html',
      runtime: 'browser',
      expectedOutput: ['object undefined', 'function undefined', 'function', 'false'],
    },
  ],
  simplifications: [
    'form의 이름 접근은 책 범위 밖의 주제입니다. 이 페이지는 DOM과 프로퍼티 어트리뷰트를 배운 뒤 읽는다고 보고, Web IDL의 [LegacyOverrideBuiltIns]와 named property visibility, legacy platform object의 [[GetOwnProperty]]·[[Set]]은 설명에 필요한 단계만 짧게 옮깁니다.',
    '예제는 Chromium 156에서 실행한 결과입니다. 표준이 정한 동작을 설명하지만 브라우저 구현이 표준과 다를 수 있습니다.',
    'img 요소와 image button의 이름 접근, supported property names의 순서, past names map 항목의 나이(age), form 어트리뷰트로 정한 form owner는 다루지 않습니다.',
    '이름 있는 프로퍼티의 configurable 값과 Object.keys의 결과는 다루지 않습니다. Reflect.ownKeys에 이름이 나오는지, delete, 이름 있는 프로퍼티와 같은 이름의 expando, form.elements.이름이 돌려준 RadioNodeList가 호출마다 같은 객체인지도 다루지 않습니다. 이 넷은 확인용 실행에서 Chromium이 표준의 단계와 다른 결과를 낸 동작입니다.',
    '대입이 반영되지 않는 이름(예제 5의 q, 데이터 프로퍼티인 submit·toString, setter가 없는 elements)에 strict mode로 대입하는 경우는 예제로 보이지 않습니다. 오류를 받아 출력하려면 try·catch가 필요한데 이 페이지의 전제 밖이고, 잡히지 않은 예외는 예제 실행을 실패시키기 때문입니다. Web IDL의 [[Set]] 마지막 단계는 Perform이라 반환값을 명시하지 않으며, 본문은 OrdinarySetWithOwnDescriptor의 결과(이 경우 false)를 그대로 돌려준다고 읽습니다. 확인용 실행에서 Chromium은 이 경우 TypeError를 냈습니다.',
    '예제 6의 form은 문서에 연결되지 않았습니다. a가 아닌 요소는 연결되지 않으면 cannot navigate라서 제출 알고리즘이 첫 단계에서 돌아오므로 submit()을 불러도 페이지가 이동하지 않습니다. Chromium은 이때 콘솔에 경고를 내지만 예제 출력에는 들어가지 않습니다. 연결된 form에서 submit()을 부르면 페이지가 이동하므로 이 페이지는 그 경우를 다루지 않습니다.',
    'DOM clobbering이라 부르는 보안 주제, document의 이름 접근, requestSubmit은 다루지 않습니다.',
    '예제의 console은 ECMAScript 언어가 아니라 호스트가 제공하는 API입니다.',
  ],
  references: [
    { label: 'WHATWG HTML — The form element', url: `${HTML}forms.html#the-form-element` },
    { label: 'WHATWG HTML — past names map', url: `${HTML}forms.html#past-names-map` },
    { label: 'WHATWG HTML — form.submit()', url: `${HTML}forms.html#dom-form-submit` },
    {
      label: 'WHATWG HTML — Form submission algorithm',
      url: `${HTML}form-control-infrastructure.html#form-submission-algorithm`,
    },
    { label: 'WHATWG HTML — cannot navigate', url: `${HTML}links.html#cannot-navigate` },
    { label: 'Web IDL — [LegacyOverrideBuiltIns]', url: `${IDL}LegacyOverrideBuiltIns` },
    {
      label: 'Web IDL — [LegacyUnenumerableNamedProperties]',
      url: `${IDL}LegacyUnenumerableNamedProperties`,
    },
    { label: 'Web IDL — named property visibility', url: `${IDL}dfn-named-property-visibility` },
    {
      label: 'Web IDL — legacy platform object [[GetOwnProperty]]',
      url: `${IDL}legacy-platform-object-getownproperty`,
    },
    { label: 'Web IDL — legacy platform object [[Set]]', url: `${IDL}legacy-platform-object-set` },
    {
      label: 'ECMAScript 명세 — OrdinarySetWithOwnDescriptor',
      url: `${SPEC}sec-ordinarysetwithowndescriptor`,
    },
    { label: 'MDN — HTMLFormElement', url: `${MDN}Web/API/HTMLFormElement` },
    { label: 'MDN — HTMLFormElement.elements', url: `${MDN}Web/API/HTMLFormElement/elements` },
    { label: 'MDN — RadioNodeList', url: `${MDN}Web/API/RadioNodeList` },
  ],
  reviewedAt: '2026-12-03',
} satisfies ConceptMeta
