# FormData(form-data) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-24
- 기준: `main` @ `3f32b0d`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "FormData: 화면에 있는 입력칸인데 왜 값이 빠질까"가 학습 순서 97번째(전체 130개)로 추가됩니다. 앞은 "form 컨트롤의 이름 접근", 뒤는 "classList와 style"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - FormData는 폼(form)의 입력칸을 이름과 값의 목록으로 모읍니다. 화면에 보이는지는 보지 않습니다.
  - 사용할 수 없게 한(disabled) 입력칸, 이름(name)이 없는 입력칸, 체크하지 않은 체크박스는 빠집니다. 읽기 전용이거나 화면에서 숨겼다는 이유만으로는 빠지지 않습니다. 고르는 칸(select)은 고른 것이 있어야 들어갑니다.
  - 묶음(fieldset)을 사용할 수 없게 하면 안의 입력칸도 빠집니다. 이때 입력칸 자신의 disabled 값은 false입니다. 묶음의 첫 제목(legend) 안에 둔 입력칸은 그 묶음 때문에 빠지지는 않습니다.
  - 버튼은 빠집니다. 어느 제출 버튼을 눌렀는지 따로 알려 주면 그 버튼만 들어갑니다. 이 버튼도 이름이 없거나 사용할 수 없는 상태면 빠집니다.
  - 만든 순간의 값을 담습니다. 뒤에 입력칸을 고쳐도 그대로이고, 거꾸로도 마찬가지입니다.
  - 같은 이름이 여러 개 들어갈 수 있습니다. 일반 객체로 바꾸는 흔한 방법(Object.fromEntries)을 쓰면 마지막 값만 남습니다.
  - JSON으로 바로 바꾸면 빈 {}가 됩니다. 이름이 겹치지 않아도 그렇습니다.
  - 넣은 값은 문자열이 되거나 파일(File)이 됩니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "어떤 입력칸이 들어가나" 표(23행), 흔한 오해 4개를 둡니다.
