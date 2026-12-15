# 추가 게시글 로드맵 12 (미뤄 둔 주제 5개)

- 상태: 승인
- 작성일: 2026-12-11
- 기준: `main` @ `acf0244`

## 배경

- 추가 게시글 로드맵 11은 2026-12-11 완료했습니다. 완료한 개념은 다음 다섯 개입니다.
  - 비트 연산자 `01915a0`
  - parseInt의 기수 `ccd5b46`
  - 게으른 수량자 `1f11fe3`
  - Reflect.construct와 함수 프록시 `7352e30`
  - AbortController `acf0244`
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-11). 추천 방법은 다음과 같습니다.
  - 기존 113개 페이지의 `meta.simplifications`에서 "다루지 않습니다", "별도 개념", "범위 밖"이라고 밝히고 다른 개념을 가리키지 않는 문장 341개를 모아 주제별로 묶었습니다.
  - 이전 로드맵(5~11)의 보류·제외 목록에 있는 주제는 다시 넣지 않았습니다. 예외로 로드맵 11의 예비 후보였던 제너레이터 finally, 정규식 전방·후방 탐색, class extends null은 다시 넣었습니다.
  - 후보마다 `app/concepts` 전체의 본문(`content.mdx`)과 예제를 다른 표현까지 검색했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 Node vm(`tests/helpers/run-example.ts`와 같은 방식)에서 실행해 확인했고, 첫 줄에 `'use strict';`를 붙여도 결과가 같았습니다. 아래 "실행으로 확인한 결과"는 이 실행의 값입니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | class extends null | `class-inheritance`의 절 "extends 대상"과 예제 10이 `extends null`이면 `prototype`의 `[[Prototype]]`이 null이라는 것만 보이고, 인스턴스를 만들 때의 동작(TypeError)을 미뤘다. `set-prototype-of`도 "클래스의 extends null"을 미뤘다 | `new N()`과 명시적 `super()`가 TypeError인 이유(파생 생성자의 부모 생성자가 `Function.prototype`이라 생성자가 아님), 클래스 자신의 프로토타입은 `Function.prototype`, 생성자에서 객체를 return하면 만들 수 있지만 `Object.prototype`의 메서드가 없음 |
