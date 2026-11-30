# 타입 확인 방법(type-checking) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-11-30
- 기준: `main` @ `53d007c`

## 0. 요약
- 목적: "instanceof의 결과는 왜 클래스가 바꿀 수 있을까"를 묻는 `type-checking` 페이지를 추가한다(order 302, 학습 순서 56번째/87, ecmascript, category objects). InstanceofOperator가 오른쪽 값의 Symbol.hasInstance 메서드를 찾아 부르고(보통 함수는 Function.prototype에서 상속한 메서드가 OrdinaryHasInstance로 체인 비교) 결과를 ToBoolean한다는 것과, IsArray·Object.prototype.toString의 builtinTag·Symbol.toStringTag·constructor 비교가 각각 무엇을 보는지 명세 단계로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 7개 — 퀴즈 예제 6개 + 비교표 예제 1개, 퀴즈 6개, 결과 표 6행, 확인 방법 비교표 6행, 흔한 오해 4개, 시뮬레이터 없음)와 연결 6개 페이지(prototype-chain·symbol·typeof-operator·error-handling simplifications, error-objects simplifications·본문 한 문장, array-subclass 본문 두 문장), 56번째 이후 순위 +1, e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: "instanceof는 오른쪽 prototype이 체인에 있는지만 본다", "보통 함수도 대입으로 Symbol.hasInstance를 바꾼다", "TypeError는 오른쪽 값부터 검사해서", "bind는 prototype을 복사한다", "isArray는 체인을 본다", "[object Array]면 배열이다" 같은 틀린 모델과, 반례가 있는 전칭 제목(클래스 static은 대입 가능, bound 서브클래스는 부모 메서드가 먼저), 명세 판마다 다른 매개변수 이름, sloppy 의존 예제 2, 뒷장 문법(for...of·스프레드) 선행 사용.
- 복잡도: 중간 · Consensus: 수행(Architect REVISE: HIGH 3·MEDIUM 1·LOW 6, Critic REVISE: HIGH 3·MEDIUM 5·LOW 6 → 대입 실패 범위 한정, goal 1 정정, TypeError 단계·왼쪽 원시 값 조건과 예제 3 보강, bind 제목 한정, toString 제목 정정, compare-table을 인덱스 for 문으로, error-handling·array-subclass 연결 추가)
- 미확정: 없음(array-subclass 문구는 2026-11-30 사용자가 "문구 고치고 연결"을 고름)

## 1. 요구사항
- 로드맵(`.claude/plans/concept-roadmap-extras-6.md` 3번, 2026-11-27 확정) 원안 제목은 "Object.create(Array.prototype)은 instanceof Array인데 왜 Array.isArray는 false일까"였다. 계획 조사에서 `array-subclass`(order 273)가 이 질문에 이미 답한다는 것을 확인했고(예제 `old-vs-class.js`, `app/concepts/array-subclass/content.mdx:9`, `:209`, goals `meta.ts:38`), 사용자가 2026-11-30 "제목 바꿔 남은 범위로"를 골랐다.
- 사용자 선택(2026-11-30):
  - 제목: "타입 확인 방법: instanceof의 결과는 왜 클래스가 바꿀 수 있을까". 핵심은 Symbol.hasInstance, Object.prototype.toString 태그, 확인 방법 비교. isArray와 Object.create(Array.prototype)의 차이는 array-subclass로 링크하고 다시 설명하지 않는다(비교표 한 행과 예제 5의 한 값으로만 쓴다).
  - 추가 4개 모두: 원시 값과 오른쪽 값, bind로 만든 함수, 프로토타입 객체의 태그, constructor 비교의 한계.
  - 시각화: 표 + 퀴즈(시뮬레이터 없음).
  - array-subclass의 "instanceof는 프로토타입 체인만 보므로" 두 곳(`content.mdx:9`, `:104`)은 문구를 좁히고 9번 줄에 새 페이지 링크(사용자 선택 "문구 고치고 연결").
- 유지할 동작: 기존 86개 페이지 내용·순서(56번째 이후 +1, 4절의 연결 문장 외), 공통 코드.
- 제외 범위: 다른 realm(iframe)의 instanceof·isArray, Proxy의 getPrototypeOf 트랩이 instanceof에 주는 영향(Proxy 페이지 307이 뒤), Error.isError, Symbol.toStringTag로 태그를 정한 내장 객체(Map·Promise 등)·typed array·DOM 객체의 태그(`live-html-collection`이 WindowProperties 태그를 다룸), Symbol.toStringTag 일반(symbol이 다룸), `Function.prototype[Symbol.hasInstance]`가 쓰기 불가인 이유의 세부(NOTE가 bound 함수의 대상 노출 방지라고 쓴다는 것만), 타입 확인 관례 권장.

## 2. 사실과 추정
### 사실 (코드·실행·명세에서 확인)
- 순위: order가 302보다 작은 개념 55개 → 56번째/87. 이전 `symbol`(300, 55번째), 다음 `to-primitive`(305, 56→57번째). `tests/e2e/navigation.spec.ts:533-559`가 symbol 블록('학습 순서 55 / 86', 다음 to-primitive `:542-545`)과 to-primitive 블록('56 / 86', 이전 symbol `:551-555`)을 고정한다.
- 홈 검색(title·summary·tags 대상, `app/lib/concepts.ts:91-98`): title·summary·tags에 '객체'를 쓰지 않으면 '객체' 검색 결과 22개(`tests/e2e/navigation.spec.ts:37`)는 그대로이고 순위 목록의 56 이상만 +1이다. 구현 때 `sortByOrder(listConcepts())`로 다시 계산한다.
- 개념 수 86 고정 위치: `app/lib/concepts.test.ts:104·111·112`, `app/components/concept/ConceptPager.test.tsx:18·28`, `tests/e2e/navigation.spec.ts`의 '/ 86' 줄들, `tests/e2e/responsive.spec.ts:1971`. 등록 파일 목록은 e35920a와 같다(Architect 확인).
- 테스트 호환(Architect 확인): content-integrity에 퀴즈 수 = 예제 수 검사는 없다. result-tables는 머리가 '결과…'/'출력…'인 표와 '예제 N' 행만 주장으로 보므로 비교표(머리 '값', 'typeof', …)는 대상이 아니다. `exampleFilesByNumber`는 `### 예제 N` 아래의 file=만 잡아 동작 원리 절의 compare-table은 빠진다. 그래서 concept.test의 "등록 순서 = file= 순서" 검사는 structured-clone 방식(compare-table을 따로 다룸)으로 쓴다.
- 겹침(본문 확인):
  - `array-subclass`(273): Object.create(Array.prototype)로 이은 옛 방식이 instanceof Array는 true, isArray는 false(`content.mdx:9`, `:104`, `:209`). `:9`와 `:104`는 "instanceof는 프로토타입 체인만 보므로"라고 쓴다(이 페이지의 결론과 어긋남, 사용자 결정으로 고침). 이 문구는 다른 테스트가 단언하지 않는다(grep).
  - `array-index-length`(260): 배열은 Array exotic object, `Array.isArray`(`content.mdx:10`, `:12`, `:198`).
  - `prototype-chain`(170): OrdinaryHasInstance 체인 비교(`content.mdx:124-`, "일반 함수 F에 대해"로 한정), 예제 11, 오해 상자 "instanceof는 그 생성자로 만들었는지 확인한다"(`:405`). simplifications(`meta.ts:118`) "Symbol.hasInstance를 직접 정의한 경우와 bind로 만든 함수는 다루지 않습니다". 예제 6(`content.mdx:238-`) 상속된 읽기 전용 프로퍼티에 대입하면 sloppy에서 조용히 실패하고 defineProperty는 된다.
  - `symbol`(300): Object.prototype.toString이 Symbol.toStringTag 문자열을 태그로 쓴다(`content.mdx:67`, 예제 8). simplifications(`meta.ts:105`) "Symbol.hasInstance … 이름만 언급하고 다루지 않습니다".
  - `typeof-operator`(60): simplifications(`meta.ts:75`) "… instanceof 같은 다른 타입 확인 방법은 다루지 않습니다".
  - `error-objects`(471): simplifications(`meta.ts:122`)와 본문(`content.mdx:61`) "Object.prototype.toString이 만드는 [object Error] 문자열 … 다루지 않습니다".
  - `error-handling`(470): simplifications(`meta.ts:140`) "… 다른 realm에서 만든 에러나 Symbol.hasInstance를 정의한 경우는 결과가 다를 수 있습니다."
  - `relational-comparison`(45): simplifications(`meta.ts:89`) "instanceof와 in도 … 다루지 않습니다"(9절 후보).
  - `this-binding`(190): bound 함수를 new로 부르면 `book instanceof Book` true, "BoundBook에 대해서도 true"(`content.mdx:70`) — 이유는 없음(9절 후보).
  - `proxy-reflect`(307): IsArray가 프록시의 대상을 다시 판정(`content.mdx:39`).
