import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/'
const HTML = 'https://html.spec.whatwg.org/multipage/'

export const concept = {
  slug: 'realm',
  title: 'realm: iframe에서 만든 배열은 왜 instanceof Array가 false일까',
  summary:
    'iframe은 내장 생성자가 따로인 새 realm을 만듭니다. iframe 배열의 instanceof Array가 false, Array.isArray가 true인 이유와 Error·map·structuredClone 결과의 realm, well-known 심벌의 공유를 봅니다.',
  category: 'objects',
  order: 379,
  tags: [
    'realm',
    '렐름',
    'iframe',
    'contentWindow',
    'instanceof',
    'Array.isArray',
    'Intrinsics',
    'ArraySpeciesCreate',
    'Symbol.for',
    'well-known symbol',
    'structuredClone',
    'cross-realm',
  ],
  goals: [
    'realm이 내장 생성자·프로토타입 묶음과 전역을 따로 가진다는 것과 iframe이 새 realm을 만든다는 것을 설명할 수 있다.',
    '다른 realm의 배열과 Error에서 instanceof가 false이고 Array.isArray와 Object.prototype.toString은 realm과 상관없는 이유를 설명할 수 있다.',
    '다른 realm의 배열에 map을 부를 때 결과 배열의 realm이 constructor와 실행 중인 메서드의 realm으로 정해지는 과정을 예측할 수 있다.',
    'well-known 심벌(과 같은 agent의 Symbol.for 심벌)은 realm 사이에서 같고 structuredClone 결과는 this의 realm에서 만들어진다는 것을 realm마다 따로인 내장 생성자와 구분해 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '타입 확인 방법', slug: 'type-checking' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: '심벌', slug: 'symbol' },
    { label: '전역 객체', slug: 'global-object' },
  ],
  related: [
    'type-checking',
    'prototype-chain',
    'symbol',
    'global-object',
    'array-subclass',
    'array-like-objects',
    'iterable-for-of',
    'script-async-defer',
    'structured-clone',
    'error-objects',
    'error-handling',
    'proxy-reflect',
    'event-propagation-delegation',
    'window-post-message',
  ],
  examples: [
    {
      id: 'cross-realm-array',
      file: 'cross-realm-array.html',
      runtime: 'browser',
      expectedOutput: ['false true true', 'false object'],
    },
    {
      id: 'intrinsics',
      file: 'intrinsics.html',
      runtime: 'browser',
      expectedOutput: ['true false false', 'false false false', 'false true'],
    },
    {
      id: 'errors',
      file: 'errors.html',
      runtime: 'browser',
      expectedOutput: ['false true RangeError', 'false [object Error] boom'],
    },
    {
      id: 'species',
      file: 'species.html',
      runtime: 'browser',
      expectedOutput: ['true false', 'true true', 'true'],
    },
    {
      id: 'symbols',
      file: 'symbols.html',
      runtime: 'browser',
      expectedOutput: ['true app.k', 'false true', '3'],
    },
    {
      id: 'structured-clone',
      file: 'structured-clone.html',
      runtime: 'browser',
      expectedOutput: ['true false', 'false true', 'true'],
    },
    {
      id: 'compare-table',
      file: 'compare-table.html',
      runtime: 'browser',
      expectedOutput: [
        '["[1, 2]",true,false,true,"[object Array]",true]',
        '["W.list",false,true,true,"[object Array]",false]',
      ],
    },
  ],
  simplifications: [
    'realm은 ECMAScript의 개념이고 iframe, Window, structuredClone은 HTML 호스트가 제공하는 것입니다. 예제의 실행 결과는 Chromium에서 같은 출처의 srcdoc iframe으로 실행한 값이며 다른 브라우저는 확인하지 않았습니다. 이 주제는 책의 범위 밖입니다.',
    'contentWindow는 Window가 아니라 WindowProxy이고, cross-origin iframe의 접근 제한, 탐색할 때 Window를 재사용하는 경우, document.domain은 다루지 않습니다. 같은 출처의 부모와 iframe이 같은 agent를 쓰는 것은 HTML의 browsing context group과 site 조건에 따른 것이며 그 조건 자체는 다루지 않습니다.',
    'Symbol.for의 레지스트리는 현재 초안에서는 agent마다 하나이고, ES2026판까지는 모든 realm이 공유하는 목록으로 정의되어 있습니다(심벌 개념과 같은 서술). Symbol()이 호출마다 새 심벌을 만드는 것은 심벌 개념에서 다룹니다.',
    'ArraySpeciesCreate는 constructor가 다른 realm의 %Array%인 경우만 보입니다. 다른 realm의 서브클래스 인스턴스는 그 생성자를 써서 그 realm의 서브클래스로 만들어지며(확인용 실행), 서브클래스와 species는 내장 생성자 상속 개념에서 다룹니다. 프록시나 bind로 만든 생성자의 GetFunctionRealm은 다루지 않습니다. IsArray가 프록시를 대상으로 다시 판정하는 것은 Proxy와 Reflect 개념에서 다룹니다.',
    '오류 객체가 어느 realm에서 만들어지는지는 명세의 단계가 직접 적지 않습니다. 내장 함수를 부를 때 실행 컨텍스트의 Realm이 그 함수의 realm이 되고 %이름%이 current realm의 내장 객체를 가리킨다는 간접 근거와 실행 결과로 설명합니다. W의 map에 넘긴 부모 콜백 안에서 new Error로 만든 오류는 W의 map을 거쳐 나와도 부모의 Error의 인스턴스입니다(확인용 실행). 콜백 안에서 다른 realm의 내장 함수를 불러 나온 오류는 이와 다를 수 있으며 다루지 않습니다.',
    'structuredClone의 결과는 this의 relevant realm에서 만들어집니다. this 없이 꺼내 부른 경우(그 함수의 전역이 this가 됨)와 WebIDL의 this 처리는 다루지 않습니다. 직렬화 자체는 structuredClone 개념에서 다룹니다.',
    'Error.isError는 명세가 [[ErrorData]] 슬롯만 보고 프록시를 다시 판정하지 않는다는 것까지만 적고 예제로 보이지 않습니다. 다루지 않는 것: worker·ShadowRealm·Node vm 같은 다른 realm, Function 생성자의 realm, 템플릿 객체의 realm별 [[TemplateMap]], private 요소, postMessage, 문서에서 뗀 iframe.',
    "예제의 addEventListener('load', …)는 iframe 스크립트가 실행된 뒤에 읽으려고만 쓰며, 이벤트 API는 이벤트 전파와 위임 개념에서, load 시점은 script의 async와 defer 개념에서 다룹니다. 예제 3의 try…catch는 오류를 보이려고만 쓰며 try/catch/finally 개념에서, new Error는 에러 객체 개념에서 다룹니다. 예제의 console.log는 호스트 API이고 부모 문서에서만 부릅니다.",
    '명세 링크는 현재 초안을 가리킵니다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 썼습니다.',
    '창 사이에 메시지를 보내는 postMessage는 window.postMessage 개념에서 다룹니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — Realms', url: `${SPEC}sec-code-realms` },
    { label: 'ECMAScript 명세 — Execution Contexts', url: `${SPEC}sec-execution-contexts` },
    {
      label: 'ECMAScript 명세 — Well-Known Intrinsic Objects',
      url: `${SPEC}sec-well-known-intrinsic-objects`,
    },
    { label: 'ECMAScript 명세 — ArrayCreate', url: `${SPEC}sec-arraycreate` },
    { label: 'ECMAScript 명세 — OrdinaryHasInstance', url: `${SPEC}sec-ordinaryhasinstance` },
    { label: 'ECMAScript 명세 — IsArray', url: `${SPEC}sec-isarray` },
    { label: 'ECMAScript 명세 — ArraySpeciesCreate', url: `${SPEC}sec-arrayspeciescreate` },
    {
      label: 'ECMAScript 명세 — BuiltinCallOrConstruct',
      url: `${SPEC}sec-builtincallorconstruct`,
    },
    { label: 'ECMAScript 명세 — Error.isError', url: `${SPEC}sec-error.iserror` },
    { label: 'ECMAScript 명세 — Well-Known Symbols', url: `${SPEC}sec-well-known-symbols` },
    { label: 'ECMAScript 명세 — Symbol.for', url: `${SPEC}sec-symbol.for` },
    {
      label: 'ECMAScript 명세 — Object.prototype.toString',
      url: `${SPEC}sec-object.prototype.tostring`,
    },
    {
      label: 'WHATWG HTML — The iframe element',
      url: `${HTML}iframe-embed-object.html#the-iframe-element`,
    },
    {
      label: 'WHATWG HTML — Creating a new browsing context',
      url: `${HTML}document-sequences.html#creating-a-new-browsing-context`,
    },
    {
      label: 'WHATWG HTML — Similar-origin window agent',
      url: `${HTML}webappapis.html#similar-origin-window-agent`,
    },
    {
      label: 'WHATWG HTML — structuredClone()',
      url: `${HTML}structured-data.html#dom-structuredclone`,
    },
    {
      label: 'MDN — instanceof and multiple realms',
      url: `${MDN}Reference/Operators/instanceof#instanceof_and_multiple_realms`,
    },
    { label: 'MDN — Array.isArray', url: `${MDN}Reference/Global_Objects/Array/isArray` },
    { label: 'MDN — Symbol.for', url: `${MDN}Reference/Global_Objects/Symbol/for` },
  ],
  reviewedAt: '2026-12-02',
} satisfies ConceptMeta
