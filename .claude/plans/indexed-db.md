# IndexedDB(indexed-db) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-30
- 기준: `main` @ `ee4e94f`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "IndexedDB: 트랜잭션 도중 setTimeout을 기다리면 왜 다음 put이 실패할까"가 학습 순서 132번째(전체 138개)로 추가됩니다. 앞은 "async/await", 뒤는 "try/catch/finally"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 트랜잭션(여러 읽기와 쓰기를 묶은 단위)에서 하나를 저장하고 타이머를 기다린 뒤 또 저장하면 오류가 납니다. 먼저 저장한 값은 남습니다.
  - `await`를 썼다고 실패하는 것은 아닙니다. 그 트랜잭션의 요청이 끝나기를 기다리면 이어서 저장할 수 있습니다. 다만 중간에 타이머를 한 번 거치면, 이미 끝난 요청을 다시 기다려도 저장할 수 없습니다.
  - 트랜잭션이 아직 끝나지 않았어도 타이머 안에서는 저장할 수 없습니다. 끝나서가 아니라, 요청을 받는 때가 아니어서 실패합니다.
  - `await`로 이어 쓴 코드에서 예외가 나도 앞에서 저장한 값은 저절로 되돌아가지 않습니다. `abort()`를 불러야 되돌아갑니다. 요청의 이벤트 리스너가 바로 던진 예외는 다르며, 이때는 되돌아갑니다.
  - 반대로 요청이 실패하면 `catch`로 잡아도 트랜잭션 전체가 되돌아갑니다. 막으려면 오류 이벤트에서 `preventDefault()`를 불러야 합니다.
  - 트랜잭션을 미리 만들어 두고 다른 일을 기다리면, 한 번도 쓰지 않았어도 쓸 수 없게 됩니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "무엇을 기다렸나" 표(11행), "트랜잭션이 어떻게 끝나나" 표(11행), 흔한 오해 4개를 둡니다.
