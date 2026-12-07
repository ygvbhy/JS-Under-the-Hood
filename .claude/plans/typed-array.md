# TypedArray(typed-array) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-07
- 기준: `main` @ `70fc034`

## 0. 요약
- 목적: "TypedArray: Uint8Array에 256을 넣으면 왜 0일까" 페이지 `typed-array`를 추가한다(order 279, 학습 순서 55번째/102, ecmascript, category objects). TypedArray에 대입한 값이 ToNumber(BigInt64Array는 ToBigInt)를 거쳐 요소 타입의 변환(ToUint8·ToUint8Clamp·ToInt8·binary32 반올림·ToBigInt64)으로 저장되는 것, 유효한 정수 인덱스가 아닌 숫자 키 대입은 저장하지 않는 것, 같은 ArrayBuffer를 보는 뷰의 공유(subarray 공유·slice 복사), 배열이 아니라는 것(Array.isArray false, push 없음, map 결과도 같은 타입)을 명세와 실행으로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 5개, 퀴즈 5개, 결과 표 5행, 변환 정리표 5행×7값, 흔한 오해 3개, 시뮬레이터 없음), 연결 1페이지(bigint meta.ts:140의 BigInt64Array 부분 + related), 55번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드는 바꾸지 않는다.
- 위험: "나머지"를 JS `%`로 오해하게 쓰는 것(-1 % 256은 -1), 범위 밖 대입 규칙의 일반화('01' 같은 정규형이 아닌 키·변환이 실패하는 값·`length` 대입까지), 구별 못 하는 단계 순서 주장, "길이 고정"의 판 범위, 바이트 순서에 기대는 예제, 판 차이(연산 이름·새 판 기능), 순위 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE HIGH 1·MEDIUM 4·LOW 5, Critic REVISE HIGH 2·MEDIUM 5·LOW 8 → 예제 3 셋째 줄은 순서가 아니라 "범위 밖이어도 값 변환은 일어난다"의 증거로, strict 문장은 "값 변환이 오류 없이 끝나면"으로 한정하고 `big[5] = 1` TypeError 확인용 코드 추가, "길이 고정"은 고정 길이 버퍼로 한정, `Object.keys` 증거는 '-1' 키와 length로 한정, 문자열 키 '-0'과 `u[-0]` 구분, species 링크 문장 교체, summary·goals 확정 문안, 정리표 검증을 tableBody로 고정, related에 error-handling, responsive :2222·'객체' 순위 배열 명시, 예제 5 생성을 `new Uint8Array(2); v[1] = 255;`로 바꿔 이터레이터 회피(재실행 결과 동일). 수정은 메인이 Node 재실행으로 확인, 2차 검토 생략)
- 미확정: 없음(2026-12-07 사용자 결정: BigInt64Array 포함과 bigint 연결, property-order는 연결하지 않음)

## 1. 요구사항
- 로드맵 9의 4번(`.claude/plans/concept-roadmap-extras-9.md:42`, `:62-66`)을 실행 결과로 보인다.
  - 정수 변환(예제 1): `Uint8Array`에 256 → 0, -1 → 255, 1.9 → 1, `'7'` → 7. `Uint8ClampedArray`에 256 → 255, -1 → 0, 1.5 → 2, 2.5 → 2(짝수 쪽). `Int8Array`에 200 → -56, 128 → -128.
  - Float32·BigInt64(예제 2): `Float32Array`의 0.1 → `0.10000000149011612`(`=== 0.1` false), `Float64Array`는 `=== 0.1` true, `BigInt64Array`에 숫자 1 대입은 TypeError, `2n ** 63n`은 `-9223372036854775808`.
  - 범위 밖 인덱스(예제 3): 길이 2인 `Uint8Array`의 `u[5] = 9`·`u[-1] = 9` 뒤 둘 다 undefined, length 2, `Object.keys` `0,1`. 같은 대입을 한 배열은 `9 9 6 0,1,5,-1`. 범위 밖 대입에도 값의 `valueOf`는 한 번 불린다(범위 밖이어도 값 변환은 일어난다 — 단계 순서의 증거는 아님).
  - 버퍼 공유(예제 4): 같은 `ArrayBuffer`의 두 `Uint8Array`(둘째는 byteOffset 2)가 바이트를 공유, `subarray`는 공유·`slice`는 복사.
  - 배열 아님(예제 5, `new Uint8Array(2)`에 `v[1] = 255`): `Array.isArray` false, `typeof push` `'undefined'`, `map` 결과가 `Uint8Array`라 `0,56`, `Array.prototype.map.call`은 배열 `0,51000`.
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt은 바꾸지 않는다. 연결은 8절 작업 6의 문장과 related만.
- 제외 범위: resizable ArrayBuffer·`resize`·`transfer`(ES2024판에 추가), `Float16Array`(ES2025판에 추가), `Uint8Array.fromBase64` 등(ES2026판에 추가), SharedArrayBuffer·Atomics, DataView, 여러 바이트 요소의 바이트 순서, detached 버퍼, `length` 대입, 이터레이터·`for...of`(iterable-for-of 310 뒤 순서), structuredClone, `Symbol.toStringTag`, 서브클래싱, 성능.

## 2. 사실과 추정
### 사실
- 실행(Node v24.23.0, `runExample`, 예제 원문은 부록. `'use strict';\n`을 붙여도 5개 모두 출력이 같다):
  - 1 integer-conversion `['0,255,1,7', '255,0,2,2', '-56,-128']`
  - 2 float-bigint `['0.10000000149011612 false', 'true', 'TypeError', '-9223372036854775808']`
  - 3 out-of-range `['undefined undefined 2 0,1', '9 9 6 0,1,5,-1', '1 2']`
  - 4 shared-buffer `['7 2 true', '5 0 true false']`
  - 5 not-an-array `['false undefined 2', '0,56 true', '0,51000 true']`