- "URLSearchParams" 페이지가 미뤄 둔 "FormData로 만들기"를 새 페이지 링크로 바꿉니다. 그 페이지의 검토일은 그대로 둡니다.
- 97번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "URLSearchParams" 외 다른 개념 페이지의 본문.
- 사이트 공통 화면과 공통 코드. 홈 검색도 그대로입니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/form-data`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵에 없던 내용을 넣습니다. 묶음(fieldset)을 사용할 수 없게 한 경우, 만든 뒤에는 입력칸과 이어져 있지 않다는 것, 값의 타입입니다. 빠지거나 옛 값이 나오는 이유를 찾을 때 바로 만나는 문제입니다.
- 뺀 것
  - 서버로 보내는 방법과 보낼 때의 형식, 폼을 실제로 제출하는 과정.
  - 필수 입력 같은 값 검사.
  - 만드는 도중에 끼어드는 이벤트(formdata), 이미지 버튼의 좌표, 직접 만든 입력 요소.
- 표준과 Chromium이 다른 곳이 하나 있습니다. 표준은 추천 목록(datalist) 안에 둔 입력칸을 빼지만 Chromium은 넣습니다. 드문 경우라 표에는 넣지 않고 한 문장으로만 밝힙니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- 입력칸의 disabled 값만 보고 "들어간다"고 쓰면 묶음을 사용할 수 없게 한 경우에 틀립니다. 빠지는 기준을 "사용할 수 없는 상태인지"로 적습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 두 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. URLSearchParams 연결 — 미뤄 둔 항목을 새 페이지를 가리키는 문장으로 바꿉니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 23개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 15의 2번(`.claude/plans/concept-roadmap-extras-15.md` 개념 목록 2행)을 새 개념 페이지로 쓴다: 어떤 컨트롤이 항목이 되는지(`disabled`, 체크 여부, `name`, 제출 버튼), 같은 이름의 여러 값, 객체·JSON으로 바꿀 때.
- 유지할 동작: 공통 코드, `url-search-params`의 예제·표·`reviewedAt`, 다른 개념의 본문.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 9개): `fetch`로 보내기와 multipart 형식, form을 실제로 제출하는 과정, `required` 같은 제약 검증, `formdata` 이벤트, image button의 좌표, `dirname`과 `_charset_`, form-associated 사용자 정의 요소, 짝 없는 서로게이트와 줄바꿈의 정규화, 순회하면서 항목을 바꾸는 경우.

## 2. 사실과 추정
### 사실
표준 사본(2026-12-24 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/fd/spec/`(`formctl`(HTML 표준 form-control-infrastructure), `formel`(form-elements), `xhr`(XHR 표준)의 `.html`·`.txt`).
- `new FormData(form, submitter)`(XHR 표준): form이 있으면 HTML 표준의 "construct the entry list"로 항목 목록(entry list)을 만든다. submitter가 null이 아니고 제출 버튼이 아니면 TypeError, 그 form의 것이 아니면 이름이 `NotFoundError`인 DOMException. form 자리에 `null`이나 form이 아닌 요소를 주면 Web IDL 변환에서 TypeError(인수를 생략하거나 `undefined`면 빈 목록).
- "construct the entry list"(`formctl.txt`): form owner가 그 form인 submittable 요소를 트리 순서로 돈다. 다음 중 하나면 건너뛴다: datalist 조상 / disabled / submitter가 아닌 버튼 / 체크되지 않은 체크박스 / 체크되지 않은 라디오 버튼. 고른 option이 없는 select는 건너뛰는 것이 아니라 만들 항목이 없다. 이어서 `name`이 없거나 빈 문자열이면 건너뛴다. select는 선택됐고 disabled가 아닌 option마다 항목 하나. 체크박스·라디오는 `value` 어트리뷰트가 있으면 그 값, 없으면 `"on"`. 파일 입력은 고른 파일이 없으면 이름이 빈 File 하나. 나머지는 요소의 지금 값.
- "disabled"인 컨트롤(`formctl.txt`): 자신에게 `disabled` 어트리뷰트가 있거나, `disabled`인 fieldset의 후손이면서 그 fieldset의 첫 legend 자식의 후손이 아닐 때. `disabled` 프로퍼티는 자신의 어트리뷰트만 반영하므로 뒤의 경우 `false`이고 `:disabled` 선택자는 매치한다(예제 3). 첫 legend의 예외는 그 fieldset에만 적용되므로, 바깥에 disabled인 fieldset이 더 있으면 빠진다. 둘째 legend 안도 빠진다(확인용 `legends`).
- disabled와 `name` 조건은 submitter에도 적용된다. disabled이거나 `name`이 없는 버튼을 둘째 인수로 주면 오류 없이 빠진다(확인용 `disabledSubmitter`). `submit` 리스너에서 버튼을 먼저 disabled로 만든 뒤 `new FormData(form, e.submitter)`를 부르는 경우가 여기에 든다(확인용 `disabledInListener`).
- 화면에 보이는지(`display: none`, `hidden`, 닫힌 `details`)와 `readonly`는 조건에 없다(확인용 `hiddenKinds`).
- create an entry: 문자열이면 스칼라 값 문자열로, Blob이면 File이 아니거나 파일 이름을 줬을 때 새 File로 바꾼다(이름은 `"blob"` 또는 준 이름). `append`·`set`의 값은 `USVString`이나 `Blob`이라 숫자·배열·null은 문자열로 바뀌고 심벌은 TypeError다.
- 메서드(XHR 표준): `get`은 첫 값이나 null, `getAll`은 모든 값, `append`는 끝에 추가, `set`은 첫 항목을 바꾸고 나머지를 지움, `delete`는 모두 지움. 항목은 FormData 자신의 프로퍼티가 아니다(확인용 `own`). `size`는 없다.
- 표준과 Chromium의 차이: datalist 안의 입력을 표준은 건너뛰지만 Chromium 156·159는 넣는다(확인용 `datalist`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 저장소의 실제 예제 실행기(`tests/helpers/run-browser-example.ts`, `settleMs: 0`)로 돌렸고 두 버전의 예제·모델·표·확인용 결과가 같다. `'use strict'`를 붙여도 같다. 오답 모델 21개는 실제와도 서로와도 겹치지 않는다. 예제는 폼을 제출하지 않아 페이지 이동이 없다.
- 기존 페이지: `url-search-params/content.mdx:175`가 "`FormData`로 만들기, `fetch`의 `body`로 넘기기."를, `url-search-params/meta.ts:74`가 같은 문구를 미룬다. `url-search-params/concept.test.ts:269`가 related 4개를, 그 아래가 본문 링크 = related와 제외 목록 = simplifications를 고정한다. 연결할 페이지: `html-attribute-dom-property`(`value`·`checked` 프로퍼티와 어트리뷰트, `disabled`의 반영), `form-named-access`(`name`으로 컨트롤에 닿기), `iterable-for-of`(순회), `prevent-default-stop-propagation`(390, `submit` 취소), `json`(420), `url-search-params`(447), `error-handling`(470).
- 순위: 현재 129개, order 373 앞은 96개 → 97번째/130(`classlist-style`은 97→98). 이전 `form-named-access`(372), 다음 `classlist-style`(375).
- 고정 테스트: `navigation.spec.ts`(카드 수, 마지막 순위, 모든 `/ 129`, '객체' 검색 순위 배열, `form-named-access`·`classlist-style` 블록), `responsive.spec.ts`의 카드 수, `app/lib/concepts.test.ts`, `ConceptPager.test.tsx` 두 줄, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `docs/content-guide.md` 경로 목록. 새 title·summary·tags에 '객체'를 쓰지 않는다.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/form-data/`의 `examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. `app/concepts/local-storage/`(직전 브라우저 개념)가 틀이다.
- 변경:
  - 예제는 부록 원문 그대로, runtime `browser`, expectedOutput은 부록 출력. `resources` 없음.
  - `meta.ts`: slug `form-data`, title `FormData: 화면에 있는 입력칸인데 왜 값이 빠질까`, category `browser`, order 373, reviewedAt `null`.
    - summary: `new FormData(form)은 disabled이거나 name이 없는 컨트롤과 체크하지 않은 체크박스를 빼고, 화면에 보이는지는 보지 않습니다. 만든 때의 값을 담습니다. JSON.stringify하면 {}이고, Object.fromEntries는 같은 이름의 마지막 값만 남깁니다.`(160자 이하 확인)
    - tags: `FormData`, `form`, `disabled`, `name`, `fieldset`, `submitter`, `체크박스`, `File`, `폼 데이터`.
    - goals 5개(백틱 금지, "~할 수 있다"): 어떤 컨트롤이 항목이 되는지 예측 / fieldset이 disabled일 때 빠지는 컨트롤 구분 / 누른 제출 버튼을 항목에 넣기 / 만든 뒤 입력칸을 바꿨을 때의 결과 예측 / 같은 이름의 값과 File을 잃지 않고 꺼내기.
    - prerequisites: `html-attribute-dom-property`, `form-named-access`, `iterable-for-of`. related 7개(본문에서 모두 링크): `html-attribute-dom-property`, `form-named-access`, `iterable-for-of`, `prevent-default-stop-propagation`, `json`, `url-search-params`, `error-handling`.
    - simplifications: Chromium 실측(156, 159)과 근거 표준(2026-12-24 사본), 다른 브라우저 미확인 / 제외 목록 9개 / datalist의 표준·Chromium 차이 / 뒤 순서 개념 안내(제출 취소, JSON, URLSearchParams, try/catch) / FormData·File·console은 호스트 API이고 책 범위 밖.
    - references: HTML 표준 `form-control-infrastructure.html`의 `#constructing-the-form-data-set`, `#concept-fe-disabled`, `#create-an-entry`, XHR 표준 `#interface-formdata`, `#dom-formdata`, MDN ko `Web/API/FormData`, `Web/API/FormData/FormData`, `Web/HTML/Reference/Elements/fieldset`(모두 200 확인).
  - `tables.ts`: `resultRows`(6행), `controlRows`(23행, 부록). `controlRows`는 `{ label, html, entries }`이고 모두 부록의 문자열이다. 화면에는 label과 entries만 그린다. html은 테스트가 실행에 쓰고, `<form`이 들어 있으면 그대로, 아니면 `<form id="f">…</form>`으로 감싼다. entries는 실행 결과를 `x = 값`으로 적어 `, `로 이은 것이며 빈 문자열은 `빈 문자열`, 이름이 빈 File은 `이름이 빈 File`, 항목이 없으면 `항목 없음`이다.
- 이유: 직전 브라우저 개념과 같은 구성.
- 완료 조건: `npx vitest run tests/examples.test.ts -t form-data` 6개 통과(`url-search-params` 등 다른 slug가 섞이지 않는지 확인), `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/form-data/content.mdx`
- 변경:
  - 도입: 입력칸 여섯 개 가운데 셋만 들어간 예제 1. 한 문장 답(표준은 화면에 보이는지가 아니라 disabled인지, `name`이 있는지, 체크하거나 골랐는지를 본다). 조건 전부는 동작 원리에서 다룬다고 밝힌다.
  - `## 동작 원리`
    1. `### form의 컨트롤을 돌며 항목을 만든다` — 항목(이름과 값의 쌍)과 항목 목록. 표준 인용 1개(건너뛰는 조건: "If any of the following are true:"와 다섯 항목, "then continue."). `name`이 없거나 빈 문자열이면 건너뛴다. `id`는 쓰지 않는다(이름 접근과의 차이, `form-named-access` 링크). `form` 어트리뷰트로 연결한 바깥 입력칸도 들어간다.
    2. `### 보이는지가 아니라 상태로 고른다` — 컨트롤 표(23행). `readonly`·`display: none`·`type="hidden"`이라는 이유로는 빠지지 않는다(체크하지 않은 체크박스를 숨기면 체크하지 않아서 빠진다). select는 고른 option마다 항목이 하나이고, 고른 것이 없으면 항목이 없다. 체크박스의 `"on"`. 파일을 고르지 않은 파일 입력도 항목이 있다. datalist의 표준·Chromium 차이 한 문장.
    3. `### fieldset이 disabled면 안의 컨트롤도 빠진다` — 예제 3. `disabled` 프로퍼티는 false이고 `matches(':disabled')`는 true(`html-attribute-dom-property` 링크). 그 fieldset의 첫 legend 안은 그 fieldset 때문에는 disabled가 되지 않는다. 바깥 fieldset도 disabled면 빠진다(확인용 `legends`).
    4. `### 버튼은 둘째 인수로 준 제출 버튼만 들어간다` — 예제 2. TypeError와 `NotFoundError`(확인용 `otherForm`). 준 버튼도 `name`이 없거나 disabled이면 오류 없이 빠진다(확인용 `disabledSubmitter`). `submit` 리스너에서는 `e.submitter`를 넘기고, 중복 제출을 막으려고 버튼을 disabled로 만들 때는 `FormData`를 먼저 만든다(확인용 `submitterEvent`·`disabledInListener`). 제출을 취소하는 `preventDefault()`는 `prevent-default-stop-propagation` 링크. try/catch는 `error-handling` 링크.
    5. `### 만든 때의 값을 담는다` — 예제 4. 어트리뷰트가 아니라 지금의 `value`·체크 상태(확인용 `checkedProp`). 양쪽이 이어져 있지 않다.
    6. `### 이름 하나에 값이 여러 개일 수 있다` — `get`·`getAll`·`append`·`set`·`delete`(확인용 `methods`). 항목은 프로퍼티가 아니라 `JSON.stringify`는 이름이 겹치지 않아도 `{}`(예제 5, 확인용 `distinctNames`, `json` 링크). `Object.fromEntries`는 마지막 값만(순회는 `iterable-for-of` 링크). 모든 값을 남기려면 `[...data]`나 `getAll`. `new URLSearchParams(data)`는 이름과 값을 문자열로 옮기고 File은 `[object File]`이 된다(확인용 `usp`, `url-search-params` 링크).
    7. `### 값은 문자열이거나 File이다` — 예제 6. `type="number"`의 값도 문자열(확인용 `numberType`). `append`에 준 숫자·배열·null·undefined. Blob은 이름이 `blob`인 File, 셋째 인수로 이름을 정한다(확인용 `fileNamed`).
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 9개.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "입력칸"은 텍스트 입력·체크박스 등 사용자가 채우는 것, "컨트롤"은 버튼·select까지 포함한 말로 도입에서 정의한다. disabled는 "자신이나 fieldset 때문에 disabled인"으로 쓴다. "`name`이 있고 disabled가 아니면 들어간다"고 쓰지 않는다(체크·선택·버튼 조건이 더 있다). JSON에서 항목이 사라지는 원인을 같은 이름으로 돌리지 않는다. "화면에 보이면 들어간다/안 보이면 빠진다"고 쓰지 않는다. "FormData는 문자열만 담는다"고 쓰지 않는다(File). "제출하면 보내는 것과 같다"고 단정하지 않는다(제출 과정은 제외). datalist는 표준의 규정과 Chromium 실측을 나눠 쓴다. MDX의 `{`·`<`는 백틱 안에만. 표준 절 번호 금지. 독자용 본문에 "테스트"를 쓰지 않는다. 끼운 문장 뒤 지시어 재확인.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과.

### 3. URLSearchParams 연결
- 대상: `app/concepts/url-search-params/content.mdx:175`, `meta.ts:32·74`, `concept.test.ts:268·269`
- 변경: 제외 목록의 "`FormData`로 만들기, `fetch`의 `body`로 넘기기."를 "`fetch`의 `body`로 넘기기."로 줄이고 meta의 같은 문구도 줄인다. 본문 "문자열은 파싱하고…" 절에서 이터러블 설명 뒤에 "form의 값을 담은 `FormData`도 이터러블이라 그대로 넘길 수 있습니다. [FormData](/concepts/form-data)에서 다룹니다."를 더한다. `related`와 테스트의 배열에 `form-data`를 더하고, 테스트 제목의 "4개"를 "5개"로 고친다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`은 그대로 둔다. 다른 문장은 바꾸지 않는다. 그 페이지의 다른 테스트(본문 링크 = related, 제외 목록 = simplifications)가 함께 통과해야 한다.
- 완료 조건: `npx vitest run app/concepts/url-search-params tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/form-data/concept.test.ts`(`local-storage/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·해설·배제 문장 대조 / 부록의 치환을 실행한 모델 21개의 출력 = 부록 출력, 실제와 다르고 서로 겹치지 않음 / strict 접두 동일 / 컨트롤 표 23행을 Chromium에서 실행해 모든 칸 대조 / 확인용 코드의 결과와 본문 문장 대조 / 표준 인용 / 행 번호 / 금지 표현(`제출하면 보내`, `문자열만 담`; Callout·퀴즈 제외) / 본문 링크 = related / 제외 목록 = simplifications / `url-search-params`가 새 페이지를 링크.
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유한다. `settleMs`는 0(비동기 출력 없음). datalist 확인은 Chromium 실측이므로 실패하면 구현이 표준에 맞춰 바뀐 것인지 먼저 본다.
- 완료 조건: `npx vitest run app/concepts/form-data` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: 2절 고정 테스트 목록, `docs/content-guide.md`
- 변경: 129→130, 97 이상 순위 +1, 새 pager 블록(97/130, 이전 `/concepts/form-named-access`, 다음 `/concepts/classlist-style`), 이웃 두 블록의 href, `FORM_DATA_PATH`, a11y 케이스 `FormData`, responsive 가로 스크롤 케이스, build-output describe(표 region 2개, `<details` 6개), content-guide 경로 목록.
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: `ConceptPager.test.tsx` 두 줄. 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept` 통과, `grep -rnw 129 tests/e2e app/components app/lib`에 129번째 개념의 순위 `129 / 130` 말고는 0건.

### 6. 전체 검증과 브라우저 확인
- 대상: 전체. 변경: 없음(검증만). 로드맵 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(작업자 수를 제한한 묶음으로 동시에). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "form-data|FormData|url-search-params|URLSearchParams|홈 학습 순서 보기"`를 차례로.
- 브라우저: `/concepts/form-data`를 데스크톱과 375px·다크 모드로 열어 표 두 개가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크를 확인한다.
- 회귀: `/concepts/url-search-params`의 새 링크, `/concepts/form-named-access`의 다음 링크, `/concepts/classlist-style`의 이전 링크, 홈의 `?q=FormData` 검색.

## 부록
### 예제 원문과 출력

#### 예제 1: 어떤 입력칸이 들어가나 (`pick.html`)

출력: `title=제목 memo=메모 news=on / null false on`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<form id="f">
<input name="title" value="제목">
<input name="code" value="A1" disabled>
<input name="memo" value="메모" readonly>
<input id="nick" value="kim">
<input type="checkbox" name="agree">
<input type="checkbox" name="news" checked>
</form>
<script>
const data = new FormData(document.getElementById('f'));
console.log([...data].map(([name, value]) => name + '=' + value).join(' '));
console.log(data.get('code'), data.has('agree'), data.get('news'));
</script>
</body>
</html>
```

#### 예제 2: 버튼은 둘째 인수로 준 것만 들어간다 (`submitter.html`)

출력: `q=책 / q=책 act=save / TypeError`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<form id="f">
<input name="q" value="책">
<button name="act" value="find">찾기</button>
<button name="act" value="save">저장</button>
<button type="button" name="act" value="etc">기타</button>
</form>
<script>
const form = document.getElementById('f');
const [find, save, etc] = form.querySelectorAll('button');
function show(submitter) {
  try {
    return [...new FormData(form, submitter)].map(([name, value]) => name + '=' + value).join(' ');
  } catch (e) {
    return e.name;
  }
}
console.log(show());
console.log(show(save));
console.log(show(etc));
</script>
</body>
</html>
```

#### 예제 3: disabled인 fieldset (`fieldset.html`)

출력: `false true / same who / same addr who`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<form id="f">
<fieldset disabled>
<legend><input name="same" value="1"></legend>
<input name="addr" value="서울">
</fieldset>
<input name="who" value="kim">
</form>
<script>
const form = document.getElementById('f');
const addr = document.querySelector('input[name="addr"]');
const names = () => [...new FormData(form).keys()].join(' ');
console.log(addr.disabled, addr.matches(':disabled'));
console.log(names());
document.querySelector('fieldset').disabled = false;
console.log(names());
</script>
</body>
</html>
```

#### 예제 4: 만든 때의 값 (`snapshot.html`)

출력: `처음 바꿈 처음 / 사본 바꿈`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<form id="f"><input name="nick" value="처음"></form>
<script>
const form = document.getElementById('f');
const nick = document.querySelector('input');
const before = new FormData(form);
nick.value = '바꿈';
console.log(before.get('nick'), new FormData(form).get('nick'), nick.getAttribute('value'));
before.set('nick', '사본');
console.log(before.get('nick'), nick.value);
</script>
</body>
</html>
```

#### 예제 5: 같은 이름의 여러 값과 JSON (`same-name.html`)

출력: `js ["js","css"] / {} {"tag":"css"}`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<form id="f">
<input type="checkbox" name="tag" value="js" checked>
<input type="checkbox" name="tag" value="css" checked>
</form>
<script>
const data = new FormData(document.getElementById('f'));
console.log(data.get('tag'), JSON.stringify(data.getAll('tag')));
console.log(JSON.stringify(data), JSON.stringify(Object.fromEntries(data)));
</script>
</body>
</html>
```

#### 예제 6: 값은 문자열이거나 File이다 (`values.html`)

출력: `["1","1,2","null"] / true blob 2`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const data = new FormData();
data.append('count', 1);
data.append('list', [1, 2]);
data.append('none', null);
data.append('file', new Blob(['hi']));
console.log(JSON.stringify([data.get('count'), data.get('list'), data.get('none')]));
const file = data.get('file');
console.log(file instanceof File, file.name, file.size);
</script>
</body>
</html>
```

### 오답 모델 21개

`[찾을 글자, 바꿀 글자]`를 예제 소스에 차례로 적용한다(찾을 글자는 정확히 한 번 나온다). 값은 Chromium 156에서 실행한 출력이고 Chrome 159도 같다.

- 1A disabled인 입력칸도 들어간다: `title=제목 code=A1 memo=메모 news=on / A1 false on`

```js
[" disabled>",">"]
```

- 1B readonly인 입력칸도 빠진다: `title=제목 news=on / null false on`

```js
[" readonly>"," disabled>"]
```

- 1C name이 없으면 id를 이름으로 쓴다: `title=제목 memo=메모 nick=kim news=on / null false on`

```js
["<input id=\"nick\"","<input name=\"nick\""]
```

- 1D 체크하지 않은 체크박스는 빈 문자열로 들어간다: `title=제목 memo=메모 agree= news=on / null true on`

```js
["<input type=\"checkbox\" name=\"agree\">","<input name=\"agree\">"]
```

- 2A 둘째 인수와 관계없이 버튼도 모두 들어간다: `q=책 act=find act=save act=etc / q=책 act=find act=save act=etc / q=책 act=find act=save act=etc`

```js
["[...new FormData(form, submitter)].map(([name, value]) => name + '=' + value)","[...form.elements].map((el) => el.name + '=' + el.value)"]
```

- 2B 둘째 인수가 없으면 첫 제출 버튼이 들어간다: `q=책 act=find / q=책 act=save / TypeError`

```js
["new FormData(form, submitter)","new FormData(form, submitter ?? find)"]
```

- 2C 둘째 인수를 줘도 버튼은 들어가지 않는다: `q=책 / q=책 / q=책`

```js
["new FormData(form, submitter)","new FormData(form)"]
```

- 2D 제출 버튼이 아니어도 둘째 인수로 줄 수 있다: `q=책 / q=책 act=save / q=책 act=etc`

```js
["<button type=\"button\"","<button"]
```

- 3A fieldset의 disabled는 안의 입력칸과 관계없다: `false false / same addr who / same addr who`

```js
["<fieldset disabled>","<fieldset>"]
```

- 3B legend 안의 입력칸도 빠진다: `false true / who / same addr who`

```js
["const names = () => [...new FormData(form).keys()]","const names = () => [...new FormData(form).keys()].filter((n) => n !== 'same' || !document.querySelector('fieldset').disabled)"]
```

- 3C fieldset이 disabled면 안의 입력칸의 disabled 프로퍼티도 true다: `true true / same who / same addr who`

```js
["console.log(addr.disabled,","console.log(addr.matches(':disabled'),"]
```

- 4A FormData는 입력칸의 지금 값을 보여 준다: `바꿈 바꿈 처음 / 사본 바꿈`

```js
["console.log(before.get('nick'), new","console.log(nick.value, new"]
```

- 4B FormData는 텍스트 입력의 value 어트리뷰트를 읽는다: `처음 처음 처음 / 사본 바꿈`

```js
["new FormData(form).get('nick'), nick.g","nick.getAttribute('value'), nick.g"]
```

- 4C FormData의 값을 바꾸면 입력칸도 바뀐다: `처음 바꿈 처음 / 사본 사본`

```js
["before.set('nick', '사본');","before.set('nick', '사본');\nnick.value = '사본';"]
```

- 5A get은 값이 여럿이면 배열을 준다: `["js","css"] ["js","css"] / {} {"tag":"css"}`

```js
["console.log(data.get('tag'),","console.log(JSON.stringify(data.getAll('tag')),"]
```

- 5B JSON.stringify는 항목을 보여 준다: `js ["js","css"] / {"tag":["js","css"]} {"tag":"css"}`

```js
["console.log(JSON.stringify(data),","console.log(JSON.stringify({ tag: data.getAll('tag') }),"]
```

- 5C Object.fromEntries는 같은 이름을 배열로 묶는다: `js ["js","css"] / {} {"tag":["js","css"]}`

```js
["JSON.stringify(Object.fromEntries(data))","JSON.stringify({ tag: data.getAll('tag') })"]
```

- 5D Object.fromEntries는 첫 값을 남긴다: `js ["js","css"] / {} {"tag":"js"}`

```js
["JSON.stringify(Object.fromEntries(data))","JSON.stringify({ tag: data.get('tag') })"]
```

- 6A 넣은 값의 타입이 그대로 남는다: `[1,[1,2],null] / false undefined 2`

```js
["[data.get('count'), data.get('list'), data.get('none')]","[1, [1, 2], null]"]
["const file = data.get('file');","const file = new Blob(['hi']);"]
```

- 6B null을 넣으면 null로 읽힌다: `["1","1,2",null] / true blob 2`

```js
["data.append('none', null);",""]
```

- 6C Blob은 넣은 그대로 나온다: `["1","1,2","null"] / false undefined 2`

```js
["const file = data.get('file');","const file = new Blob(['hi']);"]
```

### 컨트롤 표(`controlRows`)

행마다 첫 줄은 `컨트롤 | 항목`(label과 entries), 들여쓴 둘째 줄은 실행에 쓴 마크업(html)이다. `<form`이 없는 마크업은 `<form id="f">…</form>`으로 감싸 실행한다.

```text
값이 있는 텍스트 입력 | x = a
    <input name="x" value="a">
값이 빈 텍스트 입력 | x = 빈 문자열
    <input name="x">
name이 없는 입력 | 항목 없음
    <input value="a">
name이 빈 문자열인 입력 | 항목 없음
    <input name="" value="a">
disabled인 입력 | 항목 없음
    <input name="x" value="a" disabled>
readonly인 입력 | x = a
    <input name="x" value="a" readonly>
CSS로 숨긴 입력(display: none) | x = a
    <input name="x" value="a" style="display: none">
type="hidden"인 입력 | x = a
    <input type="hidden" name="x" value="a">
체크하지 않은 체크박스 | 항목 없음
    <input type="checkbox" name="x" value="a">
체크한 체크박스 | x = a
    <input type="checkbox" name="x" value="a" checked>
체크했고 value가 없는 체크박스 | x = on
    <input type="checkbox" name="x" checked>
고르지 않은 라디오 버튼 | 항목 없음
    <input type="radio" name="x" value="a">
고른 라디오 버튼 | x = a
    <input type="radio" name="x" value="a" checked>
textarea | x = a
    <textarea name="x">a</textarea>
건드리지 않은 select(첫 option이 선택된 상태) | x = a
    <select name="x"><option>a</option><option>b</option></select>
둘을 고른 multiple select | x = a, x = b
    <select name="x" multiple><option selected>a</option><option selected>b</option></select>
아무것도 고르지 않은 multiple select | 항목 없음
    <select name="x" multiple><option>a</option></select>
고른 option이 disabled인 select | 항목 없음
    <select name="x"><option selected disabled>a</option><option>b</option></select>
제출 버튼(둘째 인수를 주지 않음) | 항목 없음
    <button name="x" value="a">보내기</button>
파일을 고르지 않은 파일 입력 | x = 이름이 빈 File
    <input type="file" name="x">
disabled인 fieldset 안의 입력 | 항목 없음
    <fieldset disabled><input name="x" value="a"></fieldset>
그 fieldset의 첫 legend 안의 입력 | x = a
    <fieldset disabled><legend><input name="x" value="a"></legend></fieldset>
form 밖에서 form 어트리뷰트로 연결한 입력 | x = a
    <input name="x" value="a" form="f"><form id="f"></form>
```

### 확인용 코드와 결과

`mk`는 마크업을 넣은 form을 만들어 돌려주고, `en`은 항목을 `이름=값`으로 이어 적고(File은 `File`), `T`는 함수를 실행해 오류면 이름을 돌려준다.

```text
submitterEvent: const f=mk('<input name=q value=a><button name=act value=save>s</button>');let out;f.addEventListener('submit',(e)=>{e.preventDefault();out=en(new FormData(f,e.submitter))});f.querySelector('button').click();return out
→ q=a act=save
otherForm: const f=mk('<input name=q value=a>');const g=document.body.appendChild(document.createElement('form'));g.innerHTML='<button>x</button>';return T(()=>new FormData(f,g.querySelector('button')))
→ NotFoundError
notForm: return [T(()=>new FormData(null)),T(()=>new FormData(document.body)),en(new FormData())].join('|')
→ TypeError|TypeError|
nullSubmitter: const f=mk('<input name=q value=a><button name=act value=save>s</button>');return en(new FormData(f,null))
→ q=a
methods: const d=new FormData();d.append('a','1');d.append('b','2');d.append('a','3');const x=en(d);d.set('a','9');const y=en(d);d.delete('b');return [x,y,en(d),String(d.get('zz')),JSON.stringify(d.getAll('zz')),d.has('a')].join('|')
→ a=1 b=2 a=3|a=9 b=2|a=9|null|[]|true
own: const f=mk('<input name=a value=1>');const d=new FormData(f);return [String(d.a),Reflect.ownKeys(d).length,String(d)].join('|')
→ undefined|0|[object FormData]
fileRow: const f=mk('<input type=file name=x>');const v=new FormData(f).get('x');return [v instanceof File,JSON.stringify(v.name),v.size].join('|')
→ true|""|0
usp: const f=mk('<input name=q value="a b+c"><input type=file name=z>');return new URLSearchParams(new FormData(f)).toString()
→ q=a+b%2Bc&z=%5Bobject+File%5D
appendTypes: const d=new FormData();d.append('u',undefined);d.append('o',{a:1});return [typeof d.get('u'),d.get('u'),d.get('o'),T(()=>d.append('s',Symbol())),T(()=>d.append('t','x','n.txt'))].join('|')
→ string|undefined|[object Object]|TypeError|TypeError
fileNamed: const d=new FormData();const file=new File(['hi'],'a.txt');d.append('f',file);d.append('g',new Blob(['hi']),'b.txt');return [d.get('f')===file,d.get('g').name].join('|')
→ true|b.txt
checkedProp: const f=mk('<input type=checkbox name=c value=1 checked><input name=t value=a>');const c=f.querySelector('input');c.checked=false;const t=f.querySelectorAll('input')[1];t.value='b';return [en(new FormData(f)),c.getAttribute('checked')===''].join('|')
→ t=b|true
numberType: const f=mk('<input type=number name=n value=3>');return typeof new FormData(f).get('n')
→ string
datalist: return en(new FormData(mk('<datalist><input name=x value=a></datalist>')))
→ x=a
disabledSubmitter: const f=mk('<input name=q value=a><button name=act value=save disabled>s</button><button>t</button>');const [a,b]=f.querySelectorAll('button');return [en(new FormData(f,a)),en(new FormData(f,b))].join('|')
→ q=a|q=a
disabledInListener: const f=mk('<input name=q value=a><button name=act value=save>s</button>');let out;f.addEventListener('submit',(e)=>{e.preventDefault();e.submitter.disabled=true;out=en(new FormData(f,e.submitter))});f.querySelector('button').click();return out
→ q=a
legends: const g=(h)=>en(new FormData(mk(h)))||'(없음)';return [g('<fieldset disabled><legend>t</legend><legend><input name=x value=a></legend></fieldset>'),g('<fieldset disabled><fieldset disabled><legend><input name=x value=a></legend></fieldset></fieldset>')].join('|')
→ (없음)|(없음)
hiddenKinds: const g=(h)=>en(new FormData(mk(h)))||'(없음)';return [g('<input name=x value=a hidden>'),g('<details><input name=x value=a></details>'),g('<input type=checkbox name=x style="display:none">')].join('|')
→ x=a|x=a|(없음)
distinctNames: const d=new FormData();d.append('a','1');d.append('b','2');return [JSON.stringify(d),JSON.stringify(Object.fromEntries(d))].join('|')
→ {}|{"a":"1","b":"2"}
disabledByScript: const f=mk('<input name=a value=1>');f.querySelector('input').disabled=true;return en(new FormData(f))||'(없음)'
→ (없음)
```

### 퀴즈와 흔한 오해

퀴즈 선택지는 아래 순서대로 두고, 값은 모델 출력과 정답 출력 그대로 쓴다.

- 예제 1: 1A, 1B, 정답, 1C, 1D
- 예제 2: 2A, 2B, 2C, 정답, 2D
- 예제 3: 정답, 3A, 3B, 3C
- 예제 4: 4A, 정답, 4B, 4C
- 예제 5: 5A, 5B, 5C, 5D, 정답
- 예제 6: 6A, 6B, 정답, 6C

흔한 오해(제목 — 요지)

- "화면에 보이지 않는 입력칸은 FormData에 들어가지 않는다" — 숨겼다는 이유만으로는 빠지지 않는다. `display: none`이나 `type="hidden"`인 입력도 들어간다(컨트롤 표).
- "입력칸의 disabled가 false면 들어간다" — disabled인 fieldset 안이면 자신의 `disabled`가 `false`여도 빠진다(예제 3).
- "FormData는 입력칸과 이어져 있다" — 만든 때의 값을 담는다. 지금 값이 필요하면 다시 만든다(예제 4).
- "FormData를 JSON.stringify하면 항목이 나온다" — 항목은 프로퍼티가 아니라서 이름이 겹치지 않아도 `{}`이다. `Object.fromEntries`로 먼저 바꾸면 항목이 나오지만 같은 이름은 마지막 값만 남는다(예제 5).

## 변경 이력

- 2026-12-24 (리뷰 지적): 본문·퀴즈 해설 문장의 조건 보완, 모델 4B의 이름을 텍스트 입력으로 한정, 모델 5A의 출력을 배열로 보이게 바꿈. 승인된 동작·범위는 그대로라 재승인 없이 진행 — 영향 단계 2·3·4. 확인용 코드는 구현하면서 늘려 부록과 다르다(최신은 `concept.test.ts`의 `CONFIRM`). 컨트롤 표의 "하나를 고른 select"를 "건드리지 않은 select(첫 option이 선택된 상태)"로 바꿈

- 2026-12-24 (사용자 검토 2건): 두 Chromium 버전 실행과 HTML 표준 원문으로 확인해 모두 반영. 승인된 범위의 설명을 보완한 것이라 재승인 없이 진행 — 영향 단계 2·4
  - 체크박스·라디오·hidden의 값은 `value` 프로퍼티에 대입해도 어트리뷰트가 바뀐다는 것, 바꾼 적 없는 텍스트 입력은 상태가 어트리뷰트를 따라간다는 것을 나눠 적음
  - `command`나 `commandfor`가 있는 버튼은 `type`이 없으면 제출 버튼이 아님(표준의 submit button 정의)

## 구현 진행

- baseline (2026-12-24, `3f32b0d`): lint 오류·경고 0 / typecheck 통과 / format:check 통과 / vitest(content-integrity·result-tables·app/lib·components/concept·url-search-params·form-named-access) 통과. build·e2e는 6단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자 변경), `.claude/plans/form-data.md`(이 문서)
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록과 글자까지 같음, examples.test 6개·typecheck 통과, summary 160자
- [x] 2. 본문 — content-integrity·result-tables 통과. 메인이 전문을 읽고 표준 사본·확인용 결과와 대조해 문장 3곳을 고침(`requestSubmit()`이면 `e.submitter`가 `null`인 것을 Chromium 156·Chrome 159에서 확인해 더함). 제외 목록은 조사 때문에 `required` 항목을 맨 뒤로 옮김
- [x] 3. URLSearchParams 연결 — 문장 둘, 제외 문구, related. url-search-params 테스트 통과
- [x] 4. 개념 테스트 — `concept.test.ts` 18개 통과. 표의 한 칸과 본문 값을 바꾸면 실패하는 것을 확인하고 되돌림
- [x] 5. 순위·등록 — navigation 순위 104곳·이전/다음 href 205곳을 order 정렬과 대조해 불일치 0, `129`는 `129 / 130` 한 건만 남음
- [x] 6. 전체 검증과 브라우저 확인 — lint·format·typecheck 통과, vitest 10593개(7575 + 2103 + 915), test:build 988개, e2e 30개(navigation 16 + 관련 14) 통과. 데스크톱·375px·다크, 퀴즈 6개 정답 판정, 이웃 링크, url-search-params의 새 링크, 홈 `?q=FormData`(1개) 확인
- 리뷰 1차(Sonnet 2개: 정확성·요구사항 / 엣지 케이스·실패 경로, 메인이 Chromium 156·Chrome 159로 재현): Critical 0 · High 4(수정) · Medium 5(수정) · Low 3(수정)
  - High: "값은 어트리뷰트가 아니라 입력 상태에서 온다"가 체크박스·hidden 입력에서 틀림 / `File`도 `Blob`인데 "이름은 blob"이라고 씀 / 둘째 legend가 바깥 fieldset이 있을 때만 빠지는 것처럼 읽힘 / 예제 3 해설이 fieldset 밖의 컨트롤도 빠진다고 읽힘
  - Medium: 건드리지 않은 `select`에도 항목이 생기는 이유 누락 / `Object.fromEntries` 뒤 `File`이 `{}`가 되는 것 누락 / `e.submitter` 확인용 `form`의 구성 설명 누락 / `get`·`set` 등 메서드 설명과 컨트롤 표의 label이 실행 결과와 묶이지 않음 / `url-search-params`에 끼운 문장 때문에 "이 가운데"의 대상이 멀어짐
  - Low: 모델 5A의 출력이 너무 쉽게 걸러짐 / 표 앞 문장의 "form에 두고" / meta의 `e.name` 안내가 그 페이지에 없는 내용을 가리킴