| 2 | super 프로퍼티 대입 | `class-accessors`의 절 "super로 부모의 접근자 부르기"와 예제 3이 부모에 setter가 있는 `super.v = x`만 다루고 "부모 쪽에서 setter가 있는 접근자를 찾지 못할 때"를 미뤘다. `class-inheritance`도 같은 대입을, `object-literal-proto`는 객체 리터럴 메서드의 `super`를 미뤘다. `arrow-functions` 예제 5는 객체 리터럴 메서드에서 `super.x`를 읽는 것만 다룬다 | 부모 프로토타입에 데이터 프로퍼티가 있거나 프로퍼티가 없을 때 `super.x = v`가 `this`에 자기 프로퍼티를 만드는 것(receiver가 `this`), 그 뒤 `super.x`로 읽으면 부모 값, 부모의 쓰기 불가 프로퍼티면 TypeError(클래스 코드는 strict), 객체 리터럴 메서드의 `super` 대입 |
| 3 | 배열의 문자열 변환(join) | `to-primitive`가 "Array.prototype.toString은 join을 부르며 join의 세부(null·undefined 요소, 중첩 배열)는 다루지 않습니다"라고 미뤘다. 다른 페이지는 `join`을 출력 도구로만 쓴다 | `null`·`undefined` 요소와 구멍이 빈 문자열, 중첩 배열이 요소의 toString으로 펼쳐짐, 구분자 `undefined`는 쉼표·`null`은 `'null'`, Symbol 요소는 TypeError, `-0`은 `'0'`, `[] + ''`·`[null] + ''`가 빈 문자열 |
| 4 | 정규식 전방·후방 탐색 | `match-all`이 예제 5에서 `(?=[0-9])`를 "바로 뒤에 숫자가 오는 위치에서 빈 문자열에 매치하는 패턴"이라고 한 줄로만 쓴다. `regexp-capture-groups`의 절 "이 페이지가 다루지 않는 것"과 `lazy-quantifiers`가 전방·후방 탐색을 미뤘다 | 폭이 0인 매치, 부정 탐색 안의 그룹은 undefined, 전방 탐색 안으로는 되돌아가지 않음(다른 선택지를 시도하지 않음), 후방 탐색이 오른쪽에서 왼쪽으로 매치해 탐욕적 그룹이 나눠 가지는 글자가 달라지는 것 |
| 5 | 제너레이터 finally의 yield·return | `generator`가 "finally 블록 안에서 다시 yield하거나 return하는 경우는 다루지 않습니다"라고 미뤘다. 기존 페이지는 `return()`·`break`로 나갈 때 finally가 실행되는 것까지만 다룬다 | finally에서 `yield`하면 `return('x')`가 `done: false`로 그 값을 내보내고 다음 `next()`에서야 `{ value: 'x', done: true }`, finally의 `return`이 `return()`의 값을 덮어씀, finally에서 throw하면 `return()`이 그 예외를 던지고 제너레이터가 끝남, for…of의 break로 닫을 때 finally가 내보낸 값은 버려짐 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `class-inheritance`(extends null로 인스턴스를 만들 때. 같은 문장의 `prototype` 체인 설명은 남김), `set-prototype-of`(클래스의 extends null. 모듈 네임스페이스 객체는 남김)
- 2번: `class-accessors`(setter를 찾지 못할 때의 `super` 대입), `class-inheritance`(`super.x = 1` 같은 프로퍼티 대입. 같은 문장의 화살표 함수 안 `super` 등은 남김), `object-literal-proto`(객체 리터럴 메서드의 `super`. 다른 레거시 메서드는 남김)
- 3번: `to-primitive`(join의 세부)
- 4번: `regexp-capture-groups`·`lazy-quantifiers`(전방·후방 탐색. 같은 문장의 패턴 수정자, u·v 플래그 등은 남김), `match-all`(예제 5의 `(?=[0-9])` 설명에 링크를 더할지)
- 5번: `generator`(finally 안의 yield·return)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | class extends null: `class N extends null {}`은 왜 `new N()`이 TypeError일까 | 25장 클래스(책이 `extends null`을 다루는지는 계획 때 확인) | `new N()`은 TypeError, `super()`를 명시한 생성자도 TypeError. `Object.getPrototypeOf(N) === Function.prototype`은 true, `Object.getPrototypeOf(N.prototype)`은 null. 생성자에서 `Object.create(M.prototype)`을 return하면 `m instanceof M`이 true이고 `typeof m.toString`은 `undefined` (Node vm, strict 접두에도 같음) | ecmascript | 242 (`class-inheritance` 240과 `class-accessors` 245 사이) | 표 + 퀴즈 |완료 |
| 2 | super 프로퍼티 대입: `super.x = 2`는 왜 부모가 아니라 `this`에 x를 만들까 | 25장 클래스, 19장 프로토타입 | 부모 프로토타입에 `x = 1`이 있을 때 `super.x = 2` 뒤 `Object.hasOwn(b, 'x')`는 true, `b.x`는 2, `A.prototype.x`는 1, 메서드 안의 `super.x`는 1. 부모의 쓰기 불가 프로퍼티면 TypeError. 객체 리터럴 메서드의 `super.z = 5`도 자기 프로퍼티(`true 5 1`). 부모에 setter가 있으면 setter를 `this`로 불러 `f._w`가 30이고 자기 `w`는 생기지 않음 (Node vm, strict 접두에도 같음) | ecmascript | 246 (`class-accessors` 245와 `static-private-inheritance` 247 사이) | 표 + 퀴즈 | 완료 |
| 3 | 배열의 문자열 변환: `[null, undefined, 1].join()`은 왜 `',,1'`일까 | 27장 배열(join), 9장 타입 변환 | `[null, undefined, 1].join()`은 `,,1`, `[1, [2, [3]]].join()`은 `1,2,3`, `[, 1].join('-')`은 `-1`, `String([null])`과 `[[]] + ''`는 빈 문자열, `[{}].join()`은 `[object Object]`, `join(undefined)`는 `1,2`, `join(null)`은 `1null2`, `Array(3).join('a')`는 `aa`, `[Symbol()].join()`은 TypeError, `[1, 2] + [3]`은 `1,23`, `[0, -0].join()`은 `0,0`. 순환 배열 `String(a)`는 V8에서 `1,`이지만 명세가 순환 처리를 정하지 않으므로 페이지에서 쓰지 않는다 (Node vm, strict 접두에도 같음) | ecmascript | 271 (`array-method-pitfalls` 270과 `array-higher-order-functions` 272 사이) | 표 + 퀴즈 | 완료 |
| 4 | 정규식 전방·후방 탐색: `(?<=(\d+)(\d+))$`는 왜 `'1053'`에서 그룹이 `'1'`과 `'053'`일까 | 31장 정규 표현식(책이 전방·후방 탐색을 다루는지는 계획 때 확인) | `'1053'.match(/(?<=(\d+)(\d+))$/)`는 `["","1","053"]`인데 `/(\d+)(\d+)$/`는 `["1053","105","3"]`. `'price 100'.replace(/(?=\d)/, '$')`는 `price $100`. `/(?!(a))b/.exec('b')`는 `["b",undefined]`. `/(?=(a+))a*b\1/.exec('baaabac')`는 `["aba","a"]`이고 `/(?=(a+))/.exec('baaabac')`는 `["","aaa"]`. `'xbc'.match(/(?<=a)b/)`와 `'ab'.match(/(?<!a)b/)`는 null. `/(?<=\1(a))b/.exec('aab')`는 `["b","a"]` (Node vm, strict 접두에도 같음) | ecmascript | 296 (`string-replace-split` 295와 `symbol` 300 사이) | 표 + 퀴즈 | 완료 |
| 5 | 제너레이터의 finally: finally에서 yield하면 `return()`은 왜 바로 끝나지 않을까 | 46장 제너레이터 | `try { yield 1 } finally { yield 'f' }`에서 `next()` 뒤 `return('x')`는 `{"value":"f","done":false}`, 다음 `next()`는 `{"value":"x","done":true}`, 그다음 `{"done":true}`. finally의 `return 'override'`는 `return('x')`를 `{"value":"override","done":true}`로 바꿈. for…of에서 break하면 출력은 `[1]`(finally가 내보낸 값은 버려짐). finally에서 throw하면 `return('x')`가 그 예외를 던지고 다음 `next()`는 `{"done":true}` (Node vm, strict 접두에도 같음) | ecmascript | 452 (`generator` 450과 `yield-star` 455 사이) | 표 + 퀴즈 또는 시뮬레이터 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 ClassDefinitionEvaluation(ClassHeritage가 null이면 protoParent는 null, constructorParent는 %Function.prototype%, 생성자 종류는 derived)과 기본 생성자·SuperCall(GetSuperConstructor가 `Function.prototype`을 돌려주고 IsConstructor가 false라 TypeError)로 설명한다.
  - 한 페이지로 작으므로 `Object.create(null)`과의 차이나 `Object.setPrototypeOf(N.prototype, null)` 같은 다른 방법을 넣을지 정한다(set-prototype-of와 겹치지 않게).
  - `class-inheritance` 예제 10과 겹치지 않게 프로토타입 체인은 링크로 둔다.
