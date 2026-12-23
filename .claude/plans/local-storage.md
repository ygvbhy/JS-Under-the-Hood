# localStorage(local-storage) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-23
- 기준: `main` @ `29f9692`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "localStorage: 값을 바꾼 창에는 왜 storage 이벤트가 오지 않을까"가 학습 순서 118번째(전체 128개)로 추가됩니다. 앞은 "URLSearchParams", 뒤는 "제너레이터"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - 한 창이 값을 바꾸면 그 창에는 알림(storage 이벤트)이 오지 않습니다. 출처(주소의 앞부분)가 같은 다른 탭과, 그 창 안에 넣은 같은 출처의 작은 창(iframe)에는 옵니다.
  - 기준은 코드를 실행한 창이 아니라 "어느 창의 localStorage로 바꿨나"입니다. iframe의 localStorage로 바꾸면 알림이 반대로 바깥 창에 옵니다.
  - 같은 값을 다시 넣거나 없는 이름을 지우면 알림이 없습니다. 전부 지우면 알림이 이름 없이 한 번만 옵니다.
  - 두 번 연달아 바꾸면 알림도 두 번 옵니다. 같은 탭의 iframe이 첫 알림을 받을 때 저장소에는 이미 두 번째 값이 들어 있습니다. 다른 탭은 그보다 먼저 받을 수도 있습니다.
  - 넣은 값은 문자열로 바뀝니다. 그래서 false를 넣고 읽으면 조건문에서 참이 됩니다. { name: 'kim' } 같은 객체를 그대로 넣으면 "[object Object]"라는 글자만 남습니다.
  - 없는 이름을 getItem으로 읽으면 null이고, 점으로 읽으면 undefined입니다. length처럼 이미 쓰는 이름은 점으로 읽을 수 없습니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "어느 문서에 알림이 오나" 표(6행), "어떤 호출이 알림을 보내나" 표(9행), "넣은 값과 읽은 값" 표(9행), 흔한 오해 4개를 둡니다.