- 재리뷰(메인): 고친 문장을 두 Chromium 버전 실행과 표준으로 다시 대조, 테스트 19개로 늘려 통과. 새 지적 없음
- 사용자 검토 반영(2건, `변경 이력` 참고): 재검증 vitest 10593개(7575 + 2103 + 915), test:build 988개, e2e 30개 통과. 첫 실행에서 `number-string-conversion`의 계산 테스트 1개가 5초 제한을 넘김(다른 프로그램 때문에 시스템 부하가 약 600). 단독 실행과 묶음 재실행에서 통과
- 승인 시점 상태(`git status --short`, 계획 문서·검수 가이드 제외):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/url-search-params/concept.test.ts
 M app/concepts/url-search-params/content.mdx
 M app/concepts/url-search-params/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/form-data/
 12 files changed, 185 insertions(+), 123 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, `url-search-params`의 문장·제외 목록·`related` 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 컨트롤 표의 "하나를 고른 select"를 "건드리지 않은 select(첫 option이 선택된 상태)"로 바꿈. 행 수는 23개 그대로다.
  - 모델 4B의 이름을 텍스트 입력으로 한정하고, 모델 5A의 출력을 배열로 보이게 바꿈.
  - 값이 상태에서 오는 컨트롤과 `value` 어트리뷰트에서 오는 컨트롤을 나눠 적고, `command`·`commandfor`가 있는 버튼과 `requestSubmit()`일 때의 `e.submitter`를 더함.
  - 확인용 코드를 부록보다 늘려 새 문장들을 실행 결과와 묶음(개념 테스트 19개).
  - reviewedAt 2026-12-24 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 4건·Medium 5건·Low 3건 모두 수정, 재리뷰 통과. 사용자가 전달한 검토 2건 모두 반영. 남긴 지적 없음.