- 장 순서(Critic 확인): Object.hasOwn(170), getOwnPropertyDescriptor·defineProperty(150), `Object('a')`(180), bind(190), IIFE(215), class static(230), 화살표 함수(250)는 앞이다. for...of(`iterable-for-of` 310)·배열 구조 분해와 스프레드(`spread-destructuring` 320)는 뒤라 쓰지 않는다. `new Error`는 에러 객체(471) 내용이며 예제에서 처음 쓰는 곳은 structured-clone(425)이다 → 예제 6에서 쓰고 simplifications에 밝힌다. try…catch(470)도 밝힌다.
- 명세(현재 초안 ES2027, 사본 `scratchpad/spec-full.html` 2026-11-27, ES2026판은 `scratchpad/spec/2026-*.txt`):
  - InstanceofOperator: (1) 오른쪽이 객체가 아니면 TypeError (2) GetMethod(오른쪽, %Symbol.hasInstance%) (3) 메서드가 있으면 Call 결과에 ToBoolean (4) 없고 IsCallable(오른쪽)이 false면 TypeError (5) OrdinaryHasInstance. NOTE: "Steps 4 and 5 provide compatibility with previous editions …"(4·5단계는 메서드를 정의하지도 상속하지도 않은 값의 호환 경로). GetMethod는 값이 함수가 아니면 TypeError.
  - OrdinaryHasInstance: 호출 불가면 false → [[BoundTargetFunction]]이 있으면 InstanceofOperator(왼쪽, 대상) → 왼쪽이 객체가 아니면 false → Get(오른쪽, "prototype")이 객체가 아니면 TypeError → 왼쪽의 [[GetPrototypeOf]]를 반복. 그래서 prototype의 TypeError는 왼쪽이 객체일 때만 난다(`1 instanceof (() => {})`는 false, `({}) instanceof (() => {})`는 TypeError).
  - 매개변수 이름이 판마다 다르다: ES2026 `InstanceofOperator(V, target)`·`OrdinaryHasInstance(C, O)`, 초안 `(value, target)`·`(ctor, instance)` → 본문은 "왼쪽 값", "오른쪽 값"으로만 쓴다.
  - Function.prototype[%Symbol.hasInstance%](V): OrdinaryHasInstance(this, V). 속성 { [[Writable]]: false, [[Enumerable]]: false, [[Configurable]]: false }, name "[Symbol.hasInstance]". NOTE의 "A constructor function can control which objects are recognized as its instances by instanceof by exposing a different %Symbol.hasInstance% method on the function."(ES2026·초안 같은 문장, 이 페이지의 유일한 영어 인용), 쓰기 불가 이유는 bound 함수의 대상을 전역으로 노출하는 조작 방지.
  - 보통 함수(Function.prototype을 상속)는 (2)에서 상속한 메서드를 찾으므로 (3) 경로로 체인 비교를 한다. 이 경로와 4·5단계 경로는 출력으로 구별되지 않는다(상속한 메서드는 쓰기·설정 불가라 대체할 수도 없음) → 명세 서술로만 쓰고 "예제가 보인다"고 쓰지 않는다.
  - 클래스의 `static [Symbol.hasInstance]`와 객체 리터럴의 계산된 키는 writable·configurable true인 자기 프로퍼티를 만든다 → 이런 값에는 대입하면 결과가 바뀐다(탐침: `Even[Symbol.hasInstance] = () => false` 뒤 `2 instanceof Even` false). 대입이 실패하는 것은 자기 프로퍼티 없이 Function.prototype의 쓰기 불가 프로퍼티를 상속만 한 함수(OrdinarySet이 상속한 쓰기 불가 데이터 프로퍼티에서 false)다.
  - Function.prototype.bind NOTE 1: bound 함수는 "prototype" 프로퍼티를 갖지 않는다. BoundFunctionCreate는 bound 함수의 [[Prototype]]을 대상의 [[GetPrototypeOf]]() 값으로 정한다 → 서브클래스를 bind하면 부모 클래스의 static Symbol.hasInstance가 (2)에서 먼저 찾아져 this가 bound 함수인 채로 불리고, 원래 함수에게 다시 묻지 않는다(탐침 확인). 대상에게 다시 묻는 것은 기본 메서드(OrdinaryHasInstance)의 [[BoundTargetFunction]] 분기다.
  - IsArray: 객체 아니면 false → Array exotic object면 true → Proxy면 대상으로 다시(취소됐으면 TypeError) → false.
  - Object.prototype.toString: undefined→"[object Undefined]", null→"[object Null]", ToObject → IsArray면 "Array", [[ParameterMap]] 슬롯→"Arguments", [[Call]] 내부 메서드→"Function", [[ErrorData]]→"Error", [[BooleanData]]·[[NumberData]]·[[StringData]]·[[DateValue]]·[[RegExpMatcher]]→각 이름, 그 밖 "Object". 그 뒤 Get(%Symbol.toStringTag%)이 문자열이면 그것이 태그. NOTE: 옛 [[Class]] 호환이며 믿을 만한 타입 검사 수단이 아니고 Symbol.toStringTag로 무너질 수 있다(풀어 씀). builtinTag의 확인 순서는 예제 값마다 해당 조건이 하나뿐이라 관찰되지 않는다 → 명세 서술로만.
  - Array 프로토타입 객체는 Array exotic object이고 [[Prototype]]은 %Object.prototype%(NOTE: ES2015 이전 코드 호환). Number 프로토타입 객체는 [[NumberData]] +0을 가진 Number 객체. Date 프로토타입 객체는 Date 인스턴스가 아니고 [[DateValue]] 슬롯이 없다. Function 프로토타입 객체는 함수 객체.
- 실행(Node 24.22.3, vm 스크립트, `scratchpad/tc/*.js`, 8절 원문 그대로): 출력은 8절과 같다. `'use strict';`를 첫 줄에 붙이면 예제 2만 2번 줄에서 TypeError로 멈추고 나머지 6개는 출력이 같다. 모델 12개 출력은 8절 3단계 표와 같다(`scratchpad/models.mjs`, Architect·Critic이 각각 재실행).

### 추정
- 없음.

## 3. 구현 전략
- regexp-flags·static-private-inheritance와 같은 구성(표 + 퀴즈, 예제 원문 리터럴 치환으로 틀린 모델 실행, 결과 설명의 "모델이라면" 문장 대조)을 따른다. 시뮬레이터는 만들지 않는다(사용자 선택). 체인 비교의 단계 그림은 prototype-chain 시뮬레이터로 링크한다.
- 확인 방법 비교표는 structured-clone의 `compare-table.js` 패턴(행마다 JSON 배열 한 줄 출력, 동작 원리 절에 코드 블록, 퀴즈 없음)을 따르되, 뒷장 문법을 피해 인덱스 for 문과 배열 리터럴로 쓴다. concept.test가 표 칸을 출력과 행 단위로 대조한다. typeof 열은 여섯 값 모두 'object'라 typeof로는 구별되지 않는다는 것을 보이려고 두며, 본문에 그 목적을 한 문장 쓴다.
- 제목 질문의 답: instanceof는 오른쪽 값의 Symbol.hasInstance 메서드를 GetMethod로 찾아 불러 그 결과를 ToBoolean한다. 보통 함수는 Function.prototype에서 상속한 메서드가 OrdinaryHasInstance로 체인 비교를 하므로 prototype-chain이 본 결과가 나오고, 클래스가 static으로 자기 메서드를 두면 그것이 찾아져 결과가 바뀐다.
- 버린 대안: (a) 로드맵 원안 제목 유지 — array-subclass와 중복. (b) toString 태그 중심 제목 — 사용자가 hasInstance 쪽을 골랐다. (c) 예제 2를 strict로 만들어 대입 TypeError를 보이기 — "조용히 무시"되는 오해 지점에는 sloppy 결과가 필요하고, strict 결과는 본문 한 문장과 확인용 코드로 밝힌다. (d) structured-clone의 for...of·스프레드 그대로 — 장 순서 위반.

