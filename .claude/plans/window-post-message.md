# window.postMessage(window-post-message) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-30
- 기준: `main` @ `910423e`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "window.postMessage: 받는 쪽 주소가 틀리면 왜 오류 없이 사라질까"가 학습 순서 113번째(전체 137개)로 추가됩니다. 앞은 "btoa와 TextEncoder", 뒤는 "JSON"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 출처(주소의 스킴, 호스트, 포트)가 다른 iframe의 내용은 읽을 수 없지만, `postMessage`로 메시지는 보낼 수 있습니다.
  - 보낼 때 적은 받는 쪽 주소가 실제와 다르면, 오류도 없고 메시지도 오지 않습니다. 표준은 정보가 새지 않게 메시지를 버리라고 정합니다.
  - 받는 쪽 주소는 스킴, 호스트, 포트만 비교하고 경로는 보지 않습니다. 주소로 읽을 수 없는 값은 그 자리에서 오류가 납니다.
  - 받은 쪽은 보낸 쪽의 출처(`origin`)와 창(`source`)을 확인할 수 있습니다. `allow-same-origin`이 없는 `sandbox` iframe이 보낸 메시지의 출처는 글자 `"null"`입니다.
  - 출처를 "~로 시작하는지", "~를 포함하는지"로 확인하면 가짜 주소가 통과합니다. 같은 iframe이라도 안의 문서가 다른 출처의 문서로 바뀔 수 있어, 창만 확인하는 것도 부족합니다.
  - 메시지는 부른 코드의 창이 아니라 점(`.`) 앞에 적은 창으로 갑니다.
  - iframe의 스크립트가 받을 준비를 하기 전에 보낸 메시지는 놓칩니다. iframe이 준비됐다고 먼저 알리게 하면 됩니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "받는 쪽 주소마다 전달되는지" 표(17행), "iframe 종류마다 출처와 전달" 표(6행), 흔한 오해 4개를 둡니다.
