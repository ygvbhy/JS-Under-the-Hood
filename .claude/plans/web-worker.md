# Web Worker(web-worker) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-24
- 기준: `main` @ `c9a843d`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "Web Worker: 워커가 받은 객체를 바꿨는데 왜 원래 객체는 그대로일까"가 학습 순서 109번째(전체 132개)로 추가됩니다. 앞은 "이벤트 루프와 태스크 큐", 뒤는 "JSON"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 워커에 객체를 보내면 워커는 새로 만든 객체를 받습니다. 워커가 안쪽 배열까지 바꿔도 원래 객체는 그대로이고, 돌려받은 것도 원래 객체가 아닙니다.
  - 내용은 보내는 순간에 정해집니다. 보낸 뒤에 원래 객체를 바꿔도 워커가 받는 값은 바뀌지 않습니다.
  - 워커에는 window와 document가 없고, 페이지에서 만든 전역 변수도 보이지 않습니다. 타이머와 fetch는 있습니다.
  - 워커가 0.3초 동안 반복문을 돌아도 페이지의 타이머는 실행됩니다. 같은 반복문을 페이지에서 돌리면 멈춥니다.
  - 워커가 반복문을 도는 동안 보낸 "중지" 메시지는 반복문이 끝난 뒤에야 처리됩니다. 기다리지 않고 워커를 끝내려면 terminate를 부릅니다. 다만 Chromium에서는 돌던 코드가 잠시 더 실행된 뒤에 끝났습니다.
  - 큰 데이터 묶음(ArrayBuffer)은 복사하는 대신 옮길 수 있습니다. 옮기면 보낸 쪽의 크기는 0이 됩니다.
  - 워커가 스스로 처리하지 않은 예외는 메시지를 보낸 코드의 try/catch로 잡히지 않고, 페이지의 워커 객체에 error 이벤트로 옵니다. 그 뒤에도 워커는 메시지를 받습니다.