### 후속 작업
- [ ] 로드맵 15의 3번 getComputedStyle 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 값의 출처를 컨트롤 종류별로 나눠 적음 — 초안은 "값은 어트리뷰트가 아니라 입력 상태에서 온다"고 했는데, 체크박스·라디오 버튼·`type="hidden"`의 값은 `value` 어트리뷰트에서 오므로 틀린 설명이었다.
- [Claude 판단] 첫 `legend`의 예외를 "그 `fieldset` 때문에는 disabled가 되지 않는다"로 한정함 — 바깥에 disabled인 `fieldset`이 더 있으면 첫 `legend` 안의 컨트롤도 빠진다.
- [Claude 판단] `Object.fromEntries`로 바꾸면 `File`인 값은 JSON에서 `{}`가 된다고 밝힘 — JSON으로 바꾸는 방법만 권하면 파일을 잃는다.
- [무검토 승인] `datalist` 안의 입력은 표에 넣지 않고 한 문장으로만 밝힘 — 표준은 빼지만 Chromium 156과 Chrome 159는 넣는다. 표에 두면 어느 쪽을 적어도 한쪽과 어긋난다.
- [무검토 승인] disabled인 `fieldset`, 만든 때의 값, 값의 타입을 로드맵보다 넓혀 넣음 — 값이 빠지거나 옛 값이 나오는 이유를 찾을 때 바로 만나는 문제다.
- 체크박스·라디오·hidden의 `value` 프로퍼티 대입, 손대지 않은 텍스트 입력, `command`·`commandfor`가 있는 버튼 — 사용자가 전달한 검토로 반영.