## 4. 변경 파일
- 추가: `app/concepts/type-checking/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples 7개).
- 수정(연결, 모두 related += 'type-checking', reviewedAt 그대로):
  - `app/concepts/prototype-chain/meta.ts:118` 마지막 문장 → "Symbol.hasInstance를 직접 정의한 경우와 bind로 만든 함수는 타입 확인 방법 개념에서 다룹니다."
  - `app/concepts/symbol/meta.ts:105` → "배열 메서드가 쓰는 Array의 Symbol.species는 내장 생성자 상속 개념에서, Symbol.hasInstance는 타입 확인 방법 개념에서 다루고, 다른 생성자의 Symbol.species와 Symbol.match 같은 다른 well-known 심벌은 이름만 언급하고 다루지 않습니다."
  - `app/concepts/typeof-operator/meta.ts:75` → "배열·래퍼 객체 등 다른 객체의 typeof 결과는 다루지 않고, instanceof 같은 다른 타입 확인 방법은 타입 확인 방법 개념에서 다룹니다."
  - `app/concepts/error-handling/meta.ts:140` → "instanceof는 같은 realm의 내장 에러와 기본 동작(프로토타입 체인 확인)만 다룹니다. 다른 realm에서 만든 에러는 결과가 다를 수 있고, Symbol.hasInstance를 정의한 경우는 타입 확인 방법 개념에서 다룹니다."
  - `app/concepts/error-objects/meta.ts:122`: 목록에서 "Object.prototype.toString이 만드는 [object Error] 문자열"을 빼고 끝에 "Object.prototype.toString이 만드는 [object Error] 문자열은 타입 확인 방법 개념에서 다룹니다."를 더한다. `content.mdx:61`: 목록에서 같은 항목을 빼고 문장 뒤에 "`Object.prototype.toString`이 만드는 `[object Error]`는 [타입 확인 방법](/concepts/type-checking)에서 다룹니다."를 더한다.
  - `app/concepts/array-subclass/content.mdx:9`: "`instanceof`는 프로토타입 체인만 보므로 두 방식 모두 `instanceof Array`가 true이고" → "`Array`에 대한 `instanceof`는 기본 동작대로 프로토타입 체인을 보므로([타입 확인 방법](/concepts/type-checking)) 두 방식 모두 `instanceof Array`가 true이고". `:104` explanation: "instanceof는 프로토타입 체인만 보므로" → "Array에 대한 instanceof는 기본 동작대로 프로토타입 체인을 보므로". related(meta.ts) += 'type-checking'.
- 수정(순위·등록): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`(symbol 블록의 다음, 새 블록, to-primitive 블록의 이전·순위, 56 이상 +1), `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md`.
- 계획 문서: 이 문서, finalize 때 로드맵 6 문서 3번 행(제목 변경 기록)·진행 기록.
- 변경하지 않음: 공통 코드 소스, this-binding·relational-comparison·proxy-reflect·match-all·prototype-chain 본문(9절).

## 5. 위험 요소
- 원인 귀속(제목): 클래스가 결과를 바꿀 수 있는 이유는 InstanceofOperator가 오른쪽 값의 Symbol.hasInstance 메서드를 GetMethod로 찾아 부르기 때문이다. "체인만 본다"·"메서드가 없을 때만 체인 비교"를 쓰지 않는다. 보통 함수도 상속한 메서드가 있는 경우이고, 4·5단계는 호환 경로라고 쓴다(goal 1·h3 1, 작업 순서 1·2).
- ToBoolean: 메서드가 'yes'를 돌려줘도 true다(예제 1). "반환값이 그대로 결과"라고 쓰지 않는다.
- 오른쪽 값: 함수일 필요는 없다. 메서드가 있으면 보통 객체도 오른쪽에 온다(예제 1 셋째 줄).
- 대입 범위(h3 2·오해 상자 2·goal 2): 대입이 바뀌지 않는 것은 자기 프로퍼티 없이 Function.prototype의 쓰기 불가 프로퍼티를 상속만 한 함수다. 클래스 static·객체 리터럴로 만든 자기 프로퍼티는 writable이라 대입이 된다(본문 한 문장 + 확인용 코드). 원인은 OrdinarySet이 상속한 쓰기 불가 데이터 프로퍼티에서 실패하기 때문(prototype-chain 예제 6 링크), sloppy는 조용히, strict는 TypeError(strict-mode 링크).
- TypeError의 단계(h3 3): 오른쪽이 객체 아님(InstanceofOperator 1단계), 메서드도 없고 호출 불가(4단계), 상속한 기본 메서드가 부른 OrdinaryHasInstance에서 prototype이 객체 아님(왼쪽이 객체일 때만). 화살표 함수는 5단계가 아니라 3단계 경로의 기본 메서드 안에서 TypeError다. 예제 3 셋째 줄 마지막 값(`1 instanceof (() => {})` false)이 "오른쪽 값부터 모두 검사" 모델을 배제한다. 출력은 TypeError 이름뿐이라 어느 단계인지는 명세 서술로 쓴다(메시지는 출력하지 않음).
- 원시 값: 기본 규칙(OrdinaryHasInstance)이 원시 값에 false를 돌려주는 것이고 래퍼로 바꾸지 않는다(P1 배제). Symbol.hasInstance가 있으면 원시 값도 true가 될 수 있다(예제 1).
- bind(h3 4): bound 함수에는 prototype이 없다(bind NOTE 1). 기본 메서드는 bound 함수의 prototype을 읽지 않고 [[BoundTargetFunction]]으로 InstanceofOperator를 다시 부르며, 검사 시점 대상의 prototype을 본다(예제 4 셋째 줄로 B1 배제). 서브클래스를 bind하면 부모의 static 메서드가 먼저 찾아져 대상에게 묻지 않는 경우가 있으므로 "기본 규칙에서"로 한정한다(본문 한 문장 + 확인용 코드).
- isArray: 체인이 아니라 그 객체가 Array exotic object인지(프록시면 대상, proxy-reflect 링크). Array.prototype은 배열인데 instanceof Array는 false, Object.create(Array.prototype)은 반대(예제 5, M1·M2 배제).
- toString(h3 6): "Array" 태그는 IsArray, "Function"은 [[Call]] 내부 메서드, 나머지는 내부 슬롯으로 정한다. 제목에 "내부 슬롯으로"라고 쓰지 않는다. Symbol.toStringTag 문자열이 덮는다(T1 배제). "[object Array]면 배열"은 틀림(pretender). Number.prototype은 [[NumberData]] 때문에 [object Number], Date.prototype은 [[DateValue]]가 없어 [object Object] — "생성자 이름" 모델을 배제. Map·Promise 등 Symbol.toStringTag로 정해지는 내장 태그와 섞어 쓰지 않는다.
- constructor: 상속한 데이터 프로퍼티를 읽으므로 Object.create(Array.prototype)에서도 true, 자기 프로퍼티로 덮으면 배열도 false.
- 관찰 불가: 보통 함수가 상속 메서드를 거치는 경로와 builtinTag 확인 순서는 출력으로 보이지 않으므로 "예제가 보인다"고 쓰지 않는다(simplifications 3).
- 장 순서: try…catch(470)는 예제 3과 비교표 예제에서 오류 이름만, `new Error`(에러 객체 471)는 예제 6의 태그 한 값으로만 쓰고 simplifications에 밝힌다. for...of·구조 분해·스프레드는 쓰지 않는다. Proxy(307)는 링크로만.
- 명세 판: 매개변수 이름, 절 번호를 본문에 쓰지 않는다. 영어 인용은 Function.prototype[%Symbol.hasInstance%] NOTE의 한 문장만.
- 홈 검색: title·summary·tags에 '객체'를 쓰지 않는다(concept.test로 단언). summary는 본문이 주는 내용만 약속한다("이유"라고 쓰지 않음).
- 오해 상자 1은 prototype-chain의 "그 생성자로 만들었는지" 상자와 겹치지 않게 hasInstance 쪽 오해로 쓴다.
- MDX: 표 칸 `<` 금지, 표 칸의 중괄호·작은따옴표는 JS 문자열 안(`{"{ [Symbol.toStringTag]: 'Array' }"}` 식), PredictQuiz explanation에 큰따옴표·백슬래시 금지, Callout 제목에 맨 중괄호 금지.
- 연결 정확성: array-subclass 두 문장을 고치지 않고 링크하면 부정확한 원문을 보증한다 → 함께 고친다(사용자 결정). 다른 연결 문장은 새 페이지가 실제로 다루는 하위 주제만 가리킨다.
- 순위 갱신 누락 → 잔존 grep('/ 86', total 86)과 e2e(작업 순서 4).

