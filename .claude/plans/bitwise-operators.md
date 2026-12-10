# 비트 연산자(bitwise-operators) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-10
- 기준: `main` @ `40f04c0` (작업 트리에 로드맵 11 문서 `.claude/plans/concept-roadmap-extras-11.md`만 미커밋)

## 0. 요약
- 목적: 로드맵 11의 1번 "비트 연산자: x | 0은 왜 소수점을 버리고 2 ** 32 | 0은 왜 0일까" 페이지 `bitwise-operators`를 추가한다(order 77, 15번째/109, ecmascript, fundamentals). 명세가 &·|·^·~와 시프트의 BigInt가 아닌 피연산자를 ToInt32로 바꾸고(>>>의 왼쪽과 세 시프트의 횟수는 ToUint32) 32비트 2의 보수 비트열로 계산한다는 것을 예제 6개와 비트열 표로 보인다.
- 범위: 새 개념 폴더(예제 6, 퀴즈 6, 결과 표 6행, 비트열 표 14행, 정리표 5행, 흔한 오해 3), 연결 3페이지(operator-precedence·bigint·type-coercion의 미룸 문장과 related, operator-precedence concept.test의 related 배열, bigint 본문 41행 시프트 문장), 15번째 이후 순위 +1(94개)과 등록. 공통 코드는 바꾸지 않는다.
- 위험: 명세의 비트열 정의를 "메모리에 32비트로 저장한다"는 엔진 서술로 쓰는 것, x | 0을 Math.floor·Math.trunc와 같다고 일반화하는 것, ToInt32 정의가 판마다 다른 단계로 쓰인 것(ES2026 직접 정의, 현재 초안 ToFixedSizeInteger), ~x를 -x로 보는 것, 우선순위를 비트 연산자 전체로 일반화하는 것(시프트는 ===보다 먼저, ~는 단항), >>의 내림 조건과 "나머지"를 % 결과로 읽는 것, 순위 94개 갱신 누락.
- 복잡도: 중간 · Consensus: 수행 1회. Architect·Critic 모두 REVISE: 우선순위 과잉 일반화(HIGH 둘 다), >> 내림 조건, operator-precedence concept.test related 배열(HIGH), 시프트 횟수 ToUint32, modulo와 %, Math.trunc와 다른 입력(NaN·무한대·-0), 연결 문장 범위, 섞인 모델 6B, 작업 1 완료 조건, hoisting 순위 20, to-primitive·global-object related, ^ 순서 근거, MDX 산문 `<`, 비트열 표 주석 칸, 블록 수 82, bigint 41행 문장을 반영했다. 지적은 모두 실행·명세로 직접 확인했고, 반영 후 재검토는 생략했다(구조는 그대로이고 문구·탐침·모델만 바뀜).
- 미확정: 1건(책 7장의 비트 연산자 범위 — 확인 불가, 페이지에서 책을 언급하지 않으므로 구현 방향에 영향 없음). 사용자 결정(2026-12-10): 우선순위 예제 1개 넣고 operator-precedence 연결, 32비트 비트열 표 넣기, bigint 본문 41행을 `<<`로 좁혀 고치기.

## 1. 요구사항
- 요구사항
  - 로드맵 11 1번 행의 남은 범위: `|`·`&`·`^`·`~`·`<<`·`>>`·`>>>`가 피연산자를 ToInt32(`>>>`는 ToUint32)로 바꾸는 것, `x | 0`·`~~x`가 0 쪽으로 버리는 것(`Math.floor`와 음수에서 다름), 2^32로 나눈 나머지라 `2 ** 32 | 0`이 0이고 `2 ** 31 | 0`이 음수인 것, 시프트 횟수를 32로 나눈 나머지만 쓰는 것, `NaN`·`Infinity`가 0이 되는 것.
  - 로드맵 "계획 때 확인할 것"
    - 명세의 ToInt32·ToUint32, NumberBitwiseOp, Number::leftShift·signedRightShift·unsignedRightShift로 설명하고 단계 번호는 쓰지 않는다.
    - 2의 보수 비트열 그림: 넣는다(사용자 결정). 명세가 정의한 비트열이라고 밝히고 엔진 구현으로 쓰지 않는다.
    - `x | 0`을 정수 변환 관용구로 권하지 않고 한계(2^31 이상, `Math.trunc`와 다름)만 밝힌다. BigInt 비트 연산은 `bigint` 링크.
    - 책 7장의 비트 연산자 범위: 이 작업 환경에서 책을 확인할 수 없다(7절 미확정). 페이지와 simplifications는 책 범위를 언급하지 않는다(operator-precedence·bigint 등 다른 연산자 페이지도 책을 언급하지 않는다). 문자열 피연산자 `'0x10' | 0`은 number-string-conversion 링크로 짧게 둔다.
  - 사용자 결정(2026-12-10): 우선순위 예제 1개를 넣고 operator-precedence의 미룸 문장을 연결한다. 32비트 비트열 표를 넣는다. bigint 본문 41행의 "Number의 시프트는 결과를 32비트 부호 있는 정수로 만들지만"은 `>>>`(부호 없는 결과)에 맞지 않으므로 `<<`로 좁혀 고친다(Critic 지적, 문서 간 어긋남을 사용자에게 보고해 결정 받음).
  - 예제 6은 검토 반영으로 셋째 줄(`1 << 2 === 4`, `1 ^ 3 & 2`, `1 | 1 ^ 1`)을 더해, 시프트는 ===보다 먼저 묶이고 &가 ^보다, ^가 |보다 먼저 묶이는 것까지 보인다(우선순위를 연산자별로 한정하기 위한 근거).
  - 프로젝트 규칙: 모든 출력 주장은 실행으로 검증, 오답 모델은 예제 코드를 고쳐 실제로 실행, 단순화는 meta.simplifications, 뒷장 개념은 링크·개념 이름, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결.
- 유지할 기존 동작: 다른 개념 페이지의 본문·예제(연결 문장 외), 공통 컴포넌트, 기존 학습 순서의 상대 순서.
- 제외 범위
  - BigInt 피연산자의 비트 연산(bigint 페이지), Number와 BigInt를 섞을 때의 TypeError
  - 피연산자가 객체일 때 ToPrimitive(to-primitive, order 305)
  - 복합 대입(`&=`·`|=`·`^=`·`<<=`·`>>=`·`>>>=`), 비트 연산의 쓰임새(플래그·마스크), 시프트가 곱셈보다 빠르다는 식의 성능 서술(명세가 정하지 않음)
  - Number 값의 메모리 비트 배치(number-type·number-limits가 이미 다루지 않는다고 밝힘), TypedArray
  - 전체 우선순위 표(operator-precedence가 MDN 참고로 둠)

## 2. 사실과 추정
### 사실 (코드·명세·실행으로 확인)
- 기존 서술(미룸 문장)
  - `app/concepts/bigint/meta.ts:136`: "Number 비트 연산의 세부(피연산자의 ToInt32·ToUint32, 시프트 횟수를 32로 나눈 나머지)는 다루지 않고 1 << 31과의 대비에 필요한 만큼만 씁니다."
  - `app/concepts/bigint/content.mdx:41`: 절 "비트 연산"이 BigInt 비트 연산과 "Number의 시프트는 결과를 32비트 부호 있는 정수로 만들지만"을 쓴다(미룸 문장은 아니지만 `>>>`에는 맞지 않는 일반화 → 사용자 결정으로 "Number의 `<<`는 결과를 32비트 부호 있는 정수로 만들지만([비트 연산자](/concepts/bitwise-operators))"로 좁힌다). 예제 `bitwise.js` 11번 줄이 `1 << 31`을 대비로 출력.
  - `app/concepts/operator-precedence/content.mdx:135`: "전체 우선순위 표, 비트·시프트 연산자, 조건 연산자, `in`과 `instanceof`, … 다루지 않습니다."
  - `app/concepts/operator-precedence/meta.ts:103`: "… 비트·시프트 연산자, 조건 연산자, in·instanceof는 다루지 않습니다."
  - `app/concepts/type-coercion/meta.ts:97`: "==(느슨한 동등 비교)의 변환과 비트 연산자 등 다른 연산자는 다루지 않습니다. <=, >=는 관계 비교 개념에서 다룹니다."
  - 세 페이지의 concept.test에 위 문장 의존 검사 없음(`grep -n "비트" app/concepts/{operator-precedence,bigint,type-coercion}/concept.test.ts` 0건). 단 `app/concepts/operator-precedence/concept.test.ts:799-811`이 related를 11개 배열로 `toEqual` 고정한다 → 'bitwise-operators'를 더하면 이 배열도 고친다(destructuring-assignment 96b1dca 선례). 같은 파일 789행의 simplifications 개수 검사는 문장을 제자리에서 바꾸므로 유지된다. bigint·type-coercion concept.test에는 related·simplifications·본문 41행 검사가 없다.
  - 연결하지 않는 서술: `timers/content.mdx:105` 지연 값의 Web IDL long 변환(호스트 규칙, 미룸 아님), `string-replace-split/meta.ts:96` split limit의 ToUint32(이 페이지는 split을 다루지 않음), `array-index-length`의 ToUint32(미룸 아님).
