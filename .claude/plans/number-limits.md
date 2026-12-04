# 숫자의 한계값(number-limits) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-04
- 기준: `main` @ `6f0ca8c` (작업 트리에 로드맵 9 문서 `.claude/plans/concept-roadmap-extras-9.md`만 미커밋)

## 0. 요약
- 목적: "숫자의 한계값: Number.MIN_VALUE는 가장 작은 수인데 왜 0보다 클까" 페이지 `number-limits`를 추가한다(order 52, 학습 순서 10번째/99, ecmascript, category fundamentals). Number 값의 개수가 정해져 있고(정규 수·비정규 수, ±0, ±∞, NaN), 연산·리터럴·문자열의 정확한 결과를 "the Number value for x" 규칙(가장 가까운 값, 가운데면 짝수 significand 쪽, ±2^1024는 짝수로 보고 ±∞로, +0을 고르면 x < 0일 때 -0)으로 반올림한다는 것을 MIN_VALUE·MAX_VALUE 경계의 실행 결과로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 5개, 퀴즈 5개, 결과 표 5행, 정리표 1개 13행, 흔한 오해 3개, 시뮬레이터 없음), 연결 2곳(number-pitfalls simplifications 한 문장, number-type 본문 57행), 10번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: "MIN_VALUE보다 작으면 0" 같은 반례 있는 일반화(실제 경계는 절반 이하), -0의 원인을 반올림 규칙과 단항 `-`·문자열 부호 경로로 섞는 것, 명세가 구현에 맡긴 연산(`**`는 implementation-approximated, 20자리 넘는 리터럴은 implementation-defined)을 정확한 값 주장에 쓰는 것, number-type 57행 링크가 `**`를 반올림 규칙으로 보증하는 것, 장 순서, 순위 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE HIGH 1·MEDIUM 3·LOW 5, Critic REVISE HIGH 3·MEDIUM 3·LOW 4 → MIN/2 → 0을 동률(짝수) 사례로, 예제 2를 `Number.MIN_VALUE / -2`로 바꿔 -0 규칙만 보이게, 정리표의 -0 행을 `* -0.5`로 바꾸고 `-1e-400` 행 삭제·리터럴 `1.7976931348623158e308` 행 추가와 행별 근거 경로 명시, 예제 5 모델 C를 "MAX를 넘는 리터럴은 Infinity"(D)로 교체, number-type 57행 문장을 `**`에 규칙을 붙이지 않게, 용어 approximated/defined 구분, MAX_VALUE 문장의 판 차이, concepts.test.ts:119 추가, 정리표를 인라인 JSX + tableBody로. 수정은 메인이 모두 Node 재실행으로 확인했고 2차 검토는 생략)
- 미확정: 없음(2026-12-04 사용자 결정: 명세의 값 형태 s × m × 2^e까지만(비트 배치 제외, number-type의 비트 배치 문장은 연결하지 않음), 정리표 포함, number-type 본문 57행 링크)

## 1. 요구사항
- 로드맵 9의 1번(`.claude/plans/concept-roadmap-extras-9.md:39`, `:48-52`)의 주장을 실행 결과로 보인다.
  - `Number.MIN_VALUE`는 가장 작은 양수(비정규 수 1 × 2^-1074)이고 0보다 크다. 가장 작은 정규 수 2^-1022(리터럴 `2.2250738585072014e-308`)를 2^52(`4503599627370496`)로 나누면 MIN_VALUE다(예제 1).
  - 반올림 규칙: 정확한 결과에 가장 가까운 Number 값을 고르고, 정확히 가운데면 짝수 significand 쪽(0은 짝수, MIN_VALUE는 m = 1이라 홀수). 그래서 `Number.MIN_VALUE / 2`(정확히 0과 MIN_VALUE의 가운데)는 0이고, 크기가 MIN_VALUE의 절반보다 크면(`MIN_VALUE * 0.75`) MIN_VALUE로 올라간다. "MIN_VALUE보다 작으면 0"이 아니라 "절반 이하면 0"(절반은 동률이라 짝수인 0)이다.
  - 0으로 반올림돼도 부호는 남는다: 명세의 "+0을 고르면 x < 0일 때 -0" 단서. `Number.MIN_VALUE / -2`는 정확한 몫이 음수라 -0이다(`===`로는 0과 같고 `Object.is`와 `1 / x`로 구별). 단항 `-`는 나누는 수 2에만 붙고(숫자 리터럴에는 부호가 없다) 0에 붙지 않으므로, "+0에 `-`를 붙여 -0"이라는 다른 설명이 배제된다(예제 2).
  - 비정규 범위의 값은 MIN_VALUE의 배수라 곱셈과 리터럴 모두 가장 가까운 배수로 반올림된다(`3e-324 === 4e-324`, `2e-324`는 0). 가운데인 경우는 짝수 배수(`MIN_VALUE * 2.5`는 2배인 `1e-323`)(예제 3). 줄마다 "가장 가까운 배수"의 증거와 "가운데면 짝수"의 증거를 나눠 쓴다.
  - MAX_VALUE 근처: `MAX_VALUE + 1`과 `MAX_VALUE + 9.9e291`은 MAX_VALUE로 돌아온다. 정확히 가운데인 `MAX_VALUE + 2^970`(리터럴 `9.9792015476736e291`)은 명세가 2^1024를 짝수로 보고 MAX_VALUE(m = 2^53 − 1)는 홀수라 2^1024 쪽 → Infinity. `MAX_VALUE * 2`는 Infinity, `-MAX_VALUE * 2`는 -Infinity(예제 4).
  - 리터럴과 문자열도 같은 규칙: `1.7976931348623158e308`은 가운데보다 작아 MAX_VALUE, `1.7976931348623159e308`·`1.8e308`은 Infinity, `Number('1e309')`는 Infinity(`'-1e309'`는 부호를 뗀 값을 반올림한 뒤 부호를 붙이는 문자열 문법 경로로 -Infinity), `1e-400`은 0(예제 5).
  - 정리표: 크기 구간별 결과 13행(식·결과·이유, 행별 근거 경로는 2절).
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt은 바꾸지 않는다. 연결은 number-pitfalls simplifications 한 문장, number-type 본문 57행 한 문장, 두 페이지의 related만 고친다.
- 제외 범위: 비트 배치(부호·지수·가수 비트, 사용자 결정), `Number.EPSILON`·`MAX_SAFE_INTEGER`(number-pitfalls로 링크), 숫자의 문자열 표기 규칙(number-string-conversion으로 링크), `**`의 결과(implementation-approximated), 20자리를 넘는 리터럴(RoundMVResult의 implementation-defined), `Math` 함수, 반올림 모드를 바꾸는 방법(ECMAScript에 없음), 비정규 수의 성능, 단항 `-`가 0에 붙이는 부호(Number::unaryMinus — 이 페이지의 -0 증거로 쓰지 않음).

