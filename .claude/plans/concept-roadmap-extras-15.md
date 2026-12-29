# 추가 게시글 로드맵 15 (RegExp.escape, FormData, getComputedStyle, Web Worker, document.cookie)

- 상태: 승인
- 작성일: 2026-12-23
- 기준: `main` @ `d59c15f`

## 배경

- 추가 게시글 로드맵 14는 2026-12-23 완료했습니다(정규식 단어 경계 `c664360`, template 요소 `dc7b9ff`, 사용자 정의 요소 `916ee80`, URLSearchParams `29f9692`, localStorage `d59c15f`).
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-23). 추천 방법은 다음과 같습니다.
  - 이전 로드맵(2~14)의 보류·제외 기록을 먼저 대조했습니다.
  - 후보마다 `app/concepts` 전체의 본문·예제·`meta.ts`를 여러 표현으로 검색하고, 걸린 줄을 읽어 남은 범위를 판정했습니다.
  - 핵심 동작은 Playwright Chromium 156.0.8078.4와 Chrome 159.0.8154.113에서 실행했고 두 버전의 결과가 같았습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | RegExp.escape | `match-all`이 "글자 그대로 찾으려면 이스케이프한 패턴을 넘긴다"며 이름만 소개하고, meta가 "어떤 글자를 어떻게 바꾸는지"를 미뤘다 | 첫 글자가 영문자·숫자면 바꾸는 이유, 문법 문자·공백·문장 부호의 표기, 다른 패턴 뒤에 붙일 때, 문자열이 아닌 인수 |
| 2 | FormData | `url-search-params`가 "`FormData`로 만들기"를 미뤘다. 폼 제출의 취소는 `prevent-default-stop-propagation`, 이름 접근은 `form-named-access`가 다룬다 | 어떤 컨트롤이 항목이 되는지(`disabled`, 체크 여부, `name`, 제출 버튼), 같은 이름의 여러 값, 객체·JSON으로 바꿀 때 |
| 3 | getComputedStyle | `classlist-style`이 적용된 값을 읽는 대비로만 쓰고 "계산된 값의 형식"을 미뤘다 | 돌려받은 객체가 살아 있는 것, resolved value가 used value이거나 computed value인 것(`display: none`, 문서에 없는 요소), 읽기 전용 |
| 4 | Web Worker | `structured-clone`이 `postMessage`를, `error-handling`이 워커의 에러를 미뤘다. `event-loop`는 창의 `postMessage`를 태스크 소스의 예로만 쓴다 | 전역이 따로인 것, 메시지가 복사되는 것, 워커의 반복문이 창의 이벤트 루프를 막지 않는 것, 오류가 전해지는 것 |
| 5 | document.cookie | `local-storage`가 "쿠키와 IndexedDB"를 미뤘다 | 대입이 쿠키 하나를 더하거나 바꾸는 것, 속성(`Max-Age`, `Path`, `Domain`, `Secure`, `HttpOnly`)과 읽히는 것의 차이, 지우는 방법 |

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 상태 |
| - | - | - | - | - | - | - |
| 1 | RegExp.escape: `RegExp.escape('a.b')`는 왜 `a`까지 바꿔 `\x61\.b`일까 | 31장 RegExp(+ 책 범위 밖 ES2025) | `'1+1'`은 `\x31\+1`, `'.a'`는 `\.a`, `'_a'`와 `'한글'`은 그대로. `'(a)\\1' + '0'`은 `'aa0'`에 매치하지 않고 `'(a)\\1' + RegExp.escape('0')`은 매치. 숫자를 넘기면 TypeError | ecmascript | 298 (`regexp-word-boundary` 297과 `symbol` 300 사이) | 완료 |
| 2 | FormData: 화면에 있는 입력칸인데 왜 값이 빠질까 | 책 범위 밖(40장 이벤트, 43장 Ajax 전제) | `disabled`, 체크 안 한 체크박스, `name` 없는 칸(`id`만 있는 칸 포함)과 버튼이 빠지고 `readonly`는 들어감. 버튼은 둘째 인수로 주면 들어감. `JSON.stringify`는 `{}`, `Object.fromEntries`는 같은 이름의 마지막 값만 | browser | 373 (`form-named-access` 372와 `classlist-style` 375 사이) | 완료 |
| 3 | getComputedStyle: 먼저 받아 둔 객체의 `width`는 왜 나중에 바뀔까 | 39장 DOM(스타일) | 너비 50%를 25%로 바꾸면 같은 객체의 `width`가 `200px`에서 `100px`로. `display: none`이면 `25%`, 문서에서 빼면 `''`. 대입하면 `NoModificationAllowedError` | browser | 376 (`classlist-style` 375와 `dom-manipulation` 377 사이) | 완료 |
| 4 | Web Worker: 워커가 받은 객체를 바꿨는데 왜 원래 객체는 그대로일까 | 책 범위 밖(42장 비동기 전제) | 워커에서 `typeof window`와 `typeof document`는 `'undefined'`, 받은 객체를 바꿔도 보낸 쪽은 그대로. 워커가 400ms 반복문을 도는 동안 창의 50ms 타이머는 제때 실행 | browser | 411 (`event-loop` 410과 `json` 420 사이) | 완료 |
| 5 | document.cookie: 대입했는데 왜 앞의 쿠키가 지워지지 않을까 | 책 범위 밖 | `a=1`과 `b=2`를 차례로 대입하면 `a=1; b=2`. `a=9; c=3`을 대입하면 `c`는 저장되지 않음. `Path=/deep`과 `HttpOnly`로 넣은 것은 읽히지 않음 | browser | 449 (`local-storage` 448과 `generator` 450 사이) | 완료 |

