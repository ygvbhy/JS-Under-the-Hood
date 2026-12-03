# document.all(document-all) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-03
- 기준: `main` @ `090ea76`

## 0. 요약
- 목적: "document.all: 요소 컬렉션인데 typeof는 왜 'undefined'일까" 페이지 `document-all`을 추가한다(order 365, 학습 순서 71번째/96, browser 예제, category browser). [[IsHTMLDDA]] 슬롯이 만드는 세 예외(typeof, ToBoolean, IsLooselyEqual의 undefined·null 비교)와, 예외가 없는 곳(===, 다른 값과의 ==, 관계 비교, ??·?., 매개변수 기본값)을 Chromium 실행 결과로 설명한다.
- 범위: 새 개념 폴더(browser 예제 6개(.js), 퀴즈 6개, 결과 표 6행, 식 정리표 8행(데이터 파일), 흔한 오해 3개, 시뮬레이터 없음), 연결 5개 페이지 simplifications(typeof-operator·short-circuit-evaluation·equality-operators·type-coercion·relational-comparison)와 기존 본문 일반화 3곳(to-primitive·proxy-reflect·new-operator, 사용자 결정), related, 71번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: 명세 위치(슬롯 정의는 부록 B, 바뀌는 단계는 본문의 Normative Optional 블록)를 틀리게 쓰는 것, ECMAScript 규칙과 호스트(HTML)가 슬롯을 주는 것을 섞는 것, 예제 1만으로 "정말 undefined" 모델을 배제한다고 쓰는 것, 브라우저 예제의 오답 모델을 손으로만 계산하는 것, 순위 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE MEDIUM 3·LOW 3, Critic REVISE MEDIUM 4·LOW 4, HIGH 없음 → 완료 조건 grep 예외(function-definitions의 order 95), Chromium 테스트 시간·병렬·settleMs 0, 정리표 한 번 실행, 모델 일괄 감싸기, Q5 A 치환 1회 고정, 줄별 배제 표, 정리표 6행 삭제(같은 값이 다른 규칙에서 나옴), 기존 본문 모순 3곳(사용자 결정으로 수정), 최소 문서는 코드 블록 대신 문장(Prettier 충돌), JSON 언급 삭제, "Normative Optional" 원문 표기, 책 표현. 수정이 문구·검사 방식에 그쳐 2차 검토는 생략)
- 미확정: 없음(2026-12-03 사용자 결정: 관계 비교 한 줄 포함 + relational-comparison 연결, 호출 가능성 예제 포함, 기존 본문 일반화 3곳 이번에 수정)

## 1. 요구사항
- 로드맵 8 3번(`.claude/plans/concept-roadmap-extras-8.md`)의 주장을 실행 결과로 보인다.
  - `typeof document.all`은 `'undefined'`, `document.all == null`·`== undefined`는 true, `!document.all`은 true(ToBoolean false).
  - 그런데 `document.all === undefined`는 false이고 실제로는 문서의 모든 요소를 담은 HTMLAllCollection이다(`length`, 인덱스 접근, `Object.prototype.toString` 태그).
  - `??`·`?.`·매개변수 기본값은 예외를 보지 않는다: 명세가 값이 undefined나 null인지(기본값은 undefined인지) 직접 비교하기 때문. `||`·`&&`는 ToBoolean을 써서 예외가 적용된다.
  - 다른 값과의 `==`(문자열 `'[object HTMLAllCollection]'`과 true, `false`와 false)와 관계 비교(`document.all < 'b'` true)는 예외 없이 ToPrimitive로 간다(사용자 결정: 관계 비교 포함).
  - HTMLAllCollection은 [[Call]]도 가져 `document.all(0)`으로 부를 수 있는데도 typeof는 `'function'`이 아니라 `'undefined'`다. 명세 typeof 단계가 [[IsHTMLDDA]]를 [[Call]]보다 먼저 확인하기 때문(사용자 결정: 호출 예제 포함).
  - 이런 예외를 둔 이유: HTML 표준이 밝힌 두 부류의 레거시 콘텐츠(존재 검사로 옛 브라우저를 판별하는 코드, 검사 없이 document.all을 쓰는 코드)와의 호환. 새 코드에 쓰라고 권하지 않는다.
- 유지해야 하는 기존 동작: 다른 페이지 예제·expectedOutput·reviewedAt 불변. 연결은 simplifications 문장 일부와 related만.
- 제외 범위: HTMLAllCollection의 이름 접근 규칙("all"-named elements, 같은 이름이 여럿이면 HTMLCollection), item·namedItem 세부, [[Call]]의 인수 변환 규칙과 [[Call]]에서 오는 다른 차이, quirks 모드, 다른 엔진의 구현 방식(V8 undetectable 등).

## 2. 사실과 추정
### 사실
- 실행(Playwright Chromium 156.0.8078.4, 프로젝트 실행기 `runBrowserExample`, 최소 문서 `JS_DOCUMENT`(tests/helpers/run-browser-example.ts:7) — 요소는 html·head·meta·body·script 5개):
  - 1 three-exceptions `['undefined','true true','true false']`
  - 2 real-collection `['false false','[object HTMLAllCollection]','5 HTML']`
  - 3 nullish-vs-falsy `['true 5','false true','true']` (초안의 3번 줄 `all || 'fallback'`은 모델 출력에 객체가 나와서 `(all || 'fallback') === all`로 바꿈 — 바꾼 줄도 구현 때 실행으로 재확인)
  - 4 other-comparisons `['true false','false false','true false']`
  - 5 callable `['undefined function','HTML SCRIPT']`
  - 6 legacy-detection `['standard branch','HTML HEAD META BODY SCRIPT']`
  - 그 밖(setContent 문서): `document.all ?? 'nullish'`는 컬렉션, `document.all?.length` 숫자, `function f(x = 'd')`에 넘기면 컬렉션 그대로, `[x = 'd'] = [document.all]`도 그대로, `switch (document.all) { case undefined: }` 불일치, `Object.is(document.all, undefined)` false, `typeof Object(document.all)` 'undefined'(Object(x)는 같은 값), `JSON.stringify(document.all)` undefined, `HTMLAllCollection.prototype[Symbol.toStringTag]` 'HTMLAllCollection'(자기 프로퍼티), `document.all instanceof HTMLCollection` false, 오류 stack에 `example.js:<줄>`이 들어 있음.