## 2. 사실과 추정
### 사실
- 실행(Node v24.23.0, 실행기 `tests/helpers/run-example.ts`의 `runExample`, 예제 원문은 부록. `'use strict';\n`을 붙여도 5개 모두 출력이 같다):
  - 1 smallest-positive `['5e-324 true', 'true 0']`
  - 2 underflow-sign `['true true', 'true true -Infinity']`
  - 3 subnormal-rounding `['5e-324 1e-323 1e-323', 'true 0 5e-324']`
  - 4 max-rounding `['true true', 'Infinity Infinity -Infinity']`
  - 5 literal-boundary `['true Infinity Infinity', 'Infinity -Infinity true']`
- 오답 모델 실행(같은 실행기, scratchpad `nl/models.mts`. 문자열 치환은 전부 바꾸고 횟수 단언, 도우미는 원문 앞에 붙임, 멈추는 모델 없음):
  - 1 A "MIN_VALUE는 가장 음수인 수"(`Number.MIN_VALUE` → `(-Number.MAX_VALUE)` 4회) `['-1.7976931348623157e+308 false', 'false -8.988465674311579e+307']` / B "비정규 수가 없다(가장 작은 양수는 2^-1022)"(도우미 `__ftz`(크기가 2.2250738585072014e-308 미만이면 같은 부호의 0)로 나눗셈 두 곳을 감싼 뒤 `Number.MIN_VALUE` → `2.2250738585072014e-308`) `['2.2250738585072014e-308 true', 'false 0']` / C "MIN_VALUE는 안전한 정수의 하한"(→ `Number.MIN_SAFE_INTEGER` 4회) `['-9007199254740991 false', 'false -4503599627370495.5']`
  - 2 A "0 대신 MIN_VALUE로 올라간다"(`Number.MIN_VALUE / 2` → `Number.MIN_VALUE`, `Number.MIN_VALUE / -2` → `-Number.MIN_VALUE`) `['false false', 'false false -Infinity']` / B "0이 되면 부호를 잃는다"(`Number.MIN_VALUE / -2` → `Number.MIN_VALUE / 2`) `['true true', 'true false Infinity']` / C "표현할 수 없으면 NaN"(두 나눗셈 → `NaN`) `['false false', 'false false NaN']`
  - 3 A "가운데면 큰 쪽"(`Number.MIN_VALUE * 2.5` → `Number.MIN_VALUE * 3`) `['5e-324 1e-323 1.5e-323', 'true 0 5e-324']` / B "버림"(곱 세 개를 `0`·`Number.MIN_VALUE`·`Number.MIN_VALUE * 2`로, 둘째 줄 리터럴 셋을 `0`으로) `['0 5e-324 1e-323', 'true 0 0']` / C "리터럴은 쓴 값 그대로"(둘째 줄 리터럴 셋을 문자열로) `['5e-324 1e-323 1e-323', 'false 2e-324 3e-324']`
  - 4 A "MAX_VALUE를 넘으면 무조건 Infinity"(첫 줄 두 합을 `Infinity`로) `['false false', 'Infinity Infinity -Infinity']` / B "MAX_VALUE에서 멈춘다"(둘째 줄 셋을 `Number.MAX_VALUE`·`Number.MAX_VALUE`·`-Number.MAX_VALUE`로) `['true true', '1.7976931348623157e+308 1.7976931348623157e+308 -1.7976931348623157e+308']` / C "정확히 가운데면 표현할 수 있는 MAX_VALUE 쪽"(`Number.MAX_VALUE + 9.9792015476736e291,` → `Number.MAX_VALUE,`) `['true true', '1.7976931348623157e+308 Infinity -Infinity']`
  - 5 A "리터럴과 문자열은 MAX_VALUE로 잘린다"(`1.7976931348623159e308, 1.8e308` → `Number.MAX_VALUE, Number.MAX_VALUE`, `Number('1e309'), Number('-1e309')` → `Number.MAX_VALUE, -Number.MAX_VALUE`) `['true 1.7976931348623157e+308 1.7976931348623157e+308', '1.7976931348623157e+308 -1.7976931348623157e+308 true']` / B "범위를 넘는 문자열은 NaN"(→ `NaN, NaN`) `['true Infinity Infinity', 'NaN NaN true']` / D "MAX_VALUE를 넘는 리터럴은 Infinity"(`1.7976931348623158e308 === Number.MAX_VALUE` → `Infinity === Number.MAX_VALUE`) `['false Infinity Infinity', 'Infinity -Infinity true']`
  - SAME_AS_ANSWER(출력 줄별, ○ 같음 / × 다름): 1A ×× · 1B ×× · 1C ×× / 2A ×× · 2B ○× · 2C ×× / 3A ×○ · 3B ×× · 3C ○× / 4A ×○ · 4B ○× · 4C ○× / 5A ×× · 5B ○× · 5D ×○
  - 줄 안의 증거 범위(결과와 이유에 밝힐 것): 예제 1 둘째 줄의 `Number.MIN_VALUE / 2` → 0은 동률이라 짝수(0)를 고른 결과다(이 줄의 모델들은 다른 이유로 배제된다). 예제 3 첫 줄에서 "가운데면 짝수"와 "가운데면 큰 쪽"을 가르는 것은 `* 2.5`뿐이고 `* 1.5`는 두 규칙이 같은 결과다. 예제 3 둘째 줄의 `3e-324`·`4e-324`·`2e-324`는 가운데가 아니라 가장 가까운 배수의 증거다. 예제 5의 `1e-400 === 0`은 어느 모델도 가르지 않는다.
