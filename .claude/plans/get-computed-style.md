# getComputedStyle(get-computed-style) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-24
- 기준: `main` @ `f83fd94`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "getComputedStyle: 먼저 받아 둔 객체의 width는 왜 나중에 바뀔까"가 학습 순서 99번째(전체 131개)로 추가됩니다. 앞은 "classList와 style", 뒤는 "DOM 조작"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 받아 둔 객체는 그 순간의 사본이 아닙니다. 뒤에 요소나 부모의 너비를 바꾸면 같은 객체에서 새 값이 읽힙니다(서서히 바뀌는 전환 효과가 없을 때). 꺼내 둔 값(문자열)은 그대로입니다.
  - 너비 400px인 부모 안에서 너비를 25%로 적은 상자는 `100px`로 읽히지만, 화면에서 없애면(display: none) `25%`로 읽힙니다. 너비를 적지 않은 상자는 `400px`에서 `auto`로 바뀝니다.
  - 문서에 넣지 않은 요소는 모든 값이 빈 문자열입니다. 문서에 넣으면 같은 객체에서 값이 읽힙니다.
  - 적은 대로 나오지 않는 값이 많습니다. 글자 크기가 20px이면 `2em`은 `40px`, `red`는 `rgb(255, 0, 0)`이 됩니다. 하지만 최대 너비 `50%`는 `50%` 그대로입니다.
  - 값은 모두 문자열입니다. 숫자로 바꿔 계산하는 것은 `px`로 끝나는 값일 때만 맞습니다. `25%`는 오류 없이 25가 됩니다.
  - 읽기 전용입니다. CSS 속성에 대입하면 오류가 납니다. 바꾸려면 요소의 style이나 클래스, 스타일시트를 바꿉니다. 우선순위가 더 높은 규칙이 있으면 읽은 값은 그대로일 수 있습니다.
  - 둘째 인수로 `::before` 같은 가상 요소의 값도 읽습니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "적은 값과 읽은 값" 표(24행), 흔한 오해 4개를 둡니다.
