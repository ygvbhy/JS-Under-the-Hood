# 이벤트 핸들러 어트리뷰트의 스코프 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-02
- 기준: `main` @ `fcc71ed`

## 0. 요약
- 목적: 로드맵 7의 5번. `onclick` 같은 이벤트 핸들러 어트리뷰트 문자열이 요소 → form owner → document → 전역 순으로 이름을 찾고, 이름만으로 부른 메서드가 그 객체를 this로 받는 함수가 되는 이유를 WHATWG HTML의 "getting the current value of the event handler"와 ECMAScript 객체 환경 레코드(HasBinding·SetMutableBinding·WithBaseObject·@@unscopables)로 설명하고 Chromium 실행으로 보인다.
- 범위: 새 개념 폴더 `app/concepts/event-handler-scope/`(order 385, 74번째/93, category browser, browser 예제 6개·퀴즈 6개·결과 표 6행·정적 스코프 정리표 1개·흔한 오해 4개, 시뮬레이터 없음), event-propagation-delegation·prevent-default-stop-propagation·this-binding의 "다루지 않음" 문장 연결, 순위·등록 테스트 갱신 / 공통 코드는 바꾸지 않는다.
- 위험: form 단계를 "form 안 모든 요소"로, 핸들러의 name·this를 표준 근거 없이 일반화하거나, body onload에서 Chromium이 표준과 다르게 컴파일하는 경로(`document.body.onload`를 먼저 읽기)를 예제가 밟는 것.
- 복잡도: 중간 · Consensus: 수행 완료(Architect·Critic 1회, HIGH 4건(중복 제외)·MEDIUM 6건 반영)
- 미확정: 없음

## 1. 요구사항
- 요구사항(로드맵 7의 5번 + 사용자 결정 2026-12-02)
  - 제목: "이벤트 핸들러 어트리뷰트의 스코프: onclick 안의 open()은 왜 window.open이 아닐까"(로드맵 원안), slug `event-handler-scope`, category `browser`(이웃 380·390과 같음), order 385(event-propagation-delegation 380과 prevent-default-stop-propagation 390 사이), 표 + 퀴즈(시뮬레이터 없음)
  - 핵심: 이름을 요소 → form owner → document → 전역 순으로 찾는 것(`title`은 요소의 title, `q`는 form 컨트롤, `open`은 `document.open`이고 `window.open`이 아님), 이름만으로 부른 메서드의 this가 그 객체인 것(WithBaseObject), 매개변수 `event`, form owner가 없으면 form 단계가 없는 것. `this`는 이벤트 전파 페이지로 링크.
  - 사용자가 고른 하위 주제(4개 모두): 스코프 경계(form owner가 없는 form 안 span, `form` 어트리뷰트로 정한 form owner, 프로퍼티에 대입한 함수에는 이 스코프가 없음), 요소를 직접 읽고 씀(`name = …`가 요소의 name을 바꿈, 나중에 붙인 프로퍼티도 보임), body onload(Window의 핸들러라 document·요소 단계가 없음), unscopables(`append`·`remove`는 이름만으로 찾아지지 않고 `getAttribute`는 찾아짐)
- 유지: 공통 코드 변경 없음, 연결 수정 페이지의 reviewedAt은 관례대로 유지
- 제외: Window의 onerror 다섯 매개변수, 핸들러 반환값(prevent-default 링크), 본문 파싱 오류 보고, sandbox·browsing context 없음으로 null이 되는 경우, `[[ScriptOrModule]]` null과 import(), Window-reflecting 핸들러 목록 전체, `with` 문 자체, `window.event`, Shadow DOM, 비-HTML 문서, CSP·Trusted Types의 인라인 핸들러 차단, document.open()이 일찍 끝나는 조건, Window의 id·name 이름 접근
- 로드맵 원안과 달라진 점: 로드맵 표의 `typeof event` `'object'`는 디스패치 중 `window.event`로도 나오므로 직접 호출 인수(`go.onclick('x')` → `go x`)로 바꾼다. `this.id`도 핸들러 직접 호출(메서드 호출)이라 이벤트 디스패치의 this 근거가 아니므로, 디스패치 때의 this는 이벤트 전파와 위임 개념으로 링크한다. finalize 때 로드맵 진행 기록에 남긴다.

