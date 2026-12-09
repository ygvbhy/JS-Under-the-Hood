import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'class-computed-keys',
  title: '클래스의 계산된 키: [key()] = val()에서 key()는 왜 한 번만 불릴까',
  summary:
    '클래스 요소의 계산된 키는 클래스를 정의할 때 소스 순서대로 한 번 평가됩니다. 필드 값은 new마다, static 필드 값과 static 블록은 모든 키 뒤에 실행됩니다.',
  category: 'objects',
  order: 248,
  tags: [
    '계산된 키',
    'computed key',
    '클래스 필드',
    'static',
    'static 블록',
    '초기화 순서',
    'ToPropertyKey',
    'TDZ',
  ],
  goals: [
    '클래스 요소의 계산된 키가 클래스를 정의할 때 소스 순서대로 한 번 평가되고 new로는 다시 평가되지 않는다는 것을 예측할 수 있다.',
    '인스턴스 필드의 값은 new마다 평가되고, static 필드의 값과 static 블록은 모든 요소의 키를 평가한 뒤 소스 순서대로 실행된다는 것을 예측할 수 있다.',
    '계산된 이름의 getter 키가 읽을 때마다 평가되지 않고 정의할 때 한 번 평가된다는 것을 설명할 수 있다.',
    '계산된 키에서는 클래스 이름(이름 있는 클래스의 안쪽 이름 바인딩)이 초기화 전이라 ReferenceError가 나지만 필드 초기화 식에서는 클래스 이름을 쓸 수 있다는 것을 설명할 수 있다.',
    '같은 키의 인스턴스 필드와 static이 아닌 메서드가 있을 때 인스턴스에서 필드가 보이는 이유를 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스는 함수다', slug: 'class-basics' },
    { label: '프로퍼티 키', slug: 'property-keys' },
    { label: 'static과 private의 상속', slug: 'static-private-inheritance' },
  ],
  related: [
    'class-basics',
    'class-inheritance',
    'class-accessors',
    'static-private-inheritance',
    'property-keys',
    'tdz',
    'to-primitive',
    'symbol',
    'error-handling',
    'default-parameters',
    'class-field-arrow-functions',
  ],
  examples: [
    {
      id: 'definition-order',
      file: 'definition-order.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '["key1","key2","key3","key4","val3"]',
        '["val1","val4","val1","val4"]',
        '["k1","k4"] ["constructor","k2"] ["k3"]',
      ],
    },
    {
      id: 'static-after-keys',
      file: 'static-after-keys.js',
      runtime: 'ecmascript',
      expectedOutput: ['["key1","key2","key3","val1","block","val2"]', 'g g 0'],
    },
    {
      id: 'value-per-new',
      file: 'value-per-new.js',
      runtime: 'ecmascript',
      expectedOutput: ['["id0","b"] ["id0","b"]', '1 2 3 4'],
    },
    {
      id: 'class-name-tdz',
      file: 'class-name-tdz.js',
      runtime: 'ecmascript',
      expectedOutput: ['ReferenceError', 'function function'],
    },
    {
      id: 'object-key-shadow',
      file: 'object-key-shadow.js',
      runtime: 'ecmascript',
      expectedOutput: ['1', '1 function', 'string true'],
    },
  ],
  simplifications: [
    '생성자를 직접 쓴 기반 클래스에서는 필드가 생성자의 매개변수 기본값보다도 먼저 초기화됩니다. 이 경우는 예제로 보이지 않고, 매개변수 기본값 자체는 매개변수 기본값 개념에서 다룹니다.',
    '파생 클래스의 인스턴스 필드는 super()가 돌아온 뒤에 초기화됩니다. 이 페이지의 예제 5개는 모두 기반 클래스이고, 파생 클래스의 필드 초기화 순서는 클래스 상속과 super 개념에서 다룹니다.',
    '이 페이지의 예제는 모두 클래스를 한 번만 평가합니다. 함수 안의 클래스 식처럼 클래스 정의를 다시 평가하면 그때마다 계산된 키도 다시 평가되는데, 이 경우는 예제로 보이지 않습니다.',
    '객체를 키로 쓰는 경우는 예제의 k처럼 toString만 직접 정의한(Symbol.toPrimitive가 없고 toString이 원시 값을 돌려주는) 객체만 다룹니다. 계산된 키의 결과가 심벌이 아니면 문자열 키가 된다는 것까지만 설명하고, 어떤 메서드를 어떤 순서로 부르는지는 객체를 원시 값으로 개념에서 다룹니다.',
    '심벌을 키로 쓰는 경우는 심벌 개념에서 다룹니다. 필드 초기화 식 안의 화살표 함수와 this는 클래스 필드의 화살표 함수 개념에서 다룹니다.',
    '같은 키의 충돌은 인스턴스 필드와 static이 아닌 메서드의 쌍만 다룹니다. static 필드와 static 메서드가 같은 키인 경우와 static 메서드 자체는 다루지 않습니다.',
    'private 이름은 계산할 수 없어 다루지 않고, 데코레이터와 키를 평가하는 도중 예외가 난 뒤의 상태도 다루지 않습니다. 예제 4는 try와 catch로 오류를 잡아 출력하며, 이 문법은 try/catch/finally 개념에서 다룹니다.',
    "console.log는 값을 출력하는 호스트 API이고 ECMAScript 언어의 일부가 아닙니다. 예제는 Node의 vm에서 스크립트로 실행한 결과이고, 클래스 본문은 항상 strict mode이고 클래스 밖의 코드도 sloppy mode에 기대지 않아 5개 모두 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — ClassDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classdefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — ClassFieldDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classfielddefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — ClassElementEvaluation',
      url: `${SPEC}sec-static-semantics-classelementevaluation`,
    },
    { label: 'ECMAScript 명세 — DefineField', url: `${SPEC}sec-definefield` },
    {
      label: 'ECMAScript 명세 — InitializeInstanceElements',
      url: `${SPEC}sec-initializeinstanceelements`,
    },
    { label: 'ECMAScript 명세 — ToPropertyKey', url: `${SPEC}sec-topropertykey` },
    {
      label: 'MDN — 클래스',
      url: 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Classes',
    },
    {
      label: 'MDN — Public class fields',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Classes/Public_class_fields',
    },
    {
      label: 'MDN — static 초기화 블록',
      url: 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Classes/Static_initialization_blocks',
    },
  ],
  reviewedAt: '2026-12-07',
} satisfies ConceptMeta