- 정리표 13행(Node 실행, -0은 `Object.is`로 판정해 `-0`으로 표기)과 행별 근거 경로:
  1. `Number.MIN_VALUE * 0.4` → `0`: 정확한 곱이 MIN_VALUE의 절반보다 작아 가장 가까운 값이 +0(0.4는 저장 값이라 "절반보다 작다"로만 판정)
  2. `Number.MIN_VALUE * 0.5` → `0`: 0과 MIN_VALUE의 정확히 가운데, 짝수인 +0
  3. `Number.MIN_VALUE * -0.5` → `-0`: 같은 동률에서 +0을 고르고 정확한 결과가 음수라 -0(반올림 규칙의 -0 단서)
  4. `Number.MIN_VALUE * 0.6` → `5e-324`: 절반보다 커서 MIN_VALUE
  5. `Number.MIN_VALUE * 1.5` → `1e-323`: 1배와 2배의 가운데, 짝수인 2배
  6. `Number.MIN_VALUE * 2.5` → `1e-323`: 2배와 3배의 가운데, 짝수인 2배
  7. `2.2250738585072014e-308 / 2` → `1.1125369292536007e-308`: 정확한 몫 2^-1023 = 2^51 × 2^-1074가 비정규 수로 정확히 표현됨(반올림 없음)
  8. `Number.MAX_VALUE + 9.9e291` → `1.7976931348623157e+308`: 가운데(MAX_VALUE + 2^970)보다 작아 MAX_VALUE
  9. `Number.MAX_VALUE + 9.9792015476736e291` → `Infinity`: 정확히 가운데, MAX_VALUE는 홀수이고 2^1024는 짝수로 보므로 2^1024 → +∞
  10. `-Number.MAX_VALUE - 1e292` → `-Infinity`: 뺄셈은 Number::subtract = add(x, -y), 정확한 결과가 -2^1024에 더 가까워 -∞
  11. `1.7976931348623158e308` → `1.7976931348623157e+308`: 리터럴도 같은 규칙, 가운데보다 작아 MAX_VALUE
  12. `1.8e308` → `Infinity`: 리터럴, 가운데보다 커서 +∞
  13. `1e-400` → `0`: 리터럴, MIN_VALUE의 절반보다 작아 +0
- 경계 리터럴: `2.2250738585072014e-308`에 2를 1022번 곱하면 정확히 1, `9.9792015476736e291`을 2로 970번 나누면 1, MAX_VALUE를 2로 971번 나누면 2^53 − 1(Node, Architect 탐침). 2의 거듭제곱 곱셈·나눗셈은 정규 범위에서 반올림 없이 정확하다. 정확한 분수 계산으로 가운데 값 MAX + 2^970 = 1.7976931348623158079…e308(`…58e308`은 그보다 작고 `…59e308`은 크다)을 확인했다(Critic).
- 명세(ES2026판, scratchpad `es2026.html`. 초안 ES2027도 아래 문장이 같고 MAX_VALUE 문장만 "largest positive finite Number"로 다르다 — 인용은 ES2026판으로 밝힌다):
  - The Number Type: 정규 수 "s × m × 2^e where s is 1 or -1, m is an integer in the interval from 2^52 (inclusive) to 2^53 (exclusive), and e is an integer in the inclusive interval from -1074 to 971", 비정규 수 "m is an integer in the interval from 0 (exclusive) to 2^52 (exclusive), and e is -1074". ±0, ±∞, NaN 하나. Note: ArrayBuffer에서 관찰되는 비트 패턴은 내부 표현과 같지 않을 수 있다.
  - "the Number value for x": -0을 뺀 유한한 값 집합에 2^1024와 -2^1024를 더해 가장 가까운 값을 고르고, 같으면 짝수 significand 쪽("for this purpose, the two extra values 2^1024 and -2^1024 are considered to have even significands"), 2^1024 → +∞, -2^1024 → -∞, "if +0 was chosen, replace it with -0 if and only if x < 0". "This procedure corresponds exactly to the behaviour of the IEEE 754-2019 roundTiesToEven mode."
  - odd significand: 0이 아니고 m이 홀수면 odd, 아니면 even(0은 even).
  - Number::add·Number::multiply·Number::divide는 특수값 단계 뒤 `Return 𝔽(ℝ(x) + ℝ(y))`·`𝔽(ℝ(x) × ℝ(y))`·`𝔽(ℝ(x) / ℝ(y))`. Number::subtract는 `Number::add(x, Number::unaryMinus(y))`.
  - Number.MIN_VALUE: "the smallest positive value of the Number type, which is approximately 5 × 10^-324. … the smallest possible value is a denormalized number. If an implementation does not support denormalized values, the value of Number.MIN_VALUE must be the smallest non-zero positive value that can actually be represented by the implementation." — 이 단서는 그 절에 남은 문장으로만 소개하고 그런 구현의 적합 여부는 단정하지 않는다(The Number Type 절은 비정규 수를 값으로 열거한다). Number.MAX_VALUE(ES2026): "the largest positive finite value of the Number type, which is approximately 1.7976931348623157 × 10^308".
  - RoundMVResult: 유효 숫자 20자리 이하면 𝔽(n), 넘으면 implementation-defined. NumericLiteral과 StringToNumber가 이를 거친다. 예제·정리표의 리터럴은 모두 17자리 이하.
  - StrDecimalLiteral `- StrUnsignedDecimalLiteral`: "Let a be the StringNumericValue of StrUnsignedDecimalLiteral. If a is +0𝔽, return -0𝔽. Return -a." — `Number('-1e309')`는 이 경로.
  - Number::exponentiate: "Return an implementation-approximated Number value …" — 예제·정리표·본문 식에 `**`를 쓰지 않는다.
