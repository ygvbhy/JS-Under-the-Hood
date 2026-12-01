# 연산자 우선순위와 평가 순서(operator-precedence) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-01
- 기준: `main` @ `8ff708d` (작업 트리에 로드맵 7 문서 `.claude/plans/concept-roadmap-extras-7.md`만 미커밋)

## 0. 요약
- 목적: "연산자 우선순위와 평가 순서: 곱셈이 먼저 묶이는데 왜 왼쪽 피연산자가 먼저 평가될까"를 묻는 `operator-precedence` 페이지를 추가한다(order 75, 학습 순서 12번째/89, ecmascript, category fundamentals). 묶음(문법)·피연산자 평가(왼쪽부터)·연산 적용(안쪽 묶음부터)이 서로 다른 규칙이라는 것을 쉼표 연산자로 기록한 평가 순서로 보인다.
- 범위: 새 개념 폴더(ecmascript 예제 7개, 퀴즈 7개, 결과 표 7행, 정리표 9행×4열, 흔한 오해 4개, 시뮬레이터 없음)와 연결 1개 페이지(expressions-statements simplifications·related), 12번째 이후 순위 +1, e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: 피연산자 평가 순서와 연산 적용 순서를 섞어 "곱셈은 먼저 계산되지 않는다"처럼 틀린 일반화를 가르치는 것, "단항 연산자" 범위(`++`·`--`는 `**` 왼쪽에 올 수 있음), `increment-decrement`와의 중복.
- 복잡도: 중간 · Consensus: 수행 2회(1차 Architect REVISE: HIGH 1·MEDIUM 4·LOW 6, Critic REVISE: HIGH 2·MEDIUM 4·LOW 5 → 평가/적용 구분 문장과 h3·Callout 문구, 단항 연산자 범위 한정과 `++a ** 2`, 금지 구절을 틀린 주장 자체로 좁힘, grouping r2 숫자 변경, compound A2 전체 모델, 단순 대입 객체 예제 추가, 정리표·summary·goals·simplifications 고정, 누락된 순위 2곳 / 2차 Architect MEDIUM 1·LOW 2, Critic HIGH 1·MEDIUM 1·LOW 4 → 연산 적용 문장을 산술 연산으로 한정, 정리표 두 열을 "평가와 적용 순서" 한 열로 합침, 단항 `-`를 연산으로 표기, 대입이 왼쪽 값을 읽지 않는다는 것은 명세 근거로만, 단항 연산자는 예시 목록, T2를 SyntaxError 모델로, 기록 대조 규칙·region 이름 고정)
- 미확정: 없음(2026-12-01 사용자 결정: order 75, 쉼표 연산자로 기록, 표 + 퀴즈, 제목 "먼저 평가될까"로 변경, 단순 대입 객체 예제 추가)

## 1. 요구사항
- 요구사항
  - 로드맵 7 1번의 주장을 실행 결과로 보인다: 곱셈이 먼저 묶여도 피연산자는 왼쪽부터 평가(연산 적용은 안쪽부터), `**`는 오른쪽부터 묶이지만 피연산자 평가는 왼쪽부터, 증감 연산자를 뺀 단항 연산자를 괄호 없이 `**` 왼쪽에 쓰면 SyntaxError, 대입은 오른쪽보다 왼쪽 대상을 먼저 평가(`(s += 'a', o).k = (s += 'b', 1)`), 복합 대입은 왼쪽 값을 먼저 읽음(`a += (a = 10)`).
  - 제목은 로드맵의 "먼저 실행될까"를 "먼저 평가될까"로 바꾼다(사용자 결정). 로드맵 문서 1번 행도 finalize 때 같이 고친다.
  - 쉼표 연산자를 이 페이지에서 정의하고 기록 도구로 쓴다. 선언·인수의 쉼표는 쉼표 연산자가 아니며, 기록 장치를 감싼 괄호는 그룹 연산자라는 것을 밝힌다.
  - 그룹 연산자는 묶음만 바꾸고 피연산자 평가 순서는 바꾸지 않음을 보인다.
  - `||`·`&&`에서 묶음과 평가 순서·단축 평가가 따로임을 보인다.
- 유지해야 하는 기존 동작: 다른 페이지의 본문·예제는 바꾸지 않는다(expressions-statements의 simplifications 한 문장과 related만, reviewedAt 그대로).
- 제외 범위: 전체 우선순위 표, 비트·시프트·조건 연산자, `in`·`instanceof`, 대괄호 키 대입의 키 식 순서와 키 변환, 객체 피연산자의 원시 값 변환 시점, 함수 호출 인수 순서(링크), 연쇄 대입과 `x = x++`(링크), `??` 섞기(링크), typeof 우선순위(링크), 옵셔널 체이닝, 논리 대입, ASI, 엔진 최적화, Reference Record 세부.

