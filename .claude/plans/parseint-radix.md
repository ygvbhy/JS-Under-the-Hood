# parseInt의 기수(parseint-radix) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-10
- 기준: `main` @ `01915a0`

## 0. 요약
- 목적: 로드맵 11의 2번 "['1', '2', '3'].map(parseInt)는 왜 [1, NaN, NaN]일까" 페이지 `parseint-radix`를 추가한다(order 281, 61번째/110, ecmascript, fundamentals). map이 콜백에 (값, 인덱스, 배열)을 넘기고 parseInt가 둘째 인수를 ToInt32로 바꿔 기수로 쓰는 명세 규칙을 예제 6개와 표 3개로 보인다.
- 범위: 새 개념 폴더(예제 6, 퀴즈 6, 결과 표 6행, 기수 변환표 9행, 콜백 비교표 4행, 흔한 오해 3), global-object 본문 92행에 링크 한 문장과 related, array-higher-order-functions related, 61번째 이후 순위 +1(49개)과 등록. 공통 코드는 바꾸지 않는다.
- 위험: 같은 NaN의 두 원인(기수 범위 밖 / 읽을 숫자가 없음)을 하나로 설명하거나 둘째 NaN을 "1진법" 같은 다른 모델로도 설명되게 두는 것, 추가 인수 무시를 함수마다의 알고리즘으로만 설명하는 것(명세 일반 규칙과 구현 허용 단서), map이 기수를 "넘긴다"고 쓰는 것(넘기는 것은 인덱스), 명세 두 판(ES2026·현재 초안)의 단계 배치 차이를 단계 이름으로 쓰는 것, 해법 문단을 "Number로 바꾸면 된다"로 일반화하는 것('12px'·''에서 결과가 다름), 순위 49개 갱신 누락.
- 복잡도: 중간 · Consensus: 수행(명세 정확성이 최우선이고 오답 모델·탐침 설계가 결과를 좌우함, 직전 개념 bitwise-operators에서 계획 검토가 HIGH를 찾음)
- 미확정: 1건(책 21장·27장의 parseInt·map 서술 범위)

## 1. 요구사항
- 로드맵 11의 2번(`.claude/plans/concept-roadmap-extras-11.md` 27·45행)을 새 개념 페이지로 쓴다.
  - map이 콜백에 인덱스를 둘째 인수로 넘기고 parseInt가 그것을 기수로 받는 것
  - 기수의 ToInt32 결과가 0이면 10(또는 0x면 16), 2~36 밖이면 NaN
  - 기수에 없는 숫자에서 읽기를 멈추는 것(읽은 것이 없으면 NaN)
  - 기수도 ToInt32로 바뀌는 것(bitwise-operators와 연결)
  - 해법: map(Number), 화살표 함수로 기수 10 고정, map(parseFloat)(사용자 결정: 해법 예제 1개, '12px'·''·' 7'로 Number와 parseInt 차이까지. 다른 내장 콜백 일반론은 다루지 않음)
- 사용자 결정(2026-12-10)
  - global-object 92행 끝에 링크 한 문장, global-object·array-higher-order-functions의 related에 새 slug
  - 해법은 예제 1개
- 유지할 동작: 공통 코드, 다른 개념의 본문(global-object 92행 끝 문장 추가 제외), 모든 기존 예제.
- 제외: thisArg, map 이외 고차 함수에 parseInt를 넘기는 경우(forEach 등), Number.parseInt, BigInt, 부호와 -0, 20자리를 넘는 10진수 근사, 다른 내장 함수를 콜백으로 넘길 때의 일반론.

## 2. 사실과 추정
### 사실
- 명세 parseInt(ES2026 19.2.5, 현재 초안 같은 절, 2026-12-10 tc39.es에서 받은 HTML로 대조)
  - 두 판 공통 결과: ToString(string) → 앞쪽 공백 제거 → 부호(-면 sign = -1, +/- 제거) → R = ToInt32(radix) → R ≠ 0이고 2~36 밖이면 NaN → R이 0 또는 16이면 앞 두 글자 "0x"/"0X"를 떼고 R = 16 → R이 0이면 10 → 처음으로 radix-R 숫자가 아닌 코드 유닛 앞까지가 숫자열 → 숫자열이 비면 NaN → 그 정수(A~Z, a~z가 10~35) → 0이고 sign -1이면 -0
  - 판 차이: ES2026은 공백 제거와 부호 처리 뒤에 ToInt32와 범위 검사를 하고, 초안은 ToString 바로 뒤에 ToInt32와 범위 검사를 하며 공백 제거 뒤 빈 문자열이면 바로 NaN이다. 공백 제거·부호 처리는 실패하지 않으므로 관찰 가능한 결과와 부수 효과 순서(ToString → ToInt32)는 같다. 초안의 변수 이름(radixMV, trimmedString, numberString)과 ES2026의 이름(R, S, Z)을 본문에 쓰지 않는다.
  - 근사 허용: R이 2·4·8·10·16·32가 아니면 mathInt를 구현이 근사한 정수로 둘 수 있고, R = 10이고 유효 숫자가 20개를 넘으면 21번째 이후를 0으로 바꿀 수 있다(두 판 같음).
  - 도입 문단: "If radix is 16, the number representation may optionally begin with "0x" or "0X"."(두 판 같음)
- 명세 표준 내장 객체 절(두 판 같은 문장): 내장 함수에 정해진 것보다 많은 인수를 주면 "the extra arguments are evaluated by the call and then ignored by the function". 다만 구현은 그런 인수에 대해 구현 정의 동작을 둘 수 있다(추가 인수가 있다는 이유만으로 TypeError를 던지는 것은 안 됨). parseInt는 (string, radix), Number는 (value), parseFloat는 (string)으로 정의되어 있다.
- 명세 Array.prototype.map(ES2026 23.1.3.21, 초안 같은 내용): len을 한 번 읽고 k마다 HasProperty가 true일 때만 `Call(callback, thisArg, « kValue, 𝔽(k), O »)`. Note 1 "callback is called with three arguments: the value of the element, the index of the element, and the object being traversed."(두 판 같음)
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, 파일 첫 줄에 'use strict';를 붙여도 6개 모두 출력 같음): 부록의 예제 출력과 모델 출력.
- 탐침(Node vm): `parseInt('123', 2)` 1, `parseInt.length` 2, `parseFloat.length` 1, `Number.length` 1, `Number.parseInt === parseInt` true, ToString이 ToInt32보다 먼저(부수 효과 기록 'sr'), `parseInt('11', null)` 11, `parseInt('11', Infinity)` 11, `parseInt('11', 2 ** 32 + 16)` 17, `parseInt('11', -4294967280)` 17, `parseInt('-0x10', 16)` -16, `parseInt('  -12abc')` -12, `parseInt('')` NaN, `parseInt('-')` NaN, `['1', '2', '3'].map(parseInt, null)` 1,NaN,NaN, `[, '2', '3'].map(parseInt).join(',')`는 `,NaN,NaN`(구멍은 콜백을 부르지 않음). `parseInt('0', 1)` NaN(기수 1을 "숫자 0만 쓰는 1진법"으로 보는 모델은 0), `parseInt(Symbol(), 1)` TypeError(기수가 범위 밖이어도 ToString이 먼저), `parseInt('0x', 10)` 0, `parseInt('0x', 36)` 33, `parseInt('0x', 16)`·`parseInt('0x')` NaN, `parseInt('0x10', '16')`·`parseInt('0x10', 16.9)`·`parseInt('0x10', 4294967312)` 16.
- 기존 서술
  - `app/concepts/global-object/content.mdx:92` parseInt·parseFloat의 ToString, 앞 공백, 앞부분 읽기, 기수 0·생략 → 10(0x면 16), 0이 아닌데 2~36 밖이면 NaN, `parseInt(0.0000005)`. 예제 8 `examples/parse.js`(`parseInt('ff', 16)` 255, `parseInt('0x1A')` 26). simplifications에 기수 미룸 문장 없음. `global-object/concept.test.ts:159-161`이 `parseInt('10', 1)` NaN을 탐침한다(본문 문장 고정 단언 없음). related는 `global-object/meta.ts:36-45`, concept.test에 related 단언 없음.
  - `app/concepts/array-higher-order-functions/meta.ts:103` "`thisArg`는 다루지 않고…". 콜백 인수를 주제로 다루지 않는다. concept.test에 related 단언 없음.
  - `app/concepts/type-coercion/content.mdx:59` 숫자 변환에서 앞뒤 공백 무시, 빈 문자열·공백만 있으면 0. '12px'은 NaN(131행).
  - `app/concepts/bitwise-operators/` ToInt32 정의(order 77).
  - `app/concepts/arguments-object/` order 165.
