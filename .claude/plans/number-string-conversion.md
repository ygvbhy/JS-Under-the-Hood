# 숫자와 문자열의 변환 규칙(number-string-conversion) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-03
- 기준: `main` @ `16b22fe` (작업 트리에 로드맵 8 문서 `.claude/plans/concept-roadmap-extras-8.md`만 미커밋)

## 0. 요약
- 목적: "숫자와 문자열의 변환 규칙: Number('0x10')은 16인데 Number('-0x10')은 왜 NaN일까" 페이지 `number-string-conversion`을 추가한다(order 55, 학습 순서 10번째/94, ecmascript, category fundamentals). 문자열→숫자는 StringNumericLiteral 문법(소스 코드 리터럴과 다른 문법), 숫자→문자열은 Number::toString(가장 짧은 자릿수, 지수 표기 경계, -0)으로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 7개, 퀴즈 7개, 결과 표 7행, 정리표 2개, 흔한 오해 4개, 시뮬레이터 없음), 연결 4개 페이지(type-coercion·number-type·bigint meta, global-object 본문 한 곳), 10번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: 명세가 마지막 자리를 하나로 정하지 않는 값을 예제에 쓰는 것, 레거시 8진 리터럴 예제의 sloppy 의존, "문자열이 리터럴처럼 읽힌다"·"출력이 저장된 값이다" 같은 틀린 모델을 예제가 배제하지 못하는 것, 순위 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Critic REVISE: HIGH 1·MEDIUM 5·LOW 5, Architect REVISE: MEDIUM 4·LOW 3 → 지수 표기 경계를 저장 값이 아니라 출력할 십진 숫자열 기준으로, 𝔽(s × 10^(n−k)) 문구, 예제 6 둘째 줄을 리터럴과 `% 1000`으로, parseInt 본문 언급 한 곳, simplifications에 strict mode·전역 객체·객체를 원시 값으로·프로퍼티 키 개념 이름, RoundMVResult는 10진 표기로 한정, -0 출력 검사 패턴 축소, responsive 케이스·결과 표 region 추가, -Infinity 부호 문장, 로드맵 표기 차이 기록. 수정이 문구·검사 범위에 그쳐 2차 검토는 생략)
- 미확정: 없음(2026-12-03 사용자 결정: parseInt는 한 문장+링크, 리터럴 대비 3개(1_000·Infinity·레거시 8진 010) 모두 포함, 연결 4곳 모두)

## 1. 요구사항
- 요구사항
  - 로드맵 8 1번의 주장을 실행 결과로 보인다.
    - 문자열→숫자: 앞뒤 공백·줄바꿈 허용, 빈 문자열·공백만이면 0, 부호는 10진 표기에만(`'-0x10'`·`'+0x10'`은 NaN, `-Number('0x10')`은 -16), 지수·소수점 형태, `'1_000'` NaN, `'Infinity'`만 대소문자 정확히, 앞자리 0은 10진으로 읽음.
    - 숫자→문자열: 가장 짧은 자릿수(출력이 저장된 정확한 값이 아님), 출력할 십진 숫자열의 값이 10^21 이상이거나 10^-6 미만이면 지수 표기(저장된 값 기준이 아님: `0.000001`은 저장 값이 10^-6보다 조금 작지만 `"0.000001"`), `-0`은 `'0'`(그래서 `Number(String(-0))`은 +0).
  - 사용자 결정 반영
    - parseInt: 본문에서 쓰지 않는다. "앞부분만 읽는 parseInt는 규칙이 다르다"는 한 문장과 전역 객체 링크만 둔다.
    - 리터럴 대비 3개: 리터럴 `1_000`(1000) vs `'1_000'`(NaN), 소스 코드의 `Infinity`는 리터럴이 아니라 전역 이름(한 문장 + 전역 객체 링크), sloppy mode 리터럴 `010`(8) vs `Number('010')`(10)(strict mode에서는 SyntaxError, strict mode 링크).
    - 연결 4곳: type-coercion·number-type simplifications, global-object 본문의 `'5e-7'` 문장, bigint simplifications의 가장 짧은 자릿수 문장. 연결한 페이지의 reviewedAt은 그대로 둔다.
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput은 바꾸지 않는다. 연결은 문장 일부와 related만 고친다.
- 제외 범위: parseInt·parseFloat 규칙, `toString(radix)`(원시 값의 메서드), toFixed·toPrecision·toExponential(숫자의 함정), BigInt 변환(BigInt), 객체의 ToPrimitive(객체를 원시 값으로), 단항 `+`와 `Number()`의 차이(BigInt만 다름 — 다루지 않음), 문자열 비교, 숫자 리터럴의 20자리 초과 반올림(구현 정의), 08·09 같은 NonOctalDecimalIntegerLiteral, 8진 이스케이프, 프로퍼티 키 변환.

## 2. 사실과 추정
### 사실 (코드·실행·명세에서 확인)
- 실행(Node, `scratchpad/n2s/ex/`를 실행기와 같은 `runInNewContext` + `util.format`으로 실행, `'use strict';\n` 접두 비교):
  - `hex-sign.js` `['16 3 15', 'NaN NaN -16']`, `decimal.js` `['-12.5 0.5 5', '1000 NaN NaN NaN']`, `literal-vs-string.js` `['1000 NaN', 'Infinity -Infinity NaN']`, `exponent-boundary.js` `['"100000000000000000000" "1e+21" "1.2e+21"', '"0.00000123" "1e-7" "1.23e-7"']`, `shortest.js` `['"0.1" true', '"9223372036854776000" 808 true']`, `negative-zero.js` `['"0" "0" "0"', 'true false']` — strict 접두에서도 같다.
  - `legacy-octal.js` `['8 10 8 8']` — strict 접두는 SyntaxError(파싱 단계).
  - 정리표 식: `Number(' 12 ')` 12, `Number(' ')` 0, `Number('-1.5')` -1.5, `Number('0x1f')` 31, `Number('-0x1f')` NaN, `Number('2e-3')` 0.002, `Number('08')` 8, `Number('1_0')` NaN, `Number('-Infinity')` -Infinity, `Number('INFINITY')` NaN, `Number('1 0')` NaN / `String(NaN)` "NaN", `String(-Infinity)` "-Infinity", `String(-0)` "0", `String(-1.5)` "-1.5", `String(11e19)` "110000000000000000000", `String(1e21)` "1e+21", `String(0.000001)` "0.000001", `String(0.0000005)` "5e-7".
  - 그 밖: `Number('NaN')` NaN(인식이 아니라 문법 실패 — 출력으로 구별 불가, 쓰지 않음), `Number('​12')`류 ZWSP는 NaN, U+FEFF·U+00A0은 공백으로 읽음(쓰지 않음), `Number('1e400')` Infinity, `Number('1e-400')` 0.
