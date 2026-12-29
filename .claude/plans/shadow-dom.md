# Shadow DOM(shadow-dom) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-29
- 기준: `main` @ `bf9390a`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "Shadow DOM: 바깥의 p { color: red }는 왜 shadow 안의 p에 적용되지 않을까"가 학습 순서 107번째(전체 134개)로 추가됩니다. 앞은 "사용자 정의 요소", 뒤는 "타이머"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 요소 안에 따로 붙인 트리(shadow tree)에는 바깥 문서의 규칙 `p { color: red }`가 걸리지 않습니다. 안에 적은 규칙도 밖으로 새지 않습니다.
  - 그래도 글자색처럼 상속되는 값은 안으로 전해집니다. 안쪽 요소에 그 값을 정하는 규칙이 있으면 그쪽을 씁니다(버튼과 링크는 브라우저 기본 스타일이 있습니다). 테두리처럼 상속되지 않는 값은 전해지지 않습니다.
  - 문서나 바깥 요소에서 시작해 찾으면 안쪽 요소가 나오지 않습니다. 열린 방식(open)이면 바깥 요소의 `shadowRoot`에서 시작해 찾을 수 있습니다.
  - 원래 자식은 자리(slot)가 있어야 보입니다. 자리에 들어가도 여전히 바깥 요소의 자식이고, 바깥 문서의 규칙을 받습니다.
  - 안쪽 버튼을 누르면 바깥 코드에는 버튼이 아니라 바깥 요소가 눌린 것으로 보입니다.
  - 안쪽 요소에서 보낸 이벤트는 밖으로 나가겠다는 표시(composed)가 없으면 바깥에 오지 않습니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "바깥 규칙이 안쪽에 미치는 영향" 표(8행), "안쪽 요소를 찾는 방법" 표(14행), 흔한 오해 4개를 둡니다.