- 2번
  - 명세의 SuperProperty 대입(MakeSuperPropertyReference의 thisValue가 this, PutValue가 base 객체인 HomeObject의 [[Prototype]]에서 [[Set]]을 receiver this로 부름)과 OrdinarySet(데이터 프로퍼티면 receiver에 CreateDataProperty, 쓰기 불가면 false)로 설명한다.
  - `class-accessors` 예제 3(setter가 있는 경우)과 `arrow-functions` 예제 5(객체 리터럴의 super 읽기)를 링크하고 다시 설명하지 않는다.
  - 부모 쪽 프로퍼티가 접근자인데 setter가 없는 경우, receiver에 이미 쓰기 불가 프로퍼티가 있는 경우를 넣을지 정한다.
- 3번
  - 명세의 Array.prototype.join(요소가 undefined나 null이면 빈 문자열, 아니면 ToString, 구분자가 undefined면 ","), Array.prototype.toString(join을 부름), ToString의 Symbol TypeError로 설명한다.
  - 순환 배열은 명세가 순환 검사를 정하지 않으므로(V8은 빈 문자열로 처리) 쓰지 않거나 simplifications로만 밝힌다.
  - `to-primitive`·`type-coercion`과 겹치지 않게 객체의 원시 값 변환은 링크로 두고, `+` 연산자로 배열을 더하는 경우를 얼마나 다룰지 정한다.