## 결정 (2026-12-23, 사용자 확정)

- 목록 5개와 순서를 추천대로 확정했다.
- 책 범위를 넘는 내용은 로드맵 13·14와 같이 `meta.simplifications`나 본문에 밝힌다.
- 세부 범위는 개념별 계획 때 정한다.

## 계획 때 확인할 것

- 1번: `package.json`의 `engines.node`는 `>=22.22`인데 Node 22.23에는 `RegExp.escape`가 없다. `ecmascript` 예제로 두면 Node 22에서 `npm test`가 실패하므로, `browser` 예제로 쓸지 정한다.
- 4번: Blob URL로 만든 워커가 지금 예제 실행기에서 3번 모두 같은 출력을 냈다(`end / undefined 2 1`). 워커 안의 `console.log`는 실행기가 모으지 않으므로 메시지로 받아 출력한다. `structuredClone`(425)과 `json`(420)은 뒤 순서라 링크로만 가리킨다.
- 5번: `a=1; b=2`에서 `a`의 값을 다시 쓰자 두 Chromium 버전에서 `b=2; a=9`로 읽혔다. 쿠키 표준의 순서 규칙과 맞는지 원문으로 확인한다.

## 보류·제외

- IntersectionObserver(보이지 않는 요소인데 관찰하자마자 콜백이 불림): 실행 확인은 동기 코드가 끝난 뒤 `isIntersecting`이 `false`인 콜백 1회. 기존 서술 없음. 예비 후보(교체 1순위).
- `form.submit()`이 `submit` 이벤트를 일으키지 않음(`requestSubmit()`은 검증하고 일으킴): 폼 제출의 취소는 `prevent-default-stop-propagation`이 다뤄 범위가 조금 좁다. 예비 후보(374).
- `Array.fromAsync`가 하나씩 기다림(`Promise.all`과 비교): `async-generator`가 미뤘다. 예비 후보(476).
- 상대 주소의 해석(기준 주소 끝의 `/`): `url-search-params`가 URL 파서의 다른 부분을 미뤘다. 예비 후보.
- `getBoundingClientRect`와 `offsetWidth`(`transform`을 준 요소의 크기): 기존 서술 없음. 예비 후보.
- `history.pushState`와 `popstate`: `pushState`로는 `popstate`가 일어나지 않고 `back()`은 나중에 일으킨다. 지금 예제 실행기가 `pushState`와 해시 변경을 페이지 이동으로 세어 실패하므로 공통 코드를 바꿔야 한다. 보류.
- 코드로 `input.value`를 바꾸는 것과 이벤트, with 문, `Symbol.toStringTag`, `Promise.withResolvers`·`Promise.try`: 로드맵 14와 같이 예비 후보.
- `using` 선언, WeakRef, Shadow DOM, Trusted Types, Intl, 논리 대입, eval, delete의 실패, 숫자 비트 배치·DataView, 꼬리 호출 등: 이전 로드맵과 같은 이유로 보류·제외.

## 진행 기록

- 2026-12-23: 로드맵 15 확정. 다음은 1번 RegExp.escape의 계획(시작 전 사용자 확인).
- 2026-12-24: 1번 RegExp.escape 완료(계획: `regexp-escape.md`). 런타임은 `match-all` 테스트가 이미 Node 24를 전제하므로 `ecmascript`로 정했다. 뒤에 수량자를 붙이는 경우, 직접 만든 함수와의 차이, 두 번 바꾸기, `replace`의 바꿀 문자열, 빈 문자열과 이모지를 범위에 더했다. 다음은 2번 FormData(시작 전 사용자 확인).
- 2026-12-24: 2번 FormData 완료(계획: `form-data.md`). disabled인 `fieldset`, 만든 때의 값, 값의 타입(문자열과 `File`)을 범위에 더했다. `datalist` 안의 입력은 표준과 달리 두 Chromium 버전이 넣어서 표에 두지 않고 한 문장으로 밝혔다. 다음은 3번 getComputedStyle(시작 전 사용자 확인).
- 2026-12-24: 3번 getComputedStyle 완료(계획: `get-computed-style.md`). 값의 형식, 문자열이라 어긋나는 계산, 가상 요소를 범위에 더했다. 표준과 다르거나 표준이 분명하지 않은 Chromium 결과는 표에 두지 않고 본문과 `simplifications`로 밝혔다. 다음은 4번 Web Worker(시작 전 사용자 확인).
- 2026-12-29: 4번 Web Worker 완료(계획: `web-worker.md`). 보내는 순간의 직렬화, 도는 중에 온 메시지와 `terminate()`, 버퍼 옮기기를 범위에 더했다. 예제는 Blob URL 대신 워커 파일을 `resources`로 등록했다. 다음은 5번 document.cookie(시작 전 사용자 확인).
- 2026-12-29: 5번 document.cookie 완료(계획: `document-cookie.md`). `Domain`을 적은 쿠키와 적지 않은 쿠키, 특수 문자가 든 값, 하위 도메인·포트·쿠키를 쓸 수 없는 문서를 범위에 더했다. 다시 대입한 쿠키의 순서는 Chromium이 표준과 달라 예제가 순서에 기대지 않게 했다. 근거는 RFC 6265와 개정 초안 22판이다. 로드맵 15 완료.
