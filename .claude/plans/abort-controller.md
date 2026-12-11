# AbortController(abort-controller) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-11
- 기준: `main` @ `7352e30`

## 0. 요약
- 목적: 로드맵 11의 5번 "AbortController: 응답을 받은 뒤 abort()하면 왜 fetch 프로미스가 아니라 본문 읽기만 실패할까" 페이지 `abort-controller`를 추가한다(order 446, 104번째/113, browser 예제, category async). 중단이 fetch 프로미스가 이행되기 전이면 프로미스가 그 사유로 거부되고, 이행된 뒤 본문을 다 읽기 전이면 본문 읽기만 거부된다는 것을 Fetch·DOM 표준과 Chromium 실행으로 보인다. 리스너의 signal 옵션과 한 번만 일어나는 abort도 함께 다룬다.
- 범위: 새 개념 폴더(browser 예제 5, 퀴즈 5, 결과 표 5행, 중단 시점 표 4행, 흔한 오해 4, 오답 모델 12, Chromium 확인용 실행 1)를 만든다. 다른 개념의 미룸 문장 6곳을 연결하고 related를 더한다(fetch 본문 3·37행·meta, dom-exception 본문 78행·meta, event-propagation-delegation meta, prevent-default-stop-propagation meta). 104번째 이후 순위를 +1 하고 등록한다. 공통 코드는 바꾸지 않는다.
- 위험: 중단의 경계를 "응답 도착"으로 쓰는 것(표준의 경계는 fetch 프로미스가 이행됐는가), 요청 직후 동기 abort가 실행기를 흔드는 것(예제 설계로 피함), 비규범 note를 규칙처럼 인용하는 것, 타이머·지연 숨은 조건, 순위 갱신 누락.
- 복잡도: 중간 · Consensus: 수행. 1차 검토에서 Critic HIGH 1·MEDIUM 8·LOW 4, Architect MEDIUM 5·LOW 5를 반영함(변경 이력)
- 미확정: 없음

## 1. 요구사항
- 로드맵 11의 5번(`.claude/plans/concept-roadmap-extras-11.md` 30·48행, "계획 때 확인할 것" 5번)을 새 개념 페이지로 쓴다.
  - 이행 전 abort의 AbortError(DOMException)와 사유를 준 abort
  - 응답을 받은 뒤 abort하면 프로미스는 이행된 채 `r.json()`만 거부되는 것(예제로)
  - 리스너의 signal 옵션으로 리스너가 제거되는 것, 이미 abort된 signal로 등록하면 처음부터 추가되지 않는 것
  - abort 이벤트가 한 번만 발생하는 것
- 사용자 결정(2026-12-11)
  - 제목은 로드맵 가제(fetch 본문 읽기 쪽)를 쓴다. 본문 첫머리에서 "응답을 받은 뒤"를 "fetch 프로미스가 Response로 이행된 뒤(then 콜백이 Response를 받은 뒤)"로 정의한다.
  - AbortSignal.timeout()·AbortSignal.any()는 넣지 않는다(simplifications에 "다루지 않음").
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외 범위
  - timeout·any, throwIfAborted, 요청 본문(업로드 스트림) 취소, 서비스 워커, fetchLater
  - 스트림 API(getReader 등), response.clone()과 중단, 다른 API의 signal 지원
  - 리스너 옵션 once·passive(prevent-default가 다룸)
  - 같은 함수를 signal과 함께 등록·제거·재등록한 뒤의 제거 범위(Chromium과 표준의 판정을 확인하지 못함)

## 2. 사실과 추정
### 사실
- 표준(2026-12-11 dom.spec.whatwg.org·fetch.spec.whatwg.org에서 받은 HTML로 대조, 리빙 스탠더드라 판이 하나)
  - Fetch `fetch(input, init)` 메서드
    - Request 생성자를 부른다. 이 생성자는 넘긴 signal을 따르는 요청 자신의 signal을 만든다(create a dependent abort signal).
    - "If requestObject's signal is aborted"이면 abort a fetch() call(p, request, null, 사유)을 하고 p를 돌려준다. fetch 알고리즘을 부르기 전이다.
    - 아니면 그 요청의 signal에 abort steps를 더한다. 단계는 locallyAborted를 true로, fetch controller abort, abort a fetch() call(p, request, responseObject, 사유) 순서다.
    - processResponse는 "If locallyAborted is true, then abort these steps"다. 그래서 네트워크 응답이 도착했어도 p를 이행하는 단계가 아직 돌지 않았으면 abort가 p를 거부한다. 바로 앞 노트가 이 의도를 밝힌다("This lets us reject promises with predictable timing…").
  - abort a fetch() call(정의 이름, 앵커 `#abort-fetch`)
    - 규범 단계: "Reject promise with error."
    - 바로 아래 비규범 note: "This is a no-op if promise has already fulfilled." 효과가 없는 이유는 Web IDL reject가 ECMAScript 프로미스의 reject 함수를 부르고, 이미 결정된 프로미스에서는 그 함수가 아무것도 하지 않기 때문이다.
    - 이어서 요청 본문 stream이 readable이면 cancel한다. responseObject가 null이면 return한다. 응답 본문이 non-null이고 "its stream is readable"이면 error로 오류 상태로 만든다.
  - DOM
    - AbortController의 abort(reason)는 signal abort를 부른다.
    - signal abort는 "If signal is aborted, then return."으로 시작한다(두 번째 abort는 아무것도 하지 않음).
    - 사유를 주면 그 값을, 주지 않으면 새 "AbortError" DOMException을 사유로 둔다. Chromium에서는 `abort(undefined)`도 AbortError이고(WebIDL optional), `abort(null)`은 사유가 null이다(Critic 탐침).
    - 그다음 dependent signal 처리, 자기 abort steps 실행, abort 이벤트 fire, dependent signal의 abort steps 순서다. 모두 abort() 호출 안에서 동기로 일어난다.
    - AbortSignal은 "aborted when its abort reason is not undefined"다. AbortSignal.abort(reason)는 이미 중단된 signal을 만든다.
  - add an event listener: "If listener's signal is non-null and is aborted, then return."이면 리스너를 추가하지 않는다. signal이 있으면 abort steps로 "Remove an event listener"를 더한다.
- Chromium 실행(저장소의 `tests/helpers/run-browser-example.ts`를 scratchpad에서 그대로 불러 실행)
  - 부록 예제 5개는 매번 같은 출력이었다. 예제 2는 10회, 예제 3은 지연 0ms에서 10회·300ms에서 5회 실행했다.
  - Architect가 예제 2를 16개 병렬로 3라운드 돌린 48회도 모두 같았다.
  - 요청 직후 동기로 `c.abort()`하면 3회 중 1회 "요청되지 않은 resource: /data.json"으로 실패했다. 요청이 가짜 서버에 도착하지 않은 경우다. 그래서 예제로 쓰지 않는다.
  - 확인용 실행(본문이 다 도착한 뒤 읽기 전): 응답을 받고 300ms 뒤 abort하고 `r.json()`을 부르면 `json rejected AbortError`(5회).
  - 오답 모델 12개의 출력이 모두 실제와 다르다(부록).
  - 참고(쓰지 않음)
    - 본문을 다 읽은 뒤 abort하면 값은 그대로다(`{"n":1} true true`). 이 출력은 어느 모델에서나 같아 증거로 쓰지 않는다.
    - abort 이벤트의 isTrusted는 true다.
    - `AbortSignal.timeout(50)`의 사유는 TimeoutError다.
    - 같은 signal을 두 fetch에 공유하면 둘 다 거부된다.
    - 이행 전이라도 응답이 도착한 뒤(바쁜 대기로 then을 늦춤)에 abort하면 거부된다(Critic probe3, 5회).