- 자릿수 후보(`scratchpad/n2s/cand.mjs`, s0 ± 9 범위: 가장 작은 k에서 `Number(s + 'e' + (n - k))`가 x인 k자리 s를 모두 찾음): 예제·정리표의 숫자→문자열 값(1e20, 1e21, 12e20, 0.00000123, 1e-7, 1.23e-7, 0.1, 2**63, 1.5, 11e19, 5e-7, 1e-6)은 후보가 하나다. 반면 `0.1 + 0.2`(k=17 후보 6개, 30000000000000002~…007), `2 ** 53`(후보 2개: …992·…993), `2 ** 64`(3개), `123456789012345680000`(2개)은 마지막 자리가 정해지지 않아 쓰지 않는다(bigint meta.ts:135와 같은 판단).
- 지수 표기 경계: `(1e-6).toPrecision(30)`은 `9.99999999999999954748111825886e-7`(저장 값 < 10^-6)인데 `String(0.000001)`은 `"0.000001"`(n = -5). 경계는 고른 십진수 s × 10^(n−k)의 자리 위치 n으로 정해지므로 "출력할 숫자열의 값이 10^-6 이상 10^21 미만이면 소수·정수 표기"로 쓴다(10^21은 정확히 표현되는 값이라 그쪽은 두 기준이 같다).
- 로드맵 8 1번 행과 다른 점: 로드맵은 "10^-7 미만에서 지수 표기"라고 적었지만 실행·명세로는 10^-6 미만(`String(1e-7)`이 이미 `'1e-7'`)이다. 로드맵 행이 예로 든 `String(2 ** 53 + 1)`은 후보가 2개라 쓰지 않는다. finalize 때 로드맵 행을 고친다.
- `2 ** 63`은 Number::exponentiate(implementation-approximated)를 거치므로 예제 6은 리터럴 `9223372036854775808`(19자리 → RoundMVResult가 𝔽(n), 즉 2의 63제곱 그대로)을 직접 쓴다. `9223372036854775808 % 1000`은 808(정확한 값 모델이 출력하는 `9223372036854776000`이 저장 값이라면 0).
- 명세(ES2027 초안 `scratchpad/spec.html`):
  - `sec-tonumber-applied-to-the-string-type`: StringNumericLiteral ::: StrWhiteSpace_opt | StrWhiteSpace_opt StrNumericLiteral StrWhiteSpace_opt, StrWhiteSpaceChar ::: WhiteSpace | LineTerminator, StrNumericLiteral ::: StrDecimalLiteral | NonDecimalIntegerLiteral[~Sep], StrDecimalLiteral ::: StrUnsignedDecimalLiteral | + … | - …, StrUnsignedDecimalLiteral ::: Infinity | DecimalDigits[~Sep] . DecimalDigits_opt ExponentPart_opt | . DecimalDigits ExponentPart_opt | DecimalDigits ExponentPart_opt. Note: 앞뒤 공백·줄바꿈, 10진의 앞자리 0, 10진의 부호, 빈 문자열/공백만 → +0, Infinity·-Infinity는 StringNumericLiteral이지만 NumericLiteral이 아님, BigIntLiteralSuffix·NumericLiteralSeparator 불가.
  - `sec-stringtonumber`: ParseText(string, StringNumericLiteral)가 오류 목록이면 NaN, 아니면 StringNumericValue.
  - `sec-runtime-semantics-stringnumericvalue`: `-` StrUnsignedDecimalLiteral은 a가 +0이면 -0, 아니면 -a. 10진 값은 RoundMVResult.
  - `sec-roundmvresult`: 유효 숫자 20자리 이하면 𝔽(n), 넘으면 구현 정의 선택.
  - `sec-numeric-types-number-tostring`: NaN → "NaN", +0·-0 → "0", 음수 → "-" + 양수 결과, +∞ → "Infinity". k ≥ 1, 10^(k-1) ≤ s < 10^k, 𝔽(s × 10^(n-k))가 x, k가 가장 작게 n·k·s를 고른다(마지막 자리는 유일하지 않을 수 있다는 문장 포함). radix 10이고 n이 -5~21이면 소수/정수 표기(n ≥ k면 s 뒤에 0을 n-k개), 아니면 지수 표기(e, n<0이면 '-', 아니면 '+', abs(n-1)). Note 1(비규범): -0이 아닌 x는 ToNumber(ToString(x))가 x. Note 2: 후보가 여럿이면 가까운 쪽을 권함.
  - `sec-literals-numeric-literals`(12.9.3, 옛 부록 B id는 oldids): NumericLiteral ::: DecimalLiteral | DecimalBigIntegerLiteral | NonDecimalIntegerLiteral[+Sep] | … | LegacyOctalIntegerLiteral. `sec-numeric-literals-early-errors`: LegacyOctalIntegerLiteral·NonOctalDecimalIntegerLiteral은 IsStrict이면 Syntax Error, Note "In non-strict code, this syntax is Legacy." → 레거시 8진 리터럴은 **부록 B가 아니라 본문**에 있다.
  - NumericLiteral에는 부호가 없다(`-0x10`은 단항 `-`와 리터럴). `sec-unary-minus-operator`.
  - 앵커 13개 존재 확인: 위 7개 + sec-tostring, sec-number-constructor-number-value, sec-value-properties-of-the-global-object-infinity, sec-unary-minus-operator, sec-white-space, sec-line-terminators. MDN: ko `Global_Objects/Number`·`Global_Objects/Infinity` 200, ko `Lexical_grammar` 404 → en-US `Lexical_grammar` 200.
- 기존 페이지(겹침·연결):
  - `type-coercion`(30) 예제 to-number `+' 12 '` 12·`+''` 0, explicit `Number('42')`·`Number('')`·`Number('12px')` — 다시 설명하지 않고 링크. meta.ts:93 "문자열을 숫자로 바꾸는 세부 규칙(0x10, Infinity, 지수 표기 등)과 숫자를 문자열로 바꾸는 세부 규칙(지수 표기, -0)은 다루지 않습니다."
  - `number-type`(50) 예제 one-type `0b101, 0o17, 0xff` 리터럴. meta.ts:68 "…그 표기 규칙은 다루지 않습니다.", meta.ts:72 "BigInt는 숫자의 함정 개념에서, 문자열을 숫자로 바꾸는 규칙은 암묵적 타입 변환 페이지에서 다룹니다."
  - `to-primitive`(305) content.mdx:4·34가 객체를 ToPrimitive로 바꾼 뒤 연산이 ToNumber로 바꾸는 과정을, `property-keys`(90) content.mdx:18과 예제 number-key가 숫자 키가 ToPropertyKey로 문자열이 되는 경우를 다룬다(simplifications에서 개념 이름으로 가리킴).
  - `global-object`(205) content.mdx:92 "`parseInt(0.0000005)`가 `5`인 이유는 ToString이 `0.0000005`를 문자열 `'5e-7'`로 만들고…" — parseInt 규칙(앞부분만 읽음, 0x 접두사)은 이 페이지가 다룬다. 
  - `bigint`(276) meta.ts:135 "Number로 바꾼 값의 출력은 Number::toString이 고른 가장 짧은 자릿수 표기입니다. 자릿수 후보가 여럿인 값(예: 2의 64제곱)은 …". content.mdx:607 흔한 오해 "Number로 출력된 숫자가 저장된 값이다"(`Number(2n ** 63n)`) — 이 페이지 예제 6과 같은 값을 쓰지만 BigInt 없이 리터럴 비교로 보인다.
  - `strict-mode`(177) content.mdx:153이 `010` 같은 옛 8진수 리터럴이 strict에서 SyntaxError라고 다룬다(링크 대상).
  - `equality-operators`(40) 예제 nan-and-zero가 `Object.is(0, -0)`을 쓴다 → order 55에서 `Object.is` 사용 가능.
  - `primitive-methods`(180) 본문 25·280행이 `(255).toString(16)`을 다룬다(링크 대상).
  - 앞 순서 페이지의 `JSON.stringify` 출력용 설명 문장 선례: type-coercion content.mdx:98 "`JSON.stringify`는 결과가 문자열이라는 것을 따옴표로 보이게 하려는 출력용입니다."