- 118번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 개념 페이지의 본문과 검토일. 기존 페이지 중 이 주제를 미뤄 둔 곳이 없어 링크를 더하지 않습니다.
- 사이트 공통 화면과 공통 코드. 홈 검색도 그대로입니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/local-storage`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 로드맵에 없던 내용을 넣습니다.
  - iframe의 localStorage로 바꾸는 경우. 제목의 답을 정확히 말하는 데 필요합니다.
  - 알림을 받을 때 저장소의 값이 이미 달라져 있을 수 있다는 것. 알림을 쓸 때 바로 만나는 문제입니다.
  - 저장할 수 없을 때 나는 오류와, 따로 연 탭끼리는 나누지 않는 sessionStorage와의 차이. 짧게만 다룹니다.
- 뺀 것
  - 저장 용량의 정확한 크기, 사생활 보호 모드, 브라우저가 저장한 값을 지우는 때.
  - 다른 사이트 안에 넣은 iframe의 저장소, 뒤로 가기로 되살아난 페이지, 여러 탭이 동시에 읽고 쓸 때의 충돌.
  - 쿠키와 IndexedDB, 무엇을 저장하면 위험한지 같은 보안 조언.
- 예제는 iframe으로 보입니다. 예제 실행기가 탭 하나만 열기 때문입니다. "다른 탭"의 결과는 탭을 여러 개 여는 별도 검사로 확인합니다.
- length 같은 이름에 점으로 값을 넣으면 표준과 Chromium의 결과가 다릅니다. Chromium에서 본 결과라고 밝히고, setItem을 쓰라고 권합니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "값을 바꾼 창에는 알림이 오지 않는다"만 쓰면 iframe의 localStorage로 바꾼 경우에 틀립니다. 답을 "값을 바꾼 localStorage를 가진 창"으로 적습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 네 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
4. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
5. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 20개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 14의 5번(`.claude/plans/concept-roadmap-extras-14.md` 개념 목록 5행)을 새 개념 페이지로 쓴다: 값이 문자열로 바뀌는 것, storage 이벤트가 값을 바꾼 창의 Storage 객체에는 오지 않는 것, 같은 값을 다시 넣을 때, 프로퍼티 접근과 `getItem`의 차이.
- 유지할 동작: 공통 코드, 다른 개념의 본문·예제·`related`·`reviewedAt`.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록): 저장할 수 있는 양의 정확한 크기, 사생활 보호 모드와 브라우저가 값을 지우는 때, 다른 사이트 안에 넣은 iframe의 저장소(저장소 분할), bfcache에 있는 문서의 이벤트, 여러 탭이 동시에 읽고 쓸 때의 경쟁, `window.open`으로 연 탭의 sessionStorage 상세, 키의 순서와 `key(n)`, `StorageEvent`를 직접 만들기, 쿠키·IndexedDB, 보안 조언.

## 2. 사실과 추정
### 사실
표준 사본(2026-12-23 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/ls/spec/`(`webstorage`(HTML 표준, 2026-12-21판), `storage`(Storage 표준), `webidl`의 `.html`·`.txt`).
- broadcast(`webstorage.txt`의 "To broadcast storage"): `remoteStorages`는 "all Storage objects excluding storage"이고 type이 같고 출처가 같은 것이다. type이 `"session"`이면 같은 탭(traversable navigable)이라는 조건이 더해진다. 각 `remoteStorage`마다 그 객체의 relevant global object(창)에 `storage` 이벤트를 일으키는 태스크를 넣는다. 그래서 제외 기준은 창이나 실행 중인 코드가 아니라 **메서드를 부른 Storage 객체**이고, 이벤트는 받는 창의 이벤트 루프에서 태스크로 처리된다(예제 1·2·4).
- 시점은 받는 창에 달렸다(확인용 `timing`). 같은 탭의 iframe은 값을 바꾼 코드와 같은 이벤트 루프라 그 코드가 끝난 뒤에 받는다. 주소로 직접 연 다른 탭은 그 코드가 끝나기 전에 받았고 그때 `getItem`은 첫째 값이었다. `window.open`으로 연 탭은 끝난 뒤에 받았다. 표준은 다른 agent cluster와의 상호작용을 정하지 않는다고 적는다(비규범 절 Introduction).
- 문서마다 `localStorage`가 돌려주는 Storage 객체가 따로 하나 있다(getter의 local storage holder. `sessionStorage`의 것은 별개다). 출처가 같은 문서의 `localStorage` 객체들은 같은 저장 값을 본다. 그래서 `localStorage === iframe창.localStorage`는 false인데 값은 같다.
- `setItem`: 옛 값이 새 값과 같으면 끝난다(이벤트 없음). 저장할 수 없으면 `QuotaExceededError`를 던진다(그 앞에서 값을 바꾸지 않으므로 옛 값이 남는다). 아니면 값을 넣고 broadcast. `removeItem`: 없는 키면 끝난다. `clear`: 비어 있으면 끝나고, 아니면 key·oldValue·newValue가 모두 null인 broadcast 한 번.
- IDL: `getItem`은 `DOMString?`이라 없으면 null. `setItem(DOMString key, DOMString value)`라 값은 ToString으로 바뀐다(심벌이면 TypeError). named getter라 `localStorage.키`로도 읽지만, 없는 키는 보통의 프로퍼티 조회가 되어 undefined다(표준의 설명 부분도 null과 undefined를 구분해 적는다).
- 이름이 겹칠 때 읽기: `Storage`에는 `[LegacyOverrideBuiltIns]`가 없어서 프로토타입 체인에 있는 이름(`length`, `getItem`, `toString` 등)이 키보다 먼저다(Web IDL named property visibility algorithm).
- 이름이 겹칠 때 대입: 표준의 `[[Set]]`은 named property setter를 부르고 true를 돌려준다(저장된다). Chromium 156·159는 저장하지 않는다. `localStorage.length = 'L'`은 무시(strict mode는 TypeError), `localStorage.getItem = 'G'`는 메서드를 가려 이후 `localStorage.getItem(…)`이 TypeError다(확인용 `assign`·`assignStrict`).
- 표준을 글자대로 읽으면 `localStorage`를 한 번도 읽지 않은 문서에는 Storage 객체가 없어 이벤트 대상이 아니다. Chromium은 리스너만 있어도 이벤트를 보낸다(확인용 `noTouch`). 이벤트를 보이는 예제 1~4는 두 창의 `localStorage`를 먼저 읽어 이 차이에 기대지 않는다.
- 출처가 불투명한 문서(`sandbox="allow-scripts"` iframe)에서 `localStorage`를 읽으면 이름이 `SecurityError`인 `DOMException`이다(확인용 `sandbox`).
- 탭 여러 개(확인용 `documents`): 같은 출처의 다른 탭은 값과 이벤트를 모두 받는다. 포트·스킴·호스트 중 하나라도 다르면 둘 다 없다. `sessionStorage`는 같은 탭의 iframe과는 값과 이벤트를 나누고 주소로 직접 연 다른 탭과는 나누지 않는다. `window.open`으로 연 탭은 여는 때의 `sessionStorage` 복사본으로 시작한다(표준, 확인용 `timing`). 새로고침 뒤에도 둘 다 남는다.
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113. 예제·모델·표·확인용 코드의 결과가 두 버전에서 같다. 예제의 `<script>`에 `'use strict';`를 붙여도 같다. 오답 모델은 모두 실제와 다르고 같은 예제 안에서 겹치지 않는다.
- 기존 페이지: `app`·`docs`·`tests`에 "storage"가 0건이다. 연결할 페이지: `event-loop/content.mdx:26`(태스크 하나가 실행되는 동안 다른 태스크가 끼어들 수 없다), `type-coercion/content.mdx:359`(`'0'`은 truthy), `json`, `realm`(창마다 전역 객체와 내장 객체가 따로), `dom-exception`(`SecurityError` 같은 DOMException의 이름. 9·77행이 파생 인터페이스는 다루지 않는다고 적었으므로 `QuotaExceededError`에는 링크하지 않는다), `error-handling`(예제 6의 try/catch).
- 실행기: 탭 하나만 열고, 예제마다 새 컨텍스트라 저장소가 섞이지 않는다(`tests/helpers/run-browser-example.ts:105·140`). 수집기는 창마다 따로라 부모 창의 `console.log`만 모인다. 예제의 리스너는 부모 스크립트가 만든 함수라 부모의 `console.log`를 쓴다. 첫 인수에 `/%[sdifjoOc%]/`가 있으면 실패하는데 예제에는 없다.
- 순위: 현재 127개, order 448 앞은 117개 → 118번째/128(`generator`는 118→119). 이전 `url-search-params`(447), 다음 `generator`(450).
- 홈 '객체' 검색 개수를 고정한 테스트가 있다. 새 title·summary·tags에 '객체'를 쓰지 않는다.
- 고정 테스트: `navigation.spec.ts`(카드 수 136·210행, 마지막 순위 144행, `/ 127` 101곳, 순위 배열, `url-search-params`·`generator` 블록), `responsive.spec.ts:2666`, `app/lib/concepts.test.ts:104·111·112`, `ConceptPager.test.tsx`의 127 두 줄, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `docs/content-guide.md:226`(경로 목록 끝).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/local-storage/examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`(`url-search-params/route.tsx`와 같은 내용).
- 현재: 없음.
- 변경:
  - 예제는 부록 원문 그대로. runtime `browser`, id는 파일명, expectedOutput은 부록 출력. `resources` 없음.
  - `meta.ts`: slug `local-storage`, title `localStorage: 값을 바꾼 창에는 왜 storage 이벤트가 오지 않을까`, category `browser`, order 448, reviewedAt `null`(마무리 때 그날 날짜).
    - summary: `storage 이벤트는 값을 바꾼 localStorage를 가진 창을 빼고, 출처가 같은 다른 탭과 iframe에 옵니다. 이벤트가 오지 않는 호출, 넣은 값이 문자열로 바뀌는 것, 없는 키를 읽은 결과를 HTML 표준과 Chromium으로 확인합니다.`(160자 이하 확인)
    - tags: `localStorage`, `sessionStorage`, `storage 이벤트`, `StorageEvent`, `웹 스토리지`, `Web Storage`, `getItem`, `setItem`, `QuotaExceededError`, `iframe`, `탭 사이 통신`.
    - goals 4개(백틱 금지): 어느 창에 storage 이벤트가 오는지 예측 / 이벤트가 오지 않는 호출 구분 / 불리언과 객체를 저장하고 원래 값으로 읽는 방법 선택 / 없는 키와 length 같은 이름의 키를 읽은 결과 예측. 문장은 "~할 수 있다"로 끝낸다.
    - prerequisites: `event-loop`(이벤트 루프와 태스크 큐), `json`(JSON). related 6개(테스트에 고정, 본문에서 모두 링크): `event-loop`, `json`, `realm`, `type-coercion`, `error-handling`, `dom-exception`.
    - simplifications: Chromium 실측(156, 159)과 근거 표준(2026-12-23 사본), 다른 브라우저 미확인 / 제외 목록(1절) / 예제는 iframe으로 보이고 다른 탭은 따로 확인했다 / 표준은 Storage 객체가 있는 문서만 대상으로 적지만 Chromium은 리스너만 있어도 이벤트를 보낸다는 것 / SecurityError 같은 DOMException의 이름은 DOMException 개념에서, try...catch와 `e.name`은 try/catch/finally 개념에서. QuotaExceededError가 DOMException을 잇는 파생 인터페이스라는 것까지만 적는다 / localStorage와 console은 ECMAScript가 아니라 호스트 API이고 책 범위 밖이다.
    - references: HTML 표준 `webstorage.html`의 `#the-storage-interface`, `#concept-storage-broadcast`, `#dom-storage-setitem`, `#dom-localstorage`, `#the-storageevent-interface`, Web IDL `#dfn-named-property-visibility`, `#legacy-platform-object-set`, `#js-DOMString`, MDN ko `Web/API/Window/localStorage`, `Web/API/StorageEvent`, MDN en `Web/API/Window/storage_event`(200 확인. ko의 `storage_event`와 `Storage/setItem`은 404).
  - `tables.ts`: `resultRows`(6행, 출력 줄을 ` / `로 이음), `documentRows`(6행), `eventRows`(9행), `valueRows`(9행). 모두 부록.