- 순서와 순위: order 281 앞 개념 60개(마지막 regexp-lastindex 280), 다음 string-utf16 290. 새 순위 61 / 110. `tests/e2e/navigation.spec.ts`의 "학습 순서 N / 109" 가운데 N≥61이 49곳, '객체' 순위 배열(`navigation.spec.ts:142-167`)의 68·69·71·74·76·91·92·101·105가 +1. `app/lib/concepts.test.ts:104,111-112` 109, hoisting 21(order 281 뒤라 그대로). `ConceptPager.test.tsx:18,28`, `responsive.spec.ts:2362` 109.
- 장 순서: spread(spread-destructuring 320)·JSON(420)은 뒤라 예제는 `join(',')`로 출력한다. 화살표 함수(250)·arguments(165)·Math(278)·전역 객체(205)·배열 고차 함수(272)·비트 연산자(77)·암묵적 타입 변환(30)은 앞이다.
- 선례: 01915a0(bitwise-operators)과 같은 종류의 변경(폴더 구성, tables.ts + rows.map, 순위 갱신, e2e·build 등록).
### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(bitwise-operators와 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·기수 변환표·콜백 비교표, JSX rows.map), examples/*.js 6개, concept.test.ts. 시뮬레이터 없음(로드맵 결정 "표 + 퀴즈").
- slug `parseint-radix`, 제목 "parseInt의 기수: ['1', '2', '3'].map(parseInt)는 왜 [1, NaN, NaN]일까"(로드맵 가제 앞에 다른 개념 제목과 같은 "이름: 질문" 꼴로 개념 이름을 붙임).
- 설명의 축(동작 원리 h3)
  1. map은 콜백에 세 인수를 넘긴다: 명세가 `Call(callback, thisArg, « 값, 인덱스, 배열 »)`로 부른다(Note 1 인용). parseInt는 (string, radix)로 정의되어 둘째 인수인 인덱스가 기수가 된다. 셋째 인수(배열)는 정해진 것보다 많은 인수라 명세의 표준 내장 객체 일반 규칙에 따라 평가된 뒤 쓰이지 않는다(구현이 그런 인수에 동작을 정할 수 있다는 단서는 simplifications). 예제 1. 구멍에서 콜백을 부르지 않는 것은 array-higher-order-functions 링크.
  2. 기수의 범위: ToInt32 결과가 0이면 10진수로 읽고(0x면 16), 0이 아니고 2~36 밖이면 문자열의 내용(글자)과 상관없이 NaN. 인수를 문자열로 바꾸는 일은 그보다 먼저 일어난다(확인용 코드 `parseInt(Symbol(), 1)`은 TypeError). 그래서 인덱스 0은 10진수, 인덱스 1은 NaN. 기수 1을 "숫자 0만 쓰는 1진법"으로 보면 `parseInt('2', 1)`·`parseInt('11', 1)`의 NaN도 설명되므로 `parseInt('0', 1)`이 NaN인 것으로 그 모델을 배제한다(예제 2의 2번 줄, 모델 2C). 예제 2(['10', '10', '10', '10'].map(parseInt)는 10,NaN,2,3).
  3. 그 기수의 숫자가 아닌 글자에서 멈춘다: 처음으로 그 기수의 숫자가 아닌 글자('.', '_', 공백 포함) 앞까지만 읽고, 읽은 것이 없으면 NaN. 글자 a~z(대소문자 무관)는 10~35. 예제 1의 두 NaN은 원인이 다르다: parseInt('2', 1)은 기수 범위 밖(예제 2의 `parseInt('0', 1)`도 NaN), parseInt('3', 2)는 '3'이 2진수 숫자가 아니라 읽은 것이 없음. 예제 3.
  4. 기수도 ToInt32로 바뀐다: 2.9는 2, '16'은 16, NaN은 0, 4294967298은 2(bitwise-operators 링크). 기수 변환표. 예제 4. 예제 4가 출력으로 보이는 것은 정수 부분만 남기고 2의 32제곱으로 나눈 나머지로 감는다는 데까지다. ToInt32와 ToUint32는 이 함수에서 출력이 갈리지 않으므로(갈리는 값은 둘 다 범위 밖이라 NaN) ToInt32라는 것은 명세 근거로만 쓴다.
  5. 0x 접두사는 기수의 ToInt32 결과가 0이거나 16일 때만 뗀다: 기수 10이면 '0x10'은 0. 그때 접두사만 있으면 뗀 뒤 읽을 숫자가 없어 NaN(기수 10이면 `parseInt('0x', 10)`은 0, 기수 36이면 33). 기수를 생략한 경우는 global-object 링크. 예제 5.
  6. 감싸거나 다른 함수를 넘기기: Number는 (value), parseFloat는 (string)으로 정의되어 map이 넘긴 인덱스와 배열은 정해진 것보다 많은 인수다. 축 1의 일반 규칙대로 쓰이지 않는다. 화살표 함수는 받은 s만 parseInt에 넘기고 기수 10을 준다. 다만 Number는 문자열 전체를 숫자로 읽어 '12px'은 NaN, ''은 0이고 parseInt는 12, NaN(type-coercion 링크). 콜백 비교표. 예제 6.