- "classList와 style" 페이지가 미뤄 둔 설명(값의 형식, 가상 요소, 읽기 전용)을 새 페이지 링크로 바꿉니다. 그 페이지의 검토일은 그대로 둡니다.
- 99번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "classList와 style" 외 다른 개념 페이지의 본문.
- 사이트 공통 화면과 공통 코드. 홈 검색도 그대로입니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/get-computed-style`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵에 없던 내용을 넣습니다. 값이 어떤 모양으로 바뀌는지, 값이 문자열이라 더하기가 어긋나는 것, 가상 요소입니다. 앞 페이지가 미뤄 둔 내용이거나 쓸 때 바로 만나는 문제입니다.
- 뺀 것
  - 화면에서 차지하는 크기를 재는 다른 방법(getBoundingClientRect, offsetWidth).
  - 전환과 애니메이션이 도는 동안의 값(바꾼 직후 옛 값이 읽힐 수 있다는 것만 한 문장으로 알립니다), 방문한 링크의 색.
  - 사용자 정의 속성(`--x`)과 축약 속성(`margin` 등)을 읽는 규칙.
  - iframe과 shadow DOM, 값을 읽을 때 드는 비용.
  - 왼쪽과 오른쪽 위치(left, right)를 함께 적어 충돌할 때의 값, 소수점 아래 자릿수.
- 표준 문장과 Chromium 결과가 다르거나 표준이 분명하지 않은 곳이 세 군데 있습니다. 표에는 넣지 않고 본문에서 Chromium에서 확인한 값이라고 밝힙니다.
  - 부모를 화면에서 없앤 요소의 너비. Chromium은 `25%`로 돌려줍니다.
  - 글 속 요소(span)에 `%`로 적은 여백. Chromium은 `10%`를 그대로 돌려줍니다.
  - 콜론 없이 `before`로 적은 가상 요소 이름. 표준은 요소 자신의 값을, Chromium은 가상 요소의 값을 돌려줍니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "읽으면 늘 px"이나 "늘 적은 값"이라고 쓰면 둘 다 틀립니다. 속성마다, 그리고 화면에 배치됐는지에 따라 다르다고 나눠 적습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 두 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. classList와 style 연결 — 미뤄 둔 문장을 새 페이지를 가리키는 문장으로 바꿉니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 15의 3번(`.claude/plans/concept-roadmap-extras-15.md` 개념 목록 3행)을 새 개념 페이지로 쓴다: 돌려받은 객체가 살아 있는 것, resolved value가 used value이거나 computed value인 것(`display: none`, 문서에 없는 요소), 읽기 전용.
- `classlist-style`이 미룬 것(값의 형식, 의사 요소, 읽기 전용)을 다루고 연결한다.
- 유지할 동작: 공통 코드, `classlist-style`의 예제·시뮬레이터·`reviewedAt`, 다른 개념의 본문.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 9개): `getBoundingClientRect`와 `offsetWidth`로 크기를 재는 방법, 전환과 애니메이션이 도는 동안의 값, `:visited`인 링크의 색, 사용자 정의 속성(`--x`), 축약 속성을 읽는 규칙, iframe과 shadow DOM 안의 요소, `left`와 `right`가 충돌할 때의 값, 값을 읽을 때 배치를 다시 계산하는 비용, 소수 px의 자릿수.

## 2. 사실과 추정
### 사실
표준 사본(2026-12-24 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/gcs/spec/`(`cssom`(CSSOM 초안, 2026-07-31), `casc`(CSS Cascade 5 초안, 2026-04-13), `color`(CSS Color 4 초안), `sizing`(CSS Sizing 3 초안), `box`(CSS Box 4 초안)의 `.html`·`.txt`).
- `getComputedStyle(elt, pseudoElt)`(`cssom.txt:2226`부터): IDL은 `[NewObject]`라 부를 때마다 새 객체다(확인용 `same`). 요소가 문서에 연결되어 있고(connected) flat tree에 있고 문서가 그려지는 조건이면 decls를 지원하는 longhand 속성 전체로 채우고 값은 resolved value로 한다. 아니면 decls는 빈 목록이다. `DOMParser`로 만든 문서의 요소는 `isConnected`가 `true`여도 비어 있고, 지금 문서에 넣으면 같은 객체에서 읽힌다(확인용 `parser`). 돌려주는 것은 "Return a live CSSStyleProperties object with the following properties:"이고 computed flag와 readonly flag가 Set이다.
- decls가 비면 `getPropertyValue`의 마지막 단계("Return the empty string.")에 닿아 값이 모두 빈 문자열이고 `length`는 0이다. camelCase 프로퍼티와 하이픈 프로퍼티의 읽기는 `getPropertyValue`, 쓰기는 `setProperty`를 부르는 것과 같다.
- resolved value(`cssom.txt` 9절 Resolved Values): 색 속성(`color`, `background-color`, `border-*-color` 등)은 used value. `line-height`는 computed value가 `normal`이면 `normal`, 아니면 used value. `width`·`height`·`margin-*`·`padding-*` 등은 "If the property applies to the element or pseudo-element and the resolved value of the display property is not none or contents, then the resolved value is the used value. Otherwise the resolved value is the computed value." `top`·`left` 등은 위치가 지정된(positioned) 요소이고 display가 none·contents가 아니고 over-constrained가 아니면 used value, 아니면 computed value. 다른 명세가 따로 정한 속성은 그 명세를 따른다("A resolved value special case property defined in another specification": `transform`은 행렬, `grid-template-columns`는 grid container이면 used value. 확인용 `special`). 그 밖의 속성은 computed value.
- computed value와 used value(`casc.txt` 4.4·4.5): computed value는 상속에 넘길 수 있게 되도록 절대값으로 바꾼 값으로, 배치 없이 정할 수 있는 데까지 정한다. used value는 남은 계산을 끝내 문서를 배치할 때 쓰는 값이다. Note는 `getComputedStyle()`이 "sometimes returns used values"라고 적는다. 속성이 적용되지 않는 요소에는 used value가 없다(인라인 `span`의 `width`). 기준은 인라인인지가 아니라 속성이 적용되는지다. `canvas`는 `display`가 `inline`이어도, `input`·`button`도 `width`가 적용되어 px로 읽힌다(확인용 `kinds`).
- `display: none`이어도 `100px`는 `100px`, `10em`은 `200px`(글자 20px)로 읽힌다. px로 읽혔다고 배치된 요소라는 뜻은 아니다(확인용 `noneFixed`). `visibility: hidden`은 배치되므로 px다(확인용 `hiddenVis`).
- 인라인 `span`의 `margin-left: 10%`·`padding-left: 10%`: CSS Box 4는 두 속성이 내부 표 요소 등을 뺀 모든 요소에 적용된다고 정하므로 표준 문장대로면 used value(`40px`)인데, 두 Chromium 버전은 `10%`를 돌려준다(확인용 `spanSpace`).
- 부모가 `display: none`이고 자신의 `display`는 `block`인 요소: 표준 문장은 자신의 `display`만 말해 상자가 없는 이 경우를 분명히 정하지 않는다. 두 Chromium 버전은 `width: 25%`를 `25%`로 돌려준다(확인용 `parentNone`). 자신의 `display`는 `block`으로 읽힌다(확인용 `parentDisplay`).
- 읽기 전용: `setProperty`·`removeProperty`·`cssText`의 첫 단계가 "If the readonly flag is set, then throw a NoModificationAllowedError exception."이다. 그래서 틀린 값이나 빈 문자열을 대입해도, strict mode가 아니어도 던진다(확인용 `writes`). 속성이 아닌 이름(`colour`)에 대입하면 보통 프로퍼티가 생길 뿐 오류가 없다(확인용 `unknown`). 오류는 `DOMException`이다.
- 색(`color.txt` 15·15.1절과 Serializing sRGB values): 이름·16진수·`rgb()`·`hsl()`로 적은 색의 computed·used value는 해당 sRGB 색이다. 그래서 `red`, `#ff0000`, `hsl(0 100% 50%)`이 모두 `rgb(255, 0, 0)`으로 읽힌다. `oklch()`·`color-mix()`는 `rgb()`가 아니다(확인용 `colors`).
- `box-sizing: border-box`이면 used value도 border box의 크기다(`sizing.txt:746`).
- 가상 요소: `pseudoElt`가 콜론으로 시작하면 가상 요소 선택자로 파싱하고, 실패하면 obj가 null이라 값이 모두 빈 문자열이다. 콜론 없이 `'before'`를 주면 표준은 요소 자신의 값, 두 Chromium 버전은 `::before`의 값을 돌려준다(확인용 `pseudoArg`). `content`가 없는 `::before`·`::after`의 `content`는 `none`이고 색은 요소에서 상속하지만, 색을 적은 규칙이 있으면 그 색이다(확인용 `afterColor`). 다른 가상 요소의 `content`는 `normal`일 수 있어 이 설명은 `::before`·`::after`로 한정한다.
- 전환(`transition`)이 있으면 바꾼 직후에는 옛 값이 읽힐 수 있다(확인용 `trans`: `200px`로 바꾼 직후 `100px`).
- `parseFloat('25%')`는 25이고 `'auto'`와 `''`는 NaN이다(확인용 `parse`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 저장소의 실제 예제 실행기(`tests/helpers/run-browser-example.ts`, `settleMs: 0`)로 돌렸고 두 버전의 예제·모델·표·확인용 결과가 같다. `'use strict'`를 붙여도 같다. 오답 모델 24개는 실제와도 서로와도 겹치지 않는다.
- 기존 페이지: `classlist-style/content.mdx:46`이 "계산된 값의 형식은 이 페이지에서 설명하지 않고", `classlist-style/meta.ts:97`이 "값의 형식(색이 rgb(…)로 나오는 이유), 의사 요소, 읽기 전용이라는 성질은 다루지 않습니다."라고 미룬다. `related`는 `meta.ts:31`부터 5개이고, 그 폴더의 테스트는 `related`와 이 문장을 고정하지 않는다. `getComputedStyle`을 쓰는 다른 본문은 없다(`inner-text`·`template-element`는 테스트 안에서만 쓴다).
- 연결할 페이지: `classlist-style`(`el.style`과의 차이), `live-html-collection`(살아 있는 객체), `error-handling`(470, try/catch), `dom-exception`(473).
- 순위: 98번째 `classlist-style`(375), 99번째가 될 새 페이지(376), 100번째가 될 `dom-manipulation`(377). 직전 개념 커밋 `f83fd94`가 등록 변경의 본보기다: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`(케이스와 개수 1곳), `docs/content-guide.md:226`.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/get-computed-style/`의 `examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. `app/concepts/form-data/`(직전 브라우저 개념)가 틀이다.
- 변경:
  - 예제는 부록 원문 그대로, runtime `browser`, expectedOutput은 부록 출력. `resources` 없음.
  - `meta.ts`: slug `get-computed-style`, title `getComputedStyle: 먼저 받아 둔 객체의 width는 왜 나중에 바뀔까`, category `browser`, order 376, reviewedAt `null`.
    - summary: `getComputedStyle이 돌려준 객체는 사본이 아니라서 뒤의 변경도 읽힙니다. width: 25%인 블록은 px로 읽히지만 display: none이면 25%로 읽히고, 문서에 연결되지 않은 요소는 빈 문자열입니다. 읽기 전용이며 둘째 인수로 ::before의 값도 읽습니다.`
    - tags: `getComputedStyle`, `CSS`, `computed value`, `used value`, `resolved value`, `display: none`, `가상 요소`, `스타일 읽기`.
    - goals 5개(백틱 금지, "~할 수 있다"): 받아 둔 객체와 꺼내 둔 값의 차이 설명 / width가 px·%·auto로 읽히는 경우 구분 / 문서에 넣지 않은 요소의 결과 예측 / 적은 값과 읽은 값의 형식 차이 예측 / 읽기 전용인 객체 대신 무엇을 바꿀지 고르기.
    - prerequisites: `classlist-style`, `live-html-collection`. related 4개(본문에서 모두 링크): `classlist-style`, `live-html-collection`, `error-handling`, `dom-exception`.
    - simplifications: Chromium 실측(156, 159)과 근거 표준(2026-12-24 사본), 다른 브라우저 미확인 / 제외 목록 9개 / 표준 문장과 다르거나 표준이 분명하지 않은 Chromium 결과 세 가지(부모가 `display: none`, 인라인 요소의 `%` 여백, 콜론 없는 가상 요소 이름) / `transform`·`grid-template-columns`처럼 다른 명세가 따로 정한 속성은 이름만 든다 / 초안은 돌려주는 타입을 CSSStyleProperties로 적지만 Chromium에서 확인한 이름은 CSSStyleDeclaration / 뒤 순서 개념 안내(try/catch, DOMException) / getComputedStyle·console은 호스트 API이고 `<!doctype html>`로 시작하는 문서에서 실행.
    - references: CSSOM `#dom-window-getcomputedstyle`, `#resolved-values`, `#dom-cssstyledeclaration-setproperty`, CSS Cascade 5 `#computed`, `#used`, CSS Color 4 `#resolving-sRGB-values`, MDN ko `Web/API/Window/getComputedStyle`, `Web/CSS/Guides/Cascade/Property_value_processing`(앵커 존재와 200 확인).
  - `tables.ts`: `resultRows`(6행), `valueRows`(24행, 부록). `valueRows`는 `{ label, html, property, value, kind }`이고 모두 부록의 문자열이다. 화면에는 label("상황과 선언"), property("읽은 속성"), value("읽은 값"), kind("값의 종류")를 그린다. html은 테스트가 실행에 쓴다.
- 이유: 직전 브라우저 개념과 같은 구성.
- 완료 조건: `npx vitest run tests/examples.test.ts -t get-computed-style` 6개 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/get-computed-style/content.mdx`
- 변경:
  - 도입: 예제 1. 한 번 받아 둔 객체의 `width`가 `200px`에서 `100px`로 바뀐다. 한 문장 답(표준은 살아 있는 객체를 돌려준다고 정한다). `el.style`과의 차이는 `classlist-style` 링크.
  - `## 동작 원리`
    1. `### 받아 둔 객체는 살아 있다` — 표준 인용 1개("Return a live CSSStyleProperties object with the following properties:"). 요소, 부모, 클래스, 스타일시트를 바꾼 뒤 읽으면 새 값이다(예제 1, 확인용 `cls`·`sheet`). 전환이 없으면 화면이 다시 그려지기를 기다리지 않고 바꾼 직후 새 값이 읽힌다. 전환이 있으면 옛 값이나 중간 값이 읽힐 수 있다고 한 문장으로 알린다(확인용 `trans`). `live-html-collection` 링크. 꺼낸 값은 문자열이라 그대로다. 이전 값을 비교하려면 값을 꺼내 둔다(확인용 `take`). 부를 때마다 새 객체다(확인용 `same`).
    2. `### 돌려주는 값은 resolved value다` — 앞 페이지와 잇는 문장을 먼저 둔다: "[classList와 style](/concepts/classlist-style)에서 '계산된 값'이라고 부른 것이 resolved value입니다. CSS의 computed value와는 다른 말입니다." computed value와 used value를 풀이하고, 이름과 달리 늘 computed value가 아님을 적는다. 속성을 묶음(색 / `line-height` / `width`·`height`·`margin-*`·`padding-*` / `top`·`left` 등 / 다른 명세가 따로 정한 `transform`·`grid-template-columns` 등 / 나머지)으로 나눈다. `top`·`left` 등은 위치가 지정된 요소이고 `display`가 `none`·`contents`가 아니며 반대쪽 값과 충돌하지 않을 때 used value라고 적는다. 값 표(24행).
    3. `### display: none이면 배치한 값이 없다` — 예제 2. 표준 인용 1개("If the property applies to the element or pseudo-element and the resolved value of the display property is not none or contents, then the resolved value is the used value. Otherwise the resolved value is the computed value."). `width`가 적용되지 않는 요소(인라인 `span`)도 같고, `canvas`·`input`처럼 글 사이에 놓여도 `width`가 적용되면 px다(확인용 `kinds`). `100px`나 `10em`으로 적었으면 `display: none`이어도 px로 읽히므로 px인지로 배치 여부를 판단할 수 없다(확인용 `noneFixed`). 부모가 `display: none`인 경우와 `span`의 `%` 여백은 Chromium에서 확인한 값이라고 밝힌다(확인용 `parentNone`·`parentDisplay`·`spanSpace`). 색의 used value는 배치가 없어도 정해지므로 그대로 읽힌다.
    4. `### 문서에 연결되지 않은 요소는 값이 비어 있다` — 예제 3. 표준의 조건은 문서에 연결되어 있고 그 문서가 창에 그려지는 것이다. 아니면 decls가 빈 목록이라 모든 속성이 빈 문자열, `length`는 0. 문서에 넣으면 같은 객체에서 읽힌다. 뺐다가 다시 넣어도 그렇다(확인용 `move`). `DOMParser`로 만든 문서 안에서는 연결되어 있어도 비어 있다(확인용 `parser`). `el.style`은 문서 밖에서도 읽힌다.
    5. `### 값은 문자열이고 적은 모양과 다를 수 있다` — 예제 4. `em`은 px로, 색은 `rgb()`로(확인용 `colors`: `oklch()`는 그대로), `max-width`의 `%`는 그대로. `parseFloat`로 계산하는 것은 읽은 값이 `px`로 끝날 때만 맞다. `'25%'`는 오류나 NaN 없이 25가 되고 `'auto'`와 `''`는 NaN이다(확인용 `parse`).
    6. `### 읽기 전용이다` — 예제 5. 표준 인용 1개("If the readonly flag is set, then throw a NoModificationAllowedError exception."). 값이 맞는지 보기 전에 던진다(확인용 `writes`). 속성 이름을 틀리면 오류 없이 보통 프로퍼티가 생긴다(확인용 `unknown`). 바꾸려면 요소의 `style`이나 클래스, 스타일시트를 바꾼다. 우선순위가 더 높은 규칙이 있으면 읽은 값은 그대로다(확인용 `strong`은 클래스가 `#x` 규칙에 진 경우, `important`는 `!important` 규칙). `error-handling`(try/catch)과 `dom-exception`(`DOMException`이 무엇인지) 링크. 뒤 페이지에는 `NoModificationAllowedError`가 나오지 않으므로 그 이름을 다룬다고 쓰지 않는다.
    7. `### 둘째 인수로 가상 요소를 읽는다` — 예제 6. `::before`는 요소가 아니라 `querySelector`로 얻을 수 없다. 따옴표로 적은 `content`는 따옴표가 붙은 문자열로 읽히고, `content`를 주지 않은 `::before`·`::after`의 `content`는 `none`이다. 색을 적지 않으면 요소의 색을 상속한다. `el.style`로는 가상 요소의 스타일을 바꿀 수 없어 클래스나 스타일시트를 쓴다(확인용 `pseudoCls`). 파싱하지 못한 이름은 빈 문자열(확인용 `pseudoArg`). 콜론 없는 이름의 표준·Chromium 차이 한 문장.
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 9개.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "늘 px이다", "적은 값이 그대로 나온다"고 쓰지 않는다. `width`가 px인 조건은 "속성이 적용되고 배치된 요소"로 쓴다. "화면에 보이면"이라고 쓰지 않는다(`visibility: hidden`은 배치된다). "문서에 없는"은 "문서에 연결되지 않은"으로 쓴다. 색이 늘 `rgb()`라고 쓰지 않는다. 읽기 전용의 원인을 strict mode로 돌리지 않는다. "인라인 요소면"이라고 뭉뚱그리지 않고 "`width`가 적용되지 않는 요소"로 쓴다. "대입하면 오류"는 CSS 속성 이름에 대입할 때로 한정한다. "계산된 값"은 computed value와 헷갈리므로 앞 페이지와 잇는 문장 한 곳 말고는 쓰지 않고 "읽은 값"이나 resolved value로 쓴다. 이벤트 루프·렌더링 시점의 설명으로 넓히지 않는다. MDX의 `{`·`<`는 백틱 안에만. 표준 절 번호 금지. 독자용 본문에 "테스트"를 쓰지 않는다. 끼운 문장 뒤 지시어 재확인.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 8개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. classList와 style 연결
- 대상: `app/concepts/classlist-style/content.mdx:46`, `meta.ts:31·97`
- 변경: 본문의 "계산된 값의 형식은 이 페이지에서 설명하지 않고 Chromium에서 실행한 값을 보입니다."를 "계산된 값의 형식은 이 페이지에서 설명하지 않고 Chromium에서 실행한 값을 보입니다. 형식과 이 객체의 성질은 [getComputedStyle](/concepts/get-computed-style)에서 다룹니다."로 늘린다. meta의 마지막 문장을 "값의 형식(색이 rgb(…)로 나오는 이유), 가상 요소, 읽기 전용이라는 성질은 getComputedStyle 개념에서 다룹니다."로 바꾼다. `related`에 `get-computed-style`을 더한다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`, 예제, 시뮬레이터, 다른 문장은 바꾸지 않는다.
- 완료 조건: `npx vitest run app/concepts/classlist-style tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/get-computed-style/concept.test.ts`(`form-data/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·해설·배제 문장 대조 / 부록의 치환을 실행한 모델 24개의 출력 = 부록 출력, 실제와 다르고 서로 겹치지 않음 / strict 접두 동일 / 값 표 24행을 Chromium에서 실행해 읽은 값 대조, 종류 칸은 표준의 분류를 옮긴 함수로 대조(표준과 다르거나 분명하지 않은 경우는 표에 두지 않았으므로 예외가 없다) / 동작 원리의 절 8개, 퀴즈 6개, 오해 4개의 제목 / 본문이 인용하는 확인용 코드를 전부 실행해 본문 문장과 대조(부록의 `names`·`short`·`args`·`marginAuto`·`abs`·`fresh`·`pseudoNone`은 본문에 쓸 때만) / 표준 인용 / 행 번호 / 금지 표현(`항상 px`, `늘 px`, `인라인 요소면`; Callout·퀴즈 제외. `계산된 값`은 잇는 문장 한 번만) / 본문 링크 = related / 제외 목록 = simplifications / `classlist-style`이 새 페이지를 링크.
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유한다. `settleMs`는 0. 글꼴에 따라 달라지는 값(`line-height: normal`의 px, 글자 너비)은 쓰지 않는다. 표준과 다른 `pseudoArg`의 `before`는 Chromium 실측이므로 실패하면 구현이 바뀐 것인지 먼저 본다.
- 완료 조건: `npx vitest run app/concepts/get-computed-style` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: 2절의 등록 목록
- 변경: 130→131, 99 이상 순위 +1, 새 pager 블록(99/131, 이전 `/concepts/classlist-style`, 다음 `/concepts/dom-manipulation`), 이웃 두 블록의 href, `GET_COMPUTED_STYLE_PATH`, a11y 케이스 `getComputedStyle`, responsive 가로 스크롤 케이스, build-output describe(표 region 2개, `<details` 6개), content-guide 경로 목록.
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: `ConceptPager.test.tsx` 두 줄. 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept` 통과, `grep -rnw 130 tests/e2e app/components app/lib`에 130번째 개념의 순위 `130 / 131` 말고는 0건.

### 6. 전체 검증과 브라우저 확인
- 대상: 전체. 변경: 없음(검증만). 로드맵 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(작업자 수를 제한한 묶음으로 동시에. 다른 프로그램의 부하로 5초 제한을 넘기면 그 파일만 다시 실행). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "get-computed-style|getComputedStyle|classlist-style|classList와 style|홈 학습 순서 보기"`를 차례로.
- 브라우저: `/concepts/get-computed-style`을 데스크톱과 375px·다크 모드로 열어 표 두 개가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크를 확인한다.
- 회귀: `/concepts/classlist-style`의 새 링크와 다음 링크, `/concepts/dom-manipulation`의 이전 링크, 홈의 `?q=getComputedStyle` 검색.

## 부록
### 예제 원문과 출력

#### 예제 1: 먼저 받아 둔 객체 (`live.html`)

출력: `200px 100px / 200px 200px`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
#outer { width: 400px; }
#box { width: 50%; }
</style>
</head>
<body>
<div id="outer"><div id="box">상자</div></div>
<script>
const outer = document.getElementById('outer');
const box = document.getElementById('box');
const style = getComputedStyle(box);
const before = style.width;
box.style.width = '25%';
console.log(before, style.width);
outer.style.width = '800px';
console.log(before, style.width);
</script>
</body>
</html>
```

#### 예제 2: display: none이면 (`display-none.html`)

출력: `["100px","400px","rgb(255, 0, 0)"] / ["25%","auto","rgb(255, 0, 0)"]`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
#outer { width: 400px; }
#a { width: 25%; color: red; }
</style>
</head>
<body>
<div id="outer"><div id="a">가</div><div id="b">나</div></div>
<script>
const a = document.getElementById('a');
const b = document.getElementById('b');
const styleA = getComputedStyle(a);
const styleB = getComputedStyle(b);
console.log(JSON.stringify([styleA.width, styleB.width, styleA.color]));
a.style.display = 'none';
b.style.display = 'none';
console.log(JSON.stringify([styleA.width, styleB.width, styleA.color]));
</script>
</body>
</html>
```

#### 예제 3: 문서에 넣기 전 (`detached.html`)

출력: `"" false red / "rgb(255, 0, 0)" true red`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const box = document.createElement('div');
box.style.color = 'red';
const style = getComputedStyle(box);
console.log(JSON.stringify(style.color), style.length > 0, box.style.color);
document.body.append(box);
console.log(JSON.stringify(style.color), style.length > 0, box.style.color);
</script>
</body>
</html>
```

#### 예제 4: 적은 값과 읽은 값 (`format.html`)

출력: `40px 50% rgb(255, 0, 0) / string 40px10 50`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
#outer { width: 400px; }
#box { font-size: 20px; margin-left: 2em; max-width: 50%; color: red; }
</style>
</head>
<body>
<div id="outer"><div id="box">상자</div></div>
<script>
const style = getComputedStyle(document.getElementById('box'));
console.log(style.marginLeft, style.maxWidth, style.color);
console.log(typeof style.marginLeft, style.marginLeft + 10, parseFloat(style.marginLeft) + 10);
</script>
</body>
</html>
```

#### 예제 5: 읽기 전용 (`read-only.html`)

출력: `NoModificationAllowedError / rgb(255, 0, 0) / rgb(0, 0, 255)`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
#box { color: red; }
</style>
</head>
<body>
<div id="box">상자</div>
<script>
const box = document.getElementById('box');
const style = getComputedStyle(box);
try {
  style.color = 'blue';
  console.log('대입됨');
} catch (e) {
  console.log(e.name);
}
console.log(style.color);
box.style.color = 'blue';
console.log(style.color);
</script>
</body>
</html>
```

#### 예제 6: 가상 요소의 값 (`pseudo.html`)

출력: `"★"|rgb(255, 0, 0) / none|rgb(0, 0, 255) / rgb(0, 0, 255) 상자`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
#box { color: blue; }
#box::before { content: '★'; color: red; }
</style>
</head>
<body>
<div id="box">상자</div>
<script>
const box = document.getElementById('box');
const before = getComputedStyle(box, '::before');
const after = getComputedStyle(box, '::after');
console.log([before.content, before.color].join('|'));
console.log([after.content, after.color].join('|'));
console.log(getComputedStyle(box).color, box.textContent);
</script>
</body>
</html>
```

### 오답 모델 24개

`[찾을 글자, 바꿀 글자]`를 예제 소스에 차례로 적용한다(찾을 글자는 정확히 한 번 나온다). 값은 Chromium 156에서 실행한 출력이고 Chrome 159도 같다.

- 1A 받은 때의 값을 담은 사본이다: `200px 200px / 200px 200px`

```js
["const style = getComputedStyle(box);","const style = { width: getComputedStyle(box).width };"]
```

- 1B 적은 값을 그대로 돌려준다: `50% 25% / 50% 25%`

```js
["const style = getComputedStyle(box);","const style = { get width() { return box.style.width || '50%'; } };"]
```

- 1C 요소 자신의 스타일을 바꿀 때만 달라진다: `200px 100px / 200px 100px`

```js
["outer.style.width = '800px';\nconsole.log(before, style.width);","const last = style.width;\nouter.style.width = '800px';\nconsole.log(before, last);"]
```

- 1D 꺼내 둔 값도 함께 바뀐다: `100px 100px / 200px 200px`

```js
["console.log(before, style.width);\nouter","console.log(style.width, style.width);\nouter"]
["'800px';\nconsole.log(before,","'800px';\nconsole.log(style.width,"]
```

- 2A 화면에서 숨겨도 width는 px 값이다: `["100px","400px","rgb(255, 0, 0)"] / ["100px","400px","rgb(255, 0, 0)"]`

```js
["a.style.display = 'none';\nb.style.display = 'none';","a.style.visibility = 'hidden';\nb.style.visibility = 'hidden';"]
```

- 2B display: none이면 width는 0px이다: `["100px","400px","rgb(255, 0, 0)"] / ["0px","0px","rgb(255, 0, 0)"]`

```js
["b.style.display = 'none';\nconsole.log(JSON.stringify([styleA.width, styleB.width,","b.style.display = 'none';\nconsole.log(JSON.stringify([a.offsetWidth + 'px', b.offsetWidth + 'px',"]
```

- 2C display: none이면 값이 모두 빈 문자열이다: `["100px","400px","rgb(255, 0, 0)"] / ["","",""]`

```js
["b.style.display = 'none';\nconsole.log(","b.style.display = 'none';\na.remove();\nb.remove();\nconsole.log("]
```

- 2D 너비를 적지 않으면 display: none일 때 100%다: `["100px","400px","rgb(255, 0, 0)"] / ["25%","100%","rgb(255, 0, 0)"]`

```js
["#a { width","#b { width: 100%; }\n#a { width"]
```

- 3A 문서 밖에서도 style 어트리뷰트의 값은 읽힌다: `"rgb(255, 0, 0)" true red / "rgb(255, 0, 0)" true red`

```js
["const box = document.createElement('div');","const box = document.createElement('div');\ndocument.body.append(box);"]
```

- 3B 문서 밖에서 받은 객체는 계속 비어 있다: `"" false red / "" false red`

```js
["document.body.append(box);\nconsole.log(JSON.stringify(style.color), style.length > 0","const empty = { color: style.color, length: style.length };\ndocument.body.append(box);\nconsole.log(JSON.stringify(empty.color), empty.length > 0"]
```

- 3C 문서 밖에서는 기본값이 읽힌다: `"rgb(0, 0, 0)" true red / "rgb(255, 0, 0)" true red`

```js
["const style = getComputedStyle(box);\nconsole.log(JSON.stringify(style.color), style.length > 0","const style = getComputedStyle(box);\nconst plain = getComputedStyle(document.body);\nconsole.log(JSON.stringify(plain.color), plain.length > 0"]
```

- 3D 문서 밖에서는 적은 값이 그대로 읽힌다: `"red" true red / "rgb(255, 0, 0)" true red`

```js
["console.log(JSON.stringify(style.color), style.length > 0, box.style.color);\ndocument","console.log(JSON.stringify(box.style.color), box.style.length > 0, box.style.color);\ndocument"]
```

- 4A 적은 값을 그대로 돌려준다: `2em 50% red / string 2em10 12`

```js
["const style = getComputedStyle(document.getElementById('box'));","const style = document.styleSheets[0].cssRules[1].style;"]
```

- 4B 퍼센트도 모두 px로 바뀐다: `40px 200px rgb(255, 0, 0) / string 40px10 50`

```js
["max-width: 50%;","max-width: 200px;"]
```

- 4C 숫자를 돌려준다: `40 50% rgb(255, 0, 0) / number 50 50`

```js
["console.log(style.marginLeft,","const n = parseFloat(style.marginLeft);\nconsole.log(n,"]
["console.log(typeof style.marginLeft, style.marginLeft + 10,","console.log(typeof n, n + 10,"]
```

- 4D 색은 적은 이름 그대로다: `40px 50% red / string 40px10 50`

```js
["style.maxWidth, style.color","style.maxWidth, document.styleSheets[0].cssRules[1].style.color"]
```

- 5A 대입하면 요소의 스타일이 바뀐다: `대입됨 / rgb(0, 0, 255) / rgb(0, 0, 255)`

```js
["  style.color = 'blue';","  box.style.color = 'blue';"]
```

- 5B 대입은 오류 없이 무시된다: `대입됨 / rgb(255, 0, 0) / rgb(0, 0, 255)`

```js
["  style.color = 'blue';\n",""]
```

- 5C 대입하면 TypeError다: `TypeError / rgb(255, 0, 0) / rgb(0, 0, 255)`

```js
["  style.color = 'blue';","  Object.freeze([1]).push(2);"]
```

- 5D 받아 둔 객체는 뒤의 변경을 보여 주지 않는다: `NoModificationAllowedError / rgb(255, 0, 0) / rgb(255, 0, 0)`

```js
["box.style.color = 'blue';\n",""]
```

- 6A 둘째 인수를 무시한다: `normal|rgb(0, 0, 255) / normal|rgb(0, 0, 255) / rgb(0, 0, 255) 상자`

```js
["getComputedStyle(box, '::before')","getComputedStyle(box)"]
["getComputedStyle(box, '::after')","getComputedStyle(box)"]
```

- 6B content는 따옴표 없는 글자다: `★|rgb(255, 0, 0) / none|rgb(0, 0, 255) / rgb(0, 0, 255) 상자`

```js
["[before.content,","[before.content.replaceAll('\"', ''),"]
```

- 6C 가상 요소의 글자는 textContent에 들어 있다: `"★"|rgb(255, 0, 0) / none|rgb(0, 0, 255) / rgb(0, 0, 255) ★상자`

```js
["box.textContent)","before.content.slice(1, -1) + box.textContent)"]
```

- 6D 만들지 않은 가상 요소는 값이 모두 비어 있다: `"★"|rgb(255, 0, 0) / | / rgb(0, 0, 255) 상자`

```js
["getComputedStyle(box, '::after')","getComputedStyle(box, '::nope')"]
```

### 값 표(`valueRows`)

행마다 첫 줄은 `상황과 선언 | 읽은 속성 | 읽은 값 | 값의 종류`, 들여쓴 둘째 줄은 실행에 쓴 마크업(html)이다. 부모의 너비는 400px이고 `id`가 `x`인 요소를 읽는다.

```text
width: 25% | width | 100px | used value
    <div style="width: 400px"><div id="x" style="width: 25%">글자</div></div>
width: 25%, 자신이 display: none | width | 25% | computed value
    <div style="width: 400px"><div id="x" style="width: 25%; display: none">글자</div></div>
width: 25%, display: contents | width | 25% | computed value
    <div style="width: 400px"><div id="x" style="width: 25%; display: contents">글자</div></div>
width: 25%인 span(인라인) | width | 25% | computed value
    <div style="width: 400px"><span id="x" style="width: 25%">글자</span></div>
width: 25%인 canvas(인라인) | width | 100px | used value
    <div style="width: 400px"><canvas id="x" style="width: 25%">글자</canvas></div>
width를 적지 않음 | width | 400px | used value
    <div style="width: 400px"><div id="x" style="">글자</div></div>
width를 적지 않음, display: none | width | auto | computed value
    <div style="width: 400px"><div id="x" style="display: none">글자</div></div>
width: 100px, padding: 10px | width | 100px | used value
    <div style="width: 400px"><div id="x" style="width: 100px; padding: 10px">글자</div></div>
width: 100px, padding: 10px, box-sizing: border-box | width | 100px | used value
    <div style="width: 400px"><div id="x" style="width: 100px; padding: 10px; box-sizing: border-box">글자</div></div>
margin-left: 2em, font-size: 20px | margin-left | 40px | used value
    <div style="width: 400px"><div id="x" style="margin-left: 2em; font-size: 20px">글자</div></div>
padding-left: 10% | padding-left | 40px | used value
    <div style="width: 400px"><div id="x" style="padding-left: 10%">글자</div></div>
padding-left: 10%, display: none | padding-left | 10% | computed value
    <div style="width: 400px"><div id="x" style="padding-left: 10%; display: none">글자</div></div>
left: 10%, position을 적지 않음 | left | 10% | computed value
    <div style="width: 400px"><div id="x" style="left: 10%">글자</div></div>
left: 10%, position: relative | left | 40px | used value
    <div style="width: 400px"><div id="x" style="left: 10%; position: relative">글자</div></div>
max-width: 50% | max-width | 50% | computed value
    <div style="width: 400px"><div id="x" style="max-width: 50%">글자</div></div>
text-indent: 10% | text-indent | 10% | computed value
    <div style="width: 400px"><div id="x" style="text-indent: 10%">글자</div></div>
line-height: 1.5, font-size: 20px | line-height | 30px | used value
    <div style="width: 400px"><div id="x" style="line-height: 1.5; font-size: 20px">글자</div></div>
line-height를 적지 않음 | line-height | normal | computed value
    <div style="width: 400px"><div id="x" style="">글자</div></div>
font-size: 150%, 부모는 20px | font-size | 30px | computed value
    <div style="width: 400px; font-size: 20px"><div id="x" style="font-size: 150%">글자</div></div>
font-weight: bold | font-weight | 700 | computed value
    <div style="width: 400px"><div id="x" style="font-weight: bold">글자</div></div>
color: #f00 | color | rgb(255, 0, 0) | used value
    <div style="width: 400px"><div id="x" style="color: #f00">글자</div></div>
color: red, display: none | color | rgb(255, 0, 0) | used value
    <div style="width: 400px"><div id="x" style="color: red; display: none">글자</div></div>
border-top-color: currentcolor, color: red | border-top-color | rgb(255, 0, 0) | used value
    <div style="width: 400px"><div id="x" style="border-top-color: currentcolor; color: red">글자</div></div>
color를 적지 않음, 부모는 red | color | rgb(255, 0, 0) | used value
    <div style="width: 400px; color: red"><div id="x" style="">글자</div></div>
```

### 확인용 코드와 결과

`$`는 마크업을 `document.body.innerHTML`에 넣고, `T`는 함수를 실행해 결과를 문자열로, 오류면 이름을 돌려준다.

```text
kinds: const P=(s,q,t='div',o='')=>{$('<div style="width:400px;'+o+'"><'+t+' id=x style="'+s+'"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return ['span','canvas','input','button'].map(t=>t+' '+P('width:25%','width',t)).join(' ; ')
→ span 25% ; canvas 100px ; input 100px ; button 100px
spanSpace: const P=(s,q,t='div',o='')=>{$('<div style="width:400px;'+o+'"><'+t+' id=x style="'+s+'"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return ['margin-left','padding-left'].map(q=>q+' '+P(q+':10%',q,'span')+' '+P(q+':10%',q,'div')).join(' ; ')
→ margin-left 10% 40px ; padding-left 10% 40px
noneFixed: const P=(s,q,t='div',o='')=>{$('<div style="width:400px;'+o+'"><'+t+' id=x style="'+s+'"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return ['100px','10em','calc(10px + 5px)','25%','auto'].map(v=>v+' ⇒ '+P('font-size:20px;display:none;width:'+v,'width')).join(' ; ')
→ 100px ⇒ 100px ; 10em ⇒ 200px ; calc(10px + 5px) ⇒ 15px ; 25% ⇒ 25% ; auto ⇒ auto
parentNone: const P=(s,q,t='div',o='')=>{$('<div style="width:400px;'+o+'"><'+t+' id=x style="'+s+'"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return P('width:25%','width','div','display:none')
→ 25%
special: const P=(s,q,t='div',o='')=>{$('<div style="width:400px;'+o+'"><'+t+' id=x style="'+s+'"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return [P('display:grid;grid-template-columns:25% 1fr','grid-template-columns'),P('width:200px;transform:translateX(50%)','transform')].join(' ; ')
→ 100px 300px ; matrix(1, 0, 0, 1, 100, 0)
hiddenVis: const P=(s,q,t='div',o='')=>{$('<div style="width:400px;'+o+'"><'+t+' id=x style="'+s+'"></'+t+'></div>');return getComputedStyle(x).getPropertyValue(q)};return P('width:25%;visibility:hidden','width')
→ 100px
parse: return ['100px','25%','auto',''].map(v=>JSON.stringify(v)+' ⇒ '+parseFloat(v)).join(' ; ')
→ "100px" ⇒ 100 ; "25%" ⇒ 25 ; "auto" ⇒ NaN ; "" ⇒ NaN
parser: const d=new DOMParser().parseFromString('<p style="color:red">가</p>','text/html');const p=d.querySelector('p');const c=getComputedStyle(p);const a=[p.isConnected,JSON.stringify(c.color),c.length];document.body.append(p);return [...a,c.color].join(' ')
→ true "" 0 rgb(255, 0, 0)
strong: $('<style>#x{color:red}.on{color:blue}</style><p id=x>가</p>');const c=getComputedStyle(x);x.classList.add('on');const a=c.color;x.style.color='blue';return a+' → '+c.color
→ rgb(255, 0, 0) → rgb(0, 0, 255)
pseudoCls: $('<style>#x::before{content:"★";color:red}#x.on::before{color:green}</style><p id=x>가</p>');const c=getComputedStyle(x,'::before');const a=c.color;x.style.color='blue';const m=c.color;x.classList.add('on');return [a,m,c.color].join(' → ')
→ rgb(255, 0, 0) → rgb(255, 0, 0) → rgb(0, 128, 0)
afterColor: $('<style>#x::after{color:red}</style><p id=x style="color:blue">가</p>');const c=getComputedStyle(x,'::after');return c.content+' '+c.color
→ none rgb(255, 0, 0)
same: $('<p id=x>가</p>');return String(getComputedStyle(x)===getComputedStyle(x))
→ false
take: $('<p id=x style="width:100px;color:red">가</p>');const {width,color}=getComputedStyle(x);x.style.width='50px';x.style.color='blue';return [width,color].join(' ')
→ 100px rgb(255, 0, 0)
sheet: $('<style id=s></style><p id=x>가</p>');const c=getComputedStyle(x);const a=c.color;s.textContent='p{color:red}';return [a,c.color].join(' → ')
→ rgb(0, 0, 0) → rgb(255, 0, 0)
cls: $('<style>.on{color:red}</style><p id=x>가</p>');const c=getComputedStyle(x);const a=c.color;x.classList.add('on');return [a,c.color].join(' → ')
→ rgb(0, 0, 0) → rgb(255, 0, 0)
move: $('<div id=o style="width:400px"><p id=x style="width:50%">가</p></div>');const e=x,c=getComputedStyle(e);const a=c.width;e.remove();const m=c.width;o.append(e);return [a,JSON.stringify(m),c.width].join(' → ')
→ 200px → "" → 200px
parentDisplay: $('<div style="display:none"><p id=x>가</p></div>');return getComputedStyle(x).display+' '+getComputedStyle(x.parentNode).display+' '+x.checkVisibility()
→ block none false
writes: $('<p id=x style="color:red">가</p>');const c=getComputedStyle(x);return [T(()=>c.setProperty('color','blue')),T(()=>c.removeProperty('color')),T(()=>{c.cssText='color:blue'}),T(()=>{c['background-color']='blue'}),T(()=>{c.color='wrong'}),T(()=>{c.color=''}),T(()=>{c.color='blue';return 1})].join(' ')
→ NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError NoModificationAllowedError
unknown: $('<p id=x>가</p>');const c=getComputedStyle(x);return [T(()=>{c.colour='blue'}),c.colour,T(()=>c.setProperty('colour','blue'))].join(' ')
→ undefined blue NoModificationAllowedError
names: $('<p id=x style="margin-left:5px">가</p>');const c=getComputedStyle(x);return [c.marginLeft,c['margin-left'],c.getPropertyValue('margin-left'),JSON.stringify(c.getPropertyValue('marginLeft')),JSON.stringify(c.cssText)].join(' ')
→ 5px 5px 5px "" ""
short: $('<p id=x style="margin:1px 2px">가</p>');const c=getComputedStyle(x);return [c.margin,[...c].includes('margin'),[...c].includes('margin-top')].join('|')
→ 1px 2px|false|true
colors: return ['red','#ff0000','rgb(255 0 0)','hsl(0 100% 50%)','rgb(255 0 0 / 50%)','transparent','oklch(0.5 0.1 100)','color-mix(in srgb, red, blue)'].map(v=>{$('<p id=x style="color:'+v+'">가</p>');return v+' ⇒ '+getComputedStyle(x).color}).join(' ; ')
→ red ⇒ rgb(255, 0, 0) ; #ff0000 ⇒ rgb(255, 0, 0) ; rgb(255 0 0) ⇒ rgb(255, 0, 0) ; hsl(0 100% 50%) ⇒ rgb(255, 0, 0) ; rgb(255 0 0 / 50%) ⇒ rgba(255, 0, 0, 0.5) ; transparent ⇒ rgba(0, 0, 0, 0) ; oklch(0.5 0.1 100) ⇒ oklch(0.5 0.1 100) ; color-mix(in srgb, red, blue) ⇒ color(srgb 0.5 0 0.5)
pseudoArg: $('<style>#x{color:blue}#x::before{content:"가";color:red}</style><p id=x>나</p>');const g=(...a)=>{const c=getComputedStyle(x,...a);return c.color+','+(c.length>0)};return ['::before',':before','before','','::nope',':nope',null,undefined].map(a=>a+' ⇒ '+g(a)).join(' ; ')
→ ::before ⇒ rgb(255, 0, 0),true ; :before ⇒ rgb(255, 0, 0),true ; before ⇒ rgb(255, 0, 0),true ;  ⇒ rgb(0, 0, 255),true ; ::nope ⇒ ,false ; :nope ⇒ ,false ; null ⇒ rgb(0, 0, 255),true ; undefined ⇒ rgb(0, 0, 255),true
pseudoNone: $('<p id=x>나</p>');return [getComputedStyle(x).content,getComputedStyle(x,'::before').content,getComputedStyle(x,'::after').content].join(' ')
→ normal none none
important: $('<style>p{color:red!important}</style><p id=x style="color:blue">가</p>');return x.style.color+' '+getComputedStyle(x).color
→ blue rgb(255, 0, 0)
args: return [T(()=>getComputedStyle()),T(()=>getComputedStyle(null)),T(()=>getComputedStyle(document)),T(()=>getComputedStyle(document.createTextNode('a')))].join(' ')
→ TypeError TypeError TypeError TypeError
marginAuto: $('<div style="width:400px"><div id=x style="width:100px;margin:0 auto">가</div></div>');const c=getComputedStyle(x);const a=c.marginLeft;x.style.display='none';return a+' '+c.marginLeft
→ 150px auto
abs: $('<div style="width:400px;position:relative"><span id=x style="position:absolute">가</span></div>');return getComputedStyle(x).display
→ block
type: return Object.prototype.toString.call(getComputedStyle(document.body))
→ [object CSSStyleDeclaration]
trans: $('<div id=x style="width:100px;transition:width 1s">가</div>');const c=getComputedStyle(x);c.width;x.style.width='200px';return x.style.width+' '+c.width
→ 200px 100px
fresh: const e=document.createElement('p');const f=document.createDocumentFragment();f.append(e);return getComputedStyle(e).length+' '+JSON.stringify(getComputedStyle(e).display)
→ 0 ""
```

### 퀴즈와 흔한 오해

퀴즈 선택지는 아래 순서대로 두고, 값은 모델 출력과 정답 출력 그대로 쓴다.

- 예제 1: 1A, 정답, 1B, 1C, 1D
- 예제 2: 2A, 2B, 2C, 정답, 2D
- 예제 3: 3A, 3B, 정답, 3C, 3D
- 예제 4: 4A, 4B, 4C, 4D, 정답
- 예제 5: 정답, 5A, 5B, 5C, 5D
- 예제 6: 6A, 6B, 정답, 6C, 6D

흔한 오해(제목 — 요지)

- "getComputedStyle은 그 순간의 스타일을 담은 사본을 준다" — 객체는 살아 있어 뒤의 변경이 읽힌다. 비교하려면 값을 꺼내 둔다(예제 1).
- "width는 언제나 px로 읽힌다" — `width: 25%`인 상자가 `display: none`이거나 `width`가 적용되지 않는 요소(인라인 `span`)면 `25%`로 읽힌다. 너비를 적지 않았으면 `auto`다(예제 2, 값 표).
- "display가 none으로 읽히지 않으면 화면에 있다" — 부모가 `display: none`이어도 자신의 `display`는 `block`으로 읽힌다(확인용 `parentDisplay`).
- "getComputedStyle이 돌려준 객체에 대입하면 스타일이 바뀐다" — 읽기 전용이라 CSS 속성에 대입하면 `NoModificationAllowedError`다. 요소의 `style`이나 클래스, 스타일시트를 바꾼다(예제 5).

## 변경 이력

- 2026-12-24 (리뷰 지적): 본문·메타 문장의 조건을 보완하고 확인용 코드 4개(`inheritB`·`quote`·`colons`·`td`)를 더함. 승인된 동작·범위는 그대로라 재승인 없이 진행 — 영향 단계 1·2·4
  - 이 계획의 "`el.style`로는 가상 요소의 스타일을 바꿀 수 없어"는 틀린 문장이었다. 상속되는 값은 `::before`에도 전해지므로 규칙이 직접 정한 값에만 한정했다.
  - "표준과 다른 곳이 세 군데"는 전부가 아니다(표 칸의 `margin` 등). 본문에서 밝히는 것이 세 가지라고 적었다.
  - `parseFloat` 조언은 px 길이를 계산할 때로 한정하고, 가상 요소 이름은 콜론 두 개로 적도록 구체화했다.
  - `references`에 CSS Box 4와 CSS Sizing 3을 더하고, 요약의 두 구절을 고쳤다(155자).
- 2026-12-24 (사용자 검토 4건): 두 Chromium 버전 실행과 표준 원문으로 확인해 반영. 승인된 범위의 설명을 보완한 것이라 재승인 없이 진행 — 영향 단계 1·2·4
  - flat tree의 풀이를 "화면에 그릴 트리"에서 "shadow DOM의 슬롯 배정까지 반영해 펼친 트리"로 고치고, `display: none`인 요소도 들어 있다고 밝힘
  - `width`가 적용되는 기준을 대체 요소가 아닌 인라인 요소와 대체 요소·`inline-block`으로 설명(확인용 `kinds`에 `a`·`em`·`img` 추가). 검토 수정안의 "표의 행·행 그룹"은 CSS 2.2로는 맞지만 두 Chromium 버전이 `25%`가 아니라 배치된 너비(`396px`)를 돌려줘, 본문 대신 `simplifications`의 표준과 다른 곳에 적음(확인용 `tr`)
  - `content`의 문자열은 작은따옴표로 적어도 큰따옴표로 읽힌다고 밝힘
  - 새 객체를 돌려주는 근거로 CSSOM의 `[NewObject]`를 더함
- 2026-12-24 (사용자 재검토 2건): 표준 원문과 두 Chromium 버전 실행으로 확인해 반영 — 영향 단계 1·2·4
  - `simplifications`에서 표의 행(`tr`) 예시를 뺌. 행을 제외하는 것은 CSS 2.2의 문구이고, 이 글이 근거로 삼는 CSS Sizing 3은 대체 요소가 아닌 인라인 요소만 제외하므로 `396px`가 표준과 맞다. 확인용 `tr`도 지움. 위 4건 기록의 `tr` 판단은 이 항목으로 바뀜
  - 같은 이유로 본문의 "인라인 요소가 대표적입니다"를 CSS Sizing 3의 정의로 고치고 참고 링크를 더함
  - `td`의 `margin`은 `%`일 때만 표준과 달라(`10px`은 `10px`) 문장에 조건을 넣고 확인용 `td`에 `10px`을 더함
  - `alt` 글만 보이는 `img`는 대체 요소가 아니라서(156: `67.9531px`, 159: `61.7344px`) 본문에 "`src`로 이미지를 불러온" 조건을 넣음

## 구현 진행

- baseline (2026-12-24, `f83fd94`): lint 오류·경고 0 / typecheck 통과 / format:check 통과 / vitest(content-integrity·result-tables·app/lib·components/concept·classlist-style·dom-manipulation) 2,142개 통과. build·e2e는 6단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자 변경), `.claude/plans/get-computed-style.md`(이 문서)
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록과 글자까지 같음(스크립트 대조), 값 표 24행, examples.test 6개·typecheck 통과, summary 155자
- [x] 2. 본문 — content-integrity·result-tables 통과. 메인이 전문을 읽고 표준 사본·실행 결과와 대조해 문장 4곳을 고침(`parseFloat` 조건, 색이 그대로 읽히는 이유 두 곳, 설명 없는 변수 이름)
- [x] 3. classList와 style 연결 — 본문 한 문장, simplifications, related. classlist-style 테스트 통과
- [x] 4. 개념 테스트 — `concept.test.ts` 26개 통과. 표의 한 칸과 본문 값을 바꾸면 실패하는 것을 구현 에이전트가 확인하고 되돌림
- [x] 5. 순위·등록 — navigation 순위 105곳·이전/다음 href 208곳을 order 정렬과 대조해 불일치 0, `130`은 `130 / 131` 한 건만 남음. 제목에 "객체"가 있어 홈의 "객체" 검색 결과 27→28도 고침(계획에 없던 고정값)
- [x] 6. 전체 검증과 브라우저 확인 — lint·format·typecheck 통과, vitest 10638개(7601 + 2116 + 921), test:build 995개, e2e 36개(navigation 16 + 관련 20) 통과. 데스크톱·375px·다크, 퀴즈 6개 정답 판정, 이웃 링크, classlist-style의 새 링크, 홈 `?q=getComputedStyle`(2개) 확인, 콘솔 오류 0
- 리뷰 1차(Sonnet 2개: 정확성·요구사항 / 엣지 케이스·반례, 메인이 Chromium 156·Chrome 159로 재현): Critical 0 · High 3(수정) · Medium 5(수정) · Low 8(수정)
  - High: "`el.style`로는 가상 요소의 스타일을 바꿀 수 없다"가 상속되는 색에서 틀림 / "콜론을 붙여 쓴다"를 따라 콜론 하나만 붙이면 `::marker` 등에서 빈 문자열 / `parseFloat`이 px 값에만 맞다는 문장이 `opacity`·`font-weight`에서 틀림
  - Medium: 값이 채워지는 조건에서 flat tree가 빠지고 `DOMParser` 문서가 비는 이유가 표준의 말과 다름 / `'::nope'` 문장에 "콜론으로 시작" 조건이 없음 / 표준과 다른 곳이 세 가지뿐인 것처럼 읽힘 / `q` 요소는 규칙을 적지 않아도 `content`가 있음 / 앞 페이지가 넘긴 "색이 rgb(…)로 나오는 이유"가 없음
  - Low: "표준 문장"의 대상이 흐림(2곳) / 오해 2가 전부인 것처럼 읽힘 / 오해 3의 `block` 일반화 / "배치" 풀이 없음 / "같은 sRGB 색" 표현 / 요약의 조건 / 참고 링크 2개 / 도입부와 예제 설명의 값이 실행 결과와 묶이지 않음
