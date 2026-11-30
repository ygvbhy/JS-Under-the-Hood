# static과 private의 상속(static-private-inheritance) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-11-27
- 기준: `main` @ `1f9a599`

## 0. 요약
- 목적: "서브클래스에서 static private 필드를 읽으면 왜 TypeError일까"를 묻는 `static-private-inheritance` 페이지를 추가한다(order 247, 학습 순서 38번째/85, ecmascript, category objects). private 요소는 객체 자신의 [[PrivateElements]]에서만 찾는다는 명세(PrivateElementFind)로 static private·인스턴스 private의 상속, private 메서드, `#x in`, static 블록을 설명하고 Node 실행으로 보인다.
- 범위: 새 개념 폴더(ecmascript 예제 6개, 퀴즈 6개, 결과 표 6행, private 요소 위치 표 5행, 흔한 오해 4개, 시뮬레이터 없음)와 class-basics·class-accessors·class-inheritance simplifications 연결. 38번째 이후 순위 +1, 홈 '객체' 검색 21→22, e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: "static private도 체인으로 상속된다/서브클래스가 복사본을 받는다", "인스턴스 private도 서브클래스에서 안 된다", "private 메서드는 프로토타입의 숨은 프로퍼티", "`#x in`은 instanceof와 같다", "static 블록은 상속할 때마다 실행된다" 같은 틀린 모델을 심을 수 있다.
- 복잡도: 중간 · Consensus: 수행 (Architect REVISE: MEDIUM 2·LOW 3, Critic REVISE: MEDIUM 4·LOW 3 → 예제 1에 this 탐침, 예제 4·6에서 27장 배열 메서드 제거, 잡히지 않은 예외 문구·스택 줄 단언, class-accessors 연결 범위 확정, 링크 문구 관례, 확인 코드 보강)
- 미확정: 없음

## 1. 요구사항
- 로드맵(`.claude/plans/concept-roadmap-extras-6.md` 1번, 2026-11-27 사용자 확정): 제목 "static과 private의 상속: 서브클래스에서 static private 필드를 읽으면 왜 TypeError일까", 25장, order 247(`class-accessors` 245와 `arrow-functions` 250 사이), ecmascript, 표 + 퀴즈.
- 사용자 선택(2026-11-27):
  - 핵심: 서브클래스를 `this`로 부른 static 메서드에서 `this.#count`가 TypeError, 클래스 이름 `Counter.#count`로 쓰면 서브클래스와 같은 값을 공유.
  - 추가 4개 모두: 인스턴스 private의 상속 대비, private 메서드, `#x in` 브랜드 검사, static 블록.
  - 시뮬레이터 없음(표 + 퀴즈).
- 유지할 동작: 기존 84개 페이지 내용·순서(38번째 이후 +1 외), 공통 코드.
- 제외 범위: private 접근자 자체(`class-accessors`가 다룸), private 이름의 문법 오류(클래스 밖 사용, 중복 선언, `delete this.#x`, 선언하지 않은 이름 — 모두 SyntaxError), 계산된 이름, 데코레이터·`accessor`, 서브클래스별 상태를 두는 다른 방법(WeakMap 등), 다른 realm, 브라우저의 HostEnsureCanAddPrivateElement, 필드 초기화 순서 세부(`class-inheritance`가 다룸), Proxy(`proxy-reflect`가 다룸).

## 2. 사실과 추정
### 사실 (코드·실행·명세에서 확인)
- 순위: order가 247보다 작은 개념 37개 → 38번째/85. 이전 `class-accessors`(245, 37번째), 다음 `arrow-functions`(250, 38→39번째). `tests/e2e/navigation.spec.ts:276-320`이 class-accessors의 다음·arrow-functions의 이전 링크와 '학습 순서 38 / 84'(296줄)를 고정한다.
- 홈 '객체' 검색: `filterConcepts`는 title·summary·tags 부분 문자열. 지금 21개(`tests/e2e/navigation.spec.ts:36,51,112`), 순위 목록 119-141줄 `['4','13','23','24','25','26','28','29','31','33','35','36','41','54','55','56','58','59','70','78','81']`. summary에 "클래스 객체"가 있어 22개, 목록 `['4','13','23','24','25','26','28','29','31','33','35','36','38','42','55','56','57','59','60','71','79','82']`(구현 때 listConcepts로 다시 계산해 확인).
- 개념 수 84 고정: `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`(카드 수 97·165줄, '84번째' 105줄, 각 블록 '/ 84'), `tests/e2e/responsive.spec.ts`(홈 카드 수). 5d12ca4 diff와 같은 자리.
- 등록 패턴(5d12ca4와 같음): `tests/e2e/helpers.ts`(PATH 상수), `tests/e2e/a11y.spec.ts`(개념 페이지 케이스, `'정답 확인'` 버튼 대기), `tests/e2e/responsive.spec.ts`(표 region 가로 스크롤), `tests/build/build-output.test.ts:1715` 형식 블록(details 수·정답 문자열), `docs/content-guide.md` 경로 목록. route.tsx는 `app/concepts/proxy-reflect/route.tsx`와 같다.
- 겹침(본문 확인):
  - `class-basics/content.mdx:39-49`: 인스턴스 필드와 static 필드의 위치, private 필드가 프로퍼티가 아니고 Private Name이라는 것, 클래스 밖 `w.#balance` SyntaxError. 예제 6 `class-name-binding`이 클래스 안의 클래스 이름 바인딩을 다룬다.
  - `class-accessors/content.mdx:45-47`: private 접근자는 체인으로 찾지 않는다(PrivateElementFind, `Object.create(p)`·`P.prototype`에서 TypeError), PrivateMethodOrAccessorAdd와 NOTE. 예제 `static-accessor`가 static public 접근자가 생성자 쪽 체인으로 찾아지고 setter의 `this._n = x`가 서브클래스에 자기 프로퍼티를 만든다는 것을 다룬다.
  - `class-inheritance/content.mdx:12,40-44`: 생성자 쪽 체인(`Object.getPrototypeOf(Cat) === Animal`), 파생 클래스 필드가 super() 뒤 InitializeInstanceElements로 초기화.
  - `#x in`·static 블록·private 메서드는 본문 grep 0건.
- 미뤄 둔 문장(연결 대상):
  - `app/concepts/class-basics/meta.ts:106` "private 메서드, static 블록, `#x in obj` 검사, 필드 초기화 순서의 세부, 계산된 메서드 이름은 다루지 않습니다."
  - `app/concepts/class-accessors/meta.ts:105` "…static 블록, static private 요소(필드·접근자) 전반(서브클래스를 this로 읽으면 TypeError가 되는 경우 포함), `#v in obj` 검사는 다루지 않습니다."
  - `app/concepts/class-inheritance/meta.ts:110` "…private 필드의 상속은 다루지 않습니다."
  - `arguments-object`의 "static 블록의 arguments"는 새 페이지가 다루지 않으므로 연결하지 않는다.