## 2. 사실과 추정
### 사실 (코드·실행·명세에서 확인)
- 실행(Node vm, `scratchpad/opo/models.mjs`): 예제 7개 출력과 strict 접두 출력이 같다 — comma `3 [ab]`, precedence `7 abc`, grouping `9 abc 14 abc`, exponent `512 abc` / `64 3 9`, assignment-target `ab 1`, compound `11 20`, logical `true a`. 틀린 모델 14개 출력은 8절 3단계 퀴즈 표와 같다.
- 실행(`new vm.Script`): SyntaxError — `-2 ** 2`, `+2 ** 2`, `typeof 2 ** 2`, `!true ** 2`, `void 0 ** 2`, `~2 ** 2`, `delete 1 ** 2`, `let x = 1, 2;`. 문법 오류 아님 — `(-2) ** 2`(4), `2 ** -2`(0.25), `let x = (1, 2)`(2), `let a = 1; ++a ** 2`(4, a는 2), `let a = 3; --a ** 2`(4), `a++ ** 2`. `typeof (nope)`은 `undefined`, `typeof (0, nope)`은 ReferenceError(this-binding이 다루는 참조/값 차이 — 이 페이지는 다루지 않음).
- 실행(확인용, 객체 사용): valueOf로 연산 적용 시점을 기록하면 `ev('a',1) + ev('b',2) * ev('c',3)`은 피연산자 평가 a·b·c 뒤 변환 B·C(곱셈)·A(덧셈) 순(`abcBCA`) — 연산 적용은 묶음을 따른다. 본문에는 쓰지 않고 simplifications 근거로만 둔다.
- 명세(ES2027 초안 multipage): EvaluateStringOrNumericBinaryExpression(13.15.4) leftOperand 평가 → GetValue → rightOperand 평가 → GetValue → ApplyStringOrNumericBinaryOperator. `**`(13.6) `ExponentiationExpression : UnaryExpression | UpdateExpression ** ExponentiationExpression`(오른쪽 재귀, 왼쪽은 UpdateExpression만 — `++`·`--`는 UpdateExpression, `delete`·`void`·`typeof`·`+`·`-`·`~`·`!`·`await`는 UnaryExpression(13.5)). Multiplicative(13.7)·Additive(13.8) 왼쪽 재귀. 쉼표(13.16.1) 왼쪽 평가 → GetValue(값 버림, NOTE: 부수 효과 때문에 호출) → 오른쪽 GetValue 반환. 그룹(13.2.9.2) 안쪽 Evaluation 그대로(GetValue 안 함). 대입(13.15.2) `=`: leftRef 평가 → 오른쪽 평가 → PutValue(왼쪽 값을 읽지 않음). 복합 대입: leftRef 평가 → GetValue(leftRef) → 오른쪽 평가. 논리(13.13) 왼쪽 평가 → ToBoolean 판정 → 필요할 때만 오른쪽. 명세 본문에 연산자 맥락의 "precedence"는 없다(검토자 확인).
- 앵커: sec-evaluatestringornumericbinaryexpression, sec-exp-operator, sec-multiplicative-operators, sec-additive-operators, sec-comma-operator, sec-grouping-operator, sec-assignment-operators-runtime-semantics-evaluation, sec-binary-logical-operators, sec-unary-operators.
- 앞 순서 페이지의 객체·함수 사용: `primitives-and-objects`(10) mutate.js가 객체와 점 표기 대입, `short-circuit-evaluation`(20) skip-right.js·`relational-comparison`(45, meta.ts:84에 용도 밝힘)·`switch-break-continue`(80)가 함수 선언과 호출을 쓴다. 이 페이지는 사용자 결정으로 기록에 쉼표 연산자를 쓰고, 객체는 예제 5에만 쓴다.
- 겹침: `increment-decrement/content.mdx:20-22`("대입도 식이다", `p = q = 7`), 예제 6 `operand-order.js`(`i++ + i`), 예제 5 `self-assign.js`; `typeof-operator/content.mdx:58-60`("typeof는 … 이항 연산자보다 먼저 … 적용" — 연산 적용 순서 기준이라 이 페이지의 구분과 충돌하지 않음, 판정만 기록하고 고치지 않음); `short-circuit-evaluation/content.mdx:39`(`??` 섞기); `function-calls/content.mdx:12`; `relational-comparison` "피연산자를 모두 평가한 뒤 왼쪽부터 바꾼다"; `this-binding/content.mdx:78-80`(괄호는 참조 유지, 쉼표는 값을 꺼냄); `expressions-statements/meta.ts` simplifications "연산자 우선순위와 쉼표 연산자, 자리마다 허용하는 표현식의 종류(문법 이름)는 다루지 않습니다".
- SyntaxError 검증 패턴: 본문·표에 쓰고 concept.test에서 `new Script`(`expressions-statements/concept.test.ts:34-37`, `short-circuit-evaluation/concept.test.ts:25-27`).
- Callout title은 일반 문자열로 렌더링된다(`app/components/concept/Callout.tsx:26`) — 제목에 백틱 금지.
- 홈 검색은 title·summary·tags를 본다(`app/lib/concepts.ts:91-99`) — summary·tags에 '객체'를 쓰지 않으면 '객체' 검색 개수 23 유지.
- 순위: order 75 → 12번째/89(3,5,7,10,20,30,40,45,50,60,70 다음). 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(88→89), `:119` hoisting position 17→18, `ConceptPager.test.tsx:18,28`, `navigation.spec.ts`(카드·article 88→89, '88번째'→'89번째', '학습 순서 N / 88'에서 N ≥ 12는 N+1 / 89 — 현재 그런 블록은 14, 16, 21, 32~88. increment-decrement(11)·switch-break-continue(12) 블록은 없음 → 새 블록만 추가, '객체' 순위 배열 12 이상 +1), `tests/e2e/responsive.spec.ts:2005` `toHaveCount(88)`→89('홈 학습 순서 보기' 테스트).
- 정리표 검증: `tests/helpers/expression-tables.ts:9` `tableBody`(머리 행 정확 일치) 패턴(object-literal-proto·expressions-statements 사용). result-tables 형식은 첫 칸이 식이라 예제 행으로 오인되지 않는다(`tests/helpers/result-tables.ts:94,122-137`).

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈(로드맵 5·6 패턴). 피연산자 평가는 `(s += 'a', 1)` 쉼표 기록으로 보이고, 기록은 피연산자를 평가하는 시점만 보여 준다는 것을 본문에 밝힌다. 연산 적용 순서는 결과 값(묶음이 정함)과 정리표의 "평가와 적용 순서" 열(피연산자 평가와 연산 적용이 실제로 일어나는 차례를 화살표로)로 설명한다.
- 동작 원리 h3 2에 고정 문구로 세 규칙을 구분한다: (1) 묶음은 문법이 정한다 (2) 피연산자는 왼쪽부터 평가한다 (3) 산술 연산처럼 두 피연산자를 모두 평가하는 연산은 두 값이 준비된 뒤 적용되므로 안쪽 묶음의 연산이 먼저 계산된다(논리 연산자는 따로).
- 틀린 모델은 예제 원문 치환 실행 출력으로 퀴즈 오답·"모델이라면" 문장을 만든다.
- SyntaxError는 독자용 예제 대신 본문·정리표에 쓰고 concept.test `new Script`로 검증한다.
- 버린 대안: 함수 호출 로그(사용자 결정으로 쉼표 유지), 시뮬레이터(사용자 결정), 대괄호 키 `o[i++] = i`(키 변환은 property-keys 범위 — 점 표기로 대체), `a = b = c`(increment-decrement가 다룸).

