import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const IDL = 'https://webidl.spec.whatwg.org/#'
const DOM = 'https://dom.spec.whatwg.org/#'
const INFRA = 'https://infra.spec.whatwg.org/#'
const FETCH = 'https://fetch.spec.whatwg.org/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/'

export const concept = {
  slug: 'dom-exception',
  title: "DOMException: querySelector('<')의 오류는 왜 SyntaxError의 인스턴스가 아닐까",
  summary:
    '기본 DOMException은 생성자가 아니라 name으로 종류를 나타냅니다. querySelector의 SyntaxError가 instanceof SyntaxError가 아닌 이유, 읽기 전용 name, code, Error.isError를 봅니다.',
  category: 'browser',
  order: 473,
  tags: [
    'DOMException',
    'SyntaxError',
    'instanceof',
    'name',
    'code',
    'Error.isError',
    'Web IDL',
    'querySelector',
    'InvalidCharacterError',
    'HierarchyRequestError',
    'DOMException.prototype',
    '선택자 오류',
  ],
  goals: [
    'DOM API가 던지는 "SyntaxError" DOMException이 이름만 같을 뿐 ECMAScript의 SyntaxError 인스턴스가 아니고 DOMException.prototype이 Error.prototype을 잇는다는 것을 프로토타입 체인으로 설명할 수 있다.',
    'name이 DOMException.prototype의 getter만 있는 접근자라서 sloppy mode의 대입은 무시되고 strict mode에서는 TypeError인 이유를 설명할 수 있다.',
    'new DOMException(message, name)의 기본 이름과 code가 이름에서 정해지는 방식을 예측하고, 종류를 code가 아니라 instanceof DOMException과 name으로 가려야 하는 이유를 설명할 수 있다.',
    '같은 DOM 메서드가 DOMException과 TypeError를 모두 던질 수 있다는 것과, Error.isError가 프로토타입 체인이 아니라 [[ErrorData]] 슬롯을 본다는 것을 구분해 설명할 수 있다.',
  ],
  prerequisites: [
    { label: 'try/catch/finally', slug: 'error-handling' },
    { label: '에러 객체', slug: 'error-objects' },
    { label: '타입 확인 방법', slug: 'type-checking' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
  ],
  related: [
    'error-objects',
    'error-handling',
    'type-checking',
    'prototype-chain',
    'strict-mode',
    'property-attributes',
    'realm',
    'structured-clone',
    'classlist-style',
    'dom-manipulation',
    'live-html-collection',
    'abort-controller',
  ],
  examples: [
    {
      id: 'same-name',
      file: 'same-name.js',
      runtime: 'browser',
      expectedOutput: ['SyntaxError SyntaxError', 'false true', 'true false', 'true true'],
    },
    {
      id: 'prototype-chain',
      file: 'prototype-chain.js',
      runtime: 'browser',
      expectedOutput: ['true', 'true', 'false true', '[object DOMException] true'],
    },
    {
      id: 'name-getter',
      file: 'name-getter.js',
      runtime: 'browser',
      expectedOutput: ['false function undefined', 'SyntaxError', 'TypeError true'],
    },
    {
      id: 'constructor-code',
      file: 'constructor-code.js',
      runtime: 'browser',
      expectedOutput: [
        'SyntaxError 12 true',
        'Error 0',
        'NotAllowedError 0 NoSuchName 0',
        'false true SyntaxError: m',
      ],
    },
    {
      id: 'api-errors',
      file: 'api-errors.js',
      runtime: 'browser',
      expectedOutput: [
        'SyntaxError 12 true',
        'InvalidCharacterError 5 true',
        'HierarchyRequestError 3 true',
        'TypeError undefined false',
        'SyntaxError 12 true SyntaxError 12 true',
        'SyntaxError true false',
      ],
    },
    {
      id: 'is-error',
      file: 'is-error.js',
      runtime: 'browser',
      expectedOutput: ['true true', 'false true', 'true false'],
    },
    {
      id: 'subclass-name',
      file: 'subclass-name.js',
      runtime: 'browser',
      expectedOutput: ['X X: m 12', 'TypeError', 'OkError 0 true OkError: m'],
    },
  ],
  simplifications: [
    'DOMException은 책 범위 밖의 주제입니다. 이 페이지는 try/catch/finally 개념과 에러 객체 개념을 배운 뒤 읽는다고 보고, Web IDL의 예외 분류와 DOMException 정의는 설명에 필요한 단계만 짧게 옮깁니다. 이 페이지는 Web IDL이 정한 세 종류의 예외 중 simple exception과 DOMException만 다루고, DOMException의 파생 인터페이스(QuotaExceededError 등)는 다루지 않습니다.',
    '예제는 Chromium 156에서 실행한 결과입니다. 표준이 정한 동작을 설명하지만 브라우저 구현이 표준과 다를 수 있습니다.',
    'Web IDL이 simple exception에서 SyntaxError를 뺀 것은 웹 API 명세가 던질 예외 종류에 대한 규칙입니다. ECMAScript 내장 함수인 JSON.parse는 이 규칙과 상관없이 SyntaxError를 던지며, 이 페이지는 두 경우를 구분해 씁니다.',
    'message는 구현이 정하는 문장이라 예제에서 출력하지 않습니다. 예제 4의 String(a)는 생성자에 넘긴 message가 들어간 값입니다. stack(자기 stack 프로퍼티의 유무)도 다루지 않습니다.',
    '예제 3의 대입은 sloppy mode(예제는 클래식 스크립트로 실행됩니다) 전제입니다. 같은 코드를 strict mode나 ES 모듈에서 실행하면 `e.name = ...` 줄에서 TypeError가 나고 이후 줄은 실행되지 않습니다. 이 결과는 예제 3을 strict mode로 실행해 확인했습니다. 클래스 본문은 클래식 스크립트에서도 항상 strict mode라서 예제 7의 클래스 생성자 안 대입은 TypeError입니다.',
    '`Symbol.toStringTag`를 지운 뒤의 태그는 다루지 않습니다. 확인용 실행에서 Chromium의 결과가 ECMAScript의 Object.prototype.toString 정의가 가리키는 결과와 달랐습니다.',
    '선택자 자리에 toString이 값을 던지는 객체를 넘기면 그 값이 querySelector 밖으로 그대로 나옵니다(확인용 실행). 반면 이벤트 리스너가 던진 예외처럼 표준이 호출한 쪽으로 전파하지 않고 보고하도록 정한 경우도 있습니다. 사용자 코드가 던진 값이 DOM 메서드를 거칠 때의 이런 전파와 보고, 프로미스 거부로 받는 DOMException(fetch를 중단해 받는 AbortError는 AbortController 개념에서 다룹니다), DOMException을 structuredClone으로 복제하는 것은 다루지 않습니다. 다른 realm에서 만든 DOMException도 다루지 않고, realm이 다를 때 instanceof가 false가 되는 원리는 realm 개념에서 다룹니다.',
    'Error.isError는 ES2026판에서 추가된 함수라 아직 구현하지 않은 환경이 있습니다. 이 페이지는 [[ErrorData]] 슬롯의 유무로 판정한다는 것까지만 쓰고, 프록시를 대상으로 다시 판정하지 않는다는 점과 realm과 상관없는 판정은 realm 개념에서 다룹니다.',
    'try...catch와 오류 처리 흐름은 try/catch/finally 개념에서 다룹니다. 예제의 console은 ECMAScript 언어가 아니라 호스트가 제공하는 API입니다.',
  ],
  references: [
    { label: 'Web IDL — DOMException', url: `${IDL}idl-DOMException` },
    { label: 'Web IDL — DOMException names', url: `${IDL}idl-DOMException-error-names` },
    {
      label: 'Web IDL — DOMException custom bindings',
      url: `${IDL}js-DOMException-specialness`,
    },
    {
      label: 'Web IDL — creating and throwing exceptions',
      url: `${IDL}js-creating-throwing-exceptions`,
    },
    {
      label: 'Web IDL — overload resolution algorithm',
      url: `${IDL}dfn-overload-resolution-algorithm`,
    },
    {
      label: 'WHATWG DOM — scope-match a selectors string',
      url: `${DOM}scope-match-a-selectors-string`,
    },
    { label: 'WHATWG DOM — createElement()', url: `${DOM}dom-document-createelement` },
    {
      label: 'WHATWG DOM — ensure pre-insertion validity',
      url: `${DOM}concept-node-ensure-pre-insertion-validity`,
    },
    { label: 'ECMAScript 명세 — Error.isError', url: `${SPEC}sec-error.iserror` },
    {
      label: 'ECMAScript 명세 — SyntaxError',
      url: `${SPEC}sec-native-error-types-used-in-this-standard-syntaxerror`,
    },
    { label: 'ECMAScript 명세 — JSON.parse', url: `${SPEC}sec-json.parse` },
    {
      label: 'ECMAScript 명세 — Object.prototype.toString',
      url: `${SPEC}sec-object.prototype.tostring`,
    },
    { label: 'ECMAScript 명세 — Strict Mode Code', url: `${SPEC}sec-strict-mode-code` },
    {
      label: 'Infra — parse a JSON string to a JavaScript value',
      url: `${INFRA}parse-a-json-string-to-a-javascript-value`,
    },
    { label: 'WHATWG Fetch — Body json()', url: `${FETCH}dom-body-json` },
    {
      label: 'ECMAScript 명세 — Error.prototype.toString',
      url: `${SPEC}sec-error.prototype.tostring`,
    },
    { label: 'MDN — DOMException', url: `${MDN}API/DOMException` },
    {
      label: 'MDN — Error.isError()',
      url: `${MDN}JavaScript/Reference/Global_Objects/Error/isError`,
    },
  ],
  reviewedAt: '2026-12-04',
} satisfies ConceptMeta