- 명세(현재 초안 `https://tc39.es/ecma262/`, scratchpad/dda/ecma.html):
  - 부록 B "The [[IsHTMLDDA]] Internal Slot": 호스트 정의 객체에 있을 수 있고, ToBoolean·IsLooselyEqual·typeof에서 undefined처럼 동작. Note: 명세는 이런 객체를 만들지 않으며 웹 브라우저의 document.all이 웹 호환을 위해 이 슬롯을 가진 호스트 정의 exotic object이고, 다른 알려진 예가 없으며 구현은 document.all 말고는 만들지 말아야 한다.
  - 실제 단계는 본문 ToBoolean·IsLooselyEqual·typeof 평가에 "Normative Optional" 블록으로 들어 있고 조건은 "호스트가 웹 브라우저이거나 [[IsHTMLDDA]] 슬롯을 지원하면". (옛 앵커 `sec-IsHTMLDDA-internal-slot-to-boolean`·`-aec`·`-typeof`는 각각 sec-toboolean·sec-islooselyequal·sec-typeof-operator-runtime-semantics-evaluation의 oldids)
  - ToBoolean: 객체이고 슬롯이 있으면 false. IsLooselyEqual: 한쪽이 슬롯 객체이고 다른 쪽이 undefined나 null이면 true(같은 타입·undefined/null 단계 다음, 숫자/문자열 단계 앞). typeof: Assert 객체 → 슬롯이 있으면 "undefined" → [[Call]]이 있으면 "function" → "object".
  - IsStrictlyEqual: SameType이 false면 false — 슬롯을 보지 않음.
  - `??`(CoalesceExpression): "If leftValue is neither undefined nor null, return leftValue". `?.`(OptionalExpression): "If baseValue is either undefined or null, then Return undefined". 매개변수 기본값은 값이 undefined인지 비교(default-parameters 페이지가 다루는 IteratorBindingInitialization 규칙). 로드맵의 "IsUndefined·IsNull"이라는 연산 이름은 명세에 없다(초안 grep 0건) → 본문은 "값이 undefined나 null인지 직접 비교"로 쓴다.
  - `||`·`&&`: ToBoolean(leftValue).
  - 관계 비교: IsLessThan에 슬롯 단계 없음 → ToPrimitive(숫자 힌트) → valueOf가 객체를 돌려줘 toString → '[object HTMLAllCollection]' → 둘 다 문자열이면 문자열 비교('[' < 'b').
- WHATWG HTML(common-dom-interfaces.html "The HTMLAllCollection interface", obsolete.html `dom-document-all`):
  - document.all은 Document에 뿌리를 둔 HTMLAllCollection(필터가 모든 요소)을 돌려준다.
  - HTMLAllCollection 객체는 [[Call]]을 더 가진 legacy platform object이고 [[IsHTMLDDA]] 슬롯도 가진다. 그래서 ToBoolean false, undefined·null과의 IsLooselyEqual true("IsStrictlyEqual과 문자열·객체 같은 다른 값과의 IsLooselyEqual은 영향 없음"), typeof "undefined".
  - 이유: document.all의 존재로 옛 UA를 판별하는 콘텐츠와, 옛 UA만 지원하며 존재 검사 없이 document.all을 쓰는 콘텐츠와의 호환.
- 기존 페이지(연결 대상, 모두 order가 365보다 작음):
  - typeof-operator(60) meta.ts:76 "브라우저 호스트의 document.all(명세 부록 B [[IsHTMLDDA]])은 typeof가 'undefined'를 돌려주는 예외인데 다루지 않습니다."
  - short-circuit-evaluation(20) meta.ts:78, type-coercion(30) meta.ts:95 "ToBoolean에는 브라우저 호스트의 document.all(명세 부록 B의 [[IsHTMLDDA]])만 falsy로 다루는 예외가 있지만 이 페이지에서는 다루지 않습니다."
  - equality-operators(40) meta.ts:96 "브라우저 호스트의 document.all(명세 부록 B의 [[IsHTMLDDA]])이 null·undefined와 ==로 같다고 판정되는 예외는 다루지 않습니다."
  - relational-comparison(45) meta.ts:90 "-0과 +0의 비교, document.all, 배열 같은 객체 피연산자의 변환 결과는 다루지 않습니다."
  - live-html-collection(360): HTMLCollection만, HTMLAllCollection 언급 없음(grep 0건).
  - 링크 대상: default-parameters(255), to-primitive(305), type-checking(302, Object.prototype.toString 태그), live-html-collection(360), dom-tree-nodes(350). json(420)·error-handling(470)은 뒤 순서 → 예제에 JSON.stringify·try…catch를 쓰지 않는다.
- 새 페이지와 어긋나는 기존 본문 일반화(Critic 지적, 직접 확인):
  - to-primitive(305) content.mdx:28 "`!`는 ToBoolean이라 ToPrimitive를 부르지 않고 객체는 항상 true이므로" — document.all은 ToBoolean false. 새 페이지가 to-primitive로 링크하므로 링크가 부정확한 원문을 보증하게 된다.
  - proxy-reflect(307) content.mdx:63 "`typeof`는 `[[Call]]` 유무만 보고 내부 메서드를 부르지도…" — typeof 단계는 슬롯을 먼저 본다(프록시는 슬롯이 없어 결과는 [[Call]]로 정해짐).
  - new-operator(160) content.mdx:10 "[typeof 연산자](/concepts/typeof-operator)가 `'function'`을 돌려주는 기준이 `[[Call]]`을 가졌는지이고" — document.all은 [[Call]]이 있는데도 'undefined'.
  - type-coercion:77, typeof-operator:48의 같은 취지 문장은 각 페이지 simplifications가 이미 document.all을 밝혀 덮는다.