- 예제 7개(예측 퀴즈 7개), 결과 표, "페이지와 워커에 있는 것" 표(16행), 흔한 오해 4개를 둡니다.
- 예제마다 페이지 파일과 워커 파일을 함께 보입니다.
- "이벤트 루프", "structuredClone", "try/catch/finally", "TypedArray" 페이지가 미뤄 둔 설명을 새 페이지로 가리킵니다. 네 페이지의 검토일은 그대로 둡니다.
- 109번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 위 네 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/web-worker`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵에 없던 내용을 넣습니다. 보내는 순간에 내용이 정해지는 것, 도는 중에 보낸 메시지가 기다리는 것과 terminate, 데이터를 옮기는 것입니다. 워커를 쓰면 바로 만나는 문제입니다.
- 어떤 값이 복사되고 어떤 값이 오류인지는 짧게만 적고, 자세한 표가 있는 structuredClone 페이지로 보냅니다.
- 뺀 것
  - 여러 탭이 함께 쓰는 공유 워커, 서비스 워커, 모듈 워커, 워커 안에서 만든 워커.
  - 메모리를 정말로 함께 쓰는 방법(SharedArrayBuffer).
  - 다른 종류의 메시지 통로(MessageChannel, BroadcastChannel).
  - 워커를 몇 개 만들지, 만드는 데 드는 비용, 번들러 설정.
- 표준과 다른 Chromium 결과 두 가지를 본문에서 밝힙니다. 다른 사이트의 파일로 워커를 만들 때와, 워커 파일에 문법 오류가 있을 때입니다. terminate 뒤에 코드가 더 실행되는 것은 표준이 시점을 정하지 않아 Chromium에서 본 결과라고 적습니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 예제와 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "워커에서 난 오류는 모두 페이지로 온다"고 쓰면 틀립니다. 워커 안에서 이미 처리했거나 프로미스가 거부된 것이면 오지 않습니다.
- "먼저 보낸 메시지도 늘 받는다"고 쓰면 틀립니다. 워커가 나중에야 받을 준비를 하면 사라집니다.
- 예제 두 개는 짧은 시간(0.2~0.3초) 동안 도는 반복문을 씁니다. 컴퓨터가 매우 바쁘면 검사가 실패할 수 있어 기다리는 시간을 넉넉히 둡니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 7개(페이지와 워커 파일), 메타데이터, 표 두 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 네 페이지 연결 — 미뤄 둔 문장을 새 페이지를 가리키는 문장으로 바꿉니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 36개(새 파일 19개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 15의 4번(`.claude/plans/concept-roadmap-extras-15.md` 개념 목록 4행)을 새 개념 페이지로 쓴다: 전역이 따로인 것, 메시지가 복사되는 것, 워커의 반복문이 창의 이벤트 루프를 막지 않는 것, 오류가 전해지는 것.
- `event-loop`·`structured-clone`·`error-handling`·`typed-array`가 미룬 서술을 연결한다.
- 유지할 동작: 공통 코드(예제 실행기 포함), 네 페이지의 예제·시뮬레이터·`reviewedAt`, 다른 개념의 본문.
- 전용 워커(dedicated worker, `new Worker(url)`의 클래식 워커)만 다룬다.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 9개): 공유 워커와 서비스 워커, 모듈 워커와 `importScripts`, 워커 안에서 만든 워커, `SharedArrayBuffer`와 `Atomics`, `ArrayBuffer`가 아닌 옮길 수 있는 객체(`OffscreenCanvas` 등), `MessageChannel`과 `BroadcastChannel`, `messageerror` 이벤트, 워커의 수와 만드는 비용, `blob:`·`data:` 주소와 번들러로 워커를 만드는 방법.

## 2. 사실과 추정
### 사실
표준 사본(2026-12-24 받음, WHATWG HTML 2026-12-21판): `S=/private/tmp/claude-502/s/454145310216/scratchpad/ww/spec/`(`workers`, `web-messaging`, `structured-data`, `webappapis`의 `.html`·`.txt`).
- 만들기(`workers.txt:1555`부터): `new Worker(url)`은 URL만 해석하고 바로 돌아온다. 파일을 받고 실행하는 것은 "Run this step in parallel: Run a worker …"다. 워커의 메시지 큐는 스크립트를 실행한 뒤 켜진다(`workers.txt:1376`부터). 그래서 파일이 처음 실행되며 바로 등록한 리스너는 그 전에 보낸 메시지도 받지만(확인용 `early`), 타이머나 `await` 뒤에 등록하면 놓친다(확인용 `late`).
- 전역(`workers.txt` 10.2.4): 워커마다 새 realm을 만들고 전역 객체는 `DedicatedWorkerGlobalScope`다. `Window`에만 노출된 것(`document`, `localStorage`, `HTMLElement` 등)은 없다. 워커의 `self`는 그 전역 객체다(확인용 `self`). 표의 16행은 확인용 `names`.
- 메시지(`web-messaging.txt:504`부터): `postMessage`는 부른 자리에서 `StructuredSerializeWithTransfer`를 실행하고("Rethrow any exceptions."), 받는 쪽 태스크가 자기 realm에서 역직렬화한 값을 `e.data`로 준다. 그래서 내용은 보내는 순간에 정해지고(예제 2) 오류는 보내는 쪽에서 던져진다(확인용 `clone`: 함수와 DOM 노드는 `DataCloneError`, 그 뒤의 메시지는 정상). `Map`·`Date`는 받는 쪽의 `Map`·`Date`다(확인용 `types`). 클래스 인스턴스는 프로토타입에 있는 메서드를 잃고, 화살표 함수 필드처럼 객체가 직접 가진 함수가 있으면 `DataCloneError`다(확인용 `proto`). 한 통로의 메시지는 보낸 순서대로 온다(확인용 `order`).
- 옮기기(`structured-data.txt` 2.7.8): 둘째 인수(배열)나 `{ transfer: [...] }`에 넣은 `ArrayBuffer`는 데이터가 받는 쪽의 새 버퍼로 넘어가고 원래 버퍼는 떼어진다(DetachArrayBuffer). 원래 버퍼의 `byteLength`는 0이고, 그 버퍼로 `Uint8Array`를 만들면 `TypeError`, 다시 옮기려 하면 `DataCloneError`다(확인용 `detached`). 목록에 넣는 것은 뷰가 아니라 버퍼다. 뷰를 넣으면 `DataCloneError`이고, `u.buffer`를 옮기면 `u.length`도 0이다(확인용 `view`).
- 이벤트 루프(`webappapis.txt:3003`부터): "Each agent has an associated event loop, which is unique to that agent." 워커는 자기 이벤트 루프로 메시지를 태스크로 처리한다. 그래서 워커의 반복문은 페이지의 타이머를 막지 않지만(예제 4), 워커 자신의 다음 메시지는 막는다(예제 5). 작업을 타이머로 쪼개면 사이에 중지 메시지를 처리한다(확인용 `slice`). 이벤트 루프가 따로인 것만으로는 막지 않는다는 결론이 나오지 않는다. 표준은 이벤트 루프가 꼭 구현의 스레드와 일치하지는 않는다고 적기 때문이다. 근거는 바로 다음 문장이다(`webappapis.txt:3016`): `[[CanBlock]]`이 true인 워커 agent에는 JavaScript 명세가 진행을 보장하도록 요구하고, 이는 "effectively amount to requiring dedicated per-agent threads in those cases." 전용 워커의 agent는 canBlock을 true로 만든다(`webappapis.txt:213`).
- `terminate()`(`workers.txt:1397`부터): "Abort the script currently running in the worker." 큐에 있는 태스크를 버리고 도는 스크립트를 중단하라고 정하지만, 워커의 메인 루프와 나란히(in parallel) 하는 단계라 시점은 정하지 않는다. 두 Chromium 버전에서는 부른 뒤에도 돌던 코드가 이어 실행됐다. 400ms 반복문은 끝까지 돌고 뒤의 코드까지 실행됐고(확인용 `rest`), 무한 반복문은 약 2초 뒤에 끝났다(확인용 `endless`, 실측 1,954ms). 부른 뒤에는 그 워커의 메시지가 페이지에 오지 않는다(확인용 `rest`·`dead`). 쉬고 있던 워커의 타이머는 더 실행되지 않았다.
- 예외(`webappapis.txt:1631`부터): 워커의 잡히지 않은 예외는 먼저 워커 전역의 `error` 이벤트가 되고, 거기서 취소되지 않으면 페이지의 `Worker` 객체에 `ErrorEvent`인 `error`가 온다. `errorInfo[error]`는 null로 바뀌므로 `e.error`는 `null`이고 `message`·`filename`·`lineno`는 있다. 거기서도 취소되지 않으면 페이지의 전역 `error`로 보고된다(확인용 `selfError`·`bubble`). 워커는 끝나지 않는다(예제 7, 확인용 `topThrow`).
- 처리되지 않은 프로미스 거부는 이 경로를 타지 않는다. 워커의 `unhandledrejection`이 되고 `Worker` 객체에는 오지 않는다(확인용 `rejection`).
- 파일을 받지 못하면(404 등) `Worker` 객체에 `ErrorEvent`가 아닌 `Event`인 `error`가 와서 `message`가 `undefined`다(확인용 `missing`). `new Worker` 자체는 던지지 않는다.
- 표준과 다른 Chromium 결과 두 가지: (1) 다른 출처의 URL이면 표준은 same-origin 모드의 요청이 실패해 `error` 이벤트가 되지만(`webappapis.txt:949`) 두 Chromium 버전은 `new Worker`에서 `SecurityError`를 던진다(확인용 `cross`). `file:`로 연 페이지에서 옆의 파일로 만들어도 던진다. (2) 문법 오류인 파일은 표준에서 그냥 `Event`인데(`workers.txt`의 onComplete) 두 버전은 `ErrorEvent`를 준다(확인용 `syntax`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 저장소의 실제 예제 실행기로 `resources`에 워커 파일을 등록해 돌렸고 두 버전의 예제·모델·확인용 결과가 같다. 페이지와 워커 파일에 `'use strict'`를 붙여도 같다. 오답 모델 24개는 실제와도 서로와도 겹치지 않는다.
- 예제 실행기: 워커 파일 요청도 `context.route`가 받아 `resources`로 응답한다. 워커 안의 `console.log`는 모으지 않으므로 메시지로 받아 페이지에서 출력한다. 워커의 예외는 `Worker`의 `error` 이벤트를 `preventDefault()`로 취소하면 `pageerror`가 나지 않는다.
- 부하: 예제 7개를 16개씩 동시에 돌리면 `settleMs` 300에서 `busy`·`stop`이 16번 중 1번씩 실패했고 600과 1000에서는 실패가 없었다. 일곱 예제 모두 800으로 둔다.
- 기존 페이지: `event-loop/meta.ts:88`("워커와 여러 창이 이벤트 루프를 공유하는 경우는 다루지 않습니다."), `structured-clone/meta.ts:124`("transfer 옵션과 transferable 객체, postMessage나 IndexedDB처럼 …"), `error-handling/content.mdx:85`·`meta.ts:144`("워커의 에러"). `typed-array/content.mdx:55·163`·`meta.ts:85`("detached 버퍼는 다루지 않습니다"). 앞의 세 페이지에는 이 문장을 고정하는 테스트가 없다. `realm/meta.ts:109`(worker 같은 다른 realm), `timers`(워커의 타이머), `es-modules`(워커 모듈)는 새 페이지가 그 하위 주제를 다루지 않으므로 그대로 둔다.
- 연결할 페이지(본문에서 모두 링크): `event-loop`(410), `timers`(400), `global-object`(205), `realm`(379), `typed-array`, `structured-clone`(425), `error-handling`(470), `uncaught-exceptions`(472).
- 순위: 108번째 `event-loop`(410), 109번째가 될 새 페이지(411), 110번째가 될 `json`(420). 직전 개념 커밋 `c9a843d`가 등록 변경의 본보기다. 새 제목에 "객체"가 있어 홈의 "객체" 검색 결과 고정값도 28에서 29로 바뀐다(`navigation.spec.ts`).
- MDN ko `Web/API/Worker`, `Web/API/Worker/terminate`는 200, `Using_web_workers`·`Worker/postMessage`·`Transferable_objects`의 ko는 404이고 en-US는 200.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/web-worker/`의 `examples/*.html` 7개와 `examples/*-worker.js` 7개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. `app/concepts/get-computed-style/`(직전 브라우저 개념)가 틀이고, `resources`를 쓰는 본보기는 `app/concepts/es-modules/meta.ts`다.
- 변경:
  - 예제는 부록 원문 그대로, runtime `browser`, expectedOutput은 부록 출력, `resources: [{ path: '/<id>-worker.js', file: '<id>-worker.js' }]`, `settleMs: 800`.
  - `meta.ts`: slug `web-worker`, title `Web Worker: 워커가 받은 객체를 바꿨는데 왜 원래 객체는 그대로일까`, category `browser`, order 411, reviewedAt `null`.
    - summary: `postMessage는 값을 보내는 순간에 직렬화해 워커가 새 객체를 받습니다. 워커는 전역이 따로이고 페이지와 나란히 실행되어 긴 반복문이 페이지를 막지 않지만, 도는 동안 온 메시지는 기다립니다. 워커에서 잡히지 않은 예외는 Worker 객체의 error 이벤트가 됩니다.`
    - tags: `Web Worker`, `Worker`, `postMessage`, `terminate`, `transfer`, `ArrayBuffer`, `이벤트 루프`, `워커`.
    - goals 5개(백틱 금지, "~할 수 있다"): 워커가 받은 객체와 원래 객체의 관계 설명 / 보낸 뒤의 변경이 전해지는지 예측 / 페이지와 워커에서 쓸 수 있는 것 구분 / 긴 작업 중에 처리되는 것과 기다리는 것 구분 / 워커의 예외를 페이지에서 받는 방법 고르기.
    - prerequisites: `event-loop`, `global-object`. related 8개(본문에서 모두 링크): 2절의 "연결할 페이지".
    - simplifications: Chromium 실측(156, 159)과 근거 표준(2026-12-24 사본), 다른 브라우저 미확인 / 제외 목록 9개 / 표준과 다른 Chromium 결과 두 가지 / `terminate()` 뒤에 돌던 코드가 더 실행되는 것은 Chromium에서 관찰한 결과이고 표준은 시점을 정하지 않는다 / 워커 안의 console.log는 예제 실행기가 모으지 않아 메시지로 받아 출력한다 / 반복문 예제는 흐른 시간의 정확한 값이 아니라 타이머가 한 번이라도 실행됐는지만 본다 / 뒤 순서 개념 안내(structuredClone, try/catch/finally, 처리되지 않은 프로미스 거부는 잡히지 않은 예외) / Worker·postMessage·console은 호스트 API이고 예제는 `http://example.test`에서 실행한다.
    - references: HTML `workers.html#dom-worker`, `#run-a-worker`, `#terminate-a-worker`, `web-messaging.html#message-port-post-message-steps`, `structured-data.html#structuredserializewithtransfer`, `webappapis.html#event-loops`, `webappapis.html#report-an-exception`, MDN ko `Web/API/Worker`, MDN en-US `Web/API/Web_Workers_API/Using_web_workers`, `Web/API/Web_Workers_API/Transferable_objects`(앵커 존재와 200 확인).
  - `tables.ts`: `resultRows`(7행), `globalRows`(16행, 부록). `globalRows`는 `{ name, page, worker }`이고 값은 `typeof` 결과다.