- "Web Worker"와 "이벤트 루프" 페이지에서 새 페이지로 가는 문장을 하나씩 더하고, "realm" 페이지의 단순화 목록에 한 줄을 더합니다. 세 페이지의 검토일은 그대로 둡니다.
- 113번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 세 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/window-post-message`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵이 계획 때 정하라고 남긴 보안 조언의 범위: 받는 쪽은 출처를 `===`로 비교하고 보낸 창과 데이터의 모양도 확인하라는 데까지, 보내는 쪽은 비밀이 든 메시지에 `'*'`를 쓰지 말라는 데까지 적습니다. `sandbox` iframe은 이 확인으로도 안의 문서가 처음 그 문서인지 알 수 없다고 밝힙니다.
- 예제는 문서 하나와 iframe으로 만들고, 출처가 다른 창은 `sandbox` iframe으로 보입니다. 실제로 주소가 다른 경우는 확인용 코드와 표로 보입니다.
- "받는 쪽 주소를 언제 비교하는가"는 예제로 가릴 수 없어, 실행 결과가 아니라 표준의 단계를 근거로 적습니다.
- 뺀 것
  - `window.open`으로 연 창과 `opener`.
  - `MessageChannel`과 `BroadcastChannel`, 데이터를 복사하지 않고 옮기는 `transfer`.
  - `messageerror` 이벤트, `document.domain`, 서비스 워커.
  - `about:blank`나 `localhost:3000`처럼 읽을 수는 있지만 출처가 정해지지 않는 주소를 받는 쪽 주소로 적는 경우. Chromium이 표준과 다르게 오류를 냅니다.
- 출력 줄은 ` / ` 대신 ` | `로 이어 적습니다. 받는 쪽 주소에 `/`가 있어 헷갈리기 때문입니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.
- 예제 5를 뺀 예제와 "받는 쪽 주소" 표는 WebKit에서도 같았습니다. 예제 5와 실제로 주소가 다른 경우는 Chromium에서만 확인했고, Firefox는 확인하지 않았다고 적습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- iframe이 열리는 시간은 그때그때 다릅니다. 예제는 시간을 기다리지 않고 `load` 이벤트나 준비 신호로 순서를 정해, 검사가 흔들리지 않게 합니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 세 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 세 페이지 연결 — Web Worker, 이벤트 루프, realm 페이지에서 새 페이지를 가리킵니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 27개(새 파일 13개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석, 보안 조언, 시간에 기대는 예제)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 16의 4번(`.claude/plans/concept-roadmap-extras-16.md`)을 새 개념 페이지로 쓴다: `targetOrigin`이 맞지 않을 때, 받는 쪽의 `origin`과 `source` 확인, sandbox iframe의 출처. 보안 조언의 범위와 다른 출처를 보이는 방법을 정한다.
- 유지할 동작: 공통 코드, 예제 실행기, 다른 개념의 예제·표·`reviewedAt`.
- 용어: 출처(origin, `relative-url`·`document-cookie`와 같게 스킴·호스트·포트), 불투명한 출처(opaque origin, `document-cookie`·`local-storage`와 같게), 받는 창과 보낸 창, 받는 쪽 출처(둘째 인수 `targetOrigin`), 직렬화(`web-worker`와 같게).
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 7개): `window.open`으로 연 창과 `opener`, `MessageChannel`과 `BroadcastChannel`, `transfer`로 옮기기, `messageerror` 이벤트, `document.domain`, 서비스 워커의 메시지, `about:blank`나 `localhost:3000`처럼 읽을 수는 있지만 출처가 불투명한 주소를 둘째 인수로 주기.

## 2. 사실과 추정
### 사실
원문 사본(2026-12-30 받음): `/private/tmp/claude-502/s/454145310216/scratchpad/pm/`(`wm.txt` = WHATWG HTML 9.3절, `br.txt` = 7.1절, `comms.txt` = 9.1절, `if.txt` = 4.8.5절, `nav.txt` = 7.2절. 2026-12-21판).
- 단계(`wm.txt`의 "The window post message steps"):
  1. 부르는 자리: 둘째 인수가 `/`면 부른 쪽의 출처로 바꾼다. `*`가 아니면 기준 주소 없이 주소로 읽고, 읽을 수 없으면 `SyntaxError` DOMException을 던진다. 읽었으면 그 출처만 남긴다. 값을 직렬화하고 여기서 난 예외(`DataCloneError`)를 다시 던진다. posted message 태스크 소스에 태스크를 넣는다.
  2. 태스크: `*`가 아니고 받는 창의 문서 출처가 그 출처와 같지 않으면 끝낸다("then return"). 그 밖에는 `message` 이벤트를 받는 창에서 일으킨다. `origin`은 부른 쪽의 출처, `source`는 부른 쪽 창이다.
- 그래서 주소가 다를 때는 부른 자리에 오류가 없고 받는 쪽에 이벤트도 없다(예제 1). 비교하는 때(태스크)는 표준의 단계가 근거다. "부른 자리에서 비교하고 조용히 버린다"는 모델은 예제 1·2와 출력이 같아 실행으로 배제하지 못한다. 직렬화가 비교보다 먼저라는 것은 실행으로 보인다(출처가 달라도 `DataCloneError`, 확인용 `bad`의 셋째). 표준은 정보가 새는 것을 막으려고 버린다고 설명한다("the message is discarded, to avoid information leakage"). Chromium은 개발자 도구 콘솔에 경고를 남긴다(확인용 `warn`). 이 경고는 표준이 정한 것이 아니고 코드에서 알 수 없다.
- 둘째 인수는 출처로만 쓰인다. 경로·쿼리·기본 포트·대소문자는 상관없다. 스킴이 없는 `example.test`나 `/any/path`는 읽을 수 없어 `SyntaxError`다(예제 2, 받는 쪽 표). 생략하거나 `undefined`면 기본값 `/`다. `{ targetOrigin }` 꼴도 같다(확인용 `option`). 자기 창에 보내는 표만으로는 "생략하면 `*`"와 구별되지 않아, 불투명한 출처의 iframe에 생략해 보내 확인한다(확인용 `omitCross`).
- `*`는 받는 창 하나에 출처와 상관없이 보낸다는 뜻이고 모든 창에 보내는 것이 아니다(단계의 `targetWindow`는 하나다. 예제 4).
- iframe이 다른 출처의 문서로 옮겨 간 뒤에는, 처음 출처를 적은 메시지는 버려지고 `*`로 보낸 것은 옮겨 간 문서에도 간다. 새 출처를 적은 것도 간다(확인용 `moved`). 그래서 비밀이 든 메시지에 `*`를 쓰지 않는다(표준 9.3.2.1의 조언).
- `sandbox`에 `allow-same-origin`이 없으면 문서의 출처가 불투명하다(`if.txt:364-366`). 불투명한 출처는 `"null"`로 적힌다. `"null"`은 주소로 읽을 수 없으므로 둘째 인수로 쓸 수 없고, 이런 문서에는 다른 출처의 창에서 `*`로만 보낼 수 있다(iframe 표). 불투명한 출처도 자기 자신과는 같은 출처라서, 그 문서가 자기 창에 보낼 때는 `/`와 생략도 된다(`br.txt:77-79`, 확인용 `opaqueSelf`). 출처 `"null"`은 특정 iframe을 가리키지 않는다. 두 sandbox iframe이 보낸 메시지의 출처가 모두 `"null"`이고 `source`만 다르다(확인용 `twoNull`).
- `srcdoc`으로 연 문서의 출처는, `allow-same-origin` 없는 `sandbox`가 아니면 품은 문서와 같다(iframe 표, 예제 4). 이때도 `location.origin`은 `"null"`이고 `self.origin`이 실제 출처다(확인용 `srcdocOrigin`).
- 창을 가리킬 수 있으면 누구나 보낼 수 있다. 다른 사이트가 우리 문서를 iframe에 넣고 메시지를 보내면 그대로 온다(확인용 `embed`). 받는 쪽은 `e.origin`을 믿는 출처와 `===`로 비교한다. `startsWith`는 `http://example.test.evil.test`를, `includes`는 `https://myshop.test`를 통과시킨다(예제 6, 확인용 `fake`). `e.origin`에는 끝의 `/`가 없다(확인용 `slash`). 표준은 출처를 확인한 뒤에도 데이터의 모양을 확인하라고 한다.
- `origin`은 어느 출처의 문서인지, `source`는 어느 창인지 알려 준다. 창이 같아도 안의 문서는 바뀔 수 있다. 보통 iframe이 `evil.test`로 옮겨 가 보낸 메시지는 `source`가 그대로 같고 `origin`만 다르다. `sandbox="allow-scripts"` iframe은 옮겨 가도 `origin`이 `"null"`, `source`가 같아 둘 다 통과한다(확인용 `swap`). 그래서 `sandbox` iframe의 메시지는 `source`로 어느 iframe인지까지만 가릴 수 있고, 안의 문서가 처음 그 문서인지는 알 수 없다.
- 다른 출처의 `contentWindow`에서 `document`, `location.href`, `origin`을 읽으면 `SecurityError`이고 `postMessage`는 쓸 수 있다(`nav.txt:143-155`의 목록, 확인용 `access`·`accessOther`).
- 메시지는 태스크로 온다. 부른 코드의 다음 줄이 먼저 실행되고, 한 창에서 같은 창에 보낸 메시지는 보낸 순서대로 온다(확인용 `later`). 예제 4의 순서도 표준이 보장한다: `나`는 자식의 스크립트가 끝나기 전에 큐에 들어가고, `자식이 받은 가`는 `가`의 태스크 안에서 보내지며, 같은 태스크 소스의 태스크는 순서를 지킨다. 값은 부르는 순간에 직렬화된다. 보낸 뒤의 변경은 반영되지 않고 받은 객체는 원래 객체가 아니다(확인용 `clone`). 함수와 DOM 요소는 `DataCloneError`다(확인용 `bad`).
- iframe을 넣은 직후에는 자식의 스크립트가 아직 리스너를 달지 않았다. 창에는 처음의 빈 문서(`about:blank`)가 있다(확인용 `blankNow`). 이때 전달된 메시지는 받을 리스너가 없어 놓치고, 나중에 리스너를 달아도 다시 오지 않는다(예제 5). `contentWindow`로 얻은 값은 문서가 바뀐 뒤에도 그대로 쓸 수 있다(확인용 `stay`). 표준도 자식이 준비됐다고 먼저 알리게 하라고 권한다(`wm.txt`의 9.3.3 끝 문단). 리스너는 보낼 때가 아니라 전달될 때 있으면 된다(확인용 `lateListener`). `sandbox`가 없으면 처음의 빈 문서는 부모와 출처가 같아서, 다른 출처의 문서를 넣자마자 그 출처를 바르게 적어 보낸 메시지는 출처 비교에서 버려진다(확인용 `early`). `sandbox` iframe의 준비 신호에 `e.origin`(`"null"`)으로 답하면 `SyntaxError`다(둘째 인수 표의 `'null'` 행).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 예제 6개·모델 23개·받는 쪽 표·실행기로 돌리는 확인용 10개와, 출처가 여러 개인 확인용과 iframe 표를 반복 실행해 모두 같다. 검토에서 저장소의 실행기로 예제 1~4를 동시 48개까지, 예제 5를 320번 돌려 모두 같았다. `'use strict'`를 붙여도 같다. 시스템 WebKit에서는 예제 5를 뺀 예제·모델과 받는 쪽 표, 확인용 10개가 같다. 모델은 실제와도, 같은 예제의 다른 모델과도 겹치지 않는다.
- 기존 서술: `event-loop`(예제 6)와 `microtask-queue`(예제)는 태스크의 예로만 쓴다. `web-worker/content.mdx:63`은 워커의 `postMessage`와 다르다고만 적었다. `realm/meta.ts:104·109`는 cross-origin iframe의 접근 제한과 `postMessage`를 다루지 않는다고 적었다. `web-worker/concept.test.ts:509-521`은 `related` 8개와 본문 링크 집합을 고정한다. `event-loop`와 `realm`의 테스트는 `related`를 고정하지 않는다.
- 순위: 112번째 `btoa-text-encoder`(413), 113번째가 될 새 페이지(414), 114번째가 될 `json`(420). 직전 개념 커밋 `910423e`가 등록 변경의 본보기다. 제목·요약·태그에 "객체"를 쓰지 않는다.
- 참고 링크(2026-12-30 응답 200, 앵커 있음): HTML `web-messaging.html#window-post-message-steps`·`#authors`, `browsers.html#concept-origin-opaque`, `comms.html#dom-messageevent-origin`, `iframe-embed-object.html#attr-iframe-sandbox`, MDN ko `Web/API/Window/postMessage`·`Web/API/MessageEvent`, en-US `Web/API/MessageEvent/origin`(ko는 404).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/window-post-message/`의 `examples/`의 `*.html` 6개와 `child.js`, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. 틀은 `app/concepts/btoa-text-encoder/`, 리소스가 있는 예제는 `app/concepts/web-worker/`다.
- 변경:
  - 예제는 부록 원문 그대로, `id`는 파일 이름에서 `.html`을 뺀 것, runtime `browser`, expectedOutput은 부록 출력. iframe이 있는 예제 1·3·4·5는 `settleMs: 800`(`web-worker`와 같게). 예제 5는 `resources: [{ path: '/child.js', file: 'child.js', delayMs: 100 }]`(실행기는 리소스로 `.js`와 `.json`만 받는다).
  - `meta.ts`: slug `window-post-message`, title `window.postMessage: 받는 쪽 주소가 틀리면 왜 오류 없이 사라질까`, category `browser`, order 414, reviewedAt `null`.
    - summary: `postMessage의 둘째 인수는 받는 문서의 출처와 메시지를 전달할 때 비교하고, 다르면 조용히 버립니다. 받는 쪽이 origin과 source로 보낸 쪽을 확인하는 방법과 iframe이 열리기 전에 보낸 메시지를 HTML 표준과 Chromium으로 확인합니다.`
    - tags: `postMessage`, `window.postMessage`, `targetOrigin`, `message 이벤트`, `event.origin`, `event.source`, `iframe`, `sandbox`, `출처`, `origin`, `교차 출처`, `창 사이 통신`.
    - goals 5개(백틱 금지): 받는 쪽 출처가 맞지 않을 때와 주소로 읽을 수 없을 때의 결과를 구분 / 둘째 인수로 적은 값마다 메시지가 전달되는지 예측 / 받은 메시지의 출처와 보낸 창을 확인하는 코드를 설명 / 어느 창에 메시지가 가는지 예측 / iframe이 열리기 전에 보낸 메시지를 놓치는 이유와 막는 방법을 설명.
    - prerequisites: `event-loop`, `relative-url`. related 7개(본문에서 모두 링크): `event-loop`, `relative-url`, `web-worker`, `structured-clone`, `dom-exception`, `error-handling`, `realm`.
    - simplifications: 실측 환경과 근거(2026-12-30에 받은 WHATWG HTML 표준), 예제 5와 출처가 여러 개 필요한 확인용 코드·iframe 표는 Chromium에서만 확인했고 나머지는 macOS의 WebKit에서도 같았으며 Firefox는 미확인 / 제외 목록 7개 / 콘솔 경고는 Chromium의 동작이고 표준이 정한 것이 아니라는 것 / 받는 쪽 출처를 비교하는 때는 표준의 단계를 근거로 적었고 예제로 가린 것이 아니라는 것 / 예제 5의 자식 스크립트는 응답을 100ms 늦추고, 늦추지 않아도 출력이 같았다는 것 / 출처 확인은 표준이 권하는 최소한이고 이것만으로 안전이 보장되지 않는다는 것 / 태스크는 이벤트 루프 개념, 직렬화는 Web Worker와 structuredClone 개념, 출처를 이루는 스킴·호스트는 상대 주소 개념, DOMException은 DOMException 개념, try...catch는 try/catch/finally 개념에서 다룬다는 것(개념 이름은 각 `meta.title`의 `:` 앞) / 책 범위 밖의 주제이고 postMessage, iframe, console은 ECMAScript가 아니라 브라우저가 제공하는 API라는 것.
    - references: 2절의 "참고 링크".
  - `tables.ts`: `resultRows`(6행), `targetRows`(17행): `{ target, result }`, `frameRows`(6행): `{ frame, origin, slash, other, star }`. `target`은 둘째 인수를 적은 그대로의 코드(생략은 `(생략)`)이고 `result`는 `전달됨`·`버려짐`·`SyntaxError`다.
  - 표의 이름(aria-label)과 열 머리: `예제 결과 표`(예제 / 출력 / 이유), `둘째 인수와 결과 표`(둘째 인수 / 결과), `iframe과 출처 표`(iframe / 부모가 받은 `e.origin` / `'/'` / `'http://other.test'` / `'*'`). 모두 `Wide`와 가로 스크롤 영역으로 감싼다.
- 이유: 예제마다 규칙 하나만 보이게 나눴다. 예제 실행기가 문서의 출처를 하나만 주므로 다른 출처는 `sandbox` iframe으로 보이고, 실제 다른 출처는 `context.route`를 쓰는 테스트로 확인한다. 실행기에 출처를 더하는 방법은 공통 코드를 바꿔야 해서 버렸다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t window-post-message` 6개를 연속 세 번 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/window-post-message/content.mdx`
- 변경:
  - 도입: 예제 1. 이 iframe은 `sandbox` 때문에 출처가 `"null"`이고 부모의 주소와 다르다는 것을 먼저 밝힌다. 받는 쪽 출처를 다르게 적으면 오류도 이벤트도 없다. 한 문장 답(표준은 받는 창의 문서 출처가 적은 출처와 다르면 정보가 새지 않게 메시지를 버리라고 정하고, 이 비교는 `postMessage`를 부른 뒤의 태스크에서 하므로 부른 쪽에 오류로 알리지 않는다). 출처, iframe, `sandbox`, `srcdoc`, `contentWindow`, `parent`, 태스크, 직렬화를 나오는 자리에서 한 구절로 풀이한다.
  - `## 동작 원리`
    1. `### 출처가 다른 창의 내용은 읽을 수 없지만 메시지는 보낼 수 있다` — 출처의 뜻(`relative-url` 링크), 확인용 `access`·`accessOther`(`dom-exception`·`error-handling` 링크). `sandbox`와 불투명한 출처.
    2. `### 받는 쪽 출처는 메시지를 전달할 때 비교한다` — 예제 1·2, 둘째 인수 표(17행), 표준 인용 1개(부록). 표준의 단계로 부르는 자리에서 하는 일(주소로 읽기, 직렬화. 확인용 `bad`)과 태스크에서 하는 일(비교, 이벤트)을 나눈다. 표 앞에 보낸 창과 받는 창이 모두 `http://example.test/`라고 밝힌다. `/`와 생략(확인용 `option`). 콘솔 경고(확인용 `warn`).
    3. `### '*'는 받는 창의 출처를 따지지 않는다` — 창 하나에 가는 것은 같다. iframe이 다른 출처의 문서로 옮겨 간 경우(확인용 `moved`). 다른 출처의 창에서 불투명한 출처의 문서로 보낼 때는 `*`만 통한다(자기 창에는 `/`도 된다, 확인용 `opaqueSelf`).
    4. `### 받는 쪽은 origin과 source로 보낸 쪽을 확인한다` — 예제 3·6, iframe 표(6행). 누구나 보낼 수 있다(확인용 `embed`), `===` 비교와 끝의 `/`(확인용 `slash`), 앞부분만 비교하면 통과하는 가짜(확인용 `fake`), `"null"`은 하나를 가리키지 않는다(확인용 `twoNull`). 표 앞에 `O`와 `X`의 뜻을 적는다. `srcdoc` 문서의 `location.origin`(확인용 `srcdocOrigin`). 창이 같아도 문서는 바뀔 수 있다: `origin`과 `source`가 각각 알려 주는 것과 `sandbox` iframe의 한계(확인용 `swap`). 데이터의 모양도 확인한다. 권하는 리스너의 모양을 짧은 코드로 보인다(출력을 주장하지 않는 코드 블록 1개, 부록. 출처가 불투명하지 않은 iframe용이라고 밝힌다).
    5. `### 메시지는 점 앞의 창으로 간다` — 예제 4. `window.postMessage`는 자기 창에, `parent.postMessage`는 부모 창에 보낸다. `e.source`는 부른 코드의 창이다.
    6. `### 메시지는 태스크로 오고 값은 보낼 때 정해진다` — 확인용 `later`·`clone`·`bad`(`event-loop`·`web-worker`·`structured-clone`·`realm` 링크. 받은 객체는 받는 창의 realm에서 만들어진다, 확인용 `realmOf`).
    7. `### 받는 문서가 준비되기 전에 보낸 메시지는 놓친다` — 예제 5(자식 스크립트의 응답을 100ms 늦춘다고 밝힌다), 확인용 `stay`. 준비 신호를 먼저 보내게 한다. 예제의 리스너는 보낸 쪽을 확인하지 않은 줄인 코드이고, `sandbox` iframe에는 `e.origin`으로 답할 수 없다고 한 문장씩 적는다.
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 7개.
  - `## 예제` 머리: Chromium 실행, `'use strict'`를 붙여도 같음, 문서의 주소는 `http://example.test/`, 출력은 부모 문서의 `console.log`, 출력 줄·행 번호·` | `의 뜻. 6개 각각 코드 블록(예제 5는 `child.js`도) + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "주소가 틀리면 오류가 없다"는 출처로 읽을 수 있는 주소로 한정한다(읽을 수 없으면 `SyntaxError`). "`postMessage`는 오류를 내지 않는다"고 쓰지 않는다. "`*`는 모든 창에 보낸다"고 쓰지 않는다. `"null"`을 값 `null`과 섞지 않는다. `e.origin`을 "받는 쪽"이나 "iframe 요소의 `src`"의 출처로 설명하지 않는다. "출처를 확인하면 안전하다"고 쓰지 않는다. "늦게 열린 iframe은 메시지를 받지 못한다"가 아니라 "리스너를 달기 전에 온 메시지를 놓친다"로 쓴다. 열리기 전과 뒤의 창이 다르다고 쓰지 않고, 저장해 둔 `contentWindow`를 다시 읽으라고 쓰지 않는다. 옮겨 간 iframe에 `*`로 보낸 것"만" 간다고 쓰지 않는다. "전달할 때 비교한다"를 예제의 실행 결과처럼 쓰지 않는다. 출처가 다른 것을 "사이트가 다르다"로 바꿔 쓰지 않는다. `sandbox` iframe의 출처가 늘 `"null"`이라고 쓰지 않는다(`allow-same-origin`). `location.origin`과 비교하라고 권하지 않는다. 콘솔 경고를 표준의 동작처럼 쓰지 않는다. `/`는 문장 안에서 항상 코드로 적는다. 태스크 소스 사이의 순서를 주장하지 않는다.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 8개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. 세 페이지 연결
