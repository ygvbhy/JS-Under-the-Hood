# document.cookie(document-cookie) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-29
- 기준: `main` @ `df313d4`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "document.cookie: 대입했는데 왜 앞의 쿠키가 지워지지 않을까"가 학습 순서 123번째(전체 133개)로 추가됩니다. 앞은 "localStorage", 뒤는 "제너레이터"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 한 번의 대입은 많아야 쿠키 하나를 저장하거나 지웁니다. 이름이 다른 쿠키는 건드리지 않습니다.
  - 쿠키 두 개를 한 번에 대입하면 첫 번째만 저장됩니다. 읽은 문자열 뒤에 새 쿠키를 이어 붙여 대입해도 저장되지 않습니다.
  - 수명이나 경로 같은 속성은 읽히지 않습니다. 지금 문서의 경로에 맞지 않는 쿠키와, 서버가 스크립트에 숨긴 쿠키(HttpOnly)도 읽히지 않습니다.
  - 빈 문자열을 대입해도 지워지지 않습니다. 지우려면 수명을 0으로 다시 대입합니다.
  - 지울 때는 도메인과 경로가 만든 쿠키와 같아지게 대입해야 합니다. 도메인을 적지 않고 만들었으면 지울 때도 적지 않습니다. 맞지 않으면 같은 이름의 쿠키가 남습니다.
  - 값에 세미콜론이 있으면 잘립니다. 변환해서 넣고, 읽을 때 되돌립니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "대입한 문자열과 읽은 값" 표(18행), 흔한 오해 4개를 둡니다.
- "localStorage" 페이지가 미뤄 둔 쿠키 설명을 새 페이지로 가리킵니다. 그 페이지의 검토일은 그대로 둡니다.
- 123번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- localStorage 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구. 이 사이트가 쓰는 쿠키도 바뀌지 않습니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/document-cookie`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵에 없던 내용을 넣습니다. 도메인을 적은 쿠키와 적지 않은 쿠키가 따로 저장되는 것, 특수 문자가 든 값을 넣고 읽는 방법, 하위 도메인과 다른 포트에서 쿠키를 함께 쓰는 것입니다. 쿠키를 쓰면 바로 만나는 문제입니다.
- 근거 문서를 두 개 씁니다. 지금 표준(RFC 6265)은 2011년 문서라 브라우저 동작과 다른 곳이 있어, 발행을 앞둔 개정 초안(22판)을 함께 씁니다. 개정 초안에만 있는 규칙은 페이지에 밝힙니다.
- 예제는 `http://example.test` 주소에서 쿠키가 없는 상태로 실행한 결과입니다. 개발할 때 흔히 쓰는 `http://localhost`에서는 예제 3과 5의 결과가 달라지므로, 그 차이를 페이지에 적습니다.
- 이미 있는 쿠키에 다른 값을 대입한 뒤의 순서는 Chromium이 표준과 다릅니다. 예제는 순서에 기대지 않게 만들고, 순서에 기대지 말라고 적습니다.
- 뺀 것
  - 다른 사이트 요청에 쿠키가 따라가는 규칙(SameSite), 제3자 쿠키와 쿠키 분할, 보안 조언.
  - 서버가 쿠키를 보내는 형식, 이름 앞에 붙이는 특별한 접두사(`__Host-` 등), 저장 개수와 수명의 상한, 날짜를 적는 형식.
  - 새 쿠키 API(Cookie Store API). 있다는 것도 "다루지 않는 것" 목록에만 적습니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 예제와 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "대입하면 저장된다"고 뭉뚱그리면 틀립니다. 조건에 맞지 않는 쿠키는 오류 없이 무시됩니다.
- "읽히지 않는다"와 "저장되지 않았다"는 다릅니다. 경로가 맞지 않는 쿠키는 저장되어 있지만 읽히지 않을 뿐입니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 두 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. localStorage 페이지 연결 — 미뤄 둔 문장을 새 페이지를 가리키는 문장으로 바꿉니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 23개(새 파일 12개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 15의 5번(`.claude/plans/concept-roadmap-extras-15.md` 개념 목록 5행)을 새 개념 페이지로 쓴다: 대입이 쿠키 하나를 더하거나 바꾸는 것, 속성과 읽히는 것의 차이, 지우는 방법.
- `local-storage`가 미룬 "쿠키"를 연결한다. IndexedDB는 계속 미룬다.
- 유지할 동작: 공통 코드(예제 실행기 포함), `local-storage`의 예제·표·`reviewedAt`, 다른 개념의 본문.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 9개): SameSite와 다른 사이트 요청에 쿠키가 실리는 규칙, 제3자 쿠키와 쿠키 분할, 서버의 Set-Cookie 형식, `__Host-`와 `__Secure-` 접두사, 쿠키 개수의 한도와 브라우저가 쿠키를 지우는 때, 수명의 상한, Expires에 쓰는 날짜 형식, Cookie Store API, 보안 조언.

