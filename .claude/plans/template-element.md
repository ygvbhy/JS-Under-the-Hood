# template 요소(template-element) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-23
- 기준: `main` @ `c664360`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "template 요소: template 안에 적은 요소는 왜 document.querySelector로 찾을 수 없을까"가 학습 순서 98번째(전체 125개)로 추가됩니다. 앞은 "DOM 조작", 뒤는 "realm"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - template 안에 적은 요소는 template의 자식이 아닙니다. 따로 있는 보관함에 들어가서 문서 검색에 걸리지 않습니다. 화면에서 숨긴 요소는 검색에 걸리므로, "숨겨져서 못 찾는다"는 설명은 틀립니다.
  - 보관함을 복제해 넣으면 몇 번이든 쓸 수 있고, 보관함을 그대로 넣으면 한 번에 비워집니다.
  - 안에 적은 script는 복제할 때가 아니라 문서에 넣을 때 실행됩니다. 문자열(innerHTML)로 다시 채운 template의 script는 넣어도 실행되지 않습니다.
  - 보관함의 노드는 지금 문서가 아닌 별도의 문서에 속합니다. 지금 문서의 요소에 넣으면 소속이 바뀝니다.
  - 이미지 읽기와 마크업으로 적은 클릭 처리는 소속이 바뀌면 동작합니다. script는 소속만으로는 부족하고, 문서에 실제로 연결되어야 실행됩니다.
  - template에 직접 부른 append와 글자 대입은 보관함이 아니라 template의 자식을 바꿉니다. 문서에 있는 template이라면 그 자식은 문서 검색에 걸립니다. 반대로 innerHTML은 보관함을 읽고 씁니다.
  - div 안에서는 사라지는 표의 행(tr)이 template 안에서는 남습니다. 다만 처음 나오는 태그가 파싱 방식을 정하므로, 예를 들어 앞에 p가 있으면 사라집니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "자식과 보관함 중 어디를 다루나" 비교 표(13행), 흔한 오해 4개를 둡니다.
- "DOM 조작" 페이지의 "다루지 않습니다" 안내 중 template에 관한 세 곳을 새 페이지를 가리키는 문장으로 바꿉니다.
- 98번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "DOM 조작" 페이지의 본문과 예제, 검토일. 다른 개념 페이지도 그대로입니다.
- 사이트 공통 화면과 공통 코드.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 제목을 로드맵 가제의 "template 안의 요소는 왜 querySelector로"에서 "template 안에 적은 요소는 왜 document.querySelector로"로 바꿨습니다. 코드로 template의 자식에 넣은 요소는 찾을 수 있고, 보관함에서 검색하면 찾을 수 있기 때문입니다.
- 주소는 `/concepts/template-element`입니다. 이미 있는 "태그드 템플릿"과 헷갈리지 않게 했습니다.
- "보관함"은 이 보고에서만 쓰는 말이고, 페이지에서는 표준 용어인 template contents를 씁니다.
- 로드맵에 없던 내용을 넣습니다. "template 안에서는 아무것도 실행되지 않는다"는 오해를 막기 위해서입니다.
  - innerHTML로 채운 script는 실행되지 않습니다.
  - 이미지, 마크업으로 적은 클릭 처리, 코드로 단 클릭 리스너는 동작하는 조건이 서로 다릅니다.
  - 복제 방법 두 가지(cloneNode와 importNode)는 복제본이 속하는 문서가 다릅니다.
- 사용자 정의 요소와 만나는 부분은 뺍니다. 로드맵 14의 3번에서 다룰 수 있습니다.
- 선언적 Shadow DOM(shadowrootmode)과, 최근 표준에 들어간 for 어트리뷰트도 뺍니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 결과 표와 비교 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "template 안은 비활성이다"를 넓게 말하면 틀립니다. script, 이미지, 클릭 처리마다 이유가 달라서 하나씩 나눠 적습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 결과 표와 비교 표의 데이터를 만듭니다.
2. 본문 — 동작 원리 7개 절과 "다루지 않는 것", 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 표와 본문에 적은 값을 Chromium 실행과 묶어 확인하고, 틀린 설명으로는 같은 결과가 나오지 않는지도 확인합니다.
4. 연결·순위·등록 — "DOM 조작" 안내를 고치고, 학습 순서 번호와 화면 검사 목록을 맞춥니다.
5. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 모두 실행하고 화면을 확인합니다.

**규모**: 파일 약 21개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 원인 귀속, 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 14의 2번(`.claude/plans/concept-roadmap-extras-14.md` 개념 목록 2행)을 새 개념 페이지로 쓴다: 파서가 자식을 content에 넣는 것, content의 노드 문서가 다른 것, script가 복제해 넣을 때 실행되는 것, `append`는 자식에 넣는 것, `<tr>` 파싱.
- 유지할 동작: 공통 코드, 다른 개념의 본문·예제. `dom-manipulation`은 `meta.ts`의 문장 3곳과 `related`만 바꾸고 `reviewedAt`은 그대로 둔다(`c664360`에서 `regexp-lookaround`·`regexp-flags`를 같은 방식으로 고쳤다).
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`): 선언적 Shadow DOM(`shadowrootmode` 등), `for` 어트리뷰트(content patching), contents 안의 사용자 정의 요소, XML 문서와 XSLT·XPath, `adoptNode`, `src`가 있는 script·module의 실행 순서, Trusted Types와 새 HTML 삽입 메서드(`setHTML`, `appendHTML` 등), 성능.

## 2. 사실과 추정
### 사실
- 표준 사본(2026-12-23 받음): `/private/tmp/claude-502/s/454145310216/scratchpad/tpl/spec/`(`scripting`, `parsing`, `dynamic-markup-insertion`, `webappapis`, `images`, `rendering`, `dom`의 `.html`·`.txt`).
  - contents: "The template contents of a template element are not children of the element itself." / "Each template element has an associated DocumentFragment object that is its template contents." 요소를 만들 때 생기므로 `createElement('template')`에도 있다(`scripting.txt:842·859`).
  - 노드 문서: contents의 노드 문서는 appropriate template contents owner document다. 문서마다 하나이고 browsing context가 null이며, 그 문서 안의 template은 같은 문서를 쓴다. 인용 `Each Document not created by this algorithm thus gets a single Document to act as its proxy for owning the template contents of all its template elements, so that they aren't in a browsing context and thus remain inert (e.g. scripts do not run).`(`scripting.txt:868~886`, 뒤 문장은 비규범 주석)
  - 파서: "appropriate place for inserting a node"가 대상이 template이면(insertion target이 null일 때) 그 template contents의 끝을 돌려준다(`parsing.txt:2145~2170`).
  - 파서 "in template" 모드(`parsing.txt:4130~`): 글자·주석, base·basefont·bgsound·link·meta·noframes·script·style·template·title 시작 태그는 모드를 바꾸지 않는다. 그 밖의 시작 태그가 모드를 정한다: caption·colgroup·tbody·tfoot·thead → in table, col → in column group, tr → in table body, td·th → in row, 나머지 → in body. in body에서 tr·td 시작 태그는 무시된다(`dom-manipulation` 본문이 인용).
  - script: prepare the script element는 `If element is not connected, then return.`에서 끝나고 이때 already started는 아직 false다(`scripting.txt:379·406`). insert는 연결된 노드에만 post-connection steps를 돌리고(`dom.txt:1513`) 그 단계가 prepare를 부른다. 그래서 복제나 연결되지 않은 요소에 넣는 것은 prepare를 부르지 않는다. 복제는 `set copy's already started to node's already started`(`:306`).
  - innerHTML로 채운 script: 프래그먼트 파서가 `If the parser's script target document is the Document, then set the element's already started to true. (fragment case)`(`parsing.txt:2761`, runScripts가 기본 false이면 script target document는 파싱용 임시 문서). 복제본도 already started라 넣어도 실행되지 않는다.
  - 이벤트 핸들러 어트리뷰트: get the current value of the event handler의 `If document's browsing context is null, or document's active sandboxing flag set has its sandboxed scripts browsing context flag set, then return null.`(`webappapis.txt`). 이 검사는 아직 컴파일되지 않은(raw uncompiled) 어트리뷰트 핸들러에만 한다(`webappapis.txt:3271~`). `addEventListener` 리스너는 이 단계를 거치지 않는다.
  - img: update the image data는 노드 문서가 fully active가 아니면 그렇게 될 때까지 기다린다(`images.txt:309~314`).
  - 조건이 둘이다(실측): img와 `onclick` 어트리뷰트는 **노드 문서**가 지금 문서로 바뀌면 동작한다. 연결되지 않은 `div`에 append만 해도 img의 error가 나고 `onclick`이 실행된다(`isConnected`는 `false`). script는 **문서에 연결**되어야 실행된다(연결되지 않은 `div`에 넣으면 실행되지 않고, 그 `div`를 문서에 넣을 때 실행된다).
  - innerHTML: `Setting innerHTML on a template element will replace all the nodes in its template contents rather than its children.`(`dynamic-markup-insertion.txt:893`), 직렬화도 contents를 쓴다(`:909`). `insertAdjacentHTML`은 특별 처리가 없다(`:1135`).
  - 복제: template의 cloning steps는 subtree가 false면 아무것도 하지 않고, true면 contents의 자식을 복제본의 contents로 복제한다(`scripting.txt:911~916`). `importNode(node, true)`는 document를 지금 문서로 주어 복제한다(`dom.txt:2965~`).
  - 기본 스타일시트가 template을 `display: none`으로 둔다(`rendering.txt:92`).
