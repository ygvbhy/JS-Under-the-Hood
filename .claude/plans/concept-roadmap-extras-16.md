# 추가 게시글 로드맵 16 (Shadow DOM, 상대 주소, btoa와 TextEncoder, window.postMessage, IndexedDB)

- 상태: 승인
- 작성일: 2026-12-29
- 기준: `main` @ `bf9390a`

## 배경

- 추가 게시글 로드맵 15는 2026-12-29 완료했습니다(RegExp.escape `3f32b0d`, FormData `f83fd94`, getComputedStyle `c9a843d`, Web Worker `df313d4`, document.cookie `bf9390a`).
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-29). 추천 방법은 다음과 같습니다.
  - 이전 로드맵의 보류·제외·결정 기록을 먼저 대조했습니다.
  - 후보마다 `app/concepts` 전체의 본문·예제·`meta.ts`를 여러 표현으로 검색하고, 걸린 줄을 읽어 남은 범위를 판정했습니다.
  - 핵심 동작은 저장소의 예제 실행기로 Playwright Chromium 156.0.8078.4와 Chrome 159.0.8154.113에서 실행했고 두 버전의 결과가 같았습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | Shadow DOM | `custom-elements`, `dom-manipulation`, `dom-tree-nodes`, `event-propagation-delegation`, `prevent-default-stop-propagation`, `template-element`가 이름만 쓰거나 미뤘다(composed, 선언적 Shadow DOM 포함) | 스타일이 나뉘는 것, 바깥에서 요소를 찾지 못하는 것, slot, 이벤트의 `target`이 바뀌는 것과 `composed` |
| 2 | 상대 주소 | `url-search-params`가 "URL 파서의 다른 부분(호스트, 경로, 해시)"을 미뤘다 | 기준 주소의 마지막 `/`, `/`·`..`·`?`·`//`로 시작하는 입력, 기준 주소가 없을 때의 오류, `<base>`와 `document.baseURI` |
| 3 | btoa와 TextEncoder | `typed-array`가 "`Uint8Array.fromBase64` 같은 새 판의 기능"을 미뤘다. UTF-16은 `string-utf16`이 다룬다 | `btoa`가 받는 글자의 범위, 글자를 UTF-8 바이트로 바꾸기, `atob`의 결과를 글자로 되돌리기, 조각난 바이트의 디코드 |
| 4 | window.postMessage | `event-loop`와 `microtask-queue`는 태스크의 예로만 쓰고, `web-worker`는 워커의 `postMessage`와 다르다고만 적었다 | `targetOrigin`이 맞지 않을 때, 받는 쪽의 `origin`과 `source` 확인, sandbox iframe의 출처 |
| 5 | IndexedDB | `local-storage`, `microtask-queue`(트랜잭션 정리 단계), `structured-clone`이 미뤘다 | 트랜잭션이 끝나는 시점, 요청을 기다리는 `await`와 타이머의 차이, `abort`로 되돌리기 |

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 상태 |
| - | - | - | - | - | - | - |
| 1 | Shadow DOM: 바깥의 `p { color: red }`는 왜 shadow 안의 `p`에 적용되지 않을까 | 책 범위 밖(39장 DOM, 40장 이벤트 전제) | 안쪽 `p`는 `rgb(0, 0, 0)`이고 `document.querySelectorAll('p')`에 잡히지 않음. 안쪽 버튼을 누르면 호스트의 리스너가 받는 `event.target`은 호스트. `composed`가 아닌 이벤트는 호스트에 오지 않음. `mode: 'closed'`면 `shadowRoot`가 `null` | browser | 396 (`custom-elements` 395와 `timers` 400 사이) | 완료 |
| 2 | 상대 주소: `new URL('c', 'http://example.test/a/b')`는 왜 `/a/b/c`가 아니라 `/a/c`일까 | 책 범위 밖 | 기준이 `/a/b/`면 `/a/b/c`. `'?q=1'`은 `/a/b?q=1`, `''`은 해시만 빠짐, `'../../../c'`는 `/c`. 기준이 없거나 기준도 상대 주소면 `TypeError`. `<base>`는 `a.href`만 바꾸고 `new URL('c', location.href)`는 그대로 | browser | 412 (`web-worker` 411과 `json` 420 사이) | 완료 |
| 3 | btoa와 TextEncoder: `btoa('한글')`은 왜 오류일까 | 책 범위 밖(32장 String, `string-utf16` 전제) | `InvalidCharacterError`. `btoa('é')`는 `6Q==`. UTF-8 6바이트로 바꾸면 `7ZWc6riA`이고 `atob`의 결과는 길이 6으로 `'한글'`과 다름. 4바이트에서 나눠 디코드하면 `한���`, `{ stream: true }`면 `한글` | browser | 413 | 완료 |
| 4 | window.postMessage: 받는 쪽 주소가 틀리면 왜 오류 없이 사라질까 | 책 범위 밖(42장 비동기 전제) | `targetOrigin`이 다르면 예외도 이벤트도 없음. 주소 형식이 틀리면 `SyntaxError`. sandbox iframe이 보낸 메시지의 `origin`은 `"null"`이고, 그 iframe에는 `'*'`로 보낸 것만 도착 | browser | 414 | 완료 |
| 5 | IndexedDB: 트랜잭션 도중 `setTimeout`을 기다리면 왜 다음 `put`이 실패할까 | 책 범위 밖(45장 프로미스, 46장 async/await 전제) | 요청의 결과와 `await null`을 이어 가면 성공하고, `setTimeout`을 기다리면 `TransactionInactiveError`. 앞의 `put`은 남음. `abort()`하면 그 트랜잭션의 `put`은 남지 않음 | browser | 462 (`async-await` 460과 `error-handling` 470 사이) | 완료 |