- 이유: 직전 브라우저 개념과 같은 구성. 예제에 탭을 여러 개 열려면 공통 실행기를 바꿔야 하는데, iframe도 표준에서 같은 규칙을 따르므로 실행기를 넓히지 않는다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t local-storage` 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/local-storage/content.mdx`.
- 변경:
  - 도입 2문단: 탭 두 개가 같은 `localStorage`를 쓰는데, 값을 바꾼 탭의 `storage` 리스너는 조용하고 다른 탭의 리스너만 불린다. 한 문장 답(표준은 이벤트를 보낼 대상에서 값을 바꾼 Storage 객체를 뺀다) → 예제 1.
  - `## 동작 원리`
    1. `### localStorage 객체는 창마다 따로이고, 저장한 값은 출처가 같으면 함께 쓴다` — 출처(스킴·호스트·포트) 정의. `mine === theirs`는 false인데 같은 값을 읽는다(예제 1). 창마다 전역 객체가 따로인 것은 `realm` 링크. 새로고침해도 값이 남는다. 창을 닫은 뒤에도 남기는 용도라고 표준이 설명하지만 브라우저가 지울 수 있다. `sessionStorage`의 값은 같은 탭 안에서만 함께 쓰고, 따로 연 탭과는 나누지 않는다(`window.open`으로 연 탭은 복사본으로 시작한다는 한 문장을 붙인다). 불투명한 출처의 문서는 `SecurityError`(확인용 `sandbox`, `dom-exception` 링크).
    2. `### storage 이벤트는 값을 바꾼 Storage 객체를 뺀 나머지에 온다` — 인용 1개(broadcast의 remoteStorages 문장). 문서 표(6행). iframe의 `localStorage`로 바꾸면 이벤트는 바깥 창에 온다(예제 2). 그래서 "코드를 실행한 창"이 기준이 아니다. 값을 바꾼 창에서도 할 일이 있으면 `setItem` 뒤에 그 함수를 직접 부른다.
    3. `### 값이 달라질 때만 이벤트가 온다` — `setItem`·`removeItem`·`clear`의 단계. 호출 표(9행). `clear`는 key가 null(예제 3).
    4. `### 이벤트를 받을 때는 값이 또 바뀌어 있을 수 있다` — 이벤트는 받는 창의 태스크로 들어간다(`event-loop` 링크). 같은 탭의 iframe은 값을 바꾼 코드와 이벤트 루프를 함께 쓰므로 그 코드가 끝난 뒤에 받는다. 그래서 연달아 두 번 바꾸면 이벤트는 둘이고, 첫 이벤트를 받을 때 `getItem`은 이미 둘째 값이다(예제 4). 다른 탭은 그 코드가 끝나기 전에 받을 수도 있다(Chromium 두 버전에서 주소로 직접 연 탭의 실측, 확인용 `timing`). `newValue`는 그 변경의 값, `getItem`은 읽는 때의 값.
    5. `### 넣은 값은 문자열이 된다` — ToString. 값 표(9행). `'false'`는 비어 있지 않은 문자열이라 truthy(`type-coercion` 링크). `JSON.stringify`로 넣고 `JSON.parse`로 읽기(`json` 링크)와 그 한계(NaN은 null, undefined는 읽을 때 SyntaxError, BigInt는 넣을 때 TypeError). 배열처럼 `toString`이 내용을 담는 객체도 있으므로 "객체는 모두 `[object Object]`"라고 쓰지 않는다(확인용 `objects`). 읽은 것은 저장한 때의 글자라 원본 객체를 바꿔도 저장된 값은 그대로다(예제 5). 심벌은 TypeError(확인용 `symbol`).
    6. `### getItem과 점으로 읽기` — 없는 키는 null과 undefined. `JSON.parse(null)`은 null, `JSON.parse(undefined)`는 SyntaxError(예제 6, `error-handling` 링크). 이미 있는 이름은 키보다 먼저 읽힌다. 대입은 표준과 Chromium 두 버전의 결과가 다르므로 `setItem`을 쓴다(확인용 `assign`). `for...in`에는 `getItem` 같은 메서드 이름도 나온다. 이미 있는 이름과 겹치는 키가 없으면 `Object.keys`로 저장한 키만 얻는다. 겹치는 키는 빠질 수 있다(확인용 `loop`에서 `length`).
    7. `### 저장할 수 없으면 QuotaExceededError` — 옛 값이 남는다(확인용 `quota`). 한도는 브라우저가 정한다. `QuotaExceededError`는 `DOMException`을 잇는 파생 인터페이스라고만 적고 링크하지 않는다.
    8. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록.
  - `## 예제`: 6개 각각 코드 블록 + PredictQuiz. 선택지는 부록 모델 전부와 정답. 정답 위치를 섞는다. 예제 3의 선택지는 길므로 화면에서 줄바꿈되는지 본다.
  - `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개: "storage 이벤트로 이 창의 변경도 알 수 있다" / "setItem을 부르면 늘 이벤트가 온다" / "이벤트를 받으면 getItem은 newValue와 같다" / "localStorage에 false를 넣으면 false로 읽힌다".
- 주의사항: 이벤트가 오는 곳의 주어는 "창"으로, 제외 기준은 "값을 바꾼 Storage 객체"로 쓴다. "다른 탭에만 온다"고 쓰지 않는다(같은 탭의 iframe에도 온다). "출처가 같은"을 빠뜨리지 않는다. "지금 코드가 끝난 뒤에 온다"의 주어는 늘 같은 탭의 iframe이다. "객체를 넣으면 내용이 사라진다"는 예제 5의 `{ name: 'kim' }`에 한정한다. 인용은 문장 전체. "저장되지 않는다"(점 대입)는 Chromium 두 버전의 실측으로만 적는다. "영구히 저장된다"고 쓰지 않는다. 표준 절 번호 금지. 끼운 문장 뒤 지시어 재확인. MDX의 `{`·`<`와 firstProseLine의 밑줄·별표 주의. 표 칸은 `rows.map`으로 그린다. 독자용 본문에 "테스트"를 쓰지 않는다. '객체'는 title·summary·tags에는 쓰지 않는다.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과.

### 3. 개념 테스트
- 대상: `app/concepts/local-storage/concept.test.ts`(`url-search-params/concept.test.ts` 형식, `launchBrowser`·`runBrowserExample` 사용).
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 정답 = expectedOutput, 선택지 = 모델 출력 / 부록의 소스 치환을 실행하면 부록 출력과 같고, 실제와 다르며, 서로 겹치지 않음 / strict 접두 동일 / 호출 표·값 표를 Chromium에서 실행해 모든 칸 대조 / 문서 표는 컨텍스트 하나에 탭 다섯 개를 여는 전용 코드(부록 `documents`)로 대조 / 다른 탭이 먼저 받을 수 있다는 문장은 부록 `timing`의 주소로 직접 연 탭으로 대조 / 확인용 코드 `quota`·`sandbox`·`assign`·`assignStrict`·`symbol`·`loop`·`objects`의 결과와 그것을 적은 본문 문장 대조(`noTouch`는 simplifications 문장과, `storageArea`·`session`은 본문에 쓴 경우만) / 표준 인용 문자열 / 행 번호 / 금지 표현(`다른 탭에만`, `영구`; Callout과 PredictQuiz 제외) / 본문 링크 = related.
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유한다. "이벤트가 오지 않음"은 고정 시간만 기다리지 않고, 같은 창에 반드시 오는 뒤따르는 변경을 하나 더 만들어 그것이 온 뒤 앞의 기록이 없는지 본다. 출처가 다른 탭에는 그런 변경이 없으므로 고정 대기를 쓴다. `timing`은 바쁜 대기 300ms로 앞뒤를 가르고, 프로세스 배치에 기대므로 흔들리면 값(`getItem`이 첫째 값)만 대조하지 말고 원인을 확인한다.
- 완료 조건: `npx vitest run app/concepts/local-storage` 통과. 표의 한 칸과 본문의 확인용 결과 하나를 일부러 바꾸면 실패하는지 확인하고 되돌린다.

### 4. 순위·등록
- 대상: 2절 고정 테스트 목록, `docs/content-guide.md`.
- 변경: 127→128, 118 이상 순위 +1, 새 pager 블록(118/128, 이전 `/concepts/url-search-params`, 다음 `/concepts/generator`), 이웃 두 블록의 href, `LOCAL_STORAGE_PATH`, a11y 케이스 `localStorage`, responsive 가로 스크롤 케이스, build-output describe(표 region 4개, `<details` 6개), content-guide 경로 목록.
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: `ConceptPager.test.tsx`의 127 두 줄을 빠뜨리지 않는다. 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept tests/content-integrity.test.ts` 통과, `grep -rn "/ 127" tests/e2e app/components app/lib` 0건(`app/concepts/typed-array`의 `/ 127,127`은 예제 출력이라 제외).

### 5. 전체 검증과 브라우저 확인
- 대상: 전체.
- 변경: 없음(검증만). 로드맵 문서 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(묶음으로 나눠 동시에 실행). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "local-storage|localStorage|홈 학습 순서 보기"`(공통 코드를 바꾸지 않으므로 관련 e2e만).
- 브라우저: `/concepts/local-storage`를 데스크톱과 375px·다크 모드로 열어 표 네 개가 표 안에서만 스크롤되는지, 퀴즈 6개의 정답 판정, 이전/다음 링크, 콘솔 오류 0을 확인한다.
- 회귀: `/concepts/url-search-params`의 다음 링크, `/concepts/generator`의 이전 링크, 홈의 `?q=` 검색.

## 부록
### 예제 원문과 출력

#### 예제 1: `other-window.html`

출력: `false dark dark / iframe theme null dark`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const child = document.body.appendChild(document.createElement('iframe')).contentWindow;
const mine = localStorage;
const theirs = child.localStorage;
const show = (who) => (e) => console.log(who, e.key, e.oldValue, e.newValue);
window.addEventListener('storage', show('parent'));
child.addEventListener('storage', show('iframe'));
mine.setItem('theme', 'dark');
console.log(mine === theirs, mine.getItem('theme'), theirs.getItem('theme'));
</script>
</body>
</html>
```

#### 예제 2: `via-frame.html`

출력: `false dark dark / parent theme null dark`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const child = document.body.appendChild(document.createElement('iframe')).contentWindow;
const mine = localStorage;
const theirs = child.localStorage;
const show = (who) => (e) => console.log(who, e.key, e.oldValue, e.newValue);
window.addEventListener('storage', show('parent'));
child.addEventListener('storage', show('iframe'));
theirs.setItem('theme', 'dark');
console.log(mine === theirs, mine.getItem('theme'), theirs.getItem('theme'));
</script>
</body>
</html>
```

#### 예제 3: `changes.html`

출력: `end 0 / ["n",null,"1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null]`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const child = document.body.appendChild(document.createElement('iframe')).contentWindow;
const theirs = child.localStorage;
child.addEventListener('storage', (e) => {
  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));
});
localStorage.setItem('n', '1');
localStorage.setItem('n', 1);
localStorage.setItem('n', '2');
localStorage.removeItem('none');
localStorage.removeItem('n');
localStorage.setItem('a', '1');
localStorage.setItem('b', '2');
localStorage.clear();
localStorage.clear();
console.log('end', theirs.length);
</script>
</body>
</html>
```

#### 예제 4: `stale.html`

출력: `end 2 / null 1 2 / 1 2 2`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
const child = document.body.appendChild(document.createElement('iframe')).contentWindow;
const theirs = child.localStorage;
child.addEventListener('storage', (e) => {
  console.log(e.oldValue, e.newValue, theirs.getItem('step'));
});
localStorage.setItem('step', '1');
localStorage.setItem('step', '2');
console.log('end', theirs.getItem('step'));
</script>
</body>
</html>
```