- 오답 모델(scratchpad `ta/models.mts`, 코드를 그 모델대로 바꿔 실제로 실행, split/join 전부 치환·횟수 단언):
  - 1 A "배열처럼 그대로 저장"(세 생성자를 `new Array(n)`으로) `['256,-1,1.9,7', '256,-1,1.5,2.5', '200,128']` / B "정수 타입은 모두 끝값으로 자름"(u8 256→255·-1→0, i8 200→127·128→127로 대입값 치환) `['255,0,1,7', '255,0,2,2', '127,127']` / C "Clamped는 Math.round처럼 반올림"(c8의 1.5·2.5를 `Math.round(…)`로) `['0,255,1,7', '255,0,2,3', '-56,-128']` / D "Clamped도 소수 부분을 버림"(`Math.trunc(…)`) `['0,255,1,7', '255,0,1,2', '-56,-128']`
  - 2 A "Float32Array도 Number 그대로"(`new Float32Array(1)`→`new Float64Array(1)`) `['0.1 true', 'true', 'TypeError', '-9223372036854775808']` / B "BigInt64Array는 숫자를 BigInt로 바꿔 저장"(`big[0] = 1;`→`big[0] = BigInt(1);`) `[…, 'ok', '-9223372036854775808']` / C "큰 BigInt도 그대로"(`String(big[0])`→`String(2n ** 63n)`) `[…, 'TypeError', '9223372036854775808']`
  - 3 A "배열처럼 늘어남"(`var u = new Uint8Array(2);`→`var u = [0, 0];`) `['9 9 6 0,1,5,-1', '9 9 6 0,1,5,-1', '0 8']` / B "범위 밖이면 값을 바꾸지도 않고 무시"(`calls++; ` 제거) `['undefined undefined 2 0,1', '9 9 6 0,1,5,-1', '0 2']`
  - 4 A "뷰마다 버퍼를 복사"(`new Uint8Array(buf, 2)`→`new Uint8Array(buf.slice(2))`, `subarray`→`slice`) `['0 2 false', '0 0 false false']` / B "subarray도 복사" `['7 2 true', '0 0 false false']` / C "slice도 공유" `['7 2 true', '5 5 true true']` / D "둘째 인수는 길이"(`new Uint8Array(buf, 0, 2)`) `['0 2 true', '5 0 true false']`
  - 5 A "배열의 한 종류"(`var v = new Uint8Array(2);`→`var v = [0, 0];`) `['true function 2', '0,51000 false', '0,51000 true']` / B "map은 보통 배열을 돌려줌"(`v.map(`→`Array.prototype.map.call(v, `) `['false undefined 2', '0,51000 false', '0,51000 true']` / C "Array.prototype.map.call도 같은 타입"(`Array.prototype.map.call(v, `→`v.map(`) `['false undefined 2', '0,56 true', '0,56 false']`
  - SAME_AS_ANSWER: 1A ××× · 1B ×○× · 1C ○×○ · 1D ○×○ / 2A ×○○○ · 2B ○○×○ · 2C ○○○× / 3A ×○× · 3B ○○× / 4A ×× · 4B ○× · 4C ○× · 4D ×○ / 5A ××○ · 5B ○×○ · 5C ○○×
  - 줄 안의 증거 범위: 예제 2 둘째 줄(Float64)과 예제 3 둘째 줄(배열)은 대조용이라 어느 모델도 가르지 않는다. 예제 3 첫 줄에서 출력으로 직접 보이는 것은 '-1' 키가 없다는 것과 length 2다. `u[5]`가 undefined인 것은 [[Get]]이 정규 숫자 키를 항상 TypedArrayGetElement로 보내기 때문이고, '5'는 정수 인덱스라 설령 있어도 `Object.keys`에 나열되지 않으므로(ToOwnPropertyKeys가 length 미만 인덱스와 정수 인덱스가 아닌 문자열 키만 나열) '5'에 저장되지 않았다는 근거는 [[Set]]의 명세다. 예제 3 셋째 줄은 "범위 밖이어도 값 변환은 일어난다"를 보일 뿐, "인덱스를 먼저 검사하고 무효여도 변환은 한다" 모델과 출력이 같아 단계 순서는 가르지 못한다(순서는 변환 중 버퍼 길이를 바꿔야 관찰되는데 그 방법은 ES2024판의 resize·transfer라 제외). 예제 1의 `'7'` → 7은 문자열 그대로 저장하는 모델(A)과 join 출력이 같아 ToNumber의 증거는 확인용 코드 `'0x1F'` → 31이다. 예제 4는 1바이트 요소뿐이라 byteOffset이 바이트 단위라는 것은 명세 문장으로만 쓴다. 예제 4 첫 줄의 `b.length` 2와 `a.buffer === b.buffer`는 모델 D를 가르지 않는다(D도 2·true, 가르는 것은 `b[0]`). 예제 5 셋째 줄은 모델 C만 가른다.
- 변환 정리표 탐침(Node, `var t = new X(1); t[0] = v; console.log(String(t[0]))`, concept.test가 칸마다 같은 식을 runExample로 실행해 대조):
  - 값 열 256 · -1 · 1.5 · 2.5 · 0.1 · NaN · Infinity
  - Uint8Array(ToUint8) `0 · 255 · 1 · 2 · 0 · 0 · 0`
  - Uint8ClampedArray(ToUint8Clamp) `255 · 0 · 2 · 2 · 0 · 0 · 255`
  - Int8Array(ToInt8) `0 · -1 · 1 · 2 · 0 · 0 · 0`
  - Uint16Array(ToUint16) `256 · 65535 · 1 · 2 · 0 · 0 · 0`
  - Float32Array(binary32, roundTiesToEven) `256 · -1 · 1.5 · 2.5 · 0.10000000149011612 · NaN · Infinity`
  - BigInt64Array는 7개 값 모두 TypeError — 표에 넣지 않고 표 아래 문장으로.
