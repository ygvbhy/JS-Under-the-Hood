# 추가 게시글 로드맵 9 (미뤄 둔 주제 5개)

- 상태: 승인
- 작성일: 2026-12-04
- 기준: `main` @ `6f0ca8c`

## 배경

- 추가 게시글 로드맵 8은 2026-12-04 완료했습니다. 완료한 개념은 숫자와 문자열의 변환 규칙 `d37c71c`, 문자열 메서드의 심벌 위임 `090ea76`, document.all `8d5295c`, form 컨트롤의 이름 접근 `b5a975f`, DOMException `6f0ca8c`입니다.
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-04). 추천 방법은 다음과 같습니다.
  - 기존 98개 페이지의 `meta.simplifications`에서 "다루지 않는다", "별도 개념", "범위 밖"이라고 밝히고 다른 개념을 가리키지 않는 문장 305개를 모아 주제별로 묶었습니다.
  - 이전 로드맵(5~8)의 보류·제외 목록에 있는 주제는 다시 넣지 않았습니다.
  - 후보마다 `app/concepts` 전체의 본문(`content.mdx`)과 예제를 다른 표현까지 검색했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 Node v24.23.0으로 실행해 확인했습니다. 아래 "실행으로 확인한 결과"는 이 실행의 값입니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 숫자의 한계값 | `number-pitfalls`가 `Number.EPSILON`(절 "EPSILON", 예제 6)과 안전한 정수 범위를, `number-string-conversion`이 `String(1e21)`·`String(1e-7)`의 지수 표기를 다룬다. `number-type`이 "숫자가 메모리에 비트로 어떻게 배치되는지(부호·지수·가수)"를, `number-pitfalls`가 "Number.MAX_VALUE와 MIN_VALUE", "비정규 수"를 미뤘다. 본문·예제에 `MIN_VALUE`·`MAX_VALUE` 0건 | `Number.MIN_VALUE`가 가장 작은 양수(비정규 수 `2 ** -1074`)라 0보다 큰 것, 그보다 작은 크기는 0이나 `-0`으로 반올림되는 것, `Number.MAX_VALUE`보다 큰 수가 반올림 경계에 따라 `MAX_VALUE`로 돌아오거나 `Infinity`가 되는 것 |