- 기존 페이지:
  - number-type(50) content.mdx:57 "- 결과가 표현할 수 있는 범위를 넘으면 `Infinity`가 됩니다. `2 ** 1024`가 그렇습니다." — 링크를 걸면서 `**`에 반올림 규칙을 붙이지 않는 문장으로 고친다(작업 6). meta simplifications:65(비트 배치)는 연결하지 않는다(사용자 결정). 2절 "십진 소수는 가장 가까운 값으로 저장된다"와 "큰 정수"의 짝수 규칙 설명은 이 페이지가 전제로 링크한다.
  - number-type은 `2 ** 53`·`2 ** 1024`를 정확한 값처럼 쓴다(content.mdx:48,50,57,136,241, meta.ts:66). 이 페이지가 "명세상 `**`는 implementation-approximated"라고 쓰면 선행 페이지와 긴장이 생긴다 → 이번 범위에서 고치지 않고 9절과 사용자 보고에 남긴다.
  - number-pitfalls(275) meta.ts:124 "Number.MAX_VALUE와 MIN_VALUE, toString(radix), Intl과 toLocaleString은 다루지 않습니다. … 비정규 수도 다루지 않습니다." → 개념 이름으로 연결(한 문장). 절 "안전한 정수"·"EPSILON"은 이 페이지가 링크한다.
  - number-string-conversion(55): 숫자의 가장 짧은 자릿수 표기와 StringNumericLiteral. 링크.
  - equality-operators(40): `Object.is`와 -0. 링크.
  - 연결 대상 두 페이지의 concept.test에 related·문장 고정 단언 없음(grep).
- 장 순서: order 52는 6장(데이터 타입) 위치다. 앞 순서 페이지(order ≤ 55) 예제에 `for`·`while` 0건(확인). 이 페이지 예제는 반복문·함수·화살표 함수·`**`를 쓰지 않는다. `Number.MIN_VALUE`·`MAX_VALUE`·`MIN_SAFE_INTEGER`는 책의 Number 장(28장) 프로퍼티지만 로드맵 결정(order 52)대로 "Number의 프로퍼티"로 한 문장 소개하고 simplifications에 밝힌다. `Object.is`(equality-operators 40), `Number(...)`(type-coercion 30)는 앞 순서. 연산자 우선순위(75)는 뒤 순서라 예제 2는 우선순위를 몰라도 읽히게 단항 `-`를 나누는 수 `-2`에만 쓴다.
- 순위: order 51~54 비어 있음. 52 → 10번째/99(number-type 9 다음, number-string-conversion 10→11). 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(98→99), `app/lib/concepts.test.ts:119`(hoisting position 19→20, 선례 `.claude/plans/number-string-conversion.md:58,198`), `app/components/concept/ConceptPager.test.tsx:18,28`(1/99, 99/99), `tests/e2e/navigation.spec.ts`(:110·:181 98→99, :118 '99번째', 모든 `/ 98` → `/ 99`, `학습 순서 N` 블록 중 N≥10 전부 +1, number-string-conversion 블록(:239~)의 이전 개념 href를 새 경로로, 그 앞에 새 블록(10 / 99, 이전 number-type, 다음 number-string-conversion), '객체' 순위 배열 중 10 이상 전부 +1(4는 그대로)), `tests/e2e/responsive.spec.ts:2174`(98→99, 새 가로 스크롤 케이스), `tests/e2e/helpers.ts`(NUMBER_LIMITS_PATH), `tests/e2e/a11y.spec.ts`(새 케이스 '개념 페이지: 숫자의 한계값'), `tests/build/build-output.test.ts`(선례대로 결과 표 region·퀴즈 5개), `docs/content-guide.md:225` 목록. tests/build·scripts·docs에 다른 98 고정값 없음(Architect grep).
- 표 방식 선례: number-string-conversion의 인라인 JSX 정리표 + concept.test의 `tableBody`(`tests/helpers/expression-tables.ts`) 평가, aria-label "…정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"(content.mdx:53,135). 결과 표 aria-label "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"(:341).

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈. 동작 원리 h3(반올림 규칙을 MIN_VALUE의 0 경계보다 먼저 둔다):
  1. Number 값의 개수는 정해져 있다(정규 수와 비정규 수의 s × m × 2^e 형태, ±0·±∞·NaN. 비트 배치는 다루지 않음 — 명세 Note)
  2. 가장 작은 양수는 비정규 수다(MIN_VALUE = 1 × 2^-1074, 가장 작은 정규 수 2^52 × 2^-1074 = 2^-1022, MIN_VALUE 정의 문장. 예제 1 첫 줄과 둘째 줄의 나눗셈)
  3. 정확한 결과는 가장 가까운 Number 값으로 반올림된다(the Number value for x, 가운데면 짝수 significand 쪽(0은 짝수), 덧셈·뺄셈·곱셈·나눗셈이 𝔽(정확한 결과)로 정의됨, number-type의 반올림 설명 링크. `MIN_VALUE / 2` → 0은 동률 사례)
  4. 0으로 반올림돼도 부호는 남는다(+0을 고르면 x < 0일 때 -0, `Number.MIN_VALUE / -2`, `===`는 같다고 보고 `Object.is`와 `1 / x`가 구별 → equality-operators 링크)
  5. 비정규 범위는 MIN_VALUE 간격이다(곱셈과 리터럴 모두 가장 가까운 배수, 가운데면 짝수 배수, "MIN_VALUE보다 작으면 0"이 아니라 "절반 이하면 0")
  6. MAX_VALUE와 Infinity의 경계(MAX_VALUE = (2^53 − 1) × 2^971, 2^1024를 짝수로 보는 단서, 가운데 MAX_VALUE + 2^970, 그보다 작으면 MAX_VALUE로 돌아옴)
  7. 리터럴과 문자열도 같은 규칙(RoundMVResult의 20자리 조건, `'-1e309'`의 부호 경로 → number-string-conversion 링크)
  8. 정리표(13행, 식·결과·이유)
  9. 이 페이지가 다루지 않는 것(비트 배치, EPSILON·MAX_SAFE_INTEGER → number-pitfalls 링크, `**`, 20자리 넘는 리터럴, 단항 `-`의 부호)