- "사용자 정의 요소", "이벤트 전파와 위임", "기본 동작과 전파 막기", "DOM 트리와 노드 종류", "DOM 조작", "HTMLCollection", "getComputedStyle" 페이지가 미뤄 둔 설명을 새 페이지로 가리킵니다. 일곱 페이지의 검토일은 그대로 둡니다.
- 107번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 위 일곱 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/shadow-dom`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 책 범위 밖의 주제입니다. 로드맵에서 정한 대로 스타일, 요소 찾기, 이벤트로 좁히고, 이 셋을 이해하는 데 필요한 slot만 더합니다.
- 안쪽에서 바깥 요소를 꾸미는 `:host`와 slot에 들어온 요소를 꾸미는 `::slotted`는 짧게만 다룹니다. 바깥 규칙과 겹치면 바깥이 이긴다는 것까지입니다(양쪽 모두 `!important`면 안쪽이 이깁니다).
- 뺀 것
  - HTML에 바로 적는 방식(선언적 Shadow DOM), 스타일시트를 여러 곳에서 함께 쓰는 방법, 바깥에서 안쪽 일부를 꾸미게 여는 `::part`.
  - 자리를 코드로 배정하는 방법과 자리가 바뀔 때의 이벤트, 포커스 넘기기, 폼과 접근성.
  - `<input>`처럼 브라우저가 스스로 가진 안쪽 구조, 복제와 문자열로 꺼내기, 안쪽 트리 안에 또 안쪽 트리가 있는 경우.
  - slot에 들어간 요소에서 시작한 이벤트는 지나가는 경로와 어느 리스너가 불리는지까지만 확인합니다. 그때 target이 정해지는 과정은 설명하지 않습니다.
- 예제는 사용자 정의 요소가 아니라 평범한 `div`에 붙입니다. 규칙이 더 잘 보이기 때문입니다. 사용자 정의 요소와 함께 쓰는 모습은 짧게 보입니다.
- 예제 6개의 결과는 Chromium과 WebKit에서 같았습니다. 본문에 쓸 작은 확인용 코드 가운데 두 개(버튼의 기본 글자색, 보이지 않는 자식의 색)는 WebKit이 달라서 페이지에 밝힙니다. Firefox는 확인하지 않았다고 적습니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 예제와 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "바깥 스타일은 안에 영향을 주지 않는다"고 쓰면 틀립니다. `* { color: red }`는 바깥 요소에 걸린 뒤 상속되어 안쪽 글자도 빨갛게 됩니다.
- "안쪽은 완전히 숨겨진다"고 쓰면 틀립니다. 닫힌 방식(closed)이어도 만든 코드는 안쪽을 계속 다룰 수 있습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 세 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 일곱 페이지 연결 — 미뤄 둔 문장을 새 페이지를 가리키는 문장으로 바꿉니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 33개(새 파일 12개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 16의 1번(`.claude/plans/concept-roadmap-extras-16.md` 개념 목록 1행, 결정)을 새 개념 페이지로 쓴다: 스타일이 나뉘는 것, 바깥에서 찾지 못하는 것, slot, 이벤트의 `target`과 `composed`.
- 미룬 서술 가운데 새 페이지가 실제로 다루는 일곱 곳을 연결한다. `template-element`의 선언적 Shadow DOM과 `mutation-observer`의 slotchange는 다루지 않으므로 그대로 둔다.
- 유지할 동작: 공통 코드, 일곱 페이지의 예제·표·시뮬레이터·`reviewedAt`, 다른 개념의 본문.
- 용어: "shadow tree"를 처음 쓸 때 "그림자 트리"라고도 부른다고 밝힌다(`event-propagation-delegation`은 "그림자 트리", `live-html-collection`은 "섀도 트리"로 적었다). 스코프의 "섀도잉"과 다른 말임을 헷갈리게 쓰지 않는다. 본문은 `shadow root`, `shadow tree`, 호스트(host)로 통일한다.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 8개): 선언적 Shadow DOM(`shadowrootmode`), 스타일시트를 함께 쓰는 `adoptedStyleSheets`, `::part`와 `:host-context()`, slot을 코드로 배정하는 방법과 slotchange 이벤트, 포커스와 `delegatesFocus`, 폼과 접근성, `<input>`처럼 브라우저가 가진 내부 shadow tree, shadow root의 복제와 직렬화.

## 2. 사실과 추정
### 사실
원문 사본(2026-12-29 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/shadow/`(`dom.txt` = WHATWG DOM 2026-12-21판, `shadow.txt` = CSS Shadow Module Level 1 편집자 초안 2026-04-28, `cascade.txt` = CSS Cascading and Inheritance Level 5, `uievents.txt`). CSS Scoping Module은 CSS Shadow Module로 옮겨졌다고 적혀 있다.
- 만들기(`dom.txt:4796-4880`): `attachShadow({ mode })`는 요소(호스트)에 shadow root를 붙이고 돌려준다. 붙일 수 있는 HTML 요소는 정해진 태그 18개와 사용자 정의 요소 이름이다. 그 밖의 태그, 이미 붙인 요소, `disabledFeatures`에 `shadow`를 적은 사용자 정의 요소는 `NotSupportedError`다(확인용 `names`, `twice`, `disabled`). 본문은 앞의 둘만 예로 들고 전부라고 쓰지 않는다. `mode`가 `closed`면 `host.shadowRoot`가 `null`이지만 돌려받은 값으로는 계속 쓸 수 있다(확인용 `closed`).
- 트리(`dom.txt` 4.8): shadow root는 호스트의 자식이 아니라 따로 있는 트리의 뿌리다. `root.parentNode`는 `null`, `root.host`가 호스트다. 안쪽 요소의 `isConnected`는 shadow를 넘어 계산하는 shadow-including root가 문서라서 `true`다. 호스트가 문서에 없으면 `false`다(확인용 `detached`).
- 선택자(규범: `shadow.txt` 3.2, 3.2.2): `p`나 `.a` 같은 보통 선택자는 자기가 속한 트리 하나에서 요소를 찾는다. shadow 안의 스타일은 shadow tree의 문맥에서, 문서의 스타일은 문서 트리에서 찾는다. shadow 안에서 바깥 요소를 가리키는 전용 선택자가 따로 있다. 호스트는 `:host`·`:host()`·`:host-context()`로만, slot에 배정된 요소는 `::slotted()`로 가리킨다.
- 상속(규범: `shadow.txt` 4.1 Flattening의 단계 "pending node is a shadow host: Append the child nodes of the shadow root …". `shadow.txt:166-184`의 3.1절은 비규범 해설이라 근거로 쓰지 않는다): 상속은 flat tree(shadow를 펼친 트리)로 계산한다. 안쪽 최상위 요소의 부모는 flat tree에서 호스트이므로 `color`처럼 상속되는 속성은 전해지고 `border`는 전해지지 않는다(예제 2, 스타일 표). 안쪽 요소에 그 속성을 정하는 규칙이 있으면 상속값을 쓰지 않는다. 브라우저 기본 스타일도 그렇다(확인용 `inheritStop`: `p`는 빨강, `button`은 검정, 주소가 있는 `a`는 파랑 계열, 규칙이 있는 `i`는 파랑). 사용자 정의 속성(`--c`)도 `@property`로 `inherits: false`라고 등록하지 않았으면 전해진다(확인용 `custom`, `registered`). `* { color: red }`는 호스트에 걸려 안으로 상속된다(스타일 표). 정확히는 `html`과 `body`에도 걸리지만 안쪽 요소가 값을 받는 부모는 호스트다.
- 겹칠 때(`cascade.txt:820-837`): 같은 요소에 바깥 문맥과 안쪽 문맥의 선언이 함께 걸리면 보통 규칙끼리는 바깥이, `!important`끼리는 안쪽이 이긴다. 한쪽만 `!important`면 문맥을 비교하기 전에 `!important`가 이긴다. 문맥은 명시도보다 먼저 비교한다(확인용 `hostRule`: 보통끼리, 둘 다 `!important`, 바깥만 `!important`. `hostLow`, `slotted`).
- slot(`dom.txt` 4.2.2.3~4.2.2.5, `shadow.txt:400-466`): 호스트의 자식(light tree)은 slot에 배정되어야 그려진다. 이름 없는 slot은 `slot` 어트리뷰트가 없거나 빈 자식과 텍스트 노드를 받는다. 같은 이름의 slot이 여럿이면 트리 순서로 첫 slot만 받는다(확인용 `twoSlots`). 배정되어도 DOM에서 부모는 그대로 호스트다. 그래서 문서의 스타일이 걸리고, shadow 안의 `b { … }`는 걸리지 않는다. 겹치지 않는 `background-color`도 전해지지 않는 것으로 "걸리지만 진다"와 구별한다(예제 4, 모델 4D). 상속은 slot에서 받는다(확인용 `slotInherit`). 배정된 것이 없으면 slot의 자식이 기본 내용으로 보인다(확인용 `fallback`). 호스트 안에 줄바꿈만 있어도 텍스트 노드가 배정되어 기본 내용은 보이지 않는다(확인용 `blankText`). 배정되지 않은 자식은 flat tree에 없어 `getComputedStyle`의 값이 빈 문자열이다(확인용 `unassigned`, `get-computed-style/content.mdx:109`). `attachShadow`를 부르는 순간 원래 자식은 보이지 않게 되지만 DOM에는 남는다(확인용 `light`).
- 이벤트의 target(`dom.txt:4176-4184` retarget, `:936-1020` dispatch): 리스너가 속한 트리에서 볼 수 있는 요소로 `target`을 바꾼다. shadow 안의 리스너에는 안쪽 요소, 밖의 리스너에는 호스트다(예제 5). 나오면서 바뀌는 것이 아니라 리스너마다 정해진다. 문서의 캡처 리스너는 안쪽보다 먼저 불리지만 이미 호스트를 받는다(확인용 `captureTarget`). `composedPath()`는 `open`이면 안쪽 요소까지 보이고, `closed`면 밖에서 호스트부터 보인다(확인용 `closedPath`). 그래서 문서에 단 위임 리스너에서 `e.target.closest('button')`은 `null`이다(확인용 `delegate`).
- composed(`dom.txt:4122-4126`): "A shadow root's get the parent algorithm, given event, returns null if event's composed flag is unset and shadow root is the root of event's path's first event path item's invocation target; otherwise shadow root's host." 그래서 shadow 안에서 보낸 `composed`가 아닌 이벤트의 경로는 그 shadow root에서 끝난다. `composed: true`면 `bubbles`와 관계없이 경로는 문서와 `window`까지 이어진다. `bubbles: false`면 버블 순회에서 문서의 리스너를 건너뛸 뿐이다. 그래서 문서의 캡처 리스너는 불리고, 호스트는 타깃 단계(`eventPhase` 2)라 리스너가 불린다(예제 6의 `c`, 확인용 `phase`). slot에 배정된 요소에서 시작한 이벤트는 첫 항목의 뿌리가 그 shadow root가 아니므로 `composed`가 아니어도 호스트와 문서로 올라간다(확인용 `slottedEvent`). 본문에 한 문장으로 적고, 규칙은 "shadow 안의 요소에서 보낸"으로 한정한다.
- `click()`이 만든 click은 `composed`가 `true`, 체크박스의 `input`은 `true`, `change`는 `false`다(확인용 `composedOf`). 그래서 shadow 안의 체크박스의 `change`는 문서에 단 리스너에 오지 않는다.
- 디스패치 뒤: shadow 밖으로 나오지 않은 이벤트의 `target`은 끝난 뒤 `null`이 되고, 밖으로 나온 이벤트는 호스트로 남는다(`dom.txt` dispatch의 clearTargets, 확인용 `cleared`). `event-propagation-delegation/content.mdx:128`이 미룬 `clearTargets`가 참인 경우다.
- 사용자 정의 요소의 생성자에서 `attachShadow`를 불러도 `createElement`의 결과 검사에 걸리지 않는다. 검사 항목(어트리뷰트, 자식, 부모, node document, 이름)에 shadow root가 없기 때문이다(확인용 `ctor`, `custom-elements/content.mdx`의 "생성자에서 자식과 어트리뷰트를 넣지 않는다"). `template`의 복제본을 shadow root에 넣을 수 있다(확인용 `template`). 같은 `id`를 문서와 shadow 안에 함께 쓸 수 있다(확인용 `sameId`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 저장소의 실제 예제 실행기로 돌렸고 예제·모델·표·확인용 결과가 두 버전에서 같다. `'use strict'`를 붙여도 같다. 시스템 WebKit(Safari 27.3.1과 같은 버전)에서는 예제 6개와 확인용 28개 가운데 26개가 같다. 다른 둘은 `inheritStop`의 버튼 색(`rgba(0, 0, 0, 0.847)`)과 `unassigned`(`rgb(0, 0, 0)`)다. 버튼은 "호스트의 색을 받지 않는다"로 쓰고 값은 Chromium의 것임을 밝힌다. `unassigned`는 표준과 Chromium의 결과라고 쓰고 WebKit이 다름을 `simplifications`에 적는다. 예제는 다크 모드와 320px 너비에서도 같다. 오답 모델 20개는 실제와도, 같은 예제의 다른 모델과도 겹치지 않는다.
- 기존 서술: `custom-elements/{content.mdx:126,meta.ts:114}`, `event-propagation-delegation/{content.mdx:42·128,meta.ts:115}`, `prevent-default-stop-propagation/meta.ts:150`, `dom-tree-nodes/meta.ts:129`, `dom-manipulation/meta.ts:111`, `live-html-collection/meta.ts:122`, `get-computed-style/{content.mdx:160,meta.ts:76}`("iframe과 shadow DOM 안의 요소"). `custom-elements/concept.test.ts:289-300`이 `related` 7개, `get-computed-style/concept.test.ts:440-448`이 `related` 4개와 본문 링크 집합을 고정한다. 다른 다섯 페이지에는 `related`를 고정한 테스트가 없다.
- 연결할 페이지(본문에서 모두 링크, 7개): `dom-tree-nodes`, `live-html-collection`(문서에서 요소를 찾는 메서드), `get-computed-style`(적용된 값을 읽는 방법), `template-element`, `event-propagation-delegation`, `custom-elements`, `dom-exception`(`NotSupportedError`의 `name`).
- 순위: 106번째 `custom-elements`(395), 107번째가 될 새 페이지(396), 108번째가 될 `timers`(400). 직전 개념 커밋 `bf9390a`가 등록 변경의 본보기다. 제목·요약·태그에 "객체"를 쓰지 않아 홈의 "객체" 검색 결과 29개는 그대로이고, 그 목록에 고정된 순위 가운데 107 이상은 +1이다(`navigation.spec.ts:189-193`).
- 참고 링크: MDN ko `Web/API/Web_components/Using_shadow_DOM`, `Web/CSS/::slotted`는 200. `Event/composed`, `Using_templates_and_slots`는 ko가 404라 en-US를 쓴다. DOM 앵커 `concept-shadow-tree`, `dom-element-attachshadow`, `retarget`, `concept-event-dispatch`, `shadow-tree-slots`, `dom-event-composed`와 CSS Shadow 앵커 `selectors-data-model`, `flattening`, `host-selector`, CSS Cascade 앵커 `cascade-context`가 있다.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/shadow-dom/`의 `examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. 틀은 `app/concepts/document-cookie/`다.
- 변경:
  - 예제는 부록 원문 그대로, runtime `browser`, expectedOutput은 부록 출력. `resources`와 `settleMs`는 쓰지 않는다(모두 동기 코드).
  - `meta.ts`: slug `shadow-dom`, title `Shadow DOM: 바깥의 p { color: red }는 왜 shadow 안의 p에 적용되지 않을까`, category `browser`, order 396, reviewedAt `null`.
    - summary: `문서의 p 규칙은 shadow tree 안의 p에 걸리지 않습니다. 그래도 호스트의 color처럼 상속되는 값은 안으로 전해질 수 있습니다. slot에 들어간 요소, 바깥 리스너가 받는 target, composed를 DOM·CSS 표준과 Chromium으로 확인합니다.`
    - tags: `Shadow DOM`, `attachShadow`, `shadowRoot`, `slot`, `:host`, `composed`, `composedPath`, `웹 컴포넌트`, `캡슐화`.
    - goals 5개(백틱 금지): 문서의 규칙이 shadow 안의 요소에 걸리는지 예측 / 안으로 전해지는 값과 전해지지 않는 값을 구분 / 안쪽 요소를 찾는 방법을 고르기 / slot에 들어간 요소에 어느 쪽 스타일이 걸리는지 설명 / 바깥 리스너가 받는 target과 이벤트가 오는지를 예측.
    - prerequisites: `dom-tree-nodes`, `event-propagation-delegation`, `custom-elements`. related 7개: 2절의 "연결할 페이지".
    - simplifications: Chromium 실측(156, 159)과 근거(2026-12-29에 받은 DOM 표준, CSS Shadow Module Level 1 편집자 초안, CSS Cascade Level 5), 예제 6개는 macOS의 WebKit에서도 같았고 확인용 코드 둘(버튼의 기본 글자색, 보이지 않는 자식의 계산값)은 달랐다, Firefox는 미확인 / 제외 목록 8개 / 이벤트는 주로 shadow 안의 요소에서 시작한 경우로 설명하고, slot에 들어간 요소에서 시작한 이벤트는 경로와 불리는 리스너를 확인하되 target이 정해지는 과정은 설명하지 않는다 / shadow root 안에 또 shadow root가 있는 경우는 다루지 않는다 / click()으로 만든 클릭을 쓴다 / 스타일 계산 방법과 flat tree의 만드는 순서는 단순화했다 / 책 범위 밖의 주제이고 Shadow DOM, 이벤트, console은 호스트 API다.
    - references: DOM `#shadow-trees`·`#dom-element-attachshadow`·`#retarget`·`#concept-event-dispatch`, CSS Shadow `#selectors-data-model`·`#flattening`, CSS Cascade 5 `#cascade-context`, MDN ko `Web/API/Web_components/Using_shadow_DOM`, en-US `Web/API/Web_components/Using_templates_and_slots`, en-US `Web/API/Event/composed`.
  - `tables.ts`: `resultRows`(6행), `styleRows`(8행, 부록): `{ rule, color, border }`, `findRows`(14행, 부록): `{ code, value }`.
- 이유: 평범한 `div`에 붙이면 shadow tree의 규칙만 보인다. 사용자 정의 요소로 쓰면 등록과 생성자가 섞여서 버렸다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t shadow-dom` 6개 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/shadow-dom/content.mdx`
- 변경:
  - 도입: 예제 1. 문서에 `p { color: red }`가 있는데 shadow 안의 `p`는 검은색이다. 한 문장 답(문서의 `p` 규칙은 문서의 트리에서만 `p`를 찾고, shadow 안의 `p`는 따로 있는 트리에 있다). Shadow DOM이 무엇인지 한 문장(요소 하나에 문서와 따로 있는 트리를 붙이는 기능).
  - `## 동작 원리`
    1. `### shadow root는 따로 있는 트리의 뿌리다` — `attachShadow`, 호스트, shadow root, shadow tree(그림자 트리)를 풀이한다. 호스트의 자식이 아니다. `mode`(확인용 `closed`): `closed`는 `host.shadowRoot`로 얻지 못하게 할 뿐이고 돌려받은 값을 가진 코드는 계속 쓴다. 붙일 수 없는 요소와 두 번 붙이기의 예(확인용 `names`, `twice`, `dom-exception` 링크). 사용자 정의 요소의 생성자에서 쓰는 모습(확인용 `ctor`, `custom-elements` 링크), `template` 복제본 넣기(확인용 `template`, `template-element` 링크).
    2. `### 보통 선택자는 자기 트리 안에서 찾는다` — 예제 1·3. 문서의 스타일시트와 shadow 안의 `<style>`. shadow 안에서 바깥 요소를 가리키는 전용 선택자(`:host`, `::slotted()`)는 뒤에서 다룬다고 밝힌다. `querySelector`도 시작한 트리 안에서 찾는다. `open`이면 `host.shadowRoot`에서 시작해 찾는다. 찾기 표(14행). 호스트가 문서에 있으면 안쪽 요소의 `isConnected`는 `true`다(확인용 `detached`, `dom-tree-nodes` 링크). `id`는 트리마다 따로 찾는다(확인용 `sameId`, `live-html-collection` 링크).
    3. `### 상속되는 값은 안으로 전해질 수 있다` — 예제 2. 상속은 shadow를 펼친 트리로 계산하고 그 트리에서 안쪽 `p`의 부모는 호스트다. 스타일 표(8행)와 `*`의 이유. 안쪽 요소에 그 속성을 정하는 규칙(브라우저 기본 스타일 포함)이 있으면 상속값을 쓰지 않는다(확인용 `inheritStop`). 사용자 정의 속성(확인용 `custom`, `registered`). 적용된 값은 `getComputedStyle`로 읽는다(`get-computed-style` 링크). `:host`(확인용 `hostAlone`)와 바깥 규칙이 겹치면 명시도와 관계없이 바깥이 이기고, 양쪽 모두 `!important`면 안쪽이 이긴다(확인용 `hostRule`, `hostLow`).
    4. `### slot에 들어가도 호스트의 자식이다` — 예제 4. shadow root를 붙이면 원래 자식은 slot이 있어야 보인다(확인용 `light`). 이름 있는 slot과 이름 없는 slot. 스타일은 어느 쪽이 걸리나. `::slotted`(확인용 `slotted`), 상속은 slot에서(확인용 `slotInherit`), 기본 내용(확인용 `fallback`, `blankText`). slot이 없어 보이지 않는 자식은 `getComputedStyle`의 값이 빈 문자열이다(확인용 `unassigned`).
    5. `### 바깥 리스너에는 target이 호스트로 보인다` — 예제 5. 리타기팅(retargeting) 풀이. 리스너마다 정해진다(확인용 `captureTarget`). `composedPath()`와 `closed`(확인용 `closedPath`). 위임 리스너의 `closest`(확인용 `delegate`, `event-propagation-delegation` 링크).
    6. `### shadow 안에서 보낸 이벤트는 composed가 아니면 밖으로 나오지 않는다` — 예제 6. DOM 표준 인용 1개(2절의 문장 그대로). `composed`는 경로가 shadow 밖까지 이어지는지를, `bubbles`는 버블 순회에서 조상의 리스너를 부르는지를 정한다. `c`의 경로는 문서까지 이어지므로 문서의 캡처 리스너가 불리고, 호스트는 타깃이라 불리고, 문서의 버블 리스너만 빠진다(확인용 `phase`). slot에 들어간 요소에서 보낸 이벤트는 `composed`가 아니어도 바깥에 온다(확인용 `slottedEvent`). 브라우저가 만드는 이벤트의 예(확인용 `composedOf`). 끝난 뒤의 `target`(확인용 `cleared`).
    7. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 8개.
  - `## 예제` 머리: Chromium 실행, `'use strict'`를 붙여도 같음, 색은 `getComputedStyle`이 주는 `rgb()` 형식으로 읽힌다는 것, `click()`은 코드로 누르는 것, 출력 줄·행 번호·`/`의 뜻. 6개 각각 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "바깥 스타일은 안에 영향을 주지 않는다", "안쪽은 완전히 격리된다", "closed면 접근할 수 없다"고 쓰지 않는다. "이벤트의 target은 호스트다"는 "shadow 밖의 리스너에서"로 한정한다. "`bubbles`가 없으면 경로가 호스트에서 끝난다"고 쓰지 않는다(캡처 리스너는 불린다). "나오면서 target이 바뀐다"고 쓰지 않는다. "상속되는 값은 안으로 전해진다"에는 안쪽 규칙이 없을 때라는 조건을 붙인다. `:host`와 `::slotted()`를 다루므로 "선택자는 한 트리 안에서만 찾는다"고 조건 없이 쓰지 않는다. 예제 6의 `문서`·`호스트` 줄은 버블 리스너임을 밝힌다. 붙일 수 없는 요소를 전부 나열한 것처럼 쓰지 않는다. `composed`의 규칙은 "shadow 안의 요소에서 보낸 이벤트"로 한정한다. 상속의 이유를 "복사된다"로 쓰지 않는다. 표준 절 번호는 쓰지 않는다. CSS Shadow의 해설 부분(비규범)을 규범처럼 인용하지 않는다. "테스트"라는 말을 독자용 본문에 쓰지 않는다. MDX의 `{`·`<`는 백틱 안에만.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 7개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. 일곱 페이지 연결
- 대상: `custom-elements/{content.mdx,meta.ts,concept.test.ts}`, `event-propagation-delegation/{content.mdx,meta.ts}`, `prevent-default-stop-propagation/meta.ts`, `dom-tree-nodes/meta.ts`, `dom-manipulation/meta.ts`, `live-html-collection/meta.ts`, `get-computed-style/{content.mdx,meta.ts,concept.test.ts}`
- 변경:
  - `custom-elements` 본문 목록 "- Shadow DOM, 폼 연결 요소와 `ElementInternals`."를 "- 폼 연결 요소와 `ElementInternals`."로 바꾸고 목록 뒤에 "Shadow DOM은 [Shadow DOM](/concepts/shadow-dom)에서 다룹니다."를 더한다. meta의 제외 항목에서 "Shadow DOM, "을 빼고 항목 하나("Shadow DOM은 Shadow DOM 개념에서 다룹니다.")를 더한다. 테스트의 `related` 7개를 8개로 고친다.
  - `event-propagation-delegation` 본문 42행의 "그림자 트리(Shadow DOM)가 없는"을 "그림자 트리([Shadow DOM](/concepts/shadow-dom))가 없는"으로. meta 115행: "Shadow DOM에서 target이 바뀌는 것(리타기팅)과 composed는 Shadow DOM 개념에서 다룹니다. 이벤트 경로는 그림자 트리가 없는 문서를 기준으로 설명합니다."
  - `prevent-default-stop-propagation` meta 150행: "Shadow DOM과 composed는 Shadow DOM 개념에서 다룹니다."
  - `dom-tree-nodes` meta 129행: "Shadow DOM은 Shadow DOM 개념에서 다룹니다."
  - `dom-manipulation` meta 111행: "Shadow DOM은 Shadow DOM 개념에서 다룹니다. XML 문서는 다루지 않고 예제는 HTML 문서의 일반 요소만 씁니다."
  - `live-html-collection` meta 122행: "섀도 트리에서 요소를 찾는 것은 Shadow DOM 개념에서 다룹니다."(뒤 문장은 그대로)
  - `get-computed-style` 본문 목록 "- iframe과 shadow DOM 안의 요소."를 "- iframe 안의 요소."로 바꾸고 목록 뒤에 "shadow tree 안의 요소는 [Shadow DOM](/concepts/shadow-dom)에서 다룹니다."를 더한다. meta의 제외 항목도 "iframe 안의 요소"로 바꾸고 항목 하나("shadow tree 안의 요소에서 읽은 값은 Shadow DOM 개념에서 다룹니다.")를 더한다. 테스트의 `related` 4개를 5개로 고친다. 제외 목록 9개는 그대로다.
  - 일곱 페이지의 `related` 끝에 `shadow-dom`을 더한다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`, 예제, 표, 시뮬레이터, 다른 문장은 바꾸지 않는다.
- 완료 조건: `npx vitest run app/concepts/custom-elements app/concepts/event-propagation-delegation app/concepts/prevent-default-stop-propagation app/concepts/dom-tree-nodes app/concepts/dom-manipulation app/concepts/live-html-collection app/concepts/get-computed-style tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/shadow-dom/concept.test.ts`(`document-cookie/concept.test.ts` 형식)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·해설·배제 문장 대조 / 부록의 치환을 실행한 모델 20개의 출력 = 부록 출력, 실제와 다르고 예제 안에서 서로 겹치지 않음 / strict 접두 동일 / 스타일 표 8행과 찾기 표 14행을 Chromium에서 실행해 대조 / 절·퀴즈·오해의 제목 / 확인용 코드 36개를 실행해 본문 문장과 대조 / 규칙 문장 고정 / 표준 인용 / 행 번호 / 일곱 페이지의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 동시 실행 수를 8 이하로 둔다. 모두 동기 코드라 대기 시간이 필요 없다.
- 완료 조건: `npx vitest run app/concepts/shadow-dom` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 133→134, 107 이상 순위 +1, 새 pager 블록(107/134, 이전 `/concepts/custom-elements`, 다음 `/concepts/timers`), 이웃 두 블록의 href, `SHADOW_DOM_PATH`, a11y 케이스 `Shadow DOM`, responsive 가로 스크롤 케이스, build-output describe(표 region 3개, `<details` 6개), 홈의 "객체" 검색 결과 순위 목록에서 107 이상 +1(개수 29는 그대로).
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept` 통과, `grep -rnw 133 tests/e2e app/components app/lib`에 133번째 개념의 순위 `133 / 134` 말고는 0건.

### 6. 전체 검증과 브라우저 확인
- 대상: 전체. 변경: 없음(검증만). 로드맵 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(세 묶음으로 나눠 동시에, 작업자 수 제한). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "shadow-dom|Shadow DOM|custom-elements|사용자 정의 요소|event-propagation|이벤트 전파|get-computed-style|getComputedStyle|홈 학습 순서 보기"`를 차례로.
- 브라우저: 새 폴더는 dev 서버를 다시 시작해야 보인다. 메인이 앱의 dev 서버를 다시 켜서 `/concepts/shadow-dom`을 데스크톱과 375px·다크 모드로 열어 표 세 개가 표 안에서만 스크롤되고 코드가 중간에서 끊기지 않는지, 퀴즈 6개의 정답 판정, 이전/다음 링크를 확인한다.
- 회귀: `/concepts/custom-elements`의 다음 링크와 새 링크, `/concepts/timers`의 이전 링크, `/concepts/event-propagation-delegation`의 새 링크, 홈의 `?q=Shadow` 검색에 새 페이지가 나온다.

## 부록
### 예제 원문과 출력

#### 예제 1: 서로 다른 트리의 p 규칙 (`style.html`)

출력: `밖 rgb(255, 0, 0) rgba(0, 0, 0, 0) / 안 rgb(0, 0, 0) rgb(255, 255, 0)`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
p { color: red; }
</style>
</head>
<body>
<p id="outside">밖</p>
<div id="host"></div>
<script>
const host = document.getElementById('host');
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = '<style>p { background-color: yellow; }</style><p>안</p>';
const show = (p) => {
  const { color, backgroundColor } = getComputedStyle(p);
  console.log(p.textContent, color, backgroundColor);
};
show(document.getElementById('outside'));
show(root.querySelector('p'));
</script>
</body>
</html>
```

#### 예제 2: 호스트에 준 색과 테두리 (`inherit.html`)

출력: `rgb(0, 128, 0) 0px`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
#host { color: green; border: 1px solid; }
</style>
</head>
<body>
<div id="host"></div>
<script>
const host = document.getElementById('host');
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = '<p>안</p>';
const { color, borderTopWidth } = getComputedStyle(root.querySelector('p'));
console.log(color, borderTopWidth);
</script>
</body>
</html>
```

#### 예제 3: 바깥에서 안쪽 요소 찾기 (`find.html`)

출력: `0 0 / false true / true`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<div id="host"></div>
<script>
const host = document.getElementById('host');
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = '<p>안</p>';
const inner = root.querySelector('p');
console.log(document.querySelectorAll('p').length, host.children.length);
console.log(host.contains(inner), inner.isConnected);
console.log(host.shadowRoot.querySelector('p') === inner);
</script>
</body>
</html>
```

#### 예제 4: slot에 들어간 자식 (`slot.html`)

출력: `안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(255, 0, 0) rgba(0, 0, 0, 0) / true true false`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<style>
b { color: red; }
</style>
</head>
<body>
<div id="host"><b>이름</b><i>메모</i></div>
<script>
const host = document.getElementById('host');
const root = host.attachShadow({ mode: 'open' });
const [title, memo] = host.children;
title.slot = 'title';
root.innerHTML = '<style>b { color: blue; background-color: yellow; }</style><b>안</b><slot name="title"></slot>';
const show = (b) => {
  const { color, backgroundColor } = getComputedStyle(b);
  console.log(b.textContent, color, backgroundColor);
};
show(root.querySelector('b'));
show(title);
console.log(title.parentNode === host, title.offsetWidth > 0, memo.offsetWidth > 0);
</script>
</body>
</html>
```

#### 예제 5: 안쪽 버튼을 누르면 (`target.html`)

출력: `안 save save / 호스트 host save / 문서 host save`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<div id="host"></div>
<script>
const host = document.getElementById('host');
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = '<button id="save">저장</button>';
const show = (where) => (e) => {
  console.log(where, e.target.id, e.composedPath()[0].id);
};
root.addEventListener('click', show('안'));
host.addEventListener('click', show('호스트'));
document.addEventListener('click', show('문서'));
root.querySelector('button').click();
</script>
</body>
</html>
```

#### 예제 6: 직접 만든 이벤트 세 가지 (`composed.html`)

출력: `b 문서 캡처 / b 호스트 / b 문서 / c 문서 캡처 / c 호스트 / 끝`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<div id="host"></div>
<script>
const host = document.getElementById('host');
const root = host.attachShadow({ mode: 'open' });
root.innerHTML = '<button>고르기</button>';
const button = root.querySelector('button');
for (const type of ['a', 'b', 'c']) {
  host.addEventListener(type, () => console.log(type, '호스트'));
  document.addEventListener(type, () => console.log(type, '문서'));
  document.addEventListener(type, () => console.log(type, '문서 캡처'), true);
}
button.dispatchEvent(new CustomEvent('a', { bubbles: true }));
button.dispatchEvent(new CustomEvent('b', { bubbles: true, composed: true }));
button.dispatchEvent(new CustomEvent('c', { composed: true }));
console.log('끝');
</script>
</body>
</html>
```

### 오답 모델의 치환과 출력

예제 소스에 아래 치환을 차례로 적용한 것을 실행한다(찾을 글자가 정확히 한 번 있어야 한다). 치환은 `["찾을 글자","바꿀 글자"]`다. 두 Chromium 버전에서 확인했다.

예제 1

- 1A 문서의 스타일이 shadow 안에도 적용된다: `밖 rgb(255, 0, 0) rgba(0, 0, 0, 0) / 안 rgb(255, 0, 0) rgb(255, 255, 0)`

```js
["const show = (p) => {","root.prepend(document.querySelector('style').cloneNode(true));\nconst show = (p) => {"]
```

- 1B shadow 안의 스타일이 밖에도 적용된다: `밖 rgb(255, 0, 0) rgb(255, 255, 0) / 안 rgb(0, 0, 0) rgb(255, 255, 0)`

```js
["const show = (p) => {","document.head.append(root.querySelector('style').cloneNode(true));\nconst show = (p) => {"]
```

- 1C shadow 안은 문서의 일부라 스타일이 서로 섞인다: `밖 rgb(255, 0, 0) rgb(255, 255, 0) / 안 rgb(255, 0, 0) rgb(255, 255, 0)`

```js
["<script>\n","<script>\nElement.prototype.attachShadow = function () { const box = document.createElement('div'); this.append(box); Object.defineProperty(this, 'shadowRoot', { value: box }); return box; };\n"]
```

- 1D shadow 안에는 style 요소도 적용되지 않는다: `밖 rgb(255, 0, 0) rgba(0, 0, 0, 0) / 안 rgb(0, 0, 0) rgba(0, 0, 0, 0)`

```js
["const show = (p) => {","root.querySelector('style').remove();\nconst show = (p) => {"]
```

예제 2

- 2A 바깥 스타일은 아무것도 전해지지 않는다: `rgb(0, 0, 0) 0px`

```js
["root.innerHTML = '<p>안</p>';","root.innerHTML = '<style>p { all: initial; }</style><p>안</p>';"]
```

- 2B 호스트에 준 스타일이 모두 전해진다: `rgb(0, 128, 0) 1px`

```js
["root.innerHTML = '<p>안</p>';","root.innerHTML = '<style>p { all: inherit; }</style><p>안</p>';"]
```

예제 3

- 3A shadow 안의 요소는 호스트의 자식이다: `1 1 / true true / true`

```js
["<script>\n","<script>\nElement.prototype.attachShadow = function () { Object.defineProperty(this, 'shadowRoot', { value: this }); return this; };\n"]
```

- 3B shadow 안의 요소는 문서에 연결되지 않는다: `0 0 / false false / true`

```js
["const inner = root.querySelector('p');","const inner = root.querySelector('p');\nObject.defineProperty(inner, 'isConnected', { value: root.parentNode !== null });"]
```

- 3C 문서에서 찾을 수 없지만 호스트는 안쪽 요소를 포함한다: `0 0 / true true / true`

```js
["const inner = root.querySelector('p');","const inner = root.querySelector('p');\nhost.contains = (node) => { for (let n = node; n; n = n.parentNode ?? n.host) if (n === host) return true; return false; };"]
```

예제 4

- 4A slot에 들어간 요소는 shadow 안으로 옮겨진다: `안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(0, 0, 255) rgb(255, 255, 0) / false true false`

```js
["show(root.querySelector('b'));","const first = root.querySelector('b');\nroot.querySelector('slot').replaceWith(title);\nshow(first);"]
```

- 4B shadow 안의 b 규칙이 slot에 들어간 요소에도 걸려 문서의 규칙을 이긴다: `안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(0, 0, 255) rgb(255, 255, 0) / true true false`

```js
["b { color: blue; background-color: yellow; }","b, ::slotted(b) { color: blue !important; background-color: yellow !important; }"]
```

- 4C slot이 없어도 호스트의 자식은 모두 보인다: `안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(255, 0, 0) rgba(0, 0, 0, 0) / true true true`

```js
["<slot name=\"title\"></slot>","<slot name=\"title\"></slot><slot></slot>"]
```

- 4D shadow 안의 b 규칙도 slot에 들어간 요소에 걸리지만 겹치는 속성만 문서의 규칙에 진다: `안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(255, 0, 0) rgb(255, 255, 0) / true true false`

```js
["b { color: blue; background-color: yellow; }","b, ::slotted(b) { color: blue; background-color: yellow; }"]
```

예제 5

- 5A target은 어디서나 실제로 누른 요소다: `안 save save / 호스트 save save / 문서 save save`

```js
["e.target.id,","e.composedPath()[0].id,"]
```

- 5B 클릭은 shadow 밖으로 나오지 않는다: `안 save save`

```js
["root.querySelector('button').click();","root.addEventListener('click', (e) => e.stopPropagation());\nroot.querySelector('button').click();"]
```

- 5C 안에서도 target은 호스트다: `안 host save / 호스트 host save / 문서 host save`

```js
["e.target.id,","(e.target.getRootNode().host ?? e.target).id,"]
```

예제 6

- 6A bubbles면 밖으로 나온다: `a 문서 캡처 / a 호스트 / a 문서 / b 문서 캡처 / b 호스트 / b 문서 / 끝`

```js
["<script>\n","<script>\nconst { dispatchEvent } = EventTarget.prototype;\nEventTarget.prototype.dispatchEvent = function (e) { return dispatchEvent.call(this, new CustomEvent(e.type, { bubbles: e.bubbles, composed: e.bubbles })); };\n"]
```

- 6B composed면 문서까지 올라간다: `b 문서 캡처 / b 호스트 / b 문서 / c 문서 캡처 / c 호스트 / c 문서 / 끝`

```js
["<script>\n","<script>\nconst { dispatchEvent } = EventTarget.prototype;\nEventTarget.prototype.dispatchEvent = function (e) { return dispatchEvent.call(this, new CustomEvent(e.type, { bubbles: e.bubbles || e.composed, composed: e.composed })); };\n"]
```

- 6C bubbles가 없으면 밖의 리스너는 하나도 불리지 않는다: `b 문서 캡처 / b 호스트 / b 문서 / 끝`

```js
["<script>\n","<script>\nconst { dispatchEvent } = EventTarget.prototype;\nEventTarget.prototype.dispatchEvent = function (e) { return dispatchEvent.call(this, new CustomEvent(e.type, { bubbles: e.bubbles, composed: e.composed && e.bubbles })); };\n"]
```

- 6D composed여도 bubbles가 없으면 경로가 호스트에서 끝난다: `b 문서 캡처 / b 호스트 / b 문서 / c 호스트 / 끝`

```js
["() => console.log(type, '문서 캡처')","(e) => { if (e.bubbles) console.log(type, '문서 캡처'); }"]
```

### 스타일 표(`styleRows`)

문서의 `<style>`에 규칙 하나만 있고 `<div id="host">`의 shadow 안에 `<p id="inner">안</p>`이 있을 때 안쪽 `p`의 값. `문서의 규칙 | color | border-top-width`

```text
p { color: red; } | rgb(0, 0, 0) | 0px
p { color: red !important; } | rgb(0, 0, 0) | 0px
#host p { color: red; } | rgb(0, 0, 0) | 0px
#host { color: red; } | rgb(255, 0, 0) | 0px
body { color: red; } | rgb(255, 0, 0) | 0px
* { color: red; } | rgb(255, 0, 0) | 0px
#host { border: 1px solid; } | rgb(0, 0, 0) | 0px
* { border: 1px solid; } | rgb(0, 0, 0) | 0px
```

### 찾기 표(`findRows`)

같은 문서에서 아래 코드로 만든 뒤 식을 계산한 값. `식 | 값`

```js
const host=document.getElementById('host');const root=host.attachShadow({mode:'open'});root.innerHTML='<p id="inner">안</p>';const inner=root.querySelector('p');
```

```text
document.querySelector('p') | null
document.getElementById('inner') | null
host.querySelector('p') | null
host.children.length | 0
host.contains(inner) | false
inner.closest('#host') | null
root.querySelector('p') === inner | true
root.getElementById('inner') === inner | true
root.host === host | true
root.parentNode | null
inner.getRootNode() === root | true
inner.getRootNode({ composed: true }) === document | true
inner.isConnected | true
host.shadowRoot === root | true
```

### 확인용 코드

도우미 `HELP`를 앞에 두고 `console.log(String((()=>{코드})()))`로 감싸, `body`가 빈 문서에서 예제 실행기로 돌린다.

```js
const mk=(id)=>{const d=document.createElement('div');if(id)d.id=id;document.body.append(d);return d};const css=(t)=>{const s=document.createElement('style');s.textContent=t;document.head.append(s)};
```

```text
closed: const h=mk();const r=h.attachShadow({mode:'closed'});r.innerHTML='<p>안</p>';return h.shadowRoot+' '+r.querySelector('p').textContent
→ null 안
closedPath: const h=mk();const r=h.attachShadow({mode:'closed'});r.innerHTML='<button>b</button>';let o;h.addEventListener('click',(e)=>{o=e.composedPath()[0]===h});r.querySelector('button').click();return o
→ true
twice: const h=mk();h.attachShadow({mode:'open'});try{h.attachShadow({mode:'open'});return '됨'}catch(e){return e.name}
→ NotSupportedError
names: return ['div','p','span','section','input','img','a','button','ul','li','x-none'].map((n)=>{try{document.createElement(n).attachShadow({mode:'open'});return n+' 됨'}catch(e){return n+' '+e.name}}).join(', ')
→ div 됨, p 됨, span 됨, section 됨, input NotSupportedError, img NotSupportedError, a NotSupportedError, button NotSupportedError, ul NotSupportedError, li NotSupportedError, x-none 됨
hostRule: const h=mk('h');const r=h.attachShadow({mode:'open'});const o=[];for(const [a,b] of [['',''],['!important','!important'],['!important',''],['','!important']]){document.head.querySelector('style')?.remove();css('#h{color:red'+a+'}');r.innerHTML='<style>:host{color:blue'+b+'}</style>';o.push(getComputedStyle(h).color)}return o.join(' / ')
→ rgb(255, 0, 0) / rgb(0, 0, 255) / rgb(255, 0, 0) / rgb(0, 0, 255)
inheritStop: css('#h{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>i{color:blue}</style><p>1</p><button>2</button><a href=x>3</a><i>4</i>';return [...r.querySelectorAll('p,button,a,i')].map((e)=>getComputedStyle(e).color).join(' / ')
→ rgb(255, 0, 0) / rgb(0, 0, 0) / rgb(0, 0, 238) / rgb(0, 0, 255)
registered: css('@property --c{syntax:"*";inherits:false}#h{--c:red;--d:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<p>안</p>';const s=getComputedStyle(r.querySelector('p'));return '['+s.getPropertyValue('--c')+'] ['+s.getPropertyValue('--d')+']'
→ [] [red]
unassigned: const h=mk();h.innerHTML='<b>글</b>';h.attachShadow({mode:'open'});return '['+getComputedStyle(h.firstChild).color+']'
→ []
twoSlots: const h=mk();h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot><slot></slot>';return [...r.querySelectorAll('slot')].map((s)=>s.assignedNodes().length).join()
→ 1,0
blankText: const h=mk();h.innerHTML='\n';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot><i>기본</i></slot>';return r.querySelector('i').offsetWidth>0
→ false
detached: const h=document.createElement('div');const r=h.attachShadow({mode:'open'});r.innerHTML='<p>안</p>';const p=r.querySelector('p');const a=p.isConnected;document.body.append(h);return a+' '+p.isConnected
→ false true
disabled: customElements.define('x-no',class extends HTMLElement{static disabledFeatures=['shadow']});try{document.createElement('x-no').attachShadow({mode:'open'});return '됨'}catch(e){return e.name}
→ NotSupportedError
captureTarget: const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<button id=s>b</button>';const o=[];document.addEventListener('click',(e)=>o.push('문서 캡처 '+e.target.id),true);r.addEventListener('click',(e)=>o.push('안 '+e.target.id));r.querySelector('button').click();return o.join(' / ')
→ 문서 캡처 h / 안 s
slottedEvent: const h=mk('h');h.innerHTML='<b id=light>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot>';const o=[];r.addEventListener('a',(e)=>o.push('안 '+e.target.id));h.addEventListener('a',(e)=>o.push('호스트 '+e.target.id));document.addEventListener('a',(e)=>o.push('문서 '+e.target.id));h.firstChild.dispatchEvent(new CustomEvent('a',{bubbles:true}));return o.join(' / ')
→ 안 light / 호스트 light / 문서 light
hostLow: css('div{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>:host(#h){color:blue}</style>';return getComputedStyle(h).color
→ rgb(255, 0, 0)
hostAlone: const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<style>:host{color:blue}</style><p>안</p>';return getComputedStyle(h).color+' '+getComputedStyle(r.querySelector('p')).color
→ rgb(0, 0, 255) rgb(0, 0, 255)
slotted: const h=mk();h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<style>::slotted(b){color:blue}</style><slot></slot>';const a=getComputedStyle(h.firstChild).color;css('b{color:red}');return a+' / '+getComputedStyle(h.firstChild).color
→ rgb(0, 0, 255) / rgb(255, 0, 0)
slotInherit: const h=mk();h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<style>div{color:blue}</style><div><slot></slot></div>';return getComputedStyle(h.firstChild).color
→ rgb(0, 0, 255)
fallback: const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<slot><i>기본</i></slot>';const i=r.querySelector('i');const a=i.offsetWidth>0;h.innerHTML='<b>글</b>';return a+' '+(i.offsetWidth>0)
→ true false
custom: css('#h{--c:rgb(1, 2, 3)}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>p{color:var(--c)}</style><p>안</p>';return getComputedStyle(r.querySelector('p')).color
→ rgb(1, 2, 3)
delegate: const h=mk();h.id='h';const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';let o;document.addEventListener('click',(e)=>{o=String(e.target.closest('button'))+' '+(e.composedPath()[0].tagName)});r.querySelector('button').click();return o
→ null BUTTON
cleared: const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';const b=r.querySelector('button');const x=new Event('x',{bubbles:true});const y=new Event('y',{bubbles:true,composed:true});b.dispatchEvent(x);b.dispatchEvent(y);return x.target+' '+(y.target===h)
→ null true
phase: const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';const o=[];h.addEventListener('c',(e)=>o.push(e.eventPhase));r.addEventListener('c',(e)=>o.push('안'));r.querySelector('button').dispatchEvent(new Event('c',{composed:true}));return o.join()
→ 2
composedOf: const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<input type=checkbox>';const i=r.querySelector('input');const o=[];for(const t of ['click','input','change'])r.addEventListener(t,(e)=>o.push(t+' '+e.composed));i.click();return o.join(', ')
→ click true, input true, change false
ctor: customElements.define('x-card',class extends HTMLElement{constructor(){super();this.attachShadow({mode:'open'}).innerHTML='<p>카드</p>'}});const c=document.createElement('x-card');return (c instanceof customElements.get('x-card'))+' '+c.shadowRoot.textContent+' '+c.childNodes.length
→ true 카드 0
template: const t=document.createElement('template');t.innerHTML='<p>복제</p>';const h=mk();h.attachShadow({mode:'open'}).append(t.content.cloneNode(true));return h.shadowRoot.innerHTML
→ <p>복제</p>
related: const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<input id=a><input id=b>';const o=[];r.addEventListener('focusin',(e)=>o.push('안 '+e.target.id+' '+e.composed));h.addEventListener('focusin',(e)=>o.push('호스트 '+e.target.id));const [a,b]=r.querySelectorAll('input');a.focus();b.focus();return o.join(' / ')
→ 안 a true / 호스트 h / 안 b true
namedBlank: const h=mk();h.innerHTML='\n';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot name=t><i>기본</i></slot>';return r.querySelector('i').offsetWidth>0
→ true
inheritKeyword: css('#h{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>button{color:inherit}</style><button>2</button>';return getComputedStyle(r.querySelector('button')).color
→ rgb(255, 0, 0)
lastItem: const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<button>b</button>';let o;h.addEventListener('click',(e)=>{o=e.composedPath().at(-1)===window});r.querySelector('button').click();return o
→ true
relatedHost: const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<b>글</b>';const o=[];r.addEventListener('mouseover',()=>o.push('안'));h.addEventListener('mouseover',()=>o.push('호스트'));for(const relatedTarget of [h,document.body])r.querySelector('b').dispatchEvent(new MouseEvent('mouseover',{bubbles:true,composed:true,relatedTarget}));return o.join(' / ')
→ 안 / 안 / 호스트
nested: css('#h{color:red}');const h=mk('h');const r=h.attachShadow({mode:'open'});r.innerHTML='<style>div{color:blue}</style><div><p>안</p></div>';return getComputedStyle(r.querySelector('p')).color
→ rgb(0, 0, 255)
slottedQuiet: const h=mk('h');h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot>';const o=[];document.addEventListener('a',()=>o.push('문서 캡처'),true);for(const t of [h,document])t.addEventListener('a',()=>o.push(t===h?'호스트':'문서'));h.firstChild.dispatchEvent(new CustomEvent('a'));return o.join(' / ')
→ 문서 캡처
slotPath: const h=mk('h');h.innerHTML='<b>글</b>';const r=h.attachShadow({mode:'open'});r.innerHTML='<slot></slot>';let o;h.addEventListener('a',(e)=>{o=e.composedPath().map((x)=>x===r?'shadow root':x===window?'window':x.nodeName).join(' → ')});h.firstChild.dispatchEvent(new CustomEvent('a',{bubbles:true}));return o
→ B → SLOT → shadow root → DIV → BODY → HTML → #document → window
sameId: const a=mk('x');const h=mk();const r=h.attachShadow({mode:'open'});r.innerHTML='<p id=x></p>';return (document.getElementById('x')===a)+' '+r.getElementById('x').tagName
→ true P
light: const h=mk();h.innerHTML='<b>글</b>';const w=h.firstChild.offsetWidth>0;h.attachShadow({mode:'open'});return w+' '+(h.firstChild.offsetWidth>0)+' '+h.innerHTML
→ true false <b>글</b>
```

### 퀴즈와 흔한 오해

퀴즈 선택지는 아래 순서대로 두고, 값은 모델 출력과 정답 출력 그대로 쓴다.

- 예제 1: 1A, 1B, 정답, 1C (1D는 퀴즈에 넣지 않고 "결과와 이유"에서 배제한다)
- 예제 2: 2A, 정답, 2B
- 예제 3: 3A, 3B, 3C, 정답
- 예제 4: 정답, 4A, 4B, 4D (4C는 퀴즈에 넣지 않고 "결과와 이유"에서 배제한다)
- 예제 5: 5A, 5B, 정답, 5C
- 예제 6: 6A, 정답, 6B, 6D (6C는 퀴즈에 넣지 않고 "결과와 이유"에서 배제한다)

흔한 오해(제목 — 요지)

- "바깥 스타일은 shadow 안에 아무 영향도 주지 않는다" — 문서의 `p` 규칙은 걸리지 않지만, 안쪽 요소에 그 속성을 정하는 규칙이 없으면 호스트의 상속되는 값이 전해진다(예제 2, 스타일 표).
- "slot에 들어간 요소는 shadow 안의 요소가 된다" — 여전히 호스트의 자식이고 문서의 규칙이 걸린다(예제 4).
- "bubbles를 켜면 이벤트가 문서까지 올라간다" — shadow 안의 요소에서 보낸 이벤트는 `composed`도 켜야 밖으로 나온다(예제 6).
- "closed로 만들면 아무도 안을 볼 수 없다" — `host.shadowRoot`가 `null`이 되고 바깥 리스너의 `composedPath()`에서 안쪽이 빠지지만, `attachShadow`가 돌려준 값을 가진 코드는 안을 읽고 바꿀 수 있다(확인용 `closed`).

## 변경 이력
- 2026-12-29 (정확성 리뷰, 승인 조건 변화 없음):
  - `composed`가 켜져 있어도 `relatedTarget`이 같은 shadow tree 안에 있으면 경로가 shadow root에서 끝난다(DOM 표준 dispatch의 "Otherwise, if parent is relatedTarget, then set parent to null"). 본문에 예외로 적고 확인용 `related`를 더했다 — 단계 2·4
  - 펼친 트리의 정의(호스트는 그대로 있고 자식이 바뀐다), `@property`의 등록 조건, 줄바꿈이 배정되는 slot의 조건(`namedBlank`), `composedPath()`의 항목(`lastItem`), `inherit`을 준 규칙(`inheritKeyword`), 확인용 코드의 `#h`와 `:host(#h)` 풀이 — 단계 2·4. 확인용 코드는 28개에서 32개가 됐다
- 2026-12-29 (엣지 케이스 리뷰, 승인 조건 변화 없음): `closed`가 `shadowRoot`만 막는다는 "뿐"을 뺐다(`composedPath()`에서도 안쪽이 빠진다). `relatedTarget`이 호스트 자신인 경우(`relatedHost`), slot에 들어간 요소의 이벤트에서 `bubbles`의 역할(`slottedQuiet`), 상속이 가까운 부모부터인 것(`nested`)을 더했다. 확인용 코드는 35개다 — 단계 2·4
- 2026-12-29 (외부 검토 6건, 승인 조건 변화 없음). 모두 원문과 두 Chromium 버전에서 확인:
  - 안쪽만 `!important`인 경우를 `hostRule`에 더하고, 비교 순서를 `!important` → 어느 트리 → 명시도로 묶어 적었다(작성자가 적은 선언끼리) — 단계 2·4
  - `target`은 리스너가 아니라 리스너가 달린 노드마다 정해진다 — 단계 2
  - 배정된 요소에서 보낸 이벤트의 경로가 slot과 shadow root를 거치는 것(`slotPath`)과 인용한 문장의 조건을 이어 적었다 — 단계 2·4
  - 붙일 수 있는 요소의 규칙(18개와 사용자 정의 요소 이름)을 적고, 다시 붙이기의 선언적 shadow root 예외를 밝혔다. 2절의 "앞의 둘만 예로"는 이 문장으로 바뀐다 — 단계 2·4
  - `simplifications`의 "호스트(브라우저)"를 "브라우저(ECMAScript 명세가 말하는 호스트 환경)"로, 예제 4의 변수 `name`을 `title`로 바꿨다(`var`로 바꾸면 `window.name`과 겹친다) — 단계 1·2·4
- 2026-12-29 (외부 재검토 2건, 승인 조건 변화 없음):
  - `simplifications`의 slot 이벤트 항목을 본문 범위(경로와 불리는 리스너)에 맞췄다 — 단계 1
  - 붙일 수 있는 이름은 등록 여부와 무관함을 밝히고, `names`의 `x-card`를 등록하지 않은 `x-none`으로 바꿨다(다음 문단이 `x-card`를 등록해 쓴다). `font-face`처럼 예약된 이름은 안 되므로 "사용자 정의 요소로 쓸 수 있는 이름"으로 적었다 — 단계 2·4

## 구현 진행

- baseline (2026-12-29, `bf9390a`): lint·format·typecheck 오류 0(새로 실행) / 단위 테스트 10,741개·test:build 1,009개·e2e 30개는 같은 코드인 직전 커밋 작업에서 통과(커밋 뒤 바뀐 코드 없음)
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외). `.claude/plans/concept-roadmap-extras-16.md`는 이번 커밋에 함께 넣는다
- [x] 1. 예제·메타·표 데이터 — 예제 6개 파일이 부록과 바이트까지 같음, 예제 실행 통과
- [x] 2. 본문 — 메인이 대조 뒤 2곳 수정(`:host` 비교 문장, 배정된 요소가 상속받는 곳)
- [x] 3. 일곱 페이지 연결 — 계획 문구 그대로, `reviewedAt` 변경 없음
- [x] 4. 개념 테스트 — 39개(약 4초). 확인용 코드 35개·모델 20개·표 두 개를 실행 결과와 묶고, 하위 에이전트가 사본 변형 10건이 모두 실패함을 확인
- [x] 5. 순위·등록 — 순위 108곳을 order 정렬로 다시 계산해 대조, 불일치 0. 이전/다음 링크는 6단계 e2e로 확인
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,799개(3327+5036+2436), test:build 1,016개, e2e navigation 16 + 관련 32 통과. 데스크톱과 375px 다크에서 퀴즈 6개 판정·표 스크롤·이전/다음 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성 Opus, 엣지 케이스 Sonnet → 메인이 재현): High 2 (수정, 단계 2·4) · 문장 9건과 테스트 구멍, 표 머리 칸 줄바꿈 (수정, 단계 2·4) · Low 1 (보고) → 메인이 고친 문단 재리뷰 통과
  - High(독자가 잘못 배울 수 있는 설명): `composed`가 켜져 있으면 언제나 밖으로 나온다고 읽힘(`relatedTarget` 예외) / `closed`가 `shadowRoot`만 막는다는 "뿐"이 같은 페이지의 `composedPath()` 설명과 어긋남
  - Low: `concept.test.ts`가 묶지 않은 설명 문장이 남음(`getRootNode`·`isConnected` 풀이, `createElement` 검사의 이유, `:host(#h)` 풀이 등)
- 하위 에이전트가 저장소 루트에 남긴 임시 파일 `ranks.txt`는 출처를 확인하고 지웠다
- 리뷰 뒤 더한 확인용 코드 7개도 시스템 WebKit에서 같은 결과(다른 것은 처음의 둘뿐)
- 외부 검토(2026-12-29): 6건 모두 확인하고 수정. 재검증: lint·format·typecheck 0, 단위 테스트 10,799개, test:build 1,016개, e2e navigation 16 + 관련 32 통과. 바뀐 예제 4와 확인용 코드는 WebKit에서도 같음
- 외부 재검토(2026-12-29): 2건 모두 확인하고 수정. 재검증: lint·format·typecheck 0, 단위 테스트 10,799개, test:build 1,016개, e2e navigation 16 + 관련 32 통과. WebKit 결과는 전과 같음
- 미검증: Firefox, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행)
- 승인 시점 상태: ` M` 20개(연결 일곱 페이지 12개, `ConceptPager.test.tsx`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +217 −134, 신규 `app/concepts/shadow-dom/` 11개 파일 1,736줄. `.claude/plans/concept-roadmap-extras-16.md`는 이번 커밋에 함께 넣고, `.gitignore`는 사용자 변경이라 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 일곱 페이지 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - `composed`가 켜져 있어도 `relatedTarget`이 같은 shadow tree 안이나 호스트이면 이벤트가 밖으로 나오지 않는 예외를 더했다.
  - slot에 들어간 요소에서 보낸 이벤트는 "바깥에 온다"는 한 문장에서, 지나가는 경로와 불리는 리스너, `composed`가 꺼져 있어도 이어지는 이유까지 넓혔다.
  - 붙일 수 있는 요소의 규칙을 모두 적고, `!important`가 있을 때의 비교 순서를 네 경우의 실행 결과와 함께 적었다.
  - 예제 4의 변수 이름을 `name`에서 `title`로 바꿨다. 확인용 코드는 28개에서 36개로 늘었다.
  - reviewedAt 2026-12-29 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 2건과 문장·테스트 지적, 사용자가 전달한 외부 검토 6건과 재검토 2건을 모두 확인하고 수정. 남긴 지적: Low 1건(설명 문장 일부를 테스트가 고정하지 않음).

### 후속 작업
- [ ] 로드맵 16의 2번 상대 주소 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 4에서 글자색과 함께 배경색을 읽음 — 글자색만 보면 "안쪽 규칙도 걸리지만 바깥 규칙에 진다"는 틀린 설명으로도 같은 출력이 나온다. 바깥 규칙과 겹치지 않는 배경색도 전해지지 않아야 그 설명이 배제된다.
- [Claude 판단] 예제 6을 이벤트 세 가지와 문서의 캡처 리스너로 짬 — `composed`만 켠 `c`에서 문서의 캡처 리스너가 불려야 "경로가 호스트에서 끝난다"는 틀린 설명이 배제된다.
- [무검토 승인] 예제를 사용자 정의 요소가 아니라 `div`에 붙임 — 사용자 정의 요소로 쓰면 등록과 생성자가 섞여 shadow tree의 규칙이 흐려진다.
- [무검토 승인] 범위를 스타일, 요소 찾기, 이벤트와 그에 필요한 slot으로 좁히고 시뮬레이터를 두지 않음 — 선언적 Shadow DOM, `::part`, 포커스, 폼은 다루지 않는다고 페이지에 밝혔다.
- [무검토 승인] WebKit과 다른 확인용 코드 두 개를 빼지 않고 페이지에 밝힘 — 예제 6개는 두 엔진이 같아 핵심 설명은 영향을 받지 않는다.
- `!important`의 비교 순서, `target`이 노드마다 정해지는 것, slot에 들어간 요소의 이벤트 경로, 붙일 수 있는 이름의 범위 — 사용자가 전달한 검토로 반영.

#### 배경지식
- shadow root는 호스트의 자식이 아니라 따로 있는 트리의 뿌리다. 보통 선택자는 자기 트리 안에서만 요소를 찾는다.
- 상속은 선택자와 별개다. 호스트가 가진 `color` 같은 상속되는 값은 shadow 안으로 전해지고, 안쪽 요소에 그 속성을 정하는 규칙(브라우저 기본 스타일 포함)이 있으면 그 값을 쓴다.
- slot에 배정된 요소는 그려지는 자리만 바뀐다. DOM에서 부모는 그대로 호스트이고 문서의 규칙을 받는다.
- `composed`는 경로가 shadow 밖까지 이어지는지를, `bubbles`는 버블 순회에서 조상의 리스너를 부르는지를 정한다.
- 리타기팅은 리스너가 달린 노드에서 볼 수 있는 요소로 `target`을 바꾸는 규칙이다.

#### 확인 질문
1. 예제 4에서 글자색만 읽지 않고 배경색도 읽은 이유는 무엇인가?
   <details><summary>답</summary>글자색은 바깥 규칙과 안쪽 규칙이 겹치므로 "안쪽 규칙도 걸리지만 진다"고 생각해도 빨간색이 된다. 바깥 규칙에 없는 배경색까지 투명해야 안쪽의 `b` 규칙이 slot에 들어간 `b`에 아예 걸리지 않음을 알 수 있다(content.mdx의 예제 4 "결과와 이유").</details>
2. 문서에 `* { color: red; border: 1px solid; }`를 적으면 shadow 안의 `p`는 어떻게 되고, 그 이유는 무엇인가?
   <details><summary>답</summary>글자는 빨간색이고 테두리 폭은 0이다. `*`는 안쪽 `p`를 고르지 않고 호스트에 걸리며, 상속되는 글자색만 안으로 전해진다(content.mdx의 "상속되는 값은 안으로 전해질 수 있다" 절과 규칙 표).</details>
3. 예제 6에서 `composed`만 켠 `c`는 왜 호스트의 리스너는 부르고 문서의 버블 리스너는 부르지 않는가?
   <details><summary>답</summary>경로는 문서까지 이어지지만 `bubbles`가 꺼져 있어 조상의 버블 리스너는 불리지 않는다. 호스트는 리타기팅한 `target`이 호스트 자신이라 타깃 단계(`eventPhase`가 2)로 불린다(content.mdx의 `composed` 절).</details>
4. slot에 들어간 요소에서 보낸 이벤트는 shadow root를 지나는데도 왜 `composed` 없이 문서까지 오는가?
   <details><summary>답</summary>shadow root에서 경로가 끝나려면 그 shadow root가 이벤트를 보낸 요소가 속한 트리의 뿌리여야 한다. slot에 들어간 요소는 문서의 트리에 있으므로 이 조건에 맞지 않는다(content.mdx의 `composed` 절, 확인용 코드 slotPath와 slottedEvent).</details>
5. `:host`에 `!important`를 붙이면 호스트에 걸린 문서의 규칙을 언제나 이기는가?
   <details><summary>답</summary>문서의 규칙에 `!important`가 없거나 양쪽 모두 `!important`면 안쪽이 이긴다. `!important`가 양쪽 모두 없거나 바깥에만 있으면 바깥이 이긴다. 작성자가 적은 선언끼리의 이야기다(content.mdx의 상속 절, 확인용 코드 hostRule).</details>