- 기존 서술(연결 대상)
  - `app/concepts/fetch/content.mdx:3` 도입부: "요청 옵션(…), CORS의 작동 방식, 요청 중단(`AbortController`), 본문 스트림, [async/await]…로 다시 쓰는 방법, …"을 다루지 않는 목록으로 쓴다. 같은 문장에서 다른 항목은 이미 링크로 가리킨다.
  - `app/concepts/fetch/content.mdx:37`: "요청이 중단(abort)될 때. `p`가 아직 이행되지 않았으면 중단 사유(abort reason)로 거부하고, 이미 이행됐으면 `p`는 그대로 두고 본문을 오류 상태로 만듭니다. 이 페이지에는 중단 예제가 없습니다." 본문의 readable 조건이 빠져 있다.
  - `app/concepts/fetch/meta.ts:112`: "요청 옵션(method·headers·body·redirect 등), CORS, 요청 중단(AbortController)은 다루지 않으며, …". related는 33~41행(7개). fetch에는 concept.test가 없다.
  - `fetch/content.mdx:61` "본문을 받는 도중 … 요청이 중단되면 … 거부됩니다(이 페이지에서는 실행하지 않음)"는 연결하지 않는다. 받는 도중을 정확히 만들지 않으므로.
  - `app/concepts/dom-exception/content.mdx:78`("다루지 않는 것" 목록): "- 프로미스 거부로 받는 `DOMException`, 다른 realm의 `DOMException`, …"
  - `app/concepts/dom-exception/meta.ts:119`: "… 프로미스 거부로 받는 DOMException(AbortSignal 등), DOMException을 structuredClone으로 복제하는 것은 다루지 않습니다. …"
  - dom-exception의 concept.test는 자기 related·이 문장을 고정하지 않는다. 522~525행은 다른 페이지를 검사한다.
  - `app/concepts/event-propagation-delegation/meta.ts:120`: "once, passive, signal 같은 리스너 등록 옵션은 다루지 않습니다."
  - `app/concepts/prevent-default-stop-propagation/meta.ts:147`: "signal 옵션, handleEvent 메서드를 가진 객체 리스너, returnValue와 cancelBubble의 setter는 다루지 않습니다."
  - 위 페이지들의 concept.test는 related를 `toEqual`로 고정하지 않는다.
- 브라우저 예제 실행기 규칙(`docs/content-guide.md` 59~105행)
  - 등록되지 않은 요청과 등록했지만 요청되지 않은 resource는 실패다.
  - `settleMs` 뒤와 200ms 뒤 출력이 같아야 한다. `delayMs`는 0~1000, `settleMs`는 0~2000이다.
  - 출력은 원시 값만 쓴다.
  - 가짜 서버 조건은 본문에 표로 보이고, 출력에 응답 본문이 나오면 그 .json도 보인다.
- 선례
  - 오답 모델을 Chromium에서 실행하는 concept.test: `app/concepts/dom-exception/concept.test.ts:6,398-454`
  - 브라우저 예제 페이지: `fetch`
- 순서와 순위
  - order 446 앞 개념은 103개(fetch 445가 103번째)이고 다음은 generator 450이다. 새 순위는 104 / 113이다.
  - navigation.spec: fetch 블록 1229행("103 / 112", 다음 href '/concepts/generator'), generator 블록 1243행("104 / 112", 이전 href '/concepts/fetch'). helpers.ts 135·136행에 FETCH_PATH·GENERATOR_PATH가 있다.
  - '객체' 순위 배열의 '104'·'108'이 +1 된다. 개수는 25 그대로다(제목·summary·tags에 '객체' 없음).
  - 112를 고정한 곳: navigation.spec(122·130·194행과 pager 행들), responsive.spec:2418, app/lib/concepts.test.ts:104·111·112, ConceptPager.test.tsx:18·28. build-output.test는 112를 고정하지 않는다(describe만 추가).
- 장 순서
  - 예제는 화살표 함수, 프로미스 then/catch(430), queueMicrotask(microtask-queue 440), JSON.stringify(420), setTimeout(timers 400), addEventListener·click(380·390), fetch(445)만 쓴다.
  - async/await(460)·try…catch(470)는 쓰지 않는다.
  - DOMException(473)은 뒤 순서다. 본문에서 링크하고 simplifications에 개념 이름으로 쓰고 related에 넣는다.
### 추정
- 없음. 예제 2의 100ms 안에 요청이 가짜 서버에 도착하는지는 표준이 보장하지 않지만, 13+48회 모두 같았다. 흔들리면 작업 1 완료 조건대로 넓힌다.

## 3. 구현 전략
- 기존 개념 폴더 패턴(fetch·dom-exception을 따름)
  - meta.ts, content.mdx, route.tsx
  - tables.ts(결과 표·중단 시점 표, rows.map)
  - examples/ 5개와 data.json
  - concept.test.ts: 오답 모델과 확인용 실행을 Chromium에서 돌린다(dom-exception 방식). 모델 실행의 settleMs는 지연이 있는 예제에서 1200으로 둔다.
  - 시뮬레이터는 없다(로드맵 "표 + 퀴즈").