- 겹침
  - `type-coercion` 예제가 `'12px'`→NaN, `' 12 '`→12, null→0, undefined→NaN을 이미 보인다(content.mdx:59-60, 131). 새 예제 3은 그 ToNumber 결과에 ToInt32가 더해져 NaN·undefined도 0이 되는 것을 보이며 ToNumber 규칙은 링크로 둔다.
  - `math` 페이지가 Math.floor·Math.trunc의 방향(content.mdx:25, 232)을 다룬다 → 예제 1의 비교 대상으로만 쓰고 개념 이름으로 밝힌다(math order 278, 뒤 순서).
  - `number-string-conversion`(55)이 `'0x10'`→16 문법을 다룬다 → 링크.
- order·순위
  - order < 77인 개념 14개(variable-declaration 3 … operator-precedence 75) → 새 페이지 15번째/109. 밀리는 개념: 현재 15번째 switch-break-continue(80)부터 108번째 es-modules(480)까지 94개.
  - `tests/e2e/navigation.spec.ts`: `학습 순서 N / 108` 블록 82개(N≥15 76개, N≤14 6개) 가운데 N≥15인 것 +1, 모든 `/ 108` → `/ 109`. operator-precedence 블록(276-288행)의 다음 href `/concepts/switch-break-continue` → `/concepts/bitwise-operators`. switch-break-continue 블록은 없음. 카드 수 119행 `toHaveCount(108)`, 127행 `108번째`, 190행 article 108. '객체' 순위 배열 141-164행 24개 가운데 '4'를 뺀 23개 +1('16'→'17' … '104'→'105'). '객체' 검색 결과 수 24(새 페이지 title·summary·tags에 '객체'를 넣지 않으면 유지).
  - `app/lib/concepts.test.ts:104,111,112` 108, `:119` hoisting(order 110) `toBe(20)` → 21(앞쪽 삽입 선례 4290a55 number-limits가 19→20으로 바꾼 줄). `app/components/concept/ConceptPager.test.tsx:18,28` 108. `tests/e2e/responsive.spec.ts:2344` `toHaveCount(108)`.
  - category: operator-precedence·increment-decrement와 같은 `fundamentals`.
- 명세(tc39 현재 초안과 ES2026판 `https://tc39.es/ecma262/2026/`, 2026-12-10 받음)
  - 평가: `~`는 ToNumeric 뒤 Number면 Number::bitwiseNOT(`sec-bitwise-not-operator-runtime-semantics-evaluation`). `<<`·`>>`·`>>>`·`&`·`^`·`|`는 EvaluateStringOrNumericBinaryExpression → ApplyStringOrNumericBinaryOperator(두 피연산자 ToNumeric, 타입이 다르면 TypeError, Number면 아래 연산).
  - 문법: `BitwiseANDExpression : BitwiseANDExpression & EqualityExpression`, `BitwiseXORExpression : BitwiseXORExpression ^ BitwiseANDExpression`, `BitwiseORExpression : BitwiseORExpression | BitwiseXORExpression`, `ShiftExpression : ShiftExpression << AdditiveExpression`(`sec-binary-bitwise-operators`, `sec-bitwise-shift-operators`). 그래서 `&`의 오른쪽 피연산자에 `===`가 먼저 묶이고, `<<`의 오른쪽에 `+`가 먼저 묶이며, `&`가 `^`보다, `^`가 `|`보다 먼저 묶인다. 반대로 시프트는 RelationalExpression·EqualityExpression의 피연산자이므로 `===`보다 먼저 묶이고(`1 << 2 === 4`는 true), `~`는 단항 연산자라 이항 연산자보다 먼저 묶인다(`~1 === -2`는 true). 곧 "===보다 늦게 묶인다"는 `&`·`^`·`|`에만 맞다.
  - ToInt32(`sec-toint32`): 두 판 모두 결과가 같다. NaN·+0·-0·+∞·-∞는 0, 그 밖에는 정수 부분(truncate, 0 쪽)을 2^32로 나눈 나머지(0 이상 2^32 미만)로 만들고, 2^31 이상이면 2^32를 뺀다. ToUint32(`sec-touint32`)는 마지막 빼기가 없다. 판 차이: ES2026판은 ToNumber 뒤 단계를 직접 쓰고, 현재 초안은 ToIntegerOrInfinity 뒤 ToFixedSizeInteger(int, signed, 32)를 부른다(`sec-tofixedsizeinteger`는 현재 초안에만 있다). → 본문은 두 판에 공통인 결과로만 쓰고 ToFixedSizeInteger·ToIntegerOrInfinity를 이름으로 쓰지 않는다(판 이력 금지).
  - NumberBitwiseOp(`sec-numberbitwiseop`): 두 피연산자를 ToInt32 → 32비트 2의 보수 비트열 → 비트별 AND·XOR·OR → 그 비트열이 나타내는 정수. 변수 이름이 판마다 다르다(lNum / leftNumber) → 이 단계 문장은 인용하지 않는다.
  - Number::bitwiseNOT: ToInt32 뒤 bitwise complement. Number::leftShift·signedRightShift: 왼쪽 ToInt32, 횟수 ToUint32 뒤 32로 나눈 나머지(modulo). unsignedRightShift: 왼쪽 ToUint32, 횟수 같음. 세 시프트 모두 횟수는 `! ToUint32(y)`다.
  - 명세의 modulo는 결과가 0 이상(나누는 수와 같은 부호)이다. JS `%`(Number::remainder)는 나뉘는 수의 부호를 따른다: `-1 % 32`는 -1, `(-(2 ** 31) - 1) % 2 ** 32`는 -2147483649(실행). 그래서 `1 << -1`은 ToUint32(-1) = 4294967295, 4294967295 modulo 32 = 31번 시프트다.
  - leftShift의 명세 문장은 "Return the result of left shifting lNum by shiftCount bits. The mathematical value of the result is exactly representable as a 32-bit two's complement bit string."까지다. "부호 있는 32비트 정수로 읽는다"는 명세 문장이 아니라 이 문장과 실행 결과(`1 << 31` = -2147483648)에 맞춘 해석이다. unsignedRightShift의 마지막 문장은 "32-bit unsigned bit string"이므로 two's complement 문장을 `>>>`에 쓰지 않는다.
  - 두 판에 똑같이 있는 문장(인용 후보): "The most significant bit is propagated."(signedRightShift), "Vacated bits are filled with zero."(unsignedRightShift), "The mathematical value of the result is exactly representable as a 32-bit two's complement bit string."(leftShift 등)
  - 앵커 존재(두 판): sec-toint32, sec-touint32, sec-numberbitwiseop, sec-numeric-types-number-bitwiseNOT, sec-numeric-types-number-leftShift, sec-numeric-types-number-signedRightShift, sec-numeric-types-number-unsignedRightShift, sec-binary-bitwise-operators, sec-bitwise-shift-operators, sec-bitwise-not-operator, sec-applystringornumericbinaryoperator.
  - MDN: ko `Operators/Bitwise_AND`·`Bitwise_OR`·`Bitwise_NOT`·`Left_shift`·`Right_shift` 200, ko `Bitwise_XOR`·`Unsigned_right_shift` 404(en-US 200).
- 실행(Node v24.23.0 vm, 부록 원문, `'use strict';` 접두에도 같음)
  - truncate.js → `3 -3 / 3 -3 / -4 -3`
  - wrap.js → `2147483647 -2147483648 / 0 5 2147483647 / 1410065408 0`
  - convert.js → `0 0 0 / 0 0 1 / 12 0 16 7`
  - bits.js → `1 7 6 / -6 5 0 / 255 2`
  - shift.js → `1073741824 -2147483648 1 2 / -4 -3 15 / -1 4294967295 -2147483648`
  - precedence.js → `0 true / 6 1 / true 3 1`