- MDX의 file= 없는 ```html 펜스는 Prettier가 들여쓰고 `<meta … />`로 바꾼다(Critic이 `npx prettier --stdin-filepath`로 확인). 어떤 content.mdx도 file= 없는 펜스를 쓰지 않는다 → 최소 문서는 코드 블록이 아니라 문장으로 밝힌다.
- 완료 조건 grep의 예외: `app/concepts/function-definitions/concept.test.ts:296-297`의 `expect(concept.order).toBe(95)`는 그 개념의 order 값이라 순위와 무관하다(Architect 지적).
- vitest 시간 제한: 기본 테스트 5초·훅 10초, `vitest.config.ts`에 올린 값 없음. `tests/examples.test.ts:17-19`와 `tests/run-browser-example.test.ts:13-15`는 `beforeAll(…, 30_000)`. `runBrowserExample` 한 번은 goto + settleMs + QUIET_MS 200ms. 호출마다 새 컨텍스트라 같은 브라우저에서 `Promise.all` 병렬이 가능하다. catch된 오류는 pageerror가 아니다(run-browser-example.ts:138).
- 브라우저 예제 규칙(docs/content-guide.md "브라우저 예제"): `.js`는 최소 문서에 외부 스크립트로 실행, console.log에 원시 값만, 잡히지 않은 예외는 테스트 실패.
- 기존 브라우저 개념의 concept.test(예: event-handler-scope/concept.test.ts:11)는 "Node에서 브라우저 예제를 실행하지 않는다"고 적고 정답 선택지만 검사한다. 오답 모델 실행은 ecmascript 개념(string-symbol-delegation/concept.test.ts의 WRONG)에서만 했다.
- 순위: order 365 → 71번째/96(live-html-collection 70 다음, html-attribute-dom-property 71→72). 고칠 곳: `app/lib/concepts.test.ts`(95→96), `app/components/concept/ConceptPager.test.tsx`(1/95→1/96, 95/95→96/96), `tests/e2e/navigation.spec.ts`(95→96, '96번째', 학습 순서 N≥71은 N+1, '객체' 검색 순위 배열 66,67,80,81,89,92 중 71 이상 +1 → 66,67,81,82,90,93, live-html-collection과 html-attribute-dom-property 사이 새 블록, 두 이웃 블록의 href), `tests/e2e/responsive.spec.ts`(95→96 + 가로 스크롤 케이스), `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md` 목록.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈(직전 개념 구조). 동작 원리 h3:
  1. document.all은 HTMLAllCollection이다(HTML 표준, 모든 요소, 레거시 속성. ECMAScript가 정한 슬롯 동작과 호스트가 슬롯을 주는 것의 구분)
  2. [[IsHTMLDDA]]가 바꾸는 세 곳: typeof, ToBoolean, ==의 undefined·null 비교(부록 B 정의 + 본문 Normative Optional, 조건 "호스트가 웹 브라우저이거나 슬롯을 지원하면")
  3. typeof는 [[Call]]보다 슬롯을 먼저 본다(호출 가능)
  4. 예외가 없는 곳: ===, 다른 값과의 ==, 관계 비교(ToPrimitive), ??·?.·매개변수 기본값(값 직접 비교) — ||·&&는 ToBoolean이라 예외가 적용된다는 대비
  5. 왜 이런 예외가 있나(HTML 표준의 두 부류 레거시 콘텐츠, 권하지 않음)
  6. 식별 정리표(데이터 파일, 8행)
  7. 이 페이지가 다루지 않는 것
- 오답 모델은 손으로 쓰지 않고 실행으로 계산한다. Node vm에는 [[IsHTMLDDA]] 객체가 없으므로 concept.test가 `launchBrowser`·`runBrowserExample`(tests/helpers/run-browser-example.ts)로 Chromium에서 "모델대로 고친 예제 원문"을 실행한다.
  - 모델 소스 = 1번 줄 앞(같은 줄)에 `공통 접두 + try { ` + (원문에만 치환을 적용한 본문) + 마지막 줄 뒤 `} catch (e) { console.log('STOP ' + (e.stack.match(/example\.js:(\d+)/) || [])[1] + ' ' + e.name); }`. 치환은 원문에만 하고 접두에는 하지 않는다(접두의 `document.all(i)`까지 바꾸면 __plain이 자기 자신을 부름). 모든 모델을 같은 방식으로 감싸 "멈추는 모델만 감싼다"는 사전 지식이 필요 없게 한다. `STOP N TypeError` 출력은 "(N번 줄에서 TypeError로 멈춤)"으로 바꿔 앞 출력과 ' / '로 잇는다.
  - 치환마다 횟수를 단언한다(대부분 1회. "→ __undef"처럼 전부 바꾸는 치환은 예제의 document.all 개수).
  - 감싼 원문(치환 없음)의 출력이 expectedOutput과 같음을 단언한다(감싸기가 결과를 바꾸지 않는다는 근거. 예제 3의 function 선언이 블록 안으로 들어가도 같은 출력).
  - 실행은 `settleMs: 0`(타이머 없음), 모든 모델을 `Promise.all`로 병렬. `beforeAll(…, 30_000)`에서 브라우저 하나를 열고 `afterAll`에서 닫는다. Chromium을 쓰는 `it`에는 15_000 이상의 제한을 준다.
- 정리표 8행은 데이터 파일(rules.ts)의 식으로 소스 하나를 만들어(행마다 `console.log(String(식), String(식의 document.all을 undefined로 바꾼 것))`) 한 번 실행하고 2·3열과 대조한다. 칸의 `'undefined'`처럼 따옴표가 있는 문자열 값은 따옴표를 뗀 출력과 비교한다.
- 정리표 칸에 `<`가 있으므로 데이터 파일(`rules.ts`)을 `{rules.map(...)}`으로 그린다(relational-comparison의 pairs.ts 선례, `<code>{'a < b'}</code>`도 normalizeCell이 깨뜨린다는 교훈).
- 버린 대안: 시뮬레이터(로드맵 결정), 오답 모델 손 계산(기존 브라우저 개념 방식. 이번 페이지는 모델 구분이 핵심이라 실행 근거를 남긴다. 비용은 npm test 몇 초), V8 `--allow-natives-syntax`의 undetectable 객체로 Node에서 모델 실행(엔진 내부 기능에 기대고 vitest 플래그가 필요), 정리표를 예제로 등록(퀴즈 없는 예제가 생겨 구조가 달라짐), 이름 접근 예제(범위 밖), 최소 문서를 file= 없는 html 펜스로 보이기(Prettier가 바꿈. `{/* prettier-ignore */}`로 막을 수 있지만 새 패턴이라 문장으로 대신함).

## 4. 변경 파일
- 추가: `app/concepts/document-all/`(meta.ts, content.mdx, route.tsx, concept.test.ts, rules.ts, examples/*.js 6개)
- 수정(연결): typeof-operator meta.ts:76, short-circuit-evaluation meta.ts:78, equality-operators meta.ts:96, type-coercion meta.ts:95, relational-comparison meta.ts:90, 다섯 페이지 related + live-html-collection related
- 수정(기존 본문 일반화, 사용자 결정): to-primitive content.mdx:28, proxy-reflect content.mdx:63, new-operator content.mdx:10, to-primitive·new-operator related
- 수정(순위·등록): 2절 순위 목록
- 수정(계획): 이 계획 문서(구현 진행), 로드맵 8 3번 행 상태(finalize 때)
- 변경하지 않음: 공통 코드(tests/helpers 포함), 연결 페이지 예제·reviewedAt, 위 3곳 외의 연결 페이지 본문

## 5. 위험 요소
- 명세 위치 오기 → "슬롯은 부록 B에서 정의하고, 바뀌는 단계는 본문 세 알고리즘에 규범적 선택(Normative Optional)으로 들어 있다"로 쓰고 절 번호·단계 번호는 쓰지 않는다 — 작업 2
- ECMAScript와 호스트 섞기 → "명세는 슬롯이 있을 때의 동작만 정하고 그런 객체를 만들지 않는다(Note, 설명용), 슬롯을 주는 것은 HTML 표준" 문장 고정 — 작업 2
- 줄별 증거 범위 → 틀린 모델과 출력이 같은 줄이 여럿이다(예제 1 전체가 "정말 undefined" 모델과 같음, 예제 3의 3번 줄·예제 4의 2번 줄·예제 6의 1번 줄 등). 작업 3의 줄별 배제 표대로 쓰고, 같은 줄은 "이 줄은 X 모델과 같고 Y만 배제한다"고 밝힌다 — 작업 3
- "IsUndefined·IsNull" 같은 없는 연산 이름 → 본문은 명세 문구("값이 undefined나 null인지")로 — 작업 2
- ??와 기본값의 조건 차이(??·?.는 undefined·null, 기본값은 undefined만) → 본문에 구분해 쓴다 — 작업 2
- 관계 비교 서술의 귀속 → '[' < 'b'의 문자열 비교는 relational-comparison, ToPrimitive의 valueOf→toString은 to-primitive 링크. "undefined였다면 false"는 정리표 행으로 실행 대조 — 작업 2·3
- 호출 예제의 인과 → "typeof 단계에서 슬롯 확인이 [[Call]] 확인보다 앞에 있다"는 명세 단계 서술이고, 출력이 보여 주는 것은 "부를 수 있는데도 'undefined'"라는 결과까지라고 구분 — 작업 2·3
- 숨은 조건(최소 문서의 요소 5개) → 예제 절 첫머리 문장으로 "예제는 실행기가 만든 최소 문서(html, head, meta, body와 예제를 불러오는 script 요소 다섯 개)에서 실행된다"고 밝히고, concept.test가 `JS_DOCUMENT`의 요소 목록이 그 다섯과 같음을 단언 — 작업 3·4
- 오답 모델 실행 실패(치환이 0번 일어남, 줄 번호 어긋남) → 치환 횟수 단언, 접두 코드는 1번 줄에 붙임, 모델 출력이 선택지와 같음을 단언 — 작업 4
- concept.test가 Chromium을 띄워 느려짐·Chromium 없음 → examples.test와 같은 `launchBrowser`(없으면 설치 안내 오류), 브라우저 하나를 beforeAll로 열어 공유 — 작업 4
- MDX: 정리표 `<`, 퀴즈 explanation의 큰따옴표·백슬래시, 도입 `*`·`_` → 데이터 파일, 제약 검사 — 작업 3·4
- 순위 누락 → grep 완료 조건 + `학습 순서 96 / 96`·`position toBe(96)` + navigation 이웃 href 2곳 — 작업 5
- '객체' 검색 → title·summary·tags에 '객체' 없음 단언 — 작업 4
- 기존 본문의 일반화가 새 페이지와 모순(링크가 부정확한 원문을 보증) → 작업 6의 세 문장 수정, 각 페이지 테스트로 확인 — 작업 6
- 완료 조건 grep의 거짓 양성(function-definitions의 order 95) → 예외로 명시하고 그 줄은 고치지 않음 — 작업 5
- concept.test 시간 초과 → settleMs 0, Promise.all, beforeAll 30초·it 15초 — 작업 4
- 연결 문장이 기존 서술을 틀어지게 함 → "다루지 않습니다" 부분만 "document.all 개념에서 다룹니다"로, relational-comparison은 문장을 나눠 document.all만 연결 — 작업 6

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "document-all|document.all|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/document-all`): (1) '학습 순서 71 / 96', 이전 live-html-collection·다음 html-attribute-dom-property (2) 정리표 8행·결과 표 6행, region 2개 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) 홈 검색 'document.all'로 새 페이지가 나옴, live-html-collection의 '다음 개념'이 새 페이지, to-primitive·new-operator 본문의 새 링크가 새 페이지로 이동.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 6개와 meta
- 예제(글자 그대로):
```js
// 1. three-exceptions.js — ['undefined', 'true true', 'true false']
console.log(typeof document.all);
console.log(document.all == null, document.all == undefined);
console.log(!document.all, Boolean(document.all));
// 2. real-collection.js — ['false false', '[object HTMLAllCollection]', '5 HTML']
console.log(document.all === undefined, document.all === null);
console.log(Object.prototype.toString.call(document.all));
console.log(document.all.length, document.all[0].tagName);
// 3. nullish-vs-falsy.js — ['true 5', 'false true', 'true'] (구현 때 실행으로 재확인)
var all = document.all;
console.log((all ?? 'nullish') === all, all?.length);
console.log((all || 'fallback') === all, (all && 'and') === all);
function pick(value = 'default') { return value === all; }
console.log(pick(all));
// 4. other-comparisons.js — ['true false', 'false false', 'true false']
console.log(document.all == '[object HTMLAllCollection]', undefined == '[object HTMLAllCollection]');
console.log(document.all == false, document.all == 0);
console.log(document.all < 'b', undefined < 'b');
// 5. callable.js — ['undefined function', 'HTML SCRIPT']
console.log(typeof document.all, typeof document.all.item);
console.log(document.all(0).tagName, document.all(4).tagName);
// 6. legacy-detection.js — ['standard branch', 'HTML HEAD META BODY SCRIPT']
if (document.all) {
  console.log('old browser branch');
} else {
  console.log('standard branch');
}
var tags = [];
for (var i = 0; i < document.all.length; i++) tags.push(document.all[i].tagName);
console.log(tags.join(' '));
```
- meta: slug `document-all`, title `document.all: 요소 컬렉션인데 typeof는 왜 'undefined'일까`, category browser, order 365, reviewedAt null, 예제 모두 `runtime: 'browser'`(resources 없음, settleMs 기본).
  - summary(155자, '객체' 없음): `document.all은 모든 요소를 담은 HTMLAllCollection인데 typeof가 'undefined', ToBoolean이 false, == null이 true입니다. [[IsHTMLDDA]] 슬롯이 만드는 세 예외와 ===·??·?.처럼 예외가 없는 곳을 봅니다.`
  - tags('객체' 없음): document.all, HTMLAllCollection, IsHTMLDDA, typeof, ToBoolean, 느슨한 동등 비교, ===, ??, ?., 매개변수 기본값, 레거시 호환, 브라우저 판별, Normative Optional.
  - goals(백틱 없음): (1) document.all의 typeof·ToBoolean·undefined·null과의 == 결과를 [[IsHTMLDDA]] 슬롯의 세 예외로 설명할 수 있다. (2) ===, 다른 값과의 ==, 관계 비교, ??·?.·매개변수 기본값에서는 예외가 적용되지 않아 document.all이 컬렉션으로 다뤄진다는 것을 예측할 수 있다. (3) 명세가 정한 슬롯 동작과 HTML 표준이 document.all에 슬롯을 주는 것을 구분하고, 이런 예외가 레거시 호환 때문에 있다는 것을 설명할 수 있다.
  - prerequisites: typeof 연산자(typeof-operator), 동등 비교(equality-operators), 단축 평가(short-circuit-evaluation), HTMLCollection은 살아 있다(live-html-collection). label은 각 페이지 제목 앞부분.
  - related: typeof-operator, equality-operators, short-circuit-evaluation, type-coercion, relational-comparison, to-primitive, default-parameters, type-checking, live-html-collection.
  - simplifications(문구 그대로):
    1. `document.all은 책 범위 밖의 레거시 호환 주제입니다. 이 페이지는 예외가 어떻게 정해지는지를 설명할 뿐 새 코드에서 document.all을 쓰라고 권하지 않습니다.`
    2. `ECMAScript 명세는 [[IsHTMLDDA]] 슬롯을 부록 B에서 정의하고, 이 슬롯이 바꾸는 단계를 ToBoolean, IsLooselyEqual, typeof 평가에 "Normative Optional"로 표시해 넣어 호스트가 웹 브라우저이거나 이 슬롯을 지원할 때만 적용합니다. 절 번호와 단계 번호는 쓰지 않습니다.`
    3. `Node에는 document.all이 없어 예제는 Chromium에서 실행한 결과입니다. 예제는 브라우저 예제 실행기의 최소 문서에서 실행되며 그 문서의 요소는 html, head, meta, body, script 다섯 개입니다.`
    4. `HTMLAllCollection이 id와 name으로 요소를 찾는 규칙(같은 이름이 여럿이면 HTMLCollection을 돌려주는 것 포함)과 item·namedItem 메서드, 호출할 때 인수를 바꾸는 규칙은 다루지 않습니다. 예제 5의 호출은 typeof가 슬롯을 먼저 본다는 것을 보이려는 용도입니다.`
    5. `document.all을 문자열 '[object HTMLAllCollection]'로 바꾸는 ToPrimitive의 과정(valueOf가 객체를 돌려줘 toString을 쓰는 것)은 객체를 원시 값으로 개념에서, 두 문자열의 관계 비교는 관계 비교 개념에서, Object.prototype.toString의 태그는 타입 확인 방법 개념에서 다룹니다.`
    6. `document.all이 [[Call]]을 가져서 생기는 다른 차이는 다루지 않습니다.`
    7. `예제의 console은 ECMAScript 언어가 아니라 호스트가 제공하는 API입니다.`
  - references: tc39 sec-toboolean, sec-islooselyequal, sec-isstrictlyequal, sec-typeof-operator-runtime-semantics-evaluation, sec-IsHTMLDDA-internal-slot, sec-binary-logical-operators-runtime-semantics-evaluation(??·||·&&), sec-optional-chaining-evaluation; WHATWG HTML the-htmlallcollection-interface, dom-document-all; MDN ko Document/all, HTMLAllCollection(실제로 열어 200 확인, 없으면 en-US).