- 선수 개념·문법 order: prototype-chain 170(Object.create·instanceof·Object.getPrototypeOf), property-order 175(Object.getOwnPropertyNames 예제 선례), this-binding 190(메서드 호출의 this), class-basics 230, class-inheritance 240, class-accessors 245(private 접근자, `e.name` 선례 `class-accessors/examples/private-accessor.js`). 247보다 뒤: 화살표 함수 250(예제에 쓰지 않음), function-name 257(`e.constructor.name` 대신 `e.name`), try…catch(error-handling 470, simplifications에 밝힘), proxy-reflect 307.
- 명세(초안과 ES2026 단일 페이지에서 앵커 모두 확인, 2026-11-27): `sec-privateelementfind`, `sec-privateget`, `sec-privateset`, `sec-privatefieldadd`, `sec-privatemethodoraccessoradd`, `sec-initializeinstanceelements`, `sec-definefield`, `sec-runtime-semantics-classdefinitionevaluation`, `sec-runtime-semantics-classstaticblockdefinitionevaluation`, `sec-relational-operators-runtime-semantics-evaluation`, `sec-super-keyword-runtime-semantics-evaluation`.
  - PrivateElementFind: obj.[[PrivateElements]]에 그 Private Name 항목이 있으면 돌려주고 없으면 empty. PrivateGet은 empty면 TypeError, PrivateSet은 empty면 TypeError이고 항목 종류가 method면 TypeError.
  - ClassDefinitionEvaluation 끝: static private 메서드마다 PrivateMethodOrAccessorAdd(F, method), 그다음 staticElements를 소스 순서대로 — 필드면 DefineField(F, …), static 블록이면 Call(블록 함수, F). 곧 static private 요소는 클래스 객체 F에만 더해지고, static 블록의 this는 F다.
  - InitializeInstanceElements(obj, ctor): ctor.[[PrivateMethods]]를 PrivateMethodOrAccessorAdd로, ctor.[[Fields]]를 DefineField로 obj에 더한다. 기반 클래스는 [[Construct]]에서, 파생 클래스는 SuperCall이 this를 바인딩한 뒤 부른다(`class-inheritance`가 다룬 경로). 그래서 `new Child()`가 만든 객체에는 Base의 [[Construct]]가 Base의 private 요소를 더한다.
  - `#x in o`(RelationalExpression: PrivateIdentifier in ShiftExpression): 오른쪽이 객체가 아니면 TypeError, PrivateElementFind가 empty면 false, 아니면 true.
  - 인용 가능(두 판에서 글자 같음, PrivateMethodOrAccessorAdd의 NOTE): "The values for private methods and accessors are shared across instances. This operation does not create a new copy of the method or accessor."
- 장 순서 확인: order 247 미만 예제에 `.join(` 0건, `push`는 `class-basics/examples/method-enumerable.js` 한 곳(반환값 미사용). 배열 출력 선례는 `class-basics/examples/fields-static.js`의 `JSON.stringify(Object.keys(a))`.
- Node v24.22.3 vm 실행(8절 예제 원문): 출력은 expectedOutput과 같다. 파일 첫 줄에 `'use strict';`를 붙여도 6개 모두 출력이 같다(클래스 본문은 늘 strict이고 바깥 코드에 sloppy 의존이 없다).
- 오답 모델 치환 실행 결과는 3절 "틀린 모델"과 같다. 잡히지 않은 TypeError의 스택 줄은 메서드 본문(4번 줄)이다.
- 추가 확인(본문·표 근거, 예제 아님): static private 메서드(`static #helper()`)도 `this`가 서브클래스면 TypeError(`H.run()` 'h', `HS.run()` TypeError). 부모의 private 메서드는 서브클래스 인스턴스에서 부를 수 있다(`A.r(new B())` 1). static private 접근자도 같은 TypeError(`C.rd()` 1, `D.rd()` TypeError) — 페이지는 접근자를 다루지 않는다. 서브클래스 인스턴스는 부모의 `#x in` 검사에서 true(`Point.isPoint(new Point3())`, 예제 5에 포함).

### 추정
- 없음

## 3. 구현 전략
- 직전 개념(proxy-reflect)과 같은 구성: 동작 원리 h3 → 예제(파일 import + 퀴즈) → 결과와 이유(줄 기준 문장, 결과 표, 예제별 설명, private 요소 위치 표, 흔한 오해). 시뮬레이터 없음.
- 설명 축은 한 질문이다: "이 private 이름은 지금 `this`(또는 `in`의 오른쪽) 객체 자신의 [[PrivateElements]]에 있는가." 프로퍼티처럼 프로토타입 체인으로 찾지 않으므로, 어느 시점에 어느 객체에 더해지는지(클래스 평가 때 클래스 객체 / 인스턴스를 만들 때 그 객체)가 결과를 정한다.
- static public 필드와 static private 필드를 대비한다. public은 생성자 쪽 체인으로 서브클래스에서도 읽히고(예제 6 둘째 줄 `false 1`), private은 체인을 쓰지 않아 서브클래스에서 실패한다(예제 1).
- 예제는 아래 틀린 모델을 출력으로 배제하도록 짰고, 퀴즈 오답은 그 모델을 예제 원문에 리터럴 치환(횟수 단언)해 실행한 출력이다. 잡히지 않은 예외로 끝나는 모델은 "아무것도 출력하지 않고 N번 줄의 호출에서 TypeError로 멈춘다"로 적는다. N은 원래 예제에서 그 메서드를 부른 줄이다(proxy-reflect의 quizText 형식에 "의 호출"을 더함). 예외가 던져지는 곳은 메서드 본문(스택의 맨 위 4번 줄)이며, concept.test가 이 줄을 단언한다.
- 해법은 "클래스 이름으로 쓰면 TypeError는 사라지지만 서브클래스와 같은 값을 공유한다"까지만 보인다. 서브클래스마다 따로 두는 방법은 범위 밖이고, 필요하면 public static(`class-accessors` 예제 `static-accessor`)을 가리킨다.
- 버린 대안: 시뮬레이터(사용자 선택), 화살표 함수(order 250) 사용, `e.constructor.name`(function-name 257), 배열 메서드 `join`·`push` 반환값(27장, order 247 미만 예제에 선례 없음 — 배열 출력은 `class-basics` 예제 7처럼 `JSON.stringify`, 순서 기록은 문자열 이어 붙이기), 문법 오류 예제(파싱 단계라 스크립트 전체가 실행되지 않음, `class-basics`와 같은 처리), private 접근자 예제(`class-accessors`와 중복).

