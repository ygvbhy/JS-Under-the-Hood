# URLSearchParams(url-search-params) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-23
- 기준: `main` @ `916ee80`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "URLSearchParams: 'q=a+b'를 읽으면 왜 '+'가 공백이 될까"가 학습 순서 117번째(전체 127개)로 추가됩니다. 앞은 "AbortController", 뒤는 "제너레이터"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - URLSearchParams로 읽으면 쿼리의 +는 공백이 되고, %2B는 +가 됩니다. HTML form이 쓰는 형식의 규칙을 따르기 때문입니다. decodeURIComponent는 +를 그대로 둡니다.
  - 검색어 "C++ & D"를 변환 없이 그대로 이어 붙이면 값이 "C"와 공백 세 칸으로 읽힙니다. 먼저 변환해서 붙이거나 이름과 값으로 넘기면 그대로 읽힙니다.
  - URL의 searchParams로 항목을 하나 더하면, 건드리지 않은 항목의 표기도 바뀔 수 있습니다(%20이 +로, ~가 %7E로).
  - 같은 이름이 여러 번 나올 때 get은 첫 값만 주고 getAll은 전부 줍니다. set으로 바꾸면 첫 자리만 남고 나머지는 지워집니다.
  - "100%"처럼 % 뒤에 16진 숫자 두 개가 없으면 오류 없이 글자 그대로 읽힙니다. 같은 글자에서 decodeURIComponent는 오류를 냅니다.
  - 주소 전체를 글자로 넘기면 첫 항목을 원래 이름으로 찾지 못합니다.
  - URL의 searchParams는 주소와 이어져 있습니다. 쿼리 글자를 넘겨 새로 만든 것은 이어져 있지 않습니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "읽는 방법 비교" 표(8행), "글자를 쓰는 방법 비교" 표(13행), 흔한 오해 4개를 둡니다.
