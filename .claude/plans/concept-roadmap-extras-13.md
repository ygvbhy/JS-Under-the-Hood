# 추가 게시글 로드맵 13 (함수 소스 문자열, 새 판 기능 셋, innerText)

- 상태: 승인
- 작성일: 2026-12-15
- 기준: `main` @ `c95c15a`

## 배경

- 추가 게시글 로드맵 12는 2026-12-15 완료했습니다. 완료한 개념은 다음 다섯 개입니다.
  - class extends null `7796745`
  - super 프로퍼티 대입 `c993f68`
  - 배열의 문자열 변환 `9fd8b5e`
  - 정규식 전방·후방 탐색 `30033b3`
  - 제너레이터의 finally `c95c15a`
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-15). 추천 방법은 다음과 같습니다.
  - 책 장 순서를 따라 기존 117개 페이지가 다루지 않는 주제를 떠올리고, 후보마다 `app/concepts` 전체의 본문·예제·`meta.ts`를 다른 표현까지 검색했습니다. 걸린 페이지는 해당 절을 읽어 남은 범위를 판정했습니다.
  - 핵심 동작은 Node 24.23(ECMAScript 후보)과 Playwright Chromium(5번)에서 실행해 확인했습니다. 아래 "실행으로 확인한 결과"는 이 실행의 값입니다. Node vm·strict 접두 확인은 개념별 계획 때 합니다.
  - 추천 때 이전 로드맵의 `## 보류·제외`를 대조하지 않아, 확정 뒤에 1~4번이 이전 결정에 걸린다는 것을 발견하고 사용자에게 다시 물었습니다(아래 "결정").
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 함수의 toString | 없음. `function-name`·`function-definitions`·`class-basics`·`arrow-functions`는 `Function.prototype.toString`을 다루지 않는다 | 사용자 정의 함수·클래스·화살표 함수는 소스 텍스트(주석·공백 포함)를 그대로 돌려주는 것, 내장 함수와 bind 함수는 NativeFunction 형식(`[native code]`), 함수가 아닌 값에 부르면 TypeError |
| 2 | 이터레이터 헬퍼 | `iterable-for-of` meta가 "이터레이터 헬퍼(Iterator.prototype.map 등)와 전역 Iterator는 ES2025에 추가되어 책 범위 밖이라 다루지 않습니다"라고 미뤘다. `match-all` meta는 matchAll 이터레이터가 헬퍼를 쓸 수 있다는 것만 밝히고 다루지 않는다 | 헬퍼가 지연 평가라 `map`만 부르면 원래 이터레이터를 읽지 않는 것, 값을 하나씩 당겨 `gen → map`이 번갈아 실행되는 것, `take`가 다 채우면 원래 이터레이터의 `return()`을 불러 닫는 것, 배열 메서드와의 차이 |
| 3 | Object.groupBy와 Map.groupBy | `set-map` meta가 "ES2024판의 Map.groupBy … 책 범위 밖이라 다루지 않습니다", `promise-map-set-subclass` meta가 "ES2024판의 Map.groupBy는 다루지 않습니다"라고 미뤘다. Object.groupBy는 어디에도 없다 | Object.groupBy 결과의 프로토타입이 null(`'hasOwnProperty' in r` false), 키가 프로퍼티 키로 바뀌는 것과 Map.groupBy가 키 값을 그대로(SameValueZero) 쓰는 차이, 키의 삽입 순서 |
| 4 | Set 집합 메서드 | `set-map` meta가 "ES2025판의 Set 메서드(union 등) … 다루지 않습니다", `promise-map-set-subclass`는 union 등이 species를 읽지 않는다는 것만 쓴다 | 인수가 Set이 아니어도 size·has·keys만 있으면 되는 것(set-like), `this`와 인수의 size를 비교해 인수의 `has`를 부를지 `keys`를 돌지 정하는 것, 배열 인수는 size가 없어 TypeError, 결과 순서 |
| 5 | innerText와 textContent | `dom-tree-nodes`의 절 "nodeValue와 textContent"·"textContent 대입은 HTML이 아니다"가 textContent만 다룬다. innerText는 어디에도 없다 | 렌더링된 요소의 innerText는 display:none 요소와 script 내용을 빼고, CSS text-transform을 반영하고, 블록 사이에 줄바꿈을 넣는 것. 렌더링되지 않은(문서에 붙지 않은) 요소의 innerText는 textContent와 같은 결과 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 2번: `iterable-for-of`(이터레이터 헬퍼. 같은 문장의 전역 Iterator·Iterator.prototype 설명은 계획 때 판정), `match-all`(헬퍼를 쓸 수 있다는 문장에 링크를 더할지)
- 3번: `set-map`(Map.groupBy. 같은 문장의 Set 메서드는 4번, getOrInsert는 남김), `promise-map-set-subclass`(Map.groupBy)
- 4번: `set-map`(Set 메서드), `promise-map-set-subclass`(union 등. species를 읽지 않는다는 문장은 남김)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | 함수의 toString: `f.toString()`은 왜 주석까지 그대로 돌려줄까 | 18장 함수와 일급 객체 | `function f(a /* 주석 */ , b) { return a + b; }`의 `f.toString()`은 소스 그대로. `class C { m() {} }`는 `class C { m() {} }`, `(x=>x)`는 `x=>x`. `Math.max.toString()`은 `function max() { [native code] }`, `f.bind(null).toString()`은 V8에서 `function () { [native code] }` | ecmascript | 258 (`function-name` 257과 `array-index-length` 260 사이) | 표 + 퀴즈 | 완료 |
| 2 | 이터레이터 헬퍼: `it.map(f)`는 왜 콜백을 바로 부르지 않을까 | 책 범위 밖(ES2025, 34장 이터러블 전제) | (계획 때 제너레이터 대신 직접 만든 이터레이터로 바꿈 — 제너레이터가 뒤 순서) `counter(3).map(f)`만 부르면 출력 없음, next마다 `next 1 / map 1`. 무한 이터레이터의 `take(2)`는 두 값을 내준 뒤 다음 next에서 원본의 return을 부름 | ecmascript | 311 (`iterable-for-of` 310과 `match-all` 315 사이) | 표 + 퀴즈 | 완료 |
| 3 | Object.groupBy와 Map.groupBy: Object.groupBy의 결과에는 왜 hasOwnProperty가 없을까 | 책 범위 밖(ES2024, 37장 Map 전제) | `Object.groupBy([1, 2, 3], x => x % 2 ? 'odd' : 'even')`의 프로토타입은 null, `'hasOwnProperty' in r` false, `JSON.stringify(r)`은 `{"odd":[1,3],"even":[2]}`. `Map.groupBy` 같은 입력의 키 순서 `["odd","even"]` | ecmascript | 331 (`set-map` 330 뒤) | 표 + 퀴즈 | 완료 |
| 4 | Set 집합 메서드: `a.difference(b)`는 왜 b가 작으면 has 대신 keys를 부를까 | 책 범위 밖(ES2025, 37장 Set 전제) | `a = new Set([1, 2, 3])`. size 10인 set-like `b`면 `has 1 / has 2 / has 3`, size 1이면 `keys`만 불리고 둘 다 결과 `[1,3]`. `a.union([4])`는 TypeError | ecmascript | 332 (3번 뒤, `script-async-defer` 340 앞) | 표 + 퀴즈 | 완료 |
| 5 | innerText와 textContent: innerText는 왜 display:none 요소의 글자를 뺄까 | 39장 DOM(+ 책 범위 밖 HTML 렌더링 규칙) | `<div>보임<span style="display:none">숨김</span><span class=up>abc</span><p>줄</p><script>/*s*/</script></div>`(`.up`은 uppercase)의 textContent는 `"보임숨김abc\n줄/*s*/"`, innerText는 `"보임ABC\n\n줄"`. 문서에 붙이지 않은 요소의 innerText는 `"숨김보임"`. input의 `value` 대입은 input·change 이벤트 0회(예비 후보 메모) | browser | 371 (`html-attribute-dom-property` 370과 `form-named-access` 372 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 Function.prototype.toString(ECMAScript 함수 객체이면 [[SourceText]], 내장 함수·bound 함수 등은 NativeFunction 문법에 맞는 구현 정의 문자열, 호출 가능하지 않으면 TypeError)과 [[SourceText]]를 정하는 단계(함수를 만드는 단계가 그 함수의 소스 텍스트를 정함)로 설명한다.
  - bound 함수의 문자열은 V8 실측(`function () { [native code] }`)과 명세가 요구하는 범위(NativeFunction 문법, 이름 부분)를 구별한다. 명세가 정하지 않는 부분은 단정하지 않는다.
  - 메서드 축약·getter·계산된 키·클래스 필드가 있는 클래스·`new Function`으로 만든 함수의 소스 텍스트를 넣을지 정한다(`function-definitions`와 겹치지 않게).
  - 로드맵 10에서 "한 페이지로 작다"고 보류했던 주제이므로 예제가 한 페이지를 채우는지 계획 때 판정한다.
- 2번
  - 명세(ES2025)의 Iterator.prototype.map·filter·take·drop·flatMap·toArray 등과 IteratorHelper 객체(제너레이터처럼 next가 불릴 때 한 단계씩 진행), take가 한도에 이르면 IteratorClose로 원래 이터레이터를 닫는 단계로 설명한다.
  - `iterable-for-of`의 이터레이터 프로토콜과 `generator`의 지연 실행을 링크하고 다시 설명하지 않는다. 전역 `Iterator`와 `Iterator.from`을 넣을지 정한다.
  - 배열의 map과 결과·실행 순서를 대비하는 예제를 둔다(순서 주장은 다른 모델을 배제하는 출력으로).
- 3번
  - 명세(ES2024)의 GroupBy(키 강제가 property면 ToPropertyKey, zero면 -0을 +0으로), Object.groupBy(OrdinaryObjectCreate(null)), Map.groupBy로 설명한다.
  - 장 순서상 Map(37장) 뒤에 두므로 Object.groupBy와 Map.groupBy를 한 페이지로 다룬다. 프로토타입이 null인 객체의 결과(`toString` 없음, 템플릿 문자열 TypeError 등)는 `prototype-chain`·`to-primitive`를 링크한다.
  - 콜백의 두 번째 인수(인덱스), 이터러블 입력(문자열 등)을 넣을지 정한다.
- 4번
  - 명세(ES2025)의 GetSetRecord(size를 ToNumber·NaN이면 TypeError, has·keys가 호출 가능해야 함), union·intersection·difference·symmetricDifference·isSubsetOf·isSupersetOf·isDisjointFrom의 size 비교 분기로 설명한다.
  - 결과 순서(intersection이 어느 쪽 순서를 따르는지 등)를 실행과 명세로 확인한다.
  - `set-map`의 SameValueZero는 링크하고, `promise-map-set-subclass`의 species 문장과 겹치지 않게 한다.
- 5번
  - WHATWG HTML의 innerText getter(being rendered가 아니면 textContent와 같은 결과, rendered text collection steps, required line break count)로 설명한다. 렌더링 세부는 Chromium 실측과 표준 단계를 함께 쓰고, 표준이 정하지 않는 부분은 단정하지 않는다.
  - `dom-tree-nodes`의 textContent 절을 링크하고 다시 설명하지 않는다. innerText 대입(setter)과 outerText를 넣을지 정한다.
  - 브라우저 예제의 레이아웃 의존(폰트 등)이 출력에 섞이지 않게 입력을 고른다.

## 결정 (2026-12-15, 사용자 확정)

- 목록 5개와 순서를 추천대로 확정했다: 1 함수의 toString → 2 이터레이터 헬퍼 → 3 Object.groupBy와 Map.groupBy → 4 Set 집합 메서드 → 5 innerText와 textContent.
- 로드맵 5부터 이어 온 "책 범위 밖의 새 판 기능(이터레이터 헬퍼·Set 메서드·Map.groupBy 등)은 제외" 원칙을 이번 로드맵에서 해제했다(사용자 결정). 2~4번은 해당 판(ES2024·ES2025)을 명시하고 책 범위 밖임을 `meta.simplifications`나 본문에 밝힌다.
- 로드맵 10에서 "한 페이지로 작다"고 보류한 `Function.prototype.toString`의 보류도 해제했다(1번).
- order는 추천대로다(258, 311, 331, 332, 371). 각 개념의 세부 범위는 "계획 때 확인할 것"을 따라 계획 때 정한다.

## 보류·제외

- 코드로 `input.value`를 바꾸면 input·change 이벤트가 일어나지 않음(40장, Chromium에서 0회 확인): 예비 후보.
- with 문, `Symbol.toStringTag`로 태그를 정한 내장 객체: 로드맵 12와 같이 예비 후보.
- 함수의 length: `default-parameters`의 절 "함수의 length"와 예제 6이 다룬다. 제외.
- 기본 sort와 toSorted·toSpliced·with: `array-method-pitfalls`가 다룬다. 제외.
- 결합 문자와 normalize: `string-utf16`의 절 "같아 보여도 다른 문자열: 결합 문자와 normalize"와 예제 4가 다룬다. 제외.
- 같은 리스너를 두 번 등록, once·passive: `prevent-default-stop-propagation` 예제 7·8이 다룬다. 제외.
- Object.assign과 setter: `spread-destructuring` 예제 3과 `object-literal-proto` 예제 5가 다룬다. 제외.
- `click()`의 동기 실행과 마이크로태스크: `event-loop`·`microtask-queue`의 시나리오가 다룬다. 제외.
- 레이블: `switch-break-continue`의 절 "레이블"과 예제 7이 다룬다. 제외.
- 정규식의 빈 반복 규칙 등, 배열 length의 writable이 false인 경우, async 제너레이터 안의 yield*, 블록 안 함수 선언, WeakRef, Promise.withResolvers·Promise.try, 논리 대입, eval, delete의 실패, Intl, Shadow DOM, Trusted Types, 숫자 비트 배치·DataView, 꼬리 호출: 이전 로드맵과 같은 이유로 보류·제외(새 판 기능 중 위 2~4번 외의 것은 개별로 다시 판정한다).

## 진행 기록

- 2026-12-15: 로드맵 13 확정(사용자 결정으로 새 판 기능 제외 원칙과 toString 보류 해제). 다음은 1번 함수의 toString(사용자 확인 후 계획).
- 2026-12-15: 1번 `function-tostring` 완료(계획 `.claude/plans/function-tostring.md`, reviewedAt 2026-12-15). 제목은 초안 그대로 order 258. 예제 6개와 오답 모델 14개, 결과 표·비교 표(10행)로 toString이 함수를 만들 때 정해진 소스 텍스트(그 함수를 정의한 문법이 가리킨 글자 범위)를 그대로 돌려주고, name과 따로 정해지며, 클래스는 클래스 전체·static 메서드에는 static이 없고, 소스 텍스트가 없는 내장 함수와 bind 함수는 NativeFunction 문법의 문자열(내장 함수의 이름 부분은 [[InitialName]])을, Function 생성자는 조립한 소스를 돌려준다는 것을 보였다. 계획 검토로 기본 생성자 반례("내장 함수는 native code" 일반화 금지), getter의 get, name을 바꿔도 max인 예제 4 줄을 더했고 function-name meta의 [[InitialName]] 미룸 문장을 링크로 좁혔다. 리뷰로 모델 2A·1A·예제 4의 원인 문장과 summary 일반화를, 외부 검토로 NativeFunction 이름 부분의 get/set 접두, 모델 1A 정리 규칙, Function 생성자 문장을 고쳤다. 외부 검토의 공백 표시 지적으로 공통 CSS에서 인라인 code의 연속 공백을 보존하게 했다(사용자 결정, strict-mode·string-replace-split·optional-chaining 마크업 정리, 전체 e2e). 다음은 2번 이터레이터 헬퍼(사용자 확인 후 계획).
- 2026-12-16: 2번 `iterator-helpers` 완료(계획 `.claude/plans/iterator-helpers.md`, reviewedAt 2026-12-16). 제목은 `g().map(f)` → `it.map(f)`(장 순서상 제너레이터 대신 `Object.setPrototypeOf(..., Iterator.prototype)`로 만든 이터레이터), order 311·80번째/120. 예제 7개·오답 모델 12개·결과 표·메서드 비교 표(11행)로 map·filter·take가 부를 때 값을 꺼내지 않고 결과의 next가 불릴 때 필요한 만큼 꺼내는 것, 값이 하나씩 체인을 지나가는 것, take가 한도를 채운 뒤 다음 next에서 원본을 닫는 것(return이 없으면 닫아도 그대로, 원본이 먼저 끝나면 닫지 않음), break·return()·find가 원본까지 닫는 것, 헬퍼가 Iterator.prototype에 있고 Iterator.from이 체인을 보고 감싸는 것을 보였다. 계획 검토로 "부를 때 아무것도 하지 않는다"(GetIteratorDirect가 next를 읽음)를 고쳤고, 리뷰 High 8건(헬퍼/헬퍼 결과 용어, filter·take 일반화, JSON 링크, 닫는다 정의 충돌 등)과 외부 검토 3회(인수 검사 실패 시 닫기·Node 22.23 차이, return 결과 TypeError, some·every 조건, Iterator.from 조건)를 반영했다. iterable-for-of·match-all·generator(본문 한 문장 포함)의 미룸 문장을 연결했고 async-generator는 그대로 뒀다. 다음은 3번 Object.groupBy와 Map.groupBy(사용자 확인 후 계획).
- 2026-12-17: 3번 `group-by` 완료(계획 `.claude/plans/group-by.md`, reviewedAt 2026-12-17). 제목은 "결과 객체에는" → "Object.groupBy의 결과에는"(Map 결과에는 hasOwnProperty가 읽힘), order 331·86번째/121. 예제 6개·오답 모델 13개·결과 표·비교 표(9행)로 Object.groupBy가 OrdinaryObjectCreate(null)로 만든 객체에 그룹을 자기 프로퍼티로 담는 것, Object.groupBy는 키를 ToPropertyKey로 바꾸고 Map.groupBy는 -0만 +0으로 바꿔 SameValue로 묶는 것, 그룹은 키가 처음 나온 순서로 생기지만 Object 쪽 키 목록은 배열 인덱스 모양 키가 앞에 오는 것, 이터러블을 이터레이터로 돌고 콜백에 값과 순번만 넘기는 것, Map 하위 클래스에서 불러도 Map을 돌려주는 것을 보였다. 계획 검토로 로드맵의 "Map.groupBy는 키를 그대로(SameValueZero)"를 바로잡았고, 리뷰 High 7건("일반 객체" 용어, 객체·배열 키 일반화, 미룸 범위 등)과 외부 검토 Low 4건(Array.from 조건, 값 목록과 CreateArrayFromList, 대역 객체 모델 치환, 열거 가능한 자기 프로퍼티)을 반영했다. set-map·promise-map-set-subclass(본문 한 문장 포함)의 미룸 문장을 연결했다. 다음은 4번 Set 집합 메서드(사용자 확인 후 계획).
- 2026-12-18: 4번 `set-methods` 완료(계획 `.claude/plans/set-methods.md`, reviewedAt 2026-12-18). 제목은 가제 그대로, order 332·87번째/122. 예제 5개·오답 모델 13개·결과 표·일곱 메서드 비교 표(7행)로 인수는 size·has·keys를 가진 객체면 되고(Map은 받고 배열은 TypeError), GetSetRecord가 객체 검사 뒤 size·has·keys를 차례로 읽으며 하나씩 검사하는 것, difference·intersection·isDisjointFrom이 원래 Set의 원소 수와 인수의 size 값을 비교해 has와 keys 중 하나를 고르는 것(같으면 has), intersection 결과 순서가 분기에 따라 바뀌는 것, isSubsetOf·isSupersetOf가 size만으로 false를 정하기도 하는 것을 보였다. 계획 검토로 "일곱 메서드 모두 새 Set"(넷만)과 "먼저 모두 읽고 검사"(하나씩)를 바로잡았고, 리뷰 High 6건과 외부 검토 2회(메서드 정의·symmetricDifference 처리, size가 어긋나면 틀린 답, size 변환과 Infinity로 "소수점 아래를 버린 값이 음수이면 RangeError", 줄 구분자 ` | `)를 반영했다. 제안서의 설계 이유는 groupBy 때와 같이 넣지 않음(사용자 결정). set-map·promise-map-set-subclass(본문 한 문장 포함)의 미룸 문장을 연결했다. 다음은 5번 innerText와 textContent(사용자 확인 후 계획).
- 2026-12-22: 5번 `inner-text` 완료(계획 `.claude/plans/inner-text.md`, reviewedAt 2026-12-22). 제목은 "display:none 요소의 글자" → "display:none인 후손의 글자"(읽는 요소 자신이 display:none이면 글자가 빠지지 않음), order 371·93번째/123. 예제 6개·오답 모델 22개·결과 표·두 프로퍼티 비교 표(12행)로 그려지는 요소의 innerText가 표준의 rendered text collection steps로 글자를 모으는 것, 그려지지 않는 요소에서는 textContent와 같은 것, opacity·visibility·display의 차이, 블록 1개·p 2개의 줄바꿈 요구에서 큰 값만 남는 것, white-space 처리, 대입하면 줄바꿈이 br이 되는 것을 보인다. innerText 대입은 넣고 outerText는 뺐다. 로드맵 13 완료.
