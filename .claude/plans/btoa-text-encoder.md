# btoa와 TextEncoder(btoa-text-encoder) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-30
- 기준: `main` @ `3b126e0`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "btoa와 TextEncoder: btoa('한글')은 왜 오류일까"가 학습 순서 112번째(전체 136개)로 추가됩니다. 앞은 "상대 주소", 뒤는 "JSON"입니다.
- 페이지가 Chromium 실행 결과로 보이는 것
  - base64는 바이트를 영문자와 숫자 같은 64가지 글자로 적는 방법입니다. `btoa`는 글자 하나를 바이트 하나로 보기 때문에 한글을 받지 못하고 오류를 냅니다.
  - `é`는 오류가 나지 않지만, 흔히 쓰는 UTF-8 방식의 결과와 다릅니다.
  - 한글을 base64로 적으려면 먼저 `TextEncoder`로 바이트로 바꿉니다. "한글"은 6바이트입니다.
  - `atob`로 되돌린 결과는 원래 글자가 아니라 바이트를 하나씩 나타내는 문자열입니다. `TextDecoder`로 한 번 더 읽어야 한글이 됩니다.
  - `atob`는 끝의 `=`이 없거나 띄어쓰기, 탭, 줄바꿈이 있어도 읽습니다. `=`이 있는데 전체 길이가 맞지 않거나, 주소용 base64에 쓰는 `-`와 `_`가 있으면 오류를 냅니다.
  - 바이트를 나눠 받아 따로 읽으면, 중간에서 잘린 글자가 깨집니다. 같은 디코더로 이어 읽는 옵션(`stream: true`)을 켜면 잘린 글자도 온전히 읽힙니다.
  - 이미지처럼 UTF-8로 읽을 수 없는 바이트가 든 데이터를 글자로 읽었다가 되돌리면 원래 값이 바뀝니다. base64를 거치면 그대로입니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "글자마다 `btoa`와 UTF-8의 결과" 표(10행), "입력마다 되돌린 결과" 표(15행), "바이트마다 읽은 글자" 표(10행), 흔한 오해 4개를 둡니다.