- 대상: `app/concepts/web-worker/{content.mdx,meta.ts,concept.test.ts}`, `app/concepts/event-loop/{content.mdx,meta.ts}`, `app/concepts/realm/meta.ts`
- 변경:
  - `web-worker/content.mdx:63`의 "워커의 `postMessage`는 그 워커를 만든 쪽에 메시지를 보냅니다." 뒤에 "창에 보내는 메시지는 [window.postMessage](/concepts/window-post-message)에서 다룹니다."를 더한다. `related` 끝에 더하고 테스트의 `related`와 이름의 "8개"를 9개로 고친다.
  - `event-loop/content.mdx`의 태스크 소스 절 끝 문단 뒤에 문장 하나("`postMessage`의 둘째 인수와, 받은 쪽이 보낸 쪽을 확인하는 방법은 [window.postMessage](/concepts/window-post-message)에서 다룹니다.")를 더하고 `related`에 더한다.
  - `realm/meta.ts`의 `simplifications`에 "창 사이에 메시지를 보내는 postMessage는 window.postMessage 개념에서 다룹니다."를 더하고 `related`에 더한다. 기존 항목은 바꾸지 않는다.
- 이유: 미뤄 두거나 이름만 쓴 내용이 생겼으므로 프로젝트 규칙대로 가리킨다. `microtask-queue`는 message 이벤트를 예로만 써서 연결하지 않는다.
- 주의사항: `reviewedAt`, 예제, 표, 다른 문장은 바꾸지 않는다. 끼운 문장 뒤의 지시어가 새 문장을 가리키게 되지 않는지 읽는다.
- 완료 조건: `npx vitest run app/concepts/web-worker app/concepts/event-loop app/concepts/realm tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/window-post-message/concept.test.ts`(`relative-url/concept.test.ts` 형식)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·배제 문장 대조 / 부록의 치환을 실행한 모델 23개의 출력 = 부록 출력, 실제와 다르고 예제 안에서 서로 겹치지 않음 / strict 접두 동일(모든 `<script>`) / 둘째 인수 표 17행을 실행해 대조(전달되지 않은 것은 뒤에 보낸 표시 메시지로 판정) / iframe 표 6행과 출처가 여러 개인 확인용을 `context.route`로 응답해 대조 / 절·퀴즈·오해의 제목 / 확인용 코드(실행기 18개, 여러 출처 6개, 콘솔 경고)를 실행해 본문 문장과 대조 / 규칙 문장 고정 / 표준 인용 / 행 번호 / 세 연결 페이지의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. "오지 않았다"는 판정을 정해 둔 시간만 기다리는 것으로 하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 동시 실행 수를 8 이하로 둔다. 콘솔 경고는 `page.waitForEvent('console')`로 기다린다.
- 완료 조건: `npx vitest run app/concepts/window-post-message`를 연속 세 번 통과. 표의 한 칸, 본문의 값 하나, 규칙 문장 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 136→137, 113 이상 순위 +1, 새 pager 블록(113/137, 이전 `/concepts/btoa-text-encoder`, 다음 `/concepts/json`)과 이웃 두 블록의 href 갱신, 새 페이지의 표 region 3개와 `<details>` 6개, a11y·반응형 케이스 "window.postMessage"
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: "객체" 검색 결과의 개수는 바뀌지 않지만 그 안의 순위는 113 이상이면 +1이다. 고친 순위를 order 정렬로 다시 계산해 모두 대조한다.
- 완료 조건: `npx vitest run app/components app/lib` 통과, 순위 대조 불일치 0.

