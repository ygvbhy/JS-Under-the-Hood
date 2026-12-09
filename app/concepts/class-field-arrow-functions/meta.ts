import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'class-field-arrow-functions',
  title: '클래스 필드의 화살표 함수: 메서드는 떼면 this를 잃는데 필드의 화살표 함수는 왜 안 잃을까',
  summary:
    '클래스의 인스턴스 필드에 둔 화살표 함수가 떼어 내 불러도 this를 잃지 않는 이유를, 필드 초기화 식이 새 인스턴스를 this로 실행된다는 명세 동작으로 확인합니다. 인스턴스마다 새 함수가 생기는 것과 하위 클래스의 같은 이름 메서드가 가려지는 것도 봅니다.',
  category: 'objects',
  order: 251,
  tags: [
    '클래스 필드',
    '화살표 함수',
    'this',
    '인스턴스 필드',
    'DefineField',
    '자기 프로퍼티',
    'super',
    'strict mode',
  ],
  goals: [
    '클래스의 인스턴스 필드에 둔 화살표 함수는 떼어 내 불러도 this가 그 인스턴스이고, 같은 클래스의 메서드는 떼어 내 객체 없이 부르면 this가 undefined라는 것을 예측할 수 있다.',
    '필드 초기화 식이 인스턴스를 만들 때마다 실행되어 화살표 함수가 인스턴스마다 새로 만들어지고, prototype이 아니라 인스턴스의 열거 가능한 자기 프로퍼티가 된다는 것을 설명할 수 있다.',
    '필드에 둔 일반 함수 식은 this가 호출 방식으로 정해지므로, 필드에 둔 함수 식 가운데 떼어 내도 this가 인스턴스로 유지되는 것은 화살표 함수라는 것을 구별할 수 있다.',
    '부모 클래스의 화살표 필드는 인스턴스의 자기 프로퍼티라서 하위 클래스의 같은 이름 메서드를 가린다는 것을 예측할 수 있다.',
    '하위 클래스의 static이 아닌 메서드에서 super.이름은 부모 prototype 체인에서 찾으므로 부모의 화살표 필드를 찾지 못한다는 것을 설명할 수 있다.',
    '하위 클래스가 같은 이름의 필드를 정의하면 같은 키로 다시 정의되어 값이 바뀐다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스는 함수다', slug: 'class-basics' },
    { label: '화살표 함수와 메서드 축약', slug: 'arrow-functions' },
  ],
  related: [
    'class-basics',
    'arrow-functions',
    'this-binding',
    'class-accessors',
    'class-computed-keys',
    'class-inheritance',
    'strict-mode',
    'es-modules',
  ],
  examples: [
    {
      id: 'field-arrow-this',
      file: 'field-arrow-this.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 2 2', 'true true true'],
    },
    {
      id: 'own-per-instance',
      file: 'own-per-instance.js',
      runtime: 'ecmascript',
      expectedOutput: ['true false false true', 'false true', '2 1 ["count","inc"]'],
    },
    {
      id: 'initializer-this',
      file: 'initializer-this.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true', 'true true', 'true'],
    },
    {
      id: 'subclass-shadow',
      file: 'subclass-shadow.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'base field child+base method undefined',
        'true child method',
        'child field',
      ],
    },
  ],
  simplifications: [
    '명세는 필드의 초기화 식마다 함수를 만들어 두고 인스턴스를 만들 때 그 인스턴스를 this로 호출합니다. 명세는 이 함수를 필드 정의 레코드의 [[Initializer]]에 저장하고, 이 페이지는 초기화 함수라고 부릅니다. 이 함수는 코드에서 직접 꺼낼 수 없습니다.',
    '결과와 이유의 모델 1B와 3B는 스크립트 최상위의 this가 전역 객체라는 전제의 출력입니다. ES 모듈 최상위의 this는 undefined라서(ES 모듈 개념에서 다룹니다) ES 모듈로 실행하면 모델 1B는 TypeError로 멈춥니다.',
    'static 필드(초기화 식의 this가 클래스 자신)의 화살표 함수, private 필드, 필드 초기화 식의 arguments, 필드에 둔 함수의 name, 생성자에서 bind로 this를 정해 두는 방법은 다루지 않습니다. 부모 생성자가 실행되는 동안 하위 클래스의 필드가 아직 정의되지 않은 시점은 클래스 상속과 super 개념의 필드 초기화 순서와 같은 규칙이며 따로 보이지 않습니다.',
    "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — ClassFieldDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classfielddefinitionevaluation`,
    },
    { label: 'ECMAScript 명세 — DefineField', url: `${SPEC}sec-definefield` },
    {
      label: 'ECMAScript 명세 — InitializeInstanceElements',
      url: `${SPEC}sec-initializeinstanceelements`,
    },
    {
      label: 'ECMAScript 명세 — Arrow Function Definitions',
      url: `${SPEC}sec-arrow-function-definitions`,
    },
    { label: 'ECMAScript 명세 — Strict Mode Code', url: `${SPEC}sec-strict-mode-code` },
    { label: 'MDN — 화살표 함수 표현식', url: `${MDN}Functions/Arrow_functions` },
  ],
  reviewedAt: '2026-12-09',
} satisfies ConceptMeta