#### 배경지식
- HTML 표준의 "construct the entry list"는 form에 속한 컨트롤을 문서 순서로 돌며 disabled, 버튼, 체크 여부를 먼저 보고 그다음 `name`을 본다. 화면에 보이는지는 조건에 없다.
- `disabled` 프로퍼티는 자신의 어트리뷰트만 반영한다. `fieldset` 때문에 disabled인 것은 `:disabled` 선택자로 알 수 있다.
- 텍스트 입력은 값을 바꾸면 어트리뷰트와 따로 상태를 갖는다. 바꾼 적이 없으면 어트리뷰트를 따라간다.
- `FormData`의 항목은 프로퍼티가 아니라 내부 목록에 있고, `FormData`는 이터러블이라 순회로 꺼낸다.

#### 확인 질문
1. 입력칸의 `disabled` 프로퍼티가 `false`인데도 `FormData`에서 빠질 수 있는 이유는 무엇인가?
   <details><summary>답</summary>disabled인 fieldset 안에 있으면 컨트롤도 disabled 상태가 되지만, 프로퍼티는 자신의 어트리뷰트만 반영한다. 그 fieldset의 첫 legend 안이면 그 fieldset 때문에는 빠지지 않는다(content.mdx의 "fieldset이 disabled면…" 절, 예제 3).</details>