- 고치는 방법으로 "먼저 기다리고, 쓰기 직전에 트랜잭션을 만든다"를 보입니다. 읽은 값을 고쳐 쓸 때는 쓰는 트랜잭션 안에서 다시 읽어야 한다는 점과, 읽은 값이 객체면 `===`로 비교할 수 없다는 점도 실행으로 보입니다.
- "마이크로태스크 큐"와 "localStorage" 페이지에 새 페이지로 가는 문장을 하나씩 더합니다. "마이크로태스크 큐" 페이지가 다루지 않는다고 적은 것에서는 IndexedDB 부분을 뺍니다. 두 페이지의 검토일은 그대로 둡니다.
- 132번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 두 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/indexed-db`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 여섯 예제가 함께 쓰는 짧은 도우미 파일을 하나 둡니다. 요청을 프로미스로 바꾸고 데이터베이스를 여는 코드이며, 페이지에 전문을 먼저 보여 줍니다. 예제마다 같은 코드를 되풀이하지 않기 위해서입니다.
- 뺀 것
  - 버전을 올리는 방법과 다른 탭의 연결 때문에 막히는 경우. 처음 열 때 저장소를 만드는 부분은 풀이합니다.
  - 인덱스, 커서, 키 범위, 키를 자동으로 만드는 방법.
  - 저장 용량과 브라우저가 값을 지우는 때, 디스크에 쓰는 시점을 고르는 옵션.
  - 워커에서 쓰는 경우, IndexedDB를 감싼 라이브러리.
- 표준의 참고 문장은 트랜잭션이 "태스크가 끝나면" 비활성이 된다고 하지만, 실제 단계와 실행 결과는 그보다 이릅니다. 페이지는 단계를 따르고 이 차이를 밝힙니다.
- "structuredClone" 페이지는 연결하지 않습니다. 새 페이지가 값의 복제 규칙을 다루지 않기 때문입니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.
- 결과는 Chromium, Chrome, macOS의 WebKit에서 같았습니다(`fetch`를 기다리는 한 행은 WebKit에서 실행하지 않았습니다). Firefox는 확인하지 않았다고 적습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- `Promise.all`로 요청과 타이머를 함께 기다리면, 어느 쪽이 늦게 끝나느냐에 따라 성공하기도 합니다. 도중에 다른 코드가 오래 실행돼도 순서가 바뀝니다. 우연히 되는 코드를 "된다"고 적지 않도록, 결과가 정해지는 경우만 예제와 표에 넣습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 도우미 파일과 예제 6개, 메타데이터, 표 세 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 두 페이지 연결 — 마이크로태스크 큐와 localStorage 페이지에서 새 페이지를 가리킵니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 26개(새 파일 13개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석, 시간에 기대는 예제, 고치는 방법의 한계)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 16의 5번(`.claude/plans/concept-roadmap-extras-16.md`)을 새 개념 페이지로 쓴다: 트랜잭션이 끝나는 시점, 요청을 기다리는 `await`와 타이머의 차이, `abort`로 되돌리기.
- 유지할 동작: 공통 코드, 예제 실행기, 다른 개념의 예제·표·`reviewedAt`.
- 용어: 트랜잭션, 저장소(object store), 요청(`IDBRequest`), 태스크와 마이크로태스크와 체크포인트(`event-loop`·`microtask-queue`와 같게), 커밋, 되돌리기(abort). 트랜잭션의 상태는 표준의 이름 `active`, `inactive`, `committing`, `finished`를 쓰고 처음 나올 때 풀이한다. 표준의 "active"를 "열려 있다"로 바꿔 부르지 않는다.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 7개): 버전 올리기와 `versionchange`·`blocked`, 인덱스와 커서와 키 범위, `keyPath`와 `autoIncrement`, 저장 용량과 브라우저가 값을 지우는 때, `durability` 옵션, 워커에서 쓰기, IndexedDB를 감싼 라이브러리.

## 2. 사실과 추정
### 사실
원문 사본(2026-12-30 받음): `/private/tmp/claude-502/s/454145310216/scratchpad/idb/`(`idb.txt` = Indexed Database API 3.0 편집자 초안 2026-10-30, `tr.txt` = W3C 작업 초안 2026-10-30, `wa.html` = WHATWG HTML 8.1절). 2.7.1절(트랜잭션의 수명)은 두 판이 같다.
- 상태(`idb.txt:712-740`): 만들면 `active`. 이벤트 루프로 돌아가면 `inactive`. 이 트랜잭션의 요청에 대한 이벤트를 전달하는 동안 다시 `active`. `active`일 때만 요청할 수 있다. `put`은 `active`가 아니면 `TransactionInactiveError`를 던진다(`idb.txt:1968-1969`).
- `inactive`가 되는 때: HTML의 마이크로태스크 체크포인트가 마이크로태스크를 모두 실행한 **뒤** "Cleanup Indexed Database transactions" 단계를 실행하고(`wa.html`), 이 단계가 새로 만든 트랜잭션을 `inactive`로 바꾼다(`idb.txt:808-815`). 그래서 만든 뒤 `await null`을 거쳐도 쓸 수 있고, 타이머 뒤에는 쓸 수 없다. IndexedDB 표준의 NOTE는 "태스크가 끝나면"이라고 하지만 단계는 체크포인트다. 같은 태스크의 둘째 리스너에서 이미 실패한다(확인용 `sameTask`). 본문은 단계를 근거로 쓴다.
- 요청의 `success`·`error` 이벤트를 전달하는 단계(`idb.txt:3430-3480`): `inactive`면 `active`로 바꾸고, 이벤트를 전달하고, `inactive`로 되돌리고, 남은 요청이 없으면 커밋한다. 리스너가 끝나면 스택이 비어 체크포인트가 일어나므로, `onsuccess`에서 이행한 프로미스를 기다리던 코드는 이벤트를 전달하는 도중에 이어진다. 그래서 요청하자마자 `await result(요청)`을 하면 그 뒤에 쓸 수 있다(예제 2, 확인용 `listeners`: 첫째 리스너, 그 마이크로태스크, 둘째 리스너는 되고 타이머는 안 된다).
- 기준은 무엇을 기다렸는지가 아니라 이어지는 순간의 상태다. 요청의 프로미스를 담아 두고 타이머를 거친 뒤 그 프로미스를 기다리면, 이미 끝난 프로미스이고 그 트랜잭션의 요청인데도 실패한다(확인용 `staleOwn`).
- 실패의 기준은 커밋 여부가 아니라 `active`인지다. 이미 커밋한 트랜잭션은 `active`가 아닌 경우의 하나다. 요청을 계속 이어 끝나지 않게 한 트랜잭션도 타이머 안에서는 `TransactionInactiveError`이고, 타이머가 지난 뒤라도 그 트랜잭션의 요청 이벤트 안에서는 다시 된다(예제 3).
- 오류의 이름은 부른 메서드에 따라 다르다. 저장소를 미리 꺼내 두고 `put`을 부르면 `inactive`든 `finished`든 `TransactionInactiveError`다. `tx.objectStore()`는 `inactive`면 되고 `finished`면 `InvalidStateError`다. `abort()`는 `committing`이나 `finished`면 `InvalidStateError`다(확인용 `aliveObjectStore`·`two`, `idb.txt:3080-3115`).
- `put`이 던진 `TransactionInactiveError`는 트랜잭션을 중단시키지 않는다. 앞의 `put`은 커밋된다(예제 1). 코드에서 던진 예외나 거부된 프로미스도 마찬가지다(예제 4). `abort()`는 `success`가 이미 온 변경까지 되돌린다(예제 4). 앞서 다른 트랜잭션이 커밋한 것은 되돌리지 않는다.
- 요청이 실패하면 `error` 이벤트가 취소되지 않은 경우 트랜잭션을 중단한다. 프로미스의 거부를 `catch`로 잡는 것은 이벤트를 취소하는 것이 아니다(예제 5). `success`·`error` 리스너 안에서 난 예외도 트랜잭션을 중단한다(`AbortError`, `endRows` 6행). async 함수를 리스너로 쓰면 예외가 프로미스의 거부가 되므로 중단하지 않는다(7행). `commit()`을 직접 부른 뒤에는 달라진다. 리스너의 예외는 중단시키지 않고, `preventDefault()`는 중단을 막지 못한다(`idb.txt:3080-3086`, 확인용 `commitThrow`·`commitPrevent`). 본문에는 표 아래에 다루지 않는다고 한 문장만 적는다.
- `success`는 커밋이 끝났다는 뜻이 아니다. 커밋이 끝난 것은 `complete` 이벤트로 안다. 디스크에 쓰였다는 뜻으로 넓혀 쓰지 않는다(`idb.txt` 4.10절 끝 NOTE, 확인용 `order`).
- `done(tx)`는 끝나기 전에 불러야 한다. 끝난 뒤에 리스너를 달면 이벤트가 다시 오지 않는다(확인용 `lateDone`). 그래서 예제는 트랜잭션을 만들자마자 `end`에 담는다. `result`도 요청하자마자 부른다. 요청 두 개를 보내고 둘째를 기다린 뒤 첫째에 `result`를 부르면 끝나지 않는다(확인용 `reversed`, 바른 방법은 `bothFirst`). `done`은 되돌려져도 거부하지 않으므로 저장이 됐는지는 `'complete'`인지로 확인한다.
- 쓰지 않은 트랜잭션도 기다리는 동안 `inactive`가 된다. 예제 6의 `early`는 요청이 없어 저절로 끝난다. 먼저 만든 `readwrite`와 저장소가 겹쳐서 취소된 것이 아니다. 기다리기 전에 `early.get('a')`를 부르면 `write`가 끝난 뒤 `하나`를 읽는다(확인용 `earlySameTask`). `early`의 트랜잭션은 `complete`로 끝난다(확인용 `earlyState`).
- 고치는 방법: 기다릴 일을 먼저 끝내고 쓰기 직전에 트랜잭션을 만든다(확인용 `fixWait`). 읽은 값을 바탕으로 쓰는데 중간에 기다려야 하면 트랜잭션이 둘로 나뉘고 그 사이에 다른 코드가 바꿀 수 있다. 읽기와 쓰기를 나눈 더하기 두 개는 2가 아니라 1이 된다(확인용 `lost`). 쓰는 트랜잭션 안에서 다시 읽어 그 값에 더하거나, 처음 읽은 값과 같은지 확인한다(확인용 `lost`의 뒤 절반, `recheck`). 저장한 값이 객체면 읽을 때마다 새 객체라 `===`가 언제나 `false`이므로 버전 번호 같은 원시 값을 비교한다(확인용 `recheckObj`). 저장소가 겹치는 `readwrite` 트랜잭션은 먼저 만든 것이 끝난 뒤 시작한다(`idb.txt` 2.7.2절, 확인용 `queue`).
- `Promise.all([요청, wait(0)])`은 어느 쪽이 늦게 끝나는지에 따라 결과가 달라진다. Chromium에서 `wait(0)`은 성공했고 `wait(100)`은 실패했지만, 메인 스레드를 오래 막으면 `wait(100)`도 성공했다(검토에서 확인). 이어 준 마지막 것이 요청의 이벤트면 되고 타이머면 안 된다. 표에는 요청이 끝난 뒤에 타이머를 시작해 순서가 정해지는 코드를 넣고, `Promise.all`은 "순서에 달려 있다"고만 쓴다.
- 예제 1의 `catch`에서 `tx.abort()`를 부르는 결과도 커밋이 이미 시작됐는지에 달려 있다(타이머가 0ms면 되기도 했고, 끝난 뒤라면 `InvalidStateError`다. 확인용 `two`). "잡아서 `abort()`하면 된다"를 타이머 뒤의 해법으로 쓰지 않는다. 예제 4는 요청의 이벤트 안에서 이어진 `catch`라서 결과가 정해진다.
- `put`은 부르는 순간에 값을 복제한다(확인용 `snap`). 한 구절로만 쓴다.
- 문서의 주소 `http://example.test/`는 secure context가 아니지만 `indexedDB`를 쓸 수 있다. 예제마다 새 컨텍스트라 데이터베이스가 비어 있다.
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113, 시스템 WebKit. 예제 6개·모델 18개·표 22행·확인용 코드가 모두 같다(`fetch` 행은 WebKit 미실행). 검토에서 저장소의 실행기로 동시 24개, CPU 부하와 20배 감속에서도 같았다. `'use strict'`를 붙여도 같다. 모델은 실제와도, 같은 예제의 다른 모델과도 겹치지 않는다. Firefox는 미확인.
- 실행기(`tests/helpers/run-browser-example.ts`)는 `resources`로 `.js`를 받는다. 도우미는 `resources: [{ path: '/db.js', file: 'db.js' }]`로 등록한다(`web-worker/meta.ts:50`과 같은 방법). 처리되지 않은 거부는 실패로 친다.
- 기존 서술: `microtask-queue/content.mdx:124`와 `meta.ts:118`이 "IndexedDB 트랜잭션 정리"를 다루지 않는다고 적었다. `local-storage/content.mdx:237`의 제외 목록에 IndexedDB가 있다. `local-storage/concept.test.ts:285-303`은 `related` 7개, 본문 링크 집합, 제외 목록 11개를 고정한다. `structured-clone/meta.ts:125`는 "같은 알고리즘을 쓰는 다른 API"의 예로만 들었다.
- 순위: 131번째 `async-await`(460), 132번째가 될 새 페이지(462), 133번째가 될 `error-handling`(470). 직전 개념 커밋 `ee4e94f`가 등록 변경의 본보기다. 제목·요약·태그에 "객체"를 쓰지 않는다.
- 참고 링크(2026-12-30 응답 200): `https://w3c.github.io/IndexedDB/`의 `#transaction-lifecycle`·`#cleanup-indexed-database-transactions`·`#fire-a-success-event`·`#fire-an-error-event`·`#abort-a-transaction`·`#commit-a-transaction`, HTML `webappapis.html#perform-a-microtask-checkpoint`, MDN ko `Web/API/IndexedDB_API`·`Web/API/IndexedDB_API/Using_IndexedDB`, en-US `Web/API/IDBTransaction`·`Web/API/IDBTransaction/abort`·`Web/API/IDBTransaction/complete_event`(ko의 `IDBTransaction`은 404). 앵커는 모두 문서에 있다.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/indexed-db/`의 `examples/`의 `*.html` 6개와 `db.js`, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. 틀은 `app/concepts/window-post-message/`, 리소스가 있는 예제는 `app/concepts/web-worker/`다.
- 변경:
  - 예제와 `db.js`는 부록 원문 그대로. `id`는 파일 이름에서 `.html`을 뺀 것, runtime `browser`, expectedOutput은 부록 출력, `settleMs: 800`, 모두 `db.js` 리소스를 등록한다.
  - `meta.ts`: slug `indexed-db`, title `IndexedDB: 트랜잭션 도중 setTimeout을 기다리면 왜 다음 put이 실패할까`, category `browser`, order 462, reviewedAt `null`.
    - summary: `IndexedDB 트랜잭션은 만든 직후와 자기 요청의 이벤트를 전달하는 동안에만 요청을 받습니다. 무엇을 await하면 이어서 쓸 수 있는지, 예외와 요청 실패와 abort()가 저장한 값에 주는 영향을 표준과 Chromium으로 확인합니다.`
    - tags: `IndexedDB`, `indexedDB`, `트랜잭션`, `transaction`, `TransactionInactiveError`, `IDBTransaction`, `IDBRequest`, `put`, `abort`, `자동 커밋`, `브라우저 저장소`.
    - goals 5개(백틱 금지): 무엇을 기다린 뒤에 트랜잭션을 이어 쓸 수 있는지 예측 / 오류의 기준이 커밋 여부가 아니라 트랜잭션이 active인지임을 설명 / 코드의 예외와 요청의 실패가 앞에서 저장한 값에 주는 영향을 구분 / abort로 되돌리는 코드를 쓰고 되돌릴 수 없는 때를 설명 / 기다리는 일이 있을 때 트랜잭션을 만드는 자리를 정한다.
    - prerequisites: `event-loop`, `microtask-queue`, `promise`, `async-await`. related 7개(본문에서 모두 링크): `event-loop`, `microtask-queue`, `async-await`, `promise`, `error-handling`, `dom-exception`, `local-storage`.
    - simplifications: 실측 환경과 근거(2026-12-30에 받은 Indexed Database API 3.0 편집자 초안과 WHATWG HTML 표준), `fetch` 행은 Chromium에서만 실행했고 나머지는 macOS의 WebKit에서도 같았으며 Firefox는 미확인 / 제외 목록 7개 / IndexedDB 표준의 참고 문장은 태스크가 끝날 때라고 하지만 본문은 HTML 표준의 체크포인트 단계를 따랐다는 것 / 도우미 파일은 예제를 짧게 하려고 만든 것이고, 데이터베이스를 여는 요청의 `blocked` 같은 경우를 처리하지 않으며, `result`와 `done`은 요청하거나 만들자마자 불러야 하고 `done`은 되돌려져도 거부하지 않는다는 것 / 예제 3의 20ms는 타이머가 끝날 때까지 요청을 이어 가려고 둔 값이고 시간에 뜻이 없다는 것 / 이벤트 루프, 마이크로태스크 큐, async/await, 프로미스, try/catch/finally, DOMException, localStorage 개념에서 다루는 것(개념 이름은 각 `meta.title`의 `:` 앞) / 책 범위 밖의 주제이고 IndexedDB, 타이머, console은 ECMAScript가 아니라 브라우저가 제공하는 API라는 것.
    - references: 2절의 "참고 링크".
  - `tables.ts`: `resultRows`(6행), `waitRows`(11행): `{ code, kind, result }`, `endRows`(11행): `{ code, event, error, keys }`. 값은 부록 그대로다.
  - 표의 이름(aria-label)과 열 머리: `예제 결과 표`(예제 / 출력 / 이유), `기다린 것과 다음 put 표`(두 `put` 사이의 코드 / 이어 준 것 / 다음 `put`), `트랜잭션이 끝나는 방식 표`(트랜잭션에서 한 일 / 이벤트 / `tx.error` / 남은 키). 모두 `Wide`와 가로 스크롤 영역으로 감싼다.
- 이유: IndexedDB는 준비 코드가 길어 예제마다 되풀이하면 핵심이 묻힌다. 실행기가 이미 `.js` 리소스를 받으므로 공통 코드를 바꾸지 않고 파일 하나로 뺀다. 시간으로 순서를 정하는 대신, 예제 3은 요청을 스스로 이어 가다가 타이머가 끝났다는 표시를 보고 멈추게 한다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t indexed-db` 6개를 연속 세 번 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/indexed-db/content.mdx`
- 변경:
  - 도입: 예제 1의 상황. 한 문장 답(트랜잭션은 만든 직후와 자기 요청의 이벤트를 전달하는 동안에만 요청을 받는데, 타이머 콜백은 둘 다 아니다). 먼저 저장한 값은 남는다. IndexedDB, 저장소, 트랜잭션, 요청, 커밋을 나오는 자리에서 한 구절로 풀이한다. IndexedDB가 브라우저의 API임을 밝힌다. 첫 문단에 별표를 쓰지 않는다.
  - `## 동작 원리`
    1. `### 요청의 결과는 이벤트로 온다` — `put`은 요청을 돌려주고 결과는 나중에 `success`나 `error` 이벤트로 온다(확인용 `order`). `db.js` 전문과 함수 네 개의 풀이(저장소는 처음 열 때 `upgradeneeded` 이벤트에서 만든다. `result`와 `done`은 만들자마자 부른다. `done`은 되돌려져도 거부하지 않는다. 확인용 `reversed`·`bothFirst`. `promise`·`async-await` 링크). `localStorage`와 달리 동기로 읽지 않는다(`local-storage` 링크).
    2. `### 트랜잭션은 active일 때만 요청을 받는다` — 네 상태의 풀이, 표준 인용 1개(부록), 예제 1·3. 끝나지 않았어도 실패한다. 메서드마다 다른 오류 이름(확인용 `aliveObjectStore`, `dom-exception` 링크).
    3. `### 만든 뒤 마이크로태스크가 모두 끝나면 inactive가 된다` — 체크포인트의 순서(`microtask-queue`·`event-loop` 링크), 확인용 `sameTask`.
    4. `### 요청의 이벤트를 전달하는 동안 다시 active가 된다` — 단계 네 개, 예제 2, 확인용 `listeners`, 기다린 것 표(11행), 확인용 `staleOwn`. `Promise.all`은 마지막에 끝난 것이 정한다.
    5. `### 남은 요청이 없으면 저절로 커밋한다` — `success`와 `complete`의 차이(확인용 `order`), `done(tx)`를 먼저 불러 두는 이유(확인용 `lateDone`).
    6. `### 코드의 예외는 되돌리지 않고, 처리하지 않은 요청의 실패는 되돌린다` — 예제 4·5, 끝나는 방식 표(11행), `commit()`을 직접 부른 뒤에는 규칙이 달라지며 다루지 않는다는 한 문장, `abort()`를 부를 수 있는 때(확인용 `two`), `error-handling` 링크.
    7. `### 기다릴 일을 먼저 끝내고 트랜잭션을 만든다` — 예제 6(확인용 `earlySameTask`), 확인용 `fixWait`·`lost`·`recheck`·`recheckObj`·`queue`.
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 7개.
  - `## 예제` 머리: Chromium 실행, `'use strict'`를 붙여도 같음, 예제마다 빈 데이터베이스에서 시작, `db.js`의 함수를 쓴다, 출력 줄과 행 번호의 뜻. 6개 각각 코드 블록 + PredictQuiz(부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(18개 전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "`await`하면 트랜잭션이 끝난다"나 "`await`해도 된다"로 일반화하지 않고, 이어지는 때 `active`인지로 쓴다("이미 끝난 프로미스를 기다리면 된다"도 반례가 있다). "커밋돼서 실패한다"고 쓰지 않는다. "태스크가 끝나면 `inactive`"라고 쓰지 않는다(체크포인트). "트랜잭션이니까 모두 되거나 모두 안 된다"를 코드의 예외까지 넓혀 쓰지 않는다. "`catch`로 잡으면 되돌리지 않는다"를 코드의 예외와 요청의 실패에 같이 쓰지 않는다. 리스너가 바로 던진 예외와 async 함수의 예외를 나눈다(async 리스너는 뒤쪽이다). 예제 6을 "겹쳐서 취소됐다"로 설명하지 않는다. `abort()`가 언제나 된다고 쓰지 않는다. `success`를 "저장 완료"로 쓰지 않는다. "먼저 기다리면 안전하다"로 끝내지 않고 읽은 값이 낡는 경우를 함께 적는다. `wait(0)`의 `Promise.all` 결과를 주장하지 않는다. "타이머 뒤에는 이 트랜잭션을 영영 쓸 수 없다"고 쓰지 않는다(예제 3). 표에서 `null`이 값 `null`임을 밝힌다.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 8개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. 두 페이지 연결
- 대상: `app/concepts/microtask-queue/{content.mdx,meta.ts}`, `app/concepts/local-storage/{content.mdx,meta.ts,concept.test.ts}`
- 변경:
  - `microtask-queue/content.mdx:124`의 "…IndexedDB 트랜잭션 정리 같은 단계는 다루지 않습니다."를 "…거부 알림 같은 단계는 다루지 않습니다."로 고치고, 같은 문단의 `requestAnimationFrame` 문장 바로 뒤에 "마이크로태스크를 모두 실행한 뒤 IndexedDB 트랜잭션을 정리하는 단계는 [IndexedDB](/concepts/indexed-db)에서 다룹니다."를 더한다. 앞자리에 끼우면 바로 뒤 문장의 "정리 단계"(스크립트 실행 뒤의 정리)를 잘못 읽게 된다. `meta.ts:118`에서 "IndexedDB 트랜잭션 정리"를 빼고 `:119` 끝에 "IndexedDB 트랜잭션을 정리하는 단계는 IndexedDB 개념에서 다룹니다."를 더한다. `related`에 더한다.
  - `local-storage/content.mdx`의 "쿠키는 …에서 다룹니다." 뒤에 "IndexedDB의 트랜잭션은 [IndexedDB](/concepts/indexed-db)에서 다룹니다."를 더한다. `simplifications`에도 쿠키 항목 뒤에 새 항목으로 더하고(쿠키 항목은 `document-cookie/concept.test.ts`가 원문 그대로 고정한다), `related`와 테스트의 "7개"를 8개로 고친다. 제외 목록 11개는 그대로 둔다(새 페이지는 IndexedDB의 일부만 다룬다).
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다. `structured-clone`은 새 페이지가 복제 규칙을 다루지 않아 연결하지 않는다.
- 주의사항: `reviewedAt`, 예제, 표, 다른 문장은 바꾸지 않는다.
- 완료 조건: `npx vitest run app/concepts/microtask-queue app/concepts/local-storage tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/indexed-db/concept.test.ts`(`window-post-message/concept.test.ts` 형식)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·정답·배제 문장 대조 / 부록의 치환을 실행한 모델 18개의 출력 = 부록 출력, 실제와 다르고 예제 안에서 서로 겹치지 않음 / strict 접두 동일 / 기다린 것 표 11행과 끝나는 방식 표 11행을 실행해 대조 / 확인용 코드를 실행해 본문 문장과 대조 / 절·퀴즈·오해의 제목 / 규칙 문장 고정 / 표준 인용 / 행 번호 / 제외 목록 = simplifications / 두 연결 페이지의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 동시 실행 수를 8 이하로 둔다. 실행마다 새 컨텍스트를 쓴다(데이터베이스가 섞이지 않게). 예외 행은 전역 `error`와 `unhandledrejection` 이벤트를 취소하고 실행한다. 고정 시간 대신 결과가 나올 때까지 기다린다.
- 완료 조건: `npx vitest run app/concepts/indexed-db`를 연속 세 번, 다른 브라우저 테스트와 함께 세 번 통과. 표의 한 칸, 본문의 값 하나, 규칙 문장 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx`, `concepts.test.ts`, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 137→138, 132 이상 순위 +1, 새 pager 블록(132/138, 이전 `/concepts/async-await`, 다음 `/concepts/error-handling`)과 이웃 두 블록의 href 갱신, 새 페이지의 표 region 3개와 `<details>` 6개, a11y·반응형 케이스 "IndexedDB"
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: 고친 순위를 order 정렬로 다시 계산해 모두 대조한다. 마지막 개념은 그대로이고 순위만 바뀐다.
- 완료 조건: `npx vitest run app/components app/lib` 통과, 순위 대조 불일치 0.

### 6. 전체 검증과 브라우저 확인
- 대상: 저장소 전체
- 변경: 없음(검증만). 로드맵 16의 5번 상태와 진행 기록은 승인 뒤 마무리 때 고친다. `.gitignore`는 사용자 변경이라 커밋에 넣지 않는다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절의 명령이 모두 통과하고 브라우저 시나리오를 확인한다.

## 4. 검증 방법
- 정적·단위: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`(단위 테스트는 셋으로 나눠 동시에)
- e2e: `npx playwright test tests/e2e/navigation.spec.ts` 뒤에 `npx playwright test -g "indexed-db|IndexedDB|마이크로태스크 큐|localStorage|홈 학습 순서 보기"`(차례로, 공통 코드를 바꾸지 않으므로 관련 범위만)
- 브라우저: 데스크톱과 375px 다크에서 `/concepts/indexed-db`를 열어 (1) 퀴즈 6개의 정답·오답 판정, (2) 표 3개가 자기 영역 안에서만 가로로 스크롤되고 페이지는 넘치지 않음, (3) 제목이 넘치지 않음, (4) 이전/다음이 async/await와 try/catch/finally, (5) 연결한 두 페이지의 새 링크를 확인한다.

## 부록: 원문과 실행 결과

원본은 `/private/tmp/claude-502/s/454145310216/scratchpad/idb/data.mjs`이고, 아래는 그 파일에서 그대로 뽑았다. 구현할 때도 이 파일에서 뽑는다.

### 도우미 파일 `db.js`(모든 예제가 `/db.js`로 불러온다)
```js
// 요청의 결과를 프로미스로 바꾼다. 요청하자마자 부른다
function result(request) {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result));
    request.addEventListener('error', () => reject(request.error));
  });
}

// 트랜잭션이 끝난 방식을 준다. 되돌려져도 거부하지 않는다
function done(tx) {
  return new Promise((resolve) => {
    tx.addEventListener('complete', () => resolve('complete'));
    tx.addEventListener('abort', () => resolve('abort'));
  });
}

// 저장소 s가 있는 데이터베이스를 연다
function openDB() {
  const request = indexedDB.open('db', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('s');
  return result(request);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
```

### 예제와 모델

#### 예제 1: 기다린 뒤에 put하기 (`timer.html`)
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script src="/db.js"></script>
</head>
<body>
<script>
async function main() {
  const db = await openDB();
  const tx = db.transaction('s', 'readwrite');
  const store = tx.objectStore('s');
  store.put('하나', 'a');
  await wait(0);
  try {
    store.put('둘', 'b');
    console.log('오류 없음');
  } catch (e) {
    console.log(e.name);
  }
  const read = db.transaction('s').objectStore('s');
  console.log(await result(read.get('a')), await result(read.get('b')));
}
main();
</script>
</body>
</html>
```
출력:
- `TransactionInactiveError`
- `하나 undefined`

퀴즈: a와 b를 읽은 마지막 줄의 출력은 무엇일까요? 선택지: 1) `undefined undefined` · 2) `하나 undefined` · 3) `하나 둘` · 4) `undefined 둘` — 정답 2

모델(치환 → 출력):
- 1A "오류가 나면 앞의 put도 되돌린다": "store.put('하나', 'a');" → "" → `TransactionInactiveError | undefined undefined`
- 1B "await하는 동안 트랜잭션이 기다려 준다": "await wait(0);" → "" → `오류 없음 | 하나 둘`
- 1C "늦은 put은 오류 없이 버려진다": "store.put('둘', 'b');" → "" → `오류 없음 | 하나 undefined`

#### 예제 2: await해도 이어지는 경우 (`awaits.html`)
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script src="/db.js"></script>
</head>
<body>
<script>
async function main() {
  const db = await openDB();
  const tx = db.transaction('s', 'readwrite');
  const store = tx.objectStore('s');
  const end = done(tx);
  await null;
  store.put('하나', 'a');
  const a = await result(store.get('a'));
  store.put(a + ' 둘', 'b');
  const b = await result(store.get('b'));
  for (let i = 0; i < 100; i++) await null;
  store.put(b + ' 셋', 'c');
  console.log(await end);
  const read = db.transaction('s').objectStore('s');
  console.log(JSON.stringify(await result(read.getAll())));
}
main();
</script>
</body>
</html>
```
출력:
- `complete`
- `["하나","하나 둘","하나 둘 셋"]`

퀴즈: 마지막에 남은 값은 무엇일까요? 선택지: 1) `[]` · 2) `["하나"]` · 3) `["하나","하나 둘"]` · 4) `["하나","하나 둘","하나 둘 셋"]` — 정답 4