- 완료 조건: examples.test에서 6개 통과(3번은 바꾼 줄로 실행 재확인), summary 160자 이하·'객체' 없음, slug 모두 존재.

### 2. 본문 동작 원리
- 도입 첫 문단(고정, `*`·`_` 없음): "`typeof document.all`은 `'undefined'`이고 `if (document.all)`의 조건은 거짓입니다. 그런데 `document.all.length`는 문서의 요소 수를 돌려주고 `document.all[0]`은 `html` 요소입니다. `document.all`은 `undefined`가 아니라 문서의 모든 요소를 담은 컬렉션인데, 명세의 [[IsHTMLDDA]] 슬롯이 세 곳에서만 `undefined`처럼 보이게 만듭니다. 이 페이지는 그 세 곳과, 예외가 적용되지 않는 곳을 봅니다." + 둘째 문단: 전제 링크([typeof 연산자](/concepts/typeof-operator), [동등 비교](/concepts/equality-operators), [단축 평가](/concepts/short-circuit-evaluation), [HTMLCollection은 살아 있다](/concepts/live-html-collection)), 책 범위 밖 주제라는 한 문장.
- h3: 3절 순서. 핵심 문구:
  - h3 1: HTML 표준의 document.all(Document에 뿌리를 둔 HTMLAllCollection, 필터는 모든 요소). HTMLCollection과 비슷하지만 [[Call]]을 더 가진 legacy platform object이고 [[IsHTMLDDA]] 슬롯을 가진다. 명세(ECMAScript)는 슬롯이 있을 때의 동작만 정하고 이런 객체를 만들지 않으며, 부록 B의 Note(설명용)는 알려진 예가 document.all뿐이라고 적는다. 예제 2.
  - h3 2: 세 곳 — typeof(슬롯 있으면 "undefined"), ToBoolean(false → `!`, `if`, `||`·`&&`), IsLooselyEqual(한쪽이 슬롯 객체이고 다른 쪽이 undefined·null이면 true). 위치는 simplifications 2 문장과 같은 내용으로 본문에 한 번("Normative Optional"은 기존 페이지처럼 원문 그대로 따옴표). 예제 1(+예제 1만으로는 "정말 undefined" 모델과 구별되지 않음 → 예제 2).
  - h3 3: typeof 단계는 객체일 때 슬롯 확인 → [[Call]] 확인 순서라, 부를 수 있는 document.all도 'function'이 아니라 'undefined'. 예제 5. (단계 순서는 명세 서술, 출력이 보이는 것은 "부를 수 있는데도 'undefined'")
  - h3 4: 예외가 없는 곳 — IsStrictlyEqual(타입이 다르면 false), IsLooselyEqual의 다른 단계(문자열과는 ToPrimitive로 '[object HTMLAllCollection]', false와는 숫자 0과의 비교로 바뀐 뒤 ToPrimitive로 얻은 문자열이 숫자로 NaN이 되어 false. undefined도 `== false`는 false지만 그것은 다른 단계에서 정해지는 결과라 같은 값이 다른 규칙에서 나온다는 것을 밝힘), 관계 비교(슬롯 단계 없음 → ToPrimitive → 문자열 비교, to-primitive·relational-comparison 링크), `??`·`?.`(값이 undefined나 null인지 직접 비교), 매개변수 기본값(값이 undefined인지 비교, default-parameters 링크). `||`·`&&`는 ToBoolean이라 예외가 적용되는 대비. 예제 3·4.
  - h3 5: HTML 표준이 밝힌 이유(두 부류의 레거시 콘텐츠). 예제 6은 존재 검사 분기는 표준 분기로 가고, 검사 없이 쓰는 코드는 그대로 동작한다는 것. 권하지 않음.
  - h3 6: 정리표(작업 3). h3 7: 다루지 않는 것(이름 접근, [[Call]] 세부).
