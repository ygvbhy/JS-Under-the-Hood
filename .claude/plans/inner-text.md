# innerText와 textContent(inner-text) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-22
- 기준: `main` @ `f34d50c`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "innerText와 textContent: innerText는 왜 display:none인 후손의 글자를 뺄까"가 학습 순서 93번째(전체 123개)로 추가됩니다. 앞은 "HTML 어트리뷰트와 DOM 프로퍼티", 뒤는 "form 컨트롤의 이름 접근"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - textContent는 후손의 글자를 그대로 잇고, innerText는 화면에 그려지는 모습을 따라 글자를 모읍니다. 그래서 display:none인 후손의 글자가 빠지고, CSS로 대문자가 된 글자는 대문자로 나옵니다.
  - 읽는 요소 자신이 그려지지 않으면(자신이 display:none이거나 문서에서 떼어 낸 경우) innerText는 textContent와 같은 값을 돌려줍니다. 이때는 숨긴 글자도 나옵니다.
  - "안 보이면 빠진다"는 아닙니다. opacity: 0인 글자는 나오고, visibility: hidden인 글자는 빠지며, 그 안에서 다시 visible로 바꾼 글자는 나옵니다.
  - 그려지고 숨김(visibility) 상태가 아닌 블록은 앞뒤에 줄바꿈 1개, p는 2개를 요구합니다(블록인 p는 1개와 2개를 함께 요구합니다). 이어진 요구는 더하지 않고 가장 큰 값만 남으며, 결과의 맨 앞과 맨 뒤에서는 사라집니다.
  - 연속 공백은 한 칸으로 접히고, 읽는 요소의 맨 앞과 맨 끝 공백은 없어집니다. white-space: pre이면 글자 안의 공백과 줄바꿈이 그대로 나옵니다.
  - innerText에 줄바꿈이 든 글자를 넣으면 br 요소가 생기고, textContent에 넣으면 글자 노드 하나가 됩니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, 두 프로퍼티를 비교하는 표(12행), 흔한 오해 4개를 둡니다.
- 93번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 개념 페이지의 본문과 예제. innerText를 "다루지 않는다"고 미뤄 둔 문장이 없습니다.
- 사이트 공통 화면과 공통 코드.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 제목을 로드맵 가제의 "display:none 요소의 글자"에서 "display:none인 후손의 글자"로 바꿨습니다. display:none인 요소 자신에게서 읽으면 글자가 빠지지 않기 때문입니다.
- 주소는 `/concepts/inner-text`입니다.
- 로드맵에서 정하기로 한 두 가지: innerText에 값을 넣는 동작은 넣고, outerText는 뺍니다.
- 속도 차이(innerText를 읽으면 레이아웃 계산이 필요하다는 이야기)는 표준이 적지 않아 쓰지 않습니다.
- textContent를 설명하는 "DOM 트리와 노드 종류" 페이지에 새 페이지로 가는 링크를 넣을 수 있지만, 검토를 마친 본문이라 이번에는 넣지 않습니다.
- 표준과 Chromium의 결과가 다른 경우(읽는 요소 자신이 display: contents)는 예제에서 빼고, 다루지 않는다고 밝힙니다.
- 표의 칸 사이에 탭이 들어가는 것과 textarea의 글자가 빠지는 것은 비교 표에서 한 행씩만 보입니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "보이는 글자만 돌려준다"는 흔한 설명은 틀립니다(opacity: 0, 그려지지 않는 요소 자신). 문장마다 어떤 조건인지 한정합니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 결과 표·비교 표 데이터를 만듭니다.
2. 본문 — 동작 원리 9개 절, 예제·퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 표의 값과 본문 설명을 Chromium 실행으로 확인하고, 틀린 설명으로는 같은 결과가 나오지 않는지도 확인합니다.
4. 순위·등록 — 밀린 학습 순서 번호를 맞추고 새 페이지를 화면 검사 목록에 넣습니다.
5. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 모두 실행하고 화면을 확인합니다.

**규모**: 파일 약 19개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (일반화 위험, 표준과 Chromium의 차이, 원인 귀속)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 13의 5번(`.claude/plans/concept-roadmap-extras-13.md` 개념 목록 5행, "계획 때 확인할 것" 5번)을 새 개념 페이지로 쓴다.
  - WHATWG HTML의 get the text steps·rendered text collection steps로 설명하고, Chromium 실측과 표준 단계를 함께 쓴다.
  - `dom-tree-nodes`의 textContent 절을 링크하고 다시 설명하지 않는다.
  - 폰트·폭에 따라 달라지는 값이 출력에 섞이지 않게 한다.
- 유지할 동작: 공통 코드, 다른 개념의 본문·예제·메타.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 밝힘): outerText, 읽는 요소 자신이 display: contents인 경우(표준과 Chromium이 다름), select·option의 특례, details·content-visibility, 표의 행 사이 줄바꿈 규칙 세부, 줄 끝 공백·soft hyphen 규칙 세부, 가상 요소의 content, CSS를 쓰지 않는 사용자 에이전트, Selection의 문자열 변환, 성능.