- 표현 원칙
  - "map이 기수를 넘긴다"고 쓰지 않는다. map은 인덱스를 넘기고 parseInt가 둘째 인수를 기수로 쓴다.
  - "parseInt가 인덱스를 잘못 해석한다", "버그"처럼 쓰지 않는다. 두 함수 모두 명세대로 동작한다.
  - NaN의 원인을 구별한다: 기수 범위 밖(문자열을 보지 않음)과 읽은 숫자가 없음.
  - "기수 0은 10진수"는 "기수의 ToInt32 결과가 0이면"으로 쓴다(undefined·NaN·null도 0).
  - "기수에 없는 숫자"라는 말을 쓰지 않는다(멈추는 기준은 숫자만이 아니라 그 기수의 숫자가 아닌 모든 글자). "그 기수의 숫자가 아닌 (첫) 글자"로 쓴다. 그런 글자가 있으면 NaN이라고 쓰지 않는다. 멈춘다.
  - "문자열과 상관없이 NaN"이 아니라 "문자열의 내용과 상관없이"로 쓴다(ToString은 먼저 일어남).
  - 기수 조건은 "기수의 ToInt32 결과가 …이면"으로 쓴다. 0x 접두사 조건도 "ToInt32 결과가 0이거나 16"이다.
  - 예제 4로 "ToInt32임을 확인한다"고 쓰지 않는다(ToUint32와 출력이 갈리지 않음).
  - 0x 접두사는 "기수의 ToInt32 결과가 0이거나 16이면" 뗀다. "기수를 생략하면"만 쓰지 않는다. "접두사만 있으면 NaN"에는 이 조건을 붙인다.
  - 추가 인수는 명세 표준 내장 객체 절의 일반 규칙(정해진 것보다 많은 인수는 평가된 뒤 쓰이지 않음, 구현 정의 동작 허용)으로 설명한다. 이 규칙은 내장 함수에 대한 것이므로 모든 함수로 일반화하지 않는다(화살표 함수는 매개변수가 s 하나라 나머지 인수가 이름에 묶이지 않는 것으로 설명). length 프로퍼티를 원인으로 쓰지 않는다.
  - 오답 모델의 도우미 코드(spread, 정규식, Math.trunc 등)는 concept.test에만 두고 본문 결과와 이유에는 모델 규칙을 산문으로만 쓴다(bitwise-operators/content.mdx 선례).
  - "Number로 바꾸면 된다"만 쓰지 않는다. 결과가 달라지는 입력('12px', '')을 함께 쓴다.
  - 명세 판 차이는 결과가 같으므로 단계 순서·변수 이름을 본문에 쓰지 않는다. 절 번호도 쓰지 않는다.
  - 출력 줄은 `join(',')` 문자열이다. 배열 표기 `[1, NaN, NaN]`은 제목·도입에서 배열의 내용을 말할 때만 쓴다.
- 버린 대안
  - 시뮬레이터: 로드맵 결정.
  - console.log(...arr): spread가 뒤 순서(320). JSON.stringify: NaN이 null로 보이고 뒤 순서(420).
  - 부호·-0 예제: Node의 console 출력이 -0을 표시하는 방식은 호스트 형식이라 피한다.

## 4. 변경 파일
- 추가: `app/concepts/parseint-radix/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 6개, concept.test.ts)
- 수정(연결, 사용자 결정)
  - `app/concepts/global-object/content.mdx:92` "기수가 0이 아닌데 2에서 36 사이를 벗어나면 `NaN`입니다." 뒤에 "기수가 ToInt32로 바뀌는 규칙과 `map`이 콜백에 넘긴 인덱스가 기수가 되는 경우는 [parseInt의 기수](/concepts/parseint-radix)에서 다룹니다."를 넣는다. 문장의 나머지는 그대로.
  - `app/concepts/global-object/meta.ts` related 끝에 'parseint-radix'.
  - `app/concepts/array-higher-order-functions/meta.ts` related 끝에 'parseint-radix'.
- 수정(순위·등록): navigation.spec.ts(N≥61 +1, 109→110, 새 블록 61, regexp-lastindex 다음·string-utf16 이전 href, '객체' 순위 68 이상 +1), helpers.ts(PARSEINT_RADIX_PATH), responsive.spec.ts(109→110, 가로 스크롤 케이스), a11y.spec.ts(케이스 'parseInt의 기수'), concepts.test.ts(109→110), ConceptPager.test.tsx(110), content-guide.md(e2e 목록 끝에 `parseint-radix`), build-output.test.ts(describe 추가)
- finalize 때: 로드맵 11 문서 2번 행 대기→완료, 진행 기록.
- 변경하지 않음: 공통 코드, global-object의 92행 밖·예제·simplifications(링크 문장은 미룬 주제를 가리키는 문장이 아니라 사용자 결정으로 더하는 안내라서 simplifications에 개념 이름을 더하지 않는다), array-higher-order-functions 본문, bitwise-operators·type-coercion(링크만 받음).

## 5. 위험 요소
- 두 NaN 원인 혼동 → 축 3, 예제 1 3번 줄, 결과와 이유, 금지 패턴 `/기수에 없는 숫자/`
- 둘째 NaN을 1진법 모델로도 설명 → 예제 2의 2번 줄 `parseInt('0', 1)`, 모델 2C, 퀴즈
- 추가 인수 무시를 보장으로 읽음 → 축 1·6의 일반 규칙 설명, simplifications 3의 구현 정의 동작 단서
- "문자열과 상관없이" 과잉 → 표현 원칙, 탐침 `parseInt(Symbol(), 1)` TypeError, 금지 패턴 `/문자열과 상관없이/`
- "접두사만 있으면 NaN" 조건 누락 → 축 5, 탐침 `parseInt('0x', 10)` 0·`parseInt('0x', 36)` 33
- "map이 기수를 넘긴다" → 표현 원칙, 금지 패턴 `/map이[^.]*기수를 넘/`
- 0x 규칙을 "생략할 때만"으로 → 예제 5, 모델 5A, 흔한 오해 3
- ToInt32 대신 정수 부분만 → 예제 4 2번 줄, 모델 4B
- 해법 일반화 → 예제 6 3번 줄, 모델 6A, 콜백 비교표
- 판 차이 단계 서술 → 표현 원칙, 금지 패턴 `/radixMV|trimmedString|numberString|stripPrefix/`
- 근사 허용 → simplifications에 명세 허용 범위를 밝히고 예제 값은 Node 실행 결과라고 쓴다
- 순위 49개 누락 → 작업 4 완료 조건(스크립트 대조)
- '객체' 검색 수 → title·summary·tags에 '객체' 없음(concept.test 단언)
- 표 칸 백틱·`<` → tables.ts + rows.map, 백틱 금지 검사
- 장 순서 → 예제는 join 사용, simplifications에 뒤 개념 없음(Math.trunc는 concept.test 모델에만)
- 오답 모델 손 계산 → 모두 치환 실행, 치환 횟수 단언

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "parseint-radix|parseInt의 기수|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/parseint-radix`: 학습 순서 61 / 110, 이전 regexp-lastindex, 다음 string-utf16
  2. 결과 표 6행·기수 변환표 9행·콜백 비교표 4행, 칸 글자가 tables.ts와 같고 백틱이 보이지 않는다
  3. 예제 3 퀴즈 오답·정답 피드백
  4. 375px 문서 가로 스크롤 없음, 콘솔 오류 0
  5. regexp-lastindex의 다음, string-utf16의 이전이 새 페이지. global-object 92행의 새 링크 문장