- "전역 객체" 페이지의 encodeURIComponent 설명 끝에 새 페이지로 가는 문장 하나를 더하고, 관련 개념 목록에 새 페이지를 넣습니다.
- 117번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "전역 객체" 페이지의 나머지 설명과 예제, 검토일. 다른 개념 페이지도 그대로입니다.
- 사이트 공통 화면과 공통 코드. 홈 검색도 그대로입니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/url-search-params`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵에 없던 내용을 넣습니다.
  - 문자열로 이어 붙일 때 값이 깨지는 것과, 주소 전체를 넘기는 실수. 직접 쓸 때 바로 만나는 문제입니다.
  - 주소와 이어진 것과 따로 만든 것의 차이. 쿼리 표기가 바뀌는 이유를 설명하는 데 필요합니다.
- 뺀 것
  - 주소의 다른 부분(호스트, 경로, 해시)을 읽는 규칙, 이름순 정렬, 돌면서 지우기, 값까지 지정해 지우거나 확인하기.
  - 폼 데이터로 만들기, 요청 본문으로 보내기, 짝이 맞지 않는 서로게이트, UTF-8이 아닌 문서의 쿼리.
  - 서버가 쿼리를 어떻게 읽는지. 서버마다 다릅니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표 세 개로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "+는 URL에서 공백이다"라고 쓰면 틀립니다. 주소 자체는 +를 바꾸지 않고, 쿼리를 이 형식으로 읽을 때만 공백이 됩니다. 문장마다 어느 쪽인지 나눠 적습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 세 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 표와 본문에 적은 값을 Chromium 실행과 묶어 확인하고, 틀린 설명으로는 같은 결과가 나오지 않는지도 확인합니다.
4. 연결·순위·등록 — "전역 객체"에 링크를 더하고, 학습 순서 번호와 화면 검사 목록을 맞춥니다.
5. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 14의 4번(`.claude/plans/concept-roadmap-extras-14.md` 개념 목록 4행)을 새 개념 페이지로 쓴다: `application/x-www-form-urlencoded` 파싱과 직렬화의 `+`, `%20`이 `+`로 바뀌는 것, 같은 이름의 여러 값, 잘못된 퍼센트 인코딩의 처리.
- 유지할 동작: 공통 코드, 다른 개념의 본문·예제. `global-object`는 본문 한 문장과 `related`만 바꾸고 `reviewedAt`은 그대로 둔다.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록): URL 파서의 다른 부분(호스트·경로·해시), `sort`, 순회하면서 항목을 지우는 경우, `has`·`delete`의 둘째 인수, `FormData`로 만들기, `fetch`의 `body`로 넘기기, 짝이 맞지 않는 서로게이트, UTF-8이 아닌 문서의 쿼리, 받는 서버가 쿼리를 읽는 규칙.

## 2. 사실과 추정
### 사실
표준 사본(2026-12-23 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/usp/spec/`(`url`(URL 표준, 2026-12-08판), `forms`(HTML의 form 절), `webidl`의 `.html`·`.txt`). 아래 줄 번호는 `url.txt`.
- 파서(`:1051~1061`): `&`로 나누고, 빈 조각은 건너뛰고, 첫 `=`에서 이름과 값을 나눈다(`=`가 없으면 값은 빈 문자열). 그다음 `Replace any 0x2B (+) in name and value with 0x20 (SP).`, 그다음 percent-decode, 그다음 UTF-8로 디코드한다. `+` 치환이 percent-decode보다 앞이라 `%2B`는 `+`로 남는다(예제 1의 모델 1B 배제).
- percent-decode(`:215~221`): `%` 뒤의 두 바이트가 16진 숫자가 아니면 `%`를 그대로 둔다. 오류가 없다. UTF-8 decode without BOM은 잘못된 바이트를 U+FFFD로 바꾼다(실측 `%FF`).
- 직렬화(`:1062~1073`, `:237·238·241·250`): 집합에 없는 글자는 ASCII 영문자·숫자와 `*`, `-`, `.`, `_`뿐이다. 공백은 `+`, 나머지는 퍼센트 인코딩한다. 이름만 있는 항목도 `이름=`으로 쓴다.
- `encodeURIComponent`와의 차이(`:236`): URL 표준은 component percent-encode set이 `encodeURIComponent`와 같은 결과라고 하고, form 형식의 집합은 여기에 `!`, `'`, `(`, `)`, `~`를 더한 것이다. 공백은 `encodeURIComponent`에서 `%20`이다.
- 생성자(`:1194~1208`): 문자열이면 맨 앞의 `?` 하나를 빼고 파싱한다. 배열처럼 이터러블이면 이름과 값의 쌍으로, 그 밖의 객체면 자기 자신의 열거 가능한 프로퍼티의 키와 값으로 넣는다(그래서 `URL` 객체를 그대로 넘기면 항목이 0개다. 확인용 `urlObject`). 뒤 둘은 파싱하지 않으므로 `+`와 `%`가 글자 그대로다. 이름과 값은 문자열로 바뀐다(Web IDL USVString. 실측 `5`→`'5'`, `undefined`→`'undefined'`).
- 목록 메서드(`:1209~1227`): `get`은 첫 항목의 값이나 `null`, `getAll`은 전부, `set`은 첫 항목의 값을 바꾸고 나머지를 지우며 없으면 끝에 더한다. `append`·`set`·`delete`는 끝에 "Update this"를 한다. `delete`는 지운 것이 없어도 한다(실측: 없는 이름을 지워도 `?q=a%20b`가 `?q=a+b`가 됨).
- update(`:1202~1206`): `URL`에서 꺼낸 것(`url.searchParams`)이면 목록 전체를 직렬화해 URL의 query에 넣고, 빈 문자열이면 query를 null로 만든다. 따로 만든 것은 URL object가 null이라 아무것도 하지 않는다.
- `search` setter(`:1168~1173`): 쿼리를 다시 파싱하고, 같은 `searchParams`의 목록을 새 결과로 바꾼다. `[SameObject]`라 `url.searchParams`는 늘 같은 객체다(`:1078`).
- URL 파서의 query state(`:941~958`): `http` 같은 special URL에서 공백은 `%20`, `"`·`#`(setter일 때)·`<`·`>`·`'`와 ASCII 밖의 글자는 퍼센트 인코딩하고, `+`·`&`·`=`·`%`·`~`는 그대로 둔다. 그래서 URL 자체는 `+`를 바꾸지 않는다.
- form 제출(`forms.txt:1118~1122`): GET 제출은 같은 직렬화로 주소의 query를 만든다(실측: `C++ & D ~`가 `?q=C%2B%2B+%26+D+%7E`). 다만 form은 직렬화 전에 값의 줄바꿈을 CR LF로 바꾼다(실측: textarea의 `a\nb`가 form은 `a%0D%0Ab`, `URLSearchParams`는 `a%0Ab`).
- `encodeURIComponent`로 만든 값은 `URLSearchParams`가 그대로 읽는다(`+`는 `%2B`, 공백은 `%20`, `%`는 `%25`가 되므로). 반대로 `toString()`의 결과를 `decodeURIComponent`로 읽으면 공백 자리에 `+`가 남는다(실측 `q=C+++&+D`). `encodeURI`는 `+`와 `&`를 그대로 두므로 값에 쓰면 깨진다(실측). `toString()`의 `+`는 모두 공백에서 온 것이라 `%20`으로 바꿔도 된다(실측).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 예제·표·확인용 코드의 결과가 두 버전에서 같다. 예제의 `<script>`에 `"use strict";`를 붙여도 같다. 예제 소스를 치환해 만든 오답 모델 22개(부록)는 모두 실제와 다르고 같은 예제 안에서 겹치지 않는다.
- 기존 페이지: `URLSearchParams`를 다루는 개념 페이지는 없다(검색 0건). `encodeURI`·`encodeURIComponent`는 `app/concepts/global-object/content.mdx:94·209·288`이 다룬다. 다시 설명하지 않고 링크한다. `global-object`에는 `related`를 고정한 테스트가 없다.
- 실행기: `console.log`의 첫 인수에 `/%[sdifjoOc%]/`가 있으면 실패한다(`tests/helpers/run-browser-example.ts:53`). 부록의 예제·모델·확인용 코드의 첫 인수에는 없다. 문서는 `http://example.test/`에서 열리고 페이지 이동은 실패로 친다. 예제는 `new URL(...)`만 쓰고 이동하지 않는다.
- 이어진 공백은 화면에서 한 칸으로 보일 수 있다. 그래서 예제 2는 공백을 `_`로 바꿔 출력한다.
- 순위: 현재 126개, order 447 앞은 116개 → 117번째/127(`generator`는 117→118). 이전 `abort-controller`(446), 다음 `generator`(450).
- 홈 '객체' 검색: 새 title·summary·tags에 '객체'를 쓰지 않아 27개 그대로다. `navigation.spec.ts`의 순위 배열은 117→118, 122→123.
- 고정 테스트: `navigation.spec.ts`(카드 수 135·209행, 마지막 순위 143행, `/ 126` 100곳, 순위 배열, `abort-controller`·`generator` 블록 1423~1450행), `responsive.spec.ts:2654`, `app/lib/concepts.test.ts:104·111·112`, `ConceptPager.test.tsx`의 126 두 줄, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `docs/content-guide.md:226`(경로 목록 끝).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/url-search-params/examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`(`custom-elements/route.tsx`와 같은 내용).
- 현재: 없음.
- 변경:
  - 예제는 부록 원문 그대로. runtime `browser`, id는 파일명, expectedOutput은 부록 출력. `resources` 없음.
  - `meta.ts`: slug `url-search-params`, title `URLSearchParams: 'q=a+b'를 읽으면 왜 '+'가 공백이 될까`, category `browser`, order 447, reviewedAt `null`(마무리 때 그날 날짜).
    - summary: `URLSearchParams는 쿼리의 +를 공백으로 읽고, 공백을 +로 씁니다. decodeURIComponent와 다른 점, url.search의 %20이 +로 바뀌는 때, 같은 이름의 여러 값과 잘못된 % 표기를 읽는 규칙을 URL 표준과 Chromium으로 확인합니다.`(160자 이하 확인)
    - tags: `URLSearchParams`, `URL`, `searchParams`, `쿼리 문자열`, `query string`, `퍼센트 인코딩`, `application/x-www-form-urlencoded`, `encodeURIComponent`, `decodeURIComponent`, `%20`, `getAll`.
    - goals 4개(백틱 금지): 쿼리의 +와 %2B가 각각 무엇으로 읽히는지 형식의 규칙으로 설명 / 값에 +나 &가 들어 있을 때 깨지지 않게 쿼리를 만드는 방법 선택 / searchParams를 바꿀 때 주소의 쿼리 표기가 어떻게 바뀌는지 예측 / 같은 이름의 여러 값과 잘못된 % 표기를 읽은 결과 예측. 문장은 "~할 수 있다"로 끝낸다.
    - prerequisites: `global-object`(전역 객체). related 4개(테스트에 고정, 본문에서 모두 링크): `global-object`(도입, encodeURIComponent), `iterable-for-of`(생성자에 주는 쌍의 목록), `fetch`(만든 쿼리를 붙인 주소), `error-handling`(예제 5의 try/catch).
    - simplifications: Chromium 실측(156, 159)과 근거 표준(2026-12-23 사본), 다른 브라우저 미확인 / 제외 목록(1절) / 주소는 모두 `http` 주소로 확인했고 special이 아닌 scheme은 다루지 않는다 / 받는 서버가 `+`를 공백으로 읽는지는 서버가 정한다 / 예제 2의 `show`는 이어진 공백을 보이려고 `_`로 바꾼 도구다 / try...catch와 `e.name`은 try/catch/finally 개념에서 / `URL`·`URLSearchParams`·console은 ECMAScript가 아니라 호스트 API다.
    - references: URL 표준 `#concept-urlencoded-parser`, `#concept-urlencoded-serializer`, `#application-x-www-form-urlencoded-percent-encode-set`, `#percent-decode`, `#urlsearchparams-initialize`, `#concept-urlsearchparams-update`, `#dom-url-search`, `#query-state`, HTML 표준 `form-control-infrastructure.html#submit-mutate-action`, ECMAScript `sec-decodeuricomponent-encodeduricomponent`, MDN ko `Web/API/URLSearchParams`, `…/URLSearchParams/URLSearchParams`, `…/URL/searchParams`(앵커·200 확인함. MDN ko의 `getAll`은 404라 넣지 않는다).
  - `tables.ts`: `resultRows`(6행, 출력 줄을 ` / `로 이음), `readRows`(부록 읽기 표 8행), `writeRows`(부록 쓰기 표 13행).