## 결정 (2026-12-29, 사용자 확정)

- 목록 5개와 순서를 추천대로 확정했다.
- 1번 Shadow DOM은 로드맵 7의 보류("책 범위 밖이고 범위가 크다")를 해제한다. 범위는 스타일, 요소 찾기, 이벤트 세 가지로 좁힌다.
- 5번 IndexedDB는 트랜잭션이 끝나는 시점과 되돌리기로 범위를 좁힌다.
- 책 범위를 넘는 내용은 이전 로드맵과 같이 `meta.simplifications`나 본문에 밝힌다.
- 세부 범위는 개념별 계획 때 정한다.

## 계획 때 확인할 것

- 1번: 상속되는 속성(`color`를 `body`에 준 경우)은 shadow 안에도 전해지므로 "바깥 스타일이 들어오지 않는다"고 일반화하지 않는다. slot에 들어간 요소는 바깥 스타일을 받는다. 미룬 6개 페이지 가운데 실제로 다루는 하위 주제만 연결한다.
- 2번: `http:c`처럼 스킴만 같은 입력도 상대 주소로 읽혔다(`/a/c`). `file:`·`data:` 기준의 동작은 URL 표준으로 확인한다. 뒤 순서인 `fetch`(445)와 `url-search-params`(447)는 링크로만 가리킨다.
- 3번: 두 Chromium 버전에 `Uint8Array.prototype.toBase64`가 있다. ES2026판의 기능이므로 다룰지와 Node 지원을 정한다. TypedArray(279) 뒤 순서라 바이트 배열을 전제로 쓸 수 있다.
- 4번: 예제 실행기는 문서 하나(`http://example.test/`)만 주므로 다른 출처의 창은 sandbox iframe으로 보이고, 실제 다른 출처는 확인용 코드(`context.route`)로 확인한다. 보안 조언은 받는 쪽의 `origin` 확인까지로 할지 정한다.
- 5번: 예제마다 새 컨텍스트라 데이터베이스가 비어 있다. 시간에 기대는 예제가 부하에서 흔들리지 않는지 동시에 여러 번 실행해 확인한다. 요청을 프로미스로 바꾸는 함수가 필요하다.