- 실행기: `tests/helpers/run-example.ts` — `util.format`으로 출력. `console.log(-0)`은 `-0`으로 찍히므로(호스트 형식) -0은 직접 출력하지 않고 `Object.is`·`String`으로 보인다.
- 순위: order 55 → 10번째/94(3,5,7,10,20,30,40,45,50 다음). 고칠 곳:
  - `app/lib/concepts.test.ts:104,111-112`(93→94), `:119` hoisting position 18→19.
  - `app/components/concept/ConceptPager.test.tsx:18,28`(`/ 93`→`/ 94`, `93 / 93`→`94 / 94`).
  - `tests/e2e/navigation.spec.ts`: 카드·article `toHaveCount(93)`→94(105·176행), `'93번째'`→`'94번째'`(113행), '학습 순서 N / 93'에서 N < 10(1, 4, 8)은 `N / 94`, N ≥ 10(12, 15, 17, 22, 33~93)은 `N+1 / 94`, '객체' 검색 순위 배열에서 10 이상은 +1, number-type(9)과 typeof-operator 사이의 새 블록 추가(이전 number-type, 다음 typeof-operator).
  - `tests/e2e/responsive.spec.ts:2090` `toHaveCount(93)`→94, 그리고 최근 개념마다 넣은 `${PATH}: 가로 스크롤이 없다` 케이스 추가(2055·2071행 선례).
  - `tests/e2e/helpers.ts`(경로 상수), `tests/e2e/a11y.spec.ts`(새 케이스), `tests/build/build-output.test.ts`(새 describe), `docs/content-guide.md`(개념 목록).
- 정리표 검증 패턴: `tests/helpers/expression-tables.ts:9` `tableBody`(머리 행 정확 일치). 결과 표는 `['예제', '결과']`(operator-precedence concept.test.ts:451).
- 홈 검색은 title·summary·tags를 본다 → summary·tags에 '객체'를 쓰지 않으면 '객체' 검색 개수 24 유지.
- 빌드 테스트 firstProseLine은 첫 문단의 `**`·`_`·`*`를 지운다 → 도입 첫 문단에 `1_000`·`2 ** 63`을 쓰지 않는다.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈(로드맵 5~7 패턴). 결과 표·정리표 2개 모두 region 래퍼(aria-label `… (좁은 화면에서는 가로로 스크롤할 수 있습니다)`)로 감싼다(operator-precedence content.mdx:244 선례). 퀴즈 explanation 속성에는 큰따옴표와 백슬래시를 쓰지 않는다(operator-precedence concept.test.ts:440-444 제약). 동작 원리는 "문자열 → 숫자"와 "숫자 → 문자열" 두 방향으로 나눈다. 명세 단계 번호는 쓰지 않고 문법 이름(StringNumericLiteral, StrDecimalLiteral, NonDecimalIntegerLiteral)과 연산 이름(StringToNumber, Number::toString)만 쓴다.
- 제목 질문의 답은 문법 구조로 설명한다: 부호는 StrDecimalLiteral에만 있고 접두사 표기(NonDecimalIntegerLiteral)에는 없으며, 문자열 전체가 문법에 맞아야 하므로 `'-0x10'`은 NaN. `-Number('0x10')`은 문자열을 읽은 뒤 단항 `-`를 적용한 것이라 -16.
- 숫자→문자열은 s·k·n으로 설명한다(s × 10^(n−k)를 Number로 바꾸면 x가 되는 가장 작은 k, 그 숫자열의 자리 위치 n이 지수 표기 경계). 경계는 저장 값이 아니라 출력할 숫자열 기준으로 쓴다. 예제는 후보가 하나인 값만 쓰고(사실 절), 후보가 여럿일 수 있다는 것은 simplifications에 밝힌다.
- 틀린 모델은 예제 원문을 모델대로 바꾼 코드(또는 parseFloat 같은 대체 함수)로 실행해 퀴즈 오답과 "모델이라면" 문장을 만든다. 독자용 문장(퀴즈 선택지 설명, 결과와 이유)에는 parseFloat 이름을 쓰지 않고 "앞부분만 읽는다면"으로 쓴다. 직접 실행할 수 없는 모델(정확한 저장값 출력, 유효 숫자 17자리)은 `toFixed`/`toPrecision` 등으로 계산한 값을 concept.test에서 재계산한다.
- 레거시 8진 리터럴은 독립 예제(예제 4)로 두어 나머지 6개 예제는 strict 접두에서도 출력이 같게 한다. 예제 4는 sloppy mode 전제를 본문·simplifications에 밝히고 concept.test에서 strict 접두가 SyntaxError임을 검증한다.
- 버린 대안: 시뮬레이터(로드맵 결정 표 + 퀴즈), parseInt 대비 예제(사용자 결정), `0.1 + 0.2`·`2 ** 53 + 1`(마지막 자리 비유일), `Number('NaN')`(인식과 실패를 출력으로 구별할 수 없음), 문자열 출력을 그대로 찍기(문자열임이 안 보임 → `JSON.stringify` 사용).

## 4. 변경 파일
- 추가: `app/concepts/number-string-conversion/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 7개)
- 수정(연결): `app/concepts/type-coercion/meta.ts`(simplifications 한 문장, related), `app/concepts/number-type/meta.ts`(simplifications 두 문장, related), `app/concepts/bigint/meta.ts`(simplifications 한 문장, related), `app/concepts/global-object/content.mdx`(92행 한 곳 링크) + `global-object/meta.ts` related
- 수정(순위·등록): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`(개수 + 새 가로 스크롤 케이스), `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 변경하지 않음: 공통 코드, 연결 페이지의 예제·expectedOutput·reviewedAt, strict-mode·primitive-methods·equality-operators(링크 대상으로만)

## 5. 위험 요소
- 마지막 자리 비유일 값 → 사실 절의 값만 쓰고 concept.test에 후보 유일성 검사(예제 5·6과 정리표 2의 모든 숫자) — 작업 1·4
- "문자열을 리터럴처럼 읽는다" 모델이 예제로 배제되지 않음 → 예제 3·4가 각각 다른 줄에서 배제(1_000, Infinity, 010), 결과와 이유에 배제 줄 명시 — 작업 3
- "출력이 저장된 정확한 값" 모델 → 예제 6 첫 줄(0.10000000000000001이 "0.1")과 둘째 줄(2**63이 …6000인데 …5808과 같다) — 작업 3
- 예제 4의 sloppy 의존 → 본문·simplifications 문구 고정, concept.test에서 sloppy 출력과 strict SyntaxError 둘 다 검사 — 작업 2·4
- 레거시 8진을 "부록 B"로 잘못 쓰기 → 본문 문구 고정("명세 본문의 숫자 리터럴 문법에 Legacy로 표시된 형태"), concept.test에서 '부록 B' 문자열 금지 — 작업 2·4
- `Infinity`가 리터럴이라는 오해 → 본문 한 문장 + 전역 객체 링크 — 작업 2
- -0 출력 형식(호스트가 `-0`을 찍음) → -0을 console.log의 인수로 바로 넘기지 않음. concept.test는 console.log 인수 목록을 최상위 쉼표로 나눠 인수 자체가 `-0`인 경우만 잡는다(예제 7의 `Object.is(…, -0)` 안은 허용) — 작업 1·4
- 지수 표기 경계를 저장 값 기준으로 쓰기(`0.000001`이 반례) → h3 5·goals·정리표 2 문구를 "출력할 숫자열의 값" 기준으로 고정, concept.test에서 `(1e-6).toPrecision(30)`이 1e-6보다 작은데 `String(0.000001)`이 소수 표기임을 탐침 — 작업 2·4
- 긴 오답 문자열(Q6 A1 57자 숫자열)로 좁은 화면 가로 스크롤 → responsive 가로 스크롤 케이스 — 작업 5
- 순위 누락 → grep 완료 조건(`/ 93`, `toHaveCount(93)`, `toBe(93)`, `93번째`, hoisting position 18) — 작업 5
- 도입 첫 문단의 `_`·`**` → 고정 문구 — 작업 2
- MDX(정리표 칸의 따옴표·백슬래시, 인라인 코드 연속 공백) → 정리표 칸은 JSX 문자열로, `'\n'`은 표에 쓰지 않음, content-guide의 연속 공백 grep — 작업 3·6
- '객체' 검색 개수 → summary·tags에 '객체' 없음 단언 — 작업 4
- 도구 입력의 `\uXXXX`가 실제 문자로 풀리는 함정 → 예제·본문에 `\u` 이스케이프를 쓰지 않음(`\n`·`\t`만), 예제 파일 비ASCII 0 검사 — 작업 1·4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e는 `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "number-string-conversion|숫자와 문자열의 변환 규칙|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/number-string-conversion`): (1) '학습 순서 10 / 94', 이전 number-type·다음 typeof-operator (2) 정리표 2개(행 수 11·8), 결과 표 7행, region 3개 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth = 375 (5) 콘솔 오류 0 (6) number-type 페이지의 '다음 개념'이 새 페이지 (7) global-object 92행 링크가 새 페이지로 이동.