- "TypedArray"와 "문자열 길이와 UTF-16" 페이지에서 새 페이지로 가는 문장을 하나씩 더합니다. 두 페이지의 검토일은 그대로 둡니다.
- 112번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 두 페이지의 나머지 본문과 다른 개념 페이지.
- 사이트 공통 화면과 공통 코드, 예제를 실행하는 검사 도구.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/btoa-text-encoder`이고, 홈에서는 "브라우저" 분류에 넣습니다.
- 새 방법인 `toBase64`와 `fromBase64`(2026년판 JavaScript)도 짧은 절 하나로 다룹니다. 로드맵이 계획 때 정하라고 남겨 둔 것입니다. 예제와 퀴즈는 옛 브라우저에서도 되는 `btoa`와 `atob`로 만들고, 새 방법은 비교 표와 확인용 코드로만 보입니다. 프로젝트가 쓰는 Node 24에는 아직 없다고 적습니다.
- 실무에서 자주 겪는 것을 짧게 더합니다.
  - 바이트가 아주 많을 때 흔히 쓰는 한 줄 코드가 오류를 내는 것.
  - base64 값을 주소의 쿼리에 그대로 붙이고 `URLSearchParams`로 읽으면 `+`가 공백이 되는 것.
  - base64는 암호화가 아니라는 것.
- 뺀 것
  - UTF-8이 아닌 인코딩으로 읽기(`latin1`이라는 이름의 함정 한 가지만 적습니다).
  - 스트림용 `TextDecoderStream`과 `TextEncoderStream`, `encodeInto`, `setFromBase64`.
  - `data:` 주소, Blob과 FileReader, Node의 `Buffer`.
  - `unescape`를 쓰는 옛 방법, 인증 토큰(JWT)의 구조.
- 출력 줄은 ` / ` 대신 ` | `로 이어 적습니다. base64 글자에 `/`가 있어 헷갈리기 때문입니다.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.
- 예제와 표, 확인용 코드의 결과는 Chromium과 WebKit에서 모두 같았습니다. Firefox는 확인하지 않았다고 적습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "`btoa`는 영어만 받는다"고 쓰면 틀립니다. `é`나 `ÿ`는 받습니다. 받는 것과 결과가 UTF-8인 것은 다른 문제입니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 표 네 개의 데이터를 만듭니다.
2. 본문 — 동작 원리, 예제와 퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. TypedArray·UTF-16 페이지 연결 — 새 페이지를 가리키는 문장을 하나씩 더합니다.
4. 개념 테스트 — 표와 본문의 값을 Chromium 실행과 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
5. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 24개(새 파일 12개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (표준 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 16의 3번(`.claude/plans/concept-roadmap-extras-16.md`)을 새 개념 페이지로 쓴다: `btoa`가 받는 글자의 범위, 글자를 UTF-8 바이트로 바꾸기, `atob`의 결과를 글자로 되돌리기, 조각난 바이트의 디코드.
- 유지할 동작: 공통 코드, 다른 개념의 예제·표·`reviewedAt`.
- 용어: 코드 유닛·코드 포인트·짝 없는 서로게이트(`string-utf16`과 같게), 글자(이 페이지에서는 코드 포인트 하나. 화면에서 한 글자여도 e+U+0301은 둘이다), 바이트, 바이너리 문자열(binary string, MDN의 이름. Infra 표준은 isomorphic string: 글자 하나가 바이트 하나를 나타내는, 코드 포인트가 모두 U+00FF 이하인 문자열), 인코드·디코드(글자↔바이트는 "UTF-8로 인코드/디코드", 바이트↔base64는 "base64로 적는다/푼다"로 구별해 쓴다), 채움 글자(padding, `=`), base64url.
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 같은 목록, 8개): UTF-8이 아닌 인코딩으로 디코드하기, `TextDecoderStream`과 `TextEncoderStream`, `encodeInto`와 `setFromBase64`, `data:` 주소, Blob과 FileReader, Node의 `Buffer`, `unescape`를 쓰는 옛 방법, JWT의 구조.

## 2. 사실과 추정
### 사실
원문 사본(2026-12-30 받음): `/private/tmp/claude-502/s/454145310216/scratchpad/b64/`(`wapi.txt` = WHATWG HTML 8.3절, `infra.txt` = WHATWG Infra, `enc.txt` = WHATWG Encoding 2026-12-21판, `ref_8.txt` = ECMA-262 초안).
- `btoa`(`wapi.txt:4792-4797`): 코드 포인트가 U+00FF보다 큰 글자가 하나라도 있으면 `InvalidCharacterError` DOMException(코드 5, 확인용 `error`)이고 결과는 없다(제목의 `btoa('한글')` 포함, 확인용 `whole`). 그 밖이면 n번째 바이트가 n번째 코드 포인트의 8비트 표현인 바이트열을 만들어 base64로 적는다. UTF-8을 거치지 않으므로 `é`는 `6Q==`이고 UTF-8의 `w6k=`와 다르다(예제 1, 글자 표). 결합 문자로 적은 `é`(e+U+0301)는 오류다(글자 표).
- 인수는 Web IDL의 DOMString이라 먼저 문자열이 된다. `null`은 "null", `Uint8Array`는 "72,105" 같은 글자가 된다(확인용 `conv`).
- base64(RFC 4648 4절): 3바이트를 6비트씩 넷으로 나눠 글자 4개로 적고, 모자라면 `=`로 채운다. 그래서 길이는 `4 * Math.ceil(n / 3)`이다(확인용 `size`).
- `TextEncoder`는 UTF-8만 쓴다(`enc.txt:1105-1150`). `encode`의 인수는 USVString이라 짝 없는 서로게이트는 U+FFFD(239 191 189)가 된다(확인용 `lone`). 코드 포인트에 따라 1~4바이트다(확인용 `enc`. 완성형 `한글`은 6바이트, NFD로 풀면 코드 포인트 6개라 18바이트). 인수를 주지 않으면 빈 배열이고 `null`은 "null"이다.
- `atob`(`wapi.txt:4798-4803`, `infra.txt:1484-1517`): ASCII 공백(탭, LF, FF, CR, 스페이스)을 가운데 있어도 지운다(NBSP나 세로 탭은 지우지 않아 오류다) → 길이가 4의 배수면 끝의 `=` 하나나 둘을 뗀다 → 길이를 4로 나눈 나머지가 1이면 실패 → `+`, `/`, 영숫자가 아닌 글자가 있으면 실패 → 남는 비트는 버린다(`YQ==`과 `YR==`이 같다). 그래서 `YQ`와 `YWE=`(길이 4)은 되고 `YQ=`은 길이 3이라 `=`을 떼지 못해 실패한다. `=`을 뗄지는 공백을 지운 길이로 정해지고(예제 4, 모델 4E·4F), 떼는 것은 둘까지다(확인용 `pad`). 결과는 코드 포인트가 바이트 값인 문자열이다(예제 3·4, 입력 표).
- `String.fromCharCode(...bytes)`는 바이트가 많으면 `RangeError`다(확인용 `many`, 원소 100만 개, Chromium과 WebKit). 한도는 엔진과 호출 상황마다 다르고 ECMAScript 명세가 정하지 않는다. 원소마다 글자를 만들어 잇는 방법(`Array.from`)은 되고, `bytes.map`은 결과가 `Uint8Array`라 글자가 다시 숫자가 되어 쓸 수 없다(확인용 `mapped`).
- `latin1`은 인코딩 이름표로는 windows-1252다(Encoding 표준의 이름표 표). `new TextDecoder('latin1')`은 0x80을 `€`(U+20AC)로 읽으므로 바이너리 문자열을 만드는 데 쓰지 않는다(확인용 `latin1`).
- `TextDecoder`(`enc.txt:1056-1096`): `stream`이 없으면 호출이 끝날 때 디코더를 비우고, 끝나지 않은 바이트는 U+FFFD가 된다. 다음 호출은 새로 시작한다. `stream: true`면 끝나지 않은 바이트를 같은 `TextDecoder` 객체의 다음 호출로 넘긴다(상태는 객체에 있다. 예제 5). 조각마다 새 객체를 만들면 이어지지 않고, 앞 조각의 남은 바이트는 �도 없이 사라진다(확인용 `fresh`). 마지막 호출은 `stream` 없이 한다. 그러지 않으면 끝에 남은 바이트가 결과에 나타나지 않는다(확인용 `flush`).
- 읽을 수 없는 바이트는 U+FFFD가 된다. 개수는 잘린 자리마다 하나도, 바이트마다 하나도 아니다(UTF-8 디코더 `enc.txt:1422-1483`, 바이트 표). 예제 5의 `ed 95`는 시작 바이트와 이어지는 바이트가 맞게 온 채로 입력이 끝나 1개이고, `9c ea`는 글자의 시작이 될 수 없는 `9c`에 1개, 입력이 끝난 `ea`에 1개, `b8 80`은 둘 다 시작이 될 수 없어 2개다(모델 5D·5F). `fatal: true`면 `TypeError`다(예제 6). `stream: true`와 함께 쓰면 아직 끝나지 않은 바이트는 오류가 아니고, 끝나지 않은 채로 마지막 호출을 하면 `TypeError`다(확인용 `fatalStream`).
- 맨 앞의 BOM(U+FEFF, UTF-8로는 `ef bb bf`)은 기본으로 빠지고, `ignoreBOM: true`면 남는다(`enc.txt:979-991`). 그래서 올바른 UTF-8이어도 BOM으로 시작하면 디코드했다가 인코드한 바이트가 원래와 다르고, `fatal: true`도 오류를 내지 않는다(확인용 `bom`).
- `decode`의 인수는 버퍼나 뷰다. 문자열은 `TypeError`다(확인용 `decArg`).
- `Uint8Array.prototype.toBase64`와 `Uint8Array.fromBase64`는 ECMAScript 2026의 기능이다(`ref_8.txt:2363`·`:31428-31503`). 바이트를 바로 주고받아 바이너리 문자열이 필요 없다. 글자를 바이트로 바꾸는 일은 여전히 `TextEncoder`가 한다(확인용 `api`). `alphabet: 'base64url'`과 `omitPadding`이 있다(확인용 `url`). 문자열을 넘기고 기본 옵션을 쓰면 입력 표의 15행에서 `atob`와 받는 입력이 같았고, 오류는 `SyntaxError`다. 문자열이 아니면 바꾸지 않고 `TypeError`다(`ref_8.txt:31428` 다음 단계). `atob(null)`은 "null"을 base64로 읽어 글자 3개를 돌려준다(확인용 `api`). Node 24.23에는 없다(`typeof`가 `undefined`).
- base64를 쿼리에 그대로 붙이고 `URLSearchParams`로 읽으면 `+`가 공백이 된다. `url.search`의 `+`는 그대로다. 공백이 된 값을 `atob`에 넘기면 공백을 지우므로 오류 없이 다른 바이트가 나올 수 있다(확인용 `query`, 규칙은 `url-search-params`). `-`와 `_`는 `+`와 `/`로 바꿔 넘긴다(확인용 `urlAtob`).
- 실측 환경: Playwright Chromium 156.0.8078.4, Chrome 159.0.8154.113, 시스템 WebKit(WKWebView). 예제 6개, 모델 29개, 표 세 개, 확인용 코드 23개의 결과가 셋에서 같다. `'use strict'`를 붙여도 같다. 모델은 실제와도, 같은 예제의 다른 모델과도 겹치지 않는다.
- 기존 서술: `btoa`·`atob`·`TextEncoder`·`TextDecoder`를 다룬 페이지는 없다. `typed-array/{content.mdx:163,meta.ts:85}`가 `Uint8Array.fromBase64`를 미뤘고, `string-utf16/content.mdx:47`이 "UTF-8 같은 다른 인코딩으로 바꾸거나"라고만 적었다. `url-search-params`는 퍼센트 표기를 UTF-8로 읽는 규칙과 U+FFFD의 개수를 쿼리 안에서만 다룬다. `typed-array/concept.test.ts:534-546`은 `related`를 `toContain`으로 확인하므로 더해도 깨지지 않는다. `string-utf16`의 테스트는 `related`를 고정하지 않는다.
- 순위: 111번째 `relative-url`(412), 112번째가 될 새 페이지(413), 113번째가 될 `json`(420). 직전 개념 커밋 `3b126e0`이 등록 변경의 본보기다. 제목·요약·태그에 "객체"를 쓰지 않아 홈의 "객체" 검색 결과 29개는 그대로다.
- 참고 링크(2026-12-30 응답 200, 앵커 있음): HTML `webappapis.html#dom-btoa`·`#dom-atob`, Infra `#forgiving-base64-decode`, Encoding `#dom-textencoder-encode`·`#dom-textdecoder-decode`·`#utf-8-decoder`, RFC 4648 `rfc4648.html#section-4`, ECMA-262 `#sec-uint8array.prototype.tobase64`·`#sec-uint8array.frombase64`, MDN ko `Web/API/Window/btoa`·`Web/API/Window/atob`, en-US `Web/API/TextDecoder/decode`(ko는 404).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/btoa-text-encoder/`의 `examples/*.html` 6개, `meta.ts`, `tables.ts`, `route.tsx`
- 현재: 없음. 틀은 `app/concepts/relative-url/`다.
- 변경:
  - 예제는 부록 원문 그대로, `id`는 파일 이름에서 `.html`을 뺀 것, runtime `browser`, expectedOutput은 부록 출력. `resources`와 `settleMs`는 쓰지 않는다(모두 동기 코드).
  - `meta.ts`: slug `btoa-text-encoder`, title `btoa와 TextEncoder: btoa('한글')은 왜 오류일까`, category `browser`, order 413, reviewedAt `null`.
    - summary: `btoa는 글자 하나를 바이트 하나로 보므로 U+00FF보다 큰 글자가 있으면 오류를 냅니다. TextEncoder로 UTF-8 바이트를 만들어 base64로 적고, atob와 TextDecoder로 되돌리는 과정을 HTML·Encoding 표준과 Chromium으로 확인합니다.`
    - tags: `btoa`, `atob`, `base64`, `base64url`, `TextEncoder`, `TextDecoder`, `UTF-8`, `인코딩`, `디코딩`, `바이트`, `한글 깨짐`, `toBase64`.
    - goals 5개(백틱 금지): btoa가 오류를 내는 글자와 내지 않는 글자를 구분 / 글자를 UTF-8 바이트로 바꿔 base64로 적고 되돌리는 순서를 설명 / atob가 받는 입력과 오류를 내는 입력을 예측 / 나뉜 바이트를 디코드할 때 글자가 깨지는 이유와 막는 방법을 설명 / 바이트를 글자로 읽어 두면 안 되는 경우를 구분.
    - prerequisites: `string-utf16`, `typed-array`. related 6개(본문에서 모두 링크): `string-utf16`, `typed-array`, `url-search-params`, `spread-destructuring`, `error-handling`, `dom-exception`.
    - simplifications: 실측 환경과 근거(2026-12-30에 받은 WHATWG HTML·Infra·Encoding 표준과 RFC 4648), 예제·표·확인용 코드는 macOS의 WebKit에서도 같았고 Firefox는 미확인 / 제외 목록 8개 / "바이너리 문자열"은 MDN의 이름이고 Infra 표준은 isomorphic string이라고 부른다는 것(`infra.txt:726`) / 한 번에 넘길 수 있는 인수의 개수는 명세가 정하지 않고 엔진마다 다르다는 것 / `toBase64`와 `fromBase64`는 ES2026의 기능이고 Chrome과 Edge 140, Safari 18.2, Firefox 133, Node 25부터 있다는 것(MDN 호환성 표) / 스프레드는 스프레드와 디스트럭처링 개념, `Uint8Array`는 TypedArray 개념, 코드 유닛은 문자열 길이와 UTF-16 개념, try...catch는 try/catch/finally 개념, DOMException은 DOMException 개념에서 다룬다는 것(개념 이름은 각 `meta.title`의 `:` 앞) / 책 범위 밖의 주제이고 btoa, atob, TextEncoder, TextDecoder, console은 ECMAScript가 아니라 브라우저가 제공하는 API라는 것(Node도 같은 이름으로 제공하지만 이 페이지의 결과는 Chromium의 것).
    - references: 2절의 "참고 링크".
  - `tables.ts`: `resultRows`(6행), `charRows`(10행): `{ char, point, btoa, utf8 }`, `atobRows`(15행): `{ input, atob, bytes }`, `byteRows`(10행): `{ bytes, text, fatal }`. `char`와 `input`은 작은따옴표를 포함한 JS 문자열 리터럴로 저장해 그대로 보이고, 테스트는 그 리터럴을 평가해 실행한다. `atobRows`의 `bytes`는 바이트 배열의 JSON(`[97]`), `byteRows`의 `bytes`는 공백으로 이은 16진수다.
  - 표의 이름(aria-label)과 열 머리: `예제 결과 표`(예제 / 출력 / 이유), `글자와 두 가지 base64 표`(글자 / 코드 포인트 / `btoa(글자)` / UTF-8 바이트를 base64로), `입력과 되돌린 결과 표`(입력 / `atob` / `Uint8Array.fromBase64`의 바이트), `바이트와 디코드한 글자 표`(바이트(16진) / `decode` / `fatal: true`). 모두 `Wide`와 가로 스크롤 영역으로 감싼다.