- 실측 환경: Playwright Chromium 156.0.8078.4. 예제 6개의 출력, 오답 모델 24개, 비교 표, 확인용 코드의 결과는 부록. 예제의 마지막 `<script>`에 `"use strict";`를 붙여도 출력이 같다. 오답 모델은 모두 실제와 다르고 같은 예제 안에서 서로 겹치지 않는다.
- 기존 페이지: `dom-manipulation`(377)이 프래그먼트가 비워지는 것, 문맥 파싱(div와 table의 tr), `cloneNode`, innerHTML로 넣은 마크업을 다룬다. `script-async-defer`(340)가 innerHTML로 넣은 script와 동적 인라인 script를 다룬다. → 링크하고 다시 설명하지 않는다. template을 다루는 페이지는 없다(`grep -rn "<template\|importNode" app/concepts`: `<template`·`importNode`는 `dom-manipulation/meta.ts`의 `importNode` 한 줄뿐이고, template을 미룬 문장은 같은 파일 110·111행과 img 문장에 있다).
- 장 순서: `timers`(400)와 이벤트(380~390)는 뒤 순서다. 예제에는 쓰지 않는다. 본문의 확인용 설명은 이벤트 API를 결과를 보이는 도구로만 쓰고 이벤트 페이지를 링크한다. 타이머는 본문에서 말하지 않는다(테스트의 대기에만 쓴다).
- 순위: 현재 124개, order 378 앞은 97개 → 98번째/125. 이전 `dom-manipulation`(377), 다음 `realm`(379).
- 홈 '객체' 검색: 새 title·summary·tags에 '객체'를 쓰지 않아 27개 그대로다. `navigation.spec.ts`의 순위 배열은 104→105, 105→106, 115→116, 120→121.
- 고정 테스트: `navigation.spec.ts`(카드 수 133·207행, 마지막 순위 141행, `/ 124` 전부, 순위 배열 155행, `dom-manipulation`·`REALM_PATH` 블록 1161·1172행), `responsive.spec.ts:2630`, `app/lib/concepts.test.ts:104·111·112`, `ConceptPager.test.tsx:18·28`, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `docs/content-guide.md`(9절 경로 목록 끝).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/template-element/examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`(`inner-text/route.tsx`와 같은 내용).
- 현재: 없음.
- 변경:
  - 예제는 부록 원문 그대로. runtime `browser`, id는 파일명, expectedOutput은 부록 출력.
  - `meta.ts`: slug `template-element`, title은 0번대로, category `browser`, order 378, reviewedAt `null`(마무리 때 그날 날짜).
    - summary: `template 안에 적은 요소는 자식이 아니라 template contents라는 별도의 프래그먼트에 들어갑니다. 문서 검색에 걸리지 않는 이유, 복제해 넣을 때 script가 실행되는 시점, append와 innerHTML의 차이를 HTML 표준과 Chromium으로 확인합니다.`(160자 이하 확인)
    - tags: `template`, `template contents`, `content`, `HTMLTemplateElement`, `DocumentFragment`, `cloneNode`, `importNode`, `ownerDocument`, `querySelector`, `tr`, `템플릿 요소`.
    - goals 4개(백틱 금지): 문서 검색에 걸리지 않는 이유와 contents에서 찾는 법 설명 / contents를 그대로 넣을 때와 복제해 넣을 때의 결과 예측 / script가 실행되는 시점과 innerHTML로 채웠을 때 실행되지 않는 이유 설명 / append·innerHTML·textContent가 자식과 contents 중 무엇을 바꾸는지, tr이 남는 조건을 구분.
    - prerequisites: `dom-manipulation`. related: `dom-manipulation`, `script-async-defer`, `dom-tree-nodes`, `live-html-collection`, `event-propagation-delegation`, `event-handler-scope`.
    - simplifications: Chromium 실측과 근거 표준(2026-12-23 사본) / "contents"는 template contents를 줄인 말 / 제외 목록(1절) / cloneNode·프래그먼트·문맥 파싱은 DOM 조작 개념, innerHTML로 넣은 script는 script의 async와 defer 개념 / 파서 규칙은 본문에 적은 입력에 한정 / HTML의 template 요소만 다룸(SVG 안의 template 제외) / addEventListener·click()·onclick·onerror는 결과를 보이는 도구이고 이벤트 전파와 위임, 이벤트 핸들러 어트리뷰트의 스코프 개념에서 다룸, click()으로 만든 이벤트는 isTrusted가 false / console과 DOM API는 호스트 API.
    - references: HTML 표준 `scripting.html#the-template-element`, `#template-contents`, `#appropriate-template-contents-owner-document`, `#prepare-the-script-element`, `parsing.html#appropriate-place-for-inserting-a-node`, `parsing.html#parsing-main-intemplate`, `webappapis.html#getting-the-current-value-of-the-event-handler`, `images.html#update-the-image-data`, `dynamic-markup-insertion.html#the-innerhtml-property`, DOM 표준 `#concept-node-clone`, `#dom-document-importnode`, `#concept-node-adopt`, MDN ko `Web/HTML/Reference/Elements/template`, `Web/API/HTMLTemplateElement`, `Web/API/Document/importNode`(모두 200과 앵커 확인).
  - `tables.ts`: `resultRows`(6행, 출력 줄을 ` / `로 이음), `targetRows`(부록 비교 표 13행: 식, 자식 칸, contents 칸).