## 7. 미확정 사항
- 없음

## 8. 작업 순서

### 1. 예제 7개와 meta
- 대상: `app/concepts/number-string-conversion/examples/*.js`, `meta.ts`, `route.tsx`(operator-precedence와 같은 모양).
- 예제(글자 그대로, `scratchpad/n2s/ex/`와 같음. `\n`·`\t`는 문자열 리터럴 안의 이스케이프 두 글자):

```js
// 1. hex-sign.js — ['16 3 15', 'NaN NaN -16']
console.log(Number('0x10'), Number('0b11'), Number('0o17'));
console.log(Number('-0x10'), Number('+0x10'), -Number('0x10'));
// 2. decimal.js — ['-12.5 0.5 5', '1000 NaN NaN NaN']
console.log(Number('\n -12.5\t'), Number('+.5'), Number('5.'));
console.log(Number('1e3'), Number('1 2'), Number('1e'), Number('.'));
// 3. literal-vs-string.js — ['1000 NaN', 'Infinity -Infinity NaN']
console.log(1_000, Number('1_000'));
console.log(Number('Infinity'), Number('-Infinity'), Number('infinity'));
// 4. legacy-octal.js — ['8 10 8 8'] (sloppy mode 전용)
console.log(010, Number('010'), 0o10, Number('0o10'));
// 5. exponent-boundary.js — ['"100000000000000000000" "1e+21" "1.2e+21"', '"0.00000123" "1e-7" "1.23e-7"']
console.log(JSON.stringify(String(1e20)), JSON.stringify(String(1e21)), JSON.stringify(String(12e20)));
console.log(JSON.stringify(String(0.00000123)), JSON.stringify(String(0.0000001)), JSON.stringify(String(0.000000123)));
// 6. shortest.js — ['"0.1" true', '"9223372036854776000" 808 true']
console.log(JSON.stringify(String(0.10000000000000001)), 0.10000000000000001 === 0.1);
console.log(JSON.stringify(String(9223372036854775808)), 9223372036854775808 % 1000, 9223372036854775808 === 9223372036854776000);
// 7. negative-zero.js — ['"0" "0" "0"', 'true false']
console.log(JSON.stringify(String(-0)), JSON.stringify(`${-0}`), JSON.stringify(-0 + ''));
console.log(Object.is(Number('-0'), -0), Object.is(Number(String(-0)), -0));
```

- meta(문구 그대로):
  - slug `number-string-conversion`, title `숫자와 문자열의 변환 규칙: Number('0x10')은 16인데 Number('-0x10')은 왜 NaN일까`, category `fundamentals`, order 55, reviewedAt null.
  - summary(160자 이하, '객체' 없음): `문자열은 소스 코드의 숫자 리터럴과 다른 문법으로 읽혀 부호는 10진 표기에만 붙고, 숫자는 그 값으로 되돌아오는 가장 짧은 자릿수로 쓰이다가 그 숫자열이 아주 크거나 작으면 지수 표기가 됩니다. 두 방향의 규칙과 -0이 '0'이 되는 이유를 봅니다.` (구현 때 글자 수 확인, 넘으면 끝 문장만 줄인다)
  - tags('객체' 없음): 숫자 변환, 문자열 변환, Number(), String(), StringToNumber, StringNumericLiteral, Number::toString, 지수 표기, 16진수 문자열, 숫자 구분자, Infinity, 레거시 8진수, -0, 가장 짧은 자릿수.
  - goals(백틱 없음):
    1. `문자열이 숫자로 바뀔 때 앞뒤 공백, 부호, 0x 같은 접두사, 지수 표기, Infinity가 각각 어떻게 읽히고 문자열 전체가 문법에 맞지 않으면 NaN이 된다는 것을 예측할 수 있다.`
    2. `Number('-0x10')이 NaN이고 -Number('0x10')이 -16인 이유를 부호가 10진 표기에만 붙는 문법으로 설명할 수 있다.`
    3. `문자열의 숫자 문법이 소스 코드의 숫자 리터럴 문법과 다른 점(구분자, Infinity, 앞자리 0)을 구분할 수 있다.`
    4. `숫자가 문자열로 바뀔 때 그 값으로 되돌아오는 가장 짧은 자릿수가 쓰이고, 그 숫자열의 값이 10의 21제곱 이상이거나 10의 -6제곱 미만이면 지수 표기가 되며, -0은 '0'이 된다는 것을 예측할 수 있다.`
  - prerequisites: `{ label: '암묵적 타입 변환', slug: 'type-coercion' }`, `{ label: '숫자 타입', slug: 'number-type' }`, `{ label: '동등 비교', slug: 'equality-operators' }`(label은 각 페이지 제목 앞부분과 구현 때 맞춘다).
  - related: type-coercion, number-type, equality-operators, property-keys, strict-mode, primitive-methods, global-object, number-pitfalls, bigint, to-primitive.
  - simplifications(문구 그대로):
    1. `문자열을 숫자로 읽는 규칙은 명세의 StringNumericLiteral 문법과 StringToNumber로, 숫자를 문자열로 쓰는 규칙은 Number::toString으로 설명하며 단계 번호는 쓰지 않습니다. 공백으로 읽는 글자의 전체 목록(WhiteSpace와 LineTerminator)은 다루지 않고 예제는 스페이스, 탭, 줄바꿈만 씁니다.`
    2. `Number::toString은 가장 작은 자릿수 k에서 조건을 만족하는 숫자열이 여럿일 때 마지막 자리를 하나로 정하지 않습니다(명세 Note 2는 값에 가까운 쪽을 권합니다). 이 페이지 예제와 표의 값은 후보가 하나인 값만 골랐습니다. "다시 숫자로 바꾸면 같은 값"이라는 관찰은 명세 Note 1이 -0을 빼고 적은 것이며, 이 페이지는 예제 값에서만 실행으로 확인합니다.`
    3. `예제 4는 sloppy mode 스크립트를 전제합니다. 010 같은 레거시 8진수 리터럴은 명세 본문의 숫자 리터럴 문법에 Legacy로 표시된 형태이고, strict mode 코드와 ES 모듈(항상 strict)에서는 SyntaxError라 예제 4는 그대로 실행되지 않으며, strict mode는 strict mode 개념에서 다룹니다. 08·09처럼 8진수가 아닌 숫자가 섞인 형태와 문자열 안의 8진수 이스케이프는 다루지 않습니다. 나머지 예제는 첫 줄에 'use strict';를 붙여도 출력이 같습니다.`
    4. `10진 표기의 숫자 리터럴과 문자열은 유효 숫자가 20자리를 넘으면 반올림 방식이 구현에 따라 다를 수 있습니다(RoundMVResult). 0x·0b·0o 표기는 이 단계를 거치지 않습니다. 이 페이지의 10진 리터럴과 문자열은 모두 20자리 이하입니다.`
    5. `앞부분만 읽는 parseInt·parseFloat와 소스 코드의 Infinity가 전역 객체의 프로퍼티라는 것은 전역 객체 개념에서, 기수를 주는 toString(16)은 원시 값의 메서드 개념에서, toFixed·toPrecision·toExponential은 숫자의 함정 개념에서, BigInt와 문자열 사이의 변환은 BigInt 개념에서 다룹니다. 객체가 원시 값으로 바뀐 뒤 이 규칙이 적용되는 과정은 객체를 원시 값으로 개념에서, 숫자가 프로퍼티 키로 바뀌는 경우는 프로퍼티 키 개념에서 다룹니다.`
    6. `console.log는 호스트 API이고 문자열을 따옴표 없이 출력하며, Node는 -0을 -0으로 출력합니다. 그래서 문자열 결과는 JSON.stringify로 감싸고 -0은 Object.is로 확인합니다.`
  - references: tc39 앵커 13개(2절, `https://tc39.es/ecma262/#<앵커>`, 라벨에 절 번호 없음) 중 본문이 쓰는 것 + MDN ko `Global_Objects/Number`, ko `Global_Objects/Infinity`, en-US `Lexical_grammar#numeric_literals`.