### 틀린 모델 (실행으로 배제)
- A1 static private도 체인으로 함께 쓴다(예제 1, `++this.#count` → `++Counter.#count` → `1 true true / 2 / 3`)
- A2 서브클래스가 static private의 복사본을 받는다(예제 1, `class Sub extends Counter {}` → Sub에 `static #count = 0`과 같은 inc를 다시 정의 → `1 true true / 1 / 2`)
- B1 클래스 이름으로 써도 서브클래스에는 따로 생긴다(예제 2, Sub에 `static #count = 0`과 `++Sub.#count` inc 정의 → `1 1 2`)
- B2 클래스 이름으로 써도 서브클래스에서는 실패한다(예제 2, `++Counter.#count` → `++this.#count` → 아무것도 출력하지 않고 8번 줄의 호출에서 TypeError로 멈춤, 스택의 맨 위 줄은 메서드 본문 4번 줄)
- C1 서브클래스 인스턴스는 부모의 private 필드를 받지 않는다(예제 3, `class Child extends Base {}` → `class Child { getId() { return Base.prototype.getId.call(this); } }` 한 줄 → 아무것도 출력하지 않고 18번 줄의 호출에서 TypeError로 멈춤, 스택의 맨 위 줄은 4번 줄)
- C2 private 필드도 프로토타입 체인으로 찾는다(예제 3, `    return this.#id;` → 체인을 따라 `#id in o`인 객체를 찾아 읽는 3줄 → `7 true / TypeError 7`. `heir = Object.create(c)`가 이 모델을 배제한다)
- D1 private 메서드는 프로토타입의 숨은 문자열 키 프로퍼티다(예제 4, `#secret() {` → `['#secret']() {`, `this.#secret` → `this['#secret']` 2곳 → `hidden hidden / undefined changed`)
- D1s 숨은 심벌 키 프로퍼티다(예제 4, 심벌 `secret`을 만들고 `[secret]() {`, `this[secret]` 2곳 → `hidden hidden / undefined changed`. `Object.create(Box.prototype).reveal()`이 문자열·심벌 어느 키로든 프로토타입에 있다는 모델을 함께 배제한다)
- D2 private 메서드도 private 필드처럼 대입할 수 있다(예제 4, 메서드 정의를 `#secret = function () { return 'hidden'; };` 필드로 → `hidden TypeError / undefined changed`)
- E1 `#x in`은 instanceof와 같다(예제 5, `#x in o` → `o instanceof Point` → `true true / true true true false / false`)
- E2 `#x in`은 문자열 키 `'#x'`를 찾는다(예제 5, `#x in o` → `'#x' in o` → `false false / true false false false / TypeError`)
- E3 `#x in`은 프로토타입 체인을 따라 찾는다(예제 5, `    return #x in o;` → 체인을 따라 `#x in o`인 객체를 찾는 2줄 → `true true / true false true false / TypeError`. `heir = Object.create(new Point())`가 이 모델을 배제한다)
- F1 static 블록은 static 필드가 모두 정해진 뒤에 실행된다(예제 6, 블록을 `static b` 뒤로 이동 → `a,b,block true,after / a b false a`)
- F2 static 블록은 서브클래스를 만들 때 다시 실행된다(예제 6, Sub 본문에 같은 static 블록 추가 → `a,block true,b,after,block false / a b false a`)

## 4. 변경 파일
- 추가: `app/concepts/static-private-inheritance/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples 6개).
- 수정(연결): `app/concepts/class-basics/meta.ts:106`, `app/concepts/class-accessors/meta.ts:105`, `app/concepts/class-inheritance/meta.ts:110`의 문장과 각 related += 'static-private-inheritance'. reviewedAt 그대로.
- 수정(순위·등록): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md`.
- 계획 문서: `.claude/plans/static-private-inheritance.md`(이 문서), finalize 때 `.claude/plans/concept-roadmap-extras-6.md` 1번 행·진행 기록(이 문서도 함께 커밋).
- 변경하지 않음: 공통 코드 소스, 그 밖의 개념 페이지(arguments-object 포함).

## 5. 위험 요소
- 원인 귀속: 예제 1의 TypeError를 "상속이 안 돼서"나 "static이라서"로 쓰면 틀린다. 정확히는 `Sub.inc()`의 `this`가 `Sub`(this-binding의 메서드 호출)이고, `#count`는 클래스 평가 때 `Counter` 객체에만 더해져 `Sub`의 [[PrivateElements]]에 없기 때문(PrivateElementFind → PrivateGet TypeError). `Sub.self() === Sub`가 true인 것으로 메서드는 생성자 쪽 체인으로 찾아지고 그 호출의 this가 Sub라는 것을 같은 줄에서 보인다(작업 순서 2·3).
- 과잉 일반화: "private은 상속되지 않는다"로 쓰면 예제 3과 모순. 인스턴스 private은 부모 생성자가 같은 객체에 더하므로 서브클래스 인스턴스에서 동작한다. 단, `Object.create(Child.prototype)`처럼 생성자를 거치지 않은 객체에는 없다(예제 3)(작업 순서 2).
- 해법 한정: 클래스 이름 사용은 "서브클래스와 같은 값을 공유한다"는 결과까지(예제 2). 일반 해법으로 단정하지 않는다. 클래스 안의 클래스 이름은 바꿀 수 없는 내부 바인딩이라는 것은 `class-basics`를 링크한다.
- private 메서드 모델: "인스턴스마다 메서드가 복사된다"로 읽히지 않게 PrivateMethodOrAccessorAdd NOTE를 인용하거나 같은 뜻으로 쓴다(`class-accessors` simplifications와 같은 기준).
- `#x in` 한정: "브랜드 검사"는 이 페이지가 쓰는 호칭이며 명세 용어가 아니라고 밝힌다. 오른쪽이 객체가 아니면 TypeError, 서브클래스 인스턴스는 true, `Object.create(Point.prototype)`은 false(instanceof는 true)까지만 단정.
- static 블록: "클래스 평가 때 static 필드와 소스 순서대로 한 번, this는 그 클래스"까지. 서브클래스를 만들 때 부모 블록이 다시 실행되지 않는 근거는 ClassDefinitionEvaluation의 staticElements가 평가 중인 그 클래스 본문의 요소만 모은다는 것이고, 예제 6의 log가 이를 보인다.
- 용어: "상속"은 이 페이지에서 extends로 만든 관계를 가리키는 일상어로 쓰고, 명세에 private 요소 상속 규칙이 따로 있다고 쓰지 않는다.
- MDX: 제목·표·퀴즈에 맨 중괄호 금지(`static { … }`는 인라인 코드로만, 표 칸은 JS 문자열 `{'…'}`), 표 칸에 `<` 금지, PredictQuiz explanation에 큰따옴표·백슬래시 금지.
- 예제 4의 출력에 `["…"]`가 들어가므로 퀴즈 선택지는 작은따옴표 JS 문자열로, 결과 표 칸은 `{'…'}`로 쓴다. concept.test의 선택지 파서(proxy-reflect의 `choices=\{\[([\s\S]*?)\]\}`)가 문자열 안의 `]`에서 끊기지 않는지 확인한다(작업 순서 3·4).
- 순위 갱신 누락 → 잔존 grep과 e2e(작업 순서 4).
- try…catch(470) 선행 사용 → simplifications에 밝힌다(class-accessors 선례).

## 6. 검증 방법
- 정적: lint, format:check, typecheck, npm test, test:build, navigation e2e, `npx playwright test -g "static-private-inheritance|static과 private의 상속|홈 학습 순서 보기"`.
- 브라우저(dev 서버 재시작 후): (1) /concepts/static-private-inheritance 학습 순서 38 / 85, 이전 class-accessors·다음 arrow-functions. (2) 결과 표 6행, 위치 표 5행. (3) 퀴즈 2개 이상 정답·오답 피드백. (4) 375px에서 scrollWidth ≤ innerWidth. (5) 콘솔 오류 없음. (6) `static { … }`·`#x in o` 인라인 코드가 렌더되고 중괄호가 사라지지 않음. (7) class-basics·class-accessors·class-inheritance의 새 simplifications 문장 렌더.