모델(치환 → 출력):
- 2A "await를 쓰면 그 뒤의 put은 저장되지 않는다": "store.put('하나', 'a');" → "", "store.put(a + ' 둘', 'b');" → "", "store.put(b + ' 셋', 'c');" → "" → `complete | []`
- 2B "요청의 결과를 await한 뒤의 put은 저장되지 않는다": "store.put(a + ' 둘', 'b');" → "", "store.put(b + ' 셋', 'c');" → "" → `complete | ["하나"]`
- 2C "마이크로태스크를 여러 번 거친 뒤의 put은 저장되지 않는다": "store.put(b + ' 셋', 'c');" → "" → `complete | ["하나","하나 둘"]`

#### 예제 3: 아직 끝나지 않은 트랜잭션 (`alive.html`)
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script src="/db.js"></script>
</head>
<body>
<script>
async function main() {
  const db = await openDB();
  const tx = db.transaction('s', 'readwrite');
  const store = tx.objectStore('s');
  let state = '진행 중';
  const end = done(tx).then((how) => { state = how; });
  let fired = false;
  function repeat() {
    if (!fired) store.get('a').onsuccess = repeat;
    else store.put('요청 안', 'b');
  }
  repeat();
  await wait(20);
  try {
    store.put('타이머 안', 'a');
  } catch (e) {
    console.log(state, e.name);
  }
  fired = true;
  await end;
  const read = db.transaction('s').objectStore('s');
  console.log(state, JSON.stringify(await result(read.getAll())));
}
main();
</script>
</body>
</html>
```
출력:
- `진행 중 TransactionInactiveError`
- `complete ["요청 안"]`

퀴즈: 타이머가 끝난 직후의 첫 줄은 무엇일까요? 선택지: 1) `진행 중 TransactionInactiveError` · 2) `complete TransactionInactiveError` · 3) `오류가 없어 이 줄이 찍히지 않는다` · 4) `abort TransactionInactiveError` — 정답 1

모델(치환 → 출력):
- 3A "트랜잭션이 끝났기 때문에 오류가 난다": "repeat();\n  await wait(20);" → "await wait(20);" → `complete TransactionInactiveError | complete []`
- 3B "끝나지 않았으면 언제든 put할 수 있다": "  if (!fired) store" → "  if (fired) store.put('타이머 안', 'a');\n    if (!fired) store", "store.put('타이머 안', 'a');\n  } catch" → "} catch" → `complete ["타이머 안","요청 안"]`
- 3C "타이머가 한 번 지나면 요청의 이벤트 안에서도 put이 예외를 던진다": `else store.put('요청 안', 'b');` → `else { addEventListener('error', (e) => e.preventDefault()); throw new DOMException('', 'TransactionInactiveError'); }` → `진행 중 TransactionInactiveError | abort []`

#### 예제 4: 예외가 났을 때 앞의 put (`undo.html`)
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script src="/db.js"></script>
</head>
<body>
<script>
async function main() {
  const db = await openDB();
  async function move(undo) {
    const tx = db.transaction('s', 'readwrite');
    const end = done(tx);
    try {
      const key = await result(tx.objectStore('s').put('새 값', 'a'));
      throw new Error(key + ' 다음에 실패');
    } catch (e) {
      if (undo) tx.abort();
      console.log(e.message, await end);
    }
    const after = db.transaction('s', 'readwrite').objectStore('s');
    console.log(await result(after.get('a')));
    after.clear();
  }
  await move(false);
  await move(true);
}
main();
</script>
</body>
</html>
```
출력:
- `a 다음에 실패 complete`
- `새 값`
- `a 다음에 실패 abort`
- `undefined`