- 완료 조건: examples.test 통과, 예제 7개가 scratchpad와 `cmp` 일치, summary 160자 이하·'객체' 없음, related·prerequisites slug 모두 존재.

### 2. 본문 동작 원리
- 대상: `content.mdx` 도입과 `## 동작 원리`.
- 도입 첫 문단(고정, `_`·`*` 없음): "`Number('0x10')`은 16인데 `Number('-0x10')`은 `NaN`입니다. 문자열을 숫자로 바꿀 때는 소스 코드의 숫자 리터럴과 다른 문법이 쓰이기 때문입니다. 이 페이지는 문자열을 숫자로 읽는 규칙과, 반대로 숫자를 문자열로 쓰는 규칙(가장 짧은 자릿수, 지수 표기, -0)을 봅니다." + 다음 문단에 [암묵적 타입 변환](/concepts/type-coercion)과 [숫자 타입](/concepts/number-type) 전제, JSON.stringify 출력용 문장.
- h3(이 순서, 제목 문구 고정에 가깝게):
  1. `문자열 전체가 숫자 문법에 맞아야 한다` — StringToNumber는 문자열 전체를 StringNumericLiteral 문법으로 읽고(ParseText), 맞지 않으면 NaN. 앞뒤 공백·줄바꿈은 문법의 일부(StrWhiteSpace)라 허용, 가운데 공백은 불가. 빈 문자열·공백만이면 0(이미 본 type-coercion 예제 링크). 10진 형태(소수점 한쪽 숫자 생략 가능, 지수 e/E). 예제 2.
  2. `부호는 10진 표기에만 붙는다` — StrDecimalLiteral만 `+`·`-`를 갖고 NonDecimalIntegerLiteral(0x·0b·0o)은 부호가 없다 → `'-0x10'`·`'+0x10'` NaN. `Infinity`는 StrUnsignedDecimalLiteral의 한 형태라 부호를 받는다(`'-Infinity'`가 -Infinity, 예제 3)는 한 문장. `-Number('0x10')`은 읽은 16에 단항 `-`. 소스 코드의 `-0x10`도 리터럴에는 부호가 없고 단항 `-`가 붙은 식이다. 예제 1.
  3. `소스 코드의 숫자 리터럴과는 다른 문법이다` — 구분자 `_`는 리터럴에서만(예제 3 첫 줄), `Infinity`는 문자열 문법이 대소문자까지 정확히 인식하는 단어이고 소스 코드의 `Infinity`는 리터럴이 아니라 전역 객체의 프로퍼티 이름([전역 객체](/concepts/global-object)), 앞자리 0은 문자열에서 10진으로 읽지만 sloppy mode 리터럴 `010`은 레거시 8진수로 8(strict mode에서는 SyntaxError — [strict mode](/concepts/strict-mode)). 예제 3·4. 문구 "명세 본문의 숫자 리터럴 문법에 Legacy로 표시된 형태"(부록 B라고 쓰지 않는다).
  4. `숫자는 가장 짧은 자릿수로 쓴다` — Number::toString은 k자리 정수 s와 n을 고르되, 십진수 s × 10^(n−k)를 Number로 바꾸면 x가 되는 가장 작은 k를 쓴다(문구 고정: "s × 10^(n−k)를 Number로 바꾸면 x가 되는" — "x를 s × 10^(n−k)로 나타내는"이라고 쓰지 않는다. 0.1처럼 그 십진수와 x는 보통 같지 않다). 그래서 출력 숫자열은 저장된 정확한 값이 아니라 x를 가리키는 가장 짧은 숫자열이고, 정수 부분이 길면 s 뒤를 0으로 채운다. 예제 6. 예제 6 첫 줄의 배제는 [숫자 타입](/concepts/number-type) 저장 값 표(0.1이 정확히 저장되지 않음)를 전제로, 둘째 줄은 리터럴 `9223372036854775808`이 20자리 이하라 2의 63제곱으로 정확히 저장된다는 전제와 `% 1000`의 808로 배제한다고 결과와 이유에 쓴다.
  5. `지수 표기로 바뀌는 경계는 자릿수의 위치가 정한다` — n이 -5 이상 21 이하이면 소수·정수 표기, 아니면 지수 표기(e+·e-). 즉 출력할 숫자열의 값(저장 값이 아님)이 10^21 이상이거나 10^-6 미만이면 지수 표기. 예제 5. (parseInt 언급은 h3 8의 한 문장뿐 — 사용자 결정.)
  6. `-0은 '0'이 된다` — Number::toString은 +0·-0 모두 "0". 반대로 문자열 '-0'은 StrDecimalLiteral의 규칙으로 -0. 그래서 `Number(String(-0))`은 +0. 예제 7. ([동등 비교](/concepts/equality-operators)의 Object.is 링크.)
  7. 정리표 2개(작업 3).
  8. `이 페이지가 다루지 않는 것` — parseInt 한 문장(사용자 결정 문구: "문자열의 앞부분만 읽는 `parseInt`·`parseFloat`는 규칙이 다르며 [전역 객체](/concepts/global-object)에서 다룹니다."), toString(16), toFixed 등 링크.
- 완료 조건: h3 순서·제목, '부록 B' 0회, 도입 첫 문단에 `_`·`*` 없음, `npm test`의 content-integrity 통과.