- 이유: 워커 파일을 따로 두면 실제로 쓰는 모양과 같고, 지금 실행기로 돌릴 수 있어 공통 코드를 바꾸지 않는다. Blob 주소로 한 파일에 넣는 방법은 코드가 문자열이 되어 읽기 어려워 버렸다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t web-worker` 7개 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/web-worker/content.mdx`
- 변경:
  - 도입: 예제 1. 워커가 받은 객체의 배열에 하나를 더해 돌려줬는데 원래 배열은 그대로다. 한 문장 답(`postMessage`는 값을 직렬화하고 워커는 그 기록으로 새 객체를 만든다). 직렬화를 처음 쓰는 자리에서 풀이한다: 값의 내용을 다른 곳에서 다시 만들 수 있는 기록으로 바꾸는 것. 워커가 무엇인지 한 문장(페이지와 따로 실행되는 스크립트).
  - `## 동작 원리`
    1. `### 워커는 파일 하나를 따로 실행한다` — `new Worker(url)`은 바로 돌아오고 파일은 그동안 받는다. 파일이 처음 실행되면서 바로 등록한 리스너는 그 전에 보낸 메시지도 받는다(확인용 `early`). 타이머나 `await` 뒤에 등록하면 놓칠 수 있다(확인용 `late`). 페이지와 다른 출처의 `http(s)` 주소로는 만들 수 없다. 표준대로면 `error` 이벤트인데 Chromium은 `new Worker`에서 `SecurityError`를 던진다고 밝힌다(확인용 `cross`). `file:`로 연 페이지에서도 Chromium에서는 옆의 파일로 만들 수 없으므로 서버로 열어야 한다고 한 문장으로 알린다. 파일을 받지 못하면 `error` 이벤트가 온다(확인용 `missing`). 문법 오류의 표준·Chromium 차이 한 문장(확인용 `syntax`).
    2. `### 전역이 따로다` — 예제 3. 워커마다 새 realm(전역 객체와 내장 객체를 묶은 실행 환경 한 벌)이고 전역 객체는 `DedicatedWorkerGlobalScope`다(확인용 `self`). `var`로 만든 전역 변수는 자기 전역 객체에만 생긴다. `global-object`·`realm` 링크. 전역 표(16행). 워커는 DOM 요소를 직접 바꿀 수 없으므로 결과를 메시지로 보내고 페이지가 바꾼다("화면을 못 바꾼다"고 쓰지 않는다. `OffscreenCanvas`가 반례다).
    3. `### 메시지는 보내는 순간에 직렬화된다` — 예제 1·2. 표준 인용 1개("Let serializeWithTransferResult be StructuredSerializeWithTransfer(message, transfer). Rethrow any exceptions."). 돌려줄 때도 같은 단계라 돌려받은 것도 새 객체다. 순서대로 온다(확인용 `order`). 함수·DOM 노드는 보내는 자리에서 `DataCloneError`(확인용 `clone`), `Map`·`Date`는 그대로 쓸 수 있고(확인용 `types`) 클래스의 프로토타입에 있는 메서드는 사라지며, 객체가 직접 가진 함수(화살표 함수 필드 등)는 `DataCloneError`다(확인용 `proto`). 자세한 값별 규칙은 `structured-clone` 링크.
    4. `### ArrayBuffer는 복사하지 않고 옮길 수 있다` — 예제 6. 둘째 인수의 목록에 넣은 버퍼만 옮긴다. 옮긴 뒤 원래 버퍼는 크기가 0이고 다시 쓸 수 없다(확인용 `detached`). 목록에는 뷰(버퍼의 바이트를 읽고 쓰는 `Uint8Array` 같은 객체)가 아니라 그 `buffer`를 넣는다(확인용 `view`). `typed-array` 링크.
    5. `### 이벤트 루프도 따로다` — 예제 4·5. 표준 인용 1개("Each agent has an associated event loop, which is unique to that agent."). agent를 풀이한다(코드를 하나씩 차례로 실행하는 단위). 루프가 따로인 것만으로 막지 않는다고 하지 않고, 표준 인용을 하나 더 둔다("effectively amount to requiring dedicated per-agent threads in those cases."). 전용 워커에는 사실상 자기 스레드가 요구된다는 뜻으로 풀고, 그래서 나란히 실행된다고 쓴다. 워커의 반복문은 페이지를 막지 않지만 워커 자신의 다음 메시지는 막는다. 중간에 멈추려면 작업을 타이머로 쪼개거나(확인용 `slice`) `terminate()`를 부른다. `terminate()`를 부르면 그 워커의 메시지는 더 오지 않는다(확인용 `dead`). 표준은 도는 스크립트를 중단하라고 정하지만 시점은 정하지 않고, Chromium에서는 돌던 코드가 잠시 더 실행됐다(확인용 `rest`·`endless`). 그래서 저장이나 요청 같은 일이 부른 순간 멈춘다고 기대하지 않는다. `event-loop`·`timers` 링크.
    6. `### 잡히지 않은 예외는 Worker 객체의 error 이벤트가 된다` — 예제 7. `postMessage`는 워커의 처리를 기다리지 않고 돌아오고 예외는 페이지에 나중의 태스크로 오므로 `try...catch`로 잡을 수 없다. 전해지는 순서: 워커 전역의 `error` → 취소되지 않으면 `Worker` 객체의 `error` → 취소되지 않으면 페이지 전역의 `error`(확인용 `selfError`·`bubble`). `e.message`는 있지만 `e.error`는 `null`이다. 예외가 나도 워커는 끝나지 않는다(확인용 `topThrow`). 프로미스 거부는 이 길로 오지 않는다(확인용 `rejection`). `error-handling`·`uncaught-exceptions` 링크.
    7. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 9개.
  - `## 예제`: 7개 각각 페이지 코드 블록 + 워커 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "복사한다"를 원인으로 쓰지 않고 "직렬화한 기록에서 새 객체를 만든다"로 설명한다(프로젝트 정확성 원칙). "워커의 오류는 페이지로 온다"고 뭉뚱그리지 않고 "잡히지 않은 예외"이면서 "워커 안에서 취소하지 않은" 것으로 한정한다. "이벤트 루프가 따로라서 막지 않는다"고 쓰지 않는다(위 인용이 근거다). `terminate()`를 "그 자리에서", "즉시" 끝낸다고 쓰지 않는다. "아무것도 공유하지 않는다"고 쓰지 않는다(`SharedArrayBuffer`가 반례). 옮기는 것이 빠르다는 성능 주장을 하지 않는다. `error` 이벤트와 `message` 이벤트의 순서를 주장하지 않는다(태스크 소스가 다르다). 반복문이 도는 시간의 정확한 값을 주장하지 않는다. MDX의 `{`·`<`는 백틱 안에만. 표준 절 번호는 쓰지 않는다. "테스트"라는 말을 독자용 본문에 쓰지 않는다.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 7개·퀴즈 7개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. 네 페이지 연결