### 6. 전체 검증과 브라우저 확인
- 대상: 저장소 전체
- 변경: 없음(검증만)
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절의 명령이 모두 통과하고 브라우저 시나리오를 확인한다.

## 4. 검증 방법
- 정적·단위: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts` 뒤에 `npx playwright test -g "window-post-message|window.postMessage|Web Worker|이벤트 루프|realm|홈 학습 순서 보기"`(차례로, 공통 코드를 바꾸지 않으므로 관련 범위만)
- 브라우저: 데스크톱과 375px 다크에서 `/concepts/window-post-message`를 열어 (1) 퀴즈 6개의 정답·오답 판정, (2) 표 3개가 자기 영역 안에서만 가로로 스크롤되고 페이지는 넘치지 않음, (3) 제목이 넘치지 않음, (4) 이전/다음이 btoa와 TextEncoder와 JSON, (5) 연결한 페이지의 새 링크를 확인한다.

## 부록: 원문과 실행 결과

출력은 Chromium 156과 Chrome 159에서 실행한 값이다. ` | `는 출력 줄의 구분이다.

### 예제와 모델

#### 예제 1: 받는 쪽 출처가 다를 때 (`drop.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<iframe sandbox="allow-scripts" srcdoc="<script>
  addEventListener('message', (e) => parent.postMessage('받음 ' + e.data, '*'));
</script>"></iframe>
<script>
addEventListener('message', (e) => console.log(e.data));
addEventListener('load', () => {
  const child = document.querySelector('iframe').contentWindow;
  try {
    child.postMessage('하나', 'http://example.test');
    console.log('오류 없음');
  } catch (e) {
    console.log(e.name);
  }
  child.postMessage('둘', '*');
});
</script>
</body>
</html>
```

- 출력: `오류 없음 | 받음 둘`
- 퀴즈 선택지 순서: 1A, 정답, 1B, 1D

```text
1A 받는 쪽 주소가 틀리면 그 자리에서 오류가 난다
  child.postMessage('하나', 'http://example.test');  ⇒  throw new DOMException('', 'SecurityError');
  → SecurityError | 받음 둘
1B 둘째 인수가 달라도 메시지는 간다
  '하나', 'http://example.test'  ⇒  '하나', '*'
  → 오류 없음 | 받음 하나 | 받음 둘
1C 주소가 틀린 메시지는 내용 없이 간다
  '하나', 'http://example.test'  ⇒  null, '*'
  → 오류 없음 | 받음 null | 받음 둘
1D sandbox iframe에는 어떤 메시지도 가지 않는다
  child.postMessage('둘', '*');  ⇒  (지움)
  → 오류 없음
```

#### 예제 2: 둘째 인수로 적은 값 (`target.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const targets = ['http://example.test/any/path', 'https://example.test', 'example.test', '/', '*'];
addEventListener('message', (e) => console.log('받음 ' + e.data));
for (const target of targets) {
  try {
    window.postMessage(target, target);
  } catch (e) {
    console.log(target + ' ' + e.name);
  }
}
</script>
</body>
</html>
```

- 출력: `example.test SyntaxError | 받음 http://example.test/any/path | 받음 / | 받음 *`
- 퀴즈 선택지 순서: 2E, 2A, 정답, 2D

```text
2A 둘째 인수의 경로까지 받는 문서의 주소와 같아야 한다
  window.postMessage(target, target);  ⇒  window.postMessage(target, target.endsWith('/any/path') ? 'http://nope.test' : target);
  → example.test SyntaxError | 받음 / | 받음 *
2B 둘째 인수의 스킴은 비교하지 않는다
  window.postMessage(target, target);  ⇒  window.postMessage(target, target.replace('https:', 'http:'));
  → example.test SyntaxError | 받음 http://example.test/any/path | 받음 https://example.test | 받음 / | 받음 *
2C 호스트 이름만 적어도 된다
  window.postMessage(target, target);  ⇒  window.postMessage(target, target === 'example.test' ? '*' : target);
  → 받음 http://example.test/any/path | 받음 example.test | 받음 / | 받음 *
2D /는 주소가 아니라서 오류다
  window.postMessage(target, target);  ⇒  window.postMessage(target, target === '/' ? 'x' : target);
  → example.test SyntaxError | / SyntaxError | 받음 http://example.test/any/path | 받음 *
2E 메시지는 부른 자리에서 바로 전달된다
  window.postMessage(target, target);  ⇒  if (target === 'example.test') window.postMessage(target, target);⏎    if (!target.startsWith('https')) dispatchEvent(new MessageEvent('message', { data: target }));
  → 받음 http://example.test/any/path | example.test SyntaxError | 받음 / | 받음 *
```