### 3. 예제·퀴즈·정리표·결과와 이유·흔한 오해
- `## 예제`: `### 예제 N: …` 7개, 각 ` ```js file=./examples/<file> ` + PredictQuiz(정답 = expectedOutput을 ' / '로 이은 값). 오답 모델(구현 때 모델 코드를 실행·계산해 값 확정, concept.test에서 재계산):
  - Q1: A1 부호를 떼고 읽은 뒤 붙임 `16 3 15 / -16 16 -16`, A2 `+`만 허용 `16 3 15 / NaN 16 -16`, A3 접두사를 모름 `NaN NaN NaN / NaN NaN NaN`.
  - Q2: A1 공백·줄바꿈 불가 `NaN 0.5 5 / 1000 NaN NaN NaN`, A2 앞부분만 읽음(parseFloat로 실행) `-12.5 0.5 5 / 1000 1 1 NaN`, A3 소수점 양쪽 숫자 필요 `-12.5 NaN NaN / 1000 NaN NaN NaN`.
  - Q3: A1 문자열도 리터럴 문법 `1000 1000 / NaN NaN NaN`, A2 대소문자 무시 `1000 NaN / Infinity -Infinity Infinity`, A3 구분자 무시 `1000 1000 / Infinity -Infinity NaN`.
  - Q4: A1 문자열도 리터럴 문법 `8 8 8 8`, A2 앞자리 0은 리터럴에서도 버림 `10 10 8 8`, A3 SyntaxError.
  - Q5: A1 작은 수는 지수 표기 안 함(두 번째 줄 `"0.00000123" "0.0000001" "0.000000123"`), A2 10^20 이상이면 지수(첫 줄 첫 칸 `"1e+20"`), A3 10^-5 미만이면 지수(두 번째 줄 첫 칸 `"1.23e-6"`).
  - Q6(둘째 줄이 `"…" 808 true` 형태로 바뀜, 구현 때 모델 코드로 재계산): A1 정확한 저장값(`"0.1000000000000000055511151231257827021181583404541015625" true / "9223372036854775808" 808 true`), A2 유효 숫자 17자리(`"0.10000000000000001" true / "9223372036854775800" 808 true`), A3 0을 채우지 않고 지수 표기(`"0.1" true / "9.223372036854776e+18" 808 true`). 세 오답 모두 둘째 줄의 `808 true`는 실제 값이고 문자열만 모델대로 바뀐다는 것을 설명에 쓴다.
  - Q7: A1 부호 유지 `"-0" "-0" "-0" / true true`, A2 문자열 '-0'도 +0 `"0" "0" "0" / false false`, A3 되돌리면 같은 값 `"0" "0" "0" / true true`.
- 정리표 1 `문자열을 숫자로 읽는 규칙`(머리 `형태 | 식 | 결과`, 11행, 사실 절의 식·결과 그대로, region 래퍼 aria-label `문자열을 숫자로 읽는 규칙 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)`).
- 정리표 2 `숫자를 문자열로 쓰는 규칙`(머리 `경우 | 식 | 결과`, 8행, 결과는 JSON.stringify 표기, aria-label 같은 형식). '경우' 칸의 경계는 "출력할 숫자열이 10^21 이상"처럼 숫자열 기준으로 쓴다.
- 결과 표는 region 래퍼(aria-label `예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)`)로 감싼다.
- `## 결과와 이유`: 결과 표(`예제 | 결과` 7행) + `### 예제 N` 7개(어느 줄이 어느 틀린 모델을 배제하는지 줄 단위로) + `### 흔한 오해` 4개(Callout misconception, 제목에 백틱 없음):
  1. "Number()는 소스 코드에 숫자를 쓴 것처럼 읽는다"(예제 3·4)
  2. "부호는 어떤 숫자 문자열에나 붙일 수 있다"(예제 1)
  3. "출력된 숫자가 저장된 정확한 값이다"(예제 6, bigint 흔한 오해 링크)
  4. "숫자를 문자열로 바꿨다가 되돌리면 항상 같은 값이다"(예제 7, -0) — -0이 예외라는 방향으로만 쓴다. 다른 값의 왕복은 Note 1(비규범)과 예제 값의 실행으로만 말하고 "모든 값"을 단정하지 않는다.
- 완료 조건: result-tables·content-integrity 통과, 정리표 행 수 11·8, 퀴즈 7개 정답이 expectedOutput과 일치.

### 4. concept.test
- 대상: `concept.test.ts`(operator-precedence 구조 따름).
- 퀴즈 오답 재계산은 모델 함수로 한다: Q1·Q3·Q4·Q7은 모델대로 바꾼 예제 원문(예: `Number('-0x10')` → `-Number('0x10')`)을 runExample로 실행하거나 모델 함수(문자열 → 숫자)를 정의해 예제의 입력 목록에 적용, Q2 A2는 `Number`를 parseFloat로 치환해 실행, Q5는 경계값을 매개변수로 받는 모델 표기 함수, Q6은 `toFixed(55)`·`toPrecision(17)`·`toExponential()` 기반.
- 검사: 예제 7개 id·file·runtime, `### 예제 N`의 file= 순서, 예제 파일 비ASCII·eval·Function 없음, 예제 1~3·5~7은 strict 접두 출력이 같음, 예제 4는 strict 접두 `new Script`가 SyntaxError이고 sloppy 출력이 expectedOutput, console.log의 최상위 인수 중 `-0` 자체인 것 없음(Object.is 안은 허용), 숫자→문자열 값(예제 5·6과 정리표 2의 숫자)의 자릿수 후보 유일성(scratchpad cand.mjs와 같은 계산, 개수가 아니라 유일 여부만 단언), `(1e-6).toPrecision(30)`이 1e-6 미만인데 `String(0.000001)`이 `'0.000001'`인 탐침, 퀴즈 explanation에 큰따옴표·백슬래시 없음, 퀴즈 정답·오답 모델 재계산(Q2 A2는 parseFloat 치환 실행, Q6 A1은 `(0.1).toFixed(55)`·BigInt 없이 `(2 ** 63).toFixed(0)`, A2는 `toPrecision(17)` 기반), 정리표 1·2 식 평가 대조(`tableBody`), 결과 표 7행, summary 160자 이하·'객체' 없음, goals 백틱 없음, 본문 '부록 B' 0회, 도입 첫 문단 `_`·`*` 없음, 연결 4곳의 문장이 새 slug/개념 이름을 가리킴.
- 완료 조건: `npx vitest run app/concepts/number-string-conversion` 통과.

### 5. 순위·등록
- 대상: 2절 "순위"의 파일 전부. 새 navigation 블록(학습 순서 10 / 94, 이전 number-type, 다음 typeof-operator), a11y 케이스 이름 `숫자와 문자열의 변환 규칙`, responsive `${NUMBER_STRING_CONVERSION_PATH}: 가로 스크롤이 없다` 케이스, build-output describe(region 3개(정리표 2 + 결과 표), `<details>` 7개 이상, 정답 문자열 — build-output.test.ts:1873-1880 선례), content-guide 목록.
- 완료 조건: `grep -rn "/ 93\b\|toHaveCount(93)\|toBe(93)\|93번째" app tests docs` 0건, hoisting position 19, `npm test`·`npm run test:build` 통과.

### 6. 연결
- type-coercion meta.ts:93 끝 문장 → "문자열을 숫자로 바꾸는 세부 규칙(0x10, Infinity, 지수 표기 등)과 숫자를 문자열로 바꾸는 세부 규칙(지수 표기, -0)은 숫자와 문자열의 변환 규칙 개념에서 다룹니다." + related.
- number-type meta.ts:68 "…그 표기 규칙은 다루지 않습니다." → "…그 표기 규칙은 숫자와 문자열의 변환 규칙 개념에서 다룹니다.", :72 "문자열을 숫자로 바꾸는 규칙은 암묵적 타입 변환 페이지에서 다룹니다" → "문자열을 숫자로 바꾸는 기본 규칙은 암묵적 타입 변환 페이지에서, 세부 문법은 숫자와 문자열의 변환 규칙 개념에서 다룹니다" + related.
- bigint meta.ts:135 첫 문장 뒤에 "그 표기 규칙은 숫자와 문자열의 변환 규칙 개념에서 다룹니다." + related.
- global-object content.mdx:92 "ToString이 `0.0000005`를 문자열 `'5e-7'`로 만들고" → "ToString이 `0.0000005`를 문자열 `'5e-7'`로 만들고([숫자와 문자열의 변환 규칙](/concepts/number-string-conversion)에서 본 지수 표기 경계)" 형태 + related.
- 완료 조건: 네 페이지 concept.test·content-integrity 통과, reviewedAt 불변(`git diff`로 확인).

### 7. 전체 검증
- AGENTS.md 검증 순서 전체(e2e는 범위 축소 명령), 브라우저 시나리오(6절).

