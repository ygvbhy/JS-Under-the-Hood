# 콘텐츠 작성 가이드

새 개념 페이지를 추가하는 절차, 작성 규칙, 사람 검토 체크리스트입니다. 이 절차만 따르면 `app/routes.ts`, `app/lib/`, `tests/` 같은 공통 코드를 고치지 않고 개념을 추가할 수 있습니다. 프로젝트 전체 규칙은 [AGENTS.md](../AGENTS.md)를 보세요. 가장 먼저 읽을 참고 구현은 `app/concepts/primitives-and-objects/`입니다.

## 새 개념 추가 절차

### 1. 폴더 만들기

`app/concepts/<slug>/` 폴더를 만듭니다. slug는 kebab-case 영문 소문자(예: `closures`, `this-binding`)이며 폴더명이 곧 URL(`/concepts/<slug>`)입니다. 한 번 공개한 slug는 바꾸지 않습니다.

```
app/concepts/<slug>/
  meta.ts
  content.mdx
  route.tsx
  examples/*.js, *.html, *.json(브라우저 예제의 응답 리소스)
  (선택) scenarios.ts, Simulator.tsx, 시각화 컴포넌트, concept.test.ts
```

### 2. `meta.ts` 작성

메타데이터는 순수 데이터입니다. `import type { ConceptMeta } from '~/lib/concepts'` 외에는 아무것도 import하지 않습니다(홈 화면 번들에 본문이나 시뮬레이터가 딸려오지 않게 하기 위해서입니다). `export const concept = { ... } satisfies ConceptMeta` 형태로 씁니다.

| 필드              | 작성 방법                                                                                                                                                                                                                                                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `slug`            | 폴더명과 같게 씁니다(테스트가 검사).                                                                                                                                                                                                                                                                                           |
| `title`           | 페이지 제목이자 홈 카드 제목입니다. 이 페이지가 설명하는 질문이나 구분을 담습니다.                                                                                                                                                                                                                                             |
| `summary`         | 홈 카드와 `<meta name="description">`에 쓰입니다. 160자 이하(테스트가 검사).                                                                                                                                                                                                                                                   |
| `category`        | `fundamentals`(언어 기초), `execution`(실행 모델), `objects`(객체와 프로토타입), `browser`(브라우저), `async`(비동기), `memory`(메모리) 중 하나. 홈에서 이 그룹으로 묶입니다.                                                                                                                                                  |
| `order`           | 학습 순서입니다. 홈의 학습 순서 보기와 개념 페이지 이전/다음 링크에 쓰입니다. 10 간격으로 매기고, 선수 개념(`prerequisites`의 `slug`)보다 큰 번호를 줍니다. 사이에 끼울 때는 사이 번호(예: 205)를 씁니다. 화면에는 순위(1부터)로 보입니다. 테스트가 중복과 선수 개념 조건을 검사합니다.                                        |
| `tags`            | 검색에 쓰이는 키워드 배열입니다. 제목·요약에 없는 동의어도 넣습니다.                                                                                                                                                                                                                                                           |
| `goals`           | "~할 수 있다"로 끝나는 학습 목표를 1개 이상 씁니다.                                                                                                                                                                                                                                                                            |
| `prerequisites`   | `{ label, slug? }[]`. 이 사이트에 이미 있는 개념이면 `slug`를 줘서 링크로 만들고(없는 slug나 자기 자신이면 테스트 실패), 아직 없는 개념은 `label`만 씁니다.                                                                                                                                                                    |
| `related`         | 이 사이트에 존재하는 다른 개념의 slug 배열입니다. 없으면 `[]`. 자기 자신이나 없는 slug는 테스트가 실패합니다.                                                                                                                                                                                                                  |
| `examples`        | `{ id, file, runtime, expectedOutput }[]`. `runtime`은 `'ecmascript'`(Node `vm`) 또는 `'browser'`(Chromium)이고, `'browser'`에만 `resources`(응답 `{ path, file, status?, delayMs? }` 또는 네트워크 오류 `{ path, networkError: true }`의 배열)와 `settleMs`를 쓸 수 있습니다. 3단계 참고. `id`는 개념 안에서 유일해야 합니다. |
| `simplifications` | 이 페이지의 설명과 시각화가 실제 명세·엔진과 다르게 단순화한 부분을 1개 이상 씁니다. 단순화가 없다고 판단되면 그 사유를 한 줄로 씁니다(빈 배열 금지).                                                                                                                                                                          |
| `references`      | `{ label, url }[]`를 1개 이상. URL은 `https://`로 시작해야 하며, 가능하면 ECMAScript 명세의 해당 절(`https://tc39.es/ecma262/#sec-...`)과 MDN을 넣습니다. 링크는 실제로 열어 확인합니다.                                                                                                                                       |
| `reviewedAt`      | 처음에는 반드시 `null`(페이지에 "검토 중" 배지). 10단계에서 사용자 검토 후 `'YYYY-MM-DD'`로 바꿉니다. 이 날짜는 구조화 데이터의 `dateModified`와 sitemap의 `lastmod`로도 쓰입니다.                                                                                                                                             |