## 7. 미확정 사항
- [미확정] 책 21장(전역 함수)·27장(map)이 이 주제를 어디까지 다루는지 확인하지 못했다(작업 환경에 책 없음). 페이지가 책 범위를 언급하지 않으므로 구현 방향에는 영향이 없다.

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 6개(부록 원문 그대로), meta.ts, route.tsx(bitwise-operators와 같은 꼴), tables.ts
- meta
  - slug `parseint-radix`, category `fundamentals`, order 281, reviewedAt null
  - title: "parseInt의 기수: ['1', '2', '3'].map(parseInt)는 왜 [1, NaN, NaN]일까"
  - summary(160자 이하, '객체' 없음): "map은 콜백에 값·인덱스·배열을 넘기고 parseInt는 둘째 인수를 ToInt32로 바꿔 기수로 씁니다. 기수가 0이면 10진수, 0이 아니고 2~36 밖이면 NaN이고, 그 기수의 숫자가 아닌 글자에서 읽기를 멈추는 규칙과 0x 접두사, map(Number)와의 차이를 봅니다."
  - tags: 'parseInt', '기수', 'radix', 'map', '콜백 인수', 'ToInt32', 'NaN', 'parseFloat'
  - goals(백틱 없음)
    1. "map이 콜백에 값, 인덱스, 배열 세 인수를 넘기고 parseInt가 둘째 인수를 기수로 쓰기 때문에 ['1', '2', '3'].map(parseInt)가 1, NaN, NaN이 된다는 것을 설명할 수 있다."
    2. "기수를 ToInt32로 바꾼 값이 0이면 10진수(0x로 시작하면 16진수), 0이 아니고 2~36 밖이면 문자열의 내용과 상관없이 NaN이라는 것을 예측할 수 있다."
    3. "parseInt가 그 기수의 숫자가 아닌 첫 글자에서 읽기를 멈추고, 읽은 숫자가 없을 때만 NaN이라는 것을 기수 범위 밖의 NaN과 구별할 수 있다."
    4. "0x 접두사는 기수를 ToInt32로 바꾼 값이 0이거나 16일 때만 떼어진다는 것과, 기수가 정수 부분만 남고 2의 32제곱으로 나눈 나머지로 감긴다는 것을 예측할 수 있다."
    5. "map(Number), map(parseFloat), 화살표 함수로 기수를 고정하는 방법의 결과와, Number와 parseInt가 '12px'과 빈 문자열에서 다른 값을 내는 것을 설명할 수 있다."
  - prerequisites: global-object('전역 객체'), array-higher-order-functions('배열 고차 함수'), bitwise-operators('비트 연산자')
  - related: global-object, array-higher-order-functions, bitwise-operators, type-coercion, arguments-object, arrow-functions, number-string-conversion
  - examples: map-parseint, radix-range, stop-reading, radix-toint32, hex-prefix, fixes(runtime ecmascript, expectedOutput은 부록 값)
  - simplifications(평문, 백틱 없음)
    1. 범위: "map이 thisArg로 콜백의 this를 정하는 것과 forEach·filter 같은 다른 고차 함수에 parseInt를 넘기는 경우는 다루지 않습니다. 배열의 구멍에서 콜백을 부르지 않는 것은 배열 고차 함수 개념에서 다룹니다."
    2. parseInt: "인수를 먼저 문자열로 바꾸고 앞쪽 공백을 건너뛰는 기본 규칙은 전역 객체 개념에서 본 것을 전제합니다. 이 페이지는 기수가 정하는 숫자 범위와 그 밖의 글자에서 멈추는 규칙을 다룹니다. 부호(+, -)와 -0, Number.parseInt는 다루지 않습니다."
    3. 구현 허용: "명세는 기수가 2, 4, 8, 10, 16, 32가 아닐 때 결과를 구현이 근사한 정수로 둘 수 있게 하고, 10진수에서 유효 숫자가 20개를 넘으면 그 뒤를 0으로 바꿀 수 있게 합니다. 내장 함수에 정해진 것보다 많은 인수를 줄 때도 구현이 그 인수에 동작을 정할 수 있습니다. 예제의 값은 Node 24에서 실행한 결과입니다."
    4. 다른 개념: "예제 1은 콜백이 받은 인수의 개수를 arguments로 확인하며 arguments 객체 개념에서 다룹니다. 기수의 ToInt32는 비트 연산자 개념에서, Number가 문자열을 숫자로 읽는 규칙은 암묵적 타입 변환 개념에서 다룹니다."
    5. 호스트: "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다."
  - references: 명세 parseInt·Array.prototype.map·ToInt32·Number(value)·parseFloat(2026 앵커와 draft), MDN ko parseInt·Array.prototype.map·parseFloat·Number()
- tables.ts
  - resultRows 6행: 예제 제목과 expectedOutput을 ' / '로 이은 값
    - 예제 1: map은 인덱스를 둘째 인수로 넘긴다
    - 예제 2: 기수가 0이면 10진수, 0이 아니고 2~36 밖이면 NaN
    - 예제 3: 그 기수의 숫자가 아닌 글자에서 멈춘다
    - 예제 4: 기수도 ToInt32로 바뀐다
    - 예제 5: 0x 접두사는 기수가 0이거나 16일 때만 뗀다
    - 예제 6: 인수 하나만 쓰는 함수, 기수를 고정하는 화살표 함수
  - radixRows 9행(둘째 인수 / ToInt32 결과 / 쓰이는 기수 / parseInt('11', 둘째 인수)): 부록 "기수 변환표". 타입 `{ arg: string; int32: string; radix: string; value: string }`(arg는 보이는 글자이자 실행할 식, bitwise-operators의 bitRows `expr`와 같은 방식). concept.test가 `(arg) | 0`과 `parseInt('11', arg)`를 실행해 int32·value와 대조.
  - callbackRows 4행(콜백 / 쓰는 인수 / map이 넘긴 인덱스 / ['1', '2', '3'].map 결과): 부록 "콜백 비교표". 타입 `{ callback: string; params: string; index: string; result: string }`. concept.test가 `['1', '2', '3'].map(<callback>).join(',')`을 실행해 result와 대조.