## 9. 추가 개선 후보
- number-type meta.ts:68 "이 페이지 예제의 출력은 Number::toString이 만드는 문자열(… 가장 짧은 십진 표기)과 같으며" — `0.1 + 0.2`의 마지막 자리는 명세가 하나로 정하지 않는다(후보 5개). 서술 자체는 틀리지 않지만 정밀하게 쓰려면 별도 작업.

## 변경 이력
- 2026-12-03 (리뷰 지적 + 사용자 요청 외부 검토): 본문·meta 문구 수정.
  - Low 3건: 빈 문자열, `Infinity` 식별자, 예제 6 해설 문장.
  - 외부 검토 7건:
    - 2^63이 정확히 저장되는 이유를 자릿수가 아니라 2의 거듭제곱으로 고침.
    - 예제 3 제목을 "리터럴 문법과 문자열 문법이 갈리는 곳"으로.
    - 도입부 인과.
    - "세 가지" 범위와 접미사 `n`을 다루지 않는 것에 추가.
    - n 정의를 0.s × 10^n으로.
    - Note 1이 규범 단계에서 따라 나온다는 설명.
    - 용어 통일: "자릿수가 가장 적은 숫자열", "숫자열이 나타내는 값".
  - concept.test의 h3 목록을 갱신하고, n 값과 왕복·17자리 탐침을 추가함. 영향 단계 2·3·4. 접근 방식과 범위는 그대로라 재승인 대상이 아님.

## 구현 진행

- baseline (2026-12-03, `16b22fe`): lint·format:check·typecheck 통과, `npm test` 207파일 7773개 통과
- [x] 1·2·3. 예제 7개·meta·본문·퀴즈·정리표·결과와 이유 — 예제 7개 scratchpad와 cmp 일치, examples·content-integrity·result-tables 2209개 통과(서브에이전트 실행 후 메인 확인 예정). 메인 검토로 5곳 문구 수정: 예제 6의 "두 값이 같다"의 근거(`=== 0.1` 출력, 저장 값 표는 0.1이 정확하지 않다는 근거), "다루지 않는 것"의 `08`·`09`를 "리터럴"로 한정, 퀴즈 6 해설의 808·true 역할, 결과와 이유 예제 6의 배제 전제, 흔한 오해 3에 저장 값 표 링크. h3 8의 고정 문장에 parseFloat 이름이 남는 것은 계획 고정 문구라 유지(오답 모델 문장에는 없음).
- [x] 5·6. 순위·등록·연결 — `grep "/ 93\b|toHaveCount(93)|toBe(93)|93번째"` 0건, '객체' 순위 배열 24개 중 10 이상 23개 +1 확인, 새 navigation 블록(10 / 94, number-type → typeof-operator). 메인 수정: ConceptPager.test.tsx 마지막 개념이 `93 / 94`로 잘못 바뀐 것을 `94 / 94`로. 연결 4곳 문장과 related, reviewedAt 불변 확인.
- [x] 4. concept.test — 79개. 탐침 6은 계획의 `Number((1e-6).toPrecision(30)) < 1e-6`이 틀림(30자리 문자열은 다시 1e-6으로 반올림되어 false) → toPrecision 출력이 `9.999…e-7` 꼴이고 `Number(precise) === 1e-6`, `String(0.000001) === '0.000001'`임을 단언하도록 조정(같은 사실의 올바른 증거). 메인 재실행: lint 0·format:check 통과·typecheck 0·`npm test` 208파일 7879개 통과(baseline +106).
- [x] 7. 전체 검증·브라우저 — `npm run test:build` 734개 통과, `navigation.spec.ts` 16개·`-g "number-string-conversion|숫자와 문자열의 변환 규칙|홈 학습 순서 보기"` 8개 통과. dev 서버(preview_start, 재시작): 학습 순서 10 / 94, 이전 number-type·다음 typeof-operator, 표 3개(11·8·7행, 모두 region), 라디오 28개(퀴즈 7), 퀴즈 1 오답 선택 → "선택한 답(오답)"·"정답" 표시와 해설, 375px scrollWidth 375, 콘솔 오류 0, number-type의 다음 개념 링크·simplifications 2곳 문장, global-object 본문 링크 확인.
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 없음 · Low 3 (보고). 명세 대조(StringToNumber·StrDecimalLiteral 부호·NonDecimalIntegerLiteral[~Sep]·Number::toString n 범위 −5..21과 값 기준 10^-6·10^21 동치·-0·Note 1), 다른 페이지 인용 근거(type-coercion 예제 2 `+''`·`+' 12 '`, equality-operators 예제 5 nan-and-zero, number-type 저장 값 표 0.1, bigint 흔한 오해 3, strict-mode `010`, primitive-methods `toString(16)`, number-pitfalls toFixed·toPrecision·toExponential, global-object Infinity 절) 확인.
  - Low: `content.mdx:9` 빈 문자열을 "공백만으로 이루어진 StringNumericLiteral"이라 씀(빈 문자열에는 공백이 없음, 문법은 StrWhiteSpace_opt)
  - Low: `content.mdx:25` 소스 코드의 `Infinity`를 "전역 객체의 프로퍼티 이름"이라 씀(정확히는 전역 객체의 프로퍼티로 해석되는 식별자, 가려질 수 있음)
  - Low: `content.mdx:419` "…것과 `808`로 그 전제 없이 배제합니다" 문장 호응이 어색함
- [x] 리뷰 지적·외부 검토 반영(2026-12-03, 메인이 직접 수정 — 문구와 탐침 2개라 위임하지 않음): Low 3건과 외부 검토 7건 모두 반영(변경 이력).
  - 근거 실행:
    - `9223372036854775807 === 9223372036854775808`이 true.
    - `Number('10n')`이 NaN.
    - 무작위 50만 개에서 최단 숫자열 최대 17자리, 왕복 실패 0.
    - 명세 RoundMVResult "20 or fewer significant digits → 𝔽(n)" 원문.
  - 추가로 '숫자열'과 '숫자열이 나타내는 값'을 섞어 쓴 33·37·421행도 맞춤.
  - concept.test: h3 목록 3개 갱신, 탐침 2개(n 값, 고정 시드 표본 2만 개의 17자리 이하·왕복) 추가.
  - 메인 재실행: lint 0, format:check 통과(Prettier 줄바꿈 1곳), typecheck 0, `npm test` 208파일 7881개 통과(마지막 문구 수정 뒤 관련 3파일 1578개 재통과), `test:build` 734개, navigation 16개·축소 e2e 8개 통과, dev 서버 200.
- 재리뷰: 수정 범위(본문 문단 11곳, meta 5곳, 테스트)를 다시 읽음. Critical/High 없음. 남은 Low 없음.
  - 판단 1건(보고만): 25행 "같은 이름으로 선언한 변수가 없으면"은 스코프(뒷장)를 살짝 전제함. 가림 조건을 적지 않으면 부정확해져서 남김.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 7개·퀴즈 7개·정리표 11행/8행·결과 표 7행·흔한 오해 4개, 연결 4곳, 순위 +1과 등록).
- 달라진 점 1: concept.test 탐침 6. 계획의 `Number((1e-6).toPrecision(30)) < 1e-6`은 30자리 문자열이 다시 1e-6으로 반올림되어 성립하지 않는다. 그래서 toPrecision 출력의 `9.999…e-7` 꼴을 단언하도록 바꿨다(같은 사실의 올바른 증거).
- 달라진 점 2: 사용자 최종 검토 단계에서 리뷰 Low 3건과 외부 검토 7건을 반영했다(변경 이력). 2^63이 정확한 이유, 예제 3 제목, 도입부 인과, "세 가지"의 범위와 접미사 `n`, n의 정의, Note 1의 규범적 근거, 용어 통일이다. 탐침 2개(n 값, 고정 시드 표본의 17자리 이하·왕복)를 추가했다.
- reviewedAt은 사용자 결정으로 2026-12-03에 기록했다. 연결한 4개 페이지의 reviewedAt은 그대로 두었다.
- 로드맵 8의 1번 행에서 지수 표기 경계(10^-7 → 10^-6)와 `2 ** 53 + 1` 제외를 바로잡고 상태를 완료로 바꿨다.

