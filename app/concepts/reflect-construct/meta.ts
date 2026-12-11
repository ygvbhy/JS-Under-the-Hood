import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'reflect-construct',
  title:
    'Reflect.construct와 함수 프록시: Reflect.construct(F, [], G)로 만든 객체는 왜 F의 인스턴스가 아닐까',
  summary:
    'Reflect.construct(F, 인수 목록, G)는 F의 본문을 new.target이 G인 채로 실행하고 새 객체의 프로토타입을 G.prototype에서 읽습니다. 함수 프록시의 apply·construct 트랩과, 호출·new 가능 여부를 대상이 정하는 것도 확인합니다.',
  category: 'objects',
  order: 308,
  tags: [
    'Reflect.construct',
    'Reflect.apply',
    'new.target',
    'newTarget',
    '[[Construct]]',
    '[[Call]]',
    'apply 트랩',
    'construct 트랩',
    '함수 프록시',
    'Proxy',
    'instanceof',
    'GetPrototypeFromConstructor',
    '내부 슬롯',
  ],
  goals: [
    'Reflect.construct가 target의 [[Construct]]를 인수 목록, newTarget과 함께 부르며, 실행되는 본문은 target의 것이고 new.target은 newTarget이라는 것을 설명할 수 있다.',
    'target이 새 객체를 만들 때 newTarget의 prototype을 프로토타입으로 쓰므로 결과가 F의 인스턴스가 아닌 경우와, newTarget.prototype에서 시작하는 프로토타입 체인에 F.prototype이 있어 인스턴스인 경우를 구별할 수 있다.',
    'Date 같은 내장 생성자를 target으로 하면 내부 슬롯은 target이, 프로토타입은 newTarget이 정해 둘이 어긋날 수 있고, newTarget의 prototype이 객체가 아니면 target이 정한 기본 프로토타입이 쓰인다는 것을 예측할 수 있다.',
    'target이나 newTarget이 생성자가 아니거나 인수 목록이 객체가 아니면 Reflect.construct가 TypeError를 던진다는 것을 예측할 수 있다.',
    '함수를 감싼 프록시에서 apply·construct 트랩이 가로채는 연산과 받는 인수, 프록시를 호출하거나 new할 수 있는지는 트랩이 아니라 대상이 정한다는 것, construct 트랩이 객체가 아닌 값을 돌려주면 TypeError라는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: 'new 연산자', slug: 'new-operator' },
    { label: '클래스 상속과 super', slug: 'class-inheritance' },
    { label: 'Proxy와 Reflect', slug: 'proxy-reflect' },
    { label: '타입 확인 방법', slug: 'type-checking' },
    { label: 'Date', slug: 'date' },
  ],
  related: [
    'new-operator',
    'class-inheritance',
    'proxy-reflect',
    'type-checking',
    'typeof-operator',
    'arrow-functions',
    'array-like-objects',
    'date',
    'prototype-chain',
    'array-subclass',
    'promise-map-set-subclass',
    'realm',
    'error-handling',
  ],
  examples: [
    {
      id: 'reflect-construct',
      file: 'reflect-construct.js',
      runtime: 'ecmascript',
      expectedOutput: ['F G function', 'true false true', 'hello'],
    },
    {
      id: 'class-target',
      file: 'class-target.js',
      runtime: 'ecmascript',
      expectedOutput: ['D D', 'true true true', 'D field undefined B field'],
    },
    {
      id: 'not-constructor',
      file: 'not-constructor.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'TypeError', 'TypeError', 'a'],
    },
    {
      id: 'builtin-date',
      file: 'builtin-date.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true undefined', '[object Date] 0', 'true [object Object]', 'true 5'],
    },
    {
      id: 'function-proxy',
      file: 'function-proxy.js',
      runtime: 'ecmascript',
      expectedOutput: ['8 10 function', '1 true false', '7 true'],
    },
    {
      id: 'callable',
      file: 'callable.js',
      runtime: 'ecmascript',
      expectedOutput: ['object', 'TypeError', 'function 1', 'TypeError false', 'TypeError'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 strict mode가 아닌 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 예제의 try…catch는 try/catch/finally 개념에서 다룹니다.",
    '이 페이지의 트랩은 apply와 construct입니다. get·set·has·ownKeys 트랩은 Proxy와 Reflect 개념에서 다루고, 그 밖의 트랩은 다루지 않습니다. 함수 프록시의 get 트랩으로 prototype 읽기를 바꾸는 경우, bind로 만든 함수를 target이나 newTarget으로 쓰는 경우, Reflect.apply와 Function.prototype.apply의 차이, 꼬리 호출은 다루지 않습니다.',
    'newTarget의 prototype이 객체가 아닐 때 쓰는 기본 프로토타입은 명세상 newTarget의 realm에서 가져옵니다. 예제는 모두 한 realm에서 실행하므로 이 경우를 구별하지 않으며, 다른 realm의 newTarget은 다루지 않습니다. realm은 realm 개념에서 다룹니다.',
    '결과가 target이 만든 새 객체라는 설명은 target이 기반 생성자이거나 newTarget으로 객체를 만드는 내장 생성자이고 본문이 다른 객체를 돌려주지 않는 경우입니다. 본문이 객체를 return하면 그 객체가 결과라는 것은 new 연산자 개념에서 다룹니다. target이 파생 클래스이면 자기 [[Construct]]에서 객체를 만들지 않고 super()가 newTarget을 그대로 부모에게 넘기며(프로토타입은 여전히 newTarget의 prototype), 이것은 클래스 상속과 super 개념에서 다룹니다. 내장 생성자는 Date를 예제로 보이고 Array·Map·Error·Proxy만 확인용 코드로 확인했습니다. Proxy처럼 newTarget을 쓰지 않는 내장 생성자도 있습니다.',
    '내부 메서드([[Call]], [[Construct]])와 내부 슬롯([[DateValue]])은 명세의 객체 모델이며 엔진의 저장 방식이 아닙니다. instanceof는 생성자가 Symbol.hasInstance를 따로 재정의하지 않아 Function.prototype의 Symbol.hasInstance 메서드가 쓰이는 경우만 다루며, instanceof의 규칙은 타입 확인 방법 개념에서 다룹니다.',
    '명세 링크는 현재 초안(tc39.es/ecma262)을 가리킵니다. 영어 인용은 초안과 ES2026판에서 문장이 같은 것만 쓰고, 알고리즘 단계는 판마다 변수 이름이 달라 풀어 썼습니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — Reflect.construct', url: `${SPEC}sec-reflect.construct` },
    { label: 'ECMAScript 명세 — Reflect.apply', url: `${SPEC}sec-reflect.apply` },
    { label: 'ECMAScript 명세 — Construct', url: `${SPEC}sec-construct` },
    {
      label: 'ECMAScript 명세 — OrdinaryCreateFromConstructor',
      url: `${SPEC}sec-ordinarycreatefromconstructor`,
    },
    {
      label: 'ECMAScript 명세 — GetPrototypeFromConstructor',
      url: `${SPEC}sec-getprototypefromconstructor`,
    },
    {
      label: 'ECMAScript 명세 — [[Construct]] ( argumentsList, newTarget ) (ECMAScript 함수)',
      url: `${SPEC}sec-ecmascript-function-objects-construct-argumentslist-newtarget`,
    },
    {
      label: 'ECMAScript 명세 — [[Call]] ( thisArgument, argumentsList ) (Proxy)',
      url: `${SPEC}sec-proxy-object-internal-methods-and-internal-slots-call-thisargument-argumentslist`,
    },
    {
      label: 'ECMAScript 명세 — [[Construct]] ( argumentsList, newTarget ) (Proxy)',
      url: `${SPEC}sec-proxy-object-internal-methods-and-internal-slots-construct-argumentslist-newtarget`,
    },
    { label: 'ECMAScript 명세 — ProxyCreate', url: `${SPEC}sec-proxycreate` },
    { label: 'ECMAScript 명세 — Date ( ...values )', url: `${SPEC}sec-date` },
    { label: 'ECMAScript 명세 — OrdinaryHasInstance', url: `${SPEC}sec-ordinaryhasinstance` },
    { label: 'MDN — Reflect.construct() (영문)', url: `${MDN}Global_Objects/Reflect/construct` },
    { label: 'MDN — Reflect.apply() (영문)', url: `${MDN}Global_Objects/Reflect/apply` },
    { label: 'MDN — handler.apply() (영문)', url: `${MDN}Global_Objects/Proxy/Proxy/apply` },
    {
      label: 'MDN — handler.construct() (영문)',
      url: `${MDN}Global_Objects/Proxy/Proxy/construct`,
    },
    { label: 'MDN — new.target (영문)', url: `${MDN}Operators/new.target` },
  ],
  reviewedAt: '2026-12-11',
} satisfies ConceptMeta