- 대상: `event-loop/meta.ts`, `structured-clone/meta.ts`, `error-handling/{content.mdx,meta.ts}`, `typed-array/{content.mdx,meta.ts}`
- 변경:
  - `event-loop` simplifications: "워커의 이벤트 루프는 Web Worker 개념에서 다룹니다. 여러 창이 이벤트 루프를 공유하는 경우는 다루지 않습니다."
  - `structured-clone` simplifications: "워커의 postMessage와 ArrayBuffer를 옮기는 transfer는 Web Worker 개념에서 다룹니다. structuredClone의 transfer 옵션, ArrayBuffer가 아닌 transferable 객체, IndexedDB처럼 같은 알고리즘을 쓰는 다른 API, ArrayBuffer·typed array·SharedArrayBuffer의 복제는 다루지 않습니다."
  - `error-handling` 본문: "다른 출처 스크립트의 `Script error.`, 워커의 에러, Node.js의 `process` 이벤트는 다루지 않습니다."를 "워커에서 잡히지 않은 예외는 [Web Worker](/concepts/web-worker)에서 다룹니다. 다른 출처 스크립트의 `Script error.`, Node.js의 `process` 이벤트는 다루지 않습니다."로. meta도 같은 뜻으로(링크 없이 "Web Worker 개념에서 다룹니다").
  - `typed-array` 본문 55행: "(버퍼가 detach되는 경우는 다루지 않습니다)"를 "(버퍼를 옮겨 detach되는 경우는 [Web Worker](/concepts/web-worker)에서 다룹니다)"로. 163행의 목록에서 "detached 버퍼, "를 뺀다. meta 85행: "버퍼를 postMessage로 옮겨 detach되는 경우는 Web Worker 개념에서 다룹니다. SharedArrayBuffer, Atomics, DataView는 다루지 않습니다."
  - 네 페이지의 `related`에 `web-worker`를 더한다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`, 예제, 시뮬레이터, 다른 문장은 바꾸지 않는다. `error-handling` 본문은 끼운 문장 앞뒤의 지시어가 어긋나지 않는지 본다.
- 완료 조건: `npx vitest run app/concepts/event-loop app/concepts/structured-clone app/concepts/error-handling app/concepts/typed-array tests/content-integrity.test.ts` 통과. `typed-array`의 테스트가 목록을 고정하고 있으면 함께 고친다.

### 4. 개념 테스트
- 대상: `app/concepts/web-worker/concept.test.ts`(`get-computed-style/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용)
- 변경: 메타 조건 / 결과 표 7행 = 예제 제목과 expectedOutput / 퀴즈 선택지·해설·배제 문장 대조 / 부록의 치환을 실행한 모델 24개의 출력 = 부록 출력, 실제와 다르고 서로 겹치지 않음 / strict 접두(페이지와 워커 모두) 동일 / 전역 표 16행을 Chromium에서 실행해 대조 / 절 7개, 퀴즈 7개, 오해 4개의 제목 / 본문이 인용하는 확인용 코드를 전부 실행해 본문 문장과 대조 / 표준 인용 / 행 번호 / 금지 표현(`그 자리에서 끝`, `즉시 끝`, `아무것도 공유하지`) / 네 페이지의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고, 확인용 코드는 `Promise.all`로 한꺼번에 돌리되 동시 실행 수를 8 이하로 둔다. 확인용 코드도 `runBrowserExample`로 돌린다. Blob 주소의 워커는 등록이 필요 없고, `missing`은 `/missing.js`를 `status: 404` 리소스로 등록하며, `cross`는 요청 전에 던지므로 그대로 둔다. `endless`는 약 4초 걸리므로 따로 두고 그 테스트의 시간 제한만 늘린다(실행기의 `settleMs`는 2000까지라는 검사는 `meta.examples`에만 적용된다). 표준과 다른 `cross`·`syntax`는 Chromium 실측이므로 실패하면 구현이 바뀐 것인지 먼저 본다.
- 완료 조건: `npx vitest run app/concepts/web-worker` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 131→132, 109 이상 순위 +1, 새 pager 블록(109/132, 이전 `/concepts/event-loop`, 다음 `/concepts/json`), 이웃 두 블록의 href, `WEB_WORKER_PATH`, a11y 케이스 `Web Worker`, responsive 가로 스크롤 케이스, build-output describe(표 region 2개, `<details` 7개), 홈의 "객체" 검색 결과 28→29.
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept` 통과, `grep -rnw 131 tests/e2e app/components app/lib`에 131번째 개념의 순위 `131 / 132` 말고는 0건.

### 6. 전체 검증과 브라우저 확인
- 대상: 전체. 변경: 없음(검증만). 로드맵 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(작업자 수를 제한한 묶음으로 동시에. 다른 프로그램의 부하로 5초 제한을 넘기면 그 파일만 다시 실행). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "web-worker|Web Worker|event-loop|이벤트 루프|structured-clone|structuredClone|error-handling|try/catch|typed-array|TypedArray|홈 학습 순서 보기"`를 차례로.
- 브라우저: `/concepts/web-worker`를 데스크톱과 375px·다크 모드로 열어 표 두 개가 표 안에서만 스크롤되는지, 퀴즈 7개의 정답 판정, 이전/다음 링크를 확인한다.
- 회귀: `/concepts/event-loop`의 다음 링크, `/concepts/json`의 이전 링크, `/concepts/error-handling`의 새 링크, 홈의 `?q=Web Worker` 검색.

## 부록
### 예제 원문과 출력

#### 예제 1: 워커가 받은 객체를 바꾸면 (`copy.html`, `copy-worker.js`)

출력: `2 1 / false`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const worker = new Worker('/copy-worker.js');
const cart = { items: ['사과'] };
worker.addEventListener('message', (e) => {
  console.log(e.data.items.length, cart.items.length);
  console.log(e.data === cart);
});
worker.postMessage(cart);
</script>
</body>
</html>
```

```js
addEventListener('message', (e) => {
  e.data.items.push('배');
  postMessage(e.data);
});
```

#### 예제 2: 보낸 뒤에 바꾸면 (`timing.html`, `timing-worker.js`)

출력: `받은 id 1 지금 id 3 / 받은 id 2 지금 id 3`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const worker = new Worker('/timing-worker.js');
const task = { id: 1 };
worker.addEventListener('message', (e) => {
  console.log('받은 id ' + e.data, '지금 id ' + task.id);
});
worker.postMessage(task);
task.id = 2;
worker.postMessage(task);
task.id = 3;
</script>
</body>
</html>
```

```js
addEventListener('message', (e) => {
  setTimeout(() => postMessage(e.data.id), 100);
});
```

#### 예제 3: 워커의 전역 (`global.html`, `global-worker.js`)

출력: `undefined undefined undefined function / undefined 5`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
var count = 5;
const worker = new Worker('/global-worker.js');
worker.addEventListener('message', (e) => {
  console.log(e.data);
  console.log(typeof total, count);
});
</script>
</body>
</html>
```

```js
var total = 1;
postMessage([typeof window, typeof document, typeof count, typeof setTimeout].join(' '));
```

#### 예제 4: 긴 반복문이 도는 동안 (`busy.html`, `busy-worker.js`)

출력: `워커가 도는 동안 true / 페이지가 도는 동안 false`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const worker = new Worker('/busy-worker.js');
let ticks = 0;
const id = setInterval(() => { ticks++; }, 20);
worker.addEventListener('message', (e) => {
  if (e.data === '시작') {
    ticks = 0;
    return;
  }
  console.log('워커가 도는 동안', ticks > 1);
  ticks = 0;
  const end = performance.now() + 300;
  while (performance.now() < end) {}
  console.log('페이지가 도는 동안', ticks > 0);
  clearInterval(id);
});
</script>
</body>
</html>
```

```js
postMessage('시작');
const end = performance.now() + 300;
while (performance.now() < end) {}
postMessage('끝');
```

#### 예제 5: 도는 중에 보낸 중지 (`stop.html`, `stop-worker.js`)

출력: `시작 / 끝까지 돎 / 중지 받음`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const worker = new Worker('/stop-worker.js');
worker.addEventListener('message', (e) => {
  console.log(e.data);
  if (e.data === '시작') worker.postMessage('중지');
});
worker.postMessage('작업');
</script>
</body>
</html>
```

```js
let stopped = false;
addEventListener('message', (e) => {
  if (e.data === '중지') {
    stopped = true;
    postMessage('중지 받음');
    return;
  }
  postMessage('시작');
  const end = performance.now() + 200;
  while (performance.now() < end && !stopped) {}
  postMessage(stopped ? '중간에 멈춤' : '끝까지 돎');
});
```

#### 예제 6: 복사와 옮기기 (`transfer.html`, `transfer-worker.js`)

출력: `복사한 뒤 8 / 옮긴 뒤 0 / 워커가 받은 크기 8 / 워커가 받은 크기 8`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const worker = new Worker('/transfer-worker.js');
worker.addEventListener('message', (e) => {
  console.log('워커가 받은 크기', e.data);
});
const copied = new ArrayBuffer(8);
worker.postMessage(copied);
console.log('복사한 뒤', copied.byteLength);
const moved = new ArrayBuffer(8);
worker.postMessage(moved, [moved]);
console.log('옮긴 뒤', moved.byteLength);
</script>
</body>
</html>
```

```js
addEventListener('message', (e) => {
  postMessage(e.data.byteLength);
});
```

#### 예제 7: 워커에서 던진 예외 (`error.html`, `error-worker.js`)