- 완료 조건: h3 순서·제목 고정, 도입 첫 문단 `*`·`_` 없음, content-integrity 통과.

### 3. 예제·퀴즈·정리표·결과와 이유·흔한 오해
- `## 예제` 첫머리 문장(코드 블록 없음): 예제는 Chromium에서 실행했고, 실행기가 만든 최소 문서(html, head, meta, body와 예제를 불러오는 script, 요소 다섯 개)에서 실행되며 예제 2·5·6의 개수와 태그 이름은 이 문서에서 나온다. console은 호스트 API라는 문장. `### 예제 N: …` 6개 + PredictQuiz(정답 = expectedOutput ' / ' 연결). 오답 모델(아래 값은 계획 때 예상한 값. concept.test가 Chromium에서 모델대로 고친 원문을 실행해 재계산하고 선택지와 대조한다. 값이 다르면 실행 값을 쓰고 계획 변경 이력에 남긴다. 정답 위치를 퀴즈마다 섞는다):
  - 공통 접두(1번 줄 앞, 같은 줄): `var __plain = function (i) { return document.all(i); }; Object.defineProperty(__plain, 'length', { value: document.all.length });`(슬롯 없는 호출 가능한 컬렉션), `var __obj = {};`(슬롯도 [[Call]]도 없는 값), `var __undef = undefined;`
  - Q1(정답 `undefined / true true / true false`): A 슬롯 없는 호출 가능한 컬렉션(document.all → __plain) `function / false false / false true`, B 슬롯도 [[Call]]도 없는 값(→ __obj) `object / false false / false true`, C typeof만 예외(2·3번 줄만 → __plain) `undefined / false false / false true`.
  - Q2(정답 `false false / [object HTMLAllCollection] / 5 HTML`): A 정말 undefined(→ __undef) `true false / [object Undefined] / (3번 줄에서 TypeError로 멈춤)`, B ===도 ==처럼 예외(1번 줄 `===` → `==`) `true true / [object HTMLAllCollection] / 5 HTML`, C getElementsByTagName('*')와 같은 HTMLCollection(→ `document.getElementsByTagName('*')`) `false false / [object HTMLCollection] / 5 HTML`.
  - Q3(정답 `true 5 / false true / true`): A 정말 undefined `false undefined / false true / false`, B ??·?.도 == null로 판정(`all ?? 'nullish'` → `(all == null ? 'nullish' : all)`, `all?.length` → `(all == null ? undefined : all.length)`) `false undefined / false true / true`, C ToBoolean 예외 없음(→ __plain) `true 5 / true false / true`.
  - Q4(정답 `true false / false false / true false`): A 모든 비교에서 undefined처럼(document.all → __undef) `false false / false false / false false`, B ==가 document.all을 false로 바꿔 비교(`document.all ==` → `Boolean(document.all) ==`) `false false / true true / true false`, C 관계 비교도 undefined처럼(3번 줄만 → __undef) `true false / false false / false false`.
  - Q5(정답 `undefined function / HTML SCRIPT`): A 슬롯 없음(1번 줄의 첫 번째 `typeof document.all,`만 → `typeof __plain,`, 치환 1회. `typeof document.all.item`은 그대로 — 둘 다 바꾸면 item 메서드도 없는 섞인 모델) `function function / HTML SCRIPT`, B typeof가 'undefined'이니 부를 수 없음(2번 줄 `document.all(` → `__obj(`) `undefined function / (2번 줄에서 TypeError로 멈춤)`, C 정말 undefined `(1번 줄에서 TypeError로 멈춤)`.
  - Q6(정답 `standard branch / HTML HEAD META BODY SCRIPT`): A ToBoolean 예외 없음(1번 줄 `if (document.all)` → `if (__plain)`) `old browser branch / HTML HEAD META BODY SCRIPT`, B 정말 undefined `standard branch / (7번 줄에서 TypeError로 멈춤)`, C body 안 요소만(7번 줄의 document.all → `document.body.getElementsByTagName('*')`) `standard branch / SCRIPT`.