퀴즈: 예외가 난 뒤 a에 남은 값은 차례로 무엇일까요? 선택지: 1) `undefined, undefined` · 2) `새 값, 새 값` · 3) `새 값, undefined` · 4) `undefined, 새 값` — 정답 3

모델(치환 → 출력):
- 4A "예외가 나면 저절로 되돌린다": "if (undo) tx" → "tx" → `a 다음에 실패 abort | undefined | a 다음에 실패 abort | undefined`
- 4B "success가 온 put은 abort()로 되돌릴 수 없다": "if (undo) tx.abort();" → "" → `a 다음에 실패 complete | 새 값 | a 다음에 실패 complete | 새 값`
- 4C "abort()해도 이미 success가 온 값은 남는다": "await result(after.get('a'))" → "'새 값'" → `a 다음에 실패 complete | 새 값 | a 다음에 실패 abort | 새 값`

#### 예제 5: catch로 잡은 요청의 오류 (`caught.html`)
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script src="/db.js"></script>
</head>
<body>
<script>
async function main() {
  const db = await openDB();
  async function add(prevent) {
    const tx = db.transaction('s', 'readwrite');
    const end = done(tx);
    const store = tx.objectStore('s');
    store.put('처음', 'a');
    const request = store.add('또', 'a');
    request.addEventListener('error', (e) => {
      if (prevent) e.preventDefault();
    });
    try {
      await result(request);
    } catch (e) {
      console.log(e.name, await end);
    }
    const read = db.transaction('s').objectStore('s');
    console.log(await result(read.get('a')));
  }
  await add(false);
  await add(true);
}
main();
</script>
</body>
</html>
```
출력:
- `ConstraintError abort`
- `undefined`
- `ConstraintError complete`
- `처음`

퀴즈: 트랜잭션이 끝난 방식은 차례로 무엇일까요? 선택지: 1) `complete, complete` · 2) `abort, complete` · 3) `abort, abort` · 4) `complete, abort` — 정답 2

모델(치환 → 출력):
- 5A "catch로 잡으면 트랜잭션은 그대로 커밋된다": "if (prevent) e" → "e" → `ConstraintError complete | 처음 | ConstraintError complete | 처음`
- 5B "요청이 실패하면 preventDefault()와 상관없이 되돌린다": "if (prevent) e.preventDefault();" → "" → `ConstraintError abort | undefined | ConstraintError abort | undefined`
- 5C "abort 이벤트가 와도 실패한 요청만 취소된다": "await result(read.get('a'))" → "'처음'" → `ConstraintError abort | 처음 | ConstraintError complete | 처음`
- 5D "add는 같은 키의 값을 바꾼다": "store.add(" → "store.put(" → `또 | 또`

#### 예제 6: 미리 만들어 둔 트랜잭션 (`early.html`)
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<script src="/db.js"></script>
</head>
<body>
<script>
async function main() {
  const db = await openDB();
  const write = db.transaction('s', 'readwrite');
  const early = db.transaction('s').objectStore('s');
  write.objectStore('s').put('하나', 'a');
  console.log(await done(write));
  try {
    console.log(await result(early.get('a')));
  } catch (e) {
    console.log(e.name);
  }
  const late = db.transaction('s').objectStore('s');
  console.log(await result(late.get('a')));
}
main();
</script>
</body>
</html>
```
출력:
- `complete`
- `TransactionInactiveError`
- `하나`