## 6. 검증 방법
- 정적: lint, format:check, typecheck, npm test, test:build, navigation e2e, `npx playwright test -g "<새 개념·연결 페이지의 실제 테스트 이름 패턴>|홈 학습 순서 보기"`(구현 때 a11y·responsive 케이스 이름에 맞춰 정한다. 예: `type-checking|타입 확인 방법|prototype-chain|프로토타입 체인|symbol|심벌|array-subclass|내장 생성자 상속|error-objects|에러 객체|error-handling|typeof`).
- 브라우저(dev 서버 재시작 후): (1) /concepts/type-checking 학습 순서 56 / 87, 이전 symbol·다음 to-primitive. (2) 결과 표 6행, 비교표 6행 6열. (3) 퀴즈 2개 이상 정답·오답 피드백. (4) 375px에서 scrollWidth ≤ innerWidth. (5) 콘솔 오류 없음. (6) prototype-chain·symbol·typeof-operator·error-handling·error-objects·array-subclass의 새 문장·링크 렌더.

## 7. 미확정 사항
- 없음.

## 8. 작업 순서

### 1. 예제 7개와 meta
- 대상: `app/concepts/type-checking/examples/*.js`, `meta.ts`, `route.tsx`.
- 변경: 아래 예제를 글자 그대로 만든다(Prettier 제외, 줄 번호 고정. 원문은 `scratchpad/tc/`와 같다). 순서·expectedOutput:
  1. `has-instance.js` — Symbol.hasInstance: `['true false false', 'true true', 'true false object']`
  2. `has-instance-assign.js` — 상속만 한 함수에 대입과 정의(sloppy 전제): `['false false', 'false false function', 'true true']`
  3. `primitive-rhs.js` — 원시 값과 오른쪽 값: `['false true false', 'TypeError TypeError', 'TypeError false false']`
  4. `bound.js` — bind로 만든 함수: `['undefined false', 'true true', 'false false']`
  5. `array-checks.js` — instanceof·isArray·constructor: `['true true false', 'true false true', 'true true false', 'false true']`
  6. `tostring-tags.js` — Object.prototype.toString 태그: `['[object Null] [object Undefined] [object Number] [object String]', '[object Arguments] [object Function] [object Error]', '[object Array] [object Number] [object Object]', '[object Array] false [object List] true']`
  7. `compare-table.js` — 확인 방법 비교표(퀴즈 없음, 동작 원리 비교 절): `['["[]","object",true,true,"[object Array]",true]', '["Object.create(Array.prototype)","object",true,false,"[object Object]",true]', '["Array.prototype","object",false,true,"[object Array]",true]', '["{ [Symbol.toStringTag]: \'Array\' }","object",false,false,"[object Array]",false]', '["arguments","object",false,false,"[object Arguments]",false]', '["null","object",false,false,"[object Null]","TypeError"]']`

#### has-instance.js
```js
class Even {
  static [Symbol.hasInstance](value) {
    return value % 2 === 0;
  }
}
console.log(2 instanceof Even, 3 instanceof Even, new Even() instanceof Even);
class Truthy {
  static [Symbol.hasInstance]() {
    return 'yes';
  }
}
console.log({} instanceof Truthy, null instanceof Truthy);
const one = { [Symbol.hasInstance]: (value) => value === 1 };
console.log(1 instanceof one, 2 instanceof one, typeof one);
```
#### has-instance-assign.js
```js
function Any() {}
Any[Symbol.hasInstance] = () => true;
console.log({} instanceof Any, Object.hasOwn(Any, Symbol.hasInstance));
const desc = Object.getOwnPropertyDescriptor(Function.prototype, Symbol.hasInstance);
console.log(desc.writable, desc.configurable, typeof desc.value);
function Some() {}
Object.defineProperty(Some, Symbol.hasInstance, { value: () => true });
console.log({} instanceof Some, Object.hasOwn(Some, Symbol.hasInstance));
```
#### primitive-rhs.js
```js
console.log('a' instanceof String, Object('a') instanceof String, 1 instanceof Number);
function check(f) {
  try {
    return f();
  } catch (e) {
    return e.name;
  }
}
console.log(check(() => ({}) instanceof 1), check(() => ({}) instanceof {}));
console.log(check(() => ({}) instanceof (() => {})), check(() => ({}) instanceof function () {}), check(() => 1 instanceof (() => {})));
```
#### bound.js
```js
function Book() {}
const Bound = Book.bind(null);
console.log(typeof Bound.prototype, Object.hasOwn(Bound, 'prototype'));
const b = new Book();
console.log(b instanceof Bound, new Bound() instanceof Book);
Book.prototype = {};
console.log(b instanceof Bound, b instanceof Book);
```
#### array-checks.js
```js
const real = [];
const fake = Object.create(Array.prototype);
const proto = Array.prototype;
console.log(real instanceof Array, fake instanceof Array, proto instanceof Array);
console.log(Array.isArray(real), Array.isArray(fake), Array.isArray(proto));
console.log(real.constructor === Array, fake.constructor === Array, Object.hasOwn(fake, 'constructor'));
real.constructor = Object;
console.log(real.constructor === Array, Array.isArray(real));
```
#### tostring-tags.js
```js
const tag = (value) => Object.prototype.toString.call(value);
console.log(tag(null), tag(undefined), tag(1), tag('a'));
(function () {
  console.log(tag(arguments), tag(function () {}), tag(new Error('x')));
})();
console.log(tag(Array.prototype), tag(Number.prototype), tag(Date.prototype));
const pretender = { [Symbol.toStringTag]: 'Array' };
const list = [];
list[Symbol.toStringTag] = 'List';
console.log(tag(pretender), Array.isArray(pretender), tag(list), Array.isArray(list));
```
#### compare-table.js
```js
function run(f) {
  try {
    return f();
  } catch (e) {
    return e.name;
  }
}
const args = (function () {
  return arguments;
})();
const rows = [
  ['[]', []],
  ['Object.create(Array.prototype)', Object.create(Array.prototype)],
  ['Array.prototype', Array.prototype],
  ["{ [Symbol.toStringTag]: 'Array' }", { [Symbol.toStringTag]: 'Array' }],
  ['arguments', args],
  ['null', null],
];
for (let i = 0; i < rows.length; i++) {
  const label = rows[i][0];
  const x = rows[i][1];
  console.log(
    JSON.stringify([
      label,
      typeof x,
      run(() => x instanceof Array),
      Array.isArray(x),
      Object.prototype.toString.call(x),
      run(() => x.constructor === Array),
    ]),
  );
}
```
- meta:
  - slug `type-checking`, title `'타입 확인 방법: instanceof의 결과는 왜 클래스가 바꿀 수 있을까'`, category `objects`, order 302, reviewedAt null.
  - summary(160자 이하, '객체' 금지, 전칭 금지): "instanceof가 오른쪽 값의 Symbol.hasInstance 메서드를 부르는 과정과 bind로 만든 함수·원시 값에서의 결과, Array.isArray와 Object.prototype.toString 태그, constructor 비교가 각각 무엇을 보는지 실행으로 확인합니다."
  - tags('객체' 금지): 'instanceof', 'Symbol.hasInstance', 'Array.isArray', 'Object.prototype.toString', 'Symbol.toStringTag', 'constructor', 'bind', '타입 확인', 'OrdinaryHasInstance'.
  - goals 4개(백틱 금지):
    1. instanceof가 오른쪽 값의 Symbol.hasInstance 메서드를 찾아 부르고 결과를 불리언으로 바꾸며, 보통 함수는 Function.prototype에서 상속한 메서드가 프로토타입 체인을 비교한다는 것으로 클래스가 결과를 바꾸는 예를 설명할 수 있다.
    2. Function.prototype의 Symbol.hasInstance를 상속만 한 함수에 대입해도 결과가 바뀌지 않는 이유와, static 메서드·defineProperty로 자기 메서드를 정의하는 방법을 설명할 수 있다.
    3. 원시 값, 맞지 않는 오른쪽 값, bind로 만든 함수에서 instanceof의 결과를 예측할 수 있다.
    4. Array.isArray, Object.prototype.toString, constructor 비교가 각각 무엇을 보는지 비교해 어떤 값에서 서로 다른 답을 내는지 예측할 수 있다.
  - prerequisites: prototype-chain(프로토타입 체인), symbol(심벌), this-binding(this 바인딩).
  - related: prototype-chain, symbol, array-subclass, array-index-length, this-binding, typeof-operator, property-attributes, strict-mode, error-objects, error-handling, proxy-reflect, class-basics.
  - simplifications 7개:
    1. 예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고 console은 호스트 API입니다. 예제 2는 sloppy mode를 전제로 하며 첫 줄에 'use strict';를 붙이면 2번 줄의 대입이 TypeError를 던집니다. 나머지 예제는 붙여도 출력이 같습니다. 다른 엔진에서는 확인하지 않았습니다.
    2. 예제 3과 비교표 예제는 오류 이름을 보이려고 try…catch와 e.name을 쓰며 오류 처리는 try/catch/finally 개념에서, 예제 6의 new Error로 만든 에러는 에러 객체 개념에서 다룹니다.
    3. instanceof와 OrdinaryHasInstance의 단계는 풀어 썼고 매개변수 이름은 쓰지 않습니다. 보통 함수가 상속한 Symbol.hasInstance 메서드를 거친다는 것과 Object.prototype.toString이 태그를 확인하는 순서는 출력으로 구별되지 않아 명세의 서술로만 씁니다. Symbol.hasInstance 값이 함수가 아닐 때의 TypeError는 다루지 않습니다.
    4. 다른 realm(iframe)의 instanceof·Array.isArray, Proxy의 getPrototypeOf 트랩이 instanceof에 주는 영향, Error.isError는 다루지 않습니다. 프록시를 IsArray가 대상으로 다시 판정하는 것은 Proxy와 Reflect 개념에서 다룹니다.
    5. Object.prototype.toString의 태그는 예제에 나온 값만 다루고, Symbol.toStringTag로 태그를 정한 내장 객체(Map·Promise 등)와 typed array·DOM 객체의 태그는 다루지 않습니다. Symbol.toStringTag 일반은 심벌 개념에서 다룹니다.
    6. Object.create(Array.prototype)로 만든 객체가 배열이 아닌 이유와 class extends Array는 내장 생성자 상속 개념에서 다룹니다.
    7. 명세 링크는 현재 초안을 가리킵니다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 썼습니다.
  - references: 명세 InstanceofOperator(`sec-instanceofoperator`), OrdinaryHasInstance(`sec-ordinaryhasinstance`), Function.prototype[%Symbol.hasInstance%](`sec-function.prototype-%25symbol.hasinstance%25` — 저장소 다수 관례대로 `%25` 인코딩), IsArray(`sec-isarray`), Array.isArray(`sec-array.isarray`), Object.prototype.toString(`sec-object.prototype.tostring`), Function.prototype.bind(`sec-function.prototype.bind`), Bound Function Exotic Objects(`sec-bound-function-exotic-objects`), Properties of the Array Prototype Object(`sec-properties-of-the-array-prototype-object`); MDN instanceof, Symbol.hasInstance, Array.isArray, Object.prototype.toString, Symbol.toStringTag. id는 구현 때 사본에서 다시 확인.