- 이유: 예제마다 규칙 하나만 보이게 나눴다. 비트를 6개씩 나누는 과정을 시뮬레이터로 그리는 방법은 이 개념의 핵심(글자와 바이트의 구별)이 아니라 버렸다. 예제에 `toBase64`를 쓰는 방법은 Node 24와 옛 브라우저에서 실행되지 않아 버렸다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t btoa-text-encoder` 6개 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/btoa-text-encoder/content.mdx`
- 변경:
  - 도입: `btoa('한글')`은 `InvalidCharacterError`이고(확인용 `whole`) `btoa('é')`는 오류 없이 `6Q==`이다(예제 1). 이 페이지에서 글자는 코드 포인트 하나라고 밝힌다. 한 문장 답(글자 하나를 바이트 하나로 보기 때문에 U+00FF보다 큰 글자는 담을 수 없다). base64, 바이트, UTF-8, 바이너리 문자열을 나오는 자리에서 한 구절로 풀이한다.
  - `## 동작 원리`
    1. `### base64는 바이트를 글자로 적는다` — 3바이트를 글자 4개로, `=` 채움(확인용 `size`). 64글자는 영문자, 숫자, `+`, `/`. 암호화가 아니다(확인용 `secret`).
    2. `### btoa는 글자 하나를 바이트 하나로 본다` — 예제 1, 글자 표(10행). 표준 인용 1개(부록). 오류의 종류(확인용 `error`, `dom-exception`·`error-handling` 링크), 하나라도 있으면 전체가 오류(확인용 `whole`). `é`의 결과가 UTF-8과 다른 것, 결합 문자로 적은 `é`는 오류(`string-utf16` 링크). 문자열이 아닌 인수(확인용 `conv`).
    3. `### 글자는 TextEncoder로 바이트를 만든 뒤 적는다` — 예제 2. 코드 포인트마다 1~4바이트(확인용 `enc`), `length`는 코드 유닛 수. `Uint8Array`(`typed-array` 링크)를 바이너리 문자열로 바꾸는 `String.fromCharCode(...bytes)`(`spread-destructuring` 링크)와 많은 바이트의 `RangeError`와 대신 쓸 방법(`Array.from(bytes, …).join('')`, 확인용 `many`. `bytes.map`은 쓸 수 없는 이유, 확인용 `mapped`), `latin1`의 함정(확인용 `latin1`), 짝 없는 서로게이트(확인용 `lone`).
    4. `### atob는 바이트까지만 되돌린다` — 예제 3. 결과의 글자 하나가 바이트 하나다. `Uint8Array.from(문자열, 함수)`가 글자마다 함수를 불러 그 결과를 요소로 넣는다는 풀이. `charCodeAt(0)`으로 바이트를 꺼내고 `TextDecoder`로 읽는다. 반대 방향의 순서를 한 줄로 정리.
    5. `### atob는 채움이 없어도 읽지만 아무 글자나 받지는 않는다` — 예제 4, 입력 표(15행). 표준의 단계를 순서대로(탭·LF·FF·CR·스페이스 지우기. 가운데 있어도 지우고 NBSP는 지우지 않는다 → 길이가 4의 배수일 때만 `=` 떼기 → 나머지 1이면 오류 → 64글자 밖이면 오류 → 남는 비트 버리기). `-`와 `_`는 base64url의 글자이고 `atob`는 받지 않는다. `YWE=`과 `YQ=`을 나란히 비교해 `=`을 뗄지가 공백을 지운 길이로 정해짐을 보인다. 떼는 것은 둘까지다(확인용 `pad`). 지우는 글자는 확인용 `strip`. `-`와 `_`를 바꿔 넘기는 코드(확인용 `urlAtob`). 쿼리에 붙이고 `URLSearchParams`로 읽은 `+`와, 그 값이 오류 없이 다른 바이트가 되는 것(확인용 `query`, `url-search-params` 링크).
    6. `### 나뉜 바이트는 stream으로 이어 읽는다` — 예제 5. 옵션 없는 호출은 그 호출에서 읽기를 끝내고 다음 호출이 새로 시작한다. `stream: true` 다음 호출은 옵션이 없어도 이어 읽는다(확인용 `carry`). 조각마다 새 디코더를 만들면 이어지지 않는다(확인용 `fresh`). 마지막 호출은 `stream` 없이(확인용 `flush`). �의 개수가 1·2·2인 이유.
    7. `### UTF-8로 읽을 수 없는 바이트는 디코드하면 되돌릴 수 없다` — 예제 6, 바이트 표(10행). U+FFFD의 개수, `fatal`(확인용 `fatalStream`), BOM의 풀이(파일 맨 앞에 붙어 인코딩을 알리는 글자 U+FEFF)와 올바른 UTF-8인데도 되돌아오지 않는 경우(확인용 `bom`), 문자열을 넘기면 `TypeError`(확인용 `decArg`).
    8. `### toBase64와 fromBase64는 바이트를 바로 주고받는다` — ES2026. 확인용 `api`, `url`. 글자를 바이트로 바꾸는 일은 그대로 남는다. 오류의 종류와, 문자열이 아닌 인수의 처리가 다르다(입력 표, 확인용 `api`). 없는 환경.
    9. `### 이 페이지가 다루지 않는 것` — 1절 제외 목록 8개.
  - `## 예제` 머리: Chromium 실행, `'use strict'`를 붙여도 같음, 출력 줄·행 번호·` | `의 뜻. 6개 각각 코드 블록 + PredictQuiz(선택지 순서는 부록). `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(부록).
- 주의사항: "`btoa`는 ASCII만/영어만 받는다", "`btoa`는 Latin-1을 받는다"고 쓰지 않는다(`latin1` 이름표와 어긋난다. 코드 포인트의 범위로 쓴다). "오류가 나지 않으면 맞는 결과다"로 읽힐 문장을 쓰지 않는다. "`atob`는 채움을 무시한다"고 쓰지 않는다(`YQ=`은 오류). "잘린 글자마다 � 하나"나 "바이트마다 � 하나"라고 쓰지 않는다. "`=`이 하나면 오류"로 읽히게 쓰지 않는다. "공백"은 지우는 글자를 적어 한정한다. `fatal: true`를 통과하면 바이트가 그대로 되돌아온다고 쓰지 않는다(BOM). `+`가 공백이 되는 것은 `URLSearchParams`로 읽을 때로 한정하고, 서버가 읽는 규칙은 말하지 않는다. "`stream: true`면 깨지지 않는다"는 같은 디코더 객체와 끝나지 않은 바이트로 한정한다(원래 잘못된 바이트는 그대로 U+FFFD다). "`ignoreBOM`은 BOM을 없앤다"고 쓰지 않는다(반대다). `RangeError`가 나는 개수를 숫자로 단정하지 않는다. "`fromBase64`는 `atob`와 같다"고 일반화하지 않고 표의 15행, 문자열 인수, 기본 옵션으로 한정한다. `string-utf16`이 다루는 코드 유닛 설명은 반복하지 않는다. MDX의 인라인 코드에 이스케이프(백슬래시 u)를 적을 때 실제 글자로 풀리지 않게 한다.
- 이유: 확인용 코드의 결과는 부록에 있는 것만 쓴다.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, lint·format:check 통과. 절 9개·퀴즈 6개·오해 4개와 문장 내용은 4단계 테스트로 판정한다.

### 3. TypedArray·UTF-16 페이지 연결
- 대상: `app/concepts/typed-array/{content.mdx,meta.ts}`, `app/concepts/string-utf16/{content.mdx,meta.ts}`
- 변경:
  - `typed-array/content.mdx`의 "이 페이지가 다루지 않는 것" 문단 끝에 "바이트를 base64 문자열로 바꾸고 되돌리는 방법은 [btoa와 TextEncoder](/concepts/btoa-text-encoder)에서 다룹니다."를 더한다. meta의 제외 항목은 그대로 두고 항목 하나("바이트를 base64 문자열로 바꾸고 되돌리는 방법은 btoa와 TextEncoder 개념에서 다룹니다.")와 `related`를 더한다.
  - `string-utf16/content.mdx`의 `isWellFormed` 절 첫 문장 뒤에 "문자열을 UTF-8 바이트로 바꾸는 방법은 [btoa와 TextEncoder](/concepts/btoa-text-encoder)에서 다룹니다."를 더하고 `related`를 더한다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`, 예제, 표, 다른 문장은 바꾸지 않는다(가리키는 문장만 더할 때의 기존 관례). 끼운 문장 뒤의 지시어가 새 문장을 가리키게 되지 않는지 읽는다.
