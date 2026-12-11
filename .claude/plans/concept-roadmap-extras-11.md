# 추가 게시글 로드맵 11 (미뤄 둔 주제 5개)

- 상태: 승인
- 작성일: 2026-12-10
- 기준: `main` @ `40f04c0`

## 배경

- 추가 게시글 로드맵 10은 2026-12-09 완료했습니다. 완료한 개념은 다음 다섯 개입니다.
  - 옵셔널 체이닝 `fd8568e`
  - 문자열 이스케이프 `201627c`
  - 클래스 필드의 화살표 함수 `6e05fe8`
  - 할당 디스트럭처링 `96b1dca`
  - yield* `40f04c0`
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-10). 추천 방법은 다음과 같습니다.
  - 기존 108개 페이지의 `meta.simplifications`에서 "다루지 않습니다", "별도 개념", "범위 밖"이라고 밝히고 다른 개념을 가리키지 않는 문장 240개를 모아 주제별로 묶었습니다.
  - 이전 로드맵(5~10)의 보류·제외 목록에 있는 주제는 다시 넣지 않았습니다. 예외로 예비 후보였던 비트 연산(ToInt32)과 AbortController는 다시 넣었습니다.
  - 후보마다 `app/concepts` 전체의 본문(`content.mdx`)과 예제를 다른 표현까지 검색했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 실제로 실행해 확인했습니다. ECMAScript 쪽은 `tests/helpers/run-example.ts`(Node vm)로 실행했고, 첫 줄에 `'use strict';`를 붙여도 결과가 같았습니다. 브라우저 쪽은 `tests/helpers/run-browser-example.ts`(Playwright Chromium)로 실행했습니다. 아래 "실행으로 확인한 결과"는 이 실행의 값입니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 비트 연산자와 ToInt32 | `bigint`의 절 "비트 연산"과 예제 9가 BigInt 비트 연산을 다루고, Number 쪽은 `1 << 31`(-2147483648)을 대비로만 쓴다. `bigint`가 "피연산자의 ToInt32·ToUint32, 시프트 횟수를 32로 나눈 나머지"를, `operator-precedence`가 "비트·시프트 연산자"를, `type-coercion`이 "비트 연산자 등 다른 연산자"를 미뤘다 | `\|`·`&`·`^`·`~`·`<<`·`>>`·`>>>`가 피연산자를 ToInt32(`>>>`는 ToUint32)로 바꾸는 것, `x \| 0`·`~~x`가 0 쪽으로 버리는 것(`Math.floor`와 음수에서 다름), 2^32로 나눈 나머지라 `2 ** 32 \| 0`이 0이고 `2 ** 31 \| 0`이 음수인 것, 시프트 횟수를 32로 나눈 나머지만 쓰는 것, `NaN`·`Infinity`가 0이 되는 것 |
