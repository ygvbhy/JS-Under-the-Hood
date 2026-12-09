# 클래스 필드의 화살표 함수(class-field-arrow-functions) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-08
- 기준: `main` @ `e500372`

## 0. 요약
- 목적: 로드맵 10의 3번 "클래스 필드의 화살표 함수: 메서드는 떼면 this를 잃는데 필드의 화살표 함수는 왜 안 잃을까" 페이지 `class-field-arrow-functions`를 추가한다(order 251, 46번째/106, ecmascript, objects). 명세는 필드 초기화 식으로 함수를 만들고 인스턴스를 this로 호출한다(ClassFieldDefinitionEvaluation·DefineField). 화살표 함수가 그 this를 찾아 쓴다는 것을 실행 결과로 보인다.
- 범위: 새 개념 폴더를 만들고(예제 4, 퀴즈 4, 결과 표 4행, 정리표 3행, 흔한 오해 3), 연결 1페이지(class-computed-keys)를 고치고, 46번째 이후 순위 +1과 등록을 한다. 공통 코드는 바꾸지 않는다.
- 위험: 명세와 다른 표현("화살표 함수가 this를 묶는다/캡처한다", "필드는 복사·메서드는 공유"), 과잉 일반화(필드에 두면 어떤 함수든 this가 고정됨, super로는 필드를 못 읽음, 하위 클래스에서 못 바꿈), this-binding의 객체 리터럴 `{ m: () => this }`와 모순처럼 보이는 것, 순위 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회. Architect·Critic 모두 REVISE였다. 순위·등록 누락(검색 배열·이웃 href·build-output·로드맵), 하위 클래스 필드 재정의 제외 근거 오류, 예제 1의 핵심 오답 모델 누락, 금지 표현 범위, 문장 수준 미결정을 반영했다(아래 본문).
- 미확정: 없음

## 1. 요구사항
- 로드맵 10 문서 3번 행의 범위:
  - 필드 초기화 식의 this가 새 인스턴스라서 화살표 함수가 그것을 쓴다.
  - 인스턴스마다 새 함수라서 prototype에 없다.
  - 하위 클래스의 `super.필드`가 undefined다.
  - 떼어 낸 메서드는 클래스 본문이 strict라서 this가 undefined다.
- "계획 때 확인할 것"(로드맵 61-65행)에 대한 결정:
  - 설명은 ClassFieldDefinitionEvaluation·DefineField·화살표 함수의 lexical this로 하고 단계 번호는 쓰지 않는다.
  - 다른 개념은 링크로 가리킨다: 필드 초기화 순서 → class-inheritance, 계산된 키 → class-computed-keys, `super.x`의 원리 → class-inheritance "super는 정의된 곳이 정한다".
  - 떼어 낸 메서드의 this는 class-basics "항상 strict"(예제 4)와 this-binding "메서드를 꺼내 부르면"으로 가리킨다.
  - 성능·메모리는 쓰지 않는다.
  - 예제 4에 하위 클래스의 같은 이름 메서드(가려짐)와 같은 이름 필드(바뀜)를 둘 다 넣는다. 필드 재정의를 보이는 페이지가 없고(class-inheritance 예제 7은 다른 이름의 필드), 빼면 흔한 오해 ③의 정정이 "하위 클래스에서 못 바꾼다"로 읽힐 수 있기 때문이다.
- 유지해야 하는 기존 동작: 기존 105개 페이지의 본문·예제·순서(46번째 이후 +1 말고는 그대로), 공통 코드, 다른 페이지의 reviewedAt.
- 제외 범위: static 필드의 화살표 함수(this가 클래스), private 필드, 필드 초기화 식의 `arguments`(SyntaxError), 필드 화살표 함수의 name, 생성자에서 `bind`로 this를 정해 두는 방법과의 비교, 부모 생성자 안에서 하위 클래스 필드가 아직 정의되지 않은 시점, 성능·메모리.

## 2. 사실과 추정
### 사실 (코드·명세·실행에서 확인)
- 순서: arrow-functions(250)가 45번째, default-parameters(255)가 46번째, 전체 105개다(`app/concepts/*/meta.ts` 집계). order 251은 46번째가 된다.
- 겹치는 기존 서술(다시 설명하지 않고 링크로 가리킨다):
  - class-basics
    - 본문 23-25행·예제 4: 클래스 본문은 항상 strict라서 꺼낸 클래스 메서드의 this가 undefined다.
    - 본문 39-41행·예제 7: 필드는 인스턴스의 열거 가능한 자기 프로퍼티이고, 메서드는 prototype에 하나다.
  - arrow-functions 본문 23-29행·예제 4: 화살표 함수는 자기 this가 없어 GetThisEnvironment로 바깥 환경의 this를 찾는다.
  - this-binding
    - 본문 32-41행·예제 2·3: 떼어 낸 메서드 호출의 thisArg는 undefined다.
    - 본문 72-77행·예제 10: 화살표 함수의 this. 76행은 객체 리터럴 `{ m: () => this }`의 this가 객체 리터럴을 쓴 자리의 바깥 this라고 쓴다(대비 대상).
  - class-accessors 본문 27행: 필드 초기화는 정의다(DefineField → CreateDataPropertyOrThrow).
  - class-computed-keys
    - 본문 39-41행·예제 5: 같은 클래스 안에서 같은 키의 필드와 메서드가 있으면 인스턴스에서는 필드가 보인다.
    - 본문 123행·meta.ts:87: "필드 초기화 식 안의 화살표 함수와 this는 다루지 않습니다"(연결 대상).
    - concept.test.ts:380: 테스트 이름이 "related에 연관 개념 10개가 있다"다.
  - class-inheritance
    - 본문 34-38행 "super는 정의된 곳이 정한다": [[HomeObject]]의 [[Prototype]]부터 찾는다.
    - 본문 40-44행: 파생 클래스 필드는 super()가 돌아온 뒤 초기화된다.
  - 연결하지 않는 페이지:
    - function-name meta.ts:94는 필드 초기화식이 필드 이름을 넘긴다는 것을 simplifications 한 문장으로만 쓴다. 본문과 예제에는 "필드"가 0건이다.
    - static-private-inheritance는 static 블록의 this만 다룬다.
    - arguments-object meta.ts:73은 필드 초기화의 arguments를 다루지 않는다.
    - 이 셋은 새 페이지에서 "다루지 않습니다"로 쓴다.