퀴즈: 미리 만들어 둔 트랜잭션으로 읽은 결과는 무엇일까요? 선택지: 1) `하나` · 2) `undefined` · 3) `TransactionInactiveError` · 4) `읽기가 끝나지 않는다` — 정답 3

모델(치환 → 출력):
- 6A "트랜잭션은 처음 쓸 때 시작하므로 미리 만들어도 된다": "early.get('a')" → "db.transaction('s').objectStore('s').get('a')" → `complete | 하나 | 하나`
- 6B "만든 때의 상태를 읽어 undefined가 나온다": "await result(early.get('a'))" → "undefined" → `complete | undefined | 하나`

### 표의 데이터
`waitRows`(기다린 코드 / 이어 준 것 / 다음 `put`). 실행기: `const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const L=[];store.put('하나','a');…;try{store.put('둘','b');L.push('성공')}catch(e){L.push(e.name)}await end;return L[0]`
- `(기다리지 않음)` / 없음 / `성공`
- `await null` / 마이크로태스크 / `성공`
- `for (let i = 0; i < 100; i++) await null` / 마이크로태스크 / `성공`
- `await new Promise((r) => queueMicrotask(r))` / 마이크로태스크 / `성공`
- `await result(store.get('a'))` / 이 트랜잭션의 요청 / `성공`
- `await Promise.all([result(store.get('a')), result(store.get('x'))])` / 이 트랜잭션의 요청 / `성공`
- `await result(store.get('a')).then(() => wait(0))` / 요청 뒤의 타이머 / `TransactionInactiveError`
- `await wait(0)` / 타이머 / `TransactionInactiveError`
- `await fetch('/data.json')` / 네트워크 응답 / `TransactionInactiveError`
- `await new Blob(['x']).text()` / Blob 읽기 / `TransactionInactiveError`
- `await result(db.transaction('s').objectStore('s').get('a'))` / 다른 트랜잭션의 요청 / `TransactionInactiveError`

`endRows`(트랜잭션에서 한 일 / 이벤트 / `tx.error` / 남은 키). 실행기: `const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const L=[];for(const t of ['error','unhandledrejection'])addEventListener(t,e=>e.preventDefault());try{…;}catch(e){}const how=await end;return [how,tx.error===null?'null':tx.error.name,(await result(db.transaction('s').objectStore('s').getAllKeys())).join(',')||'없음'].join(' ')`
- `(요청 없음)` / `complete` / `null` / 없음
- `store.put(1, 'a')` / `complete` / `null` / a
- `store.put(1, 'a'); tx.commit()` / `complete` / `null` / a
- `store.put(1, 'a'); throw new Error('x')` / `complete` / `null` / a
- `store.put(1, 'a'); store.put(() => 1, 'b')` / `complete` / `null` / a
- `store.put(1, 'a').onsuccess = () => { throw new Error('x') }` / `abort` / `AbortError` / 없음
- `store.put(1, 'a').onsuccess = async () => { throw new Error('x') }` / `complete` / `null` / a
- `store.put(1, 'a'); tx.abort()` / `abort` / `null` / 없음
- `await result(store.put(1, 'a')); tx.abort()` / `abort` / `null` / 없음
- `store.put(1, 'a'); store.add(2, 'a')` / `abort` / `ConstraintError` / 없음
- `store.put(1, 'a'); store.add(2, 'a').onerror = (e) => e.preventDefault()` / `complete` / `null` / a