### 3. 예제와 `expectedOutput`

출력 결과를 주장하는 코드는 모두 `examples/<이름>.js` 또는 `examples/<이름>.html` 파일로 둡니다(`.html`은 `runtime: 'browser'` 전용).

- `console.log`에는 원시 값, 불리언, `JSON.stringify(...)` 결과만 넘깁니다.
- `runtime: 'ecmascript'` 예제는 Node `vm`에서 스크립트로 실행됩니다. 기본은 sloppy mode이고, strict mode 동작을 보이려면 파일 첫 줄(함수 하나만 strict로 만들 때는 그 함수 본문 첫 줄)에 `'use strict';`를 씁니다. 지시어 없는 예제의 결과가 sloppy mode에 기대면(파일 첫 줄에 `'use strict';`를 붙였을 때 출력이 달라지거나 오류가 나면) 그 예제가 sloppy mode라는 전제와 strict mode·ES 모듈에서 달라지는 점을 본문이나 `meta.simplifications`에 밝힙니다. `import`/`export`, 타이머·DOM 같은 호스트 API는 쓰지 않습니다.
- 파일 끝에 줄바꿈 하나를 둡니다. 이 폴더의 파일은 Prettier/ESLint 대상이 아니므로 줄 번호가 바뀌지 않습니다(시뮬레이터의 줄 강조가 이 번호를 씁니다).
- 예제 문장과 코드는 직접 작성합니다. 도서의 예제를 옮기지 않습니다.

`meta.ts`의 `examples`에 등록하고, `expectedOutput`은 `console.log` 호출 하나당 한 줄(여러 인수는 공백으로 이어진 문자열)로 씁니다.

```ts
examples: [
  { id: 'reassign', file: 'reassign.js', runtime: 'ecmascript', expectedOutput: ['10 20 1 2'] },
],
```

**출력을 추측해서 쓰지 마세요.** 처음에는 `expectedOutput: []`로 두고 `npm test`를 실행하면, 테스트가 실제 출력과의 차이를 보여 줍니다. 그 실제 출력이 내가 설명하려던 동작과 같은지 확인한 뒤 값을 채웁니다. 실제 결과가 예상과 다르면 그 이유를 이해할 때까지 페이지를 쓰지 않습니다.

#### 브라우저 예제

DOM·이벤트·타이머·스크립트 로딩 순서처럼 ECMAScript가 아니라 호스트(브라우저)가 정하는 동작은 `runtime: 'browser'` 예제로 씁니다. `npm test`가 Playwright Chromium에서 페이지를 실제로 열어 `console.log` 출력을 `expectedOutput`과 대조합니다(Chromium이 없으면 `npx playwright install chromium`). 순수 ECMAScript 동작은 `runtime: 'ecmascript'`로 둡니다.

```ts
examples: [
  { id: 'order', file: 'order.html', runtime: 'browser', expectedOutput: ['a', 'b'] },
  {
    id: 'late',
    file: 'late.html',
    runtime: 'browser',
    resources: [{ path: '/slow.js', file: 'slow.js', delayMs: 200 }],
    settleMs: 500,
    expectedOutput: ['…'],
  },
],
```

- **파일 형식.** `.html`은 `<!doctype html>`(대소문자 무시)로 시작하는 문서 전체를 그대로 씁니다. 공백 텍스트 노드와 파서 순서가 결과에 영향을 주므로 문서를 줄이거나 바꾸지 않습니다. `.js`는 아래 최소 문서에 `<script src="/example.js">`로 불러와 실행됩니다. 인라인이 아니라 외부 스크립트라 소스 안의 `</script>`나 `<!--`가 파서에 영향을 주지 않습니다.

  <!-- prettier-ignore -->
  ```html
  <!doctype html>
  <html lang="ko">
  <head><meta charset="utf-8"></head>
  <body>
  <script src="/example.js"></script>
  </body>
  </html>
  ```