- 완료 조건: `npx vitest run tests/examples.test.ts` 통과, 예제가 부록과 바이트 일치.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~6. 기수 변환표는 축 4, 콜백 비교표는 축 6.
- 첫 문장: "`['1', '2', '3'].map(parseInt)`의 결과는 `[1, NaN, NaN]`입니다." 뒤에 "1, 2, 3을 기대했다면 map이 콜백에 넘기는 인수와 parseInt가 둘째 인수를 쓰는 규칙을 함께 봐야 합니다."(firstProseLine은 `` ` ``·`*`·`_`를 지우고 HTML과 대조하므로 첫 문장에 `**`를 쓰지 않는다)
- 퀴즈 6개(정답 위치 1·0·2·1·2·0): 부록 "퀴즈"
- 결과와 이유: 도입 "모델은 실제와 다른 규칙을 가정하고, 그 규칙대로 동작하도록 예제 코드를 고쳐 실행한 결과입니다."(bitwise-operators 문장 재사용), 결과 표, 예제별 단락(줄마다 이유, 모델 치환·출력·○×).
- 흔한 오해 Callout 3개
  1. "parseInt는 그 기수의 숫자가 아닌 글자가 하나라도 있으면 NaN이다": 예제 3, 모델 3A
  2. "기수 0은 범위 밖이라 NaN이다": 예제 2, 모델 2A
  3. "0x 접두사는 기수를 생략했을 때만 16진수로 읽힌다": 예제 5, 모델 5A
- 주의: 3절 표현 원칙, 절 번호·"테스트"·eval 금지, 확인용 코드는 "확인용 코드:"로 적고 concept.test에 같은 코드를 둔다. 오답 모델의 도우미 코드는 본문에 싣지 않고 규칙만 산문으로 쓴다("모델에 쓰는 도우미 함수는 각 모델 설명에 규칙을 적었습니다", bitwise-operators/content.mdx 254행 선례).
- 완료 조건: 본문의 모든 결과 주장이 예제 출력·모델 실행·탐침 가운데 하나로 뒷받침된다. `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과.

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 탐침(`['1', '2', '3'].map(parseInt)`의 각 값).
- 오답 모델 13개(1A·1B·2A·2B·2C·3A·3B·4A·4B·5A·5B·6A·6B) 치환 실행(부록 정의), 치환 횟수 단언, 부록 값과 대조, 퀴즈 오답 칸이 모델 출력과 같은지.
- 퀴즈 choices·answer.
- 탐침: 2절 탐침 전부, 기수 변환표 9행·콜백 비교표 4행 실행 대조, 결과 표 칸과 expectedOutput 대조, 두 NaN 원인(`parseInt('', 1)`도 NaN — 기수 범위 밖은 문자열의 내용과 상관없음, 그래도 `parseInt(Symbol(), 1)`은 ToString에서 TypeError / `parseInt('3', 2)`는 기수 2가 범위 안), 0x 조건(`parseInt('0x', 10)` 0, `parseInt('0x', 36)` 33, `parseInt('0x10', '16')`·`16.9`·`4294967312` 16), 본문 인용문이 2절의 두 판 공통 문장인지.
- 금지 패턴(mdx·simplifications·goals, Callout title 속성은 지우고 검사): `/테스트/`, `/\beval\b/`, `/버그/`, `/잘못 해석/`, `/map이[^.]*기수를 넘/`, `/기수에 없는 숫자/`, `/문자열과 상관없이/`, `/radixMV|trimmedString|numberString|stripPrefix/`, `/length가 [12]/`. 산문 맨 `<` 없음.
- 메타('객체' 미포함, summary 160자 이하)와 연결 단언(global-object 92행 새 문장과 related, array-higher-order-functions related).
- 완료 조건: `npx vitest run app/concepts/parseint-radix` 통과.

### 4. 순위·등록
- 01915a0과 같은 종류. 밀리는 순위 49개.
- 완료 조건
  - 순위 파일에 `/ 109`·`109번째`·`toHaveCount(109)`·`toBe(109)` 0건
  - navigation `학습 순서 N`이 원본 N≥61만 +1(스크립트로 원본과 대조, N≤60은 그대로). 새 블록 61(이전 regexp-lastindex, 다음 string-utf16). regexp-lastindex 블록의 다음 href와 string-utf16 블록의 이전 href가 새 slug.
  - '객체' 순위 배열 54 이하 그대로, 68 이상 9개 +1(마지막 '106'), 개수 24 그대로
  - ConceptPager `110 / 110`, concepts.test 110, hoisting 21 그대로
  - helpers.ts `PARSEINT_RADIX_PATH`, a11y 케이스 'parseInt의 기수', responsive 가로 스크롤 케이스, content-guide e2e 목록, build-output describe(결과 표·기수 변환표·콜백 비교표 region, details 6개)

### 5. 연결
- global-object content.mdx:92 문장·related, array-higher-order-functions related
- 완료 조건: `npx vitest run app/concepts/global-object app/concepts/array-higher-order-functions tests/content-integrity.test.ts` 통과, 두 페이지 diff가 4절 문장·related뿐.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목.

## 변경 이력
- 2026-12-10 (계획 검토): Critic·Architect 독립 검토 반영 — 예제 2의 2번 줄에 `parseInt('0', 1)`과 모델 2C(1진법), 모델 6B를 한 규칙으로, 추가 인수는 명세 표준 내장 객체 일반 규칙과 구현 허용 단서로, "문자열의 내용과 상관없이"와 ToString 선행, 0x 조건을 ToInt32 결과로·"접두사만 있으면 NaN"에 조건, 예제 4는 2^32 나머지까지만 입증, "기수에 없는 숫자" 금지, simplifications 2 재작성, 도우미 코드는 concept.test에만, radixRows·callbackRows 필드 단순화, 결과 표 예제 2·3·5 제목 — 영향 단계 1·2·3

- 2026-12-11 (사용자 검토): 7건 반영 — Number는 앞뒤 공백·줄 바꿈을 지움(확인용 코드 `Number('7 ')`·`Number('\n7\t')`), 멈추는 규칙은 앞쪽 공백과 부호를 건너뛴 자리부터이고 멈추는 공백은 숫자 사이나 뒤, 기수는 ToNumber로 바뀌는 값이면 되고 BigInt·Symbol은 TypeError(확인용 코드 `parseInt('11', 2n)`), goal 4에 2의 31제곱 이상 음수, 모델 4B 이름, map 인용이 NOTE라는 것과 규범 단계 Call(…, « kValue, 𝔽(k), O »), 결과와 이유 도입 문장. 메인 재검토에서 Symbol()(심벌 300)·2n(BigInt 276)을 단순화 목록 4에 개념 이름으로 밝히고 related에 symbol·bigint 추가(장 순서 규칙). 접근 방식·범위는 그대로라 재승인 없이 진행 — 영향 단계 1·2·3
- 2026-12-11 (사용자 재검토): "앞쪽 공백과 부호를 건너뛴" → "앞쪽 공백을 건너뛰고, 부호가 있으면 떼어 둔 다음 자리부터 … (떼어 둔 부호는 결과의 부호, 확인용 코드 `parseInt('-5')` -5)". simplifications 2를 "부호는 떼어 두었다가 결과의 부호로 쓴다는 것만 적고 -0과 Number.parseInt는 다루지 않음"으로 — 영향 단계 2
## 9. 추가 개선 후보
- forEach(console.log)처럼 호스트 함수를 콜백으로 넘기는 경우
- Number.parseInt와 parseInt의 동일성

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### map-parseint.js → `1,NaN,NaN` / `3,3,3` / `1 NaN NaN`
```js
console.log(['1', '2', '3'].map(parseInt).join(','));
console.log(['a', 'b', 'c'].map(function () { return arguments.length; }).join(','));
console.log(parseInt('1', 0), parseInt('2', 1), parseInt('3', 2));
```
### radix-range.js → `11 11 3 37` / `NaN NaN NaN NaN` / `10,NaN,2,3`
```js
console.log(parseInt('11', 0), parseInt('11', undefined), parseInt('11', 2), parseInt('11', 36));
console.log(parseInt('11', 1), parseInt('0', 1), parseInt('11', 37), parseInt('11', -1));
console.log(['10', '10', '10', '10'].map(parseInt).join(','));
```
### stop-reading.js → `1 NaN 255 15` / `35 35 NaN` / `7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7`
```js
console.log(parseInt('1210', 2), parseInt('3', 2), parseInt('ff', 16), parseInt('fg', 16));
console.log(parseInt('z', 36), parseInt('Z', 36), parseInt('9', 8));
console.log(['7', '7', '7', '7', '7', '7', '7', '7', '7'].map(parseInt).join(','));
```
### radix-toint32.js → `3 17 11` / `3 17`
```js
console.log(parseInt('11', 2.9), parseInt('11', '16'), parseInt('11', NaN));
console.log(parseInt('11', 4294967298), parseInt('11', 2 ** 32 + 16));
```
### hex-prefix.js → `16 16 16 0` / `26 NaN 1`
```js
console.log(parseInt('0x10'), parseInt('0x10', 0), parseInt('0x10', 16), parseInt('0x10', 10));
console.log(parseInt('0X1A', 16), parseInt('0x', 16), parseInt('0x1g', 16));
```
### fixes.js → `1,2,3 1,2,3` / `1.5,2,3` / `NaN,0,7 12,NaN,7`
```js
console.log(['1', '2', '3'].map(Number).join(','), ['1', '2', '3'].map((s) => parseInt(s, 10)).join(','));
console.log(['1.5', '2', '3'].map(parseFloat).join(','));
console.log(['12px', '', ' 7'].map(Number).join(','), ['12px', '', ' 7'].map((s) => parseInt(s, 10)).join(','));
```

### 오답 모델(치환 실행 결과, 치환 횟수)
- 1A "map은 콜백에 값만 넘긴다": `.map(parseInt)` → `.map((s) => parseInt(s))`(1), `.map(function () { return arguments.length; })` → `.map((s) => (function () { return arguments.length; })(s))`(1) → `1,2,3 / 1,1,1 / 1 NaN NaN`
- 1B "map은 값과 인덱스 두 인수만 넘긴다": 2번 줄 함수를 `.map((s, i) => (function () { return arguments.length; })(s, i))`(1) → `1,NaN,NaN / 2,2,2 / 1 NaN NaN`
- 2A "기수를 생략하면(undefined) 10진수지만 0을 주면 범위 밖이라 NaN이다": 앞에 `function pi(s, r) { return r === 0 ? NaN : parseInt(s, r); }`, `parseInt(`→`pi(`(8), `.map(parseInt)`→`.map(pi)`(1) → `NaN 11 3 37 / NaN NaN NaN NaN / NaN,NaN,2,3`
- 2B "2~36 밖의 기수는 무시하고 10진수로 읽는다": `function pi(s, r) { const R = r | 0; return R !== 0 && (R < 2 || R > 36) ? parseInt(s, 10) : parseInt(s, r); }`(8, 1) → `11 11 3 37 / 11 0 11 11 / 10,10,2,3`
- 2C "기수 1은 숫자 0만 쓰는 1진법이다(기수 범위는 1~36)": `function pi(s, r) { if ((r | 0) === 1) return /^0/.test(String(s)) ? 0 : NaN; return parseInt(s, r); }`(8, 1) → `11 11 3 37 / NaN 0 NaN NaN / 10,NaN,2,3`. 같은 모델로 예제 1을 실행하면 `1,NaN,NaN / 3,3,3 / 1 NaN NaN`으로 정답과 같다(예제 1만으로는 배제 못 함).
- 3A "그 기수의 숫자가 아닌 글자가 하나라도 있으면 NaN이다": `function pi(s, r) { const v = parseInt(s, r); const D = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, r || 10); return String(s).toLowerCase().split('').every((c) => D.includes(c)) ? v : NaN; }`(7, 1) → `NaN NaN 255 NaN / 35 35 NaN / 7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7`
- 3B "그 기수의 숫자가 아닌 글자는 건너뛰고 나머지를 읽는다": `function pi(s, r) { const D = '0123456789abcdefghijklmnopqrstuvwxyz'.slice(0, r || 10); const kept = String(s).toLowerCase().split('').filter((c) => D.includes(c)).join(''); return parseInt(kept, r); }`(7, 1) → `6 NaN 255 15 / 35 35 NaN / 7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7`
- 4A "기수가 정수인 Number가 아니면 NaN이고, 정수이면 그대로 2~36 범위를 검사한다"(예제 4에만 적용하는 모델. 예제 2의 undefined로도 배제되지만 예제 4의 세 값을 각각 다르게 설명하므로 선지로 둔다): `function pi(s, r) { if (typeof r !== 'number' || !Number.isInteger(r)) return NaN; if (r !== 0 && (r < 2 || r > 36)) return NaN; return parseInt(s, r); }`, `parseInt(`→`pi(`(5) → `NaN NaN NaN / NaN NaN`
- 4B "기수는 정수 부분만 남기고(NaN은 0) 2의 32제곱으로 나눈 나머지를 쓰지 않는다": `function pi(s, r) { let R = Math.trunc(Number(r)); if (Number.isNaN(R)) R = 0; if (R !== 0 && (R < 2 || R > 36)) return NaN; return parseInt(s, R); }`(5) → `3 17 11 / NaN NaN`
- 5A "기수가 16이어도 0x는 접두사가 아니다(접두사는 기수가 0일 때만)": `function pi(s, r) { if (r !== 16) return parseInt(s, r); const m = s.match(/^[0-9a-f]*/i)[0]; return m ? parseInt(m, 16) : NaN; }`(7) → `16 16 0 0 / 0 0 0`
- 5B "0x는 기수와 상관없이 접두사로 떼고 16진수로 읽는다": `function pi(s, r) { return /^0x/i.test(s) ? parseInt(s.slice(2), 16) : parseInt(s, r); }`(7) → `16 16 16 16 / 26 NaN 1`
- 6A "Number도 parseInt처럼 앞부분만 읽는다": `['12px', '', ' 7'].map(Number)` → `['12px', '', ' 7'].map((s) => parseInt(s, 10))`(1) → `1,2,3 1,2,3 / 1.5,2,3 / 12,NaN,7 12,NaN,7`
- 6B "parseFloat도 둘째 인수를 기수로 쓴다(기수가 0이면 그대로 10진수 소수로 읽고, 그 밖에는 그 기수의 정수로 읽는다)": `.map(parseFloat)` → `.map((s, i) => (i === 0 ? parseFloat(s) : parseInt(s, i)))`(1) → `1,2,3 1,2,3 / 1.5,NaN,NaN / NaN,0,7 12,NaN,7`

### 퀴즈(정답 위치 1·0·2·1·2·0)
- 예제 1: ['1,2,3 / 1,1,1 / 1 NaN NaN'(1A), '1,NaN,NaN / 3,3,3 / 1 NaN NaN'(정답), '1,NaN,NaN / 2,2,2 / 1 NaN NaN'(1B)]
- 예제 2: ['11 11 3 37 / NaN NaN NaN NaN / 10,NaN,2,3'(정답), 'NaN 11 3 37 / NaN NaN NaN NaN / NaN,NaN,2,3'(2A), '11 11 3 37 / 11 0 11 11 / 10,10,2,3'(2B), '11 11 3 37 / NaN 0 NaN NaN / 10,NaN,2,3'(2C)]
- 예제 3: [3A, 3B, 정답]
- 예제 4: ['NaN NaN NaN / NaN NaN'(4A), '3 17 11 / 3 17'(정답), '3 17 11 / NaN NaN'(4B)]
- 예제 5: [5A, 5B, 정답]
- 예제 6: [정답, 6A, 6B('1,2,3 1,2,3 / 1.5,NaN,NaN / NaN,0,7 12,NaN,7')]

### 기수 변환표
| 둘째 인수 | ToInt32 결과 | 쓰이는 기수 | parseInt('11', 둘째 인수) |
| - | - | - | - |
| undefined | 0 | 10(0x로 시작하면 16) | 11 |
| 0 | 0 | 10(0x로 시작하면 16) | 11 |
| NaN | 0 | 10(0x로 시작하면 16) | 11 |
| 2.9 | 2 | 2 | 3 |
| '16' | 16 | 16(0x 접두사 허용) | 17 |
| 4294967298 | 2 | 2 | 3 |
| 1 | 1 | 없음(NaN을 돌려줌) | NaN |
| 37 | 37 | 없음(NaN을 돌려줌) | NaN |
| -1 | -1 | 없음(NaN을 돌려줌) | NaN |

### 콜백 비교표
| 콜백 | 쓰는 인수 | map이 넘긴 인덱스 | ['1', '2', '3'].map 결과 |
| - | - | - | - |
| parseInt | 문자열, 기수 | 기수로 쓰인다 | 1,NaN,NaN |
| Number | 값 하나 | 쓰지 않는다 | 1,2,3 |
| parseFloat | 문자열 하나 | 쓰지 않는다 | 1,2,3 |
| (s) => parseInt(s, 10) | s 하나(parseInt에는 s와 10을 넘긴다) | 받을 매개변수가 없어 parseInt에 전달되지 않는다 | 1,2,3 |

## 구현 진행

- baseline (2026-12-10, `01915a0`): lint 경고 0 / format:check 통과 / typecheck 오류 0 / npm test 223파일 9061개 통과. test:build·e2e는 baseline 미실행(전체 검증 때 실행).
- [x] 4. 순위·등록 — navigation `학습 순서 N / 109` 83곳 → `/ 110` 84곳, 새 블록 61을 빼면 N≤60 그대로·N≥61 전부 +1(메인 스크립트 대조 True), '객체' 순위 68 이상 9개 +1(마지막 '106'), 순위 파일에 109 잔존은 es-modules `109 / 110`뿐. build-output의 결과 표 region 이름은 bitwise 선례대로 "예제 결과 표"로 메인이 정정.
- [x] 5. 연결 — global-object content.mdx 92행에 지정 문장만 추가, global-object·array-higher-order-functions related 끝에 'parseint-radix'(diff 확인)
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록과 바이트 일치(diff), examples.test 통과. summary가 계획 원문 163자라 content-integrity(160자)에 걸려 "값·인덱스·배열 세 인수를" → "값·인덱스·배열을"(158자)로 줄이고 계획 문장도 고침. references는 global-object 선례대로 연도 없는 tc39 앵커.
- [x] 2. 본문 — content-integrity·result-tables 통과. 메인 검토에서 5곳 수정: 범위 밖 기수를 "문자열을 읽지 않는다"로 쓴 두 곳 → "문자열의 내용과 상관없이"(ES2026은 공백·부호 처리 뒤에 범위 검사를 하므로 "읽기 전" 서술은 한 판에만 맞음), 추가 인수 규칙에 "함수 설명에서 따로 정하지 않았다면" 조건, ToInt32 설명에 2의 31제곱 이상이면 음수가 되는 단계와 확인용 코드 `parseInt('11', 2 ** 31 + 16)` NaN, map 링크 문장 "어느 자리에서" → 구멍 명시.
- [x] 3. concept.test — 50개(메인 탐침 1개 추가 포함) 통과. 모델 13개 치환 횟수 단언, 퀴즈 6개, 표 3개 실행 대조, 확인용 코드 7곳 1:1 대조, 인용 2문장 고정, 금지 패턴 9개와 산문 맨 `<`, 메타, 연결 단언.
- test:build 1차 실패: content.mdx 표 머리글 두 곳 `{'parseInt('11', 둘째 인수)'}`·`{'['1', '2', '3'].map 결과'}`가 작은따옴표 문자열 안에 작은따옴표를 넣어 MDX 컴파일 오류("Unexpected content after expression"). vitest는 mdx를 컴파일하지 않아 놓침. 큰따옴표 문자열로 바꿔 해결.
- [x] 6. 전체 검증과 브라우저 확인 — lint 0 / format:check 통과 / typecheck 0 / npm test 224파일 9152개 통과 / test:build 848개 통과 / e2e navigation.spec 16개·`-g "parseint-radix|parseInt의 기수|홈 학습 순서 보기"` 8개 통과. 브라우저(dev 재시작): 학습 순서 61 / 110·이전 regexp-lastindex·다음 string-utf16, 표 region 3개 9·4·6행, 머리글 글자 정상, 본문 백틱 노출 없음, 예제 3 정답·예제 4 오답 피드백, 375px scrollWidth 375, 콘솔 오류 0, regexp-lastindex 다음·string-utf16 이전이 새 페이지, global-object 92행 링크.
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 0 · Medium 0 · Low 2
  - Low(수정함, 1줄): `tests/e2e/responsive.spec.ts` 새 케이스가 region 이름을 '결과 표(…)'로 찾아 부분 일치로만 통과 → '예제 결과 표(…)'로 맞춤, 해당 e2e 2개 재통과.
  - Low(보고만): MDX 표 머리글 같은 JSX 문자열의 따옴표 오류는 vitest(content-integrity·concept.test)가 잡지 못하고 test:build에서만 드러난다. 이번에 그 경로로 발견·수정했다. 공통 검사 추가는 범위 밖.
- 사용자 검토 반영(2026-12-11): 본문 7곳·meta goals 4·simplifications 2·4·related(+symbol, bigint)·concept.test(탐침 2개, 확인용 코드 9곳 대조, 금지 패턴 `/앞쪽 공백은 허용/`·`/숫자일 필요가 없/`, related 9개) → lint 0 / format 통과 / typecheck 0 / npm test 224파일 9154개 / test:build 848개 / e2e `-g "parseint-radix|parseInt의 기수"` 6개 통과, dev 화면에서 새 문장 확인.
- 사용자 재검토 반영(2026-12-11): 부호 문장·simplifications 2, concept.test 탐침 1개·확인용 코드 10곳·금지 패턴 `/부호[^.]*를 건너뛴/` → lint 0 / format 통과 / typecheck 0 / concept·content-integrity·result-tables 1836개 / test:build 848개 / e2e 6개 통과.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 6, 퀴즈 6, 표 3, 흔한 오해 3, 오답 모델 13, 연결 2페이지, 순위 +1과 등록).
- 달라진 점: summary를 160자 제한에 맞춰 "값·인덱스·배열을"로 줄임. 결과 표 region 이름은 bitwise 선례대로 "예제 결과 표". 확인용 코드는 계획의 탐침보다 늘어 10곳(Symbol·2n·-5·2의 31제곱+16·Number 공백 등).
- 사용자 검토 7건·재검토 1건과 메인 재검토로 본문 표현이 바뀌었다: Number 앞뒤 공백, 멈추는 규칙의 시작 자리(공백은 건너뛰고 부호는 떼어 둠), 기수의 ToNumber와 BigInt·Symbol TypeError, map 인용의 NOTE와 규범 단계 병기, Symbol()·2n의 장 순서(simplifications 4, related에 symbol·bigint)(변경 이력).
- reviewedAt은 사용자 결정으로 2026-12-11.