- 결과와 이유의 줄별 배제(모델 이름은 위 Q의 A·B·C, U = 정말 undefined. "같음"은 그 모델도 같은 출력):
  - 예제 1: 1번 줄은 Q1 A·B 배제(C·U 같음), 2·3번 줄은 Q1 A·B·C 배제(U 같음) → 예제 1 전체가 U와 같다고 밝히고 예제 2로 넘긴다.
  - 예제 2: 1번 줄은 U·Q2 B 배제(C 같음), 2번 줄은 U·Q2 C 배제(B 같음), 3번 줄은 U 배제(B·C 같음).
  - 예제 3: 2번 줄은 U·Q3 B 배제(C 같음), 3번 줄은 Q3 C만 배제(U·B 같음), 5번 줄은 U만 배제(B·C 같음).
  - 예제 4: 1번 줄은 Q4 A·B 배제(C 같음), 2번 줄은 Q4 B만 배제(A·C 같음 — undefined여도 false false), 3번 줄은 Q4 A·C 배제(B 같음).
  - 예제 5: 1번 줄은 Q5 A·C 배제(B 같음), 2번 줄은 Q5 B 배제(A 같음).
  - 예제 6: 1~5번 줄은 Q6 A만 배제(B·C 같음), 7·8번 줄은 Q6 B·C 배제.
  - concept.test가 모델 출력을 줄 단위로 비교해 이 표와 같음을 단언한다(모델 출력을 ' / '로 나눠 줄별 동일 여부 계산).
- 정리표 `rules.ts`(머리 `식 | document.all일 때 | undefined였다면 | 정하는 규칙`, 8행, region 래퍼 aria-label `식별 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)`):
  1. `typeof document.all` | `'undefined'` | `'undefined'` | typeof의 슬롯 단계
  2. `!document.all` | `true` | `true` | ToBoolean의 슬롯 단계
  3. `document.all == null` | `true` | `true` | IsLooselyEqual의 슬롯 단계
  4. `document.all === undefined` | `false` | `true` | IsStrictlyEqual은 슬롯을 보지 않음
  5. `document.all == '[object HTMLAllCollection]'` | `true` | `false` | ==의 다른 단계(ToPrimitive)
  6. `(document.all ?? 0) === document.all` | `true` | `false` | ??는 값이 undefined·null인지 비교
  7. `document.all?.length > 0` | `true` | `false` | ?.도 같음
  8. `document.all < 'b'` | `true` | `false` | 관계 비교에는 슬롯 단계가 없음(ToPrimitive 뒤 문자열 비교)
  - (계획 초안의 `document.all == false` 행은 두 열이 같은 값이지만 다른 규칙에서 나와 슬롯 예외로 오해될 수 있어 뺐다. 그 내용은 예제 4의 2번 줄 설명이 맡는다.)
  - concept.test가 Chromium에서 각 식과 document.all을 undefined로 바꾼 식을 한 번의 실행으로 평가해 2·3열과 대조한다.
- 결과 표 region 래퍼(`예제 결과 표(…)`), `## 결과와 이유`: 결과 표(`예제 | 결과` 6행) + `### 예제 N` 6개(줄 단위로 어떤 모델을 배제하는지, 예제 1은 "정말 undefined" 모델과 구별되지 않는다고 명시) + `### 흔한 오해` 3개(Callout misconception, 제목 백틱 없음):
  1. "typeof가 'undefined'이니 document.all은 없는 값이다"(예제 1·2)
  2. "document.all은 거짓 같은 값이라 ??로도 기본값을 줄 수 있다"(예제 3)
  3. "document.all은 undefined와 모든 면에서 같게 비교된다"(예제 4)
- 완료 조건: result-tables·content-integrity 통과, 퀴즈 6개 정답이 expectedOutput과 일치.

### 4. concept.test
- 검사: 예제 id·file·runtime(browser)·`### 예제 N` 순서, 예제 파일 비ASCII·eval·`JSON`·`try` 없음, 퀴즈 정답 = expectedOutput, 정답 위치가 모두 같지 않음, 오답 모델 재계산(3절 전략: 일괄 감싸기, 원문에만 치환, 치환 횟수 단언, 감싼 원문 = expectedOutput, settleMs 0, Promise.all, beforeAll 30_000, it 15_000 이상)과 선택지 대조, 줄별 배제 표 대조, 정리표 8행을 rules.ts와 한 번의 Chromium 평가로 대조, 결과 표 6행, summary 160자·'객체' 없음, goals 백틱 없음, 도입 첫 문단 `*`·`_` 없음, explanation 큰따옴표·백슬래시 없음, 본문에 'IsUndefined'·'IsNull'·'JSON' 없음, `JS_DOCUMENT`의 요소가 html·head·meta·body·script 다섯 개, 연결 5곳과 본문 3곳 문장.
- 파일 머리 주석: 기존 브라우저 개념과 달리 오답 모델과 정리표를 Chromium에서 실행한다는 것과 이유(모델 구분이 이 페이지의 핵심, Node에는 슬롯 객체가 없음).
- 완료 조건: `npx vitest run app/concepts/document-all` 통과(시간 기록).

### 5. 순위·등록
- 2절 순위 목록 전부. 새 navigation 블록(71 / 96, 이전 live-html-collection, 다음 html-attribute-dom-property)과 두 이웃 블록 href, a11y 케이스 `document.all`, responsive 가로 스크롤 케이스, build-output describe(region 2개, `<details>` 6개 이상, 정답 문자열 `undefined / true true / true false`), content-guide 목록.
- 완료 조건: `grep -rnE "/ 95\b|toHaveCount\(95\)|toBe\(95\)|95번째" app tests docs` 결과가 `app/concepts/function-definitions/concept.test.ts`의 `expect(concept.order).toBe(95)`(그 개념의 order, 고치지 않음)뿐, `학습 순서 96 / 96`·`position toBe(96)` 존재(마지막 개념 줄을 직접 확인 — 직전 두 개념에서 서브에이전트가 마지막 줄을 잘못 바꿈), navigation.spec에서 `document-all` href 3곳 이상, `npm test`·`test:build` 통과.

### 6. 연결
- typeof-operator meta.ts:76 → "…typeof가 'undefined'를 돌려주는 예외이며 document.all 개념에서 다룹니다." + related.
- short-circuit-evaluation meta.ts:78, type-coercion meta.ts:95 → "ToBoolean에는 브라우저 호스트의 document.all(명세 부록 B의 [[IsHTMLDDA]])만 falsy로 다루는 예외가 있으며 document.all 개념에서 다룹니다." + related.
- equality-operators meta.ts:96 → "…같다고 판정되는 예외는 document.all 개념에서 다룹니다." + related.
- relational-comparison meta.ts:90 → "-0과 +0의 비교와 배열 같은 객체 피연산자의 변환 결과는 다루지 않으며, document.all을 관계 비교에 쓰는 경우는 document.all 개념에서 다룹니다." + related.
- live-html-collection related에 document-all.
- 기존 본문 일반화(사용자 결정):
  - to-primitive content.mdx:28 "…ToPrimitive를 부르지 않고 객체는 항상 true이므로" → "…ToPrimitive를 부르지 않고 객체는 항상 true이므로(브라우저의 [document.all](/concepts/document-all)은 예외)". + related.
  - proxy-reflect content.mdx:63 "`typeof`는 `[[Call]]` 유무만 보고 내부 메서드를 부르지도 취소 여부를 확인하지도 않으므로" → "프록시에서 `typeof`의 결과는 `[[Call]]` 유무로 정해지고 `typeof`는 내부 메서드를 부르지도 취소 여부를 확인하지도 않으므로". (링크 없음)
  - new-operator content.mdx:10 "…`'function'`을 돌려주는 기준이 `[[Call]]`을 가졌는지이고" → "…`'function'`을 돌려주는 기준이 `[[Call]]`을 가졌는지이고(브라우저의 [document.all](/concepts/document-all)은 `[[Call]]`이 있어도 `'undefined'`인 예외)". + related.
  - 세 페이지의 concept.test가 바뀐 문장을 고정하고 있으면 함께 맞춘다. Prettier 줄바꿈 뒤 인라인 코드 공백 함정 확인.