- 오답 모델은 concept.test에서 runExample로 실행한다(number-string-conversion 패턴).
- 퀴즈 선택지 = 정답 + 2절 모델 출력(5개 모두 4개). SAME_AS_ANSWER 행렬과 "줄 안의 증거 범위"를 결과와 이유에 그대로 밝힌다.
- 정리표는 인라인 JSX 표(`<code>{'…'}</code>`로 `*` 처리)로 쓰고 concept.test가 `tableBody`로 식 칸을 평가해 결과 칸과 대조한다(-0은 `Object.is` 표기 함수).
- 버린 대안: 2로 1074번 나누는 반복문(앞 순서 페이지 예제에 반복문이 없어 장 순서 위반), `2 ** -1074 === MIN_VALUE`(`**`는 implementation-approximated), 비정규 범위 정밀도를 정규 범위 표본 하나와 비교하는 예제(일반화), "넘치면 RangeError" 모델(멈추는 모델 처리가 실행기 밖), `-Number.MIN_VALUE / 2`(단항 `-`로도 설명돼 -0 단서를 증명하지 못함), 정리표 `-1e-400` 행(단항 `-` 경로), 데이터 파일 정리표(인라인이 파일 하나 적음), 비트 배치 시각화(사용자 결정), 시뮬레이터.

## 4. 변경 파일
- 추가: `app/concepts/number-limits/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 5개)
- 수정(연결): number-pitfalls meta.ts:124·related, number-type content.mdx:57·related
- 수정(순위·등록): 2절 순위 목록
- 변경하지 않음: 공통 코드(tests/helpers 포함), 연결 페이지의 예제·reviewedAt, number-type의 다른 `**` 서술과 simplifications

## 5. 위험 요소
- 반례 있는 일반화 → "MIN_VALUE보다 작으면 0"·"MAX_VALUE를 넘으면 Infinity" 같은 문장 금지, 경계는 "절반 이하"·"가운데(MAX_VALUE + 2^970) 이상"으로, 동률이면 짝수. 같은 페이지 예제·정리표와 대조 — 작업 2·3
- -0 원인 혼동 → 반올림 단서의 증거는 `Number.MIN_VALUE / -2`와 정리표 3행만, `'-1e309'`는 문자열 부호 경로로 따로 설명, 단항 `-`는 이 페이지의 -0 증거로 쓰지 않음 — 작업 1·2·3
- 구현에 맡긴 연산 → 예제·정리표·본문 식에 `**` 0건 단언, 리터럴 17자리 이하, simplifications에 approximated(`**`)와 defined(20자리 초과 리터럴) 구분 — 작업 1·4
- 경계 리터럴의 정체 → concept.test가 반복 곱셈·나눗셈으로 2^-1022·2^970임을 확인, 본문은 "그 값의 가장 짧은 십진 표기"로 소개(number-string-conversion 링크) — 작업 2·4
- -0 출력 → console.log 최상위 인수에 -0 없음 단언(선례), 표기는 `Object.is`·`1 / x` — 작업 1·4
- 링크 보증 → number-type 57행을 `**`에 반올림 규칙을 붙이지 않는 문장으로(작업 6). number-type의 다른 `**` 서술은 9절·보고
- 장 순서 → 예제에 `for`·`while`·`function`·`=>`·`**` 0건 단언 — 작업 4
- -0 증거의 단항 `-` → 예제 2에 `-Number.MIN_VALUE`·`-(` 0건(단항 `-`는 `-2`에만) 단언 — 작업 4
- 줄별 증거 범위 → SAME_AS_ANSWER + "줄 안의 증거 범위" — 작업 3·4
- '객체' 검색 → title·summary·tags에 '객체' 없음 단언 — 작업 1·4
- 순위 누락 → grep 완료 조건 + `학습 순서 N` 블록 직접 검토(N≥10이 대부분) + '객체' 배열 + concepts.test.ts:119 + ConceptPager 마지막 줄은 메인이 직접 확인(재발 이력) — 작업 5
- reviewedAt 단언 → concept.test에 reviewedAt 값 단언을 넣지 않는다(교훈) — 작업 4
- 명세 판 → MAX_VALUE 정의 인용은 ES2026판으로 밝힘, 절 번호 금지 — 작업 1·2
- MDX → 퀴즈 explanation의 따옴표, 표 칸의 `*`는 `<code>{'…'}</code>` — 작업 2·3

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "number-limits|숫자의 한계값|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/number-limits`): (1) '학습 순서 10 / 99', 이전 number-type·다음 number-string-conversion (2) 결과 표 region 5행, 정리표 region 13행 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) 홈 검색 'MIN_VALUE'에 새 페이지, number-type 본문 링크가 새 페이지로 이동.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개와 meta
- 대상: `examples/*.js`(부록 원문 그대로), `meta.ts`
- 변경: slug number-limits, title "숫자의 한계값: Number.MIN_VALUE는 가장 작은 수인데 왜 0보다 클까", category fundamentals, order 52, reviewedAt null, summary 160자 이내('객체' 없음), goals(백틱 없음)·tags(MIN_VALUE, MAX_VALUE, 비정규 수, denormalized, subnormal, 언더플로, 오버플로, Infinity, -0, 반올림), prerequisites(number-type, equality-operators), examples 5개(ecmascript, expectedOutput 2절), simplifications(책 Number 장 프로퍼티를 앞당겨 씀, 비트 배치 다루지 않음(명세 Note), `**`는 implementation-approximated·20자리 넘는 리터럴은 implementation-defined라 쓰지 않음, 경계 리터럴은 그 값의 가장 짧은 십진 표기, console이 -0을 찍는 형식은 호스트라 Object.is로 판정, 단항 `-`의 부호는 이 페이지에서 다루지 않음, 반올림 모드는 하나뿐, MIN_VALUE의 비정규 수 단서, 반복문 없이 보이려고 고른 식, console), references(ECMAScript The Number Type·Number::add·Number::subtract·Number::multiply·Number::divide·Number.MIN_VALUE·Number.MAX_VALUE·RoundMVResult, MDN MIN_VALUE·MAX_VALUE — 앵커 확인, 라벨에 절 번호 없음), related(number-type, number-string-conversion, number-pitfalls, equality-operators).
- 완료 조건: `npx vitest run tests/examples.test.ts -t number-limits` 5개 통과, 예제가 부록과 cmp 일치, content-integrity 통과.