- 완료 조건: `npx vitest run app/concepts/typed-array app/concepts/string-utf16 tests/content-integrity.test.ts` 통과.

### 4. 개념 테스트
- 대상: `app/concepts/btoa-text-encoder/concept.test.ts`(`relative-url/concept.test.ts` 형식)
- 변경: 메타 조건 / 결과 표 6행 = 예제 제목과 expectedOutput / 퀴즈 선택지·배제 문장 대조 / 부록의 치환을 실행한 모델 29개의 출력 = 부록 출력, 실제와 다르고 예제 안에서 서로 겹치지 않음 / strict 접두 동일 / 표 세 개(35행)를 Chromium에서 실행해 대조 / 절·퀴즈·오해의 제목 / 확인용 코드 23개를 실행해 본문 문장과 대조 / 규칙 문장 고정 / 표준 인용 / 행 번호 / 예제 1의 `é`가 U+00E9 하나인지 / 두 연결 페이지의 링크와 `related`
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 브라우저 인스턴스는 파일당 하나를 공유하고 동시 실행 수를 8 이하로 둔다.
- 완료 조건: `npx vitest run app/concepts/btoa-text-encoder` 통과. 표의 한 칸, 본문의 값 하나, 규칙 문장 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 5. 순위·등록
- 대상: `ConceptPager.test.tsx` 2곳, `concepts.test.ts` 3곳, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `navigation.spec.ts`, `responsive.spec.ts`, `docs/content-guide.md`의 경로 목록
- 변경: 135→136, 112 이상 순위 +1, 새 pager 블록(112/136, 이전 `/concepts/relative-url`, 다음 `/concepts/json`)과 이웃 두 블록의 href 갱신, 새 페이지의 표 region 4개와 `<details>` 6개, a11y·반응형 케이스 "btoa와 TextEncoder"
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: "객체" 검색 결과 29개는 바뀌지 않지만 그 안의 순위는 112 이상이면 +1이다. 고친 순위를 order 정렬로 다시 계산해 모두 대조한다.
- 완료 조건: `npx vitest run app/components app/lib` 통과, 순위 대조 불일치 0.

### 6. 전체 검증과 브라우저 확인
- 대상: 저장소 전체
- 변경: 없음(검증만)
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절의 명령이 모두 통과하고 브라우저 시나리오를 확인한다.

## 4. 검증 방법
- 정적·단위: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts` 뒤에 `npx playwright test -g "btoa-text-encoder|btoa와 TextEncoder|TypedArray|UTF-16|홈 학습 순서 보기"`(차례로, 공통 코드를 바꾸지 않으므로 관련 범위만)
- 브라우저: 데스크톱과 375px 다크에서 `/concepts/btoa-text-encoder`를 열어 (1) 퀴즈 6개의 정답·오답 판정, (2) 표 4개가 자기 영역 안에서만 가로로 스크롤되고 페이지는 넘치지 않음, (3) 제목이 넘치지 않음, (4) 이전/다음이 상대 주소와 JSON, (5) 연결한 두 페이지의 새 링크를 확인한다.

## 부록: 원문과 실행 결과

출력은 Chromium 156과 Chrome 159, WebKit에서 실행한 값이다. ` | `는 출력 줄의 구분이다.

### 예제와 모델

#### 예제 1: btoa가 받는 글자 (`limit.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const read = (text) => {
  try {
    return btoa(text);
  } catch (e) {
    return e.name;
  }
};
for (const text of ['A', 'é', '€', '한']) console.log(read(text));
</script>
</body>
</html>
```

- 출력: `QQ== | 6Q== | InvalidCharacterError | InvalidCharacterError`
- 퀴즈 선택지 순서: 1A, 정답, 1B, 1D

```text
1A btoa는 글자를 UTF-8 바이트로 바꾼다
  btoa(text)  ⇒  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
  → QQ== | w6k= | 4oKs | 7ZWc