## 4. 변경 파일
- 추가: `app/concepts/operator-precedence/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 7개)
- 수정(연결): `app/concepts/expressions-statements/meta.ts`(simplifications 한 문장, related)
- 수정(순위·등록): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`(새 케이스 + 2005행 89), `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 변경하지 않음: 공통 코드, increment-decrement·typeof-operator·short-circuit-evaluation·this-binding 본문

## 5. 위험 요소
- 평가/적용 혼동 → h3 2 고정 문구, h3·Callout 제목에 "피연산자"를 명시, 금지 구절(틀린 주장 자체) — 작업 2·3·4
- "단항 연산자" 일반화 → 문장에 연산자를 나열하고 `++a ** 2` 확인용 코드, concept.test 탐침 — 작업 2·4
- 예제 증거 범위 과장(compound 첫 줄 11만으로는 A2와 구별 안 됨, grouping r1은 괄호가 맨 왼쪽이라 원래 먼저 평가됨) → 결과와 이유에 줄별 역할 명시 — 작업 3
- 쉼표 정의 오해(선언·인수 쉼표) → h3 1 대비 문장, 확인용 코드 — 작업 2
- increment-decrement 중복 → 링크만, compound b줄은 A2 배제용 대조라고 한 문장 — 작업 2·3
- 순위 누락 → grep 완료 조건(`/ 88`, `toHaveCount(88)`, `toBe(88)`, `88번째`, hoisting position) — 작업 4
- 첫 평문 줄의 `*`·백틱·`_` → 도입 첫 줄 고정 문구 — 작업 2
- MDX·Prettier(표 칸 `<`·`{`, 인라인 코드 공백 줄바꿈) → 정리표 칸 JSX 문자열, content-guide의 `grep -o '<code>[^<]*  [^<]*</code>'` 확인 — 작업 3·6
- '객체' 검색 개수 → summary·tags에 '객체' 없음 단언 — 작업 4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e는 `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "operator-precedence|연산자 우선순위와 평가 순서|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/operator-precedence`): (1) '학습 순서 12 / 89', 이전 increment-decrement·다음 switch-break-continue (2) 정리표 9행×4열, 결과 표 7행 (3) 퀴즈 하나 오답·정답 피드백 (4) 본문 단락 안에서 `**`가 강조로 바뀐 곳 0(content.mdx 범위의 strong 0) (5) 375px scrollWidth = 375 (6) 콘솔 오류 0 (7) increment-decrement 페이지의 '다음 개념'이 새 페이지.

## 7. 미확정 사항
- 없음

## 8. 작업 순서

### 1. 예제 7개와 meta
- 대상: `app/concepts/operator-precedence/examples/*.js`, `meta.ts`, `route.tsx`(object-literal-proto와 같은 모양).
- 예제(글자 그대로, `scratchpad/opo/`와 같음) 순서·expectedOutput:
  1. `comma.js` — `['3 [ab]']`
  2. `precedence.js` — `['7 abc']`
  3. `grouping.js` — `['9 abc 14 abc']`
  4. `exponent.js` — `['512 abc', '64 3 9']`
  5. `assignment-target.js` — `['ab 1']`
  6. `compound.js` — `['11 20']`
  7. `logical.js` — `['true a']`

```js
// comma.js
let s = '';
const v = (s += 'a', s += 'b', 3);
console.log(v, '[' + s + ']');
// precedence.js
let s = '';
const r = (s += 'a', 1) + (s += 'b', 2) * (s += 'c', 3);
console.log(r, s);
// grouping.js
let s = '';
const r1 = ((s += 'a', 1) + (s += 'b', 2)) * (s += 'c', 3);
let t = '';
const r2 = (t += 'a', 2) * ((t += 'b', 3) + (t += 'c', 4));
console.log(r1, s, r2, t);
// exponent.js
let s = '';
const r = (s += 'a', 2) ** (s += 'b', 3) ** (s += 'c', 2);
console.log(r, s);
console.log((2 ** 3) ** 2, 10 - 4 - 3, 10 - (4 - 3));
// assignment-target.js
let s = '';
const o = { k: 0 };
(s += 'a', o).k = (s += 'b', 1);
console.log(s, o.k);
// compound.js
let a = 1;
a += (a = 10);
let b = 1;
b = (b = 10) + b;
console.log(a, b);
// logical.js
let s = '';
const r = (s += 'a', true) || (s += 'b', false) && (s += 'c', true);
console.log(r, s);
```

- meta(문구 그대로):
  - slug `operator-precedence`, title `연산자 우선순위와 평가 순서: 곱셈이 먼저 묶이는데 왜 왼쪽 피연산자가 먼저 평가될까`, category `fundamentals`, order 75, reviewedAt null.
  - summary(148자, '객체' 없음): `1 + 2 * 3이 1 + (2 * 3)으로 묶이는 것은 문법이 정하고, 피연산자는 묶음과 상관없이 왼쪽부터 평가되며 산술 연산은 안쪽 묶음부터 적용됩니다. 쉼표 연산자로 평가 순서를 기록해 괄호, 지수 연산자, 대입, 논리 연산자에서 둘이 어떻게 갈리는지 봅니다.`
  - tags('객체' 없음): 연산자 우선순위, 우선순위, 결합 방향, 결합성, 평가 순서, 피연산자, 쉼표 연산자, 그룹 연산자, 괄호, 지수 연산자, `**`, 복합 대입, 대입 연산자, 단축 평가, EvaluateStringOrNumericBinaryExpression, ExponentiationExpression, operator precedence, associativity.
  - goals(백틱 없음):
    1. `우선순위와 결합 방향은 식을 묶는 방식이고, 피연산자는 묶음과 상관없이 왼쪽부터 평가되며, 산술 연산은 두 피연산자 값이 준비된 뒤 안쪽 묶음부터 적용된다는 것을 구분할 수 있다.`
    2. `쉼표 연산자가 왼쪽부터 평가하고 마지막 값을 남긴다는 것과, 선언과 인수 목록의 쉼표는 쉼표 연산자가 아니라는 것을 설명할 수 있다.`
    3. `괄호와 지수 연산자의 오른쪽 결합이 묶음과 결과를 바꾸어도 피연산자 평가 순서는 바꾸지 않는다는 것과, 증감 연산자를 뺀 단항 연산자를 괄호 없이 지수 연산자 왼쪽에 쓰면 SyntaxError라는 것을 예측할 수 있다.`
    4. `대입은 오른쪽보다 왼쪽 대상을 먼저 평가하고 복합 대입은 왼쪽 값을 먼저 읽는다는 것, 논리 연산자는 왼쪽부터 평가해 결과가 정해지면 나머지를 평가하지 않는다는 것을 예측할 수 있다.`
  - prerequisites: `{ label: '표현식과 문', slug: 'expressions-statements' }`, `{ label: '증감 연산자', slug: 'increment-decrement' }`, `{ label: '단축 평가', slug: 'short-circuit-evaluation' }`, `{ label: 'typeof 연산자', slug: 'typeof-operator' }`(label은 각 페이지 제목의 앞부분과 맞춘다).
  - related: increment-decrement, short-circuit-evaluation, typeof-operator, expressions-statements, relational-comparison, function-calls, this-binding, primitives-and-objects.
  - simplifications(문구 그대로):
    1. `우선순위와 결합 방향은 명세에 따로 정의된 용어가 아니라 문법 규칙이 식을 묶는 방식에서 나옵니다. 전체 우선순위 표는 싣지 않고(MDN 참고) 예제에 쓴 연산자만 다룹니다. 비트·시프트 연산자, 조건 연산자, in·instanceof는 다루지 않습니다.`
    2. `명세는 피연산자를 평가하고, 평가 결과가 참조(Reference Record)이면 GetValue로 값을 읽습니다. 이 페이지는 이를 "피연산자를 평가한다"로 줄여 씁니다. 괄호는 참조를 그대로 두고 쉼표 연산자는 값을 꺼내는 차이는 this 바인딩 개념에서 다룹니다.`
    3. `쉼표로 남긴 기록은 피연산자를 평가하는 시점만 보여 줍니다. 피연산자가 객체이면 원시 값으로 바꾸는 일은 연산을 적용할 때 일어나 묶음을 따르는데, 이 페이지는 원시 값 피연산자만 써서 그 단계는 다루지 않습니다.`
    4. `예제 5는 대입 대상을 보이려고 원시 값과 객체 개념에서 본 객체와 점 표기 대입을 씁니다. 대괄호 키로 대입할 때 키 식을 평가하는 시점과 키 변환은 다루지 않습니다.`
    5. `함수 호출의 인수를 왼쪽부터 평가하는 것은 함수 호출 개념에서, 연쇄 대입 p = q = 7과 x = x++는 증감 연산자 개념에서, ??를 &&·||와 괄호 없이 섞을 때의 SyntaxError는 단축 평가 개념에서, typeof의 우선순위는 typeof 연산자 개념에서 다룹니다.`
    6. `예제는 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console.log는 호스트 API이고 문자열을 따옴표 없이 출력합니다.`
  - references: tc39 앵커 9개(2절, `https://tc39.es/ecma262/multipage/ecmascript-language-expressions.html#<앵커>`) + MDN `https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Operator_precedence`, `https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Comma_operator`(응답 200 확인).
- 완료 조건: examples.test 통과, 예제 7개 scratchpad와 cmp 일치, summary 160자 이하·'객체' 없음, related slug 모두 존재.

### 2. 본문 동작 원리
- 대상: `content.mdx` 도입과 `## 동작 원리`.
- 도입: 첫 평문 줄(고정, 기호 없음) `곱셈이 덧셈보다 먼저 묶인다면, 덧셈의 왼쪽 피연산자는 왜 곱셈의 피연산자보다 먼저 평가될까요?` 둘째 문단에 답(묶음·피연산자 평가·연산 적용은 다른 규칙)과 확인용 코드 정의 문장(`이 페이지는 예제로 싣지 않고 따로 실행해 확인한 코드를 확인용 코드라고 부릅니다.`).
- h3(문구 그대로):
  1. `### 쉼표 연산자는 왼쪽부터 평가하고 마지막 값을 남긴다` — 13.16.1(왼쪽 평가, 값은 버리고 부수 효과는 남김, 오른쪽 값을 결과로), 예제 1, `let x = (1, 2)`는 2(확인용 코드). 선언 `let a = 1, b = 2`와 인수 `console.log(v, s)`의 쉼표는 쉼표 연산자가 아니다. 쉼표 연산자는 가장 약하게 묶이므로 `(s += 'a', 1)`처럼 괄호(그룹 연산자)로 감싸야 피연산자 하나가 되고, 이 괄호도 평가 순서를 바꾸지 않는다(h3 3에서 확인). 이후 예제는 이 기록으로 피연산자를 평가하는 순서를 본다.
  2. `### 묶음과 피연산자 평가 순서와 연산 적용은 서로 다른 규칙이다` — 고정 문구 세 문장: `연산자 우선순위와 결합 방향은 식을 어떻게 묶을지 정하는 문법 규칙입니다.` / `피연산자는 묶음과 상관없이 왼쪽부터 평가합니다.` / `산술 연산자처럼 두 피연산자를 모두 평가하는 연산자는 두 값이 준비된 뒤에 적용되므로, 안쪽 묶음의 연산이 바깥 연산보다 먼저 계산됩니다.` 바로 뒤에 "논리 연산자는 오른쪽 피연산자를 평가하지 않을 수 있어 아래에서 따로 봅니다"와 "그래서 `(1 + 2) * 3`에서는 `+`가 3을 평가하기 전에 적용됩니다" 두 문장 이어서 `1 + 2 * 3`이 `1 + (2 * 3)`으로 묶이는 문법(AdditiveExpression의 오른쪽 피연산자가 MultiplicativeExpression), EvaluateStringOrNumericBinaryExpression 단계(왼쪽 피연산자 평가 → 오른쪽 피연산자 평가 → 연산 적용: `+`의 오른쪽 피연산자 `2 * 3`을 평가하는 동안 곱셈이 적용됨), 예제 2(기록 `abc`, 결과 7). 쉼표 기록은 피연산자 평가 시점만 보여 준다는 문장. 왼쪽 피연산자를 먼저 평가하는 다른 예는 increment-decrement 예제 6 링크.
  3. `### 괄호는 묶음을 바꾸고 피연산자 평가 순서는 바꾸지 않는다` — 13.2.9.2(안쪽 식의 평가 결과를 그대로 돌려줌), 예제 3: r1은 괄호가 결과를 9로 바꾼다(괄호 없으면 7), r2는 괄호가 맨 왼쪽이 아닌데도 `a`가 먼저(괄호 없으면 10). r1의 괄호 부분은 맨 왼쪽이라 원래 먼저 평가된다는 점을 밝힌다.
  4. `### 결합 방향도 묶는 방식이다` — `-`는 왼쪽부터 묶고(`10 - 4 - 3`은 3, `10 - (4 - 3)`은 9) `**`는 오른쪽부터 묶는다(`2 ** 3 ** 2`는 512, `(2 ** 3) ** 2`는 64). `**`의 피연산자도 왼쪽부터 평가되고(기록 `abc`), 계산은 안쪽 `3 ** 2`부터(예제 4, 둘째 줄은 비교용). 단항 연산자 문장(고정): `-, +, !, ~, typeof 같은 단항 연산자(증감 연산자 제외)를 괄호 없이 ** 왼쪽에 쓰면 SyntaxError입니다.` 단 문장 안의 연산자와 `**`는 백틱으로 감싼다. `-2 ** 2`·`typeof 2 ** 2` SyntaxError, `(-2) ** 2`는 4, `2 ** -2`는 0.25, `++a ** 2`는 증감 연산자라 허용(a가 1이면 4)(확인용 코드, 정리표). 증감 연산자는 문법에서 단항 연산자와 다른 규칙(UpdateExpression)이라는 한 문장. typeof 우선순위는 typeof-operator 링크.
  5. `### 대입은 왼쪽 대상을 먼저 평가한다` — 13.15.2 `=`: 왼쪽 대상(참조)을 먼저 평가하고 오른쪽을 평가한 뒤 넣는다(예제 5, `ab 1`). 단순 대입이 왼쪽의 값을 읽지 않는다는 것은 13.15.2를 근거로만 쓰고 예제로 보였다고 하지 않는다. 복합 대입은 왼쪽 대상을 평가하고 그 값을 먼저 읽은 뒤 오른쪽을 평가한다: `a += (a = 10)`은 1을 먼저 읽어 11(예제 6 첫 줄). `b = (b = 10) + b`는 덧셈의 왼쪽 `(b = 10)`이 먼저 평가되어 오른쪽 `b`가 10을 읽어 20(둘째 줄, 평가 중 바뀐 값이 같은 식의 나중 읽기에 보이는 것은 increment-decrement 링크). 연쇄 대입은 increment-decrement 링크.
  6. `### 논리 연산자도 묶음과 평가 순서가 따로다` — `x || y && z`는 `x || (y && z)`로 묶이지만 왼쪽 `x`를 먼저 평가하고 truthy면 오른쪽 묶음 전체를 평가하지 않는다(예제 7, short-circuit-evaluation 링크). `??` 섞기는 short-circuit-evaluation 링크.
  7. `### 묶음과 평가 순서 정리하기` — 정리표(아래 3단계 표).
  8. `### 이 페이지가 다루지 않는 것` — 1절 제외 범위.
- 완료 조건: h3 8개 문구 그대로, 링크 slug 모두 존재, 금지 구절 0개, 영어 인용 0개, firstProseLine 흉내 통과(첫 평문 줄 = 위 고정 문구), 본문 `**`·`*`·`_` 연산자는 모두 백틱 또는 JSX 문자열 안.

### 3. 예제·퀴즈·정리표·결과와 이유·흔한 오해
- 퀴즈(예제마다 1개, 3지선다, 오답은 모델의 실제 실행 출력, 선택지 순서 그대로, answer `[1, 0, 2, 1, 2, 0, 1]`, 여러 줄은 ' / '로 이음). 모델 이름은 결과와 이유에 쓰는 문장 기준이다:

| 예제 | 선택지 0 | 선택지 1 | 선택지 2 |
| - | - | - | - |
| 1 | C1 쉼표 연산자는 첫 식의 값을 남긴다: a [ab] | 정답: 3 [ab] | C2 쉼표 앞의 식은 평가하지 않는다: 3 [] |
| 2 | 정답: 7 abc | P1 곱셈의 피연산자를 먼저 평가한다: 7 bca | P2 우선순위 없이 왼쪽부터 묶는다: 9 abc |
| 3 | G2 괄호는 묶음을 바꾸지 않는다: 7 abc 10 abc | G1 괄호 안의 피연산자를 먼저 평가한다: 9 abc 14 bca | 정답: 9 abc 14 abc |
| 4 | E1 오른쪽부터 묶으면 피연산자도 오른쪽부터 평가한다: 512 cba / 64 3 9 | 정답: 512 abc / 64 3 9 | E2 지수 연산자도 왼쪽부터 묶는다: 64 abc / 64 3 9 |
| 5 | T1 대입은 오른쪽을 평가한 뒤 왼쪽 대상을 평가한다: ba 1 | T2 괄호로 감싼 쉼표 식에서는 프로퍼티에 대입할 수 없다: SyntaxError | 정답: ab 1 |
| 6 | 정답: 11 20 | A1 복합 대입은 오른쪽을 평가한 뒤 왼쪽 값을 읽는다: 20 20 | A2 식 안의 대입은 같은 식의 나중 읽기에 보이지 않는다: 11 11 |
| 7 | L2 두 연산자를 왼쪽부터 묶는다: true ac | 정답: true a | L1 && 쪽 피연산자를 먼저 평가한다: true ba |

  - 모델 치환(`scratchpad/opo/models.mjs` 그대로, 치환 횟수는 각 1): C1 `const v = (s += 'a');\ns += 'b';`, C2 `const v = 3;`, P1 곱셈 먼저 변수로, P2 `((…) + (…)) * (…)`, G1 r2의 괄호 안을 먼저 변수로, G2 두 줄의 괄호 제거(2곳), E1 c·b를 먼저 변수로, E2 `((…) ** (…)) ** (…)`, T1 오른쪽을 먼저 변수로, T2는 치환 대신 "이 모델은 셋째 줄을 문법 오류로 본다"는 파싱 실패 모델(출력 `SyntaxError`, concept.test는 실제 원문이 `new Script`로 파싱되는 것과 쉼표 식 자체에 대입하는 `let a = 1; (0, a) = 5;`가 SyntaxError인 것을 함께 단언), A1 `const v = (a = 10);\na = a + v;`, A2 두 줄 모두 옛 값을 변수로(2곳), L1 `&&` 쪽을 먼저 변수로, L2 `((…) || (…)) && (…)`.
  - 예제 5 퀴즈 질문에 "오류로 멈추면 그 자리에 오류 이름을 씁니다" 표기 규칙을 넣는다(T2). 결과와 이유에는 쉼표 식 자체(`(0, a) = 5`)는 대입 대상이 될 수 없어 SyntaxError지만 그 결과의 프로퍼티 `.k`는 대입 대상이 된다고 쓴다(확인용 코드).
  - 정답과 다른 자리: C1·C2 첫 줄 전체, P1 기록, P2 결과, G1 r2 기록, G2 r1·r2 결과, E1 기록, E2 결과, T1 기록, T2 전체(정답은 문법 오류가 아님), A1 a, A2 b, L1·L2 기록.
- 정리표(`### 묶음과 평가 순서 정리하기`, JSX `<table>`, region aria-label `묶음과 평가 순서 정리표`, 칸은 JSX 문자열, 머리 행 `식 / 묶이는 방식 / 평가와 적용 순서 / 결과`). 표 바로 위 고정 문장: `화살표는 피연산자 평가와 연산 적용이 실제로 일어나는 차례입니다. 쉼표 기록이 보여 주는 것은 이 가운데 피연산자 평가뿐입니다.`

| 식 | 묶이는 방식 | 평가와 적용 순서 | 결과 |
| - | - | - | - |
| `1 + 2 * 3` | `1 + (2 * 3)` | 1 → 2 → 3 → `*` → `+` | 7 |
| `(1 + 2) * 3` | `(1 + 2) * 3` | 1 → 2 → `+` → 3 → `*` | 9 |
| `10 - 4 - 3` | `(10 - 4) - 3` | 10 → 4 → 왼쪽 `-` → 3 → 오른쪽 `-` | 3 |
| `2 ** 3 ** 2` | `2 ** (3 ** 2)` | 2 → 3 → 2 → 오른쪽 `**` → 왼쪽 `**` | 512 |
| `-2 ** 2` | 묶을 수 없음 | 평가하지 않음 | SyntaxError |
| `(-2) ** 2` | `(-2) ** 2` | 2 → 단항 `-` → 2 → `**` | 4 |
| `++a ** 2` (a가 1) | `(++a) ** 2` | a 읽기 → `++` → 2 → `**` | 4 |
| `true \|\| false && true` | `true \|\| (false && true)` | true → `\|\|` 판정(오른쪽은 평가하지 않음) | true |
| `a += (a = 10)` (a가 1) | `a += (a = 10)` | a 읽기(1) → 10 → `a = 10` → `+=` | 11 |

  - 위 표의 `\|`는 계획 문서용 이스케이프이고 실제 칸은 `||`. 화살표 칸의 문자열은 위 글자 그대로(화살표 앞뒤 공백 하나).
  - concept.test 대조: 결과 칸 — `1 + 2 * 3`, `(1 + 2) * 3`, `10 - 4 - 3`, `2 ** 3 ** 2`, `(-2) ** 2`, `let a = 1; ++a ** 2`, `true || false && true`, `let a = 1; a += (a = 10); a`를 vm에서 평가, `-2 ** 2`는 `new Script` SyntaxError. 피연산자 평가 차례 — 1~4·6·8행은 숫자·`true`·`false` 리터럴을 `(s += 'N,', N)`으로 감싼 기록 코드(예: `(s += '1,', 1) + (s += '2,', 2) * (s += '3,', 3)`, `(-(s += '2,', 2)) ** (s += '2,', 2)`, `(s += 'true,', true) || (s += 'false,', false) && (s += 'true,', true)`)를 실행하고, 기록을 `,`로 나눠 빈 조각을 버린 목록이 칸을 ` → `로 나눈 조각 중 숫자·`true`·`false`인 것의 목록과 같음. 연산 위치(`*`·`+` 등의 자리)와 7·9행은 본문 설명과 같은 문구 대조만 한다.
- 결과 표 region aria-label은 object-literal-proto와 같은 `예제 결과 표`.
- 결과 표 7행(예제별 출력을 ' / '로, result-tables 형식).
- 흔한 오해 Callout 4개(제목 그대로, 백틱 없음):
  1. `우선순위가 높은 연산자의 피연산자가 먼저 평가된다` — 예제 2(기록 abc). 곱셈이 먼저 계산되는 것은 맞지만 그 피연산자가 먼저 평가되는 것은 아니라고 한정.
  2. `괄호 안의 피연산자가 괄호 밖 왼쪽 피연산자보다 먼저 평가된다` — 예제 3 r2.
  3. `오른쪽부터 묶는 지수 연산자는 피연산자도 오른쪽부터 평가한다` — 예제 4.
  4. `복합 대입 a += x는 x를 평가한 뒤 a를 읽는다` — 예제 6 첫 줄과 A1(20). 첫 줄만으로는 A2와 구별되지 않고 둘째 줄이 A2를 배제한다는 것은 결과와 이유에서 다룬다.
- 결과와 이유 `### 예제 N`마다 "모델이라면 … `…`" 문장 2개(위 퀴즈 표의 모델 값). 줄별 역할: 예제 3 "r1은 G2를, r2는 G1을 배제", 예제 4 "둘째 줄은 비교용이라 모든 선택지에서 같다", 예제 6 "첫 줄의 11만으로는 A2와 구별되지 않고 둘째 줄이 A2를 배제".
- 완료 조건: content-integrity·result-tables·examples 통과, 퀴즈 선택지·answer가 이 표와 같음, prettier 통과, `grep -o '<code>[^<]*  [^<]*</code>'` 결과 없음.

### 4. concept.test·순서·등록
- concept.test(object-literal-proto 패턴):
  - 예제 조건: 등록 순서 = `### 예제 N`의 file= 순서, eval·Function 없음, 비ASCII 0, strict 접두 출력 같음, 함수 선언·호출 없음(`console.log` 제외), 객체 리터럴은 assignment-target.js에만.
  - 틀린 모델 14개: 치환 횟수 단언, 출력이 퀴즈 표와 같음, 정답과 다른 자리 단언(3단계 목록).
  - 퀴즈(선택지·answer), 결과 표, 정리표(`tableBody` 머리 행 정확 일치, 행 수 9·열 수 4, 칸에 `<` 없음, 3단계 대조).
  - 본문 확인용 코드 탐침: `let x = (1, 2)` 2, `let a = 1; (0, a) = 5;` SyntaxError와 `(s += 'a', o).k = 1` 파싱 성공, `let x = 1, 2;` SyntaxError, SyntaxError 집합(`-2 ** 2`, `+2 ** 2`, `!true ** 2`, `~2 ** 2`, `typeof 2 ** 2`, `void 0 ** 2`, `delete 1 ** 2`), 허용 집합(`(-2) ** 2` 4, `2 ** -2` 0.25, `let a = 1; ++a ** 2` 4, `let a = 3; --a ** 2` 4, `let a = 1; a++ ** 2` 1), `10 - (4 - 3)` 9.
  - 메타: order 75, summary 160자 이하, category fundamentals, goals 4개 백틱 없음, simplifications 6개, related, summary·tags에 '객체' 없음(홈 '객체' 검색에 이 개념이 걸리지 않음 — `filterConcepts([concept], '객체')` 빈 결과).
  - 본문: h3 8개, Callout 4개 제목, 첫 평문 줄 고정 문구와 firstProseLine 흉내, 영어 인용 0개, 독자용 본문 '테스트'·eval 없음, 금지 구절(틀린 주장 자체) 0개: `괄호 안을 먼저 평가합니다`, `오른쪽 피연산자부터 평가합니다`, `우선순위가 높은 연산자의 피연산자를 먼저 평가합니다`, `모든 단항 연산자를 괄호 없이`, `곱셈을 먼저 실행`, `같은 '왼쪽 먼저'`.
- 순위·등록: `concepts.test.ts` 88→89와 hoisting position 17→18, `ConceptPager.test.tsx` 88→89, navigation(카드·article 89, '89번째', N ≥ 12 블록 N+1 / 89, 새 블록 12 / 89 이전 increment-decrement·다음 switch-break-continue, '객체' 순위 배열 12 이상 +1·개수 23), helpers `OPERATOR_PRECEDENCE_PATH`, a11y '개념 페이지: 연산자 우선순위와 평가 순서', responsive 새 가로 스크롤 케이스와 2005행 `toHaveCount(89)`, build-output 프리렌더 블록(region `묶음과 평가 순서 정리표`·`예제 결과 표`, details 7개, 정답 7개), content-guide 225행 경로 목록에 `operator-precedence`.
- 완료 조건: concept.test 통과, `/ 88`·`toHaveCount(88)`·`toBe(88)`·`88번째` 잔존 grep 0, '객체' 순위 배열이 실제 meta로 계산한 값과 같음.

### 5. 연결
- `expressions-statements/meta.ts` simplifications 문장 교체: `연산자 우선순위와 쉼표 연산자, 자리마다 허용하는 표현식의 종류(문법 이름)는 다루지 않습니다` → `연산자 우선순위와 쉼표 연산자는 연산자 우선순위와 평가 순서 개념에서 다루고, 자리마다 허용하는 표현식의 종류(문법 이름)는 다루지 않습니다`. related += `operator-precedence`, reviewedAt 그대로.
- 완료 조건: 문장 교체, related 추가, 새 페이지가 우선순위(h3 2·4)와 쉼표 연산자(h3 1)를 실제로 다룸.

### 6. 전체 검증
- 완료 조건: 6절 정적 검증 모두 통과, 브라우저 시나리오 7개 확인.

## 9. 추가 개선 후보
- `increment-decrement`·`short-circuit-evaluation`·`function-calls`에서 이 페이지로 거는 역방향 링크(그 페이지들은 "다루지 않음" 문장이 없어 이번에는 두지 않음).
- `typeof-operator/content.mdx:60` "이항 연산자보다 먼저 … 적용"은 연산 적용 기준이라 이 페이지와 맞다. 피연산자 평가 순서와 헷갈리지 않게 링크를 더할 수 있다.
- 정리표 "연산을 적용하는 순서"를 valueOf 기록(`abcBCA`)으로 concept.test에서 실행 대조하는 것(이번에는 문구 대조만).

## 변경 이력
- 2026-12-01 (리뷰 지적, Opus 명세 리뷰): 구조 분해 할당은 오른쪽을 먼저 평가하므로(13.15.2 패턴 분기, 실행 `ba 1`) h3 5 제목을 "구조 분해가 아닌 대입은 왼쪽 대상을 먼저 평가한다"로, 본문·goal 4·예제 5 퀴즈 해설·예제 5 제목("단순 대입은…")을 한정하고 simplifications 7번째·related spread-destructuring·본문 링크 추가. goal 4의 단축 평가를 "그 연산자의 오른쪽 피연산자"로 한정, 예제 6의 "첫 줄/둘째 줄"(출력 한 줄이라 페이지의 줄 규칙과 어긋남)을 "2번 줄/4번 줄/첫 값/둘째 값"으로, 정리표 도입의 "실제로 일어나는 차례"를 "명세가 정한 차례"로, h3 2 고정 문구를 "이항 연산자의 피연산자"로 한정하고 `(1 + 2) * 3` 문장의 이유를 밝혀 논리 연산자 문장 앞으로, "이항 연산의 평가 단계"를 "산술 이항 연산의 평가 단계"로, 쉼표 괄호 문장을 "이항 연산자의 피연산자"로, `2 ** -2 ** 2` SyntaxError 추가, G1 모델 이름을 "연산을 묶은 괄호 안의 피연산자"로, "this 바인딩 개념"을 "this 개념"으로. concept.test에 구조 분해·단축 범위·`2 ** -2 ** 2`·valueOf 적용 순서 탐침 추가. 요구사항 범위 안의 High 수정이라 재승인 없음 — 영향 단계 1·2·3·4

- 2026-12-01 (사용자 외부 검토, 낮음 4·사소 1): (1) h3 2의 "이항 연산자의 피연산자는 … 왼쪽부터"가 일반 규칙처럼 읽힘(`=`의 구조 분해가 반례) → "이 페이지가 다루는 산술·지수·논리 연산자는 … 왼쪽 피연산자를 먼저 평가, 명세에 일반 규칙이 있는 것이 아니라 연산자마다 평가 단계가 정함, 구조 분해 할당처럼 다른 경우도 있음", goal 1·summary("그 피연산자는") 같이 한정 / (2) 흔한 오해 1에 객체 피연산자의 valueOf 기록은 적용 순서를 따라 `a + b * c`가 `bca`라는 단서(확인용 코드) / (3) "괄호 없이"를 "단항 식을 통째로 괄호로 감싸지 않고"로, `-(2) ** 2` SyntaxError와 `(-2) ** 2`(4)·`-(2 ** 2)`(-4) 두 해석을 괄호로 밝혀야 한다는 사실(설계 동기는 쓰지 않음), goal 3 같이 / (4) SyntaxError는 파싱 단계라 스크립트 전체가 실행되지 않음 — 정리표 칸 "파싱 단계 오류(스크립트 전체가 실행되지 않음)", 지수 절 한 문장, 예제 5 퀴즈 표기 규칙을 "문법 오류로 스크립트가 실행되지 않으면 오류 이름만 씁니다"로 / (5) "쉼표 연산자입니다" → "쉼표 연산자를 쓴 식(쉼표 식)입니다". 모두 실행으로 확인, concept.test 탐침 3개 추가 — 영향 단계 1·2·3·4

## 구현 진행

- baseline (2026-12-01, `8ff708d`): lint 오류 0 / format:check 통과 / typecheck 오류 0 / npm test 202 파일 7284개 통과
- [x] 1. 예제 7개와 meta — 예제 7개 scratchpad/opo와 cmp 일치, meta 문구 계획 그대로(summary 148자), examples.test 통과
- [x] 2. 본문 동작 원리 — h3 8개 문구 그대로, 첫 평문 줄 고정 문구, 금지 구절 0. 메인 검토로 고침: 본문의 명세 절 번호(13.16.1·13.2.9.2·13.15.2) 4곳 삭제(판마다 바뀌고 다른 페이지는 절 번호를 쓰지 않음)
- [x] 3. 예제·퀴즈·정리표·결과와 이유·흔한 오해 — 퀴즈 선택지·answer [1,0,2,1,2,0,1] 계획 그대로, 정리표 9×4, Callout 4개, content-integrity·examples·result-tables 2075개 통과, prettier·typecheck 통과. region aria-label은 기존 패턴대로 `(좁은 화면에서는 가로로 스크롤할 수 있습니다)` 접미사를 붙임(4단계 단언도 이 문자열 기준)
- [x] 4. concept.test·순서·등록 — concept.test 97개(예제 조건, 모델 14개 출력·다른 자리, 퀴즈, 결과 표, 정리표 9×4 실행 대조, 확인용 코드 탐침, 메타·본문 조건), 88→89·hoisting 18, 새 블록 12 / 89, '객체' 순위 배열 실제 meta로 계산(23개, 12 이상 +1), 잔존 grep 0. 메인 확인: content.mdx에 금지 구절·평문 `**`·정리표 칸·퀴즈 answer를 일부러 틀리게 넣으면 7개 테스트가 실패하고 원상 복구(cmp)
- [x] 5. 연결 — expressions-statements meta simplifications 문장 교체, related += operator-precedence, reviewedAt 그대로
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 203 파일 7408개, test:build 698개, navigation e2e 16개, 관련 -g e2e 8개 통과. 브라우저(dev 재시작): 12 / 89·이전 increment-decrement·다음 switch-break-continue, 정리표 9×4·결과 표 7행, strong·em 0, 퀴즈 오답(7 bca) 선택 후 정답 확인 피드백, 375px scrollWidth 375/375, 콘솔 오류 0, increment-decrement의 다음 개념이 새 페이지
- 리뷰 1차(Opus 명세): High 1(구조 분해 할당은 오른쪽 먼저 — 대입 주장 한정) · Medium 3(예제 6 줄 표기, goal 4 단축 범위, 정리표 "실제로") · Low 7. 사용자 기준(명세와 다른 설명·오개념 위험은 심각도 높음)으로 Medium 3개와 정확성 Low 5개(L1~L5)도 수정, L7 표기 통일, L6은 valueOf 적용 순서 탐침으로 보강(변경 이력 2026-12-01)
  - 남긴 Low: `concept.test.ts` T2 모델은 예제와 별도의 탐침(`(0, a) = 5` SyntaxError)으로 출력을 정함 / 정리표 7·9행의 피연산자 차례는 글자 대조만 / `expressions-statements/content.mdx:74` "연산자 우선순위 때문에" 문장에 새 페이지 링크를 걸 수 있음(9절 후보)
  - 재검증: lint·format:check·typecheck 통과, npm test 203 파일 7412개, test:build 698개, 관련 -g e2e 8개 통과(navigation은 본문만 바뀌어 1차 결과 16개 유지)
- 리뷰 2차(사용자 외부 검토): 1~5 반영(변경 이력). 재검증: lint·format:check·typecheck 통과, npm test 203 파일 7414개, test:build 698개, 관련 -g e2e 6개 통과(본문만 바뀜)
- 재검토(사용자 외부 검토, 사소 1): 지수 절의 `(-2) ** 2`(4) 중복 문장을 "`**` 오른쪽에는 단항 식이 올 수 있어 `2 ** -2`는 `0.25`입니다"로 교체. concept.test·content-integrity·result-tables 1501개, format:check, test:build 698개 통과
- 마무리(2026-12-01): 사용자 최종 승인, 사용자 결정으로 reviewedAt '2026-12-01' 기록(concept.test의 reviewedAt 단언도 같은 값으로)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 7개·퀴즈 7개·결과 표 7행·정리표 9×4·흔한 오해 4개, order 75·12번째/89, 시뮬레이터 없음, expressions-statements 연결).
- 달라진 점: Opus 리뷰로 대입 주장을 구조 분해 할당 제외로 한정하고(h3 5 제목 "구조 분해가 아닌 대입은…", 예제 5 제목 "단순 대입은…", simplifications 7개, related에 spread-destructuring), 예제 6 줄 표기·단축 평가 범위·정리표 도입 문장을 고쳤다. 사용자 외부 검토로 "왼쪽부터 평가"를 이 페이지의 산술·지수·논리 연산자로 한정, valueOf 단서, 단항 식 전체 괄호(`-(2) ** 2` SyntaxError), 파싱 단계 오류 표기, 쉼표 식 용어를 고쳤다(변경 이력). 본문의 명세 절 번호는 판마다 바뀌어 쓰지 않았다. region aria-label은 기존 패턴의 "(좁은 화면에서는…)" 접미사를 붙였다.
- reviewedAt은 사용자 결정으로 2026-12-01로 기록했다.