## 2. 사실과 추정
### 사실
- 표준 사본(2026-12-22 받음): `/private/tmp/claude-502/s/454145310216/scratchpad/it/spec/dom.html`, `rendering.html`. 앵커: `dom.html#the-innertext-idl-attribute`, `#get-the-text-steps`, `#rendered-text-collection-steps`, `#rendered-text-fragment`, `rendering.html#being-rendered`, `rendering.html#hidden-elements`.
  - 읽기(get the text steps): 요소가 being rendered가 아니면 descendant text content를 돌려준다. 아니면 자식마다 rendered text collection steps를 돌려 문자열과 required line break count의 목록을 만들고, 빈 문자열을 빼고, 앞뒤 끝의 count를 빼고, 이어진 count는 그중 최댓값만큼의 LF로 바꿔 잇는다.
  - rendered text collection steps(순서대로): ① 자식들의 결과를 먼저 모은다(items) ② computed visibility가 visible이 아니면 items를 돌려준다 ③ being rendered가 아니면 items를 돌려준다 ④ Text 노드면 CSS 텍스트 박스마다 white-space 처리와 text-transform을 적용한 글자 ⑤ br이면 LF 문자열 ⑥ table-cell이 행의 마지막이 아니면 TAB ⑦ table-row가 마지막이 아니면 LF ⑧ p 요소면 앞뒤에 2 ⑨ used display가 block-level 또는 table-caption이면 앞뒤에 1(float·absolute 포함).
  - ②가 자식을 모은 뒤라 hidden 안의 visible 후손이 남는다. display:none은 후손에도 박스가 없어 후손의 Text 노드가 ③에서 빈 목록을 돌려준다(되살릴 수 없다). 판정은 Text 노드마다 하므로 display: contents인 후손은 박스가 없어도 안의 글자가 나온다(③의 주석 "items can be non-empty due to 'display:contents'.", 실측 `"가나다"`).
  - being rendered: "if it has any associated CSS layout boxes, SVG layout boxes, or some equivalent in other styling languages." 표준은 화면 밖에 있다는 것만으로 being rendered가 아니게 되지는 않는다고 적는다.
  - script·style 등은 사용자 에이전트 스타일(`rendering.html#hidden-elements`)이 display: none이라 빠진다. textarea의 글자가 빠지는 근거는 같은 절의 비규범 주석(textarea 등 대체 요소의 후손은 CSS 박스가 없다)이다. 표준의 읽기 단계에 script를 따로 빼는 규칙은 없다(실측: `<script style="display: block">`의 글자는 innerText에 나온다).
  - 쓰기(set the inner text steps): 값을 rendered text fragment로 바꿔 모든 자식을 바꾼다. LF·CR·CRLF마다 br, 나머지는 Text 노드. HTML로 해석하지 않는다.
  - innerText는 HTMLElement에 있다(SVG 요소·Text 노드에서는 undefined, 실측). textContent는 Node에 있다.
- 실측 환경: Playwright Chromium 156.0.8078.4. 예제 6개 출력과 오답 모델 출력은 부록. `<script>` 첫 줄에 `"use strict";`를 붙여도 출력이 같다.
- 표준과 Chromium 차이(실측): 요소 자신이 display: contents이면 박스가 없어 표준은 descendant text content(`가나c`)인데 Chromium은 `가C`. → 제외.
- 기존 페이지 겹침(`grep -rn "innerText|outerText|text-transform|display: none" app/concepts` 결과 innerText 0건): `dom-tree-nodes/content.mdx`의 절 "nodeValue와 textContent"·"textContent 대입은 HTML이 아니다"(string replace all) → 링크만 한다.
- 장 순서: `for…of`(iterable-for-of 310)·`getElementById`(live-html-collection 360) 앞. **뒤 순서**: `element.style`(classlist-style 375), `remove()`(dom-manipulation 377), `JSON.stringify`(json 420) → simplifications와 related로 밝힌다.
- 순위: 현재 122개, order 371 앞은 92개 → 새 개념 93번째/123. 이전 `html-attribute-dom-property`(370), 다음 `form-named-access`(372).
- 고정 테스트: `tests/e2e/navigation.spec.ts`(카드 수·마지막 순위·`/ 122`·순위 배열·`:1086`·`:1110` 근처의 두 이웃 블록), `tests/e2e/responsive.spec.ts:2600`, `app/lib/concepts.test.ts:104·111·112`, `app/components/concept/ConceptPager.test.tsx:18·28`, `tests/build/build-output.test.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/helpers.ts`, `docs/content-guide.md`(9절 경로 목록 끝).
- 홈 '객체' 검색: 새 title·summary·tags에 '객체'를 쓰지 않아 27개 그대로이고, 순위 배열에서 93 이상만 +1(102→103, 103→104, 113→114, 118→119).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/inner-text/examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`(`form-named-access/route.tsx`와 같은 내용).
- 현재: 없음.
- 변경:
  - 예제는 부록 원문 그대로. runtime `browser`, id는 파일명, expectedOutput은 부록 출력.
  - `meta.ts`: slug `inner-text`, title은 0번대로, category `browser`, order 371, reviewedAt `null`(마무리 때 그날 날짜).
    - summary: `textContent는 후손의 글자를 그대로 잇고, innerText는 그려지는 모습대로 모읍니다. 숨긴 글자, 대문자 변환, 줄바꿈, 공백이 달라지는 이유와 그려지지 않는 요소에서는 둘이 같은 이유를 HTML 표준과 Chromium으로 확인합니다.`(160자 이하 확인)
    - tags: `innerText`, `textContent`, `display: none`, `visibility`, `opacity`, `text-transform`, `white-space`, `being rendered`, `줄바꿈`, `br`, `HTMLElement`.
    - goals 4개(백틱 금지): 숨긴 후손·text-transform에 따른 두 값의 차이 예측 / 읽는 요소 자신이 그려지지 않을 때 둘이 같은 이유 / opacity·visibility·display의 차이와 줄바꿈 개수·공백 예측 / innerText와 textContent에 줄바꿈이 든 문자열을 넣은 결과의 차이.
    - prerequisites: `dom-tree-nodes`. related: `dom-tree-nodes`, `classlist-style`, `dom-manipulation`, `json`.
    - simplifications: 실행 환경(Chromium 실측, 근거는 HTML 표준) / "그려진다"는 표준의 being rendered를 풀어 쓴 말이고 화면에 보인다는 뜻이 아님 / 제외 목록(1절) / style 대입은 classList와 style, remove()는 DOM 조작, JSON.stringify는 JSON 개념 / textContent의 읽기·쓰기 단계는 DOM 트리와 노드 종류 개념 / console은 호스트 API. 개념 이름은 각 meta의 title과 맞춘다.
    - references: 위 앵커 6개, CSS Text 3 `https://www.w3.org/TR/css-text-3/#white-space-processing`(앵커 확인), DOM 표준 `#dom-node-textcontent`, MDN `HTMLElement/innerText`(ko 200 확인), MDN `Node/textContent`(ko 200 확인).
  - `tables.ts`: `resultRows`(6행, 출력 줄을 ` / `로 이음), `compareRows`(부록 비교 표 12행).