- 오답 모델(예제 줄을 고쳐 실행, sloppy·strict 같음)
  - 1A "x | 0과 ~~x는 Math.floor다": truncate.js 1·2번 줄의 `3.7 | 0`·`-3.7 | 0`·`~~3.7`·`~~-3.7`(4곳) → `Math.floor(…)` → `3 -4 / 3 -4 / -4 -3`
  - 1B "~~x는 두 번 부정해 x 그대로다": `~~`(2곳) → `+` → `3 -3 / 3.7 -3.7 / -4 -3`
  - 2A "x | 0은 Math.trunc(x)다(범위 제한 없음)": wrap.js의 `… | 0`(7곳) → `Math.trunc(…)` → `2147483647 2147483648 / 4294967296 4294967301 -2147483649 / 10000000000 9007199254740992`
  - 2B "범위를 넘으면 가까운 끝 값으로 자른다": `… | 0`(7곳) → `sat(…)`(도우미: trunc 뒤 NaN이면 0, -2^31~2^31-1로 자름) → `2147483647 2147483647 / 2147483647 2147483647 -2147483648 / 2147483647 2147483647`
  - 3A "Infinity는 가장 큰(작은) 32비트 정수가 된다": convert.js `Infinity | 0`·`-Infinity | 0`(2곳) → `sat(…)` → `0 2147483647 -2147483648 / 0 0 1 / 12 0 16 7`
  - 3B "문자열은 parseInt처럼 앞의 숫자만 읽는다": 문자열 4곳 `'…' | 0` → `(parseInt('…') | 0)` → `0 0 0 / 0 0 1 / 12 12 16 7`
  - 4A "~x는 -x다": bits.js `~5`·`~-6`·`~-1`(3곳) → `-(5)`·`-(-6)`·`-(-1)` → `1 7 6 / -5 6 1 / 255 2`
  - 4B "음수의 &는 절댓값끼리 계산하고 음수 부호를 붙인다": `-1 & 255`·`-6 & 7`(2곳) → `and(-1, 255)`·`and(-6, 7)`(도우미: `(a < 0 || b < 0 ? -1 : 1) * (Math.abs(a) & Math.abs(b))`) → `1 7 6 / -6 5 0 / -1 -6`
  - 5A "1 << n은 2 ** n이다": shift.js `1 << n`(5곳) → `2 ** (n)` → `1073741824 2147483648 4294967296 8589934592 / -4 -3 15 / -1 4294967295 0.5`
  - 5B "시프트 횟수가 32 이상이면 모든 비트가 밀려나 0이다": `1 << n`(5곳) → `shl(1, n)`(도우미: `b >= 32 ? 0 : a << b`) → `1073741824 -2147483648 0 0 / -4 -3 15 / -1 4294967295 -2147483648`
  - 5C ">>는 0 쪽으로 버리는 나눗셈이다": `-8 >> 1`·`-5 >> 1`·`-1 >> 0`(3곳) → `Math.trunc(a / 2 ** n)` → `1073741824 -2147483648 1 2 / -4 -2 15 / -1 4294967295 -2147483648`
  - 6A "&는 ===보다 먼저 묶인다": precedence.js `n & 1 === 0` → `(n & 1) === 0`(1곳) → `true true / 6 1 / true 3 1`
  - 6B "<<는 +보다 먼저 묶인다": `1 + 2 << 1` → `1 + (2 << 1)`(1곳) → `0 true / 5 1 / true 3 1`
  - 6C "&, ^, |는 같은 순위라 왼쪽부터 묶인다": `1 | 4 & 2` → `(1 | 4) & 2`, `1 ^ 3 & 2` → `(1 ^ 3) & 2`, `1 | 1 ^ 1` → `(1 | 1) ^ 1`(3곳) → `0 true / 6 0 / true 2 0`
  - 6D "비트 연산자는 모두 ===보다 늦게 묶인다": `1 << 2 === 4` → `1 << (2 === 4)`(1곳) → `0 true / 6 1 / 1 3 1`
- 탐침(본문 근거, concept.test에 같은 코드)
  - 명세 ToInt32를 옮긴 함수 `toInt32`(NaN·±0·±∞→0, `Math.trunc`, `((i % 2^32) + 2^32) % 2^32`, 2^31 이상이면 2^32 빼기)와 23개 값(0, ±3.7, 2^31, 2^31−1, −2^31−1, 2^32+5, ±1e10, 2^53, 2^53+2, 1e300, NaN, ±Infinity, '12', '12px', ' 7 ', '0x10', null, undefined, true, −0.5)에서 `v | 0`, `~~v`가 `toInt32(v)`와 같고 `~v`가 `-toInt32(v) - 1`과 같다 → true
  - `>>` 조건: 값 14개(−70, −8, −5, −3.7, −1, 0, 3.7, 70, 2^31, 2^32, −2^31−1, 1e10, NaN, Infinity)와 횟수 8개(0, 1, 5, 31, 32, 33, −1, 64.5)에서 `v >> k`가 `Math.floor(toInt32(v) / 2 ** (toUint32(k) % 32))`와 같다 → true. 조건을 빼면 틀린다: `-3.7 >> 0`은 -3(Math.floor(-3.7)은 -4), `-8 >> 33`은 -4(Math.floor(-8 / 2 ** 33)은 -1), `2 ** 31 >> 1`은 -1073741824.
  - `>>>`가 쓰는 왼쪽 값: `-8 >>> 28`의 왼쪽은 ToUint32(-8) = 4294967288이고 그 비트열은 `-8`의 ToInt32 비트열과 같다(`4294967288 >>> 28`도 15).
  - Math.trunc와 다른 입력: 2^31 이상·−2^31 미만(예제 2), NaN·±Infinity(`NaN | 0`은 0, `Math.trunc(NaN)`은 NaN), -0(`Object.is(-0.5 | 0, 0)` true, `Object.is(Math.trunc(-0.5), -0)` true).
  - BigInt: `~~10n`은 오류 없이 10n, `10n | 0`은 TypeError(그래서 "x | 0과 ~~x는 같은 값"에 "x가 BigInt가 아니면"을 붙인다).
  - 우선순위 확인: `1 << 2 === 4` true, `1 << (2 === 4)` 1, `~1 === -2` true, `1 ^ 3 & 2` 3(`(1 ^ 3) & 2`는 2), `1 | 1 ^ 1` 1(`(1 | 1) ^ 1`은 0).
  - 비트열 표 14행: `(v >>> 0).toString(2)`를 32자리로 채워 8자리마다 띄운 값과 표의 비트열 칸이 같다(부록 "비트열 표 값").
  - MDX 산문에 맨 `<`(예: `값은 1 << 31입니다`)를 쓰면 컴파일 오류가 난다. 인라인 코드나 JSX 속성 문자열 안은 통과한다(Architect 실측).

### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(yield-star·destructuring-assignment와 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·비트열 표·정리표, JSX `rows.map`), examples/*.js 6개, concept.test.ts. 시뮬레이터 없음(로드맵 결정 "표 + 퀴즈").
- 표는 모두 tables.ts 데이터를 `rows.map`으로 그린다. 식 칸에 `<<`가 들어가는 정리표를 MDX 인라인 표로 쓰면 normalizeCell이 `<`를 태그로 지워 깨지므로(bigint·relational-comparison 교훈) 데이터 파일로 그리고 concept.test가 칸을 대조한다. 칸에 백틱을 쓰지 않는다.
- 설명의 축(동작 원리 h3)
  1. 비트 연산자는 피연산자를 32비트 정수로 바꾼다: ToNumeric 뒤 BigInt가 아니면 ToInt32(`>>>`의 왼쪽과 세 시프트의 횟수는 ToUint32). ToInt32의 결과를 두 판 공통으로 쓴다(NaN·0·무한대는 0, 정수 부분을 0 쪽으로 남김, 2^32로 나눈 0 이상의 나머지, 2^31 이상이면 2^32를 뺌). "나머지"는 처음 쓸 때 "0 이상인 나머지(`%` 연산자의 결과와 다릅니다)"로 정의한다(`%`는 나뉘는 수의 부호를 따라 `-1 % 32`가 -1). BigInt는 bigint 링크 한 문장.
  2. x | 0과 ~~x: x가 BigInt가 아니면 둘 다 ToInt32(x)와 같은 값이다(| 0은 0의 비트열과 OR, ~~는 보수를 두 번). 그래서 소수 부분을 0 쪽으로 버려 음수에서 Math.floor와 다르고(예제 1), 2^31 이상이나 −2^31 미만에서는 Math.trunc와도 다르다(예제 2). NaN·무한대도 Math.trunc는 그대로 두지만 ToInt32는 0으로 만든다(예제 3, 확인용 코드 `Math.trunc(NaN)`). -0은 한 문장으로만: ToInt32는 -0을 0으로 만들고 Math.trunc(-0.5)는 -0이다(확인용 코드 `Object.is(-0.5 | 0, 0)`, `Object.is(Math.trunc(-0.5), -0)`, Object.is는 equality-operators 링크). 정수 변환 관용구로 권하지 않고 이 한계만 밝힌다.
  3. 숫자가 아닌 피연산자: 먼저 ToNumber 규칙으로 숫자가 된 뒤 ToInt32가 NaN을 0으로 만든다. '12px'은 앞 숫자만 읽지 않는다(type-coercion 링크), '0x10'은 16(number-string-conversion 링크). 예제 3.
  4. 비트열로 계산하는 &·|·^·~: 명세가 32비트 2의 보수 비트열로 정의한다. 처음 쓸 때 용어를 정의한다: 비트열은 0과 1을 32개 늘어놓은 것, 2의 보수는 맨 앞(가장 왼쪽) 비트가 1이면 그 비트를 −2^31로 세어 음수를 나타내는 방식(그래서 맨 앞 비트를 부호 비트라고 부른다). 비트열 표(명세의 정의를 그린 것이라고 밝힘). ~x는 x가 BigInt가 아니면 -ToInt32(x) - 1과 같은 값이다. 음수도 비트열 그대로 계산해 -1 & 255가 255, -6 & 7이 2. 예제 4.
  5. 시프트: 왼쪽은 ToInt32(>>>는 ToUint32), 횟수는 세 시프트 모두 ToUint32 뒤 32로 나눈 0 이상의 나머지(1 << 32는 1, 1 << -1은 ToUint32(-1) = 4294967295이고 그 나머지가 31이라 31번 시프트). <<: 명세는 결과가 32비트 2의 보수 비트열로 나타낼 수 있는 수라고 적고, 실행 결과 1 << 31은 왼쪽으로 민 비트열을 2의 보수로 읽은 값 -2147483648과 같다(명세가 "읽는다"고 정했다고 쓰지 않는다). >>는 맨 앞 비트를 채운다("The most significant bit is propagated." 인용). 그 결과는 ToInt32를 거친 왼쪽 값을 2의 n제곱(n은 위의 나머지)으로 나누고 내림한 값과 같다(-5 >> 1은 -3, 조건을 빼면 틀리는 `-3.7 >> 0`은 한 문장으로). >>>는 0을 채운다("Vacated bits are filled with zero." 인용). -1 >>> 0이 4294967295이고, -8 >>> 28의 왼쪽 값은 ToUint32(-8) = 4294967288이며 그 비트열이 -8의 비트열과 같아 표에 같은 비트열로 보인다는 것을 한 문장으로 쓴다. 예제 5.
  6. 우선순위: 연산자마다 다르다. 문법이 &의 피연산자로 EqualityExpression을 받으므로 n & 1 === 0은 n & (1 === 0)으로 묶이고 false가 0으로 바뀌어 결과가 0(불리언 아님). <<의 피연산자로는 AdditiveExpression을 받아 1 + 2 << 1은 (1 + 2) << 1. 반대로 시프트 식은 ===의 피연산자가 되므로 1 << 2 === 4는 (1 << 2) === 4이고, ~는 단항 연산자라 이항 연산자보다 먼저 묶인다. &가 ^보다, ^가 |보다 먼저 묶인다(1 ^ 3 & 2는 3, 1 | 1 ^ 1은 1). "===보다 늦게 묶인다"는 &·^·|에만 쓴다. 묶음 일반은 operator-precedence 링크. 예제 6.
  7. 정리표.