#### 예제 5: `strings.html`

출력: `string yes no / [object Object] / {"name":"kim"}`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
localStorage.setItem('open', false);
const open = localStorage.getItem('open');
console.log(typeof open, open ? 'yes' : 'no', JSON.parse(open) ? 'yes' : 'no');
const user = { name: 'kim' };
localStorage.setItem('user', user);
console.log(localStorage.getItem('user'));
localStorage.setItem('user', JSON.stringify(user));
user.name = 'lee';
console.log(localStorage.getItem('user'));
</script>
</body>
</html>
```

#### 예제 6: `access.html`

출력: `dark dark / null undefined / 2 10 / null SyntaxError`

```html
<!doctype html>
<html lang="ko">
<head><meta charset="utf-8"></head>
<body>
<script>
localStorage.theme = 'dark';
console.log(localStorage.getItem('theme'), localStorage.theme);
console.log(localStorage.getItem('none'), localStorage.none);
localStorage.setItem('length', '10');
console.log(localStorage.length, localStorage.getItem('length'));
function parse(text) {
  try {
    return JSON.parse(text);
  } catch (e) {
    return e.name;
  }
}
console.log(parse(localStorage.getItem('none')), parse(localStorage.none));
</script>
</body>
</html>
```

### 오답 모델 24개

`[찾을 글자, 바꿀 글자]`를 예제 소스에 차례로 적용한다(찾을 글자는 정확히 한 번 나온다). 이름은 틀린 설명, 뒤의 값은 실제로 실행한 출력이다.

예제 1

- 1A 값을 바꾼 창에도 온다: `false dark dark / parent theme null dark / iframe theme null dark`

```js
["child.addEventListener('storage', show('iframe'));","for (const w of [window, child]) w.addEventListener('storage', (e) => { show('parent')(e); show('iframe')(e); });"]
```

- 1B 리스너가 setItem 안에서 바로 불린다: `iframe theme null dark / false dark dark`

```js
["child.addEventListener('storage', show('iframe'));",""]
["mine.setItem('theme', 'dark');","show('iframe')({ key: 'theme', oldValue: null, newValue: 'dark' });\nmine.setItem('theme', 'dark');"]
```

- 1C 같은 탭의 iframe에는 오지 않는다: `false dark dark`

```js
["child.addEventListener('storage', show('iframe'));",""]
```

- 1D iframe은 저장소를 따로 가진다: `false dark null`

```js
["child.addEventListener('storage', show('iframe'));",""]
["theirs.getItem('theme')","child.sessionStorage.getItem('theme')"]
```

- 1E 두 창의 localStorage는 같은 객체다: `true dark dark / iframe theme null dark`

```js
["mine === theirs","mine === localStorage"]
```

예제 2

- 2A 코드를 실행한 창에는 오지 않는다: `false dark dark / iframe theme null dark`

```js
["show('parent')","show('iframe')"]
```

- 2B 두 창 모두에 온다: `false dark dark / parent theme null dark / iframe theme null dark`

```js
["window.addEventListener('storage', show('parent'));","for (const w of [window, child]) w.addEventListener('storage', (e) => { show('parent')(e); show('iframe')(e); });"]
```

- 2C 두 창 모두에 오지 않는다: `false dark dark`

```js
["window.addEventListener('storage', show('parent'));",""]
```

- 2D iframe의 localStorage에 넣은 값은 iframe만 읽는다: `false null dark`

```js
["window.addEventListener('storage', show('parent'));",""]
["mine.getItem('theme')","sessionStorage.getItem('theme')"]
```

예제 3

- 3A setItem을 부를 때마다 이벤트가 온다: `end 0 / ["n",null,"1"] / ["n","1","1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null]`

```js
["  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));","  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));\n  if (e.key === 'n' && e.oldValue === null) console.log('[\"n\",\"1\",\"1\"]');"]
```

- 3B 없는 키를 지워도 이벤트가 온다: `end 0 / ["n",null,"1"] / ["n","1","2"] / ["none",null,null] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null]`

```js
["  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));","  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));\n  if (e.newValue === '2' && e.key === 'n') console.log('[\"none\",null,null]');"]
```

- 3C clear는 지운 키마다 이벤트를 보낸다: `end 0 / ["n",null,"1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / ["a","1",null] / ["b","2",null]`

```js
["localStorage.clear();\nlocalStorage.clear();","localStorage.removeItem('a');\nlocalStorage.removeItem('b');"]
```

- 3D 빈 저장소에 clear를 불러도 이벤트가 온다: `end 0 / ["n",null,"1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null] / [null,null,null]`

```js
["  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));","  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));\n  if (e.key === null) console.log('[null,null,null]');"]
```

예제 4

- 4A newValue는 이벤트를 받을 때의 값이다: `end 2 / null 2 2 / 1 2 2`

```js
["e.newValue, ","theirs.getItem('step'), "]
```

- 4B getItem은 그 이벤트를 일으킨 때의 값을 준다: `end 2 / null 1 1 / 1 2 2`

```js
["e.newValue, theirs.getItem('step')","e.newValue, e.newValue"]
```

- 4C 연달아 바꾸면 이벤트가 하나로 합쳐진다: `end 2 / null 2 2`

```js
["localStorage.setItem('step', '1');\n",""]
```

예제 5

- 5A 넣은 값의 타입이 그대로 남는다: `boolean no no / {"name":"kim"} / {"name":"kim"}`

```js
["localStorage.getItem('open')","false"]
["console.log(localStorage.getItem('user'));\nlocalStorage.setItem('user', JSON","console.log(JSON.stringify(user));\nlocalStorage.setItem('user', JSON"]
```

- 5B 문자열 'false'는 조건에서 거짓이다: `string no no / [object Object] / {"name":"kim"}`

```js
["open ? 'yes' : 'no', J","open !== 'false' ? 'yes' : 'no', J"]
```

- 5C 객체를 넣으면 JSON으로 바뀐다: `string yes no / {"name":"kim"} / {"name":"kim"}`

```js
["localStorage.setItem('user', user);","localStorage.setItem('user', JSON.stringify(user));"]
```

- 5D 저장한 뒤 객체를 바꾸면 저장한 값도 바뀐다: `string yes no / [object Object] / {"name":"lee"}`

```js
["user.name = 'lee';","user.name = 'lee';\nlocalStorage.setItem('user', JSON.stringify(user));"]
```

예제 6

- 6A 없는 키는 둘 다 undefined다: `dark dark / undefined undefined / 2 10 / SyntaxError SyntaxError`

```js
["localStorage.getItem('none'), localStorage.none);\nlocalStorage.set","localStorage.none, localStorage.none);\nlocalStorage.set"]
["parse(localStorage.getItem('none'))","parse(localStorage.none)"]
```

- 6B 없는 키는 둘 다 null이다: `dark dark / null null / 2 10 / null null`

```js
["localStorage.getItem('none'), localStorage.none);\nlocalStorage.set","localStorage.getItem('none'), localStorage.getItem('none'));\nlocalStorage.set"]
["parse(localStorage.none)","parse(localStorage.getItem('none'))"]
```

- 6C 'length' 키를 넣으면 length가 그 값이 된다: `dark dark / null undefined / 10 10 / null SyntaxError`

```js
["console.log(localStorage.length,","console.log(localStorage.getItem('length'),"]
```

- 6D 'length' 키는 저장되지 않는다: `dark dark / null undefined / 1 null / null SyntaxError`

```js
["localStorage.setItem('length', '10');",""]
```

### 문서 표(`documentRows`)

열: 문서 | localStorage 값 | 그 문서의 storage 이벤트 | sessionStorage 값 | sessionStorage 변경의 이벤트. 앞 창(`http://example.test/`)이 자기 `localStorage`와 `sessionStorage`로 값을 바꿨을 때다.

```text
값을 바꾼 창 | 읽힌다 | 오지 않는다 | 읽힌다 | 오지 않는다
그 창 안의 같은 출처 iframe | 읽힌다 | 온다 | 읽힌다 | 온다
주소로 직접 연 같은 출처의 다른 탭 | 읽힌다 | 온다 | 읽히지 않는다 | 오지 않는다
포트가 다른 탭(http://example.test:8080) | 읽히지 않는다 | 오지 않는다 | 읽히지 않는다 | 오지 않는다
스킴이 다른 탭(https://example.test) | 위와 같음
호스트가 다른 탭(http://sub.example.test) | 위와 같음
```

호출 표(`eventRows`)와 값 표(`valueRows`)는 아래 `eventTable`·`stringTable`의 결과를 그대로 쓴다. 호출 표의 열: 저장된 값 | 호출 | key | oldValue | newValue(이벤트가 없으면 "이벤트 없음"). 값 표의 열: 넣은 값 | 읽은 문자열 | `if`에서 | `JSON.stringify`로 넣고 `JSON.parse`로 읽은 값.

### 확인용 코드와 결과

`log`는 인수를 ` | `로 이어 출력하고, `mk`는 iframe을 만들어 그 창을 돌려주고, `T`는 함수를 실행해 오류면 이름을 돌려준다.

- `eventTable`

```text
const w=mk();w.localStorage;let got=[],done;w.addEventListener('storage',e=>e.key==='end'?e.newValue!==null&&done():got.push(S([e.key,e.oldValue,e.newValue])));const flush=()=>new Promise(r=>{done=()=>{done=()=>{};r()};localStorage.setItem('end',String(Math.random()))});(async()=>{for(const [pre,label,f] of [[[],"setItem('n','1')",()=>localStorage.setItem('n','1')],[[['n','1']],"setItem('n','1')",()=>localStorage.setItem('n','1')],[[['n','1']],"setItem('n','2')",()=>localStorage.setItem('n','2')],[[['n','1']],"localStorage.n='2'",()=>{localStorage.n='2'}],[[['n','1']],"removeItem('n')",()=>localStorage.removeItem('n')],[[['n','1']],'delete localStorage.n',()=>{delete localStorage.n}],[[],"removeItem('n')",()=>localStorage.removeItem('n')],[[['n','1'],['m','2']],'clear()',()=>localStorage.clear()],[[],'clear()',()=>localStorage.clear()]]){localStorage.clear();for(const [k,v] of pre)localStorage.setItem(k,v);await flush();localStorage.removeItem('end');await new Promise(r=>setTimeout(r,0));got=[];f();const after=S(Object.entries(localStorage).sort());await flush();log(S(pre),label,got.join(' ')||'-',after)}})()
→ [] | setItem('n','1') | ["n",null,"1"] | [["n","1"]]
→ [["n","1"]] | setItem('n','1') | - | [["n","1"]]
→ [["n","1"]] | setItem('n','2') | ["n","1","2"] | [["n","2"]]
→ [["n","1"]] | localStorage.n='2' | ["n","1","2"] | [["n","2"]]
→ [["n","1"]] | removeItem('n') | ["n","1",null] | []
→ [["n","1"]] | delete localStorage.n | ["n","1",null] | []
→ [] | removeItem('n') | - | []
→ [["n","1"],["m","2"]] | clear() | [null,null,null] | []
→ [] | clear() | - | []
```

- `stringTable`

```text
const sh=v=>typeof v==='bigint'?v+'n':v===undefined?'undefined':Object.is(v,NaN)?'NaN':S(v);for(const v of [false,0,NaN,'',null,undefined,10n,[1,2],{a:1}]){localStorage.setItem('v',v);const g=localStorage.getItem('v');const j=T(()=>{localStorage.setItem('v',S(v));return sh(JSON.parse(localStorage.getItem('v')))});log(sh(v),S(g),!!g,j)}
→ false | "false" | true | false
→ 0 | "0" | true | 0
→ NaN | "NaN" | true | null
→ "" | "" | false | ""
→ null | "null" | true | null
→ undefined | "undefined" | true | SyntaxError
→ 10n | "10" | true | TypeError
→ [1,2] | "1,2" | true | [1,2]
→ {"a":1} | "[object Object]" | true | {"a":1}
```

- `quota`

```text
localStorage.setItem('a','old');let e0;try{localStorage.setItem('a','x'.repeat(6*1024*1024))}catch(e){e0=e}log(e0.name,e0 instanceof DOMException,localStorage.getItem('a'))
→ QuotaExceededError | true | old
```

- `sandbox`

```text
const f=document.createElement('iframe');f.sandbox='allow-scripts';f.srcdoc=`<script>let r;try{r=String(localStorage)}catch(e){r=e.name+' '+(e instanceof DOMException)}parent.postMessage(r,'*')</`+`script>`;addEventListener('message',e=>log(e.data));document.body.append(f)
→ SecurityError true
```

- `assign`

```text
localStorage.length='L';log(localStorage.length,localStorage.getItem('length'));localStorage.getItem='G';log(typeof localStorage.getItem,Storage.prototype.getItem.call(localStorage,'getItem'),T(()=>localStorage.getItem('x')))
→ 0 | null
→ string | null | TypeError
```

- `assignStrict`

```text
(()=>{'use strict';log(T(()=>{localStorage.length='L';return 'ok'}),localStorage.getItem('length'))})()
→ TypeError | null
```

- `symbol`

```text
log(T(()=>localStorage.setItem('v',Symbol('s'))),T(()=>localStorage.setItem('v')),localStorage.length)
→ TypeError | TypeError | 0
```

- `loop`

```text
localStorage.setItem('n','1');let a=[];for(const k in localStorage)a.push(k);log(S(Object.keys(localStorage)),a.includes('getItem'),a.includes('n'),a.includes('length'));localStorage.setItem('length','x');log(localStorage.length,S(Object.keys(localStorage)))
→ ["n"] | true | true | true
→ 2 | ["n"]
```

- `storageArea`

```text
const w=mk();w.localStorage;w.addEventListener('storage',e=>log(e.storageArea===w.localStorage,e.url));localStorage.setItem('a','1')
→ true | http://example.test/
```

- `objects`

```text
for(const v of [{name:'kim'},[1,2],/a+/,{toString(){return 'kept'}}]){localStorage.setItem('v',v);log(localStorage.getItem('v'))}
→ [object Object]
→ 1,2
→ /a+/
→ kept
```

- `session`

```text
const w=mk();w.sessionStorage;w.addEventListener('storage',e=>log(e.key,e.storageArea===w.sessionStorage));sessionStorage.setItem('s','1');log(localStorage.getItem('s'),w.sessionStorage.getItem('s'))
→ null | 1
→ s | true
```

- `noTouch`

```text
const w=mk();w.addEventListener('storage',e=>log('iframe',e.key));localStorage.setItem('a','1')
→ iframe | a
```

- `documents`(탭 여러 개를 여는 Playwright 코드. 결과의 칸은 localStorage 값, 이벤트, sessionStorage 값, 이벤트)

```js
const URLS = {
  self: 'http://example.test/',
  tab: 'http://example.test/other',
  port: 'http://example.test:8080/',
  scheme: 'https://example.test/',
  host: 'http://sub.example.test/',
}
async function documents(browser) {
  const context = await browser.newContext()
  await context.route('**/*', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><body></body>' }))
  const pages = {}
  for (const [name, url] of Object.entries(URLS)) {
    pages[name] = await context.newPage()
    await pages[name].goto(url)
    await pages[name].evaluate((withFrame) => {
      window.frame = withFrame && document.body.appendChild(document.createElement('iframe')).contentWindow
      for (const w of [window, window.frame].filter(Boolean)) {
        w.got = []
        void [w.localStorage, w.sessionStorage]
        w.addEventListener('storage', (e) => w.got.push(e.storageArea === w.localStorage ? 'local' : 'session'))
      }
    }, name === 'self')
  }
  await pages.self.evaluate(() => {
    localStorage.setItem('k', 'v')
    sessionStorage.setItem('k', 'v')
  })
  await pages.self.waitForFunction(() => window.frame.got.length === 2)
  await pages.tab.waitForFunction(() => window.got.length === 1)
  await pages.self.waitForTimeout(200)
  const read = (w) => [w.localStorage.getItem('k'), w.got.includes('local'), w.sessionStorage.getItem('k'), w.got.includes('session')]
  const rows = { self: await pages.self.evaluate(`(${read})(window)`), iframe: await pages.self.evaluate(`(${read})(window.frame)`) }
  for (const name of ['tab', 'port', 'scheme', 'host']) rows[name] = await pages[name].evaluate(`(${read})(window)`)
  await pages.self.reload()
  rows.reload = await pages.self.evaluate(() => [localStorage.getItem('k'), sessionStorage.getItem('k')])
  await context.close()
  return rows
}
```

```text
→ self: ["v",false,"v",false]
→ iframe: ["v",true,"v",true]
→ tab: ["v",true,null,false]
→ port: [null,false,null,false]
→ scheme: [null,false,null,false]
→ host: [null,false,null,false]
→ reload: ["v","v"]
```

- `timing`(탭 두 개를 여는 Playwright 코드. 결과의 칸은 newValue, 그때의 getItem, 바꾼 코드가 끝난 뒤에 받았는지)

```js
async function timing(browser, how) {
  const context = await browser.newContext()
  await context.route('**/*', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><body></body>' }))
  const self = await context.newPage()
  await self.goto('http://example.test/')
  await self.evaluate(() => sessionStorage.setItem('s', 'v'))
  let tab
  if (how === 'open') {
    ;[tab] = await Promise.all([context.waitForEvent('page'), self.evaluate(() => void window.open('/other'))])
    await tab.waitForLoadState()
  } else {
    tab = await context.newPage()
    await tab.goto('http://example.test/other')
  }
  const copied = await tab.evaluate(() => sessionStorage.getItem('s'))
  const listen = (w) => {
    w.got = []
    void w.localStorage
    w.addEventListener('storage', (e) => w.got.push([e.newValue, w.localStorage.getItem('step'), Date.now()]))
  }
  await tab.evaluate(`(${listen})(window)`)
  await self.evaluate(`window.frame = document.body.appendChild(document.createElement('iframe')).contentWindow; (${listen})(window.frame)`)
  const end = await self.evaluate(() => {
    const busy = (ms) => { const t = Date.now(); while (Date.now() - t < ms); }
    localStorage.setItem('step', '1')
    busy(300)
    localStorage.setItem('step', '2')
    busy(300)
    return Date.now()
  })
  await tab.waitForFunction(() => window.got.length === 2)
  await self.waitForFunction(() => window.frame.got.length === 2)
  const read = async (page, w) => (await page.evaluate(`${w}.got`)).map(([n, v, t]) => [n, v, t >= end])
  const result = { copied, tab: await read(tab, 'window'), iframe: await read(self, 'window.frame') }
  await context.close()
  return result
}
```

```text
→ goto {"copied":null,"tab":[["1","1",false],["2","2",false]],"iframe":[["1","2",true],["2","2",true]]}
→ open {"copied":"v","tab":[["1","2",true],["2","2",true]],"iframe":[["1","2",true],["2","2",true]]}
```

## 변경 이력

- 2026-12-23 (리뷰 지적): 본문 문장의 조건 보완. summary의 "다른 탭과 iframe"을 "나머지 창(다른 탭, iframe, 바깥 창)"으로 바꿈. 승인된 동작·범위는 그대로라 재승인 없이 진행 — 영향 단계 1·2·3
- 2026-12-23 (사용자 검토 7건 + 선택 2건): 모두 반영. 승인된 범위의 설명을 보완한 것이라 재승인 없이 진행 — 영향 단계 1·2·3
  - `Object.keys` 문장에 무엇을 저장했는지 적음 / `storageArea`로 저장소 가리기 / 인용의 `thisDocument` 풀이 / "이벤트가 실행된다"를 이벤트를 보내는 일과 리스너로 나눔(모델 1B 이름 변경) / 표준은 Storage 객체를 문서마다 둔다는 단순화 / `key(i)`로 모든 키 얻기(제외 목록은 "키의 순서"만 남김) / 불투명 출처는 `localStorage`에 접근하는 순간 `SecurityError`
  - 선택: `window.open` 탭의 시점은 같은 browsing context group의 이벤트 루프 공유로 설명(HTML 표준의 "obtain a similar-origin window agent", "create a new auxiliary browsing context" 원문 확인) / WPT `storage_builtins`를 참고 자료에 추가(원본에서 메서드 이름에 대입해도 저장되고 메서드는 그대로인지 검사하는 것을 확인)
  - 확인한 차이: `src` 없는 iframe을 같은 출처로 이동시키면 표준은 window를 재사용하지만, Chromium 156·Chrome 159에서는 window(`Object`)와 `localStorage` 객체가 모두 새것이었음. 본문에는 쓰지 않음
- 2026-12-23 (사용자 재검토 1건 + 선택 1건): 모두 반영 — 영향 단계 2·3
  - `storageArea` 비교는 리스너 함수가 만들어진 창에 따라 갈림: 바깥 창에서 만든 함수 안의 `localStorage`로는 늘 `false`라 `child.localStorage`와 비교한다고 적음(확인용 `areas`에 세 비교를 모두 넣음)
  - 이벤트 루프가 따로여도 끝나기 전에 받는다는 보장은 없음(HTML 표준: 여러 window event loop가 한 스레드에서 협력적으로 스케줄될 수 있음)

## 구현 진행

- baseline (2026-12-23, `29f9692`): lint 오류·경고 0 / typecheck 통과 / format:check 통과 / vitest(content-integrity·result-tables·app/lib·components/concept) 2027개 통과. build·e2e는 5단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자 변경), `.claude/plans/local-storage.md`(이 문서)
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록과 글자까지 같음, examples.test 6개 통과, typecheck 통과, summary 141자
- [x] 2. 본문 — content-integrity·result-tables 통과, 전문을 읽고 표준 사본·확인용 결과와 대조. 메인이 문장 11곳을 다듬고 인용을 표준의 원래 구조(문장·목록 2개·문단)로 고침
- [x] 3. 개념 테스트 — 19개 통과(3번 되풀이, 약 10초). 표의 칸, 본문 문장, 행 번호를 일부러 바꾸면 실패하는 것을 확인하고 되돌림
- [x] 4. 순위·등록 — app/lib·components/concept 45개 통과, `/ 127` 0건, navigation 순위 102곳·이전/다음 href 201곳을 order 정렬과 대조해 불일치 0
- [x] 5. 전체 검증과 브라우저 확인 — lint·format·typecheck 통과, vitest 10433개(다섯 묶음의 합), test:build 974개, e2e 24개(navigation 16 + 관련 8) 통과. 데스크톱·375px·다크에서 표 4개는 표 안에서만 스크롤, 퀴즈 6개 정답 판정, 이전/다음 링크, 홈 `?q=storage` 확인
  - 첫 전체 실행에서 브라우저를 닫는 hook 시간 초과 3건: 묶음 셋을 작업자 제한 없이 동시에 돌려 생긴 과부하. `--maxWorkers`로 제한해 재실행하니 통과