### 코드 리뷰
- Critical/High 없음. 리뷰 Low 3건은 사용자 요청으로 고쳤다. 재리뷰에서 남은 지적은 없다.
- 판단 1건을 보고했다: 25행 "같은 이름으로 선언한 변수가 없으면"은 스코프를 살짝 전제하지만, 정확성을 위해 남겼다.

### 후속 작업
- [ ] number-type meta.ts:68의 "가장 짧은 십진 표기" 서술 정밀화. `0.1 + 0.2`의 마지막 자리는 명세가 정하지 않는다(9절 추가 개선 후보).
- [ ] 로드맵 8의 2번 계획(사용자 확인 후).

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [무검토 승인] 지수 표기 경계를 저장된 값이 아니라 출력할 숫자열이 나타내는 값으로 설명했다.
  - 이유: 명세 기준은 Number::toString이 고른 s·n의 n(−5~21)이다.
  - `0.000001`은 저장 값이 10^-6보다 작은데도 `"0.000001"`이다. 저장 값 기준으로 설명하면 이 예와 어긋난다.
  - 택하지 않은 대안: 로드맵의 "10^-7 미만" 표현과 저장 값 기준 설명.
- [무검토 승인] 명세가 마지막 자리를 하나로 정하지 않는 값은 예제와 표에서 뺐다.
  - 빠진 값: `0.1 + 0.2`, `2 ** 53 + 1`, `2 ** 64`.
  - 대신 후보가 하나뿐인지 s0±9 후보 계산으로 검사한다(concept.test `candidates()`).
  - 이유: 그런 값의 출력은 Note 2가 권고할 뿐이라 엔진 출력을 명세 결과처럼 쓰면 안 된다.
- [무검토 승인] 예제 6 둘째 줄은 `2 ** 63` 식 대신 리터럴 `9223372036854775808`과 `% 1000`을 쓴다.
  - 이유: 거듭제곱 결과는 구현 근사가 허용된다. 리터럴은 20자리 이하라 정확히 읽힌다.
  - `808`은 출력 문자열이 저장 값이 아님을 0.1 저장 값 표라는 전제 없이 보여 준다.
- [Claude 판단] 외부 검토 반영은 서브에이전트에 맡기지 않고 메인이 직접 고쳤다.
  - 범위: 문구와 탐침 2개.
  - 각 지적은 반영 전에 실행(`9223372036854775807 === 9223372036854775808`, `Number('10n')`, 50만 개 표본)과 명세 원문(RoundMVResult)으로 확인했다.
- [Claude 판단] Note 1(되돌리면 같은 값)을 "규범 규칙에서 따라 나온다"로 쓰고, 근거를 확인용 표본 2만 개(고정 시드)로 테스트에 남겼다.
  - 증명이 아니라 표본 검사라는 점은 simplifications에 "예제 값과 확인용 표본에서 실행으로 확인"이라고 밝혔다.
- parseInt는 본문에서 한 문장과 전역 객체 링크로만 다룬다(사용자 결정).
- 리터럴 대비는 구분자 `1_000`, `Infinity`, 레거시 8진 `010` 세 가지를 모두 넣었다(사용자 결정).
- 연결은 4곳 모두다(사용자 결정).

#### 배경지식
- 문자열 → 숫자:
  - StringToNumber는 문자열 전체를 StringNumericLiteral로 ParseText하고, 실패하면 NaN을 돌려준다.
  - 부호는 StrDecimalLiteral에만 있다. NonDecimalIntegerLiteral[~Sep]에는 부호도 구분자도 없다.
  - Infinity는 StrUnsignedDecimalLiteral의 한 갈래다.
- 소스 코드 쪽:
  - NumericLiteral에는 부호가 없다. `-0x10`은 단항 `-` 식이다.
  - LegacyOctalIntegerLiteral은 명세 본문 12.9.3의 형태이고, strict mode에서는 early error다.
- 숫자 → 문자열(Number::toString):
  - 𝔽(s × 10^(n−k)) = x인 가장 작은 k를 고른다.
  - n이 −5~21이면 일반 표기다. 값으로는 10^-6 이상 10^21 미만이다(0.s × 10^n에서 0.s가 0.1 이상 1 미만이므로).
  - ±0은 "0"이 된다.
- RoundMVResult: 유효 숫자가 20자리 이하면 𝔽(n)이고, 넘으면 구현이 정한다. 최단 숫자열은 17자리 이하라 되돌리기는 항상 정확하다.

#### 확인 질문
1. `Number('-0x10')`이 NaN인 이유를 "문자열이 리터럴과 다른 문법으로 읽혀서"라고만 하면 왜 부족한가?
   <details><summary>답</summary>리터럴 문법으로 읽어도 NaN이다. NumericLiteral에는 부호가 없기 때문이다. 정확한 이유는 StringNumericLiteral에서 부호가 StrDecimalLiteral에만 붙고 0x 표기에는 붙지 않는다는 것이다. 소스 코드의 -0x10은 단항 - 식이다(본문 도입부·「부호는 10진 표기에만 붙는다」, 변경 이력의 외부 검토 3).</details>
2. `String(0.000001)`이 `"0.000001"`인데 저장된 값은 10^-6보다 작다. 경계를 저장 값으로 설명하면 무엇이 틀리는가?
   <details><summary>답</summary>저장 값 기준이면 지수 표기 "1e-6" 같은 결과를 예측하게 된다. 명세는 Number::toString이 고른 숫자열의 n(0.s × 10^n의 n, 여기서는 −5)으로 판정한다. 큰 쪽 경계 10^21은 정확히 표현되는 값이라 두 기준이 같다(본문 「지수 표기로 바뀌는 경계…」, concept.test 탐침).</details>
3. `9223372036854775808`이 정확히 저장되는 이유는 "20자리 이하라서"인가? 아니라면 20자리 조건은 무슨 역할인가?
   <details><summary>답</summary>아니다. 2의 63제곱이라 Number로 표현되기 때문이다. 같은 19자리인 9223372036854775807은 9223372036854775808과 같은 값이 된다. 20자리 조건은 RoundMVResult가 구현 선택 없이 𝔽(n)을 돌려준다는 것, 곧 반올림 방식이 구현에 따라 달라지지 않는다는 것만 보장한다(변경 이력 외부 검토 1, 예제 6 해설).</details>
4. 왜 `0.1 + 0.2`나 `2 ** 53 + 1`을 출력 예제로 쓰지 않았나? 쓰면 무엇이 문제인가?
   <details><summary>답</summary>가장 작은 k에서 조건을 만족하는 숫자열이 여럿이라 명세가 마지막 자리를 정하지 않는다(Note 2는 권고). 엔진 출력을 명세 결과처럼 쓰게 된다. concept.test `candidates()`가 예제 값마다 후보가 하나인지, 0.1 + 0.2는 둘 이상인지 검사한다(3절 버린 대안, meta simplifications 2).</details>
5. 예제 4에 `'use strict';`를 붙이면 출력이 어떻게 되고, 왜 한 줄도 출력되지 않는가?
   <details><summary>답</summary>`010`이 strict mode에서 early error(SyntaxError)라 파싱 단계에서 스크립트 전체가 거부된다. 그래서 어떤 console.log도 실행되지 않는다. 예제 4만 sloppy 전제이고 나머지 6개는 strict를 붙여도 출력이 같다(결과와 이유 예제 4, concept.test 'use strict' 접두 검사).</details>
