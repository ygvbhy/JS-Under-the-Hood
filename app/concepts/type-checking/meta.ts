import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/'

export const concept = {
  slug: 'type-checking',
  title: '타입 확인 방법: instanceof의 결과는 왜 클래스가 바꿀 수 있을까',
  summary:
    'instanceof가 오른쪽 값의 Symbol.hasInstance 메서드를 부르는 과정과 bind로 만든 함수·원시 값에서의 결과, Array.isArray와 Object.prototype.toString 태그, constructor 비교가 각각 무엇을 보는지 실행으로 확인합니다.',
  category: 'objects',
  order: 302,
  tags: [
    'instanceof',
    'Symbol.hasInstance',
    'Array.isArray',
    'Object.prototype.toString',
    'Symbol.toStringTag',
    'constructor',
    'bind',
    '타입 확인',
    'OrdinaryHasInstance',
  ],
  goals: [
    'instanceof가 오른쪽 값의 Symbol.hasInstance 메서드를 찾아 부르고 결과를 불리언으로 바꾸며, 보통 함수는 Function.prototype에서 상속한 메서드가 프로토타입 체인을 비교한다는 것으로 클래스가 결과를 바꾸는 예를 설명할 수 있다.',
    'Function.prototype의 Symbol.hasInstance를 상속만 한 함수에 대입해도 결과가 바뀌지 않는 이유와, static 메서드·defineProperty로 자기 메서드를 정의하는 방법을 설명할 수 있다.',
    '원시 값, 맞지 않는 오른쪽 값, bind로 만든 함수에서 instanceof의 결과를 예측할 수 있다.',
    'Array.isArray, Object.prototype.toString, constructor 비교가 각각 무엇을 보는지 비교해 어떤 값에서 서로 다른 답을 내는지 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: '심벌', slug: 'symbol' },
    { label: 'this 바인딩', slug: 'this-binding' },
  ],
  related: [
    'prototype-chain',
    'symbol',
    'array-subclass',
    'array-index-length',
    'this-binding',
    'typeof-operator',
    'property-attributes',
    'strict-mode',
    'error-objects',
    'error-handling',
    'proxy-reflect',
    'class-basics',
    'to-primitive',
    'data-types',
    'realm',
    'dom-exception',
  ],
  examples: [
    {
      id: 'has-instance',
      file: 'has-instance.js',
      runtime: 'ecmascript',
      expectedOutput: ['true false false', 'true true', 'true false object'],
    },
    {
      id: 'has-instance-assign',
      file: 'has-instance-assign.js',
      runtime: 'ecmascript',
      expectedOutput: ['false false', 'false false function', 'true true'],
    },
    {
      id: 'primitive-rhs',
      file: 'primitive-rhs.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true false', 'TypeError TypeError', 'TypeError false false'],
    },
    {
      id: 'bound',
      file: 'bound.js',
      runtime: 'ecmascript',
      expectedOutput: ['undefined false', 'true true', 'false false'],
    },
    {
      id: 'array-checks',
      file: 'array-checks.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true false', 'true false true', 'true true false', 'false true'],
    },
    {
      id: 'tostring-tags',
      file: 'tostring-tags.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '[object Null] [object Undefined] [object Number] [object String]',
        '[object Arguments] [object Function] [object Error]',
        '[object Array] [object Number] [object Object]',
        '[object Array] false [object List] true',
      ],
    },
    {
      id: 'compare-table',
      file: 'compare-table.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '["[]","object",true,true,"[object Array]",true]',
        '["Object.create(Array.prototype)","object",true,false,"[object Object]",true]',
        '["Array.prototype","object",false,true,"[object Array]",true]',
        '["{ [Symbol.toStringTag]: \'Array\' }","object",false,false,"[object Array]",false]',
        '["arguments","object",false,false,"[object Arguments]",false]',
        '["null","object",false,false,"[object Null]","TypeError"]',
      ],
    },
  ],
  simplifications: [
    "예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고 console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 예제 2는 sloppy mode를 전제로 하며 첫 줄에 'use strict';를 붙이면 2번 줄의 대입이 TypeError를 던집니다. 나머지 예제는 붙여도 출력이 같습니다. 다른 엔진에서는 확인하지 않았습니다.",
    '예제 3과 비교표 예제는 오류 이름을 보이려고 try…catch와 e.name을 쓰며 오류 처리는 try/catch/finally 개념에서, 예제 6의 new Error로 만든 에러는 에러 객체 개념에서, 예제 1의 new Even()이 나머지 연산에서 숫자로 바뀌는 과정은 객체를 원시 값으로 개념에서 다룹니다. 비교표 예제의 JSON.stringify는 출력을 확인하려고만 쓰며 JSON 개념에서 다룹니다.',
    'instanceof와 OrdinaryHasInstance의 단계는 풀어 썼고 매개변수 이름은 쓰지 않습니다. 보통 함수가 상속한 Symbol.hasInstance 메서드를 거친다는 것과 Object.prototype.toString이 태그를 확인하는 순서는 출력으로 구별되지 않아 명세의 서술로만 씁니다. Symbol.hasInstance 값이 undefined·null이면 메서드가 없는 것으로 보고 그 밖의 함수 아닌 값이면 TypeError라는 GetMethod의 규칙은 한 구절로만 다룹니다.',
    '다른 realm(iframe)의 instanceof·Array.isArray는 realm 개념에서 다룹니다. Proxy의 getPrototypeOf 트랩이 instanceof에 주는 영향은 다루지 않습니다. Error.isError는 DOMException 개념에서 다룹니다. 프록시를 IsArray가 대상으로 다시 판정하는 것은 Proxy와 Reflect 개념에서 다룹니다.',
    'Object.prototype.toString은 명세가 builtinTag를 정하는 조건을 풀어 쓰고 예제에 나온 값의 태그만 실행으로 보이며, Symbol.toStringTag로 태그를 정한 내장 객체(Map·Promise 등)와 typed array·DOM 객체의 태그는 다루지 않습니다. Symbol.toStringTag 일반은 심벌 개념에서 다룹니다.',
    'Object.create(Array.prototype)로 만든 객체가 배열이 아닌 이유와 class extends Array는 내장 생성자 상속 개념에서 다룹니다.',
    '명세 링크는 현재 초안을 가리킵니다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 썼습니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — InstanceofOperator', url: `${SPEC}sec-instanceofoperator` },
    { label: 'ECMAScript 명세 — OrdinaryHasInstance', url: `${SPEC}sec-ordinaryhasinstance` },
    {
      label: 'ECMAScript 명세 — Function.prototype[%Symbol.hasInstance%]',
      url: `${SPEC}sec-function.prototype-%25symbol.hasinstance%25`,
    },
    { label: 'ECMAScript 명세 — IsArray', url: `${SPEC}sec-isarray` },
    { label: 'ECMAScript 명세 — Array.isArray', url: `${SPEC}sec-array.isarray` },
    {
      label: 'ECMAScript 명세 — Object.prototype.toString',
      url: `${SPEC}sec-object.prototype.tostring`,
    },
    {
      label: 'ECMAScript 명세 — Function.prototype.bind',
      url: `${SPEC}sec-function.prototype.bind`,
    },
    {
      label: 'ECMAScript 명세 — Bound Function Exotic Objects',
      url: `${SPEC}sec-bound-function-exotic-objects`,
    },
    {
      label: 'ECMAScript 명세 — Properties of the Array Prototype Object',
      url: `${SPEC}sec-properties-of-the-array-prototype-object`,
    },
    { label: 'MDN — instanceof', url: `${MDN}Reference/Operators/instanceof` },
    {
      label: 'MDN — Symbol.hasInstance',
      url: `${MDN}Reference/Global_Objects/Symbol/hasInstance`,
    },
    { label: 'MDN — Array.isArray', url: `${MDN}Reference/Global_Objects/Array/isArray` },
    {
      label: 'MDN — Object.prototype.toString',
      url: `${MDN}Reference/Global_Objects/Object/toString`,
    },
    {
      label: 'MDN — Symbol.toStringTag',
      url: `${MDN}Reference/Global_Objects/Symbol/toStringTag`,
    },
  ],
  reviewedAt: '2026-11-30',
} satisfies ConceptMeta
