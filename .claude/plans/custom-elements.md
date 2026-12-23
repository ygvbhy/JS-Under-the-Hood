# 사용자 정의 요소(custom-elements) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-23
- 기준: `main` @ `dc7b9ff`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "사용자 정의 요소: HTMLElement를 상속한 클래스는 왜 등록하기 전에 new하면 TypeError일까"가 학습 순서 103번째(전체 126개)로 추가됩니다. 앞은 "기본 동작과 전파 막기", 뒤는 "타이머"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 클래스를 태그 이름에 등록하기 전에는 new가 TypeError로 끝나고, 등록한 뒤에는 됩니다. 오류는 부모 생성자를 부르는 자리에서 납니다. 부모 생성자가 등록 목록에서 이 클래스를 찾지 못하기 때문입니다.
  - 등록하면 문서에 이미 있던 요소도 그 클래스의 요소로 바뀝니다(업그레이드). 새 요소로 바꿔 끼우는 것이 아니라 같은 요소가 그대로 남습니다.
  - 문서에 넣지 않은 요소는 등록해도 바로 바뀌지 않고, 문서에 넣을 때 바뀝니다.
  - 등록한 뒤에 브라우저가 페이지를 불러오며 만드는 요소는, 생성자와 "문서에 연결됨" 콜백이 불릴 때 안쪽 글자가 아직 없습니다. 끝까지 읽힌 요소를 나중에 업그레이드할 때나 innerHTML로 넣을 때는 있습니다.
  - 어트리뷰트 콜백은 지켜보겠다고 적은 이름에만 불리고, 같은 값을 다시 넣어도 불립니다.
  - 문서 안에서 요소를 다른 자리로 옮기면 "떨어짐"과 "연결됨" 콜백이 다시 불립니다. 생성자는 다시 실행되지 않습니다.
  - 생성자에서 자식을 넣는 클래스는 new로는 되지만, createElement로 만들면 오류가 보고되고 이 클래스가 아닌 요소가 나옵니다. 페이지를 불러오며 만들 때도 같습니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "만드는 방법에 따라 생성자가 무엇을 볼 수 있나" 비교 표(10행), 흔한 오해 4개를 둡니다.
- "template 요소" 페이지의 "다루지 않습니다" 안내 두 곳이 새 페이지를 가리키게 바꾸고, 관련 개념 목록에 새 페이지를 넣습니다. template 안의 사용자 정의 요소는 새 페이지가 다룹니다.
- 103번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "template 요소" 페이지의 나머지 설명과 예제, 검토일. 다른 개념 페이지도 그대로입니다.
- 사이트 공통 화면과 공통 코드.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 제목에 "등록하기 전에"를 넣었습니다. 로드맵 가제는 등록해도 new할 수 없는 것처럼 읽힙니다.
- 주소는 `/concepts/custom-elements`입니다.
- 로드맵에 없던 내용을 넣습니다.
  - 요소를 옮길 때의 콜백과, 생성자에서 자식을 넣으면 안 되는 이유. 직접 만들 때 바로 만나는 문제입니다.
  - template 안의 사용자 정의 요소. 직전 페이지에서 미룬 내용입니다.
- 뺀 것
  - Shadow DOM, 폼과 연결되는 요소, 기존 태그를 확장하는 방식(is), 등록을 기다리는 Promise, 문서별 등록 목록.
  - 다른 문서로 옮길 때의 콜백과 새 이동 API(moveBefore).
  - 생성자가 직접 던진 오류로 업그레이드가 실패한 요소, 접근성.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 결과 표와 비교 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "생성자에는 자식이 없다"를 넓게 말하면 틀립니다. 만드는 방법마다 달라서 비교 표로 나눠 적습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 결과 표와 비교 표의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 표와 본문에 적은 값을 Chromium 실행과 묶어 확인하고, 틀린 설명으로는 같은 결과가 나오지 않는지도 확인합니다.
4. 연결·순위·등록 — "template 요소" 안내를 고치고, 학습 순서 번호와 화면 검사 목록을 맞춥니다.
5. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 모두 실행하고 화면을 확인합니다.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 원인 귀속, 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 14의 3번(`.claude/plans/concept-roadmap-extras-14.md` 개념 목록 3행)을 새 개념 페이지로 쓴다: 등록 전 `new`의 TypeError, 업그레이드, 생성자·connectedCallback·attributeChangedCallback의 시점, 파서가 만들 때 자식이 아직 없는 것.
- 유지할 동작: 공통 코드, 다른 개념의 본문·예제. `template-element`는 미룸 문장 2곳과 `related`만 바꾸고 `reviewedAt`은 그대로 둔다.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록): 기존 태그를 확장하는 방식(`extends` 옵션과 `is`), Shadow DOM, 폼 연결 요소와 `ElementInternals`, `adoptedCallback`, `connectedMoveCallback`과 `moveBefore`, `whenDefined`, `new CustomElementRegistry()`와 `customelementregistry` 어트리뷰트, 생성자가 던진 오류로 업그레이드가 실패한 요소, 접근성.