- 표현 원칙
  - 비트열은 "명세가 연산을 정의하는 방식"으로 쓴다. "메모리에 32비트로 저장한다", "엔진이 32비트 정수로 바꿔 둔다"처럼 쓰지 않는다.
  - "x | 0은 정수로 바꾼다"만 쓰지 않고 예제 2를 가리킨다. "범위 안에서는 Math.trunc와 같다"도 쓰지 않는다(NaN·무한대·-0에서 다름). "Math.floor/Math.trunc와 같다"는 오답 모델로만 쓴다(모델 이름은 "…Math.floor다" 꼴).
  - "0 쪽으로 버린다"로 쓴다. "반올림"·"내림"을 x | 0에 쓰지 않는다(>>의 내림과 구별).
  - ~x는 "-ToInt32(x) - 1과 같은 값"으로 쓴다. "-x - 1"만 쓰지 않는다(소수와 2^31 이상에서 다름: `~-3.7`은 2).
  - ">>는 2로 나눈 몫"이라 쓰지 않고 "ToInt32를 거친 왼쪽 값을 2의 n제곱(n은 횟수를 ToUint32로 바꿔 32로 나눈 나머지)으로 나누고 내림한 값"으로 쓴다. 조건을 줄인 "2의 n제곱으로 나누고 내림"만 쓰지 않는다.
  - "나머지"는 0 이상인 나머지(명세의 modulo)다. `%`로 계산하는 것처럼 쓰지 않는다.
  - 우선순위는 연산자별로 쓴다. "비트 연산자는 ===보다 늦게 묶인다"처럼 비트 연산자 전체로 쓰지 않는다.
  - 시프트 횟수의 변환은 세 시프트 모두 ToUint32다. "피연산자를 ToInt32로"라고 쓸 때 횟수를 따로 적는다.
  - <<의 결과는 명세가 32비트 2의 보수 비트열로 표현되는 값으로 정한 것으로 쓴다(밀려난 비트는 버려지고 맨 앞 비트가 1이면 음수). "명세 문장이 아니라 실행 결과에 맞춘 해석"이라는 단서는 쓰지 않는다(2026-12-10 사용자 검토: 엔진 동작처럼 읽힘). two's complement 문장을 >>>에 쓰지 않는다.
  - "x가 BigInt가 아니면" 대신 "ToNumeric(x)가 Number이면"으로 쓴다(`~~Object(10n)`은 10n).
  - "모든 피연산자를 숫자로 바꾼다" 대신 "BigInt가 아니면"을 붙인다.
  - ToInt32는 두 판 공통 결과로만 설명한다. ToFixedSizeInteger·ToIntegerOrInfinity를 쓰지 않는다.
  - 성능·최적화 서술을 쓰지 않는다.
  - MDX 산문과 Callout 본문에서 `<`·`<<`는 반드시 인라인 코드(백틱)나 JSX 속성 문자열 안에 쓴다(맨 `<`는 컴파일 오류). PredictQuiz의 question·explanation 속성 문자열 안은 괜찮다.
- 버린 대안
  - 시뮬레이터: 비트열 표와 예제로 충분하다(로드맵 결정).
  - 하위 8비트만 보이는 비트열("…0101"): 앞 24비트가 부호 비트와 같다는 설명이 따로 필요하고 오독 위험이 있다. 32자리 전체를 8자리마다 띄워 보인다.
  - 출력에 toString(2)로 비트열을 찍는 예제: toString(radix)는 이 사이트가 다루지 않는다(number-pitfalls simplifications). 비트열은 표에만 두고 concept.test가 대조한다.
  - Number.MAX_SAFE_INTEGER 예: 2 ** 53으로 대신한다(뒤 순서 개념 의존을 줄임).