- 리뷰 1차(Sonnet 2개: 정확성·요구사항 / 엣지 케이스·실패 경로, 메인이 Chromium 156·Chrome 159와 표준 사본으로 재현): Critical 0 · High 6(수정) · Medium 0 · Low 2(보고)
  - High(수정): 빈 저장소 전제가 없어 예제 1을 새로고침하면 오답 선택지와 같은 출력 / `noopener`로 연 탭은 sessionStorage 복사가 없고 이벤트를 먼저 받음 / sessionStorage 문장에 "출처가 같은" 누락 / 프로토타입 체인에 있는 이름은 키가 없어도 점으로 읽으면 undefined가 아님 / "저장한 값보다 먼저 읽힙니다"가 저장한 값도 읽히는 것처럼 보임 / summary의 이벤트가 오는 곳에 바깥 창 누락
  - 함께 고친 문장: `[[Set]]`과 `Object.keys`의 근거가 Web IDL임을 밝힘, `newValue` 문장의 "따라서", simplifications의 DOMException 안내
  - Low(남김): `concept.test.ts` 문서 표에서 출처가 다른 세 탭은 리스너가 동작한다는 대조 없이 300ms 대기로 "오지 않는다"를 판정 / `timing`은 바쁜 대기 300ms에 기댐(3개 동시 실행에서 흔들림 없음)