## 2. 사실과 추정
### 사실
표준 사본(2026-12-23 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/ce/spec/`(`custom-elements`, `dom`(HTML의 elements 절), `parsing`, `dynamic-markup-insertion`, `domstd`(DOM 표준)의 `.html`·`.txt`). 아래 줄 번호는 `.txt`.
- HTMLElement 생성자(`dom.txt:672·684·714~726·735~757`)
  - `If NewTarget is equal to the active function object, then throw a TypeError.` → `new HTMLElement()`.
  - `Let definition be the item in registry's custom element definition set with constructor equal to NewTarget. If there is no such item, then throw a TypeError.` → 등록하지 않은 클래스. 등록된 클래스를 상속한 미등록 클래스도 같다(실측). 클래스의 생성자 본문은 시작되고 `super()`에서 끝난다(실측: `start`만 출력).
  - construction stack이 비었으면 새 요소를 만들고 `Set element's local name to definition's local name.` 비어 있지 않으면(업그레이드) 스택의 마지막 요소에 `Perform ? element.[[SetPrototypeOf]](prototype).`를 하고 그 요소를 돌려준다. 그래서 `super()` 뒤의 `this`가 이미 있던 요소다.
- `define`(`custom-elements.txt:346~445`): 생성자가 아니면 TypeError, 이름이 규칙에 맞지 않으면 "SyntaxError" DOMException, 같은 이름이나 같은 클래스를 다시 등록하면 "NotSupportedError" DOMException. 콜백 다섯 이름(다루는 것은 셋)은 이때 한 번 읽고, `observedAttributes`는 `attributeChangedCallback`이 있을 때만 이때 한 번 읽는다(실측: 나중에 프로토타입의 메서드를 바꿔도 옛 콜백이 불림, getter는 1회, 콜백이 없으면 0회).
- 이름 규칙(`custom-elements.txt:208~222`): 소문자 a~z로 시작, 대문자 A~Z 없음, `-` 포함, 예약된 이름(`annotation-xml`, `font-face` 등) 제외(실측: 둘 다 SyntaxError).
- 등록 전의 요소(`dom.txt:653·654`, `domstd.txt:3432`): 이름이 규칙에 맞으면 `HTMLElement`, 맞지 않는 모르는 이름이면 `HTMLUnknownElement`(실측 `x-card`·`xcard`).
- 업그레이드 대상(`custom-elements.txt:447~452`): `define`은 문서의 shadow-including 후손만 모은다. 연결되지 않은 요소는 insert 때 `Otherwise, try to upgrade inclusiveDescendant.`(`domstd.txt:1494`)나 `customElements.upgrade()`로 업그레이드된다.
- 업그레이드 순서(`custom-elements.txt:544·546·562~`): 어트리뷰트마다 attributeChangedCallback 반응, 연결되어 있으면 connectedCallback 반응을 큐에 넣고 생성자를 실행한다. 반응은 생성자와 업그레이드가 끝난 뒤 실행된다(단, 생성자가 [CEReactions] API를 부르면 그 안에서 실행된다는 표준 주석이 있다. 본문에는 쓰지 않는다).
- 반응의 시점(`custom-elements.txt:739~753`): [CEReactions]가 붙은 API는 원래 단계를 마친 뒤, 값을 돌려주기 전에 큐를 실행한다. 비규범 설명 인용: `Effectively, they are delayed until "just before returning to user script".`(`:636`)
- 파서(`parsing.txt:2229·2246·2254·2334~2339`): 정의가 있고 프래그먼트 파서가 아니면 토큰의 요소를 만들 때 생성자를 바로 실행하고, 그 다음에 어트리뷰트를 붙이고, 그 다음에 삽입한다. 자식은 뒤의 토큰이다. 그래서 생성자에는 어트리뷰트도 자식도 없고, attributeChangedCallback은 연결되기 전에, connectedCallback은 어트리뷰트만 있을 때 불린다(실측 `e_parserAttr`). `document.write`도 같다(실측 `e_write`).
- 아직 닫히지 않은 요소의 업그레이드: 요소 안쪽의 script가 `define`을 부르면 그때까지 읽은 자식만 있다(실측 `d_open`: 1개, 파싱 뒤 2개). 업그레이드가 "자식 전부"를 보장하지 않는다.
- 작성 요구 조건(`custom-elements.txt:131~145`): `The element's attributes and children must not be inspected, as in the non-upgrade case none will be present, and relying on upgrades makes the element less usable.`와 `The element must not gain any attributes or children, …`. 예제와 비교 표가 생성자에서 읽는 것은 관찰용이다.
- 프래그먼트 파서(`innerHTML`, `parsing.txt:2229·5420`): willExecuteScript가 false라 생성자를 바로 실행하지 않고 업그레이드 반응을 큐에 넣는다. 큐는 `innerHTML` setter가 끝날 때 실행되므로 자식이 있다. 연결되지 않은 `div`에서도 업그레이드된다(실측).
- 복제(`domstd.txt` clone a single node): 요소를 synchronousCustomElements false로 만들어 업그레이드 반응을 큐에 넣는다. 그래서 복제가 끝난 뒤 생성자가 실행되고 어트리뷰트와 자식이 있다.
- template contents: contents의 문서는 custom element registry가 null이라 정의를 찾지 못한다(`parsing.txt:2858`의 설명, 문서의 registry는 `domstd.txt:2792`). `template.innerHTML`과 `createHTMLDocument()`로 만든 문서의 `innerHTML`도 업그레이드되지 않는다(실측 `d_tplInner`·`d_otherDoc`). `t.content.cloneNode(true)`의 복제본은 보통 `HTMLElement`이고 문서에 넣을 때 업그레이드된다. `document.importNode(t.content, true)`는 지금 문서의 registry를 넘기므로 바로 업그레이드된다(실측).
- `createElement`(`domstd.txt:3366~3410`): 생성자를 바로 실행하고, 결과에 어트리뷰트·자식·부모가 있으면 "NotSupportedError" DOMException을 던진다. 이 검사는 생성자를 바로 실행하는 두 경로(`createElement`, 페이지의 HTML 파서)에만 있다. 이 오류는 호출한 쪽에 던져지지 않고 `Report exception …`로 보고되며, 결과는 `HTMLUnknownElement`다. 파서가 만들 때도 같다(실측). `new`와 업그레이드(`innerHTML`·`insertAdjacentHTML`·복제 포함)에는 이 검사가 없다(실측 `c_ctor_inner`·`e_adjacentCtorChild`).
- 제거(`domstd.txt:1683`): 부모가 연결되어 있었으면 disconnectedCallback 반응. 연결된 자리에서 연결된 자리로 `append`하면 remove와 insert가 한 API 안에서 끝난 뒤 두 콜백이 차례로 실행되므로, 옮길 때의 disconnectedCallback에서 `this.isConnected`는 `true`다(실측). 같은 부모에 다시 `append`해도 두 콜백이 불린다(실측). 연결되지 않은 부모끼리 옮기면 콜백이 없고, 연결된 자리에서 연결되지 않은 부모로 옮기면 disconnectedCallback만 불리며 `isConnected`는 `false`다(실측 `d_moveDetached`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 탐침·예제·비교 표·확인용 코드의 결과가 두 버전에서 같다(오답 모델은 156만). 예제의 `<script>`마다 `"use strict";`를 붙여도 출력이 같다. 오답 모델 24개는 모두 실제와 다르고 같은 예제 안에서 겹치지 않는다.
- 기존 페이지: `app/concepts`에 사용자 정의 요소를 다루는 곳은 없다(`customElements`·`connectedCallback`·`HTMLUnknownElement`·`extends HTMLElement` 검색 0건). 미룸 문장은 `template-element/content.mdx:160`, `template-element/meta.ts:83`.
- 전제 개념: `new.target`과 `super()`는 `class-inheritance`(46행 절)·`reflect-construct`, 연결 여부와 `append`로 옮기기·`innerHTML`은 `dom-manipulation`, contents는 `template-element`, 스크립트 실행 시점의 DOM은 `script-async-defer`가 다룬다. 링크하고 다시 설명하지 않는다.
- 장 순서: `microtask-queue`(440), `uncaught-exceptions`(472), `dom-exception`(473)은 뒤 순서다. 예제 6의 전역 `error` 리스너와 `preventDefault()`, `e.name`은 결과를 보이는 도구로만 쓴다고 밝힌다. 마이크로태스크는 본문에서 쓰지 않는다(오답 모델의 치환 코드에만 있다).
- 순위: 현재 125개, order 395 앞은 102개 → 103번째/126(`timers`는 103→104). 이전 `prevent-default-stop-propagation`(390), 다음 `timers`(400).
- 홈 '객체' 검색: 새 title·summary·tags에 '객체'를 쓰지 않아 27개 그대로다. `navigation.spec.ts`의 순위 배열은 105→106, 106→107, 116→117, 121→122.
- 고정 테스트: `navigation.spec.ts`(카드 수 134·208행, 마지막 순위 142행, `/ 125` 99곳, 순위 배열 155행~, `prevent-default-stop-propagation`·`timers` 블록 1223~1261행), `responsive.spec.ts:2642`, `app/lib/concepts.test.ts:104·111·112`, `ConceptPager.test.tsx:18·28`, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `docs/content-guide.md`(9절 경로 목록 끝), `app/concepts/template-element/concept.test.ts:41~49`(`related` 6개를 `toEqual`로 고정).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/custom-elements/examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`(`template-element/route.tsx`와 같은 내용).
- 현재: 없음.
- 변경:
  - 예제는 부록 원문 그대로. runtime `browser`, id는 파일명, expectedOutput은 부록 출력.
  - `meta.ts`: slug `custom-elements`, title `사용자 정의 요소: HTMLElement를 상속한 클래스는 왜 등록하기 전에 new하면 TypeError일까`, category `browser`, order 395, reviewedAt `null`(마무리 때 그날 날짜).
    - summary: `HTMLElement를 상속한 클래스는 태그 이름에 등록해야 new할 수 있습니다. 이미 있던 요소가 같은 요소인 채로 업그레이드되는 과정, 생성자와 콜백이 불리는 시점, 파서가 만들 때 자식이 아직 없는 이유를 HTML 표준과 Chromium으로 확인합니다.`(160자 이하 확인)
    - tags: `사용자 정의 요소`, `커스텀 요소`, `custom elements`, `customElements`, `define`, `HTMLElement`, `업그레이드`, `connectedCallback`, `disconnectedCallback`, `attributeChangedCallback`, `observedAttributes`, `웹 컴포넌트`.
    - goals 4개(백틱 금지): 등록하기 전에 new가 TypeError인 이유 설명 / 등록할 때 이미 있던 요소와 연결되지 않은 요소가 어떻게 되는지 예측 / 만드는 방법에 따라 생성자와 connectedCallback에서 자식과 어트리뷰트를 볼 수 있는지 구분 / 요소를 옮기거나 어트리뷰트를 바꿀 때 어떤 콜백이 언제 불리는지 예측.
    - prerequisites: `class-inheritance`, `dom-manipulation`. related 7개(테스트에 고정, 본문에서 모두 링크): `class-inheritance`(도입), `reflect-construct`(동작 원리 1), `dom-manipulation`(3), `script-async-defer`(4), `template-element`(5), `uncaught-exceptions`(7의 오류 보고), `dom-exception`(2의 이름).
    - simplifications: Chromium 실측(156, 159)과 근거 표준(2026-12-23 사본), 다른 브라우저 미확인 / 제외 목록(1절) / 예제는 문서 하나와 그 문서의 등록 목록(`customElements`)만 쓴다 / 전역 `error` 리스너·`preventDefault()`·`e.name`은 결과를 보이는 도구이고 잡히지 않은 예외 개념과 DOMException 개념에서 다룬다 / 콜백이 불리는 시점은 본문에 적은 API와 HTML 파서에 한정하고, 사용자가 편집해 바뀐 경우처럼 다른 경로는 다루지 않는다 / `new.target`과 `super()`는 클래스 상속과 super 개념에서 / console과 DOM API는 호스트 API.
    - references: HTML 표준 `dom.html#html-element-constructors`, `custom-elements.html#dom-customelementregistry-define`, `#valid-custom-element-name`, `#concept-upgrade-an-element`, `#custom-element-reactions`, `#custom-element-conformance`, `parsing.html#create-an-element-for-the-token`, DOM 표준 `#concept-create-element`, `#concept-node-insert`, `#concept-node-remove`, `#clone-a-single-node`, `#dom-document-importnode`, MDN ko `Web/API/CustomElementRegistry`, `Web/API/Web_components/Using_custom_elements`(앵커·200 확인함. MDN ko의 `define`·`upgrade` 페이지는 404라 넣지 않는다).
  - `tables.ts`: `resultRows`(6행, 출력 줄을 ` / `로 이음), `creationRows`(부록 비교 표 10행: 방법, 자식 수, 어트리뷰트, isConnected. 3행 이름은 `페이지의 HTML 파서`).
- 이유: 직전 브라우저 개념과 같은 구성. 시뮬레이터는 단계가 짧아 두지 않는다. connectedCallback을 예제 3에 함께 두어 "생성자만 이르다"는 모델(3B)을 배제한다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t custom-elements` 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/custom-elements/content.mdx`.
- 변경:
  - 도입 2문단: `class Card extends HTMLElement {}`만 쓰고 `new Card()`를 하면 TypeError, `customElements.define('x-card', Card)` 뒤에는 된다(예제 1). 한 문장 답(HTMLElement 생성자가 `new.target`을 등록 목록에서 찾고, 없으면 TypeError를 던진다) → 전제 링크.
  - `## 동작 원리`
    1. `### HTMLElement 생성자는 등록 목록에서 클래스를 찾는다` — 인용 1개. 파생 클래스의 생성자 본문은 시작되고 `super()`에서 끝난다(확인용 `start`). 새 요소의 태그 이름은 정의에서 온다(예제 1의 `x-card`). `new HTMLElement()`와, 등록된 클래스를 상속했지만 등록하지 않은 클래스도 TypeError(확인용). 이 페이지의 클래스는 `HTMLElement`를 바로 상속하거나 그런 클래스를 상속한 것이고, `HTMLParagraphElement`를 상속한 클래스는 이름만으로 등록해도 `new`가 TypeError다(확인용 `c_misc`). `class-inheritance`·`reflect-construct` 링크.
    2. `### 이름과 클래스는 한 번씩만 등록한다` — 이름 규칙(소문자로 시작, 대문자 없음, `-` 포함, `font-face`처럼 예약된 이름 제외), 어기면 이름이 `SyntaxError`인 DOMException, 같은 이름·같은 클래스 재등록은 `NotSupportedError`(확인용). 콜백은 `define`이 한 번 읽고, `observedAttributes`는 `attributeChangedCallback`이 있으면 이때 한 번 읽는다(확인용).
    3. `### 등록하면 문서에 있던 요소가 업그레이드된다` — 등록 전 `x-card`는 `HTMLElement`, `xcard`는 `HTMLUnknownElement`(확인용). `define` 안에서 생성자가 실행된다. 업그레이드에서는 `super()`가 새 요소를 만들지 않고 이미 있던 요소의 프로토타입을 바꿔 돌려주므로 `this`가 그 요소다(예제 2의 `constructor true`, `memo`). 연결되지 않은 요소는 문서에 넣을 때 또는 `customElements.upgrade()`로(확인용).
    4. `### 생성자가 볼 수 있는 것은 만드는 방법마다 다르다` — 비교 표. "페이지의 HTML 파서"를 페이지를 불러오며 문서를 읽는 파서(`document.write` 포함)로 정의하고, `innerHTML`은 다르다고 같은 문단에 쓴다. 페이지의 HTML 파서: 요소를 만들고(생성자) → 어트리뷰트(attributeChangedCallback, 아직 `isConnected`가 `false`) → 삽입(connectedCallback) → 자식 순서라 connectedCallback에서도 자식이 없다(예제 3, 확인용 `e_parserAttr`). 지금 문서의 요소에 넣는 `innerHTML`과 지금 문서에 있는 요소의 복제는 자식까지 만든 뒤 생성자가 실행된다. 업그레이드는 그때까지 만들어진 자식이 있다. 끝 태그까지 읽은 요소면 전부, 요소 안쪽의 script가 등록하면 앞부분만이다(확인용 `d_open`). 생성자에서 읽는 것은 관찰용이고 표준은 생성자에서 어트리뷰트와 자식을 읽지 말라고 한다. 자식이 필요하면 등록하는 script를 그 요소 뒤에 둔다(확인용: 업그레이드가 되어 `connected 1`). `script-async-defer` 링크.
    5. `### template contents 안에서는 업그레이드되지 않는다` — contents의 문서에는 등록 목록이 없다. `t.innerHTML`로 채워도 같다(확인용 `d_tplInner`). `t.content.cloneNode(true)` 복제본은 문서에 넣을 때, `importNode`는 바로(확인용). `template-element` 링크.
    6. `### 콜백은 DOM API가 끝나기 직전에 실행된다` — 비규범 인용 1개임을 밝힌다. attributeChangedCallback은 `observedAttributes`의 이름에만, 같은 값에도, 처음부터 있던 어트리뷰트에는 업그레이드 때 `null`에서 바뀐 것으로, connectedCallback보다 먼저(예제 4). 문서에 연결된 자리에서 연결된 다른 자리로 옮기면 disconnectedCallback과 connectedCallback이 이어서 불리고, 둘 다 `append`가 끝나기 직전이라 이때 `isConnected`는 `true`(예제 5). 연결되지 않은 부모끼리면 콜백이 없고, 연결되지 않은 부모로 옮기면 disconnectedCallback만(확인용 `d_moveDetached`). 한 번만 할 일은 connectedCallback에서 이미 했는지 확인해야 한다.
    7. `### 생성자에서 자식과 어트리뷰트를 넣지 않는다` — `createElement`와 페이지의 HTML 파서는 생성자가 끝난 요소에 자식이나 어트리뷰트가 있으면 "NotSupportedError" DOMException을 보고하고 `HTMLUnknownElement`를 만든다. 호출한 쪽에는 던져지지 않는다. `new`와 업그레이드(`innerHTML`로 넣은 요소와 복제본도 이 경로)에는 이 검사가 없어 오류가 없다(예제 6, 확인용). 표준의 요구 조건은 connectedCallback으로 미루라고 한다.
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz. 선택지는 부록 모델 전부와 정답. 정답 위치를 섞는다.
  - `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(24개 모두) → `### 흔한 오해` Callout 4개: "HTMLElement는 new할 수 없으니 상속한 클래스도 new할 수 없다" / "등록하면 요소가 새 요소로 바뀐다" / "connectedCallback에서는 항상 자식을 읽을 수 있다" / "connectedCallback은 한 번만 불린다".
- 주의사항: "생성자에는 자식이 없다"·"연결되어야 업그레이드된다"를 조건 없이 쓰지 않는다(뒤 문장은 정의 전에 만든 요소에 한정. 정의 뒤에 지금 문서에서 만든 `div`의 `innerHTML`과 지금 문서에 있는 요소의 `cloneNode`는 연결되지 않아도 생성자가 실행되고, template contents와 다른 문서에서는 실행되지 않는다). "업그레이드하면 자식이 있다"도 끝 태그까지 읽은 요소에 한정한다. 맨 "HTML 파서"나 "HTML을 읽으며"는 `innerHTML`과 구분되지 않으므로 쓰지 않는다. 옮길 때의 콜백에는 연결 조건을 붙인다. TypeError(ECMAScript 오류)와 DOMException을 구분한다. "등록 목록"은 표준의 custom element registry를 풀어 쓴 말이라고 첫 사용에 정의한다. "콜백이 끝나기 직전에"는 [CEReactions]가 붙은 API에 한정하고 파서는 따로 쓴다. 표준 절 번호 금지. 인용은 문장 전체. 끼운 문장 뒤 지시어 재확인. MDX의 `{`·`<`와 firstProseLine의 밑줄·별표 주의. 표 칸에 `<`를 직접 쓰지 않고 `rows.map`으로 그린다. 독자용 본문에 "테스트"를 쓰지 않는다. '객체'는 본문에서는 써도 되지만 title·summary·tags에는 쓰지 않는다.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과.

### 3. 개념 테스트
- 대상: `app/concepts/custom-elements/concept.test.ts`(`template-element/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용).
- 변경: 메타 조건 / 퀴즈 정답 = expectedOutput, 선택지 = 모델 출력 / 오답 모델 24개가 부록 출력과 같고 실제와 다름 / strict 접두 동일 / 비교 표 10행을 Chromium에서 실행해 세 칸과 열 머리까지 대조 / 확인용 코드(부록)와, 그 결과를 적은 본문 문장이 함께 있는지 대조 / 표준 인용 문자열 / 본문이 가리키는 행 번호 / 금지 표현(`새 요소로 바뀝니다`, `생성자에는 자식이 없`, `HTML을 읽으며`; Callout과 PredictQuiz 제외) / 본문 링크 ⊂ related.
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다. 직전 개념에서 남긴 빈틈(결과 표의 예제 이름, 퀴즈 해설의 선택지 순서)도 처음부터 묶는다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 독립인 실행은 몇 개씩 묶는다. 잡히지 않은 오류가 나는 확인용 코드는 전역 `error` 리스너에서 취소한다(실행기가 `pageerror`를 실패로 친다).
- 완료 조건: `npx vitest run app/concepts/custom-elements` 통과. 표의 한 칸과 본문의 확인용 결과 하나를 일부러 바꾸면 실패하는지 확인하고 되돌린다.

### 4. 연결·순위·등록
- 대상: `app/concepts/template-element/content.mdx`·`meta.ts`·`concept.test.ts`, 2절 고정 테스트 목록, `docs/content-guide.md`.
- 변경:
  - `template-element/content.mdx:160`: "- `for` 어트리뷰트(content patching), contents 안의 사용자 정의 요소." → "- `for` 어트리뷰트(content patching). contents 안의 사용자 정의 요소는 [사용자 정의 요소](/concepts/custom-elements)에서 다룹니다."
  - `template-element/meta.ts:83`: 목록에서 "contents 안의 사용자 정의 요소, "를 빼고 문장 끝에 " contents 안의 사용자 정의 요소는 사용자 정의 요소 개념에서 다룹니다."를 더한다. `related` 끝에 `custom-elements` 추가. `template-element/concept.test.ts:41~49`의 배열에 같은 slug를 더하고 제목의 "6개"를 "7개"로 바꾼다.
  - 125→126, 103 이상 순위 +1, 새 pager 블록(103/126, 이전 `/concepts/prevent-default-stop-propagation`, 다음 `/concepts/timers`), 이웃 두 블록의 href, `CUSTOM_ELEMENTS_PATH`, a11y 케이스 `사용자 정의 요소`, responsive 가로 스크롤 케이스, build-output describe(표 region 2개, `<details` 6개), content-guide 경로 목록.
- 이유: 대상 페이지가 그 하위 주제를 실제로 다루므로(본문 5번 절) AGENTS.md의 링크 규칙대로 가리킨다.
- 주의사항: `ConceptPager.test.tsx`의 125 두 줄을 빠뜨리지 않는다. `timers`(103→104)도 밀린다. 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept app/concepts/template-element tests/content-integrity.test.ts` 통과, `grep -rn "/ 125" tests/e2e app` 0건.

### 5. 전체 검증과 브라우저 확인
- 대상: 전체.
- 변경: 없음(검증만). 로드맵 문서 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(3묶음으로 나누고 다른 검사와 동시에 돌리지 않는다). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "custom-elements|사용자 정의 요소|홈 학습 순서 보기"`(공통 코드를 바꾸지 않으므로 관련 e2e만. 서버 하나를 띄우고 `--output`을 나눠 동시에 돌린다).
- 브라우저: `/concepts/custom-elements`를 데스크톱과 375px·다크 모드로 열어 비교 표가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크, 콘솔 오류 0을 확인한다.
- 회귀: `/concepts/template-element`의 "다루지 않는 것" 링크와 단순화 목록 문장, `/concepts/prevent-default-stop-propagation`의 다음 링크, `/concepts/timers`의 이전 링크.

## 부록
### 예제 원문과 출력

#### 예제 1: `define.html`

출력: `TypeError / true false / x-card / true false`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
class Card extends HTMLElement {}
function make() {
  try {
    return new Card().localName;
  } catch (e) {
    return e.name;
  }
}
console.log(make());
const early = document.createElement('x-card');
console.log(early instanceof HTMLElement, early instanceof Card);
customElements.define('x-card', Card);
console.log(make());
console.log(document.createElement('x-card') instanceof Card, early instanceof Card);
</script>
</body>
</html>
```

#### 예제 2: `upgrade.html`

출력: `define / constructor true / defined / true 1 true false / constructor false / true`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<x-card id="a">글</x-card>
<script>
const a = document.getElementById('a');
a.memo = 1;
const b = document.createElement('x-card');
class Card extends HTMLElement {
  constructor() {
    super();
    console.log('constructor', this === a);
  }
}
console.log('define');
customElements.define('x-card', Card);
console.log('defined');
console.log(a === document.getElementById('a'), a.memo, a instanceof Card, b instanceof Card);
document.body.append(b);
console.log(b instanceof Card);
</script>
</body>
</html>
```

#### 예제 3: `parser.html`

출력: `constructor 1 / connected 1 / next / constructor 0 / connected 0 / 1`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<x-card>글</x-card>
<script>
class Card extends HTMLElement {
  constructor() {
    super();
    console.log('constructor', this.childNodes.length);
  }
  connectedCallback() {
    console.log('connected', this.childNodes.length);
  }
}
customElements.define('x-card', Card);
console.log('next');
</script>
<x-card>글</x-card>
<script>
console.log(document.querySelectorAll('x-card')[1].childNodes.length);
</script>
</body>
</html>
```

#### 예제 4: `attributes.html`

출력: `constructor / name null 가 / connected / set / name 가 가 / name 가 null / end`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<x-card name="가" color="red"></x-card>
<script>
class Card extends HTMLElement {
  static observedAttributes = ['name'];
  constructor() {
    super();
    console.log('constructor');
  }
  connectedCallback() {
    console.log('connected');
  }
  attributeChangedCallback(name, oldValue, newValue) {
    console.log(name, oldValue, newValue);
  }
}
customElements.define('x-card', Card);
const el = document.querySelector('x-card');
console.log('set');
el.setAttribute('name', '가');
el.setAttribute('color', 'blue');
el.removeAttribute('name');
console.log('end');
</script>
</body>
</html>
```

#### 예제 5: `move.html`

출력: `constructor / div / connected p / p / disconnected true / connected q / q / disconnected false`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="p"></div>
<div id="q"></div>
<script>
class Card extends HTMLElement {
  constructor() {
    super();
    console.log('constructor');
  }
  connectedCallback() {
    console.log('connected', this.parentNode.id);
  }
  disconnectedCallback() {
    console.log('disconnected', this.isConnected);
  }
}
customElements.define('x-card', Card);
const el = new Card();
document.createElement('div').append(el);
console.log('div');
document.getElementById('p').append(el);
console.log('p');
document.getElementById('q').append(el);
console.log('q');
el.remove();
</script>
</body>
</html>
```

#### 예제 6: `constructor-children.html`

출력: `1 / 1 / error NotSupportedError / false 0`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<x-card></x-card>
<script>
window.addEventListener('error', (event) => {
  event.preventDefault();
  console.log('error', event.error.name);
});
class Card extends HTMLElement {
  constructor() {
    super();
    this.append('글');
  }
}
customElements.define('x-card', Card);
console.log(document.querySelector('x-card').childNodes.length);
console.log(new Card().childNodes.length);
try {
  const el = document.createElement('x-card');
  console.log(el instanceof Card, el.childNodes.length);
} catch (e) {
  console.log('catch', e.name);
}
</script>
</body>
</html>
```

### 오답 모델 (예제를 고쳐 Chromium에서 실행한 출력)

| 모델 | 규칙 | 출력 |
| - | - | - |
| 1A | HTMLElement 하위 클래스는 등록해도 new할 수 없다 | `TypeError / true false / TypeError / true false` |
| 1B | 등록하지 않아도 new할 수 있다 | `x-card / true false / x-card / true false` |
| 1C | 등록하면 연결되지 않은 요소도 바뀐다 | `TypeError / true false / x-card / true true` |
| 1D | 등록 전의 요소는 HTMLElement가 아니다 | `TypeError / false false / x-card / true false` |
| 2A | 새 요소로 바꿔 끼운다 | `define / constructor false / defined / false 1 false false / constructor false / true` |
| 2B | 스크립트가 끝난 뒤 업그레이드한다 | `define / defined / true 1 false false / false / constructor true / constructor false` |
| 2C | 연결되지 않은 요소도 바로 업그레이드한다 | `define / constructor true / constructor false / defined / true 1 true true / true` |
| 2D | 이미 만든 요소는 바뀌지 않는다 | `define / defined / true 1 false false / false` |
| 3A | 파서가 자식까지 만든 뒤 생성자를 부른다 | `constructor 1 / connected 1 / next / constructor 1 / connected 1 / 1` |
| 3B | connectedCallback은 자식까지 만든 뒤 불린다 | `constructor 1 / connected 1 / next / constructor 0 / connected 1 / 1` |
| 3C | 업그레이드에서도 자식이 없다 | `constructor 0 / connected 0 / next / constructor 0 / connected 0 / 1` |
| 3D | 정의보다 앞에 있는 요소는 그대로다 | `next / constructor 0 / connected 0 / 1` |
| 4A | 모든 어트리뷰트에 불린다 | `constructor / name null 가 / color null red / connected / set / name 가 가 / color red blue / name 가 null / end` |
| 4B | 값이 달라질 때만 불린다 | `constructor / name null 가 / connected / set / name 가 null / end` |
| 4C | 처음부터 있던 어트리뷰트에는 불리지 않는다 | `constructor / connected / set / name 가 가 / name 가 null / end` |
| 4D | 스크립트가 끝난 뒤 모아서 불린다 | `constructor / connected / set / end / name null 가 / name 가 가 / name 가 null` |
| 5A | 옮길 때는 불리지 않는다 | `constructor / div / connected p / p / q / disconnected false` |
| 5B | 문서에 넣을 때마다 생성자가 다시 실행된다 | `constructor / div / constructor / connected p / p / disconnected true / constructor / connected q / q / disconnected false` |
| 5C | 연결되지 않은 요소에 넣어도 불린다 | `constructor / connected  / div / connected p / p / disconnected true / connected q / q / disconnected false` |
| 5D | disconnectedCallback은 떼어 낸 직후 불린다 | `constructor / div / connected p / p / disconnected false / connected q / q / disconnected false` |
| 6A | 어디서나 자식이 생긴다 | `1 / 1 / true 1` |
| 6B | createElement가 오류를 던진다 | `1 / 1 / catch NotSupportedError` |
| 6C | 자식만 버려지고 Card로 만들어진다 | `1 / 1 / true 0` |
| 6D | 오류가 보고되어도 Card로 만들어진다 | `1 / 1 / error NotSupportedError / true 1` |

### 비교 표 (`<x-card a="1">글</x-card>`이 될 요소의 생성자에서 읽은 값)

앞 7행은 등록한 뒤에 만드는 경우다. `new`와 `createElement`에는 마크업이 없다(어트리뷰트와 자식은 돌려받은 뒤에 넣는다). 9행은 등록 전에 `setAttribute`와 `append`로 채운 요소다. `t`는 이 마크업을 적은 template이다.

| 만드는 방법 | 자식 수 | 어트리뷰트 a | isConnected |
| - | - | - | - |
| `new Card()` | 0 | - | false |
| `document.createElement('x-card')` | 0 | - | false |
| `페이지의 HTML 파서` | 0 | - | false |
| `문서에 있는 div의 innerHTML` | 1 | 1 | true |
| `연결되지 않은 div의 innerHTML` | 1 | 1 | false |
| `cloneNode(true)` | 1 | 1 | false |
| `document.importNode(t.content, true)` | 1 | 1 | false |
| `등록할 때 문서에 있던 요소` | 1 | 1 | true |
| `등록 전에 만들어 등록 뒤 문서에 넣은 요소` | 1 | 1 | true |
| `t.content.cloneNode(true)를 문서에 넣기` | 1 | 1 | true |

### 확인용 코드의 결과 (Chromium)

```text
c_start :: start | new P => throws TypeError DOMException=false
c_misc :: x-card => HTMLElement | xcard => HTMLUnknownElement | new HTMLElement => throws TypeError DOMException=false | new HTMLDivElement => throws TypeError DOMException=false | proto before => true | define xcard => throws SyntaxError DOMException=true | define => undefined | proto after => true | same name => throws NotSupportedError DOMException=true | same class => throws NotSupportedError DOMException=true | new Sub => throws TypeError DOMException=false | new Sub after => x-sub | define para => undefined | new Para => throws TypeError DOMException=false | get => true
c_upgrade :: before => false | after => true false
c_captured :: old | attr a | 1 | new
c_nochildfix :: conn 1
c_attr_ctor :: new => 1 | error NotSupportedError true | create => HTMLUnknownElement
c_ctor_parser :: error NotSupportedError | HTMLUnknownElement 글
c_ctor_inner :: Card 글자
c_template :: contents => false | clone => false | import => true | connected | appended => true
c_same :: connected | -- | disconnected | connected | -- | disconnected
c_failed_upgrade :: error RangeError x | after define | true false
d_open :: ctor 1 | conn 1 true | after 2
d_tplInner :: false
d_otherDoc :: false
d_moveDetached :: ctor 0 | -- to doc | conn 0 true | -- to detached | disc false
d_noAttrCb :: 0 | 1
e_parserAttr :: ctor 0,,false | attr 0,1,false | conn 0,1,true
e_upgradeAttr :: ctor 1,1,true | attr 1,1,true | conn 1,1,true
e_write :: ctor 0,,false | attr 0,1,false | conn 0,1,true
e_reserved :: font-face SyntaxError | annotation-xml SyntaxError | Card SyntaxError | card SyntaxError | x-Card SyntaxError | 1-a SyntaxError | x- ok
e_adjacentCtorChild :: true
```

### 실행한 코드 원문

오답 모델의 치환(`R(예제, [찾을 글자, 바꿀 글자], …)`는 찾을 글자가 정확히 한 번 있어야 하고 아니면 오류를 낸다):

```js
const R = (n, ...prs) => { let s = src[n]; for (const [a, b] of prs) { if (s.split(a).length !== 2) throw new Error(n + ' not unique: ' + a); s = s.replace(a, () => b) } return s }
const DEF = "customElements.define('x-card', Card);\n"
const models = {
 '1A HTMLElement 하위 클래스는 등록해도 new할 수 없다': R('define', ['new Card().localName', 'new HTMLElement().localName']),
 '1B 등록하지 않아도 new할 수 있다': R('define', ['class Card extends HTMLElement {}\n', "class Card extends HTMLElement {}\nclass Any extends HTMLElement {}\ncustomElements.define('x-any', Any);\n"], ['new Card().localName', "(new Any(), 'x-card')"]),
 '1C 등록하면 연결되지 않은 요소도 바뀐다': R('define', [DEF, DEF + 'customElements.upgrade(early);\n']),
 '1D 등록 전의 요소는 HTMLElement가 아니다': R('define', ["early = document.createElement('x-card')", "early = document.createElementNS(null, 'x-card')"]),
 '2A 새 요소로 바꿔 끼운다': R('upgrade', [DEF, "a.remove();\n" + DEF + "document.body.append(new Card());\ndocument.body.lastChild.id = 'a';\n"]),
 '2B 스크립트가 끝난 뒤 업그레이드한다': R('upgrade', [DEF, "queueMicrotask(() => customElements.define('x-card', Card));\n"]),
 '2C 연결되지 않은 요소도 바로 업그레이드한다': R('upgrade', [DEF, DEF + 'customElements.upgrade(b);\n']),
 '2D 이미 만든 요소는 바뀌지 않는다': R('upgrade', [DEF, "customElements.define('x-other', Card);\n"]),
 '3A 파서가 자식까지 만든 뒤 생성자를 부른다': R('parser', ['</script>\n<x-card>글</x-card>', "document.currentScript.insertAdjacentHTML('afterend', '<x-card>글</x-card>');\n</script>"]),
 '3B connectedCallback은 자식까지 만든 뒤 불린다': R('parser', ["  connectedCallback() {\n    console.log('connected', this.childNodes.length);", "  connectedCallback() {\n    console.log('connected', 1);"]),
 '3C 업그레이드에서도 자식이 없다': R('parser', ['<body>\n<x-card>글</x-card>', '<body>\n<x-card></x-card>']),
 '3D 정의보다 앞에 있는 요소는 그대로다': R('parser', ['<body>\n<x-card>글</x-card>', '<body>\n<x-other>글</x-other>'], ["[1].childNodes", "[0].childNodes"]),
 '4A 모든 어트리뷰트에 불린다': R('attributes', ["['name'];", "['name', 'color'];"]),
 '4B 값이 달라질 때만 불린다': R('attributes', ['    console.log(name, oldValue, newValue);', '    if (oldValue !== newValue) console.log(name, oldValue, newValue);']),
 '4C 처음부터 있던 어트리뷰트에는 불리지 않는다': R('attributes', ['    console.log(name, oldValue, newValue);', '    if (oldValue !== null) console.log(name, oldValue, newValue);']),
 '4D 스크립트가 끝난 뒤 모아서 불린다': R('attributes', ['    console.log(name, oldValue, newValue);', '    queueMicrotask(() => console.log(name, oldValue, newValue));']),
 '5A 옮길 때는 불리지 않는다': R('move', ["document.getElementById('q').append(el);\n", '']),
 '5B 문서에 넣을 때마다 생성자가 다시 실행된다': R('move', ["    console.log('connected', this.parentNode.id);", "    console.log('constructor');\n    console.log('connected', this.parentNode.id);"]),
 '5C 연결되지 않은 요소에 넣어도 불린다': R('move', ["document.createElement('div').append(el);\n", "document.createElement('div').append(el);\nel.connectedCallback();\n"]),
 '5D disconnectedCallback은 떼어 낸 직후 불린다': R('move', ["document.getElementById('q').append(el);\n", "el.remove();\ndocument.getElementById('q').append(el);\n"]),
 '6A 어디서나 자식이 생긴다': R('constructor-children', ["document.createElement('x-card')", 'new Card()']),
 '6B createElement가 오류를 던진다': R('constructor-children', ["document.createElement('x-card')", "document.createElement('x-card');\n  throw new DOMException('', 'NotSupportedError')"], ["  console.log('error', event.error.name);\n", '']),
 '6C 자식만 버려지고 Card로 만들어진다': R('constructor-children', ["const el = document.createElement('x-card');", 'const el = new Card();\n  el.replaceChildren();']),
 '6D 오류가 보고되어도 Card로 만들어진다': R('constructor-children', ["const el = document.createElement('x-card');", "document.createElement('x-card');\n  const el = new Card();"]),
}
```

비교 표와 확인용 코드(`doc(본문)`은 예제와 같은 문서 틀, `t(이름, 함수)`는 결과나 예외 이름을 출력한다):

```js
const C = `class Card extends HTMLElement{constructor(){super();console.log([this.childNodes.length,this.getAttribute('a')??'-',this.isConnected].join(' '))}connectedCallback(){console.log('conn '+this.childNodes.length)}}`
const DEF = `customElements.define('x-card',Card);`
const M = `<x-card a="1">글</x-card>`
const fill = `e.setAttribute('a','1');e.append('글');`
const s = x => `<script>${x}</script>`
const t = `const t=(n,f)=>{try{console.log(n+' => '+f())}catch(e){console.log(n+' => throws '+e.name+' DOMException='+(e instanceof DOMException))}};`
const table = {
 'new Card()': doc(s(C+DEF+'new Card()')),
 "createElement (정의 뒤)": doc(s(C+DEF+"document.createElement('x-card')")),
 '파서 (정의 뒤)': doc(s(C+DEF)+M),
 '업그레이드: 문서에 있던 요소': doc(M+s(C+DEF)),
 '업그레이드: 정의 전 createElement → 문서에 넣기': doc(s(C+`const e=document.createElement('x-card');${fill}`+DEF+"console.log('--');document.body.append(e)")),
 'innerHTML (문서에 있는 div)': doc('<div id="d"></div>'+s(C+DEF+`d.innerHTML='${M}'`)),
 'innerHTML (연결되지 않은 div)': doc(s(C+DEF+`const v=document.createElement('div');v.innerHTML='${M}'`)),
 'cloneNode(true)': doc(M+s(C+DEF+"console.log('--');document.querySelector('x-card').cloneNode(true)")),
 'cloneNode() 얕게': doc(M+s(C+DEF+"console.log('--');document.querySelector('x-card').cloneNode()")),
 'contents importNode': doc(`<template id="t">${M}</template>`+s(C+DEF+"console.log('--');document.importNode(t.content,true)")),
 'contents cloneNode → 문서에 넣기': doc(`<template id="t">${M}</template>`+s(C+DEF+"const c=t.content.cloneNode(true);console.log('--');document.body.append(c)")),
 'insertAdjacentHTML': doc(s(C+DEF+`document.body.insertAdjacentHTML('beforeend','${M}')`)),
}
const confirm = {
 c_start: doc(s(t+`class P extends HTMLElement{constructor(){console.log('start');super();console.log('end')}};t('new P',()=>new P().localName)`)),
 c_misc: doc('<x-card></x-card><xcard></xcard>'+s(t+`class Card extends HTMLElement{};t('x-card',()=>document.querySelector('x-card').constructor.name);t('xcard',()=>document.querySelector('xcard').constructor.name);t('new HTMLElement',()=>new HTMLElement());t('new HTMLDivElement',()=>new HTMLDivElement());t('proto before',()=>Object.getPrototypeOf(document.querySelector('x-card'))===HTMLElement.prototype);t('define xcard',()=>customElements.define('xcard',Card));t('define',()=>customElements.define('x-card',Card));t('proto after',()=>Object.getPrototypeOf(document.querySelector('x-card'))===Card.prototype);t('same name',()=>customElements.define('x-card',class extends HTMLElement{}));t('same class',()=>customElements.define('x-other',Card));class Sub extends Card{};t('new Sub',()=>new Sub());customElements.define('x-sub',Sub);t('new Sub after',()=>new Sub().localName);class Para extends HTMLParagraphElement{};t('define para',()=>customElements.define('x-para',Para));t('new Para',()=>new Para());t('get',()=>customElements.get('x-card')===Card)`)),
 c_upgrade: doc(s(t+`const e=document.createElement('x-card');class Card extends HTMLElement{};customElements.define('x-card',Card);t('before',()=>e instanceof Card);customElements.upgrade(e);t('after',()=>(e instanceof Card)+' '+e.isConnected)`)),
 c_captured: doc(s(t+`let n=0;class Card extends HTMLElement{static get observedAttributes(){n++;return ['a']}connectedCallback(){console.log('old')}attributeChangedCallback(k){console.log('attr',k)}};customElements.define('x-card',Card);Card.prototype.connectedCallback=()=>console.log('new');const e=new Card();document.body.append(e);e.setAttribute('a','1');e.setAttribute('b','1');console.log(n);e.connectedCallback()`)),
 c_nochildfix: doc(s(`class Card extends HTMLElement{connectedCallback(){console.log('conn',this.childNodes.length)}}`)+`<x-card>글</x-card>`+s(`customElements.define('x-card',Card)`)),
 c_attr_ctor: doc(s(t+`addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name+' '+(e.error instanceof DOMException))});class Card extends HTMLElement{constructor(){super();this.setAttribute('a','1')}};customElements.define('x-card',Card);t('new',()=>new Card().getAttribute('a'));t('create',()=>document.createElement('x-card').constructor.name)`)),
 c_ctor_parser: doc(s(t+`addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name)});class Card extends HTMLElement{constructor(){super();this.append('자')}};customElements.define('x-card',Card);`)+'<x-card>글</x-card>'+s(`{const e=document.querySelector('x-card');console.log(e.constructor.name,e.textContent)}`)),
 c_ctor_inner: doc(s(t+`addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name)});class Card extends HTMLElement{constructor(){super();this.append('자')}};customElements.define('x-card',Card);const d=document.createElement('div');d.innerHTML='<x-card>글</x-card>';console.log(d.firstChild.constructor.name,d.textContent)`)),
 c_template: doc('<template id="t"><x-card>글</x-card></template>'+s(t+`class Card extends HTMLElement{connectedCallback(){console.log('connected')}};customElements.define('x-card',Card);t('contents',()=>t0.content.firstChild instanceof Card)`.replace('t0','document.getElementById("t")')+`;const cl=document.getElementById('t').content.cloneNode(true);t('clone',()=>cl.firstChild instanceof Card);t('import',()=>document.importNode(document.getElementById('t').content,true).firstChild instanceof Card);document.body.append(cl);t('appended',()=>document.querySelector('x-card') instanceof Card)`)),
 c_same: doc('<div id="p"></div>'+s(`class Card extends HTMLElement{connectedCallback(){console.log('connected')}disconnectedCallback(){console.log('disconnected')}};customElements.define('x-card',Card);const e=new Card();p.append(e);console.log('--');p.append(e);console.log('--');p.innerHTML='';`)),
 c_failed_upgrade: doc('<x-card></x-card>'+s(`addEventListener('error',e=>{e.preventDefault();console.log('error '+e.error.name+' '+e.error.message)});class Card extends HTMLElement{constructor(){super();throw new RangeError('x')}};customElements.define('x-card',Card);console.log('after define');const e=document.querySelector('x-card');console.log(e instanceof Card, e.matches(':defined'))`)),
}

// d_*
const C = `class Card extends HTMLElement{constructor(){super();console.log('ctor '+this.childNodes.length)}connectedCallback(){console.log('conn '+this.childNodes.length+' '+this.isConnected)}disconnectedCallback(){console.log('disc '+this.isConnected)}};`
const DEF = `customElements.define('x-card',Card);`
const P = {
 d_open: doc('<x-card id="e">' + s(C + DEF) + '뒤글</x-card>' + s(`console.log('after '+document.getElementById('e').childNodes.length)`)),
 d_tplInner: doc(s(C + DEF + `const t=document.createElement('template');t.innerHTML='<x-card>a</x-card>';console.log(t.content.firstChild instanceof Card)`)),
 d_otherDoc: doc(s(C + DEF + `const o=document.implementation.createHTMLDocument('');const d=o.createElement('div');d.innerHTML='<x-card>a</x-card>';console.log(d.firstChild instanceof Card)`)),
 d_moveDetached: doc(s(C + DEF + `const e=new Card(),a=document.createElement('div'),b=document.createElement('div');a.append(e);b.append(e);console.log('-- to doc');document.body.append(e);console.log('-- to detached');a.append(e)`)),
 d_noAttrCb: doc(s(`let n=0;class A extends HTMLElement{static get observedAttributes(){n++;return ['a']}};customElements.define('x-a',A);console.log(n);class B extends HTMLElement{static get observedAttributes(){n++;return ['a']}attributeChangedCallback(){}};customElements.define('x-b',B);console.log(n)`)),
}

// e_*
const C = `class Card extends HTMLElement{static observedAttributes=['a'];constructor(){super();console.log('ctor '+[this.childNodes.length,this.getAttribute('a'),this.isConnected])}attributeChangedCallback(){console.log('attr '+[this.childNodes.length,this.getAttribute('a'),this.isConnected])}connectedCallback(){console.log('conn '+[this.childNodes.length,this.getAttribute('a'),this.isConnected])}};customElements.define('x-card',Card);`
const M = '<x-card a="1">글</x-card>'
const P = {
 e_parserAttr: doc(s(C) + M),
 e_upgradeAttr: doc(M + s(C)),
 e_write: doc(s(C + `document.write('${M}')`)),
 e_reserved: doc(s(`for(const n of ['font-face','annotation-xml','Card','card','x-Card','1-a','x-']){try{customElements.define(n,class extends HTMLElement{});console.log(n+' ok')}catch(e){console.log(n+' '+e.name)}}`)),
 e_adjacentCtorChild: doc(s(`class K extends HTMLElement{constructor(){super();this.append('자')}};customElements.define('x-k',K);document.body.insertAdjacentHTML('beforeend','<x-k></x-k>');console.log(document.querySelector('x-k') instanceof K)`)),
}
```

## 변경 이력

- 2026-12-23 (리뷰 지적): 본문 두 문장에 조건을 붙임(`template` contents에 들어가는 요소의 생성자, 연결되지 않은 요소의 업그레이드와 `connectedCallback`) — 영향 단계 2·3. 승인 조건은 그대로라 재승인 없이 진행
- 2026-12-23 (사용자 전달 검토 5건): 모두 재현해 반영. "연결된"과 "지금 문서에 속한"을 구분, `new HTMLElement()`의 원인, 인용문 소개의 "규범이 아닙니다" 삭제, 결과 검사의 단순화 안내, `localName`·`new.target` 표현 — 영향 단계 1·2·3

## 구현 진행

- baseline (2026-12-23, `dc7b9ff`): tsc 오류 0 / lint 경고 0 / format 통과 / vitest 239개 파일 10,323개 통과
- 작업 전 미커밋: `.gitignore`(사용자 변경, 건드리지 않음)
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록 원문과 byte 단위로 같음, `examples.test.ts -t custom-elements` 6개 통과, tsc·eslint·prettier 통과
  - 비교 표 6행 이름을 `문서에 있는 요소의 cloneNode(true)`로 구체화(10행의 `t.content.cloneNode(true)`와 구분)
- [x] 2. 본문 — `content-integrity`·`result-tables` 통과, 표준 인용 2개와 행 번호를 메인이 원문·예제 파일과 대조
  - 결과 검사의 범위를 "이 페이지에서 본 방법 가운데"로 한정(`createElementNS`도 검사한다. 실측 `f_ns`)
  - 생성자가 자식을 넣는 클래스의 복제는 추가 실측(`f_clone`: Card, 자식 2개)으로 받침
  - 메인이 문장 5곳을 다듬음(생성자를 적지 않은 클래스의 "super()" 표현, 반응에 업그레이드 포함, 표 region 이름)
- [x] 4. 연결·순위·등록 — 순위 안내 100개와 '객체' 검색 순위 27개를 메인이 다시 계산해 불일치 0, `/ 125` 0건, 관련 vitest 통과
- [x] 3. 개념 테스트 — 14개 통과(2회), 본문·표 변형 10개(작업자 6, 메인 4)가 각각 실패하고 복원 확인
- [x] 5. 전체 검증과 브라우저 확인(리뷰 수정 전) — tsc·lint·format 통과, vitest 240개 파일 10,356개, `test:build` 960개, navigation e2e 16개·새 페이지 e2e 8개 통과. 데스크톱·375px 다크 모드에서 표 스크롤, 퀴즈 6개, 이전/다음, 콘솔 오류 0 확인
- 리뷰 1차(Sonnet 2명: 정확성·요구사항 / 반례·실패 경로): High 2 (수정, 단계 2·3) · Low 6 (보고) → 재리뷰 통과
  - High 1(수정): `content.mdx:85` 지금 문서의 요소에 넣는 `innerHTML`이면 생성자가 실행된다는 문장에 `template` 예외가 없었음. 확인용 `g_tplInDoc` 추가
  - High 2(수정): `content.mdx:105` 업그레이드의 콜백 순서에 조건이 없었음. 연결되지 않은 요소를 `customElements.upgrade()`로 업그레이드하면 `connectedCallback`이 없음. 확인용 `g_upgradeDetached` 추가
  - 두 반례는 Chromium 156·Chrome 159에서 같은 결과. 새 문장을 반대로 바꾸면 테스트가 실패함을 확인
  - Low: `content.mdx:107` "같은 부모에 다시 append" 문장에 연결 조건이 따로 없음 / `content.mdx:37` "문서에 넣거나"는 지금 문서 기준(다른 문서에 넣으면 업그레이드되지 않음) / 예제 3 첫 문장의 주어가 모호함 / `meta.ts:11`·`:117`의 "파서"는 페이지의 HTML 파서를 뜻함 / `Para`가 TypeError인 이유가 본문에 없음 / 테스트가 값과 묶지 않은 설명 문장이 있음(19·35·101~103행, 113행의 "부모")
- 전체 재검증(리뷰 수정 뒤): tsc·lint·format 통과, vitest 240개 파일 10,356개, `test:build` 960개, navigation e2e 16개·새 페이지 e2e 8개 통과. 브라우저 재확인은 새 페이지 e2e로 대신함
- 사용자 전달 검토(중간 1, 낮음 3, 사소 1): 5건 모두 Chromium 156·Chrome 159와 표준 사본으로 확인하고 반영
  - 복제: DOM 표준의 clone a single node는 원본의 custom element registry만 보고 연결 여부를 보지 않음. 확인용 `g_cloneDetached`, `g_innerOtherDoc` 추가
  - `new HTMLElement()`: 생성자 첫 단계가 NewTarget과 active function object가 같으면 TypeError. `HTMLElement`를 등록해도 같음(`g_htmlElement`)
  - 결과 검사: 표준의 검사는 5개(어트리뷰트·자식·부모·node document·local name)이고 생성자가 던진 예외도 같은 경로로 보고됨(`g_nodeDocument`, `g_localName`, `g_throw`)
  - 수정 뒤 전체 재검증: tsc·lint·format 통과, vitest 240개 파일 10,356개, `test:build` 960개, e2e 16개·8개 통과, 본문·표 변형 3개 검출, 375px 화면과 콘솔 확인
- 승인 시점 상태 (2026-12-23):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/template-element/concept.test.ts
 M app/concepts/template-element/content.mdx
 M app/concepts/template-element/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/custom-elements/

 .gitignore                                    |   1 +
 app/components/concept/ConceptPager.test.tsx  |   4 +-
 app/concepts/template-element/concept.test.ts |   3 +-
 app/concepts/template-element/content.mdx     |   2 +-
 app/concepts/template-element/meta.ts         |   3 +-
 app/lib/concepts.test.ts                      |   6 +-
 docs/content-guide.md                         |   2 +-
 tests/build/build-output.test.ts              |  17 ++
 tests/e2e/a11y.spec.ts                        |   8 +
 tests/e2e/helpers.ts                          |   1 +
 tests/e2e/navigation.spec.ts                  | 227 ++++++++++++++------------
 tests/e2e/responsive.spec.ts                  |  14 +-
 12 files changed, 172 insertions(+), 116 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, `template-element`의 미룸 문장 2곳과 `related` 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 생성자가 실행된다는 문장에 `template` contents 예외를, 업그레이드의 콜백 순서에 "문서에 연결된 요소" 조건을 더함.
  - 비교 표의 행 이름을 `문서에 연결된 div의 innerHTML`, `지금 문서에 속한 요소의 cloneNode(true)`로 구체화하고, 본문에서 "연결된"과 "지금 문서에 속한"을 구분함.
  - `new HTMLElement()`가 `TypeError`인 원인을 등록 목록이 아니라 생성자의 첫 단계로 설명함.
  - reviewedAt 2026-12-23 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 2건(본문 서술의 조건 누락) 수정·재리뷰 통과. 사용자가 전달한 검토 5건 모두 반영. 남긴 Low 6건은 보고한 뒤 최종 승인으로 그대로 둠.

### 후속 작업
- [ ] 로드맵 14의 4번 URLSearchParams 계획(시작 전 사용자 확인)
- [ ] (선택) 남긴 Low 6건: "같은 부모에 다시 append" 문장의 연결 조건, "문서에 넣거나"의 문서 범위, 예제 3 첫 문장의 주어, `meta.ts`의 "파서" 표현, `Para`가 `TypeError`인 이유, 테스트와 묶이지 않은 설명 문장

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 결과 검사가 있는 방법을 "이 페이지에서 본 방법 가운데"로 한정함 — `createElementNS`도 같은 검사를 한다는 것을 실행으로 확인했다. "`createElement`와 파서에만 있다"로 적으면 틀린다.
- [Claude 판단] 콜백 순서(생성자, `attributeChangedCallback`, `connectedCallback`)에 조건을 붙임 — 문서에 연결되지 않은 요소를 `customElements.upgrade()`로 업그레이드하면 `connectedCallback`은 불리지 않는다.
- [무검토 승인] 제목에 "등록하기 전에"를 넣음 — 로드맵 가제 "왜 new하면 TypeError일까"는 등록해도 `new`할 수 없는 것처럼 읽힌다.
- [무검토 승인] "생성자에는 자식이 없다"고 쓰지 않고 만드는 방법 10가지를 비교 표로 나눔 — 페이지의 HTML 파서와 `innerHTML`, 업그레이드에서 생성자가 볼 수 있는 자식과 어트리뷰트가 다르다. 시뮬레이터는 두지 않았다.
- [무검토 승인] 요소를 옮길 때의 콜백, 생성자에서 자식을 넣을 때의 문제, template 안의 사용자 정의 요소를 범위에 더하고 Shadow DOM, 폼 연결 요소, `is`, `moveBefore`는 뺌 — 앞의 셋은 직접 만들 때 바로 만나거나 직전 페이지에서 미룬 내용이다.
- "연결된"과 "지금 문서에 속한"의 구분, `new HTMLElement()`의 원인, 결과 검사의 단순화 안내, 인용문 소개, `localName`·`new.target` 표현 — 사용자가 전달한 검토로 반영.

#### 배경지식
- `HTMLElement` 생성자는 먼저 `new.target`이 자기 자신이면 `TypeError`를 던지고, 그다음 등록 목록에서 `new.target`을 찾아 없으면 `TypeError`를 던진다.
- 업그레이드에서 `HTMLElement` 생성자는 이미 있던 요소의 프로토타입을 바꾸고 그 요소를 돌려준다.
- 복제와 `innerHTML`은 요소가 문서에 연결되었는지가 아니라 어떤 등록 목록을 쓰는지에 달렸다. `template` contents의 문서에는 등록 목록이 없다.
- 콜백과 업그레이드(custom element reactions)는 `[CEReactions]` 표시가 붙은 API가 할 일을 마치고 돌아가기 직전에 실행된다.

#### 확인 질문
1. `new HTMLElement()`와 등록하지 않은 `new Card()`는 둘 다 `TypeError`인데 이유가 어떻게 다른가?
   <details><summary>답</summary>`new Card()`는 등록 목록에 `Card`가 없어서 막힌다. `new HTMLElement()`는 목록을 찾기 전, 생성자의 첫 단계에서 `new.target`이 `HTMLElement` 자신이라 막힌다. 그래서 `HTMLElement`를 등록해도 `TypeError`다(content.mdx의 "HTMLElement 생성자는…" 절).</details>
2. 등록한 뒤 페이지에 적은 `<x-card>글</x-card>`의 `connectedCallback`에서는 자식이 0개인데, 같은 마크업을 `div`의 `innerHTML`로 넣으면 왜 생성자에서도 자식이 보이는가?
   <details><summary>답</summary>페이지의 HTML 파서는 요소를 만들며 생성자를 실행하고, 삽입한 뒤에 자식을 읽는다. `innerHTML`은 자식까지 만든 뒤에 업그레이드로 생성자를 실행한다(비교 표, 예제 3).</details>
3. 문서에 연결되지 않은 `div` 안의 `x-card`를 `cloneNode(true)`로 복제하면 생성자가 실행되는데, `t.content.cloneNode(true)`로는 왜 실행되지 않는가?
   <details><summary>답</summary>조건은 연결 여부가 아니라 등록 목록이다. 연결되지 않은 `div`도 지금 문서에 속하지만, template contents는 등록 목록이 없는 다른 문서에 속한다. 그 복제본은 문서에 넣을 때 업그레이드된다(content.mdx의 비교 표 아래 문단과 template 절).</details>
4. 생성자에서 `this.append('자')`를 하는 클래스는 `new`로는 되는데 `createElement`로는 왜 안 되고, `try`와 `catch`에도 걸리지 않는가?
   <details><summary>답</summary>`createElement`는 생성자를 실행한 뒤 자식이 있는지 검사한다. 있으면 오류를 던지지 않고 보고한 다음 `HTMLUnknownElement`를 돌려준다. `new`와 업그레이드에는 이 검사가 없다(content.mdx의 "생성자에서 자식과…" 절, 예제 6).</details>
5. 업그레이드되면 항상 `connectedCallback`이 불리는가?
   <details><summary>답</summary>아니다. 문서에 연결된 요소일 때만 불린다. 연결되지 않은 요소를 `customElements.upgrade()`로 업그레이드하면 생성자는 실행되지만 `connectedCallback`은 불리지 않는다(content.mdx의 "콜백은 DOM API가…" 절).</details>