#### 예제 3: 보낸 쪽 확인하기 (`origin.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
addEventListener('message', (e) => {
  const child = document.querySelector('iframe').contentWindow;
  console.log(JSON.stringify(e.origin), e.origin === location.origin);
  console.log(e.source === child, e.source === window);
});
</script>
<iframe sandbox="allow-scripts" srcdoc="<script>
  parent.postMessage('안녕', '*');
</script>"></iframe>
</body>
</html>
```

- 출력: `"null" false | true false`
- 퀴즈 선택지 순서: 3A, 정답, 3D, 3C

```text
3A e.origin은 iframe을 품은 문서의 출처다
  JSON.stringify(e.origin), e.origin === location.origin  ⇒  JSON.stringify(location.origin), location.origin === location.origin
  → "http://example.test" true | true false
3B e.origin은 값 null이다
  JSON.stringify(e.origin)  ⇒  JSON.stringify(null)
  → null false | true false
3C e.origin은 보낼 때 적은 둘째 인수다
  JSON.stringify(e.origin)  ⇒  JSON.stringify('*')
  → "*" false | true false
3D e.source는 메시지를 받은 창이다
  e.source === child, e.source === window  ⇒  window === child, window === window
  → "null" false | false true
```

#### 예제 4: 메시지가 가는 창 (`whose.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
addEventListener('message', (e) => console.log('부모: ' + e.data));
</script>
<iframe srcdoc="<script>
  addEventListener('message', (e) => parent.postMessage('자식이 받은 ' + e.data, '*'));
  window.postMessage('가', '*');
  parent.postMessage('나', '*');
</script>"></iframe>
</body>
</html>
```

- 출력: `부모: 나 | 부모: 자식이 받은 가`
- 퀴즈 선택지 순서: 4A, 4B, 4D, 정답

```text
4A window.postMessage는 부모에게 보낸다
  window.postMessage('가', '*');  ⇒  parent.postMessage('가', '*');
  → 부모: 가 | 부모: 나
4B 자기 창에 보낸 메시지는 오지 않는다
  window.postMessage('가', '*');  ⇒  (지움)
  → 부모: 나
4C parent.postMessage는 부모와 자식 모두에게 간다
  parent.postMessage('나', '*');  ⇒  parent.postMessage('나', '*');⏎  window.postMessage('나', '*');
  → 부모: 나 | 부모: 자식이 받은 가 | 부모: 자식이 받은 나
4D '*'로 보내면 부모와 자식 모두에게 간다
  window.postMessage('가', '*');  ⇒  window.postMessage('가', '*');⏎  parent.postMessage('가', '*');
  parent.postMessage('나', '*');  ⇒  parent.postMessage('나', '*');⏎  window.postMessage('나', '*');
  → 부모: 가 | 부모: 나 | 부모: 자식이 받은 가 | 부모: 자식이 받은 나
```

#### 예제 5: iframe을 넣자마자 보내기 (`ready.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
addEventListener('message', (e) => {
  console.log(e.data);
  if (e.data === '준비됨') e.source.postMessage('둘', e.origin);
});
</script>
<iframe srcdoc="<script src='/child.js'></script>"></iframe>
<script>
const child = document.querySelector('iframe').contentWindow;
child.postMessage('하나', '*');
</script>
</body>
</html>
```

`child.js`(응답을 100ms 늦춘다)

```js
addEventListener('message', (e) => parent.postMessage('받음 ' + e.data, '*'));
parent.postMessage('준비됨', '*');
```

- 출력: `준비됨 | 받음 둘`
- 퀴즈 선택지 순서: 5A, 5B, 정답, 5C

```text
5A 받는 쪽이 준비될 때까지 메시지가 기다린다
  child.postMessage('하나', '*');  ⇒  (지움)
  if (e.data === '준비됨') e.source.postMessage('둘', e.origin);  ⇒  if (e.data === '준비됨') {⏎    e.source.postMessage('하나', e.origin);⏎    e.source.postMessage('둘', e.origin);⏎  }
  → 준비됨 | 받음 하나 | 받음 둘
5B 열리지 않은 iframe에 보내면 오류다
  child.postMessage('하나', '*');  ⇒  console.log('InvalidStateError');
  → InvalidStateError | 준비됨 | 받음 둘
5C e.source는 메시지를 받은 창이다
  e.source.postMessage('둘', e.origin)  ⇒  window.postMessage('둘', e.origin)
  → 준비됨 | 둘
```

#### 예제 6: 출처를 비교하는 방법 (`check.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const trusted = 'https://shop.test';
const origins = ['https://shop.test', 'https://shop.test.evil.test', 'https://myshop.test'];
for (const origin of origins) {
  console.log(origin === trusted, origin.startsWith(trusted), origin.includes('shop.test'));
}
</script>
</body>
</html>
```

- 출력: `true true true | false true true | false false true`
- 퀴즈 선택지 순서: 정답, 6A, 6C, 6B

```text
6A startsWith는 출처가 같을 때만 true다
  origin.startsWith(trusted)  ⇒  origin === trusted
  → true true true | false false true | false false true
6B includes는 호스트 이름이 같을 때만 true다
  origin.includes('shop.test')  ⇒  new URL(origin).host === 'shop.test'
  → true true true | false true false | false false false
6C shop.test로 시작하는 호스트는 같은 출처다
  origin === trusted  ⇒  origin.startsWith(trusted)
  → true true true | true true true | false false true
```

### 표의 데이터

| 둘째 인수 | 결과 |
| - | - |
| `'http://example.test'` | 전달됨 |
| `'http://example.test/'` | 전달됨 |
| `'http://example.test/any/path?q=1'` | 전달됨 |
| `'http://example.test:80'` | 전달됨 |
| `'HTTP://EXAMPLE.TEST'` | 전달됨 |
| `'https://example.test'` | 버려짐 |
| `'http://example.test:8080'` | 버려짐 |
| `'http://www.example.test'` | 버려짐 |
| `'/'` | 전달됨 |
| `'*'` | 전달됨 |
| `(생략)` | 전달됨 |
| `undefined` | 전달됨 |
| `'example.test'` | SyntaxError |
| `'//example.test'` | SyntaxError |
| `'/any/path'` | SyntaxError |
| `'null'` | SyntaxError |
| `''` | SyntaxError |

부모는 `http://example.test/`이고, 칸은 부모가 그 둘째 인수로 보낸 메시지를 자식이 받았는지다(`O`, `X`).

| iframe | 부모가 받은 e.origin | '/' | 'http://other.test' | '*' |
| - | - | - | - | - |
| `src="/child"` | `http://example.test` | O | X | O |
| `srcdoc="…"` | `http://example.test` | O | X | O |
| `sandbox="allow-scripts" src="/child"` | `"null"` | X | X | O |
| `sandbox="allow-scripts allow-same-origin" src="/child"` | `http://example.test` | O | X | O |
| `src="http://other.test/child"` | `http://other.test` | X | O | O |
| `src="http://other.test:8080/child"` | `http://other.test:8080` | X | X | O |

### 확인용 코드(예제 실행기로 돌린 18개, async 함수의 본문)