- 확인용 코드(본문에 식과 결과를 쓰고 concept.test가 strict 접두로 실행 대조): 길이 2인 `u`에서 `u['01'] = 9`는 보통 프로퍼티가 되어 `Object.keys(u)`가 `0,1,01`, `u[1.5] = 9`·`u['-0'] = 9`(문자열 키)·`u.NaN = 1`은 저장되지 않음(각각 undefined, 키 목록에 없음), 반면 `u[-0] = 9`는 키가 `'0'`이 되어 `u[0]`이 9. `x[1] = '0x1F'`는 31. 길이 1인 `BigInt64Array`의 `big[5] = 1`은 범위 밖인데도 TypeError(ToBigInt가 먼저 던짐 — strict에서도 sloppy에서도).
- 명세(ES2026판 사본 scratchpad `spec/es2026.html`, 비교용 `spec/es2023.html`·`es2024.html`·`es2025.html`. 절 번호 쓰지 않음):
  - TypedArraySetElement(O, index, value): [[ContentType]]이 bigint면 ToBigInt(value), 아니면 ToNumber(value) → IsValidIntegerIndex면 SetValueInBuffer → Note "always appears to succeed, but it has no effect when attempting to write past the end … or … detached".
  - TypedArray [[Set]](P, V, Receiver): P가 문자열이고 CanonicalNumericIndexString(P)가 undefined가 아니면, Receiver가 O면 TypedArraySetElement 후 true. 그래서 값 변환이 오류 없이 끝나면 범위 밖이어도 [[Set]]은 true → strict mode에서도 TypeError가 없다(예제 3 strict 접두 동일로 확인). 변환이 던지면(`big[5] = 1`, Symbol 값) 범위 밖이어도 TypeError. 정규형이 아닌 키('01'·'1e3'·'+1')는 OrdinarySet. 이 경로는 Receiver가 그 TypedArray일 때(직접 대입)만이고 상속한 객체에 대입하는 경우는 다루지 않는다.
  - TypedArray [[Get]]: 정규 숫자 키면 TypedArrayGetElement(유효하지 않으면 undefined).
  - IsValidIntegerIndex: detached면 false, 정수가 아니면 false, -0이거나 음수면 false, 길이 이상이면 false.
  - TypedArray [[OwnPropertyKeys]]: 0부터 length−1까지의 인덱스, 그다음 정수 인덱스가 아닌 문자열 키(생성 순), 심벌. — 키 목록 순서는 설명하지 않는다(사용자 결정: property-order 연결 안 함). 예제 3의 `Object.keys`는 "범위 밖 인덱스가 프로퍼티로 생기지 않았다"는 증거로만 쓴다.
  - ToUint8: 유한하지 않거나 ±0이면 +0, truncate 뒤 int modulo 2^8(수학적 modulo, 결과는 0 이상). ToInt8: 같은 modulo 뒤 2^7 이상이면 2^8을 뺌. ToUint8Clamp: NaN이면 +0, 0~255로 자른 뒤 floor와 비교해 가운데면 짝수 쪽. Note: 다른 정수 변환과 달리 버리지 않고 반올림, Math.round의 round half up과 다름.
  - NumericToRawBytes: float32는 IEEE 754-2019 binary32로 roundTiesToEven 변환. float64는 binary64 인코딩 그대로. 정수 타입은 표의 Conversion Operation. 바이트 순서는 isLittleEndian(에이전트의 [[LittleEndian]], 구현이 정함) — 예제는 모두 1바이트 요소 뷰로 공유를 보여 바이트 순서에 기대지 않는다.
  - ToBigInt: Number면 TypeError. ToBigInt64: 2^64 modulo 뒤 2^63 이상이면 2^64를 뺌.
  - 생성자 표 "The TypedArray Constructors": 요소 타입·요소 크기·변환 연산(Int8 ToInt8, Uint8 ToUint8, Uint8C ToUint8Clamp, Int16·Uint16·Int32·Uint32, BigInt64 ToBigInt64, BigUint64 ToBigUint64, Float16(ES2025판부터), Float32, Float64).
  - InitializeTypedArrayFromArrayBuffer: byteOffset을 받아 길이는 (버퍼 길이 − offset) / 요소 크기, [[ViewedArrayBuffer]]에 같은 버퍼를 둔다. 버퍼가 고정 길이가 아니고 length를 안 주면 [[ArrayLength]]가 auto(ES2024판부터 길이 추적 뷰 — 길이가 버퍼 크기에 따라 바뀜). 그래서 "길이 고정"은 고정 길이 ArrayBuffer를 보는 TypedArray(이 페이지의 모든 예제)로 한정한다.
  - `new Uint8Array(n)`은 요소 n개(n × 요소 크기 바이트)의 새 버퍼를 0으로 채워 만든다.
  - %TypedArray%.prototype.subarray: "whose ArrayBuffer is the ArrayBuffer of this TypedArray" — 같은 버퍼로 TypedArraySpeciesCreate. slice: 새 TypedArray를 만들어 값을 옮김(복사).
  - %TypedArray%.prototype.map: TypedArraySpeciesCreate(O, len)로 만들고(species를 바꾸지 않았으면 같은 타입) 결과마다 Set → 대입 변환이 적용. TypedArraySpeciesCreate(앵커 `typedarray-species-create`, `sec-` 없음)는 ArraySpeciesCreate와 다른 연산(기본값이 같은 타입의 내장 생성자, 결과가 TypedArray인지 검사). Array.prototype.map은 ArraySpeciesCreate가 IsArray(O) false면 ArrayCreate.
  - %TypedArray%.prototype에는 push·pop·shift·unshift·splice·concat이 없고, set·fill·copyWithin·reverse·sort는 내용만 바꾼다(Node 나열로 확인).
  - IsArray: Array exotic object이거나 (Proxy면 대상이) 그럴 때만 true.
  - 판 차이: 연산 이름 TypedArraySetElement와 절 이름 TypedArray Exotic Objects는 ES2024판부터이고 ES2023판까지는 IntegerIndexedElementSet·Integer-Indexed exotic object(ES2023판 사본에서 확인, 단계는 같음). "TypedArray exotic object"라는 구는 어느 판에도 없으므로 쓰지 않는다. ES2023판의 ToUint8Clamp는 문장이 다르지만 결과는 같다(+∞ → 255 포함). 본문은 ES2026판 이름을 쓰고 simplifications에 옛 이름을 한 줄로 밝힌다.
- 기존 페이지:
  - bigint(276): meta.ts:140 "BigInt 리터럴의 문법 오류(1.5n 등), toString(radix)·toLocaleString, BigInt64Array·DataView, 성능과 내부 표현은 다루지 않습니다. JSON.stringify가 BigInt에서 던지는 TypeError는 JSON 개념에서 다룹니다." → BigInt64Array만 연결(작업 6). bigint concept.test에 related 정확 일치 단언 없음(grep 0건).
  - 연결하지 않는 미룸: structured-clone meta.ts:124(복제 동작 — 새 페이지가 다루지 않음), iterable-for-of meta.ts:111(이터레이터 — 다루지 않음), property-order meta.ts:76·77(사용자 결정), type-checking content.mdx:221·meta.ts:114(태그 — 다루지 않음), number-limits meta.ts:71(비트 패턴 — 다루지 않음).
  - 본문 링크 대상(앞 순서, "보았습니다"): number-type(50, Number가 배정밀도), number-pitfalls(275, 0.1과 roundTiesToEven), bigint(276), math(278, Math.round의 가운데 규칙), array-index-length(260, 배열의 인덱스 대입과 length), array-like-objects(274, 빌려 쓴 배열 메서드), array-subclass(273, 배열의 ArraySpeciesCreate만 다룸 — 링크 문장은 작업 2의 문안).