### 코드 리뷰
- Opus 명세 리뷰 High 1(구조 분해 할당), Medium 3, 정확성 Low 5를 고치고 valueOf 적용 순서 탐침을 더했다. 사용자 외부 검토 5건과 재검토 1건을 반영했다.
- 남긴 Low 3건: T2 모델은 예제와 별도의 탐침(`(0, a) = 5`)으로 출력을 정함 / 정리표 7·9행의 피연산자 차례는 글자 대조만 / `expressions-statements/content.mdx:74`에 새 페이지 링크 가능.

### 후속 작업
- [ ] 남긴 Low 3건 정리(선택)
- [ ] increment-decrement·short-circuit-evaluation·function-calls에서 이 페이지로 거는 역방향 링크(추가 개선 후보)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 묶음(문법)·피연산자 평가(왼쪽부터)·연산 적용(안쪽 묶음부터)을 세 규칙으로 나눠 설명했다 — 처음 초안은 "괄호·우선순위는 순서를 바꾸지 않는다"로 썼다가 Critic이 "곱셈은 실제로 먼저 계산된다"(valueOf 기록 `abcBCA`)를 지적해 바꿨다. 피연산자 평가만 보면 "곱셈이 먼저 계산되지 않는다"는 틀린 일반화가 생기기 때문이다(h3 2, 정리표의 "평가와 적용 순서" 열).
- [Claude 판단] 쉼표 기록이 보여 주는 것은 피연산자 평가 시점뿐이라고 밝히고, 연산 적용 순서는 결과 값과 정리표, valueOf 탐침(concept.test)으로 뒷받침했다.
- [Claude 판단] "단항 연산자는 `**` 왼쪽에 못 온다"를 `-, +, !, ~, typeof 같은 단항 연산자(증감 연산자 제외)`로 한정했다 — `++a ** 2`는 4(UpdateExpression은 허용)라는 반례 때문이다.
- [Claude 판단] 리뷰 High: 대입 주장을 "구조 분해가 아닌 대입"으로 한정했다 — 13.15.2는 왼쪽이 배열·객체 모양이면 오른쪽을 먼저 평가한다(`[(s += 'a', o).k] = (s += 'b', [1])`의 기록 `ba`).
- [무검토 승인] SyntaxError 주장(`-2 ** 2` 등)을 독자용 예제 대신 본문·정리표에 쓰고 concept.test의 `new Script`로 검증하는 방식(앞 순서 페이지와 같은 패턴).
- 평가 순서는 쉼표 연산자로 기록(함수 호출 로그 대신), 시뮬레이터 없이 표 + 퀴즈, 제목 "먼저 평가될까", 단순 대입 객체 예제 추가, reviewedAt 기록은 사용자가 직접 정했다. 외부 검토 5건과 재검토의 수정 방향도 사용자가 준 수정안을 따랐다.