- 설명의 축(동작 원리 h3)
  1. **AbortController와 AbortSignal**
     - 컨트롤러의 `abort(reason)`가 signal을 중단 상태로 만든다. 중단 상태는 사유(abort reason)가 있는 상태다.
     - 사유를 주지 않거나 undefined를 주면 AbortError라는 이름의 DOMException이 사유다(DOMException 자체는 dom-exception 링크).
     - 이미 중단된 signal에 다시 abort하면 아무 일도 없다. 사유도 이벤트도 그대로다.
     - abort 이벤트는 abort() 호출 안에서 한 번, 동기로 발생한다. 예제 5.
  2. **fetch는 프로미스가 이행되기 전의 중단을 거부로 바꾼다**
     - fetch는 넘긴 signal을 따르는 요청 자신의 signal에 중단 단계를 걸어 둔다(단순화해 "signal에 건다"로 써도 되지만 simplifications에 밝힘). 이 signal은 원래 signal의 사유를 그대로 받으므로 거부 값은 `c.signal.reason`과 같은 값이다.
     - 이미 중단된 signal이면 요청을 보내는 단계로 가지 않고 그 자리에서 사유로 거부한다(예제 1).
     - 프로미스가 아직 이행되지 않았으면 abort() 호출 안에서 바로 거부한다(예제 2). then의 거부 콜백만 마이크로태스크로 나중에 실행되므로, abort() 뒤에 등록한 마이크로태스크보다 먼저 출력된다(예제 2의 출력 2·3번째 줄, microtask-queue 링크).
     - 경계는 네트워크 응답 도착이 아니라 프로미스 이행이다. 응답이 도착했어도 이행 단계가 돌기 전이면 거부된다. 이 경우는 표준 문장(locallyAborted 분기)으로만 밝히고 예제로 만들지 않는다.
  3. **이행된 뒤의 중단(제목)**
     - 표준의 abort a fetch() call은 규범 단계 "Reject promise with error."로 프로미스를 거부하려 한다. 이미 이행된 프로미스는 바뀌지 않는다(ECMAScript 프로미스 규칙, promise 링크. 표준도 note로 "no-op"이라 적음. note임을 밝힘).
     - 그다음 응답 본문 stream이 아직 readable이면 그 사유로 오류 상태로 만든다. 그래서 읽는 중인 `json()`이 그 사유로 거부된다(예제 3: `json()`을 abort 앞에 불러 "호출할 때 signal을 본다" 모델을 배제하고, `e === c.signal.reason`으로 사유를 확인).
     - 본문 바이트가 다 도착했어도 아직 읽지 않았으면 마찬가지다(확인용 실행). 그 이유를 Streams 표준으로 풀어 쓰지 않고, 표준 조건 "readable"과 실행 결과만 쓴다.
     - 본문을 다 읽은 뒤에는 이미 이행된 `json()` 결과가 바뀌지 않는다(프로미스 규칙. 실행 증거로 쓰지 않음).
  4. **중단 시점 표**(tables.ts timingRows 4행): 중단 시점 / fetch 프로미스 / 본문 읽기(json) / 근거
     - fetch를 부르기 전(이미 중단된 signal)
     - fetch 프로미스가 이행되기 전
     - 이행된 뒤, 본문을 다 읽기 전
     - 본문을 다 읽은 뒤
  5. **리스너의 signal 옵션**
     - 등록할 때 signal이 이미 중단됐으면 리스너를 추가하지 않는다. 아니면 signal에 "그 리스너 제거" 단계를 걸어 둔다.
     - 그래서 중단 뒤 클릭은 세지 않고(예제 4의 count 1), signal 없이 등록한 리스너는 남으며(other 2), 이미 중단된 signal로 등록한 리스너는 한 번도 불리지 않는다(late 0).
     - "그 signal로 등록한 그 리스너"로 한정해 쓴다.
- 출력 규칙: 사유가 문자열이면 그대로 출력한다. 객체(DOMException)이면 `.name`·`instanceof DOMException`·`===`로 출력하고 객체를 직접 넘기지 않는다. message 문구는 출력하지 않는다.
- 표현 원칙
  - "abort()하면 fetch 프로미스가 거부된다"는 항상 "프로미스가 아직 이행되지 않았으면"과 함께 쓴다. "응답 전/후"는 쓰지 않거나, 제목의 "응답을 받은 뒤"를 정의한 뜻으로만 쓴다.
  - "본문을 오류 상태로 만든다"는 "응답 본문 stream이 아직 읽을 수 있는 상태(readable)일 때"로 한정한다.
  - "요청을 취소한다/연결을 끊는다"처럼 표준 밖의 네트워크 동작을 단정하지 않는다. "요청을 보내는 단계로 가지 않는다"는 이미 중단된 signal의 표준 단계 순서로만 쓴다.
  - 표준 인용은 짧은 문장만 쓴다: 규범 "Reject promise with error."와 note "This is a no-op if promise has already fulfilled."(note라고 밝힘), signal abort의 return 문장, add an event listener의 return 문장. 단계 번호·변수 이름은 쓰지 않는다.
  - 타이머·지연 조건은 본문 "가짜 서버 조건" 표와 simplifications에 밝힌다. 정확한 ms는 주장하지 않는다.
  - 줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고, 그 규칙을 예제 절 첫머리에 적는다.
- 버린 대안
  - 요청 직후 동기 abort 예제: 실행기가 흔들린다(사실 절).
  - 응답이 도착했지만 이행 전인 경우를 바쁜 대기로 예제화: 시간에 강하게 의존해 흔들릴 수 있다. 표준 문장으로만 밝힌다.
  - 본문을 다 읽은 뒤 abort 확인용 실행: 어느 모델에서나 같은 출력이라 증거가 안 된다.
  - AbortSignal.timeout·any: 사용자 결정. async/await·try…catch: 장 순서. 시뮬레이터: 로드맵.