- 장 순서: order 279(math 278 뒤). 예제가 쓰는 문법은 `var`·`function` 식·`try…catch`(simplifications, error-handling 470)·`**`(BigInt, bigint 276)·`Array.prototype.map.call`(array-like-objects 274)·`instanceof`(prototype-chain 170)·`Object.keys`·`.join(`. `JSON`(json 뒤 순서)·`...`·`for...of`·배열 리터럴을 TypedArray 생성자에 넘기는 것(이터레이터, iterable-for-of 310 뒤 순서) 0건. `=>`·`for`·`while`은 장 순서 문제는 아니지만 예제 형식을 맞추려고 쓰지 않는다.
- 순위: order < 279인 개념 54개 → 55번째/102. 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(101→102), `app/components/concept/ConceptPager.test.tsx`(1/102, 102/102), `tests/e2e/navigation.spec.ts`(`toHaveCount(101)` :113·:184 →102, :121 '102번째', 모든 `/ 101`(75건)→`/ 102`, N≥55 +1, math 블록(:537~)의 다음 href와 regexp-lastindex 블록(:551~)의 이전 href를 새 경로로, 사이에 새 블록(55 / 102), '객체' 검색 순위 배열(:135-160)의 55 이상 `63·64·66·69·70·85·86·94·97`을 +1·개수 24 그대로), `tests/e2e/responsive.spec.ts`(:2222 `toHaveCount(101)`→102, 새 케이스),  `tests/e2e/helpers.ts`(TYPED_ARRAY_PATH), `tests/e2e/a11y.spec.ts`(새 케이스, 이름 "개념 페이지: TypedArray"), `tests/build/build-output.test.ts`(새 describe), `docs/content-guide.md` 목록 끝.
- 빌드 검사 `firstProseLine`: 첫 본문 줄에 `[…](…)` 모양 코드·`_`·`*` 금지.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈. 동작 원리 h3:
  1. TypedArray는 ArrayBuffer의 바이트를 요소 타입으로 읽고 쓰는 뷰다(생성자 표: 요소 크기·변환 연산, `new Uint8Array(n)` 꼴은 요소 n개(n × 요소 크기 바이트)의 버퍼를 0으로 채워 만듦, 책 범위 밖이라는 한 줄)
  2. 대입한 값은 먼저 숫자로 바뀐 뒤 요소 타입의 범위로 감싼다(TypedArraySetElement의 ToNumber, ToUint8·ToInt8 — "2^8으로 나눈 나머지"는 수학적 modulo라 0~255라고 밝히고, JS `%`(-1 % 256 → -1)와 다르다고 쓴다. 1.9 → 1은 truncate, `'7'` → 7은 ToNumber)
  3. Uint8ClampedArray는 0~255로 자르고 가운데는 짝수 쪽으로 반올림한다(ToUint8Clamp와 Note, math의 Math.round 링크, number-pitfalls의 roundTiesToEven 링크, Infinity → 255·NaN → 0)
  4. Float32Array는 binary32로 반올림해 저장한다(Number는 binary64 — number-type 링크, 0.1의 저장 값 — number-pitfalls 링크, Float64Array는 그대로)
  5. BigInt64Array는 값을 ToBigInt로 바꾼다(Number면 TypeError, 2^63은 ToBigInt64로 -2^63, bigint 링크)
  6. 유효한 정수 인덱스가 아닌 숫자 키에 직접 대입하면 아무것도 저장되지 않는다(숫자 키 = Number를 문자열로 바꾼 모양과 정확히 같은 키와 문자열 '-0'(CanonicalNumericIndexString). [[Set]]이 TypedArraySetElement로 보내고 Note대로 효과가 없음. 범위 밖이어도 값 변환은 일어남(예제 3 셋째 줄) — 단계는 명세에서 변환이 인덱스 검사보다 앞에 놓여 있다고만 쓰고 예제가 순서를 가른다고 쓰지 않음. 값 변환이 오류 없이 끝나면 [[Set]]이 true라 strict mode에서도 오류가 없고, `big[5] = 1`처럼 변환이 던지면 범위 밖이어도 TypeError(확인용 코드). 배열과의 대조 — array-index-length 링크. `'01'`처럼 정확히 같은 모양이 아닌 키는 보통 프로퍼티, 문자열 키 `'-0'`은 저장 안 됨, `u[-0]`은 키가 `'0'`(확인용 코드). `Object.keys`는 '-1' 키가 생기지 않았다는 증거로만, 키 목록 순서는 설명하지 않음)
  7. 같은 ArrayBuffer를 보는 뷰는 바이트를 공유한다(byteOffset, `buffer`, subarray는 같은 버퍼·slice는 새 버퍼, 여러 바이트 요소를 섞어 읽으면 바이트 순서가 드러나는데 그 순서는 구현이 정하므로 다루지 않음)
  8. TypedArray는 배열이 아니다(IsArray, push·pop·splice 같은 길이를 바꾸는 메서드가 없음 — 대입이나 메서드로는 길이를 바꿀 수 없고, 고정 길이 ArrayBuffer를 보는 TypedArray는 만들 때 길이가 정해짐. map은 species를 바꾸지 않았으면 같은 타입 → 결과에도 대입 변환. 링크 문안: "결과를 만들 생성자를 `constructor`와 `Symbol.species`로 고르는 방식은 배열의 경우를 [내장 생성자 상속](/concepts/array-subclass)에서 보았습니다. TypedArray의 `map`은 같은 요소 타입을 기본값으로 하는 별도 연산(TypedArraySpeciesCreate)을 씁니다." Array.prototype.map.call은 ArraySpeciesCreate가 배열을 만듦 — array-like-objects 링크)
  9. 변환 정리표
  10. 이 페이지가 다루지 않는 것