- 이유: 직전 개념들과 같은 구성. 시뮬레이터는 두지 않는다(로드맵 "표 + 퀴즈").
- 완료 조건: `npx vitest run tests/examples.test.ts -t inner-text` 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/inner-text/content.mdx`.
- 변경:
  - 도입 2문단: 같은 요소의 textContent `"보임숨김abc"`와 innerText `"보임ABC"`를 묻고, 한 문장 답(표준이 innerText를 그려지는 박스에서 글자를 모으는 단계로 정했고 display:none인 후손에는 박스가 없다) → 전제 링크.
  - `## 동작 원리`
    1. `### textContent는 노드를, innerText는 그려진 결과를 읽는다` — textContent는 `dom-tree-nodes` 링크 한 문장. "그려진다"(being rendered: 연결된 CSS 레이아웃 박스가 있음)를 정의하고 화면에 보인다는 뜻이 아니라고 밝힌다.
    2. `### display: none인 후손의 글자는 빠진다` — display: none인 요소는 후손까지 박스가 없어 그 안의 Text 노드가 글자를 내놓지 않는다(③). 판정은 요소가 아니라 Text 노드마다 한다("그려지지 않는 후손은 빠진다"로 일반화하지 않는다, display: contents 반례). text-transform은 ④(예제 1). script가 빠지는 원인은 사용자 에이전트 스타일의 display: none이고, display를 block으로 바꾸면 script의 글자도 나온다(비교 표의 script 행, 확인용 코드).
    3. `### 읽는 요소 자신이 그려지지 않으면 textContent와 같다` — 첫 단계 인용 `If element is not being rendered or if the user agent is a non-CSS user agent, then return element's descendant text content.`(예제 2). 자신이 display:none / 조상이 display:none / 문서에 없음.
    4. `### 안 보이는 것과 그려지지 않는 것은 다르다` — opacity는 단계에 없음, visibility는 ②, 자식을 먼저 모으므로 visible 후손은 남음. 자신이 hidden이면 박스는 있으므로 첫 단계에 걸리지 않아 textContent를 돌려주지 않는다. visible로 바꾼 후손이 없는 예제 3의 c는 `""`다.
    5. `### 줄바꿈은 블록이 1개, p가 2개를 요구하고 이어지면 큰 값만 남는다` — ⑧⑨와 최댓값·끝 제거. ②③에서 끝난 요소(visibility: hidden, display: none)는 이 단계에 닿지 않아 줄바꿈도 남기지 않는다(확인용 코드). 블록은 태그 이름이 아니라 display로 정해지고, visibility 단계까지 지난 p는 display가 inline이어도 2개이며(확인용 코드) margin과 무관하다. "블록 사이"로 좁히지 않는다(글자와 블록 사이에도 생긴다). br은 count가 아니라 LF 문자열이라 끝에서도 남는다(예제 4).
    6. `### 공백은 CSS의 white-space를 따른다` — ④(예제 5). 접을 수 있는 연속 공백은 한 칸이 되고, 줄 처음의 것과 블록의 마지막 줄이나 br로 끝나는 줄의 끝에 있는 것은 없어진다(폭 때문에 접힌 줄의 끝 공백은 남는다). pre이면 글자 안의 공백과 줄바꿈이 그대로다(블록 후손이 있으면 그 줄바꿈은 따로 들어간다). 폭이 좁아 화면에서 접힌 줄은 줄바꿈이 되지 않는다(확인용 코드).
    7. `### 대입하면 줄바꿈이 br이 된다` — 쓰기 단계, HTML로 해석하지 않음, 넣은 뒤 textContent로 읽으면 줄바꿈이 없음(br은 Text 노드가 아님)(예제 6). 떼어 낸 요소에서 쓰고 읽으면 줄바꿈이 사라진다는 것(확인용 코드).
    8. `### 두 프로퍼티 비교` — 비교 표(`<Wide>`, region aria-label).
    9. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록과, 도구로만 쓴 것의 링크(classlist-style, dom-manipulation, json).
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz(정답과 부록 오답 모델 출력, 줄은 ` / `). 예제 4의 선택지는 4A·4B·4C·4G이고 나머지 모델은 결과와 이유에서 배제한다. 다른 예제는 부록 모델 전부를 선택지로 쓴다. MDX와 meta의 JS 문자열에서는 출력의 `\n`을 `\\n`으로 쓴다.
  - `## 결과와 이유`: 결과 표 → 예제별 줄 번호 원인 → `### 흔한 오해` Callout 4개: "innerText는 화면에 보이는 글자만 돌려준다" / "display:none 요소의 innerText는 빈 문자열이다" / "innerText의 줄바꿈은 소스의 줄바꿈이다" / "innerText에 넣은 문자열은 HTML로 해석된다".