- 완료 조건: 예제 7개가 `scratchpad/tc/`와 `cmp` 일치, examples.test 7개 통과, 예제 비ASCII 글자 0개, summary 160자 이하·title·summary·tags에 '객체' 없음, route.tsx는 regexp-flags와 같은 형태.

### 2. 본문 동작 원리
- 대상: `content.mdx` 도입과 `## 동작 원리`.
- 변경: 도입 한 문단(질문 `2 instanceof Even`이 true인 이유, 링크: prototype-chain, array-subclass, error-handling). h3(이 문구 그대로):
  1. `### instanceof는 오른쪽 값의 Symbol.hasInstance 메서드를 부른다` — InstanceofOperator 단계(1~5, 매개변수 이름 없이), ToBoolean, 보통 함수는 상속한 메서드가 OrdinaryHasInstance로 체인 비교(prototype-chain 링크), 4·5단계는 메서드가 없는 값의 호환 경로, 오른쪽이 보통 객체여도 메서드가 있으면 된다. NOTE 인용 1문장.
  2. `### 상속만 한 Symbol.hasInstance는 대입으로 바뀌지 않는다` — Function.prototype의 프로퍼티 속성, 상속한 쓰기 불가 프로퍼티에 대입하면 실패(prototype-chain 예제 6 링크), sloppy 조용히/strict TypeError(strict-mode 링크), class static·defineProperty는 자기 프로퍼티 정의, 자기 프로퍼티가 있는 클래스·객체에는 대입이 된다(확인용 코드).
  3. `### 원시 값과 맞지 않는 오른쪽 값` — OrdinaryHasInstance의 원시 값 false(래퍼로 바꾸지 않음), Symbol.hasInstance가 있으면 원시 값도 true 가능(예제 1), TypeError 세 경우의 단계와 조건(prototype TypeError는 왼쪽이 객체일 때만, 예제 3 셋째 줄 마지막 값).
  4. `### bind로 만든 함수는 기본 규칙에서 원래 함수에 다시 묻는다` — bind는 prototype을 만들지 않음(bind NOTE), 기본 메서드의 [[BoundTargetFunction]] 분기 → InstanceofOperator 다시, 검사 시점 대상의 prototype(예제 4 셋째 줄), 서브클래스를 bind하면 부모의 static 메서드가 먼저 찾아지는 경우(확인용 코드). this-binding 링크.
  5. `### Array.isArray는 그 객체가 배열인지 본다` — IsArray(Array exotic object, 프록시는 대상 — proxy-reflect 링크), Array.prototype은 배열 이그조틱 객체이고 [[Prototype]]이 Object.prototype이라 instanceof Array false, Object.create(Array.prototype)은 반대(array-subclass·array-index-length 링크).
  6. `### Object.prototype.toString은 값의 종류와 Symbol.toStringTag로 태그를 정한다` — undefined·null, builtinTag(Array는 IsArray, Function은 [[Call]], 나머지는 내부 슬롯 — 예제에 나온 Arguments·Error·Number·String), Symbol.toStringTag 문자열이 덮음(symbol 링크), Number.prototype·Date.prototype, NOTE의 취지를 풀어 씀.
  7. `### constructor 비교는 상속한 프로퍼티를 읽는다` — 체인 탐색, 덮어쓸 수 있음.
  8. `### 확인 방법마다 보는 것이 다르다` — compare-table.js 코드 블록 + 비교표(열: 값, typeof, instanceof Array, Array.isArray, toString, constructor === Array), typeof 열이 모두 object라는 목적 한 문장.
  9. `### 이 페이지가 다루지 않는 것` — 1절 제외 범위.
- 완료 조건: h3 9개 문구 그대로, 링크 대상 slug 모두 존재, `/(InstanceofOperator|OrdinaryHasInstance)\s*\(/` 0개(매개변수 목록 없음), 금지 구절 0개("체인만 본다", "체인만 보므로", "없을 때만", "대입으로 바꿀 수 없", "내부 슬롯으로 태그"), 영어 인용 1문장.

### 3. 예제·퀴즈·결과와 이유·흔한 오해
- 대상: `content.mdx`의 `## 예제`, `## 결과와 이유`.
- 퀴즈(예제마다 1개, 3지선다, 오답은 모델의 실제 실행 출력, 선택지는 이 순서 그대로, answer `[1, 0, 2, 1, 0, 2]`):