1B btoa는 ASCII 글자만 받는다
  return btoa(text)  ⇒  return /[^\x00-\x7f]/.test(text) ? 'InvalidCharacterError' : btoa(text)
  → QQ== | InvalidCharacterError | InvalidCharacterError | InvalidCharacterError
1C btoa는 windows-1252에 있는 글자를 받는다
  btoa(text)  ⇒  btoa(text.replace('€', '\x80'))
  → QQ== | 6Q== | gA== | InvalidCharacterError
1D btoa는 코드 유닛의 아래 8비트만 쓴다
  btoa(text)  ⇒  btoa(String.fromCharCode(text.charCodeAt(0) & 255))
  → QQ== | 6Q== | rA== | XA==
1E btoa는 받을 수 없는 글자를 ?로 바꾼다
  btoa(text)  ⇒  btoa(text.replace(/[^\x00-\xff]/g, '?'))
  → QQ== | 6Q== | Pw== | Pw==
```

#### 예제 2: 한글을 UTF-8 바이트로 (`utf8.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const text = '한글';
const bytes = new TextEncoder().encode(text);
console.log(text.length, bytes.length);
console.log(bytes.join(' '));
const binary = String.fromCharCode(...bytes);
console.log(binary.length, btoa(binary));
</script>
</body>
</html>
```

- 출력: `2 6 | 237 149 156 234 184 128 | 6 7ZWc6riA`
- 퀴즈 선택지 순서: 2B, 2A, 2D, 정답

```text
2A 코드 유닛 하나가 바이트 하나가 된다
  new TextEncoder().encode(text)  ⇒  Uint8Array.from(text, (ch) => ch.charCodeAt(0))
  → 2 2 | 92 0 | 2 XAA=
2B encode는 UTF-16의 두 바이트를 돌려준다
  new TextEncoder().encode(text)  ⇒  new Uint8Array(Uint16Array.from(text, (ch) => ch.charCodeAt(0)).buffer)
  → 2 4 | 92 213 0 174 | 4 XNUArg==
2C 한글 한 글자는 두 바이트(EUC-KR)다
  new TextEncoder().encode(text)  ⇒  new Uint8Array([0xc7, 0xd1, 0xb1, 0xdb])
  → 2 4 | 199 209 177 219 | 4 x9Gx2w==
