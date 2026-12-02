# 추가 게시글 로드맵 7 (미뤄 둔 주제 5개)

- 상태: 승인
- 작성일: 2026-12-01
- 기준: `main` @ `8ff708d`

## 배경

- 추가 게시글 로드맵 6은 2026-12-01 완료했습니다. 완료한 개념은 static과 private의 상속 `579e5f6`, 정규식 플래그 `e35920a`, 타입 확인 방법 `bf618bd`, 객체 리터럴의 `__proto__` 키 `8ff708d`입니다. 4번 window의 이름 접근은 `live-html-collection` 예제 8과 겹쳐 제외했습니다.
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-01). 추천 방법은 다음과 같습니다.
  - 기존 88개 페이지의 `meta.simplifications`에서 "다루지 않는다", "별도 개념", "범위 밖"이라고 밝힌 문장 294개를 모아 주제별로 묶었습니다.
  - 후보마다 `app/concepts` 전체의 본문(`content.mdx`)과 예제를 다른 표현까지 grep했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 Node vm(ECMAScript)과 Chromium(브라우저, 개발 서버 탭에서 실행)으로 확인했습니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 연산자 우선순위와 평가 순서 | `increment-decrement`가 `i++ + i`에서 왼쪽 피연산자를 먼저 평가하는 것(예제 6)과 `p = q = 7`이 `p = (q = 7)`로 묶이는 것("대입도 식이다" 절)을 다룬다. `function-calls`는 인수 식의 평가 순서(예제 3), `typeof-operator`는 typeof의 우선순위 절, `short-circuit-evaluation`은 `??`를 `&&`·`||`와 괄호 없이 섞으면 SyntaxError인 것을 다룬다. `expressions-statements`가 "연산자 우선순위와 쉼표 연산자"를 미뤘다 | 우선순위와 결합 방향은 식을 묶는 방식이고 평가 순서를 정하지 않는다는 것(곱셈이 먼저 묶여도 왼쪽 피연산자부터 평가), `**`가 오른쪽부터 묶이는데도 평가는 왼쪽부터인 것, 단항 연산자를 괄호 없이 `**` 왼쪽에 쓰면 SyntaxError인 것, 대입이 오른쪽보다 왼쪽 참조(`o[i++]`의 키)를 먼저 평가하는 것 |
