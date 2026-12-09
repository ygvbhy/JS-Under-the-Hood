# 추가 게시글 로드맵 10 (미뤄 둔 주제 5개)

- 상태: 승인
- 작성일: 2026-12-07
- 기준: `main` @ `3c90bdd`

## 배경

- 추가 게시글 로드맵 9는 2026-12-07 완료했습니다. 완료한 개념은 다음 다섯 개입니다.
  - 숫자의 한계값 `4290a55`
  - 클래스의 계산된 키 `f279112`
  - 프로토타입 바꾸기 `70fc034`
  - TypedArray `2bff40a`
  - Promise와 Map·Set의 상속 `3c90bdd`
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-07). 추천 방법은 다음과 같습니다.
  - 기존 103개 페이지의 `meta.simplifications`에서 "다루지 않습니다", "별도 개념", "범위 밖"이라고 밝히고 다른 개념을 가리키지 않는 문장 284개를 모아 주제별로 묶었습니다.
  - 이전 로드맵(5~9)의 보류·제외 목록에 있는 주제는 다시 넣지 않았습니다. 예외로 로드맵 9의 "예비 후보"(문자열 이스케이프)는 다시 넣었습니다.
  - 후보마다 `app/concepts` 전체의 본문(`content.mdx`)과 예제를 다른 표현까지 검색했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 `tests/helpers/run-example.ts`(Node v24.23.0 vm)로 실행해 확인했습니다. 아래 "실행으로 확인한 결과"는 이 실행의 값입니다. 하위 에이전트가 예상한 할당 디스트럭처링 순서(`src v0 v1 tgt0 tgt1`)는 실행 결과(`src tgt0 v0 tgt1 v1`)와 달라서 실행 결과를 적었습니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 옵셔널 체이닝의 `?.[]`·`?.()`·괄호 | `short-circuit-evaluation`이 점 표기 `?.`의 기본 동작과 "바로 왼쪽만 확인"을 다룬다(본문 41-45행, 예제 5, 흔한 오해 2개). `primitive-methods` 예제가 `?.length`만 쓴다. `primitive-methods`가 "?.() 호출 형태와 나머지 식"을, `tagged-templates`가 "옵셔널 체이닝 뒤의 태그드 템플릿(SyntaxError)"을 미뤘다 | `?.[]`·`?.()`, 체인 전체를 건너뛸 때 키 식과 인수가 평가되지 않는 것, `(a?.b).c`로 체인이 끊기는 것, `?.()` 호출의 this, `delete a?.b`, 대입·`new`·태그드 템플릿에 쓰면 SyntaxError인 것 |