2D 문자열의 length는 바이트 수다
  console.log(text.length  ⇒  console.log(bytes.length
  → 6 6 | 237 149 156 234 184 128 | 6 7ZWc6riA
```

#### 예제 3: atob로 되돌리기 (`decode.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const binary = atob('7ZWc6riA');
console.log(binary.length, binary === '한글');
const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
const text = new TextDecoder().decode(bytes);
console.log(bytes.length, text === '한글');
</script>
</body>
</html>
```

- 출력: `6 false | 6 true`
- 퀴즈 선택지 순서: 정답, 3A, 3C, 3B

```text
3A atob가 원래 글자까지 되돌린다
  atob('7ZWc6riA')  ⇒  new TextDecoder().decode(Uint8Array.from(atob('7ZWc6riA'), (ch) => ch.charCodeAt(0)))
  → 2 true | 2 false
3B atob가 바이트 둘을 코드 유닛 하나로 합친다
  atob('7ZWc6riA')  ⇒  atob('7ZWc6riA').replace(/(.)(.)/gs, (all, a, b) => String.fromCharCode(a.charCodeAt(0) * 256 + b.charCodeAt(0)))
  → 3 false | 3 false
3C TextDecoder는 바이트마다 글자 하나를 만든다
  new TextDecoder()  ⇒  new TextDecoder('latin1')
  → 6 false | 6 false
```

#### 예제 4: atob가 받는 입력 (`forgiving.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const read = (base64) => {
  try {
    return atob(base64);
  } catch (e) {
    return e.name;
  }
};
for (const base64 of ['YWE=', 'YQ', 'YQ=', 'Y Q', 'YWE_']) console.log(read(base64));
</script>
</body>
</html>
```

- 출력: `aa | a | InvalidCharacterError | a | InvalidCharacterError`
- 퀴즈 선택지 순서: 4F, 4C, 정답, 4E

```text
4A atob는 형식이 완전한 base64만 받는다
  return atob(base64)  ⇒  return /^([\w+/]{4})*([\w+/]{2}==|[\w+/]{3}=)?$/.test(base64) ? atob(base64) : 'InvalidCharacterError'
  → aa | InvalidCharacterError | InvalidCharacterError | InvalidCharacterError | InvalidCharacterError
4B atob는 모르는 글자를 건너뛴다
  atob(base64)  ⇒  atob(base64.replace(/[^A-Za-z0-9+/=]/g, ''))
  → aa | a | InvalidCharacterError | a | aa
4C atob는 -와 _도 +와 /로 읽는다
  atob(base64)  ⇒  atob(base64.replaceAll('-', '+').replaceAll('_', '/'))
  → aa | a | InvalidCharacterError | a | aa?
4D atob는 공백을 받지 않는다
  return atob(base64)  ⇒  return / /.test(base64) ? 'InvalidCharacterError' : atob(base64)
  → aa | a | InvalidCharacterError | InvalidCharacterError | InvalidCharacterError
4E atob는 길이와 상관없이 =을 모두 뗀다
  atob(base64)  ⇒  atob(base64.replaceAll('=', ''))
  → aa | a | a | a | InvalidCharacterError
4F atob는 =이 하나면 받지 않는다
  return atob(base64)  ⇒  return /^[^=]*=$/.test(base64) ? 'InvalidCharacterError' : atob(base64)
  → InvalidCharacterError | a | InvalidCharacterError | a | InvalidCharacterError
```

#### 예제 5: 나뉜 바이트 (`stream.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const bytes = new TextEncoder().encode('한글');
const parts = [bytes.slice(0, 2), bytes.slice(2, 4), bytes.slice(4)];
const plain = new TextDecoder();
console.log(JSON.stringify(parts.map((part) => plain.decode(part))));
const stream = new TextDecoder();
const texts = [
  stream.decode(parts[0], { stream: true }),
  stream.decode(parts[1], { stream: true }),
  stream.decode(parts[2]),
];
console.log(JSON.stringify(texts));
</script>
</body>
</html>
```

- 출력: `["�","��","��"] | ["","한","글"]`
- 퀴즈 선택지 순서: 5F, 정답, 5D, 5C

```text
5A 디코더는 stream이 없어도 앞 조각을 기억한다
  plain.decode(part)  ⇒  plain.decode(part, { stream: true })
  → ["","한","글"] | ["","한","글"]
5B stream: true면 마지막 호출에서 한꺼번에 돌려준다
  JSON.stringify(texts)  ⇒  JSON.stringify(['', '', texts.join('')])
  → ["�","��","��"] | ["","","한글"]
5C stream: true는 결과를 바꾸지 않는다
  JSON.stringify(texts)  ⇒  JSON.stringify(parts.map((part) => plain.decode(part)))
  → ["�","��","��"] | ["�","��","��"]
5D 글자가 잘린 조각마다 � 하나가 들어간다
  plain.decode(part)  ⇒  plain.decode(part).replace(/�+/g, '�')
  → ["�","�","�"] | ["","한","글"]
5E 잘린 바이트는 버려진다
  plain.decode(part)  ⇒  plain.decode(part).replaceAll('�', '')
  → ["","",""] | ["","한","글"]
5F 읽을 수 없는 바이트마다 � 하나가 들어간다
  plain.decode(part)  ⇒  '�'.repeat(part.length)
  → ["��","��","��"] | ["","한","글"]
```

#### 예제 6: 글자가 아닌 바이트 (`binary.html`)

```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
const bytes = new Uint8Array([72, 105, 255]);
const viaText = new TextEncoder().encode(new TextDecoder().decode(bytes));
console.log(viaText.join(' '));
const base64 = btoa(String.fromCharCode(...bytes));
const viaBase64 = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0));
console.log(viaBase64.join(' '));
try {
  console.log(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
} catch (e) {
  console.log(e.name);
}
</script>
</body>
</html>
```

- 출력: `72 105 239 191 189 | 72 105 255 | TypeError`
- 퀴즈 선택지 순서: 6A, 6E, 6B, 정답

```text
6A 글자로 바꿨다가 되돌리면 원래 바이트다
  new TextEncoder().encode(new TextDecoder().decode(bytes))  ⇒  bytes
  → 72 105 255 | 72 105 255 | TypeError
6B base64를 거쳐도 글자로 읽을 수 없는 바이트는 바뀐다
  String.fromCharCode(...bytes)  ⇒  String.fromCharCode(...viaText)
  → 72 105 239 191 189 | 72 105 239 191 189 | TypeError
6C fatal은 결과를 바꾸지 않는다
  , { fatal: true }  ⇒  
  → 72 105 239 191 189 | 72 105 255 | Hi�
6D 읽을 수 없는 바이트는 ?가 된다
  new TextDecoder().decode(bytes)  ⇒  new TextDecoder().decode(bytes).replaceAll('�', '?')
  → 72 105 63 | 72 105 255 | TypeError
6E 255는 글자 ÿ로 읽힌다
  new TextDecoder().decode(bytes)  ⇒  new TextDecoder('latin1').decode(bytes)
  → 72 105 195 191 | 72 105 255 | TypeError
```

### 표의 데이터

`btoa`·`atob`·`decode` 칸의 큰따옴표는 `JSON.stringify`가 붙인 것이다. 표에는 `btoa`의 결과는 따옴표 없이, `atob`와 `decode`의 결과는 따옴표를 붙여 적는다(빈 문자열은 `""`). `fromBase64` 칸은 바이트를 담은 배열을 JSON으로 적은 것이다.

| 글자 | 코드 포인트 | btoa | UTF-8 바이트를 base64로 |
| - | - | - | - |
| `` 'A' `` | `` 41 `` | `` "QQ==" `` | `` QQ== `` |
| `` '~' `` | `` 7e `` | `` "fg==" `` | `` fg== `` |
| `` '\u0080' `` | `` 80 `` | `` "gA==" `` | `` woA= `` |
| `` 'é' `` | `` e9 `` | `` "6Q==" `` | `` w6k= `` |
| `` 'ÿ' `` | `` ff `` | `` "/w==" `` | `` w78= `` |
| `` 'Ā' `` | `` 100 `` | `` InvalidCharacterError `` | `` xIA= `` |
| `` '€' `` | `` 20ac `` | `` InvalidCharacterError `` | `` 4oKs `` |
| `` '한' `` | `` d55c `` | `` InvalidCharacterError `` | `` 7ZWc `` |
| `` '😀' `` | `` 1f600 `` | `` InvalidCharacterError `` | `` 8J+YgA== `` |
| `` 'e\u0301' `` | `` 65 301 `` | `` InvalidCharacterError `` | `` ZcyB `` |

| 입력 | atob | fromBase64의 바이트 |
| - | - | - |
| `` 'YQ==' `` | `` "a" `` | `` [97] `` |
| `` 'YWE=' `` | `` "aa" `` | `` [97,97] `` |
| `` 'YQ' `` | `` "a" `` | `` [97] `` |
| `` 'YQ=' `` | `` InvalidCharacterError `` | `` SyntaxError `` |
| `` 'YR==' `` | `` "a" `` | `` [97] `` |
| `` ' Y\nQ ' `` | `` "a" `` | `` [97] `` |
| `` 'Y\u00a0Q' `` | `` InvalidCharacterError `` | `` SyntaxError `` |
| `` 'Y' `` | `` InvalidCharacterError `` | `` SyntaxError `` |
| `` 'YWJj' `` | `` "abc" `` | `` [97,98,99] `` |
| `` 'YWJjZA' `` | `` "abcd" `` | `` [97,98,99,100] `` |
| `` 'YWJj=' `` | `` InvalidCharacterError `` | `` SyntaxError `` |
| `` 'YQ==YQ==' `` | `` InvalidCharacterError `` | `` SyntaxError `` |
| `` 'YWE/' `` | `` "aa?" `` | `` [97,97,63] `` |
| `` 'YWE_' `` | `` InvalidCharacterError `` | `` SyntaxError `` |
| `` '' `` | `` "" `` | `` [] `` |

| 바이트 | decode | fatal: true |
| - | - | - |
| `` 41 `` | `` "A" `` | `` "A" `` |
| `` ed 95 9c `` | `` "한" `` | `` "한" `` |
| `` ed 95 `` | `` "�" `` | `` TypeError `` |
| `` ed 95 41 `` | `` "�A" `` | `` TypeError `` |
| `` 95 9c `` | `` "��" `` | `` TypeError `` |
| `` ff `` | `` "�" `` | `` TypeError `` |
| `` c0 80 `` | `` "��" `` | `` TypeError `` |
| `` ed a0 bd `` | `` "���" `` | `` TypeError `` |
| `` f0 9f 98 80 `` | `` "😀" `` | `` "😀" `` |
| `` f0 9f 98 `` | `` "�" `` | `` TypeError `` |

### 확인용 코드(예제 실행기로 돌린 23개)

```text
size: return ['M','Ma','Man'].map((s)=>btoa(s)).join(' ')+' '+btoa('a'.repeat(3000)).length
→ TQ== TWE= TWFu 4000
error: try{btoa('한')}catch(e){return e.name+' '+e.code+' '+(e instanceof DOMException)}
→ InvalidCharacterError 5 true
whole: const f=(g)=>{try{return String(g())}catch(e){return e.name}};return f(()=>btoa('한글'))+' '+f(()=>btoa('abc한'))+' '+f(()=>btoa(JSON.stringify({name:'한'})))
→ InvalidCharacterError InvalidCharacterError InvalidCharacterError
conv: return btoa(null)+' '+btoa(new Uint8Array([72,105]))+' '+atob('NzIsMTA1')
→ bnVsbA== NzIsMTA1 72,105
many: const f=(g)=>{try{return String(g())}catch(e){return e.name}};const bytes=Uint8Array.from({length:1e6},(_,i)=>i);const s=Array.from(bytes,(b)=>String.fromCharCode(b)).join('');const back=Uint8Array.from(atob(btoa(s)),(ch)=>ch.charCodeAt(0));return f(()=>String.fromCharCode(...bytes).length)+' '+s.length+' '+(back.length===bytes.length&&back.every((b,i)=>b===bytes[i]))
→ RangeError 1000000 true
mapped: const m=new Uint8Array([72,105]).map((b)=>String.fromCharCode(b));return m.constructor.name+' '+m.join(',')
→ Uint8Array 0,0
latin1: const d=new TextDecoder('latin1');return d.encoding+' '+d.decode(new Uint8Array([128]))+' '+String.fromCharCode(128).charCodeAt(0)+' '+d.decode(new Uint8Array([128])).charCodeAt(0)
→ windows-1252 € 128 8364
enc: const e=new TextEncoder();return e.encoding+' '+e.encode().length+' '+e.encode(null).length+' '+['A','é','한','😀','한글'.normalize('NFD')].map((s)=>e.encode(s).length).join(' ')
→ utf-8 0 4 1 2 3 4 18
lone: return new TextEncoder().encode('\ud83d').join(' ')+' '+new TextEncoder().encode('\ufffd').join(' ')
→ 239 191 189 239 191 189
decArg: const f=(g)=>{try{return String(g())}catch(e){return e.name}};return f(()=>new TextDecoder().decode('YQ=='))
→ TypeError
flush: const d=new TextDecoder();return JSON.stringify([d.decode(new Uint8Array([0xed,0x95]),{stream:true}),d.decode()])
→ ["","�"]
fresh: const b=new TextEncoder().encode('한글');return JSON.stringify([b.slice(0,4),b.slice(4)].map((x)=>new TextDecoder().decode(x,{stream:true})))
→ ["한","��"]
fatalStream: const f=(g)=>{try{return String(g())}catch(e){return e.name}};const b=new TextEncoder().encode('한');const d=new TextDecoder('utf-8',{fatal:true});return f(()=>JSON.stringify(d.decode(b.slice(0,2),{stream:true})))+' '+f(()=>d.decode(b.slice(2)))+' '+f(()=>JSON.stringify(d.decode(b.slice(0,2),{stream:true})))+' '+f(()=>d.decode())
→ "" 한 "" TypeError
bom: const b=new Uint8Array([0xef,0xbb,0xbf,65]);const e=(o)=>new TextEncoder().encode(new TextDecoder('utf-8',o).decode(b)).join(' ');return [e(),e({fatal:true}),e({ignoreBOM:true})].join(' ; ')
→ 65 ; 65 ; 239 187 191 65
api: const b=new TextEncoder().encode('한글');const f=(g)=>{try{return String(g())}catch(e){return e.name}};return b.toBase64()+' '+new TextDecoder().decode(Uint8Array.fromBase64('7ZWc6riA'))+' '+f(()=>Uint8Array.fromBase64(null))+' '+atob(null).length
→ 7ZWc6riA 한글 TypeError 3
url: const b=new Uint8Array([251,255]);return [b.toBase64(),b.toBase64({alphabet:'base64url'}),b.toBase64({alphabet:'base64url',omitPadding:true}),Uint8Array.fromBase64('-_8',{alphabet:'base64url'}).join(',')].join(' ')
→ +/8= -_8= -_8 251,255
query: const v=btoa('\u00fb\u00ff\u00fe');return JSON.stringify([v,new URL('http://example.test/?q='+v).searchParams.get('q'),new URLSearchParams({q:v}).toString(),new URL('http://example.test/?q='+v).search,[...atob(' // ')].map((c)=>c.charCodeAt(0)).join(' ')])
→ ["+//+"," // ","q=%2B%2F%2F%2B","?q=+//+","255"]
urlAtob: return atob('YWE_'.replaceAll('-','+').replaceAll('_','/'))
→ aa?
secret: return btoa('password')+' '+atob('cGFzc3dvcmQ=')
→ cGFzc3dvcmQ= password
carry: const u=(...x)=>new Uint8Array(x);const d=new TextDecoder();const e=new TextDecoder();return JSON.stringify([d.decode(u(0xea),{stream:true}),d.decode(u(0xb8,0x80)),e.decode(u(0xea)),e.decode(u(0xb8,0x80),{stream:true})])
→ ["","글","�","��"]
pad: const f=(g)=>{try{return String(g())}catch(e){return e.name}};return ['YWJj====','Y===','===='].map((x)=>f(()=>atob(x))).join(' ')
→ InvalidCharacterError InvalidCharacterError InvalidCharacterError
strip: const f=(g)=>{try{return String(g())}catch(e){return e.name}};return f(()=>atob('Y\tQ\f=\r='))+' '+f(()=>atob('Y\vQ'))
→ a InvalidCharacterError
notUtf8: return new TextDecoder().decode(Uint8Array.from(atob(btoa('é')),(ch)=>ch.charCodeAt(0)))+' '+atob(btoa('é'))
→ � é
```

### 표준 인용 1개

> `converts it to its base64 representation`은 비규범 요약이라 쓰지 않는다. 쓸 문장은 `btoa` 메서드의 규범 문장이다(`wapi.txt:4792-4794`): `The btoa(data) method must throw an "InvalidCharacterError" DOMException if data contains any character whose code point is greater than U+00FF.`

### 흔한 오해 4개

1. "btoa에 글자를 넘기면 UTF-8로 바꿔 준다" — 글자의 코드 포인트를 그대로 바이트로 쓴다. U+00FF보다 크면 오류다(예제 1).
2. "오류가 나지 않았으면 결과도 UTF-8이다" — `btoa('é')`는 `6Q==`이고 UTF-8 바이트를 적은 것은 `w6k=`다(글자 표).
3. "base64로 바꾸면 내용을 숨길 수 있다" — 누구나 `atob`로 되돌린다(확인용 `secret`).
4. "바이트는 TextDecoder로 글자로 바꿔 두었다가 되돌리면 된다" — UTF-8로 읽을 수 없는 바이트는 U+FFFD가 되어 원래 값으로 돌아오지 않는다(예제 6).

## 변경 이력

- 2026-12-30 (본문 대조, 승인 조건 변화 없음): 도입부의 결합 문자 설명에 미리 합쳐진 글자가 들어 있던 것을 이스케이프로 바꿨다. 인수 없는 `encode()`, base64url의 뜻, 앞서 나온 `fromBase64`에 풀이를 더했다 — 단계 2
- 2026-12-30 (리뷰 High 2건과 조건이 빠진 문장, 승인 조건 변화 없음):
  - 새로 시작할지는 이번 호출의 옵션이 아니라 앞 호출이 `stream: true`였는지로 정해진다. "옵션 없이 부르면 호출마다 새로 시작한다"를 고치고 확인용 `carry`를 더했다 — 단계 2·4
  - "기준은 `=`의 개수가 아니다"가 모델 4E의 배제 문장과 부딪치고, 떼는 `=`이 둘까지라는 조건이 없었다. 두 문장을 고치고 확인용 `pad`를 더했다 — 단계 2·4
  - 바이트를 꺼내 디코드하는 방법은 UTF-8 바이트를 적은 base64로 한정했다(확인용 `notUtf8`). `ed a0 bd`와 `c0 80`의 �가 3개와 2개인 이유를 적었다. 인수의 한도는 엔진과 호출 상황, `latin1`은 `TextDecoder`에 주는 이름으로 한정했다 — 단계 1·2·4
  - 모델 4B가 `=`까지 지우고 있어 모르는 글자만 지우게 고쳤다. `atob`가 지우는 글자를 확인용 `strip`으로 실행했다. 확인용 코드는 18개에서 22개가 되었다 — 단계 4
  - 표의 행 머리글, 확인용 코드의 입력을 말하는 문장, 예제 풀이 문장을 테스트에 고정했다 — 단계 4
- 2026-12-30 (외부 검토 5건, 모두 재현해 수용, 승인 조건 변화 없음):
  - 많은 바이트를 바이너리 문자열로 바꾸는 코드를 적고, 확인값을 길이뿐 아니라 되돌린 바이트로 바꿨다(`many`). `bytes.map`은 결과가 `Uint8Array`라 만든 글자가 다시 숫자가 된다(`mapped`). 길이만 보면 이 잘못된 코드도 통과한다 — 단계 2·4
  - "바이너리 문자열"은 MDN이 쓰는 이름이고 Infra 표준은 isomorphic string이라고 부른다고 바로잡았다 — 단계 1·2
  - 도입부의 인과를 바로잡고, 표준과 MDN은 base64에도 encode·decode를 쓴다고 밝혔다 — 단계 2
  - `toBase64`·`fromBase64`가 있는 버전을 MDN 호환성 표로 확인해 본문과 `simplifications`에 같게 적고, 두 곳이 같은지 테스트로 묶었다. 확인용 코드는 23개다 — 단계 1·2·4

## 구현 진행

- baseline (2026-12-30, `3b126e0`): lint·format·typecheck 오류 0(새로 실행) / 단위 테스트 10,840개·test:build 1,023개·e2e 30개는 같은 코드인 직전 작업에서 통과(그 뒤 바뀐 코드는 검토일과 문서뿐)
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업에서 제외)
- [x] 1. 예제·메타·표 데이터 — 예제 6개와 표 데이터는 실행한 원본에서 그대로 생성, 예제 실행 통과
- [x] 2. 본문 — 메인이 전체를 읽고 표준·실행 결과와 대조해 수정(변경 이력)
- [x] 3. TypedArray·UTF-16 페이지 연결 — 계획 문구 그대로, 두 페이지의 `reviewedAt` 변경 없음
- [x] 4. 개념 테스트 — 27개(약 4.6초). 확인용 코드 23개·모델 29개·표 세 개(35행)를 Chromium 실행과 묶음. 표 칸, 본문 값, 규칙 문장, 행 번호, 행 머리글 등 18곳을 틀리게 바꾸면 실패함을 확인하고 되돌림
- [x] 5. 순위·등록 — order 정렬로 다시 계산해 순위 110곳·링크 216개 대조, 불일치 0
- [x] 6. 전체 검증 — lint·format·typecheck 0, 단위 테스트 10,886개(3349+5085+2452), test:build 1,030개, e2e navigation 16 + 관련 18 통과. 데스크톱과 375px 다크에서 퀴즈 6개의 정답·오답 판정, 표 스크롤, 제목, 이전/다음 링크, 두 페이지의 새 링크 확인
- 리뷰 1차(하위 에이전트 2개: 정확성 Opus, 엣지 케이스·테스트 Sonnet → 메인이 두 Chromium과 WebKit에서 재현): High 2 (수정, 단계 2·4) · Medium 2, Low 5, 테스트 구멍 5 (수정) · Low 1 (보고) → 메인이 고친 문단 재리뷰 통과
  - Low: `simplifications`의 일부와 안내 문장(전제, 표 소개)을 개념 테스트가 고정하지 않음
- 외부 검토 5건 반영 뒤 위 검증을 모두 다시 실행해 통과
- 예제 6개, 모델 29개, 표 세 개, 확인용 코드 23개가 Chromium 156, Chrome 159, 시스템 WebKit에서 모두 같음
- 미검증: Firefox, 전체 e2e(공통 코드를 바꾸지 않아 관련 범위만 실행)
- 승인 시점 상태: ` M` 12개(`typed-array` 2개, `string-utf16` 2개, `ConceptPager.test.tsx`, `concepts.test.ts`, `content-guide.md`, `build-output.test.ts`, `a11y`·`helpers`·`navigation`·`responsive`) +193 −125, 신규 `app/concepts/btoa-text-encoder/` 11개 파일 1,923줄. `.gitignore`는 사용자 변경이라 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, TypedArray·UTF-16 페이지 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - `stream`이 새로 시작하는 조건을 이번 호출의 옵션이 아니라 앞 호출의 옵션으로 바로잡았다.
  - 끝의 `=`을 떼는 조건(공백을 지운 길이, 둘까지)과, 바이트를 꺼내 디코드하는 방법이 통하는 조건(UTF-8 바이트를 적은 base64)을 적었다.
  - 많은 바이트를 바꾸는 코드와 `bytes.map`을 쓰면 안 되는 이유, `toBase64`·`fromBase64`가 있는 버전을 더했다.
  - 확인용 코드는 18개에서 23개로 늘었다.
  - reviewedAt 2026-12-30 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 2건(`stream`이 새로 시작하는 조건, `=`을 떼는 기준)과 문장·테스트 지적, 사용자가 전달한 외부 검토 5건을 모두 재현하고 수정. 남긴 지적: Low 1건(`simplifications`의 일부와 안내 문장을 테스트가 고정하지 않음).

### 후속 작업
- [ ] 로드맵 16의 4번 window.postMessage 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 4의 첫 입력을 `YWE=`으로 정함 — 처음 고른 `YQ==`으로는 "`=`이 하나면 오류"라는 틀린 설명이 같은 출력을 낸다. 받아들여지는 `=` 하나짜리 입력이 있어야 배제된다.
- [Claude 판단] 예제 5를 2바이트씩 셋으로 나눔 — 둘로 나눈 처음 예제는 "읽을 수 없는 바이트마다 � 하나"와 같은 출력을 냈다. 2바이트에 �가 1개인 조각과 2개인 조각이 함께 있어야 "잘린 자리마다 하나"와 "바이트마다 하나"가 모두 배제된다.
- [무검토 승인] 새 방법인 `toBase64`·`fromBase64`를 짧은 절과 비교 표로만 다룸 — 예제와 퀴즈는 옛 브라우저에서도 되는 `btoa`와 `atob`로 만들었다.
- [무검토 승인] 범위에서 UTF-8이 아닌 인코딩, `TextDecoderStream`, `data:` 주소, Node의 `Buffer`, `unescape`를 쓰는 옛 방법을 뺌 — 글자와 바이트를 구별하는 핵심에 집중한다.
- [무검토 승인] 출력 줄을 ` | `로 이음 — base64 글자에 `/`가 있어 프로젝트의 ` / `와 헷갈린다.
- 많은 바이트의 우회 코드, 바이너리 문자열이라는 이름의 출처, 도입부의 인과, 인코드·디코드의 구별, 새 메서드가 있는 버전 — 사용자가 전달한 검토로 반영.

#### 배경지식
- base64는 글자가 아니라 바이트를 적는 방법이다. `btoa`는 문자열을 받으므로 글자 하나(코드 포인트)를 바이트 하나로 본다.
- UTF-8은 코드 포인트 하나를 1~4바이트로 바꾼다. 완성형 한글은 3바이트다.
- `TextDecoder` 객체는 `stream: true`로 부른 뒤에만 끝나지 않은 바이트를 기억한다. 다음 호출이 새로 시작할지는 앞 호출이 정한다.
- UTF-8로 읽을 수 없는 바이트는 U+FFFD로 바뀌어 원래 값을 잃는다. BOM은 올바른 UTF-8이어도 기본으로 빠진다.

#### 확인 질문
1. `btoa('é')`는 오류가 없는데 왜 그 결과를 UTF-8로 디코드하면 `é`가 되지 않는가?
   <details><summary>답</summary>`btoa`는 `é`의 코드 포인트 0xE9를 바이트 하나로 적는다. UTF-8의 `é`는 두 바이트(C3 A9)라서, 바이트 E9 하나는 UTF-8로 읽을 수 없어 U+FFFD가 된다(content.mdx의 btoa 절과 atob 절, 확인용 코드 notUtf8).</details>
2. `atob('YWE=')`과 `atob('YQ')`는 되는데 `atob('YQ=')`은 왜 오류인가?
   <details><summary>답</summary>끝의 `=`은 공백을 지운 길이가 4의 배수일 때만 떼기 때문이다. `YQ=`은 길이가 3이라 `=`이 남고, 남은 `=`은 base64의 64글자가 아니라 오류가 된다(content.mdx의 atob가 받는 입력 절, 예제 4).</details>
3. 조각마다 `new TextDecoder().decode(part, { stream: true })`를 부르면 왜 글자가 깨지는가?
   <details><summary>답</summary>끝나지 않은 바이트는 디코더 객체가 기억한다. 조각마다 새 객체를 만들면 앞 조각의 남은 바이트가 이어지지 않고 �도 없이 사라진다(content.mdx의 stream 절, 확인용 코드 fresh).</details>
4. 많은 바이트를 바꿀 때 `Array.from(bytes, …)` 대신 `bytes.map(…)`을 쓰면 왜 틀리고, 길이만 확인하면 왜 놓치는가?
   <details><summary>답</summary>`Uint8Array`의 `map`은 결과도 `Uint8Array`라서 만든 글자를 다시 숫자로 바꿔 담는다. 원소의 수는 그대로라 숫자가 한 자리이면 이은 길이도 같을 수 있다. 되돌린 바이트가 원래와 같은지로 확인해야 한다(content.mdx의 TextEncoder 절, 확인용 코드 many와 mapped).</details>
5. `fatal: true`로 오류 없이 디코드했다면 다시 인코드한 바이트는 언제나 원래와 같은가?
   <details><summary>답</summary>아니다. 맨 앞에 BOM(EF BB BF)이 있으면 기본 옵션에서 빠지고 `fatal: true`도 오류를 내지 않는다. 남기려면 `ignoreBOM: true`를 준다(content.mdx의 "UTF-8로 읽을 수 없는 바이트는…" 절, 확인용 코드 bom).</details>