## 4. 변경 파일
- 추가: `app/concepts/abort-controller/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 5개 + data.json, concept.test.ts)
- 수정(연결)
  - `fetch/content.mdx:3`: 목록의 "요청 중단(`AbortController`)"을 "요청 중단([AbortController](/concepts/abort-controller))"로 바꾼다(같은 문장의 다른 링크와 같은 방식).
  - `fetch/content.mdx:37`
    - 고치기 전: "이미 이행됐으면 `p`는 그대로 두고 본문을 오류 상태로 만듭니다. 이 페이지에는 중단 예제가 없습니다."
    - 고친 뒤: "이미 이행됐으면 `p`는 그대로 두고, 본문을 아직 다 읽지 않았으면 본문을 오류 상태로 만듭니다. 중단하는 예제는 [AbortController](/concepts/abort-controller)에서 다룹니다."
  - `fetch/meta.ts:112`: "요청 옵션(method·headers·body·redirect 등), CORS는 다루지 않으며, 예제는 모두 기본 옵션으로 요청합니다. 요청 중단(AbortController)은 AbortController 개념에서 다룹니다." related 끝에 'abort-controller'를 더한다.
  - `dom-exception/content.mdx:78`: "- 프로미스 거부로 받는 `DOMException`(fetch를 중단해 받는 AbortError는 [AbortController](/concepts/abort-controller)에서 다룹니다), 다른 realm의 `DOMException`, …"
  - `dom-exception/meta.ts:119`: "프로미스 거부로 받는 DOMException(AbortSignal 등)"을 "프로미스 거부로 받는 DOMException(fetch를 중단해 받는 AbortError는 AbortController 개념에서 다룹니다)"로 바꾼다. related 끝에 'abort-controller'를 더한다.
  - `event-propagation-delegation/meta.ts:120`: "once, passive 같은 리스너 등록 옵션은 다루지 않고, signal 옵션은 AbortController 개념에서 다룹니다." related에 'abort-controller'를 더한다.
  - `prevent-default-stop-propagation/meta.ts:147`: "handleEvent 메서드를 가진 객체 리스너, returnValue와 cancelBubble의 setter는 다루지 않습니다. signal 옵션은 AbortController 개념에서 다룹니다." related에 'abort-controller'를 더한다.
- 수정(순위·등록)
  - navigation.spec.ts
    - N≥104는 +1, 112는 113으로
    - 새 블록 104(이전 FETCH_PATH, 다음 GENERATOR_PATH)
    - fetch 블록의 다음 href, generator 블록의 이전 href
    - '객체' 배열 '104'→'105', '108'→'109'
  - helpers.ts: ABORT_CONTROLLER_PATH
  - responsive.spec.ts: 112→113, 가로 스크롤 케이스
  - a11y.spec.ts: 케이스 '개념 페이지: AbortController'
  - app/lib/concepts.test.ts 113, ConceptPager.test.tsx 113
  - content-guide.md: e2e 목록 끝에 `abort-controller`
  - build-output.test.ts: describe("예제 결과 표"·"중단 시점 표" region, details 5개)
- finalize 때: 로드맵 11 문서 5번 행 대기→완료, 진행 기록, reviewedAt 그날 날짜.
- 변경하지 않음: 공통 코드, 실행기, 연결 문장 밖의 다른 개념, fetch 61행.

## 5. 위험 요소
| 무엇이 | 어떻게 깨질 수 있나 | 막는 곳 |
| - | - | - |
| 중단 경계 | "응답 도착"으로 서술 | 표현 원칙, 축 2 끝 문장, 표 행 이름, 첫머리 정의, 흔한 오해 1 |
| 예제 실행 | 요청 전 중단으로 흔들림 | 예제 1은 이미 중단된 signal(resources 없음), 예제 2는 지연 500·abort 100, 작업 1의 10회 반복 |
| 거부 조건 | "abort하면 fetch 프로미스 거부"를 조건 없이 | 예제 3, 모델 3B, 흔한 오해 1 |
| 응답 뒤 abort | "효과 없음"으로 오해 | 예제 3, 모델 3A, 흔한 오해 2 |
| 본문 읽기 | "json()은 호출할 때 signal을 본다" | 예제 3의 호출 순서(json 먼저, 3A와 같은 출력이 되므로 배제) |
| 본문 도착 | "본문이 전송 중이라 실패" | 확인용 실행(300ms 뒤) |
| 거부 값 | "그 사유" 미입증 | 예제 1·2·3의 `e === c.signal.reason`, 모델 1B·2B |
| 거부 시점 | "나중에 거부" 오개념 | 예제 2 출력 순서, 모델 2C |
| signal 옵션 | 오해 | 예제 4, 모델 4A·4B·4C, 흔한 오해 3 |
| 반복 abort | 사유 갱신·이벤트 재발생 | 예제 5, 모델 5A·5B, 흔한 오해 4 |
| 표준 인용 | note를 규칙처럼 | 표현 원칙(규범 단계와 note 구분), concept.test가 note 문장을 "note"로 소개하는지 단언 |
| 링크 | 부정확한 원문을 링크가 보증 | fetch 37행 readable 조건 추가 |
| 출력 | message 의존 | 출력 규칙, 예제 금지 패턴 `/\.message/` |
| 장 순서 | async/await, try…catch | 예제 금지 패턴 `/\bawait\b|\btry\b/` |
| 숨은 조건 | 지연·타이머·응답 본문이 안 보임 | 가짜 서버 조건 표, data.json 코드 블록, simplifications |
| 순위 | 갱신 누락 | 작업 4 스크립트 대조 |
| 지시어 | 끼운 문장 뒤 지시어 어긋남 | 작업 5 완료 조건 |

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "abort-controller|AbortController|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/abort-controller`: 학습 순서 104 / 113, 이전 fetch, 다음 generator
  2. 결과 표 5행·중단 시점 표 4행, 칸에 백틱 없음
  3. 예제 3 퀴즈 오답·정답 피드백
  4. 375px에서 가로 스크롤 없음, 콘솔 오류 0
  5. fetch의 다음·generator의 이전이 새 페이지, fetch 3·37행과 dom-exception 78행의 새 링크

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 5개 + data.json(부록 원문 그대로), meta.ts, route.tsx, tables.ts
- meta
  - slug `abort-controller`, category `async`, order 446, reviewedAt null
  - title: "AbortController: 응답을 받은 뒤 abort()하면 왜 fetch 프로미스가 아니라 본문 읽기만 실패할까"
  - summary(141자, '객체' 없음): "응답을 받은 뒤(fetch 프로미스가 이행된 뒤) abort()하면 프로미스는 그대로이고 아직 다 읽지 않은 본문 읽기만 그 사유로 거부됩니다. 이행 전의 중단, 리스너의 signal 옵션, 한 번만 일어나는 abort도 Chromium에서 확인합니다."
  - tags: 'AbortController', 'AbortSignal', 'abort', 'AbortError', 'signal', 'fetch 중단', '리스너 제거', 'abort 이벤트', 'abort reason'
  - goals(백틱 없음)
    1. "AbortController의 abort()가 signal에 사유를 정하고 abort 이벤트를 한 번 동기로 보낸다는 것과, 이미 중단된 signal에 다시 abort해도 사유와 이벤트가 바뀌지 않는다는 것을 설명할 수 있다."
    2. "fetch 프로미스가 아직 이행되지 않았을 때 중단하면 프로미스가 abort() 호출 안에서 그 사유로 거부되고, 이미 중단된 signal이면 요청을 보내는 단계로 가지 않고 거부된다는 것을 예측할 수 있다."
    3. "fetch 프로미스가 이행된 뒤에 중단하면 프로미스는 그대로이고, 본문을 아직 다 읽지 않았으면 본문 읽기가 그 사유로 거부된다는 것을 설명할 수 있다."
    4. "중단 시점에 따라 fetch 프로미스와 본문 읽기가 각각 어떻게 되는지 구분할 수 있다."
    5. "addEventListener의 signal 옵션이 중단 때 그 리스너를 제거하고, 이미 중단된 signal로는 리스너를 추가하지 않는다는 것을 예측할 수 있다."
  - prerequisites
    - { label: 'fetch', slug: 'fetch' }
    - { label: '프로미스', slug: 'promise' }
    - { label: '마이크로태스크 큐', slug: 'microtask-queue' }
    - { label: '이벤트 전파와 위임', slug: 'event-propagation-delegation' }
    - { label: '타이머', slug: 'timers' }
  - related: fetch, promise, microtask-queue, event-propagation-delegation, prevent-default-stop-propagation, timers, dom-exception
  - examples(runtime browser)
    - pre-aborted.js: resources 없음. expectedOutput ['true AbortError stop', '1 AbortError true true', '2 string true']
    - in-flight.js: resources [{ path: '/data.json', file: 'data.json', delayMs: 500 }], settleMs 800. ['abort true', 'rejected AbortError true', 'microtask']
    - after-response.js: resources [{ path: '/data.json', file: 'data.json' }]. ['fulfilled 200', 'json rejected AbortError true', 'p fulfilled 200']
    - listener-signal.html: resources 없음. ['count 1 2', 'late 0']
    - abort-event.js: resources 없음. ['event first, after', 'first']
  - simplifications(평문, 백틱 없음)
    1. 실행
       - 예제는 Playwright Chromium에서 실행한 결과이고, 문서 주소는 http://example.test/다.
       - 가짜 서버가 /data.json에 {"n":1}을 200으로 응답한다.
       - 예제 2는 응답을 500ms 늦추고 100ms 뒤에 중단한다(숨은 조건). 정확한 ms는 주장하지 않는다.
       - console은 호스트 API다. 예제 4의 click()은 isTrusted가 false인 합성 이벤트다.
    2. 범위: AbortSignal.timeout·any, throwIfAborted, 요청 본문 취소, 서비스 워커, 스트림 API, response.clone(), 다른 API의 signal 지원, 같은 함수를 signal과 함께 다시 등록하는 경우, 네트워크 연결을 실제로 끊는지는 다루지 않는다.
    3. 요청의 signal
       - fetch는 넘긴 signal을 따르는 요청 자신의 signal(표준의 dependent signal)에 중단 단계를 건다.
       - 본문은 이를 "넘긴 signal에 건다"로 줄여 쓴다. 거부 값이 넘긴 signal의 사유와 같은 값인 것도 이 signal이 사유를 그대로 받기 때문이다.
       - abort 이벤트를 먼저 보내고 요청 signal의 중단 단계를 나중에 실행하는 순서는 다루지 않는다.
    4. 요청 직후 abort
       - 요청 직후 동기로 abort하면, 요청이 실행기의 가짜 서버에 도착하는지가 실행마다 달라 예제로 쓰지 않는다.
       - 표준에서는 그때도 fetch 프로미스가 이행되기 전이므로 사유로 거부된다.
       - 네트워크 응답이 도착했지만 프로미스가 아직 이행되지 않은 때의 중단도 표준 문장으로만 밝힌다.
    5. 다른 개념: DOMException은 DOMException 개념에서, 프로미스 상태는 프로미스 개념에서, 마이크로태스크 순서는 마이크로태스크 큐 개념에서 다룬다.
    6. 표준: 링크는 WHATWG 리빙 스탠더드이고, 인용은 2026-12-11에 읽은 문장이다. "no-op" 문장은 표준의 비규범 note다.
  - references
    - DOM 표준: AbortController(#interface-abortcontroller), AbortSignal(#interface-AbortSignal), signal abort(#abortsignal-signal-abort), add an event listener(#add-an-event-listener)
    - Fetch 표준: fetch() 메서드(#dom-global-fetch), abort a fetch() call(#abort-fetch)
    - 앵커는 구현 때 받은 HTML에서 존재를 확인한다.
    - MDN(en-US): AbortController, AbortSignal, EventTarget.addEventListener(signal)
- tables.ts: resultRows 5행(예제 제목 + 출력), timingRows 4행(부록)
- 완료 조건
  - `npx vitest run tests/examples.test.ts -t abort-controller` 통과
  - 예제가 부록과 바이트 일치
  - 예제 2를 같은 조건으로 10회 반복 실행해 출력이 같음. 흔들리면 지연 1000·abort 200·settleMs 1500으로 넓히고 변경 이력에 남긴다.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~5.
- 예제 절 첫머리에 둘 것: 가짜 서버 조건 표(경로·상태·지연·본문), data.json 코드 블록, 줄 번호 규칙.
- 첫 문단
  - "응답을 받은 뒤"를 "fetch 프로미스가 Response로 이행된 뒤(then 콜백이 Response를 받은 뒤)"로 정의한다.
  - 그때 `abort()`하면 프로미스는 이행된 그대로이고, 그 응답의 `json()`이 AbortError로 거부된다는 관찰로 시작한다.
- 퀴즈 5개(정답 위치 0·1·2·1·0): 부록
- 흔한 오해 4개
  1. "abort()하면 fetch 프로미스가 거부된다": 이미 이행됐으면 그대로다(예제 3, 모델 3B). 네트워크 응답 도착이 아니라 이행 여부가 경계다.
  2. "응답을 받은 뒤의 abort는 아무 효과가 없다": 본문 읽기가 거부된다(예제 3, 모델 3A, 확인용 실행).
  3. "signal 옵션은 등록할 때만 본다": 중단 뒤 그 리스너가 제거되고, 이미 중단이면 추가되지 않는다. 다른 리스너는 남는다(예제 4, 모델 4A·4B·4C).
  4. "abort()를 다시 부르면 사유가 바뀌고 이벤트가 다시 난다": 예제 5, 모델 5A.
- 확인용 실행(본문, concept.test와 1:1, Chromium): 응답을 받고 시간이 지나 본문이 다 도착한 뒤 abort하고 `r.json()`을 부르면 `json rejected AbortError`. 부록 arrived.js 원문을 본문에 보인다.
- 완료 조건
  - 본문의 모든 결과 주장이 예제·모델·확인용 실행·표준 문장 가운데 하나로 뒷받침된다.
  - `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과
  - `npm run build`로 MDX 컴파일 확인

### 3. concept.test
- 오답 모델 12개(부록)를 Chromium에서 치환 실행한다(dom-exception 방식). 치환 횟수를 단언하고 퀴즈 오답 칸과 대조한다.
- 퀴즈 choices·answer, 결과 표·중단 시점 표 칸, 확인용 실행 1:1을 대조한다.
- 표준 인용 문장을 2026-12-11 원문과 같은 문자열로 고정한다. no-op 문장은 본문에서 "note"로 소개하는지 단언한다.
- 금지 패턴
  - 본문: `/테스트/`, `/\beval\b/`, `/\d+번 줄/`, `/연결을 끊/`, `/응답(이)? 오기 전/`(경계 표현)
  - 예제: `/\.message|\bawait\b|\btry\b/`
- 메타(summary 160자 이하, '객체' 없음), 연결 단언(fetch 3·37행, dom-exception 78행, 네 meta 문장, related)
- 완료 조건: `npx vitest run app/concepts/abort-controller` 통과

### 4. 순위·등록
- 7352e30과 같은 종류.
- 완료 조건
  - `/ 112`·`112번째`·`toHaveCount(112)`·`toBe(112)` 0건
  - navigation의 N≤103 그대로, N≥104 +1(스크립트 대조), 새 블록 104
  - fetch 블록의 다음 href, generator 블록의 이전 href
  - '객체' 배열 '105'·'109', 개수 25(네 곳)
  - ConceptPager `113 / 113`, concepts.test 113

### 5. 연결
- 4절 문장과 related.
- 완료 조건
  - fetch·dom-exception·event-propagation-delegation·prevent-default-stop-propagation 관련 vitest 통과
  - diff가 4절 문장·related뿐
  - 수정 문장 다음 문장의 지시어 유지

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목

## 9. 추가 개선 후보
- AbortSignal.timeout·any(사용자 결정으로 제외)
- 본문을 받는 도중 중단(fetch 61행), response.clone()과 중단, 같은 함수 재등록과 signal 제거 범위(Chromium·표준 판정 미확인)

## 변경 이력
- 2026-12-11 (계획 검토): Architect·Critic 독립 검토 반영 — 영향 단계 1·2·3·5
  - 중단 경계를 "응답 도착"에서 "fetch 프로미스 이행 여부"로 바꿨다. 첫머리 정의, 표 행 이름, 축 2·3, 흔한 오해 1에 반영했다(Critic HIGH).
  - 예제 2에 `e === c.signal.reason`과 queueMicrotask 줄을 더하고, 모델 2B·2C로 거부 값과 거부 시점을 입증했다.
  - 예제 3은 `json()`을 abort 앞에서 부르고 `e === c.signal.reason`을 출력한다. 확인용 실행은 본문이 다 도착한 뒤의 중단으로 바꿨고, 다 읽은 뒤 실행은 증거력이 없어 뺐다.
  - 예제 4에 signal 없는 리스너를 더하고 모델 4C를 추가했다.
  - 연결 대상에 fetch 3행, dom-exception 78행·meta 119를 더하고, fetch 37행에 readable 조건을 넣었다.
  - no-op 문장은 note로 밝히고 규범 단계와 함께 쓴다. 정의 이름은 "abort a fetch() call"로 고쳤다.
  - dependent signal, 요청 직후 abort, undefined 사유는 simplifications와 축 1에 밝혔다.
  - summary·goals·prerequisites 라벨을 확정했다. 112 고정 위치를 바로잡았고, 모델 실행 settleMs는 1200으로 했다.
- 2026-12-11 (사용자 검토): 4건 반영 — 영향 단계 1·2·3
  - 경계 "이행되기 전"을 "아직 pending일 때(이행도 거부도 되지 않았을 때)"로 바꿨다. 본문·h3·예제 2 제목·중단 시점 표 2행·goals 2·summary·Callout 1·모델 2A 이름에 반영했다. 이미 거부된 fetch 프로미스(네트워크 오류 등)에 대한 abort는 다루지 않는다고 도입부와 simplifications 2에 밝혔다.
  - 도입부 정의를 "이행된 뒤를 뜻합니다. 예제에서는 then 콜백 안이 그 시점입니다"로 고쳤다(이행과 then 콜백 호출은 다른 시점).
  - "그다음 단계는 응답 본문…"을 "이어지는 단계 가운데 응답 본문에 관한 단계는…(그 사이의 요청 본문 취소 단계는 건너뜀)"으로 고쳤다.
  - "정해진 프로미스에는…"을 "fetch 프로미스는 이미 Response로 resolve됐고, 한 번 resolve된(resolved) 프로미스에는 resolve·reject 함수가 다시 불려도 효과가 없다"로 고쳤다(프로미스 페이지의 resolved 정의와 [[AlreadyResolved]] 조건).
  - 선택 보강(Streams 표준으로 readable 설명)은 넣지 않았다. Streams 원문을 대조하지 않았고 계획의 "Streams로 풀어 쓰지 않음" 결정을 유지했다.

## 부록: 예제 원문(Chromium 실행 확인)

### 가짜 서버 조건
| 경로 | 상태 | 지연 | 본문 | 쓰는 예제 |
| - | - | - | - | - |
| /data.json | 200 | 0ms | data.json | 예제 3, 확인용 실행 |
| /data.json | 200 | 500ms | data.json | 예제 2 |

### data.json
```json
{"n":1}
```
### pre-aborted.js (resources 없음) → `true AbortError stop` / `1 AbortError true true` / `2 string true`
```js
const c1 = new AbortController();
c1.abort();
const c2 = new AbortController();
c2.abort('stop');
console.log(c1.signal.aborted, c1.signal.reason.name, c2.signal.reason);
fetch('/data.json', { signal: c1.signal }).catch((e) => {
  console.log('1', e.name, e instanceof DOMException, e === c1.signal.reason);
});
fetch('/data.json', { signal: c2.signal }).catch((e) => {
  console.log('2', typeof e, e === c2.signal.reason);
});
```
### in-flight.js (/data.json 지연 500ms, settleMs 800) → `abort true` / `rejected AbortError true` / `microtask`
```js
const c = new AbortController();
fetch('/data.json', { signal: c.signal }).then(
  (r) => console.log('fulfilled', r.status),
  (e) => console.log('rejected', e.name, e === c.signal.reason),
);
setTimeout(() => {
  c.abort();
  queueMicrotask(() => console.log('microtask'));
  console.log('abort', c.signal.aborted);
}, 100);
```
### after-response.js (/data.json 지연 0) → `fulfilled 200` / `json rejected AbortError true` / `p fulfilled 200`
```js
const c = new AbortController();
const p = fetch('/data.json', { signal: c.signal });
p.then((r) => {
  console.log('fulfilled', r.status);
  const body = r.json();
  c.abort();
  return body.then(
    (v) => console.log('json', JSON.stringify(v)),
    (e) => console.log('json rejected', e.name, e === c.signal.reason),
  );
})
  .then(() => p)
  .then((r) => console.log('p fulfilled', r.status));
```
### listener-signal.html → `count 1 2` / `late 0`
```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<button id="b">b</button>
<script>
const b = document.getElementById('b');
const c = new AbortController();
let count = 0;
let other = 0;
b.addEventListener('click', () => { count += 1; }, { signal: c.signal });
b.addEventListener('click', () => { other += 1; });
b.click();
c.abort();
b.click();
console.log('count', count, other);
let late = 0;
b.addEventListener('click', () => { late += 1; }, { signal: c.signal });
b.click();
console.log('late', late);
</script>
</body>
</html>
```
### abort-event.js → `event first, after` / `first`
```js
const c = new AbortController();
const log = [];
c.signal.addEventListener('abort', () => log.push('event ' + c.signal.reason));
c.abort('first');
log.push('after');
c.abort('second');
console.log(log.join(', '));
console.log(c.signal.reason);
```
### 확인용 실행 arrived.js (/data.json 지연 0, settleMs 700) → `json rejected AbortError`
```js
const c = new AbortController();
fetch('/data.json', { signal: c.signal }).then((r) => {
  setTimeout(() => {
    c.abort();
    r.json().then(
      (v) => console.log('json', JSON.stringify(v)),
      (e) => console.log('json rejected', e.name),
    );
  }, 300);
});
```

### 오답 모델(Chromium 실행 결과, 치환 횟수)
- 1A "이미 중단된 signal은 무시되고 요청이 간다": 두 `{ signal: … }`를 `{}`로(1+1, resources에 /data.json 등록) → `true AbortError stop`
- 1B "사유를 주어도 fetch는 새 AbortError DOMException으로 거부한다": 2번 catch 첫머리에 `e = new DOMException('', 'AbortError');`(1) → `true AbortError stop / 1 AbortError true true / 2 object false`
- 2A "프로미스가 이행되기 전의 abort는 fetch에 영향이 없다": `{ signal: c.signal }`→`{}`(1) → `abort true / microtask / fulfilled 200`
- 2B "중단하면 사유와 상관없이 새 AbortError로 거부한다": 거부 콜백에서 e를 새 AbortError로 바꿈(1) → `abort true / rejected AbortError false / microtask`
- 2C "fetch의 거부는 abort()가 끝난 뒤 나중에 일어난다": 거부 콜백의 출력을 `setTimeout(…, 0)`으로 미룸(1) → `abort true / microtask / rejected AbortError true`
- 3A "응답을 받은 뒤의 abort는 아무것도 하지 않는다": `c.abort();` 줄 삭제(1) → `fulfilled 200 / json {"n":1} / p fulfilled 200`. "json()은 호출할 때 signal을 본다(이미 시작한 읽기는 끝까지)"는 모델도 예제 3에서 json()이 abort 앞에서 불리므로 같은 출력이다.
- 3B "응답을 받은 뒤의 abort는 fetch 프로미스와 본문 읽기를 모두 거부한다": `.then(() => p)`→`.then(() => (c.signal.aborted ? Promise.reject(c.signal.reason) : p))`(1), 마지막 then에 거부 콜백 `(e) => console.log('p rejected', e.name)`(1) → `fulfilled 200 / json rejected AbortError true / p rejected AbortError`
- 4A "signal은 등록할 때만 확인한다": 첫 리스너의 signal 옵션 제거(1) → `count 2 2 / late 0`
- 4B "이미 중단된 signal이어도 리스너는 추가된다": late 리스너의 signal 옵션 제거(1) → `count 1 2 / late 1`
- 4C "abort하면 그 대상의 click 리스너가 모두 제거된다": other 리스너에도 signal을 줌(1) → `count 1 1 / late 0`
- 5A "abort할 때마다 사유를 바꾸고 이벤트를 다시 보낸다": 가짜 컨트롤러(abort마다 reason을 덮고 dispatch)(1) → `event first, after, event second / second`
- 5B "abort 이벤트는 abort() 뒤에 나중에 발생한다": 가짜 컨트롤러(처음만 reason, queueMicrotask로 dispatch)(1) → `after / first`

### 퀴즈(정답 위치 0·1·2·1·0)
- 예제 1: ['true AbortError stop / 1 AbortError true true / 2 string true'(정답), 'true AbortError stop'(1A), 'true AbortError stop / 1 AbortError true true / 2 object false'(1B)]
- 예제 2: ['abort true / microtask / fulfilled 200'(2A), 'abort true / rejected AbortError true / microtask'(정답), 'abort true / rejected AbortError false / microtask'(2B), 'abort true / microtask / rejected AbortError true'(2C)]
- 예제 3: ['fulfilled 200 / json {"n":1} / p fulfilled 200'(3A), 'fulfilled 200 / json rejected AbortError true / p rejected AbortError'(3B), 'fulfilled 200 / json rejected AbortError true / p fulfilled 200'(정답)]
- 예제 4: ['count 2 2 / late 0'(4A), 'count 1 2 / late 0'(정답), 'count 1 2 / late 1'(4B), 'count 1 1 / late 0'(4C)]
- 예제 5: ['event first, after / first'(정답), 'event first, after, event second / second'(5A), 'after / first'(5B)]

### 중단 시점 표(timingRows)
| 중단 시점 | fetch 프로미스 | 본문 읽기(json) | 근거 |
| - | - | - | - |
| fetch를 부르기 전(이미 중단된 signal) | 요청을 보내는 단계로 가지 않고 그 사유로 거부 | (Response 없음) | 예제 1 |
| fetch 프로미스가 이행되기 전 | abort() 호출 안에서 그 사유로 거부 | (Response 없음) | 예제 2 |
| 이행된 뒤, 본문을 다 읽기 전 | 이행된 그대로 | 그 사유로 거부 | 예제 3, 확인용 실행 |
| 본문을 다 읽은 뒤 | 이행된 그대로 | 이미 이행된 결과 그대로 | 표준의 readable 조건과 프로미스 규칙 |

## 구현 진행

- baseline (2026-12-11, `7352e30`): lint 경고 0 / format:check 통과 / typecheck 오류 0 / npm test 226파일 9333개 통과. test:build·e2e는 baseline 미실행(전체 검증 때 실행).
- [x] 5. 연결 — fetch content 3·37행(readable 조건 포함)·meta 112, dom-exception content 78·meta 119, event-propagation-delegation meta 120, prevent-default-stop-propagation meta 147, 각 related에 'abort-controller'. 메인이 word-diff로 계획 문장과 대조.
- [x] 4. 순위·등록 — navigation `학습 순서 N` 86곳 → 87곳(메인 스크립트 대조: N≤103 그대로·N≥104 +1·새 104 하나), `/ 112` 잔존 0건, '객체' 배열 '105'·'109', 개수 25 네 곳 그대로.
- [x] 1·2·3. 개념 폴더 — 예제 5개+data.json이 scratchpad 원본과 같음, concept.test 59개(모델 12개·확인용 실행을 Chromium 병렬 실행).
  - 서브에이전트가 계획과 다르게 한 점: 가짜 서버 조건 표를 region("가짜 서버 조건 표")으로 둠, 확인용 실행 코드 블록에 `{/* prettier-ignore */}`(mdx 안 js 세미콜론 보존), "json()은 호출할 때 signal을 본다" 모델을 별도 단언으로 3A와 같은 출력임을 확인, 치환 횟수는 치환 지점 수로 셈, 확인용 실행 `abort(undefined)` 1:1 추가.
  - 메인 검토에서 수정: 도입부 "중단 시점을 셋으로" → "넷으로"(fetch를 부르기 전 포함, 중단 시점 표와 맞춤), tables.ts 주석의 "요청이 나가지 않는다" → "가짜 서버 경로를 등록하지 않는다"(네트워크 단정 제거).
- [x] 6. 전체 검증과 브라우저 확인 — lint 0 / format:check 통과 / typecheck 0 / npm test 227파일 9410개 통과 / test:build 869개 통과 / e2e navigation.spec 16개·`-g "abort-controller|AbortController|홈 학습 순서 보기"` 8개 통과. 브라우저(dev 재시작): 학습 순서 104 / 113·이전 fetch·다음 generator, 표 region 3개(중단 시점 4행·가짜 서버 조건 2행·예제 결과 5행) 백틱 없음, 퀴즈 5개, 예제 3 오답 피드백(정답 3번째 표시), 375px scrollWidth 375, 콘솔 오류 0, fetch·generator·dom-exception에서 새 페이지 링크.
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 0 · Medium 0 · Low 1(보고만)
  - Low: `app/concepts/abort-controller/meta.ts` simplifications 4 "실행기가 요청되지 않은 리소스로 실패하는 경우가 있었기 때문입니다"는 독자에게 사이트 내부 검증 도구를 설명한다. 사실이지만 "요청이 가짜 서버에 도착하는지가 실행마다 달라 결과를 고정할 수 없었다" 정도로 줄일 수 있다.
- 사용자 검토 반영(2026-12-11): 메인이 직접 19개 치환(content·meta·tables·concept.test의 고정 문장)과 테스트 이름 1곳 수정. 프로미스 페이지의 용어(pending, settled=정해진, resolved)와 맞췄다.
- 마무리 중 발견(2026-12-11): reviewedAt을 오늘 날짜로 기록하자 concept.test의 `expect(concept.reviewedAt).toBeNull()`이 실패했다. 커밋을 멈추고 이 단언 한 줄을 지우고 테스트 이름을 "(reviewedAt 값은 단언하지 않는다)"로 고쳤다. 다시 실행한 결과: 개념·content-integrity·examples 2349개, test:build 869개, lint·format·typecheck 통과. 사용자 재승인을 받은 뒤 마무리한다.
- 마무리(2026-12-11): 사용자 재승인 뒤 reviewedAt '2026-12-11'로 커밋한다.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. 예제 5개(+data.json), 퀴즈 5개, 표 3개(중단 시점·가짜 서버 조건·결과), 흔한 오해 4개, 오답 모델 12개와 확인용 실행 2개(Chromium), 다른 개념 6곳 연결, 순위 +1과 등록.
- 달라진 점
  - 가짜 서버 조건을 region 표로 그렸다.
  - 확인용 실행 코드 블록은 `prettier-ignore`로 감쌌다.
  - `abort(undefined)` 확인용 실행을 더했다.
  - 도입부를 "넷으로"로 고쳤다(메인 검토).
- 사용자 검토 4건으로 거부 조건을 "아직 pending일 때"로 좁히고, 이행과 then 콜백 시점 구분, 표준 단계 순서, resolved 규칙을 고쳤다(변경 이력).
- 마무리 중 concept.test의 reviewedAt null 단언을 지웠다(사용자 재승인).

### 코드 리뷰
- 메인 직접 리뷰: Critical/High/Medium 0, Low 1건을 남겼다. simplifications 4가 독자에게 실행기의 실패 사유를 설명한다.
- 계획 Consensus: Critic HIGH 1·MEDIUM 8·LOW 4, Architect MEDIUM 5·LOW 5를 반영했다.

### 후속 작업
- [ ] (선택) simplifications 4의 실행기 설명을 줄이기(Low)
- [ ] (선택) Streams 표준으로 "본문이 다 도착했어도 읽기 전이면 readable" 근거를 보강하기(사용자 검토의 선택 보강, Streams 원문 대조 필요)
- [ ] (선택) AbortSignal.timeout·any, 본문을 받는 도중의 중단(fetch 61행), response.clone()과 중단
- [ ] 로드맵 11 완료. 다음 범위는 사용자 확인.

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 요청 직후 동기 abort는 예제로 쓰지 않았다.
  - Chromium이 요청을 보내기 전에 중단해 실행기의 "요청되지 않은 resource" 검사가 흔들렸다(3회 중 1회).
  - 대신 두 가지로 나눴다. 하나는 이미 중단된 signal(예제 1)이고, 다른 하나는 응답을 500ms 늦추고 100ms 뒤 중단(예제 2)이다.
- [Claude 판단] 예제 2에 `queueMicrotask` 줄을 넣어, 거부가 abort() 호출 안에서 일어난다는 것을 출력 순서로 입증했다.
  - 모델 2C(거부가 나중에 일어남)를 배제한다(계획 Critic 지적).
- [Claude 판단] 예제 3은 `json()`을 abort() 앞에서 부르고 `e === c.signal.reason`을 출력한다.
  - "json()은 호출할 때 signal을 본다" 모델과 "새 AbortError로 거부" 모델을 배제하기 위해서다.
  - "본문을 다 읽은 뒤 abort" 실행은 어느 모델에서나 같은 출력이라 증거에서 뺐다.
- [Claude 판단] dom-exception의 "프로미스 거부로 받는 DOMException(AbortSignal 등)" 미룸 문장도 새 페이지로 연결했다.
  - fetch 37행에는 링크가 부정확한 원문을 보증하지 않도록 readable 조건을 더했다.
- 제목(가제)과 timeout·any 제외는 사용자 결정이다.
- 경계를 "pending일 때", "이행된 뒤=예제에서는 then 콜백 안", "resolved 규칙"으로 쓴 것은 사용자 검토로 정했다.

#### 배경지식
- Fetch 표준의 fetch() 메서드
  - Request가 넘긴 signal을 따르는 자기 signal(dependent)을 만든다.
  - 그 signal이 이미 중단됐으면 fetch 알고리즘을 부르기 전에 사유로 거부한다.
  - 아니면 abort steps를 건다(locallyAborted 표시 → controller abort → abort a fetch() call).
  - processResponse는 locallyAborted면 멈춘다. 그래서 경계는 네트워크 응답 도착이 아니라 프로미스 상태다.
- abort a fetch() call
  - 규범 단계는 "Reject promise with error."다. 이미 resolve된 프로미스에는 효과가 없다(note "no-op", ECMAScript [[AlreadyResolved]]).
  - 이어지는 단계에서 응답 본문 stream이 readable이면 그 사유로 오류 상태로 만든다.
- DOM signal abort
  - 이미 중단됐으면 바로 return한다.
  - 사유가 없거나 undefined면 AbortError DOMException이 사유다.
  - abort steps를 실행한 뒤 abort 이벤트를 동기로 fire한다.
- add an event listener: signal이 이미 중단됐으면 리스너를 추가하지 않는다. 아니면 중단 때 그 리스너를 제거하는 단계를 건다.

#### 확인 질문
1. 응답 헤더가 이미 도착했는데 `then` 콜백이 아직 불리기 전에 `abort()`하면 fetch 프로미스는 어떻게 되는가? 왜 그런가?
   <details><summary>답</summary>거부된다. fetch()의 abort steps가 locallyAborted를 표시하고 abort a fetch() call로 p를 거부한다. 뒤늦게 온 processResponse는 locallyAborted를 보고 멈춘다. 경계는 응답 도착이 아니라 프로미스가 아직 pending인가다(계획 2절, 본문 pending 절. 예제로는 만들지 않음).</details>
2. 예제 2에서 `microtask`보다 `rejected`가 먼저 출력된다는 사실은 무엇을 입증하고, 무엇을 입증하지 않는가?
   <details><summary>답</summary>입증하는 것: 거부가 abort() 호출 안에서 일어났다는 것이다. 거부 반응 작업이 abort() 뒤에 등록한 queueMicrotask보다 먼저 큐에 들어갔기 때문이다. 모델 2C(나중 거부)를 배제한다. 입증하지 않는 것: 네트워크 요청이 실제로 끊겼는지다. 이것은 다루지 않는다(본문 예제 2 결과와 이유, simplifications).</details>
3. 예제 3에서 `json()`을 `abort()`보다 먼저 부른 이유는?
   <details><summary>답</summary>abort 뒤에 json()을 부르면 "json()은 호출할 때 signal.aborted를 보고 거부한다"는 틀린 모델도 같은 출력을 낸다. 먼저 불러 읽기를 시작한 뒤에도 거부되므로, 본문 stream이 오류 상태가 됐다는 설명만 남는다(계획 변경 이력, Critic MEDIUM).</details>
4. 이미 네트워크 오류로 거부된 fetch 프로미스에 abort()하면? 왜 "이행되기 전"이 아니라 "pending일 때"로 썼는가?
   <details><summary>답</summary>아무것도 바뀌지 않는다. 이미 resolve된 프로미스라 reject가 효과가 없다. "이행되기 전"에는 이미 거부된 상태도 들어가 문자 그대로 틀리므로, 이행도 거부도 되지 않은 pending으로 한정했다(사용자 검토 1).</details>
5. fetch 37행에 링크만 다는 대신 조건 "본문을 아직 다 읽지 않았으면"을 함께 넣은 이유는?
   <details><summary>답</summary>원문 "이미 이행됐으면 본문을 오류 상태로 만듭니다"는 readable 조건이 빠져, 새 페이지의 표 4행(다 읽은 뒤에는 그대로)과 어긋난다. 링크만 달면 부정확한 원문을 새 페이지가 보증하는 꼴이 된다(Architect·Critic MEDIUM, 역방향 링크 교훈).</details>