| 2 | 문자열 이스케이프 | `data-types`가 줄 잇기만 다루고(본문 127행) "이스케이프 시퀀스는 \n만 씀"이라 미뤘다. `strict-mode`가 "8진수 이스케이프 시퀀스"를 미뤘다. `number-string-conversion` 예제 4는 숫자 리터럴 `010`뿐이고, `tagged-templates`는 태그드 템플릿의 잘못된 이스케이프만 다룬다 | `\x`·`\u`·`\u{}`·한 글자 이스케이프, 정의되지 않은 글자(`'\q'`), 레거시 8진수 이스케이프(`'\101'`, `'\8'`)의 sloppy/strict 차이, `'\0'`의 예외, 항상 SyntaxError인 형태, 템플릿 리터럴에서는 sloppy에서도 SyntaxError인 것 |
| 3 | 클래스 필드의 화살표 함수 | `class-basics`가 필드가 인스턴스 자기 프로퍼티라는 것을(본문 39-41행, 예제), `this-binding`이 떼어 낸 메서드 호출을(일반 객체), `arrow-functions`가 화살표 함수의 this를 다룬다. 클래스 필드의 화살표 함수는 0건. `class-computed-keys`가 "필드 초기화 식 안의 화살표 함수와 this"를 미뤘다 | 필드 초기화 식의 this가 새 인스턴스라 화살표 함수가 그것을 쓰는 것, 인스턴스마다 새 함수라 prototype에 없는 것, 하위 클래스의 `super.필드`가 undefined인 것, 떼어 낸 메서드는 클래스 본문이 strict라 TypeError인 것 |
| 4 | 할당 디스트럭처링의 평가 순서 | `spread-destructuring`의 절 "매개변수, 스왑, 할당 디스트럭처링"과 예제 10이 스왑과 `({x, y} = …)`를 다룬다. 같은 페이지 simplifications가 "프로퍼티를 대상으로 하는 할당 디스트럭처링"을 미뤘다. 이터레이터를 닫는 것은 `iterable-for-of` 예제 9가 다룬다(로드맵 9 제외 항목) | 대입 대상(`o.p`, `arr[i++]`)과 기본값의 평가 순서, 우변 이터레이터에서 값을 꺼내는 것과 대상 평가가 번갈아 일어나는 것, 중간에 예외가 나도 앞 대입이 남는 것 |
| 5 | yield*의 next·throw·return 전달 | `generator`의 절 "yield*로 위임하기"(본문 82-90행)와 예제 8이 값 내보내기와 안쪽 반환값이 yield* 식의 값이 되는 것만 다룬다. `generator`가 "next의 인수를 안쪽에 넘기고 return()·throw()를 전달"을, `async-generator`가 "위임 대상의 return과 throw 처리"를 미뤘다 | 바깥 `next(x)`의 인수가 안쪽으로 가는 것, `throw`·`return`이 안쪽으로 전달되는 것, 안쪽에 `throw`가 없으면 안쪽을 닫고 TypeError인 것, `for…of`로 다시 내보내는 대체 코드와의 차이 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `primitive-methods`(`?.()` 호출 형태), `tagged-templates`(옵셔널 체이닝 뒤의 태그드 템플릿). `short-circuit-evaluation`의 "OptionalChain 문법" 단순화 문장은 새 페이지가 문법 이름을 다룰 때만.
- 2번: `data-types`(이스케이프 시퀀스), `strict-mode`(8진수 이스케이프 시퀀스. 같은 문장의 다른 항목은 남김). `json`의 문자열 이스케이프(QuoteJSONString)는 JSON 쪽이라 연결하지 않음.
- 3번: `class-computed-keys`(필드 초기화 식 안의 화살표 함수와 this)
- 4번: `spread-destructuring`(프로퍼티를 대상으로 하는 할당 디스트럭처링. 같은 문장의 다른 항목은 남김)
- 5번: `generator`, `async-generator`(sync yield*만 다루면 async 쪽은 다루는 부분만)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | 옵셔널 체이닝: a가 null이면 a?.[k()]의 k()는 왜 호출되지 않고 (a?.b).c는 왜 TypeError일까 | 9장 타입 변환과 단축 평가 | `a = null`일 때 `a?.[k()]`, `a?.b.c(k())`는 둘 다 `undefined`이고 `k` 호출 0번. `(a?.b).c`는 TypeError. `q = { fn() { return this === q } }`에서 `q.fn?.()`·`q?.fn()`·`(q?.fn)()`은 true, `(0, q.fn)?.()`는 false. `a?.b = 1`, `new a?.b()`, ``a?.b`x` ``는 모두 SyntaxError(`new Function`으로 확인). `delete a?.b`는 true (Node vm, strict 접두에도 같음) | ecmascript | 195 (`this-binding` 190과 `execution-context` 200 사이, 계획 때 사용자 결정으로 25에서 변경) | 표 + 퀴즈 | 완료 |
| 2 | 문자열 이스케이프: '\101'은 왜 sloppy mode에서는 'A'이고 strict mode에서는 SyntaxError일까 | 6장 데이터 타입(문자열), 20장 strict mode | `'\101'`·`'\x41'`·`'\u{41}'`은 모두 `A`, `'\q' === 'q'` true, `'\u{1F600}'.length` 2. `new Function`으로 sloppy/strict 컴파일: `'\101'` ok/SyntaxError, `'\8'` ok/SyntaxError, `'\0'` ok/ok, `'\x4'` SyntaxError/SyntaxError. 템플릿 `` `\101` ``은 sloppy에서도 SyntaxError (Node vm. 레거시 8진수 이스케이프가 들어간 예제는 strict 접두를 붙이면 실행 자체가 SyntaxError) | ecmascript | 178 (`strict-mode` 177과 `primitive-methods` 180 사이) | 표 + 퀴즈 | 완료 |
| 3 | 클래스 필드의 화살표 함수: 메서드는 떼면 this를 잃는데 필드의 화살표 함수는 왜 안 잃을까 | 25장 클래스, 26장 화살표 함수 | `class Btn { count = 0; inc = () => {…}; dec() {…} }`에서 떼어 낸 `inc()`를 두 번 부르면 `1 2`, 떼어 낸 `dec()`는 TypeError. `Object.hasOwn(b, 'inc')` true, `Object.hasOwn(Btn.prototype, 'inc')` false, `new Btn().inc === b.inc` false, `new Btn().dec === b.dec` true, `b.inc.name` `inc`. 하위 클래스 메서드의 `typeof super.inc`는 `undefined` (Node vm, strict 접두에도 같음) | ecmascript | 251 (`arrow-functions` 250과 `default-parameters` 255 사이) | 표 + 퀴즈 | 완료 |
| 4 | 할당 디스트럭처링: [x, null.z] = [1, 2]는 TypeError인데 x는 왜 이미 1일까 | 36장 디스트럭처링 할당 | `[x, null.z] = [1, 2]`는 TypeError이고 그때 `x`는 1. `({ a: tgt(0).p = d(), b: tgt(1).q } = { a: undefined, b: 2 })`의 기록은 `tgt0 def tgt1`. `[arr[i++], arr[i++]] = ['a', 'b']`는 `["a","b"]`이고 `i` 2. `[tgt(0).a, tgt(1).b] = src()`(우변은 꺼낼 때마다 기록하는 이터러블)의 기록은 `src tgt0 v0 tgt1 v1` (Node vm, strict 접두에도 같음) | ecmascript | 325 (`spread-destructuring` 320과 `set-map` 330 사이) | 표 + 퀴즈 | 완료 |
| 5 | yield*: g.throw()는 왜 안쪽 제너레이터의 catch에서 잡힐까 | 46장 제너레이터와 async/await | `inner`(try 안에서 `a = yield 'i1'`, `yield 'i2'`, catch에서 `yield 'rec'`, finally, `return 'ret'`)에 `r = yield* inner()`로 위임하는 `outer`에 `next('ignored')`, `next('X')`, `throw('E')`, `next()`, `next()`를 부르면 결과는 `i1`, `i2`, `rec`, `o`, done이고 기록은 `got X \| caught E \| fin \| r=ret`. `throw` 메서드가 없고 `return`만 있는 이터레이터에 위임 중 `g.throw(new Error('boom'))`는 TypeError이고 그 전에 `return`이 불림(`closed`) (Node vm, strict 접두에도 같음) | ecmascript | 455 (`generator` 450과 `async-await` 460 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 OptionalExpression·OptionalChain 문법(체인 전체가 하나의 단락 단위), OptionalChainEvaluation과 EvaluateCall의 this 값, 체인 바깥 괄호가 단락을 끊는 것, 정적 의미의 early error(대입 대상·`new`·태그드 템플릿)로 설명한다. `short-circuit-evaluation`의 기본 동작은 링크하고 다시 설명하지 않는다.
  - SyntaxError는 소스 컴파일 단계의 오류라 예제에서 어떻게 보일지(확인용 코드의 `new Function`, eval은 독자용 본문에 쓰지 않음) 정한다.
  - `delete a?.b`, `a?.b++`·구조 분해 대상 같은 경계를 넣을지 정한다. `?.`와 `??` 조합은 `short-circuit-evaluation`과 겹치는지 확인한다.
- 2번
  - 명세의 문자열 리터럴 문법(EscapeSequence, LegacyOctalEscapeSequence, NonOctalDecimalEscapeSequence, `\0`의 조건)과 부록 B의 위치, strict mode early error, 템플릿 리터럴의 NotEscapeSequence와 태그드 템플릿의 차이(`tagged-templates` 링크)로 설명한다. 판 차이(부록 B → 본문 이동 등)가 있는지 판별 사본으로 확인한다.
  - 레거시 8진수 이스케이프를 쓰는 예제는 sloppy 전제라 strict 접두 동일 검사에서 제외되므로, 예제 분리와 `meta.simplifications` 문장을 정한다. `\uXXXX`가 도구 입력에서 실제 문자로 풀리는 함정을 주의한다(메모리 교훈).
  - 줄 잇기와 LF·CR은 `data-types`로 링크하고, 템플릿의 CR LF 정규화를 넣을지 정한다(소스에 실제 CR이 들어가야 함).
  - `\u{}`와 서로게이트 쌍은 `string-utf16`과 겹치는지 확인한다.
- 3번
  - 명세의 ClassFieldDefinitionEvaluation(초기화 식을 메서드처럼 함수로 만들고 this는 새 인스턴스), DefineField, 화살표 함수의 lexical this로 설명한다. 단계 번호는 쓰지 않는다.
  - 필드 초기화 순서는 `class-inheritance`로, 계산된 키는 `class-computed-keys`로, 함수 이름은 `function-name`으로 링크하고 다시 설명하지 않는다.
  - 떼어 낸 메서드의 TypeError는 클래스 본문이 strict라 this가 undefined인 것이므로 `this-binding`·`strict-mode` 연결과 표현을 정한다. 메모리 사용량 같은 성능 서술은 쓰지 않는다(명세가 정하지 않음).
  - 하위 클래스가 같은 이름의 필드를 다시 정의할 때(부모 필드가 먼저 정의되고 덮어씀)와 `super.필드`를 넣을지 정한다.
- 4번
  - 명세의 DestructuringAssignmentEvaluation, IteratorDestructuringAssignmentEvaluation(대상이 패턴이 아니면 대상 참조를 먼저 평가하고 그다음 값을 꺼냄), KeyedDestructuringAssignmentEvaluation(기본값은 값이 undefined일 때만)으로 실행 결과 `src tgt0 v0 tgt1 v1`의 순서를 설명한다. 하위 에이전트의 예상과 달랐던 순서이므로 오답 모델로 넣을지 정한다.
  - 중간 예외 때 이터레이터를 닫는 것은 `iterable-for-of` 예제 9로 링크하고 다시 설명하지 않는다(로드맵 9 제외 항목).
  - 평가 순서 기록 방식은 `operator-precedence`의 방식을 재사용할지 정한다. 기본값 함수의 name은 `function-name`과 겹치지 않게 한다.
- 5번
  - 명세의 yield* 평가(Evaluation of YieldExpression : yield * AssignmentExpression — received가 normal이면 next, throw이면 안쪽 throw를 찾고 없으면 안쪽을 닫은 뒤 TypeError, return이면 안쪽 return)로 설명한다.
  - 안쪽 `return`이 없을 때, 안쪽이 `return`에서 done이 아닌 결과를 돌려줄 때 같은 분기를 넣을지 정한다. async 제너레이터의 `yield*`는 `async-generator` 링크로만 두고 다루지 않는다.
  - `for…of`로 다시 내보내는 대체 코드와의 차이(next 인수 미전달, throw가 바깥으로 나감)를 오답 모델로 실행해 보인다. 이터레이터를 닫는 것은 `iterable-for-of`와 겹치지 않게 한다.

## 결정 (2026-12-07, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 옵셔널 체이닝 → 2 문자열 이스케이프 → 3 클래스 필드의 화살표 함수 → 4 할당 디스트럭처링 → 5 yield*.
- order는 초안대로다(25, 178, 251, 325, 455). 각 개념의 세부 범위는 "계획 때 확인할 것"을 따라 계획 때 정한다.

## 보류·제외

- with 문: `event-handler-scope`가 객체 환경 레코드와 `Symbol.unscopables`(예제 6)를 다뤄 남은 범위가 with 문 자체의 대입·선언 규칙이다. 예제 전체가 sloppy 전제(strict 접두를 붙이면 SyntaxError)라 예비 후보.
- 숫자의 비트 연산(ToInt32): `type-coercion`·`operator-precedence`·`bigint`가 미뤘고 겹침이 거의 없다. 로드맵 7~9에서 책이 다루지 않는 범위라 보류했다. 예비 후보.
- AbortController: `fetch`가 "중단 예제가 없다"며 미뤘다. 이미 이행된 뒤 `abort()`의 동작이 Chromium과 표준에서 갈릴 수 있어 실행 판정이 필요하다. 예비 후보.
- Proxy의 함수 트랩(apply·construct): `proxy-reflect`가 미뤘다. 책 범위 밖이고 쓰임이 적어 예비 후보.
- 할당 외 디스트럭처링(for…of 머리·catch 매개변수·계산된 키 패턴): 4번에서 범위를 정할 때 함께 판단한다.
- 숫자 비트 배치(부호·지수·가수, DataView): `number-limits`가 명세 Note를 이유로 미뤘다. 보류.
- `Function.prototype.toString`: 남은 범위는 있지만 한 페이지로 작다. 보류.
- 재귀 깊이 한계, 서머타임 전환, `Date.parse`의 비표준 문자열: 명세가 결과를 정하지 않거나 구현·시간대 의존이라 제외.
- Shadow DOM, Trusted Types, 렌더링 세부, 백그라운드 탭 타이머: 호스트 구현 의존이거나 틈새라 제외.
- 블록 안 함수 선언, 리스너 옵션, WeakRef, 새 판 기능(이터레이터 헬퍼·Set 메서드·Map.groupBy·Float16Array·Uint8Array.fromBase64·resizable ArrayBuffer), 논리 대입, eval, delete의 실패, SameValueZero, Intl: 이전 로드맵과 같은 이유로 제외.
- 이미 다룬 주제(레거시 8진수 리터럴, normalize와 짝 없는 서로게이트, for…in 열거 순서, ES 모듈 순환, await 직렬·병렬, Symbol.species): 제외.

## 진행 기록

- 2026-12-07: 로드맵 9 완료 뒤 사용자 요청으로 후보를 추천했다. 다음 순서로 진행했다.
  - simplifications의 "다루지 않음" 문장 284개를 주제별로 묶었다.
  - 이전 로드맵의 보류·제외 주제를 뺐다(예비 후보는 다시 넣음).
  - 겹침을 본문 단위로 확인했다.
  - 핵심 동작은 Node vm으로 실행해 확인했다.
  - 사용자가 추천 5개로 초안을 요청했다.
- 2026-12-07: 사용자가 초안의 목록과 order를 그대로 확정했다. 다음은 1번 옵셔널 체이닝(사용자 확인 후 계획).
- 2026-12-08: 1번 `optional-chaining` 완료(계획 `.claude/plans/optional-chaining.md`, reviewedAt 2026-12-08). 계획 때 사용자 결정으로 order를 195로 옮기고 제목에 "a가 null이면" 조건을 넣었으며, operator-precedence 본문의 미룸 문장도 연결했다. 사용자 검토로 `new` 범위를 "인수 목록 사이의 생성자 식"(인수 목록 생략 포함)으로 넓히고, 체인 중간 값이 `undefined`인 경우를 넣었다. 다음은 2번 문자열 이스케이프(사용자 확인 후 계획).
- 2026-12-08: 2번 `string-escapes` 완료(계획 `.claude/plans/string-escapes.md`, 201627c, 후속 정리 e500372, reviewedAt 2026-12-08). 다음은 3번 클래스 필드의 화살표 함수(사용자 확인 후 계획).
- 2026-12-09: 3번 `class-field-arrow-functions` 완료(계획 `.claude/plans/class-field-arrow-functions.md`, reviewedAt 2026-12-09). 범위를 인스턴스 필드로 한정하고 static 필드는 simplifications로 미뤘다. 외부 검토 2회로 Object.keys 이유, "객체 없이 부르면" 한정, 최상위 this의 실행 방식 차이(es-modules 링크), "같은 키로 다시 정의"를 반영했다. class-computed-keys의 미룸 문장을 연결했다. 다음은 4번 할당 디스트럭처링(사용자 확인 후 계획).
- 2026-12-09: 4번 `destructuring-assignment` 완료(계획 `.claude/plans/destructuring-assignment.md`, reviewedAt 2026-12-09). 초안 제목 그대로 order 325. 결과는 기록 문자열로 보이고 오답 모델 10개를 치환 실행해 대조했다. Node 24(V8)가 객체 패턴의 null 확인 전에 프로퍼티 접근식 대상을 먼저 평가하는 차이는 사용자 결정으로 simplifications에 한 문장으로 밝혔다. 외부 검토 2회로 정리표 단계, "끝났다" 정의, null 대상 범위, 엔진 차이 조건을 반영했다. spread-destructuring과 operator-precedence의 미룸 문장을 연결했다. 다음은 5번 yield*(사용자 확인 후 계획).
- 2026-12-09: 5번 `yield-star` 완료(계획 `.claude/plans/yield-star.md`, reviewedAt 2026-12-09). 초안 제목 그대로 order 455. 예제 6개와 오답 모델 10개, 탐침 12개로 next·throw·return 전달과 메서드가 없을 때(throw는 닫은 뒤 TypeError, return은 yield* 자리에서 바로 return), for...of 재전달과의 차이를 보였다. 계획 검토로 return 분기를 "yield* 자리에서 return이 진행된다"로 정했고, 리뷰·외부 검토로 catch·for...of 닫기 조건과 확인용 코드 문맥을 보완했다. generator의 미룸 문장을 연결했다. async 제너레이터의 yield*는 다루지 않는다. 로드맵 10 완료.