- 이유: 직전 브라우저 개념과 같은 구성. ECMAScript 예제로 두면 `vm` 컨텍스트에 `URL`이 없다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t url-search-params` 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/url-search-params/content.mdx`.
- 변경:
  - 도입 2문단: `new URLSearchParams('q=a+b').get('q')`는 `a b`, `decodeURIComponent('a+b')`는 `a+b`(예제 1). 한 문장 답(쿼리를 HTML form이 쓰는 `application/x-www-form-urlencoded` 형식으로 읽고, 이 형식은 `+`를 공백으로 읽는다) → `global-object` 링크, "쿼리"는 주소의 `?` 뒤부터 `#` 앞까지라고 정의.
  - `## 동작 원리`
    1. `### 읽을 때: +를 공백으로 바꾼 다음 퍼센트 표기를 푼다` — 인용 1개. 단계 순서: `&`로 나눔 → 첫 `=` → `+` 치환 → 퍼센트 표기 → UTF-8. 그래서 `%2B`는 `+`(예제 1). 읽기 표. 빈 조각과 `=`가 없는 이름(확인용 `empties`), 이름의 대소문자를 구분한다. 생성자에 준 문자열에서는 `#`도 값의 글자다(주소에서는 `#`이 쿼리를 끝낸다. 확인용 `mark`).
    2. `### 잘못된 퍼센트 표기는 오류가 아니다` — `%` 뒤가 16진 숫자 두 개가 아니면 `%`를 그대로 둔다. UTF-8로 풀 수 없는 바이트는 U+FFFD. `decodeURIComponent`는 둘 다 `URIError`(예제 5). `error-handling` 링크.
    3. `### 쓸 때: 공백은 +, 나머지는 퍼센트 표기` — 그대로 남는 글자는 영문자·숫자와 `*`·`-`·`.`·`_`. 쓰기 표(세 열: `URLSearchParams`, `encodeURIComponent`, `url.search`에 대입). 셋째 열은 `&`·`+`·`%`를 그대로 두므로 값을 지켜 주지 않는다고 표 옆에 적는다(확인용 `concat`). HTML form의 GET 제출도 글자를 이 규칙으로 쓴다(표준. 줄바꿈은 form이 먼저 CR LF로 바꾼다는 단서를 함께 적는다). `encodeURIComponent`로 만든 값은 `URLSearchParams`가 그대로 읽지만 반대 방향은 `+`가 남는다(확인용 `back`). 공백을 `%20`으로 써야 하면 `toString()`의 `+`를 `%20`으로 바꿀 수 있고, 값의 `+`는 이미 `%2B`라 섞이지 않는다(확인용).
    4. `### 문자열은 파싱하고, 이름과 값으로 준 것은 파싱하지 않는다` — 생성자의 세 입력(문자열, 이름과 값의 쌍 목록, 이터러블이 아닌 객체)과 `append`·`set`. 값은 문자열로 바뀐다(`undefined`→`'undefined'`, 확인용 `values`). 문자열로 줄 때만 맨 앞의 `?` 하나를 뺀다. 예제 6처럼 주소 문자열(`url.href`)을 넘기면 첫 이름이 `http://example.test/list?page`가 된다(확인용 `mark`). `URL` 객체를 그대로 넘기면 항목이 0개다(확인용 `urlObject`). 둘 다 `url.search`나 `url.searchParams`를 쓴다. `iterable-for-of` 링크. 만든 쿼리를 주소에 붙여 요청하는 것은 `fetch` 링크.
    5. `### 이름 하나에 값이 여러 개일 수 있다` — 목록이다. `get`·`getAll`·`size`·`set`·`append`·`delete`(예제 4). 이름만 준 `delete`는 같은 이름을 모두 지운다(예제 4의 넷째 줄). 없는 이름은 `null`, 값이 없는 이름은 `''`(확인용 `empties`). `p.t`처럼 프로퍼티로는 읽을 수 없고 `JSON.stringify(p)`는 `{}`, `Object.fromEntries(p)`는 마지막 값만 남는다(확인용 `props`).
    6. `### url.searchParams를 바꾸면 쿼리 전체를 다시 쓴다` — `new URL(…)`과 `url.search`, `url.searchParams`를 먼저 한 문장씩 소개한다. URL을 만들 때 공백은 `+`가 아니라 `%20`이 되고, `+`와 `~`는 그대로 남는다(확인용 `make`. 따옴표·`<`·`>`·한글도 퍼센트 표기가 되므로 "공백만"이라고 쓰지 않는다). 읽기만 하면 바뀌지 않고, `append`·`set`·`delete`를 부르면 목록 전체를 직렬화한 값이 쿼리가 된다. 없는 이름을 지워도 같다(예제 3). `url.search += '&r=1'`처럼 글자로 이어 붙이면 다시 쓰지 않는다(확인용 `plusEq`). 항목이 하나도 남지 않으면 `?`도 없어진다(확인용 `sameSet`). 반대로 `url.search`에 대입하면 같은 `searchParams`가 새 값을 읽는다(예제 6). 따로 만든 `new URLSearchParams(url.search)`는 이어지지 않아 `url.search`에 다시 대입해야 한다.
    7. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz. 선택지는 부록 모델 전부와 정답. 해설은 모델 이름의 범위 안에서만 쓴다(2A는 `&` 분리를 흉내 내지 않는다). 정답 위치를 섞는다.
  - `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(22개 모두) → `### 흔한 오해` Callout 4개: "URL에서 +는 언제나 공백이다" / "URLSearchParams와 decodeURIComponent는 같은 방식으로 읽는다" / "searchParams.append는 쿼리 끝에 글자를 붙인다" / "set은 이름이 같은 항목을 모두 새 값으로 바꾼다".