### 확인용 코드(`db.js`를 불러온 문서에서 돌리는 async 함수의 본문)
```js
order: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const l=[];tx.addEventListener('complete',()=>l.push('complete'));store.put(1,'a').onsuccess=()=>l.push('success');l.push('다음 줄');await Promise.resolve().then(()=>l.push('마이크로태스크'));await done(tx);return l.join(', ')
→ 다음 줄, 마이크로태스크, success, complete
reversed: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const q1=store.put(1,'a'),q2=store.put(2,'b');await result(q2);return await Promise.race([result(q1),wait(200).then(()=>'오지 않음')])
→ 오지 않음
bothFirst: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const p1=result(store.put(1,'a')),p2=result(store.put(2,'b'));await p2;return await Promise.race([p1,wait(200).then(()=>'오지 않음')])
→ a
lateDone: const db=await openDB();const tx=db.transaction('s','readwrite');tx.objectStore('s').put(1,'a');await wait(100);return await Promise.race([done(tx),wait(100).then(()=>'오지 않음')])
→ 오지 않음
aliveObjectStore: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');let stop=false;const keep=()=>{if(!stop)store.get('x').onsuccess=keep};keep();await wait(50);let o;try{tx.objectStore('s');o='성공'}catch(e){o=e.name}stop=true;await done(tx);let p;try{tx.objectStore('s');p='성공'}catch(e){p=e.name}let q;try{store.put(1,'b');q='성공'}catch(e){q=e.name}let a;try{tx.abort();a='성공'}catch(e){a=e.name}return [o,p,q,a].join(' ')
→ 성공 InvalidStateError TransactionInactiveError InvalidStateError
sameTask: const db=await openDB();const l=[];let tx;const t=(n)=>{try{tx.objectStore('s').put(1,n);l.push(n+' 성공')}catch(e){l.push(n+' '+e.name)}};const c=new MessageChannel();c.port1.addEventListener('message',()=>{tx=db.transaction('s','readwrite');t('첫째');Promise.resolve().then(()=>t('마이크로태스크'))});c.port1.addEventListener('message',()=>t('둘째'));c.port1.start();c.port2.postMessage(1);await wait(100);return l.join(', ')
→ 첫째 성공, 마이크로태스크 성공, 둘째 TransactionInactiveError
listeners: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const l=[];const q=store.put(1,'a');const t=(n)=>{try{store.put(1,n);l.push(n+' 성공')}catch(e){l.push(n+' '+e.name)}};q.addEventListener('success',()=>{t('첫째');Promise.resolve().then(()=>t('마이크로태스크'))});q.addEventListener('success',()=>t('둘째'));q.addEventListener('success',()=>setTimeout(()=>t('타이머')));await wait(150);return l.join(', ')
→ 첫째 성공, 마이크로태스크 성공, 둘째 성공, 타이머 TransactionInactiveError
staleOwn: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const p=result(store.put(1,'a'));await wait(100);await p;return t(()=>store.put(1,'b'))
→ TransactionInactiveError
two: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);store.put(1,'a');await end;const l=[t(()=>store.put(1,'b')),t(()=>tx.abort())];return l.join(' ')+' '+JSON.stringify(await result(db.transaction('s').objectStore('s').getAllKeys()))
→ TransactionInactiveError InvalidStateError ["a"]
aliveAbort: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);store.put(1,'b');const again=()=>{store.get('a').onsuccess=again};again();await wait(20);const l=[t(()=>store.put(1,'a')),t(()=>tx.abort())];return [...l,await end,JSON.stringify(await result(db.transaction('s').objectStore('s').getAllKeys()))].join(' ')
→ TransactionInactiveError 성공 abort []
abortPending: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const l=[];const q1=store.put(1,'a'),q2=store.put(2,'b');for(const q of [q1,q2])q.addEventListener('error',(e)=>e.preventDefault());const p=[result(q1),result(q2)];tx.abort();for(const x of p)await x.catch((e)=>l.push(e.name));return [...l,await end].join(' ')
→ AbortError AbortError abort
failOthers: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const l=[];const p=[store.put(1,'a'),store.add(2,'a'),store.put(3,'c')].map(result);for(const x of p)await x.then((v)=>l.push(v),(e)=>l.push(e.name));return [...l,await end].join(' ')
→ a ConstraintError AbortError abort
commitThrow: addEventListener('error',e=>e.preventDefault());const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);store.put(1,'a').onsuccess=()=>{throw new Error('x')};tx.commit();return await end
→ complete
commitPrevent: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);store.put(1,'a');store.add(2,'a').onerror=(e)=>e.preventDefault();tx.commit();return await end
→ abort
earlySameTask: const db=await openDB();const w=db.transaction('s','readwrite');const early=db.transaction('s').objectStore('s');w.objectStore('s').put('하나','a');return await result(early.get('a'))
→ 하나
earlyState: const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const db=await openDB();const w=db.transaction('s','readwrite');const etx=db.transaction('s');const early=etx.objectStore('s');w.objectStore('s').put('하나','a');let how='끝나지 않음';done(etx).then((x)=>how=x);await done(w);const a=t(()=>early.get('a'));await wait(100);return [a,how,t(()=>etx.objectStore('s'))].join(' ')
→ TransactionInactiveError complete InvalidStateError
fixWait: const db=await openDB();await wait(0);const tx=db.transaction('s','readwrite');const s=tx.objectStore('s');s.put('하나','a');s.put('둘','b');return await done(tx)+' '+JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))
→ complete ["하나","둘"]
lost: const db=await openDB();await result(db.transaction('s','readwrite').objectStore('s').put(0,'n'));const add=async()=>{const v=await result(db.transaction('s').objectStore('s').get('n'));await wait(0);const tx=db.transaction('s','readwrite');tx.objectStore('s').put(v+1,'n');await done(tx)};await Promise.all([add(),add()]);const bad=await result(db.transaction('s').objectStore('s').get('n'));const good=async()=>{await wait(0);const tx=db.transaction('s','readwrite');const s=tx.objectStore('s');s.put(await result(s.get('n'))+1,'n');await done(tx)};await Promise.all([good(),good()]);return bad+' '+(await result(db.transaction('s').objectStore('s').get('n'))-bad)
→ 1 2
recheck: const db=await openDB();const one=()=>db.transaction('s').objectStore('s');await result(db.transaction('s','readwrite').objectStore('s').put('원본','n'));const v=await result(one().get('n'));await wait(0);await result(db.transaction('s','readwrite').objectStore('s').put('다른 코드','n'));const tx=db.transaction('s','readwrite');const s=tx.objectStore('s');if(await result(s.get('n'))===v)s.put(v+' 수정','n');await done(tx);return await result(one().get('n'))
→ 다른 코드
recheckObj: const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');store.put({n:1},'a');await done(tx);const get=()=>result(db.transaction('s').objectStore('s').get('a'));const a=await get(),b=await get();return (a===b)+' '+(a.n===b.n)
→ false true
queue: const db=await openDB();const l=[];const A=db.transaction('s','readwrite'),B=db.transaction('s','readwrite');A.oncomplete=()=>l.push('A complete');B.objectStore('s').put('B','k').onsuccess=()=>l.push('B put');B.oncomplete=()=>l.push('B complete');const a=A.objectStore('s');a.put('A','k').onsuccess=()=>{l.push('A put');a.get('k').onsuccess=()=>l.push('A get')};await done(B);return l.join(', ')
→ A put, A get, A complete, B put, B complete
snap: const db=await openDB();const o={n:1};const tx=db.transaction('s','readwrite');tx.objectStore('s').put(o,'a');o.n=2;await done(tx);const v=await result(db.transaction('s').objectStore('s').get('a'));return v.n+' '+(v===o)
→ 1 false
```

### 규칙을 확인하는 코드 14개(본문에 결과 값은 적지 않는다)