- **주소.** 문서는 `http://example.test/`에서 열립니다. 이 주소는 secure context가 아니므로(`isSecureContext`가 `false`) secure context 전용 API를 쓰는 예제는 쓰지 않습니다.
- **사용자 입력.** 실제 클릭이나 키 입력은 만들지 않습니다. 예제 코드 안에서 `el.click()`이나 `dispatchEvent`로 일으킵니다. 이렇게 만든 이벤트는 `isTrusted`가 `false`입니다. 결과 설명이 이 차이와 관련되면 `simplifications`에 적습니다.
- **`resources`와 `delayMs`.** 외부 스크립트(`<script src>`)는 `resources`에 `path`(`/`로 시작하는 `.js` 경로. `/`와 `/example.js`는 예약)와 `file`(`examples/` 안의 `.js`)로 등록하고, `delayMs`(0~1000의 정수, 기본 0)만큼 늦게 응답하게 만들 수 있습니다. `delayMs`는 페이지에 보이지 않는 숨은 조건입니다. 결과가 지연에 의존하면 본문이나 `simplifications`에 그 사실을 밝힙니다. 지연 차이로 강제되지 않는 순서는 주장하지 않습니다(예: 지연 0인 `async` 스크립트와 `DOMContentLoaded`의 선후).
- **응답 리소스: `.json`과 `status`.** `fetch`처럼 스크립트가 아닌 응답이 필요하면 `file`과 `path`를 `.json`으로 씁니다. `path`의 확장자는 `file`과 같아야 합니다. Content-Type은 확장자로 정해집니다(`.js`는 `text/javascript; charset=utf-8`, `.json`은 `application/json`). `status`(기본 200)는 200~299 또는 400~599의 정수이고, 본문이 없는 상태인 204·205와 리다이렉트(3xx)·1xx는 쓸 수 없습니다. 응답 헤더는 지정할 수 없습니다.
- **네트워크 오류 리소스.** `{ path, networkError: true }`로 등록한 경로의 요청은 가짜 서버가 응답하지 않고 네트워크 오류로 실패시킵니다(`fetch`는 `TypeError`로 거부). `file`·`status`·`delayMs`는 쓸 수 없습니다. 등록되지 않은 요청과 달리 테스트 실패로 치지 않지만, 요청되지 않으면 실패합니다. 실제 네트워크 오류의 원인(오프라인, DNS 실패, CORS 실패 등)은 다양하므로 이렇게 만든 오류라는 사실을 `simplifications`에 밝힙니다.
- **가짜 서버 조건은 숨은 조건입니다.** 경로마다 상태·응답 본문·네트워크 오류 여부는 예제 코드만 봐서는 알 수 없습니다. 본문에 경로별 조건을 표로 보이고, 출력에 응답 본문 내용이 나오면 그 `.json` 파일도 코드 블록으로 보입니다. 여러 `fetch`가 끝나는 순서는 네트워크 타이밍에 달려 있으므로 주장하지 않습니다(`Promise.all`처럼 순서가 정해지는 형태로 모아 출력합니다).
- **`settleMs`와 출력 안정 검사.** 로드(`load`) 뒤 `settleMs`(0~2000의 정수, 기본 300)만큼 기다려 출력을 거둔 다음, 200ms(`QUIET_MS`) 더 기다려 다시 거둡니다. 두 출력이 같아야 통과합니다. 따라서 모든 출력이 `settleMs` 안에 끝나야 하고, 끝나지 않는 `setInterval`은 실패합니다(지워서 끝냅니다). 정확한 ms는 주장하지 않고 순서만 주장합니다.
- **출력 규칙.** `console.log`만 씁니다. 인수는 원시 값, 불리언, `JSON.stringify(...)` 결과만 넘기고 객체·함수를 직접 넘기지 않습니다(`[unsupported: object]`로 기록되어 비교가 실패). 첫 인수 문자열에 `%s`·`%d` 같은 서식 지정자(`%`)를 쓰지 않습니다(`[unsupported: format]`). `console.info`·`warn`·`error`·`debug`는 `[unsupported: console.<이름>]`으로 기록되어 비교가 실패합니다.
- **실패하는 경우.** 아래 중 하나라도 있으면 테스트가 원인을 적어 실패합니다.
  - 잡히지 않은 예외나 처리되지 않은 Promise rejection(`pageerror`). 전역 `error`·`unhandledrejection` 리스너에서 `event.preventDefault()`로 취소하면 `pageerror`가 나지 않으므로 이런 이벤트는 취소하는 예제로만 씁니다.
  - 첫 문서를 연 뒤 페이지 이동(링크 클릭, `location` 변경 등)
  - 등록되지 않은 요청(`/missing.js`, 다른 호스트의 이미지·스크립트 등 `resources`에 없는 모든 요청). 네트워크 오류를 보이려면 네트워크 오류 리소스로 등록합니다.
  - 등록했지만 요청되지 않은 `resources`
  - 출력이 안정되지 않음(`settleMs` 뒤와 200ms 뒤의 출력이 다름)
  - 페이지 로드(`goto`) 5000ms 초과, 출력 수집(`evaluate`) 2000ms 초과(로드 뒤 무한 루프 등)