- 주의사항: "+는 공백"에는 늘 "이 형식으로 읽을 때"나 `URLSearchParams`를 주어로 붙인다. URL 자체(`url.search`)는 `+`를 바꾸지 않는다. "표기가 바뀐다"와 "값이 바뀐다"를 구분한다(`%20`→`+`는 표기만 바뀌고 `get`의 값은 같다). "오류가 없다"는 퍼센트 표기에 한정한다(쌍의 길이가 2가 아니면 생성자가 TypeError, 본문에 쓴다, 확인용 `wrong`). 서버의 동작을 단정하지 않는다. "이어져 있다"의 주어는 `url.searchParams`로, "이어져 있지 않다"의 주어는 `new URLSearchParams(url.search)`로 쓴다("주소에서 꺼낸 것"은 둘 다 가리킬 수 있다). "보통의 객체"는 쓰지 않고 "이터러블이 아닌 객체"로 쓴다. 표준 절 번호 금지. 인용은 문장 전체. 끼운 문장 뒤 지시어 재확인. MDX의 `{`·`<`와 firstProseLine의 밑줄·별표 주의. 표 칸은 `rows.map`으로 그린다. 독자용 본문에 "테스트"를 쓰지 않는다. '객체'는 title·summary·tags에는 쓰지 않는다. 이어진 공백은 글자로 풀어 쓴다("`C` 뒤에 공백 세 칸").
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과.