### 2. 본문 content.mdx
- 변경: 3절 h3 1~9, 필수 h2 3개, 인용은 2절 원문 문장(짧게, ES2026판 명시), 링크는 number-type·equality-operators·number-string-conversion·number-pitfalls·type-coercion만.
- 완료 조건: content-integrity·result-tables 통과, 본문에 `**` 0건, "MIN_VALUE보다 작으면 0"·"넘으면 Infinity" 류 일반 문장 0건(직접 확인), "Number 값은 유한한 집합" 표현 0건, 명세 절 번호 0건.

### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 변경: 퀴즈 5개(선택지 = 정답 + 2절 모델 출력, 정답 위치 분산), 결과 표 5행, 정리표 13행(2절 행과 근거), 결과와 이유 예제별(SAME_AS_ANSWER와 "줄 안의 증거 범위"), 흔한 오해 3개(① "MIN_VALUE는 가장 작은(가장 음수인) 수" ② "MAX_VALUE를 조금이라도 넘으면 Infinity" ③ "0에 아주 가까운 음수가 0이 되면 부호가 사라진다").
- 완료 조건: result-tables 통과, 퀴즈 answer 인덱스의 선택지 = expectedOutput 연결 문자열.

### 4. concept.test.ts
- 변경: 모델 정의(2절), 치환 횟수 단언, runExample 실행, 선택지 대조, SAME_AS_ANSWER 행렬, strict 접두 5개 동일, console.log 최상위 인수 -0 없음, 예제 파일 `for`·`while`·`function`·`=>`·`**` 0건, 예제 2에 `-Number.MIN_VALUE`·`-(` 0건, 정리표 tableBody 평가(13행), 경계 리터럴 확인(반복 곱셈·나눗셈), title·summary·tags '객체' 없음, goals 백틱 없음, 연결 2곳 문구·related 검사. reviewedAt 단언은 넣지 않는다.
- 완료 조건: `npx vitest run app/concepts/number-limits` 통과, 모델 출력이 2절과 같음.

### 5. 순위·등록
- 대상: 2절 순위 목록
- 완료 조건: `grep -rn "/ 98\|98번째\|toHaveCount(98)\|toBe(98)" app tests docs` 0건, `concepts.test.ts:119` hoisting position 20, navigation 학습 순서 1~99 연속(블록 직접 검토), ConceptPager `99 / 99`(메인 확인), 새 블록과 이웃 href, '객체' 배열(4, 16, 26, …, 95).

### 6. 연결
- number-pitfalls meta.ts:124 → "toString(radix), Intl과 toLocaleString은 다루지 않습니다. BigInt의 비트 연산·asIntN·단항 연산자는 BigInt 개념에서 다룹니다. Number.MAX_VALUE와 MIN_VALUE, 비정규 수는 숫자의 한계값 개념에서 다룹니다." / related 'number-limits'
- number-type content.mdx:57 → "- 결과가 너무 크면 `Infinity`(음수 쪽은 `-Infinity`)가 되기도 합니다. `2 ** 1024`가 그렇습니다. 덧셈·곱셈의 정확한 결과가 가장 큰 유한한 값을 넘어도 그 값으로 돌아오는 경우와 그 경계는 [숫자의 한계값](/concepts/number-limits)에서 다룹니다." / related 'number-limits'
- 완료 조건: 두 페이지 테스트·content-integrity 통과, diff가 위 문장·related뿐.

### 7. 전체 검증과 브라우저 확인
- 6절 명령 전부 통과, 6절 브라우저 시나리오 6개.

## 9. 추가 개선 후보
- number-type이 `2 ** 53`·`2 ** 1024`를 정확한 값처럼 쓰는 서술(content.mdx:48,50,57,136,241, meta.ts:66)과 "`**`는 implementation-approximated"의 긴장: 그 페이지 simplifications에 단서를 둘지, 예제를 곱셈으로 바꿀지 사용자 결정.
- number-type content.mdx:136(퀴즈 해설)·:246(표 이유 칸)의 "표현 범위를 넘어 Infinity" 표현(링크는 걸리지 않음).

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)

#### smallest-positive.js
```js
console.log(Number.MIN_VALUE, Number.MIN_VALUE > 0);
console.log(2.2250738585072014e-308 / 4503599627370496 === Number.MIN_VALUE, Number.MIN_VALUE / 2);
```

#### underflow-sign.js
```js
var pos = Number.MIN_VALUE / 2;
var neg = Number.MIN_VALUE / -2;
console.log(pos === 0, neg === 0);
console.log(Object.is(pos, 0), Object.is(neg, -0), 1 / neg);
```

#### subnormal-rounding.js
```js
console.log(Number.MIN_VALUE * 0.75, Number.MIN_VALUE * 1.5, Number.MIN_VALUE * 2.5);
console.log(3e-324 === 4e-324, 2e-324, 3e-324);
```

#### max-rounding.js
```js
console.log(Number.MAX_VALUE + 1 === Number.MAX_VALUE, Number.MAX_VALUE + 9.9e291 === Number.MAX_VALUE);
console.log(Number.MAX_VALUE + 9.9792015476736e291, Number.MAX_VALUE * 2, -Number.MAX_VALUE * 2);
```

#### literal-boundary.js
```js
console.log(1.7976931348623158e308 === Number.MAX_VALUE, 1.7976931348623159e308, 1.8e308);
console.log(Number('1e309'), Number('-1e309'), 1e-400 === 0);
```


## 변경 이력