## 보류·제외

- IntersectionObserver(보이지 않는 요소인데 관찰하자마자 콜백이 불림): 동기 코드와 `requestAnimationFrame` 콜백 뒤에 `isIntersecting`이 `false`인 항목도 온다. 기존 서술 없음. 예비 후보(교체 1순위).
- `form.submit()`과 `requestSubmit()`: `submit()`은 검증과 `submit` 이벤트를 건너뛴다. `form-named-access`가 `requestSubmit`을 미뤘고 범위가 조금 좁다. 예비 후보(374).
- CSS 전환과 스타일 계산: 요소를 넣고 바로 클래스를 붙이면 `transitionrun`이 없고, `offsetWidth`를 읽은 뒤 붙이면 일어난다. 예비 후보.
- Blob: `new Blob(['한글', 1, [2, 3]])`의 크기는 10, `slice`하면 `type`이 빈 문자열, `revokeObjectURL` 뒤의 `fetch`는 `TypeError`. 3번과 바이트 설명이 겹쳐 예비 후보.
- `Array.fromAsync`(476), `Promise.withResolvers`·`Promise.try`(작다), `getBoundingClientRect`와 `offsetWidth`, `document.write`, with 문, `Symbol.toStringTag`: 예비 후보.
- `history.pushState`와 `popstate`: 지금 예제 실행기가 `pushState`를 페이지 이동으로 세어 실패한다(다시 확인). 공통 코드를 바꿔야 해서 보류.
- focus와 focusin의 버블링: `event-propagation-delegation` 예제 5가 다룬다. 제외.
- 실패한 `import()`를 다시 부르기: `es-modules`의 절 "동적 import와 최상위 await"가 다룬다. 제외.
- `forEach`와 `await`: `async-await`가 다룬다. 제외.
- WeakMap과 WeakSet: `set-map`이 다룬다. 제외.
- `using` 선언, WeakRef, Trusted Types, Intl, 논리 대입, eval, delete의 실패, 숫자 비트 배치·DataView, 꼬리 호출 등: 이전 로드맵과 같은 이유로 보류·제외.

## 진행 기록

- 2026-12-29: 로드맵 16 확정. 다음은 1번 Shadow DOM의 계획(시작 전 사용자 확인).
- 2026-12-29: 1번 Shadow DOM 완료(계획 `.claude/plans/shadow-dom.md`). 다음은 2번 상대 주소의 계획(시작 전 사용자 확인).
- 2026-12-30: 2번 상대 주소 완료(계획 `.claude/plans/relative-url.md`). 제목은 "상대 주소: 기준이 /a/b일 때 c는 왜 /a/b/c가 아니라 /a/c일까"로 바꿨다. 다음은 3번 btoa와 TextEncoder의 계획(시작 전 사용자 확인).
- 2026-12-30: 3번 btoa와 TextEncoder 완료(계획 `.claude/plans/btoa-text-encoder.md`). `toBase64`와 `fromBase64`도 짧게 다뤘다. 다음은 4번 window.postMessage의 계획(시작 전 사용자 확인).
- 2026-12-30: 4번 window.postMessage 완료(계획 `.claude/plans/window-post-message.md`). 보안 조언은 받는 쪽의 `origin`·`source`·데이터 모양 확인과, 비밀이 든 메시지에 `'*'`를 쓰지 않는 데까지 다뤘다. 다음은 5번 IndexedDB의 계획(시작 전 사용자 확인).
- 2026-12-30: 5번 IndexedDB 완료(계획 `.claude/plans/indexed-db.md`). 트랜잭션이 요청을 받는 때와 되돌리기로 범위를 좁혔고, 예제가 함께 쓰는 도우미 파일을 두었다. 로드맵 16 완료. 다음 범위는 사용자 확인 후 정한다.