- 주의사항: "보이는"과 "그려진"을 섞지 않는다. "복사" 금지. 표준 절 번호 금지. 인용은 문장 전체. 끼운 문장 뒤 지시어 재확인. MDX 작은따옴표·`{`·`<` 주의. 결과 표의 결과 칸은 `whitespace-pre-wrap`(`set-methods/content.mdx:257` 방식), 비교 표의 세 칸은 `<code>`로 그려 연속 공백을 보존한다. 두 표 모두 `rows.map`으로 그린다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과.

### 3. 개념 테스트
- 대상: `app/concepts/inner-text/concept.test.ts`(`form-named-access/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용).
- 변경: 메타 조건('객체' 검색 비해당 포함) / 퀴즈 선택지는 `runInNewContext`로 평가해 읽고(`string-escapes/concept.test.ts:381` 방식) 정답 = expectedOutput / 부록 모델 함수 `T`의 기본 옵션 출력이 실제와 같음(모델 자체 검증) / 오답 모델 22개가 부록 출력과 같고 실제와 다르며 퀴즈에 쓴 모델은 선택지와 일치 / strict 접두 동일 / 비교 표 12행을 Chromium에서 실행 대조 / 확인용 코드(부록) / 금지 표현(`복사`, `보이는 글자만`, `script를 (제외|빼는) 규칙이 있`) — Callout·PredictQuiz 제외 / related는 정한 4개이고 본문 링크의 slug는 모두 related 또는 자기 자신에 있음 / 표준 인용 문자열 / 본문이 가리키는 줄 번호.
- 주의사항: reviewedAt 값을 테스트로 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고, 서로 독립인 모델은 몇 개씩 묶어 동시에 실행한다(실행마다 새 context라 섞이지 않는다).
- 완료 조건: `npx vitest run app/concepts/inner-text` 통과.

### 4. 순위·등록
- 대상: 2절 고정 테스트 목록과 `docs/content-guide.md`.
- 변경: 122→123, 93 이상 순위 +1, 새 pager 블록(93/123, 이전 `HTML_ATTRIBUTE_DOM_PROPERTY_PATH`, 다음 `FORM_NAMED_ACCESS_PATH`), 이웃 두 블록의 href, `INNER_TEXT_PATH`, a11y 케이스 `innerText와 textContent`, responsive 가로 스크롤 케이스, build-output describe, content-guide 경로 목록.
- 주의사항: 순위는 order 정렬로 다시 계산해 대조한다. ConceptPager.test.tsx의 122 두 곳을 빠뜨리지 않는다(반복 실수).
- 완료 조건: 5단계의 e2e 명령 통과.

### 5. 전체 검증과 브라우저 확인
- 대상: 전체.
- 변경: 없음(검증만). 로드맵 문서 갱신과 reviewedAt은 마무리 때 한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적(동시에 실행 가능): `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`. 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "inner-text|innerText와 textContent|홈 학습 순서 보기"`(공통 코드를 바꾸지 않으므로 관련 e2e만).
- 브라우저: `/concepts/inner-text`를 375px·다크 모드로 열어 비교 표가 페이지가 아니라 표 안에서 스크롤되는지, 퀴즈 6개를 키보드로 풀 수 있는지, 이전/다음 링크가 맞는지, 콘솔 오류가 없는지 확인한다.
- 회귀: `/concepts/html-attribute-dom-property`의 다음 링크와 `/concepts/form-named-access`의 이전 링크.

## 5. 추가 개선 후보
- `dom-tree-nodes`의 "nodeValue와 textContent" 절에 새 페이지로 가는 링크 한 문장(검토를 마친 본문을 바꾸는 일이라 이번 범위에서 뺀다).

## 부록
### 예제 원문

#### 예제 1: `rendered.html`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="box">보임<span style="display: none">숨김</span><b style="text-transform: uppercase">abc</b></div>
<script>
const box = document.getElementById('box');
console.log(JSON.stringify(box.textContent));
console.log(JSON.stringify(box.innerText));
box.children[0].style.display = 'inline';
console.log(JSON.stringify(box.innerText));
</script>
</body>
</html>
```

#### 예제 2: `not-rendered.html`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="box">겉<span style="display: none">속<i style="display: none">더 속</i></span></div>
<script>
const box = document.getElementById('box');
const span = box.children[0];
console.log(JSON.stringify(box.innerText));
console.log(JSON.stringify(span.innerText));
box.remove();
console.log(JSON.stringify(box.innerText));
</script>
</body>
</html>
```

#### 예제 3: `invisible.html`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="a">가<span style="opacity: 0">나</span>다</div>
<div id="b">가<span style="visibility: hidden">나<b style="visibility: visible">다</b></span></div>
<div id="c" style="visibility: hidden">가</div>
<script>
for (const id of ['a', 'b', 'c']) {
  console.log(JSON.stringify(document.getElementById(id).innerText));
}
</script>
</body>
</html>
```

#### 예제 4: `line-breaks.html`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="a"><div>가</div><div>나</div><p>다</p><div>라</div></div>
<div id="b">가<span style="display: block">나</span><div style="display: inline">다</div><p style="margin: 0">라</p></div>
<div id="c">가<br>나<br></div>
<script>
for (const id of ['a', 'b', 'c']) {
  console.log(JSON.stringify(document.getElementById(id).innerText));
}
</script>
</body>
</html>
```

#### 예제 5: `white-space.html`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="box">
  가   나
  <b>다</b>
</div>
<script>
const box = document.getElementById('box');
console.log(JSON.stringify(box.textContent));
console.log(JSON.stringify(box.innerText));
box.style.whiteSpace = 'pre';
console.log(box.innerText === box.textContent);
</script>
</body>
</html>
```

#### 예제 6: `set-text.html`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<div id="box"></div>
<script>
const box = document.getElementById('box');
box.textContent = '가\n나';
console.log(box.childNodes.length, JSON.stringify(box.innerText));
box.innerText = '가\n나';
console.log(box.childNodes.length, box.children.length);
console.log(JSON.stringify(box.innerText), JSON.stringify(box.textContent));
</script>
</body>
</html>
```

### 예제 출력(Chromium 156, 한 줄에 하나)
1. `"보임숨김abc"` / `"보임ABC"` / `"보임숨김ABC"`
2. `"겉"` / `"속더 속"` / `"겉속더 속"`
3. `"가나다"` / `"가다"` / `""`
4. `"가\n나\n\n다\n\n라"` / `"가\n나\n다\n\n라"` / `"가\n나\n"`
5. `"\n  가   나\n  다\n"` / `"가 나 다"` / `true`
6. `1 "가 나"` / `3 1` / `"가\n나" "가나"`

### 오답 모델
예제 1~5는 예제 원문의 `X.innerText`를 아래 식으로 바꿔 실행한다. `T`는 표준 단계를 흉내 낸 함수이고 `T(X, {})`는 예제 1~5에서 실제와 같은 출력을 낸다.

| 모델 | 치환 | 출력 |
| - | - | - |
| 1A textContent와 같다 | `X.textContent` | `"보임숨김abc"` ×3 |
| 1B 숨긴 것만 뺀다 | `{noCase:1}` | `"보임숨김abc"` / `"보임abc"` / `"보임숨김abc"` |
| 2A 읽는 요소가 그려지지 않으면 빈 문자열이다 | `{selfEmpty:1}` | `"겉"` / `""` / `""` |
| 2B 자신은 보지 않고 후손만 뺀다 | `{always:1}` | `"겉"` / `"속"` / `"겉"` |
| 2C textContent와 같다 | `X.textContent` | `"겉속더 속"` / `"속더 속"` / `"겉속더 속"` |
| 3A 안 보이면 뺀다 | `{opacity:1}` | `"가다"` / `"가다"` / `""` |
| 3B display만 본다 | `{noVis:1}` | `"가나다"` / `"가나다"` / `"가"` |
| 3C hidden이면 통째로 뺀다 | `{visTree:1}` | `"가나다"` / `"가"` / `""` |
| 4A 줄바꿈을 넣지 않는다 | `{noBreak:1}` | `"가나다라"` / `"가나다라"` / `"가\n나\n"` |
| 4B 겹치면 더한다 | `{sum:1}` | `"가\n\n나\n\n\n\n다\n\n\n\n라"` / `"가\n나\n다\n\n\n라"` / 실제와 같음 |
| 4G 뒤의 값이 이긴다 | `{last:1}` | `"가\n나\n\n다\n라"` / 실제와 같음 / 실제와 같음 |
| 4H 앞의 값이 이긴다 | `{first:1}` | `"가\n나\n다\n\n라"` / `"가\n나\n다\n라"` / 실제와 같음 |
| 4C p도 1개 | `{pOne:1}` | `"가\n나\n다\n라"` / `"가\n나\n다\n라"` / 실제와 같음 |
| 4D 태그 이름으로 정한다 | `{tagBlock:1}` | 실제와 같음 / `"가나\n다\n\n라"` / 실제와 같음 |
| 4E p의 2개는 margin 때문이다 | `{pMargin:1}` | 실제와 같음 / `"가\n나\n다\n라"` / 실제와 같음 |
| 4F br도 겹침 규칙을 따른다 | `{brReq:1}` | 실제와 같음 / 실제와 같음 / `"가\n나"` |
| 5A 공백은 그대로다 | `{noSpace:1}` | 1행 / 1행과 같은 값 / `true` |
| 5B 앞뒤만 자른다 | `X.textContent.trim()` | 1행 / `"가   나\n  다"` / `false` |
| 5C CSS와 상관없이 언제나 접는다 | `{collapse:1}` | 1행 / 실제와 같음 / `false` |
| 6A innerText 대입도 텍스트 하나 | `box.innerText = ` → `box.textContent = ` | `1 "가 나"` / `1 0` / `"가 나" "가\n나"` |
| 6B textContent도 br을 줄바꿈으로 읽는다 | 마지막 줄의 `box.textContent` → `box.innerText` | `1 "가 나"` / `3 1` / `"가\n나" "가\n나"` |
| 6C 텍스트 노드의 줄바꿈도 그대로 읽힌다 | 첫 출력 줄의 `box.innerText` → `box.textContent` | `1 "가\n나"` / `3 1` / `"가\n나" "가나"` |

```js
const css=(e,p)=>getComputedStyle(e)[p];
function T(root,o={}){ // o: 규칙 빼기/바꾸기
  const block=e=>o.tagBlock?['DIV','P'].includes(e.tagName):css(e,'display')==='block';
  const out=[];
  const walk=n=>{ if(n.nodeType===3){let s=n.data;const p=n.parentElement;
      if(!o.noVis&&css(p,'visibility')==='hidden')return; if(o.opacity&&css(p,'opacity')==='0')return;
      if(o.collapse||!o.noSpace&&css(p,'whiteSpace')!=='pre'){s=s.replace(/\s+/g,' ')}
      if(!o.noCase&&css(p,'textTransform')==='uppercase')s=s.toUpperCase(); out.push(s);return}
    if(n.nodeType!==1)return; if(css(n,'display')==='none'||n.style.display==='none')return;
    if(o.visTree&&css(n,'visibility')==='hidden')return;
    if(n.tagName==='BR'){out.push(o.brReq?1:'\n');return}
    const q=n.tagName==='P'?(o.pMargin?(parseFloat(css(n,'marginTop'))>0?2:1):o.pOne?1:2):block(n)?1:0;
    if(q&&!o.noBreak)out.push(q); for(const c of n.childNodes)walk(c); if(q&&!o.noBreak)out.push(q)};
  if(!o.always&&!root.getClientRects().length)return o.selfEmpty?'':root.textContent;
  for(const c of root.childNodes)walk(c);
  const r=out.filter(x=>x!==''); while(typeof r[0]==='number')r.shift(); while(typeof r.at(-1)==='number')r.pop();
  let s='',run=0; for(const x of r){if(typeof x==='number'){run=o.sum?run+x:o.last?x:o.first?run||x:Math.max(run,x)}else{s+='\n'.repeat(run)+x;run=0}}
  if(o.collapse||!o.noSpace&&css(root,'whiteSpace')!=='pre')s=s.replace(/^ +/,'').replace(/ +$/,'');
  return s}
```

### 비교 표(12행, `<div id=x>` 안에 넣고 읽은 값, Chromium 실측)
| 안에 든 것 | textContent | innerText |
| - | - | - |
| `가<span style="display: none">나</span>` | `"가나"` | `"가"` |
| `가<script>나</script>` | `"가나"` | `"가"` |
| `가<span style="visibility: hidden">나</span>` | `"가나"` | `"가"` |
| `가<span style="opacity: 0">나</span>` | `"가나"` | `"가나"` |
| `<span style="text-transform: uppercase">abc</span>` | `"abc"` | `"ABC"` |
| `<div>가</div><div>나</div>` | `"가나"` | `"가\n나"` |
| `<p>가</p><p>나</p>` | `"가나"` | `"가\n\n나"` |
| `가<br>나` | `"가나"` | `"가\n나"` |
| `가   나` | `"가   나"` | `"가 나"` |
| `<table><tr><td>가</td><td>나</td></tr></table>` | `"가나"` | `"가\t나"` |
| `가<!-- 나 -->` | `"가"` | `"가"` |
| `가<textarea>나</textarea>` | `"가나"` | `"가"` |

### 확인용 코드(실측)
- 떼어 낸 div에 `innerText = '가\n나'` 뒤 읽기: `"가나"`, 자식 3개.
- `x.innerText = '<i>가</i>'` 뒤 `x.children.length`: 0.
- `'a\r\nb\rc'` 대입: 텍스트 a, BR, b, BR, c.
- `<script style="display: block">나</script>`: innerText에 나온다(`"가\n나"`).
- 조상이 display: none인 요소: innerText가 textContent와 같다.
- `<svg><text>a</text></svg>`의 `typeof svg.innerText`와 Text 노드의 `typeof t.innerText`: `undefined`.
- `가<div style="visibility: hidden">나</div>다`: `"가다"`. 같은 자리의 `<p style="visibility: hidden">`도 `"가다"`.
- `가<p style="display: inline">나</p>다`: `"가\n\n나\n\n다"`.
- `가<span style="display: contents">나</span>다`: `"가나다"`.
- `<div style="width: 1px">가 나 다</div>`: `"가 나 다"`.
- `<div style="white-space: pre">가<div>나</div></div>`: `"가\n나"`.
- 화면 밖(`position: absolute; left: -9999px`) 글자: innerText에 나온다.

## 변경 이력
- 2026-12-22 (리뷰 지적): 0번과 본문의 "줄 앞뒤 공백은 없어진다"가 표준과 달라(폭 때문에 접힌 줄의 끝 공백은 남음, 실측 `가 나 다`) 조건을 좁힘. "그려지는 p는 inline이어도 2개"를 visibility 단계까지 지난 p로 한정. 확인용 코드 `가 <br> 나` → `"가\n나"` 추가 — 영향 단계 1·2·3. 페이지 구성·예제·범위는 그대로라 재승인 없이 진행.
- 2026-12-22 (사용자가 전달한 외부 검토 7건): 모두 반영. 블록인 p가 표준에서 1과 2를 따로 요구하므로 모델 함수 T와 4B·4H의 값, 퀴즈 4의 선택지를 바로잡음. 확인용 코드 절차를 빈 `div`의 `innerHTML` 대입으로 고정 — 영향 단계 1·2·3.

## 구현 진행

- baseline (2026-12-22, `f34d50c`): lint 0 / format:check 통과 / typecheck 0 / npm test 236파일 10094개 통과 / test:build·e2e 미실행(직전 커밋에서 통과)
- 작업 전 미커밋: `.gitignore`
- [x] 1~4단계(개념 폴더, 표, 테스트, 순위·등록) — 예제 6개가 계획 원문과 같음(`cmp`), 학습 순서 93/123과 pager 블록을 order로 다시 계산해 대조
- [x] 5단계 전체 검증(최종 코드, 메인 실행) — lint·format:check·typecheck 0 / npm test 237파일 10177개 / test:build 939개 / e2e navigation 16개 + 새 페이지·홈 학습 순서 8개 통과. 공통 코드 변경이 없어 전체 e2e는 실행하지 않음
- 브라우저 확인(375px, 다크): 페이지 가로 넘침 없음, 비교 표만 표 안에서 스크롤(343/703), 퀴즈 6개, 키보드 선택, 이전·다음 링크, 콘솔 오류 없음
- 리뷰 1차(sub agent 2개: 정확성·요구사항 Opus, 테스트·독자 Sonnet): High 2 · Medium 4 · Low 8 → High 재리뷰 통과
  - High(수정): "줄의 처음과 끝 공백은 없어진다"가 표준·`width: 1px` 확인용 코드와 모순(본문·퀴즈 5) / "그려지는 p는 inline이어도 2개"가 `visibility: hidden`인 p와 모순
  - Medium(문장 한정과 테스트 보강이라 함께 수정): 확인용 코드의 결과값을 테스트가 대조하지 않음 / 오해 상자의 줄바꿈 출처가 전부인 것처럼 읽힘 / `b`가 id와 태그 두 뜻 / "줄바꿈을 넣지 않는 모델" 이름이 실제 치환과 다름
  - Low(함께 수정): 도입부에 대문자 변환 이유 없음, 읽기 단계가 실행되는 조건, "판정은 텍스트 노드마다", `br` 문장의 조건, `display: contents` 단정, "겹침 규칙" 용어, 1과 2의 순서, 치환 미발생 감지
  - Low(남김): `concept.test.ts` 금지 표현 `/script를 (제외|빼는) 규칙이 있/`은 어순이 바뀌면 걸리지 않음
- 승인 시점 상태(2026-12-22 16:46, 계획 문서·검수 가이드 제외): 수정 8개 파일(+163 −110) `ConceptPager.test.tsx`, `concepts.test.ts`, `docs/content-guide.md`, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts` / 신규 `app/concepts/inner-text/` 11개 파일 1027줄 / `.gitignore`(+1)는 작업 전 변경
- 외부 검토 7건 반영(2026-12-22)
  - 1 WebKit: 버그 176776이 REOPENED인 것을 확인. Safari 27.2(macOS 27.2.1)와 빌드 번호가 같은 시스템 WebKit(WKWebView)에서 직접 실행하니 예제 6개와 `margin: 0`인 p는 Chromium과 같고, 확인용 코드 2개(absolute span `"가나다"`, inline p `"가\n\n나\n다"`)가 다름. 지적의 예 대신 실측한 차이를 적고, "배제"를 표준과 Chromium으로 한정
  - 2 단계 순서 / 3 visibility 상속 / 4 "프로퍼티" 통일 / 6 확인용 코드 절차: 지적대로 수정(소스에 쓴 script는 `나 is not defined` 오류, innerHTML 대입은 오류 없음을 실행으로 확인)
  - 5 줄바꿈: CSS Text 3 4.1.3은 공백으로 바꿀지 없앨지를 "UA-defined"로 둠을 확인하고 본문과 simplifications에 반영
  - 7 블록인 p: 지적의 문장을 더하고, 같은 원인으로 틀렸던 "더하는" 모델 값(3개 → 4개)을 고침
  - 재검증(최종 코드): lint·format·typecheck 0 / npm test 10178개 / test:build 939개 / e2e 16개 + 8개 통과
- 외부 재검토 2건 반영(2026-12-22): "이 페이지가 다루지 않는 것"에 한자·가나 사이 줄바꿈 처리 추가(simplifications와 맞춤) / WebKit 버전을 "Safari 27.2(macOS 27.2.1)의 WebKit"으로 표기(둘의 빌드 번호 22625.2.8.11.9가 같음을 확인). 재검증: lint·format·typecheck 0 / npm test 10178개 / test:build 939개 / e2e 16개 + 8개 통과

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 순위·등록). 달라진 점:
  - 공백 규칙과 `p`의 조건을 표준에 맞게 좁힘(리뷰 High 2건, 변경 이력).
  - 블록인 `p`가 1과 2를 따로 요구하는 것을 설명에 더하고, 모델 4B·4H의 값과 퀴즈 4의 선택지를 고침(외부 검토 7번).
  - 확인용 코드의 절차를 빈 `div`의 `innerHTML` 대입으로 고정하고, 계획에 없던 WebKit 실측 차이 2건을 "이 페이지가 다루지 않는 것"에 적음(외부 검토 1·6번).
  - reviewedAt 2026-12-22 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 2건 수정·재리뷰 통과, Medium 4건·Low 8건도 함께 수정. 외부 검토 2회(7건, 2건) 모두 반영. 남긴 Low 1건(느슨한 금지 표현 정규식)은 사용자 승인으로 그대로 둠.

### 후속 작업
- [ ] 다음 로드맵의 범위 정하기(로드맵 13 완료)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 오답 모델을 "표준 단계를 흉내 낸 함수에서 규칙 하나만 바꾼 것"으로 만들고 Chromium에서 실행함 — 말로 추론한 오답 값은 틀리기 쉽다. 실제로 "더하는" 모델은 블록인 `p`의 1을 빠뜨려 줄바꿈이 3개로 계산되어 있었고, 표준대로면 4개다.
- [Claude 판단] WebKit 차이는 외부 검토의 예(`margin: 0`인 `p`) 대신 Safari 27.2에서 실제로 달랐던 예 2건을 적음 — 버그 보고서는 열려 있지만 그 예는 재현되지 않았다. 시스템 WebKit으로 한 번 실행한 값이라 `npm test`는 다시 확인하지 않는다.
- [Claude 판단] 확인용 코드 테스트가 Chromium 결과로 본문 문장을 만들어 대조함 — 마크업만 찾는 검사는 본문의 결과값이 틀려도 통과했다.
- [무검토 승인] 제목을 "display:none 요소"에서 "display:none인 후손"으로 바꿈 — 읽는 요소 자신이 `display: none`이면 첫 단계에서 후손의 글자를 그대로 돌려주므로 가제가 틀린 말이 된다.
- [무검토 승인] 읽는 요소 자신이 `display: contents`인 경우와 `outerText`, 성능을 뺌 — 앞의 것은 표준과 Chromium의 결과가 다를 수 있고, 성능은 표준이 적지 않는다.
- 블록인 `p`가 1에 더해 2도 요구한다는 설명, `visibility` 상속, 표준의 처리 순서, "프로퍼티" 통일, Safari 버전 표기 — 사용자가 전달한 검토로 반영.

#### 배경지식
- innerText 읽기의 첫 단계: 읽는 요소가 being rendered가 아니면 후손의 글자를 그대로 잇는다. 그려지면 자식부터 노드마다 rendered text collection steps를 실행한다.
- 노드마다의 순서: 자식 결과 모으기 → `visibility` 확인 → 그려지는지 확인 → 텍스트 노드(`white-space`, `text-transform`) → `br`은 LF 문자열 → 표의 칸과 행 → `p`는 앞뒤에 2 → 블록은 앞뒤에 1.
- 줄바꿈 요구(required line break count)는 문자가 아니라 숫자다. 이어지면 최댓값만 남고 결과의 양 끝에서는 없어진다. `br`의 LF는 문자열이라 이 정리를 받지 않는다.
- 줄 끝의 접을 수 있는 공백은 블록의 마지막 줄이나 `br`로 끝나는 줄에서만 없어진다. CSS의 처리를 innerText용으로 조금 고친 규칙이다.

#### 확인 질문
1. `display: none`인 `span` 자신에게서 `innerText`를 읽으면 왜 빈 문자열이 아닌가?
   <details><summary>답</summary>첫 단계가 읽는 요소 자신을 본다. 그려지지 않으면 후손을 따지지 않고 후손의 글자를 그대로 잇는다. 빈 문자열이라는 모델은 예제 2의 출력 2번째 줄로 배제된다(content.mdx 33행 절, 예제 2).</details>
2. `opacity: 0`인 글자는 나오고 `visibility: hidden`인 글자는 빠지는 이유는? `hidden` 안의 `visible` 후손은 왜 남는가?
   <details><summary>답</summary>읽는 단계에 `visibility` 확인은 있고 `opacity` 확인은 없다. 자식의 결과를 먼저 모은 뒤 자신의 `visibility`를 보므로, 상속을 덮어쓴 후손의 글자는 이미 모여 있다(content.mdx 41행 절, 예제 3).</details>
3. 예제 4에서 `div`와 `p` 사이의 줄바꿈이 2개인 이유는? 요구를 더한다고 생각하면 몇 개가 되는가?
   <details><summary>답</summary>`div`의 1과 `p`의 1·2가 이어지고 가장 큰 2만 남는다. 더하면 1+1+2로 4개가 된다(content.mdx 51행 절, 모델 4B).</details>
4. `<div style="width: 1px">가 나 다</div>`는 세 줄로 접히는데 왜 `"가 나 다"`인가?
   <details><summary>답</summary>폭 때문에 접힌 자리는 줄바꿈 문자가 되지 않는다. 줄 끝 공백은 블록의 마지막 줄이나 `br`로 끝나는 줄에서만 없어지므로 가운데 공백은 남는다(content.mdx 69행 절).</details>
5. `가\n나`를 `textContent`에 넣을 때와 `innerText`에 넣을 때 자식 노드는 어떻게 다른가?
   <details><summary>답</summary>`textContent`는 텍스트 노드 하나, `innerText`는 텍스트·`br`·텍스트 세 개다. 그래서 뒤의 것을 `textContent`로 읽으면 `"가나"`다(content.mdx 75행 절, 예제 6).</details>