- 재리뷰(메인): 고친 문장을 두 Chromium 버전 실행과 표준으로 다시 대조, 테스트 26개로 늘려 통과. 새 지적 없음
- 사용자 검토 반영(4건, `변경 이력` 참고): 재검증 lint·format·typecheck, vitest 10638개(7601 + 2116 + 921), test:build 995개, e2e 36개 통과
- 사용자 재검토 반영(2건, `변경 이력` 참고): 재검증 lint·format·typecheck, vitest 10638개(7601 + 2116 + 921), test:build 995개, e2e 36개 통과
- 승인 시점 상태(`git status --short`, 계획 문서·검수 가이드 제외):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/classlist-style/content.mdx
 M app/concepts/classlist-style/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/get-computed-style/
 11 files changed, 182 insertions(+), 124 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, `classlist-style`의 문장·`simplifications`·`related` 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - "`el.style`로는 가상 요소의 스타일을 바꿀 수 없다"를 규칙이 직접 정한 값에만 한정함. 상속되는 색은 따라 바뀐다.
  - "표준과 다른 곳이 세 군데"를 "본문에서 밝히는 것이 세 가지"로 고치고, 표 칸(`td`)의 `%` 여백을 `simplifications`에 더함.
  - `width`가 적용되는 기준, flat tree, `content`의 따옴표, `[NewObject]`의 설명을 더함. 확인용 코드를 늘려 새 문장들을 실행 결과와 묶음(개념 테스트 26개).
  - 제목에 "객체"가 있어 홈의 "객체" 검색 결과 고정값을 27에서 28로 바꿈(계획에 없던 값).
  - reviewedAt 2026-12-24 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 3건·Medium 5건·Low 8건 모두 수정, 재리뷰 통과. 사용자가 전달한 검토 4건과 재검토 2건 모두 반영. 남긴 지적 없음.