#### 배경지식
- EvaluateStringOrNumericBinaryExpression: 왼쪽 피연산자 평가 → GetValue → 오른쪽 피연산자 평가 → GetValue → ApplyStringOrNumericBinaryOperator. 오른쪽 피연산자가 `2 * 3`이면 그것을 평가하는 동안 곱셈이 적용된다.
- 우선순위·결합 방향은 명세 용어가 아니라 문법의 중첩에서 나온다: AdditiveExpression의 오른쪽이 MultiplicativeExpression, `ExponentiationExpression : UnaryExpression | UpdateExpression ** ExponentiationExpression`(오른쪽 재귀, 왼쪽은 UpdateExpression만).
- 쉼표 연산자: 왼쪽 평가 → GetValue(값 버림) → 오른쪽 값 반환. 그룹 연산자는 안쪽 평가 결과를 GetValue 없이 그대로 돌려준다.
- 대입(13.15.2): `=`는 왼쪽이 패턴이 아니면 leftRef 평가 → 오른쪽 평가 → PutValue(왼쪽 값을 읽지 않음), 패턴이면 오른쪽 먼저. 복합 대입은 leftRef → GetValue → 오른쪽.
- 객체 피연산자의 ToPrimitive(valueOf)는 연산을 적용할 때 일어나 묶음을 따른다(`a + b * c` → `bca`).
- Early error(SyntaxError)는 파싱 단계라 스크립트 전체가 실행되지 않는다.