출력: `postMessage 끝 / error 이벤트 true true / 답 2`

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const worker = new Worker('/error-worker.js');
worker.addEventListener('message', (e) => {
  console.log('답', e.data);
});
worker.addEventListener('error', (e) => {
  e.preventDefault();
  console.log('error 이벤트', e.message.includes('빈 목록'), e.error === null);
  worker.postMessage(['가']);
});
try {
  worker.postMessage([]);
  console.log('postMessage 끝');
} catch (e) {
  console.log('catch');
}
</script>
</body>
</html>
```

```js
let received = 0;
addEventListener('message', (e) => {
  received++;
  if (e.data.length === 0) throw new Error('빈 목록');
  postMessage(received);
});
```

### 오답 모델 24개

`[찾을 글자, 바꿀 글자]`를 페이지 소스(page)나 워커 소스(worker)에 차례로 적용한다(찾을 글자는 정확히 한 번 나온다). 워커를 쓰지 않게 된 모델은 `resources`를 비운다. 값은 Chromium 156에서 실행한 출력이고 Chrome 159도 같다.

- 1A 같은 객체를 함께 쓴다: `2 2 / true`

```js
page ["new Worker('/copy-worker.js')","(() => { const page = new EventTarget(), inner = new EventTarget(), pass = (d) => d; page.postMessage = (d) => { d = pass(d); setTimeout(() => inner.dispatchEvent(new MessageEvent('message', { data: d }))); }; const reply = (d) => { d = pass(d); setTimeout(() => page.dispatchEvent(new MessageEvent('message', { data: d }))); }; setTimeout(() => new Function('addEventListener', 'postMessage', \"addEventListener('message', (e) => {\\n  e.data.items.push('배');\\n  postMessage(e.data);\\n});\\n\")((t, f) => inner.addEventListener(t, f), reply)); return page; })()"]
```

- 1B 겉만 복사하고 안의 배열은 함께 쓴다: `2 2 / false`

```js
page ["new Worker('/copy-worker.js')","(() => { const page = new EventTarget(), inner = new EventTarget(), pass = (d) => (d && typeof d === \"object\" ? { ...d } : d); page.postMessage = (d) => { d = pass(d); setTimeout(() => inner.dispatchEvent(new MessageEvent('message', { data: d }))); }; const reply = (d) => { d = pass(d); setTimeout(() => page.dispatchEvent(new MessageEvent('message', { data: d }))); }; setTimeout(() => new Function('addEventListener', 'postMessage', \"addEventListener('message', (e) => {\\n  e.data.items.push('배');\\n  postMessage(e.data);\\n});\\n\")((t, f) => inner.addEventListener(t, f), reply)); return page; })()"]
```

- 1C 워커에서는 받은 객체를 바꿀 수 없다(바꾼 것이 무시된다): `1 1 / false`

```js
worker ["  e.data.items.push('배');\n",""]
```

- 2A 워커가 읽을 때의 값이 간다(받을 때 복사하거나 같은 객체를 함께 쓴다): `받은 id 3 지금 id 3 / 받은 id 3 지금 id 3`

```js
page ["new Worker('/timing-worker.js')","(() => { const page = new EventTarget(), inner = new EventTarget(), pass = structuredClone; page.postMessage = (d) => { setTimeout(() => inner.dispatchEvent(new MessageEvent('message', { data: pass(d) }))); }; const reply = (d) => { d = pass(d); setTimeout(() => page.dispatchEvent(new MessageEvent('message', { data: d }))); }; setTimeout(() => new Function('addEventListener', 'postMessage', \"addEventListener('message', (e) => {\\n  setTimeout(() => postMessage(e.data.id), 100);\\n});\\n\")((t, f) => inner.addEventListener(t, f), reply)); return page; })()"]
```

- 2B 워커 파일을 받기 전에 보낸 메시지는 사라진다: `(출력 없음)`

```js
page ["worker.postMessage(task);\ntask.id = 2;\nworker.postMessage(task);\ntask.id = 3;","task.id = 3;"]
```

- 2C 이어서 보내면 마지막 메시지만 간다: `받은 id 2 지금 id 3`

```js
page ["worker.postMessage(task);\ntask.id = 2;","task.id = 2;"]
```

- 3A 페이지와 전역을 함께 쓴다: `object object number function / number 5`

```js
page ["new Worker('/global-worker.js')","(() => { const w = new EventTarget(); const s = document.createElement('script'); s.textContent = \"var total = 1;\"; document.head.append(s); setTimeout(() => w.dispatchEvent(new MessageEvent('message', { data: [typeof window, typeof document, typeof count, typeof setTimeout].join(' ') }))); return w; })()"]
```

- 3B DOM만 없고 전역 변수는 함께 쓴다: `undefined undefined number function / number 5`

```js
page ["new Worker('/global-worker.js')","(() => { const w = new EventTarget(); const s = document.createElement('script'); s.textContent = \"var total = 1;\"; document.head.append(s); setTimeout(() => new Function('postMessage', 'window', 'document', \"postMessage([typeof window, typeof document, typeof count, typeof setTimeout].join(' '));\")((d) => w.dispatchEvent(new MessageEvent('message', { data: d })))); return w; })()"]
```

- 3C window는 있고 document만 없다: `object undefined undefined function / undefined 5`

```js
worker ["var total = 1;","self.window = self;\nvar total = 1;"]
```

- 3D 브라우저가 주는 API가 하나도 없다: `undefined undefined undefined undefined / undefined 5`

```js
worker ["var total = 1;","self.setTimeout = undefined;\nvar total = 1;"]
```

- 4A 워커의 반복문도 페이지의 타이머를 막는다: `워커가 도는 동안 false / 페이지가 도는 동안 false`

```js
page ["new Worker('/busy-worker.js')","(() => { const w = new EventTarget(), c = new MessageChannel(); c.port1.onmessage = (e) => w.dispatchEvent(new MessageEvent('message', { data: e.data })); setTimeout(() => new Function('postMessage', \"postMessage('시작');\\nconst end = performance.now() + 300;\\nwhile (performance.now() < end) {}\\npostMessage('끝');\\n\")((d) => c.port2.postMessage(d))); return w; })()"]
```

- 4B 페이지의 반복문도 타이머를 막지 않는다: `워커가 도는 동안 true / 페이지가 도는 동안 true`

```js
page ["(e) => {","async (e) => {"]
page ["while (performance.now() < end) {}","await new Promise((r) => setTimeout(r, end - performance.now()));"]
```

- 4C 워커의 반복문만 페이지의 타이머를 막는다: `워커가 도는 동안 false / 페이지가 도는 동안 true`

```js
page ["(e) => {","async (e) => {"]
page ["while (performance.now() < end) {}","await new Promise((r) => setTimeout(r, end - performance.now()));"]
page ["new Worker('/busy-worker.js')","(() => { const w = new EventTarget(), c = new MessageChannel(); c.port1.onmessage = (e) => w.dispatchEvent(new MessageEvent('message', { data: e.data })); setTimeout(() => new Function('postMessage', \"postMessage('시작');\\nconst end = performance.now() + 300;\\nwhile (performance.now() < end) {}\\npostMessage('끝');\\n\")((d) => c.port2.postMessage(d))); return w; })()"]
```

- 5A 새 메시지가 도는 코드를 끊고 먼저 처리된다: `시작 / 중지 받음 / 중간에 멈춤`

```js
worker ["  while (performance.now() < end && !stopped) {}\n  postMessage(stopped ? '중간에 멈춤' : '끝까지 돎');","  const loop = () => (performance.now() < end && !stopped ? setTimeout(loop) : postMessage(stopped ? '중간에 멈춤' : '끝까지 돎'));\n  loop();"]
```

- 5B 도는 동안 온 메시지는 버려진다: `시작 / 끝까지 돎`

```js
page ["  if (e.data === '시작') worker.postMessage('중지');\n",""]
```

- 5C 메시지마다 변수까지 따로 가지고 동시에 처리된다: `시작 / 중지 받음 / 끝까지 돎`

```js
worker ["  while (performance.now() < end && !stopped) {}\n  postMessage(stopped ? '중간에 멈춤' : '끝까지 돎');","  const loop = () => (performance.now() < end ? setTimeout(loop) : postMessage('끝까지 돎'));\n  loop();"]
```

- 6A 둘째 인수를 주어도 복사한다: `복사한 뒤 8 / 옮긴 뒤 8 / 워커가 받은 크기 8 / 워커가 받은 크기 8`

```js
page ["worker.postMessage(moved, [moved]);","worker.postMessage(moved);"]
```

- 6B 둘째 인수가 없어도 옮긴다: `복사한 뒤 0 / 옮긴 뒤 0 / 워커가 받은 크기 8 / 워커가 받은 크기 8`

```js
page ["worker.postMessage(copied);","worker.postMessage(copied, [copied]);"]
```

- 6C 옮기면 받는 쪽도 빈 버퍼를 받는다: `복사한 뒤 8 / 옮긴 뒤 0 / 워커가 받은 크기 8 / 워커가 받은 크기 0`

```js
page ["worker.postMessage(moved, [moved]);","moved.transfer();\nworker.postMessage(new ArrayBuffer(0));"]
```

- 7A postMessage가 워커의 예외를 던진다: `catch`

```js
page ["  worker.postMessage([]);\n","  worker.postMessage([]);\n  throw 0;\n"]
page ["  console.log('error 이벤트', e.message.includes('빈 목록'), e.error === null);\n  worker.postMessage(['가']);\n",""]
```

- 7B error 이벤트에 예외 객체가 들어 있다: `postMessage 끝 / error 이벤트 true false / 답 2`

```js
page ["(e) => {\n  e.preventDefault();","(event) => {\n  event.preventDefault();\n  const e = new ErrorEvent('error', { message: event.message, error: new Error('빈 목록') });"]
```

- 7C 예외가 나면 워커가 끝난다: `postMessage 끝 / error 이벤트 true true`

```js
page ["  worker.postMessage(['가']);\n","  worker.terminate();\n  worker.postMessage(['가']);\n"]
```

- 7E 예외가 나면 워커가 처음부터 다시 시작된다: `postMessage 끝 / error 이벤트 true true / 답 1`

```js
worker ["  if (e.data.length === 0) throw","  if (e.data.length === 0) setTimeout(() => { received = 0; });\n  if (e.data.length === 0) throw"]
```

- 7D 예외는 워커 안에만 남고 페이지는 모른다: `postMessage 끝`

```js
page ["  console.log('error 이벤트', e.message.includes('빈 목록'), e.error === null);\n  worker.postMessage(['가']);\n",""]
```

### 전역 표(`globalRows`)

`이름 | 페이지의 typeof | 워커의 typeof`(확인용 `names`)

```text
self | object | object
setTimeout | function | function
fetch | function | function
postMessage | function | function
location | object | object
navigator | object | object
indexedDB | object | object
structuredClone | function | function
importScripts | undefined | function
window | object | undefined
document | object | undefined
localStorage | object | undefined
alert | function | undefined
getComputedStyle | function | undefined
HTMLElement | function | undefined
DOMParser | function | undefined
```

### 확인용 코드와 결과

도우미: `W`는 코드 문자열을 Blob 주소로 만든 워커, `on`은 워커의 다음 이벤트 하나를 기다리는 프로미스, `wait`는 ms를 기다리는 프로미스다. 각 줄은 async 함수의 본문이다.

```js
const W=(s)=>new Worker(URL.createObjectURL(new Blob([s],{type:'text/javascript'})));const on=(w,t='message')=>new Promise(r=>w.addEventListener(t,r,{once:true}));const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
```

```text
self: return (await on(W("postMessage([self===globalThis,Object.prototype.toString.call(self)].join(' '))"))).data
→ true [object DedicatedWorkerGlobalScope]
types: const w=W("onmessage=(e)=>postMessage([e.data.m instanceof Map,e.data.d instanceof Date].join(' '))");w.postMessage({m:new Map([['a',1]]),d:new Date(0)});return (await on(w)).data
→ true true
proto: class Point{constructor(){this.x=1}move(){}}const w=W("onmessage=(e)=>postMessage(e.data.x+' '+typeof e.data.move)");w.postMessage(new Point());class Counter{n=0;up=()=>{this.n++}}let r;try{w.postMessage(new Counter());r='보냄'}catch(e){r=e.name}return (await on(w)).data+' '+r
→ 1 undefined DataCloneError
clone: const w=W("onmessage=(e)=>postMessage('받음 '+e.data)");const o=[];for(const v of [{f(){}},document.body]){try{w.postMessage(v);o.push('보냄')}catch(e){o.push(e.name)}}w.postMessage(1);return o.join(' ')+' '+(await on(w)).data
→ DataCloneError DataCloneError 받음 1
late: const w=W("setTimeout(()=>{onmessage=(e)=>postMessage('받음 '+e.data);postMessage('준비')},50)");w.postMessage('일찍');await on(w);w.postMessage('늦게');return (await on(w)).data
→ 받음 늦게
early: const w=W("const end=performance.now()+100;while(performance.now()<end){}onmessage=(e)=>postMessage('받음 '+e.data)");w.postMessage('일찍');return (await on(w)).data
→ 받음 일찍
order: const w=W("onmessage=(e)=>postMessage(e.data)");const o=[];const done=new Promise(r=>{w.onmessage=(e)=>{o.push(e.data);if(o.length===5)r()}});for(let i=0;i<5;i++)w.postMessage(i);await done;return o.join(' ')
→ 0 1 2 3 4
detached: const b=new ArrayBuffer(8);const w=W('');w.postMessage(b,[b]);const T=(f)=>{try{f();return 'ok'}catch(e){return e.name}};return [T(()=>new Uint8Array(b)),T(()=>w.postMessage(b,[b]))].join(' ')
→ TypeError DataCloneError
view: const u=new Uint8Array([1,2]);const w=W("onmessage=(e)=>postMessage(e.data.join())");w.postMessage(u,[u.buffer]);let r;try{w.postMessage(new Uint8Array(1),[new Uint8Array(1)])}catch(e){r=e.name}return [u.length,(await on(w)).data,r].join(' ')
→ 0 1,2 DataCloneError
endless: const bc=new BroadcastChannel('endless');let n=0;bc.onmessage=()=>{n++};const w=W("const bc=new BroadcastChannel('endless');postMessage('시작');let t=performance.now();while(true){if(performance.now()-t>50){t=performance.now();bc.postMessage(1)}}");await on(w);await wait(200);const a=n;w.terminate();await wait(3000);const b=n;await wait(300);return ['terminate 뒤 신호 '+(b>a),'그 뒤 멈춤 '+(n===b)].join(', ')
→ terminate 뒤 신호 true, 그 뒤 멈춤 true
rest: const bc=new BroadcastChannel('rest');const o=[];bc.onmessage=(e)=>o.push(e.data);const w=W("const bc=new BroadcastChannel('rest');postMessage('시작');const end=performance.now()+400;while(performance.now()<end){}bc.postMessage('반복문 뒤의 코드');postMessage('메시지')");await on(w);w.onmessage=(e)=>o.push(e.data);await wait(100);w.terminate();await wait(1000);return o.join()
→ 반복문 뒤의 코드
dead: const w=W("onmessage=(e)=>postMessage(e.data)");w.postMessage(1);const a=(await on(w)).data;w.terminate();let r='답 없음';w.onmessage=()=>{r='답 옴'};w.postMessage(2);await wait(200);return a+' '+r
→ 1 답 없음
slice: const w=W("let stop=false;let n=0;const step=()=>{if(stop){postMessage('멈춤');return}n++;if(n===3)postMessage('진행');setTimeout(step)};onmessage=(e)=>{if(e.data==='중지')stop=true;else step()}");w.postMessage('작업');await on(w);w.postMessage('중지');return (await on(w)).data
→ 멈춤
selfError: const w=W("onerror=(m)=>{postMessage('워커 안 '+m.includes('빈 목록'));return true};onmessage=()=>{throw new Error('빈 목록')}");let p='페이지 없음';w.onerror=()=>{p='페이지 있음'};w.postMessage(1);const r=(await on(w)).data;await wait(100);return r+' '+p
→ 워커 안 true 페이지 없음
bubble: const run=async(cancel)=>{const o=[];const h=(e)=>{o.push('window');e.preventDefault()};addEventListener('error',h);const w=W("throw new Error('빈 목록')");w.addEventListener('error',(e)=>{o.push('worker');if(cancel)e.preventDefault()});await on(w,'error');await wait(100);removeEventListener('error',h);return o.join()};return await run(false)+' '+await run(true)
→ worker,window worker
topThrow: const w=W("onmessage=(e)=>postMessage('답 '+e.data);throw new Error('처음부터')");w.onerror=(e)=>e.preventDefault();w.postMessage(1);return (await on(w)).data
→ 답 1
rejection: const w=W("addEventListener('unhandledrejection',()=>postMessage('워커 안'));Promise.reject(new Error('거부'))");let p='페이지 없음';w.onerror=()=>{p='페이지 있음'};const r=(await on(w)).data;await wait(100);return r+' '+p
→ 워커 안 페이지 없음
option: const b=new ArrayBuffer(8);const w=W("onmessage=(e)=>postMessage(e.data.byteLength)");w.postMessage(b,{transfer:[b]});return b.byteLength+' '+(await on(w)).data
→ 0 8
errorInfo: const w=W("// 1행\nthrow new Error('빈 목록')");const e=await on(w,'error');e.preventDefault();return [e.constructor.name,e.message.includes('빈 목록'),e.filename.startsWith('blob:'),e.lineno,String(e.error)].join(' ')
→ ErrorEvent true true 2 null
asyncThrow: const w=W("addEventListener('unhandledrejection',()=>postMessage('워커 안'));onmessage=async()=>{throw new Error('거부')}");let p='페이지 없음';w.onerror=()=>{p='페이지 있음'};w.postMessage(1);const r=(await on(w)).data;await wait(100);return r+' '+p
→ 워커 안 페이지 없음
members: const q="[Object.prototype.toString.call(location),Object.prototype.toString.call(navigator),typeof location.reload].join(' ')";return (await on(W('postMessage('+q+')'))).data+' / '+eval(q)
→ [object WorkerLocation] [object WorkerNavigator] undefined / [object Location] [object Navigator] function
onerrorReturn: const run=async(v)=>{let p='전역에 안 옴';const h=(e)=>{p='전역에 옴';e.preventDefault()};addEventListener('error',h);const w=W("throw new Error('빈 목록')");w.onerror=()=>v;await on(w,'error');await wait(100);removeEventListener('error',h);return p};return await run(true)+', '+await run(false)
→ 전역에 옴, 전역에 안 옴
missing: const e=await on(new Worker('/missing.js'),'error');return e.constructor.name+' '+e.message
→ Event undefined
syntax: const e=await on(W('let a = ;'),'error');e.preventDefault();return e.constructor.name
→ ErrorEvent
cross: try{new Worker('http://other.test/w.js');return '던지지 않음'}catch(e){return e.name}
→ SecurityError
```

### 퀴즈와 흔한 오해

퀴즈 선택지는 아래 순서대로 두고, 값은 모델 출력과 정답 출력 그대로 쓴다.

- 예제 1: 1A, 1B, 정답, 1C
- 예제 2: 2A, 정답, 2B, 2C
- 예제 3: 3A, 3B, 3C, 정답, 3D
- 예제 4: 4A, 4B, 4C, 정답
- 예제 5: 5A, 정답, 5B, 5C
- 예제 6: 6A, 6B, 정답, 6C
- 예제 7: 정답, 7A, 7B, 7C, 7D (7E는 퀴즈에 넣지 않고 "결과와 이유"에서 배제한다: 다시 시작됐다면 `received`가 1이다)

흔한 오해(제목 — 요지)

- "워커와 페이지는 같은 객체를 함께 쓴다" — 보낸 객체와 받은 객체는 다른 객체다. 바뀐 값이 필요하면 돌려받은 값을 쓴다(예제 1).
- "중지 메시지를 보내면 도는 반복문이 멈춘다" — 워커는 지금 도는 코드를 끝내야 다음 메시지를 처리한다. 작업을 타이머로 쪼갠다(예제 5, 확인용 `slice`). `terminate()`를 불러도 바로 멈춘다는 보장은 없다(확인용 `rest`).
- "postMessage를 try로 감싸면 워커의 예외를 잡는다" — `postMessage`는 워커의 처리를 기다리지 않고 돌아온다. `Worker` 객체의 `error` 이벤트로 받는다(예제 7). `try`로 잡히는 것은 보낼 수 없는 값의 `DataCloneError`(확인용 `clone`)처럼 부른 자리에서 난 예외다.
- "워커에서도 document로 요소를 바꿀 수 있다" — 워커의 전역에는 `document`가 없다. 결과를 메시지로 보내고 페이지가 바꾼다(예제 3, 전역 표).

## 변경 이력
- 2026-12-25 (리뷰 지적, 승인 조건 변화 없음):
  - 예제 5: '중지'가 반복문이 돌기 전에 큐에 들어가 "도는 동안 온 메시지는 버려진다" 모델을 배제하지 못했다. 워커가 '시작'을 보낸 뒤 페이지가 '중지'를 보내게 바꿨다 — 단계 1·2·4
  - 예제 6: 모델 6B(둘째 인수가 없어도 옮긴다)를 그대로 옮기면 같은 버퍼의 둘째 전송이 `DataCloneError`라서 적은 출력이 나오지 않았다. 버퍼를 둘로 나눴다 — 단계 1·2·4
  - "postMessage는 워커가 처리하기 전에 돌아온다"는 보장이 아니다(나란히 실행되므로 먼저 처리할 수도 있다). "기다리지 않고 돌아온다"와 "예외는 페이지에 나중의 태스크로 온다"로 바꿨다. 2절의 같은 표현도 이 뜻으로 읽는다 — 단계 2
  - `try`로 잡히는 것, 5C의 규칙, `terminate()`의 근거, realm 링크의 범위를 좁히고 `async` 함수의 예외가 거부라는 문장을 더했다 — 단계 2
  - 확인용 `late`·`order`·`endless`·`slice`·`bubble`을 고정 대기나 늘 참인 값에 기대지 않게 고치고 `option`·`errorInfo`·`asyncThrow`를 더했다 — 단계 4

- 2026-12-25 (사용자 요청: Fable 검토의 지적 10건 수정, 승인 조건 변화 없음):
  - `terminate()`를 도는 반복문을 멈추는 방법으로 권하지 않는다(200ms 반복문은 부른 뒤에도 끝까지 돎). 2단계의 "`terminate()`를 부른다"도 이 뜻으로 읽는다 — 단계 2
  - 예제 4: `ticks > 0`은 같은 스레드에서 도는 모델에서도 밀린 콜백 하나로 `true`가 된다(재현). `ticks > 1`로 바꾸고 모델 4A~4C를 실제로 실행하는 대역으로 바꿨다. 값만 바꿔 넣던 3B~3D·7B도 실행하는 코드로 바꿨다 — 단계 1·2·4
  - 2절의 "먼저 보낸 메시지도 받는다"는 표준 단계에서 나오지 않는다(두 포트는 스크립트를 받은 뒤 이어지고, 잇기 전의 `postMessage`는 targetPort가 null이라 돌아온다). Chromium 결과로만 적는다 — 단계 1·2
  - 전용 스레드의 근거를 HTML의 참고(note)에서 ECMAScript Agents 절의 규범 문장으로 바꿨다(ES2026판과 초안에 같은 문장) — 단계 1·2
  - 요약의 용어, `worker.onerror`의 `true`(확인용 `onerrorReturn`), 안내 문장 두 곳의 범위, 예제 5의 시간 전제, "기록"이 표준의 모델이라는 단서, 풀이와 문장 — 단계 1·2·3

- 2026-12-29 (외부 검토 4건, 승인 조건 변화 없음). 모두 표준 원문과 Chromium 156·Chrome 159·시스템 WebKit(Safari 27.3.1과 같은 버전)에서 확인:
  - 파일을 받기 전에 보낸 메시지: "Chromium에서 본 것으로만"은 이 패턴이 불안한 것처럼 읽힌다. 표준의 예제(`core.js`)도 `new Worker` 바로 다음 줄에서 `postMessage`를 부르므로 표준 문구의 빈틈으로 본다고 바꿨다. 검토가 든 `ticker` 예제는 현재 HTML 표준에 없어 쓰지 않았다 — 단계 1·2
  - `worker.onerror`는 `false`를 돌려주면 취소된다(특례는 전역의 `ErrorEvent`에만 적용) — 단계 2
  - 전역 표 아래에 `postMessage`·`location`·`navigator`가 페이지의 것과 다르다는 문장과 확인용 `members`를 더했다 — 단계 2·4
  - 스레드 근거에 ECMAScript Forward Progress 절을 더했다. 페이지의 agent가 스레드를 혼자 쓴다는 보장은 없어, 함께 쓰는 경우의 조항까지 적었다 — 단계 1·2

## 구현 진행

- baseline (2026-12-25, `c9a843d`): lint·format·typecheck 오류 0 / 단위 테스트 10,638개 통과(7601+2116+921) / test:build·e2e는 직전 커밋에서 통과(995개, 36개), 이번에는 6단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외)
- [x] 1. 예제·메타·표 데이터 — 예제 14개 파일이 부록과 바이트까지 같음, `tests/examples.test.ts` 7개 통과
- [x] 2. 본문 — 메인이 원문 대조 뒤 문장 10곳 수정(출처 조건, 문법 오류의 이벤트, 전용 워커 정의, `[[CanBlock]]` 풀이, 무한 반복문의 끝을 "3초 안에"로, 잡히지 않은 예외로 한정, 늦은 리스너의 조건을 타이머·`fetch` 대기로)
- [x] 3. 네 페이지 연결 — 계획 문구 그대로, `reviewedAt` 변경 없음
- [x] 4. 개념 테스트 — 28개. 표의 칸과 본문 값을 바꾸면 실패함을 확인. `bubble`·`rejection`은 Chromium이 `pageerror`로도 알려 실행기 대신 페이지를 직접 열어 확인
- [x] 5. 순위·등록 — 순위 106곳과 링크 210곳 전수 대조 불일치 0
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,686개(7629+2129+928), test:build 1,002개, e2e navigation 16 + 관련 44 통과. 데스크톱·375px 다크·퀴즈 7개·`?q=Web Worker`·error-handling 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성 Opus, 예외 조건 Sonnet → 메인이 재현): High 3 (수정, 단계 1·2·4) · 문장 범위와 테스트 구멍 (수정, 단계 2·4) · Medium 1, Low 1 (보고) → 재리뷰 통과
  - High: 예제 5의 '중지'가 도는 중에 보낸 것이 아니었음 / 모델 6B의 출력이 그 규칙대로 실행한 값이 아니었음 / `postMessage`가 "처리하기 전에 돌아온다"는 보장 없는 이유 설명
  - 함께 고친 것: `try`로 잡히는 예외의 범위, 5C의 규칙, `terminate()` 근거, realm 링크 범위, `async` 함수의 예외, 확인용 코드 5개의 고정 대기·늘 참인 값, 본문 값과 묶이지 않은 테스트
  - Medium: `app/concepts/uncaught-exceptions/meta.ts:95` "워커도 다루지 않습니다"가 새 페이지를 가리키지 않음 — 승인된 "바뀌지 않는 것"에 들어 있어 고치지 않음, 사용자 결정 필요
  - Low: 결과 값을 직접 바꾼 모델 — 아래 Fable 검토 때 실제로 실행하는 코드로 바꿔 해결
- 수정 뒤 재검증: lint·format·typecheck 0, 단위 테스트 10,689개(7632+2129+928), test:build 1,002개, e2e 16 + 44 통과. 개념 테스트 31개 3번 연속 통과(약 15초), 본문 변형 5가지를 모두 잡음. 예제 7개를 16개씩 동시에 112번 실행해 실패 0. 데스크톱에서 퀴즈 7개와 바뀐 예제 5·6 표시 확인
- 미검증: Firefox·Safari, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행)
- Fable 검토(사용자 요청): 10건(큰 것 4, 작은 것 6)을 메인이 재현하고 모두 수정. 재검토에서 10건 해결·새 사실 오류 없음, 표현 5건 추가 수정. 문체 제안 5건은 넣지 않음
- 최종 재검증: lint·format·typecheck 0, 단위 테스트 10,691개(7634+2129+928), test:build 1,002개, e2e 16 + 44 통과. 예제 7개를 16개씩 동시에 112번 실행해 실패 0. 375px 다크에서 퀴즈 7개와 가로 스크롤 확인
- 외부 검토(2026-12-29): 4건 모두 재현하고 수정. 재검증: lint·format·typecheck 0, 단위 테스트 10,691개, test:build 1,002개, e2e navigation 16 + 이 페이지 관련 8 통과, 375px 가로 스크롤·콘솔 오류 없음. Firefox와 WebKit에서의 예제 전체는 미검증
- 승인 시점 상태: ` M` 14개(`ConceptPager.test.tsx`, `error-handling/{content.mdx,meta.ts}`, `event-loop/meta.ts`, `structured-clone/meta.ts`, `typed-array/{content.mdx,meta.ts}`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +189 −129, 신규 `app/concepts/web-worker/` 19개 파일. `.gitignore`는 사용자 변경이라 제외 (2026-12-29 수정 뒤에도 파일 목록과 +189 −129는 같고, 신규 19개 파일은 1,761줄)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 네 페이지의 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 예제 4는 타이머가 한 번이 아니라 두 번 이상 실행됐는지를 본다. 예제 5는 워커가 '시작'을 보낸 뒤에 '중지'를 보낸다. 예제 6은 버퍼를 둘로 나눴다.
  - `terminate()`를 도는 반복문을 멈추는 방법으로 권하지 않는다.
  - 워커가 페이지를 막지 않는 근거를 HTML의 참고 문장에서 ECMAScript의 Agents 절과 Forward Progress 절로 바꿨다.
  - 파일을 받기 전에 보낸 메시지가 전달되는 것은 Chromium과 WebKit의 결과이고, 표준과의 차이는 표준 문구의 빈틈으로 본다고 적었다.
  - reviewedAt 2026-12-29 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 3건, Fable 검토 10건, 사용자가 전달한 외부 검토 4건을 모두 재현하고 수정. 남긴 지적: Medium 1건(`uncaught-exceptions`의 "워커도 다루지 않습니다"가 새 페이지를 가리키지 않음 — 사용자가 연결 없이 최종 승인).

### 후속 작업
- [ ] `uncaught-exceptions`의 `simplifications`와 `related`를 새 페이지로 연결할지 결정
- [ ] 로드맵 15의 5번 document.cookie 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 4의 판정을 `ticks > 0`이 아니라 `ticks > 1`로 함 — 같은 스레드에서 도는 틀린 모델에서도 반복문 뒤에 밀린 콜백 하나가 실행돼 `ticks > 0`은 `true`가 된다.
- [Claude 판단] 페이지가 막히지 않는 근거에 스레드를 함께 쓰는 경우의 조항까지 적음 — 페이지의 agent가 스레드를 혼자 쓴다는 보장은 명세에 없어, 혼자 쓰는 경우만으로는 설명이 완성되지 않는다.
- [Claude 판단] 틀린 모델의 출력을 손으로 적지 않고 그 규칙대로 실행되는 코드로 만듦 — 값만 바꿔 넣으면 예제가 그 모델을 정말 배제하는지 알 수 없다.
- [무검토 승인] 보내는 순간의 직렬화, 도는 중에 온 메시지, `terminate()`, 버퍼 옮기기를 로드맵보다 넓혀 넣음 — 워커를 쓰면 바로 만나는 문제다.
- 먼저 보낸 메시지의 해석, `worker.onerror`의 `false`, 전역 표의 단서, Forward Progress — 사용자가 전달한 검토로 반영.
- `terminate()` 안내, 스레드의 근거, 예외 설명의 표현 — 사용자가 요청한 Fable 검토로 반영.

#### 배경지식
- `postMessage`는 부른 자리에서 값을 직렬화하고, 받는 쪽은 태스크에서 자기 realm의 새 값을 만든다. 그래서 직렬화 오류는 부른 자리에서 나고, 워커 안의 예외는 나중의 태스크로 온다.
- `[[CanBlock]]`이 `true`인 agent는 다른 agent와 스레드를 함께 쓸 수 없다. 전용 워커의 agent가 그렇다.
- `onerror`의 반환값 `true`가 취소인 것은 `Window`나 워커 전역에 온 `ErrorEvent`일 때뿐이다. 그 밖의 이벤트 핸들러는 `false`가 취소다.
- 표준은 `terminate()`의 단계를 워커의 실행과 나란히 하라고 정해, 부른 순간에 멈춘다고 보장하지 않는다.

#### 확인 질문
1. 예제 4에서 타이머가 한 번이라도 실행됐는지가 아니라 두 번 이상 실행됐는지를 보는 이유는 무엇인가?
   <details><summary>답</summary>타이머가 막혀 있었더라도 반복문이 끝난 뒤 밀린 콜백 하나가 먼저 실행될 수 있다. 한 번으로는 "막지 않는다"와 "막는다"가 구별되지 않는다(content.mdx의 예제 4 "결과와 이유").</details>
2. "워커에는 자기 이벤트 루프가 있다"만으로 페이지가 막히지 않는다고 할 수 없는 이유는 무엇이고, 무엇이 더 필요한가?
   <details><summary>답</summary>여러 이벤트 루프가 스레드 하나를 함께 쓸 수 있기 때문이다. 워커의 agent는 [[CanBlock]]이 true라 스레드를 함께 쓸 수 없다는 조건과, 멈춰 기다리지 않는 agent가 결국 실행을 이어 간다는 조항이 필요하다(content.mdx의 "이벤트 루프도 따로다" 절).</details>
3. `postMessage`를 `try...catch`로 감쌌을 때 잡히는 예외와 잡히지 않는 예외는 무엇인가?
   <details><summary>답</summary>보낼 수 없는 값의 DataCloneError처럼 부른 자리에서 난 예외는 잡힌다. 워커 안에서 던진 예외는 나중의 태스크에서 Worker 객체의 error 이벤트로 오므로 잡히지 않는다(content.mdx의 예외 절과 흔한 오해, 예제 7).</details>
4. 워커의 예외가 페이지 전역의 `error`까지 가지 않게 하려면 `worker.onerror`에서 무엇을 돌려줘야 하고, 워커 전역의 `onerror`와 왜 다른가?
   <details><summary>답</summary>worker.onerror는 false, 워커 전역의 onerror는 true다. true가 취소인 규칙은 전역에 온 ErrorEvent에만 적용되고 Worker 객체에는 일반 규칙이 적용된다(content.mdx의 예외 절, 확인용 코드 onerrorReturn과 selfError).</details>
5. 워커가 긴 반복문을 도는 중에 멈추게 하려면 왜 '중지' 메시지만으로는 안 되는가?
   <details><summary>답</summary>워커는 지금 도는 코드를 끝낸 뒤에야 다음 메시지를 처리한다. 작업을 타이머로 쪼개 그 사이에 메시지를 처리하게 해야 한다. terminate()도 부른 순간 멈춘다는 보장은 없다(예제 5, 확인용 코드 slice와 rest).</details>