## 7. 미확정 사항
- 없음

## 8. 작업 순서

### 1. 예제 6개와 meta
- 대상: `app/concepts/static-private-inheritance/examples/*.js`, `meta.ts`, `route.tsx`.
- 현재: 폴더 없음.
- 변경: 아래 예제를 글자 그대로 만든다(examples는 Prettier 제외라 줄 번호가 고정된다). route.tsx는 proxy-reflect와 같은 형태로 import 경로만 바꾼다.

#### 예제 1: `static-private.js` — static private은 클래스 객체에만 있다
```js
class Counter {
  static #count = 0;
  static inc() {
    return ++this.#count;
  }
  static self() {
    return this;
  }
}
class Sub extends Counter {}
console.log(Counter.inc(), Object.getPrototypeOf(Sub) === Counter, Sub.self() === Sub);
try {
  console.log(Sub.inc());
} catch (e) {
  console.log(e.name);
}
console.log(Counter.inc());
```
expectedOutput: `['1 true true', 'TypeError', '2']`

#### 예제 2: `class-name.js` — 클래스 이름으로 쓰면 같은 값을 공유한다
```js
class Counter {
  static #count = 0;
  static inc() {
    return ++Counter.#count;
  }
}
class Sub extends Counter {}
console.log(Counter.inc(), Sub.inc(), Counter.inc());
```
expectedOutput: `['1 2 3']`

#### 예제 3: `instance-private.js` — 인스턴스 private은 생성자가 그 객체에 더한다
```js
class Base {
  #id = 7;
  getId() {
    return this.#id;
  }
}
class Child extends Base {}
const c = new Child();
const fake = Object.create(Child.prototype);
const heir = Object.create(c);
function tryGet(o) {
  try {
    return o.getId();
  } catch (e) {
    return e.name;
  }
}
console.log(c.getId(), fake instanceof Child);
console.log(tryGet(fake), tryGet(heir));
```
expectedOutput: `['7 true', 'TypeError TypeError']`

#### 예제 4: `private-method.js` — private 메서드는 프로토타입에 없고 대입할 수 없다
```js
class Box {
  #secret() {
    return 'hidden';
  }
  reveal() {
    try {
      return this.#secret();
    } catch (e) {
      return e.name;
    }
  }
  overwrite() {
    try {
      this.#secret = function () {
        return 'changed';
      };
    } catch (e) {
      return e.name;
    }
  }
}
const b = new Box();
console.log(b.reveal(), Object.create(Box.prototype).reveal());
console.log(b.overwrite(), b.reveal());
```
expectedOutput: `['hidden TypeError', 'TypeError hidden']`

#### 예제 5: `brand-check.js` — `#x in`은 그 객체에 private 이름이 있는지 본다
```js
class Point {
  #x = 0;
  static isPoint(o) {
    return #x in o;
  }
}
class Point3 extends Point {}
const fake = Object.create(Point.prototype);
const heir = Object.create(new Point());
console.log(Point.isPoint(new Point()), Point.isPoint(new Point3()));
console.log(fake instanceof Point, Point.isPoint(fake), Point.isPoint(heir), Point.isPoint({}));
try {
  console.log(Point.isPoint(1));
} catch (e) {
  console.log(e.name);
}
```
expectedOutput: `['true true', 'true false false false', 'TypeError']`

#### 예제 6: `static-block.js` — static 블록은 클래스 평가 때 한 번 실행된다
```js
let log = '';
function mark(name) {
  log = log === '' ? name : log + ',' + name;
  return name;
}
class Config {
  static a = mark('a');
  static {
    mark('block ' + (this === Config));
  }
  static b = mark('b');
}
mark('after');
class Sub extends Config {}
console.log(log);
console.log(Config.a, Config.b, Object.hasOwn(Sub, 'a'), Sub.a);
```
expectedOutput: `['a,block true,b,after', 'a b false a']`

- meta:
  - slug `static-private-inheritance`, title 위 제목, category `objects`, order 247, reviewedAt null.
  - summary(160자 이하, "객체" 포함): "static private 필드는 클래스 객체 자신에게만 있어서 서브클래스를 this로 부른 static 메서드에서 읽으면 TypeError입니다. 인스턴스 private의 상속, private 메서드, #x in 검사, static 블록을 실행으로 확인합니다."
  - tags: 'static', 'private', 'static private', 'private 메서드', '#x in', '브랜드 검사', 'static 블록', 'PrivateElementFind', '상속', 'extends', 'TypeError'.
  - goals(백틱 금지, 4개): (1) private 요소는 프로퍼티처럼 체인으로 찾지 않고 객체 자신에게 있는 것만 본다는 것으로, 서브클래스를 this로 한 static 메서드의 TypeError를 설명할 수 있다. (2) 인스턴스 private은 서브클래스 인스턴스에서 동작하고 생성자를 거치지 않은 객체에서는 실패하는 이유를 설명할 수 있다. (3) private 메서드가 프로토타입에 없고 대입하면 TypeError라는 것과 #x in 검사가 instanceof와 다른 점을 예측할 수 있다. (4) static 블록이 static 필드와 소스 순서대로 클래스 평가 때 한 번 실행되고 this가 그 클래스라는 것을 예측할 수 있다.
  - prerequisites: class-basics, class-inheritance, class-accessors, this-binding, prototype-chain.
  - related: class-basics, class-inheritance, class-accessors, this-binding, prototype-chain, property-order, proxy-reflect.
  - simplifications(7개):
    1. 예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고 console은 호스트 API다. 클래스 본문은 늘 strict mode이며 모든 예제는 파일 첫 줄에 'use strict';를 붙여도 출력이 같다. 실행 환경은 Node 하나다.
    2. 예제는 오류를 보이려고 try…catch와 e.name을 쓴다. 오류 처리는 try/catch/finally 개념에서 다룬다.
    3. 명세는 private 메서드와 접근자를 인스턴스(static이면 클래스 객체)의 private 요소 목록에 더하는 것으로 설명하지만 함수는 공유되고 복사되지 않는다(NOTE). [[PrivateElements]]는 명세의 객체 모델이며 엔진의 저장 방식이 아니다.
    4. private 이름의 문법 오류(클래스 밖 사용, 중복 선언, delete, 선언하지 않은 이름)는 실행 전에 걸러지는 SyntaxError라 예제로 보이지 않는다. 계산된 이름, 데코레이터, private 접근자(클래스의 getter와 setter 개념에서 다룸)는 다루지 않는다.
    5. static private 메서드도 this가 서브클래스이면 같은 이유로 TypeError지만 예제가 아니라 표와 확인 코드로만 보인다. 서브클래스마다 따로 상태를 두는 방법은 다루지 않는다.
    6. 프록시로 감싼 객체에서 private 접근이 실패하는 경우는 Proxy와 Reflect 개념에서 다룬다. 다른 realm과 브라우저의 HostEnsureCanAddPrivateElement는 다루지 않는다.
    7. 명세 링크는 현재 초안을 가리킨다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 쓴다.
  - references(명세 앵커는 2절 목록 중 PrivateElementFind, PrivateGet, PrivateSet, PrivateMethodOrAccessorAdd, InitializeInstanceElements, ClassDefinitionEvaluation, ClassStaticBlockDefinitionEvaluation, Relational Operators Evaluation + MDN 4개: Private elements, static, Static initialization blocks, in 연산자). MDN URL은 구현 때 200 응답을 확인한다.
