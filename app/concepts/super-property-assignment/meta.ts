import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'super-property-assignment',
  title: 'super 프로퍼티 대입: super.x = 2는 왜 부모가 아니라 this에 x를 만들까',
  summary:
    'super.x = v는 메서드의 [[HomeObject]]가 가진 [[Prototype]]부터 x를 찾지만 값은 this가 받습니다. 처음 만난 x가 쓰기 가능한 데이터 프로퍼티면 그 값은 그대로이고 this에 자기 x가 없을 때 생기며, 다시 읽은 super.x는 부모 쪽 값입니다.',
  category: 'objects',
  order: 246,
  tags: [
    'super',
    'super 대입',
    '[[HomeObject]]',
    '[[Set]]',
    'receiver',
    '섀도잉',
    'setter',
    '데이터 프로퍼티',
    'TypeError',
  ],
  goals: [
    'super.x = v가 메서드의 [[HomeObject]](B.prototype에 정의된 메서드라면 B.prototype)가 가진 [[Prototype]]에서 x를 찾기 시작하고, 값을 받는 쪽으로 this를 넘기는 대입이라는 것을 설명할 수 있다.',
    '부모 쪽에서 처음 만난 x가 쓰기 가능한 데이터 프로퍼티이거나 체인에 x가 없으면 값이 this에 쓰여, this에 자기 x가 없으면 새로 생기고 쓰기 가능한 자기 x가 있으면 값만 바뀐다는 것을 예측할 수 있다.',
    'super.count += 1이 부모 쪽 값을 읽고 this에 쓰기 때문에 여러 번 불러도 값이 늘지 않는 이유를 설명할 수 있다.',
    'super.v = x가 this.v = x와 달리 서브클래스 prototype의 setter를 건너뛰는 것을 찾기 시작하는 곳의 차이로 설명할 수 있다.',
    '부모 쪽에서 처음 만난 x가 쓰기 불가 데이터 프로퍼티이거나 getter만 있는 접근자이면 클래스 안의 super 대입이 TypeError라는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스 상속과 super', slug: 'class-inheritance' },
    { label: '클래스의 getter와 setter', slug: 'class-accessors' },
    { label: '프로토타입 체인', slug: 'prototype-chain' },
    { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
  ],
  related: [
    'class-inheritance',
    'class-accessors',
    'prototype-chain',
    'property-attributes',
    'strict-mode',
    'arrow-functions',
    'error-handling',
  ],
  examples: [
    {
      id: 'data-parent',
      file: 'data-parent.js',
      runtime: 'ecmascript',
      expectedOutput: ['2 1', 'true 1'],
    },
    {
      id: 'counter',
      file: 'counter.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 1 0'],
    },
    {
      id: 'skip-own-setter',
      file: 'skip-own-setter.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 false', '1 true 3 1'],
    },
    {
      id: 'parent-blocks',
      file: 'parent-blocks.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'TypeError', 'false false getter 1'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. 클래스 본문은 항상 strict mode라 예제의 대입 실패는 TypeError로 드러납니다(strict mode 개념). console은 ECMAScript가 아니라 호스트가 제공하는 API이고, 예제의 try…catch와 e.name은 try/catch/finally 개념에서 다룹니다.",
    '객체 리터럴 메서드의 [[HomeObject]]와 메서드 축약은 화살표 함수와 메서드 축약 개념에서 다룹니다. 객체 리터럴 메서드는 클래스와 달리 strict mode가 아닐 수 있어, sloppy mode에서는 실패한 super 대입이 오류 없이 무시됩니다(strict mode 개념).',
    '명세는 super.x = v에서 부모 쪽 기준 객체를 오른쪽 값을 평가하기 전에 정하지만, Node 24에서는 오른쪽 값을 평가하는 도중에 [[HomeObject]]의 [[Prototype]]을 바꾸면 대입에 바뀐 쪽을 씁니다(+= 같은 복합 대입도 쓰기는 바뀐 쪽입니다). 이 페이지의 예제는 그렇게 바꾸지 않아 영향이 없습니다.',
    '다루지 않는 것: static 메서드의 super 대입, super[식] = v에서 키를 변환하는 시점, 파생 생성자에서 super()를 부르기 전의 super 대입, 부모 쪽에 Proxy가 있는 경우, 메서드가 정의된 객체의 [[Prototype]]이 null인 경우, 메서드를 빌려 this를 부모 쪽 객체 자신이나 객체가 아닌 값으로 바꾸는 경우. 메서드 안 화살표 함수의 super는 화살표 함수와 메서드 축약 개념에서 다룹니다.',
    '명세 링크는 현재 초안을 가리키고, 영어 인용은 초안과 ES2026판에서 문장이 같은 것만 씁니다. 판마다 변수 이름이 다른 단계는 풀어 썼습니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — SuperProperty (Evaluation)',
      url: `${SPEC}sec-super-keyword-runtime-semantics-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — MakeSuperPropertyReference',
      url: `${SPEC}sec-makesuperpropertyreference`,
    },
    { label: 'ECMAScript 명세 — GetSuperBase', url: `${SPEC}sec-getsuperbase` },
    { label: 'ECMAScript 명세 — PutValue', url: `${SPEC}sec-putvalue` },
    {
      label: 'ECMAScript 명세 — OrdinarySetWithOwnDescriptor',
      url: `${SPEC}sec-ordinarysetwithowndescriptor`,
    },
    { label: 'MDN — super (영문)', url: `${MDN}Operators/super` },
  ],
  reviewedAt: '2026-12-14',
} satisfies ConceptMeta