- 명세(tc39 draft, 2026-12-08 원문 확인):
  - ClassFieldDefinitionEvaluation: Initializer가 있으면 OrdinaryFunctionCreate(%Function.prototype%, 빈 sourceText, 빈 매개변수, Initializer, non-lexical-this, 그때의 LexicalEnvironment, PrivateEnvironment)로 함수를 만든다. 이어서 MakeMethod(initializer, homeObj)를 수행하고 [[ClassFieldInitializerName]]을 정한다. Note: 이 함수는 ECMAScript 코드에서 직접 접근할 수 없다. 명세는 이 함수에 따로 이름을 붙이지 않는다(ClassFieldDefinition Record의 [[Initializer]]). 이 페이지는 "초기화 함수"라고 부르고, 첫 사용 때 이 페이지가 붙인 이름이라고 밝힌다.
  - DefineField(receiver, fieldRecord): `Call(initializer, receiver)`로 값을 얻고 CreateDataPropertyOrThrow(receiver, fieldName, initValue)를 수행한다.
  - InitializeInstanceElements(obj, ctor): private 메서드를 먼저 더한 뒤, ctor.[[Fields]]의 각 필드에 DefineField를 수행한다. 인스턴스를 만들 때마다 실행된다.
  - 화살표 함수 식은 평가할 때마다 InstantiateArrowFunctionExpression이 새 함수 객체를 만든다. 초기화 함수가 인스턴스마다 호출되므로 화살표 함수도 인스턴스마다 새로 생긴다.
- 실행 결과(Node v24.23.0 vm, `'use strict';` 접두에도 모두 같음, 원문은 부록):
  - 예제 1: `["1 2 2","true true true"]`
  - 예제 2: `["true false false true","false true","2 1 [\"count\",\"inc\"]"]`
  - 예제 3: `["true true","true true","true"]`
  - 예제 4: `["base field child+base method undefined","true child method","child field"]`
- 확인용 탐침(concept.test에 둔다, 모두 실행 확인):
  - 화살표 필드에 `g.call({x: 9})`·`g.bind({x: 7})()`를 써도 결과는 `5 5 5`다.
  - 스크립트 최상위 `const o = { m: () => this }`의 `o.m() === globalThis`는 true이고, `class K { m = () => this }`의 `k.m() === k`도 true다.
  - 일반 함수 필드 `g = function () {}`:
    - 인스턴스마다 새 함수다(`a.g === b.g`가 false).
    - prototype에 없고, 자기 프로퍼티다.
    - 하위 클래스의 같은 이름 메서드를 가린다(`base field`).
    - 하위 클래스 메서드의 `typeof super.g`는 `undefined`다.
  - 메서드 오버라이드: 하위 클래스 메서드가 쓰이고(`c`), 부모 prototype에서 찾으면 `function`이다.
  - 부모 필드 이름이 `toString`이면 `super.toString === Object.prototype.toString`이 true다. 그래서 `super.필드`는 "부모 prototype 체인에서 찾는다"로 써야 한다.
- 오답 모델(예제 코드를 고쳐 실제로 실행, 접두에도 같음. ○×는 줄마다 정답과 같은지):
  - 예제 1
    - 1A(필드의 화살표 함수도 메서드처럼 떼면 this를 잃는다): `inc = () => {...};`를 메서드 `inc() {...}`로 바꾼다. 첫 `inc()`에서 TypeError로 멈추고 출력이 없다(××).
    - 1B(화살표 함수의 this는 객체 리터럴처럼 클래스를 쓴 자리의 바깥 this다): 화살표 함수를 클래스 밖 `const outerInc = () => {...};`로 옮기고 `inc = outerInc;`로 바꾼다. 결과는 `["NaN NaN 0","true true true"]`(×○)다. 스크립트 최상위 this가 전역 객체라는 전제에 기대므로, 모델 설명에서 이 전제를 밝힌다.
  - 예제 2
    - 2C(화살표 필드도 메서드처럼 prototype에 하나 있다): `inc = () => ++this.count;`를 메서드 `inc() { return ++this.count; }`로 바꾼다. 결과는 `["false true false true","true true","2 1 [\"count\"]"]`(×××)다.
    - 2D(화살표 필드는 메서드처럼 열거되지 않는다): 생성자 `constructor() { Object.defineProperty(this, 'inc', { enumerable: false }); }`를 추가한다. 결과는 `["true false false true","false true","2 1 [\"count\"]"]`(○○×)다.
  - 예제 3
    - 3A(필드에 둔 함수는 종류와 관계없이 this가 인스턴스로 고정된다): `plain` 함수 식 끝에 `.bind(this)`를 붙인다. 결과는 `["true true","true false","false"]`(○××)다.
    - 3B(1B와 같은 모델): `const outerArrow = () => this;`를 만들고 `arrow = outerArrow;`로 바꾼다. 결과는 `["false false","true true","true"]`(×○○)다.
  - 예제 4
    - 4D(하위 클래스의 같은 이름 메서드가 부모의 화살표 필드를 오버라이드한다): Base의 `greet = () => 'base field';`를 메서드 `greet() {...}`로 바꾼다. 결과는 `["child method child+base method function","false child method","child field"]`(××○)다.
    - 4E(부모의 화살표 필드도 Base.prototype에 있어 super로 읽힌다): `class Child` 앞에 `Base.prototype.greet = () => 'base field';`를 추가한다. 결과는 `["base field child+base method function","true child method","child field"]`(×○○)다.
    - 4F(하위 클래스는 같은 이름으로 부모 화살표 필드를 바꿀 수 없다): Child2의 필드를 메서드 `greet() { return 'child field'; }`로 바꾼다. 결과는 `["base field child+base method undefined","true child method","base field"]`(○○×)다.
