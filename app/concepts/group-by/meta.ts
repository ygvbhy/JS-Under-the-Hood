import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'group-by',
  title: 'Object.groupBy와 Map.groupBy: Object.groupBy의 결과에는 왜 hasOwnProperty가 없을까',
  summary:
    'Object.groupBy는 프로토타입이 null인 객체에 그룹을 담아 Object.prototype을 상속하지 않고 키를 프로퍼티 키로 바꿉니다. -0만 +0으로 바꿔 키를 쓰는 Map.groupBy와의 차이, 이터러블을 도는 방식, 하위 클래스에서의 결과를 실행으로 확인합니다.',
  category: 'objects',
  order: 331,
  tags: [
    'groupBy',
    'Object.groupBy',
    'Map.groupBy',
    '그룹',
    'null 프로토타입',
    'ToPropertyKey',
    '프로퍼티 키',
    'SameValue',
    '-0',
    'NaN',
    '이터러블',
  ],
  goals: [
    'Object.groupBy의 결과는 프로토타입이 null이라 Object.prototype의 프로퍼티를 물려받지 않아서, 그룹으로 만들지 않은 constructor 같은 이름이 in 연산자와 읽기에 걸리지 않고, 같은 그룹을 Object.assign으로 새 객체에 넣으면 걸린다는 것을 예측할 수 있다.',
    'Object.groupBy는 콜백이 돌려준 값을 ToPropertyKey로 바꿔 묶고 Map.groupBy는 -0만 +0으로 바꾼 키를 SameValue로 묶는다는 차이로, 같은 입력의 결과 그룹 수를 예측할 수 있다.',
    '그룹은 변환된 키가 처음 나온 순서로 생기며, Object.groupBy 결과의 키 목록은 일반 객체의 키 나열 규칙을 따른다는 것을 설명할 수 있다.',
    '두 함수가 이터러블을 이터레이터로 돌며 콜백에 값과 순번 두 개만 넘기고, Map을 상속한 클래스에서 groupBy를 불러도 Map을 돌려준다는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: 'Set과 Map', slug: 'set-map' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: '이터러블과 for...of', slug: 'iterable-for-of' },
  ],
  related: [
    'set-map',
    'prototype-chain',
    'property-keys',
    'property-order',
    'to-primitive',
    'iterable-for-of',
    'spread-destructuring',
    'static-private-inheritance',
    'array-higher-order-functions',
    'array-like-objects',
    'error-handling',
    'json',
    'promise-map-set-subclass',
  ],
  examples: [
    {
      id: 'null-prototype',
      file: 'null-prototype.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '{"odd":[1,3,5],"even":[2,4]}',
        'true',
        'false undefined',
        'true',
        'TypeError',
      ],
    },
    {
      id: 'group-lookup',
      file: 'group-lookup.js',
      runtime: 'ecmascript',
      expectedOutput: ['true', 'false true', 'undefined function', 'false false'],
    },
    {
      id: 'keys',
      file: 'keys.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '["0","1","NaN"]',
        '2 2 2',
        '4 ["number","number","string","number"]',
        'false true',
      ],
    },
    {
      id: 'key-order',
      file: 'key-order.js',
      runtime: 'ecmascript',
      expectedOutput: ['["2","10","b","a"]', '["b",10,"a",2]', '[10,10] [10,10]'],
    },
    {
      id: 'iterable',
      file: 'iterable.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '["1:2","2:1"]',
        '0:1:undefined 1:undefined:undefined 2:3:undefined',
        '["number","undefined"]',
        'TypeError',
      ],
    },
    {
      id: 'map-subclass',
      file: 'map-subclass.js',
      runtime: 'ecmascript',
      expectedOutput: ['true', 'false true', 'true', '[["odd",[1,3]],["even",[2]]]'],
    },
  ],
  simplifications: [
    "Object.groupBy와 Map.groupBy는 ES2024판에 추가되어 책 범위 밖입니다. 예제는 Node 24의 vm에서 스크립트로 실행했고 'use strict'를 붙여도 출력이 같습니다. 예제의 console은 호스트가 제공하는 API입니다.",
    '콜백이나 키 변환이 예외를 던지면 groupBy는 읽던 이터레이터를 닫고 그 예외를 던집니다. 이 단계와 순번이 2^53 − 1에 이르면 TypeError를 던지는 단계는 다루지 않습니다. items가 null·undefined이거나 콜백이 함수가 아니면 TypeError라는 것까지만 씁니다.',
    'Map.groupBy는 결과 Map의 set 메서드를 부르지 않고 엔트리를 직접 넣습니다. 결과 프로퍼티의 어트리뷰트(쓰기·열거·삭제 가능)는 다루지 않습니다.',
    '키를 프로퍼티 키로 바꾸는 ToPropertyKey와 객체가 문자열이 되는 과정은 프로퍼티 키·객체를 원시 값으로 개념에서, 일반 객체의 키 나열 순서는 프로퍼티 순서 개념에서, SameValueZero와 Map의 삽입 순서는 Set과 Map 개념에서, 배열 이터레이터가 구멍과 length를 다루는 방식은 이터러블과 for...of 개념에서 다룹니다.',
    '예제는 오류를 try…catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다. 출력에 객체와 배열을 보이려고 JSON.stringify를 씁니다(JSON 개념).',
    'Map 생성자가 하위 클래스의 set을 부르는 것과 Map의 메서드가 species를 읽지 않는 것은 Promise와 Map·Set의 상속 개념에서 다룹니다.',
    '명세 링크는 현재 초안입니다. ES2024판은 Map.groupBy의 -0 처리를 GroupBy 안의 한 단계로 쓰고, ES2025판과 초안은 CanonicalizeKeyedCollectionKey를 부르지만 결과는 같습니다. 인용은 ES2025판과 초안에 글자가 같은 문장만 씁니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Object.groupBy',
      url: `${SPEC}sec-object.groupby`,
    },
    {
      label: 'ECMAScript 명세 — Map.groupBy',
      url: `${SPEC}sec-map.groupby`,
    },
    {
      label: 'ECMAScript 명세 — GroupBy',
      url: `${SPEC}sec-groupby`,
    },
    {
      label: 'ECMAScript 명세 — AddValueToKeyedGroup',
      url: `${SPEC}sec-add-value-to-keyed-group`,
    },
    {
      label: 'ECMAScript 명세 — ToPropertyKey',
      url: `${SPEC}sec-topropertykey`,
    },
    {
      label: 'MDN — Object.groupBy (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy',
    },
    {
      label: 'MDN — Map.groupBy (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy',
    },
  ],
  reviewedAt: '2026-12-17',
} satisfies ConceptMeta