- 4번
  - 명세의 Assertion 문법과 CompileAssertion(전방 탐색은 direction forward, 후방 탐색은 backward로 안쪽 패턴을 컴파일), 안쪽 매처가 성공하면 그 결과의 캡처만 쓰고 다른 선택지로 되돌아가지 않는 것(continuation을 안쪽에 넘기지 않음), 부정 탐색이 캡처를 남기지 않는 것으로 설명한다.
  - 후방 탐색의 "오른쪽에서 왼쪽" 매치는 명세 NOTE(비규범)와 규범 단계(direction backward)를 함께 쓴다(NOTE 인용 교훈).
  - `lazy-quantifiers`의 시도 순서 설명과 연결하고, `match-all` 예제 5의 한 줄 설명에 링크를 더할지 정한다.
  - u·v 플래그, 패턴 수정자는 다루지 않는다. 후방 탐색 안의 역참조 방향(`\1`이 그룹보다 왼쪽에 와야 하는 것)을 넣을지 정한다.
- 5번
  - 명세의 GeneratorResumeAbrupt(return completion을 멈춘 yield 자리에 넣음), try 문의 finally가 return completion을 덮어쓰는 규칙(finally의 결과가 abrupt면 그것이 결과), 이터레이터 닫기(IteratorClose가 return의 결과 객체만 확인)로 설명한다.
  - `generator`의 `return()`·`break` 설명과 `error-handling`의 "finally의 return이 앞선 return을 덮어쓴다"를 링크하고 다시 설명하지 않는다.
  - 시뮬레이터를 둘지 정한다(멈춘 지점과 대기 중인 return completion을 단계로 보여 줄 수 있음).

## 결정 (2026-12-11, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 class extends null → 2 super 프로퍼티 대입 → 3 배열의 문자열 변환 → 4 정규식 전방·후방 탐색 → 5 제너레이터의 finally.
- order는 초안대로다(242, 246, 271, 296, 452). 각 개념의 세부 범위는 "계획 때 확인할 것"을 따라 계획 때 정한다.

## 보류·제외

- with 문: `event-handler-scope`가 객체 환경 레코드와 `Symbol.unscopables`를 다뤄 남은 범위가 with 문 자체의 대입·선언 규칙이다. 예제 전체가 sloppy 전제라 예비 후보(로드맵 9부터).
- `Symbol.toStringTag`로 태그를 정한 내장 객체(Map·Promise 등)와 태그를 지운 뒤: `type-checking`·`dom-exception`이 미뤘지만 한 페이지로 작다. 예비 후보.
- 정규식의 빈 반복 규칙, 갈래와 수량자가 섞인 시도 순서, d 플래그의 indices: `lazy-quantifiers`·`regexp-capture-groups`가 미뤘지만 틈새라 보류.
- 배열 length의 writable이 false이거나 설정 불가 요소 때문에 length 줄이기가 멈추는 경우: `array-index-length`가 미뤘지만 틈새라 보류.
- `new Function`이 만든 함수의 스코프: `function-definitions`가 다룬다. 제외.
- JSON.stringify의 짝 없는 서로게이트 이스케이프: `string-utf16`이 다룬다. 남은 이스케이프 규칙은 작아 제외.
- `closest`·`matches`: `event-propagation-delegation`이 위임 예제에서 다룬다. 제외.
- form.reset과 reset 이벤트: `html-attribute-dom-property`의 절 "form.reset()은 어트리뷰트로 되돌린다"가 다룬다. 제외.
- 모듈 스크립트의 defer 동작: `es-modules`가 다룬다. 제외.
- `#x in obj`: `static-private-inheritance`가 다룬다. 제외.
- 빈 매치에서 한 칸 넘기는 규칙: `regexp-lastindex`·`match-all`이 다룬다. 제외.
- async 제너레이터 안의 yield*, 블록 안 함수 선언, 리스너 옵션 once·passive, WeakRef, 새 판 기능(이터레이터 헬퍼·Set 메서드·Map.groupBy·Promise.withResolvers·toSorted 등), 논리 대입, eval, delete의 실패, SameValueZero, Intl, Shadow DOM, Trusted Types, 렌더링 세부, 숫자 비트 배치·DataView, `Function.prototype.toString`, 꼬리 호출: 이전 로드맵과 같은 이유로 보류·제외.