- 예제가 구별하지 못하는 것: 출력은 "화살표 필드가 인스턴스에 bind된다"는 모델과 "바깥 this를 찾는다"는 모델을 구별하지 못한다. 그래서 본문은 예제가 이 차이를 입증한다고 쓰지 않는다. 메커니즘의 근거는 명세와 arrow-functions 예제 4(다른 객체로 옮겨도 바깥 this)로 둔다.
### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(meta.ts, content.mdx, route.tsx, examples/*.js, concept.test.ts)을 쓴다.
  - 참고 폴더: `app/concepts/class-computed-keys/`, `app/concepts/string-escapes/`(결과와 이유의 ○× 형식, 오답 모델 실행 방식, tables.ts와 rows.map).
  - 시뮬레이터는 두지 않는다(표 + 퀴즈).
- 결과 표와 정리표는 string-escapes처럼 `tables.ts` 데이터와 JSX `rows.map`으로 그린다. 정리표 칸을 concept.test가 탐침 결과와 직접 대조할 수 있어야 하기 때문이다. 결과 표 칸은 expectedOutput을 `' / '`로 이은 값이다.
- 설명의 축(동작 원리 h3 순서):
  1. 필드 초기화 식은 인스턴스를 this로 실행된다(예제 1의 `self`). 명세가 필드마다 함수를 만들고, 인스턴스를 만들 때 그 함수를 인스턴스를 this로 호출해 반환값을 자기 프로퍼티로 정의한다.
  2. 화살표 함수는 그 this를 찾아 쓴다(예제 1). 자기 this가 없어 초기화 함수의 this를 찾는다. 같은 클래스의 메서드는 떼어 부르면 this가 undefined다(class-basics 링크). 객체 리터럴 `{ m: () => this }`와의 대비: 객체 리터럴의 프로퍼티 값은 객체 리터럴을 평가하는 코드에서 평가되고, 필드 초기화 식은 인스턴스를 this로 호출되는 함수 안에서 평가된다(this-binding 76행 링크).
  3. 인스턴스마다 새 함수이고 자기 프로퍼티다(예제 2).
  4. 필드에 둔 일반 함수는 다르다(예제 3). this는 호출 방식으로 정해진다.
  5. 하위 클래스의 같은 이름 메서드와 필드, super(예제 4).
     - 같은 이름 메서드는 인스턴스의 자기 프로퍼티에 가려진다. 원리는 class-computed-keys 예제 5와 같다.
     - `super.greet`는 Child.prototype의 [[Prototype]]인 Base.prototype부터 찾는데 필드는 거기 없다(class-inheritance "super는 정의된 곳이 정한다" 링크).
     - 같은 이름 필드는 Child2 인스턴스에 나중에 정의되어 값을 바꾼다. 시점은 class-inheritance 필드 초기화 순서 링크.
  6. 정리표.
  7. 이 페이지가 다루지 않는 것.
- 표현 원칙:
  - "this를 묶는다/바인딩한다/캡처한다" 대신 "자기 this가 없어 바깥(초기화 함수)의 this를 찾아 쓴다"로 쓴다.
  - "복사·공유"로 설명하지 않는다. "인스턴스마다 새 함수가 정의된다", "prototype의 함수 하나를 찾는다"로 쓴다.
  - "필드에 두면 this가 고정된다"는 화살표 함수일 때만 맞다.
  - "super로 필드를 못 읽는다"가 아니라 "부모 prototype 체인에서 찾으므로 필드는 찾지 못한다(예제는 체인에 greet가 없어 undefined)"로 쓴다.
  - 성능·메모리는 쓰지 않는다.
- TypeError: 예제는 try를 쓰지 않는다. 메서드를 떼어 부를 때는 `peek() === undefined`까지만 주장한다. "this.count를 읽으면 TypeError로 멈춘다"는 모델 1A의 실행 결과로만 보인다(concept.test가 그 모델이 TypeError를 던지는지 단언).
- 버린 대안:
  - 생성자 안 `this.inc = () => {}` 비교: arrow-functions 예제 4와 겹친다.
  - `bind` 비교: 범위가 넓어진다.
  - static 필드: 별도 축이다.
  - try 예제로 TypeError 보이기: 예제가 늘고 장 순서 밝힘이 필요하다. 모델 1A로 충분하다.