### 코드 리뷰
- 1차 리뷰(메인 직접): Critical·High·Medium 0, Low 2 — responsive 새 케이스의 region 이름 부분 일치는 고쳤고, MDX JSX 문자열 따옴표 오류를 vitest가 못 잡는 점은 보고만 했다.
- 계획 단계 Consensus(Architect·Critic)에서 HIGH 1(1진법 모델)·MEDIUM 5를 반영했다.

### 후속 작업
- [ ] 책 21장·27장의 parseInt·map 서술 범위 확인(미확정 사항).
- [ ] (선택) MDX JSX 문자열 따옴표 오류를 vitest 단계에서 잡는 공통 검사.

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] slug를 `parseint-radix`, 제목 앞부분을 "parseInt의 기수:"로 정했다 — 다른 개념 제목의 "이름: 질문" 꼴에 맞췄고 로드맵 가제는 질문 부분으로 그대로 둠.
- [Claude 판단] 범위 밖 기수를 "문자열을 읽지 않는다"가 아니라 "문자열의 내용과 상관없이 NaN"으로 썼다 — ES2026은 공백·부호 처리 뒤에 범위 검사를 하고 초안은 그 앞에서 하므로, 단계 순서 서술은 한 판에만 맞는다. 관찰 결과만 쓴다.
- [Claude 판단] 본문 확인용 코드의 Symbol()·2n을 장 순서 규칙 대상으로 보고 simplifications 4에 개념 이름을 밝히고 related에 symbol·bigint를 더했다 — 사용자 검토를 반영하다가 메인이 찾은 누락.
- [무검토 승인] 오답 모델 13개를 예제 원문 치환으로 실행하고 치환 횟수를 단언했다. 2C(1진법)는 예제 1만으로는 정답과 같아 예제 2의 `parseInt('0', 1)`로 배제한다.
- 추가 인수(배열, Number·parseFloat가 받는 인덱스)는 각 함수 알고리즘이 아니라 명세 표준 내장 객체 절의 일반 규칙으로 설명하고 구현 정의 동작 단서를 simplifications에 뒀다(계획 검토 Critic 지적 반영, 사용자 승인).
- 부호는 "건너뛴다"가 아니라 "떼어 두었다가 결과의 부호가 된다"로 썼다(사용자 재검토).