- 2026-12-04 (사용자 검토, Low 3건): ① 흔한 오해 3의 -0 단서를 곱셈·나눗셈으로 한정하고 덧셈·뺄셈은 정확한 합이 MIN_VALUE의 배수라 0으로 반올림되지 않는다고 밝힘(node: -MIN + MIN은 +0) ② 2^-1022를 "가장 작은 양의 정규 수"로 통일(본문 4곳, 테스트 주석 1곳) ③ significand 첫 등장에 "(위 꼴의 m)" — 명세가 m의 홀짝으로 정의 — 영향 단계 2·3

## 구현 진행

- baseline (2026-12-04, `6f0ca8c`): lint 0 / format:check 0 / typecheck 0 / test 212 files·8242 passed / test:build는 6f0ca8c 커밋 직전 같은 내용으로 통과(재실행 생략)
- [x] 1. 예제 5개와 meta — 예제 부록과 일치(서브에이전트 대조, examples 5개 통과), prettier 통과. 메인 수정: simplifications의 RoundMVResult 설명을 "21번째 자리부터 처리를 구현이 고름"으로 정확히
- [x] 2·3. 본문·퀴즈·표 — content-integrity·result-tables 통과. 메인 검토 수정 5건: 비정규 경계 근삿값 4.94/2.47, "MAX 바로 위에 Number 값 없음"→"더 큰 유한한 값 없음"(∞도 Number 값), "가운데보다 작으면 MAX"에 하한(MAX보다 크고) 추가, RoundMVResult 20자리 초과 설명 정확히, 예제 1 증거 범위 문장(B 모델만 0 공유)
- [x] 5. 순위·등록 — 학습 순서 원본 N≥10 +1과 일치(스크립트 대조), '객체' 배열 원본 +1과 일치, ConceptPager 99/99 메인 확인, `/ 98` 류 0건
- [x] 6. 연결 — number-pitfalls 문장·related, number-type 57행·related, diff 확인
- [x] 4. concept.test.ts — 47개 통과(모델 15개 출력·SAME_AS_ANSWER·퀴즈 선택지·정리표 13행 평가·경계 리터럴·연결), reviewedAt 단언 없음. -0 검사는 vm 실행으로 console.log 인수 값을 모으는 방식 + 글자 검사 병행
- [x] 7. 전체 검증 — lint 0 / format 0 / typecheck 0 / test 213 files·8312 passed / test:build 769 passed / e2e navigation 16 passed, `-g "number-limits|숫자의 한계값|홈 학습 순서 보기"` 8 passed. 브라우저(임시 포트 5181, launch.json 원복): 학습 순서 10 / 99·이웃 href, 정리표 13행·결과 표 5행, 퀴즈 오답 피드백, 375px scrollWidth 375, 콘솔 오류 0, 홈 검색 MIN_VALUE → number-limits, number-type 본문 링크 이동
  - test:build 첫 실행 실패 1건: `firstProseLine`이 `_`를 강조로 보고 지워 첫 문장의 `MIN_VALUE`와 HTML이 불일치 → 공통 helper는 고치지 않고 도입부 첫 문장을 식별자 없는 문장으로 나눔(content.mdx 1~3행). 재실행 통과
- 리뷰 1차(메인 직접 + Opus 명세 대조): High 1 · Medium 2 · Low 7 → High·Medium과 근거가 확인된 Low 5건 수정(본문 문장), 재검증 통과(lint·format·typecheck 0, number-limits·content-integrity·result-tables·examples 2383 passed, number-type·number-pitfalls 95 passed, test:build 769 passed, e2e 16+8 passed)
  - High(수정): "가장 짧은 표기 5e-324"·"2^-1022를 가장 짧게 쓴 표기" — Number::toString은 자릿수가 가장 적은 숫자열이 여럿일 때 마지막 자리를 정하지 않음(3e-324~7e-324 모두 MIN_VALUE, 2.2250738585072012~16e-308 모두 2^-1022, node 확인). "Node가 출력하는 숫자열"로 바꾸고 simplifications에 후보가 여럿인 출력 값 5개와 명세 Note 권고를 밝힘. 링크한 number-string-conversion도 후보가 하나인 값만 다룸(meta.ts:101)
  - Medium(수정): `MIN_VALUE / 2` → 0을 "작아서 0이 아님"의 증거로 붙임 → 그 설명을 배제하는 증거는 예제 3의 `* 0.75`라고 분리
  - Medium(수정): "명세는 반올림을 하나만 정의" — Math.round·toFixed 반례 → the Number value for x로 범위 한정
  - Low(수정): '-1e309' 비교 대상(-0 단서→-2^1024 분기), `1 / neg`의 이유(Number::divide의 -0 분기), 오해 3 범위(사칙연산), 명세 용어 normalized/denormalized, 하한·20자리·음수 조건 누락 3곳
  - Low(남김, 사용자 결정): `app/concepts/number-type/content.mdx:57` 등 `2 ** 1024`·`2 ** 53`을 정확한 값처럼 씀 — `**`는 implementation-approximated(계획 9절)
- 사용자 검토 반영(Low 3건, 변경 이력 참고) — 재검증: prettier·lint 0, number-limits·content-integrity·result-tables·examples 2383 passed, test:build 769 passed, e2e `-g "number-limits|숫자의 한계값"` 6 passed. 재리뷰: 본문에서 덧셈·뺄셈이 -0을 낸다고 읽히는 다른 문장 없음(simplifications는 "나눗셈과 곱셈"), "가장 작은 정규 수" 잔여 0건

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(예제 5개·퀴즈 5개·결과 표 5행·정리표 13행·흔한 오해 3개, 연결 2곳, 순위 +1, concept.test 47개). reviewedAt 2026-12-04를 같은 커밋에 기록(사용자 결정).
- 달라진 점: ① 도입부 첫 문장을 식별자 없는 문장으로 나눔 — 빌드 검사 `firstProseLine`이 `_`를 지워 `MIN_VALUE`가 HTML과 어긋남, 공통 helper는 그대로 ② 출력 표기를 "가장 짧은 표기"가 아니라 "Node가 출력하는 숫자열"로 씀(리뷰 High) ③ 사용자 검토 Low 3건(변경 이력).

