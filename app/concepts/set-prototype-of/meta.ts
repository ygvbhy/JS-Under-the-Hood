import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'set-prototype-of',
  title: '프로토타입 바꾸기: Object.setPrototypeOf는 왜 순환이면 TypeError일까',
  summary:
    '[[SetPrototypeOf]]가 false면 Object.setPrototypeOf는 TypeError, Reflect.setPrototypeOf는 false입니다. Proxy보다 대상을 먼저 만나는 순환, 확장 불가 대상·Object.prototype에 준 다른 값이 그렇습니다.',
  category: 'objects',
  order: 309,
  tags: [
    'setPrototypeOf',
    'Reflect.setPrototypeOf',
    '[[SetPrototypeOf]]',
    '__proto__',
    '순환',
    'preventExtensions',
    'immutable prototype',
    'Proxy',
  ],
  goals: [
    '프로토타입을 바꾸는 연산이 성공 여부를 불리언으로 돌려주고, Object.setPrototypeOf와 __proto__ setter는 false를 TypeError로, Reflect.setPrototypeOf는 false 그대로 돌려준다는 것을 예측할 수 있다.',
    '체인에 Proxy가 없으면 새 프로토타입의 체인을 따라 올라가며 대상을 만나는지 검사하므로, 새 프로토타입의 직접 프로토타입이 대상이 아니어도 순환이면 실패한다는 것을 예측할 수 있다.',
    '확장할 수 없는 객체는 다른 프로토타입으로 바꿀 수 없지만 지금과 같은 값이면 성공한다는 것을 설명할 수 있다.',
    'Object.prototype의 프로토타입을 다른 값으로 바꿀 수 없는 이유가 확장 불가나 순환이 아니라 immutable prototype의 규칙(SetImmutablePrototype) 때문이라는 것을 설명할 수 있다.',
    'Object.setPrototypeOf가 원시 값 대상을 그대로 돌려주는 경우와, Proxy 때문에 순환 검사가 멈춰 순환이 생길 수 있는 경우를 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
    { label: 'Proxy와 Reflect', slug: 'proxy-reflect' },
  ],
  related: [
    'prototype-chain',
    'property-attributes',
    'proxy-reflect',
    'object-literal-proto',
    'error-handling',
    'class-extends-null',
  ],
  examples: [
    {
      id: 'cycle',
      file: 'cycle.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'false false true', 'TypeError'],
    },
    {
      id: 'object-prototype',
      file: 'object-prototype.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'true false', 'true true'],
    },
    {
      id: 'non-extensible',
      file: 'non-extensible.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'true false true', 'TypeError'],
    },
    {
      id: 'primitive-arguments',
      file: 'primitive-arguments.js',
      runtime: 'ecmascript',
      expectedOutput: ['true string', 'TypeError', 'TypeError', 'TypeError'],
    },
    {
      id: 'proxy-cycle',
      file: 'proxy-cycle.js',
      runtime: 'ecmascript',
      expectedOutput: ['true', 'true true', 'false'],
    },
  ],
  simplifications: [
    '예제 1부터 4의 체인에는 Proxy가 없습니다. 체인에 Proxy가 끼는 경우는 예제 5에서만 봅니다. 순환 검사가 멈추는 조건은 명세상 [[GetPrototypeOf]]가 일반 객체의 것이 아닌 객체를 만나는 것이고, 이 페이지는 그런 객체로 Proxy만 다룹니다.',
    'Proxy의 setPrototypeOf 트랩과 그 트랩이 지켜야 하는 불변 조건은 다루지 않습니다.',
    '웹 브라우저의 window나 location처럼 호스트가 따로 정하는 immutable prototype 객체는 HTML 표준이 정하며 다루지 않습니다. 이 페이지에서 immutable prototype 객체로 보이는 것은 ECMAScript가 정한 Object.prototype뿐입니다.',
    '예제 5는 Proxy 때문에 만들어진 순환 체인에서 프로퍼티를 읽지 않습니다. 그런 체인에서 없는 키를 찾을 때의 RangeError는 확인용 코드로 Node에서만 확인한 엔진의 결과입니다. 명세의 알고리즘을 그대로 따르면 탐색이 끝나지 않고, 명세는 이때의 결과를 따로 정하지 않습니다.',
    '__proto__ setter의 다른 분기(대상이 객체가 아니거나 값이 객체도 null도 아닐 때 등)는 객체 리터럴의 __proto__ 키 개념에서 다룹니다.',
    '모듈 네임스페이스 객체의 프로토타입은 다루지 않고, 클래스의 extends null은 class extends null 개념에서 다룹니다. 프로토타입을 바꾸는 일의 성능은 명세가 정하지 않아 다루지 않습니다.',
    '결과 정리표의 일부 칸은 예제가 아니라 별도로 실행한 확인용 코드로 확인한 값입니다.',
    '예제는 오류를 try와 catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다.',
    "console.log는 값을 출력하는 호스트 API이고 ECMAScript 언어의 일부가 아닙니다. 예제는 Node의 vm에서 스크립트로 실행한 결과이고, 5개 모두 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — OrdinarySetPrototypeOf',
      url: `${SPEC}sec-ordinarysetprototypeof`,
    },
    {
      label: 'ECMAScript 명세 — OrdinaryGet',
      url: `${SPEC}sec-ordinaryget`,
    },
    {
      label: 'ECMAScript 명세 — OrdinaryHasProperty',
      url: `${SPEC}sec-ordinaryhasproperty`,
    },
    {
      label: 'ECMAScript 명세 — Object.setPrototypeOf',
      url: `${SPEC}sec-object.setprototypeof`,
    },
    {
      label: 'ECMAScript 명세 — Reflect.setPrototypeOf',
      url: `${SPEC}sec-reflect.setprototypeof`,
    },
    {
      label: 'ECMAScript 명세 — Immutable Prototype Exotic Objects',
      url: `${SPEC}sec-immutable-prototype-exotic-objects`,
    },
    {
      label: 'ECMAScript 명세 — Properties of the Object Prototype Object',
      url: `${SPEC}sec-properties-of-the-object-prototype-object`,
    },
    {
      label: 'ECMAScript 명세 — Proxy의 [[SetPrototypeOf]]',
      url: `${SPEC}sec-proxy-object-internal-methods-and-internal-slots-setprototypeof-v`,
    },
    {
      label: 'ECMAScript 명세 — set Object.prototype.__proto__',
      url: `${SPEC}sec-set-object.prototype.__proto__`,
    },
    {
      label: 'MDN — Object.setPrototypeOf',
      url: 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Object/setPrototypeOf',
    },
    {
      label: 'MDN — Reflect.setPrototypeOf',
      url: 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Reflect/setPrototypeOf',
    },
  ],
  reviewedAt: '2026-12-07',
} satisfies ConceptMeta