#### 배경지식
- map은 프로퍼티가 있는 인덱스마다 `Call(callback, thisArg, « kValue, 𝔽(k), O »)`로 콜백을 부른다. "callback is called with three arguments"는 설명용 NOTE다.
- parseInt: ToString(string) → 앞쪽 공백 제거 → 부호 처리 → R = ToInt32(radix) → R ≠ 0이고 2~36 밖이면 NaN → R이 0이나 16이면 0x 접두사를 떼고 16 → R이 0이면 10 → 그 기수의 숫자가 아닌 첫 코드 유닛 앞까지 읽음 → 비면 NaN.
- ToInt32는 ToNumber를 먼저 부르므로 BigInt·Symbol 기수는 TypeError이고, 2의 32제곱으로 감은 값이 2의 31제곱 이상이면 음수가 된다.
- 표준 내장 객체 일반 규칙: 따로 정하지 않았다면 내장 함수는 정해진 것보다 많은 인수를 평가한 뒤 쓰지 않는다(구현이 동작을 정할 수 있음).

#### 확인 질문
1. `['1', '2', '3'].map(parseInt)`의 두 NaN은 원인이 어떻게 다른가? "기수 1은 숫자 0만 쓰는 1진법"이라는 모델을 어떤 값이 배제하는가?
   <details><summary>답</summary>`parseInt('2', 1)`은 기수 1이 범위 밖이라 문자열의 내용과 상관없이 NaN이고, `parseInt('3', 2)`는 기수 2가 범위 안이지만 '3'이 2진수 숫자가 아니라 읽은 숫자가 없어 NaN이다. 1진법 모델은 이 두 NaN과 예제 1 출력을 모두 설명하므로, 예제 2의 `parseInt('0', 1)`(실제 NaN, 모델 0)이 배제한다(본문 "기수의 범위", 모델 2C).</details>