```text
access: const f=(g)=>{try{return String(g())}catch(e){return e.name}};const mk=(js)=>new Promise((r)=>{const i=document.createElement('iframe');i.sandbox='allow-scripts';i.srcdoc='<script>'+js+'<\/script>';i.onload=()=>r(i);document.body.append(i)});const w=(await mk('')).contentWindow;return [f(()=>w.document),f(()=>w.location.href),f(()=>w.origin),typeof w.postMessage].join(' ')
→ SecurityError SecurityError SecurityError function
clone: const o={n:1};const p=new Promise((r)=>addEventListener('message',r,{once:true}));postMessage(o,'/');o.n=2;const e=await p;return [e.data.n,e.data===o,e.source===window,e.origin].join(' ')
→ 1 false true http://example.test
realmOf: const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const f=document.createElement('iframe');f.srcdoc="<script>addEventListener('message',(e)=>parent.postMessage([e.data instanceof Object,e.data instanceof parent.Object].join(' '),'*'));parent.postMessage('준비됨','*')<\/script>";const ready=next();document.body.append(f);await ready;const got=next();f.contentWindow.postMessage({n:1},'*');return await got
→ true false
later: const l=[];const p=new Promise((r)=>addEventListener('message',(e)=>{l.push(e.data);if(e.data==='둘')r()}));postMessage('하나','/');l.push('다음 줄');postMessage('둘','/');await p;return l.join(' ')
→ 다음 줄 하나 둘
bad: const f=(g)=>{try{return String(g())}catch(e){return e.name}};return [f(()=>postMessage(()=>1,'/')),f(()=>postMessage(document.body,'/')),f(()=>postMessage(()=>1,'https://nope.test'))].join(' ')
→ DataCloneError DataCloneError DataCloneError
twoNull: const mk=(js)=>new Promise((r)=>{const i=document.createElement('iframe');i.sandbox='allow-scripts';i.srcdoc='<script>'+js+'<\/script>';i.onload=()=>r(i);document.body.append(i)});const got=[];const p=new Promise((r)=>addEventListener('message',(e)=>{got.push(e);if(got.length===2)r()}));const a=await mk("parent.postMessage('a','*')");const b=await mk("parent.postMessage('b','*')");await p;const [x,y]=got;return [x.origin,y.origin,x.source===a.contentWindow,y.source===b.contentWindow,x.source===y.source].join(' ')
→ null null true true false
stay: const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const f=document.createElement('iframe');f.srcdoc="<script>addEventListener('message',(e)=>parent.postMessage('받음 '+e.data,'*'));parent.postMessage('준비됨','*')<\/script>";const ready=next();document.body.append(f);const w=f.contentWindow;const before=w.document;await ready;const got=next();w.postMessage('둘','*');return [w===f.contentWindow,w.document===before,await got].join(' ')
→ true false 받음 둘
opaqueSelf: const mk=(js)=>new Promise((r)=>{const i=document.createElement('iframe');i.sandbox='allow-scripts';i.srcdoc='<script>'+js+'<\/script>';i.onload=()=>r(i);document.body.append(i)});const p=new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));mk("const l=[];addEventListener('message',(e)=>{l.push(e.data);if(e.data==='끝')parent.postMessage(l.join(' '),'*')});postMessage('빗금','/');postMessage('생략');postMessage('끝','*')");return await p
→ 빗금 생략 끝
srcdocOrigin: const p=new Promise((r)=>addEventListener('message',(e)=>r(e),{once:true}));const f=document.createElement('iframe');f.srcdoc="<script>parent.postMessage(location.origin+' '+self.origin,'*')<\/script>";document.body.append(f);const e=await p;return e.data+' '+e.origin
→ null http://example.test http://example.test
srcdocCompare: const mk=(js)=>new Promise((r)=>{const i=document.createElement('iframe');i.sandbox='allow-scripts';i.srcdoc='<script>'+js+'<\/script>';i.onload=()=>r(i);document.body.append(i)});const f=document.createElement('iframe');f.srcdoc="<script>addEventListener('message',(e)=>parent.postMessage([e.origin===location.origin,e.origin===self.origin].join(' '),'*'));parent.postMessage('준비됨','*')<\/script>";const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const ready=next();document.body.append(f);await ready;const got=next();await mk("parent.frames[0].postMessage('x','*')");return await got
→ true false
omitCross: const mk=(js)=>new Promise((r)=>{const i=document.createElement('iframe');i.sandbox='allow-scripts';i.srcdoc='<script>'+js+'<\/script>';i.onload=()=>r(i);document.body.append(i)});const next=()=>new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}));const f=await mk("const l=[];addEventListener('message',(e)=>{if(e.data==='끝')parent.postMessage(l.join(' '),'*');else l.push(e.data)})");const w=f.contentWindow;const got=next();w.postMessage('생략');w.postMessage('빈 객체',{});w.postMessage('별표','*');w.postMessage('끝','*');return await got
→ 별표
lateListener: postMessage('먼저 보냄','/');return await new Promise((r)=>addEventListener('message',(e)=>r(e.data),{once:true}))
→ 먼저 보냄
blankNow: const f=document.createElement('iframe');f.srcdoc='<p>넣은 문서</p>';document.body.append(f);return f.contentWindow.document.URL
→ about:blank
opaqueTarget: const t=(o)=>{try{postMessage(1,o);return '오류 없음'}catch(e){return e.name}};return ['localhost:3000','about:blank','example.test:80'].map(t).join(' ')
→ SyntaxError SyntaxError SyntaxError
blankOrigin: const f=document.createElement('iframe');document.body.append(f);const w=f.contentWindow;return [w.location.href,w.location.origin,w.origin,typeof w.location.origin].join(' ')
→ about:blank null http://example.test string
earlyInline: const next=(ok)=>new Promise((r)=>addEventListener('message',function h(e){if(ok(e.data)){removeEventListener('message',h);r(e.data)}}));const f=document.createElement('iframe');f.srcdoc="<script>const l=[];addEventListener('message',(e)=>{if(e.data==='끝')parent.postMessage(l.join(', '),'*');else l.push(e.data)});parent.postMessage('준비됨','*')<\/script>";const ready=next((d)=>d==='준비됨');document.body.append(f);const w=f.contentWindow;w.postMessage('일찍','*');await ready;const got=next(()=>true);w.postMessage('준비 뒤','*');w.postMessage('끝','*');return await got
→ 준비 뒤
slash: const p=new Promise((r)=>addEventListener('message',r,{once:true}));postMessage(1,'/');const e=await p;return [e.origin==='http://example.test',e.origin==='http://example.test/',e.origin===location.origin,e.origin===location.href].join(' ')
→ true false true false
option: const l=[];const p=new Promise((r)=>addEventListener('message',(e)=>{l.push(e.data);if(e.data==='끝')r()}));postMessage('다름',{targetOrigin:'https://example.test'});postMessage('같음',{targetOrigin:'http://example.test'});postMessage('빈 객체',{});postMessage('끝','*');await p;return l.join(', ')
→ 같음, 빈 객체, 끝
```

### 확인용 코드(출처가 여러 개인 6개와 콘솔 경고)

코드는 `/private/tmp/claude-502/s/454145310216/scratchpad/pm/routed.mjs`에 있다. `context.route`로 여러 호스트에 응답한다. 자식은 받은 것을 모아 두었다가 표시 메시지 `끝`이 오면 한꺼번에 돌려주므로, 오지 않은 것을 시간 없이 판정한다.

- `moved`: `http://other.test/moved`가 `http://third.test/child`로 옮겨 간 뒤, 처음 출처(`http://other.test`)로 `비밀`을, 새 출처(`http://third.test`)로 `새 출처`를, `*`로 `별표`를 보냄 → [자식의 e.origin, 자식이 받은 것]
  - `["http://third.test","새 출처, 별표"]`
- `fake`: `http://example.test.evil.test`의 iframe이 보낸 메시지 → [e.origin, startsWith("http://example.test"), === "http://example.test"]
  - `["http://example.test.evil.test",true,false]`
- `embed`: `http://evil.test/`가 `http://example.test/receiver`를 iframe에 넣고 메시지를 보냄 → 받은 쪽의 [e.origin, e.source === parent, e.data]
  - `["http://evil.test",true,"삭제"]`
- `swap`: `http://other.test/leave`가 `처음`을 보내고 `http://evil.test/in`으로 옮겨 가 `바뀜`을 보냄. [보통 iframe, sandbox="allow-scripts" iframe]마다 [e.data e.origin (e.source === iframe.contentWindow)]
  - `[["처음 http://other.test true","바뀜 http://evil.test true"],["처음 null true","바뀜 null true"]]`