#### 확인 질문
1. `1 + 2 * 3`에서 곱셈이 먼저 계산되는데, 왜 쉼표 기록은 `abc`(덧셈의 왼쪽 `1`이 먼저)일까?
   <details><summary>답</summary>우선순위는 묶음(`1 + (2 * 3)`)만 정하고, `+`의 평가 단계가 왼쪽 피연산자 `1`을 먼저 평가한 뒤 오른쪽 피연산자 `2 * 3`을 평가하기 때문이다. 곱셈은 오른쪽 피연산자를 평가하는 동안 적용되므로 덧셈보다 먼저 계산되지만, 그 피연산자 `2`·`3`의 평가는 `1`보다 늦다(content.mdx h3 2, 예제 2).</details>
2. 같은 식의 피연산자를 객체로 바꾸고 `valueOf`에 기록하면 왜 `bca`가 될까? 이것이 페이지의 설명과 모순일까?
   <details><summary>답</summary>`valueOf`는 피연산자를 평가할 때가 아니라 연산을 적용할 때(ApplyStringOrNumericBinaryOperator 안의 ToPrimitive) 호출되므로 적용 순서(곱셈 → 덧셈)를 따른다. 피연산자 평가 순서는 여전히 a·b·c이고(`abcBCA`의 소문자), 모순이 아니다(흔한 오해 1, simplifications 3, concept.test valueOf 탐침).</details>