### 코드 리뷰
- 메인 + Opus 명세 대조: High 1(출력 숫자열의 마지막 자리는 명세가 정하지 않음)·Medium 2(증거 범위, "반올림 하나" 범위)·Low 5 수정. 사용자 검토 Low 3 수정.
- 남김(사용자 결정 대기): number-type의 `2 ** 1024`·`2 ** 53` 서술과 `**` implementation-approximated의 긴장(9절).

### 후속 작업
- [ ] number-type이 `**` 결과를 정확한 값처럼 쓰는 서술(content.mdx:48,50,57,136,241, meta.ts:66)에 단서를 둘지, 곱셈으로 바꿀지 결정
- [ ] number-type content.mdx:136·:246의 "표현 범위를 넘어 Infinity" 표현 정리 여부

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 출력 `5e-324` 등을 "가장 짧은 표기"가 아니라 "Node가 출력하는 숫자열"로 쓰고 simplifications에 후보가 여럿인 값 5개를 밝힘 — Number::toString은 자릿수 k가 가장 작은 숫자열이 여럿이면 마지막 자리를 정하지 않음(`3e-324`~`7e-324` 모두 MIN_VALUE). 대안(명세 Note 2 권고를 규범처럼 쓰기)은 비규범을 규범으로 쓰게 돼 버림.
- [Claude 판단] `MIN_VALUE / 2` → 0을 "작아서"가 아니라 동률에서 짝수(0)를 고른 결과로 설명하고, "작으면 0" 모델을 배제하는 증거는 예제 3의 `* 0.75` → `5e-324`로 분리 — 예제 1의 0은 그 모델로도 나와 증거가 아님.
- [Claude 판단] 도입부 첫 문장을 나눠 빌드 검사를 통과시킴 — 공통 helper(`firstProseLine`의 `_` 제거)를 고치면 계획 밖 공통 코드 변경이 되므로 내용 쪽을 바꿈.
- [무검토 승인] -0 증거를 `-Number.MIN_VALUE / 2`가 아니라 `Number.MIN_VALUE / -2`로 — 앞의 식은 "+0에 단항 `-`" 경로로도 설명돼 반올림 규칙의 -0 단서를 증명하지 못함.
- [무검토 승인] `**`를 예제·표·본문 식에서 빼고 나눗셈·곱셈·리터럴만 씀 — Number::exponentiate는 implementation-approximated, add/multiply/divide는 𝔽(정확한 결과).
- 흔한 오해 3의 -0 단서를 곱셈·나눗셈으로 한정(사용자 검토) — 두 유한한 Number의 정확한 합은 2^-1074의 배수라 0이 아니면 0으로 반올림되지 않고, 0이면 x < 0이 아니라 +0.

#### 배경지식
- "the Number value for x": -0을 뺀 유한한 값에 ±2^1024를 더한 집합에서 가장 가까운 값, 동률이면 짝수 significand(m이 짝수, 0은 짝수, ±2^1024는 짝수로 봄), ±2^1024 → ±∞, +0을 고르면 x < 0일 때 -0.
- MIN_VALUE = 1 × 2^-1074(비정규 수, m = 1 홀수), MAX_VALUE = (2^53 − 1) × 2^971(m 홀수), MAX와 Infinity의 경계는 가운데 MAX + 2^970.
- RoundMVResult: 유효 숫자 20자리 이하 리터럴·문자열은 𝔽(n), 넘으면 구현이 21번째 자리부터 처리를 고름.
- `Number('-1e309')`는 StrDecimalLiteral의 "Return -a"(부호를 뗀 값 Infinity에 부호) 경로.

#### 확인 질문
1. `Number.MIN_VALUE / 2`가 0인 이유를 "MIN_VALUE보다 작아서"라고 하면 어떤 예제가 반례인가?
   <details><summary>답</summary>`Number.MIN_VALUE * 0.75`는 정확한 결과가 MIN_VALUE보다 작지만 `5e-324`(MIN_VALUE)로 올라간다(예제 3 첫 줄). 경계는 "절반 이하면 0"이고 절반은 동률이라 짝수인 0(계획 1절, content.mdx 동작 원리 3·5).</details>
2. -0 예제를 `-Number.MIN_VALUE / 2`가 아니라 `Number.MIN_VALUE / -2`로 쓴 이유는?
   <details><summary>답</summary>`-Number.MIN_VALUE / 2`는 "MIN_VALUE / 2가 +0이 되고 거기에 단항 -를 붙였다"는 다른 설명으로도 -0이 된다. `/ -2`에서는 단항 -가 0이 아닌 2에 붙어 0에 부호를 붙이는 경로가 없으므로 반올림 규칙의 -0 단서만 남는다(계획 3절 버린 대안, concept.test 예제 2 조건).</details>
3. `Number.MAX_VALUE + 9.9792015476736e291`이 MAX_VALUE가 아니라 Infinity인 이유는?
   <details><summary>답</summary>정확한 합이 MAX_VALUE와 2^1024의 정확히 가운데이고, MAX_VALUE는 m이 홀수, 2^1024는 명세가 짝수로 보므로 2^1024를 고르고 +∞로 바꾼다(정리표 9행, 예제 4).</details>
4. 덧셈·뺄셈 결과는 왜 -0 단서로 -0이 될 수 없나?
   <details><summary>답</summary>모든 유한한 Number는 2^-1074의 정수배라 정확한 합도 그 배수다. 0이 아니면 크기가 MIN_VALUE 이상이라 0으로 반올림되지 않고, 정확히 0이면 x < 0이 아니라 +0이다(변경 이력, 흔한 오해 3).</details>
5. 페이지가 `5e-324`를 "가장 짧은 표기"라고 쓰지 않는 이유는?
   <details><summary>답</summary>자릿수가 가장 적은 후보가 `3e-324`~`7e-324`로 여럿이고 명세 Number::toString은 그 마지막 자리를 정하지 않는다. Node는 값에 가장 가까운 5를 쓴다(구현 진행 리뷰 1차 High, meta simplifications).</details>