```js
// error 이벤트를 전달하는 동안 active다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=(e)=>{e.preventDefault();l.push(t(()=>store.put(3,'c')))};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ 성공 complete [1,3]
// error 리스너가 바로 던진 예외는 취소했어도 되돌린다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=(e)=>{e.preventDefault();throw new Error('x')};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ abort []
// async error 리스너라도 취소하지 않으면 되돌린다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=async()=>{throw new Error('x')};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ abort []
// 취소한 뒤 async 리스너가 던진 예외는 되돌리지 않는다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=async(e)=>{e.preventDefault();throw new Error('x')};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ complete [1]
// success 리스너에서 abort()를 부르면 커밋하지 않는다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a').onsuccess=()=>tx.abort();const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ abort []
// committing이면 abort()가 InvalidStateError다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');tx.commit();l.push(t(()=>tx.abort()));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ InvalidStateError complete [1]
// abort()는 앞서 커밋한 값을 되돌리지 않는다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put('전','a');await end;const tx2=db.transaction('s','readwrite');const end2=done(tx2);tx2.objectStore('s').put('후','a');tx2.abort();l.push(await end2);const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ abort complete ["전"]
// 복제할 수 없는 값은 요청 없이 DataCloneError다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');l.push(t(()=>store.put(()=>1,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ DataCloneError complete [1]
// complete여도 예외를 던진 put은 저장되지 않는다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');await wait(0);l.push(t(()=>store.put(2,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ TransactionInactiveError complete [1]
// Promise.all에서 타이머가 마지막이면 실패한다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');const q=result(store.get('a'));await Promise.all([q,q.then(()=>wait(0))]);l.push(t(()=>store.put(2,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ TransactionInactiveError complete [1]
// Promise.all에서 요청이 마지막이면 성공한다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];let fired=false;const last=new Promise((r)=>{const again=()=>{if(fired)r();else store.get('a').onsuccess=again};again()});await Promise.all([last,wait(20).then(()=>{fired=true})]);l.push(t(()=>store.put(2,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')
→ 성공 complete [2]
// 되돌려진 뒤에 오는 error 이벤트에서는 active가 아니다
const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a').onerror=()=>l.push(t(()=>store.put(2,'b')));tx.abort();await wait(50);const how=await end;return [...l,how].join(' ')
→ TransactionInactiveError abort
// 되돌려져 거부된 프로미스를 잡지 않으면 처리되지 않은 거부가 된다
const l=[];addEventListener('unhandledrejection',(e)=>{e.preventDefault();l.push(e.reason.name)});const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);result(store.put(1,'a'));tx.abort();await end;await wait(50);return l.join(' ')
→ AbortError
// upgradeneeded는 데이터베이스가 없거나 버전이 더 높을 때 일어난다
const l=[];const o=(v)=>{const q=indexedDB.open('u',v);q.onupgradeneeded=(e)=>l.push(e.oldVersion+'→'+e.newVersion);return result(q).then((d)=>d.close())};await o(1);await o(1);l.push('같은 버전');await o(2);return l.join(' ')
→ 0→1 같은 버전 1→2
```

### 표준 인용 1개
> No requests can be made against the transaction when it is in this state.

(IndexedDB 2.7.1절, `inactive` 상태의 설명)

### 흔한 오해 4개
1. "트랜잭션 안에서는 `await`를 쓸 수 없다" — `await` 뒤의 코드가 트랜잭션이 `active`인 동안 이어지면 계속 쓸 수 있다. 그 트랜잭션의 요청이 끝나기를 기다린 경우가 그렇다. 타이머나 네트워크 응답을 기다린 뒤에는 쓸 수 없다(예제 1·2).
2. "트랜잭션이 이미 커밋됐기 때문에 오류가 난다" — 아직 끝나지 않은 트랜잭션도 `active`가 아니면 같은 오류가 난다(예제 3).
3. "트랜잭션 안에서 예외가 나면 앞의 변경은 저절로 취소된다" — 코드에서 던진 예외만으로는 되돌리지 않는다. `abort()`를 불러야 한다. 요청의 리스너가 바로 던진 예외는 다르다(예제 4, "코드의 예외는 되돌리지 않고, 처리하지 않은 요청의 실패는 되돌린다" 절의 표).
4. "`catch`로 잡았으니 트랜잭션은 계속된다" — 요청의 실패는 `error` 이벤트에서 `preventDefault()`를 부르지 않으면 트랜잭션을 되돌린다(예제 5).

## 변경 이력

- 2026-12-30 (본문 대조, 승인 조건 변화 없음): 이벤트를 전달하는 단계 네 개를 `success` 이벤트이고 리스너가 예외를 던지지 않을 때로 한정했다. 확인용 `abortLate`는 `two`와 같은 것을 보여 뺐다(확인용 코드 19개). 예제 6이 저장소가 겹쳐서 취소된 것이 아니라는 말을 본문에 넣었다. 모델 전제 문구의 API 이름을 코드로 적었다 — 단계 2
- 2026-12-30 (리뷰 High 1건, Medium 3건, Low 9건, 승인 조건 변화 없음):
  - 배제 문장의 전제에서 그 출력이 나오게 고쳤다. 모델 2A·2B·2C는 "저장되지 않는다"로, 3C는 "예외를 던진다"로 바꾸고 3C의 출력을 `abort []`로 고쳤다(리스너의 예외는 되돌린다) — 단계 2·4
  - `success` 이벤트를 전달하는 단계를, 리스너가 예외를 던지거나 `abort()`를 부르지 않을 때로 한정했다. `'complete'`는 커밋됐다는 뜻이고 모든 `put`이 저장됐다는 뜻이 아니라고 적었다 — 단계 2
  - `async` `error` 리스너, `put`의 결과가 키라는 것, `DataCloneError` 행의 풀이, `inactive`의 풀이, 예제 6의 "다른 일", `recheck`의 순서, 쓰기 트랜잭션의 뜻을 바로잡거나 더했다 — 단계 1·2
  - 값 없이 규칙만 적은 문장을 확인하는 코드 11개와 퀴즈 해설 고정을 테스트에 더했다 — 단계 4
- 2026-12-30 (외부 점검 6건과 구조 참고 2건, 모두 재현해 확인, 승인 조건 변화 없음):
  - 되돌려질 때 끝나지 않은 요청이 `AbortError`를 담은 `error` 이벤트를 받는다는 문단을 더했다(확인용 `abortPending`·`failOthers`). 이 이벤트에서는 `active`가 되지 않으므로, "`error` 이벤트를 전달하는 동안 `active`"를 요청이 실패해서 온 경우로 한정했다 — 단계 2·4
  - 목표와 흔한 오해의 "커밋이 아니라 상태"를 "커밋 여부가 아니라 `active`인지"로 고쳤다 — 단계 1·2
  - 오류는 메서드와 상태의 조합으로 정해진다고 고치고, 요청이 남아 `inactive`인 동안에는 타이머 뒤에서도 `abort()`가 된다는 것을 더했다(확인용 `aliveAbort`) — 단계 2·4
  - `await wait(0)` 뒤의 코드는 타이머 콜백이 아니라 그 뒤의 마이크로태스크에서 이어진다고 풀었다 — 단계 1·2
  - `upgradeneeded`가 일어나는 조건을 적고, 예제 4의 변수 `read`를 `after`로 바꿨다(출력 같음) — 단계 1·2
  - 선행 개념에 `promise`를 더했다(`db.js`가 `new Promise`를 쓴다). `try...catch`는 뒤 순서 개념을 링크로 가리키는 기존 방식이라 그대로 두었다. 확인용 코드는 22개, 규칙은 14개다 — 단계 1·4
- 2026-12-30 (재검토 1건, 승인 조건 변화 없음): 흔한 오해 셋째가 화면에 보이지 않는 표 이름("트랜잭션이 끝나는 방식 표")을 가리켜, 표가 있는 절의 제목으로 바꿨다. 본문(`content.mdx`)의 표에 캡션을 붙인 페이지가 없어(시뮬레이터 부품에만 있다) 캡션은 더하지 않았다 — 단계 2·4

## 구현 진행