## 4. 변경 파일
- 추가: `app/concepts/bitwise-operators/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 6개, concept.test.ts)
- 수정(연결)
  - `app/concepts/operator-precedence/content.mdx:135` 첫 문장에서 "비트·시프트 연산자, "를 빼고, 둘째 문장 앞에 "비트·시프트 연산자가 피연산자를 바꾸는 규칙과, 이 연산자들이 `===`·`+`와 섞이거나 서로 섞일 때 묶이는 방식은 [비트 연산자](/concepts/bitwise-operators)에서 다룹니다."를 넣는다(새 페이지 예제 6이 다루는 범위: &·^·| 대 ===, << 대 +, << 대 ===, & 대 ^ 대 |).
  - `app/concepts/operator-precedence/meta.ts:103` → "… 조건 연산자, in·instanceof는 다루지 않습니다. 비트·시프트 연산자가 ===·+와 섞이거나 서로 섞일 때 묶이는 방식은 비트 연산자 개념에서 다룹니다." related 끝에 'bitwise-operators'.
  - `app/concepts/operator-precedence/concept.test.ts:799-811` related `toEqual` 배열 끝에 'bitwise-operators'.
  - `app/concepts/bigint/content.mdx:41` "Number의 시프트는 결과를 32비트 부호 있는 정수로 만들지만" → "Number의 `<<`는 결과를 32비트 부호 있는 정수로 만들지만([비트 연산자](/concepts/bitwise-operators))"(사용자 결정). 문장의 나머지는 그대로.
  - `app/concepts/bigint/meta.ts:136` → "Number 비트 연산의 세부(피연산자의 ToInt32·ToUint32, 시프트 횟수를 32로 나눈 나머지)는 비트 연산자 개념에서 다룹니다. 이 페이지는 1 << 31과의 대비에 필요한 만큼만 씁니다." related에 'bitwise-operators'.
  - `app/concepts/type-coercion/meta.ts:97` → "==(느슨한 동등 비교)의 변환과 그 밖의 연산자는 다루지 않습니다. 비트 연산자가 피연산자를 바꾸는 규칙은 비트 연산자 개념에서, <=, >=는 관계 비교 개념에서 다룹니다." related에 'bitwise-operators'.
- 수정(순위·등록): navigation.spec.ts, helpers.ts(BITWISE_OPERATORS_PATH), responsive.spec.ts(108→109, 가로 스크롤 케이스), a11y.spec.ts(케이스 '비트 연산자'), concepts.test.ts(108→109, 119행 hoisting 20→21), ConceptPager.test.tsx, content-guide.md(e2e 목록), build-output.test.ts(describe 추가)
- finalize 때: `.claude/plans/concept-roadmap-extras-11.md` 1번 행 대기→완료, 진행 기록 줄(로드맵 문서는 이 개념 커밋에 함께 넣는다).
- 변경하지 않음: 공통 코드, bigint content.mdx의 41행 밖, timers·string-replace-split·array-index-length(다른 규칙이거나 미룸 아님), math·number-string-conversion(링크만 받음).

## 5. 위험 요소
- 비트열을 엔진 저장으로 서술 → 표현 원칙, simplifications 2, 금지 패턴 `/메모리|저장/`
- x | 0 = floor/trunc 일반화 → 예제 1·2, 모델 1A·2A, 흔한 오해 1
- ToInt32 판 차이 → 표현 원칙, 금지 패턴 `/ToFixedSizeInteger|ToIntegerOrInfinity/`, 인용은 두 판 공통 문장만(concept.test가 인용문이 2절 목록 안인지 확인)
- ~x = -x 오해 → 예제 4, 모델 4A, 탐침(-ToInt32(x) - 1)
- >> = trunc 나눗셈 오해 → 예제 5 2번 줄, 모델 5C, 탐침(floor)
- 우선순위 결과를 불리언으로 오해 → 예제 6, 모델 6A, 본문 "결과가 0(불리언 아님)"
- 우선순위를 비트 연산자 전체로 일반화 → 예제 6 셋째 줄, 모델 6D, 표현 원칙, 금지 패턴 `/비트 연산자(는|가)[^.]*===보다/`
- >> 내림 조건 누락 → 표현 원칙, 정리표 >> 행에 조건, 탐침(소수·범위 밖·32 이상·음수 횟수)
- "나머지"를 % 결과로 오독(예제 2의 -2^31-1, 1 << -1) → 표현 원칙, 축 1·5의 정의 문장, 확인용 코드 `-1 % 32`
- Math.trunc와 같다는 일반화 → 표현 원칙, 축 2, 금지 패턴 `/Math\.trunc(\(x\))?와 같/`, `/Math\.floor(\(x\))?와 같/`
- MDX 산문의 맨 `<` → 표현 원칙, 빌드(test:build)
- operator-precedence related 고정 테스트 → 작업 5
- BigInt 일반화 → "BigInt가 아니면", simplifications 1
- 장 순서: Math.floor·Math.trunc·Math.max·Math.min·Math.abs(math 278, 예제 1과 오답 모델), parseInt(global-object 205, 모델 3B), ToPrimitive(to-primitive 305), BigInt(bigint 276)는 뒤 순서 → simplifications에 개념 이름으로, 개념 이름으로 가리킨 slug는 related에(AGENTS.md 규칙). `**`·`===`·단항 `-`는 앞 순서(operator-precedence·equality-operators).
- 오답 모델 손 계산 → 모두 치환 실행, 치환 횟수 단언
- 표 칸의 `<`·백틱 → tables.ts + rows.map, 백틱 금지 검사
- 순위 94개 누락 → 작업 4 완료 조건(스크립트 대조)
- '객체' 검색 수 → title·summary·tags에 '객체' 없음(concept.test 단언)
- 375px 비트열 칸 너비 → `overflow-x-auto` 래퍼, 칸 `whitespace-nowrap`, responsive 가로 스크롤 케이스

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: 순위가 94개 바뀌므로 `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "bitwise-operators|비트 연산자|홈 학습 순서 보기"`. 공통 코드는 바꾸지 않는다.
- 브라우저(dev 서버 재시작)
  1. `/concepts/bitwise-operators`: 학습 순서 15 / 109, 이전 operator-precedence, 다음 switch-break-continue
  2. 결과 표 6행·비트열 표 14행·정리표 5행, 칸 글자가 tables.ts와 같고 백틱이 보이지 않는다, 비트열 칸이 한 줄로 보인다
  3. 예제 5 퀴즈 오답·정답 피드백
  4. 375px 문서 가로 스크롤 없음(표 래퍼 안에서만 스크롤), 다크 모드 표 대비, 콘솔 오류 0
  5. operator-precedence의 다음 개념이 새 페이지, switch-break-continue의 이전 개념이 새 페이지, operator-precedence 135행 새 링크 문장, bigint 41행 `<<` 인라인 코드와 링크

## 7. 미확정 사항
- [미확정] 책 7장이 비트 연산자를 어디까지 다루는지 확인하지 못했다(작업 환경에 책 없음). 페이지·simplifications가 책 범위를 언급하지 않으므로 구현 방향에는 영향이 없다. 사용자가 책 범위를 알려 주면 그때 simplifications 1에 반영한다.

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 6개(부록 원문 그대로), meta.ts, route.tsx, tables.ts
- meta
  - slug `bitwise-operators`, category `fundamentals`, order 77, reviewedAt null
  - title: "비트 연산자: x | 0은 왜 소수점을 버리고 2 ** 32 | 0은 왜 0일까"
  - summary(160자 이하, '객체' 없음): "비트 연산자는 Number 피연산자를 ToInt32·ToUint32로 32비트 정수로 바꿔 계산합니다. x | 0이 소수 부분을 0 쪽으로 버리고 2 ** 32 | 0이 0인 이유, 시프트 횟수를 32로 나눈 나머지만 쓰는 규칙, &·^·|가 ===보다 늦게 묶이는 우선순위를 봅니다."
  - tags: '비트 연산자', 'ToInt32', 'ToUint32', '시프트', '2의 보수', '>>>', '32비트 정수', '우선순위'
  - goals(백틱 없음)
    1. "&, |, ^, ~와 시프트 연산자가 BigInt가 아닌 피연산자를 ToInt32로 32비트 정수로 바꾼 뒤 계산하고, >>>의 왼쪽 피연산자와 시프트 횟수는 ToUint32로 바꾼다는 것을 설명할 수 있다."
    2. "x | 0과 ~~x가 소수 부분을 0 쪽으로 버리고 2의 32제곱으로 나눈 나머지를 부호 있는 32비트 범위로 맞춘 값이라는 것을 알고, Math.floor·Math.trunc와 결과가 달라지는 입력을 예측할 수 있다."
    3. "NaN, Infinity, null, undefined가 0이 되고 문자열은 먼저 숫자로 바뀐다는 것을 예측할 수 있다."
    4. "시프트 횟수는 32로 나눈 0 이상의 나머지만 쓰이고, >>는 맨 앞 비트를 채우고 >>>는 0을 채운다는 것을 비트열로 설명할 수 있다."
    5. "&, ^, |는 ===보다 늦게 묶여 n & 1 === 0이 n & (1 === 0)으로 계산되지만 시프트는 ===보다 먼저 묶인다는 것을 설명할 수 있다."
  - prerequisites: operator-precedence('연산자 우선순위와 평가 순서'), number-type('숫자 타입'), type-coercion('암묵적 타입 변환')
  - related: operator-precedence, type-coercion, number-type, number-string-conversion, math, bigint, to-primitive, global-object, equality-operators
  - examples: truncate, wrap, convert, bits, shift, precedence(runtime ecmascript, expectedOutput은 2절 값)
  - simplifications(평문, 백틱 없음)
    1. 범위: "이 페이지는 Number 피연산자의 비트 연산만 다룹니다. BigInt끼리의 비트 연산과 Number와 BigInt를 섞을 때의 TypeError는 BigInt 개념에서 다룹니다."
    2. 비트열: "비트열 표는 명세가 &, |, ^, ~와 시프트를 32비트 2의 보수 비트열로 정의하는 방식을 그린 것입니다. 엔진이 숫자를 그런 형태로 보관한다는 뜻이 아니며, Number 값 자체의 비트 배치는 다루지 않습니다."
    3. 변환: "피연산자가 객체일 때 먼저 원시 값으로 바꾸는 단계는 객체를 원시 값으로 개념에서 다룹니다. 문자열을 숫자로 읽는 규칙은 숫자와 문자열의 변환 규칙 개념에서 다룹니다."
    4. 다루지 않는 것: "복합 대입 연산자(&=, |=, ^=, <<=, >>=, >>>=), 비트 연산을 플래그나 마스크로 쓰는 방법, 시프트와 곱셈의 속도 비교는 다루지 않습니다. 연산자 전체의 우선순위 표는 싣지 않고 우선순위 절에 나온 연산자만 다룹니다."
    5. 다른 개념: "예제 1과 결과와 이유의 모델은 비교를 위해 Math.floor, Math.trunc, Math.max, Math.min, Math.abs를 쓰며 이 함수들은 Math 개념에서 다룹니다. 모델 하나는 parseInt를 쓰며 전역 객체 개념에서 다룹니다. -0과 0을 가리는 Object.is는 동등 비교 개념에서 다룹니다."
    6. 호스트: "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다."
  - references: 명세 ToInt32·ToUint32·NumberBitwiseOp·Number::bitwiseNOT·leftShift·signedRightShift·unsignedRightShift·이항 비트 연산자·시프트 연산자·ApplyStringOrNumericBinaryOperator(2절 앵커), MDN ko Bitwise_AND·Bitwise_OR·Bitwise_NOT·Left_shift·Right_shift, MDN en-US Bitwise_XOR·Unsigned_right_shift
- tables.ts
  - resultRows 6행: 예제 제목과 expectedOutput을 ' / '로 이은 값
    - 예제 1: x | 0과 ~~x는 0 쪽으로 버린다
    - 예제 2: 2의 32제곱으로 나눈 나머지를 부호 있는 32비트 범위로
    - 예제 3: 숫자가 아닌 피연산자는 먼저 숫자로
    - 예제 4: 비트별 연산과 비트 부정
    - 예제 5: 시프트 횟수는 32로 나눈 나머지
    - 예제 6: &·^·|는 ===보다, 시프트는 +보다 늦게 묶인다
  - bitRows 14행(식 / 32비트 비트열 / 값): 부록 "비트열 표 값". 타입은 `{ expr: string; bits: string; value: string; note?: string }`. 마지막 행만 note "부호 없는 비트열로 읽음"을 두고, 값 칸은 `value`와 `note`를 이어 그린다(concept.test는 `value`만 실행 값과 대조).
  - summaryRows 5행(연산자 / 피연산자 변환 / 결과)

    | 연산자 | 피연산자 변환 | 결과 |
    | - | - | - |
    | &, \|, ^ | 두 피연산자 모두 ToInt32 | 32비트 2의 보수 비트열로 비트마다 계산한 값(부호 있는 32비트 정수) |
    | ~ | ToInt32 | 모든 비트를 뒤집은 값. -ToInt32(x) - 1과 같다 |
    | << | 왼쪽 ToInt32, 횟수 n은 ToUint32 뒤 32로 나눈 0 이상의 나머지 | 왼쪽으로 n비트 민 결과. 실행 결과는 그 비트열을 2의 보수로 읽은 값과 같다(1 << 31은 -2147483648) |
    | >> | 왼쪽 ToInt32, 횟수 n은 위와 같음 | 맨 앞 비트를 채운 결과. ToInt32를 거친 왼쪽 값을 2의 n제곱으로 나누고 내림한 값과 같다 |
    | >>> | 왼쪽 ToUint32, 횟수 n은 위와 같음 | 0을 채운 값(0 이상 2의 32제곱 미만) |
- 완료 조건: `npx vitest run tests/examples.test.ts` 통과, 예제가 부록과 바이트 일치. content-integrity는 content.mdx가 생기는 작업 2에서 확인한다(content.mdx 존재·필수 h2 검사, `tests/content-integrity.test.ts:49-50,140-143`).

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~7 순서. 비트열 표는 축 4 아래, 정리표는 축 7.
- 퀴즈 6개(정답 위치를 섞는다: 1·0·2·1·2·0)
  - 예제 1: `['3 -4 / 3 -4 / -4 -3', '3 -3 / 3 -3 / -4 -3', '3 -3 / 3.7 -3.7 / -4 -3']`, answer 1 (1A, 1B)
  - 예제 2: `['2147483647 -2147483648 / 0 5 2147483647 / 1410065408 0', '2147483647 2147483648 / 4294967296 4294967301 -2147483649 / 10000000000 9007199254740992', '2147483647 2147483647 / 2147483647 2147483647 -2147483648 / 2147483647 2147483647']`, answer 0 (2A, 2B)
  - 예제 3: `['0 2147483647 -2147483648 / 0 0 1 / 12 0 16 7', '0 0 0 / 0 0 1 / 12 12 16 7', '0 0 0 / 0 0 1 / 12 0 16 7']`, answer 2 (3A, 3B)
  - 예제 4: `['1 7 6 / -5 6 1 / 255 2', '1 7 6 / -6 5 0 / 255 2', '1 7 6 / -6 5 0 / -1 -6']`, answer 1 (4A, 4B)
  - 예제 5: `['1073741824 2147483648 4294967296 8589934592 / -4 -3 15 / -1 4294967295 0.5', '1073741824 -2147483648 0 0 / -4 -3 15 / -1 4294967295 -2147483648', '1073741824 -2147483648 1 2 / -4 -3 15 / -1 4294967295 -2147483648', '1073741824 -2147483648 1 2 / -4 -2 15 / -1 4294967295 -2147483648']`, answer 2 (5A, 5B, 5C)
  - 예제 6: `['0 true / 6 1 / true 3 1', 'true true / 6 1 / true 3 1', '0 true / 6 0 / true 2 0', '0 true / 6 1 / 1 3 1']`, answer 0 (6A, 6C, 6D. 6B는 결과와 이유에서만)
- 결과와 이유: 도입 "모델은 실제와 다른 규칙을 가정하고, 그 규칙대로 동작하도록 예제 코드를 고쳐 실행한 결과입니다."(destructuring·yield-star 문장 재사용), 결과 표, 예제별 단락(줄마다 이유, 모델 치환·출력·○×).
- 흔한 오해 Callout 3개
  1. "x | 0은 Math.floor(또는 Math.trunc)와 같다": 예제 1·2, 모델 1A·2A
  2. "~x는 부호를 바꾸는 것이다": 예제 4, 모델 4A, -ToInt32(x) - 1
  3. "시프트 횟수가 32 이상이면 결과는 0이다": 예제 5, 모델 5B
  (우선순위 오해는 Callout으로 따로 두지 않고 결과와 이유 예제 6 단락에서 모델 6A~6D로 다룬다)
- 주의: 3절 표현 원칙, 절 번호·"테스트"·eval 금지, 확인용 코드는 "확인용 코드:"로 적고 concept.test에 같은 코드를 둔다. ToInt32 단계를 본문에 적을 때 단계 번호를 쓰지 않는다.
- 완료 조건: 본문의 모든 결과 주장이 예제 출력·모델 실행·탐침 가운데 하나로 뒷받침된다. `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과.

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 그대로의 탐침(`3.7 | 0`이 3, `2 ** 32 | 0`이 0).
- 오답 모델 15개(1A·1B·2A·2B·3A·3B·4A·4B·5A·5B·5C·6A·6B·6C·6D) 치환 실행, 치환 횟수 단언, 2절 값과 대조, 퀴즈 오답 칸이 모델 출력과 같은지.
- 퀴즈 choices·answer 확인.
- 탐침: toInt32 대조(23개 값), >> 조건(값 14개 × 횟수 8개, 2절), 조건을 뺀 반례 3개, `-8 >>> 28`의 ToUint32 경로, Math.trunc와 다른 입력(NaN·-0), BigInt(`~~10n`, `10n | 0`), modulo와 `%`(`-1 % 32`), 우선순위 확인 5개, 비트열 표 14행 대조(식 칸을 실행한 값과 비트열·값 칸), 정리표 칸 존재, 결과 표 칸과 expectedOutput 대조. 본문 인용문이 2절의 두 판 공통 문장 가운데 하나인지.
- 금지 패턴(mdx·simplifications·goals, Callout title 속성은 지우고 검사): `/테스트/`, `/\beval\b/`, `/메모리/`, `/저장/`, `/복사/`, `/반올림/`, `/ToFixedSizeInteger|ToIntegerOrInfinity/`, `/2로 나눈 몫/`, `/비트 연산자(는|가)[^.]*===보다/`, `/Math\.(floor|trunc)(\(x\))?와 같/`, `/~x는 -x/`, `/-x - 1/`(-ToInt32(x) - 1에는 걸리지 않는다). 그리고 mdx 산문(코드 블록·인라인 코드·JSX 속성 밖)에 맨 `<` 없음.
- 메타('객체' 미포함, summary 160자 이하)와 연결 단언(operator-precedence content·meta 문장과 related, bigint content 41행·meta 136행·related, type-coercion meta 97행·related).
- 완료 조건: `npx vitest run app/concepts/bitwise-operators` 통과.