3. `-2 ** 2`는 SyntaxError인데 `++a ** 2`는 왜 문법 오류가 아닐까? `-(2) ** 2`는?
   <details><summary>답</summary>문법이 `**` 왼쪽에 UpdateExpression만 허용하기 때문이다. `++a`는 UpdateExpression, `-2`·`-(2)`는 UnaryExpression이라 SyntaxError다. 단항 식 전체를 감싼 `(-2) ** 2`(4)나 `-(2 ** 2)`(-4)로 써야 한다(h3 4, 정리표).</details>
4. `(s += 'a', o).k = (s += 'b', 1)`은 기록이 `ab`인데, `[(s += 'a', o).k] = (s += 'b', [1])`은 왜 `ba`일까?
   <details><summary>답</summary>단순 대입은 왼쪽이 패턴이 아니면 왼쪽 대상을 먼저 평가하지만, 왼쪽이 배열·객체 모양(구조 분해 패턴)이면 오른쪽을 먼저 평가한 뒤 DestructuringAssignmentEvaluation으로 대입한다(13.15.2 두 분기, h3 5, spread-destructuring 링크).</details>
5. 예제 6에서 `a += (a = 10)`의 결과 11만으로는 왜 "식 안의 대입은 같은 식의 나중 읽기에 보이지 않는다" 모델을 배제하지 못할까?
   <details><summary>답</summary>그 모델로도 `a`의 옛 값 1에 10을 더해 11이 되기 때문이다. 4번 줄 `b = (b = 10) + b`가 정답 20, 그 모델 11로 갈려 모델을 배제한다(결과와 이유 예제 6, 퀴즈 A2).</details>