- 재리뷰(메인): 고친 문장을 표준 사본과 Chromium 두 버전 결과로 다시 대조, 개념 테스트 21개로 늘려 통과
- 사용자 검토 반영(7건 + 선택 2건, `변경 이력` 참고): 지적마다 Chromium 156·Chrome 159 실행이나 표준·WPT 원본으로 확인한 뒤 반영. 개념 테스트 22개. 끼운 문단 뒤에서 모호해진 문장 2곳을 함께 고침
- 재검증: lint·format·typecheck 통과, vitest 10434개(7454 + 2077 + 903), test:build 974개, e2e 24개 통과. 재리뷰(메인)에서 새 지적 없음
- 사용자 재검토 반영(1건 + 선택 1건): `areas`를 Chromium 156·Chrome 159에서 실행하고 표준의 스레드 문장을 확인해 반영. 재검증 vitest 10434개, test:build 974개, e2e 24개 통과
- 승인 시점 상태(`git status --short`, 계획 문서·검수 가이드 제외):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/local-storage/
 9 files changed, 171 insertions(+), 114 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 순위·등록. 다른 개념의 본문은 바꾸지 않음). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 예제가 빈 저장소에서 시작한다는 전제와, 새로고침하면 예제 1의 출력이 달라진다는 것을 밝힘.
  - `noopener` 유무에 따른 차이, 이벤트 루프를 함께 쓰는 조건, `storageArea` 비교, `key(i)`로 모든 키를 얻는 방법을 더함. 제외 목록의 "키의 순서와 `key(n)`"은 "키의 순서"로 줄임.
  - summary의 이벤트가 오는 곳을 "나머지 창(다른 탭, iframe, 바깥 창)"으로 고침.
  - 확인용 코드를 계획 부록보다 늘려 새 문장들을 실행 결과와 묶음(개념 테스트 22개).
  - reviewedAt 2026-12-23 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 6건(모두 본문·요약 문장의 조건) 수정·재리뷰 통과. 사용자가 전달한 검토 7건과 선택 2건, 재검토 1건과 선택 1건 모두 반영. 남긴 Low 2건은 보고한 뒤 최종 승인으로 그대로 둠.