### 후속 작업
- [ ] 로드맵 15의 4번 Web Worker 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] `el.style`로 가상 요소를 못 바꾼다는 문장을 "규칙이 직접 정한 값"으로 한정함 — 요소에 준 `color`는 상속되어 `::before`에도 전해지므로 처음 문장은 틀렸다.
- [Claude 판단] `parseFloat` 조언을 px 길이를 계산할 때로 한정함 — `25%`는 오류 없이 25가 되지만, `opacity`처럼 단위가 없는 값에서는 숫자로 바꿔도 맞다.
- [Claude 판단] 가상 요소 이름은 콜론 두 개로 적도록 안내함 — `:before`는 되지만 `:marker`는 빈 문자열이 읽힌다.
- [무검토 승인] 표준과 다르거나 표준이 분명하지 않은 Chromium 결과를 값 표에서 빼고 본문에 적음 — 표에 두면 표준의 분류로 값의 종류를 설명할 수 없다.
- [무검토 승인] 값의 형식, 문자열 계산, 가상 요소를 로드맵보다 넓혀 넣음 — 앞 페이지가 미뤄 둔 내용이거나 쓸 때 바로 만나는 문제다.
- `width`가 적용되는 기준(대체 요소가 아닌 인라인 요소만 제외, 이미지를 불러온 `img`), flat tree의 풀이, `content`의 큰따옴표, `[NewObject]`, `tr` 예시 삭제 — 사용자가 전달한 검토로 반영.