- `early`: `http://example.test/`가 `http://other.test/child`를 iframe에 넣자마자 `일찍`을, 준비 신호 뒤에 `준비 뒤`를 `http://other.test`로 보냄 → [넣자마자 읽은 창의 문서 주소와 출처, 자식이 받은 것]
  - `["about:blank http://example.test","준비 뒤"]`
- `accessOther`: `http://other.test/child`의 창에서 [document, location.href, typeof postMessage]
  - `["SecurityError","SecurityError","function"]`
- `warn`: `http://example.test/`에서 `postMessage('x', 'https://example.test')`를 부른 뒤 브라우저가 콘솔에 남긴 것(두 Chromium)
  - `warning: Failed to execute 'postMessage' on 'DOMWindow': The target origin provided ('https://example.test') does not match the recipient window's origin ('http://example.test').`

### 표준 인용 1개

> If the targetOrigin argument is not a single literal U+002A ASTERISK character (*) and targetWindow's associated Document's origin is not same origin with targetOrigin, then return.

### 권하는 리스너의 모양(출력을 주장하지 않는 코드)

```js
// 출처가 불투명하지 않은 iframe용. origin이 "null"인 iframe은 origin으로 가릴 수 없다
addEventListener('message', (e) => {
  if (e.origin !== 'https://shop.test') return;
  if (e.source !== iframe.contentWindow) return;
  if (typeof e.data !== 'string') return;
  // 여기서 e.data를 쓴다
});
```

### 흔한 오해 4개

1. "받는 쪽 출처가 틀리면 오류로 알 수 있다" — 둘째 인수를 주소로 읽을 수 있고 첫째 인수로 준 값을 직렬화할 수 있으면 오류도 이벤트도 없다(예제 1).
2. "'*'로 보내면 모든 창에 간다" — 점 앞의 창 하나에 간다. 그 창의 출처를 따지지 않을 뿐이다(예제 4).
3. "e.origin이 믿는 주소로 시작하면 우리 사이트다" — `https://shop.test.evil.test`도 `https://shop.test`로 시작한다(예제 6).
4. "iframe을 넣고 바로 보내도 열리면 받는다" — 메시지는 보낼 때 창에 있던 문서로 가므로, 뒤에 열린 문서는 받지 못한다(예제 5).

## 변경 이력

- 2026-12-30 (본문 대조, 승인 조건 변화 없음): `sandbox` iframe의 한계를 말하는 문장에 `allow-same-origin`이 없을 때라는 조건을 붙이고, 둘째 인수의 이름 `targetOrigin`을 소개했다. 받은 객체의 realm을 확인용 `realmOf`로 보였다 — 단계 2·4
- 2026-12-30 (리뷰 High 3건과 보안 설명, 승인 조건 변화 없음):
  - "출처가 달라도 오류가 없다"를 주소로 읽을 수 있고 값을 직렬화할 수 있을 때로 한정했다 — 단계 2·4
  - "`===`만 같은 출처를 가려낸다"를 고쳤다. 서로 다른 불투명한 출처는 글자로 적으면 모두 `"null"`이다. "출처가 글자 `"null"`이다"도 "출처가 불투명해서 `e.origin`이 글자 `"null"`이다"로 고쳤다 — 단계 1·2·4
  - `allow-scripts`와 `allow-same-origin`을 함께 줄 때의 표준의 경고(`if.txt:382-385`)와, `*`로만 보낼 수 있는 iframe에는 비밀을 보내지 않는다는 말을 더했다 — 단계 2·4
  - 생략이 `*`와 다르다는 것(`omitCross`), 리스너는 전달될 때 있으면 된다는 것(`lateListener`), 넣은 직후의 빈 문서(`blankNow`)와 다른 출처의 iframe에 바로 보낸 메시지(`early`), `srcdoc`에서 `location.origin`과 비교하면 생기는 일(`srcdocCompare`)을 확인용 코드로 보였다. 확인용 코드는 실행기 15개, 여러 출처 6개와 경고다 — 단계 2·4
  - 예제 5를 100ms 늦춘 것이 결과의 원인처럼 읽히는 문장을 고치고, 늦추지 않은 실행을 테스트에 넣었다 — 단계 1·2·4
  - 제외 목록의 마지막 항목을 `localhost:3000` 같은 주소까지 넓혔다(Chromium이 표준과 다르게 `SyntaxError`를 던진다) — 단계 1·2
  - 확인용 코드의 준비 과정을 말하는 문장과 summary를 테스트에 고정했다 — 단계 4
- 2026-12-30 (전체 검증에서 발견, 승인 조건 변화 없음): 메시지가 전달될 때의 문서 주소는 부하에 따라 `about:blank`나 `about:srcdoc`이었다. 넣자마자 읽은 주소로 바꿨다(`blankNow`). 첫 문단의 `*`는 빌드 검사가 본문과 대조하지 못해 표현을 바꿨다 — 단계 2·4
- 2026-12-30 (외부 점검 6건, 모두 재현해 수용, 승인 조건 변화 없음):
  - 직렬화할 수 없는 것이 첫째 인수로 준 값임을 도입부와 흔한 오해에 분명히 적었다 — 단계 2·4
  - `localhost:3000`처럼 스킴을 빼고 적은 주소를 확인용 `opaqueTarget`으로 보였다. 표준의 단계대로면 버려지고 Chromium은 `SyntaxError`다 — 단계 2·4
  - 일찍 보낸 메시지를 새 문서가 받지 못하는 까닭을 표준의 태스크와 문서의 관계로 더했다(확인용 `earlyInline`). Chromium에서 부하를 줬을 때 문서가 막 바뀐 뒤에 도착한 경우가 192번 가운데 3번 있었지만, 새 문서의 리스너가 받은 적은 384번 가운데 없었다. 이 차이는 `simplifications`에 밝혔다 — 단계 1·2·4
  - `sandbox` iframe이 옮겨 가면 출처는 다른 불투명한 출처로 바뀌고 `e.origin`의 글자만 같다고 바로잡았다 — 단계 2·4
  - 받는 쪽 "주소"를 "출처"로, `"null"`을 말하는 "글자"를 "문자열"로 통일했다. 제목은 승인된 그대로 두고 도입부에서 출처를 주소 꼴로 적는다고 밝혔다 — 단계 1·2·4
  - `location.origin`과 비교하지 말라는 말을 `about:blank` 문서까지 넓히고 `self.origin`을 쓰라고 적었다(확인용 `blankOrigin`). "부른 쪽"이 표준의 incumbent settings object임을 `simplifications`에 적었다. 확인용 코드는 실행기 18개다 — 단계 1·2·4
- 2026-12-30 (재검토 3건, 승인 조건 변화 없음):
  - 예제 5의 원인을 "일찍 보낸 메시지는 그때 창에 있던 빈 문서로 가고, 나중에 열린 문서는 받지 못한다"로 통일했다. 절을 원인 순서로 다시 짜고, 절 제목("받는 문서가 준비되기 전에 보낸 메시지는 놓친다")과 예제 5의 제목("iframe을 넣자마자 보내기"), 결과 표, 퀴즈 해설, 흔한 오해를 맞췄다 — 단계 1·2·4
  - `srcdocCompare`를 `location.origin` 비교의 근거로 읽히는 자리로 옮겼다 — 단계 2·4
  - Chromium에서 문서가 바뀐 뒤의 이벤트를 무엇으로 봤는지(부모가 iframe의 창에 직접 단 리스너) `simplifications`에 적었다 — 단계 1

## 구현 진행