- 이유: 직전 브라우저 개념(`inner-text`)과 같은 구성. 시뮬레이터는 단계가 짧아 두지 않는다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t template-element` 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/template-element/content.mdx`.
- 변경:
  - 도입 2문단: `hidden`인 `div` 안의 `p`는 `document.querySelectorAll('.x')`에 걸리는데 template 안에 적은 `p`는 걸리지 않는다(예제 1의 `1`). 한 문장 답(파서가 그 요소를 template의 자식이 아니라 template contents에 넣고, contents는 문서와 이어지지 않은 별도의 트리다) → 전제 링크.
  - `## 동작 원리`
    1. `### template 안에 적은 것은 자식이 아니라 contents다` — 인용 1개, `t.content`가 돌려주는 `DocumentFragment`. contents의 부모는 `null`, `isConnected`는 `false`. `querySelectorAll`은 부른 노드의 후손만 찾으므로 `document`에서도 `t`에서도 걸리지 않고 `t.content`에서 걸린다. `display: none`이 이유가 아니다: 기본 스타일이 template을 숨기는 것은 맞지만 숨긴 요소도 검색에 걸리고, template을 `display: block`으로 바꿔도 contents는 그려지지 않는다(확인용).
    2. `### contents는 복제해서 넣는다` — `cloneNode(true)`와 `append`. contents 자신을 넣으면 프래그먼트의 자식이 옮겨져 contents가 빈다(DOM 조작 링크). `t.cloneNode()`처럼 template을 얕게 복제하면 복제본의 contents가 비어 있고, `true`를 주면 contents도 복제된다(확인용). contents 안의 template은 복제해 넣어도 그 안쪽은 여전히 contents다(확인용).
    3. `### contents는 다른 문서에 속한다` — 노드 문서(ownerDocument), 문서마다 하나, browsing context 없음(`defaultView`가 `null`), 인용 1개. 지금 문서의 요소에 넣으면 adopt로 노드 문서가 바뀐다(그 요소가 문서에 연결되어 있지 않아도 바뀐다). `cloneNode`는 원본의 노드 문서, `importNode`는 부른 문서에 속한 복제본을 만들고 둘 다 문서에 넣지는 않는다(예제 4).
    4. `### script는 문서에 연결될 때 실행된다` — 파싱 때는 prepare가 연결 검사에서 끝나 실행 표시(already started)가 켜지지 않는다. 복제는 prepare를 부르지 않고 그 값(false)을 이어받는다. 문서에 연결될 때 prepare가 다시 불려 그 `append` 안에서 실행된다. innerHTML로 채운 것은 파서가 already started를 켜고 복제가 그 값을 이어받아 실행되지 않는다(예제 3, script-async-defer 링크).
    5. `### 비활성의 뜻은 대상마다 다르다` — script는 연결이 조건이고, img와 마크업으로 적은 `onclick`은 노드 문서가 조건이다. img는 노드 문서가 활성 문서가 될 때까지 기다린다(`cloneNode` 복제본은 지금 문서의 요소에 넣은 뒤에야 error, 처음부터 지금 문서에 속한 `importNode` 복제본은 넣기 전에도 진행). contents에 마크업으로 적은 `onclick`은 노드 문서에 browsing context가 없어 `click()`해도 실행되지 않는다. 연결되지 않은 `div`에 넣기만 해도 둘은 동작하고 script는 실행되지 않는다. `addEventListener`로 단 리스너는 contents 안에서도 실행된다(확인용). 이벤트는 링크만.
    6. `### append는 자식에, innerHTML은 contents에` — 비교 표(예제 5). 문서에 있는 template의 자식으로 넣은 요소는 문서에 연결되어 검색에 걸리고, script면 그 자리에서 실행된다. 문서에 없는 template의 자식은 걸리지 않는다(확인용). `innerHTML`과 `outerHTML`은 직렬화 규칙이 contents를 쓴다. "innerHTML만 contents를 다룬다"고 쓰지 않는다(`t.content`를 거치는 것, `outerHTML`, 복제도 contents를 다룬다). 표준은 template의 자식을 콘텐츠 모델 위반이라고 적는다.
    7. `### 첫 시작 태그가 파싱 방식을 정한다` — "in template" 규칙. `div`의 tr은 무시되고 template의 tr은 남으며 `table`과 달리 tbody를 만들지 않는다. 앞에 `p`가 있으면 in body가 되어 tr이 무시된다(예제 6). `p`는 예일 뿐이다(`col`이 앞이면 `col`만 남는다). 앞의 글자와 `style`은 방식을 정하지 않는다(확인용). DOM 조작의 문맥 파싱 링크.
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz. 선택지는 부록 모델에서 고른다. 예제 3은 3A·3B·3C·3D, 예제 4는 4A·4B·4C·4D, 나머지는 전부. 정답 위치를 섞는다.
  - `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(24개 모두) → `### 흔한 오해` Callout 4개: "template 안의 요소는 숨겨져 있어서 못 찾는다" / "template 안의 script는 실행되지 않는다" / "template.append로 내용을 채운다" / "template 안에는 무엇을 적어도 그대로 남는다".
- 주의사항: contents를 "복사"로 설명하지 않는다("복제" 사용). "비활성"을 원인으로 쓰지 말고 대상마다 표준 단계를 적는다. 표준 절 번호 금지. 인용은 문장 전체. "template 안"은 마크업으로 적은 것(contents)인지 자식인지 매번 밝힌다. "넣을 때"의 조건을 대상마다 나눠 쓴다: script는 "문서에 연결될 때", img·`onclick`·노드 문서는 "지금 문서의 요소에 넣을 때". 끼운 문장 뒤 지시어 재확인. MDX의 `{`·`<`와 firstProseLine의 밑줄·별표 주의. 표는 `rows.map`으로 그린다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과.

