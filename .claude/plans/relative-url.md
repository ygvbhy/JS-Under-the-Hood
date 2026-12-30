# 상대 주소(relative-url) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-29
- 기준: `main` @ `261b6d4`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "상대 주소: 기준이 /a/b일 때 c는 왜 /a/b/c가 아니라 /a/c일까"가 학습 순서 111번째(전체 135개)로 추가됩니다. 앞은 "Web Worker", 뒤는 "JSON"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - `c`처럼 이름으로 시작하는 상대 주소는 기준 주소의 경로에서 마지막 이름을 뺀 자리에 붙습니다. 기준이 `/a/b`면 `/a/c`, `/a/b/`면 `/a/b/c`입니다.
  - `/`로 시작하면 경로를 처음부터 다시 쓰고, `//`로 시작하면 그 뒤를 사이트 이름(호스트)으로 읽습니다.
  - `?`나 `#`으로 시작하면 경로는 그대로입니다. 빈 문자열은 기준 주소에서 `#` 뒤만 뺀 주소입니다.
  - `..`은 한 단계씩 올라가고, 맨 위에서 더 올라가도 오류가 아닙니다.
  - 기준 주소를 주지 않으면 지금 페이지의 주소를 대신 쓰지 않고 오류를 냅니다.
  - 문서에 `<base>`를 적으면 상대 주소를 적은 링크와 폼, 스크립트가 보내는 요청의 기준이 바뀝니다. 기준이 지금 페이지와 다르면 `#top` 같은 페이지 안 링크도 다른 페이지로 갑니다.
  - 외부 스크립트 파일 안에서 보내는 요청의 기준은 그 파일의 위치가 아니라 문서입니다. 워커와 CSS 파일, 모듈의 `import`는 그 파일의 위치가 기준입니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "입력마다 두 기준에서 나온 주소" 표(22행), "`<base>`가 있을 때 코드마다 쓰는 기준" 표(9행), 흔한 오해 4개를 둡니다.
- "URLSearchParams" 페이지가 미뤄 둔 설명 가운데 경로 부분을 새 페이지로 가리킵니다. 그 페이지의 검토일은 그대로 둡니다.
- 111번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "URLSearchParams" 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/relative-url`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 제목을 로드맵의 가제보다 짧게 바꿨습니다. 가제에는 긴 주소가 들어 있어 휴대폰 화면에서 제목이 넘칠 수 있습니다.
- 책 범위 밖의 주제입니다. `http`와 `https` 주소에서 상대 주소를 읽는 규칙으로 좁힙니다.
- 실무에서 자주 겪는 세 가지를 짧게 더합니다.
  - API 주소(`/v1`)에 이름을 붙일 때 `v1`이 사라지는 경우.
  - 외부에서 받은 값을 상대 주소로 읽으면 다른 사이트의 주소가 될 수 있다는 것. 확인하는 방법은 출처 비교까지만 적습니다.
  - 같은 페이지가 `/a/b`와 `/a/b/` 두 주소로 열릴 때 링크가 달라지는 것.
- 뺀 것
  - 호스트 이름과 IP 주소를 읽는 규칙, 포트와 사용자 정보, 글자를 퍼센트 표기로 바꾸는 규칙.
  - `file:`, `data:`, `mailto:` 주소, 읽은 주소의 일부를 바꾸는 방법, 모듈의 import map.
  - `<base>`의 `target`과 보안 정책(CSP), 읽을 수 없는 주소를 적은 `<base>`, `src` 없는 iframe의 기준.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.
- 예제 6개와 표 두 개의 결과는 Chromium과 WebKit에서 같았습니다. Firefox는 확인하지 않았다고 적습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "상대 주소는 지금 페이지를 기준으로 읽는다"고 쓰면 틀립니다. 기준을 누가 정하는지는 코드마다 다릅니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 세 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. URLSearchParams 페이지 연결 — 미뤄 둔 목록 뒤에 새 페이지를 가리키는 문장을 더합니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 23개(새 파일 12개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 16의 2번(`.claude/plans/concept-roadmap-extras-16.md`)을 새 개념 페이지로 쓴다: 기준 주소의 마지막 `/`, `/`·`..`·`?`·`//`로 시작하는 입력, 기준 주소가 없을 때의 오류, `<base>`와 `document.baseURI`.
- `url-search-params`가 미룬 "URL 파서의 다른 부분(호스트, 경로, 해시)" 가운데 상대 주소를 읽는 부분만 연결한다.
- 유지할 동작: 공통 코드, 다른 개념의 예제·표·`reviewedAt`.
- 용어: 상대 주소(relative URL), 기준 주소(base URL), 경로(path), 경로의 항목(path segment), 쿼리(query, `?` 뒤), 조각(fragment, `#` 뒤. URL 객체의 `hash`에서 온 이름인 해시라고 부른다고 한 번 밝힌다. `es-modules`는 "조각"으로 적었다), 스킴, 출처.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 9개): 호스트와 IP 주소를 읽는 규칙, 포트와 사용자 정보, 퍼센트 표기로 바꾸는 규칙, `file:`·`data:`·`mailto:` 주소를 기준으로 쓰기, URL의 프로퍼티에 대입하기, import map, `<base>`의 `target`과 CSP의 `base-uri`, 읽을 수 없는 주소를 적은 `<base>`, `src` 없는 iframe의 기준 주소.