2. `submit` 리스너에서 중복 제출을 막으려고 누른 버튼을 disabled로 만든 뒤 `new FormData(form, e.submitter)`를 부르면 무엇이 달라지는가?
   <details><summary>답</summary>둘째 인수로 준 버튼에도 disabled 조건이 적용되어 오류 없이 버튼의 항목만 빠진다. FormData를 먼저 만든다(content.mdx의 "버튼은 둘째 인수로…" 절).</details>
3. 텍스트 입력과 체크박스에서 `value` 어트리뷰트를 바꾼 뒤 `FormData`를 만들면 결과가 어떻게 다른가?
   <details><summary>답</summary>체크한 체크박스는 어트리뷰트의 값을 쓰므로 바뀐 값이 들어간다. 텍스트 입력은 바꾼 적이 없을 때만 어트리뷰트를 따라가고, 이미 값을 바꿨으면 그 상태의 값이 들어간다(content.mdx의 "만든 때의 값을 담는다" 절).</details>
4. 이름이 겹치지 않는데도 `JSON.stringify(data)`가 `{}`인 이유는 무엇이고, `Object.fromEntries`로 바꾸면 무엇을 잃을 수 있는가?
   <details><summary>답</summary>항목이 프로퍼티가 아니기 때문이다. Object.fromEntries로 바꾸면 같은 이름은 마지막 값만 남고, 그것을 JSON으로 만들면 File은 {}가 된다(예제 5, 흔한 오해).</details>
5. `datalist` 안의 입력을 컨트롤 표에 넣지 않은 이유는 무엇인가?
   <details><summary>답</summary>표준은 항목에서 빼지만 확인한 두 Chromium 버전은 넣는다. 표는 실행 결과와 대조하므로, 차이를 본문 한 문장과 meta.simplifications로 밝혔다(계획 2절).</details>