## 2. 사실과 추정
### 사실
원문 사본(2026-12-29 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/cookie/`(`dom.txt` = WHATWG HTML, `rfc6265.txt`, `bis22.txt` = draft-ietf-httpbis-rfc6265bis-22, 2025-12-01, 상태 RFC Ed Queue).
- HTML(`dom.txt:308-330`): 읽으면 문서 URL의 cookie-string을 "non-HTTP" API용으로 돌려주고, 대입하면 문서 URL로 set-cookie-string을 받은 것처럼 처리한다("the user agent must act as it would when receiving a set-cookie-string for the document's URL via a "non-HTTP" API"). 먼저 cookie-averse인지 본다. URL이 HTTP(S)가 아닌 문서는 읽으면 빈 문자열, 대입하면 아무 일도 하지 않는다(확인용 `file`). 그다음 출처가 불투명하면 읽기와 대입 모두 `SecurityError`(확인용 `sandbox`: http로 받은 문서를 `sandbox="allow-scripts"`인 iframe에 연 것). `srcdoc`과 `data:` 문서는 Chromium이 이 단계와 다르게 동작하므로 쓰지 않는다. HTML의 [COOKIES] 참고 문헌은 RFC 6265다.
- 해석(RFC 6265 5.2, 초안 5.6, 두 문서 같음): 첫 `;` 앞이 이름과 값, 뒤는 속성. 이름과 값은 첫 `=`에서 나누고 앞뒤 공백을 뗀다. 모르는 속성은 무시한다. 퍼센트 표기를 풀지 않는다(초안에 명시).
- 저장(RFC 6265 5.3, 초안 5.7): 쿠키 하나를 저장한다. 이름, 도메인, 경로가 같은 쿠키가 있으면 그것을 대신한다. 초안은 여기에 host-only-flag(도메인 속성을 적었는지)를 더해, `Domain`을 적은 쿠키와 적지 않은 쿠키가 따로다. RFC 6265의 글자대로면 예제 5의 두 쿠키는 하나다. Chromium은 초안과 같다. 단, `http://localhost`에서 `Domain=localhost`를 적으면 적지 않은 것과 같은 쿠키다(확인용 `localhost`). 초안은 `Domain`이 public suffix(누구나 하위 도메인을 등록하는 `com` 같은 도메인)이면서 호스트와 같으면 적지 않은 것으로 보고, 호스트와 다르면 쿠키를 무시한다.
- 스크립트로는 `HttpOnly` 쿠키를 만들 수도, 이름·도메인·경로가 같은 `HttpOnly` 쿠키를 덮어쓰거나 지울 수도 없다(두 문서 같음, 확인용 `server`). 대입이 무시되는 것은 이미 있는 `a=1`이 `a=2; HttpOnly` 뒤에도 남는 것으로 확인한다(확인용 `httpOnlyIgnored`).
- `Secure`: 안전하지 않은 연결의 문서에서 대입하면 초안은 무시한다. RFC 6265는 저장하되 읽기에서 뺀다. 쿠키가 없는 상태에서 한 번 대입하면 읽은 결과가 같지만, `a=1` 뒤에 `a=2; Secure`를 대입하면 초안은 `a=1`, RFC 6265의 글자대로면 빈 문자열이다. Chromium은 `a=1`이다(확인용 `secureIgnored`). 초안에는 안전하지 않은 문서가 이름이 같고 범위가 겹치는 `Secure` 쿠키를 덮어쓰거나 지울 수 없다는 규칙도 있다(확인용 `secureHttps`: https에서 만든 쿠키가 http 문서의 `Max-Age=0` 뒤에도 남는다). `http://localhost`는 Chromium에서 안전한 연결로 다뤄져 저장된다(확인용 `localhost`). 무엇이 안전한 연결인지는 브라우저가 정한다고 두 문서가 적는다.
- `Domain`: 문서의 호스트가 그 도메인과 같거나 하위가 아니면 쿠키를 통째로 무시한다. `Domain`을 적으면 하위 도메인의 문서에서도 읽히고, 적지 않으면 만든 호스트에서만 읽힌다(확인용 `subdomain`).
- `Path`: 없거나 `/`로 시작하지 않으면 문서 경로에서 마지막 `/` 앞까지(기본 경로)다. 읽을 때 문서의 경로가 쿠키의 경로와 같거나, 그 아래일 때만 포함한다(확인용 `defaultPath`, `pathMatch`: `/shop`은 `/shop`·`/shop/cart`에 맞고 `/shopping`에는 맞지 않는다). HTML은 경로 제한이 보안 기능이 아니라고 적는다.
- 수명: `Max-Age`가 0 이하면 만료 시각이 과거라 지워진다. `Max-Age`와 `Expires`가 함께 있으면 `Max-Age`가 이긴다(확인용 `both`). 정수가 아닌 `Max-Age`는 속성만 무시한다(확인용 `badMaxAge`: `0.5`를 0으로 읽었다면 지워졌을 텐데 남는다). 둘 다 없으면 세션이 끝날 때 지우고, 세션이 언제 끝나는지는 브라우저가 정한다.
- 크기: 초안은 이름과 값의 합이 4096바이트를 넘으면 무시한다(확인용 `tooLong`). RFC 6265는 지원해야 할 최소 크기를 적고, 일정 크기를 넘는 쿠키를 저장하지 않는 것도 허용한다. 두 문서 모두 개수가 한도를 넘으면 브라우저가 쿠키를 지울 수 있다고 한다. 그래서 "이름이 다른 쿠키는 늘 남는다"고 쓰지 않는다.
- `=`이 없는 대입: 초안은 이름이 빈 쿠키로 저장하고, RFC 6265는 무시한다. Chromium은 초안과 같다(표의 `a` 행). 그래서 `document.cookie = 'a; Max-Age=0'`은 `a=1`을 지우지 않는다(확인용 `noEqual`).
- 순서: 두 문서는 경로가 긴 것, 그다음 먼저 만든 것부터 놓도록 권하고(SHOULD), 같은 쿠키를 다시 대입하면 만든 시각을 이어받게 정한다(필수 알고리즘의 단계). 그대로면 확인용 `order`는 `a=9; b=2`다. 두 Chromium 버전은 `b=2; a=9`였고 시스템 WebKit(Safari 27.3.1과 같은 버전)은 `a=9; b=2`였다. 같은 값을 다시 대입하면 Chromium에서도 순서가 그대로다(확인용 `sameValue`). 예제는 마지막에 만든 쿠키만 다시 대입하거나 값을 바꾸지 않아 어느 쪽이든 같은 출력이다.
- 쿠키는 포트를 구분하지 않는다(확인용 `port`: `http://example.test:8080`에서 쿠키는 읽히고 `localStorage`는 `null`).
- `document.cookie`는 `Document.prototype`의 접근자 프로퍼티다(확인용 `accessor`). 읽은 값은 문자열이라 나중에 바뀌지 않는다(확인용 `snapshot`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 저장소의 실제 예제 실행기로 돌렸고 예제·모델·표·확인용 결과가 두 버전에서 같다. `'use strict'`를 붙여도 같다. 예제 1과 비슷한 대입 등 12가지를 시스템 WebKit에서 돌려, 순서와 `Secure`(127.0.0.1이라 저장됨) 말고는 같은 종류의 결과였다.
- 예제를 다른 조건에서 실행한 결과: `http://localhost`에서는 예제 3이 `lang=ko; token=xyz`, 예제 5가 `[lang=en] / [] / [] / []`이고, `https`에서는 예제 3이 `lang=ko; token=xyz`다. `file:`에서는 여섯 예제 모두 `document.cookie`가 늘 빈 문자열이다(예제 6의 마지막 줄은 `null null`). 새로고침하면 남은 쿠키 때문에 예제 1과 2의 첫 줄이 달라진다.
- 예제 실행기(`tests/helpers/run-browser-example.ts:81-98,127`): 예제마다 새 컨텍스트라 쿠키가 비어 있고, 문서는 늘 `http://example.test/`이며 응답 헤더를 정할 수 없다. 그래서 `Set-Cookie`와 다른 경로의 문서는 예제가 아니라 확인용 코드로 보인다.
- 기존 서술: `local-storage/content.mdx:237`("- 쿠키와 IndexedDB."), `local-storage/meta.ts:86`(제외 목록). `local-storage/concept.test.ts:298-302`가 두 목록이 같은지 본다. 다른 개념에는 쿠키 서술이 없다.
- 연결할 페이지(본문에서 모두 링크, 4개): `local-storage`(448), `property-attributes`(접근자 프로퍼티: 읽으면 getter, 대입하면 setter), `global-object`(`encodeURIComponent`·`decodeURIComponent`와 잘못된 입력), `dom-exception`(예외의 종류를 `name`으로 가리는 것. 그 페이지에 `SecurityError`는 없으므로 링크 문장은 `name`을 가리킨다).
- 순위: 122번째 `local-storage`(448), 123번째가 될 새 페이지(449), 124번째가 될 `generator`(450). 직전 개념 커밋 `df313d4`가 등록 변경의 본보기다. 제목·요약·태그에 "객체"를 쓰지 않아 홈의 "객체" 검색 결과 29개는 그대로다. 홈 검색은 제목·요약·태그만 보므로(`app/lib/concepts.ts:91-98`) `?q=쿠키`는 새 페이지 하나만 찾는다.
- 참고 링크: MDN ko `Web/HTTP/Guides/Cookies`, `Web/HTTP/Reference/Headers/Set-Cookie`, `httpwg.org/specs/rfc6265.html`, datatracker의 22판은 200. MDN ko `Web/API/Document/cookie`는 404라 en-US를 쓴다. HTML 앵커 `dom-document-cookie`가 있다.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/document-cookie/`의 `examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. 틀은 `app/concepts/local-storage/`다.
- 변경:
  - 예제는 부록 원문 그대로, runtime `browser`, expectedOutput은 부록 출력. `resources`와 `settleMs`는 쓰지 않는다(모두 동기 코드).
  - `meta.ts`: slug `document-cookie`, title `document.cookie: 대입했는데 왜 앞의 쿠키가 지워지지 않을까`, category `browser`, order 449, reviewedAt `null`.
    - summary: `document.cookie에 한 번 대입하면 많아야 쿠키 하나가 저장되거나 지워지고, 이름이 다른 쿠키는 바뀌지 않습니다. 한 번에 하나만 저장되는 것, 속성과 HttpOnly 쿠키가 읽히지 않는 것, 도메인과 경로를 맞춰 지우는 방법을 쿠키 표준과 Chromium으로 확인합니다.`
    - tags: `document.cookie`, `쿠키`, `cookie`, `Max-Age`, `Path`, `Domain`, `HttpOnly`, `Secure`, `encodeURIComponent`.
    - goals 5개(백틱 금지): 대입한 뒤 읽히는 쿠키를 예측 / 한 번의 대입에서 저장되는 부분을 구분 / 읽히지 않는 쿠키와 저장되지 않은 쿠키를 구분 / 쿠키를 지우는 대입을 쓰기 / 특수 문자가 든 값을 넣고 읽는 방법을 고르기.
    - prerequisites: `property-attributes`, `local-storage`. related: `local-storage`, `property-attributes`, `global-object`, `dom-exception`.
    - simplifications: Chromium 실측(156, 159)과 근거(2026-12-29에 받은 HTML 표준, RFC 6265, 개정 초안 22판), 순서와 기본 동작 일부만 WebKit에서도 확인, 예제 전체는 다른 브라우저에서 미실행 / 제외 목록 9개 / 이 페이지에 나오는 규칙 가운데 개정 초안에만 있는 것(Domain을 적었는지로 쿠키를 구분하는 것, 안전하지 않은 문서에서 대입한 Secure 쿠키를 무시하는 것과 있던 Secure 쿠키를 바꾸지 못하는 것, 이름 없는 쿠키, 4096바이트 한도)과 RFC 6265의 다른 점. 개수는 적지 않는다 / 다른 값을 다시 대입한 쿠키의 순서가 Chromium에서 표준과 다른 것 / 응답 헤더와 다른 경로의 문서는 예제 실행 환경에서 만들 수 없어 따로 확인했다 / 잘못된 입력에 대한 decodeURIComponent의 오류는 전역 객체 개념, 접근자 프로퍼티는 프로퍼티 어트리뷰트와 접근자 개념에서 다룬다 / document.cookie와 console은 호스트 API이고 책 범위 밖의 주제다.
    - references: HTML `dom.html#dom-document-cookie`, RFC 6265(`https://httpwg.org/specs/rfc6265.html`)의 `#storage-model`·`#cookie`(앵커 확인), 초안 22판 `#section-5.6`·`#section-5.7`·`#section-5.8.3`, MDN en-US `Web/API/Document/cookie`, MDN ko `Web/HTTP/Guides/Cookies`, `Web/HTTP/Reference/Headers/Set-Cookie`.
  - `tables.ts`: `resultRows`(6행), `assignRows`(18행, 부록): `{ assign, read, why }`. 빈 문자열은 화면에서 `(빈 문자열)`로 적는다.
- 이유: 예제를 `http://example.test/` 한 문서로 끝내면 공통 코드를 바꾸지 않는다. 예제에서 서버와 경로를 보이려면 실행기에 헤더 기능을 더해야 해서 버렸다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t document-cookie` 6개 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/document-cookie/content.mdx`
- 변경:
  - 도입: 예제 1. `theme` 쿠키를 대입했는데 먼저 넣은 `lang`이 남아 있다. 한 문장 답(대입은 읽히는 문자열을 바꾸는 것이 아니라 쿠키 하나를 저장하거나 지우라는 요청이다). 쿠키가 무엇인지 한 문장(브라우저가 사이트별로 저장해 두고 요청에 실어 보내는 이름과 값).
  - `## 동작 원리`
    1. `### 대입은 쿠키 하나를 저장하고, 읽기는 맞는 쿠키를 모아 준다` — 예제 1. HTML 표준 인용 1개(위 "must act as it would when receiving a set-cookie-string …"). `document.cookie`는 접근자 프로퍼티이고(확인용 `accessor`, `property-attributes` 링크), 표준이 정한 setter는 쿠키 하나를 받은 것처럼 처리하고 getter는 맞는 쿠키를 모아 문자열로 돌려준다. 접근자라는 것만을 원인으로 쓰지 않는다. 쿠키 개수가 한도를 넘으면 브라우저가 다른 쿠키를 지울 수 있다는 단서를 한 번 둔다. 읽은 값은 문자열이라 나중에 바뀌지 않는다(확인용 `snapshot`). 쿠키 이름은 대소문자를 구분한다(확인용 `upper`). 다른 값을 다시 대입하면 순서가 브라우저마다 다르므로 순서에 기대지 않는다(확인용 `order`·`sameValue`, WebKit 결과).
    2. `### 첫 세미콜론 뒤는 모두 속성이다` — 예제 2. 표준의 해석 규칙을 풀어 쓴다. 쉼표는 나누는 글자가 아니다. 속성 이름은 대소문자를 구분하지 않고(표의 `PATH` 행), 모르는 속성은 무시한다. 정수가 아닌 `Max-Age`는 속성만 무시한다(확인용 `badMaxAge`). `+=`가 왜 안 되는지(읽은 문자열 전체가 한 번의 대입이 되어 첫 쿠키만 다시 저장된다). 대입 표(18행).
    3. `### 저장되지 않는 쿠키와 저장됐지만 읽히지 않는 쿠키` — 예제 3. 표준이 아는 속성은 쿠키의 수명과 범위로 저장되고 읽은 문자열에는 나오지 않는다. `Path`가 맞지 않으면 저장되어 있어도 읽히지 않는다(확인용 `pathMatch`). `Path`를 생략하면 기본 경로다(확인용 `defaultPath`). `HttpOnly`는 스크립트로 만들 수 없고(확인용 `httpOnlyIgnored`), 서버가 만든 것은 읽히지 않지만 요청에는 실린다(확인용 `server`). 안전하지 않은 연결의 문서에서 `Secure`를 붙이면 개정 초안과 Chromium은 무시한다(확인용 `secureIgnored`). `http://localhost`는 Chromium이 안전한 연결로 다뤄 저장된다(확인용 `localhost`). 문서의 호스트에 맞지 않는 `Domain`도 무시된다. `Domain`을 적으면 하위 도메인에서도 읽힌다(확인용 `subdomain`). 어느 경우에도 예외는 나지 않는다. 크기 한도(확인용 `tooLong`).
    4. `### 지우려면 이름, 도메인, 경로를 맞춰 Max-Age=0을 대입한다` — 예제 4·5. 빈 문자열, 빈 값, `Max-Age=0`의 차이. `=`이 없으면 다른 쿠키다(확인용 `noEqual`). 과거의 `Expires`로도 지워진다(확인용 `expires`). `Max-Age`가 `Expires`를 이긴다(확인용 `both`), 수명이 지나면 읽히지 않는다(확인용 `lapse`), 둘 다 없으면 세션이 끝날 때 지워지고 그때는 브라우저가 정한다. `example.test` 같은 도메인에서 `Domain`을 적은 쿠키와 적지 않은 쿠키는 따로다. 적지 않고 만들었으면 지울 때도 적지 않는다(확인용 `domainAdded`). RFC 6265의 글자대로면 하나이고 개정 초안과 Chromium에서 따로라고 밝힌다. `localhost`에서는 하나다(확인용 `localhost`). 맞춰도 지워지지 않는 예외 두 가지: 서버가 만든 HttpOnly 쿠키(확인용 `server`), 안전한 연결에서 만든 Secure 쿠키를 안전하지 않은 문서에서 지울 때(확인용 `secureHttps`).
    5. `### 값은 변환해서 넣고, 이름으로 찾아 되돌린다` — 예제 6. `encodeURIComponent`·`decodeURIComponent`(`global-object` 링크). 브라우저는 변환하지 않는다. `split('=')`로 나누면 값의 `=` 뒤가 사라지고(확인용 `split`), `includes('id=')`는 `grid=1`에도 참이다(확인용 `includes`). 변환하지 않고 넣은 `%`가 있으면 `decodeURIComponent`가 예제 6의 `get`도 `URIError`를 던진다(확인용 `badDecode`). 이름이 같은 쿠키가 둘이면 `get`은 앞의 것만 돌려준다(예제 5의 상태).
    6. `### 쿠키를 쓸 수 없는 문서와 함께 쓰는 문서` — `file:`로 연 문서에서는 읽으면 빈 문자열이고 대입은 무시된다(확인용 `file`). http로 받은 문서를 `sandbox="allow-scripts"`만 준 iframe에 열면 `SecurityError`(확인용 `sandbox`, `dom-exception` 링크). 포트가 달라도 함께 쓴다(확인용 `port`, `local-storage` 링크).
    7. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 9개.
  - `## 예제` 머리: 예제마다 쿠키가 없는 `http://example.test/` 문서에서 실행했다. 쿠키는 새로고침해도 남으므로 다시 실행하면 출력이 달라질 수 있다. `http://localhost`에서는 예제 3에 `token=xyz`가 함께 읽히고, 예제 5는 쿠키가 하나뿐이라 결과가 다르다(2절의 값). `file:`로 열면 쿠키를 쓸 수 없다. `document.cookie`와 `console.log`는 호스트 API다. 출력 줄·행 번호·`/`의 뜻.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해`(예제 5의 퀴즈 해설과 5A 배제 문장에는 개정 초안과 Chromium의 규칙이고 RFC 6265의 글자대로면 쿠키가 하나라고 적는다) Callout 4개(부록).
- 주의사항: "대입하면 저장된다"고 한정 없이 쓰지 않는다. "HttpOnly는 안전하다" 같은 보안 평가를 쓰지 않는다. 경로 제한을 보안 기능처럼 쓰지 않는다. 규칙이 개정 초안에만 있으면 "개정 초안"이라고 밝히고, 두 문서에 같으면 "쿠키 표준"이라고 쓴다. RFC와 초안의 절 번호는 본문에 쓰지 않는다. "경로가 다르면 읽히지 않는다"가 아니라 "문서의 경로에 맞지 않으면"으로 쓴다(`/shop/cart` 문서에서 `Path=/` 쿠키는 읽힌다). "http 문서에서는 Secure가 안 된다"고 쓰지 않는다(`localhost`가 반례). "테스트"라는 말을 독자용 본문에 쓰지 않는다. MDX의 `{`·`<`는 백틱 안에만.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 7개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. localStorage 페이지 연결
- 대상: `app/concepts/local-storage/{content.mdx,meta.ts,concept.test.ts}`
- 변경:
  - 본문 목록의 "- 쿠키와 IndexedDB."를 "- IndexedDB."로 바꾸고, 목록 뒤에 "쿠키는 [document.cookie](/concepts/document-cookie)에서 다룹니다."를 더한다.
  - `simplifications` 둘째 항목의 "쿠키와 IndexedDB"를 "IndexedDB"로 바꾸고, 항목 하나("쿠키는 document.cookie 개념에서 다룹니다.")를 더한다. `related`에 `document-cookie`를 더한다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`, 예제, 표, 다른 문장은 바꾸지 않는다. `local-storage/concept.test.ts:285-293`이 `related` 6개와 순서를 고정하므로 7개로 고친다. 제외 목록은 IndexedDB가 남아 11개 그대로다.
- 완료 조건: `npx vitest run app/concepts/local-storage tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/document-cookie/concept.test.ts`(`web-worker/concept.test.ts` 형식)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·해설·배제 문장 대조 / 부록의 대역(JAR)에 옵션 없이 돌린 출력 = 실제 출력(예제 6개와 대입 표 18행), 옵션을 준 모델 21개의 출력 = 부록 출력, 실제와 다르고 예제 안에서 서로 겹치지 않음 / strict 접두 동일 / 대입 표 18행을 Chromium에서 실행해 대조 / 절·퀴즈·오해의 제목 / 확인용 코드를 전부 실행해 본문 문장과 대조 / 표준 인용 / 행 번호 / `local-storage`의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다. 대역은 규칙대로 도는 하나의 구현에 옵션 하나씩만 바꾸므로, 모델의 출력이 그 규칙에서 나온 값임이 보장된다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 동시 실행 수를 8 이하로 둔다. 문서를 옮겨 다니는 확인용 코드 9개는 서버를 띄우지 않고 `context.route`로 응답한다(`Set-Cookie`, https, 다른 포트, `localhost` 모두 이 방법으로 두 Chromium에서 실행됨을 확인했다). `file`은 임시 폴더에 만든 파일로 열고 지운다. `order`는 표준의 권고와 다른 Chromium 실측이므로 실패하면 구현이 바뀐 것인지 먼저 본다.
- 완료 조건: `npx vitest run app/concepts/document-cookie` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 132→133, 123 이상 순위 +1, 새 pager 블록(123/133, 이전 `/concepts/local-storage`, 다음 `/concepts/generator`), 이웃 두 블록의 href, `DOCUMENT_COOKIE_PATH`, a11y 케이스 `document.cookie`, responsive 가로 스크롤 케이스, build-output describe(표 region 2개, `<details` 6개). 홈의 "객체" 검색 결과 29는 그대로다.
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept` 통과, `grep -rnw 132 tests/e2e app/components app/lib`에 132번째 개념의 순위 `132 / 133` 말고는 0건.

### 6. 전체 검증과 브라우저 확인
- 대상: 전체. 변경: 없음(검증만). 로드맵 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(작업자 수 제한). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "document-cookie|document\.cookie|local-storage|localStorage|홈 학습 순서 보기"`를 차례로.
- 브라우저: `/concepts/document-cookie`를 데스크톱과 375px·다크 모드로 열어 표 두 개가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크를 확인한다.
- 회귀: `/concepts/local-storage`의 다음 링크와 새 링크, `/concepts/generator`의 이전 링크, 홈의 `?q=쿠키` 검색에 새 페이지 하나만 나온다.

## 부록
### 예제 원문과 출력

#### 예제 1: 하나씩 대입하기 (`assign.html`)

출력: `lang=ko / lang=ko; theme=dark / lang=ko; theme=light`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
document.cookie = 'lang=ko';
console.log(document.cookie);
document.cookie = 'theme=dark';
console.log(document.cookie);
document.cookie = 'theme=light';
console.log(document.cookie);
</script>
</body>
</html>
```

#### 예제 2: 두 쿠키를 한 번에 대입하기 (`one-pair.html`)

출력: `lang=ko / lang=ko; theme=dark`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
document.cookie = 'lang=ko; theme=dark';
console.log(document.cookie);
document.cookie = 'theme=dark';
document.cookie += '; size=big';
console.log(document.cookie);
</script>
</body>
</html>
```

#### 예제 3: 속성을 붙인 쿠키 읽기 (`attributes.html`)

출력: `lang=ko`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
document.cookie = 'lang=ko; Max-Age=60; Path=/';
document.cookie = 'cart=3; Path=/shop';
document.cookie = 'sid=abc; HttpOnly';
document.cookie = 'token=xyz; Secure';
console.log(document.cookie);
</script>
</body>
</html>
```

#### 예제 4: 지우려는 대입 세 가지 (`remove.html`)

출력: `[lang=ko; theme=dark] / [lang=ko; theme=] / [lang=ko]`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const show = () => console.log('[' + document.cookie + ']');
document.cookie = 'lang=ko';
document.cookie = 'theme=dark';
document.cookie = '';
show();
document.cookie = 'theme=';
show();
document.cookie = 'theme=; Max-Age=0';
show();
</script>
</body>
</html>
```

#### 예제 5: 이름이 같은 쿠키 두 개 (`same-name.html`)

출력: `[lang=ko; lang=en] / [lang=ko] / [lang=ko] / []`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const show = () => console.log('[' + document.cookie + ']');
document.cookie = 'lang=ko; Domain=example.test';
document.cookie = 'lang=en';
show();
document.cookie = 'lang=; Max-Age=0';
show();
document.cookie = 'lang=; Max-Age=0';
show();
document.cookie = 'lang=; Max-Age=0; Domain=example.test';
show();
</script>
</body>
</html>
```

#### 예제 6: 세미콜론이 든 값 (`read.html`)

출력: `memo=a / memo=a%3Bb%3Dc / a;b=c null`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const get = (name) => {
  for (const cookie of document.cookie.split('; ')) {
    if (cookie.startsWith(name + '=')) return decodeURIComponent(cookie.slice(name.length + 1));
  }
  return null;
};
document.cookie = 'memo=a;b=c';
console.log(document.cookie);
document.cookie = 'memo=' + encodeURIComponent('a;b=c');
console.log(document.cookie);
console.log(get('memo'), get('me'));
</script>
</body>
</html>
```

### 오답 모델

대역(JAR)은 이 페이지의 예제와 표에 필요한 쿠키 규칙을 그대로 구현한 함수다. 첫 `<script>` 바로 뒤에 `(JAR)(옵션);`을 넣어 `document.cookie`를 대신한다. 옵션이 없으면 예제 6개와 대입 표 18행 모두 실제와 같은 출력이다(두 버전에서 확인). 모델은 옵션으로 규칙을 바꾼 것이다.

```js
(o)=>{
  let jar=[];
  const trim=(s)=>s.replace(/^[ \t]+|[ \t]+$/g,'');
  const set=(text)=>{
    const parts=o.wholeValue?[text]:text.split(';');
    const av=o.wholeValue?[]:parts.slice(1);
    const eq=parts[0].indexOf('=');
    const name=eq<0?'':trim(parts[0].slice(0,eq));
    let value=trim(eq<0?parts[0]:parts[0].slice(eq+1));
    if(o.encode)value=encodeURIComponent(value);
    if(name===''&&value===''){if(o.emptyClears)jar=[];return}
    const attr={};
    for(const a of av){const i=a.indexOf('=');attr[trim(i<0?a:a.slice(0,i)).toLowerCase()]=i<0?'':trim(a.slice(i+1))}
    const domain=attr.domain??'';
    if(domain!==''&&domain!=='example.test')return;
    if('httponly' in attr&&!o.allowHttpOnly)return;
    if('secure' in attr&&!o.allowSecure)return;
    const path=attr.path?.startsWith('/')?attr.path:'/';
    const c={name,value,domain,path,av:av.join(';')};
    const same=(x)=>x.name===name&&(o.nameOnly||(x.domain===domain&&x.path===path));
    const gone=('max-age' in attr&&Number(attr['max-age'])<=0&&!o.ignoreMaxAge)||(o.emptyValueDeletes&&value==='');
    if(o.replaceAll){jar=[c];return}
    if(gone){
      if(o.deleteAllNames)jar=jar.filter((x)=>x.name!==name);
      else if(o.deleteFirst){const i=jar.findIndex((x)=>x.name===name);if(i>=0)jar.splice(i,1)}
      else if(o.deleteLast){const i=jar.findLastIndex((x)=>x.name===name);if(i>=0)jar.splice(i,1)}
      else jar=jar.filter((x)=>!same(x));
      return;
    }
    const i=o.appendAlways?-1:jar.findIndex(same);
    if(i<0)jar.push(c);else if(!o.keepFirst)jar[i]=c;
  };
  Object.defineProperty(document,'cookie',{
    get:()=>jar.filter((c)=>c.path==='/'||o.allowPath).map((c)=>(c.name===''?'':c.name+'=')+(o.decode?decodeURIComponent(c.value):c.value)+(o.showAttributes?(c.av&&';'+c.av):'')).join('; '),
    set:(v)=>{const s=String(v);if(o.manyPairs)s.split(';').forEach(set);else if(o.lastPair)set(s.split(';').at(-1));else set(s)},
  });
}
```

예제 1

- 1A 대입은 저장된 쿠키 전체를 바꾼다 (`replaceAll`): `lang=ko / theme=dark / theme=light`
- 1B 대입은 늘 뒤에 이어 붙인다 (`appendAlways`): `lang=ko / lang=ko; theme=dark / lang=ko; theme=dark; theme=light`
- 1C 같은 이름이 있으면 새 값은 무시된다 (`keepFirst`): `lang=ko / lang=ko; theme=dark / lang=ko; theme=dark`

예제 2

- 2A 세미콜론으로 나눈 쿠키가 모두 저장된다 (`manyPairs`): `lang=ko; theme=dark / lang=ko; theme=dark; size=big`
- 2B 세미콜론 뒤까지 모두 값이다 (`wholeValue`): `lang=ko; theme=dark / lang=ko; theme=dark; theme=dark; size=big; theme=dark`
- 2C 마지막 쌍만 저장된다 (`lastPair`): `theme=dark / theme=dark; size=big`

예제 3

- 3A 속성까지 읽힌다 (`showAttributes`): `lang=ko; Max-Age=60; Path=/`
- 3B 속성은 읽는 데 영향을 주지 않는다 (`allowPath allowHttpOnly allowSecure`): `lang=ko; cart=3; sid=abc; token=xyz`
- 3C Path가 문서의 경로에 맞지 않아도 읽힌다 (`allowPath`): `lang=ko; cart=3`
- 3D 스크립트로 HttpOnly 쿠키를 만들고 읽을 수 있다 (`allowHttpOnly`): `lang=ko; sid=abc`
- 3E 안전하지 않은 연결의 문서에서도 Secure 쿠키가 저장되고 읽힌다 (`allowSecure`): `lang=ko; token=xyz`

예제 4

- 4A 빈 문자열을 대입하면 모두 지워진다 (`emptyClears`): `[] / [theme=] / []`
- 4B 값을 비우면 지워진다 (`emptyValueDeletes`): `[lang=ko; theme=dark] / [lang=ko] / [lang=ko]`
- 4C Max-Age=0은 수명 제한이 없다는 뜻이다 (`ignoreMaxAge`): `[lang=ko; theme=dark] / [lang=ko; theme=] / [lang=ko; theme=]`

예제 5

- 5A 이름이 같으면 같은 쿠키다 (`nameOnly`): `[lang=en] / [] / [] / []`
- 5B 지우는 대입은 이름이 같은 쿠키를 모두 지운다 (`deleteAllNames`): `[lang=ko; lang=en] / [] / [] / []`
- 5C 지우는 대입은 이름이 같은 것 중 먼저 만든 쿠키를 지운다 (`deleteFirst`): `[lang=ko; lang=en] / [lang=en] / [] / []`
- 5D 지우는 대입은 이름이 같은 것 중 나중에 만든 쿠키를 지운다 (`deleteLast`): `[lang=ko; lang=en] / [lang=ko] / [] / []`

예제 6

- 6A 값의 세미콜론도 저장된다 (`wholeValue`): `memo=a;b=c / memo=a%3Bb%3Dc / a;b=c null`
- 6B 브라우저가 넣을 때 변환한다 (`encode`): `memo=a / memo=a%253Bb%253Dc / a%3Bb%3Dc null`
- 6C 브라우저가 읽을 때 되돌린다 (`decode`): `memo=a / memo=a;b=c / a;b=c null`

### 대입 표(`assignRows`)

쿠키가 없는 `http://example.test/` 문서에서 한 번 대입하고 읽은 값. `대입 | 읽은 값 | 이유`

```text
a=1 | a=1 | 이름은 a, 값은 1이다
a = 1 | a=1 | 이름과 값 앞뒤의 공백은 뗀다
a=x y | a=x y | 값 안의 공백은 남는다
a=x=y | a=x=y | 첫 =에서만 나눈다
a=사과 | a=사과 | 영문이 아닌 글자도 저장된다
a=%41 | a=%41 | 퍼센트 표기를 풀지 않는다
a= | a= | 값이 빈 쿠키다
a | a | 이름이 비고 값이 a인 쿠키다(개정 초안)
(빈 문자열) | (빈 문자열) | 저장할 이름도 값도 없어 무시된다
a=1; b=2 | a=1 | b는 모르는 속성이라 무시된다
a=1, b=2 | a=1, b=2 | 쉼표는 나누는 글자가 아니다
a=1; Max-Age=60 | a=1 | 속성은 읽히지 않는다
a=1; Max-Age=0 | (빈 문자열) | 만료된 쿠키라 남지 않는다
a=1; Path=/shop | (빈 문자열) | 저장되지만 이 문서의 경로에 맞지 않는다
a=1; HttpOnly | (빈 문자열) | 스크립트로는 만들 수 없어 무시된다
a=1; Secure | (빈 문자열) | 안전하지 않은 연결의 문서라 무시된다(개정 초안)
a=1; Domain=other.test | (빈 문자열) | 이 문서의 호스트에 맞지 않는 도메인이라 무시된다
a=1; PATH=/shop | (빈 문자열) | 속성 이름은 대소문자를 구분하지 않는다
```

### 확인용 코드

한 문서에서 끝나는 것은 `const wait=(ms)=>new Promise((r)=>setTimeout(r,ms));(async()=>{코드})().then((v)=>console.log(v))`로 감싸 예제 실행기로 돌린다(`wait`를 쓰는 것은 `settleMs` 2200).

```text
accessor: const d=Object.getOwnPropertyDescriptor(Document.prototype,'cookie');return [typeof d.get,typeof d.set,Object.hasOwn(document,'cookie')].join(' ')
→ function function false
snapshot: document.cookie='a=1';const before=document.cookie;document.cookie='b=2';return before+' / '+document.cookie
→ a=1 / a=1; b=2
order: document.cookie='a=1';document.cookie='b=2';document.cookie='a=9';return document.cookie
→ b=2; a=9
upper: document.cookie='a=1';document.cookie='A=2; MAX-AGE=60';return document.cookie
→ a=1; A=2
noEqual: document.cookie='a=1';document.cookie='a; Max-Age=0';return document.cookie
→ a=1
expires: document.cookie='a=1';document.cookie='a=; Expires=Thu, 01 Jan 1970 00:00:00 GMT';return '['+document.cookie+']'
→ []
both: document.cookie='a=1; Max-Age=60; Expires=Thu, 01 Jan 1970 00:00:00 GMT';return document.cookie
→ a=1
badMaxAge: document.cookie='a=1; Max-Age=0.5';await wait(800);return document.cookie
→ a=1
parser: document.cookie='a=1';const d=new DOMParser().parseFromString('<p>','text/html');const r='['+d.cookie+']';d.cookie='b=2';return d.URL+' '+r+' '+document.cookie
→ http://example.test/ [] a=1
append: document.cookie='a=1; Domain=example.test';document.cookie+='; b=2';return document.cookie
→ a=1; a=1
appendLife: document.cookie='a=1; Max-Age=1';document.cookie+='; b=2';await wait(1300);return document.cookie
→ a=1
blank: document.cookie='a=1';const f=document.createElement('iframe');document.body.append(f);return f.contentDocument.URL+' '+f.contentDocument.cookie
→ about:blank a=1
lapse: document.cookie='a=1; Max-Age=1';const now=document.cookie;await wait(1300);return now+' / ['+document.cookie+']'
→ a=1 / []
split: document.cookie='t=x=y';return JSON.stringify(Object.fromEntries(document.cookie.split('; ').map((c)=>c.split('='))))
→ {"t":"x"}
includes: document.cookie='grid=1';return document.cookie.includes('id=')
→ true
badDecode: document.cookie='p=100%';try{return decodeURIComponent(document.cookie.slice(2))}catch(e){return e.name}
→ URIError
tooLong: document.cookie='a='+'x'.repeat(4095);const ok=document.cookie.length;document.cookie='b='+'x'.repeat(4096);return ok+' '+document.cookie.length
→ 4097 4097
sameValue: document.cookie='a=1';document.cookie='b=2';document.cookie='a=1';return document.cookie
→ a=1; b=2
httpOnlyIgnored: document.cookie='a=1';document.cookie='a=2; HttpOnly';return document.cookie
→ a=1
secureIgnored: document.cookie='a=1';document.cookie='a=2; Secure';return document.cookie
→ a=1
domainAdded: document.cookie='a=1';document.cookie='a=; Max-Age=0; Domain=example.test';return document.cookie
→ a=1
```

문서를 옮겨 다니는 것. `context.route`가 모든 http·https 요청에 응답하며, `/login`에 `Set-Cookie: sid=s1; HttpOnly; Path=/`와 `Set-Cookie: theme=dark; Path=/`를 보내고(`fulfill`의 `set-cookie` 헤더에 두 값을 줄바꿈으로 잇는다) `/echo`에 `request.allHeaders()`의 `cookie`를 돌려준다. `/report`는 읽기와 대입을 `try`로 감싸 결과를 부모 창에 보내는 문서다: `<!doctype html><script>const o=[];try{document.cookie;o.push('읽힘')}catch(e){o.push(e.name)}try{document.cookie='a=1';o.push('넣음')}catch(e){o.push(e.name)}parent.postMessage(o.join(' '),'*')</script>`. `FILE`은 임시 폴더의 빈 HTML 파일이다. 나머지 주소는 빈 HTML이다. `go`는 이동, `js`는 그 문서에서 식을 실행한 값이고 `0`은 적지 않는다. 확인마다 새 컨텍스트를 쓴다.

```text
server: go http://example.test/login ⏎ js document.cookie ⏎ js (document.cookie='sid=x',document.cookie='sid=; Max-Age=0',fetch('/echo').then((r)=>r.text()))
→ theme=dark / sid=s1; theme=dark
pathFrame: go http://example.test/ ⏎ js new Promise((r)=>{document.cookie='a=1; Path=/shop';const f=document.createElement('iframe');f.src='/shop';f.onload=()=>r('['+document.cookie+'] '+f.contentDocument.cookie);document.body.append(f)})
→ [] a=1
pathMatch: go http://example.test/ ⏎ js (document.cookie='a=1; Path=/shop','['+document.cookie+']') ⏎ go http://example.test/shop ⏎ js document.cookie ⏎ go http://example.test/shop/cart ⏎ js document.cookie ⏎ go http://example.test/shopping ⏎ js '['+document.cookie+']'
→ [] / a=1 / a=1 / []
defaultPath: go http://example.test/shop/cart ⏎ js (document.cookie='a=1',document.cookie) ⏎ go http://example.test/ ⏎ js '['+document.cookie+']' ⏎ js (document.cookie='a=; Max-Age=0',0) ⏎ go http://example.test/shop/list ⏎ js document.cookie ⏎ go http://example.test/ ⏎ js (document.cookie='a=; Max-Age=0; Path=/shop',0) ⏎ go http://example.test/shop/list ⏎ js '['+document.cookie+']'
→ a=1 / [] / a=1 / []
port: go http://example.test/ ⏎ js (document.cookie='a=1',localStorage.setItem('a','1'),document.cookie) ⏎ go http://example.test:8080/ ⏎ js document.cookie+' '+localStorage.getItem('a')
→ a=1 / a=1 null
subdomain: go http://example.test/ ⏎ js (document.cookie='a=1; Domain=example.test',document.cookie='b=2',document.cookie) ⏎ go http://www.example.test/ ⏎ js document.cookie
→ a=1; b=2 / a=1
secureHttps: go https://example.test/ ⏎ js (document.cookie='a=1; Secure',document.cookie) ⏎ go http://example.test/ ⏎ js (document.cookie='a=; Max-Age=0','['+document.cookie+']') ⏎ go https://example.test/ ⏎ js document.cookie
→ a=1 / [] / a=1
localhost: go http://localhost/ ⏎ js (document.cookie='a=1; Secure',document.cookie) ⏎ js (document.cookie='a=; Max-Age=0; Secure',document.cookie='b=1; Domain=localhost',document.cookie='b=2',document.cookie)
→ a=1 / b=2
sandbox: go http://example.test/ ⏎ js new Promise((r)=>{addEventListener('message',(e)=>r(e.data));const f=document.createElement('iframe');f.sandbox='allow-scripts';f.src='/report';document.body.append(f)})
→ SecurityError SecurityError
file: go FILE ⏎ js (document.cookie='a=1','['+document.cookie+']')
→ []
```

### 퀴즈와 흔한 오해

퀴즈 선택지는 아래 순서대로 두고, 값은 모델 출력과 정답 출력 그대로 쓴다.

- 예제 1: 1A, 정답, 1B, 1C
- 예제 2: 2A, 2C, 정답, 2B
- 예제 3: 3A, 3B, 3C, 정답 (3D, 3E는 퀴즈에 넣지 않고 "결과와 이유"에서 배제한다)
- 예제 4: 4A, 4B, 4C, 정답
- 예제 5: 정답, 5A, 5B, 5D (5C는 퀴즈에 넣지 않고 "결과와 이유"에서 배제한다)
- 예제 6: 6A, 정답, 6B, 6C

흔한 오해(제목 — 요지)

- "document.cookie에 대입하면 전체가 바뀐다" — 한 번의 대입은 많아야 쿠키 하나를 저장하거나 지운다(예제 1).
- "세미콜론으로 이어 여러 쿠키를 한 번에 저장한다" — 읽을 때 나오는 모양일 뿐이고, 대입에서는 첫 세미콜론 뒤가 속성이다(예제 2).
- "빈 값을 대입하면 쿠키가 지워진다" — 값이 빈 쿠키가 남는다. `Max-Age=0`을 붙인다(예제 4).
- "document.cookie에 보이지 않으면 쿠키가 없다" — 문서의 경로에 맞지 않는 쿠키와 서버가 만든 HttpOnly 쿠키는 저장되어 있어도 읽히지 않는다(예제 3, 확인용 `server`·`pathMatch`).

## 변경 이력
- 2026-12-29 (리뷰 1차, 승인 조건 변화 없음):
  - `+=`는 "맨 앞의 쿠키만 다시 저장"이 아니라 속성이 빠진 `이름=값`을 새로 대입한다. 수명이 없어지거나 같은 이름의 쿠키가 하나 더 생길 수 있어 확인용 `append`·`appendLife`를 더했다 — 단계 2·4
  - 흔한 오해 4가 예제 3을 서버가 만든 HttpOnly 쿠키의 근거로 들었다(예제 3의 `sid`는 저장되지 않음). 경로만 예제 3으로 가리킨다 — 단계 2
  - 표의 `a`·`Secure` 행과 예제 3 해설에 개정 초안의 규칙임을 밝혔다 — 단계 1·2
  - `http://localhost`에서 예제 5가 달라지는 원인은 `Domain=example.test`가 호스트에 맞지 않는 것이다. `https`에서 예제 3이 달라지는 것도 적었다 — 단계 2
  - `about:blank`인 iframe에서 Chromium이 표준과 달리 쿠키를 읽는 것을 밝혔다(확인용 `blank`). 2절의 "쓰지 않는다"는 `srcdoc`·`data:`에만 남는다 — 단계 1·2
  - `badMaxAge`는 0.8초 뒤에 읽는다. 대입 표의 코드 칸은 줄을 바꾸지 않는다. 순서·이름 없는 쿠키·`split`·호스트의 문장을 다듬었다 — 단계 2·4
- 2026-12-29 (외부 검토 6건, 승인 조건 변화 없음). 모두 원문과 두 Chromium 버전에서 확인:
  - `localhost`에서 `Domain`을 적은 쿠키와 적지 않은 쿠키가 하나인 것은 Chromium만의 동작이 아니라, 공용 접미사가 호스트와 똑같으면 `Domain`을 적지 않은 것으로 다루는 두 문서의 규칙이다. `github.io`·`com`을 호스트로 열어도 같았다 — 단계 2·4
  - 쿠키를 쓸 수 없는 문서에 브라우징 컨텍스트가 없는 문서를 더했다(확인용 `parser`). `createHTMLDocument()`의 문서는 주소가 `about:blank`라 예로 쓰지 않았다 — 단계 2·4
  - `Path`는 쿠키를 숨기는 수단이 아니라는 문장(확인용 `pathFrame`), 개정 초안의 승인 상태(2025-12-02 IESG 승인, RFC 번호 없음), 이름이 빈 쿠키의 개정 초안 표시, "도메인별", RFC 6265 크기 권고의 내용 — 단계 2·4

## 구현 진행

- baseline (2026-12-29, `df313d4`): lint·format·typecheck 오류 0 / 단위 테스트 10,691개 통과(3320+4943+2428) / test:build·e2e는 직전 커밋 작업에서 통과(1,002개, navigation 16), 이번에는 6단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외)
- [x] 1. 예제·메타·표 데이터 — 예제 6개 파일이 부록과 바이트까지 같음, 예제 실행 통과
- [x] 2. 본문 — 메인이 원문 대조 뒤 5곳 수정(HTML 인용을 문장 전체로, 지워지지 않는 경우의 개수 단정 제거, `com` 같은 도메인의 `Domain`, 어색한 문장 2개)
- [x] 3. localStorage 페이지 연결 — 계획 문구 그대로, `reviewedAt` 변경 없음, 개념 테스트 통과
- [x] 4. 개념 테스트 — 31개(약 6초). 규칙 문장·표·확인용 코드 29개를 실행 결과나 고정 문장과 묶고, 사본 변형 10건이 모두 실패함을 하위 에이전트가 확인
- [x] 5. 순위·등록 — 순위 107곳을 order 정렬로 다시 계산해 대조, 불일치 0. 이전/다음 링크는 6단계 e2e로 확인
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,741개(3327+5001+2413), test:build 1,009개, e2e navigation 16 + 관련 14 통과. 375px 다크에서 퀴즈 6개 판정·표 스크롤, `?q=쿠키` 결과 1개, localStorage 페이지의 새 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성 Opus, 엣지 케이스 Sonnet → 메인이 재현): High 5 (수정, 단계 1·2·4) · 문장 9건과 테스트 구멍, 좁은 화면의 표 줄바꿈 (수정, 단계 2·4) · Low 2 (보고) → 메인이 고친 문단 재리뷰 통과
  - High(독자가 잘못 배울 수 있는 설명): `변경 이력`의 앞 다섯 항목
  - Low: `meta.ts` summary의 "이름이 다른 쿠키는 바뀌지 않습니다"에 개수 한도의 단서가 없음(본문에는 있음, 승인된 문구) / `concept.test.ts`가 묶지 않은 설명 문장이 남음(HttpOnly 규칙, 세션 쿠키, `com` 같은 도메인, 퀴즈 해설의 원인 설명 등)
- 외부 검토(2026-12-29): 6건 모두 재현하고 수정. 재검증: lint·format·typecheck 0, 단위 테스트 10,741개, test:build 1,009개, e2e navigation 16 + 관련 14 통과
- 미검증: Firefox, WebKit에서의 예제 전체, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행)
- 승인 시점 상태: ` M` 11개(`ConceptPager.test.tsx`, `local-storage/{concept.test.ts,content.mdx,meta.ts}`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +190 −123, 신규 `app/concepts/document-cookie/` 11개 파일 1,658줄. `.gitignore`는 사용자 변경이라 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, localStorage 페이지 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - `+=`로 이어 붙이면 맨 앞의 `이름=값`이 속성 없이 새로 대입되어 수명이 없어지거나 같은 이름의 쿠키가 더 생길 수 있음을 더했다.
  - `localhost`에서 `Domain`을 적은 쿠키와 적지 않은 쿠키가 하나인 이유를 두 문서의 공용 접미사 규칙으로 설명했다.
  - 쿠키를 쓸 수 없는 문서에 브라우징 컨텍스트가 없는 문서를 더하고, `src` 없는 iframe에서 Chromium이 표준과 다른 것을 밝혔다.
  - `Path`는 쿠키를 숨기는 수단이 아니라는 설명을 더했다. 확인용 코드는 26개에서 31개로 늘었다.
  - reviewedAt 2026-12-29 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 5건과 문장·표·테스트 지적, 사용자가 전달한 외부 검토 6건을 모두 재현하고 수정. 남긴 지적: Low 2건(요약에 쿠키 개수 한도의 단서가 없음, 설명 문장 일부를 테스트가 고정하지 않음).

### 후속 작업
- [ ] 개정 초안이 정식 RFC로 나오면 문서 이름, 링크, "개정 초안" 표시를 고친다
- [ ] 다음 로드맵 후보 추천(시작 전 사용자 확인). `uncaught-exceptions`의 워커 문장 연결 여부도 남아 있다

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 5에서 같은 지우기를 두 번 함 — 한 번만 지우면 "나중에 만든 쿠키를 지운다"는 틀린 설명으로도 같은 출력이 나온다.
- [Claude 판단] 틀린 모델을 쿠키 규칙을 구현한 대역 하나에 옵션을 하나씩 켜서 만듦 — 옵션 없는 대역이 실제와 같은 출력을 내므로, 모델의 출력이 그 규칙 하나에서 나온 것임을 알 수 있다.
- [Claude 판단] 예제를 마지막에 만든 쿠키만 바꾸는 순서로 짬 — 이미 있는 쿠키에 다른 값을 대입하면 Chromium과 표준의 순서가 달라, 순서에 기대는 예제는 브라우저마다 결과가 다르다.
- [무검토 승인] RFC 6265와 개정 초안을 함께 근거로 씀 — RFC 6265만 쓰면 `Domain`을 적었는지로 쿠키를 구분하는 것처럼 브라우저 동작과 다른 곳이 생긴다.
- [무검토 승인] 서버 쿠키와 다른 경로의 문서를 예제가 아니라 확인용 코드로 보임 — 예제 실행 도구가 응답 헤더와 경로를 정할 수 없고, 공통 코드를 바꾸지 않기로 했다.
- 공용 접미사와 `localhost`, 브라우징 컨텍스트가 없는 문서, `Path`와 iframe, 개정 초안의 지위 — 사용자가 전달한 검토로 반영.

#### 배경지식
- `document.cookie`의 setter는 쿠키 설정 문자열 하나를 받은 것처럼 처리하고, getter는 문서에 맞는 쿠키를 모아 문자열로 돌려준다.
- 첫 세미콜론 앞만 이름과 값이고 뒤는 속성이다. 모르는 속성은 무시된다.
- 쿠키는 이름, 도메인, 경로로 구별된다. 개정 초안은 여기에 `Domain`을 적었는지를 더한다.
- 저장되지 않은 쿠키(무시된 대입)와 저장됐지만 읽히지 않는 쿠키(경로가 맞지 않음, 서버가 만든 HttpOnly)는 다르다.

#### 확인 질문
1. 예제 5에서 `lang=; Max-Age=0`을 두 번 대입하는 이유는 무엇인가?
   <details><summary>답</summary>한 번만 지우면 "이름이 같은 것 중 나중에 만든 쿠키를 지운다"는 설명으로도 같은 결과가 나온다. 두 번째에도 `Domain`을 적은 쿠키가 남아야 그 설명이 배제된다(content.mdx의 예제 5 "결과와 이유").</details>
2. `document.cookie += '; size=big'`이 `size` 쿠키를 만들지 못하는 이유와, 이 코드가 일으킬 수 있는 다른 문제는 무엇인가?
   <details><summary>답</summary>이어 붙인 문자열 전체가 한 번의 대입이라 첫 세미콜론 뒤는 속성이 된다. 맨 앞의 이름=값만 속성 없이 다시 대입되어 그 쿠키의 수명이 없어지거나 같은 이름의 쿠키가 하나 더 생길 수 있다(content.mdx의 "첫 세미콜론 뒤는 모두 속성이다" 절, 확인용 코드 append와 appendLife).</details>
3. `document.cookie`에 쿠키가 보이지 않을 때, 저장되지 않은 것과 저장됐지만 읽히지 않는 것을 각각 하나씩 들어 보라.
   <details><summary>답</summary>스크립트로 HttpOnly를 붙여 대입하면 무시되어 저장되지 않는다. Path가 문서의 경로에 맞지 않는 쿠키는 저장되어 있고, 맞는 경로의 문서에서는 읽힌다(예제 3, 확인용 코드 httpOnlyIgnored와 pathMatch).</details>
4. RFC 6265만 근거로 썼다면 예제 5의 설명은 어떻게 달라지는가?
   <details><summary>답</summary>RFC 6265는 이름, 도메인, 경로만 비교하므로 글자대로면 두 쿠키가 하나이고 첫 출력이 [lang=en]이 된다. 개정 초안과 Chromium은 Domain을 적었는지도 구분해 둘로 저장한다(content.mdx의 지우는 방법 절과 예제 5).</details>
5. 예제에서 먼저 만든 쿠키의 값을 바꾸지 않은 이유는 무엇인가?
   <details><summary>답</summary>먼저 만든 쿠키에 다른 값을 대입하면 Chromium은 뒤로 옮기고 WebKit은 자리를 지켜 출력이 달라진다. 표준이 권하는 순서는 처음 만든 시각을 따른다(content.mdx의 첫 절, 확인용 코드 order와 sameValue).</details>