## 2. 사실과 추정
### 사실
원문 사본(2026-12-29 받음): `/private/tmp/claude-502/s/454145310216/scratchpad/relurl/`(`url.txt` = WHATWG URL 2026-12-08판, `urls.txt`·`semantics.txt`·`links.txt`·`webappapis.txt` = WHATWG HTML).
- `http`와 `https` 주소의 경로는 문자열의 목록이다(`url.txt` 4.1 URL path. `mailto:`처럼 문자열 하나인 경로도 있지만 제외 범위다). `/a/b`는 `a, b`, `/a/b/`는 `a, b, ""`이다(확인용 `segs`는 `pathname`을 나눠 보인 것이고 내부 목록 자체는 아니다).
- `relative state`(`url.txt:1504-1531`): 입력이 `/`(special이면 `\`도)로 시작하지 않으면 기준의 호스트, 경로, 쿼리를 가져온다. `?`면 쿼리를 새로 쓰고, `#`이면 해시만 쓴다. 입력이 끝났으면(빈 문자열) 그대로다. 그 밖이면 쿼리를 지우고 경로를 줄인 뒤(shorten) 경로를 읽는다. 해시는 어느 경우에도 기준에서 가져오지 않는다(예제 3). 결과의 경로가 기준과 같아도 이름으로 시작하는 입력이면 쿼리가 없다(예제 3의 `b`, 모델 3E). 빼는 것은 문자열의 마지막 `/` 뒤가 아니라 경로의 항목이라 쿼리 안의 `/`는 세지 않는다(예제 3, 모델 3F. 예제 1과 4는 이 모델과 출력이 같다). 기준이 `http://example.test`여도 경로는 `/`다(확인용 `root`).
- shorten(`url.txt:1254-1261`): "Remove path’s last item, if any." 항목이 없으면 아무 일도 없다. 그래서 남는 `..`은 오류가 아니다(예제 4).
- `path state`(`:1729-1765`): `..`은 경로를 한 번 더 줄이고, `.`은 아무것도 넣지 않는다. 둘 다 경로의 마지막 항목이면 빈 문자열을 넣어 경로가 `/`로 끝난다(뒤에 `?`나 `#`이 와도 같다). `%2e`도 `.`으로 읽는다. 절대 주소의 경로에도 같은 규칙이 쓰인다(확인용 `abs`). 쿼리와 해시 안의 `..`은 그대로다(확인용 `dotInQuery`).
- `relative slash state`(`:1532-1548`): `/` 하나면 호스트·포트까지 기준에서 가져오고 경로는 처음부터다. `//`면 스킴만 가져온다(예제 2, 확인용 `scheme`). `//` 뒤는 호스트다. 같은 호스트를 적으면 같은 사이트의 주소다. special 스킴에서는 `\`가 `/`와 같아서 `/\other.test/c`도 다른 호스트의 주소다(확인용 `origin`). 파서는 읽기 전에 앞뒤 공백을 지운다(`:1409-1411`, 입력 표의 `'  c  '`).
- `scheme state`(`:1436-1475`): 영문자로 시작하고 영문자·숫자·`+`·`-`·`.`만 이어진 뒤 `:`이 오면 스킴으로 읽는다. `127.0.0.1:3000/c`, `1:2`, `a_b:c`는 스킴이 아니라 이름이다(확인용 `ipLike`). 입력의 스킴이 special이고 기준과 같으면서 `//`가 없으면 상대 주소로 읽는다(`http:c` → `/a/c`). 스킴이 다르면 `https:c`는 `https://c/`다. `localhost:3000/c`는 스킴이 `localhost`인 주소다(예제 5, 확인용 `colon`). 콜론이 든 이름은 `./`를 붙인다(확인용 `colonFix`).
- 기준이 없을 때(`no scheme state` `:1477-1481`): 스킴이 없는 입력은 failure이고 `new URL`은 `TypeError`를 던진다. 기준도 그 자체로 읽을 수 있어야 한다(API URL parser `:2110-2118`, 기준은 기준 없이 읽는다). 읽을 수 있어도 경로가 문자열 하나(opaque)인 기준이면 `#`으로 시작하는 입력만 읽는다. 그래서 `localhost:3000/a`를 기준으로 주면 `TypeError`다(확인용 `colonBase`). `URL.canParse`는 `false`, `URL.parse`는 `null`(확인용 `parse`). 기준에 `null`이나 빈 문자열을 주면 "null"과 ""를 읽으려다 `TypeError`이고, `undefined`면 주지 않은 것과 같다(확인용 `undef`).
- 문서의 기준(`urls.txt:91-105`): `href`가 있는 첫 `base`의 frozen base URL, 없으면 (`about:` 문서 등 예외를 뺀) 문서의 URL. `base`의 `href`는 문서의 URL을 기준으로 읽고 뒤의 `base`는 무시한다(확인용 `baseSelf`, 문서의 주소는 `/a/rel`). `document.baseURI`가 이 값이다. 링크의 `href` 프로퍼티는 읽을 때 계산하므로 나중에 `base`를 넣어도 바뀐다(확인용 `baseLate`). 폼은 `action`에 상대 주소를 적었을 때만 문서의 기준을 쓴다. `action`이 없거나 빈 문자열이면 `action` 프로퍼티도, 실제 제출도 문서의 URL이다(`fci.txt:462-474`·`:2240`, 확인용 `formAction`·`submit`). `<a href="">`는 기준을 따른다.
- 스크립트의 요청: `Request`와 `fetch`는 API base URL(`webappapis.txt:311`)을 쓰고, 문서에서는 문서의 기준과 같다(확인용 `fetchBase`). 기준은 환경(문서나 워커)마다 하나이고 스크립트 파일마다 정해지지 않는다. 그래서 외부 스크립트 안의 `fetch`와 `Request`, 외부 모듈 안의 `Request`도 문서의 기준을 쓴다(확인용 `external`, `module`). 워커 안에서는 워커 파일의 주소다(확인용 `worker`). 외부 CSS 파일 안의 `url()`은 CSS 파일의 주소가 기준이다(확인용 `css`). `import './dep.js'`는 그 모듈 파일의 주소가 기준이고(확인용 `module`), `./`, `../`, `/` 없이 이름만 쓰면 상대 주소로 읽지 않는다(`es-modules/content.mdx:93`). 파일을 여는 주소 자체(`new Worker('w.js')`, `<script src>`)는 문서의 기준으로 읽는다.
- `location.href`와 `document.URL`은 `<base>`로 바뀌지 않는다(예제 6, 기준 표). `new URL`은 `<base>`를 보지 않고 넘겨받은 기준만 쓴다.
- `<base>`가 있으면 `href="#top"`도 `<base>`의 주소 뒤에 `#top`을 붙인 주소가 된다. 해시를 뺀 주소가 문서의 URL과 다르면 누를 때 새 문서를 연다. 같으면 열지 않는다(예제 6, 확인용 `hashClick`).
- `http`가 아닌 기준(로드맵의 확인 항목, 본문에는 쓰지 않는다): `data:`·`mailto:`·`about:blank`를 기준으로 준 `c`는 `TypeError`이고 `#k`는 된다(경로가 opaque, `:1477-1490`). `file:///a/b`와 `c`는 `file:///a/c`다. `file:///C:/a`와 `..`은 표준과 Node가 `file:///C:/`, 두 Chromium이 `file:///`로 다르다. 읽을 수 없는 `<base href>`도 Chromium이 표준과 달라 쓰지 않는다.
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 저장소의 예제 실행기로 돌렸고 예제·모델·표·확인용 결과가 두 버전에서 같다. `'use strict'`를 붙여도 같다. 시스템 WebKit에서도 예제 6개, 표 두 개, 확인용(실행기로 돌린 것)이 모두 같다. 응답을 여러 개 두는 확인용 14개(부록)는 요청을 가로채는 별도 코드로 두 Chromium에서만 확인했다. 오답 모델 22개는 실제와도, 같은 예제의 다른 모델과도 겹치지 않는다.
- 기존 서술: `url-search-params/{content.mdx:172,meta.ts:74}`. `url-search-params/concept.test.ts:268-288`이 `related` 5개, 본문 링크 집합, "다루지 않는 것" 목록과 `simplifications`의 일치를 고정한다. 연결할 때 목록과 `simplifications`의 제외 항목은 바꾸지 않으므로 고칠 곳은 `related`와 테스트 이름의 "5개"뿐이다. `html-attribute-dom-property/content.mdx:102-112`는 `a.href`가 절대 주소를 돌려주는 것까지만 다루고 미룬 문장은 없다. `es-modules/content.mdx:93`도 미룬 문장이 없다. 둘은 새 페이지에서 가리키기만 한다.
- 순위: 110번째 `web-worker`(411), 111번째가 될 새 페이지(412), 112번째가 될 `json`(420). 직전 개념 커밋 `261b6d4`가 등록 변경의 본보기다. 제목·요약·태그에 "객체"를 쓰지 않아 홈의 "객체" 검색 결과 29개는 그대로다.
- 참고 링크(2026-12-29 응답 200, 앵커 있음): URL `#relative-state`·`#shorten-a-urls-path`·`#path-state`·`#api-url-parser`, HTML `form-control-infrastructure.html#dom-fs-action`·`urls-and-fetching.html#document-base-url`·`semantics.html#the-base-element`·`webappapis.html#api-base-url`, DOM `#dom-node-baseuri`, MDN ko `Web/API/URL/URL`·`Web/HTML/Reference/Elements/base`, en-US `Web/API/URL_API/Resolving_relative_references`(ko는 404).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/relative-url/`의 `examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. 틀은 `app/concepts/shadow-dom/`다.
- 변경:
  - 예제는 부록 원문 그대로, `id`는 파일 이름에서 `.html`을 뺀 것, runtime `browser`, expectedOutput은 부록 출력. `resources`와 `settleMs`는 쓰지 않는다(모두 동기 코드).
  - `meta.ts`: slug `relative-url`, title `상대 주소: 기준이 /a/b일 때 c는 왜 /a/b/c가 아니라 /a/c일까`, category `browser`, order 412, reviewedAt `null`.
    - summary: `c처럼 이름으로 시작하는 상대 주소는 기준 주소의 경로에서 마지막 항목을 뺀 자리에 붙습니다. 끝의 /, ..과 //, ?와 #, 기준 주소가 없을 때의 오류, base 요소가 바꾸는 것을 URL·HTML 표준과 Chromium으로 확인합니다.`
    - tags: `상대 주소`, `상대 경로`, `상대 URL`, `절대 주소`, `기준 주소`, `base URL`, `new URL`, `URL.canParse`, `base 태그`, `document.baseURI`, `슬래시`, `trailing slash`.
    - goals 5개(백틱 금지): 기준 주소의 끝에 /가 있을 때와 없을 때의 결과를 예측 / 입력의 시작 글자를 보고 기준에서 무엇을 가져오는지 설명 / 기준 주소가 필요한 경우와 오류가 나는 경우를 구분 / 링크, 요청, new URL이 어떤 기준을 쓰는지 구분 / base 요소가 바꾸는 것과 바꾸지 않는 것을 예측.
    - prerequisites: `html-attribute-dom-property`. related 6개(본문에서 모두 링크): `html-attribute-dom-property`, `web-worker`, `fetch`, `url-search-params`, `error-handling`, `es-modules`.
    - simplifications: 실측 환경과 근거(2026-12-29에 받은 WHATWG URL·HTML 표준), 예제와 표는 macOS의 WebKit에서도 같았고 주소가 여러 개 필요한 확인용 코드 열넷은 Chromium에서만 확인, Firefox는 미확인 / 제외 목록 9개 / `new URL(…).pathname.split('/')`은 표준의 경로 목록을 흉내 낸 것이라는 것 / 문서의 기준 주소는 `http`로 연 보통 문서를 기준으로 설명 / 파일의 요청이 리디렉션되면 마지막에 응답한 주소가 기준이라는 것 / try...catch와 e.name은 try/catch/finally 개념, fetch는 fetch 개념, 모듈 지정자는 ES 모듈 개념에서 다룬다는 것 / 책 범위 밖의 주제이고 URL, 링크, fetch, console은 ECMAScript가 아니라 브라우저(ECMAScript 명세가 말하는 호스트 환경)가 제공하는 API라는 것.
    - references: 2절의 "참고 링크".
  - `tables.ts`: `resultRows`(6행), `inputRows`(22행, 부록): `{ input, file, dir }`, `baseRows`(9행, 부록): `{ code, value }`. `input`은 작은따옴표를 포함한 JS 문자열 리터럴로 저장해 그대로 보이고(빈 문자열은 `''`, 역슬래시는 `'\\c'`), 테스트는 그 리터럴을 평가해 실행한다.
  - 표의 이름(aria-label)과 열 머리: `예제 결과 표`(예제 / 출력 / 이유), `입력과 두 기준의 주소 표`(입력 / 기준이 `/a/b?x=1#h`일 때 / 기준이 `/a/b/?x=1#h`일 때), `base 요소가 있을 때의 코드와 값 표`(코드 / 값). 셋 다 `Wide`와 가로 스크롤 영역으로 감싼다(`shadow-dom`과 같은 모양).
- 이유: 예제마다 규칙 하나만 보이게 나눴다. 경로 목록의 변화를 시뮬레이터로 그리는 방법은 상태가 두세 단계뿐이라 버렸다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t relative-url` 6개 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/relative-url/content.mdx`
- 변경:
  - 도입: 예제 1. 기준이 `/a/b`면 `c`는 `/a/c`이고, `/a/b/`면 `/a/b/c`다. 한 문장 답(기준 경로의 마지막 항목을 빼고 그 자리에 붙인다. `/a/b/`의 마지막 항목은 빈 문자열이다). 상대 주소와 기준 주소의 풀이. 처음 나오는 스킴, 호스트, 출처(`origin`), 경로의 항목, `history.pushState`(문서를 새로 열지 않고 주소만 바꾸는 API), `Request`(`fetch`가 보낼 요청을 나타내는 객체)는 나오는 자리에서 한 구절로 풀이한다.
  - `## 동작 원리`
    1. `### 이름으로 시작하면 기준 경로의 마지막 항목을 빼고 붙인다` — 예제 1. 경로를 `/`로 나눈 목록(확인용 `segs`), 표준 인용 1개("Remove path’s last item, if any."). 이름에 점이 있는지는 상관없다(`b.html`). 자르는 것은 주소 문자열이 아니라 경로의 항목이다. 쿼리 안의 `/`는 세지 않고(예제 3), 경로를 적지 않은 `http://example.test`의 경로는 `/`다(확인용 `root`). `/a`와 `/a/`는 다른 주소다(확인용 `trail`). API 주소에 이름을 붙이는 경우(확인용 `api`): 기준을 `/`로 끝내고 입력을 `/`로 시작하지 않는다. 같은 HTML이 `/a/b`와 `/a/b/`로 열리면 `<a href="c">`의 주소가 다르다(확인용 `pageSlash`).
    2. `### 입력의 시작이 기준에서 가져올 것을 정한다` — 예제 2·3. 시작 글자(이름·`/`·`//`·스킴·`?`·`#`·빈 문자열)마다 기준에서 가져오는 것을 문장으로. 쿼리는 `#`으로 시작하거나 빈 문자열이면 기준의 것을 두고, `?`로 시작하면 새로 쓰고, 그 밖이면 지운다. 결과의 경로가 기준과 같아도 그렇다(예제 3의 `b`). 해시는 가져오지 않는다. 쿼리를 읽는 규칙은 `url-search-params` 링크. `//`는 스킴을 기준에서 가져온다(확인용 `scheme`). 입력 표(22행)와 눈에 띄는 행의 설명: `http:c`와 `https:c`의 차이, `\`는 `/`와 같게 읽는다, 앞뒤의 스페이스와 제어 문자는 지우고 탭과 줄바꿈은 가운데 있어도 지운다(NBSP는 지우지 않는다, 확인용 `strip`), `c//d`의 이어진 `/`는 하나로 줄이지 않는다(가운데 빈 항목이 남는다). `%2e%2e`는 3번 절에서 설명한다. 기준을 주어도 다른 출처의 주소가 될 수 있으므로 외부에서 받은 값은 시작 글자로 거르지 않고 읽은 뒤 `origin`을 비교한다(확인용 `origin`, `tab`, `/\other.test/c`와 가운데 탭이 든 입력은 `//`로 시작하지 않아도 다른 출처다). "이름"은 `/`, `\`, `?`, `#`으로 시작하지 않고 스킴으로 읽히지 않는 나머지 전부다(확인용 `punct`).
    3. `### ..은 경로의 항목을 하나 뺀다` — 예제 4. 기준에서 마지막 항목을 먼저 뺀 뒤에 `..`을 센다. 맨 위에서는 뺄 것이 없을 뿐 오류가 아니다. 경로가 `.`이나 `..`으로 끝나면 결과의 경로는 `/`로 끝난다. `%2e`로 적은 점도 같게 읽는다. 절대 주소에도 쓰인다(확인용 `abs`). 쿼리와 해시 안의 `..`은 그대로다(확인용 `dotInQuery`).
    4. `### 기준 주소가 없으면 오류다` — 예제 5(`error-handling` 링크). `new URL`은 문서의 주소를 대신 쓰지 않는다. 기준은 `http://`나 `https://`부터 적는다. `example.test/c`는 이름으로 시작하는 상대 주소이고, `localhost:3000/c`는 스킴이 `localhost`인 주소다(확인용 `colon`). 이것을 기준으로 주면 `TypeError`다(확인용 `colonBase`). 숫자로 시작하는 `127.0.0.1:3000/c`는 스킴이 아니라 이름으로 읽는다(확인용 `ipLike`). 이름에 콜론이 있으면 `./`를 붙인다(확인용 `colonFix`). `URL.canParse`와 `URL.parse`(확인용 `parse`), 기준에 `null`·빈 문자열·`undefined`(확인용 `undef`), 기준에 URL 객체(확인용 `urlObj`). 링크의 `href` 어트리뷰트를 읽을 수 없으면 `href` 프로퍼티는 오류 없이 적은 값을 돌려준다(확인용 `badHref`).
    5. `### 문서의 기준 주소는 base 요소가 바꾼다` — 예제 6. 링크의 `href` 프로퍼티(`html-attribute-dom-property` 링크), `action`에 상대 주소를 적은 폼, `fetch`(`fetch` 링크, 확인용 `fetchBase`)는 문서의 기준을 쓴다. `action`이 없거나 비어 있는 폼은 예외로 문서의 주소로 보낸다(확인용 `formAction`, `submit`). `document.baseURI`. 기준 표(9행). `<base>`의 `href`는 문서의 URL을 기준으로 읽고 첫 번째만 쓴다(확인용 `baseSelf`). 나중에 넣어도 링크의 `href`가 바뀐다(확인용 `baseLate`). `#top`(확인용 `hashClick`). `history.pushState`로 주소를 바꾸면 `<base>`가 없는 문서의 링크도 달라진다(확인용 `pushState`).
    6. `### 외부 스크립트의 fetch는 문서가, import는 그 파일이 기준이다` — 외부 스크립트 파일 안의 `fetch('c')`와 `new Request('c')`는 문서의 기준을 쓴다(확인용 `external`). 워커 안에서는 워커 파일(`web-worker` 링크, 확인용 `worker`), CSS 파일 안의 `url()`은 CSS 파일(확인용 `css`), 모듈의 `import './dep.js'`는 모듈 파일(확인용 `module`)이 기준이다. 같은 모듈 안에서도 `new Request('c')`는 문서의 기준이다. 문서 안에 적은 `<script>`의 `import()`는 그 `<script>`를 준비할 때의 문서 기준을 쓰고, `fetch`와 `Request`는 부를 때의 기준을 쓴다(확인용 `lateBase`). `import`에서 이름만 쓰면 상대 주소로 읽지 않는다(`es-modules` 링크).
    7. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 9개.
  - `## 예제` 머리: Chromium 실행, `'use strict'`를 붙여도 같음, 문서의 주소는 `http://example.test/`, 출력 줄·행 번호·`/`의 뜻. 6개 각각 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "상대 주소는 지금 페이지가 기준이다"라고 조건 없이 쓰지 않는다. "마지막 항목을 뺀다"는 이름이나 `.`·`..`으로 시작하는 입력으로 한정한다. "시작 글자"로 판정한다고만 쓰지 않는다(`c:d`, `/\c`). "기준을 주면 같은 사이트에 머문다"고 쓰지 않는다. `origin` 비교를 보안의 충분조건처럼 쓰지 않는다. "해시는 가져오지 않는다"와 "쿼리는 가져오지 않는다"를 섞지 않는다. "`<base>`는 모든 상대 주소를 바꾼다"고 쓰지 않는다(`new URL`에 준 기준, `action`이 빈 폼, CSS·모듈·워커 파일 안의 상대 주소는 바뀌지 않는다). `#top`이 새 문서를 연다는 말은 해시를 뺀 `<base>`의 주소가 문서의 URL과 다를 때로 한정한다. "스크립트 파일의 위치가 기준"이라고 읽힐 문장을 쓰지 않는다. 예제 1과 4가 모델 3F를 배제한다고 쓰지 않는다. `/`는 문장 안에서 항상 코드로 적고, 출력 줄을 잇는 ` / `와 헷갈리지 않게 이 페이지에서는 줄을 ` | `로 잇는다(`docs/content-guide.md`의 ` / ` 대신 쓰는 의도한 예외. 표는 데이터 파일로 그리므로 `result-tables` 검사 대상이 아니다).
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 7개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. URLSearchParams 페이지 연결
- 대상: `app/concepts/url-search-params/{content.mdx,meta.ts,concept.test.ts}`
- 변경: 본문의 제외 목록과 meta의 제외 항목은 그대로 둔다(호스트와 글자 표기는 새 페이지도 다루지 않는다). 본문 목록 뒤에 "그 가운데 상대 주소를 기준 주소로 읽는 규칙은 [상대 주소](/concepts/relative-url)에서 다룹니다."를 더하고, meta에 항목 하나("URL 파서 가운데 상대 주소를 기준 주소로 읽는 규칙은 상대 주소 개념에서 다룹니다.")를 더한다. `related` 끝에 `relative-url`을 더하고 테스트의 `related`와 이름의 "5개"를 6개로 고친다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`, 예제, 표, 다른 문장은 바꾸지 않는다.
- 완료 조건: `npx vitest run app/concepts/url-search-params tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/relative-url/concept.test.ts`(`shadow-dom/concept.test.ts` 형식)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·해설·배제 문장 대조 / 부록의 치환을 실행한 모델 22개의 출력 = 부록 출력, 실제와 다르고 예제 안에서 서로 겹치지 않음 / strict 접두 동일 / 입력 표 22행과 기준 표 9행을 Chromium에서 실행해 대조 / 절·퀴즈·오해의 제목 / 확인용 코드 36개를 실행해 본문 문장과 대조(응답을 여러 개 두는 14개는 `document-cookie/concept.test.ts`처럼 `context.route`로 응답한다) / 규칙 문장 고정 / 표준 인용 / 행 번호 / 연결 페이지의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 동시 실행 수를 8 이하로 둔다.
- 완료 조건: `npx vitest run app/concepts/relative-url` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 134→135, 111 이상 순위 +1, 새 pager 블록(111/135, 이전 `/concepts/web-worker`, 다음 `/concepts/json`)과 이웃 두 블록의 href 갱신, 새 페이지의 표 region 3개와 `<details>` 6개, a11y·반응형 케이스 "상대 주소"
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: "객체" 검색 결과 29개는 바뀌지 않지만 그 안의 순위는 111 이상이면 +1이다. 고친 순위를 order 정렬로 다시 계산해 모두 대조한다.
- 완료 조건: `npx vitest run app/components app/lib` 통과, 순위 대조 불일치 0.

### 6. 전체 검증과 브라우저 확인
- 대상: 저장소 전체
- 변경: 없음(검증만)
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절의 명령이 모두 통과하고 브라우저 시나리오를 확인한다.

## 4. 검증 방법
- 정적·단위: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts` 뒤에 `npx playwright test -g "relative-url|상대 주소|url-search-params|URLSearchParams|홈 학습 순서 보기"`(차례로, 공통 코드를 바꾸지 않으므로 관련 범위만)
- 브라우저: 데스크톱과 375px 다크에서 `/concepts/relative-url`을 열어 (1) 퀴즈 6개의 정답·오답 판정, (2) 표 3개가 자기 영역 안에서만 가로로 스크롤되고 페이지는 넘치지 않음, (3) 제목이 넘치지 않음, (4) 이전/다음이 Web Worker와 JSON, (5) URLSearchParams 페이지의 새 링크를 확인한다.

## 부록: 원문과 실행 결과

출력은 Chromium 156과 Chrome 159에서 실행한 값이다. ` | `는 출력 줄의 구분이다.

### 예제와 모델

#### 예제 1: 기준의 끝에 있는 / (`slash.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const show = (input, base) => console.log(new URL(input, base).pathname);
show('c', 'http://example.test/a/b');
show('c', 'http://example.test/a/b/');
show('c', 'http://example.test/a/b.html');
</script>
</body>
</html>
```

- 출력: `/a/c | /a/b/c | /a/c`
- 퀴즈 선택지 순서: 1A, 정답, 1B, 1D

```text
1A 기준 주소 뒤에 이어 붙인다
  new URL(input, base).pathname  ⇒  new URL(base.replace(/\/$/, '') + '/' + input).pathname
  → /a/b/c | /a/b/c | /a/b.html/c
1B 기준에서는 호스트까지만 쓴다
  new URL(input, base).pathname  ⇒  new URL('/' + input, base).pathname
  → /c | /c | /c
1C 확장자가 있어야 파일로 보고, 없으면 폴더로 본다
  new URL(input, base).pathname  ⇒  new URL(input, /\.\w+$|\/$/.test(new URL(base).pathname) ? base : base + '/').pathname
  → /a/b/c | /a/b/c | /a/c
1D 마지막 이름을 입력으로 바꾼다(끝의 /는 무시)
  new URL(input, base).pathname  ⇒  new URL(input, base.replace(/\/$/, '')).pathname
  → /a/c | /a/c | /a/c
```

#### 예제 2: /, //, 스킴으로 시작하는 입력 (`start.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const base = 'http://example.test/a/b';
for (const input of ['/c', '//c/d', 'https://c/d']) {
  console.log(new URL(input, base).href);
}
</script>
</body>
</html>
```

- 출력: `http://example.test/c | http://c/d | https://c/d`
- 퀴즈 선택지 순서: 정답, 2B, 2A, 2C

```text
2A 맨 앞의 /도 기준 경로 안에서 읽는다
  new URL(input, base).href  ⇒  (/^\/(?!\/)/.test(input) ? new URL(input.slice(1), base) : new URL(input, base)).href
  → http://example.test/a/c | http://c/d | https://c/d
2B 맨 앞의 //를 /와 같게 읽는다
  new URL(input, base).href  ⇒  new URL(input.replace(/^\/\//, '/'), base).href
  → http://example.test/c | http://example.test/c/d | https://c/d
2C 기준을 주면 결과는 늘 기준의 호스트 안에 있다
  new URL(input, base).href  ⇒  new URL(new URL(input, base).pathname, base).href
  → http://example.test/c | http://example.test/d | http://example.test/d
```

#### 예제 3: 같은 이름, ?, #, 빈 문자열 (`query.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const base = 'http://example.test/a/b?x=/p/q#h';
for (const input of ['b', '?y=2', '#k', '']) {
  const { pathname, search, hash } = new URL(input, base);
  console.log(JSON.stringify([pathname, search, hash]));
}
</script>
</body>
</html>
```

- 출력: `["/a/b","",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q",""]`
- 퀴즈 선택지 순서: 3E, 3B, 정답, 3A

```text
3A ?나 #으로 시작해도 마지막 항목을 뺀다
  new URL(input, base);  ⇒  new URL(/^[?#]/.test(input) ? './' + input : input, base);
  → ["/a/b","",""] | ["/a/","?y=2",""] | ["/a/","","#k"] | ["/a/b","?x=/p/q",""]
3B 적지 않은 부분은 모두 기준에서 가져온다
  new URL(input, base);  ⇒  ((r, b) => { const u = new URL(r); if (!/[?]/.test(input)) u.search = b.search; if (!/#/.test(input)) u.hash = b.hash; return u })(new URL(input, base), new URL(base));
  → ["/a/b","?x=/p/q","#h"] | ["/a/b","?y=2","#h"] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q","#h"]
3C 쿼리와 해시는 기준에서 가져오지 않는다
  new URL(input, base);  ⇒  ((r) => { const u = new URL(r); if (!/[?]/.test(input)) u.search = ''; return u })(new URL(input, base));
  → ["/a/b","",""] | ["/a/b","?y=2",""] | ["/a/b","","#k"] | ["/a/b","",""]
3D 빈 문자열은 기준 주소를 그대로 돌려준다
  new URL(input, base);  ⇒  new URL(input === '' ? base : input, base);
  → ["/a/b","",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q","#h"]
3E 결과의 경로가 기준과 같으면 쿼리를 둔다
  new URL(input, base);  ⇒  ((u, b) => { if (u.pathname === b.pathname && !/[?]/.test(input)) u.search = b.search; return u })(new URL(input, base), new URL(base));
  → ["/a/b","?x=/p/q",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q",""]
3F 기준 문자열의 마지막 / 뒤를 잘라 내고 이어 붙인다
  new URL(input, base);  ⇒  new URL(/^\w/.test(input) ? base.split('#')[0].replace(/[^/]*$/, '') + input : input, base);
  → ["/a/b","?x=/p/b",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q",""]
```

#### 예제 4: ..과 . (`dots.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const base = 'http://example.test/a/b/c';
for (const input of ['./d', '../d', '..', '../../../d']) {
  console.log(new URL(input, base).pathname);
}
</script>
</body>
</html>
```

- 출력: `/a/b/d | /a/d | /a/ | /d`
- 퀴즈 선택지 순서: 4A, 정답, 4C, 4B

```text
4A 기준 전체를 폴더로 보고 거기서 ..을 센다
  new URL(input, base).pathname  ⇒  new URL(input, base + '/').pathname
  → /a/b/c/d | /a/b/d | /a/b/ | /d
4B 남는 ..이 경로에 그대로 남는다
  new URL(input, base).pathname  ⇒  (input.startsWith('../../..') ? '/../d' : new URL(input, base).pathname)
  → /a/b/d | /a/d | /a/ | /../d
4C .. 뒤에 /가 없으면 폴더가 아니라서 끝에 /가 없다
  new URL(input, base).pathname  ⇒  ((p) => input === '..' ? p.replace(/\/$/, '') : p)(new URL(input, base).pathname)
  → /a/b/d | /a/d | /a | /d
```

#### 예제 5: 기준이 없을 때 (`nobase.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const read = (...args) => {
  try {
    return new URL(...args).href;
  } catch (e) {
    return e.name;
  }
};
console.log(read('/c'));
console.log(read('c', '/a/b'));
console.log(read('example.test/c'));
console.log(read('example.test/c', 'http://example.test/a/b'));
console.log(read('localhost:3000/c', 'http://example.test/a/b'));
</script>
</body>
</html>
```

- 출력: `TypeError | TypeError | TypeError | http://example.test/a/example.test/c | localhost:3000/c`
- 퀴즈 선택지 순서: 5A, 5B, 5C, 정답

```text
5A 기준을 주지 않으면 지금 문서의 주소를 쓴다
  new URL(...args)  ⇒  new URL(args[0], args.length > 1 ? new URL(args[1], location.href) : location.href)
  → http://example.test/c | http://example.test/a/c | http://example.test/example.test/c | http://example.test/a/example.test/c | localhost:3000/c
5B 도메인처럼 보이면 http를 붙여 읽는다
  new URL(...args)  ⇒  new URL(/^[\w-]+(\.[\w-]+)+/.test(args[0]) ? 'http://' + args[0] : args[0], ...args.slice(1))
  → TypeError | TypeError | http://example.test/c | http://example.test/c | localhost:3000/c
5C localhost:3000을 호스트와 포트로 읽는다
  new URL(...args)  ⇒  new URL(/^localhost:/.test(args[0]) ? 'http://' + args[0] : args[0], ...args.slice(1))
  → TypeError | TypeError | TypeError | http://example.test/a/example.test/c | http://localhost:3000/c
```

#### 예제 6: base 요소가 있는 문서 (`base.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<base href="/x/y">
</head>
<body>
<a id="page" href="c">문서</a>
<a id="top" href="#top">위로</a>
<script>
const page = document.getElementById('page');
const top1 = document.getElementById('top');
console.log(location.href, document.baseURI);
console.log(page.href, top1.href);
console.log(new URL('c', location.href).href);
console.log(new URL('c', document.baseURI).href);
</script>
</body>
</html>
```

- 출력: `http://example.test/ http://example.test/x/y | http://example.test/x/c http://example.test/x/y#top | http://example.test/c | http://example.test/x/c`
- 퀴즈 선택지 순서: 6B, 6A, 정답, 6C

```text
6A base는 #으로 시작하는 링크를 바꾸지 않는다
  top1.href);  ⇒  new URL('#top', location.href).href);
  → http://example.test/ http://example.test/x/y | http://example.test/x/c http://example.test/#top | http://example.test/c | http://example.test/x/c
6B base는 location과 location을 기준으로 준 new URL도 바꾼다
  new URL('c', location.href).href  ⇒  new URL('c', document.baseURI).href
  → http://example.test/ http://example.test/x/y | http://example.test/x/c http://example.test/x/y#top | http://example.test/x/c | http://example.test/x/c
6C base의 주소 전체를 폴더로 본다
  console.log(page.href,  ⇒  console.log(document.baseURI + '/c',
  new URL('c', document.baseURI).href  ⇒  document.baseURI + '/c'
  → http://example.test/ http://example.test/x/y | http://example.test/x/y/c http://example.test/x/y#top | http://example.test/c | http://example.test/x/y/c
```

### 입력 표

기준은 `http://example.test/a/b?x=1#h`(file)와 `http://example.test/a/b/?x=1#h`(dir)다. 입력은 JSON 문자열로 적었다.

```text
"c"  →  http://example.test/a/c  ,  http://example.test/a/b/c
"b"  →  http://example.test/a/b  ,  http://example.test/a/b/b
"./c"  →  http://example.test/a/c  ,  http://example.test/a/b/c
"../c"  →  http://example.test/c  ,  http://example.test/a/c
"../../c"  →  http://example.test/c  ,  http://example.test/c
"/c"  →  http://example.test/c  ,  http://example.test/c
"//c"  →  http://c/  ,  http://c/
"c/"  →  http://example.test/a/c/  ,  http://example.test/a/b/c/
"."  →  http://example.test/a/  ,  http://example.test/a/b/
".."  →  http://example.test/  ,  http://example.test/a/
""  →  http://example.test/a/b?x=1  ,  http://example.test/a/b/?x=1
"?q=1"  →  http://example.test/a/b?q=1  ,  http://example.test/a/b/?q=1
"#k"  →  http://example.test/a/b?x=1#k  ,  http://example.test/a/b/?x=1#k
"c?q=1#k"  →  http://example.test/a/c?q=1#k  ,  http://example.test/a/b/c?q=1#k
"/c/../d"  →  http://example.test/d  ,  http://example.test/d
"%2e%2e/c"  →  http://example.test/c  ,  http://example.test/a/c
"c//d"  →  http://example.test/a/c//d  ,  http://example.test/a/b/c//d
"http:c"  →  http://example.test/a/c  ,  http://example.test/a/b/c
"https:c"  →  https://c/  ,  https://c/
"c:d"  →  c:d  ,  c:d
"\\c"  →  http://example.test/c  ,  http://example.test/c
"  c  "  →  http://example.test/a/c  ,  http://example.test/a/b/c
```

### 기준 표

`<head>`에 `<base href="/x/y">`, `<body>`에 `<a href="c"></a><form action="c"></form>`가 있고 문서의 주소는 `http://example.test/`다.

```text
document.querySelector('a').href  →  http://example.test/x/c
document.querySelector('a').getAttribute('href')  →  c
document.querySelector('form').action  →  http://example.test/x/c
Object.assign(document.createElement('script'), { src: 'c' }).src  →  http://example.test/x/c
new Request('c').url  →  http://example.test/x/c
new URL('c', document.baseURI).href  →  http://example.test/x/c
new URL('c', location.href).href  →  http://example.test/c
new URL('c', document.URL).href  →  http://example.test/c
URL.canParse('c')  →  false
```

### 확인용 코드(예제 실행기로 돌린 22개)

각 줄은 함수 본문이다. 예제와 같은 문서(`http://example.test/`, `<base>` 없음)에서 실행한다.

```text
segs: return ['/a/b','/a/b/','/'].map((p)=>JSON.stringify(new URL('http://example.test'+p).pathname.slice(1).split('/'))).join(' ')
→ ["a","b"] ["a","b",""] [""]
dotsEnd: return ['..?q=1','.#k','c.','...'].map((i)=>new URL(i,'http://example.test/a/b/').href).join(' ')
→ http://example.test/a/?q=1 http://example.test/a/b/#k http://example.test/a/b/c. http://example.test/a/b/...
abs: return new URL('http://example.test/a/./b/../c').href+' '+new URL('http://example.test/../../c').href
→ http://example.test/a/c http://example.test/c
root: return new URL('http://example.test').href+' '+new URL('c','http://example.test').href
→ http://example.test/ http://example.test/c
api: return [['users','http://example.test/v1'],['/users','http://example.test/v1/'],['users','http://example.test/v1/']].map(([i,b])=>new URL(i,b).pathname).join(' ')
→ /users /users /v1/users
scheme: return new URL('//c/d','https://example.test/a').href+' '+new URL('//c/d','http://example.test/a').href+' '+new URL('/\\c','http://example.test/a/b').href
→ https://c/d http://c/d http://c/
origin: const b='http://example.test/a/';return ['c','/c','//other.test/c','\\\\other.test/c','/\\other.test/c','https://other.test/c','https:other.test/c'].map((i)=>i+' '+(new URL(i,b).origin===new URL(b).origin)).join(', ')
→ c true, /c true, //other.test/c false, \\other.test/c false, /\other.test/c false, https://other.test/c false, https:other.test/c false
colon: const u=new URL('localhost:3000/c');return JSON.stringify([u.protocol,u.host,u.pathname,u.origin])
→ ["localhost:","","3000/c","null"]
colonBase: const f=(...a)=>{try{return new URL(...a).href}catch(e){return e.name}};return f('localhost:3000/a')+' '+f('c','localhost:3000/a')+' '+f('c','http://localhost:3000/a')+' '+f('#k','localhost:3000/a')
→ localhost:3000/a TypeError http://localhost:3000/c localhost:3000/a#k
ipLike: return ['127.0.0.1:3000/c','1:2','a_b:c'].map((i)=>new URL(i,'http://example.test/a/b').href).join(' ')
→ http://example.test/a/127.0.0.1:3000/c http://example.test/a/1:2 http://example.test/a/a_b:c
colonFix: return new URL('./c:d','http://example.test/a/b').href+' '+new URL('c:d','http://example.test/a/b').href
→ http://example.test/a/c:d c:d
parse: return URL.canParse('c')+' '+URL.parse('c')+' '+URL.canParse('c','http://example.test/a/b')+' '+URL.parse('c','http://example.test/a/b').href
→ false null true http://example.test/a/c
undef: const f=(...a)=>{try{return new URL(...a).href}catch(e){return e.name}};return f('http://example.test/c',undefined)+' '+f('http://example.test/c',null)+' '+f('http://example.test/c','')+' '+f('c','')
→ http://example.test/c TypeError TypeError TypeError
urlObj: return new URL('c',new URL('/a/b','http://example.test')).href+' '+new URL('c',location).href
→ http://example.test/a/c http://example.test/c
dotInQuery: return new URL('c?p=../d#../e','http://example.test/a/b').href
→ http://example.test/a/c?p=../d#../e
trail: return new URL('http://example.test/a').href===new URL('http://example.test/a/').href
→ false
baseLate: const a=document.createElement('a');a.setAttribute('href','c');document.body.append(a);const r=[a.href];const b=document.createElement('base');b.href='/x/';document.body.append(b);r.push(a.href);return r.join(' ')
→ http://example.test/c http://example.test/x/c
badHref: const a=document.createElement('a');a.setAttribute('href','http://');return a.href+' '+URL.canParse('http://',document.baseURI)
→ http:// false
parts: const f=(s)=>{const u=new URL(s);return [u.search,u.hash]};return JSON.stringify([f('http://example.test/a/b?x=1#h'),f('http://example.test/'),f('http://example.test/?#')])
→ [["?x=1","#h"],["",""],["",""]]
punct: return [':c','@c'].map((i)=>new URL(i,'http://example.test/a/b').href).join(' ')
→ http://example.test/a/:c http://example.test/a/@c
strip: return ['c\nd','c d','\u00a0c'].map((i)=>new URL(i,'http://example.test/a/b').href).join(' ')
→ http://example.test/a/cd http://example.test/a/c%20d http://example.test/a/%C2%A0c
tab: const b='http://example.test/a/',u=new URL('/\t/other.test/c',b);return u.href+' '+(u.origin===new URL(b).origin)
→ http://other.test/c false
```

### 확인용 코드(응답을 여러 개 두는 14개)

`context.route`로 모든 요청에 응답한다. 아래가 실제로 돌린 코드의 응답과 실행이다. `L`은 `<a href="c"></a>`이고, 따로 적지 않은 주소는 `L`만 있는 문서를 준다.

```js
const page=(head,body)=>`<!doctype html><html lang="ko"><head><meta charset="utf-8">${head}</head><body>${body}</body></html>`
const L='<a href="c"></a>';const B='<base href="/x/y">'
const DOCS={'/withbase':page(B,L),'/a/rel':page('<base href="p/q"><base href="/z/">',L),'/a/form':page(B,'<form></form><form action=""></form><form action="c"></form><a href=""></a>'),'/a/submit':page(B,'<form action=""><input name="q" value="1"></form>'),
'/a/script':page('',`${L}<script src="/js/app.js"></script>`),'/a/module':page('',`${L}<script type="module" src="/js/m.js"></script>`),'/a/dyn':page('','<script src="/js/dyn.js"></script>'),'/a/inline':page(B,"<script>window.r=import('./dep.js').then((m)=>m.u)</script>"),'/a/samebase':page('<base href="/a/samebase#zz">',L)}
const JS={'/x/w.js':'postMessage(location.href)','/w/d/worker.js':"postMessage(new Request('c').url)",'/js/app.js':"window.r=fetch('c').then((x)=>[document.querySelector('a').href,new Request('c').url,x.url].join(' '))",'/js/dyn.js':"window.r=import('./dep.js').then((m)=>[m.u,new Request('./dep.js').url].join(' '))",'/js/m.js':"import {u} from './dep.js';window.r=[new Request('c').url,u].join(' ')",'/js/dep.js':'export const u=import.meta.url','/x/dep.js':'export const u=import.meta.url'}
await c.route('**/*',(r)=>{const p=new URL(r.request().url()).pathname;const t=JS[p]?'text/javascript':p.endsWith('.css')?'text/css':'text/html';r.fulfill({contentType:t,body:JS[p]??(p.endsWith('.css')?'p{background-image:url(c.png)}':DOCS[p]??page('',L))})})
const p=await c.newPage();const go=(u)=>p.goto('http://example.test'+u);const o2={}
o2.pageSlash=[];for(const u of ['/a/b','/a/b/','/a/b?x=1#h']){await go(u);o2.pageSlash.push(await p.evaluate(()=>document.querySelector('a').href))}
await go('/a/b');o2.pushState=await p.evaluate(()=>{const a=document.querySelector('a');const r=[a.href];history.pushState(null,'','/m/n/');r.push(a.href,document.baseURI);return r})
await go('/withbase');o2.fetchBase=await p.evaluate(()=>fetch('c').then(r=>r.url))
await go('/withbase');o2.workerFile=await p.evaluate(()=>new Promise(r=>{new Worker('w.js').onmessage=e=>r(e.data)}))
await go('/a/rel');o2.baseSelf=await p.evaluate(()=>[document.baseURI,document.querySelector('a').href])
await go('/a/form');o2.formAction=await p.evaluate(()=>[...[...document.forms].map(f=>f.action),document.querySelector('a').href])
await go('/a/submit');await Promise.all([p.waitForURL('**/*?q=1'),p.evaluate(()=>document.forms[0].submit())]);o2.submit=p.url()
await go('/a/script');o2.external=await p.evaluate(()=>window.r)
await go('/a/dyn');o2.dynamicImport=[await p.evaluate(()=>window.r)];await go('/a/inline');o2.dynamicImport.push(await p.evaluate(()=>window.r))
await go('/a/module');await p.waitForFunction(()=>window.r);o2.module=await p.evaluate(()=>window.r)
await go('/a/b');o2.worker=await p.evaluate(()=>new Promise(r=>{new Worker('/w/d/worker.js').onmessage=e=>r(e.data)}))
o2.css=await p.evaluate(()=>new Promise(r=>{const l=document.createElement('link');l.rel='stylesheet';l.href='/s/t/main.css';l.onload=()=>{const q=document.createElement('p');document.body.append(q);r(getComputedStyle(q).backgroundImage)};document.head.append(l)}))
const click=async(u)=>{await go(u);await p.evaluate(()=>{window.same=true;const a=document.querySelector('a');a.setAttribute('href','#top');a.click()});await p.waitForURL('**/*#top');await p.waitForLoadState();return [p.url(),await p.evaluate(()=>window.same===true)]}
o2.hashClick=[await click('/withbase'),await click('/a/b'),await click('/a/samebase')]
```

```json
{
 "pageSlash": [
  "http://example.test/a/c",
  "http://example.test/a/b/c",
  "http://example.test/a/c"
 ],
 "pushState": [
  "http://example.test/a/c",
  "http://example.test/m/n/c",
  "http://example.test/m/n/"
 ],
 "fetchBase": "http://example.test/x/c",
 "workerFile": "http://example.test/x/w.js",
 "baseSelf": [
  "http://example.test/a/p/q",
  "http://example.test/a/p/c"
 ],
 "formAction": [
  "http://example.test/a/form",
  "http://example.test/a/form",
  "http://example.test/x/c",
  "http://example.test/x/y"
 ],
 "submit": "http://example.test/a/submit?q=1",
 "external": "http://example.test/a/c http://example.test/a/c http://example.test/a/c",
 "dynamicImport": [
  "http://example.test/js/dep.js http://example.test/a/dep.js",
  "http://example.test/x/dep.js"
 ],
 "module": "http://example.test/a/c http://example.test/js/dep.js",
 "worker": "http://example.test/w/d/c",
 "css": "url(\"http://example.test/s/t/c.png\")",
 "hashClick": [
  [
   "http://example.test/x/y#top",
   false
  ],
  [
   "http://example.test/a/b#top",
   true
  ],
  [
   "http://example.test/a/samebase#top",
   true
  ]
 ]
}
```

외부 검토 뒤에 더한 `lateBase`(문서 둘, 파일 `/a/dep.js`는 다른 `dep.js`와 같다):

```js
const ADD_BASE="const b=document.createElement('base');b.href='/x/y';document.head.append(b)"
const BOTH="import('./dep.js').then((m)=>[m.u,new Request('./dep.js').url].join(' '))"
DOCS['/a/late']=page('',`<script>${ADD_BASE};window.r=${BOTH}</script>`)
DOCS['/a/latemodule']=page('',`<script type="module">window.r=${BOTH}</script><script>${ADD_BASE}</script>`)
// 두 문서 모두 → http://example.test/a/dep.js http://example.test/x/dep.js
```

`hashClick`의 둘째 값은 누르기 전에 `window`에 둔 값이 남았는지다(`false`면 새 문서를 열었다).

### 흔한 오해 4개

1. "상대 주소는 기준 주소 뒤에 이어 붙는다" — 이름으로 시작하면 마지막 항목을 뺀 자리에 붙는다. 기준의 경로가 `/`로 끝날 때는 이어 붙인 것과 같아 보인다(예제 1).
2. "기준 주소를 주지 않으면 지금 페이지가 기준이 된다" — 링크의 `href`는 문서의 기준을 쓰지만 `new URL('/c')`는 `TypeError`다(예제 5).
3. "기준 주소를 주면 결과는 그 사이트 안에 있다" — `//c/d`나 `https://c/d`는 다른 호스트의 주소가 된다(예제 2).
4. "`<base>`가 있어도 `#top` 같은 페이지 안 링크는 지금 문서를 가리킨다" — `<base>`의 주소에 `#top`을 붙인 주소가 된다. 해시를 뺀 주소가 지금 문서와 다르면 누를 때 새 문서를 연다(예제 6).

## 변경 이력

- 2026-12-29 (구현 중 대조, 승인 조건 변화 없음): 외부 스크립트의 `fetch`, `<base>`가 있을 때 워커 파일을 여는 주소(`workerFile`), `/\c`, `localhost:3000/a`를 기준으로 읽은 `#k`를 확인용 코드에 더했다(28개 → 29개). `..`과 외부 모듈의 `import` 문장에 조건을 붙이고 절 제목 두 개를 바꿨다 — 단계 2·4
- 2026-12-29 (리뷰 High 1건과 조건이 빠진 문장, 승인 조건 변화 없음):
  - 외부 스크립트 안의 `import()`는 문서가 아니라 그 스크립트 파일이 기준이다(HTML 표준 script의 base URL). "기준은 문서마다 하나"를 `fetch`와 `Request`로 한정하고 확인용 `dynamicImport`를 더했다 — 단계 2·4
  - `.`과 `..`은 경로의 마지막 항목 전체일 때만 `/`로 끝난다(`dotsEnd`). `\`는 쿼리와 해시 앞에서만 `/`와 같다. `http:` 꼴의 입력, `pushState` 뒤의 링크, 두 주소로 열린 링크, `formaction`의 조건을 적었다 — 단계 2·4
  - 제외 목록에 "읽을 수 없는 주소를 적은 `<base>`"를 더했다(8개 → 9개, Chromium이 표준과 다르다). 확인용 코드는 31개다 — 단계 2·4
  - 규칙 문장, 결과 표의 이유, 입력 표의 머리글을 테스트에 고정했다 — 단계 4
- 2026-12-30 (외부 검토 5건, 모두 재현해 수용, 승인 조건 변화 없음):
  - 입력에서 지우는 글자를 정확히 적었다: 앞뒤의 스페이스와 제어 문자, 위치와 상관없이 탭과 줄바꿈. NBSP는 지우지 않는다. 출처 비교에 가운데 탭이 든 입력을 더했다(`strip`, `tab`) — 단계 2·4
  - 쿼리와 조각은 `?`와 `#`을 포함하지 않는다. 해시는 `hash`에서 온 이름이라고 바로잡았다(`parts`). 같은 이유로 예제 3의 설명 두 곳을 고쳤다 — 단계 2·4
  - "이름"이 나머지 전부라는 것을 밝혔다(`punct`) — 단계 2·4
  - 문서 안에 적은 `<script>`의 `import()`가 쓰는 기준은 `<script>`를 준비할 때 정해진다(`lateBase`). 검토 의견의 "실행하기 시작할 때"는 쓰지 않았다: 표준은 준비 단계에서 정하고, 문서 안의 모듈은 준비 뒤 실행 전에 `<base>`를 넣어도 옛 기준을 쓴다 — 단계 2·4
  - 파일의 요청이 리디렉션되면 마지막에 응답한 주소가 기준이라는 것을 `simplifications`에 적고 서버를 여는 테스트로 확인했다. CSS는 표준의 문구가 분명하지 않아 Chromium 결과라고 적었다 — 단계 1·4
  - 흔한 오해 4번의 제목을 본문과 예제 6에 맞췄다("바꿔도" → "있어도"). 확인용 코드는 36개다 — 단계 2·4

## 구현 진행

- baseline (2026-12-29, `261b6d4`): lint·format·typecheck 오류 0(새로 실행) / 단위 테스트 10,799개·test:build 1,016개·e2e 48개는 같은 코드인 직전 커밋 작업에서 통과(커밋 뒤 바뀐 코드 없음)
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외)
- [x] 1. 예제·메타·표 데이터 — 예제 6개 파일이 부록과 바이트까지 같음, 예제 실행 통과
- [x] 2. 본문 — 메인이 대조 뒤 조건·순서·지시어 수정(변경 이력). 출력 줄은 계획대로 ` | `로 이음(`docs/content-guide.md`의 ` / `와 다른 의도한 예외)
- [x] 3. URLSearchParams 페이지 연결 — 계획 문구 그대로, `reviewedAt` 변경 없음
- [x] 4. 개념 테스트 — 21개(약 3.4초). 확인용 코드 31개·모델 22개·표 두 개를 실행 결과와 묶음. 표 칸, 본문 값, 예제 행, 표 머리글, 규칙 문장을 틀리게 바꾸면 실패함을 확인
- [x] 5. 순위·등록 — order 정렬로 다시 계산해 순위 109곳 대조, 불일치 0
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,839개(3341+5046+2452), test:build 1,023개, e2e navigation 16 + 관련 14 통과. 데스크톱과 375px 다크에서 퀴즈 6개의 정답·오답 판정, 표 스크롤, 제목, 이전/다음 링크, URLSearchParams의 새 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성 Opus, 엣지 케이스·테스트 Sonnet → 메인이 두 Chromium에서 재현): High 1 (수정, 단계 2·4) · 조건이 빠진 문장 8건, 근거 표시 3건, 테스트 구멍 3건 (수정, 단계 2·4) · Low 1 (보고) → 메인이 고친 문단 재리뷰 통과
  - High(독자가 잘못 배울 수 있는 설명): 외부 스크립트의 기준을 문서라고만 적어, 스크립트 파일이 기준인 `import()`에는 틀림
  - Low: `concept.test.ts`가 퀴즈 해설과 일부 풀이 문장을 고정하지 않음