## 진행 기록

- 2026-12-11: 로드맵 11 완료 뒤 사용자 요청으로 후보를 추천했다. 다음 순서로 진행했다.
  - simplifications의 "다루지 않음" 문장 341개를 주제별로 묶었다.
  - 이전 로드맵의 보류·제외 주제를 뺐다(로드맵 11의 예비 후보 3개는 다시 넣음).
  - 겹침을 본문 단위로 확인했다(`new Function`, JSON 이스케이프, closest, form.reset, 모듈 스크립트, `#x in`, 빈 매치를 제외).
  - 핵심 동작은 Node vm으로 실행해 확인했다.
  - 사용자가 추천 5개로 초안을 요청했다.
- 2026-12-11: 사용자가 초안의 목록과 order를 그대로 확정했다. 다음은 1번 class extends null(사용자 확인 후 계획).
- 2026-12-11: 1번 `class-extends-null` 완료(계획 `.claude/plans/class-extends-null.md`, reviewedAt 2026-12-11). 제목은 초안 그대로 order 242. 예제 4개와 오답 모델 11개, 결과 표·비교 표로 extends 절이 있으면 null이어도 파생 클래스이고, 기본 생성자와 super()가 클래스 자신의 [[Prototype]](Function.prototype)을 부모 생성자로 꺼내다 TypeError가 난다는 것을 보였다. 계획 검토로 prototype 프로퍼티가 null인 생성자 함수를 상속하면 성공하는 반례(예제 4), V8 메시지의 null, extends 값 모델 배제(setPrototypeOf 확인용 코드)를 더했다. 사용자 검토로 용어(클래스 자신의 [[Prototype]] / prototype 프로퍼티 / N.prototype의 프로토타입)를 통일하고, Node 24가 super 인수 평가 중 바뀐 [[Prototype]]을 쓰는 차이, 하위 클래스에서 깨지는 Object.create(M.prototype), 모델 4B 범위, 정의 시점 prototype 검사를 더했다. class-inheritance 56행·meta, set-prototype-of 147행·meta를 링크로 좁혔다. 다음은 2번 super 프로퍼티 대입(사용자 확인 후 계획).
- 2026-12-14: 2번 `super-property-assignment` 완료(계획 `.claude/plans/super-property-assignment.md`, reviewedAt 2026-12-14). 제목은 초안 그대로 order 246. 예제 4개와 오답 모델 9개, 결과 표·비교 표로 super.x = v가 [[HomeObject]]의 [[Prototype]]에서 찾기 시작하고 값은 this가 받는 [[Set]]이라는 것을 보였다. 객체 리터럴은 장 순서 때문에 Object.prototype을 부모 쪽으로 쓰는 확인용 코드 두 개로만 보였다(로드맵의 `true 5 1` 형태는 쓰지 않음). 계획 검토로 "this에 자기 x가 없을 때" 조건, 예제 2가 "this.x = v와 같다" 오해를 배제하지 못함, Node 24가 오른쪽 값 평가 중 바뀐 [[Prototype]]을 쓰는 차이를 반영했다. 리뷰로 축 4의 원인 오귀속과 비교 표 strict 조건 누락을, 사용자 검토로 3~5행이 자기 x와 무관함·화살표 함수 안 super·복합 대입 참조 한 번·preventExtensions 예를 고쳤다. class-accessors 23행·meta, class-inheritance meta, object-literal-proto 187행·meta를 링크로 좁혔다. 다음은 3번 배열의 문자열 변환(사용자 확인 후 계획).
- 2026-12-14: 3번 `array-join` 완료(계획 `.claude/plans/array-join.md`, reviewedAt 2026-12-14). 제목은 초안 그대로 order 271. 예제 5개와 오답 모델 11개, 결과 표·비교 표로 join이 null·undefined 요소와 프로토타입 체인에 그 인덱스가 없는 구멍을 빈 문자열로 쓰고 구분자는 요소와 상관없이 length − 1개 붙이며, 요소가 배열이면 그 배열의 toString(쉼표) 결과가 되고, 기본값 쉼표는 구분자가 undefined일 때만이며, 배열의 toString이 join을 부른다는 것을 보였다. 계획 검토로 예제 5를 join 바꾸기와 toString 바꾸기로 나눠 "String()이 join을 직접 부른다" 모델을 배제하고, `+ ''`는 valueOf 경로라 예제에서 뺐으며, 예제 1에 0·false를 넣어 거짓 같은 값 모델을 배제했다. 리뷰로 구분자 개수 표현과 "요소 변환" 일반화를, 사용자 검토로 "배열 요소"의 두 뜻, 순환 배열의 Node 24 결과, 내장 %Object.prototype.toString%, Symbol.toPrimitive, ToString과 toString 구분을 고쳤다. `+`로 배열 더하기와 심벌 요소는 객체를 원시 값으로·심벌 개념으로 넘겼다. to-primitive 단순화 문장을 링크로 좁혔다. 다음은 4번 정규식 전방·후방 탐색(사용자 확인 후 계획).
- 2026-12-14: 4번 `regexp-lookaround` 완료(계획 `.claude/plans/regexp-lookaround.md`, reviewedAt 2026-12-14). 제목은 초안 그대로 order 296, 분류는 regexp-flags·regexp-capture-groups와 같은 objects. 예제 5개와 오답 모델 11개, 결과 표·비교 표로 탐색이 위치만 확인하고 탐색을 시작한 위치로 돌아가 글자를 남기지 않으며, 부정 탐색 안의 그룹은 번호를 받지만 값은 undefined이고, 탐색은 안쪽의 첫 번째 방법만 써서 바깥이 실패해도 안으로 되돌아가지 않으며(안의 그룹은 바깥에서 역참조 가능), 후방 탐색 안은 이어진 부분을 오른쪽부터 매치하고 글자를 왼쪽으로 읽는다는 것을 보였다. 로드맵의 `'$'` 바꾸기는 바꾸기 문자열의 특별한 뜻 때문에 `'#'`로, NOTE 예제 대신 새 예제를 썼다. 계획 검토로 예제 2 입력·예제 3의 '12x12' 줄·CharacterSetMatcher와 BackreferenceMatcher 근거·"오른쪽부터"의 범위를, 리뷰로 부정 후방 탐색과 문자열 처음(`/(?<!a?)b/`), 흔한 오해 3 제목, 탐색 왼쪽 선택지에서의 재시도, 후방 탐색 대조 예를, 사용자 검토로 CharacterSetMatcher가 위치를 옮긴다는 것·모델 2A·예제 3 실패 원인을 고쳤다. regexp-capture-groups 195행·meta, lazy-quantifiers meta, match-all 58행·meta를 링크로 좁혔다. 다음은 5번 제너레이터의 finally(사용자 확인 후 계획).
- 2026-12-15: 5번 `generator-finally` 완료(계획 `.claude/plans/generator-finally.md`, reviewedAt 2026-12-15). 제목은 초안 그대로 order 452, 시뮬레이터 없이 표 + 퀴즈. 예제 8개(퀴즈는 1~5)와 오답 모델 13개, 결과 표·비교 표로 return()이 멈춘 yield 자리에서 return 완료로 재개되어 finally가 실행되고, finally에서 yield에 이르면 그 값이 done: false로 return()의 결과가 되며, 제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없을 때 인수는 finally가 정상으로 끝나야 나오고 finally의 return·throw가 인수를 대신한다는 것을 보였다. break가 부른 return()이 finally의 yield에서 멈추면 IteratorClose가 값을 버리고 제너레이터는 멈춘 채 남으며, finally가 던진 예외는 for...of 문 전체에서 나온다. 계획 검토로 예외가 break 자리가 아니라 for...of 문에서 나간다는 것과 바깥 try·break·continue 조건을, 리뷰로 "바깥 try"를 본문 안의 감싼 try 문으로 좁히고 "달라질 수 있다"·예제 2 제목을, 사용자 외부 검토로 목표·요약 전제, 디스트럭처링 닫기 조건, 비교 표 열, 인라인 코드 3개의 예제 6~8 승격, 실행 중 자기 return()의 TypeError, 예제 6의 return 덮어쓰기 관찰을 반영했다. generator 76·104행·meta를 링크로 좁혔다. 로드맵 12 전체 완료, 다음 범위는 사용자 확인.