| 2 | `map(parseInt)`와 parseInt의 기수 | `global-object`의 절 "빌트인 전역 함수"와 예제 8이 앞부분만 읽는 것, 기수 16, 기수를 생략한 `0x` 접두사, `parseInt(0.0000005)`를 다룬다. `array-higher-order-functions` 예제가 콜백에 `(x, i)`를 쓰지만 `map`이 콜백에 세 인수를 넘기는 결과를 주제로 다루지 않는다. 겹치는 `map(parseInt)` 예제는 0건 | `map`이 `parseInt`에 인덱스를 둘째 인수(기수)로 넘기는 것, 기수 0·undefined는 10(또는 `0x`면 16), 2~36 밖은 NaN, 기수에 없는 숫자에서 읽기를 멈추는 것, 기수도 ToInt32로 바뀌는 것(1번과 연결), `map(Number)`·화살표 함수로 감싸는 해법 |
| 3 | 게으른 수량자와 백트래킹 결과 | `regexp-capture-groups`의 절 "그룹과 이 페이지의 패턴 문법"이 `?`·`+`는 더 많이 반복하는 쪽을 먼저 시도한다고 한 문장으로 쓰고, `regexp-flags`가 `+`를 쓴다. `regexp-capture-groups`가 "`*`·`{n,m}` 수량자, `+?`·`??`, 백트래킹 과정"을, `match-all`·`string-replace-split`이 "그 밖의 패턴 문법"을 미뤘다 | `*`·`{n,m}`·`+?`·`*?`·`??`, 탐욕적 수량자가 길게 잡았다가 뒤 패턴이 실패하면 줄여 가는 것, 게으른 수량자도 가장 왼쪽 시작 위치가 먼저라 `/a+?b/`가 `'aaab'` 전체와 매치되는 것, 캡처 그룹 값이 수량자 종류에 따라 달라지는 것 |
| 4 | Reflect.construct와 함수 프록시 | `new-operator`가 새 객체의 프로토타입이 newTarget의 prototype으로 정해진다고 쓰고, `class-inheritance`가 클래스 상속의 new.target을 다룬다. `proxy-reflect`는 get·set·has·ownKeys 트랩만 다루고 본문 "이 페이지가 다루지 않는 것" 절에서 apply·construct 트랩과 Reflect.apply·Reflect.construct를 미뤘다. `new-operator`·`class-inheritance`·`array-subclass`·`promise-map-set-subclass`도 Reflect.construct를 미뤘다 | `Reflect.construct(F, args, G)`에서 new.target이 G이고 프로토타입이 `G.prototype`이라 `instanceof F`가 false인 것, 내장 생성자(`Date`)로 만들면 내부 슬롯은 Date인데 메서드는 G.prototype에서 찾는 것, newTarget·target이 생성자가 아니면 TypeError, apply·construct 트랩, 호출할 수 없는 대상을 감싼 프록시는 호출할 수 없는 것, construct 트랩이 객체가 아닌 값을 돌려주면 TypeError |
| 5 | AbortController와 AbortSignal | `fetch`의 절 "③ 거부 조건"이 중단될 때 아직 이행되지 않았으면 중단 사유로 거부하고, 이미 이행됐으면 프로미스는 두고 본문을 오류 상태로 만든다고 문장으로만 쓰고 "중단 예제가 없다"고 밝혔다. `fetch`가 "요청 중단(AbortController)"을, `event-propagation-delegation`·`prevent-default-stop-propagation`이 리스너의 `signal` 옵션을 미뤘다 | 응답 전 abort의 `AbortError`(DOMException)와 사유를 준 abort, 응답 뒤 abort에서 프로미스는 이행된 채 `r.json()`만 거부되는 것(예제로 보이기), 리스너의 `signal` 옵션으로 리스너가 제거되는 것, 이미 abort된 signal로 등록하면 처음부터 추가되지 않는 것, abort 이벤트가 한 번만 발생하는 것 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `bigint`(Number 비트 연산의 세부. 같은 문장의 1 << 31 대비는 남김), `operator-precedence`(비트·시프트 연산자. 같은 문장의 조건 연산자·in·instanceof는 남김), `type-coercion`(비트 연산자. 같은 문장의 ==는 남김)
- 2번: 미룬 페이지 없음. `global-object` 예제 8과 `array-higher-order-functions`에서 링크할지는 계획 때 정한다.
- 3번: `regexp-capture-groups`(`*`·`{n,m}`·`+?`·`??`, 백트래킹. 같은 문장의 전방·후방 탐색, 패턴 수정자 등은 남김), `match-all`·`string-replace-split`(새 페이지가 다루는 문법만)
- 4번: `proxy-reflect`(apply·construct 트랩, Reflect.apply·Reflect.construct, 함수 프록시. 나머지 트랩은 남김), `new-operator`, `class-inheritance`, `array-subclass`, `promise-map-set-subclass`(Reflect.construct)
- 5번: `fetch`(요청 중단, 본문 "이 페이지에는 중단 예제가 없습니다"), `event-propagation-delegation`·`prevent-default-stop-propagation`(signal 옵션. 같은 문장의 once·passive·handleEvent 등은 남김)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | 비트 연산자: x \| 0은 왜 소수점을 버리고 2 ** 32 \| 0은 왜 0일까 | 7장 연산자(책이 비트 연산자를 어디까지 다루는지는 계획 때 확인) | `3.7 \| 0`, `-3.7 \| 0`, `~~3.7`, `~~-3.7`은 `3 -3 3 -3`이고 `Math.floor(-3.7)`은 -4. `2 ** 31 \| 0`은 -2147483648, `2 ** 32 \| 0`은 0, `(2 ** 32 + 5) \| 0`은 5, `1e10 \| 0`은 1410065408. `1 << 31`은 -2147483648, `1 << 32`는 1, `1 << 33`은 2, `-1 >>> 0`은 4294967295, `-1 >> 0`은 -1, `-8 >> 1`은 -4, `-8 >>> 28`은 15. `NaN \| 0`·`Infinity \| 0`·`null \| 0`·`undefined \| 0`은 0, `'12' \| 0`은 12, `'0x10' \| 0`은 16. `2 ** 53 \| 0`은 0, `Number.MAX_SAFE_INTEGER \| 0`은 -1 (Node vm, strict 접두에도 같음) | ecmascript | 77 (`operator-precedence` 75와 `switch-break-continue` 80 사이) | 표 + 퀴즈 | 완료 |
| 2 | ['1', '2', '3'].map(parseInt)는 왜 [1, NaN, NaN]일까 | 21장 빌트인 객체(전역 함수), 27장 배열(map) | `['1', '2', '3'].map(parseInt)`는 `1 NaN NaN`(JSON.stringify로는 `[1,null,null]`). `parseInt('1', 0)` 1, `parseInt('2', 1)` NaN, `parseInt('3', 2)` NaN, `parseInt('2', 3)` 2, `parseInt('10', 37)` NaN, `parseInt('10', 36)` 36. `['10', '10', '10', '10'].map(parseInt)`는 `10 NaN 2 3`. `parseInt('0x10', 16)` 16, `parseInt('0x10', 10)` 0, `parseInt('0x10', 0)` 16, `parseInt('11', 2.9)` 3, `parseInt('11', -1)` NaN, `parseInt('11', 4294967298)` 3. `map(Number)`와 `map((s) => parseInt(s, 10))`는 `[1,2,3]` (Node vm, strict 접두에도 같음) | ecmascript | 281 (`regexp-lastindex` 280과 `string-utf16` 290 사이. `array-higher-order-functions` 272 뒤) | 표 + 퀴즈 | 완료 |
| 3 | 게으른 수량자: /a+?b/는 왜 'aaab'에서 'ab'가 아니라 'aaab' 전체와 매치될까 | 31장 정규 표현식 | `'<a><b>'.match(/<.+>/)[0]`은 `<a><b>`, `/<.+?>/`는 `<a>`. `'aaab'.match(/a+?b/)[0]`은 `aaab`. `'aaab'.match(/a*?/)[0]`은 빈 문자열, `'aaa'.match(/a{2,}?/)[0]`은 `aa`, `'aaaa'.match(/a{1,3}/)[0]`은 `aaa`. `'xaaay'.match(/a+?/)`와 `/a??a/`는 둘 다 `["a"]`. `'abcabc'.match(/(.*)c/)`는 `["abcabc","abcab"]`, `/(.*?)c/`는 `["abc","ab"]` (Node vm, strict 접두에도 같음) | ecmascript | 294 (`regexp-capture-groups` 293과 `string-replace-split` 295 사이) | 표 + 퀴즈 | 완료 |
| 4 | Reflect.construct와 함수 프록시: Reflect.construct(F, [], G)로 만든 객체는 왜 F의 인스턴스가 아닐까 | 책 범위 밖(Proxy와 Reflect 다음) | `function F() { this.t = new.target === G ? 'G' : … }`에서 `Reflect.construct(F, [], G)`의 `t`는 `G`, `G.prototype`의 프로퍼티를 읽고, `instanceof G` true, `instanceof F` false. newTarget이나 target이 화살표 함수면 TypeError. `class D extends B {}`에서 `new D()`와 `Reflect.construct(B, [], D)`의 `new.target.name`은 둘 다 `D`. `Reflect.construct(Date, [0], G)`는 `instanceof G` true, `typeof d.getTime`은 `undefined`, `Object.prototype.toString.call(d)`는 `[object Date]`, `Date.prototype.getTime.call(d)`는 0. 함수를 감싼 프록시의 apply 트랩·construct 트랩으로 `p(3)`은 7, `new p(1)`은 트랩이 돌려준 객체이고 construct 트랩의 newTarget은 프록시 자신. 일반 객체를 감싼 프록시는 apply 트랩이 있어도 호출하면 TypeError이고 `typeof`는 `object`. construct 트랩이 1을 돌려주면 TypeError, 화살표 함수를 감싼 프록시를 `new`하면 TypeError (Node vm, strict 접두에도 같음) | ecmascript | 308 (`proxy-reflect` 307과 `set-prototype-of` 309 사이) | 표 + 퀴즈 | 완료 |
| 5 | AbortController: 응답을 받은 뒤 abort()하면 왜 fetch 프로미스가 아니라 본문 읽기만 실패할까 | 책 범위 밖(fetch 다음) | 요청 직후 `abort()`하면 프로미스가 `AbortError`이고 `e instanceof DOMException` true. `abort('my reason')`이면 거부 값이 `'my reason'`. 응답으로 이행된 뒤 `abort()`하면 `then`은 `status` 200을 받고 이어진 `r.json()`이 `AbortError`로 거부. `signal`을 준 리스너는 abort 전 클릭 1번만 세고 abort 뒤에는 불리지 않으며, `signal.aborted` true, `signal.reason.name`은 `AbortError`. `abort()`를 두 번 불러도 abort 이벤트는 한 번. 이미 abort된 signal로 등록한 리스너는 클릭해도 0번 (Chromium, `/data.json` 응답 지연 0ms) | browser | 446 (`fetch` 445와 `generator` 450 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 ToInt32·ToUint32(정수 부분을 0 쪽으로 버린 뒤 2^32로 나눈 나머지, 2^31 이상이면 2^32를 뺌), NumberBitwiseOp, Number::leftShift·signedRightShift·unsignedRightShift(시프트 횟수는 ToUint32 뒤 32로 나눈 나머지)로 설명한다. 단계 번호는 쓰지 않는다.
  - 2의 보수 비트열 그림을 쓸지 정한다. 명세는 비트로 정의한 연산이지만 "메모리에 32비트로 저장한다"처럼 엔진 구현으로 쓰지 않는다.
  - `x | 0`을 정수 변환 관용구로 권할지는 쓰지 않거나 한계(2^31 이상, `Math.trunc`와 다름)만 밝힌다. BigInt 비트 연산은 `bigint`로 링크하고 다시 설명하지 않는다.
  - 책 7장이 비트 연산자를 어디까지 다루는지 확인하고 `meta.simplifications`의 범위 문장을 정한다. 문자열 피연산자 `'0x10' | 0`은 `number-string-conversion` 링크로 짧게 둔다.
- 2번
  - 명세의 `parseInt`(ToString, 앞 공백 제거, 부호, R = ToInt32(radix), R이 0이면 10이고 `0x`를 허용, 2~36 밖이면 NaN, 유효한 숫자까지만 읽음)와 `Array.prototype.map`이 콜백에 `(값, 인덱스, 배열)`을 넘기는 것으로 설명한다.
  - `global-object` 예제 8과 겹치지 않게 앞부분 읽기와 `0x`는 링크로 두고, 이 페이지는 기수 규칙과 콜백 인수에 집중한다. 페이지가 작으면 다른 내장 함수를 콜백으로 바로 넘기는 경우(예: `map(Number)`와의 차이)까지 넓힐지 정한다.
  - NaN은 JSON.stringify에서 `null`이 되므로 출력 방식(원시 값으로 하나씩 출력)을 정한다.
  - 기수의 ToInt32는 1번 페이지를 링크할지(1번이 먼저 완료되면) 정한다.
- 3번
  - 명세의 RepeatMatcher(greedy가 참이면 한 번 더 반복을 먼저 시도하고, 거짓이면 이어지는 패턴을 먼저 시도), 매처의 계속 함수(continuation)와 실패 시 다른 선택을 시도하는 구조, RegExpBuiltinExec가 시작 위치를 하나씩 옮기는 것으로 "가장 왼쪽 시작 위치가 먼저"를 설명한다.
  - "게으른 수량자는 가장 짧은 매치를 찾는다"는 오답 모델을 실행으로 배제한다(`/a+?b/`의 `aaab`).
  - 백트래킹 과정을 시뮬레이터로 그릴지 정한다. `regexp-capture-groups`가 "백트래킹 과정"을 미뤘으므로 다루면 그 페이지의 범위 문장을 좁히고, 다루지 않으면 결과만 보인다. 재앙적 백트래킹 같은 성능 서술은 명세가 정하지 않으므로 쓰지 않는다.
  - 전방·후방 탐색은 다루지 않는다(예비 후보). `(a?)+`의 빈 반복 규칙은 `regexp-capture-groups`의 미룸 문장을 다룰지 정한다.
- 4번
  - 명세의 Reflect.construct(IsConstructor 검사 두 번, Construct(target, args, newTarget)), OrdinaryCreateFromConstructor·GetPrototypeFromConstructor, ProxyCreate가 대상에 [[Call]]·[[Construct]]가 있을 때만 프록시에 그 내부 메서드를 두는 것, 프록시의 [[Call]]·[[Construct]](construct 트랩 결과가 객체가 아니면 TypeError)로 설명한다.
  - `proxy-reflect`의 트랩 일반 설명과 `class-inheritance`의 new.target은 링크하고 다시 설명하지 않는다. `Reflect.apply`를 함께 다룰지 정한다.
  - `Reflect.construct(Date, [0], G)` 결과의 슬롯과 프로토타입 불일치는 `realm`·`array-subclass`의 "내부 슬롯" 설명과 연결할지 정한다. GetPrototypeFromConstructor가 newTarget의 prototype이 객체가 아니면 newTarget의 realm 기본값을 쓰는 분기를 넣을지 정한다.
  - 제목의 "F의 인스턴스가 아닐까"는 instanceof가 F.prototype을 체인에서 찾는 것과 연결되므로 `type-checking` 링크를 정한다.
- 5번
  - `fetch`의 절 "③ 거부 조건"이 이행 뒤 중단 규칙을 이미 문장으로 쓰므로, 제목을 그 규칙에 둘지 리스너 쪽(이미 abort된 signal로 등록한 리스너)에 둘지 정한다. fetch 본문 "이 페이지에는 중단 예제가 없습니다"를 연결한다.
  - Fetch 표준의 "abort fetch"(응답 전이면 사유로 거부, 응답의 본문이 읽을 수 있는 상태면 본문 스트림을 오류로)와 DOM 표준의 AbortSignal(signal abort, abort 알고리즘, 이미 aborted면 이벤트 없음), addEventListener의 `signal` 단계(이미 aborted면 추가하지 않음)를 Chromium 결과와 대조한다. 표준과 Chromium이 갈리면 그 경우는 예제에서 빼거나 밝힌다.
  - 응답 뒤 abort 예제가 응답 지연과 무관하게 같은 출력을 내는지 확인한다(이번 확인은 지연 0ms에서만 그 줄이 나왔고, 지연 300ms에서는 확인 코드의 출력 시점이 먼저였다). 실행기의 `delayMs`·settle 시간과 출력 방식을 정한다.
  - `AbortSignal.timeout`·`AbortSignal.any`를 넣을지 정한다(판 정보와 타이머 의존을 확인). DOMException 자체는 `dom-exception`으로 링크한다.

## 결정 (2026-12-10, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 비트 연산자 → 2 map(parseInt) → 3 게으른 수량자 → 4 Reflect.construct → 5 AbortController.
- order는 초안대로다(77, 281, 294, 308, 446). 각 개념의 세부 범위와 5번 제목의 초점은 "계획 때 확인할 것"을 따라 계획 때 정한다.

## 보류·제외

- 제너레이터의 finally에서 yield·return할 때: `generator`가 "finally 안에서 yield·return하는 경우"를 미뤘고 겹침이 없다. 실행 확인: finally에서 yield하면 `return('x')`가 `{"value":"f","done":false}`, 다음 `next()`가 `{"value":"x","done":true}`. finally의 `return 'override'`는 `{"value":"override","done":true}`. for…of에서 break하면 finally가 yield한 값은 버려지고 제너레이터는 끝나지 않는다. 예비 후보.
- class extends null: `class-inheritance` 예제(extends-targets)와 `set-prototype-of`가 프로토타입 체인만 보이고 `new`는 미뤘다. 실행 확인: `new N()`은 TypeError, 생성자에서 객체를 돌려주면 만들 수 있다. 한 페이지로 작아 예비 후보.
- 정규식 전방·후방 탐색: `regexp-capture-groups`가 미뤘고 `match-all` 예제가 `(?=[0-9])`를 설명 없이 쓴다. 3번과 같은 장이라 3번 뒤에 판단한다. 실행 미확인. 예비 후보.
- async 제너레이터 안의 yield*: `async-generator`·`yield-star`가 return·throw 전달을 미뤘지만 규칙 대부분이 `yield-star`와 같아 새로 보일 것이 적다. 보류.
- cloneNode와 리스너: `dom-manipulation`의 절 "cloneNode와 remove"와 예제 6이 다룬다. 제외.
- 문자열 인덱스에 쓰기(`str[0] = 'x'`): `string-utf16`의 immutable 예제가 다룬다. 제외.
- `in` 연산자: `prototype-chain`의 in-hasown 예제가 다룬다. 제외.
- concat과 `Symbol.isConcatSpreadable`: `array-like-objects`의 concat 예제가 다룬다. 제외.
- 숫자 문자열 문법(`Number('0x10')`·`'-0x10'`): `number-string-conversion`(예제 hex-sign 등)이 다룬다. 로드맵 5~7의 예비 후보였으나 제외.
- with 문, 숫자 비트 배치·DataView: 로드맵 10과 같은 이유로 예비 후보·보류.
- 완료 값(반복문·switch·try): 관찰하려면 eval이 필요해 독자용 본문에 쓸 수 없다. 제외.
- Shadow DOM, `using` 선언, 블록 안 함수 선언, 리스너 옵션 once·passive, WeakRef, 새 판 기능(이터레이터 헬퍼·Set 메서드·Map.groupBy 등), 논리 대입, eval, delete의 실패, SameValueZero, Intl, 정렬 비교 함수의 호출 순서: 이전 로드맵과 같은 이유로 보류·제외.

## 진행 기록

- 2026-12-10: 로드맵 10 완료 뒤 사용자 요청으로 후보를 추천했다. 다음 순서로 진행했다.
  - simplifications의 "다루지 않음" 문장 240개를 주제별로 묶었다.
  - 이전 로드맵의 보류·제외 주제를 뺐다(예비 후보는 다시 넣음).
  - 겹침을 본문 단위로 확인했다.
  - 핵심 동작은 Node vm과 Chromium으로 실행해 확인했다.
  - 사용자가 추천 5개로 초안을 요청했다.
- 2026-12-10: 사용자가 초안의 목록과 order를 그대로 확정했다. 다음은 1번 비트 연산자(사용자 확인 후 계획).
- 2026-12-10: 1번 `bitwise-operators` 완료(계획 `.claude/plans/bitwise-operators.md`, reviewedAt 2026-12-10). 초안 제목 그대로 order 77. 예제 6개와 오답 모델 15개, 32비트 비트열 표 14행으로 ToInt32·ToUint32와 시프트 횟수를 보였다. 사용자 검토로 조건을 "ToNumeric으로 바꾼 값이 Number이면"으로, `~`의 우선순위에 `**` 예외를 더했다. 다음은 2번 map(parseInt)(사용자 확인 후 계획).
- 2026-12-11: 2번 `parseint-radix` 완료(계획 `.claude/plans/parseint-radix.md`, reviewedAt 2026-12-11). 제목은 가제 앞에 "parseInt의 기수:"를 붙였고 order 281. 예제 6개와 오답 모델 13개(1진법 모델 2C 포함), 기수 변환표·콜백 비교표로 map의 세 인수, 기수의 ToInt32, 멈추는 규칙, 0x 조건을 보였다. 추가 인수는 명세 표준 내장 객체의 일반 규칙과 구현 정의 단서로 썼다. 다음은 3번 게으른 수량자(사용자 확인 후 계획).
- 2026-12-11: 3번 `lazy-quantifiers` 완료(계획 `.claude/plans/lazy-quantifiers.md`, reviewedAt 2026-12-11). 초안 제목 그대로 order 294. 예제 6개와 오답 모델 14개, 시도 순서 표·수량자 정리표로 RepeatMatcher의 시도 순서와 시작 위치 규칙을 보였다. 제목 결과는 두 원인(시작 위치 0, 같은 위치에서 반복 늘리기)으로 설명하고, 백트래킹 규칙은 반복하는 항목 안에 선택지가 없을 때로 한정했다. regexp-capture-groups의 수량자·백트래킹 미룸 문장을 링크로 좁혔다(빈 반복 규칙은 그대로). 다음은 4번 Reflect.construct와 함수 프록시(사용자 확인 후 계획).
- 2026-12-11: 4번 `reflect-construct` 완료(계획 `.claude/plans/reflect-construct.md`, reviewedAt 2026-12-11). 제목은 가제 앞말을 "Reflect.construct와 함수 프록시:"로 바꿨고(사용자 결정) order 308. 예제 6개와 오답 모델 19개, 역할 표·트랩 표로 target의 본문·슬롯과 newTarget의 new.target·프로토타입, 함수 프록시의 apply·construct 트랩, 호출·new 가능 여부를 대상이 정하는 것을 보였다. 사용자 검토로 파생 클래스 target(결론 같음), Proxy 생성자 반례, 줄 번호 표기(출력 N번째 줄/N행), undefined newTarget, Array는 슬롯이 아니라 배열 이그조틱 객체라는 구분을 더했다. proxy-reflect·new-operator·class-inheritance·array-subclass·promise-map-set-subclass의 미룸 문장을 링크로 좁혔다. 다음은 5번 AbortController(사용자 확인 후 계획).
- 2026-12-11: 5번 `abort-controller` 완료(계획 `.claude/plans/abort-controller.md`, reviewedAt 2026-12-11). 제목은 가제 그대로(사용자 결정) order 446. timeout·any는 넣지 않았다(사용자 결정). 브라우저 예제 5개와 오답 모델 12개(Chromium 실행), 중단 시점 표로 fetch 프로미스가 pending일 때의 중단은 abort() 호출 안에서 사유로 거부되고, 이행된 뒤에는 프로미스는 그대로이고 아직 readable인 본문 읽기만 거부된다는 것, 리스너 signal 옵션, 한 번만 일어나는 abort를 보였다. 요청 직후 동기 abort는 실행기가 흔들려 예제로 쓰지 않았다. 계획 Critic이 경계를 '응답 도착'이 아니라 '프로미스 이행'으로, 사용자 검토가 다시 'pending일 때'로 좁혔다. fetch 3·37행, dom-exception 78행·meta, 이벤트 페이지 meta 2곳을 링크로 좁혔다. 로드맵 11 완료.