| 예제 | 선택지 0 | 선택지 1 | 선택지 2 |
| - | - | - | - |
| 1 | H1 체인만 본다(one도 메서드 무시 → 호출 불가로 TypeError): false false true / false false / TypeError | 정답: true false false / true true / true false object | H2 ToBoolean 없음: true false false / yes yes / true false object |
| 2 | 정답: false false / false false function / true true | A1 대입이 바꾼다: true true / false false function / true true | A2 정의도 막힌다(정의 실패는 TypeError): false false / false false function / TypeError |
| 3 | P1 래퍼로 바꾼다(3곳): true true true / TypeError TypeError / TypeError false TypeError | P2 화살표도 prototype이 있다: false true false / TypeError TypeError / false false false | 정답: false true false / TypeError TypeError / TypeError false false |
| 4 | B1 bind 시점 복사: object true / true true / true false | 정답: undefined false / true true / false false | B2 기존 객체도 새 prototype으로: undefined false / true true / true true |
| 5 | 정답: true true false / true false true / true true false / false true | M1 isArray가 체인: true true false / true true false / true true false / false true | M2 instanceof가 배열 판정: true false true / true false true / true true false / false true |
| 6 | T1 toStringTag 무시: …(1~3줄 정답과 같음) / [object Object] false [object Array] true | T2 null·undefined도 객체로: [object Object] [object Object] [object Number] [object String] / …(2~4줄 정답과 같음) | 정답(4줄) |

  - 예제 2 퀴즈 질문에 "sloppy mode(strict mode가 아닌 스크립트)에서 실행합니다"를 넣는다(prototype-chain 예제 6과 같은 방식).
- 결과 표 6행(예제별 출력 줄을 ' / '로), 비교표 6행.
- 흔한 오해 Callout 4개(제목 그대로):
  1. "instanceof는 오른쪽 값의 prototype이 체인에 있는지만 본다" — 예제 1의 `2 instanceof Even` true와 `new Even() instanceof Even` false(prototype-chain의 "그 생성자로 만들었는지" 상자는 링크).
  2. "보통 함수에 Symbol.hasInstance를 대입하면 instanceof가 바뀐다" — 예제 2.
  3. "Object.prototype.toString이 [object Array]면 배열이다" — 예제 6 pretender.
  4. "constructor === Array로 배열인지 알 수 있다" — 예제 5.
- 결과와 이유 `### 예제 N`마다 "모델이라면 … 줄이 `…`" 문장(위 표의 모델과 같은 값). 예제 3에는 "오른쪽 값부터 모두 검사한다면 셋째 줄 마지막 값도 TypeError였을 것"을 문장으로 쓴다(치환 모델 아님, 본문 근거).
- 완료 조건: content-integrity·result-tables·examples 통과, 퀴즈 answer `[1,0,2,1,0,2]`와 선택지가 이 표와 같음, prettier 통과.

### 4. concept.test·순서·등록
- 대상: `concept.test.ts`, 순위·등록 파일 8개.
- concept.test(regexp-flags·structured-clone 패턴):
  - 예제 조건: 등록 순서(퀴즈 예제 6개는 `### 예제 N`의 file= 순서, compare-table은 동작 원리 절), eval 없음, 비ASCII 0, 예제 2만 sloppy 의존(다른 6개는 'use strict' 접두에서 출력 같음, 예제 2는 TypeError), for...of·스프레드·구조 분해 없음.
  - 틀린 모델: 리터럴 치환(횟수 단언) 12개 — H1(`static [Symbol.hasInstance]`→`static hasInstance` ×2), H2(`{} instanceof Truthy, null instanceof Truthy`→`Truthy[Symbol.hasInstance]({}), Truthy[Symbol.hasInstance](null)` ×1), A1(`Any[Symbol.hasInstance] = () => true;`→`Object.defineProperty(Any, Symbol.hasInstance, { value: () => true });` ×1), A2(`Object.defineProperty(Some, Symbol.hasInstance, { value: () => true });`→`Some[Symbol.hasInstance] = () => true;` ×1), P1(`'a' instanceof String`→`Object('a') instanceof String` ×1, `1 instanceof Number`→`Object(1) instanceof Number` ×1), P2(`(() => {})`→`(function () {})` ×2), B1(`const Bound = Book.bind(null);`→`const Bound = function () {}; Bound.prototype = Book.prototype;` ×1), B2(`Book.prototype = {};`→`Object.setPrototypeOf(b, (Book.prototype = {}));` ×1), M1(`Array.isArray(real), Array.isArray(fake), Array.isArray(proto)`→`real instanceof Array, fake instanceof Array, proto instanceof Array` ×1), M2(그 반대 ×1), T1(`[Symbol.toStringTag]: 'Array'`→`[Symbol('tag')]: 'Array'` ×1, `list[Symbol.toStringTag]`→`list[Symbol('tag')]` ×1), T2(`tag(null), tag(undefined)`→`tag(Object(null)), tag(Object(undefined))` ×1). 출력이 3단계 표와 같고 정답과 다름.
  - 퀴즈(선택지·answer), 결과 표, 비교표(행 수 = compare-table 출력 줄 수, 칸 = JSON 값), 표 마크업(region 2개, `<` 없음), 결과와 이유 모델 문장 대조.
  - 본문의 실행 근거(확인용 코드): strict 대입 TypeError, 클래스 static·객체 리터럴의 Symbol.hasInstance는 writable이고 대입하면 결과가 바뀜, `1 instanceof (() => {})` false와 `({}) instanceof (() => {})` TypeError, 서브클래스를 bind하면 부모 static 메서드가 this=bound로 불림, `Array.prototype instanceof Array` false·`Function.prototype instanceof Function` false, Function.prototype의 Symbol.hasInstance 메서드 name '[Symbol.hasInstance]', Date.prototype 태그 [object Object], GetMethod TypeError(값이 함수 아님)는 다루지 않음이므로 단언하지 않음.
  - 메타(order 302, summary 160자, title·summary·tags '객체' 없음, goals 4개 백틱 없음, simplifications 7개, prerequisites·related), 영어 인용 1문장, 독자용 본문 '테스트'·eval 없음, h3 9개, Callout 4개 제목, 맨 중괄호 없음, 매개변수 목록 없음, 2단계 금지 구절 없음.
- 순위·등록: 86→87, symbol 블록 '다음'을 type-checking으로, 새 블록(56 / 87, 이전 symbol, 다음 to-primitive), to-primitive 블록 '이전'을 type-checking·순위 57로, 56 이상 +1, '객체' 목록 재계산, helpers `TYPE_CHECKING_PATH`, a11y '개념 페이지: 타입 확인 방법', responsive 표 region 2개, build-output 프리렌더 블록(region 2개·퀴즈 정답 6개), content-guide 경로.
- 완료 조건: concept.test 통과, '/ 86'·total 86 잔존 grep 0, '객체' 목록이 계산값과 같음.

### 5. 연결
- 대상: 4절의 6개 페이지.
- 완료 조건: 각 문장이 4절 문구와 같음, related에 type-checking, reviewedAt 그대로, `grep -rn "체인만 보므로" app` 0건, 링크한 하위 주제를 새 페이지가 실제로 다룸(hasInstance·bind는 예제 1·2·4, [object Error]는 예제 6 둘째 줄, Array의 instanceof 기본 동작은 h3 1·5).

### 6. 전체 검증
- 완료 조건: 6절 정적 검증 모두 통과, 브라우저 시나리오 6개 확인.

## 9. 추가 개선 후보
- `this-binding` content.mdx:70의 "(BoundBook에 대해서도 true입니다)"에 새 페이지 링크(이유는 새 페이지의 bind 절).
- `relational-comparison` meta.ts:89의 "instanceof와 in도 … 다루지 않습니다"에서 instanceof 부분을 새 페이지(또는 prototype-chain)로 가리키기.
- `prototype-chain` content.mdx:405 오해 상자의 "체인에 있는지만 비교합니다"는 :124에서 "일반 함수 F에 대해"로 한정되어 있어 이번에는 두되, 새 페이지 링크를 더할 수 있다.
- 로드맵 6의 4번(window의 이름 접근)은 `live-html-collection`(360)의 예제 `duplicate-id.html`과 본문(`content.mdx:274-344`)이 `id="box"`를 선언 없이 읽기·window의 own 프로퍼티 여부·WindowProperties 태그를 이미 다룬다 — 4번 계획 전에 남은 범위를 다시 판정해야 한다(로드맵 문서의 "본문 grep 0건"은 global-object만 본 결과).