- 완료 조건: 연결·수정한 아홉 페이지 테스트 통과, reviewedAt·예제 불변.

### 7. 전체 검증
- AGENTS.md 검증 순서(e2e 축소 명령), 6절 브라우저 시나리오.

## 변경 이력

- 2026-12-03 (구현 중 실행 결과): 줄별 배제 목록의 "같음"을 concept.test 실행 결과(SAME_AS_ANSWER)에 맞춰 보완 — 예제 2의 2·3번 줄에 Q2 B, 예제 4의 3번 줄에 Q4 B, 예제 5의 2번 줄에 Q5 A. 본문 결과와 이유에도 같은 내용을 넣음. 완료 조건 변경 없음 — 단계 3·4.

## 구현 진행

- baseline (2026-12-03, `090ea76`): lint·format:check·typecheck 통과, `npm test` 209파일 7970개 통과
- [x] 1·2·3. 예제 6개·meta·rules.ts·본문·퀴즈·결과와 이유 — 예제 6개 계획과 글자 일치(callable.js는 scratchpad와 cmp 일치), examples·content-integrity·result-tables(document-all) 25개 통과(메인 재실행). 메인 수정: 11행 링크 라벨 2개를 대상 페이지 제목으로(HTMLCollection은 살아 있다, 타입 확인 방법), 31행 "보통 객체처럼"을 "다른 객체와 같은 규칙으로"(document.all은 exotic object라 명세 용어 ordinary object와 충돌). 서브에이전트 변경: 정리표 7행 규칙 칸 "?.도 값이 undefined나 null인지 비교"(계획 "?.도 같음"보다 자립적), MDN HTMLAllCollection은 ko 404라 en-US.
- [x] 5·6. 순위·등록·연결·기존 본문 — grep 결과 function-definitions의 order 95 한 줄뿐, `학습 순서 96 / 96`(ConceptPager.test.tsx:28)·position 96, navigation DOCUMENT_ALL_PATH href 3곳, 연결 5곳·본문 3곳 계획 문장과 일치(메인이 diff로 확인), reviewedAt 불변.
- [x] 4. concept.test — 70개 통과(2.1초, 메인 재실행). 오답 모델 18개+U를 Chromium에서 실행해 선택지·줄별 배제 데이터와 대조, 정리표 8행 한 번 실행 대조. 메인 수정: 본문 결과와 이유에 같은 출력 모델 3곳 보완(변경 이력).
- 전체 검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 210파일 8065개, `npm run test:build` 748개, navigation.spec 16개, 축소 e2e 8개 통과, 빌드 HTML 인라인 코드 연속 공백 0건.
- 브라우저 (dev 재시작 후 5173): 학습 순서 71 / 96·이전 live-html-collection·다음 html-attribute-dom-property, region 2개(8행·6행), h3 7개, 퀴즈 1 오답("오답입니다. 정답은 3번")·정답 피드백, 375px scrollWidth 375(정리표 region만 473/343 가로 스크롤), 새로 불러온 뒤 콘솔 오류 없음(재시작 전 로드의 500 두 건만 남음, 서버 로그 오류 없음), to-primitive·new-operator·live-html-collection에 새 페이지 링크, 홈 `?q=document.all` 검색 결과가 새 페이지 하나 — 모두 통과.
- 리뷰 1차 (critical-code-review, Opus 명세 검토 + 메인 판정): High 6 (메인 수정) · Medium 1 · Low 5 (보고) → 수정 범위 재확인 통과
  - High 수정(content.mdx): 34행 "undefined는 undefined·null이 아닌 값과 ==로 같지 않다"는 규칙에 반례(`undefined == document.all` true) → "false가 0으로 바뀐 뒤 맞는 단계가 없어 마지막 단계에서 false"로 / 예제 4 퀴즈 해설 "각 줄의 둘째 값은 undefined" → "1번 줄과 3번 줄의" / 예제 1 결과와 이유 "슬롯이 없는 세 모델"(셋째는 typeof만 예외인 모델) → 세 모델을 이름으로 소개하고 1번 줄은 typeof만 예외 모델과 같다고 / 43행 "그래서 document.all만"의 원인 귀속 → Note(설명용)가 밝힌 것으로 / 11행 "그래서 === undefined는 false…"의 원인 귀속(=== false는 타입 차이, 태그는 toStringTag) → "예제 2에서"로 / 흔한 오해 3의 `===` 예제 번호(예제 2).
  - 재검증: lint·format:check·typecheck, `npm test` 210파일 8065개, `test:build` 748개 통과. e2e는 본문 문구만 바뀌어 다시 돌리지 않음.
  - Medium: `app/concepts/to-primitive/scenarios.ts:381` 시뮬레이터 문구 "ToBoolean이 객체를 항상 true로 보므로"가 같은 페이지 본문 28행 수정과 달리 그대로(사용자 결정 범위 밖이라 남김)
  - Low: `to-primitive/content.mdx:28` "항상 true…(예외)" 표현 충돌 / `document-all/content.mdx:95` 다루지 않는 것의 "quirks 모드"(현행 표준에 quirks 분기 없음) / `document-all/content.mdx:31` "다른 객체와 같은 규칙"에 ECMAScript 알고리즘 한정 없음 / `primitive-methods/content.mdx:48·255·292·320` "객체는 truthy" 단정(simplifications로도 안 덮임) / concept.test는 결과와 이유 문장·퀴즈 해설의 사실 주장을 검증하지 못함
- 사용자 검토 1차 (2026-12-03, Low 2건 반영): content.mdx 43행 "존재 검사는 거짓으로 판정"을 세 예외를 거치는 검사(`if (document.all)`·`typeof … != 'undefined'`·`!= null`)로 한정하고 `!== undefined`는 '있다'로 판정된다는 문장 추가(근거: 예제 2 + Chromium 156 탐침 strictNe true) / 279행 "없는 값"→"없는 객체" / 295행 "typeof에 슬롯이 없다고"→"슬롯 단계가 없다고"(2회). 검토가 든 `'all' in document`(Chromium 156 탐침 true)는 예제로 검증되지 않아 본문에 넣지 않음.
  - 재검증: prettier 통과, vitest document-all·content-integrity·result-tables·examples 4파일 2331개 통과.
- 사용자 재검토 (2026-12-03, Low 1건): 43행 "예제 6이 두 경우를"이 새로 넣은 `!==` 문장 뒤에서 모호해져 "예제 6이 존재 검사와 검사 없는 사용을"로 풀어 씀. prettier·vitest document-all·content-integrity 통과.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. 예제 6개·퀴즈 6개·결과 표 6행·정리표 8행·흔한 오해 3개, 연결 5곳·기존 본문 일반화 3곳, 71번째 이후 순위 +1과 등록을 마쳤다.
- 달라진 점: 줄별 배제 목록의 "같음"을 concept.test 실행 결과(SAME_AS_ANSWER)에 맞춰 보완했다(변경 이력, 완료 조건 변경 없음). 사용자 검토 두 차례로 43·279·295행 문장을 고쳤다. reviewedAt '2026-12-03'을 사용자 결정으로 같은 커밋에 기록했다.