- 예제 6개, 표 두 개, 확인용 코드 가운데 실행기로 돌린 22개가 시스템 WebKit에서도 같음
- 미검증: Firefox, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행), 응답을 여러 개 두는 확인용 14개와 리디렉션 테스트의 WebKit 실행
- 외부 검토 반영 뒤 재검증(2026-12-30): lint·format·typecheck 0, 단위 테스트 10,840개(3342+5046+2452), test:build 1,023개, e2e navigation 16 + 관련 14 통과. 개념 테스트 22개(약 3.8초). 새 문장 8곳을 틀리게 바꾸면 실패함을 확인하고 원본으로 되돌림. 새 확인용 코드는 Chrome 159에서도 같고, 실행기로 돌린 4개는 시스템 WebKit에서도 같음
- 승인 시점 상태: ` M` 11개(`url-search-params` 3개, `ConceptPager.test.tsx`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +198 −124, 신규 `app/concepts/relative-url/` 11개 파일 1,907줄. `.gitignore`는 사용자 변경이라 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, URLSearchParams 페이지 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 외부 스크립트의 기준을 한 문장으로 적지 않고 `fetch`·`Request`(문서)와 `import`·`import()`(그 파일)로 나눴다.
  - 문서 안에 적은 `<script>`의 `import()`가 쓰는 기준이 정해지는 때와, 파일의 요청이 리디렉션될 때의 기준을 더했다.
  - 입력에서 지우는 글자, 쿼리·조각의 정의, "이름"의 범위를 정확히 적었다.
  - 확인용 코드는 28개에서 36개로, 제외 목록은 8개에서 9개로 늘었다.
  - reviewedAt 2026-12-30 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 1건(외부 스크립트 안의 `import()`의 기준)과 문장·테스트 지적, 사용자가 전달한 외부 검토 5건을 모두 재현하고 수정. 남긴 지적: Low 1건(퀴즈 해설과 일부 풀이 문장을 테스트가 고정하지 않음).

### 후속 작업
- [ ] 로드맵 16의 3번 btoa와 TextEncoder 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 3의 기준을 `/a/b?x=/p/q#h`로, 첫 입력을 `b`로 정함 — 쿼리에 `/`가 없으면 "문자열의 마지막 `/` 뒤를 자른다"는 틀린 설명이, 결과의 경로가 기준과 다르면 "경로가 같으면 쿼리가 남는다"는 틀린 설명이 같은 출력을 내어 배제되지 않는다.
- [Claude 판단] `import()`의 기준이 정해지는 때를 "실행할 때"가 아니라 "준비할 때"로 적음 — 문서 안의 모듈은 준비된 뒤 실행되기 전에 `<base>`를 넣어도 옛 기준을 쓴다. 외부 검토의 제안 문구 대신 표준의 단계를 따랐다.
- [Claude 판단] 읽을 수 없는 주소를 적은 `<base>`를 다루지 않는 것에 넣음 — Chromium이 표준과 다르게 동작해, 실행 결과로 설명하면 표준과 어긋난다.
- [무검토 승인] 다른 사이트의 주소를 거르는 방법을 `origin` 비교까지만 적음 — 이 비교로 알 수 있는 것은 출처가 같은지까지이고, 어디로 보내도 되는지는 따로 정해야 한다.
- [무검토 승인] 범위를 `http`·`https`로 좁히고 시뮬레이터 대신 입력 표(22행)와 기준 표(9행)를 둠 — 같은 입력을 두 기준으로 나란히 읽는 것이 이 개념의 핵심이다.
- 입력에서 지우는 글자의 범위, 쿼리·조각의 정의, "이름"의 범위, 나중에 넣은 `<base>`와 `import()`, 흔한 오해 4번의 제목 — 사용자가 전달한 검토로 반영.

#### 배경지식
- 경로는 항목의 목록이다. `/a/b/`의 마지막 항목은 빈 문자열이라서, 마지막 항목을 빼도 `b`가 남는다.
- 링크, 폼, `fetch`는 문서의 기준 주소를 쓰고, 그 기준은 `<base>`가 바꾼다. `new URL`은 넘겨받은 기준만 쓴다.
- `import`와 `import()`는 스크립트마다 정해진 기준을 쓰고, `fetch`와 `Request`는 부를 때 문서나 워커의 기준을 읽는다.
- 주소를 읽기 전에 앞뒤의 스페이스와 제어 문자, 모든 자리의 탭과 줄바꿈을 지운다. `http`와 `https`에서는 `\`를 `/`와 같게 읽는다.

#### 확인 질문
1. 예제 3의 기준에서 쿼리를 `x=1`로 바꾸면 어떤 틀린 설명이 더는 배제되지 않는가?
   <details><summary>답</summary>"기준 문자열의 마지막 `/` 뒤를 잘라 내고 이어 붙인다"는 설명이다. 쿼리에 `/`가 없으면 마지막 `/`가 경로 안에 있어 실제와 같은 출력이 나온다(content.mdx의 예제 3 "결과와 이유").</details>
2. 외부 스크립트 `/js/app.js`에서 `fetch('./x.js')`와 `import('./x.js')`는 각각 어디를 가리키고, 왜 다른가? 문서의 주소는 `/a/doc`이고 `<base>`는 없다.
   <details><summary>답</summary>`fetch`는 `/a/x.js`, `import()`는 `/js/x.js`다. `fetch`는 문서의 기준을 쓰고, `import()`는 그 코드가 든 스크립트 파일의 주소를 쓴다(content.mdx의 외부 스크립트 절, 확인용 코드 dynamicImport).</details>
3. 문서 안의 `<script type="module">`이 `import('./dep.js')`를 부르기 전에 다른 스크립트가 `<base>`를 넣었다. 왜 `import()`의 결과가 바뀌지 않는가?
   <details><summary>답</summary>그 `<script>`의 기준은 브라우저가 준비할 때 정해졌고, `<base>`는 그 뒤에 들어갔다. 실행이 늦어도 기준은 다시 읽지 않는다. 같은 자리의 `new Request`는 부를 때의 기준을 쓰므로 바뀐다(content.mdx의 외부 스크립트 절, 확인용 코드 lateBase).</details>
4. 외부에서 받은 값이 `//`로 시작하지 않는지만 검사하면 왜 부족한가?
   <details><summary>답</summary>`/\other.test/c`와 가운데에 탭이 든 입력은 `//`로 시작하지 않지만 다른 사이트의 주소로 읽힌다. `https:other.test/c`도 그렇다. 읽은 결과의 `origin`을 기대하는 출처와 비교해야 한다(content.mdx의 입력의 시작 절, 확인용 코드 origin과 tab).</details>
5. `<base href="/x/y">`가 있는 문서에서 `<a href="">`와 `<form action="">`은 각각 어디로 가는가?
   <details><summary>답</summary>링크는 `<base>`의 주소인 `/x/y`로, 폼은 문서의 주소로 간다. 링크는 비어 있어도 문서의 기준으로 읽지만, `action`이 없거나 빈 폼은 문서의 주소를 쓴다(content.mdx의 base 절, 확인용 코드 formAction과 submit).</details>