## 변경 이력
- 2026-11-30 (리뷰 지적, Opus 명세 리뷰 High 4·Medium 6·Low 5): H1 원시 값 false 단언에 bound 함수 예외(OrdinaryHasInstance가 bound 확인을 원시 값 확인보다 먼저 함, `2 instanceof Even.bind(null)` true) → 원시 값 문장·퀴즈 3 explanation을 "오른쪽이 bound 함수가 아니면"으로, bind 절에 한 문장. H2 대입 실패를 한 경우로 단정(defineProperty 기본 writable false인 `Some`도 대입 실패) → 문장 범위 수정. H3 섞인 모델(H1이 `one`을 그대로 둠, P1이 마지막 `1 instanceof (() => {})`를 그대로 둠, A2가 정의 실패를 조용한 실패로 둠) → 모델을 모든 해당 위치에 적용하고 오류로 멈추는 모델은 선택지의 그 줄 자리에 오류 이름(퀴즈 1·2 질문에 표기 규칙): H1 `false false true / false false / TypeError`, A2(`Object.defineProperty(Object.freeze(Some),`로 실패를 흉내) `false false / false false function / TypeError`, P1(3곳 치환) `true true true / TypeError TypeError / TypeError false TypeError`. H4 "TypeError는 세 곳" → "이 페이지의 예제가 보이는 TypeError는 세 경우". Medium·Low: enumerable은 확인용 코드로, 대입 실패 원인은 writable만, simplifications 2에 JSON.stringify, bind 복사 모델 문장, 퀴즈 5의 [[Prototype]], isArray 프록시 한정, 배열에 자기 constructor 없음은 확인용 코드, NOTE 의역의 "일 뿐" 삭제. 요구사항 범위 안의 High 수정이라 재승인 없음 — 영향 단계 2·3·4
- 2026-11-30 (사용자 외부 검토, 중간 1·낮음 4): OrdinaryHasInstance 첫 단계(호출 불가면 false)를 본문에 더하고 `Object.create(Function.prototype)` 반례를 확인용 코드로(4번 단계 "메서드가 없고" 조건의 이유, 호환 경로와 출력이 갈림), 구별 불가 서술을 "보통 함수에서는"으로 / GetMethod의 undefined·null은 메서드 없음, 그 밖의 함수 아닌 값만 TypeError(2단계 설명·괄호·simplifications 3) / constructor 대입은 자기 프로퍼티로 가림(Array.prototype.constructor 불변, Any와 대비) / "보통 함수"를 도입에서 정의하고 "일반 함수"를 통일 / 선택: 도입에 "타입 확인은 관용 표현, 가르는 것은 객체의 종류"(data-types 링크), new Even()의 NaN에 to-primitive 링크(simplifications 2, related += to-primitive·data-types), IsArray의 취소된 프록시 TypeError. 요구사항 범위 안 수정이라 재승인 없음 — 영향 단계 2·3·4
- 2026-11-30 (사용자 재검토, 낮음 1·표기 2): "보통 함수" 정의에 bound 함수 제외 문장 추가(bound 함수도 자기 Symbol.hasInstance 없이 상속하므로 정의에 들어맞음), 도입의 "배열 이그조틱 객체"를 "Array exotic object"로 통일, "비교하는 값은"을 "비교표의 여섯 값은"으로 — 영향 단계 2

## 구현 진행

- baseline (2026-11-30, `53d007c`): lint 오류 0 / format:check 통과 / typecheck 오류 0 / npm test 200 파일 7052개 통과
- [x] 1. 예제 7개와 meta — 예제 7개를 scratchpad/tc에서 cp(cmp 일치), compare-table은 meta.examples 7번째(structured-clone 관례), examples.test 통과, summary 158자·'객체' 없음. 메인 검토로 simplifications 5를 "builtinTag 조건은 풀어 쓰고 예제 값만 실행으로"로 고침
- [x] 2. 본문 동작 원리 — h3 9개 계획 문구, 금지 구절·매개변수 목록 0. 메인 검토로 고침: "모든 함수가 Function.prototype 상속" → "보통 함수는", 메서드 name 표기, 화살표 TypeError 문장에 bind 예외 괄호, this-binding 연결 문장을 "BoundBook에 대한 instanceof"로(둘째 줄 new Bound()의 이유 따로), isArray "배열로 만들어진 값" → "Array exotic object", 예제 5 값 위치, toString 조건 순서를 명세 순서(Array→Arguments→Function→…)로, NOTE 의역을 범위대로("일부 내장 객체 검사 호환, 그 밖은 믿을 만한 수단 아님"), 비교표 aria-label을 e2e와 같은 "확인 방법 비교표(…)"로
- [x] 3. 예제·퀴즈·결과와 이유·흔한 오해 — 퀴즈 answer [1,0,2,1,0,2], 결과 표 6행·비교표 6×6, Callout 4개. 메인 검토로 예제 5 M2 모델 문장과 퀴즈 explanation에서 정답과 같은 둘째 줄을 뺌(첫 줄만)
- [x] 4. concept.test·순서·등록 — concept.test 72개 통과(하위 에이전트가 느슨하게 바꾼 "정답과 다른 줄 하나 이상"을 메인이 "모든 값이 정답과 다름"으로 되돌림), 86→87, '객체' 22개·순위 [4,13,23,24,25,26,28,29,31,33,35,36,38,42,57,58,59,61,62,73,81,84](계산), '/ 86' 잔존 0
- [x] 5. 연결 — 6개 페이지 문장이 4절 문구와 같음(메인 diff 확인, typeof-operator "결과와 다루지 않고" 오타를 메인이 "결과는"으로 고침), related += type-checking, reviewedAt 그대로, "체인만 보므로" 0건
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 201 파일 7150개, test:build 684개, navigation e2e 16개, 관련 -g e2e 50개 통과. 브라우저(dev 재시작): 56 / 87·이전 symbol·다음 to-primitive, 비교표 6×6·결과 표 6행, 퀴즈 정답·오답 피드백, 375px scrollWidth 375/375, 콘솔 오류 0, array-subclass·error-objects 새 문장·링크 렌더
- 리뷰 1차(Opus 명세): High 4 · Medium 6 · Low 5 → High 4개와 Medium 1·2·3·4, Low 1~5 수정(변경 이력 2026-11-30). 섞인 모델 3개(H1·A2·P1)를 일관된 모델로 바꾸고 오류로 멈추는 모델은 선택지 그 줄 자리에 오류 이름, concept.test 77개(모델 실행이 던지면 이름을 마지막 줄로, 결과 설명 문장에 "대신 `TypeError`로 멈춥니다" 단언, 확인용 코드 4개 추가, 정의 문장 위치 단언). 재검증: lint·format:check·typecheck, npm test 201 파일 7155개, test:build 684개, navigation 16개, 관련 e2e 50개 통과
  - 남긴 것(사용자 판단): `app/concepts/prototype-chain/content.mdx:405-406` 오해 상자의 "F.prototype이 왼쪽 값의 체인에 있는지만 비교합니다"가 새 페이지 오해 상자 1 제목과 거의 같은 문장(그 페이지 :124가 "일반 함수 F에 대해"로 한정) / `app/concepts/this-binding/content.mdx:70` "(BoundBook에 대해서도 true입니다)"가 new 때문으로 읽힘(새 페이지 bind 절이 이유를 설명) — 둘 다 계획 범위 밖
  - 남긴 Low: `app/concepts/type-checking/concept.test.ts`의 `Function.prototype instanceof Function` 탐침은 본문에 없는 주장(해 없음)
- 리뷰 2차(사용자 외부 검토): 중간 1·낮음 4 모두 반영(변경 이력 두 번째 항목), concept.test 82개. 재검증: lint·format:check·typecheck, npm test 201 파일 7160개, test:build 684개, navigation 16개, 관련 e2e 50개 통과, 브라우저에서 바뀐 문장·새 링크(data-types·to-primitive) 렌더와 콘솔 오류 0 확인
- 리뷰 3차(사용자 재검토): 낮음 1·표기 2 반영(변경 이력 세 번째 항목). 재검증: lint·format:check·typecheck, npm test 201 파일 7160개, test:build 684개 통과(본문 문장만 바뀌어 e2e는 2차 결과 유지)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. ecmascript 예제 7개(퀴즈 예제 6개 + 비교표 예제), 퀴즈 6개, 결과 표 6행, 확인 방법 비교표 6×6, 흔한 오해 4개, 시뮬레이터 없음, order 302(56번째/87), 연결 6개 페이지(prototype-chain·symbol·typeof-operator·error-handling·error-objects·array-subclass). reviewedAt은 사용자 결정으로 2026-11-30.
- 계획과 달라진 점(모두 변경 이력에 기록, 요구사항·범위 변화 없음):
  - Opus 리뷰로 퀴즈 오답 3개(H1·A2·P1)를 일관된 모델로 바꿨다. 오류로 멈추는 모델은 선택지의 그 줄 자리에 오류 이름을 적고 퀴즈 질문에 표기 규칙을 밝혔다. bound 함수+원시 값 예외, defineProperty 기본 writable false, "이 예제가 보이는 TypeError 세 경우"로 범위를 좁혔다.
  - 외부 검토로 OrdinaryHasInstance의 첫 단계(호출 불가면 false)와 `Object.create(Function.prototype)` 반례, GetMethod의 undefined·null, constructor 대입의 가림, "보통 함수" 정의(bound 함수 제외), 타입 확인이 관용 표현이라는 문장, to-primitive·data-types 링크, 취소된 프록시를 더했다.