### 후속 작업
- [ ] 다음 로드맵 범위 사용자 확인(로드맵 14 완료)
- [ ] (선택) 남긴 Low 2건: 문서 표 테스트의 출처가 다른 세 탭에 리스너가 동작한다는 대조 추가, `timing`이 바쁜 대기 300ms에 기대는 것

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 이벤트를 받는 시점을 "지금 코드가 끝난 뒤"로 일반화하지 않음 — 초안은 그렇게 썼지만 주소로 직접 연 탭은 코드가 끝나기 전에 받았다. 같은 탭의 iframe으로 한정했다.
- [Claude 판단] 예제가 빈 저장소에서 시작한다고 본문에 밝힘 — 예제에 `clear()`를 넣지 않고 문장으로 적었다. 새로고침하면 예제 1이 오답 선택지와 같은 출력을 내기 때문이다.
- [Claude 판단] 점 대입과 `Object.keys`는 표준과 Chromium의 결과를 나눠 적음 — 한쪽만 적으면 다른 쪽에서 틀린 설명이 된다.
- [Claude 판단] `key(i)`를 부르는 동안 저장소를 바꾸지 말라고 덧붙임 — 표준은 저장소를 바꾸면 순서가 달라질 수 있다고 밝힌다.
- [무검토 승인] "다른 탭"을 iframe 예제로 보임 — 예제 실행기가 탭 하나만 열고, 표준에서 iframe도 같은 규칙을 따른다. 다른 탭의 결과는 탭을 여러 개 여는 테스트로 확인한다.
- [무검토 승인] iframe의 `localStorage`로 바꾸는 경우를 넣고 시뮬레이터는 두지 않음 — 제목의 답이 "창"이 아니라 "값을 바꾼 `Storage` 객체"임을 보이는 데 필요하다.
- `storageArea` 비교가 리스너 함수를 만든 창에 따라 갈리는 것, 이벤트 루프 공유로 시점을 설명한 것, 문서마다 `Storage` 객체를 둔다는 단순화, `thisDocument` 풀이 — 사용자가 전달한 검토로 반영.