- 이유: 본문과 퀴즈가 이 출력에 기대고, 시뮬레이터가 없으므로 예제가 유일한 실행 근거다.
- 주의사항: 예제 파일 끝 개행 1개, 탭 없음. `e.name`만 쓴다(`e.constructor.name` 금지). 화살표 함수 금지.
- 완료 조건: `npx vitest run tests/examples.test.ts -t static-private-inheritance` 통과(6개 출력 일치), 예제 원문이 이 절과 글자까지 같음(스크립트로 대조), summary 160자 이하.

### 2. 본문 동작 원리
- 대상: `content.mdx`의 도입과 `## 동작 원리`.
- 변경: 도입 문단(질문: "Counter를 상속한 Sub에서 Sub.inc()를 부르면 왜 TypeError일까요? 메서드는 상속되는데…", 세 가지로 확인한다는 안내, try…catch는 [try/catch/finally](/concepts/error-handling) 링크) 뒤 h3 8개:
  1. `private 요소는 객체 자신에게서만 찾는다` — PrivateElementFind, 프로퍼티와 달리 체인을 쓰지 않음([클래스의 getter와 setter](/concepts/class-accessors)의 private 접근자 절을 링크, 다시 설명하지 않음).
  2. `static private은 클래스 객체 하나에만 있다` — ClassDefinitionEvaluation이 static private 요소를 클래스 객체에 더함. `Sub.inc()`의 this는 Sub([this 바인딩](/concepts/this-binding)), Sub의 [[Prototype]]은 Counter라 메서드는 찾지만([클래스 상속과 super](/concepts/class-inheritance)) `#count`는 Sub에 없음.
  3. `클래스 이름으로 쓰면 같은 값을 공유한다` — `Counter.#count`는 클래스 안의 바꿀 수 없는 이름 바인딩([클래스는 함수다](/concepts/class-basics))이 가리키는 Counter 객체를 본다. 서브클래스와 값이 하나다.
  4. `인스턴스 private은 생성자가 그 객체에 더한다` — InitializeInstanceElements, 파생 클래스의 생성자(생략하면 기본 생성자, `class-inheritance/content.mdx:42`의 표현)가 부모 생성자를 부르면 부모의 [[Construct]]가 그 객체에 부모 private을 더함. 생성자를 거치지 않은 Object.create 객체에는 없다.
  5. `private 메서드는 프로토타입에 없고 바꿀 수 없다` — PrivateMethodOrAccessorAdd, NOTE 인용, PrivateSet의 method 종류 TypeError.
  6. `#x in은 그 이름이 객체에 있는지 본다` — Relational Operators 평가, 오른쪽이 객체가 아니면 TypeError, instanceof([프로토타입 체인](/concepts/prototype-chain))와의 차이. "브랜드 검사"는 이 페이지의 호칭.
  7. `static 블록은 클래스 평가 때 한 번 실행된다` — staticElements 소스 순서, Call(블록, F)로 this가 클래스. staticElements는 평가 중인 그 클래스 본문의 요소만 모으므로 서브클래스를 평가해도 부모의 static 필드·블록은 다시 실행되지 않는다. static public 필드는 생성자 쪽 체인으로 서브클래스에서 읽힘(예제 6 둘째 줄)과 static private의 대비.
  8. `이 페이지가 다루지 않는 것` — 1절 제외 범위 요약.
- 이유: 제목 질문의 답(2)과 대비(4)를 같은 원리(1)로 묶는다.
- 주의사항: 5절 위험 요소의 원인 귀속·과잉 일반화·해법 한정 문구. 영어 인용은 NOTE 한 문장만. 문장을 끼운 뒤 다음 문장의 지시어를 다시 읽는다.
- 완료 조건: h3 8개가 이 목록과 같음(concept.test), 동작 원리에 링크 6개(`[try/catch/finally](/concepts/error-handling)`, `[클래스의 getter와 setter](/concepts/class-accessors)`, `[this 바인딩](/concepts/this-binding)`, `[클래스 상속과 super](/concepts/class-inheritance)`, `[클래스는 함수다](/concepts/class-basics)`, `[프로토타입 체인](/concepts/prototype-chain)`)가 모두 있음(concept.test), content-integrity 통과.