### 코드 리뷰
- 리뷰 1차 High 6건(규칙 반례, 퀴즈 해설 사실 오류, 섞인 모델 설명, 원인 귀속 2곳, 예제 번호)은 메인이 고쳤다. 사용자 검토 Low 3건도 반영했다.
- 사용자가 "승인, 마무리"를 골라 Medium `to-primitive/scenarios.ts:381` 시뮬레이터 문구와 Low 5건은 남겼다.

### 후속 작업
- [ ] `to-primitive/scenarios.ts:381` 시뮬레이터 문구 "ToBoolean이 객체를 항상 true로 보므로"를 본문 28행과 맞출지 결정
- [ ] `primitive-methods/content.mdx` "객체는 truthy" 단정 4곳(document.all 예외) 정리 여부
- [ ] `document-all/content.mdx:95` 다루지 않는 것의 "quirks 모드" 표현 재확인(현행 표준에 quirks 분기 없음)
- [ ] 로드맵 8 표의 3번 행 설명에 남은 "IsUndefined·IsNull"(명세에 없는 연산 이름) 표기 정리

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰 1차 지적 6건을 High로 판정해 승인 전에 고침 — 34행 "undefined는 undefined·null이 아닌 값과 ==로 같지 않다"는 바로 이 페이지의 `undefined == document.all`(true)이 반례였습니다. 페이지의 사실 주장이 틀리거나 같은 페이지 안에서 모순되면 출력이 맞아도 높게 본다는 기준을 적용했습니다.
- [Claude 판단] 사용자 검토가 제안한 `'all' in document` 문장은 넣지 않음 — Chromium 156 탐침에서 true였지만 이를 보이는 예제가 없습니다. 예제 2(`document.all === undefined`가 false)로 뒷받침되는 `!== undefined`만 썼습니다. 실행 결과 주장은 예제로 검증한다는 원칙 때문입니다.
- [무검토 승인] 브라우저 개념의 concept.test가 Chromium에서 오답 모델을 실행 — Node vm에는 [[IsHTMLDDA]] 객체가 없어 오답 모델을 손으로 계산할 수밖에 없었습니다. 모델대로 고친 예제를 `runBrowserExample`로 한 번에(Promise.all, settleMs 0) 실행해 퀴즈 선택지와 줄별 동일 행렬을 대조합니다. npm test 시간은 약 2초 늘었습니다.
- [무검토 승인] 예제 1이 "정말 undefined" 모델과 출력이 같다고 본문에 밝히고, 그 모델은 예제 2가 배제한다고 씀 — 세 예외의 출력만으로는 컬렉션인지 undefined인지 구별되지 않기 때문입니다.
- [무검토 승인] 정리표를 데이터 파일(rules.ts)로 두고 각 식과 `document.all`을 `(void 0)`으로 바꾼 식을 Chromium에서 한 번 실행해 칸과 대조 — 표 칸의 `<`·`?.`를 MDX 표에 직접 쓰지 않고, 손으로 채운 칸이 틀리는 것을 막습니다.
- 관계 비교 한 줄 포함(relational-comparison 연결), `document.all(0)` 호출 예제 포함, 기존 본문 일반화 3곳(to-primitive·proxy-reflect·new-operator) 이번에 수정 — 사용자가 고른 결정입니다.

#### 배경지식
- [[IsHTMLDDA]] 슬롯의 정의는 부록 B에 있고, 실제로 바뀌는 단계는 본문 ToBoolean·IsLooselyEqual·typeof의 "Normative Optional" 블록입니다. 명세는 이런 객체를 만들지 않고, 호스트(HTML)가 HTMLAllCollection에 이 슬롯을 줍니다.
- typeof는 객체이면 슬롯 → [[Call]] → "object" 순서로 봅니다. 그래서 부를 수 있는 document.all도 `'undefined'`입니다.
- IsLooselyEqual의 예외는 한쪽이 슬롯 객체이고 다른 쪽이 undefined·null일 때뿐입니다. 다른 값과의 `==`와 관계 비교는 ToPrimitive로 가서 `'[object HTMLAllCollection]'` 문자열로 비교됩니다.
- `??`·`?.`·매개변수 기본값은 값이 undefined(·null)인지 직접 비교하므로 슬롯을 보지 않습니다. `||`·`&&`는 ToBoolean을 써서 예외가 적용됩니다.
- HTML 표준은 이 예외의 이유를 레거시 호환으로 듭니다. `if (document.all)`로 옛 브라우저를 알아보는 코드는 표준 분기로 가고, 검사 없이 쓰는 코드는 컬렉션이 그대로 동작합니다.

#### 확인 질문
1. `document.all == null`은 true인데 `document.all == false`는 왜 false인가? `undefined == false`도 false인데 두 false는 같은 이유인가?
   <details><summary>답</summary>슬롯 예외는 상대가 undefined·null일 때만 적용됩니다. `document.all == false`는 false를 0으로 바꾼 뒤 document.all을 ToPrimitive로 바꿔 `'[object HTMLAllCollection]' == 0`(NaN 비교)이라 false입니다. `undefined == false`는 false가 0이 된 뒤 undefined와 0의 비교에 맞는 단계가 없어 마지막 단계에서 false입니다. 같은 false가 다른 단계에서 나옵니다. 근거: content.mdx 29~39행 절, 예제 4.</details>
2. `typeof document.all`이 `'undefined'`라는 출력만으로 "슬롯 확인이 [[Call]] 확인보다 먼저"라고 말할 수 있는가?
   <details><summary>답</summary>출력이 보이는 것은 부를 수 있는데도(예제 5의 `document.all(0)`) 결과가 `'undefined'`라는 것까지입니다. 확인 순서는 명세 typeof 단계의 서술이고, 본문도 그렇게 범위를 나눠 씁니다. 근거: content.mdx 25~28행, 결과와 이유 예제 5.</details>
3. 예제 1만 있으면 왜 부족한가? 어떤 모델이 살아남고 무엇이 그것을 배제하는가?
   <details><summary>답</summary>`document.all`이 정말 undefined인 모델도 예제 1의 세 줄과 같은 출력을 냅니다. 예제 2의 `document.all === undefined`가 false이고 태그·length·tagName이 나오는 것이 이 모델을 배제합니다. 근거: concept.test SAME_AS_ANSWER, 결과와 이유 예제 1·2.</details>
4. `(document.all ?? 'nullish') === document.all`은 true인데 `!document.all`도 true다. 둘이 모순이 아닌 이유는?
   <details><summary>답</summary>`??`는 값이 undefined나 null인지 직접 비교해 슬롯을 보지 않고, `!`는 ToBoolean을 써서 슬롯 예외(false)가 적용됩니다. 쓰는 추상 연산이 다릅니다. 근거: 예제 3, 정리표(rules.ts) 2·6행째.</details>
5. 사용자 검토의 `'all' in document`를 본문에 넣지 않은 이유는? 넣으려면 무엇이 필요한가?
   <details><summary>답</summary>Chromium 156에서 true였지만 이 결과를 보이는 예제가 없어 `npm test`가 검증하지 못합니다. 넣으려면 예제에 그 줄을 더하고 expectedOutput과 오답 모델 데이터를 함께 고쳐야 합니다. 근거: 계획 `## 구현 진행` 사용자 검토 1차.</details>