### 코드 리뷰
- 리뷰 4회(계획 단계 Architect·Critic, Opus 명세, 사용자 외부 검토, 재검토)의 지적을 모두 고쳤다. High는 계획 단계 6건(중복 합산), 구현 뒤 4건이다.
- 남긴 항목(범위 밖, 사용자 판단): prototype-chain content.mdx:405-406 오해 상자의 "체인에 있는지만 비교합니다", this-binding content.mdx:70의 "(BoundBook에 대해서도 true입니다)". Low: concept.test의 `Function.prototype instanceof Function` 탐침은 본문에 없는 주장.

### 후속 작업
- [ ] prototype-chain 405-406 오해 상자를 "일반(보통) 함수에서"로 한정하고 type-checking 링크(사용자 판단)
- [ ] this-binding 70의 BoundBook instanceof 이유를 type-checking bind 절로 연결(사용자 판단)
- [ ] relational-comparison meta.ts:89의 instanceof 부분 연결(계획 9절)
- [ ] 로드맵 6의 4번(window의 이름 접근)은 live-html-collection과 겹침 — 계획 전에 남은 범위 재판정

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 오류로 멈추는 틀린 모델은 선택지의 출력되지 않은 줄 자리에 오류 이름(TypeError)을 적었다 — 택하지 않은 대안: 모델을 일부 위치에만 적용해 끝까지 출력되게 하기. 이유: 그렇게 하면 "체인만 본다" 모델이 `one`의 메서드는 쓰는 섞인 모델이 되어 독자가 일관되지 않은 규칙을 배운다(Opus 리뷰 H3).
- [Claude 판단] 예제 2의 대입 실패는 sloppy mode 결과로 보이고 strict의 TypeError는 본문 한 문장과 확인용 코드로 밝혔다 — 대안: strict 예제로 try 안에서 TypeError. 이유: "조용히 무시되어 바뀐 줄 모른다"는 오해 지점을 보이려면 sloppy 결과가 필요하다.
- [Claude 판단] 비교표 예제는 structured-clone의 for...of·스프레드 대신 인덱스 for 문과 배열 리터럴로 썼다 — 이유: for...of(310)와 스프레드(320)가 이 페이지(302)보다 뒤 개념이라 장 순서 규칙 위반(Architect·Critic 지적).
- [Claude 판단] 보통 함수가 상속한 메서드를 거치는 경로와 4·5단계 호환 경로가 출력으로 구별되지 않는다는 것은 "명세의 설명"으로 밝히고, 갈리는 경우(`Object.create(Function.prototype)`)만 확인용 코드로 보였다.
- [Claude 판단] array-subclass의 "instanceof는 프로토타입 체인만 보므로"를 "Array에 대한 instanceof는 기본 동작대로"로 좁히는 문구를 정했다(고칠지는 사용자 결정, 문구는 Claude 제안을 그대로 승인).
- 범위 선택: 원안 제목이 array-subclass와 겹쳐 제목을 hasInstance 쪽으로 바꿨고, 추가 4개를 모두 넣고 표 + 퀴즈로 했다(사용자 선택).

#### 배경지식
- InstanceofOperator: 오른쪽이 객체가 아니면 TypeError → GetMethod(오른쪽, Symbol.hasInstance)(undefined·null이면 없음) → 있으면 호출 결과에 ToBoolean → 없고 호출 불가면 TypeError → OrdinaryHasInstance.
- 보통 함수는 Function.prototype[Symbol.hasInstance](쓰기·설정·열거 불가)를 상속해 3단계로 가고, 그 메서드가 OrdinaryHasInstance를 부른다.
- OrdinaryHasInstance: 호출 불가면 false → bound 함수면 [[BoundTargetFunction]]으로 InstanceofOperator 다시 → 왼쪽이 원시 값이면 false → prototype이 객체가 아니면 TypeError → 왼쪽 체인 탐색.
- 상속한 쓰기 불가 데이터 프로퍼티에 대입하면 OrdinarySet이 실패(sloppy 무시, strict TypeError)하고, defineProperty·class static은 정의라 막히지 않는다. 쓰기 가능하면 대입이 자기 프로퍼티를 만들어 가린다(constructor).
- IsArray는 Array exotic object인지(프록시는 대상, 취소되면 TypeError)를 보고, Object.prototype.toString은 IsArray·[[ParameterMap]]·[[Call]]·내부 슬롯 순으로 builtinTag를 정한 뒤 Symbol.toStringTag 문자열로 덮는다.

#### 확인 질문
1. `2 instanceof Even`이 true인데 `new Even() instanceof Even`이 false인 이유는? 보통 함수에서는 왜 체인 비교 결과가 나오나?
   <details><summary>답</summary>instanceof는 오른쪽 값의 Symbol.hasInstance 메서드를 찾아 불러 결과를 ToBoolean한다. Even의 static 메서드는 value % 2 === 0이라 2는 true, 인스턴스는 NaN이라 false. 보통 함수는 Function.prototype의 메서드를 상속하고 그 메서드가 OrdinaryHasInstance로 체인을 비교한다(content.mdx instanceof 절, 예제 1).</details>
2. `function Any(){}`에 `Any[Symbol.hasInstance] = () => true`를 대입해도 결과가 그대로인 이유는? 클래스 static으로 만든 메서드에는 왜 대입이 되나?
   <details><summary>답</summary>Any는 Function.prototype의 쓰기 불가 프로퍼티를 상속만 해서 OrdinarySet이 실패한다(sloppy는 조용히, strict는 TypeError). class static은 writable·configurable true인 자기 프로퍼티를 정의하므로 대입이 된다. 단 defineProperty를 기본 속성으로 쓰면 writable false라 대입이 안 된다(content.mdx 대입 절, 예제 2, 확인용 코드).</details>
3. `({}) instanceof (() => {})`는 TypeError인데 `1 instanceof (() => {})`는 false인 이유는?
   <details><summary>답</summary>prototype을 읽는 단계는 OrdinaryHasInstance에서 왼쪽이 원시 값이면 false로 끝난 다음에 온다. 왼쪽이 객체일 때만 prototype(undefined)을 읽어 TypeError다. 그래서 "오른쪽 값부터 모두 검사한다"는 모델이 배제된다(예제 3 셋째 줄).</details>
4. `Book.prototype = {}` 뒤 `b instanceof Bound`가 false가 되는 것은 어떤 모델을 배제하나? `2 instanceof Even.bind(null)`은 왜 true인가?
   <details><summary>답</summary>bind 시점에 prototype을 복사한다는 모델(그랬다면 true로 남음). 기본 메서드는 bound 함수의 [[BoundTargetFunction]]으로 InstanceofOperator를 다시 부르고 이 확인은 원시 값 확인보다 먼저라, Even의 static 메서드가 2를 받아 true(예제 4, 확인용 코드).</details>
5. `{ [Symbol.toStringTag]: 'Array' }`와 `Array.prototype`에서 instanceof Array, Array.isArray, toString 태그가 각각 어떻게 나오나?
   <details><summary>답</summary>앞은 false·false·[object Array](태그를 덮음), 뒤는 false·true·[object Array](Array exotic object인데 [[Prototype]]이 Object.prototype). 확인 방법마다 보는 것이 체인·exotic 여부·슬롯과 태그 프로퍼티로 다르다(비교표, 예제 5·6).</details>

