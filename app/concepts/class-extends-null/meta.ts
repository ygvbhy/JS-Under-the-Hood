import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'class-extends-null',
  title: 'class extends null: class N extends null {}은 왜 new N()이 TypeError일까',
  summary:
    'extends null은 클래스를 파생 클래스로 만들어, 기본 생성자·super()가 부모 생성자로 꺼낸 클래스 자신의 [[Prototype]] Function.prototype이 생성자가 아니라 TypeError가 납니다. N.prototype의 프로토타입이 null이어서가 아닙니다.',
  category: 'objects',
  order: 242,
  tags: [
    'extends null',
    'class',
    '파생 클래스',
    'super',
    '기본 생성자',
    'ConstructorKind',
    'Function.prototype',
    'TypeError',
    'ReferenceError',
  ],
  goals: [
    'class N extends null이 정의 단계에서는 성공하고, N.prototype의 프로토타입을 null로, 클래스 N 자신의 [[Prototype]]을 Function.prototype으로 정한다는 것을 설명할 수 있다.',
    'extends 절이 있으면 값이 null이어도 파생 클래스가 되어, 기본 생성자와 super()가 클래스 자신의 [[Prototype]]에서 꺼낸 부모 생성자 Function.prototype이 생성자가 아니라 TypeError가 난다는 것을 설명할 수 있다.',
    'super()의 인수가 생성자 검사보다 먼저 평가된다는 것으로 오류가 나는 지점을 예측할 수 있다.',
    'prototype 프로퍼티가 null인 생성자 함수를 상속한 클래스는 만들어진다는 반례로, TypeError의 원인이 N.prototype의 프로토타입이 아니라 클래스 자신의 [[Prototype]]에서 꺼낸 부모 생성자라는 것을 구별할 수 있다.',
    'extends null 클래스의 생성자에서 super()를 부르지 않고 끝나면 ReferenceError, Object.create의 결과를 return하면 그 값이 결과가 된다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스 상속과 super', slug: 'class-inheritance' },
    { label: '클래스 기초', slug: 'class-basics' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: 'new 연산자', slug: 'new-operator' },
  ],
  related: [
    'class-inheritance',
    'class-basics',
    'prototype-chain',
    'new-operator',
    'set-prototype-of',
    'error-handling',
    'reflect-construct',
  ],
  examples: [
    {
      id: 'basic',
      file: 'basic.js',
      runtime: 'ecmascript',
      expectedOutput: ['defined function', 'TypeError', 'true null'],
    },
    {
      id: 'super-call',
      file: 'super-call.js',
      runtime: 'ecmascript',
      expectedOutput: ['start > arg > TypeError'],
    },
    {
      id: 'ctor-return',
      file: 'ctor-return.js',
      runtime: 'ecmascript',
      expectedOutput: ['ReferenceError', 'true hi undefined'],
    },
    {
      id: 'null-proto-parent',
      file: 'null-proto-parent.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true', 'true undefined'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다(클래스 본문은 항상 strict mode입니다). console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 예제의 try…catch와 e.name은 try/catch/finally 개념에서 다룹니다.",
    '오류 메시지의 문구는 명세가 정하지 않습니다. 본문의 문구는 Node 24와 Chromium에서 실측한 V8의 문구이고, 다른 엔진은 확인하지 않았습니다.',
    '확인용 코드의 Object.setPrototypeOf는 프로토타입 바꾸기 개념에서 다루며, 이 페이지는 클래스의 부모를 바꾸는 방법을 권하거나 자세히 다루지 않습니다. newTarget을 바꾸는 호출은 Reflect.construct와 함수 프록시 개념에서 다룹니다.',
    '생성자에서 객체를 return하는 경로에서는 그 클래스의 인스턴스 필드와 private 요소가 설치되지 않습니다. 이 페이지는 필드와 private 요소가 없는 클래스만 예로 듭니다.',
    '명세에서 기본 생성자를 설명하는 NOTE는 비규범이고, 규범 단계는 클래스 자신의 [[Prototype]]을 꺼내 생성자인지 검사하는 것입니다. 명세 링크는 현재 초안을 가리키며, 영어 인용은 초안과 ES2026판에서 문장이 같은 것만 씁니다.',
    '명세는 super(...)의 인수를 평가하기 전에 부모 생성자를 꺼내지만, Node 24에서는 인수를 평가하는 도중에 클래스 자신의 [[Prototype]]을 바꾸면 바뀐 값을 씁니다. 이 페이지의 예제는 인수를 평가하는 동안 [[Prototype]]을 바꾸지 않으므로 이 차이에 영향을 받지 않습니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — ClassDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classdefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — SuperCall (Evaluation)',
      url: `${SPEC}sec-super-keyword-runtime-semantics-evaluation`,
    },
    { label: 'ECMAScript 명세 — GetSuperConstructor', url: `${SPEC}sec-getsuperconstructor` },
    {
      label: 'ECMAScript 명세 — [[Construct]] ( argumentsList, newTarget ) (ECMAScript 함수)',
      url: `${SPEC}sec-ecmascript-function-objects-construct-argumentslist-newtarget`,
    },
    {
      label: 'ECMAScript 명세 — Properties of the Function Prototype Object',
      url: `${SPEC}sec-properties-of-the-function-prototype-object`,
    },
    { label: 'ECMAScript 명세 — IsConstructor', url: `${SPEC}sec-isconstructor` },
    { label: 'MDN — extends (영문)', url: `${MDN}Classes/extends` },
  ],
  reviewedAt: '2026-12-11',
} satisfies ConceptMeta