- 변환 정리표(인라인 JSX, aria-label "요소 타입별 변환 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 머리 `요소 타입 | 변환 | 256 | -1 | 1.5 | 2.5 | 0.1 | NaN | Infinity`, 2절 칸 값 그대로 5행. 첫 칸은 생성자 이름만(`Uint8Array` 등), 둘째 칸은 변환 이름. 머리에 결과·출력이 없어 result-tables 대조 대상이 아니므로 concept.test가 `tableBody(mdx, 머리 9칸)`(tests/helpers/expression-tables.ts)로 본문 표를 읽어 행의 생성자와 열의 값으로 탐침을 만들어 칸과 대조한다(기대값을 따로 하드코딩하지 않음). 정리표 위 한 문장으로 칸 값은 확인용 코드(`t[0] = 값` 뒤 `t[0]`)로 확인했다고 밝힘. 표 아래에 BigInt64Array는 모든 값이 TypeError라는 문장)
- 오답 모델은 concept.test에서 runExample로 실행. 퀴즈 선택지 = 정답 + 모델 출력(예제 1·4는 5개, 2·5는 4개, 3은 3개). 선택지와 결과 표의 줄 이음은 set-prototype-of와 같은 ` / `. 정답 위치는 퀴즈 1~5에서 3·1·2·4·2번째(1부터).
- 흔한 오해 3개:
  ① "Uint8Array에 256을 넣으면 255로 잘린다"(정정: 자르는 것은 Uint8ClampedArray뿐, Uint8Array는 0~255로 감싸 0(예제 1, 모델 B))
  ② "TypedArray도 배열처럼 범위 밖 인덱스에 대입하면 늘어난다"(정정: 대입으로는 길이가 바뀌지 않고 저장도 '-1' 같은 프로퍼티 생성도 없으며, 값 변환은 일어남(예제 3, 모델 A·B))
  ③ "slice와 subarray는 같다"(정정: subarray는 같은 버퍼를 보는 뷰, slice는 복사(예제 4, 모델 B·C))
- 버린 대안: 여러 바이트 요소로 공유를 보이는 예제(`Uint32Array`로 쓰고 `Uint8Array`로 읽기 — 바이트 순서가 구현에 달림), DataView(사용자 범위 밖), `JSON.stringify(u)`(json 뒤 순서), 스프레드·`Array.from`·`for...of`(이터레이터 뒤 순서), `u.length = 5`(sloppy 무시·strict TypeError로 갈림), `Object.prototype[3]`이 TypedArray 인덱스 읽기에 안 보이는 것(범위 확대), 시뮬레이터.

## 4. 변경 파일
- 추가: `app/concepts/typed-array/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 5개)
- 수정(연결): bigint meta.ts:140·related
- 수정(순위·등록): 2절 순위 목록
- 마무리 때: 이 계획 문서, 로드맵 9 문서 4번 행 상태
- 변경하지 않음: 공통 코드, structured-clone·iterable-for-of·property-order·type-checking·number-limits

## 5. 위험 요소
- "나머지" 오해 → 본문·summary·goals에 "나머지"를 쓰면 0~255로 감싼다는 것과 JS `%`와 다르다는 것을 같은 문단에 — 작업 1·2
- 범위 밖 규칙 일반화 → "모든 숫자 키"·"모든 대입이 strict에서 오류 없음" 금지, 정규 숫자 키로 한정, `length` 대입은 다루지 않음 — 작업 2·4
- 순서 주장 → 예제 3 셋째 줄은 "범위 밖이어도 변환은 일어난다"의 증거로만. 변환이 인덱스 검사보다 앞이라는 것은 명세 단계 배치로만 쓰고 예제가 가른다고 쓰지 않음 — 작업 2·3
- strict 일반화 → "값 변환이 오류 없이 끝나면" 한정, `big[5] = 1` 반례 확인용 코드 — 작업 2·4
- 길이 → 한정 없는 "길이 고정"·"길이가 고정" 0건(고정 길이 버퍼 한정 문장만) — 작업 2·4
- `-0` → 문자열 키 `'-0'`과 `u[-0]`을 구분 — 작업 2·4
- species → "map 결과는 같은 타입"에 species를 바꾸지 않았을 때라는 한정, array-subclass는 배열의 경우로만 링크 — 작업 2
- 바이트 순서 → 예제·확인용 코드 모두 1바이트 요소 뷰로 공유 — 작업 1
- 판 차이 → ES2026판 이름 + simplifications에 옛 이름, 새 판 기능은 판을 밝혀 제외 — 작업 1·2
- 키 목록 → `Object.keys`는 "프로퍼티가 생기지 않았다"는 증거로만, [[OwnPropertyKeys]] 순서 서술 금지(사용자 결정) — 작업 2
- 장 순서·형식 → 예제에 `=>`·`\b(for|while)\b`·`JSON`·`\.\.\.`·TypedArray 생성자에 배열 리터럴(`Array\(\[`) 0건 단언 — 작업 4
- 줄별 증거 범위 → SAME_AS_ANSWER와 "줄 안의 증거 범위"를 결과와 이유에 — 작업 3·4
- '객체' 검색 → title·summary·tags에 '객체' 없음 — 작업 1·4
- 첫 본문 줄 → `firstProseLine` 조건 — 작업 2
- 순위 누락 → 순위 파일 grep + 블록 대조 + ConceptPager 마지막 줄 메인 확인 — 작업 5
- reviewedAt 단언 금지, MDX `{`·`}` 백틱, 표 칸 `<` 금지, 퀴즈 explanation 큰따옴표 금지, 독자용 본문에 eval·"테스트" 금지, 출력 숫자열을 "가장 짧은 표기"라 단정하지 않음 — 작업 2·3·4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "typed-array|TypedArray|홈 학습 순서 보기"`(bigint는 meta만 바뀌므로 페이지 e2e 불필요).
- 브라우저(dev 재시작 후 `/concepts/typed-array`): (1) '학습 순서 55 / 102', 이전 math·다음 regexp-lastindex (2) 결과 표 5행, 정리표 5행 9열 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) bigint 페이지의 simplifications에 새 문장.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개와 meta
- 대상: `examples/*.js`(scratchpad `ta/ex/` 원본 = 부록), `meta.ts`, `route.tsx`
- 변경: slug typed-array, title "TypedArray: Uint8Array에 256을 넣으면 왜 0일까", category objects, order 279, reviewedAt null, summary(159자, 그대로): "TypedArray에 대입한 값은 숫자로 바뀐 뒤 요소 타입에 맞게 저장됩니다. Uint8Array는 256을 0, -1을 255로 감싸고 Uint8ClampedArray는 0~255로 자릅니다. 범위 밖 인덱스에는 저장되지 않고 같은 ArrayBuffer의 뷰는 바이트를 공유합니다." goals(그대로, 백틱 없음): ① "TypedArray에 대입한 값이 먼저 ToNumber(BigInt64Array는 ToBigInt)로 바뀐 뒤 요소 타입의 변환(ToUint8, ToUint8Clamp, ToInt8, binary32 반올림, ToBigInt64)을 거쳐 저장된다는 것을 설명하고, 256, -1, 1.5, 2.5, 0.1을 대입한 결과를 예측할 수 있다." ② "길이가 2인 TypedArray에 5나 -1 같은 숫자 키로 직접 대입하면 값 변환은 일어나지만 아무것도 저장되지 않고 length도 그대로라는 것을 배열과 비교해 예측할 수 있다." ③ "같은 ArrayBuffer를 보는 TypedArray들이 바이트를 공유하고, subarray는 같은 버퍼를 보는 뷰를, slice는 새 버퍼에 복사한 TypedArray를 만든다는 것을 구별할 수 있다." ④ "TypedArray가 Array exotic object가 아니라서 Array.isArray가 false이고 push가 없으며, species를 바꾸지 않은 map은 같은 요소 타입의 TypedArray를 만들어 결과에도 대입 변환이 적용된다는 것을 예측할 수 있다." tags(TypedArray, Uint8Array, Uint8ClampedArray, Int8Array, Float32Array, BigInt64Array, ArrayBuffer, subarray, 오버플로, 바이트), prerequisites(number-type, number-pitfalls, array-index-length, array-like-objects), examples 5개, simplifications(try…catch는 try/catch/finally 개념, console 호스트, vm 스크립트·5개 모두 'use strict';를 붙여도 출력이 같음, 책 범위 밖, ES2024판의 resizable ArrayBuffer·transfer(resizable 버퍼를 보는 길이 추적 TypedArray는 버퍼 크기에 따라 length가 바뀜)와 ES2025판의 Float16Array와 ES2026판의 Uint8Array.fromBase64 등은 다루지 않음, SharedArrayBuffer·Atomics·DataView·detached 버퍼는 다루지 않음, 여러 바이트 요소의 바이트 순서는 구현이 정해 다루지 않음, length 대입·이터레이터·서브클래싱·Symbol.toStringTag는 다루지 않음, 키 목록 순서는 다루지 않음, 연산 이름은 ES2026판 기준이며 ES2023판까지는 Integer-Indexed exotic object·IntegerIndexedElementSet, ES2024판부터 TypedArray·TypedArraySetElement, 상속한 객체를 통한 대입(Receiver가 다를 때)은 다루지 않음, TypedArray 생성자에 배열·이터러블을 넘기는 형태는 다루지 않음, 정리표 칸은 확인용 코드로 확인), references(TypedArraySetElement `sec-typedarraysetelement`, TypedArray [[Set]] `sec-typedarray-set`, IsValidIntegerIndex `sec-isvalidintegerindex`, ToUint8 `sec-touint8`, ToUint8Clamp `sec-touint8clamp`, ToInt8 `sec-toint8`, NumericToRawBytes `sec-numerictorawbytes`, ToBigInt `sec-tobigint`, The TypedArray Constructors `table-the-typedarray-constructors`, %TypedArray%.prototype.subarray·slice·map, TypedArraySpeciesCreate `typedarray-species-create`, IsArray `sec-isarray`, MDN TypedArray·Uint8ClampedArray·ArrayBuffer — 라벨에 절 번호 없음), related(number-type, number-pitfalls, bigint, math, array-index-length, array-like-objects, array-subclass, error-handling).
- 완료 조건: `npx vitest run tests/examples.test.ts -t typed-array` 5개 통과, 예제가 원본과 cmp 일치, content-integrity 통과.
### 2. 본문 content.mdx
- 변경: 3절 h3 1~10, 필수 h2, 링크는 3절 목록(모두 앞 순서, "보았습니다").
- 완료 조건: content-integrity·result-tables 통과, 5절 금지 문장 0건(직접 확인), 명세 절 번호 0건, firstProseLine 조건, `test:build` 통과.
### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 변경: 퀴즈 5개, 결과 표 5행, 정리표 5행(2절 칸 값 그대로), 결과와 이유(SAME_AS_ANSWER와 줄 안의 증거 범위), 흔한 오해 3개(3절).
- 완료 조건: result-tables 통과, 퀴즈 answer = expectedOutput 연결 문자열, 오답 = 모델 출력 집합.
### 4. concept.test.ts
- 변경: 모델(2절, 치환 횟수 단언), runExample 대조, SAME_AS_ANSWER, 퀴즈 선택지, strict 접두 5개 동일, 예제에 `=>`·`\b(for|while)\b`·`JSON`·`\.\.\.`·`Array\(\[` 0건, 예제 4가 `Uint8Array` 외 TypedArray 생성자를 쓰지 않음(바이트 순서 무관), mdx·simplifications에 `\beval\b` 0건, 정리표 5행·칸마다 탐침 식 runExample 대조, BigInt64Array 7값 TypeError, 확인용 코드(`'01'`·`1.5`·`'-0'`·`NaN`·`u[-0]`·`'0x1F'`·`big[5] = 1`) 대조, 본문에 한정 없는 "길이 고정"·"길이가 고정" 0건, 결과 표 5행, title·summary·tags '객체' 없음, goals 백틱 없음, bigint 연결 문장·related. reviewedAt 단언 없음.
- 완료 조건: `npx vitest run app/concepts/typed-array` 통과.
### 5. 순위·등록
- 완료 조건: 순위 파일(responsive.spec.ts 포함)에 `/ 101`·`101번째`·`toHaveCount(101)`·`toBe(101)` 0건, '객체' 순위 배열이 원본 55 이상 +1, navigation `학습 순서 N`이 원본 N≥55 +1과 같음(스크립트 대조), ConceptPager `102 / 102`(메인 확인), 새 블록과 이웃 href.
### 6. 연결
- bigint meta.ts:140 "…, toString(radix)·toLocaleString, BigInt64Array·DataView, 성능과 내부 표현은 다루지 않습니다. JSON.stringify가 …" → "…, toString(radix)·toLocaleString, DataView, 성능과 내부 표현은 다루지 않습니다. BigInt64Array는 TypedArray 개념에서 다룹니다. JSON.stringify가 …" / related에 'typed-array'.
- 완료 조건: bigint 테스트·content-integrity 통과, diff가 위 문장·related뿐.
### 7. 전체 검증과 브라우저 확인

## 변경 이력

- 2026-12-07 (리뷰 지적): Opus M1로 goals[3]의 map 조건을 "species를 바꾸지 않은"에서 "constructor와 Symbol.species를 바꾸지 않은"으로 바꿈 — 작업 1·2.
- 2026-12-07 (사용자 검토 Low 5건): 링크가 가리키는 초안의 ToUint8 등 재작성(ToIntegerOrInfinity·ToFixedSizeInteger)을 simplifications에 밝힘, Float32 범위 초과(최댓값 근처는 최댓값, 경계를 넘으면 ±Infinity — number-limits 링크·related 추가), 전역 `TypedArray` 바인딩 없음, 흔한 오해 ② 문장, 변환 연산 범위(부동소수점만 없음)와 h3 제목을 "Uint8Array와 Int8Array는…"으로(정수 타입인 Uint8ClampedArray는 자르므로 제안 문구 "정수 요소 타입"에서 좁힘) — 작업 1·2·4.
- 2026-12-07 (사용자 재검토 Low 4건): simplifications의 초안 문장을 ToBigInt64는 ToBigInt와 ToFixedSizeInteger로 구분, %TypedArray%를 "생성자 함수 자신의 [[Prototype]](Uint8Array.prototype이 아님)"으로, Float32 경계는 "닿거나 넘으면"(경계값 3.4028235677973366e38 = 2^128 − 2^103이 Infinity, 바로 아래는 최댓값 — number-limits의 '가운데를 포함해'와 일치), "예제 1이 이 세 요소 타입"을 "이 두 타입과 다음 절의 Uint8ClampedArray"로 — 작업 1·2·4.

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)
(scratchpad `ta/ex/*.js`와 같음)

#### integer-conversion.js
```js
var u8 = new Uint8Array(4);
u8[0] = 256;
u8[1] = -1;
u8[2] = 1.9;
u8[3] = '7';
console.log(u8.join(','));
var c8 = new Uint8ClampedArray(4);
c8[0] = 256;
c8[1] = -1;
c8[2] = 1.5;
c8[3] = 2.5;
console.log(c8.join(','));
var i8 = new Int8Array(2);
i8[0] = 200;
i8[1] = 128;
console.log(i8.join(','));
```

#### float-bigint.js
```js
var f32 = new Float32Array(1);
f32[0] = 0.1;
console.log(f32[0], f32[0] === 0.1);
var f64 = new Float64Array(1);
f64[0] = 0.1;
console.log(f64[0] === 0.1);
var big = new BigInt64Array(1);
try {
  big[0] = 1;
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
big[0] = 2n ** 63n;
console.log(String(big[0]));
```

#### out-of-range.js
```js
var u = new Uint8Array(2);
u[5] = 9;
u[-1] = 9;
console.log(u[5], u[-1], u.length, Object.keys(u).join(','));
var arr = [0, 0];
arr[5] = 9;
arr[-1] = 9;
console.log(arr[5], arr[-1], arr.length, Object.keys(arr).join(','));
var calls = 0;
u[7] = { valueOf: function () { calls++; return 1; } };
console.log(calls, u.length);
```

#### shared-buffer.js
```js
var buf = new ArrayBuffer(4);
var a = new Uint8Array(buf);
var b = new Uint8Array(buf, 2);
a[2] = 7;
console.log(b[0], b.length, a.buffer === b.buffer);
var sub = a.subarray(1, 3);
var copy = a.slice(1, 3);
a[1] = 5;
console.log(sub[0], copy[0], sub.buffer === buf, copy.buffer === buf);
```

#### not-an-array.js
```js
var v = new Uint8Array(2);
v[1] = 255;
console.log(Array.isArray(v), typeof v.push, v.length);
var doubled = v.map(function (x) { return x * 200; });
console.log(doubled.join(','), doubled instanceof Uint8Array);
var plain = Array.prototype.map.call(v, function (x) { return x * 200; });
console.log(plain.join(','), Array.isArray(plain));
```

## 구현 진행

- baseline (2026-12-07, `70fc034`): lint 0 / format:check 0 / typecheck 0 / `npm test` 215 files·8434 passed / test:build 미실행(직전 커밋 70fc034에서 783 passed)
- [x] 1~4. 개념 폴더(예제 5개 cmp 일치, meta, 본문, concept.test 52개) — vitest typed-array·examples·content-integrity·result-tables 통과. 메인이 본문을 읽고 세 곳 수정: 도입부 0.1 저장 값의 링크 대상을 number-type으로(number-type content.mdx:13이 다룸), "길이를 바꾸거나 새로 만드는 배열 메서드가 없다"(slice·map도 새로 만듦 — 과잉 일반화)를 "길이를 바꾸는 push·pop·shift·unshift·splice와 배열을 이어 붙이는 concat"으로, ToUint8Clamp와 roundTiesToEven을 "같은 방식"에서 "가운데에서 짝수 쪽을 고른다는 점은 같다"로.
- [x] 5. 순위·등록 — navigation 원본 75건 대비 N≥55 +1 스크립트 대조 true, 새 블록 55 / 102, ConceptPager 102 / 102, '객체' 순위 배열 갱신, responsive :2222.
- [x] 6. bigint 연결 — meta.ts:140 문장과 related만.
- [x] 7. 전체 검증 — lint 0·format 0·typecheck 0, `npm test` 216 files·8509 passed, test:build 790 passed, e2e navigation 16 passed·`-g "typed-array|TypedArray|홈 학습 순서 보기"` 8 passed. 브라우저(dev 재시작): 학습 순서 55 / 102, 이웃 math·regexp-lastindex, 정리표 5행 9열·결과 표 5행, 퀴즈 1 오답 피드백, 375px scrollWidth 375, 콘솔 오류 0, bigint simplifications 새 문장.
- Opus 명세 검토: Critical 0 · High 1 · Medium 3 · Low 7, 전부 반영 → H1 `Math.round(2.5)`를 math로 링크(math 페이지에 2.5 없음 — number-pitfalls content.mdx:22가 다룸) → Math는 1.5로 본 +∞ 쪽 규칙만, 2.5는 숫자의 함정으로. M1 map 조건을 "constructor와 Symbol.species를 바꾸지 않았다면"으로(본문·goals[3]·퀴즈 5 해설, 2026-12-07 goals 문안 변경). M2 길이 문장을 "TypedArray에 대입하거나 자신의 메서드를 불러서는"으로 좁히고 detach 제외. M3 예제 5 모델 A 이름을 "보통 배열"로. L: 예제 3 모델 A 이름, 생성자 표 설명(변환 연산은 정수 타입만), roundTiesToEven 비유에 "짝수는 정수 자체", Note "대부분의", 옛 판 범위를 ES2023으로 한정, subarray·slice에도 species 조건(본문 문장+simplification), IsArray의 Proxy, byteOffset 길이는 1바이트 요소 한정+RangeError 확인용 코드. 재검증 vitest 4 files·2458 passed, lint·format·typecheck 0.
- critical-code-review: Critical·High 0. Low 1(navigation 새 블록이 경로 상수 대신 문자열 — 동작 영향 없음, 남김).
- 사용자 검토 Low 5건 반영(변경 이력) — 확인용 코드 6개 추가(Float32 3·TypedArray 이름 3), 재검증 vitest 4 files·2460 passed, lint·format·typecheck 0, test:build 790 passed, e2e `-g` 8 passed.
- 사용자 재검토 Low 4건 반영(메인 직접 수정, 문장 4곳과 확인용 코드 3개) — vitest 4 files·2460 passed, lint·format·typecheck 0, test:build 790 passed.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(새 폴더 9개 파일, bigint 연결 1곳, 순위·등록 8개 파일, reviewedAt 2026-12-07).
- 달라진 점(변경 이력):
  - Opus M1로 goals[3]의 map 조건을 "constructor와 Symbol.species를 바꾸지 않은"으로 바꿨다.
  - 사용자 검토 5건과 재검토 4건으로 다음을 더하거나 고쳤다.
    - Float32 범위 초과 문단과 number-limits 링크·related를 더했다.
    - 전역 `TypedArray` 이름이 없다는 문장과 %TypedArray%를 얻는 법을 넣었다.
    - 초안의 변환 연산 재작성을 simplifications에 적었다.
    - 정수 요소 타입을 다룬 h3의 제목을 "Uint8Array와 Int8Array는…"으로 바꿨다.
  - 확인용 코드는 계획보다 늘었다(요소 크기, 0 채움, `-1 % 256`, `Math.round(2.5)`, 프로토타입 메서드 목록, RangeError, Float32 경계 5개, TypedArray 이름 4개). 모두 concept.test가 실행한다.

### 코드 리뷰
- Opus 명세 검토 High 1·Medium 3·Low 7과 사용자 검토 Low 9건을 모두 반영했다.
- critical-code-review는 Critical·High 0건이다.
- 남긴 Low 1건: navigation e2e의 새 블록이 경로 상수 대신 문자열을 쓴다(동작 영향 없음).

### 후속 작업
- [ ] (선택) navigation.spec.ts의 typed-array 블록을 `TYPED_ARRAY_PATH` 상수로 바꾸기
- [ ] (선택) structured-clone·iterable-for-of의 typed array 미룸 문장은 새 페이지가 다루지 않는 하위 주제(복제·이터레이터)라 그대로 둠 — 그 주제를 다루는 페이지가 생기면 연결

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 3 셋째 줄(`valueOf` 호출 수)을 "값 변환이 인덱스 검사보다 먼저"의 증거로 쓰지 않고 "범위 밖이어도 값 변환은 일어난다"의 증거로만 썼다.
  - "인덱스를 먼저 검사하고, 무효여도 변환은 한다" 모델도 출력이 `1 2`로 같다.
  - 순서는 변환 도중 버퍼 길이를 바꿔야 관찰되는데, 그 방법(resize·transfer)은 ES2024판 기능이라 제외했다.
  - 순서는 명세의 단계 배치로만 쓴다(계획 Critic HIGH 1).
- [Claude 판단] "값 변환이 오류 없이 끝나면 strict mode에서도 오류가 없다"로 한정하고, `big[5] = 1` TypeError를 반례로 넣었다. TypedArraySetElement는 ToBigInt/ToNumber를 `?`로 먼저 부르므로, 변환이 던지면 범위 밖이어도 예외가 난다(계획 Critic HIGH 2).
- [Claude 판단] 예제 3 첫 줄의 `Object.keys`는 '-1' 키가 없다는 것과 length만 보여 준다고 썼다. [[OwnPropertyKeys]]는 length 미만 인덱스와 "정수 인덱스가 아닌" 문자열 키만 나열하므로, '5'는 있어도 목록에 나오지 않는다. 그래서 '5'에 저장되지 않았다는 근거는 [[Set]]의 명세다(계획 Architect MEDIUM).
- [Claude 판단] "길이 고정"을 한정 없이 쓰지 않았다. ES2024판부터 resizable 버퍼를 보는 TypedArray는 길이가 바뀌고, transfer로 detach되면 0이 된다. 본문은 "TypedArray에 대입하거나 자신의 메서드를 불러서는 길이가 바뀌지 않는다, 고정 길이 버퍼를 보면 만들 때 정해진다"로 썼다(계획 Architect HIGH, Opus M2).
- [Claude 판단] Math 링크를 1.5(+∞ 쪽 규칙)로 좁히고, `Math.round(2.5)`는 숫자의 함정으로 링크했다. math 페이지에는 2.5가 없고 number-pitfalls content.mdx:22에 있다(Opus H1).
- [Claude 판단] 사용자 검토의 h3 제목 제안 "정수 요소 타입은…"을 "Uint8Array와 Int8Array는…"으로 좁혔다. Uint8ClampedArray도 정수 타입인데 감싸지 않고 자르기 때문이다. Float32 범위 초과도 제안("넘으면 ±Infinity")보다 좁혀 "가까우면 최댓값, 경계(가운데)에 닿거나 넘으면 Infinity"로 썼다.
- BigInt64Array를 포함하고 bigint의 미룸 문장 중 BigInt64Array만 연결, property-order는 연결하지 않음 — 계획 때 사용자 결정.

#### 배경지식
- TypedArray에 `u[k] = v`로 대입하면 [[Set]]이 동작한다.
  - 키가 정규 숫자 문자열(CanonicalNumericIndexString이 undefined가 아님 — Number를 문자열로 바꾼 모양과 같은 키와 '-0', 'NaN' 포함)이고 Receiver가 그 TypedArray면 TypedArraySetElement로 간다.
  - TypedArraySetElement는 값을 ToNumber(BigInt 타입은 ToBigInt)로 바꾼 뒤, IsValidIntegerIndex가 true일 때만 버퍼에 쓴다.
  - [[Set]]은 어느 경우든 true를 돌려준다.
- 정수 변환은 두 가지다.
  - ToUint8·ToInt8·ToUint16은 truncate 뒤 수학적 modulo(0 이상)다. JS `%`(부호가 왼쪽을 따름)와 다르다.
  - ToUint8Clamp는 0~255로 자르고 가운데는 짝수 정수 쪽으로 반올림한다. Math.round의 round half up과 다르다.
- Float32는 NumericToRawBytes가 binary32로 roundTiesToEven 변환한다. 최댓값 (2^24 − 1) × 2^104과 2^128의 가운데(2^128 − 2^103) 이상이면 Infinity다.
- 버퍼 공유와 결과 생성은 다음과 같다.
  - subarray는 같은 ArrayBuffer로, slice는 새 버퍼로 TypedArraySpeciesCreate를 부른다.
  - map도 TypedArraySpeciesCreate로 만들고 결과에 Set하므로 변환이 적용된다. Array.prototype.map은 IsArray가 false인 this에서 ArrayCreate를 쓴다.
- 판 차이:
  - ES2023판은 Integer-Indexed exotic object·IntegerIndexedElementSet, ES2024판부터 TypedArray·TypedArraySetElement라고 부른다.
  - 최신 초안은 ToUint8 등을 ToIntegerOrInfinity·ToFixedSizeInteger로 다시 썼지만 결과는 같다.

#### 확인 질문
1. 예제 3 셋째 줄에서 `calls`가 1인 것으로 "ToNumber가 인덱스 검사보다 먼저"라고 쓰면 왜 틀리나?
   <details><summary>답</summary>"인덱스를 먼저 검사하고 무효여도 변환은 한다"는 모델도 출력이 같아서 순서를 가르지 못한다. 출력이 보이는 것은 "범위 밖이어도 변환은 일어난다"뿐이다. 순서는 변환 중 버퍼 길이를 바꿔야 관찰되는데, 그 방법은 ES2024판의 resize·transfer라 제외했다(계획 2절 줄 안의 증거 범위, content.mdx 예제 3 결과와 이유).</details>
2. "TypedArray의 범위 밖 대입은 strict mode에서도 오류가 없다"를 한정 없이 쓰면 이 페이지 안의 어떤 반례에 걸리나?
   <details><summary>답</summary>길이 1인 BigInt64Array의 `big[5] = 1`이다. ToBigInt가 Number를 거부해 인덱스를 보기 전에 TypeError가 난다. 그래서 "값 변환이 오류 없이 끝나면"으로 한정했다(content.mdx 범위 밖 숫자 키 절, concept.test 확인용 코드).</details>
3. 예제 3의 `Object.keys(u)`가 `0,1`인 것은 키 '5'에 아무것도 저장되지 않았다는 증거가 되나?
   <details><summary>답</summary>안 된다. [[OwnPropertyKeys]]는 length 미만 인덱스와 정수 인덱스가 아닌 문자열 키만 나열하므로, '5'는 있어도 나오지 않는다. `u[5]`가 undefined인 것도 [[Get]]이 정규 숫자 키를 항상 요소 읽기로 보내기 때문이다. 출력이 보이는 것은 '-1' 키가 없다는 것과 length 2이고, '5'의 근거는 [[Set]]의 명세다(계획 2절, content.mdx 예제 3).</details>
4. 절 제목을 "정수 요소 타입은 값을 숫자로 바꾼 뒤 범위로 감싼다"로 쓰면 무엇이 틀리나?
   <details><summary>답</summary>Uint8ClampedArray도 정수 요소 타입이지만 감싸지 않고 0~255로 자른다(256 → 255). 그래서 "Uint8Array와 Int8Array는…"으로 좁혔다(변경 이력 사용자 검토, content.mdx h3).</details>
5. `Float32Array`에 `3.4028235e38`과 `3.4028235677973366e38`을 넣으면 결과가 왜 다른가?
   <details><summary>답</summary>앞의 값은 binary32 최댓값 (2^24 − 1) × 2^104과 2^128 사이의 가운데보다 작아서 최댓값으로 반올림된다. 뒤의 값은 정확히 가운데(2^128 − 2^103)라, roundTiesToEven이 짝수로 치는 2^128 쪽, 곧 Infinity를 고른다(content.mdx Float32 절, concept.test 확인용 코드, number-limits의 MAX_VALUE 경계와 같은 원리).</details>