#### 배경지식
- computed value는 배치하지 않고 정할 수 있는 데까지 정한 값이고, used value는 남은 계산을 끝내 배치에 쓰는 값이다. `getComputedStyle`이 돌려주는 resolved value는 속성과 조건에 따라 둘 중 하나다.
- `width`는 속성이 요소에 적용되고 `display`가 `none`도 `contents`도 아닐 때만 used value다. CSS Sizing 3은 대체 요소가 아닌 인라인 요소를 뺀 모든 요소에 `width`가 적용된다고 정한다.
- 돌려받는 객체는 부를 때마다 새것이지만 모두 살아 있다(live). 거기서 꺼낸 값은 문자열이라 바뀌지 않는다.
- 요소가 문서에 연결되어 있지 않으면 선언 목록이 비어 모든 CSS 속성이 빈 문자열이다.

#### 확인 질문
1. `getComputedStyle(x) === getComputedStyle(x)`가 `false`인데도 먼저 받아 둔 객체에서 새 값이 읽히는 이유는 무엇인가?
   <details><summary>답</summary>부를 때마다 새 객체를 만들지만([NewObject]) 그 객체들은 사본이 아니라 요소의 지금 값을 읽는 살아 있는 객체다. 이전 값과 비교하려면 문자열을 꺼내 둔다(content.mdx의 "받아 둔 객체는 살아 있다" 절, 예제 1).</details>
