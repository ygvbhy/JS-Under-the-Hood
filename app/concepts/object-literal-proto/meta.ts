import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/'

export const concept = {
  slug: 'object-literal-proto',
  title: '객체 리터럴의 __proto__ 키: JSON.parse에서는 왜 프로토타입을 정하지 않을까',
  summary:
    '값이 객체나 null이면 객체 리터럴의 __proto__: 값은 자기 프로퍼티 없이 프로토타입을 정합니다. 계산된 키·단축 표기·JSON.parse에서는 자기 프로퍼티가 되고, 대입과 Object.assign은 체인에서 먼저 만난 Object.prototype 접근자가 바꿉니다.',
  category: 'objects',
  order: 421,
  tags: [
    '__proto__',
    '객체 리터럴',
    '프로토타입',
    '[[Prototype]]',
    'JSON.parse',
    'Object.assign',
    '객체 스프레드',
    '계산된 프로퍼티 이름',
    'Object.create',
  ],
  goals: [
    '객체 리터럴에서 계산된 키가 아닌 __proto__: 값만 값이 객체나 null일 때 프로토타입을 정하고 자기 프로퍼티를 만들지 않으며, 그 밖의 값이면 값은 평가되지만 프로토타입도 바뀌지 않고 프로퍼티도 생기지 않는다는 것을 설명할 수 있다.',
    '리터럴의 __proto__: 처리가 Object.prototype의 __proto__ 접근자를 부르지 않는 다른 규칙이라는 것과, 대입에는 __proto__를 위한 특별 규칙이 없어 체인에서 만난 그 접근자의 setter가 프로토타입을 바꾼다는 것을 구분할 수 있다.',
    '명세가 JSON.parse의 결과를 같은 텍스트를 리터럴로 평가하되 이 처리를 끈 것으로 정의하기 때문에 자기 프로퍼티가 생긴다는 것과, 그 결과를 객체 스프레드와 Object.assign에 넘길 때 결과가 갈리는 이유를 설명할 수 있다.',
    '같은 리터럴에 __proto__: 값을 두 번 쓰면 SyntaxError가 되는 조건과 예외(계산된 키·단축 표기·메서드와 접근자, JSON.parse)를 예측하고, 이 오류가 __proto__에만 있어 다른 이름의 중복은 오류가 아니라는 것을 구분할 수 있다.',
  ],
  prerequisites: [
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: '프로퍼티 키', slug: 'property-keys' },
    { label: '스프레드와 디스트럭처링', slug: 'spread-destructuring' },
    { label: 'JSON', slug: 'json' },
  ],
  related: [
    'prototype-chain',
    'json',
    'spread-destructuring',
    'property-keys',
    'property-attributes',
    'function-definitions',
    'arrow-functions',
    'function-name',
    'error-handling',
    'new-operator',
    'set-prototype-of',
    'super-property-assignment',
  ],
  examples: [
    {
      id: 'literal-forms',
      file: 'literal-forms.js',
      runtime: 'ecmascript',
      expectedOutput: ['hi false true', 'hi false true', 'undefined true true'],
    },
    {
      id: 'other-forms',
      file: 'other-forms.js',
      runtime: 'ecmascript',
      expectedOutput: ['true false', 'undefined true true', 'function true true'],
    },
    {
      id: 'no-accessor',
      file: 'no-accessor.js',
      runtime: 'ecmascript',
      expectedOutput: ['false', 'hi false', 'undefined true'],
    },
    {
      id: 'json-parse',
      file: 'json-parse.js',
      runtime: 'ecmascript',
      expectedOutput: ['undefined true true', '1 false', '{"__proto__":{"shared":1}} {}'],
    },
    {
      id: 'assign-vs-spread',
      file: 'assign-vs-spread.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 false 7', 'undefined true 7', 'true undefined'],
    },
    {
      id: 'assignment',
      file: 'assignment.js',
      runtime: 'ecmascript',
      expectedOutput: ['base false', 'true false', 'undefined true true'],
    },
    {
      id: 'duplicate',
      file: 'duplicate.js',
      runtime: 'ecmascript',
      expectedOutput: ['SyntaxError', 'SyntaxError', 'ok', 'ok', '["__proto__"] 2'],
    },
  ],
  simplifications: [
    "예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고, 7개 모두 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다.",
    '예제 7은 함수를 정의하는 방법 개념에서 다룬 Function 생성자를 문법 검사 도구로만 씁니다. try…catch와 e.name은 오류 종류를 보이려는 용도로만 씁니다(try/catch/finally 개념에서 다룹니다). new는 new 연산자 개념에서 다룹니다. 오류 메시지 문구는 엔진마다 달라 인용하지 않습니다.',
    'Object.prototype의 __proto__ 접근자는 명세에서 "Normative Optional, Legacy"로 분류되어 ECMAScript 구현이 갖지 않을 수 있습니다(웹 브라우저는 일반적으로 구현해야 합니다). 예제 3은 접근자를 지워 그런 상태를 흉내 냅니다. 객체 리터럴의 __proto__: 처리는 선택 기능이 아닙니다.',
    '[[SetPrototypeOf]]가 실패하는 경우(확장할 수 없는 객체, 프로토타입 순환 등)에 __proto__ 대입이 TypeError가 되는 것은 이 페이지에서는 설명만 하고, 예제는 프로토타입 바꾸기 개념에 있습니다.',
    '대입 설명은 체인에 Proxy나 직접 정의한 __proto__ setter가 없는 경우 기준입니다. 그런 경우는 다루지 않습니다. 대상이나 중간 프로토타입에 자기 __proto__ 프로퍼티가 있으면 그 프로퍼티가 먼저 찾아져 프로토타입이 바뀌지 않는다는 것은 본문에서 설명만 하고 예제로 보이지 않습니다. 객체 리터럴 메서드의 super, __defineGetter__ 같은 다른 레거시 메서드, 디스트럭처링 패턴의 __proto__(디스트럭처링 대입의 패턴으로 쓰인 리터럴에는 중복 규칙이 적용되지 않는 것 포함), 클래스 필드 이름 __proto__, 프로토타입 오염 같은 보안 주제도 다루지 않습니다. 다만 객체 리터럴 메서드의 super로 하는 대입은 super 프로퍼티 대입 개념에서 다룹니다. Object.setPrototypeOf와 Reflect.setPrototypeOf는 프로토타입 바꾸기 개념에서 다룹니다.',
    'JSON.parse의 설명은 명세가 결과를 정의하는 방식이며, 엔진이 실제로 텍스트를 괄호로 감싸 스크립트로 파싱한다는 뜻은 아닙니다. reviver가 있을 때도 자기 프로퍼티가 생기지만 예제로 보이지 않습니다. JSON.rawJSON 같은 새 판 기능과 ParseJSON의 단계 번호는 다루지 않습니다.',
    '리터럴의 __proto__: 값이 익명 함수일 때 name을 받지 않는 것은 함수의 name 개념에서 다룹니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Object Initializer의 Early Errors',
      url: `${SPEC}sec-object-initializer-static-semantics-early-errors`,
    },
    {
      label: 'ECMAScript 명세 — PropertyDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-propertydefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — Object.prototype.__proto__',
      url: `${SPEC}sec-object.prototype.__proto__`,
    },
    { label: 'ECMAScript 명세 — ParseJSON', url: `${SPEC}sec-ParseJSON` },
    { label: 'ECMAScript 명세 — JSON.parse', url: `${SPEC}sec-json.parse` },
    { label: 'ECMAScript 명세 — Object.assign', url: `${SPEC}sec-object.assign` },
    { label: 'ECMAScript 명세 — CopyDataProperties', url: `${SPEC}sec-copydataproperties` },
    {
      label: 'ECMAScript 명세 — OrdinarySetWithOwnDescriptor',
      url: `${SPEC}sec-ordinarysetwithowndescriptor`,
    },
    {
      label: 'ECMA-404 — The JSON Data Interchange Syntax',
      url: 'https://ecma-international.org/publications-and-standards/standards/ecma-404/',
    },
    { label: 'MDN — 객체 초기자', url: `${MDN}Reference/Operators/Object_initializer` },
    {
      label: 'MDN — Object.prototype.__proto__',
      url: `${MDN}Reference/Global_Objects/Object/proto`,
    },
  ],
  reviewedAt: '2026-12-01',
} satisfies ConceptMeta