### 3. 개념 테스트
- 대상: `app/concepts/url-search-params/concept.test.ts`(`custom-elements/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용).
- 변경: 메타 조건 / 결과 표 6행의 순서·제목·출력 = 예제 제목과 expectedOutput(`custom-elements/concept.test.ts`의 같은 검사) / 퀴즈 정답 = expectedOutput, 선택지 = 모델 출력 / 부록의 소스 치환 22개를 `rep`로 만들어 실행하면 부록 출력과 같고, 실제와 다르며, 서로 겹치지 않음 / strict 접두 동일 / 읽기 표 8행·쓰기 표 13행을 Chromium에서 실행해 모든 칸과 열 머리까지 대조 / 확인용 코드(부록)와, 그 결과를 적은 본문 문장이 함께 있는지 대조 / 표준 인용 문자열 / 본문이 가리키는 행 번호 / 금지 표현(`URL에서 +는 공백`, `쿼리 끝에 글자를 붙`, `공백만 %20`; Callout과 PredictQuiz 제외) / 본문 링크 ⊂ related / `global-object`의 `related`와 본문 링크.
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다. 표준을 다시 구현한 모형 대신 소스 치환을 쓰는 것은 기존 개념의 방식이고, 모형 자체의 결함이 생기지 않기 때문이다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유한다. 확인용 코드는 부록의 `log`(인수를 한 문자열로 이음)를 그대로 쓴다.
- 완료 조건: `npx vitest run app/concepts/url-search-params` 통과. 표의 한 칸과 본문의 확인용 결과 하나를 일부러 바꾸면 실패하는지 확인하고 되돌린다.

### 4. 연결·순위·등록
- 대상: `app/concepts/global-object/content.mdx`·`meta.ts`, 2절 고정 테스트 목록, `docs/content-guide.md`.
- 변경:
  - `global-object/content.mdx:94` 문단 끝("…URIError를 던집니다." 뒤)에 "쿼리 문자열을 읽고 쓰는 `URLSearchParams`는 `decodeURIComponent`와 달리 `+`를 공백으로 읽고, 잘못된 퍼센트 표기에 오류를 던지지 않습니다. [URLSearchParams](/concepts/url-search-params)에서 다룹니다."를 더한다. `meta.ts`의 `related` 끝에 `url-search-params`.
  - 126→127, 117 이상 순위 +1, 새 pager 블록(117/127, 이전 `/concepts/abort-controller`, 다음 `/concepts/generator`), 이웃 두 블록의 href, `URL_SEARCH_PARAMS_PATH`, a11y 케이스 `URLSearchParams`, responsive 가로 스크롤 케이스, build-output describe(표 region 3개, `<details` 6개), content-guide 경로 목록.
- 이유: `encodeURIComponent`를 읽은 독자가 바로 만나는 차이라 한 문장으로 잇는다.
- 주의사항: `ConceptPager.test.tsx`의 126 두 줄을 빠뜨리지 않는다. 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept app/concepts/global-object tests/content-integrity.test.ts` 통과, `grep -rn "/ 126" tests/e2e app` 0건.

### 5. 전체 검증과 브라우저 확인
- 대상: 전체.
- 변경: 없음(검증만). 로드맵 문서 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(묶음으로 나눠 실행). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "url-search-params|URLSearchParams|홈 학습 순서 보기"`(공통 코드를 바꾸지 않으므로 관련 e2e만. 서버 하나를 띄우고 `--output`을 나눠 동시에 돌린다).
- 브라우저: `/concepts/url-search-params`를 데스크톱과 375px·다크 모드로 열어 표 세 개가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크, 콘솔 오류 0을 확인한다.
- 회귀: `/concepts/global-object`의 새 문장과 링크, `/concepts/abort-controller`의 다음 링크, `/concepts/generator`의 이전 링크, 홈의 `?q=` 검색.

## 부록
### 예제 원문과 출력

#### 예제 1: `plus.html`

출력: `a b / a b / a+b / a+b`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
console.log(new URLSearchParams('q=a+b').get('q'));
console.log(new URLSearchParams('q=a%20b').get('q'));
console.log(new URLSearchParams('q=a%2Bb').get('q'));
console.log(decodeURIComponent('a+b'));
</script>
</body>
</html>
```

#### 예제 2: `write.html`

출력: `C___ / C++_&_D / C++_&_D / q=C%2B%2B+%26+D`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const show = (text) => text.replaceAll(' ', '_');
const word = 'C++ & D';
console.log(show(new URLSearchParams('q=' + word).get('q')));
console.log(show(new URLSearchParams('q=' + encodeURIComponent(word)).get('q')));
const p = new URLSearchParams({ q: word });
console.log(show(p.get('q')));
console.log(p.toString());
</script>
</body>
</html>
```

#### 예제 3: `rewrite.html`

출력: `?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a+b&x=%7E&r=1 / ?q=a+b`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const url = new URL('http://example.test/?q=a%20b&x=~');
console.log(url.search);
console.log(url.searchParams.get('q'), url.search);
url.searchParams.append('r', '1');
console.log(url.search);
const other = new URL('http://example.test/?q=a%20b');
other.searchParams.delete('none');
console.log(other.search);
</script>
</body>
</html>
```

#### 예제 4: `multi.html`

출력: `a ["a","b"] 3 / t=a&u=c&t=b&t=d / t=x&u=c / null u=c`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const p = new URLSearchParams('t=a&u=c&t=b');
console.log(p.get('t'), JSON.stringify(p.getAll('t')), p.size);
p.append('t', 'd');
console.log(p.toString());
p.set('t', 'x');
console.log(p.toString());
p.append('t', 'y');
p.delete('t');
console.log(p.get('t'), p.toString());
</script>
</body>
</html>
```

#### 예제 5: `malformed.html`

출력: `100% %zz / 3 fffd / q=100%25&r=%25zz&s=a%EF%BF%BDb / URIError URIError`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const p = new URLSearchParams('q=100%&r=%zz&s=a%FFb');
console.log(p.get('q'), p.get('r'));
console.log(p.get('s').length, p.get('s').charCodeAt(1).toString(16));
console.log(p.toString());
function decode(text) {
  try {
    return decodeURIComponent(text);
  } catch (e) {
    return e.name;
  }
}
console.log(decode('100%'), decode('a%FFb'));
</script>
</body>
</html>
```

#### 예제 6: `link.html`

출력: `null 1 / ?page=1 page=2 / 3 2 / ?page=2 true`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const url = new URL('http://example.test/list?page=1');
console.log(new URLSearchParams(url.href).get('page'), new URLSearchParams(url.search).get('page'));
const copy = new URLSearchParams(url.search);
copy.set('page', '2');
console.log(url.search, copy.toString());
const live = url.searchParams;
url.search = '?page=3';
console.log(live.get('page'), copy.get('page'));
url.search = copy;
console.log(url.search, live === url.searchParams);
</script>
</body>
</html>
```

### 오답 모델 22개

`[찾을 글자, 바꿀 글자]`를 예제 소스에 차례로 적용한다(찾을 글자는 정확히 한 번 나온다). 이름은 틀린 설명, 뒤의 값은 실제로 실행한 출력이다.

예제 1

- 1A `+`를 그대로 둔다: `a+b / a b / a+b / a+b`

```js
["<script>\n","<script>\n{ const R = URLSearchParams; window.URLSearchParams = class extends R { constructor(s) { super(s.replaceAll('+', '%2B')); } }; }\n"]
```

- 1B 퍼센트 표기를 먼저 풀고 `+`를 공백으로 바꾼다: `a b / a b / a b / a+b`

```js
["<script>\n","<script>\n{ const R = URLSearchParams; window.URLSearchParams = class extends R { constructor(s) { super(s.replaceAll('%2B', '+')); } }; }\n"]
```

- 1C `decodeURIComponent`도 `+`를 공백으로 바꾼다: `a b / a b / a+b / a b`

```js
["decodeURIComponent('a+b')","decodeURIComponent('a+b'.replaceAll('+', ' '))"]
```

예제 2

- 2A 이름과 값으로 준 값의 `+`와 퍼센트 표기도 푼다: `C___ / C++_&_D / C___&_D / q=C+++%26+D`

```js
["{ q: word }","'q=' + word.replaceAll('&', '%26')"]
```

- 2B `encodeURIComponent`와 같은 표기로 쓴다: `C___ / C++_&_D / C++_&_D / q=C%2B%2B%20%26%20D`

```js
["console.log(p.toString())","console.log('q=' + encodeURIComponent(p.get('q')))"]
```

- 2C 문자열을 읽을 때 `+`를 그대로 둔다: `C++_ / C++_&_D / C++_&_D / q=C%2B%2B+%26+D`

```js
["<script>\n","<script>\n{ const R = URLSearchParams; window.URLSearchParams = class extends R { constructor(s) { super(typeof s === 'string' ? s.replaceAll('+', '%2B') : s); } }; }\n"]
```

예제 3

- 3A 새 항목만 쿼리 끝에 붙인다: `?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a%20b&x=~&r=1 / ?q=a%20b`

```js
["url.searchParams.append('r', '1');","url.search += '&r=1';"]
["other.searchParams.delete('none');",""]
```

- 3B URL을 만들 때 이미 `+`로 바꾼다: `?q=a+b&x=%7E / a b ?q=a+b&x=%7E / ?q=a+b&x=%7E&r=1 / ?q=a+b`

```js
["&x=~');","&x=~');\nurl.searchParams.delete('none');"]
```

- 3C 실제로 바뀐 것이 있을 때만 다시 쓴다: `?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a+b&x=%7E&r=1 / ?q=a%20b`

```js
["other.searchParams.delete('none');",""]
```

- 3D `searchParams`를 바꿔도 URL은 그대로다: `?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a%20b&x=~ / ?q=a%20b`

```js
["url.searchParams.append('r', '1');",""]
["other.searchParams.delete('none');",""]
```

예제 4

- 4A 이름마다 마지막 값 하나만 남는다: `b ["b"] 2 / t=d&u=c / t=x&u=c / null u=c`

```js
["new URLSearchParams('t=a&u=c&t=b')","new URLSearchParams({ t: 'b', u: 'c' })"]
["p.append('t', 'd')","p.set('t', 'd')"]
["p.append('t', 'y')","p.set('t', 'y')"]
```

- 4B `set`은 첫 항목만 바꾸고 나머지를 둔다: `a ["a","b"] 3 / t=a&u=c&t=b&t=d / t=x&u=c&t=b&t=d / null u=c`

```js
["p.set('t', 'x');","p.delete('t');\np.delete('u');\nfor (const [k, v] of [['t', 'x'], ['u', 'c'], ['t', 'b'], ['t', 'd']]) p.append(k, v);"]
```

- 4C `set`은 지우고 끝에 다시 넣는다: `a ["a","b"] 3 / t=a&u=c&t=b&t=d / u=c&t=x / null u=c`

```js
["p.set('t', 'x');","p.delete('t');\np.append('t', 'x');"]
```

- 4D `delete`는 첫 항목만 지운다: `a ["a","b"] 3 / t=a&u=c&t=b&t=d / t=x&u=c / y u=c&t=y`

```js
["p.delete('t');","p.delete('t', 'x');"]
```

예제 5

- 5A UTF-8로 풀 수 없으면 원문을 남긴다: `100% %zz / 5 25 / q=100%25&r=%25zz&s=a%25FFb / URIError URIError`

```js
["s=a%FFb","s=a%25FFb"]
```

- 5B 잘못된 `%`를 지운다: `100 zz / 3 fffd / q=100&r=zz&s=a%EF%BF%BDb / URIError URIError`

```js
["q=100%&r=%zz","q=100&r=zz"]
```

- 5C `toString()`은 받은 문자열을 그대로 준다: `100% %zz / 3 fffd / q=100%&r=%zz&s=a%FFb / URIError URIError`

```js
["p.toString()","'q=100%&r=%zz&s=a%FFb'"]
```

- 5D `decodeURIComponent`도 오류 없이 읽는다: `100% %zz / 3 fffd / q=100%25&r=%25zz&s=a%EF%BF%BDb / 100% a�b`

```js
["return decodeURIComponent(text)","return new URLSearchParams('x=' + text).get('x')"]
```

예제 6

- 6A 주소 전체에서 쿼리를 찾아 읽는다: `1 1 / ?page=1 page=2 / 3 2 / ?page=2 true`

```js
["url.href","url.search"]
```

- 6B 따로 만든 것도 URL과 이어져 있다: `null 1 / ?page=2 page=2 / 3 3 / ?page=3 true`

```js
["const copy = new URLSearchParams(url.search)","const copy = url.searchParams"]
```

- 6C `search`에 대입해도 `searchParams`는 옛 값이다: `null 1 / ?page=1 page=2 / 1 2 / ?page=2 true`

```js
["url.search = '?page=3';",""]
```

- 6D `search`에 대입하면 `searchParams`가 새로 만들어진다: `null 1 / ?page=1 page=2 / 1 2 / ?page=2 false`

```js
["const live = url.searchParams","const live = new URLSearchParams(url.search)"]
```

### 읽기 표(`readRows`)와 쓰기 표(`writeRows`)

읽기 표의 열: 쿼리의 값 | `URLSearchParams`의 `get` | `decodeURIComponent`. 쓰기 표의 열: 글자 | `URLSearchParams`의 `toString()` | `encodeURIComponent` | `url.search`에 대입. `" "`은 표에서 "공백"으로 적고, U+FFFD는 `U+FFFD`로 적는다.

```text
readTable
   a+b | "a b" | "a+b"
   a%20b | "a b" | "a b"
   a%2Bb | "a+b" | "a+b"
   a%252Bb | "a%2Bb" | "a%2Bb"
   100% | "100%" | URIError
   %zz | "%zz" | URIError
   %FF | "�" | URIError
   %ED%95%9C | "한" | "한"
```

```text
writeTable
   " " | + | %20 | %20
   "+" | %2B | %2B | +
   "&" | %26 | %26 | &
   "=" | %3D | %3D | =
   "#" | %23 | %23 | %23
   "%" | %25 | %25 | %
   "~" | %7E | ~ | ~
   "'" | %27 | ' | %27
   "!" | %21 | ! | !
   "(" | %28 | ( | (
   "*" | * | * | *
   "-" | - | - | -
   "한" | %ED%95%9C | %ED%95%9C | %ED%95%9C
```

### 확인용 코드와 결과

`log`는 인수를 ` | `로 이어 출력한다.

- `readTable`

```text
for(const s of ['a+b','a%20b','a%2Bb','a%252Bb','100%','%zz','%FF','%ED%95%9C']){let d;try{d=JSON.stringify(decodeURIComponent(s))}catch(e){d=e.name}log(s,JSON.stringify(new URLSearchParams('q='+s).get('q')),d)}
→ a+b | "a b" | "a+b"
→ a%20b | "a b" | "a b"
→ a%2Bb | "a+b" | "a+b"
→ a%252Bb | "a%2Bb" | "a%2Bb"
→ 100% | "100%" | URIError
→ %zz | "%zz" | URIError
→ %FF | "�" | URIError
→ %ED%95%9C | "한" | "한"
```

- `writeTable`

```text
for(const c of [' ','+','&','=','#','%','~',"'",'!','(','*','-','한']){const u=new URL('http://example.test/');u.search='?q='+c;log(JSON.stringify(c),new URLSearchParams({q:c}).toString().slice(2),encodeURIComponent(c),u.search.slice(3))}
→ " " | + | %20 | %20
→ "+" | %2B | %2B | +
→ "&" | %26 | %26 | &
→ "=" | %3D | %3D | =
→ "#" | %23 | %23 | %23
→ "%" | %25 | %25 | %
→ "~" | %7E | ~ | ~
→ "'" | %27 | ' | %27
→ "!" | %21 | ! | !
→ "(" | %28 | ( | (
→ "*" | * | * | *
→ "-" | - | - | -
→ "한" | %ED%95%9C | %ED%95%9C | %ED%95%9C
```

- `empties`

```text
const p=new URLSearchParams('a&b=&=c&&d=1=2');log(JSON.stringify([...p]),p.size,JSON.stringify(p.get('a')),p.get('zz'))
→ [["a",""],["b",""],["","c"],["d","1=2"]] | 4 | "" | null
```

- `mark`

```text
log(new URLSearchParams('?q=1').get('q'),new URLSearchParams('??q=1').get('?q'),new URLSearchParams('q=1#h').get('q'),new URLSearchParams('Q=1').get('q'),new URLSearchParams('http://example.test/list?page=1').get('http://example.test/list?page'))
→ 1 | 1 | 1#h | null | 1
```

- `values`

```text
const p=new URLSearchParams({n:5,u:undefined,a:[1,2]});log(p.toString(),typeof p.get('n'),p.get('u')==='undefined');log(new URLSearchParams([['t','a'],['t','b']]).toString())
→ n=5&u=undefined&a=1%2C2 | string | true
→ t=a&t=b
```

- `props`

```text
const p=new URLSearchParams('t=a&t=b');log(p.t,JSON.stringify(p),JSON.stringify(Object.fromEntries(p)),JSON.stringify([...p]))
→ undefined | {} | {"t":"b"} | [["t","a"],["t","b"]]
```

- `back`

```text
const p=new URLSearchParams({q:'C++ & D'});log(decodeURIComponent(p.toString()));log(p.toString().replaceAll('+','%20'));log(decodeURIComponent(p.toString().replaceAll('+','%20')));log(JSON.stringify(new URLSearchParams('q='+encodeURI('C++ & D')).get('q')));log(new URLSearchParams(p.toString()).get('q'))
→ q=C+++&+D
→ q=C%2B%2B%20%26%20D
→ q=C++ & D
→ "C   "
→ C++ & D
```

- `sameSet`

```text
const u=new URL('http://example.test/?q=a%20b');u.searchParams.set('q',u.searchParams.get('q'));log(u.search);const v=new URL('http://example.test/?q=1');v.searchParams.delete('q');log(JSON.stringify(v.search),v.href)
→ ?q=a+b
→ "" | http://example.test/
```

- `make`

```text
log(new URL('http://example.test/?q=a b+c~').search);log(new URL('http://example.test/?q="<>한').search)
→ ?q=a%20b+c~
→ ?q=%22%3C%3E%ED%95%9C
```

- `urlObject`

```text
const u=new URL('http://example.test/list?page=1');log(new URLSearchParams(u).size,new URLSearchParams(u.search).size);log(JSON.stringify([...new URLSearchParams('http://example.test/a=b?page=1')]))
→ 0 | 1
→ [["http://example.test/a","b?page=1"]]
```

- `plusEq`

```text
const u=new URL('http://example.test/?q=a%20b&x=~');u.search+='&r=1';log(u.search);const v=new URL('http://example.test/?q=abc');v.searchParams.append('r','1');log(v.search)
→ ?q=a%20b&x=~&r=1
→ ?q=abc&r=1
```

- `newline`

```text
log(new URLSearchParams({q:'a\nb'}).toString())
→ q=a%0Ab
```

- `raw`

```text
const u=new URL('http://example.test/?q=a b+c&r=100%&s=%zz');log(u.search);log(u.searchParams.get('q'),u.searchParams.get('r'),u.searchParams.get('s'))
→ ?q=a%20b+c&r=100%&s=%zz
→ a b c | 100% | %zz
```

- `concat`

```text
const w='C++ & D';const u=new URL('http://example.test/');u.search='?q='+w;log(u.search,JSON.stringify(u.searchParams.get('q')),u.searchParams.size,JSON.stringify([...u.searchParams]));u.search='';u.searchParams.set('q',w);log(u.search,u.searchParams.get('q'))
→ ?q=C++%20&%20D | "C   " | 2 | [["q","C   "],[" D",""]]
→ ?q=C%2B%2B+%26+D | C++ & D
```

- `pairErr`

```text
for(const i of [[['a']],['ab'],'ab']){try{log(JSON.stringify([...new URLSearchParams(i)]))}catch(e){log(e.name)}}
→ TypeError
→ TypeError
→ [["ab",""]]
```

## 변경 이력
- 2026-12-23 (리뷰 지적): 본문 문장 5개를 고침. `url.search` 대입이 값을 깨는 글자를 `&`·`=`·`+`에서 `&`·`+`·`%`로(`=`는 첫 번째에서만 나누므로 값이 남는다), `set` 결과에 "새로 만든 URL에서" 추가, 주소 맨 끝의 공백은 지워진다는 조건, 쿼리가 비면 `url.search`가 빈 문자열이라는 조건, `copy` 자체가 바뀐다고 읽히는 표현. 승인 조건은 그대로 — 영향 단계 2·3
- 2026-12-23 (사용자 검토 7건): "보통의 객체"를 "이터러블이 아닌 객체"로 바꾸고 `URL` 객체가 0개인 이유 추가 / 생성자가 TypeError를 던지는 입력 추가(`['ab']`는 길이가 아니라 원소가 문자열이라서) / 탭과 줄바꿈이 지워지는 규칙과 맨 앞 공백 추가 / 파싱 전에 UTF-8 바이트로 바꾸는 단계 추가(단계 번호는 유지) / U+FFFD가 하나 이상이라는 조건 / form의 인코딩 전제 / "percent-encoded byte" 병기. 승인 조건은 그대로 — 영향 단계 2·3
- 2026-12-23 (사용자 재검토 1건): 심벌의 TypeError가 이터러블이 아닌 객체에만 있는 것처럼 읽히는 문장을 고침. 이름이나 값이 심벌이면 어느 방법으로 주든 TypeError이고, 심벌 키를 건너뛰지 않는 것이 객체 입력의 규칙이다. 원인은 ToString으로 적음(`String(심벌)`은 오류가 아니라서 "문자열로 바뀌지 않는다"고 쓰지 않음) — 영향 단계 2·3

## 구현 진행

- baseline (2026-12-23, `916ee80`): typecheck 오류 0 / lint 0 / format:check 통과 / `npm test` 10,356개 통과(샤드 2개) / build·e2e는 직전 작업 결과를 쓰고 새로 실행하지 않음
- 작업 전 미커밋: `.gitignore`(사용자 변경, 건드리지 않음)
- [x] 1. 예제·메타·표 데이터 — 예제 6개 실행 통과(부록 원문과 `cmp` 동일), typecheck·eslint·prettier 통과, summary 153자
- [x] 2. 본문 — `content-integrity`·`result-tables` 1,982개 통과, 행 번호·모델 배제 문장을 예제 원문과 대조. form의 줄바꿈 문장은 표준대로 "이름과 값"으로 고침
- [x] 3. 개념 테스트 — `concept.test.ts` 18개 통과. 부록에 없던 확인용 코드 `keep`(그대로 남는 글자)·`setNew`(없는 이름의 set)를 본문 문장 확인용으로 더함
- [x] 4. 연결·순위·등록 — 계산한 순위와 e2e의 101곳 일치, `/ 126` 0건, 새 개념 117/127
- [x] 5. 전체 검증 — lint·format:check·typecheck 통과, `npm test` 10,393개 통과(샤드 4개), `test:build` 967개 통과, 관련 e2e 24개 통과(전체 e2e 미실행). 브라우저: 데스크톱·375px 다크에서 표 안에서만 스크롤, 퀴즈 6개의 정답·오답 판정, 이전/다음, 전역 객체 링크, 홈 검색, 콘솔 오류 0
- 리뷰 1차(sub agent 2개, Sonnet, 정확성·요구사항 / 엣지 케이스): High 2(수정, 단계 2) · Low 3(표현 수정) · Low 5(보고) → 메인 재리뷰 통과. 재현은 Chromium 156과 Chrome 159에서 메인이 실행
  - High(수정): `content.mdx` `url.search` 대입이 값을 깨는 글자를 `=`로 잘못 적고 `%`를 빠뜨림 / 같은 문단의 `set` 결과가 문장 순서대로 실행하면 다름
  - 표현 수정: 주소 맨 끝의 공백 / 빈 쿼리의 `url.search` / `copy` 자체가 바뀐다고 읽히는 문장
  - Low: `content.mdx` "CR LF" 풀이 없음 / `meta.ts` "special이 아닌 scheme" 풀이 없음 / `content.mdx` `try`/`catch` 링크 문장에 무엇을 다루는지 없음 / `content.mdx` `URL` 객체를 넘기면 0개인 이유 없음 / `concept.test.ts` 일부 설명 문장은 실행 결과와 묶이지 않음
- 리뷰 수정 뒤 전체 검증: lint·format:check·typecheck 통과, `npm test` 10,393개, `test:build` 967개, 관련 e2e 24개 통과. 수정한 121행 문단은 데스크톱 화면에서 다시 확인(콘솔 오류 0). 375px 다크 화면은 수정 전 본문으로 확인
- 사용자 검토 7건 반영(Low, 단계 2·3) → 메인 재리뷰 통과. 재현은 Chromium 156과 Chrome 159, form의 인코딩은 표준 원문으로만 확인. 함께 고친 것: "두 경우 모두"의 지시 대상. 검증: lint·format:check·typecheck, `npm test` 10,393개, `test:build` 967개, 관련 e2e 24개 통과, 데스크톱·375px 다크 화면 확인. 남은 Low 4건(`URL` 객체 항목은 해결)
- 사용자 재검토 1건 반영(Low, 단계 2·3) → 메인 재리뷰 통과. 이름·값 심벌 8가지와 열거 불가능한 심벌 키를 Chromium 156과 Chrome 159에서 실행. 전체 검증 다시 통과(10,393 / 967 / 24개)
- 승인 시점 상태(계획 문서·검수 가이드 제외): 수정 10개 +166 −114(`.gitignore`는 사용자 변경이라 제외), 신규 `app/concepts/url-search-params/` 11개 1,443줄

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, `global-object`의 문장과 `related` 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - `new URL`, `url.search`, `url.searchParams` 소개를 쓰기 표 앞으로 옮김. 표의 마지막 열이 먼저 필요로 한다.
  - 계획에서 "본문에는 쓰지 않아도 된다"고 한 생성자의 `TypeError`를 본문에 넣음.
  - 탭과 줄바꿈이 지워지는 규칙, UTF-8 바이트로 바꾸는 단계, form의 인코딩 전제를 더함.
  - 확인용 코드를 계획 부록보다 늘려 새 문장들을 실행 결과와 묶음.
  - reviewedAt 2026-12-23 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 2건(`url.search` 대입 문단) 수정·재리뷰 통과. 사용자가 전달한 검토 7건과 재검토 1건 모두 반영. 남긴 Low 4건은 보고한 뒤 최종 승인으로 그대로 둠.

### 후속 작업
- [ ] 로드맵 14의 5번 localStorage 계획(시작 전 사용자 확인)
- [ ] (선택) 남긴 Low 4건: "CR LF" 풀이, `meta.ts`의 "special이 아닌 scheme" 풀이, `try`/`catch` 링크 문장에 무엇을 다루는지, 테스트와 묶이지 않은 설명 문장

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] `url.search` 대입이 값을 깨는 글자를 `&`, `+`, `%`로 적음 — 처음에는 `=`를 넣고 `%`를 빠뜨렸다. 파서는 첫 `=`에서만 나누므로 값 안의 `=`는 남고, `%41`은 `A`로 풀린다.
- [Claude 판단] UTF-8 바이트로 바꾸는 단계를 목록 앞 문장에 넣음 — 목록의 항목으로 넣으면 본문이 가리키는 3번·4번 단계의 번호가 밀린다.
- [Claude 판단] 심벌이 `TypeError`인 원인을 ToString으로 적음 — `String(심벌)`은 오류 없이 문자열을 돌려주므로 "심벌은 문자열로 바뀌지 않는다"는 틀린 설명이 된다.
- [무검토 승인] 문자열로 이어 붙일 때 값이 깨지는 것, 주소 전체를 넘기는 실수, 이어진 것과 따로 만든 것의 차이를 로드맵보다 넓혀 넣음 — 직접 쓸 때 바로 만나거나, 쿼리 표기가 바뀌는 이유를 설명하는 데 필요하다.
- [무검토 승인] 시뮬레이터 없이 비교 표 두 개(읽기 8행, 쓰기 13행)와 결과 표로 설명함.
- "이터러블이 아닌 객체" 용어, `URL` 객체가 0개인 이유, `TypeError`를 던지는 입력, 탭과 줄바꿈, U+FFFD의 개수, form의 인코딩 전제, 심벌 규칙의 범위 — 사용자가 전달한 검토로 반영.

#### 배경지식
- `application/x-www-form-urlencoded` 파서는 `+`를 공백으로 바꾼 다음에 퍼센트 표기를 푼다. 그래서 `%2B`는 `+`로 남는다.
- URL 파서와 이 형식은 다른 규칙이다. URL을 만들 때 쿼리의 `+`는 그대로 남고 공백은 `%20`이 된다.
- `url.searchParams`의 `append`, `set`, `delete`는 목록 전체를 다시 직렬화해 URL의 쿼리로 삼는다.
- 생성자는 이터러블인 객체를 쌍 목록으로, 이터러블이 아닌 객체를 자기 자신의 열거 가능한 프로퍼티로 읽는다.

#### 확인 질문
1. `+`를 공백으로 바꾸는 단계와 퍼센트 표기를 푸는 단계의 순서가 반대라면 `q=a%2Bb`는 어떻게 읽히는가?
   <details><summary>답</summary>`%2B`가 먼저 `+`가 되고 그 `+`가 공백으로 바뀌어 `a b`가 된다. 실제로는 `+`를 먼저 바꾸므로 `a+b`다(content.mdx의 "읽을 때" 절, 예제 1).</details>
2. `url.search = '?q=' + w`에서 `w`에 `=`가 있으면 괜찮은데 `%`가 있으면 왜 위험한가?
   <details><summary>답</summary>파서는 조각의 첫 `=`에서만 이름과 값을 나누므로 값 안의 `=`는 남는다. `%`는 그대로 쿼리에 들어가 퍼센트 표기로 읽힐 수 있어서 `%41`이 `A`가 된다(content.mdx의 "쓸 때" 절).</details>
3. 없는 이름을 `url.searchParams.delete`로 지웠는데 왜 `url.search`가 바뀔 수 있는가?
   <details><summary>답</summary>지운 항목이 없어도 목록 전체를 `toString()`의 규칙으로 다시 써서 쿼리로 삼는다. 그래서 `%20`이 `+`로, `~`가 `%7E`로 바뀐다. `get`으로 읽은 값은 같다(예제 3).</details>
4. `new URLSearchParams(['ab'])`는 원소의 길이가 2인데 왜 `TypeError`인가?
   <details><summary>답</summary>쌍 목록의 원소는 이름과 값 두 개를 담은 이터러블 객체여야 하는데 `'ab'`는 객체가 아니라 문자열이다. `[['a']]`는 개수가 맞지 않아서 `TypeError`다(content.mdx의 "문자열은 파싱하고…" 절).</details>
5. `url` 객체를 그대로 `new URLSearchParams(url)`에 넘기면 오류가 나지 않는데도 왜 쓸 수 없는가?
   <details><summary>답</summary>이터러블이 아닌 객체로 읽히는데 자기 자신의 프로퍼티가 없어 항목이 0개가 된다. `href`와 `search`는 `URL.prototype`의 접근자 프로퍼티다. `url.search`를 넘기거나 `url.searchParams`를 쓴다(content.mdx의 같은 절).</details>