### 4. 순위·등록
- 40f04c0(yield-star)·96b1dca와 같은 종류이고, 앞쪽 삽입은 4290a55(number-limits, order 52)가 선례다. 이번에는 밀리는 순위가 94개다.
- 완료 조건
  - 순위 파일(tests/e2e/navigation.spec.ts, tests/e2e/responsive.spec.ts, app/lib/concepts.test.ts, app/components/concept/ConceptPager.test.tsx)에 `/ 108`·`108번째`·`toHaveCount(108)`·`toBe(108)` 0건
  - navigation `학습 순서 N`이 원본 N≥15만 +1(스크립트로 원본과 대조, N≤14는 그대로). 새 블록 15(이전 operator-precedence, 다음 switch-break-continue). operator-precedence 블록의 다음 href가 새 slug.
  - '객체' 순위 배열 '4' 그대로, 나머지 23개 +1(마지막 '105'), 개수 24 그대로
  - ConceptPager `109 / 109`, concepts.test 109와 119행 hoisting `toBe(21)`, 마지막 개념 es-modules '109번째'
  - helpers.ts `BITWISE_OPERATORS_PATH`, a11y 케이스 '비트 연산자', responsive 가로 스크롤 케이스, content-guide e2e 목록, build-output describe(결과 표·비트열 표·정리표 region, details 6개)

### 5. 연결
- operator-precedence content.mdx:135·meta.ts:103·related·concept.test related 배열, bigint content.mdx:41·meta.ts:136·related, type-coercion meta.ts:97·related
- 완료 조건: `npx vitest run app/concepts/operator-precedence app/concepts/bigint app/concepts/type-coercion tests/content-integrity.test.ts` 통과, 세 페이지 diff가 4절의 문장·related·concept.test related 배열뿐.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목.