| 2 | 클래스의 계산된 키 | `class-inheritance`가 파생 클래스의 필드 초기화 순서(예제 7)를, `object-literal-proto`가 객체 리터럴의 계산된 키 `['__proto__']`를, `class-accessors`가 접근자를 다룬다. `class-basics`가 "필드 초기화 순서의 세부, 계산된 메서드 이름"을, `class-accessors`가 "계산된 이름의 접근자(`get [key]()`)"를 미뤘다 | 클래스 요소의 계산된 키(필드·메서드·static 필드)는 클래스를 정의할 때 소스 순서대로 한 번만 평가되고, 인스턴스 필드의 값은 `new`마다, static 필드의 값은 정의할 때 한 번 평가되는 것 |
| 3 | 프로토타입 바꾸기 | `prototype-chain`이 `__proto__` 접근자를, `object-literal-proto`가 리터럴의 `__proto__`와 `o.__proto__ = v`를, `arrow-functions` 예제 5가 `Object.setPrototypeOf`를 도구로 쓴다(동작 설명 없음). `prototype-chain`이 "Object.setPrototypeOf는 다루지 않습니다"를, `object-literal-proto`가 "Object.setPrototypeOf·Reflect.setPrototypeOf"를, `class-inheritance`가 "`extends null` 클래스로 인스턴스를 만들 때의 동작"을 미뤘다 | 순환을 만드는 `Object.setPrototypeOf`의 TypeError와 `Reflect.setPrototypeOf`의 `false`, 프로토타입을 바꿀 수 없는 `Object.prototype`(같은 값으로는 허용), 확장 불가 객체, 원시 값 인수, Proxy가 순환 검사를 끊는 것 |
| 4 | TypedArray | 본문·예제에 `Uint8Array`·`ArrayBuffer`·TypedArray 0건(`property-order`의 단순화 문장만). `structured-clone`이 "ArrayBuffer·typed array·SharedArrayBuffer"를, `iterable-for-of`가 "TypedArray의 이터레이터"를, `bigint`가 "BigInt64Array·DataView"를 미뤘다 | 요소 타입으로 바꿔 저장하는 것(`Uint8Array`의 256 → 0, -1 → 255, `Uint8ClampedArray`의 256 → 255·1.5 → 2, `Int8Array`의 200 → -56, `Float32Array`의 0.1), 같은 `ArrayBuffer`를 보는 뷰의 공유, 범위 밖 인덱스 대입이 무시되는 것, 배열이 아니라는 것(`Array.isArray` false, `push` 없음, `map` 결과도 같은 타입) |
| 5 | Promise와 Map·Set의 상속 | `array-subclass`가 Array 상속과 `Symbol.species`를, `promise`·`promise-static-methods`가 프로미스를, `set-map`이 Map·Set을 다룬다. `array-subclass`가 "Map·Set·Promise·RegExp 같은 다른 내장 생성자의 상속과 species"를, `class-inheritance`가 "그 밖의 내장 객체 상속, Map·Promise 같은 다른 생성자의 species"를, `promise`가 "Promise 서브클래싱과 Symbol.species"를, `promise-static-methods`가 "Promise 서브클래싱"을, `set-map`이 "Map·Set 서브클래싱, Symbol.species"를 미뤘다 | Set·Map 생성자가 이터러블의 항목마다 `this.add`·`this.set`을 찾아 부르는 것(덮어쓴 메서드가 불림, 없으면 TypeError, 인수가 없으면 찾지 않음), `then`이 species로 서브클래스 인스턴스를 만드는 것, `Promise.resolve`가 같은 생성자의 프로미스만 그대로 돌려주는 것 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `number-pitfalls`(MAX_VALUE·MIN_VALUE, 비정규 수), `number-type`(비트 배치 — 새 페이지가 지수·가수 배치를 실제로 다룰 때만)
- 2번: `class-basics`(계산된 메서드 이름), `class-accessors`(계산된 이름의 접근자 — 새 페이지가 접근자를 다룰 때만)
- 3번: `prototype-chain`, `object-literal-proto`(각 simplifications), `class-inheritance`(`extends null` 인스턴스 — 다룰 때만), `proxy-reflect`(setPrototypeOf 트랩 — 다룰 때만)
- 4번: `structured-clone`, `iterable-for-of`, `bigint`, `property-order`(각 simplifications. 새 페이지가 다루는 부분만)
- 5번: `array-subclass`, `class-inheritance`, `promise`, `promise-static-methods`, `set-map`(각 simplifications의 서브클래싱·species 문장. RegExp 부분은 남김)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | 숫자의 한계값: Number.MIN_VALUE는 가장 작은 수인데 왜 0보다 클까 | 6장 데이터 타입(숫자 타입), 28장 Number | `Number.MIN_VALUE` `5e-324`, `Number.MIN_VALUE > 0` true, `2 ** -1074 === Number.MIN_VALUE` true, `Number.MIN_VALUE / 2` `0`, `-Number.MIN_VALUE / 2`는 `-0`(`Object.is` true), `2 ** -1075` `0`. `Number.MAX_VALUE` `1.7976931348623157e+308`, `Number.MAX_VALUE + 1 === Number.MAX_VALUE` true, `Number.MAX_VALUE * 2` `Infinity`, `Number.MAX_VALUE + 1e292` `Infinity` (Node) | ecmascript | 52 (`number-type` 50과 `number-string-conversion` 55 사이) | 표 + 퀴즈 | 완료 |
| 2 | 클래스의 계산된 키: [key()] = value()에서 key()는 왜 한 번만 불릴까 | 25장 | `class C { [key()] = val(); [key()]() {} static [key()] = val(); }`를 정의하면 `key`가 1·2·3 순서로 세 번, `val`이 static 필드 몫으로 한 번 불리고, `new C()`를 두 번 하면 `val`만 두 번 더 불린다. 인스턴스의 자기 키는 `['k1']`, `C.prototype`은 `['constructor','k2']`, `C`의 키는 `['k3']` (Node) | ecmascript | 248 (`static-private-inheritance` 247과 `arrow-functions` 250 사이) | 표 + 퀴즈 | 완료 |
| 3 | 프로토타입 바꾸기: Object.setPrototypeOf는 왜 순환이면 TypeError일까 | 19장 (+ 책 범위 밖 Reflect) | `b = Object.create(a)`일 때 `Object.setPrototypeOf(a, b)` TypeError, `Reflect.setPrototypeOf(a, b)` false, `a.__proto__ = b` TypeError. `Object.setPrototypeOf(Object.prototype, {})` TypeError, `Object.setPrototypeOf(Object.prototype, null) === Object.prototype` true. `Object.preventExtensions`한 객체에 다른 프로토타입은 TypeError, 같은 프로토타입은 `Reflect`로 true. `Object.setPrototypeOf(1, null)`은 `1`. Proxy를 끼우면 `Reflect.setPrototypeOf(px, Object.create(px))`가 true (Node) | ecmascript | 309 (`proxy-reflect` 307과 `iterable-for-of` 310 사이) | 표 + 퀴즈 | 완료 |
| 4 | TypedArray: Uint8Array에 256을 넣으면 왜 0일까 | 책 범위 밖 (27장 배열, 6장 숫자 타입 전제) | `Uint8Array`에 256 → `0`, -1 → `255`. `Uint8ClampedArray`에 256 → `255`, 1.5 → `2`. `Int8Array`에 200 → `-56`. `Float32Array`에 0.1 → `0.10000000149011612`(`=== 0.1` false). 길이 2인 배열의 `u[5] = 9` 뒤 `u[5]` undefined·`Object.keys(u)` `['0','1']`. `Array.isArray(u)` false, `typeof u.push` `'undefined'`, `[0, 255]`인 `u.map(x => x * 200)`은 `0,56`. `Uint32Array`로 쓴 1을 `Uint8Array`로 읽으면 이 기기에서 `v8[0]` 1·`v8[3]` 0(바이트 순서가 드러나 예제에서는 피함) (Node) | ecmascript | 279 (`math` 278과 `regexp-lastindex` 280 사이) | 표 + 퀴즈 | 완료 |
| 5 | Promise와 Map·Set의 상속: new LogSet([1, 2])는 왜 덮어쓴 add를 부를까 | 25·37·45장 (+ 책 범위 밖 species) | `class LogSet extends Set { add(v) { … return super.add(v); } }`의 `new LogSet([1, 2])`가 `add 1`, `add 2`를 출력, `LogMap`의 `set`도 같다. `add`를 `undefined`로 덮은 Set 하위 클래스는 `new NoAdd([1])` TypeError, `new NoAdd().size` 0. `class MyP extends Promise {}`에서 `MyP.resolve(1).then(f)`는 `MyP`의 인스턴스, `Symbol.species`를 `Promise`로 바꾸면 `then` 결과가 `Promise`. `Promise.resolve(myp) === myp` false, `MyP.resolve(myp) === myp` true (Node) | ecmascript | 443 (`promise-static-methods` 442와 `mutation-observer` 444 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 Number 타입 절(값의 집합, 비정규 수, 반올림 규칙 "roundTiesToEven", 2^1024 근처에서 Infinity로 가는 경계), `Number.MIN_VALUE`·`Number.MAX_VALUE`의 정의 문장으로 설명한다. MIN_VALUE 문장의 "If an implementation does not support denormalized values"는 비정규 수를 지원하지 않는 구현의 예외라는 것을 밝힌다.
  - 오버플로 경계는 `MAX_VALUE + 1`처럼 반올림으로 돌아오는 경우와 `MAX_VALUE + 1e292`처럼 Infinity가 되는 경우를 모두 실행으로 보이고, 경계값(절반 ulp)을 명세 문장으로 확인한다. 출력 문자열(`5e-324`)은 Number::toString의 가장 짧은 자릿수 규칙이라 `number-string-conversion`으로 링크한다.
  - `number-type`의 "비트 배치" 미룸은 새 페이지가 지수·가수 배치를 실제로 다룰 때만 연결한다. 비트 배치를 다룰지 정한다.
  - `Number.EPSILON`·`MAX_SAFE_INTEGER`는 `number-pitfalls`로 링크하고 다시 설명하지 않는다.
- 2번
  - 명세의 ClassDefinitionEvaluation(요소를 소스 순서대로 ClassElementEvaluation), ClassFieldDefinitionEvaluation(이름은 정의할 때 평가, 초기화 식은 함수로 저장), 인스턴스 필드를 정의하는 InitializeInstanceElements, static 필드가 클래스 정의 끝에 정의되는 단계로 설명한다. 단계 번호는 쓰지 않는다.
  - 계산된 키가 객체일 때 ToPropertyKey가 정의 시점에 `toString`을 부르는 것, 같은 키가 겹칠 때를 넣을지 정한다.
  - 파생 클래스의 필드 초기화 순서는 `class-inheritance` 예제 7로 링크하고 다시 설명하지 않는다. 필드 초기화 식 안의 `this`, 화살표 함수 필드는 범위를 정한다.
  - `class-accessors`의 "계산된 이름의 접근자" 미룸은 새 페이지가 `get [key]()`를 예제로 다룰 때만 연결한다.
- 3번
  - 명세의 OrdinarySetPrototypeOf(같은 값이면 true, 확장 불가면 false, 순환이면 false, [[GetPrototypeOf]]가 일반 객체의 것이 아니면 검사를 멈춤)와 그 Note(일반 객체만으로 된 체인에는 순환이 없다), Object.setPrototypeOf(RequireObjectCoercible, 프로토타입 인수가 객체나 null이 아니면 TypeError, 객체가 아니면 그대로 반환, false면 TypeError), Reflect.setPrototypeOf(불리언 반환), immutable prototype exotic object(%Object.prototype%)로 설명한다.
  - 브라우저의 `Window`·`Location` 같은 다른 immutable prototype 객체는 호스트가 정하므로 다룰지 정한다(다루면 browser 예제).
  - Proxy가 순환 검사를 끊는 것은 `proxy-reflect`로 링크해 한 줄로만 다룰지, 예제로 보일지 정한다. `__proto__` setter는 `prototype-chain`·`object-literal-proto`로 링크한다.
  - 프로토타입을 바꾸는 것의 성능 영향 같은 엔진 세부는 쓰지 않는다(명세가 정하지 않음).
  - `class-inheritance`의 `extends null` 인스턴스 미룸은 이 페이지가 다룰 때만 연결한다.
- 4번
  - 명세의 TypedArray 요소 대입(TypedArraySetElement: 값을 먼저 ToNumber 또는 ToBigInt로 바꾸고, 유효한 정수 인덱스가 아니면 아무것도 하지 않음), 요소 타입별 변환 표(ToUint8은 2^8로 나눈 나머지, ToUint8Clamp는 0~255로 자르고 반올림은 짝수 쪽, ToInt8), Float32 변환으로 설명한다.
  - 바이트 순서는 구현이 정한다(에이전트의 [[LittleEndian]]). 여러 바이트 뷰의 공유를 보이는 예제는 바이트 순서에 기대지 않게 짠다(같은 타입의 두 뷰나, 바이트 순서를 인수로 받는 DataView).
  - 길이를 바꾸는 `resize`·resizable ArrayBuffer, SharedArrayBuffer·Atomics, `transfer`, BigInt64Array는 범위를 정한다(새 판 기능은 제외 원칙).
  - 책 범위 밖 주제임을 도입이나 simplifications에 밝힌다. `structured-clone` 등의 미룸은 새 페이지가 다루는 부분만 연결한다.
- 5번
  - 명세의 Map·Set 생성자(인수가 undefined·null이면 바로 반환, 아니면 Get으로 `set`·`add`를 찾아 IsCallable이 아니면 TypeError, AddEntriesFromIterable과 Set 생성자의 반복이 adder를 Call), Promise.prototype.then의 SpeciesConstructor(promise, %Promise%), PromiseResolve(C, x)의 `x.constructor === C` 검사로 설명한다.
  - `Map[Symbol.species]`·`Set[Symbol.species]` getter는 있지만 그것을 쓰는 Map·Set 메서드가 있는지 판별 사본으로 확인한다(없으면 그 사실을 쓴다).
  - `await`가 서브클래스 프로미스를 `%Promise%`로 다시 감싸는지(PromiseResolve(%Promise%, value)), `Promise.all`처럼 `this`를 생성자로 쓰는 정적 메서드를 넣을지 정한다. `promise-static-methods`의 "this가 생성자가 아닐 때 TypeError" 문장과 겹치지 않게 한다.
  - Array의 species는 `array-subclass`로 링크하고 다시 설명하지 않는다. RegExp 상속(`match-all`의 SpeciesConstructor)은 다루지 않는다.
  - order 443은 `promise-static-methods` 442 뒤다. `async-await`(460)가 뒤 순서라 `await` 경우를 넣으면 장 순서 규칙("별도 개념")을 따른다.

## 결정 (2026-12-04, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 숫자의 한계값 → 2 클래스의 계산된 키 → 3 프로토타입 바꾸기 → 4 TypedArray → 5 Promise와 Map·Set의 상속.
- order는 초안대로다(52, 248, 309, 279, 443). 각 개념의 세부 범위는 "계획 때 확인할 것"을 따라 계획 때 정한다.

## 보류·제외

- 문자열 이스케이프(`'\101'`은 sloppy mode에서 `'A'`, strict mode에서 SyntaxError, `'\8'`도 strict에서 SyntaxError, `'\0'`은 허용, 줄 끝 `\`는 줄을 잇는다): `data-types`·`number-string-conversion`이 미뤘지만 `tagged-templates`가 템플릿의 잘못된 이스케이프를 다뤄 남은 범위가 좁다. 예비 후보.
- with 문: `event-handler-scope`가 객체 환경 레코드와 `Symbol.unscopables`(예제 6)를, `strict-mode`가 strict mode의 SyntaxError를 다뤄 남은 범위가 with 문 자체의 대입·선언 규칙이다. 예비 후보.
- 옵셔널 체이닝의 `?.()`·`?.[]`와 `(a?.b).c`: 로드맵 5부터 예비 후보.
- 할당 디스트럭처링의 평가 순서와 프로퍼티 대상: 기본 동작은 `spread-destructuring`(절 "매개변수, 스왑, 할당 디스트럭처링", 예제 10)이 다룬다. 예비 후보.
- `super`와 [[HomeObject]](메서드를 옮겨도 원래 부모를 본다): `class-inheritance` 예제 6과 `arrow-functions` 예제 5가 다룬다. 제외.
- Map·Set 순회 중 추가와 삭제: `set-map` 절 "순회 중 추가와 삭제"와 예제 6이 다룬다. 제외.
- 레이블 문: `switch-break-continue` 절 "레이블"과 예제 7이 다룬다. 제외.
- AggregateError와 `Promise.any`: `promise-static-methods`가 다룬다. 제외.
- 디스트럭처링이 이터레이터를 닫는 것: `iterable-for-of` 예제 9가 다룬다. 제외.
- 리스너·타이머 콜백의 `this`: `event-propagation-delegation` 예제(this-in-handler)와 `timers` 예제(args-this)가 다룬다. 제외.
- `for...of` 머리의 `const`·`let` 바인딩: `for-let`이 `for…in`의 반복마다 새 환경을 만드는 것을 다루고 `for…of`도 같은 원리라고 밝힌다. 제외.
- Shadow DOM, 비트 연산자와 ToInt32: 로드맵 7·8과 같은 이유로 보류.
- 블록 안 함수 선언, 리스너 옵션, WeakRef, 새 판 기능(이터레이터 헬퍼 등), 논리 대입, eval, delete의 실패, SameValueZero, Intl: 이전 로드맵과 같은 이유로 제외.

## 진행 기록

- 2026-12-04: 로드맵 8 완료 뒤 사용자 요청으로 후보를 추천했다. simplifications의 "다루지 않음" 문장 305개를 주제별로 묶고, 이전 로드맵의 보류·제외 주제를 빼고, 겹침을 본문 단위로 확인했으며, 핵심 동작은 Node로 실행해 확인했다. 사용자가 추천 5개로 초안을 요청했다.
- 2026-12-04: 사용자가 초안의 목록과 order를 그대로 확정했다. 다음은 1번 숫자의 한계값(사용자 확인 후 계획).
- 2026-12-04: 1번 `number-limits` 완료(계획 `.claude/plans/number-limits.md`, reviewedAt 2026-12-04). 표의 `2 ** -1074`·`-Number.MIN_VALUE / 2`·`2 ** -1075`는 계획 단계에서 `**`(implementation-approximated)와 단항 `-` 경로 때문에 예제에서 빼고 나눗셈·곱셈·리터럴로 바꿨다. 다음은 2번(사용자 확인 후 계획).
- 2026-12-07: 2번 `class-computed-keys` 완료(계획 `.claude/plans/class-computed-keys.md`, reviewedAt 2026-12-07). 제목은 예제 함수 이름에 맞춰 `[key()] = val()`로, 연결은 계획 때 사용자 결정으로 3곳(class-basics·class-accessors·static-private-inheritance, static-private-inheritance는 본문 49행 포함)으로 넓혔다. 다음은 3번 프로토타입 바꾸기(사용자 확인 후 계획).
- 2026-12-07: 3번 `set-prototype-of` 완료(계획 `.claude/plans/set-prototype-of.md`, reviewedAt 2026-12-07). 예제 2는 `Object.create(null)`, 예제 5는 Proxy 배치 두 줄로 구성했다. 계획 때 사용자 결정으로 property-attributes 61행을 좁혀 연결했다(연결 3페이지). 사용자 검토로 순환 체인에서 없는 키를 찾을 때의 Node RangeError(엔진 결과)를 확인용 코드로 넣었다. 다음은 4번 TypedArray(사용자 확인 후 계획).
- 2026-12-07: 4번 `typed-array` 완료(계획 `.claude/plans/typed-array.md`, reviewedAt 2026-12-07). 계획 때 사용자 결정으로 BigInt64Array를 포함해 bigint의 미룸 문장 중 BigInt64Array만 연결했고, property-order는 연결하지 않았다. structured-clone·iterable-for-of의 미룸(복제·이터레이터)은 새 페이지가 다루지 않아 그대로 두었다. 사용자 검토로 Float32 범위 초과(number-limits 연결), 전역 TypedArray 이름 없음, 초안의 변환 연산 재작성을 더했다. 다음은 5번 Promise와 Map·Set의 상속(사용자 확인 후 계획).
- 2026-12-07: 5번 `promise-map-set-subclass` 완료(계획 `.claude/plans/promise-map-set-subclass.md`, reviewedAt 2026-12-07). 제목은 예제 입력에 맞춰 "Set 생성자는 왜 덮어쓴 add를 부를까"로 바꿨다. 계획 때 사용자 결정으로 호출 시점 함정을 예제로, Promise.all은 한 문장과 링크로, await는 async-await 링크로 다뤘다. 연결은 6페이지(array-subclass·class-inheritance·promise·promise-static-methods·set-map·symbol)다. Map·Set 메서드가 species를 읽지 않는다는 것은 ES2026판 명세 검색으로 판정했다. 로드맵 9 완료.