### 3. 개념 테스트
- 대상: `app/concepts/template-element/concept.test.ts`(`inner-text/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용).
- 변경: 메타 조건 / 퀴즈 정답 = expectedOutput, 선택지 = 모델 출력 / 오답 모델 24개가 부록 출력과 같고 실제와 다름 / strict 접두 동일 / 비교 표 13행을 Chromium에서 실행해 두 칸과 열 머리(자식, contents)까지 대조 / 확인용 코드(부록)와, 그 결과를 적은 본문 문장이 함께 있는지 대조 / 표준 인용 문자열 / 본문이 가리키는 행 번호 / 금지 표현(`복사`, `아무것도 실행되지 않`, `innerHTML만`; Callout과 PredictQuiz 제외) / 본문 링크 ⊂ related.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 독립인 실행은 몇 개씩 묶는다. 직전 개념에서 남긴 빈틈(본문 값과 표의 열 라벨을 바꿔도 통과)을 반복하지 않는다.
- 완료 조건: `npx vitest run app/concepts/template-element` 통과. 표의 한 칸과 본문의 확인용 결과 하나를 일부러 바꾸면 실패하는지 확인하고 되돌린다.

### 4. 연결·순위·등록
- 대상: `app/concepts/dom-manipulation/meta.ts`, 2절 고정 테스트 목록, `docs/content-guide.md`.
- 변경:
  - `dom-manipulation/meta.ts`: "template과 Shadow DOM, XML 문서는 다루지 않고 예제는" → "template은 template 요소 개념에서 다룹니다. Shadow DOM과 XML 문서는 다루지 않고 예제는" / "importNode와 adoptNode(다른 문서)는 다루지 않습니다." → "adoptNode(다른 문서)는 다루지 않습니다. importNode는 template 요소 개념에서 다룹니다." / "문서에 연결되지 않은 img나 template 안의 img에서의 동작은 다루지 않습니다." → "문서에 연결되지 않은 img에서의 동작은 다루지 않습니다. template 안의 img는 template 요소 개념에서 다룹니다." / `related`에 `template-element`.
  - 124→125, 98 이상 순위 +1, 새 pager 블록(98/125, 이전 `/concepts/dom-manipulation`, 다음 `REALM_PATH`), 이웃 두 블록의 href, `TEMPLATE_ELEMENT_PATH`, a11y 케이스 `template 요소`, responsive 가로 스크롤 케이스, build-output describe, content-guide 경로 목록.
- 주의사항: `ConceptPager.test.tsx`의 124 두 줄을 빠뜨리지 않는다(반복 실수). 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept app/concepts/dom-manipulation tests/content-integrity.test.ts` 통과, `grep -rn "/ 124" tests/e2e app` 0건.

### 5. 전체 검증과 브라우저 확인
- 대상: 전체. 변경 없음(검증만). 로드맵 문서 갱신과 reviewedAt은 마무리 때 한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(3묶음으로 나누고 다른 검사와 동시에 돌리지 않는다). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "template-element|template 요소|홈 학습 순서 보기"`(공통 코드를 바꾸지 않으므로 관련 e2e만).
- 브라우저: `/concepts/template-element`를 데스크톱과 375px·다크 모드로 열어 비교 표가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크, 콘솔 오류 0을 확인한다.
- 회귀: `/concepts/dom-manipulation`의 다음 링크와 단순화 목록 문장, `/concepts/realm`의 이전 링크.

## 5. 추가 개선 후보
- `script-async-defer`의 "innerHTML로 넣은 script는 실행되지 않는다" 절에서 새 페이지로 가는 링크(검토를 마친 본문이라 이번 범위에서 뺀다).

## 부록
### 예제 원문과 출력

#### 예제 1: `contents.html`

출력: `1 / 0 1 / 0 1`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div hidden><p class="x">가</p></div>
<template id="t"><p class="x">나</p></template>
<script>
const t = document.getElementById('t');
console.log(document.querySelectorAll('.x').length);
console.log(t.childNodes.length, t.content.childNodes.length);
console.log(t.querySelectorAll('.x').length, t.content.querySelectorAll('.x').length);
</script>
</body>
</html>
```

#### 예제 2: `clone.html`

출력: `4 2 / 6 0 / 6 0`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<ul id="list"></ul>
<template id="t"><li>가</li><li>나</li></template>
<script>
const list = document.getElementById('list');
const t = document.getElementById('t');
list.append(t.content.cloneNode(true));
list.append(t.content.cloneNode(true));
console.log(list.children.length, t.content.children.length);
list.append(t.content);
console.log(list.children.length, t.content.children.length);
list.append(t.content.cloneNode(true));
console.log(list.children.length, t.content.children.length);
</script>
</body>
</html>
```

#### 예제 3: `script.html`

출력: `start / cloned / run / appended / end`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<template id="t"><script>console.log('run');</script></template>
<script>
const t = document.getElementById('t');
console.log('start');
const copy = t.content.cloneNode(true);
console.log('cloned');
document.body.append(copy);
console.log('appended');
t.innerHTML = t.innerHTML;
document.body.append(t.content.cloneNode(true));
console.log('end');
</script>
</body>
</html>
```

#### 예제 4: `owner-document.html`

출력: `false true true / true false / true true / true false`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<template id="t"><p>가</p></template>
<template id="u"><p>나</p></template>
<script>
const t = document.getElementById('t');
const u = document.getElementById('u');
const inert = t.content.ownerDocument;
console.log(inert === document, inert === u.content.ownerDocument, inert.defaultView === null);
const p = t.content.cloneNode(true).firstChild;
console.log(p.ownerDocument === inert, p.isConnected);
document.body.append(p);
console.log(p.ownerDocument === document, p.isConnected);
const q = document.importNode(t.content, true).firstChild;
console.log(q.ownerDocument === document, q.isConnected);
</script>
</body>
</html>
```

#### 예제 5: `children.html`

출력: `1 1 1 / <p class="x">가</p> / 1 2 / 0 2`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<template id="t"><p class="x">가</p></template>
<script>
const t = document.getElementById('t');
const p = document.createElement('p');
p.className = 'x';
t.append(p);
console.log(t.childNodes.length, t.content.childNodes.length, document.querySelectorAll('.x').length);
console.log(t.innerHTML);
t.innerHTML = '<i>나</i><i>다</i>';
console.log(t.childNodes.length, t.content.childNodes.length);
t.textContent = '';
console.log(t.childNodes.length, t.content.childNodes.length);
</script>
</body>
</html>
```

#### 예제 6: `table-row.html`

출력: `1 / <tr><td>1</td></tr> / <p>가</p>1 / <tr><td>1</td></tr>`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="d"><tr><td>1</td></tr></div>
<template id="t"><tr><td>1</td></tr></template>
<template id="u"><p>가</p><tr><td>1</td></tr></template>
<table><tbody id="rows"></tbody></table>
<script>
for (const id of ['d', 't', 'u']) {
  console.log(document.getElementById(id).innerHTML);
}
const rows = document.getElementById('rows');
rows.append(document.getElementById('t').content.cloneNode(true));
console.log(rows.innerHTML);
</script>
</body>
</html>
```

### 오답 모델 (예제를 고쳐 Chromium에서 실행한 출력)

| 모델 | 규칙 | 만드는 법 | 출력 |
| - | - | - | - |
| 1A | 숨겨져서 못 찾는다(보통 자식) | `<template>`을 `hidden`인 `div`로, `content`는 자기 자신, 문서 검색은 그려진 것만 | `0 / 1 1 / 1 1` |
| 1B | 자식인데 문서 검색만 건너뛴다 | 위와 같되 문서 검색에서 `t`의 후손을 뺀다 | `1 / 1 1 / 1 1` |
| 1C | 문서 검색이 contents도 찾는다 | 문서 검색 수에 contents의 수를 더한다 | `2 / 0 1 / 0 1` |
| 1D | 쓰기 전까지 글자로 둔다 | contents를 마크업 글자 하나로 바꾼다 | `1 / 0 1 / 0 0` |
| 2A | contents를 넣어도 남는다 | `append(t.content)`를 복제본으로 | `4 2 / 6 2 / 8 2` |
| 2B | 프래그먼트 자신이 자식 하나가 된다 | 넣는 것을 새 `div` 하나로 | `2 2 / 3 2 / 4 2` |
| 2C | cloneNode도 원본을 옮긴다 | `cloneNode(true)`를 뺀다 | `2 0 / 2 0 / 2 0` |
| 3A | 파싱할 때 실행된다 | `<template>`을 `div`로, `content`는 자기 자신 | `run / start / cloned / appended / end` |
| 3B | 넣어도 실행되지 않는다 | 처음에 `t.innerHTML = t.innerHTML` | `start / cloned / appended / end` |
| 3C | 복제할 때 실행된다 | 복제 직후 넣었다 뺀다 | `start / run / cloned / appended / end` |
| 3D | innerHTML로 다시 채워도 실행된다 | `t.innerHTML = t.innerHTML`을 뺀다 | `start / cloned / run / appended / run / end` |
| 3E | 넣은 뒤 나중에 실행된다 | 첫 `append`를 `setTimeout` 안으로 | `start / cloned / appended / end / run` |
| 4A | contents도 지금 문서에 속한다 | `inert`와 `u.content.ownerDocument`를 `document`로, `p`는 `importNode`로 | `true true false / true false / true true / true false` |
| 4B | template마다 문서가 따로 있다 | `u.content.ownerDocument`를 새 문서로 | `false false true / true false / true true / true false` |
| 4C | cloneNode 복제본은 지금 문서에 속한다 | `p`를 `importNode`로 | `false true true / false false / true true / true false` |
| 4D | importNode가 문서에 넣는다 | `importNode` 뒤에 `append` | `false true true / true false / true true / true true` |
| 4E | 넣어도 노드 문서가 그대로다 | 넣기 전 `ownerDocument`를 비교 | `false true true / true false / false true / true false` |
| 5A | append가 contents에 넣는다 | `t.content.append(p)` | `0 2 0 / <p class="x">가</p><p class="x"></p> / 0 2 / 0 2` |
| 5B | innerHTML이 자식을 읽고 쓴다 | 자식의 `outerHTML`을 읽고 `replaceChildren`으로 쓴다 | `1 1 1 / <p class="x"></p> / 2 1 / 0 1` |
| 5C | textContent가 contents를 비운다 | `t.content.textContent = ''` | `1 1 1 / <p class="x">가</p> / 1 2 / 1 0` |
| 5D | template의 자식도 검색에 안 걸린다 | 검색에서 template의 후손을 뺀다 | `1 1 0 / <p class="x">가</p> / 1 2 / 0 2` |
| 6A | div처럼 파싱한다 | `div`에서 파싱한 결과를 contents에 넣는다 | `1 / 1 / <p>가</p>1 / 1` |
| 6B | 적은 그대로 남는다 | `u`의 contents에 `p`와 `tr`을 직접 만든다 | `1 / <tr><td>1</td></tr> / <p>가</p><tr><td>1</td></tr> / <tr><td>1</td></tr>` |
| 6C | table처럼 tbody를 만든다 | `table`에서 파싱한 결과를 넣는다 | `1 / <tbody><tr><td>1</td></tr></tbody> / <p>가</p><tbody><tr><td>1</td></tr></tbody> / <tbody><tr><td>1</td></tr></tbody>` |

치환 코드는 부록 끝 "실행한 코드 원문"에 있다. 테스트로 옮길 때 같은 치환을 쓴다.

### 비교 표 (`<b class="x">안</b>`을 적은 template의 자식에 `<b class="x">자</b>`를 append한 뒤)

열은 `식`, `자식`, `contents`. 읽기는 결과에 든 글자가 있는 열에 그 글자를, 쓰기는 `새`를 넣은 뒤 각 열의 글자를 적는다.

| 식 | 자식 | contents |
| - | - | - |
| `t.childNodes` | 자 | - |
| `t.content.childNodes` | - | 안 |
| `t.querySelectorAll('.x')` | 자 | - |
| `t.content.querySelectorAll('.x')` | - | 안 |
| `document.querySelectorAll('.x')` | 자 | - |
| `t.innerHTML` 읽기 | - | 안 |
| `t.outerHTML` 읽기 | - | 안 |
| `t.textContent` 읽기 | 자 | - |
| `t.append(새)` | 자새 | 안 |
| `t.content.append(새)` | 자 | 안새 |
| `t.innerHTML = '<i>새</i>'` | 자 | 새 |
| `t.textContent = '새'` | 새 | 안 |
| `t.insertAdjacentHTML('beforeend', '<i>새</i>')` | 자새 | 안 |

### 확인용 코드의 결과 (Chromium)

- 중첩: `<p>a</p><template><p>b</p></template>`을 contents로 가진 `t`를 복제해 넣으면 `document.querySelectorAll('p').length`는 1. `t.cloneNode().content.childNodes.length`는 0, `t.cloneNode(true)`는 2.
- 이벤트: `<b onclick="…">`에 리스너를 달고 contents 안에서 `click()`하면 리스너만 실행된다. 복제본을 넣고 `click()`하면 `onclick`이 실행된다(복제본에는 리스너가 없다).
- 이미지: `<img src="" onerror="…">`의 `cloneNode` 복제본은 100ms를 기다려도 error가 없고 `append` 뒤에 난다. `importNode` 복제본은 넣지 않아도 100ms 안에 난다.
- 자식 script: `t.content.append(script)`는 실행되지 않고 `t.append(script)`는 그 자리에서 실행된다.
- 표시: `t.style.display = 'block'` 뒤 `t.offsetHeight`는 0, `document.querySelector('p')`는 `null`.
- 파싱: `가<tr><td>1</td></tr>`과 `<style></style><tr><td>1</td></tr>`은 그대로 남는다. `<td>1</td>`은 template에서 남고 `div`에서는 `1`.
- `document.createElement('template')`에 `innerHTML = '<tr><td>1</td></tr>'`을 넣으면 `childNodes.length`는 0, `content.firstChild.nodeName`은 `TR`.
- 선언적 Shadow DOM(제외 근거): `<div><template shadowrootmode="open">…</template></div>`를 파싱하면 문서에 template 요소가 0개다.
- 연결되지 않은 `div`에 복제본을 append: img의 error가 나고(`isConnected`는 `false`), `click()`하면 `onclick`이 실행되며, script는 실행되지 않다가 그 `div`를 문서에 넣을 때 실행된다.
- 문서에 없는 template의 자식 `p`: `document.querySelectorAll('p').length`가 0이고, template을 문서에 넣으면 1.
- `<col><tr><td>1</td></tr>`은 `<col>`만 남는다.

### 실행한 코드 원문

`doc(마크업, 스크립트)`는 마크업 뒤에 `const t = document.getElementById('t');`로 시작하는 `<script>`를 둔 문서를 만든다. `E`는 `</script>`다.

```js
nested:doc('<template id="t"><p>a</p><template><p>b</p></template></template>',`document.body.append(t.content.cloneNode(true)); console.log(document.querySelectorAll('p').length, t.cloneNode().content.childNodes.length, t.cloneNode(true).content.childNodes.length)`),
listener:doc('<template id="t"><b onclick="console.log(\'attr\')">x</b></template>',`const b = t.content.firstChild; b.addEventListener('click', () => console.log('listener')); b.click(); console.log('--'); const k=t.content.cloneNode(true).firstChild; document.body.append(k); k.click();`),
img:doc('<template id="t"><img src="" onerror="console.log(\'error\')"></template>',`const a = t.content.cloneNode(true); setTimeout(() => { console.log('append'); document.body.append(a); }, 100);`),
imgimport:doc('<template id="t"><img src="" onerror="console.log(\'error\')"></template>',`const a = document.importNode(t.content, true); setTimeout(() => { console.log('100ms'); }, 100);`),
childscript:doc('<template id="t"></template>',`const mk=(x)=>{const s=document.createElement('script'); s.textContent="console.log('"+x+"')"; return s}; t.content.append(mk('contents')); console.log('1'); t.append(mk('child')); console.log('2')`),
display:doc('<template id="t"><p>a</p></template>',`t.style.display='block'; console.log(t.offsetHeight, t.innerText==='', document.querySelector('p'))`),
textfirst:doc('<template id="t">가<tr><td>1</td></tr></template>',`console.log(t.innerHTML)`),
styfirst:doc('<template id="t"><style></style><tr><td>1</td></tr></template>',`console.log(t.innerHTML)`),
td:doc('<template id="t"><td>1</td></template><div id="d"><td>1</td></div>',`console.log(t.innerHTML, document.getElementById('d').innerHTML)`),
byid:doc('<template id="t"><p id="in">a</p></template>',`console.log(document.getElementById('in'), t.content.getElementById('in').textContent)`),
create:doc('',`const n=document.createElement('template'); n.innerHTML='<tr><td>1</td></tr>'; console.log(n.childNodes.length, n.content.firstChild.nodeName)`),
shadow:doc('<div id="h"><template shadowrootmode="open"><p>a</p></template></div>',`console.log(document.querySelectorAll('template').length)`),
afterempty:doc('<template id="t"><p>a</p></template>',`document.body.append(t.content); console.log(t.content.childNodes.length, t.innerHTML==='', document.querySelectorAll('p').length)`),
detachedImg:doc('<template id="t"><img src="" onerror="console.log(\'error\')"></template>',`const a=t.content.cloneNode(true); const d=document.createElement('div'); setTimeout(()=>{console.log('div에 append'); d.append(a); setTimeout(()=>console.log('연결', d.isConnected),50)},50)`),
detachedClick:doc('<template id="t"><b onclick="console.log(\'attr\')">x</b></template>',`const d=document.createElement('div'); d.append(t.content.cloneNode(true)); d.firstChild.click(); console.log(d.isConnected, d.firstChild.ownerDocument===document)`),
detachedScript:doc(`<template id="t"><script>console.log('run')${E}</template>`,`const d=document.createElement('div'); d.append(t.content.cloneNode(true)); console.log('div'); document.body.append(d); console.log('end')`),
detachedTemplate:doc('',`const n=document.createElement('template'); const p=document.createElement('p'); n.append(p); console.log(document.querySelectorAll('p').length); document.body.append(n); console.log(document.querySelectorAll('p').length)`),
col:doc('<template id="t"><col><tr><td>1</td></tr></template>',`console.log(t.innerHTML)`),
outer:doc('<div id="w"><template id="t"><b>안</b></template></div>',`console.log(document.getElementById('w').innerHTML)`),
```

오답 모델의 치환(`rep`은 모든 자리를 바꾸고, 없으면 오류를 낸다):

```js
const DEF=`const t = document.getElementById('t');`
// template을 보통 요소로 바꾸고 content가 자기 자신을 가리키게 한다
const plain=(s,extra='')=>rep(s.replace(/<template id="t">([\s\S]*?)<\/template>/,'<div id="t"'+extra+'>$1</div>'),[DEF,DEF+`\nObject.defineProperty(t, 'content', { get() { return t; } });`])
const c=read('contents'),l=read('clone'),s=read('script'),o=read('owner-document'),h=read('children'),r=read('table-row')
const DQ="document.querySelectorAll('.x').length"
const M={
'1A':rep(plain(c,' hidden'),[DQ,"[...document.querySelectorAll('.x')].filter((e) => e.getClientRects().length > 0).length"]),
'1B':rep(plain(c,' hidden'),[DQ,"[...document.querySelectorAll('.x')].filter((e) => !t.contains(e)).length"]),
'1C':rep(c,[DQ,DQ+" + t.content.querySelectorAll('.x').length"]),
'1D':rep(c,[DEF,DEF+"\nt.content.replaceChildren(t.innerHTML);"]),
'2A':rep(l,['list.append(t.content);','list.append(t.content.cloneNode(true));']),
'2B':rep(l,['list.append(t.content.cloneNode(true));',"list.append(document.createElement('div'));"],['list.append(t.content);',"list.append(document.createElement('div'));"]),
'2C':rep(l,['t.content.cloneNode(true)','t.content']),
'3A':plain(s),
'3B':rep(s,["console.log('start');","t.innerHTML = t.innerHTML;\nconsole.log('start');"]),
'3C':rep(s,["const copy = t.content.cloneNode(true);","const copy = t.content.cloneNode(true).firstChild;\ndocument.body.append(copy);\ncopy.remove();"]),
'3D':rep(s,['t.innerHTML = t.innerHTML;\n','']),
'3E':rep(s,['document.body.append(copy);','setTimeout(() => document.body.append(copy));']),
'4A':rep(o,['const inert = t.content.ownerDocument;','const inert = document;'],['u.content.ownerDocument','document'],['const p = t.content.cloneNode(true).firstChild;','const p = document.importNode(t.content, true).firstChild;']),
'4B':rep(o,['u.content.ownerDocument',"document.implementation.createHTMLDocument('')"]),
'4C':rep(o,['t.content.cloneNode(true)','document.importNode(t.content, true)']),
'4D':rep(o,['const q = document.importNode(t.content, true).firstChild;','const q = document.importNode(t.content, true).firstChild;\ndocument.body.append(q);']),
'4E':rep(o,['document.body.append(p);','const before = p.ownerDocument;\ndocument.body.append(p);'],['p.ownerDocument === document','before === document']),
'5A':rep(h,['t.append(p);','t.content.append(p);']),
'5B':rep(h,['console.log(t.innerHTML);','console.log([...t.children].map((e) => e.outerHTML).join(\'\'));'],["t.innerHTML = '<i>나</i><i>다</i>';","t.replaceChildren(document.createElement('i'), document.createElement('i'));"]),
'5C':rep(h,["t.textContent = '';","t.content.textContent = '';"]),
'5D':rep(h,[DQ,"[...document.querySelectorAll('.x')].filter((e) => !e.closest('template')).length"]),
'6A':rep(r,["for (const id of","for (const id of ['t', 'u']) {\n  const e = document.getElementById(id);\n  const d = document.createElement('div');\n  d.innerHTML = id === 't' ? '<tr><td>1</td></tr>' : '<p>가</p><tr><td>1</td></tr>';\n  e.content.replaceChildren(...d.childNodes);\n}\nfor (const id of"]),
'6B':rep(r,["for (const id of","document.getElementById('u').content.replaceChildren(...['p', 'tr'].map((n) => document.createElement(n)));\ndocument.getElementById('u').content.firstChild.textContent = '가';\ndocument.getElementById('u').content.lastChild.innerHTML = '<td>1</td>';\nfor (const id of"]),
'6C':rep(r,["for (const id of","for (const id of ['t', 'u']) {\n  const e = document.getElementById(id);\n  const d = document.createElement('table');\n  d.innerHTML = id === 't' ? '<tr><td>1</td></tr>' : '<p>가</p><tr><td>1</td></tr>';\n  e.content.replaceChildren(...d.childNodes);\n}\nfor (const id of"]),
}
```

## 변경 이력
- 2026-12-23 (리뷰 지적): 본문 세 곳을 고침. 승인된 요구사항과 0번은 그대로이고 표준·실행과 맞지 않던 서술을 바로잡은 것이라 재승인 없이 진행 — 영향 단계 2·3
  - 2절 "in template" 사실에 빠진 것: Chromium 156은 `base`·`basefont`·`bgsound`·`noframes`·`title`이 앞에 오면 표준과 달리 뒤의 `tr`을 버린다(실측). 본문에 차이를 밝힘
  - script의 조건은 "지금 문서"에 연결되는 것. `createHTMLDocument('')` 문서에 연결하면 `isConnected`는 `true`이지만 실행되지 않음(실측)
  - `shadowrootmode` 서술을 문서 파싱으로 좁힘. `innerHTML`로 넣으면 보통 template으로 남음(실측 1개)
- 2026-12-23 (사용자가 전달한 검토): 본문 5곳과 단순화 문장 2곳을 고침. 승인된 요구사항은 그대로 — 영향 단계 2·3
  - script의 조건을 "지금 문서"에서 "browsing context가 있는 문서에 연결"로 바로잡음(표준의 scripting is disabled 정의, iframe 문서에서 실행됨을 실측). `createHTMLDocument` 문서에 넣은 script는 already started가 켜진 뒤 끝나므로 지금 문서로 옮겨도 실행되지 않음(실측)
  - img 실험을 `onerror` 대신 `addEventListener`로 바꿈(핸들러 검사와 분리). 결과는 같음: `cloneNode` 0회, `importNode` 1회, 연결되지 않은 `div` 1회
  - contents 안에 적은 `template`은 자신의 contents와 노드 문서가 같다는 문장 추가, `display: none`인 요소의 후손, 정적 `NodeList`, "다시 부릅니다" 정정
  - 다섯 태그의 표준 불일치를 확인한 버전(Chromium 156, Chrome 159)을 단순화에 적음
- 2026-12-23 (사용자가 전달한 재검토): 연결되지 않은 `div`에 넣은 script의 경로 설명을 고침. "연결 검사에서 끝난다"가 아니라 post-connection steps가 실행되지 않아 prepare가 불리지 않음(DOM 표준 insert 단계로 확인) — 영향 단계 2

## 구현 진행

- baseline (2026-12-23, `c664360`): tsc 오류 0 / lint 경고 0 / format 통과 / vitest 238개 파일 10,277개 통과
- 작업 전 미커밋: `.gitignore`(사용자 변경, 건드리지 않음)
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록 원문과 byte 단위로 같음, `examples.test.ts -t template-element` 6개 통과, tsc·eslint·prettier 통과
- [x] 2. 본문 — `content-integrity`·`result-tables` 1,956개 통과, 표준 인용 11개가 사본과 글자까지 같음(메인 대조), 행 번호·모델 값 대조
  - 직렬화 인용은 계획의 `dynamic-markup-insertion.txt:909`(XML 문서 경로) 대신 HTML 직렬화 알고리즘(`parsing.txt:5143`)을 쓰고 references에 더함
  - 메인이 문장 9곳을 한 줄씩 다듬음(주어, 과잉 일반화, 표의 행별 실행)
- [x] 3. 개념 테스트 — 22개 통과(3회), 본문·표 변형 12개(메인 4, 작업자 8)가 각각 실패하고 복원 확인, 설명 문단의 값도 `expectedOutput`과 묶음
- [x] 4. 연결·순위·등록 — 순위 99건을 메인이 다시 계산해 불일치 0, `/ 124` 0건
- [x] 5. 전체 검증과 브라우저 확인(리뷰 수정 전) — tsc·lint·format 통과, vitest 239개 파일 10,318개, `test:build` 953개, navigation e2e 16개·새 페이지 e2e 8개 통과. 데스크톱·375px 다크 모드에서 표 스크롤, 퀴즈 6개, 이전/다음, 콘솔 오류 0 확인
- 리뷰 1차(Sonnet 2명: 정확성·요구사항 / 실패 경로): High 3 (수정, 단계 2·3) · Low 5 (보고)
  - High: Chromium이 표준과 다른 다섯 태그를 숨긴 서술 / script 조건의 "지금 문서" 누락 / `shadowrootmode` 서술의 과잉 일반화
  - Low: `content.mdx` 앞에 `p`가 있을 때 "글자 1만 남습니다"가 `p`도 사라진 것처럼 읽힐 수 있음
  - Low: `content.mdx` "img와 onclick은 … 넣기만 해도 동작합니다"는 복제본 기준. contents 안에서 이미 `click()`한 원본을 옮기면 Chromium에서 `onclick`이 실행되지 않음(실측)
  - Low: `meta.ts` "onclick은 결과를 보이는 도구로만"이 본문(조건을 설명함)과 덜 맞음
  - Low: 파서의 삽입 위치 규칙(appropriate place)이 본문에 없고 참고 자료에만 있음
  - Low: `concept.test.ts` 결과 표의 예제 이름·칸 순서, 퀴즈 해설의 선택지 순서, 행 번호와 출력 줄의 짝, 일부 확인용 입력 마크업은 테스트와 묶이지 않음(메인·리뷰어가 손으로 대조)
- 재리뷰(메인): High 3건 해소. 수정 뒤 tsc·lint·format 통과, vitest 239개 파일 10,320개, `test:build` 953개, e2e 16개·8개 통과. 변형 2개(태그 목록 맞바꿈, `isConnected`)도 검출
- 검수 가이드: `.claude/review/template-element-2026-12-23.md`
- 사용자 검토 반영 뒤 재검증: tsc·lint·format 통과, vitest 239개 파일 10,323개, `test:build` 953개, e2e 16개·8개 통과, 375px 화면 확인. 개념 테스트 27개, 변형 2개 검출
  - 첫 전체 실행에서 `dom-exception`·`form-named-access`의 브라우저 종료(`afterAll`)가 10초를 넘겨 실패했고, 같은 묶음을 단독으로 다시 실행해 통과(이번 변경과 무관, 병렬 부하)
- 재검토 반영 뒤 재검증: tsc·lint·format 통과, vitest 239개 파일 10,323개(한 번에 통과), `test:build` 953개, e2e 16개·8개 통과
- 승인 시점 상태 (2026-12-23):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/dom-manipulation/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/template-element/

 .gitignore                                   |   1 +
 app/components/concept/ConceptPager.test.tsx |   4 +-
 app/concepts/dom-manipulation/meta.ts        |   7 +-
 app/lib/concepts.test.ts                     |   6 +-
 docs/content-guide.md                        |   2 +-
 tests/build/build-output.test.ts             |  17 ++
 tests/e2e/a11y.spec.ts                       |   8 +
 tests/e2e/helpers.ts                         |   1 +
 tests/e2e/navigation.spec.ts                 | 225 ++++++++++++++-------------
 tests/e2e/responsive.spec.ts                 |  14 +-
 10 files changed, 170 insertions(+), 115 deletions(-)
신규 app/concepts/template-element/ 11개 파일 1,628줄
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, `dom-manipulation`의 `meta.ts` 연결, 순위·등록). 달라진 점(`변경 이력` 참고):
  - Chromium이 표준과 다르게 처리하는 다섯 태그(`base`·`basefont`·`bgsound`·`noframes`·`title`)를 본문과 단순화 목록에 확인한 버전과 함께 밝힘.
  - script의 실행 조건을 "문서에 연결"에서 "browsing context가 있는 문서에 연결"로 좁히고, `createHTMLDocument` 문서에 넣은 script는 옮겨도 실행되지 않는다는 문장을 더함.
  - img 실험을 `onerror` 대신 `addEventListener`로 바꾸고, 중첩 template의 노드 문서를 더함.
  - reviewedAt 2026-12-23 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 3건(본문 서술) 수정·재리뷰 통과. 전달받은 검토 6건과 재검토 1건 모두 반영. 남긴 Low 5건은 보고한 뒤 최종 승인으로 그대로 둠.

### 후속 작업
- [ ] 로드맵 14의 3번 사용자 정의 요소 계획(시작 전 사용자 확인)
- [ ] (선택) 남긴 Low 5건: "글자 1만 남습니다"의 읽힘, img·`onclick` 문장의 복제본 기준, `meta.ts`의 도구 문장, 파서 삽입 위치 규칙, 결과 표의 예제 이름·퀴즈 해설 순서 대조
- [ ] (선택) `script-async-defer`의 innerHTML script 절에서 이 페이지로 가는 링크

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 표준과 다른 Chromium 동작을 숨기지 않고 태그 다섯 개를 모두 적음 — 표준은 `title` 같은 태그가 앞에 와도 뒤의 `tr`을 남기지만 Chromium 156과 Chrome 159는 버린다. 표준 규칙만 적으면 따라 해 본 독자의 결과가 달라진다.
- [Claude 판단] `shadowrootmode` 설명을 문서 파싱으로 좁힘 — `innerHTML`로 넣으면 보통 template으로 남는 것을 실행으로 확인했다.
- [무검토 승인] 제목을 "template 안에 적은 요소는 왜 document.querySelector로"로 바꿈 — 코드로 template의 자식에 넣은 요소는 찾을 수 있고, contents에서 검색하면 적은 요소도 찾을 수 있어 가제는 넓었다.
- [무검토 승인] innerHTML로 채운 script, img·`onclick`·클릭 리스너의 조건 차이, `cloneNode`와 `importNode`의 차이를 범위에 넣음 — "template 안에서는 아무것도 실행되지 않는다"는 오해를 막는다.
- [무검토 승인] 사용자 정의 요소, 선언적 Shadow DOM, `for` 어트리뷰트를 뺌 — 첫째는 로드맵 14의 3번에서 다룰 수 있다. 시뮬레이터 없이 결과 표와 비교 표로 보인다.
- script 조건의 browsing context, 연결되지 않은 `div`에서 prepare가 불리지 않는 경로, img 실험의 분리, 중첩 template, `display: none`인 요소의 후손 — 사용자가 전달한 검토로 반영.

#### 배경지식
- 파서는 template 안의 노드를 template의 자식이 아니라 template contents(`DocumentFragment`)의 끝에 넣는다. contents는 문서와 이어지지 않은 별도의 트리다.
- contents의 노드 문서는 browsing context가 없는 별도의 문서다. 다른 문서의 요소에 넣으면 adopt로 노드 문서가 바뀐다.
- script는 연결된 노드에만 실행되는 post-connection steps가 prepare를 부르고, already started가 켜진 script는 다시 실행되지 않는다. 복제본은 이 값을 이어받는다.
- 파서의 "in template" 모드는 처음 나오는 시작 태그로 다음 파싱 방식을 정한다.

#### 확인 질문
1. `hidden`인 `div` 안의 `p`는 `document.querySelectorAll`에 걸리는데 template 안에 적은 `p`는 왜 걸리지 않는가?
   <details><summary>답</summary>숨김은 이유가 아니다. 파서가 `p`를 template의 자식이 아니라 contents에 넣고, contents는 문서의 후손이 아니다. `t.content`에서 검색하면 걸린다(content.mdx 도입과 첫 절, 예제 1).</details>
2. 마크업으로 적은 template의 script는 복제해 문서에 넣으면 실행되는데, `innerHTML`로 채운 script는 왜 실행되지 않는가?
   <details><summary>답</summary>`innerHTML`을 처리하는 프래그먼트 파서가 already started를 켜고 복제본이 그 값을 이어받는다. 마크업으로 적은 script는 연결되지 않은 채 남아 그 값이 꺼져 있다(content.mdx "script는…" 절, 예제 3).</details>
3. 복제본을 연결되지 않은 `div`에 넣으면 img와 `onclick`은 동작하는데 script는 왜 실행되지 않는가?
   <details><summary>답</summary>img와 `onclick`은 노드 문서가 조건이라 지금 문서의 `div`에 넣는 것으로 충분하다. script는 연결되지 않아 post-connection steps가 실행되지 않고 prepare가 불리지 않는다. already started도 켜지지 않아 나중에 그 `div`를 문서에 넣으면 실행된다(content.mdx의 script 절과 비활성 절).</details>
4. `t.append(p)`로 넣은 `p`와 `t.innerHTML`로 넣은 `p`는 문서 검색에서 어떻게 다른가?
   <details><summary>답</summary>`append`는 template의 자식에 넣으므로 template이 문서에 있으면 걸린다. `innerHTML`은 contents를 바꾸므로 걸리지 않는다(예제 5, 비교 표).</details>
5. template 안의 `tr`은 언제 남고 언제 사라지는가?
   <details><summary>답</summary>`tr`이 처음 나오는 시작 태그면 표 본문 방식으로 파싱해 남는다. 앞에 `p`가 있으면 in body 방식이 되어 뒤의 `tr` 태그가 무시된다. `style`이나 글자는 방식을 정하지 않는다. 표준과 Chromium이 다른 태그 다섯 개는 본문에 따로 적었다(예제 6).</details>