### 3. 예제·퀴즈·결과와 이유
- 대상: `content.mdx`의 `## 예제`, `## 결과와 이유`.
- 변경:
  - 예제 절 머리 문단: vm 스크립트 실행, 'use strict' 붙여도 같음, console은 호스트 API.
  - 예제마다 `file=` 블록 + PredictQuiz(전체 출력 질문). 선택지와 answer:
    | 예제 | 선택지 | answer |
    | - | - | - |
    | 1 | `1 true true / 2 / 3`, `1 true true / 1 / 2`, `1 true true / TypeError / 2` | 2 |
    | 2 | `1 1 2`, `1 2 3`, `아무것도 출력하지 않고 8번 줄의 호출에서 TypeError로 멈춘다` | 1 |
    | 3 | `7 true / TypeError TypeError`, `7 true / TypeError 7`, `아무것도 출력하지 않고 18번 줄의 호출에서 TypeError로 멈춘다` | 0 |
    | 4 | `hidden TypeError / TypeError hidden`, `hidden hidden / undefined changed`, `hidden TypeError / undefined changed` | 0 |
    | 5 | `true true / true true true false / false`, `true true / true false true false / TypeError`, `true true / true false false false / TypeError` | 2 |
    | 6 | `a,b,block true,after / a b false a`, `a,block true,b,after / a b false a`, `a,block true,b,after,block false / a b false a` | 1 |
    explanation은 정답 이유 + 각 오답이 3절의 어느 모델인지(A1·A2 / B1·B2 / C2·C1 / D1·D2 / E1·E2 / F1·F2).
  - 결과와 이유: 첫머리 줄 기준 문장("이 절의 '첫 줄', '둘째 줄'은 출력의 줄이고, 'N번 줄'은 코드의 줄 번호입니다") → 결과 표 6행(aria-label "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", `예제 N: 제목` / 출력을 ` / `로 이음) → 예제별 설명(각 줄이 어떤 모델을 배제하는지) → private 요소 위치 표 → 흔한 오해 4개.
  - private 요소 위치 표(aria-label "private 요소 위치 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 열: 요소 / 더해지는 객체와 시점 / 서브클래스(또는 그 인스턴스)에서 읽으면 / 근거):
    1. 인스턴스 private 필드 `#id` / 인스턴스를 만들 때 그 객체(서브클래스 인스턴스는 부모 생성자가 더함) / 서브클래스 인스턴스에서 읽힌다, 생성자를 거치지 않은 객체는 TypeError / 예제 3
    2. private 메서드 `#secret()` / 인스턴스를 만들 때 그 객체(함수는 공유) / 서브클래스 인스턴스에서 부를 수 있다, 대입하면 TypeError / 예제 4(서브클래스 부분은 확인 코드)
    3. static private 필드 `static #count` / 클래스 평가 때 그 클래스 객체 / this가 서브클래스면 TypeError / 예제 1
    4. static private 메서드 `static #helper()` / 클래스 평가 때 그 클래스 객체 / this가 서브클래스면 TypeError / —(확인 코드)
    5. static public 필드 `static a` / 클래스 평가 때 그 클래스 객체의 프로퍼티 / 생성자 쪽 체인으로 읽힌다 / 예제 6
    표 아래 한 문장: `—`는 예제 없이 본문과 확인용 코드로 검증한 항목이다.
  - 흔한 오해 Callout 4개(title): "static private 필드도 static 메서드처럼 상속된다", "private 필드는 서브클래스에서 쓸 수 없다", "private 메서드는 프로토타입에 숨겨진 메서드다", "#x in은 instanceof와 같다".
- 이유: 결과 표·퀴즈가 expectedOutput과 오답 모델 실행에 묶여 자동 대조된다.
- 주의사항: 표 칸 `<` 금지, 코드 칸 nowrap, MDX 중괄호는 JS 문자열, Callout 제목에 맨 중괄호 금지.
- 완료 조건: 퀴즈 6개 선택지·answer가 이 표와 같음, 결과 표 행 6·위치 표 행 5(concept.test), result-tables 통과, content-integrity 통과.

### 4. concept.test·순서·등록
- 대상: `concept.test.ts`, 2절 "개념 수 84 고정"·"등록 패턴"의 파일, navigation 순위.
- 변경:
  - concept.test(proxy-reflect의 구성 재사용):
    - 예제 파일 조건(6개 순서·file= 순서, eval 없음, 첫 줄 지시어 없음).
    - `'use strict';` 접두로 6개 출력이 같다.
    - 틀린 모델: 3절의 12개를 `rep()`(횟수 단언)로 치환해 실행한 출력이 퀴즈 오답 문자열과 같다. 잡히지 않은 TypeError(B2, C1)는 출력이 비어 있고 스택의 맨 위 줄(`run.line`)이 4임을 단언하며, 퀴즈 문자열은 "아무것도 출력하지 않고 N번 줄의 호출에서 TypeError로 멈춘다"(B2 8, C1 18 — 원래 예제에서 그 메서드를 부른 줄이 N번 줄임도 소스에서 단언).
    - 퀴즈 6개 선택지·answer, explanation 따옴표 금지, answer 위치가 모두 같지는 않다.
    - 결과 표 6행 = expectedOutput, 위치 표 5행·첫 열 문자열.
    - 본문의 실행 근거: static private 메서드 `H.run()` 'h'·`HS.run()` TypeError, private 메서드 함수 공유(두 인스턴스의 `#secret` 동일성을 클래스 안 static 비교 메서드로 true), 부모의 private 메서드를 서브클래스 인스턴스에서 부를 수 있음(`A.r(new B())` 1), `#x in null` TypeError.
    - 메타 조건: summary에 "객체"·160자 이하, order 247, category objects, reviewedAt null, goals 백틱 없음, simplifications 7개, h3 8개, Callout 4개 제목, 인용문은 NOTE 문장의 부분집합, 독자용 본문에 "테스트"·eval 없음, 제목·Callout에 맨 중괄호 없음.
  - 순위·등록: 개념 수 84→85, navigation의 38 이상 순위 +1과 새 블록(38 / 85, 이전 class-accessors·다음 arrow-functions), '객체' 21→22와 순위 목록, helpers PATH, a11y 케이스 '개념 페이지: static과 private의 상속', responsive(표 region 2개 가로 스크롤, 홈 카드 85), build-output 블록(region 2개, details 6개 이상, 정답 문자열 6개 htmlToText), content-guide 경로 목록에 `static-private-inheritance`.
- 이유: 개념 수·순위가 여러 테스트에 고정되어 있고, 오답 모델이 실제 실행과 맞는지 자동으로 지킨다.
- 주의사항: navigation 순위 변경은 기계적 +1이지만 37 이하는 그대로 둔다. 기존 케이스는 고치지 않고 추가만 한다(content-guide 규칙).
- 완료 조건: concept.test 통과, `grep -rnE "/ 84([^0-9]|$)|toHaveCount\(84\)|84번째|toBe\(84\)" tests app` 잔존 0건(85로 바뀜), '객체' 순위 목록을 listConcepts로 계산한 값과 같음, build-output 새 블록 통과.

### 5. 연결
- 대상: `app/concepts/class-basics/meta.ts:106`, `app/concepts/class-accessors/meta.ts:105`, `app/concepts/class-inheritance/meta.ts:110`.
- 변경:
  - class-basics: "private 메서드, static 블록, `#x in obj` 검사는 static과 private의 상속 개념에서 다루고, 필드 초기화 순서의 세부, 계산된 메서드 이름은 다루지 않습니다. getter와 setter는 …(뒤 문장 그대로)"
  - class-accessors: "계산된 이름의 접근자(`get [key]()`), 심벌 키 접근자, static private 접근자는 다루지 않습니다. static 블록, static private 필드·메서드를 서브클래스를 this로 읽을 때의 TypeError, `#v in obj` 검사는 static과 private의 상속 개념에서 다룹니다." (새 페이지는 static private 접근자 예제·표 행이 없으므로 접근자는 "다루지 않음"에 남긴다. 원리는 같아 `C.rd()` 1·`D.rd()` TypeError로 실행 확인했지만 링크 규칙상 연결 범위를 필드·메서드로 한정한다.)
  - class-inheritance: "…화살표 함수 안의 `super`와 `this`는 다루지 않습니다. private 필드의 상속은 static과 private의 상속 개념에서 다룹니다. 접근자 오버라이드와 …(뒤 문장 그대로)"
  - 세 파일 related += 'static-private-inheritance'. reviewedAt 그대로.
- 이유: AGENTS.md 링크 규칙(그 개념의 페이지가 있고 하위 주제를 실제로 다룰 때 simplifications에서 개념 이름으로 가리키고 related에 더함).
- 주의사항: 문장을 나누거나 옮길 때 지시어·주어가 바뀌지 않게 다시 읽는다. 바꾸는 범위는 해당 문장뿐이다.
- 완료 조건: 세 파일 diff가 이 절의 문장·related 추가뿐, content-integrity(related slug 존재) 통과.

### 6. 전체 검증
- 대상: 저장소 전체.
- 변경: 없음(검증만).
- 완료 조건: lint·format:check·typecheck·npm test·test:build·navigation e2e·`-g "static-private-inheritance|static과 private의 상속|홈 학습 순서 보기"` 통과, 6절 브라우저 시나리오 7개 확인.

## 9. 추가 개선 후보
- 없음


## 변경 이력
- 2026-11-27 (리뷰 지적, Opus 명세 리뷰 High 1·Medium 3·Low 5): 예제 3에 `heir = Object.create(c)`와 `tryGet`을 더해 "private을 체인으로 찾는다" 모델(C2를 실제 체인 탐색으로 다시 정의)을 배제, 예제 4를 `Object.create(Box.prototype).reveal()`과 `overwrite`로 바꿔 문자열·심벌 숨은 키 모델(D1·D1s)을 배제(getOwnPropertyNames·JSON.stringify 제거, simplifications 2의 JSON 문장 삭제), 예제 5에 `heir = Object.create(new Point())`를 더해 체인 모델 E3을 배제(퀴즈 오답을 E2 대신 E3로, E2는 본문에만). Private Name이 클래스 평가마다 새로 만들어져 서브클래스에 같은 철자의 `static #count`를 선언해도 TypeError라는 문장과 확인 코드 추가. Low: Callout 2의 SyntaxError 기준을 "둘러싼 어느 클래스 본문도 선언하지 않은 이름"으로, static 블록을 this로 부르는 단계를 ClassDefinitionEvaluation으로, "서브클래스에서 읽으면"을 "this가 서브클래스일 때"로 좁힘. 제목은 로드맵에서 사용자가 확정한 것이라 바꾸지 않음. 요구사항 범위 안의 High 수정이라 재승인 없음 — 영향 단계 1·2·3·4
- 2026-11-30 (사용자 외부 검토, Low 4건): ① 생성자가 다른 객체를 return하면 파생 클래스의 private 요소가 super()가 돌려준 객체에 더해지므로 도입부 질문·인스턴스 절·위치 표 두 칸을 "생성 과정의 초기화 단계가 더했는지"로 바꾸고, 다루지 않는 것과 simplifications 6에 return override와 HostEnsureCanAddPrivateElement의 용도를 밝힘(확인 코드 추가) ② "브랜드 검사"를 이 페이지의 호칭이 아니라 TC39 제안(Ergonomic brand checks for Private Fields)에서 온 통용어로 고치고 references에 제안 저장소 추가 ③ 'use strict' 문장의 이유에 본문 밖 코드에 모드 의존 코드가 없다는 점 추가 ④ Callout 3의 instanceof를 "기본 동작에서"로 한정. 사용자 요청 반영이라 재승인 없음 — 영향 단계 3
## 구현 진행

- baseline (2026-11-27, `1f9a599`): lint 오류 0 / format:check 통과 / typecheck 오류 0 / npm test 198 파일 6859개 통과
- [x] 1. 예제 6개와 meta — 예제 원문이 계획과 글자까지 같음(스크립트 대조), summary 146자, examples.test 통과, MDN 4개 200·명세 앵커 8개 존재(서브에이전트 확인 + 계획 단계 메인 확인)
- [x] 2. 본문 동작 원리 — h3 8개·링크 6개 계획대로(+ 다루지 않는 것 절에 `[Proxy와 Reflect]` 링크 1개 추가, related에 있음). 메인 검토로 원인 증거(`Sub.self()`는 같은 방식으로 부른 다른 메서드)·문자열 키 목록 한정·static private 접근자 범위 문구를 다듬음
- [x] 3. 예제·퀴즈·결과와 이유 — 퀴즈 answer [2,1,0,0,2,1], 결과 표 6행·위치 표 5행, Callout 4개. Callout 2에 "서브클래스 본문에서 부모의 #id를 쓰면 SyntaxError" 한 문장 추가(concept.test가 컴파일로 확인)
- [x] 4. concept.test·순서·등록 — concept.test 통과, 84 잔존 grep 0건, navigation e2e 16개 통과('객체' 22개 순위 목록 포함), build-output 새 블록 통과
- [x] 5. 연결 — class-basics·class-accessors·class-inheritance 문장·related diff가 계획과 같음, reviewedAt 그대로
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 199 파일 6943개, test:build 670개, navigation e2e 16개, `-g "static-private-inheritance|static과 private의 상속|홈 학습 순서 보기"` 8개 통과. 브라우저(dev 재시작): 38 / 85·이전 class-accessors·다음 arrow-functions, 표 6·5행, 퀴즈 정답·오답 피드백, 375px scrollWidth 375/375, 새로 불러온 페이지의 4xx·5xx 0건(서버 시작 직후 첫 요청의 500 3건은 재로드 뒤 없음), 인라인 코드 렌더, 연결 문장 3곳 렌더
- 리뷰 1차(Opus 명세): High 1 · Medium 3 · Low 5 → 모두 수정(변경 이력 1). 메인 재검토로 확인 코드 문장 위치(정적 절 → 인스턴스 절)와 Callout 2·3 문구(heir 포함, 둘러싼 클래스 본문 기준, reveal은 찾고 #secret을 못 찾음)를 다듬음 → 재검증 통과(lint·format·typecheck, npm test 199 파일 6947개, test:build 670개, navigation e2e 16개, 새 페이지 e2e 8개, 브라우저 표 6·5행·고친 문장 렌더·4xx/5xx 0건)
- 외부 검토(2026-11-30, 사용자): Low 4건 모두 반영(변경 이력 2). 재검증 lint·format:check·typecheck 통과, npm test 199개 파일 6948개, test:build 670개, navigation e2e 16개, 새 페이지 e2e 8개, 브라우저에서 고친 문장 10곳 렌더 확인
- 남긴 항목: 없음. 제목 "서브클래스에서 … 읽으면"은 예제 2(클래스 이름으로 읽으면 됨)와 범위가 다르다는 Low 지적이 있었으나 로드맵에서 사용자가 확정한 제목이라 바꾸지 않음(사용자 판단 항목)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. ecmascript 예제 6개·퀴즈 6개·결과 표 6행·private 요소 위치 표 5행·흔한 오해 4개, 시뮬레이터 없음, order 247(38번째/85), class-basics·class-accessors·class-inheritance simplifications 연결. reviewedAt은 사용자 결정으로 null 유지(2026-11-30에 사용자 요청으로 2026-11-30 기록).
- 계획과 달라진 점(모두 변경 이력에 기록, 요구사항·범위 변화 없음):
  - Opus 리뷰로 예제 3·4·5에 `heir = Object.create(c)`, `Object.create(Box.prototype).reveal()`, `heir = Object.create(new Point())`를 더해 체인 탐색·숨은 키 모델을 실행으로 배제했다. 예제 4의 `getOwnPropertyNames`·`JSON.stringify`는 뺐다.
  - 외부 검토로 "생성자가 만든 객체만 private 요소를 가진다"로 읽히는 문장을 "생성 과정의 초기화 단계가 그 객체에 더했는지"로 고치고, return override와 HostEnsureCanAddPrivateElement의 용도를 다루지 않는 것·simplifications에 밝혔다. references에 TC39 제안 저장소를 더했다.

### 코드 리뷰
- 리뷰 3회(계획 단계 Architect·Critic, Opus 명세, 사용자 외부 검토)의 지적을 모두 고쳤다. High 1(예제가 틀린 모델을 배제하지 못함)은 예제 보강으로 해결했다.
- 남긴 항목: 제목 "서브클래스에서 … 읽으면"과 예제 2의 범위 차이(Low). 로드맵에서 확정한 제목이라 유지하고 본문을 "this가 서브클래스일 때"로 한정했다.

### 후속 작업
- [ ] class-basics의 "생성자를 생략한 클래스를 new 없이 부를 때 TypeError" 원인 설명 정정(error-objects에서 발견, 별도 세션 카드, 이번 작업과 무관하게 남아 있음)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 3·5에 `heir`(인스턴스를 프로토타입으로 둔 객체)를 더해 "private도 체인으로 찾는다" 모델을 배제했다 — 택하지 않은 대안: `fake = Object.create(X.prototype)`만 두기. 이유: fake의 체인에는 `#id`를 가진 객체가 없어 체인 탐색 모델에서도 TypeError라 두 모델을 가르지 못한다. heir의 체인에는 `c`가 있어 체인 모델이면 7(true)이 나온다.
- [Claude 판단] private 메서드가 프로토타입에 없다는 근거를 `Object.getOwnPropertyNames(Box.prototype)`에서 `Object.create(Box.prototype).reveal()`의 TypeError로 바꿨다 — 이유: getOwnPropertyNames는 문자열 키만 보여 숨은 심벌 키 모델(D1s)을 배제하지 못한다. 어떤 키로든 프로토타입에 있었다면 체인에서 찾아져 hidden이 나와야 한다.
- [Claude 판단] return override는 예제로 만들지 않고 "다루지 않는 것"과 simplifications에 한 문장으로 밝히고 concept.test의 확인 코드로만 실행 근거를 두었다 — 대안: 예제 7 추가. 이유: 페이지의 질문(왜 TypeError인가)과 거리가 있고, `#x in o`가 true면 그 클래스가 만든 객체라는 오해만 막으면 충분하다. 같은 판단으로 TC39 제안 저장소를 references에 더했다.
- [Claude 판단] 오해 상자의 instanceof 한정은 "기본 동작에서"로만 쓰고 Symbol.hasInstance 이름은 쓰지 않았다 — 이유: symbol 개념(order 300)이 이 페이지(247)보다 뒤라 장 순서 규칙상 이름을 들지 않는다. prototype-chain simplifications가 이미 밝힌다.
- [무검토 승인] 제목은 로드맵 확정안을 유지하고 본문만 "this가 서브클래스일 때"로 좁혔다 — 대안: 제목을 "서브클래스를 this로 부른 static 메서드에서"처럼 바꾸기. 이유: 사용자가 확정한 제목이고, 예제 2(클래스 이름으로 읽기)는 본문에서 범위를 밝힌다.
- [무검토 승인] 계획 Consensus 반영: 예제 1에 `Sub.self() === Sub` this 탐침을 넣어 TypeError 원인을 "this가 Sub"로 보이고, 27장 배열 메서드(join·push 반환값)를 예제에서 뺐다.
- 범위 선택: extras 4개(인스턴스 private 대비, private 메서드, `#x in`, static 블록)를 모두 넣고 시뮬레이터 없이 표 + 퀴즈로 했다(사용자 선택).

#### 배경지식
- private 접근(PrivateGet·PrivateSet·`#x in`)은 PrivateElementFind로 그 객체 자신의 [[PrivateElements]]만 본다. `[[Get]]`과 달리 `[[Prototype]]`을 따라가지 않는다.
- ClassDefinitionEvaluation은 지금 평가하는 클래스 본문의 static 요소만 그 클래스 객체에 더한다. 그래서 `class Sub extends Counter {}`의 Sub에는 `#count`가 없고, 메서드는 생성자 쪽 체인으로 찾아도 this(Sub)에서 `#count`를 찾지 못해 TypeError다.
- 인스턴스 private 요소는 생성 과정의 InitializeInstanceElements가 this가 되는 객체에 더한다. 파생 클래스는 super()가 돌려준 객체에 더하므로 부모 생성자가 다른 객체를 return하면 그 객체가 private 요소를 얻는다.
- Private Name은 클래스를 평가할 때마다 새로 만들어지고 철자가 아니라 정체성으로 찾는다. 서브클래스에 같은 철자의 `static #count`를 선언해도 부모 메서드의 `#count`와 다른 이름이다.
- static 블록은 ClassDefinitionEvaluation이 static 필드와 소스 순서대로 클래스 객체를 this로 한 번 부른다. 서브클래스를 만들 때 다시 실행되지 않는다.

#### 확인 질문
1. `Sub.inc()`는 TypeError인데 `++Counter.#count`로 쓴 예제 2의 `Sub.inc()`는 왜 동작하나? 이 해법이 보장하지 않는 것은?
   <details><summary>답</summary>예제 1은 this(Sub)에서 `#count`를 찾고 Sub에는 그 요소가 없다. 예제 2는 클래스 이름 Counter(불변 내부 바인딩)에서 찾으므로 Counter의 `#count`를 쓴다. 대신 서브클래스와 값을 공유할 뿐, 서브클래스마다 따로 상태를 두지 않는다(content.mdx 클래스 이름 절, 예제 2 출력 1 2 3).</details>
2. 예제 3에 `fake`만 있으면 어떤 틀린 모델을 배제하지 못하나? `heir`가 그것을 어떻게 배제하나?
   <details><summary>답</summary>fake의 체인(Child.prototype, Base.prototype)에는 `#id`를 가진 객체가 없어 "체인으로 찾는다" 모델에서도 TypeError다. heir의 체인에는 `#id`를 가진 `c`가 있어 그 모델이면 7이 나와야 하는데 실제는 TypeError다(concept.test 틀린 모델 C2, 변경 이력 1).</details>
3. 서브클래스 본문에 `static #count = 0;`을 선언하면 부모의 `inc()`를 `Sub.inc()`로 불렀을 때 동작하나? 왜 그런가?
   <details><summary>답</summary>여전히 TypeError다. Private Name은 클래스 평가마다 새로 만들어지고, 부모 inc 안의 `#count`는 Counter 본문의 이름이다. Sub의 `#count`는 철자만 같은 다른 이름이다(content.mdx static private 절, concept.test 본문의 실행 근거).</details>
4. `#x in o`가 true라면 o는 반드시 그 클래스의 생성자가 만든 객체인가?
   <details><summary>답</summary>아니다. 부모 생성자가 다른 객체를 return하면 파생 클래스의 초기화 단계가 그 객체에 `#x`를 더하므로, `{}`로 만든 객체도 true이고 instanceof는 false다. true는 그 이름이 o에 더해졌다는 뜻이다(다루지 않는 것 절, simplifications 6, 변경 이력 2).</details>
5. private 메서드가 프로토타입에 없다는 근거로 `Object.getOwnPropertyNames(Box.prototype)`이 부족한 이유는?
   <details><summary>답</summary>문자열 키만 보여서 숨은 심벌 키 모델을 배제하지 못한다. `Object.create(Box.prototype).reveal()`이 TypeError라는 것은 어떤 키로든 프로토타입에 없다는 것을 보인다(content.mdx private 메서드 절, 틀린 모델 D1s).</details>