2. 왜 범위 밖 기수를 "문자열을 읽기 전에 NaN"이라고 쓰지 않는가? 그래도 `parseInt(Symbol(), 1)`이 TypeError인 이유는?
   <details><summary>답</summary>ES2026은 공백 제거·부호 처리 뒤에 범위 검사를 하고 초안은 ToString 직후에 하므로, 단계 순서 서술은 한 판에만 맞는다. 두 판 모두 첫 단계가 ToString(string)이라 Symbol은 범위 검사 전에 TypeError가 난다(사실과 추정, 확인용 코드).</details>
3. `map(Number)`와 `map((s) => parseInt(s, 10))`는 언제 결과가 갈리고, Number가 인덱스를 쓰지 않는 명세 근거는 무엇인가?
   <details><summary>답</summary>'12px'은 Number가 NaN, parseInt가 12이고 빈 문자열은 Number가 0, parseInt가 NaN이다(예제 6의 3번 줄). Number는 (value)로 정의되어 인덱스와 배열은 정해진 것보다 많은 인수라, 표준 내장 객체 일반 규칙에 따라 평가된 뒤 쓰이지 않는다. 구현이 동작을 정할 수 있다는 단서는 simplifications 3에 있다.</details>
4. `parseInt('0x10', 10)`이 0이고 `parseInt('0x', 36)`이 33인 이유는? "접두사만 있으면 NaN"은 언제 맞는가?
   <details><summary>답</summary>0x 접두사는 기수의 ToInt32 결과가 0이거나 16일 때만 뗀다. 기수 10이면 '0'을 읽고 'x'에서 멈춰 0, 기수 36이면 'x'도 숫자라 '0x'가 33이다. "접두사만 있으면 NaN"은 접두사를 떼는 조건(0 또는 16) 안에서만 맞는다(예제 5, 확인용 코드).</details>
5. 왜 Symbol()과 2n을 확인용 코드에만 썼는데도 simplifications와 related를 고쳐야 했는가?
   <details><summary>답</summary>AGENTS.md의 장 순서 규칙은 페이지가 그 장까지의 내용만 전제하고 뒤 순서 개념은 개념 이름으로 밝히도록 한다. 심벌(300)은 이 페이지(281)보다 뒤이고 BigInt(276)는 별도 개념이라, 독자용 본문에 나오는 한 확인용 코드도 대상이다(변경 이력 2026-12-11).</details>
- finalize(2026-12-11): reviewedAt을 2026-12-11로 기록하면서 concept.test의 `expect(concept.reviewedAt).toBeNull()` 한 줄이 실패해 그 단언만 지움(bitwise-operators·yield-star 선례처럼 reviewedAt 값은 단언하지 않음). concept·content-integrity·concepts.test 1522개, lint·typecheck 통과.
