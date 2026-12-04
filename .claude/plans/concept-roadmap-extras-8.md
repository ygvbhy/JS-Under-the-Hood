# 추가 게시글 로드맵 8 (미뤄 둔 주제 5개)

- 상태: 완료
- 작성일: 2026-12-02
- 기준: `main` @ `16b22fe`

## 배경

- 추가 게시글 로드맵 7은 2026-12-02 완료했습니다. 완료한 개념은 연산자 우선순위와 평가 순서 `a7fe1a5`, 유사 배열 객체 `e37a406`, 정규식 캡처 그룹 `78948dc`, realm `fcc71ed`, 이벤트 핸들러 어트리뷰트의 스코프 `16b22fe`입니다.
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-02). 추천 방법은 다음과 같습니다.
  - 기존 93개 페이지의 `meta.simplifications`에서 "다루지 않는다", "별도 개념", "범위 밖"이라고 밝히고 다른 개념을 가리키지 않는 문장 300개를 모아 주제별로 묶었습니다.
  - 후보마다 `app/concepts` 전체의 본문(`content.mdx`)과 예제를 다른 표현까지 grep했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 Node(ECMAScript)와 Playwright Chromium(브라우저, `setContent`로 연 문서)으로 확인했습니다. 아래 "실행으로 확인한 결과"는 이 실행의 값입니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 숫자와 문자열의 변환 규칙 | `type-coercion` 예제(explicit)가 `Number('42')`·`Number('')`·`Number('12px')`를, `global-object` 예제(parse)가 `parseInt('12px')`·`parseInt('0x1A')`·`parseInt(0.0000005)`를, `bigint`가 `Number(2n ** 63n)`의 출력이 가장 짧은 자릿수 표기인 것을, `number-pitfalls`가 `toFixed`의 10^21 예외를 다룬다. `type-coercion`이 "문자열을 숫자로 바꾸는 세부 규칙(0x10, Infinity, 지수 표기 등)과 숫자를 문자열로 바꾸는 세부 규칙(지수 표기, -0)"을, `number-type`이 Number::toString의 표기 규칙을 미뤘다 | 문자열→숫자: StringNumericLiteral 문법(앞뒤 공백 허용, `0x`·`0b`·`0o` 접두사는 부호 없이만, `_` 구분자 불가, `Infinity`만 대소문자 정확히). 숫자→문자열: Number::toString이 가장 짧은 왕복 자릿수를 고르고 10^21 이상·10^-6 미만(출력할 숫자열이 나타내는 값 기준, 계획 때 10^-7에서 바로잡음)에서 지수 표기로 바뀌는 것, `-0`이 `'0'`이 되는 것. 로드맵 5~7의 예비 후보 "숫자 문자열 문법"은 한쪽 방향만이라 범위가 좁았는데, 양방향을 묶어 범위를 넓혔다 |