| 2 | 유사 배열 객체와 배열 메서드 빌려 쓰기 | `iterable-for-of`가 유사 배열 객체는 `Symbol.iterator`가 없어 `for...of`·스프레드가 TypeError인 것을, `array-index-length`가 `new Array(3)`의 구멍(예제 6)을, `live-html-collection`이 컬렉션을 `Array.from`으로 배열로 만드는 것을 다룬다. `array-higher-order-functions`·`array-method-pitfalls`·`array-subclass`는 "배열 메서드를 유사 배열에 빌려 쓰는 경우", `arrow-functions`는 "배열 메서드를 빌려 쓰기"를 미뤘다 | `Array.from`이 이터레이터가 없으면 `length`와 인덱스로 읽는 유사 배열 경로를 쓰는 것, `Array.prototype.map.call(유사 배열, …)`이 진짜 배열을 돌려주는 것(배열 메서드가 this에 `length`와 인덱스만 요구), `push.call({}, 'x')`가 `length`를 만들어 1로 두는 것, `Array.from({ length: 3 })`은 인덱스 프로퍼티가 있는데 `Array(3)`은 구멍인 것, 문자열에도 빌려 쓸 수 있는 것 |
| 3 | 정규식 캡처 그룹 | `string-replace-split`이 치환 문자열의 `$n`·`$<name>`과 치환 함수의 인수를, `match-all`이 exec 결과 배열의 모양(캡처, index, input, groups, 예제 4)을, `regexp-flags`가 `.`·`^`·`$`와 문자 클래스·수량자 `+`만 다룬다. `match-all`·`string-replace-split`·`regexp-lastindex`·`regexp-flags`가 정규식 패턴 문법(그룹)을 미뤘다 | 수량자로 반복한 그룹은 마지막 반복의 값만 남는 것, 매치에 참여하지 않은 그룹은 `undefined`인 것, 반복할 때마다 안쪽 그룹의 캡처를 지워 앞 반복에서 매치했던 그룹도 `undefined`가 되는 것, 역참조 `\1`, 캡처하지 않는 그룹 `(?:…)`, 이름 있는 그룹 문법 |
| 4 | realm(iframe의 배열) | `type-checking`("다른 realm(iframe)의 instanceof와 Array.isArray"), `global-object`("여러 realm"), `error-objects`("다른 realm의 Error와 instanceof"), `structured-clone`, `symbol`("렐름 사이의 공유"), `tagged-templates`, `proxy-reflect`, `array-subclass`, `static-private-inheritance`가 모두 다른 realm을 미뤘다. 본문에서 다룬 페이지는 없다 | iframe의 `Array`로 만든 배열이 `instanceof Array`는 false인데 `Array.isArray`는 true인 것, 생성자·프로토타입이 realm마다 따로 있다는 것, `Object.prototype.toString` 태그, 다른 realm의 Error, `structuredClone` 결과가 현재 realm의 객체인 것, `Symbol.for`와 well-known 심벌은 realm끼리 같은 것 |
| 5 | 이벤트 핸들러 어트리뷰트의 스코프 | `event-propagation-delegation`이 `onclick` 어트리뷰트와 프로퍼티가 하나의 이벤트 핸들러인 것(예제 7)을, `prevent-default-stop-propagation`이 `return false`가 이벤트 핸들러에서만 취소하는 것(예제 9)을, `dom-manipulation`이 innerHTML로 넣은 `onclick` 어트리뷰트가 실행되는 것을 다룬다. `event-propagation-delegation`·`prevent-default-stop-propagation`이 "이벤트 핸들러 어트리뷰트의 스코프"를 미뤘고 본문 grep은 0건이다 | 어트리뷰트 문자열로 만든 핸들러 안에서 이름이 요소 → form → document → 전역 순으로 찾아지는 것(`type`이 버튼의 type, `title`이 요소의 title, `q`가 form 컨트롤, `open`이 `document.open`), `this`가 요소이고 `event` 매개변수가 있는 것, form 밖이면 form 단계가 없는 것 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `expressions-statements`(simplifications의 "연산자 우선순위와 쉼표 연산자"). `increment-decrement`·`function-calls`는 본문에서 링크할지 계획 때 정한다.
- 2번: `array-higher-order-functions`, `array-method-pitfalls`, `array-subclass`(각 simplifications), `arrow-functions`(simplifications의 "배열 메서드를 빌려 쓰기는 … 별도 개념"과 본문)
- 3번: `match-all`, `string-replace-split`, `regexp-lastindex`, `regexp-flags`(각 simplifications의 패턴 문법 문장. 새 페이지가 다루는 그룹 부분만)
- 4번: `type-checking`, `global-object`, `error-objects`, `structured-clone`, `symbol`, `tagged-templates`, `proxy-reflect`, `array-subclass`, `static-private-inheritance`(각 simplifications. 새 페이지가 그 하위 주제를 실제로 다루는 것만)
- 5번: `event-propagation-delegation`, `prevent-default-stop-propagation`(각 simplifications)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | 연산자 우선순위와 평가 순서: 곱셈이 먼저 묶이는데 왜 왼쪽 피연산자가 먼저 평가될까 (원안 "먼저 실행될까"는 2026-12-01 사용자 결정으로 변경) | 7장 | `let s = ''`에서 `(s += 'a', 1) + (s += 'b', 2) * (s += 'c', 3)`은 7이고 `s`는 `'abc'`. `2 ** 3 ** 2`는 512이고 같은 방식으로 기록하면 평가 순서는 `'abc'`. `-2 ** 2`는 SyntaxError, `(-2) ** 2`는 4. `let o = {}, i = 0; o[i++] = i`의 결과 `JSON.stringify(o)`는 `'{"0":1}'` (Node) | ecmascript | 75 (`increment-decrement` 70과 `switch-break-continue` 80 사이) | 표 + 퀴즈 (시뮬레이터는 계획 때 판단) | 완료 |
| 2 | 유사 배열 객체: 배열이 아닌데 왜 빌려 쓴 배열 메서드는 동작할까 (원안 "왜 배열 메서드가 동작할까"는 2026-12-01 사용자 결정으로 변경) | 27장 | `al = { length: 2, 0: 'a', 1: 'b' }`에서 `Array.from(al)`은 `["a","b"]`, `Array.prototype.map.call(al, s => s.toUpperCase())`는 `["A","B"]`이고 `Array.isArray` true. `Array.prototype.push.call({}, 'x')` 뒤 객체는 `{"0":"x","length":1}`. `1 in Array.from({ length: 3 })`은 true, `1 in Array(3)`은 false. `Array.prototype.map.call('abc', c => c + c)`는 `["aa","bb","cc"]` (Node) | ecmascript | 274 (`array-subclass` 273과 `number-pitfalls` 275 사이) | 표 + 퀴즈 | 완료 |
| 3 | 정규식 캡처 그룹: 반복한 그룹은 왜 마지막 값만 남을까 | 31장 | `/(\w)+/.exec('abc')`는 `["abc","c"]`. `/(a)\|(b)/.exec('b')`의 1번 그룹은 `undefined`. `/(?:(a)\|b)+/.exec('ab')`의 1번 그룹은 첫 반복에서 `a`와 매치했는데도 `undefined`. `/(\w)\1/.test('aa')` true, `'ab'`는 false. `/(?:ab)+/.exec('abab')`는 캡처 없이 `["abab"]`. `'2024-11'.match(/(?<y>\d+)-(?<m>\d+)/).groups`는 `{"y":"2024","m":"11"}` (Node) | ecmascript | 293 (`tagged-templates` 292와 `string-replace-split` 295 사이) | 표 + 퀴즈 | 완료 |
| 4 | realm: iframe에서 만든 배열은 왜 instanceof Array가 false일까 | 책 범위 밖 (19장 instanceof, 27장 Array.isArray, 33장 심벌, 39장 DOM 전제) | iframe의 `contentWindow`를 `W`라 하면 `new W.Array(1, 2) instanceof Array` false, `Array.isArray(같은 값)` true, `W.Array === Array` false, `Object.prototype.toString.call(같은 값)` `'[object Array]'`, `new W.Error('e') instanceof Error` false, `structuredClone(같은 값) instanceof Array` true, `W.Symbol.for('k') === Symbol.for('k')` true, `W.Symbol.iterator === Symbol.iterator` true (Chromium) | browser | 379 (`dom-manipulation` 377과 `event-propagation-delegation` 380 사이) | 표 + 퀴즈 | 완료 |
| 5 | 이벤트 핸들러 어트리뷰트의 스코프: onclick 안의 open()은 왜 window.open이 아닐까 | 40장 | `<form>` 안 `<input name="q" value="hi">`와 `<button type="button" title="T" onclick="…">`에서 `typeof q` `'object'`, `q.value` `'hi'`, `type` `'button'`, `title` `'T'`, `open === document.open` true, `this.id`는 버튼의 id, `typeof event` `'object'`. form 밖 `<button>`의 `onclick`에서는 `typeof q` `'undefined'`, `type` `'submit'`, `open === window.open` false (Chromium) | browser | 385 (`event-propagation-delegation` 380과 `prevent-default-stop-propagation` 390 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 평가 규칙(ApplyStringOrNumericBinaryOperator 앞의 EvaluateStringOrNumericBinaryExpression: 왼쪽 피연산자 평가 → GetValue → 오른쪽 피연산자 평가), 문법이 정하는 우선순위·결합 방향(ExponentiationExpression의 오른쪽 재귀, `UpdateExpression ** ExponentiationExpression`이라 단항 식이 왼쪽에 올 수 없는 것), 대입의 LeftHandSideExpression 평가가 오른쪽보다 먼저인 것으로 설명한다.
  - order 75는 `function-calls`(100)보다 앞이라 함수 호출을 쓸 수 없다. 부수 효과는 대입·쉼표 연산자·`++`로 보인다. 쉼표 연산자를 쓰면 이 페이지에서 정의해야 하므로, 쓸지와 order를 함께 정한다.
  - `increment-decrement` 예제 6("왼쪽 피연산자 먼저")과 "대입도 식이다" 절은 다시 설명하지 않고 링크한다. 남는 범위(우선순위 ≠ 평가 순서, `**` 규칙, 대입의 왼쪽 참조)가 한 페이지로 충분한지 계획 때 다시 판정한다.
  - `-2 ** 2`의 SyntaxError는 파싱 단계라 독자용 예제에 eval을 쓰지 않는다. `switch-let`·`object-literal-proto`의 방식(Function 생성자로 컴파일만)을 따른다.
  - `??` 섞어 쓰기는 `short-circuit-evaluation`, typeof 우선순위는 `typeof-operator`로 링크한다.
- 2번
  - 명세의 Array.from(`@@iterator` 메서드가 있으면 이터레이터 경로, 없으면 ToObject와 LengthOfArrayLike로 유사 배열 경로), 배열 메서드 NOTE("의도적으로 범용(generic)", this 값이 배열일 필요가 없음), Array.prototype.push의 Set(O, "length"), ArraySpeciesCreate가 this가 배열이 아니면 늘 Array를 만드는 것으로 설명한다.
  - `call`은 22장 this(`this-binding` 190) 전제로 링크한다. 화살표 함수 콜백(26장)은 order 274가 `arrow-functions`(250) 뒤라 쓸 수 있다.
  - 구멍은 `array-index-length`, 이터러블이 아니라는 점은 `iterable-for-of`(310, 뒤 순서)와 관계를 정한다. 뒤 순서 페이지는 "별도 개념"으로만 언급하거나 링크 규칙을 따른다.
  - `Array.from`의 mapFn 인수, `Array.of`를 범위에 넣을지 정한다.
- 3번
  - 명세의 RegExp 패턴 의미(Atom의 GroupSpecifier와 캡처 인덱스, RepeatMatcher가 반복마다 안쪽 캡처를 undefined로 되돌리는 단계, BackreferenceMatcher, 이름 있는 그룹의 groups 객체)로 설명한다.
  - `regexp-flags`처럼 이 페이지에서 쓰는 패턴 문법 범위(그룹, `|`, 수량자 `+`·`?`, `\w`·`\d`)를 정하고 나머지는 다루지 않는다고 밝힌다. 전방 탐색(lookahead)·후방 탐색을 넣을지 정한다.
  - `match-all`(315)은 뒤 순서다. exec 결과 배열의 모양은 `regexp-lastindex`(280)에서 본 exec 결과를 전제로 쓰고, `string-replace-split`(295)의 `$n`은 뒤 순서라 링크 규칙을 확인한다.
  - 같은 이름의 그룹을 `|`의 다른 갈래에 두는 기능(중복 이름 그룹, ES2025)은 새 판 기능이라 제외할지 정한다.
- 4번
  - 명세의 realm(Realm Record, [[Intrinsics]]), OrdinaryHasInstance가 프로토타입 체인을 비교하는 것(`type-checking`·`prototype-chain` 링크), IsArray가 Array exotic object인지만 보는 것, 심벌 레지스트리(GlobalSymbolRegistry)가 모든 realm에 공유되고 well-known 심벌도 모든 realm이 같은 값인 것으로 설명한다. iframe이 새 realm을 만드는 것은 WHATWG HTML(browsing context와 Window 만들기)이 근거다.
  - 브라우저 예제 실행기(`tests/helpers/run-browser-example.ts`, content-guide "브라우저 예제")가 iframe을 넣은 HTML을 지원하는지, iframe 문서 로드 시점(about:blank의 동기 생성)과 출력 순서를 확인한다.
  - `structuredClone` 결과가 현재 realm 객체라는 것은 `structured-clone`(425, 뒤 순서)의 범위와 겹치는지 확인하고, 뒤 순서 페이지 언급 규칙을 따른다.
  - 책 범위 밖 주제임을 도입이나 simplifications에 밝힐지 정한다.
- 5번
  - WHATWG HTML의 "getting the current value of the event handler"(어트리뷰트 문자열을 함수로 만들 때 전역 환경 위에 document, form owner, 요소의 객체 환경을 차례로 쌓는 단계, 매개변수 `event`, this는 요소)로 설명한다. ECMAScript의 NewObjectEnvironment(with와 같은 객체 환경)로 설명할 때 with 문은 이 사이트가 다루지 않으므로 표현을 정한다.
  - `open`이 `document.open`이 되는 것처럼 실제로 문제를 일으키는 예(문서를 지우는 호출)는 예제로 실행하지 않고 동일성 비교로만 보인다.
  - form 밖에서 `open === window.open`이 false인 이유(document 단계가 먼저)를 같은 실행으로 확인하고, `document.open === open`도 출력에 넣는다.
  - form owner가 `form` 어트리뷰트로 정해지는 경우, `onclick` 프로퍼티에 함수를 대입한 경우(스코프가 생기지 않음)를 대비 예로 넣을지 정한다.
  - `event-propagation-delegation`의 "onclick은 핸들러 하나", `prevent-default-stop-propagation`의 `return false`는 링크로 넘긴다.

## 결정 (2026-12-01, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 연산자 우선순위와 평가 순서 → 2 유사 배열 객체 → 3 정규식 캡처 그룹 → 4 realm → 5 이벤트 핸들러 어트리뷰트의 스코프.
- order는 초안대로다(75, 274, 293, 379, 385). 1번의 order는 쉼표 연산자를 쓸지와 함께 계획 때 다시 정한다.

## 보류·제외

- 숫자 문자열 문법(`Number('-0x10')`은 NaN인데 `parseInt('-0x10')`은 -16, `Number('1_000')`·`Number('infinity')` NaN): 빈 문자열·`'12px'`은 `type-coercion` 예제가, `parseInt`·`parseFloat`는 `global-object` 예제 8이 다뤄 남은 범위가 좁다. 예비 후보(로드맵 5·6에서 이어짐).
- 매개변수 기본값과 함수의 length: `default-parameters` 예제(function-length)가 다룬다. 제외.
- parseInt와 parseFloat: `global-object` 예제 8이 다룬다. 제외.
- 디바운스: `timers` 예제 8이 다룬다(스로틀은 이름만). 제외.
- 처리되지 않은 거부(unhandledrejection·rejectionhandled): `error-handling` 예제 11~13이 다룬다. 제외.
- WeakMap과 WeakSet: `set-map` 예제 8이 다룬다. 제외.
- 나머지 매개변수: `arrow-functions` 예제 6이 다룬다. 제외.
- 숫자의 `toString(16)`: `primitive-methods` 예제 2가 다룬다. 제외.
- SameValueZero(`includes`의 NaN): `array-method-pitfalls`·`set-map`이 다룬다. 제외.
- Shadow DOM: 5개 페이지가 미뤘지만 책 범위 밖이고 범위가 크다. 보류.
- 비트 연산자와 ToInt32: `bigint`가 `1 << 31` 대비에 필요한 만큼만 쓰고 미뤘다. 책이 다루지 않는 범위라 보류.
- 블록 안 함수 선언, 리스너 옵션, WeakRef, 새 판 기능(이터레이터 헬퍼 등), 논리 대입, eval: 이전 로드맵과 같은 이유로 제외.

## 진행 기록

- 2026-12-01: 로드맵 6 완료 뒤 사용자 요청으로 후보를 추천했다. simplifications의 "다루지 않음" 문장 294개를 주제별로 묶고 겹침을 본문 단위로 확인했으며, 핵심 동작은 Node vm과 Chromium으로 실행해 확인했다. 사용자가 추천 5개로 초안을 요청했다.
- 2026-12-01: 사용자가 초안대로 확정했다. 다음은 1번 연산자 우선순위와 평가 순서(사용자 확인 후 계획).
- 2026-12-01: 1번 `operator-precedence` 완료(order 75·12번째/89, category fundamentals, ecmascript 예제 7개·퀴즈 7개·결과 표 7행·정리표 9×4·흔한 오해 4개, 시뮬레이터 없음, expressions-statements 연결, reviewedAt 2026-12-01). 사용자 결정: 평가 순서는 쉼표 연산자 기록, 제목 "먼저 평가될까", 단순 대입 객체 예제 `(s += 'a', o).k = (s += 'b', 1)`(로드맵의 `o[i++] = i`는 대괄호 키 변환 때문에 점 표기로 대체). 계획 질문에서 "order 75에서는 함수 호출을 쓸 수 없다"고 한 것은 사실과 달랐다(앞 순서 페이지들이 함수 호출을 씀) — 다시 확인받고 쉼표 기록 유지. 단항 연산자 주장은 `++`·`--` 제외(UpdateExpression), 대입 주장은 구조 분해 할당 제외로 한정했다. 다음은 2번 유사 배열 객체(사용자 확인 후 계획).
- 2026-12-01: 2번 `array-like-objects` 완료(order 274·47번째/90, category objects, ecmascript 예제 8개·퀴즈 8개·결과 표 8행·정리표 9×4·흔한 오해 4개, 시뮬레이터 없음, reviewedAt 2026-12-01). 사용자 결정: 제목 "빌려 쓴 배열 메서드는", 추가 범위 4개(문자열·Array.from mapFn·concat·slice.call(arguments)) 모두 포함, 연결 수정한 기존 페이지의 reviewedAt은 관례대로 유지. 연결: arrow-functions(본문 2·meta 1)·arguments-object·array-higher-order-functions·array-method-pitfalls·array-subclass·array-index-length. 외부 검토로 IsArray와 프로토타입 분리, 관용적 정의와 명세 정의(LengthOfArrayLike 정상 완료) 병기, 예제 6을 빌려 쓴 indexOf와 문자열 indexOf 대비(`a-b-c -1 1`)로 바꿨다. 다음은 3번 정규식 캡처 그룹(사용자 확인 후 계획).
- 2026-12-02: 3번 `regexp-capture-groups` 완료(order 293·56번째/91, category objects, ecmascript 예제 7개·퀴즈 7개·결과 표 7행·캡처 그룹 정리표 8×4·흔한 오해 4개, 시뮬레이터 없음, reviewedAt 2026-12-02). 사용자 결정: 전방·후방 탐색 제외, 중복 이름 그룹(ES2025) 제외, 표 + 퀴즈. 연결: regexp-lastindex·regexp-flags·string-replace-split·match-all(그룹 문법 부분만, reviewedAt 유지). 검토로 캡처 번호 근거를 CompileAtom의 CountLeftCapturingParensBefore + 1로, "마지막 값만 남는" 원인을 그룹 matcher도 캡처 목록 사본으로 이어 가고 최종 매치 경로의 값만 남는 것으로(반례 /(\w)+c/ → 'b'), 역참조를 역참조 시점 기준으로 고쳤다. 다음은 4번 realm(사용자 확인 후 계획).
- 2026-12-02: 4번 `realm` 완료(order 379·72번째/92, category objects, browser 예제 7개(srcdoc iframe)·퀴즈 6개·결과 표 6행·확인 방법 정리표 2행·흔한 오해 4개, 시뮬레이터 없음, reviewedAt 2026-12-02). 사용자 결정: 하위 주제 4개(배열 메서드의 realm 단계, 다른 realm의 Error, 심벌 공유, structuredClone 결과의 realm) 모두 포함, category objects. 로드맵의 'structuredClone 결과가 현재 realm의 객체'는 사실과 달라 'this의 relevant realm'으로 정정했고(`structuredClone.call(W, [1])`이 iframe 배열), 이미 검토가 끝난 structured-clone 메타의 같은 취지 문장도 정정했다. 'Symbol.for는 realm끼리 같다'는 같은 agent일 때로 한정했다(초안은 agent 단위 레지스트리). 연결: type-checking·error-objects·array-like-objects(본문+meta), error-handling·symbol·array-subclass·structured-clone·global-object(meta). tagged-templates·proxy-reflect·static-private-inheritance는 realm 페이지가 그 하위 주제를 다루지 않아 그대로 뒀다. 리뷰와 외부 검토로 오류 realm 반례의 배제 대상, 심벌 범위(예제 5 둘째 줄 `false true`), Error.isError 명세 서술, '함수가 아닌 객체에는 realm 슬롯 없음'을 고쳤다. 다음은 5번 이벤트 핸들러 어트리뷰트의 스코프(사용자 확인 후 계획).
- 2026-12-02: 5번 `event-handler-scope` 완료(order 385·74번째/93, category browser, browser 예제 6개·퀴즈 6개·결과 표 6행·핸들러별 스코프 정리표 4행·흔한 오해 4개, 시뮬레이터 없음, reviewedAt 2026-12-02). 사용자 결정: 하위 주제 4개(스코프 경계, 요소를 직접 읽고 씀, body onload, unscopables) 모두 포함, 외부 검토 6건 반영. 로드맵과 달라진 점: event 매개변수는 `typeof event` 대신 직접 호출 인수(`go.onclick('x')`)로 보였고, `this.id`는 메서드 호출의 this로 설명했다(디스패치의 this는 event-propagation-delegation으로 넘김). 로드맵의 'form → document' 단계는 form owner가 있는 요소로 한정했다(form 안 span은 q가 undefined). body onload는 Chromium이 `document.body.onload`를 먼저 읽을 때만 표준과 다르게 컴파일해, 예제는 그 경로를 밟지 않는다. 연결: event-propagation-delegation·prevent-default-stop-propagation·this-binding(meta, reviewedAt 유지). 리뷰로 함수 자신의 환경 누락, 핸들러 name('표준이 정하지 않음' → '표준대로면 자기 name 없음, Chromium은 onclick'), WithBaseObject 범위를 고쳤다. 로드맵 7 완료. 다음 범위는 사용자 확인.