2. `width: 25%`가 `100px`가 아니라 `25%`로 읽히는 경우를 두 가지 들고, 공통된 이유를 말해 보라.
   <details><summary>답</summary>display: none인 상자와 대체 요소가 아닌 인라인 요소(span)다. 둘 다 used value를 돌려주는 조건에 맞지 않아 computed value인 25%가 나온다(content.mdx의 "display: none이면 배치한 값이 없다" 절).</details>
3. `display: none`인 요소와 문서에 넣지 않은 요소를 읽은 결과는 어떻게 다른가?
   <details><summary>답</summary>display: none인 요소는 문서에 연결되어 있고 flat tree에도 있어 값이 읽히고, 색은 rgb로 width는 25%로 나온다. 문서에 넣지 않은 요소는 선언 목록이 비어 모두 빈 문자열이다(예제 2, 예제 3).</details>
4. `el.style.color = 'blue'`로 `::before`의 색이 바뀔 때와 바뀌지 않을 때를 가르는 것은 무엇인가?
   <details><summary>답</summary>::before의 규칙이 color를 직접 정했는지다. 정하지 않았으면 요소의 색을 상속해 바뀌고, 정했으면 그대로다(content.mdx의 "둘째 인수로 가상 요소를 읽는다" 절, 확인용 코드 inheritB와 pseudoCls).</details>
5. 표의 행(`tr`)의 `width`가 표준과 다른 예가 아닌 이유는 무엇이고, 표 칸(`td`)의 `margin`은 왜 다른 예인가?
   <details><summary>답</summary>CSS Sizing 3에서 width는 tr에도 적용되므로 px가 맞다. CSS Box 4에서 margin은 내부 표 요소에 적용되지 않아 computed value인 10%여야 하는데 Chromium은 0px를 돌려준다(meta.simplifications, 변경 이력의 재검토 항목).</details>