| 2 | 문자열 메서드의 심벌 위임 | `string-replace-split`이 `replaceAll`에 g 없는 정규식을 주면 IsRegExp 때문에 TypeError인 것을, `match-all`이 `matchAll`의 g 검사를 다룬다. `symbol`은 `Symbol.match` 같은 다른 well-known 심벌을 이름만 언급한다. `string-replace-split`·`regexp-lastindex`·`match-all`이 "replace·split·search·match가 심벌 메서드에 일을 넘기는 방식"을 미뤘다 | `replace`·`split`·`search`·`match`가 인수의 `Symbol.replace` 같은 메서드를 찾아 일을 넘기는 것(정규식이 아닌 일반 객체도 받음), `startsWith`·`endsWith`·`includes`가 IsRegExp로 정규식을 거부해 TypeError인 것, IsRegExp가 `[[RegExpMatcher]]`보다 `Symbol.match`를 먼저 본다는 것(`Symbol.match`를 false로 바꾼 정규식은 통과) |
| 3 | document.all | 본문 grep 0건. `equality-operators`, `short-circuit-evaluation`, `type-coercion`, `typeof-operator`, `relational-comparison`이 모두 명세 부록 B의 `[[IsHTMLDDA]]` 예외를 미뤘다. `live-html-collection`은 HTMLCollection을 다루고 HTMLAllCollection은 다루지 않는다 | `[[IsHTMLDDA]]` 슬롯을 가진 객체는 typeof가 `'undefined'`, ToBoolean이 false, `== null`이 true인 세 예외. `=== undefined`는 false이고 `??`·`?.`는 이 예외를 보지 않아(IsUndefined·IsNull은 슬롯을 보지 않음) 컬렉션을 그대로 다루는 것 |
| 4 | form 컨트롤의 이름 접근 | `event-handler-scope`가 form owner의 객체 환경에서 `q`가 "form이 이름으로 노출하는 컨트롤"로 찾아지는 것(예제 1)을, `live-html-collection`이 window가 id로 요소에 닿는 이름 접근과 `id="name"`이 `window.name`을 가리지 못하는 것(duplicate-id 예제)을 다룬다. `html-attribute-dom-property`가 "form.이름처럼 named getter로 요소에 닿는 경로"를 미뤘다 | `<input name="action">`이 있으면 `form.action`이 원래 IDL 속성 대신 input 요소인 것(`'action' in HTMLFormElement.prototype`인데도), `name="id"`이면 `form.id`도 바뀌는 것. window의 이름 접근과 달리 form은 내장 프로퍼티를 가린다는 대비(WebIDL `[LegacyOverrideBuiltIns]`), `getAttribute`·`form.elements`로 피하는 방법 |
| 5 | DOMException | `structured-clone`이 DataCloneError를 이름으로 보이고 DOMException의 직렬화는 다루지 않으며, `dom-manipulation`이 NoModificationAllowedError 인용을, `classlist-style`이 `InvalidCharacterError` 이름을 출력한다. `error-objects`·`structured-clone`·`classlist-style`이 DOMException 자체를, `live-html-collection`이 "잘못된 선택자가 던지는 SyntaxError"를 미뤘다 | `querySelector('<')`가 던지는 오류의 `name`은 `'SyntaxError'`인데 `instanceof SyntaxError`는 false이고 `instanceof DOMException`·`instanceof Error`는 true인 것(DOMException.prototype의 프로토타입이 Error.prototype), `code`(레거시 숫자), 오류 종류는 생성자가 아니라 `name`으로 가려야 하는 것 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `type-coercion`, `number-type`(각 simplifications)
- 2번: `string-replace-split`, `regexp-lastindex`, `match-all`(각 simplifications. 새 페이지가 다루는 메서드 부분만)
- 3번: `equality-operators`, `short-circuit-evaluation`, `type-coercion`, `typeof-operator`, `relational-comparison`(각 simplifications의 document.all 문장)
- 4번: `html-attribute-dom-property`(simplifications). `event-handler-scope` 예제 1의 `q` 설명에서 거는 역방향 링크는 계획 때 정한다.
- 5번: `error-objects`, `structured-clone`, `classlist-style`, `live-html-collection`(각 simplifications)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | 숫자와 문자열의 변환 규칙: Number('0x10')은 16인데 Number('-0x10')은 왜 NaN일까 | 9장 | `Number('0x10')` 16, `Number('-0x10')` NaN, `parseInt('-0x10')` -16, `Number('0b11')` 3, `Number('1_000')` NaN, `Number('Infinity')` Infinity, `Number('infinity')` NaN, `Number(' 12 \n')` 12, `Number('1e3')` 1000. `String(1e21)` `'1e+21'`, `String(1e20)` `'100000000000000000000'`, `String(1e-7)` `'1e-7'`, `String(0.000001)` `'0.000001'`, `String(-0)` `'0'`, `String(2 ** 53 + 1)` `'9007199254740992'` (Node, 자릿수 후보가 둘이라 예제에서 제외) | ecmascript | 55 (`number-type` 50과 `typeof-operator` 60 사이) | 표 + 퀴즈 | 완료 |
| 2 | 문자열 메서드의 심벌 위임: 'abc'.startsWith(/a/)는 왜 TypeError일까 | 31·33장 | `'abc'.startsWith(/a/)`와 `'a'.includes(/a/)`는 TypeError. `re[Symbol.match] = false`로 바꾼 `/a/`는 `'/a/'.startsWith(re)`가 true. `'abc'.replace({ [Symbol.replace](s, r) { return 'X:' + s + ':' + r } }, 'z')`는 `'X:abc:z'`, `Symbol.split` 메서드를 가진 객체로 `'a-b'.split(obj)`는 `["custom","a-b"]`, `Symbol.search`가 42를 돌려주면 `'abc'.search(obj)`는 42 (Node) | ecmascript | 317 (`match-all` 315와 `spread-destructuring` 320 사이) | 표 + 퀴즈 | 완료 |
| 3 | document.all: typeof가 왜 'undefined'일까 | 책 범위 밖 (7장 typeof·동등 비교, 9장 ToBoolean, 39장 DOM 전제) | `typeof document.all` `'undefined'`, `document.all == null` true, `document.all === undefined` false, `!document.all` true인데 `document.all.length > 0` true, `document.all ?? 'nullish'`는 컬렉션(`[object HTMLAllCollection]`), `document.all?.length > 0` true (Chromium) | browser | 365 (`live-html-collection` 360과 `html-attribute-dom-property` 370 사이) | 표 + 퀴즈 | 완료 |
| 4 | form 컨트롤의 이름 접근: form.action은 왜 input 요소일까 | 39장 (+ 책 범위 밖 WebIDL) | `<form action="/go">` 안에 `<input name="action">`, `<input name="id">`가 있으면 `form.action.tagName` `'INPUT'`, `form.getAttribute('action')` `'/go'`, `form.id.tagName` `'INPUT'`, `form.elements.action === form.action` true, `'action' in HTMLFormElement.prototype` true (Chromium) | browser | 372 (`html-attribute-dom-property` 370과 `classlist-style` 375 사이) | 표 + 퀴즈 | 완료 |
| 5 | DOMException: querySelector('<')의 오류는 왜 SyntaxError의 인스턴스가 아닐까 | 47장 (+ 39장 DOM, 책 범위 밖 WebIDL) | `document.querySelector('<')`가 던진 `e`에서 `e.name` `'SyntaxError'`, `e instanceof SyntaxError` false, `e instanceof DOMException` true, `e instanceof Error` true, `e.code` 12, `Object.prototype.toString.call(e)` `'[object DOMException]'`, `Object.getPrototypeOf(DOMException.prototype) === Error.prototype` true (Chromium) | browser | 473 (`uncaught-exceptions` 472와 `async-generator` 475 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 StringToNumber와 StringNumericLiteral 문법(StrWhiteSpace, NonDecimalIntegerLiteral에 부호가 없음, NumericLiteralSeparator는 StringNumericLiteral에 없음, `Infinity` 토큰), Number::toString(n, 10)의 단계(가장 작은 k를 고르는 조건, 21 ≤ n 경계와 −6 경계)로 설명한다. 단계 번호는 쓰지 않는다.
  - order 55는 `global-object`(205)보다 앞이라 `parseInt`는 뒤 순서 개념이다. 대비로 쓸지, 쓰면 링크 규칙("별도 개념" 또는 링크)을 따를지 정한다. `type-coercion`·`number-type`의 이미 있는 예제는 다시 설명하지 않고 링크한다.
  - 리터럴 `1_000`(NumericLiteralSeparator 허용)과 문자열 `'1_000'`의 차이를 넣을지 정한다. 소스 코드 리터럴과 StringNumericLiteral이 다른 문법이라는 것은 `bigint`의 StringIntegerLiteral 교훈과 같다.
  - `toString(radix)`는 `primitive-methods` 예제 2가 다루므로 radix 10만 다룬다. 출력 문자열은 `JSON.stringify`로 감쌀지(따옴표 표시) 정한다.
- 2번
  - 명세의 String.prototype.replace·split·search·match가 인수가 undefined·null이 아니면 GetMethod(regexp, @@replace 등)로 메서드를 찾아 부르는 단계, IsRegExp(Type이 Object인지 → @@match를 읽어 undefined가 아니면 ToBoolean → 아니면 [[RegExpMatcher]] 유무), startsWith·endsWith·includes의 IsRegExp 검사로 설명한다.
  - `replaceAll`·`matchAll`의 g 검사는 `string-replace-split`·`match-all`로 링크하고 다시 설명하지 않는다. RegExp.prototype[@@replace] 내부(lastIndex 처리)는 다루지 않는다.
  - `match-all` simplifications의 "Symbol.matchAll 메서드를 가진 객체" 경로를 이 페이지 범위에 넣을지 정한다.
  - 표 칸에 `<`·`/`가 들어가는 정규식 리터럴과 객체 리터럴의 MDX 함정(`{` 이스케이프)을 확인한다.
- 3번
  - 명세 부록 B의 [[IsHTMLDDA]] 내부 슬롯(typeof, ToBoolean, IsLooselyEqual의 세 변경)과 WHATWG HTML의 HTMLAllCollection(`[LegacyUnenumerableNamedProperties]`, 레거시 지원 이유)으로 설명한다. ECMAScript가 정한 예외와 호스트가 그 슬롯을 주는 것을 구분한다.
  - `??`·`?.`가 IsUndefined·IsNull이 아니라 슬롯을 무시하는 것은 명세 단계로 확인한다(`short-circuit-evaluation` 링크). `relational-comparison`의 document.all 미룸은 이 페이지가 관계 비교를 실제로 다룰 때만 연결한다.
  - 책 범위 밖 주제임을 도입이나 simplifications에 밝힌다. 독자에게 쓰라고 권하지 않고 "옛 코드의 `if (document.all)` 분기" 같은 맥락만 쓴다.
- 4번
  - WHATWG HTML의 form 요소 named properties(supported property names, past names map), WebIDL `[LegacyOverrideBuiltIns]`와 named properties 판정(legacy platform object의 [[GetOwnProperty]])으로 설명한다. window의 이름 접근은 named properties object가 프로토타입 체인에 있어 자기·프로토타입 프로퍼티를 가리지 못한다는 대비로 `live-html-collection`에 링크한다.
  - 이름을 바꾼 뒤에도 옛 이름으로 닿는 past names map, 같은 이름 컨트롤이 둘이면 RadioNodeList인 것을 넣을지 정한다(실행으로 먼저 확인).
  - `event-handler-scope`(385)는 뒤 순서다. 그 페이지 예제 1의 `q` 설명에서 이 페이지로 역방향 링크를 걸지 정한다.
  - "DOM clobbering" 같은 보안 주제는 용어만 언급할지, 다루지 않는다고 밝힐지 정한다.
- 5번
  - WebIDL의 DOMException 정의(이름 표, 레거시 코드, `[[ErrorData]]`를 가진다는 서술, 인터페이스 프로토타입 객체의 [[Prototype]]이 %Error.prototype%), DOM 표준이 querySelector에 "SyntaxError" DOMException을 던지라고 정하는 것으로 설명한다. ECMAScript의 SyntaxError(NativeError)와 이름만 같은 별개 종류라는 것을 `error-objects` 링크로 보인다.
  - 예제는 `try…catch`로 오류를 받는다. order 473은 `error-handling`(470) 뒤라 쓸 수 있다.
  - `Error.isError(e)`(ES2026판, DOMException에 true인지)는 Chromium 지원 여부를 먼저 확인하고 넣을지 정한다. `realm`·`error-objects`의 신규 API 언급 조건을 따른다.
  - `structured-clone`의 DataCloneError, `classlist-style`의 InvalidCharacterError는 이름만 같은 종류로 링크한다. `new DOMException('m', 'SyntaxError')`로 직접 만드는 것을 넣을지 정한다.

## 결정 (2026-12-03, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 숫자와 문자열의 변환 규칙 → 2 문자열 메서드의 심벌 위임 → 3 document.all → 4 form 컨트롤의 이름 접근 → 5 DOMException.
- order는 초안대로다(55, 317, 365, 372, 473). 각 개념의 세부 범위는 "계획 때 확인할 것"을 따라 계획 때 정한다.

## 보류·제외

- 옵셔널 체이닝의 `?.()`·`?.[]`와 `(a?.b).c`: `short-circuit-evaluation`이 미뤘지만 `?.`의 기본 동작은 그 페이지 예제 5와 흔한 오해 두 개가, 원시 값의 `?.`는 `primitive-methods` 예제 6이 다뤄 남은 범위가 좁다. 예비 후보.
- 클래스 필드 초기화 순서: `class-inheritance`의 "필드 초기화 순서" 절과 예제 7이 다룬다. 제외.
- for...of의 break와 이터레이터의 return: `iterable-for-of` 예제 4가 다룬다. 제외.
- `forEach(async …)`가 기다리지 않는 것: `async-await` 예제(foreach)가 다룬다. 제외.
- Object.freeze가 얕은 것: `property-attributes` 예제(freeze-shallow)가 다룬다. 제외.
- Object.assign과 스프레드의 차이: `spread-destructuring`·`object-literal-proto` 예제가 다룬다. 제외.
- 리스너 중복 등록: `prevent-default-stop-propagation` 예제 7이 다룬다. 제외.
- new.target: `new-operator`·`class-inheritance` 예제가 다룬다. 제외.
- 복합 대입의 평가 순서: `operator-precedence` 예제 6이 다룬다. 제외.
- Shadow DOM, 비트 연산자와 ToInt32: 로드맵 7과 같은 이유로 보류.
- 블록 안 함수 선언, 리스너 옵션, WeakRef, 새 판 기능(이터레이터 헬퍼 등), 논리 대입, eval: 이전 로드맵과 같은 이유로 제외.

## 진행 기록

- 2026-12-02: 로드맵 7 완료 뒤 사용자 요청으로 후보를 추천했다. simplifications의 "다루지 않음" 문장 300개를 주제별로 묶고 겹침을 본문 단위로 확인했으며, 핵심 동작은 Node와 Chromium으로 실행해 확인했다. 사용자가 추천 5개로 초안을 요청했다.
- 2026-12-03: 사용자가 초안의 목록과 order를 그대로 확정했다. 다음은 1번 숫자와 문자열의 변환 규칙(사용자 확인 후 계획).
- 2026-12-03: 1번 `number-string-conversion` 완료(order 55·10번째/94, category fundamentals, ecmascript 예제 7개·퀴즈 7개·결과 표 7행·정리표 11행과 8행·흔한 오해 4개, 시뮬레이터 없음, reviewedAt 2026-12-03). 사용자 결정: parseInt는 한 문장+링크만, 리터럴 대비 3개(구분자·Infinity·레거시 8진 010), 연결 4곳(type-coercion·number-type·bigint simplifications, global-object 본문). 외부 검토 7건을 반영했다(2^63 정확성의 원인, 예제 3 제목, n 정의, Note 1, 용어). 다음은 2번(사용자 확인 후 계획).
- 2026-12-04: 5번 `dom-exception` 완료(order 473·96번째/98, category browser, browser js 예제 7개·퀴즈 7개·결과 표 7행·흔한 오해 3개, 시뮬레이터 없음, 오답 모델 21개는 concept.test가 Chromium에서 실행, reviewedAt 2026-12-04). 사용자 결정: Error.isError 예제 포함, 생성자와 code 예제 포함, structuredClone 복제 제외, 연결 6곳(dom-manipulation의 틀린 문장 수정과 type-checking 포함)과 classlist-style 본문 링크. 사용자 검토 1차 5건(클래스 본문 strict·defineProperty → 예제 7, response.json() → 예제 5 13번 줄, 용어 3곳, code 문장)과 재검토 3건을 반영했다. 로드맵 8의 5개 모두 완료.