## 9. 추가 개선 후보
- 복합 대입 연산자(&= 등)와 논리 대입
- ToInt32·ToUint32를 쓰는 다른 내장(split의 limit, Array 길이)과의 연결

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)
### truncate.js
```js
console.log(3.7 | 0, -3.7 | 0);
console.log(~~3.7, ~~-3.7);
console.log(Math.floor(-3.7), Math.trunc(-3.7));
```
### wrap.js
```js
console.log((2 ** 31 - 1) | 0, 2 ** 31 | 0);
console.log(2 ** 32 | 0, (2 ** 32 + 5) | 0, (-(2 ** 31) - 1) | 0);
console.log(1e10 | 0, 2 ** 53 | 0);
```
### convert.js
```js
console.log(NaN | 0, Infinity | 0, -Infinity | 0);
console.log(null | 0, undefined | 0, true | 0);
console.log('12' | 0, '12px' | 0, '0x10' | 0, ' 7 ' | 0);
```
### bits.js
```js
console.log(5 & 3, 5 | 3, 5 ^ 3);
console.log(~5, ~-6, ~-1);
console.log(-1 & 255, -6 & 7);
```
### shift.js
```js
console.log(1 << 30, 1 << 31, 1 << 32, 1 << 33);
console.log(-8 >> 1, -5 >> 1, -8 >>> 28);
console.log(-1 >> 0, -1 >>> 0, 1 << -1);
```
### precedence.js
```js
var n = 4;
console.log(n & 1 === 0, (n & 1) === 0);
console.log(1 + 2 << 1, 1 | 4 & 2);
console.log(1 << 2 === 4, 1 ^ 3 & 2, 1 | 1 ^ 1);
```
### 모델 도우미
```js
function sat(x) { x = Math.trunc(Number(x)); if (x !== x) return 0; return Math.max(-2147483648, Math.min(2147483647, x)); }
function and(a, b) { return (a < 0 || b < 0 ? -1 : 1) * (Math.abs(a) & Math.abs(b)); }
function shl(a, b) { return b >= 32 ? 0 : a << b; }
```
### 비트열 표 값
| 식 | 32비트 비트열 | 값 |
| - | - | - |
| 5 | 00000000 00000000 00000000 00000101 | 5 |
| 3 | 00000000 00000000 00000000 00000011 | 3 |
| 5 & 3 | 00000000 00000000 00000000 00000001 | 1 |
| 5 \| 3 | 00000000 00000000 00000000 00000111 | 7 |
| 5 ^ 3 | 00000000 00000000 00000000 00000110 | 6 |
| ~5 | 11111111 11111111 11111111 11111010 | -6 |
| -6 | 11111111 11111111 11111111 11111010 | -6 |
| 7 | 00000000 00000000 00000000 00000111 | 7 |
| -6 & 7 | 00000000 00000000 00000000 00000010 | 2 |
| -8 | 11111111 11111111 11111111 11111000 | -8 |
| -8 >> 1 | 11111111 11111111 11111111 11111100 | -4 |
| -8 >>> 28 | 00000000 00000000 00000000 00001111 | 15 |
| -1 | 11111111 11111111 11111111 11111111 | -1 |
| -1 >>> 0 | 11111111 11111111 11111111 11111111 | 4294967295(부호 없는 비트열로 읽음) |

## 변경 이력
- 2026-12-10 (사용자 검토): 본문 10곳 수정 — ① ~의 우선순위에 `**` 예외(`~2 ** 2` SyntaxError, `**`의 왼쪽은 UpdateExpression만) ② << 설명의 "실행 결과에 맞춘 해석" 단서 제거, 명세가 32비트 2의 보수 비트열로 표현되는 값으로 정한다고 씀(정리표 << 행 포함, 표현 원칙 변경) ③ -0 항목을 같은 입력끼리 비교(Math.trunc(-0.5)·Math.trunc(-0)은 -0, ToInt32는 둘 다 +0)하고 이유를 "수학적 정수로 버린 뒤 Number로"로 ④ 범위 항목 "나머지 규칙이 적용됩니다" → "결과가 정수 부분과 달라집니다" ⑤ "x가 BigInt가 아니면" → "ToNumeric(x)가 Number이면"(goals 1, ~ 문장, Callout 포함) ⑥ "둘 다 BigInt이면" 뒤에 ">>>는 BigInt끼리도 TypeError" ⑦ 숫자가 아닌 피연산자 절 용어를 ToNumeric으로 맞추고 Symbol TypeError ⑧ 우선순위 절에 `**`가 `|`보다 먼저 묶인다는 줄 ⑨ `2 ** 31 >> 1` 반례에 ToInt32 없이 계산한 1073741824 비교 ⑩ '12px' 규칙을 다루는 개념을 본문·simplifications에서 맞춤. 모두 실행·명세(두 판 문법, ES5 11.7.1)로 확인. 접근 방식·범위는 그대로라 재승인 없이 진행 — 영향 단계 1·2·3
- 2026-12-10 (재리뷰): 위 반영 중 끼운 `**` 항목이 다음 항목의 "반대로"를 엉뚱한 항목에 붙게 만들어 `**` 항목을 & ^ | 항목 앞으로 옮김. "`~`는 이 페이지의 이항 연산자들보다"가 `**`(같은 페이지)와 모순되어 "`&`·`^`·`|`·시프트·`===`·`+`보다"로 좁힘. 예제 6 범위 문장에 `**` 제외와 예제 2 위치를 더함 — 영향 단계 2
- 2026-12-10 (사용자 재검토): simplifications 4의 "예제 6에 쓴 연산자만" → "우선순위 절에 나온 연산자만"(우선순위 절에 `~`·`**`가 들어가 예제 6 범위 문장과 어긋남). Math.trunc 비교 단락 끝 "값이 32비트 정수 범위 안일 때에만" → "정수 부분이 …"(범위 항목과 기준 통일, `-2147483648.5 | 0`은 -2147483648로 확인) — 영향 단계 2

## 구현 진행