## 2. 사실과 추정
### 사실 (코드·표준·실행에서 확인)
- WHATWG HTML #getting-the-current-value-of-the-event-handler(2026-12-01판, Architect·Critic도 원문 확인)
  - 어트리뷰트 값은 internal raw uncompiled handler(#internal-raw-uncompiled-handler: 본문 문자열 + 위치)로 저장되고, 핸들러 값을 얻을 때 함수로 만든다.
  - eventTarget이 요소면 element = 그 요소, document = node document. Window면 element = null, document = associated Document.
  - "If element is not null and element has a form owner, let form owner be that form owner." form owner는 form-associated 요소(button, input, fieldset, output, img 등)만 가진다.
  - sourceText `"function " + name + "(event) {" + LF + body + LF + "}"`(Window의 onerror만 다섯 매개변수), 매개변수 `event` 하나, thisMode non-lexical-this. OrdinaryFunctionCreate만 부르고 SetFunctionName은 부르지 않는다 → `length` 1과 `String(fn)`의 첫 줄은 표준 근거가 있고, `name`이 `'onclick'`인 것은 표준이 정하지 않는다(예제에서 쓰지 않는다).
  - scope: realm.[[GlobalEnv]] → (요소의 핸들러일 때만) NewObjectEnvironment(document, true, scope) → (form owner가 있으면) NewObjectEnvironment(form owner, true, scope) → (element가 있으면) NewObjectEnvironment(element, true, scope).
  - 본문은 FunctionBody로 파싱한다. 표준은 strict를 따로 지정하지 않는다(페이지에서 strict를 주장하지 않는다).
- WHATWG HTML 기타: form owner(#form-owner, #attr-fae-form — listed 요소는 `form` 어트리뷰트로 form을 지정), form 요소의 named properties(컨트롤 이름이 form의 프로퍼티로 보임, the-form-element의 supported property names), body의 Window-reflecting 핸들러(sections.html #window-reflecting-body-element-event-handler-set: "The body element exposes as event handler content attributes a number of the event handlers of the Window object."), document.open()(문서를 지우는 단계 포함, 일찍 끝나는 조건은 다루지 않음).
- ECMAScript 현재 초안(Architect가 원문 확인): NewObjectEnvironment(O, W, E)의 W가 [[IsWithEnvironment]]. 객체 환경 레코드의 HasBinding은 HasProperty → [[IsWithEnvironment]]가 false면 true → `@@unscopables`가 Object이고 ToBoolean(Get(unscopables, N))이 true면 false. SetMutableBinding은 HasProperty가 false이고 strict면 ReferenceError, 그 밖에는 Set(bindingObject, N, V, S). WithBaseObject는 [[IsWithEnvironment]]가 true면 binding object를 돌려준다(이름만으로 부른 함수의 thisValue).
- WebIDL #Unscopable: `[Unscopable]` 멤버로 인터페이스 프로토타입의 `@@unscopables` 객체를 만든다. WebIDL 연산은 this가 그 인터페이스를 구현하지 않으면 TypeError.
- Chromium 실행(2026-12-02, 프로젝트 러너처럼 `http://example.test/` + load 뒤 300ms 수집, Architect·Critic 재현). 예제와 출력:
  - 예제 1 `scope-chain.html`: `<title>DOC</title>`, `<form title="F">` 안 `<input name="q" value="hi">`, `<input name="URL" value="u">`, `<button type="button" title="T" onclick="console.log(title, q.value, URL.value); console.log(open === document.open, open === window.open, createElement('p').tagName);">`. 스크립트 `document.querySelector('button').click(); console.log(typeof q, document.title, typeof document.URL);` → `['T hi u', 'true false P', 'undefined DOC string']`
  - 예제 2 `event-parameter.html`: `<button id="go" type="button" onclick="return this.id + ' ' + event;">`. `var go = document.getElementById('go'); console.log(typeof go.onclick, go.onclick.length); console.log(String(go.onclick).split('\n')[0]); console.log(go.onclick('x'));` → `['function 1', 'function onclick(event) {', 'go x']`
  - 예제 3 `scope-boundary.html`: `<form id="f"><input name="q" value="hi"><span id="s" onclick="console.log(typeof q, open === document.open)">s</span></form>`, form 밖 `<button id="a" onclick="console.log(typeof q, type, open === document.open)">`, `<button id="b" type="button" form="f" onclick="console.log(typeof q, type)">`, `<button id="c" type="button">` + `c.onclick = function () { console.log(typeof q, typeof type, this.id); };`. s → a → b → c 순으로 click → `['undefined true', 'undefined submit true', 'object button', 'undefined undefined c']`
  - 예제 4 `live-element.html`: `<button id="nm" type="button" name="orig" onclick="name = 'changed'; console.log(typeof note);">`. `var nm = document.getElementById('nm'); nm.click(); console.log(nm.name, window.name === 'changed'); nm.note = 'n'; nm.click();` → `['undefined', 'changed false', 'string']`
  - 예제 5 `body-onload.html`: `<title>DOC</title>`, `<body title="B" onclick="console.log(title, open === document.open)" onload="console.log(typeof title, open === window.open, open === document.open)">`. 스크립트 `document.body.click(); console.log(typeof window.onload, window.onclick === null);` → `['B true', 'function true', 'undefined true false']`
  - 예제 6 `unscopables.html`: `<button type="button" title="T" onclick="console.log(typeof title, typeof getAttribute, typeof append, typeof remove, typeof this.append);">`. click 뒤 `console.log(Element.prototype[Symbol.unscopables].append, Document.prototype[Symbol.unscopables].append);` → `['string function undefined undefined function', 'true true']`
  - 확인용 실행(예제로 쓰지 않음): 핸들러 안에서 `var f = createElement; f('p')`는 TypeError. form 안 div·label은 `typeof q` `undefined`, img·fieldset·output은 `object`.
  - Chromium-표준 차이(확인용 실행, Architect·Critic 재현): `<body title="B" onload="…">`에서 스크립트가 아무것도 읽지 않거나 `window.onload`를 먼저 읽으면 onload의 스코프는 전역뿐(표준대로). 스크립트가 `document.body.onload`를 먼저 읽을 때만 `title`이 `'B'`, `open === document.open`이 true. 예제 5는 `document.body.onload`를 읽지 않는다.
- 겹침(`app/concepts` 전체 grep, 해당 절 읽음)
  - `event-propagation-delegation/content.mdx:86` "리스너 안의 this"가 핸들러의 this도 currentTarget인 것을 다룬다 → 링크.
  - `event-propagation-delegation` 예제 7(`content.mdx:266`, 결과 설명 `:341`의 `typeof save.onclick` function)이 어트리뷰트·프로퍼티가 하나의 핸들러인 것을 다룬다 → 예제 2 설명에서 링크.
  - `prevent-default-stop-propagation` 예제 9가 `return false`를, `content.mdx:43`이 submit 버튼이 form owner를 제출하는 표준 문장을 인용한다 → 예제 3 a 버튼 설명에서 링크.
  - `execution-context/content.mdx:41`이 객체 환경 레코드를 정의한다 → 전제 링크.
  - `this-binding/meta.ts:123`이 "with 문 안에서는 다를 수 있습니다(명세의 WithBaseObject)"라고 미뤘다 → 연결 대상.
  - unscopables·NewObjectEnvironment는 사이트 전체 0건.
- 연결 대상 문장: `event-propagation-delegation/meta.ts:118`, `prevent-default-stop-propagation/meta.ts:143`, `this-binding/meta.ts:123`. 세 개념의 concept.test는 related·simplifications를 고정하지 않는다(Architect 확인).
- 순서와 순위: order < 385인 개념 73개 → 74번째/93(`tests/e2e/navigation.spec.ts:793`이 event-propagation-delegation 73번째, `:804`부터 +1). '객체' 검색 순위(`navigation.spec.ts:147-150`) 77·78·86·89 → 78·79·87·90. title·summary·tags에 '객체'를 쓰지 않는다. 선행 개념 order: scope-chain 120, this-binding 190, execution-context 200, symbol 300, html-attribute-dom-property 370, event-propagation-delegation 380.
- 등록 위치(fcc71ed와 일치, Architect 확인): `app/lib/concepts.test.ts`(92→93, `:104,111,112`), `app/components/concept/ConceptPager.test.tsx`(`:18,28`), `tests/e2e/navigation.spec.ts`(카드 93, 마지막 93번째, '객체' 순위, 74번째 이후 +1, event-propagation-delegation 다음·prevent-default 이전), `tests/e2e/helpers.ts:85` 근처 `EVENT_HANDLER_SCOPE_PATH`, `tests/e2e/a11y.spec.ts:1035` 근처, `tests/e2e/responsive.spec.ts:2054,2073` 근처, `tests/build/build-output.test.ts:1971` 근처, `docs/content-guide.md:225` 근처.

### 추정
- 없음

## 3. 구현 전략
- realm 폴더 구성을 따른다(meta.ts, content.mdx, route.tsx, examples/*.html, concept.test.ts). 예제는 모두 `runtime: 'browser'`, 출력은 2절 값.
- 근거는 HTML 표준의 핸들러 값 얻기 단계와 ECMAScript 객체 환경 레코드다. "with 문처럼"이라는 비유 대신 [[IsWithEnvironment]]가 true인 객체 환경 레코드로 설명하고 with 문 자체는 simplifications에서 다루지 않는다고 밝힌다. 명세 용어는 원문대로(NewObjectEnvironment, [[IsWithEnvironment]], HasBinding, SetMutableBinding, WithBaseObject).
- 예제별 배제할 틀린 모델:
  - 예제 1: 전역 스크립트처럼 실행(title T, q.value), form이 요소보다 먼저(F가 아닌 T), document가 form보다 먼저(URL.value u), open은 전역의 window.open(`true false`), 이름만으로 부른 document 메서드는 this가 없어 실패(createElement → `P`). 셋째 줄은 q가 전역에 없고 document에 title·URL이 있다는 대조.
  - 예제 2: event는 window.event를 읽는 것(직접 호출 인수 x), 핸들러는 `function onclick(event) {`로 시작하는 함수(sourceText), length 1. 셋째 줄의 `go`는 메서드 호출이라 this가 go인 것이고 디스패치의 this는 링크로 넘긴다고 본문에 쓴다.
  - 예제 3: form 안이면 모두 form이 보인다(span → undefined), form 밖에서도 보인다(a → undefined), form owner는 조상 form만(b → object), 프로퍼티로 대입한 함수도 같은 스코프(c → undefined undefined). a의 type은 기본값 submit이지만 form owner가 없어 제출하지 않는다.
  - 예제 4: 대입은 전역(window.name)을 바꾼다(false), 이름을 컴파일할 때 복사해 둔다(나중에 붙인 note → string). 흔한 오해에는 "요소·form owner·document에 그 이름이 없으면 대입은 전역으로 간다"는 조건을 붙인다.
  - 예제 5: body의 onload도 body 요소·document 스코프(typeof title undefined, open === window.open true). 첫 줄은 같은 body의 onclick이 요소 핸들러라 스코프가 있다는 대조, 둘째 줄은 onload가 window의 핸들러이고 onclick은 window에 없다는 것.
  - 예제 6: 요소 메서드는 모두 이름만으로 부를 수 있다 / 모두 빠진다(getAttribute → function, append·remove → undefined, this.append → function), document.append로 떨어진다(둘째 줄 Document도 unscopable). 본문은 예제가 쓰는 이름만 말하고 목록을 나열하지 않는다.
- 동작 원리의 정적 정리표 "핸들러별 스코프에 쌓이는 객체": 행은 "form owner가 있는 요소의 어트리뷰트(예제 1, 3의 b)", "form owner가 없는 요소의 어트리뷰트(예제 3의 s·a)", "body의 onload 같은 Window의 핸들러(예제 5)", "프로퍼티에 대입한 함수(예제 3의 c)", 열은 요소 · form owner · document · 전역. 마지막 행은 "함수를 만든 곳의 스코프(예제 3에서는 전역 스크립트)"로 쓴다. 근거 예제는 표 아래 문장으로 적고 첫 열 머리·칸을 `예제`/`예제 N`으로 쓰지 않는다(result-tables 형식 검사, content-guide:147).
- 버린 대안: 정리표 전용 예제(출력 주장이 아님), 시뮬레이터(단계가 짧음), `open()` 실제 호출(문서를 지움 — 동일성 비교와 createElement로 대신), 예제 6의 try…catch(뒷장 문법, `typeof remove`로 충분), 정리표 헤더 테스트(build-output region 검사와 중복).

## 4. 변경 파일
- 추가: `app/concepts/event-handler-scope/{meta.ts, content.mdx, route.tsx, concept.test.ts, examples/scope-chain.html, event-parameter.html, scope-boundary.html, live-element.html, body-onload.html, unscopables.html}`
- 수정(연결, reviewedAt 유지):
  - `event-propagation-delegation/meta.ts:118` → 스코프는 "이벤트 핸들러 어트리뷰트의 스코프 개념에서 다룹니다", 반환값 처리 부분은 그대로. related에 `event-handler-scope`.
  - `prevent-default-stop-propagation/meta.ts:143` → 스코프 부분만 같은 방식. related 추가.
  - `this-binding/meta.ts:123` → with 문 문장은 유지하고 "이벤트 핸들러 어트리뷰트 안에서 이름만으로 부른 메서드도 다르며 이벤트 핸들러 어트리뷰트의 스코프 개념에서 다룹니다" 취지를 더한다. related 추가.
- 수정(순위·등록): 2절 "등록 위치" 전부.
- 변경하지 않음: 공통 코드, 다른 페이지 본문(event-propagation "리스너 안의 this" 절은 정확함), dom-manipulation(역방향 링크는 추가 개선 후보).

## 5. 위험 요소
- form 단계 과잉 일반화 → summary·본문·정리표 모두 "form owner"로 한정, 예제 3의 span으로 배제(작업 순서 2·3).
- name·this 근거 혼동 → 예제 2에서 `.name`을 쓰지 않음, `go x`의 this를 메서드 호출로 설명(작업 순서 3).
- body onload의 Chromium-표준 차이 → 예제 5는 `document.body.onload`를 읽지 않고 concept.test로 그 문자열이 없음을 고정, simplifications에 확인용 실행으로 밝힘(작업 순서 2·4).
- `open()`이 문서를 지운다는 서술 → HTML document.open() 단계 근거로만, "일찍 끝나는 조건은 다루지 않음"을 simplifications에(작업 순서 2·3).
- `typeof event`만으로는 매개변수 증명 불가 → 예제 2의 직접 호출로만 근거를 든다.
- 장 순서: 예제는 try…catch·`e.name`을 쓰지 않는다. `Symbol.unscopables`는 심벌(300) 뒤라 사용 가능하며 well-known 심벌이라는 것만 쓰고 심벌 개념으로 링크.
- 순위 테스트 누락 → `REALM_PATH`, `\b92\b`, `/ 92` grep으로 전수 확인(작업 순서 5).
- MDX 함정: 결과 표의 `function onclick(event) {`는 `<code>{'…'}</code>` 문자열 리터럴 안에만, h3 제목에 `{}` 금지, 표 칸에 `<` 금지.

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e(새 개념 + 연결): `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "event-handler-scope|이벤트 핸들러 어트리뷰트의 스코프|홈 학습 순서 보기"`
- 브라우저(dev 서버): `/concepts/event-handler-scope`가 "학습 순서 74 / 93"으로 열리고, event-propagation-delegation의 다음·prevent-default의 이전 링크가 새 페이지인지, JS 없이 `<details>` 정답 6개가 보이는지 확인.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 폴더 골격과 예제 6개
- 대상: `app/concepts/event-handler-scope/`(meta.ts 최소본, route.tsx, examples 6개)
- 변경: 2절 예제를 그대로 파일로 만들고(원본: scratchpad `ex3/`의 같은 이름 파일, live-element는 `ex/`), meta.examples에 expectedOutput 등록. dev 서버 재시작(preview_stop → preview_start "dev").
- 주의: ASCII만, 끝 줄바꿈 하나, `document.body.onload` 금지, console.log에는 원시 값만, 스크립트는 id 전역 이름 대신 getElementById·querySelector.
- 완료 조건: `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts -t event-handler-scope` 통과, expectedOutput이 2절 값과 같음.

### 2. meta.ts 완성
- 변경: summary "onclick 어트리뷰트 문자열은 요소, form owner, document, 전역 순으로 이름을 찾는 함수가 됩니다. 그 안의 type·q·open이 가리키는 값, event 매개변수, 프로퍼티 대입·body onload·unscopables의 차이를 봅니다."(작성 후 160자 이하 재확인), tags('객체' 금지), goals(백틱 금지), prerequisites(event-propagation-delegation, execution-context, scope-chain, html-attribute-dom-property), related(+ prevent-default-stop-propagation, this-binding, symbol, dom-manipulation), references(HTML 핸들러 값 얻기·internal raw uncompiled handler·form owner·form 요소 named properties·Window-reflecting body 핸들러·document.open(), ECMAScript Object Environment Records·NewObjectEnvironment·WithBaseObject·Symbol.unscopables, WebIDL [Unscopable], MDN).
- simplifications: 호스트 동작·Chromium만 확인 / body onload의 Chromium-표준 차이(확인용 실행) / with 문 자체, window.event, Window의 id·name 이름 접근은 다루지 않음 / 디스패치 때의 this는 이벤트 전파와 위임 개념, 반환값은 기본 동작과 전파 막기 개념 / 핸들러 함수의 name은 표준이 정하지 않으며 다루지 않음 / 떼어 낸 createElement 호출이 TypeError인 것은 확인용 실행이며 WebIDL의 this 확인 단계 / document.open()이 일찍 끝나는 조건 / onerror 다섯 매개변수·파싱 오류 보고·sandbox·[[ScriptOrModule]]·Window-reflecting 목록·CSP/Trusted Types / unscopables는 예제가 쓰는 이름만 / 명세 링크는 현재 초안.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts -t event-handler-scope` 통과, summary ≤160자, `filterConcepts([concept], '객체')`가 빈 배열.

### 3. content.mdx
- 변경: 도입(질문 → 호스트 동작·Chromium → 전제 링크) → `## 동작 원리`(h3: 어트리뷰트 문자열은 함수가 된다 / 이름은 요소, form owner, document, 전역 순으로 찾는다 / 이름만으로 부른 메서드의 this / 핸들러별 스코프 정리표 / form owner가 없거나 프로퍼티에 대입한 함수 / 객체 환경 레코드는 요소를 직접 읽고 쓴다 / body의 onload는 Window의 핸들러다 / unscopables로 빠지는 이름 / event 매개변수와 this) → `## 예제`(예제 1~6, 퀴즈 6개, 정답 위치 분산, 오답은 틀린 모델로 계산한 값) → `## 결과와 이유`(결과 표 6행, 예제별 h3, 흔한 오해 4개: "어트리뷰트 코드는 전역에서 실행된다", "onclick 프로퍼티에 함수를 넣어도 스코프가 같다", "핸들러 안의 대입은 늘 전역 변수를 바꾼다"(조건 포함), "요소의 메서드는 모두 이름만으로 부를 수 있다").
- 주의: 영어 인용은 짧게 원문 그대로, 알고리즘은 풀어 쓴다. 예제 증거 범위를 넘는 일반화 금지. 예제 2 설명에서 event-propagation 예제 7을, 예제 3 a 버튼 설명에서 prevent-default의 submit 인용을 링크.
- 완료 조건: `npx vitest run app/concepts/event-handler-scope tests/result-tables.test.ts tests/content-integrity.test.ts` 통과, `npm run build` 성공.

### 4. concept.test.ts
- 변경: realm 패턴(퀴즈 정답 = expectedOutput ' / ' 이음, 예제 번호 1~6과 meta.examples 순서, 정답 위치 분산, 메타 조건(order 385, category browser, '객체' 미검출), 예제 파일 조건(eval·Function·try 없음, ASCII, 끝 줄바꿈, body-onload.html에 `document.body.onload` 없음, event-parameter.html에 `.name` 없음)).
- 완료 조건: `npx vitest run app/concepts/event-handler-scope` 통과.

### 5. 연결과 순위·등록 테스트
- 변경: 4절 "수정(연결)"·"수정(순위·등록)" 반영.
- 완료 조건: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build` 통과, 6절 e2e 명령 통과.

## 9. 추가 개선 후보
- dom-manipulation 예제 7(innerHTML로 넣은 onclick)에서 이 페이지로 거는 역방향 링크.
- form 컨트롤의 핸들러에서 form의 `elements`·`action` 같은 프로퍼티도 이름만으로 보인다는 점.

## 변경 이력
- 2026-12-02 (외부 검토, 사용자 전달): 6건 모두 반영 — 영향 단계 3(content)·2(meta). (1) "스코프는 안쪽부터 쌓입니다" → "가장 바깥인 전역 환경에서 시작해 안쪽으로". (2) 재조회 단위를 "호출마다" → "식별자를 평가할 때마다(HasBinding)", 예제 4가 보이는 범위(다음 호출) 명시(탐침: 한 호출 안에서 `undefined` → `number`). (3) 스코프에 드는 객체는 함수를 만들 때(현재 값을 처음 얻을 때) 정해짐 추가(탐침: 만든 뒤 A→B로 옮기면 q는 A의 값, this.form은 B / 만들기 전에 옮기면 B), simplifications에 확인용 실행. (4) form 어트리뷰트는 listed 요소만(img는 form-associated지만 listed 아님). (5) 떼어 낸 createElement의 TypeError 경로: this undefined → WebIDL이 전역 객체로 바꿈 → Window가 Document 미구현. (6) remove는 요소 환경에서 unscopables로 건너뛰고 document에는 프로퍼티가 없어 전역까지(탐침: `'remove' in document` false, Element unscopables.remove true), 확인용 실행 명시. 재승인 불필요(요청 범위 안의 정확성 수정).

## 구현 진행

- baseline (2026-12-02, `fcc71ed`): lint·format:check·typecheck 통과, `npm test` 206파일 7722개 통과. test:build·e2e는 baseline 미실행(빌드 필요, 변경 후 실행).
- [x] 1. 폴더 골격과 예제 6개 — scratchpad 예제를 복사(ASCII만, 끝 줄바꿈 하나), 최소 meta·route·임시 content. `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts -t event-handler-scope` 19개 통과(예제 6개 expectedOutput 일치). dev 서버는 다른 세션 서버가 이 폴더에서 실행 중이라 브라우저 확인 때 이 세션 서버로 띄운다.
- [x] 2~4. meta·content·concept.test·build-output describe — Sonnet 작성. 메인 검토로 고친 것: form owner 인용 앞의 "표준의 3번 단계" → "앞 단계가 정함"(인용은 스코프 쌓기 단계가 아님), 퀴즈 오답 3개를 단일 틀린 모델 값으로(예제 1 "이름만 부른 메서드는 this 없음" → `T hi u / undefined DOC string`, 예제 5 "body onload가 body 요소 핸들러" → `B true / object true / string false true`와 "body onclick도 Window 핸들러" → `function false / undefined true false`, 예제 6 "Element만 unscopable" → `string function function undefined function / true false`), 흔한 오해 4의 remove 원인 단정 제거(예제가 remove의 unscopables 값을 출력하지 않음), MDN 앵커 `#list_of_global_event_handler_attributes`(curl 확인), simplifications "click 이벤트는 click()으로". 명세 앵커(EvaluateCall·Object Environment Records·NewObjectEnvironment·WithBaseObject·Well-Known Symbols)는 tc39.es에서 존재 확인.
- [x] 5. 연결·순위·등록 — Sonnet 작성. event-propagation-delegation·prevent-default-stop-propagation·this-binding meta(simplifications + related), concepts.test·ConceptPager.test(93), navigation(카드 93, 93번째, '객체' 순위 78·79·87·90, 74번째 이후 +1, 페이저 이웃), helpers·a11y·responsive(정리표 region 이름이 본문 aria-label과 일치), content-guide.
- 전체 검증: lint·format:check·typecheck 통과, `npm test` 207파일 7773개 통과, `npm run test:build` 727개 통과, `npx playwright test tests/e2e/navigation.spec.ts` 16개, `-g "event-handler-scope|홈 학습 순서 보기"` 8개 통과. 브라우저(이 세션 dev 5174): "학습 순서 74 / 93", 퀴즈 6개, region 2개, 이전 event-propagation-delegation·다음 prevent-default-stop-propagation, 콘솔 오류 없음.
- 리뷰 1차(critical-code-review, 메인 + Opus 명세 교차 검토): High 2·Medium 2(명세 정확성 규칙으로 High 취급) 수정, Low 중 틀린 주장 6건 수정, 나머지 Low 4건 보고.
  - High: 핸들러 함수의 name을 "표준이 정하지 않음"이라 씀 → 표준대로면 자기 name 없음(OrdinaryFunctionCreate만, SetFunctionName 없음), Chromium은 자기 name 'onclick'(직접 탐침 `true onclick`)으로 본문·simplifications·테스트 이름 정정.
  - High: 함수 자신의 환경(매개변수 event, var·함수 선언)이 요소보다 안쪽인 것이 빠져 "가장 안쪽이 요소" → 본문 문장 추가, summary(151자)·goal·흔한 오해 3 한정.
  - Medium→High: 예제 6 "document.append 모델" 배제 증거를 둘째 줄로 잘못 짚음 → 첫째 줄 append undefined가 배제하고 둘째 줄은 이유. "이름만으로 부른 메서드의 this는 찾은 객체" 일반화 → 요소·form owner·document 환경으로 한정, 함수 환경·전역은 WithBaseObject undefined. this-binding meta 문장도 같은 한정.
  - Low 수정: 예제 1 배제 모델 이름("document가 요소와 form보다 안쪽"), 예제 4 셋째 줄 배제 모델("만들 때 찾을 수 있는 이름이 정해진다"), 흔한 오해 4 "this.append는 언제나" → 요소의 핸들러로 한정, Window-reflecting 앵커를 webappapis.html로(sections.html에는 그 id 없음, curl 확인) + The body element 참고 추가, realm 링크 + related, form 어트리뷰트가 조상보다 우선한다는 규칙 본문 + 가리키는 form이 없을 때(탐침 `undefined true`)는 simplifications. "읽는 즉시" → "어트리뷰트가 설정될 때".
  - 재검증: lint·format:check·typecheck 통과, `npx vitest run app/concepts/event-handler-scope app/concepts/this-binding tests/content-integrity.test.ts tests/result-tables.test.ts tests/examples.test.ts` 2310개 통과, `npm run test:build` 727개 통과.
  - 남긴 Low: `content.mdx:1` 도입의 "open()을 부르면 document.open"에 "요소·form owner에 open이 없으면" 조건 없음(details·dialog는 자기 open이 boolean) / `content.mdx:3` "문서를 지우므로"는 예제처럼 파서가 스크립트 실행 중이면 일찍 끝남(simplifications에 조건 언급은 있음) / `content.mdx:119` "true로 평가되면"을 ToBoolean으로 쓸지 / `event-propagation-delegation/meta.ts:119` "반환값 처리는 다루지 않습니다"가 기본 동작과 전파 막기 개념을 가리키지 않음(기존 누락).

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(browser 예제 6개, 퀴즈 6개, 결과 표 6행, 핸들러별 스코프 정리표, 흔한 오해 4개, 연결 3개 페이지, 순위·등록 갱신). 로드맵 행과 달리 event 매개변수는 `typeof event` 대신 직접 호출 인수(`go.onclick('x')` → `go x`)로 보였고, `this.id`는 디스패치가 아니라 메서드 호출의 this로 설명했다.
- 계획 뒤에 달라진 점은 리뷰와 외부 검토에서 나왔다. 함수 자신의 환경이 요소보다 안쪽이라는 문장을 더하고 summary(151자)·goal을 고쳤다. 핸들러의 name은 "표준대로면 자기 name 없음, Chromium은 'onclick'"으로 정정했다. 스코프를 쌓는 방향, 재조회 단위, 스코프 객체 고정, listed 요소, TypeError 경로, remove 경로를 외부 검토로 고쳤다. reviewedAt은 사용자 결정으로 2026-12-02로 기록했다.

### 코드 리뷰
- 수정: High 2(name 서술, 함수 자신의 환경 누락)와 명세 정확성 Medium 2(예제 6 배제 증거 줄, this 일반화), 틀린 주장 Low 6건, 외부 검토 6건.
- 남긴 것: Low 4건(아래 후속 작업).

### 후속 작업
- [ ] (Low) `content.mdx:1` 도입의 "open()을 부르면 document.open"에 "요소·form owner에 open이 없으면" 조건을 붙일지 검토(details·dialog는 자기 open이 boolean)
- [ ] (Low) `content.mdx:3` "문서를 지우므로"에 파서가 스크립트를 실행 중이면 일찍 끝나는 경우를 반영할지 검토
- [ ] (Low) `content.mdx:119` "true로 평가되면"을 ToBoolean으로 쓸지 검토
- [ ] (Low) `event-propagation-delegation/meta.ts:119` "반환값 처리는 다루지 않습니다"가 기본 동작과 전파 막기 개념을 가리키게 할지 검토(기존 누락)
- [ ] (추가 개선 후보) dom-manipulation 예제 7(innerHTML로 넣은 onclick)에서 이 페이지로 거는 역방향 링크

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 5(body onload)는 `document.body.onload`를 읽지 않는 표준 경로만 실행하고, Chromium이 그 프로퍼티를 먼저 읽을 때 body·document 스코프로 컴파일하는 차이는 simplifications에 확인용 실행으로만 밝혔다. concept.test가 예제 파일에 그 문자열이 없음을 고정한다. 대안은 Chromium의 두 경로를 모두 예제로 보이는 것이었다. 이유: 페이지의 사실 주장은 표준과 실행 결과가 함께 뒷받침해야 하는데, 그 경로는 표준과 다르다.
- [Claude 판단] 핸들러 함수의 name은 "표준대로면 자기 name이 없다(OrdinaryFunctionCreate만 부르고 SetFunctionName을 부르지 않음), Chromium은 'onclick'"으로 쓰고, 예제 2는 `.name` 대신 String의 첫 줄(`function onclick(event) {`)로 sourceText를 보였다. 리뷰 전 초안의 "표준이 정하지 않음"은 "정하지 않음"과 "없음"을 혼동한 서술이었다.
- [Claude 판단] "이름만으로 부른 메서드의 this는 찾은 객체"를 요소·form owner·document 환경으로 한정했다. 함수 자신의 환경과 전역 환경에서 찾은 이름은 WithBaseObject가 undefined다. 이미 검토가 끝난 this-binding meta 문장도 같은 범위로 고쳤다(reviewedAt 유지).
- [무검토 승인] `open()`을 실제로 부르지 않고 `open === document.open`, `open === window.open` 비교와 이름만으로 부른 `createElement('p').tagName`(`P`)으로 대신했다. 이유: 실제 호출은 문서를 지울 수 있어 예제 출력 수집이 흔들린다.
- [무검토 승인] event 매개변수의 증거는 `typeof event`가 아니라 직접 호출 인수 `go.onclick('x')` → `go x`다. `typeof event`는 window.event 모델과 구별되지 않는다.
- 하위 주제 4개(스코프 경계, 요소를 직접 읽고 씀, body onload, unscopables)를 모두 넣은 것, 외부 검토 6건 반영, reviewedAt 기록은 사용자 결정이다.

#### 배경지식
- HTML 표준은 이벤트 핸들러 어트리뷰트 값을 internal raw uncompiled handler로 저장했다가 핸들러의 현재 값을 처음 얻을 때 함수로 만든다. sourceText는 `function 이름(event) {` + 본문 + `}`이고, 스코프는 전역 환경에서 시작해 (요소의 핸들러일 때만) document → form owner → 요소 순으로 NewObjectEnvironment(객체, true)를 쌓는다.
- [[IsWithEnvironment]]가 true인 객체 환경 레코드는 식별자를 평가할 때마다 HasBinding(HasProperty와 @@unscopables 검사)으로 객체를 직접 조회하고, 대입은 SetMutableBinding(Set)으로 객체의 프로퍼티를 바꾼다. EvaluateCall은 이 레코드의 WithBaseObject(=그 객체)를 this로 쓴다.
- form owner는 form-associated 요소만 가지며, listed 요소의 form 어트리뷰트는 조상 form보다 우선한다. 스코프에 드는 객체는 함수를 만들 때 정해진다.
- body의 onload는 Window-reflecting body 핸들러라 대상이 Window이고, 요소의 핸들러가 아니므로 스코프에 전역만 있다.
- WebIDL [Unscopable] 멤버는 인터페이스 프로토타입의 @@unscopables에 true로 들어간다. WebIDL 연산은 this가 undefined면 전역 객체로 바꾼 뒤 인터페이스 구현 여부를 확인한다.

#### 확인 질문
1. 예제 1의 `open === document.open`이 true인데, 같은 버튼이 `<details>` 안의 요소였다면 왜 이 비교가 달라질 수 있는가? 스코프 체인의 어느 단계 때문인가?
   <details><summary>답</summary>이름은 요소 환경부터 HasBinding으로 찾는다. 요소 자신(또는 form owner)에 open 프로퍼티가 있으면 그 값이 먼저 찾아져 document까지 가지 않는다. 버튼 자체는 open이 없지만, 핸들러가 details 요소 자신의 어트리뷰트라면 open은 그 요소의 boolean이다(남긴 Low 1번, content.mdx 동작 원리 "이름은 요소, form owner, document, 전역 순으로 찾는다").</details>
2. 예제 5가 스크립트에서 `document.body.onload`를 한 번 읽도록 바뀌면 Chromium 출력과 페이지 설명이 어떻게 어긋나는가?
   <details><summary>답</summary>Chromium은 그 경우 onload를 body와 document 스코프로 컴파일해 title이 body의 값, open이 document.open이 된다. 표준은 Window 핸들러라 전역 스코프뿐이므로, 예제가 표준 설명과 다른 결과를 보이게 된다. 그래서 concept.test가 그 문자열을 금지한다(meta simplifications 2번째, concept.test.ts).</details>
3. 예제 2에서 `go.onclick('x')`의 `this.id`가 `go`인 것을 "이벤트 핸들러의 this는 요소"의 증거로 쓰면 왜 안 되는가?
   <details><summary>답</summary>`go.onclick(...)`은 메서드 호출이라 참조의 기준 값 go가 this가 된다. 디스패치 때 this가 currentTarget이 되는 것은 별도 경로이고, 이 예제는 그 경로를 지나지 않는다(meta simplifications 4번째, content.mdx 예제 2 해설).</details>
4. 예제 4의 `name = 'changed'`가 window.name이 아니라 버튼의 name을 바꾸는 이유는? 버튼에 name 어트리뷰트가 없으면 결과가 바뀌는가?
   <details><summary>답</summary>대입은 SetMutableBinding으로 이름을 찾은 객체 환경의 객체에 Set한다. name은 HTMLButtonElement의 프로퍼티라 어트리뷰트가 없어도 요소에 있으므로(빈 문자열) 요소 환경에서 찾아져 역시 버튼이 바뀐다. 요소·form owner·document에 모두 없는 이름일 때만 대입이 전역으로 간다(흔한 오해 3, content.mdx 객체 환경 레코드 절).</details>
5. 이름만으로 부른 `createElement('p')`는 동작하는데 `var f = createElement; f('p')`는 TypeError인 이유는?
   <details><summary>답</summary>앞의 호출은 document 환경에서 찾은 참조라 WithBaseObject로 this가 document다. f는 함수 자신의 환경(var)에서 찾아 this가 undefined이고, WebIDL이 이를 전역 객체(Window)로 바꾼 뒤 Document 인터페이스 구현 여부를 확인하다 실패한다(meta simplifications 7번째, 외부 검토 5).</details>