- **브라우저마다 다를 수 있는 부분.** 결과는 Chromium에서 실행한 값입니다. 표준이 정하지 않아 브라우저마다 다를 수 있는 동작은 쓰지 않거나 `simplifications`에 밝힙니다.
- **근거.** WHATWG HTML 표준, WHATWG DOM 표준, WHATWG Fetch 표준(`fetch`·`Response`), MDN을 `references`에 넣습니다(해당 절 링크를 실제로 열어 확인).
- **코드 블록.** 본문의 코드 펜스 언어는 파일 형식에 맞춰 `html`, `js`, `json`(응답 리소스)으로 씁니다(예: ` ```html file=./examples/order.html `).

### 4. `content.mdx` 작성

필수 h2가 3개 있어야 하며(테스트가 검사) 제목 문자열이 정확히 같아야 합니다.

```mdx
## 동작 원리

## 예제

## 결과와 이유
```

**`<PredictQuiz>`를 1개 이상 두는 것을 권장합니다.** 예측 → 확인이 이 사이트의 기본 학습 흐름입니다. 퀴즈를 쓰면 `npm run test:build`가 프리렌더 HTML에 JS 없이도 열람 가능한 정답(`<details`)이 있는지 검사합니다.

권장 흐름은 `동작 원리` → `예제`(코드 + 예측 퀴즈 + 시뮬레이터) → `결과와 이유`(+ 흔한 오해)입니다. 소개·학습 목표·선행 개념·단순화·참고 자료·관련 개념은 `meta.ts`에서 레이아웃이 자동으로 그리므로 본문에 다시 쓰지 않습니다.

**예제 코드 넣기.** 예제 파일을 그대로 가져오는 코드 펜스를 씁니다. 코드를 본문에 복붙하지 마세요.

````mdx
```js file=./examples/reassign.js

```
````

Prettier가 이 블록 안에 빈 줄을 넣을 수 있는데, 동작에는 영향이 없으니 그대로 둡니다. 빌드 때 Shiki가 코드를 하이라이트합니다.

**쓸 수 있는 MDX 컴포넌트.** 따로 import하지 않아도 됩니다(`app/components/concept/mdx-components.tsx`).

- `<Callout type="note" | "warning" | "misconception" title="선택">…</Callout>`: 참고 / 주의 / 흔한 오해 상자. 유형은 라벨 텍스트로도 표시됩니다.
- `<PredictQuiz question="…" choices={['…', '…']} answer={0} explanation="…" />`: 결과 예측 퀴즈. `answer`는 0부터 시작하는 정답 인덱스입니다. 프리렌더/JS 없음에서는 `<details>` 정답으로, 하이드레이션 후에는 라디오 퀴즈로 보입니다. 코드 예제 바로 뒤에 둡니다.
- `<Wide>…</Wide>`: 본문 열보다 넓게(최대 1100px) 보여 줄 블록. 넓은 표나 그림에 씁니다.

**표는 JSX `<table>`로 씁니다.** GFM 마크다운 표(`| a | b |`)는 지원하지 않습니다(`remark-gfm` 미도입). `primitives-and-objects/content.mdx`의 결과 표를 그대로 본떠 쓰고, 좁은 화면을 위해 `<div className="my-6 overflow-x-auto">`로 감쌉니다.

**표에 예제 출력을 적으면 `npm test`가 `expectedOutput`과 대조합니다**(`tests/result-tables.test.ts`). 예제 번호는 `### 예제 N` 제목 아래 첫 `file=` 예제입니다.

- 행마다 예제 하나: 첫 칸을 `예제 N: …` 또는 `N: …`으로 시작하고, `결과`나 `출력`으로 시작하는 머리의 열에 출력 줄을 모두 쉼표와 공백(예: `a, b`)이나 앞뒤에 공백을 둔 슬래시(예: `a / b`)로 이어 씁니다. 이런 행이 하나라도 있는 표는 모든 행이 이 형식이어야 합니다.
- 열 하나가 예제 하나의 출력: 열 머리를 `예제 N의 출력`으로 쓰고 칸마다 출력 한 줄을 위에서부터 씁니다.
- 예제 출력 표처럼 보이는데 위 형식에 맞지 않으면 `npm test`가 형식 위반으로 실패합니다. 행 형식으로 대조되지 않는 표의 첫 칸이 `예제 N`이나 `N:`으로 시작하는 경우(`예제 4.`처럼 표기가 어긋났거나 `결과`·`출력` 열이 없는 경우), 첫 열 머리가 `예제`인데 칸이 숫자뿐인 경우, 열 머리에 `예제 N`과 `출력`이 함께 있지만 `예제 N의 출력`이 아닌 경우입니다.
- 출력을 줄이거나 일부만 보이려면 이 형식과 위의 표기를 쓰지 않습니다. `{rows.map(...)}`으로 데이터 파일을 그리는 표는 대조하지 않으므로 그 개념의 `concept.test.ts`에서 검증합니다. 식과 결과를 적는 표는 그 개념의 `concept.test.ts`가 `tableBody`(`tests/helpers/expression-tables.ts`)로 표를 읽고 식 칸을 평가해 대조합니다. 식에 같은 페이지 예제의 이름이 쓰이면 `exampleContext`로 그 예제를 먼저 실행합니다(예: `typeof-operator`).

작성 시 주의:

- 시뮬레이터처럼 개념 폴더 안의 컴포넌트는 MDX 맨 위에서 직접 `import`합니다.
- 헤딩(h2, h3)에는 자동으로 앵커가 붙습니다. h1은 쓰지 않습니다(레이아웃이 제목을 그립니다).
- 미리 알 수 없는 값으로 첫 렌더를 바꾸는 코드를 넣지 않습니다([AGENTS.md](../AGENTS.md)의 하이드레이션 규칙).
- 굵게(`**…**`)의 닫는 `**` 바로 앞이 문장부호이고 바로 뒤가 한글이면 굵게 처리되지 않고 별표가 그대로 보입니다(CommonMark 규칙). 예: `**단축 평가(short-circuit evaluation)**라고` → `**단축 평가**(short-circuit evaluation)라고`. `npm run test:build`의 본문 첫 문단 검사가 첫 문단에서만 이를 잡아 줍니다.
- `<Callout>` 같은 JSX 컴포넌트 안의 글은 Prettier가 줄을 다시 나누는데, 인라인 코드(`` `'10' - '4'` ``) 한가운데서 줄이 나뉘면 다음 줄의 들여쓰기 공백이 코드에 섞여 `'10' -   '4'`처럼 렌더링됩니다. 공백이 들어간 인라인 코드가 줄 끝에 걸리면 `<code>{"'10' - '4'"}</code>`처럼 JSX로 씁니다. 빌드 후 `grep -o '<code>[^<]*  [^<]*</code>' build/client/concepts/<slug>/index.html`로 확인할 수 있습니다.
- 본문의 인라인 코드(`pre` 밖 `code`)는 연속 공백과 줄바꿈을 접지 않고 그대로 보입니다(`app/app.css`의 `white-space-collapse: preserve`, 출력 값의 `"\n  "` 같은 공백을 정확히 보이려는 것). 그래서 JSX 표 칸의 `<code>` 안에 글자를 여러 줄로 쓰면 그 줄바꿈과 들여쓰기가 화면에 나옵니다. 긴 값은 `<code>{'...'}</code>`처럼 한 줄 문자열로 씁니다. 백틱이 든 코드 스팬은 끝에만 공백을 두면(``` ``a`b` `` ```) 그 공백이 코드 상자 안에 보이므로 앞뒤에 하나씩 둡니다(``` `` a`b` `` ```, CommonMark가 양쪽 공백을 지웁니다). 표의 `[&_code]:whitespace-nowrap`은 줄바꿈 금지만 바꾸고 공백 보존은 그대로입니다.
- 문단 첫 글자가 `import`나 `export` 단어이면 MDX가 ESM 구문으로 파싱해 빌드가 실패합니다. `` `import` ``처럼 코드로 시작하거나 문장을 바꿉니다. JSX 표의 칸 안에 쓴 `*default*`나 `export *`는 강조로 파싱될 수 있으므로 `<code>{'*default*'}</code>`로 씁니다.

### 5. (선택) 시뮬레이터

단계별 시각화가 필요한 개념에만 만듭니다. 공통 부품(`app/simulator/`)이 셸과 단계 이동을 맡고, 개념마다 직접 만드는 것은 상태 타입·시나리오·시각화 컴포넌트와 얇은 `Simulator.tsx`입니다.

1. **`scenarios.ts`**: 상태 타입(예: `MemoryState`)을 정의하고 `Scenario<State>[]`를 내보냅니다. 각 `Step`은 `title`, `explanation`, `line`(1부터 시작하는 `{ from, to }`, 시작·종료 단계는 생략 가능), `state`(**그 시점의 전체 스냅샷**, 차분 아님), `output`(그 단계까지 누적된 `console.log` 줄)을 가집니다. 시나리오는 `id`, `label`, `exampleId`(`meta.examples[].id`), `code`, `steps`(2개 이상)를 가집니다.
2. 코드는 예제 파일 원문을 `import code from './examples/x.js?raw'`로 가져와 `code`에 넣습니다(복붙하면 불변식 테스트가 실패).
3. **시각화 컴포넌트**: 한 단계의 `state`를 받아 그립니다. 색만으로 구분하지 말고 텍스트도 함께 둡니다. 좁은 화면(375px)에서 가로로 넘치지 않게 합니다.
4. **`Simulator.tsx`**: 공통 셸 `SimulatorShell`(`~/simulator`)에 시나리오, 영역 이름(`label`), 시각화 렌더 함수(`renderState`)를 넘기는 얇은 래퍼입니다. 시나리오 선택, 배치, 키보드 처리, 스크린 리더 안내, 콘솔 출력, 본문 열보다 넓게 표시하는 `data-wide`는 셸이 맡습니다. `renderState`는 현재 단계의 `state`와 이전 단계의 `prevState`(첫 단계는 `undefined`)를 받습니다. 시각화가 이전 상태를 쓰지 않으면 `state`만 받으면 됩니다.

   ```tsx
   export function Simulator({ scenarios }: { scenarios: Scenario<MemoryState>[] }) {
     return (
       <SimulatorShell
         scenarios={scenarios}
         label="원시 값과 객체 시뮬레이터"
         renderState={(state, prevState) => <MemoryView state={state} prevState={prevState} />}
       />
     )
   }
   ```

5. MDX에서는 **독립된 줄**에 둡니다(`<Simulator scenarios={scenarios} />` 앞뒤로 빈 줄). 같은 줄에 글이 붙으면 `<p>` 안에 감싸져 레이아웃과 `data-wide`가 깨집니다.

### 6. `route.tsx`

20줄 정도의 템플릿입니다. `primitives-and-objects/route.tsx`를 복사하면 되고, 모양은 아래와 같습니다. 시뮬레이터는 route가 아니라 `content.mdx`에서 import합니다.

```tsx
import { ConceptLayout } from '~/components/concept/ConceptLayout'
import { mdxComponents } from '~/components/concept/mdx-components'
import { buildConceptMeta } from '~/lib/seo'
import Content from './content.mdx'
import { concept } from './meta'

export function meta() {
  return buildConceptMeta(concept)
}

export default function ConceptRoute() {
  return (
    <ConceptLayout concept={concept}>
      <Content components={mdxComponents} />
    </ConceptLayout>
  )
}
```

`loader`를 추가하지 않습니다.

### 7. 테스트

- 예제 실행(L1), 메타 무결성·필수 h2(L3), 빌드 결과(홈 목록, sitemap, canonical, 구조화 데이터(JSON-LD)와 sitemap `lastmod` 등)는 **공통 테스트가 폴더를 자동으로 찾아** 검사합니다. 따로 테스트를 쓸 필요가 없습니다.
- 시뮬레이터가 있다면 `concept.test.ts`를 추가해 시나리오마다 `assertScenarioInvariants(scenario, example, source)`를 호출합니다(`tests/helpers/scenario-invariants.ts`). 코드 원문 일치, 마지막 출력 일치, 출력 누적, `line` 범위, 단계 수를 검사합니다. 상태 참조 무결성(예: 가리키는 객체 id가 존재)은 상태 모양이 개념마다 다르므로 `concept.test.ts`에서 직접 검사합니다. `primitives-and-objects/concept.test.ts`가 예시입니다.

### 8. dev 서버 재시작

`app/routes.ts`는 서버가 시작될 때만 `app/concepts/*` 폴더를 스캔합니다. 새 폴더를 만든 뒤에는 `npm run dev`를 재시작해야 `/concepts/<slug>`가 열립니다. (이미 있는 개념의 파일을 고칠 때는 재시작이 필요 없고, 예제 파일을 고치면 본문 코드 블록도 갱신됩니다.)

### 9. 전체 검증

```bash
npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build && npm run e2e
```

새 개념 폴더만 추가하고 공통 코드를 바꾸지 않았다면 전체 `npm run e2e` 대신 새 페이지 관련 e2e만 실행합니다(명령과 공통 코드의 범위는 [AGENTS.md](../AGENTS.md)의 검증 순서).

`format:check`가 실패하면 `npm run format`으로 고칩니다. `e2e`·axe·가로 스크롤 검사는 개념마다 경로를 직접 등록한 페이지만 대상입니다(현재 `primitives-and-objects`, `short-circuit-evaluation`, `type-coercion`, `equality-operators`, `number-type`, `typeof-operator`, `increment-decrement`, `switch-break-continue`, `property-keys`, `function-calls`, `hoisting`, `scope-chain`, `block-scope`, `tdz`, `property-attributes`, `new-operator`, `prototype-chain`, `primitive-methods`, `this-binding`, `execution-context`, `closure`, `for-let`, `global-object`, `iife-module-pattern`, `class-basics`, `class-inheritance`, `arrow-functions`, `default-parameters`, `array-index-length`, `array-method-pitfalls`, `number-pitfalls`, `date`, `regexp-lastindex`, `string-utf16`, `symbol`, `iterable-for-of`, `spread-destructuring`, `set-map`, `script-async-defer`, `dom-tree-nodes`, `live-html-collection`, `html-attribute-dom-property`, `event-propagation-delegation`, `prevent-default-stop-propagation`, `timers`, `event-loop`, `json`, `promise`, `microtask-queue`, `generator`, `async-await`, `indexed-db`, `error-handling`, `async-generator`, `es-modules`, `property-order`, `string-replace-split`, `match-all`, `variable-declaration`, `expressions-statements`, `data-types`, `strict-mode`, `arguments-object`, `classlist-style`, `dom-manipulation`, `class-accessors`, `structured-clone`, `request-animation-frame`, `bigint`, `function-definitions`, `function-name`, `to-primitive`, `array-higher-order-functions`, `tagged-templates`, `automatic-semicolon-insertion`, `uncaught-exceptions`, `mutation-observer`, `math`, `relational-comparison`, `switch-let`, `array-subclass`, `error-objects`, `proxy-reflect`, `static-private-inheritance`, `regexp-flags`, `type-checking`, `object-literal-proto`, `operator-precedence`, `array-like-objects`, `regexp-capture-groups`, `realm`, `event-handler-scope`, `number-string-conversion`, `string-symbol-delegation`, `document-all`, `form-named-access`, `dom-exception`, `number-limits`, `class-computed-keys`, `set-prototype-of`, `typed-array`, `promise-map-set-subclass`, `optional-chaining`, `string-escapes`, `class-field-arrow-functions`, `destructuring-assignment`, `yield-star`, `bitwise-operators`, `parseint-radix`, `lazy-quantifiers`, `reflect-construct`, `abort-controller`, `class-extends-null`, `super-property-assignment`, `array-join`, `regexp-lookaround`, `generator-finally`, `function-tostring`, `iterator-helpers`, `group-by`, `set-methods`, `inner-text`, `regexp-word-boundary`, `template-element`, `custom-elements`, `url-search-params`, `local-storage`, `regexp-escape`, `form-data`, `get-computed-style`, `web-worker`, `document-cookie`, `shadow-dom`, `relative-url`, `btoa-text-encoder`, `window-post-message`, `tests/e2e/helpers.ts`의 경로 상수). 새 개념을 추가하면 브라우저에서 375px·다크 모드·키보드 조작을 직접 확인하고, 시뮬레이터가 있으면 `a11y.spec.ts`·`responsive.spec.ts`에 그 개념의 경로와 시뮬레이터 진행 검사를 추가합니다(기존 케이스는 고치지 않고 추가만 합니다).

### 10. 사용자 검토 후 `reviewedAt` 기록

작성자는 아래 L7 체크리스트로 자체 점검한 뒤 사용자에게 설명과 시각 표현의 검토를 요청합니다. 사용자가 승인하면 `meta.ts`의 `reviewedAt`을 승인 날짜(`'YYYY-MM-DD'`)로 바꿉니다. 승인 전에는 `null`이어야 하며 페이지에 "검토 중" 배지가 표시됩니다. 피드백은 같은 단계에서 반영한 뒤 다시 검토를 받습니다. `reviewedAt`은 구조화 데이터 `dateModified`와 sitemap `lastmod`로 쓰이므로, 본문을 고치면 다시 검토받고 `reviewedAt`을 갱신합니다.

## 작성 규칙

### 원칙

- 설명의 근거는 ECMAScript 명세와 실제 실행 결과입니다(브라우저 동작은 WHATWG HTML·DOM 표준과 Chromium 실행 결과). 명세의 해당 절을 읽고 쓰며, 모든 결과 주장은 `examples/`로 실행 검증합니다.
- 교육용 비유(스택·힙 그림, "복사한다", "참조를 공유한다")를 엔진 내부 구현처럼 쓰지 않습니다. 결과의 원인은 명세가 정의한 동작으로 설명하고, 비유를 썼다면 `simplifications`에 적습니다.
- 확실하지 않은 엔진 세부(최적화, 메모리 배치, GC 시점 등)는 쓰지 않거나 "명세가 정하지 않는다"고 밝힙니다.
- 페이지가 다루는 장 이후의 개념(예: 13장 페이지에서 실행 컨텍스트, TDZ)을 앞서 설명하지 않습니다. 필요하면 `prerequisites`에 `label`만 적고, 단순화한 부분은 `simplifications`에 "별도 개념에서 다룬다"고 밝힙니다. 그 개념의 페이지가 이미 있으면 "별도 개념" 대신 본문에서는 링크(`[TDZ](/concepts/tdz)에서 다룹니다`), `simplifications`에서는 개념 이름("TDZ 개념에서 다룹니다")으로 가리키고 그 slug를 `related`에 더합니다(`simplifications`는 일반 텍스트로 그려져 링크가 되지 않습니다). 대상 페이지가 그 하위 주제를 실제로 다룰 때만 그렇게 쓰고, 아니면 "별도 개념"으로 둡니다. 다른 장의 내용을 가리킬 때 장 번호(`46장`)만 쓰지 않습니다. 페이지에 책 이름이 나오지 않아 독자가 장 번호를 알 수 없으므로 개념 이름이나 링크, 또는 "별도 개념"으로 씁니다.

### 저작권

도서(예: 모던 자바스크립트 Deep Dive)의 본문, 예제 코드, 그림을 복사하거나 문장을 바꿔 옮기지 않습니다. 도서는 학습 범위를 정하는 참고 자료로만 두고, 설명과 예제는 명세와 직접 실행 결과를 바탕으로 새로 씁니다. 도서를 언급해야 한다면 책 이름과 장 정도로 한정합니다.

### 용어

- 명세 용어를 우선합니다. 처음 나올 때 한국어 용어에 영어 원어를 함께 씁니다(예: 원시 값(primitive value), 재할당, 변경(mutation)).
- ECMAScript가 정의하는 동작과 호스트(브라우저/Node)가 제공하는 동작을 구분합니다. `console`, 타이머, DOM, `process`는 호스트 API입니다. 예제의 `console.log`도 출력용 호스트 API임을 필요할 때 밝힙니다.
- 같은 대상을 한 페이지 안에서 같은 이름으로 부릅니다(예: "재할당"과 "다시 대입"을 섞지 않기).

## L7 검토 체크리스트

개념마다 사용자 검토 게이트에서 아래를 확인합니다.

- [ ] **8요소 충족**: 소개·목표 / 선행 개념 / 원리 / 예제 / 시각화 / 단계 설명 / 결과와 이유 / 관련 링크가 모두 있다(시뮬레이터가 필요 없는 개념이면 시각화·단계 설명 대신 예제와 설명이 이를 충분히 대신한다).
- [ ] **근거 링크**: 명세 해당 절 링크와 MDN 링크가 있고, 실제로 열어 내용을 확인했다.
- [ ] **ECMAScript vs 호스트**: 언어 동작과 브라우저/Node 동작을 섞어 쓰지 않았다.
- [ ] **원인 설명**: 결과의 원인을 "복사한다/공유한다"로 설명하지 않았다. 재할당·변경처럼 명세가 정의한 동작으로 설명했다.
- [ ] **불확실한 엔진 세부 없음**: 확인하지 못한 엔진 구현을 사실처럼 쓰지 않았다.
- [ ] **단순화 목록 완전성**: 시각화와 설명이 단순화한 모든 부분(비유, 생략한 변수·객체, 다루지 않는 동작)이 `simplifications`에 빠짐없이 적혀 있다.
- [ ] 모든 실행 결과가 `npm test`로 실제 실행되어 검증되었고 단계 설명과 일치한다.
- [ ] 375px 폭과 다크 모드에서 읽고 조작할 수 있다.