- baseline (2026-12-30, `910423e`): lint·format·typecheck 오류 0(새로 실행) / 단위 테스트 10,886개·test:build 1,030개·e2e 34개는 같은 코드인 직전 작업에서 통과(그 뒤 바뀐 코드는 검토일과 문서뿐)
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외)
- [x] 1. 예제·메타·표 데이터 — 예제와 표 데이터는 실행한 원본에서 그대로 생성, 예제 실행 통과
- [x] 2. 본문 — 메인이 전체를 읽고 표준·실행 결과와 대조해 수정(변경 이력)
- [x] 3. 세 페이지 연결 — 계획 문구 그대로, 세 페이지의 `reviewedAt` 변경 없음
- [x] 4. 개념 테스트 — 26개(약 5초). 모델 23개·둘째 인수 표 17행·iframe 표 6행·확인용 코드(실행기 18개, 여러 출처 6개, 경고)를 Chromium 실행과 묶음. 다른 브라우저 테스트와 함께 여덟 번 되풀이해 모두 통과. 24곳을 틀리게 바꾸면 실패함을 확인하고 되돌림
- [x] 5. 순위·등록 — order 정렬로 다시 계산해 순위 111곳·링크 218개·검색 순위 29개 대조, 불일치 0
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,931개(3368+5111+2452), test:build 1,037개, e2e navigation 16 + 관련 30 통과. 데스크톱과 375px 다크에서 퀴즈 6개의 정답·오답 판정, 표 스크롤, 제목, 이전/다음 링크, 세 페이지의 새 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성·보안 조언 Opus, 엣지 케이스·테스트 Sonnet → 메인이 두 Chromium과 WebKit에서 재현): High 3, 빠진 보안 설명 1 (수정, 단계 1·2·4) · Medium 4, Low 5, 테스트 구멍 5 (수정) · Low 2 (보고) → 메인이 고친 문단 재리뷰 통과
  - Low: `simplifications`의 일부와 링크 안내 문장을 개념 테스트가 고정하지 않음
  - Low: 예제 6은 문자열 비교만 하고 메시지를 보내지 않음(예제 설명에 밝히고, 실제 메시지는 확인용 `fake`로 보임)
- 예제 5를 뺀 예제·모델, 둘째 인수 표, 확인용 코드 18개가 Chromium 156, Chrome 159, 시스템 WebKit에서 같음. 예제 5, iframe 표, 여러 출처 확인용 코드, 콘솔 경고는 두 Chromium에서만 확인
- 외부 점검 6건과 재검토 3건 반영 뒤 위 검증을 모두 다시 실행해 통과
- 미검증: Firefox, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행)
- 승인 시점 상태: ` M` 14개(`web-worker` 3개, `event-loop` 2개, `realm` 1개, `ConceptPager.test.tsx`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +188 −126, 신규 `app/concepts/window-post-message/` 12개 파일 1,956줄. `.gitignore`는 사용자 변경이라 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, Web Worker·이벤트 루프·realm 페이지 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - "출처가 달라도 오류가 없다"를 둘째 인수를 주소로 읽을 수 있고 첫째 인수로 준 값을 직렬화할 수 있을 때로 한정했다.
  - 예제 5의 원인을 "리스너가 늦어서"에서 "보낼 때 창에 있던 빈 문서로 가서"로 바꾸고, 절 제목과 예제 5의 제목도 맞췄다.
  - 범위에서 뺀 `localhost:3000` 같은 주소는 표준과 Chromium의 차이만 짧게 적었다.
  - 보안 설명에 `allow-scripts`와 `allow-same-origin`을 함께 줄 때의 경고와, `srcdoc`·`about:blank` 문서에서는 `self.origin`과 비교한다는 말을 더했다.
  - 확인용 코드는 실행기 18개, 여러 출처 6개와 콘솔 경고가 되었다.
  - reviewedAt 2026-12-30 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 3건(직렬화 조건, `===`와 `"null"`, 불투명한 출처의 표현)과 보안 설명·테스트 지적, 사용자가 전달한 외부 점검 6건과 재검토 3건을 모두 확인하고 수정. 남긴 지적: Low 2건(`simplifications`의 일부와 링크 안내 문장을 테스트가 고정하지 않음, 예제 6은 문자열 비교만 함).

### 후속 작업
- [ ] 로드맵 16의 5번 IndexedDB 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 5를 `srcdoc` iframe과 스크립트 파일로 만들고 시간 대신 준비 신호로 순서를 정함 — 예제 실행기는 다른 HTML 문서를 줄 수 없고, 정해진 시간을 기다리면 부하에 흔들린다.
- [Claude 판단] 메시지가 전달될 때의 문서 주소를 보이던 확인용 코드를 넣자마자 읽은 주소로 바꿈 — 전달될 때의 주소는 부하에 따라 `about:blank`나 `about:srcdoc`이었다.
- [무검토 승인] 출처를 비교하는 때(태스크)를 실행 결과가 아니라 표준의 단계를 근거로 적음 — 부른 자리에서 비교한다고 해도 예제의 출력이 같아 실행으로 가릴 수 없다.
- [무검토 승인] 보안 조언의 범위를 `origin`의 `===` 비교, `source`와 데이터 모양 확인, 비밀에 `'*'`를 쓰지 않는 데까지로 정함 — `sandbox` iframe은 이 확인으로도 안의 문서가 처음 그 문서인지 알 수 없다고 밝혔다.
- [무검토 승인] 예제의 출처가 다른 창은 `sandbox` iframe으로, 주소가 실제로 다른 경우는 확인용 코드와 표로 보임 — 예제 실행기가 문서 하나만 준다.
- 예제 5의 원인, 문서에 묶인 태스크, `self.origin`과의 비교, `localhost:3000`, 출처와 주소의 용어 구분 — 사용자가 전달한 점검과 재검토로 반영.

#### 배경지식
- 출처는 스킴, 호스트, 포트의 묶음이다. 불투명한 출처는 이 셋으로 이루어지지 않고, 문자열로 적으면 모두 `"null"`이다. 문자열이 같아도 같은 출처라는 뜻은 아니다.
- `postMessage`를 부른 자리에서는 둘째 인수를 읽고 값을 직렬화하고 태스크를 넣는다. 출처 비교와 `message` 이벤트는 태스크에서 한다.
- 표준에서 이 태스크는 보낼 때 창에 있던 문서에 묶인다. 그 문서가 다른 문서로 바뀌면 실행되지 않는다.
- `contentWindow`와 `e.source`는 창을 가리킨다. 안의 문서가 바뀌어도 같은 값이다.

#### 확인 질문
1. 받는 쪽 출처가 틀리면 오류가 없는데, `postMessage(() => 1, 'https://nope.test')`는 왜 오류인가?
   <details><summary>답</summary>출처 비교보다 직렬화가 먼저이고, 직렬화는 부른 자리에서 하기 때문이다. 함수는 직렬화할 수 없어 `DataCloneError`가 난다(content.mdx의 "받는 쪽 출처는 메시지를 전달할 때 비교한다" 절, 확인용 코드 bad).</details>
2. 메시지를 출처 비교 때문에 버린다는 것은 예제로 보이면서, 비교하는 때가 태스크라는 것은 왜 표준을 근거로 적었는가?
   <details><summary>답</summary>부른 자리에서 비교해 조용히 버린다고 해도 예제의 출력이 같기 때문이다. 실행 결과로 가릴 수 없어 표준의 단계를 근거로 밝혔다(계획 0절, content.mdx의 같은 절).</details>
3. iframe을 넣자마자 메시지를 보내고, iframe의 문서가 열리자마자 리스너를 달면 받을 수 있는가?
   <details><summary>답</summary>받지 못한다. 메시지는 보낼 때 창에 있던 빈 문서로 가고, 태스크는 그 문서에 묶인다. 새 문서가 준비됐다고 알린 뒤에 보내야 한다(content.mdx의 "받는 문서가 준비되기 전에 보낸 메시지는 놓친다" 절, 예제 5, 확인용 코드 earlyInline).</details>
4. `e.source === iframe.contentWindow`가 `true`이면 처음 넣은 문서가 보낸 메시지라고 할 수 있는가?
   <details><summary>답</summary>아니다. 창은 같아도 안의 문서는 다른 출처의 문서로 바뀔 수 있다. 보통 iframe은 `e.origin`으로 가릴 수 있지만, `allow-same-origin`이 없는 `sandbox` iframe은 옮겨 가도 `e.origin`이 `"null"`이라 가릴 수 없다(content.mdx의 origin과 source 절, 확인용 코드 swapPlain과 swapSandbox).</details>
5. `srcdoc` 문서에서 `e.origin === location.origin`으로 확인하면 왜 위험한가?
   <details><summary>답</summary>`srcdoc` 문서의 `location.origin`은 문자열 `"null"`이라, 출처가 불투명한 문서가 보낸 메시지가 통과한다. 자기와 같은 출처인지 보려면 `self.origin`과 비교한다(content.mdx의 iframe 표 아래 문단, 확인용 코드 srcdocCompare).</details>