## 4. 변경 파일
- 추가: `app/concepts/class-field-arrow-functions/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 4개, concept.test.ts)
- 수정(연결):
  - `app/concepts/class-computed-keys/meta.ts`: 87행 문장, related
  - `app/concepts/class-computed-keys/content.mdx`: 123행
  - `app/concepts/class-computed-keys/concept.test.ts`: 380행 테스트 이름 "10개" → "11개", 새 slug toContain
- 수정(순위·등록, 201627c와 같은 범위):
  - `tests/e2e/navigation.spec.ts`
  - `tests/e2e/helpers.ts`
  - `tests/e2e/responsive.spec.ts`
  - `tests/e2e/a11y.spec.ts`
  - `app/lib/concepts.test.ts`
  - `app/components/concept/ConceptPager.test.tsx`
  - `docs/content-guide.md`
  - `tests/build/build-output.test.ts`
- finalize 때: `.claude/plans/concept-roadmap-extras-10.md` 3번 행 상태를 대기에서 완료로 바꾼다. 28행 "남은 범위"의 "캡처하는 것"은 "쓰는 것"으로 고친다.
- 변경하지 않음:
  - 공통 코드
  - class-basics·arrow-functions·this-binding·class-accessors·class-inheritance(링크만 받는다)
  - function-name·static-private-inheritance·arguments-object(이 페이지가 그 하위 주제를 다루지 않는다)

## 5. 위험 요소
- 명세와 다른 표현 → concept.test 금지 패턴(작업 3), 3절 표현 원칙
- 과잉 일반화 세 가지 → 예제 3(일반 함수 필드), 예제 4의 3번 줄(필드로는 바뀜), 정리표의 super 칸 문구, simplifications의 toString 문장
- 객체 리터럴과 모순처럼 보임 → 동작 원리 2의 대비 문장, 모델 1B·3B, concept.test 탐침
- 원인 귀속:
  - 하위 클래스 메서드가 가려지는 원인은 자기 프로퍼티가 prototype 체인보다 먼저 찾아지는 것이다. 필드 초기화 순서 탓으로 쓰지 않는다.
  - `super`의 원인은 HomeObject다.
- 장 순서(251까지 전제): 함수의 name(257)·매개변수 기본값(255)은 다루지 않는다. try는 쓰지 않는다.
- 순위 테스트 누락 → 작업 4 완료 조건(검색 배열·이웃 href 포함)
- 오답 모델 손 계산 → 모두 치환 실행으로 구한다. concept.test에 치환 횟수를 단언한다.
- 퀴즈 explanation 속성 안 큰따옴표 → 예제 2의 `["count","inc"]`를 explanation에 쓰지 않는다(choices는 JS 배열이라 괜찮다).
- reviewedAt: 새 meta는 null이고 다른 페이지 값은 유지한다. reviewedAt 값을 단언하지 않는다.

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e(공통 코드 변경 없음): `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "class-field-arrow-functions|클래스 필드의 화살표 함수|홈 학습 순서 보기"`
- 브라우저(dev 서버, 새 폴더 추가 후 재시작):
  1. `/concepts/class-field-arrow-functions`: 학습 순서 46 / 106, 이전 arrow-functions, 다음 default-parameters
  2. 결과 표 4행·정리표 3행, 칸 글자가 tables.ts와 같다
  3. 예제 4 퀴즈: 오답 피드백과 정답 피드백
  4. 375px에서 가로 스크롤 없음, 콘솔 오류 0
  5. arrow-functions의 다음 개념과 default-parameters의 이전 개념이 새 페이지이고, class-computed-keys에 새 링크 문장이 있다

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `examples/field-arrow-this.js`(예제 1), `examples/own-per-instance.js`(예제 2), `examples/initializer-this.js`(예제 3), `examples/subclass-shadow.js`(예제 4), `meta.ts`, `route.tsx`, `tables.ts`
- 변경: 부록 원문을 그대로 복사한다. meta는 아래와 같다.
  - slug `class-field-arrow-functions`, category `objects`, order 251, reviewedAt null
  - title: "클래스 필드의 화살표 함수: 메서드는 떼면 this를 잃는데 필드의 화살표 함수는 왜 안 잃을까"
  - summary(160자 이하, '객체'를 넣지 않는다): "클래스 필드에 둔 화살표 함수가 떼어 내 불러도 this를 잃지 않는 이유를, 필드 초기화 식이 새 인스턴스를 this로 실행된다는 명세 동작으로 확인합니다. 인스턴스마다 새 함수가 생기는 것과 하위 클래스의 같은 이름 메서드가 가려지는 것도 봅니다."
  - tags('객체'를 넣지 않는다): '클래스 필드', '화살표 함수', 'this', '인스턴스 필드', 'DefineField', '자기 프로퍼티', 'super', 'strict mode'
  - goals
    1. "클래스 필드에 둔 화살표 함수는 떼어 내 불러도 this가 그 인스턴스이고, 같은 클래스의 메서드는 떼어 내 부르면 this가 undefined라는 것을 예측할 수 있다."
    2. "필드 초기화 식이 인스턴스를 만들 때마다 실행되어 화살표 함수가 인스턴스마다 새로 만들어지고, prototype이 아니라 인스턴스의 열거 가능한 자기 프로퍼티가 된다는 것을 설명할 수 있다."
    3. "필드에 둔 일반 함수 식은 this가 호출 방식으로 정해지므로, 떼어 내도 this가 인스턴스로 유지되는 것은 화살표 함수일 때라는 것을 구별할 수 있다."
    4. "부모 클래스의 화살표 필드는 인스턴스의 자기 프로퍼티라서 하위 클래스의 같은 이름 메서드를 가리고 super.이름은 부모 prototype 체인에서 찾으므로 그 필드를 찾지 못하지만, 하위 클래스의 같은 이름 필드는 값을 바꾼다는 것을 예측할 수 있다."
  - prerequisites: class-basics('클래스는 함수다'), arrow-functions('화살표 함수와 메서드 축약')
  - related: class-basics, arrow-functions, this-binding, class-accessors, class-computed-keys, class-inheritance, strict-mode
  - simplifications(평문, 백틱 없음)
    1. 초기화 함수: "명세는 필드의 초기화 식마다 함수를 만들어 두고 인스턴스를 만들 때 그 인스턴스를 this로 호출합니다. 이 페이지는 이 함수를 초기화 함수라고 부르지만 명세의 용어는 아니며, 이 함수는 코드에서 직접 꺼낼 수 없습니다."
    2. 예제가 구별하지 못하는 것: "예제의 출력은 화살표 함수가 바깥 this를 찾아 쓴다는 것과 인스턴스에 고정된 함수라는 것을 구별하지 못합니다. 화살표 함수가 자기 this 없이 바깥 환경의 this를 찾는다는 근거는 명세와 화살표 함수와 메서드 축약 개념의 예제입니다."
    3. super: "하위 클래스 메서드의 super.이름은 부모 prototype 체인에서 찾습니다. 체인에 같은 이름의 프로퍼티가 있으면(예: toString) 그것을 찾습니다. 예제 4는 체인에 greet가 없어 undefined입니다."
    4. 모델 1B: "결과와 이유의 모델 1B는 스크립트 최상위의 this가 전역 객체라는 전제의 출력입니다."
    5. 다루지 않는 것: "static 필드의 화살표 함수, private 필드, 필드 초기화 식의 arguments, 필드에 둔 함수의 name, 생성자에서 bind로 this를 정해 두는 방법은 다루지 않습니다. 부모 생성자가 실행되는 동안 하위 클래스의 필드가 아직 정의되지 않은 시점은 클래스 상속과 super 개념의 필드 초기화 순서와 같은 규칙이며 따로 보이지 않습니다."
    6. 호스트 API: "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다."
  - references: 명세 ClassFieldDefinitionEvaluation·DefineField·InitializeInstanceElements·Arrow Function Definitions·Strict Mode Code, MDN Public class fields·Arrow function expressions(ko URL이 열리는지 확인하고, 404면 뺀다)
  - tables.ts
    - resultRows 4행: 예제 제목과 expectedOutput을 ' / '로 이은 값
    - summaryRows 3행 × 5열. 칸 문구는 아래와 같다.

      | 행 | 생기는 곳 | 인스턴스마다 새 함수 | 떼어 내 부를 때 this | 하위 클래스의 같은 이름 메서드 | 하위 클래스 메서드의 super.이름 |
      | - | - | - | - | - | - |
      | 메서드 `m() {}` | prototype(열거되지 않음) | 아니오 | undefined | 하위 클래스 메서드가 쓰인다 | 부모 메서드를 찾는다 |
      | 화살표 함수 필드 `f = () => {}` | 인스턴스의 자기 프로퍼티(열거됨) | 예 | 그 인스턴스 | 필드에 가려진다 | 찾지 못한다 |
      | 일반 함수 필드 `g = function () {}` | 인스턴스의 자기 프로퍼티(열거됨) | 예 | undefined | 필드에 가려진다 | 찾지 못한다 |

      정리표 아래에 "찾지 못한다"는 부모 prototype 체인에 같은 이름이 없을 때라는 문장을 둔다.
- 완료 조건: `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts`가 새 예제 4개를 포함해 통과하고, 예제 원문이 부록과 같다(diff).

### 2. 본문
- 대상: `content.mdx`
- 변경: 필수 h2(동작 원리/예제/결과와 이유)를 둔다. 동작 원리 h3는 3절 "설명의 축" 1~7 순서다. 예제마다 PredictQuiz를 둔다.
  - 예제 1: choices `['TypeError로 멈추고 아무것도 출력하지 않는다', '1 2 2 / true true true', 'NaN NaN 0 / true true true']`, answer 1. 오답은 1A, 1B다.
  - 예제 2: choices `['false true false true / true true / 2 1 ["count"]', 'true false false true / false true / 2 1 ["count"]', 'true false false true / false true / 2 1 ["count","inc"]']`, answer 2. 오답은 2C, 2D다.
  - 예제 3: choices `['true true / true true / true', 'true true / true false / false', 'false false / true true / true']`, answer 0. 오답은 3A, 3B다.
  - 예제 4: choices `['child method child+base method function / false child method / child field', 'base field child+base method undefined / true child method / child field', 'base field child+base method function / true child method / child field', 'base field child+base method undefined / true child method / base field']`, answer 1. 오답은 4D, 4E, 4F다.
  - explanation마다 정답의 이유와 오답 모델이 어느 줄을 바꾸는지 쓴다. 큰따옴표는 쓰지 않는다.
  - 결과와 이유
    - 도입에 "모델은 예제 코드를 고쳐 실제로 실행한 값"이라고 밝힌다.
    - 결과 표(resultRows.map)를 둔다.
    - 예제별 단락: 줄마다의 이유와 2절 모델의 치환 내용·출력·○×. 1A는 "TypeError로 멈춰 출력 없음(××)"으로 쓴다.
  - 흔한 오해 Callout 3개
    1. 제목 "클래스 필드에 두면 어떤 함수든 this가 인스턴스로 고정된다": 예제 3의 일반 함수 필드가 반례이고, 고정되는 것은 화살표 함수가 초기화 함수의 this를 찾아 쓰기 때문이라고 쓴다. 모델 3A를 든다.
    2. 제목 "화살표 필드도 메서드처럼 prototype에 하나 있다": 예제 2의 1·2번 줄, 모델 2C를 든다.
    3. 제목 "하위 클래스에서 같은 이름 메서드를 정의하면 부모의 화살표 필드를 덮어쓴다": 같은 이름 **메서드**로는 가려지고(1번 줄), 같은 이름 **필드**로는 바뀐다(3번 줄)고 쓴다. 모델 4D와 4F를 든다.
- 주의사항: 3절 표현 원칙과 5절 원인 귀속을 따른다. 겹치는 서술은 2절 링크 대상으로 "보았습니다/다룹니다"라고 쓴다. 단계 번호·절 번호, "테스트", eval을 쓰지 않는다.
- 완료 조건: 본문의 모든 결과 주장이 예제 출력, 모델 실행, concept.test 탐침 가운데 하나로 뒷받침된다(작업 3 단언 목록과 대조). `npx vitest run tests/result-tables.test.ts`가 통과한다.

### 3. concept.test
- 대상: `concept.test.ts`
- 변경:
  - 예제 실행과 `'use strict';` 접두 동일
  - 오답 모델 9개를 치환으로 실행한다. 치환 횟수를 단언하고, 2절 값·○×와 대조하며, 1A는 TypeError를 던지는지 단언한다.
  - 퀴즈 choices에 정답과 모델 출력이 들어 있고, answer가 정답 위치인지 확인한다.
  - 정리표 칸마다 2절 탐침을 대조한다(일반 함수 필드의 열거 가능 포함). 객체 리터럴 대비 탐침, call·bind 탐침, toString super 탐침을 둔다.
  - 금지 패턴을 검사한다(mdx·simplifications·goals): `/this를 (묶|바인딩|캡처)/`, `/캡처/`, `/복사/`, `/공유/`, `/메모리/`, `/성능/`, `/테스트/`, `/\beval\b/`
  - 메타 단언('객체' 미포함 포함)과 연결 단언
- 완료 조건: `npx vitest run app/concepts/class-field-arrow-functions`가 통과한다.

### 4. 순위·등록
- 대상: 4절 순위·등록 파일
- 변경: 201627c와 같은 종류로 등록한다. build-output에는 새 프리렌더 describe(결과 표·정리표 region, `<details>` 개수)를 넣는다.
- 완료 조건:
  - 순위 파일에 `/ 105`·`105번째`·`toHaveCount(105)`·`toBe(105)`가 0건이다.
  - navigation의 `학습 순서 N`이 원본에서 N≥46인 것만 +1 되었다(스크립트로 대조). 새 블록은 46이다(이전 arrow-functions, 다음 default-parameters).
  - arrow-functions 블록의 "다음 개념" href와 default-parameters 블록의 "이전 개념" href가 새 slug다.
  - '객체' 검색 순위 배열(navigation.spec.ts 137-162행)의 값 중 원본 46 이상인 11개(48,52,66,67,69,72,73,88,89,98,101)가 +1이다. 개수 24는 그대로다(새 페이지 title·summary·tags에 '객체'가 없다).
  - ConceptPager는 `106 / 106`이다.

### 5. 연결
- class-computed-keys meta.ts:87: "필드 초기화 식 안의 화살표 함수와 this는 다루지 않습니다." → "필드 초기화 식 안의 화살표 함수와 this는 클래스 필드의 화살표 함수 개념에서 다룹니다." related에 새 slug를 추가한다.
- class-computed-keys content.mdx:123: "필드 초기화 식 안의 화살표 함수와 `this`는 이 페이지에서 다루지 않습니다" 부분을 "필드 초기화 식 안의 화살표 함수와 `this`는 [클래스 필드의 화살표 함수](/concepts/class-field-arrow-functions)에서 다룹니다"로 바꾼다(앞뒤 나열 구조는 유지).
- class-computed-keys concept.test.ts:380 테스트 이름을 "11개"로 바꾸고 새 slug toContain을 더한다.
- 완료 조건: class-computed-keys 테스트와 content-integrity가 통과하고, diff가 위 문장·related·테스트 이름과 slug뿐이다.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 시나리오를 실행한다.
- 완료 조건: 모두 통과하고 브라우저 5항목을 확인한다.

## 9. 추가 개선 후보
- 필드 초기화 식의 `arguments`가 SyntaxError인 것(화살표 함수 안 포함, 실행 확인). arguments-object meta.ts:73이 미뤘다.
- static 필드의 화살표 함수(this가 클래스).

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)

예제 1 `field-arrow-this.js`
```js
class Counter {
  count = 0;
  self = this;
  inc = () => {
    this.count += 1;
    return this.count;
  };
  peek() {
    return this;
  }
}
const c = new Counter();
const inc = c.inc;
const peek = c.peek;
console.log(inc(), inc(), c.count);
console.log(c.self === c, c.peek() === c, peek() === undefined);
```

예제 2 `own-per-instance.js`
```js
class Counter {
  count = 0;
  inc = () => ++this.count;
  dec() {
    return --this.count;
  }
}
const a = new Counter();
const b = new Counter();
console.log(Object.hasOwn(a, 'inc'), Object.hasOwn(Counter.prototype, 'inc'), Object.hasOwn(a, 'dec'), Object.hasOwn(Counter.prototype, 'dec'));
console.log(a.inc === b.inc, a.dec === b.dec);
a.inc();
a.inc();
b.inc();
console.log(a.count, b.count, JSON.stringify(Object.keys(a)));
```

예제 3 `initializer-this.js`
```js
class Probe {
  arrow = () => this;
  plain = function () {
    return this;
  };
}
const p = new Probe();
const other = { arrow: p.arrow, plain: p.plain };
console.log(p.arrow() === p, other.arrow() === p);
console.log(p.plain() === p, other.plain() === other);
const plain = p.plain;
console.log(plain() === undefined);
```

예제 4 `subclass-shadow.js`
```js
class Base {
  greet = () => 'base field';
  hello() {
    return 'base method';
  }
}
class Child extends Base {
  greet() {
    return 'child method';
  }
  hello() {
    return 'child+' + super.hello();
  }
  check() {
    return typeof super.greet;
  }
}
const k = new Child();
console.log(k.greet(), k.hello(), k.check());
console.log(Object.hasOwn(k, 'greet'), Child.prototype.greet.call(k));
class Child2 extends Base {
  greet = () => 'child field';
}
console.log(new Child2().greet());
```

## 구현 진행

- baseline (2026-12-08, `e500372`): lint·format:check·typecheck 통과, npm test 219 파일 8745개 통과, test:build 812개 통과(e500372 내용으로 커밋 직전 실행, 이후 코드 변경 없음)
- [x] 1. 예제·메타·표 데이터 — 예제 4개가 부록 원문과 바이트 일치, examples·content-integrity 통과. MDN Public_class_fields(ko)는 404라 빼고 Arrow_functions(ko, 200)만 넣음. 명세 앵커 5개 id 존재 확인
- [x] 2. 본문 — h3 7개, 퀴즈 4개(정답 위치 1·2·0·1), 모델 9개 ○×, 흔한 오해 3개, result-tables 통과. 정리표는 첫 칸 "종류"를 더해 6열(계획의 5열은 질문 열)
- [x] 3. concept.test — 39개 통과(모델 9개 치환 실행·횟수 단언, 1A TypeError는 vm 오류라 name 비교, 정리표 탐침, 금지 패턴, 메타)
- [x] 4. 순위·등록 — navigation 원본 대조: 학습 순서 79건 중 N≥46만 +1, 새 46 추가로 80건 일치, `/ 105` 0건. '객체' 배열 11개 +1(개수 24 유지), 이웃 href 갱신, ConceptPager 106. build-output 새 describe의 정리표 region 이름을 본문(클래스 필드와 메서드 정리표)에 맞춰 메인이 수정
- [x] 5. 연결 — class-computed-keys meta.ts·content.mdx 문장, related, concept.test 이름 11개
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 220 파일 8801개 통과, test:build 820개 통과, e2e navigation 16개 + 새 페이지 관련 8개 통과. 브라우저(임시 dev-check 5191, launch.json 원복): 학습 순서 46 / 106·이전 arrow-functions·다음 default-parameters, 정리표 3행·결과 표 4행, 예제 4 퀴즈 오답·정답 피드백, 375px scrollWidth 375, 콘솔 오류 0, class-computed-keys 새 링크 문장
- 메인 검토 수정: simplifications의 "모델 1B" → "모델 1B와 3B"(본문 도입과 일치)

- 리뷰 1차(메인 + Opus 교차, 명세 정확성): Critical 0. 프로젝트 기준(명세와 다른 설명·과잉 일반화는 심각도 높음)으로 High 5건을 메인이 직접 수정하고 재검증 통과(lint·format·typecheck, npm test 8802, test:build 820, e2e 24)
  - High(수정): 도입부가 "인스턴스마다 생기고 자기 프로퍼티"를 this 해석의 결과로 귀속 / "클래스 필드"를 인스턴스 필드로 한정하지 않음(static 필드는 this가 클래스, static 메서드의 super 포함 — 도입·h3·summary·goal 1·4·simplifications·퀴즈 4 해설) / "this 고정은 화살표 함수일 때만"이 bind 반례(모델 3A)와 충돌 — "필드에 둔 함수 식 가운데"로 한정하고 bind를 밝힘 / "명세는 따로 이름을 붙이지 않는다"가 명세(ClassFieldDefinition Record의 [[Initializer]])와 다름 / Object.keys "필드 정의 순서대로" 일반화(정수 키) → "이 예제의 키는"
  - 근거 탐침 추가: static 필드 초기화 식의 this가 클래스(concept.test), bind 필드 유지는 모델 3A
  - Low(남김): `content.mdx:43` 하위 클래스 필드가 "값을 바꾼다"(정확히는 같은 키로 다시 정의) / `content.mdx:23` 객체 리터럴 대비의 결과 주장이 examples/ 밖(concept.test 탐침으로만 검증)
- 외부 검토 반영(2026-12-09, 7건 모두 실행·원문으로 확인 후 수정): 재검증 통과(lint·format·typecheck, npm test 220 파일 8804, test:build 820, e2e navigation 16 + 새 페이지 8)
  - 중간 1: `dec`가 `Object.keys(a)`에 없는 이유를 "열거되지 않아"에서 "a의 자기 프로퍼티가 아니라 Counter.prototype에 있어서"로 고침. 탐침: prototype의 dec를 enumerable: true로 바꿔도 `2 1 ["count","inc"]`(concept.test)
  - 중간 2: "떼어 내 부르면 undefined"를 "떼어 내 객체 없이(f() 꼴로) 부르면"으로 한정(도입·goal 1·정리표 열 제목). 콜백으로 넘기면 부르는 쪽이 this를 정하고, 화살표 필드는 담아 부르든 call로 넘기든 인스턴스라는 문장 추가(call은 기존 5 5 5 탐침). 호스트별 콜백 this(setTimeout·addEventListener)는 이 페이지 범위가 아니라 넣지 않음
  - 낮음 3: 객체 리터럴 비교에 "스크립트로 실행할 때. Node CommonJS 파일은 module.exports, ES 모듈은 undefined" 추가, es-modules 링크·related 추가(es-modules가 모듈 최상위 this를 다룸). simplification 4에 "ES 모듈로 실행하면 모델 1B는 TypeError". 탐침: node로 .cjs·.mjs 실제 실행(concept.test, this-binding의 execFileSync 패턴)
  - 낮음 4: static 문장을 "예제 1의 self = this;가 그것을 보입니다" 뒤로 옮김
  - 낮음 5: "값을 바꾼다" → "같은 키로 다시 정의되어 값이 바뀐다"(본문·결과와 이유·흔한 오해 3·퀴즈 4 해설·goal). 1차 리뷰의 남은 Low(`content.mdx:43`)도 이것으로 해소
  - 낮음 6: 정리표 앞에 "마지막 두 열은 각 행의 형태를 부모 클래스에 두고 하위 클래스에 같은 이름 메서드를 정의했을 때" 문장 추가
  - 낮음 7: goal 4를 goal 4·5·6으로 나눔. 중복 정리 — toString 단서는 본문 super 문단 하나만(표 아래 문장·simplification 3 삭제, 표 앞 문장은 "찾지 못한다" 조건만), "구별할 수 없다"는 본문만(simplification 2 삭제), 다루지 않는 범위는 simplification만(본문 h3 삭제), console.log·use strict는 simplification만(예제 절 도입 삭제)
- 재검토 반영(2026-12-09): 객체 리터럴 문단의 세 문장 괄호를 풀어 "이 결과는 … 스크립트로 실행할 때이고, Node의 CommonJS 파일에서는 module.exports, ES 모듈에서는 undefined입니다."로 바꿈. es-modules가 최상위 this를 실제로 다루는지 확인: 본문 14행(모듈 환경 레코드의 this는 undefined), 예제 7 module-this-strict.html(browser, expectedOutput 첫 줄 true = `this === undefined`), goal 1. 재실행: format·concept/content-integrity/result-tables 1751, test:build 820 통과

## 구현 결과

### 계획 대비 실제 구현
- 계획한 범위대로 구현했다: 예제 4, 퀴즈 4, 결과 표 4행, 정리표 3행, 흔한 오해 3, class-computed-keys 연결, 46번째 이후 순위 +1과 등록.
- 달라진 점:
  - MDN Public_class_fields(ko)는 404라 참고 자료에서 뺐다.
  - 정리표에 첫 칸 "종류"를 더해 6열이 되었다.
  - 외부 검토를 반영해 동작 원리의 "이 페이지가 다루지 않는 것" h3와 예제 절 도입 문장을 지우고, 그 내용은 simplifications에만 두었다.
  - 학습 목표는 4개에서 6개가 되었다(goal 4 분리).
  - related에 es-modules를 더해 8개가 되었다(최상위 this 차이 문장의 링크).
- reviewedAt은 사용자 결정으로 2026-12-09.

### 코드 리뷰
- 1차 리뷰(메인 + Opus 교차): Critical 0, 명세 정확성 High 5건을 모두 수정했다.
- 외부 검토 2회: 중간 2건과 낮음 5건, 재검토의 낮음 2건을 모두 반영했다.
- 남긴 Low: `content.mdx:23`의 객체 리터럴 대비와 CommonJS·ES 모듈 결과는 examples/ 밖이라 concept.test 탐침(vm·node 실행)으로만 검증한다.

### 후속 작업
- [ ] 필드 초기화 식의 `arguments`가 SyntaxError인 것(arguments-object meta.ts가 미룸). 별도 개념 후보.
- [ ] static 필드의 화살표 함수(this가 클래스). 별도 개념 후보.

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] "클래스 필드"를 "인스턴스 필드"로 좁혔다 — static 필드의 초기화 식은 this가 클래스 자신이라 "필드 초기화 식의 this는 인스턴스"가 static에서는 틀린다. static을 함께 다루는 대안은 범위가 넓어져 버리고, simplifications에 범위를 밝히고 concept.test에 static 탐침(this === S)을 두었다.
- [Claude 판단] "this가 고정되는 것은 화살표 함수일 때만"을 "필드에 둔 함수 식 가운데 화살표 함수"로 한정했다 — bind로 만든 함수를 필드에 두면 떼어 내도 this가 유지된다(모델 3A가 바로 그 코드). 같은 페이지의 오답 모델이 본문 주장의 반례가 되면 안 된다.
- [Claude 판단] 오답 모델 9개를 모두 예제 원문을 치환해 실제로 실행하고, 줄마다 ○×를 적었다 — 출력을 손으로 추론하면 틀린 모델의 결과를 지어낼 위험이 있다. 치환은 횟수까지 단언해 예제가 바뀌면 테스트가 깨진다.
- [Claude 판단] 중복 단서는 "근거가 필요한 자리"에 하나만 남겼다 — toString 조건과 "출력으로 구별 못 함"은 본문, 다루지 않는 범위와 console.log·use strict는 simplifications. 외부 검토의 중복 지적에 대해 어느 쪽을 남길지는 사용자에게 묻지 않고 정했다.
- [Claude 판단] Node CommonJS·ES 모듈의 최상위 this 주장을 vm이 아니라 node로 .cjs·.mjs 파일을 실제 실행해 검증했다 — vm은 스크립트만 실행하므로 모듈 동작을 확인할 수 없다. this-binding의 execFileSync 패턴을 재사용했다.
- 외부 검토 지적(Object.keys 이유, "객체 없이 부르면" 한정, 같은 키로 다시 정의, 정리표 전제, 괄호 풀기)은 사용자가 전달한 검토대로 반영했다.

#### 배경지식
- ClassFieldDefinitionEvaluation은 초기화 식마다 함수를 만들어 ClassFieldDefinition Record의 [[Initializer]]에 저장하고, DefineField가 그 함수를 Call(initializer, receiver)로 부른 뒤 CreateDataPropertyOrThrow로 정의한다. 그래서 초기화 식의 this가 인스턴스이고, 필드는 대입이 아니라 정의다.
- 화살표 함수는 자기 this가 없어 GetThisEnvironment로 바깥 환경의 this를 찾는다. 화살표 함수 식은 평가될 때마다 새 함수 객체를 만든다.
- `super.x`는 메서드의 [[HomeObject]]의 [[Prototype]]부터 찾는다. 인스턴스의 자기 프로퍼티는 그 체인에 없다.
- `Object.keys`는 자기 프로퍼티 가운데 열거 가능한 문자열 키만 나열한다. prototype의 프로퍼티는 열거 가능 여부와 상관없이 빠진다.
- 최상위 this는 실행 방식이 정한다: 스크립트는 전역 객체, Node CommonJS는 module.exports, ES 모듈은 undefined.

#### 확인 질문
1. 같은 `() => this`인데 객체 리터럴 `{ m: () => this }`의 `o.m()`은 전역 객체이고 클래스 필드 `m = () => this`의 `new K().m()`은 인스턴스인 이유는?
   <details><summary>답</summary>둘 다 둘러싼 곳의 this를 찾는다. 객체 리터럴의 값은 리터럴을 평가하는 코드(스크립트 최상위)에서 평가되고, 필드 초기화 식은 DefineField가 인스턴스를 this로 호출하는 초기화 함수 안에서 평가된다. 근거: content.mdx 객체 리터럴 문단, concept.test 확인용 코드.</details>
2. 본문을 "클래스 필드"가 아니라 "인스턴스 필드"로 한정하지 않으면 무엇이 틀리게 되나?
   <details><summary>답</summary>static 필드의 초기화 식은 클래스를 정의할 때 클래스 자신을 this로 실행되므로, static 필드의 화살표 함수는 this가 클래스다. "필드 초기화 식의 this는 새 인스턴스"가 static에서 거짓이 된다. 근거: 구현 진행의 리뷰 1차, concept.test static 탐침.</details>
3. `Counter.prototype.dec`를 열거 가능으로 바꾸면 `Object.keys(a)`에 `dec`가 나올까? 왜?
   <details><summary>답</summary>나오지 않는다. Object.keys는 자기 프로퍼티만 보는데 dec는 a가 아니라 Counter.prototype에 있다. 실행해도 `["count","inc"]` 그대로다. 근거: 외부 검토 반영 중간 1, concept.test 탐침.</details>
4. 하위 클래스의 같은 이름 메서드는 부모의 화살표 필드에 가려지는데, 같은 이름 필드는 왜 이기나?
   <details><summary>답</summary>필드는 모두 인스턴스의 자기 프로퍼티로 정의되고, 부모 생성자가 끝난 뒤 하위 클래스 필드가 같은 키로 다시 정의된다(CreateDataPropertyOrThrow). 메서드는 prototype에 있어 자기 프로퍼티에 가려진다. 근거: content.mdx 하위 클래스 h3, 모델 4D·4F.</details>
5. 모델 1B를 ES 모듈 파일로 실행하면 결과가 어떻게 달라지고, 그 이유는?
   <details><summary>답</summary>NaN NaN 0 / true true true가 아니라 TypeError로 멈춘다. 클래스 밖 화살표 함수의 this가 모듈 최상위 this인 undefined라서 this.count를 읽을 수 없다. 근거: simplifications 4, concept.test의 node .mjs 실행.</details>