- baseline (2026-12-10, `40f04c0`): lint 경고 0 / format:check 통과 / typecheck 오류 0 / npm test 222파일 8970개 통과. test:build·e2e는 baseline 미실행(전체 검증 때 실행).
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록과 바이트 일치(스크립트 대조), examples.test 통과, typecheck·lint 통과
- [x] 2. 본문 — content-integrity·result-tables 통과. 메인 검토에서 문구 3곳 수정: 도입 "`|`에는 … 규칙이 없는데"(ToInt32가 `|`의 정의에 포함되므로 명세와 어긋남) → "비트 OR라는 이름만 보면 …", 우선순위 "오른쪽 피연산자로" → "피연산자로"(문법상 왼쪽도 같은 식), "예제 6이 이 네 가지를" → "`~`를 뺀 나머지 묶음을"(~는 예제 6에 없음). Callout 제목 1·2는 금지 패턴을 피해 "…Math.trunc를 쓴 것과 같은 결과다", "~x는 부호만 바꾸는 연산이다"로 씀.
- [x] 4. 순위·등록 — navigation 학습 순서 82개 중 N≥15만 +1(스크립트로 원본 대조 True), 새 블록 15, '객체' 순위 '4' 유지·23개 +1(마지막 '105'), 108 잔존 0건, concepts.test hoisting 21, concepts.test·ConceptPager.test 통과
- [x] 5. 연결 — 세 페이지 diff가 4절 문장 6가지뿐, operator-precedence·bigint·type-coercion vitest 통과
- test:build 1차 실패: 개념 상세 HTML의 첫 문단 검사(`firstProseLine`이 `` ` ``·`*`·`_`를 지움)가 첫 문장 `2 ** 32 | 0`의 `**`를 지워 불일치. 공통 helper는 고치지 않고(yield-star·number-limits 선례) 첫 문장을 "2의 32제곱(4294967296)에 `| 0`을 하면 0"으로 바꿈(`4294967296 | 0`은 0, node 확인) → test:build 841개 통과.
- [x] 3. concept.test — 68개 통과(메인 실행). 모델 15개 치환 횟수 단언(2A·2B는 원문 줄 단위 치환, 1A는 -3.7을 먼저 바꿔 겹침 회피), 퀴즈 6개, 표 3개, 탐침, 확인용 코드 9곳 대조, 인용 2문장, 금지 패턴 12개와 산문 맨 `<`, 메타, 연결 단언 포함.
- [x] 6. 전체 검증과 브라우저 확인 — lint 0 / format:check 통과 / typecheck 0 / npm test 223파일 9057개 통과 / test:build 841개 통과 / e2e navigation.spec 16개·`-g "bitwise-operators|비트 연산자|홈 학습 순서 보기"` 8개 통과. 브라우저(dev 재시작): 학습 순서 15 / 109·이전 operator-precedence·다음 switch-break-continue, 표 region 3개 14·5·6행, 비트열 칸 nowrap, 본문에 백틱 노출 없음, 예제 5 퀴즈 오답·정답 피드백, 375px 문서 scrollWidth 375(비트열 표만 region 안 스크롤), 콘솔 오류 0, operator-precedence 다음·switch-break-continue 이전이 새 페이지, operator-precedence 135행·bigint 41행 링크(`<<` 인라인 코드).
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 0 · Medium 0 · Low 1(보고만)
  - Low: `app/concepts/bitwise-operators/content.mdx:79` 비트열 표의 식 칸이 코드 서식이 아닌 일반 글자(굵은 행 머리)로 보인다. 비트열 칸은 font-mono. 동작·정확성 영향 없음, 선택 개선.
- 사용자 검토 반영(2026-12-10): 본문 10곳·meta 2곳·tables 1곳 수정, concept.test 72개(탐침 추가: Symbol, -0 입력, `~2 ** 2` SyntaxError, `**`/`|`, `>>` 비교값, `10n >>> 1n`, `~~Object(10n)`; 금지 패턴 `/BigInt가 아니면/`·`/명세가 쓴 문장이 아니라/` 추가). 재리뷰에서 끼운 문장 뒤 지시어("반대로")와 `~` 범위 모순을 발견해 수정(변경 이력).
- 사용자 재검토 반영(2026-12-10): simplifications 4의 우선순위 범위와 Math.trunc 비교 단락 끝 기준(변경 이력), 금지 패턴 2개 추가 → lint 0 / format:check 통과 / typecheck 0 / npm test 223파일 9061개 통과, dev 화면에서 새 문장 확인. 문장만 바뀌어 test:build·e2e는 직전 결과(841개, 16+8개) 유지.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 6, 퀴즈 6, 결과 표 6행, 비트열 표 14행, 정리표 5행, 흔한 오해 3, 연결 3페이지, 순위 +1과 등록).
- 첫 문장을 `2 ** 32 | 0` 대신 "2의 32제곱(4294967296)에 `| 0`"으로 바꿨다(빌드 첫 문단 검사가 `**`를 지움).
- 사용자 검토 10건과 재검토 2건을 반영해 본문 표현 원칙이 바뀌었다: `<<` 결과를 "실행 결과에 맞춘 해석"이 아니라 명세가 정한 값으로 쓰고, 조건을 "ToNumeric으로 바꾼 값이 Number이면"으로, `~`의 우선순위에 `**` 예외를 더했다(변경 이력).
- reviewedAt은 사용자 결정으로 2026-12-10.

### 코드 리뷰
- 1차 리뷰(메인 직접): Critical·High·Medium 0, Low 1(비트열 표의 식 칸이 코드 서식 아님)은 보고만 하고 남겼다.
- 사용자 검토 10건·재검토 2건을 실행·명세로 확인해 모두 반영했다. 반영 중 생긴 지시어("반대로")·`~` 범위 모순은 재리뷰에서 찾아 고쳤다.

### 후속 작업
- [ ] 책 7장의 비트 연산자 범위 확인(미확정 사항). 확인되면 simplifications 1에 반영.
- [ ] (선택) 비트열 표 식 칸을 코드 서식으로(리뷰 Low).

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [무검토 승인] ToInt32를 ES2026의 직접 정의(0 쪽으로 버림 → 2^32로 나눈 음이 아닌 나머지 → 2^31 이상이면 2^32를 뺌)로 설명하고, 초안의 ToIntegerOrInfinity·ToFixedSizeInteger는 이름을 쓰지 않았다 — 두 판의 결과가 같고 초안 연산 이름은 판이 바뀌면 사라질 수 있어서다. concept.test가 두 이름을 금지 패턴으로 막는다.
- [무검토 승인] 틀린 모델 15개(Math.floor, % 나머지, ~x = -x, 비트 연산자 전체가 ===보다 늦게 묶임 등)를 예제 원문에 치환해 실행하고, 출력이 정답과 달라지는지와 치환 횟수를 함께 단언했다 — 일부 줄만 바뀌거나 치환이 겹쳐 다른 코드가 되어도 출력은 정답과 달라질 수 있어서, "출력이 다르다"만으로는 그 모델을 충실히 실행했다는 보장이 없기 때문이다.
- [Claude 판단] test:build의 첫 문단 검사 실패를 공통 helper를 고치지 않고 첫 문장을 "2의 32제곱(4294967296)"으로 바꿔 풀었다 — yield-star·number-limits 선례가 있고, 공통 검사를 바꾸면 전 페이지에 영향이 간다.
- [Claude 판단] 사용자 검토 반영 뒤 재리뷰에서 끼운 `**` 항목 때문에 "반대로"가 엉뚱한 항목을 가리키는 것과 "`~`는 이 페이지의 이항 연산자들보다"가 `**`와 모순되는 것을 찾아, 항목을 옮기고 범위를 `&`·`^`·`|`·시프트·`===`·`+`로 좁혔다.
- [Claude 판단] 재검토의 두 수정안 중 "우선순위 절에 나온 연산자만"을 골랐다 — 절에 연산자가 더 들어가도 다시 어긋나지 않는다.
- `<<` 결과를 "명세가 32비트 2의 보수 비트열로 표현되는 값으로 정한다"로 쓰고 해석 단서를 지웠다(사용자 검토) — 명세가 규범이고 ES5 11.7.1도 "signed 32-bit integer"라고 쓴다.
- 조건을 "x가 BigInt가 아니면"이 아니라 "ToNumeric으로 바꾼 값이 Number이면"으로 썼다(사용자 검토) — `~~Object(10n)`은 10n이고, Symbol은 TypeError라 "BigInt가 아니면"은 틀린 분기다.

#### 배경지식
- 비트 연산은 ToNumeric 뒤 두 값이 Number이면 NumberBitwiseOp(ToInt32 두 번 → 32비트 2의 보수 비트열로 비트마다 계산), 둘 다 BigInt이면 BigInt 연산, 섞이면 TypeError다. `>>>`는 BigInt끼리도 TypeError다.
- 시프트는 왼쪽을 ToInt32(`>>>`만 ToUint32)로, 횟수를 ToUint32 후 32로 나눈 나머지로 쓴다. 그래서 `1 << 32`는 1이다.
- ToInt32는 NaN·±0·±∞를 +0으로 만들고 수학적 정수에서 Number를 다시 만들어 -0이 남지 않는다.
- 문법상 `&`·`^`·`|`는 EqualityExpression을 피연산자로 받아 `===`보다 늦게 묶이고, 시프트는 AdditiveExpression을 받아 `+`보다 늦고 `===`보다 먼저 묶인다. `**`의 왼쪽은 UpdateExpression만 와서 `~2 ** 2`는 SyntaxError다.

#### 확인 질문
1. `x | 0`이 `Math.trunc(x)`와 같은 값을 내지 않는 입력 세 종류는 무엇이고, 왜 "값이 범위 안"이 아니라 "정수 부분이 범위 안"이라고 써야 하는가?
   <details><summary>답</summary>정수 부분이 [-2^31, 2^31) 밖인 값(`2 ** 31 | 0`은 -2147483648), NaN·무한대(0이 됨), -0을 내는 입력(`-0.5`, `-0`은 +0). `-2147483648.5`는 값은 범위 밖이지만 정수 부분이 범위 안이라 `| 0`이 -2147483648로 정상이다(content.mdx Math.trunc 비교 단락, 변경 이력 재검토).</details>
2. "비트 연산자는 `===`보다 늦게 묶인다"는 왜 틀린 일반화인가? `~`와 `**`는 어떻게 다른가?
   <details><summary>답</summary>`&`·`^`·`|`만 EqualityExpression을 피연산자로 받는다. 시프트는 ShiftExpression이라 `===`보다 먼저 묶인다(예제 6). `~`는 단항이라 이 이항 연산자들보다 먼저 묶이지만, `**`의 왼쪽에는 UpdateExpression만 올 수 있어 `~2 ** 2`는 SyntaxError다(우선순위 절).</details>
3. 왜 조건을 "BigInt가 아니면"이 아니라 "ToNumeric으로 바꾼 값이 Number이면"으로 썼는가? 반례는?
   <details><summary>답</summary>분기는 피연산자 자체가 아니라 ToNumeric 결과로 정해진다. `~~Object(10n)`은 래퍼 객체지만 ToNumeric 결과가 BigInt라 10n이고, `Symbol() | 0`은 ToNumeric에서 TypeError다(concept.test 탐침, 사용자 검토 ⑤⑦).</details>
4. 오답 모델 테스트에서 출력이 정답과 다르다는 단언만 있고 치환 횟수 단언이 없으면 무엇을 놓칠 수 있는가?
   <details><summary>답</summary>일부 줄만 치환되거나 치환끼리 겹쳐 의도와 다른 코드가 실행돼도 출력은 정답과 다를 수 있다. 그러면 "출력이 정답과 다르다"는 단언은 통과하지만 그 오답 모델을 배제했다는 증거는 아니다. 1A에서 -3.7을 먼저 바꿔 겹침을 피한 것이 그 예다(구현 진행 3단계, concept.test 모델 치환).</details>
5. 첫 문장을 왜 `2 ** 32 | 0`이 아니라 "2의 32제곱(4294967296)"으로 썼는가?
   <details><summary>답</summary>test:build의 firstProseLine 검사가 마크다운 기호 `*`를 지운 뒤 HTML과 대조해 `**`가 불일치를 일으켰다. 공통 helper는 그대로 두고 선례대로 첫 문장을 바꿨다(구현 진행 test:build 1차 실패).</details>