#### 배경지식
- 표준은 메서드를 부른 `Storage` 객체를 뺀, 종류와 출처가 같은 객체마다 그 창에 이벤트를 보내는 태스크를 넣는다.
- 같은 browsing context group에서 출처가 같은 창들은 이벤트 루프를 함께 쓴다. `noopener` 없이 `window.open`으로 연 탭은 연 창과 같은 그룹이다.
- `setItem`은 값을 ToString으로 바꾼다. `'false'`는 비어 있지 않은 문자열이라 조건에서 참이다.
- 함수 안의 `localStorage`는 함수를 등록한 창이 아니라 만든 창의 전역 객체에서 찾는다.

#### 확인 질문
1. 바깥 창의 스크립트가 `child.localStorage.setItem('theme', 'dark')`를 실행하면 이벤트는 어느 창에 오는가?
   <details><summary>답</summary>바깥 창에 온다. 빠지는 것은 코드를 실행한 창이 아니라 값을 바꾼 `Storage` 객체, 곧 iframe의 것이다(예제 2).</details>
2. `setItem`을 두 번 연달아 부른 뒤 같은 탭의 iframe이 첫 이벤트를 받을 때 `newValue`와 `getItem`은 왜 다른가?
   <details><summary>답</summary>`newValue`는 첫 변경의 값이고 `getItem`은 읽는 때의 값이다. iframe은 이벤트 루프를 함께 써서 두 번의 변경이 모두 끝난 뒤에 이벤트를 받는다(예제 4).</details>
3. 주소로 직접 연 탭과 `noopener` 없이 `window.open`으로 연 탭은 왜 이벤트를 받는 시점이 달랐는가?
   <details><summary>답</summary>뒤의 탭은 연 창과 같은 그룹이라 이벤트 루프를 함께 쓴다. 앞의 탭은 이벤트 루프가 따로여서 코드가 끝나기 전에 받을 수 있지만 보장되지는 않는다(content.mdx의 "이벤트를 받을 때는…" 절).</details>
4. 예제 1의 `show` 함수 안에서 `e.storageArea === localStorage`를 쓰면 왜 늘 `false`인가?
   <details><summary>답</summary>`show`는 바깥 창에서 만든 함수라 그 안의 `localStorage`는 바깥 창의 객체다. `e.storageArea`는 이벤트를 받는 iframe 창의 객체이므로 `child.localStorage`와 비교해야 한다(content.mdx의 "storage 이벤트는…" 절).</details>
5. 예제 1을 새로고침하면 왜 이벤트가 오지 않는가?
   <details><summary>답</summary>`dark`가 이미 저장되어 있다. `setItem`은 저장된 값과 새 값이 같으면 이벤트를 보내기 전에 끝난다(content.mdx의 "예제" 절).</details>