- baseline (2026-12-30, `ee4e94f`): lint·format·typecheck 오류 0(새로 실행) / 단위 테스트 10,931개·test:build 1,037개·e2e 46개는 같은 코드인 직전 작업에서 통과(그 뒤 바뀐 코드는 검토일과 문서뿐)
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외)
- [x] 1. 예제·메타·표 데이터 — 예제와 표 데이터는 실행한 원본에서 그대로 생성, 예제 실행 통과
- [x] 2. 본문 — 메인이 전체를 읽고 표준·실행 결과와 대조해 수정(변경 이력)
- [x] 3. 두 페이지 연결 — 계획 문구 그대로, 두 페이지의 `reviewedAt` 변경 없음. `document-cookie`의 테스트가 localStorage의 쿠키 항목을 원문 그대로 고정하고 있어, 새 문장은 별도 항목으로 나눔
- [x] 4. 개념 테스트 — 24개(약 5초). 모델 18개·표 22행·확인용 코드 22개·규칙 14개를 Chromium 실행과 묶음. 다른 브라우저 테스트와 함께 세 번씩 세 차례 통과. 19곳을 틀리게 바꾸면 실패함을 확인하고 되돌림
- [x] 5. 순위·등록 — order 정렬로 다시 계산해 순위 112곳·링크 220개·검색 순위 29개 대조, 불일치 0
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,974개(3368+5130+2476), test:build 1,044개, e2e navigation 16 + 관련 24 통과. 데스크톱과 375px 다크에서 퀴즈 6개의 정답·오답 판정, 표 스크롤, 제목, 이전/다음 링크, 두 페이지의 새 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성·요구사항 Opus, 엣지 케이스·테스트 Sonnet → 메인이 두 Chromium과 WebKit에서 재현): High 1, Medium 3, Low 9 (수정) · Low 2 (보고) → 메인이 고친 문단 재리뷰 통과
  - Low: 예제 안내 문장, 확인용 코드의 준비 과정 설명, `simplifications`의 일부를 개념 테스트가 고정하지 않음
  - Low: 확인용 코드 `sameTask`·`listeners`·`earlyState`가 100~150ms의 고정 시간을 기다림(CPU 부하에서 40회씩 어긋남 0)
- 예제·모델·표(`fetch` 행 제외)·확인용 코드·규칙이 Chromium 156, Chrome 159, 시스템 WebKit에서 같음
- 외부 점검 6건 반영 뒤 위 검증을 모두 다시 실행해 통과
- 미검증: Firefox, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행)
- 승인 시점 상태: ` M` 13개(`local-storage` 3개, `microtask-queue` 2개, `ConceptPager.test.tsx`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +187 −128, 신규 `app/concepts/indexed-db/` 12개 파일 1,874줄. `.gitignore`는 사용자 변경이라 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 마이크로태스크 큐·localStorage 페이지 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 이벤트를 전달하는 단계를 `success` 이벤트이고 리스너가 예외를 던지거나 `abort()`를 부르지 않을 때로 한정했다.
  - 되돌려질 때 끝나지 않은 요청이 받는 `AbortError`의 `error` 이벤트를 더했다.
  - 오류를 메서드와 상태의 조합으로 설명하고, `inactive`인 동안에는 타이머 뒤에서도 `abort()`가 된다는 것을 보였다.
  - `await wait(0)` 뒤의 코드가 이어지는 마이크로태스크와 `await null`의 차이를 풀었다.
  - 확인용 코드는 22개, 값 없이 적은 규칙을 확인하는 코드는 14개가 되었다. 선행 개념에 프로미스를 더했다.
  - localStorage의 새 문장은 `document-cookie`의 테스트 때문에 별도 항목으로 두었다.
  - reviewedAt 2026-12-30 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 1건(배제 문장의 논리), Medium 3건, Low 9건과 사용자가 전달한 외부 점검 6건, 재검토 1건을 모두 확인하고 수정. 남긴 지적: Low 2건(예제 안내 문장과 준비 과정 설명 일부를 테스트가 고정하지 않음, 확인용 코드 3개가 고정 시간을 기다림).

### 후속 작업
- [ ] 로드맵 16 완료. 다음 범위는 사용자 확인 후 후보를 추천한다(교체 1순위로 적어 둔 예비 후보는 IntersectionObserver)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 3은 요청을 스스로 이어 가다가 타이머가 끝났다는 표시를 보고 멈추게 함 — 트랜잭션이 아직 끝나지 않은 상태에서 실패해야 "커밋돼서 실패한다"는 설명이 배제된다.
- [Claude 판단] 도우미 `db.js`가 `oncomplete =` 대신 `addEventListener`를 씀 — 대입하면 `done`을 두 번 부를 때 앞의 리스너를 덮어써 첫 프로미스가 끝나지 않는다.
- [Claude 판단] 값 없이 규칙만 적은 문장도 실행하는 테스트로 묶음 — 문자열만 고정하면 본문과 테스트를 함께 틀리게 고쳐도 통과한다.
- [무검토 승인] 표준의 참고 문장("태스크가 끝나면")이 아니라 HTML 표준의 체크포인트 단계를 따름 — 같은 태스크의 둘째 리스너에서 이미 실패하는 것을 실행으로 확인했다.
- [무검토 승인] 여섯 예제가 도우미 파일 하나를 함께 씀 — 예제마다 준비 코드를 되풀이하면 핵심이 묻힌다.
- [무검토 승인] `Promise.all([요청, 타이머])`의 결과를 예제와 표에 넣지 않음 — 어느 쪽이 늦게 끝나는지에 따라 성공하기도 한다.
- `AbortError`의 `error` 이벤트, `active`인지를 기준으로 한 표현, `inactive`에서의 `abort()`, 타이머 뒤 마이크로태스크의 설명, `upgradeneeded`의 조건, 표를 가리키는 문구 — 사용자가 전달한 점검과 재검토로 반영.

#### 배경지식
- 트랜잭션은 만든 직후와 자기 요청의 이벤트를 전달하는 동안에만 `active`다. 만든 뒤에는 마이크로태스크를 모두 실행하면 `inactive`가 된다.
- 리스너가 끝나 호출 스택이 비면 마이크로태스크 체크포인트가 일어난다. 그래서 `onsuccess`에서 이행한 프로미스를 기다리던 코드는 이벤트를 전달하는 도중에 이어진다.
- 이벤트를 전달한 뒤 남은 요청이 없으면 저절로 커밋한다. `success`는 요청 하나의 결과이고 `complete`는 커밋이 끝났다는 뜻이다.
- 프로미스의 거부를 잡는 것과 `error` 이벤트를 취소하는 것은 다른 일이다. 트랜잭션을 되돌릴지는 이벤트의 취소 여부가 정한다.

#### 확인 질문
1. `await result(store.get('a'))` 뒤에는 `put`이 되는데 `await wait(0)` 뒤에는 왜 실패하는가? 둘 다 마이크로태스크에서 이어진다.
   <details><summary>답</summary>앞의 것은 요청의 `success` 이벤트를 전달하는 도중의 마이크로태스크라 트랜잭션이 `active`다. 뒤의 것은 타이머 콜백 뒤의 마이크로태스크라, 만든 뒤의 체크포인트가 이미 끝났고 이벤트를 전달하는 중도 아니다(content.mdx의 "만든 뒤 마이크로태스크가…" 절과 "요청의 이벤트를…" 절, 예제 1·2).</details>
2. 실패하는 까닭이 "이미 커밋돼서"가 아니라는 것은 무엇으로 알 수 있는가?
   <details><summary>답</summary>예제 3은 요청을 계속 이어 트랜잭션이 진행 중인데도 타이머 뒤의 `put`이 `TransactionInactiveError`다. 그 뒤 요청의 이벤트 안에서는 다시 된다. 커밋한 트랜잭션은 `active`가 아닌 경우의 하나일 뿐이다(예제 3, 흔한 오해 둘째).</details>
3. 코드에서 던진 예외를 `catch`로 잡은 경우와, 실패한 `add`를 `catch`로 잡은 경우는 앞에서 저장한 값이 왜 다른가?
   <details><summary>답</summary>코드의 예외는 트랜잭션을 되돌리지 않아 앞의 값이 남는다. 요청의 실패는 `error` 이벤트를 `preventDefault()`로 취소하지 않으면 트랜잭션 전체를 되돌린다. `catch`는 프로미스의 거부를 잡을 뿐 이벤트를 취소하지 않는다(예제 4·5).</details>
4. 타이머를 기다린 뒤의 `catch`에서 `abort()`에 되돌리기를 맡기면 왜 안 되는가?
   <details><summary>답</summary>남은 요청이 없으면 그사이에 커밋이 시작됐거나 끝났을 수 있고, 그러면 `abort()`가 `InvalidStateError`를 던지고 값은 남는다. 요청이 남아 `inactive`인 동안에만 된다(content.mdx의 `abort()` 문단, 확인용 코드 two와 aliveAbort).</details>
5. 값을 읽고, 기다린 다음, 새 트랜잭션에서 읽은 값에 1을 더해 쓰면 무엇이 문제인가?
   <details><summary>답</summary>읽기와 쓰기 사이에 다른 코드가 값을 바꿀 수 있다. 두 번 더했는데 1만 늘어난다. 쓰는 트랜잭션 안에서 다시 읽어야 한다(content.mdx의 마지막 원리 절, 확인용 코드 lost).</details>
