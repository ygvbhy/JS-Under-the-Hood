import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'static-private-inheritance',
  title: 'static과 private의 상속: 서브클래스에서 static private 필드를 읽으면 왜 TypeError일까',
  summary:
    'static private 필드는 클래스 객체 자신에게만 있어서 서브클래스를 this로 부른 static 메서드에서 읽으면 TypeError입니다. 인스턴스 private의 상속, private 메서드, #x in 검사, static 블록을 실행으로 확인합니다.',
  category: 'objects',
  order: 247,
  tags: [
    'static',
    'private',
    'static private',
    'private 메서드',
    '#x in',
    '브랜드 검사',
    'static 블록',
    'PrivateElementFind',
    '상속',
    'extends',
    'TypeError',
  ],
  goals: [
    'private 요소는 프로퍼티처럼 체인으로 찾지 않고 객체 자신에게 있는 것만 본다는 것으로, 서브클래스를 this로 한 static 메서드의 TypeError를 설명할 수 있다.',
    '인스턴스 private은 서브클래스 인스턴스에서 동작하고 생성자를 거치지 않은 객체에서는 실패하는 이유를 설명할 수 있다.',
    'private 메서드가 프로토타입에 없고 대입하면 TypeError라는 것과 #x in 검사가 instanceof와 다른 점을 예측할 수 있다.',
    'static 블록이 static 필드와 소스 순서대로 클래스 평가 때 한 번 실행되고 this가 그 클래스라는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스는 함수다', slug: 'class-basics' },
    { label: '클래스 상속과 super', slug: 'class-inheritance' },
    { label: '클래스의 getter와 setter', slug: 'class-accessors' },
    { label: 'this 바인딩', slug: 'this-binding' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
  ],
  related: [
    'class-basics',
    'class-inheritance',
    'class-accessors',
    'this-binding',
    'prototype-chain',
    'property-order',
    'proxy-reflect',
    'class-computed-keys',
  ],
  examples: [
    {
      id: 'static-private',
      file: 'static-private.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 true true', 'TypeError', '2'],
    },
    {
      id: 'class-name',
      file: 'class-name.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 2 3'],
    },
    {
      id: 'instance-private',
      file: 'instance-private.js',
      runtime: 'ecmascript',
      expectedOutput: ['7 true', 'TypeError TypeError'],
    },
    {
      id: 'private-method',
      file: 'private-method.js',
      runtime: 'ecmascript',
      expectedOutput: ['hidden TypeError', 'TypeError hidden'],
    },
    {
      id: 'brand-check',
      file: 'brand-check.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true', 'true false false false', 'TypeError'],
    },
    {
      id: 'static-block',
      file: 'static-block.js',
      runtime: 'ecmascript',
      expectedOutput: ['a,block true,b,after', 'a b false a'],
    },
  ],
  simplifications: [
    "예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고 console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 클래스 본문은 늘 strict mode이며 모든 예제는 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. 실행 환경은 Node 하나이며 다른 엔진에서는 확인하지 않았습니다.",
    '예제는 오류를 보이려고 try…catch와 e.name을 쓰며, 오류 처리는 try/catch/finally 개념에서 다룹니다.',
    '명세는 private 메서드와 접근자를 인스턴스(static이면 클래스 객체)의 private 요소 목록에 더하는 것으로 설명하지만 함수는 공유되고 복사되지 않습니다(명세의 NOTE). [[PrivateElements]]는 명세의 객체 모델이며 엔진의 저장 방식이 아닙니다.',
    'private 이름의 문법 오류(클래스 밖 사용, 중복 선언, delete, 선언하지 않은 이름)는 실행 전에 걸러지는 SyntaxError라 예제로 보이지 않습니다. 공개 요소의 계산된 이름은 클래스의 계산된 키 개념에서 다루고, 데코레이터, static private 접근자는 다루지 않으며, 인스턴스의 private 접근자는 클래스의 getter와 setter 개념에서 다룹니다.',
    'static private 메서드도 this가 서브클래스이면 같은 이유로 TypeError이지만 예제가 아니라 표와 확인 코드로만 보입니다. 서브클래스마다 따로 상태를 두는 방법은 다루지 않습니다.',
    '프록시로 감싼 객체에서 private 접근이 실패하는 경우는 Proxy와 Reflect 개념에서 다룹니다. 부모 생성자가 다른 객체를 반환하면(return override) 파생 클래스의 private 요소는 super()가 돌려준 객체에 더해지므로 그 클래스가 만들지 않은 객체도 #x를 가질 수 있는데, 이 경우의 세부와 다른 realm, 브라우저 호스트가 일부 호스트 객체에서 이를 막는 HostEnsureCanAddPrivateElement는 다루지 않습니다.',
    '명세 링크는 현재 초안(tc39.es/ecma262)을 가리킵니다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 썼습니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — PrivateElementFind', url: `${SPEC}sec-privateelementfind` },
    { label: 'ECMAScript 명세 — PrivateGet', url: `${SPEC}sec-privateget` },
    { label: 'ECMAScript 명세 — PrivateSet', url: `${SPEC}sec-privateset` },
    {
      label: 'ECMAScript 명세 — PrivateMethodOrAccessorAdd',
      url: `${SPEC}sec-privatemethodoraccessoradd`,
    },
    {
      label: 'ECMAScript 명세 — InitializeInstanceElements',
      url: `${SPEC}sec-initializeinstanceelements`,
    },
    {
      label: 'ECMAScript 명세 — ClassDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classdefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — ClassStaticBlockDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classstaticblockdefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — Relational Operators의 Runtime Semantics: Evaluation',
      url: `${SPEC}sec-relational-operators-runtime-semantics-evaluation`,
    },
    { label: 'MDN — Private elements', url: `${MDN}Classes/Private_elements` },
    { label: 'MDN — static', url: `${MDN}Classes/static` },
    {
      label: 'MDN — Static initialization blocks',
      url: `${MDN}Classes/Static_initialization_blocks`,
    },
    { label: 'MDN — in 연산자', url: `${MDN}Operators/in` },
    {
      label: 'TC39 제안 — Ergonomic brand checks for Private Fields',
      url: 'https://github.com/tc39/proposal-private-fields-in-in',
    },
  ],
  reviewedAt: '2026-11-30',
} satisfies ConceptMeta
