# 할당 디스트럭처링(destructuring-assignment) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-09
- 기준: `main` @ `6e05fe8`

## 0. 요약
- 목적: 로드맵 10의 4번 "할당 디스트럭처링: [x, null.z] = [1, 2]는 TypeError인데 x는 왜 이미 1일까" 페이지 `destructuring-assignment`를 추가한다(order 325, 74번째/107, ecmascript, objects). 명세의 DestructuringAssignmentEvaluation은 항목마다 대상 평가(대상이 패턴이 아닐 때), 값 꺼내기, 기본값(값이 undefined일 때), 대입을 차례로 한다. 이 순서를 기록 예제로 보인다.
- 범위: 새 개념 폴더(예제 5, 퀴즈 5, 결과 표 5행, 정리표 4행, 흔한 오해 3), 연결 2페이지(spread-destructuring, operator-precedence), 74번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: 단순 대입(왼쪽 대상 먼저)과 섞인 설명, null.z의 오류 시점을 "대상 평가 때"로 쓰는 것, 이터레이터 닫기 과잉 일반화, V8과 명세가 다른 객체 패턴 null 확인 순서, 순위 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회. Architect·Critic 모두 REVISE였다. 핵심 오답 모델(요소마다 값 먼저, 오른쪽 → 대상 모두 → 값), 닫기 조건, 5번 모델 분리, V8 문장 범위, 표 칸 백틱, 요약 조건을 반영했다.
- 미확정: 없음

## 1. 요구사항
- 요구사항
  - 로드맵 10 문서 4번 행의 남은 범위: 대입 대상(`o.p`, `arr[i++]`)과 기본값의 평가 순서, 우변 이터레이터에서 값을 꺼내는 것과 대상 평가가 번갈아 일어나는 것, 중간에 예외가 나도 앞 대입이 남는 것.
  - 로드맵 "계획 때 확인할 것"
    - 하위 에이전트 예상(값을 먼저 꺼내는 순서)과 달랐던 실행 순서는 오답 모델로 넣는다(모델 2B·2C·3A·3B).
    - 이터레이터 닫기는 iterable-for-of로 링크하고 다시 설명하지 않는다.
    - 평가 순서 기록은 operator-precedence의 방식(`s += 'a'`와 쉼표)을 재사용하지 않는다. 대상·값·기본값·키를 구별해야 해서 log 배열과 도우미 함수(`tgt`, `src`, `def`, `key`)를 쓴다.
    - 기본값 함수의 name은 다루지 않는다(function-name).
  - 프로젝트 규칙
    - 모든 출력 주장은 실행으로 검증한다.
    - 오답 모델은 예제 코드를 고쳐 실제로 실행한다.
    - 단순화는 meta.simplifications에 쓴다.
    - 뒷장 개념은 링크하거나 "별도 개념"으로 쓴다.
  - 사용자 결정(2026-12-09): 객체 패턴의 null·undefined 확인 순서가 명세와 V8에서 다른 것은 simplifications에 한 문장으로 밝히고, concept.test가 V8 동작을 탐침으로 고정한다. 예제는 이 경우를 쓰지 않는다.
- 유지할 기존 동작: 다른 개념 페이지의 본문·예제(연결 문장 외), 공통 컴포넌트, 기존 학습 순서의 상대 순서.
- 제외 범위
  - 선언(var/let/const)·매개변수 디스트럭처링의 평가 순서(BindingInitialization), for...of 머리·catch 매개변수 디스트럭처링
  - 이터레이터 닫기의 기본 동작(iterable-for-of 예제 9)을 다시 설명하는 것. 링크만 둔다.
  - 기본값이 undefined일 때만 쓰이는 규칙, null·원시 값 디스트럭처링(spread-destructuring)을 다시 설명하는 것. 링크만 둔다.
  - rest 요소의 평가 순서, 계산된 키를 프로퍼티 키로 바꾸는 시점(ToPropertyKey 지연), 대입식의 결과 값, 익명 함수 기본값의 이름
  - 바인딩 패턴의 계산된 키

## 2. 사실과 추정
### 사실 (명세 원문, tc39 ecma262 ES2027 초안)
- 대입 연산자 평가(sec-assignment-operators-runtime-semantics-evaluation)
  - 왼쪽이 ObjectLiteral·ArrayLiteral이 아니면 leftRef를 먼저 평가하고, 오른쪽을 평가한 뒤 PutValue를 한다.
  - 왼쪽이 패턴이면 오른쪽을 먼저 평가하고 DestructuringAssignmentEvaluation을 한다.
- DestructuringAssignmentEvaluation(sec-runtime-semantics-destructuringassignmentevaluation)
  - ObjectAssignmentPattern은 먼저 RequireObjectCoercible(value)을 한 뒤 PropertyDestructuringAssignmentEvaluation을 한다(rest만 있는 형태도 같다).
  - ArrayAssignmentPattern은 GetIterator(value)를 한 뒤 IteratorDestructuringAssignmentEvaluation을 한다. 결과가 정상이든 abrupt든 iteratorRecord.[[Done]]이 false일 때만 IteratorClose(iteratorRecord, result)를 한다.
- [[Done]]이 true가 되는 경우: IteratorStepValue는 `next` 호출, `done` 읽기, `value` 읽기가 던지면 [[Done]]을 true로 둔다. 이터레이터가 done을 돌려줄 때도 true다. 그래서 `next`가 던지면 IteratorClose가 불리지 않는다.
- IteratorDestructuringAssignmentEvaluation의 AssignmentElement(sec-runtime-semantics-iteratordestructuringassignmentevaluation)는 다음 순서로 진행한다.
  1. 대상이 패턴이 아니면 leftRef = Evaluation(대상)
  2. [[Done]]이 false면 IteratorStepValue
  3. 값이 undefined이고 Initializer가 있으면 기본값 평가
  4. 대상이 패턴이면 안쪽 DestructuringAssignmentEvaluation, 아니면 PutValue(leftRef, value)
  - 이 절의 Note 요지: 패턴이 아닌 대상을 이터레이터에 접근하거나 Initializer를 평가하기 전에 평가해 왼쪽에서 오른쪽 순서를 유지한다.
- PropertyDestructuringAssignmentEvaluation(sec-runtime-semantics-propertydestructuringassignmentevaluation): `PropertyName : AssignmentElement`는 PropertyName(계산된 키 포함)을 먼저 평가하고 KeyedDestructuringAssignmentEvaluation을 한다.
- KeyedDestructuringAssignmentEvaluation(sec-runtime-semantics-keyeddestructuringassignmentevaluation)은 다음 순서로 진행한다.
  1. 대상이 패턴이 아니면 leftRef를 먼저 평가한다.
  2. GetV(value, 키)
  3. 값이 undefined이고 Initializer가 있으면 기본값을 평가한다.
  4. 대상이 패턴이면 안쪽 패턴으로 가고, 아니면 PutValue를 한다.
- PutValue(sec-putvalue)
  - 프로퍼티 참조이면 ToObject(base)를 한다. base가 null·undefined면 여기서 TypeError가 난다.
  - 속성 접근 평가(EvaluatePropertyAccessWithIdentifierKey·EvaluatePropertyAccessWithExpressionKey)는 base를 확인하지 않고 Reference Record를 만든다. 대괄호면 키 식도 평가한다.
  - 그래서 `null.z`, `null[k()]`를 대상으로 쓰면 대상 평가는 성공하고(k()는 불린다), 값을 꺼낸 뒤 PutValue에서 TypeError가 난다.
- IteratorClose(sec-iteratorclose): completion이 throw면 return을 부른 뒤 원래 throw completion을 돌려준다. return의 결과와 return이 던진 예외는 무시된다.
- 본문에는 절 번호를 쓰지 않는다. 연산 이름은 위 철자를 쓴다.

### 사실 (Node v24.23.0 vm 실행, 부록 예제, 'use strict' 접두에도 같음)
- 예제 출력
  - 예제 1 partial-assign: `["TypeError","1 old y"]`
  - 예제 2 iterator-interleave: `["src tgt0 next set0=1 tgt1 next set1=2 return"]`
  - 예제 3 object-order: `["key:a tgt0 get:a def set0=D tgt1 get:b set1=B"]`
  - 예제 4 target-timing: `["[\"X\",\"Y\",\"c\"] 2","[\"p\",\"Z\"] 1"]`
  - 예제 5 throw-timing: `["src next key next return TypeError","1"]`
- 제목 그대로 `var x; try { [x, null.z] = [1, 2]; } catch (e) {...}`는 TypeError이고 x는 1이다.
- 오답 모델(예제 원문을 치환해 실행했다. 치환할 문자열은 원문에 정확히 1번 있다)
  - 1A "오류가 나면 아무것도 대입되지 않는다"
    - 치환: `  [x, null.z, y] = [1, 2, 3];` → `  var t = [1, 2, 3];\n  null.z = t[1];\n  x = t[0];\n  y = t[2];`
    - 출력: `["TypeError","old x old y"]` (○×)
  - 1B "대입을 모두 마친 뒤 오류가 난다"
    - 치환: 같은 줄 → `  var t;\n  [x, t, y] = [1, 2, 3];\n  null.z = t;`
    - 출력: `["TypeError","1 3"]` (○×)
  - 2A "오른쪽을 평가한 뒤 대상을 모두 평가하고, 그다음 값을 꺼내 대입한다"
    - 치환: `[tgt(0).v, tgt(1).v] = src();` → `var it = src();\nvar t0 = tgt(0);\nvar t1 = tgt(1);\n[t0.v, t1.v] = it;`
    - 출력: `["src tgt0 tgt1 next set0=1 next set1=2 return"]` (×)
  - 2B "값을 모두 꺼낸 뒤 대상을 평가해 대입한다"
    - 치환: 같은 줄 → `var t0, t1;\n[t0, t1] = src();\ntgt(0).v = t0;\ntgt(1).v = t1;`
    - 출력: `["src next next return tgt0 set0=1 tgt1 set1=2"]` (×)
  - 2C "요소마다 값을 먼저 꺼내고 그다음 대상을 평가한다"
    - 치환: 같은 줄 → `var it = src()[Symbol.iterator]();\nvar v0 = it.next().value;\ntgt(0).v = v0;\nvar v1 = it.next().value;\ntgt(1).v = v1;\nit.return();`
    - 출력: `["src next tgt0 set0=1 next tgt1 set1=2 return"]` (×)
  - 3A "값을 모두 읽고 기본값까지 정한 뒤 대상을 평가한다"
    - 치환: `({ [key('a')]: tgt(0).v = def(), b: tgt(1).v = def() } = source);` → `var t0, t1;\n({ [key('a')]: t0 = def(), b: t1 = def() } = source);\ntgt(0).v = t0;\ntgt(1).v = t1;`
    - 출력: `["key:a get:a def get:b tgt0 set0=D tgt1 set1=B"]` (×)
  - 3B "프로퍼티마다 값을 읽고 기본값을 정한 뒤 대상을 평가한다"
    - 치환: 같은 줄 → `var t0, t1;\n({ [key('a')]: t0 = def() } = source);\ntgt(0).v = t0;\n({ b: t1 = def() } = source);\ntgt(1).v = t1;`
    - 출력: `["key:a get:a def tgt0 set0=D get:b tgt1 set1=B"]` (×)
  - 4A "대상 참조를 모두 먼저 계산한다"
    - 치환: `[arr[i++], arr[i++]] = ['X', 'Y'];` → `var i0 = i++;\nvar i1 = i++;\n[arr[i0], arr[i1]] = ['X', 'Y'];`, `[k, list[k]] = [1, 'Z'];` → `var k0 = k;\n[k, list[k0]] = [1, 'Z'];`
    - 출력: `["[\"X\",\"Y\",\"c\"] 2","[\"Z\",\"q\"] 1"]` (○×). 1번 줄은 이 모델에서도 같으므로 증거가 아니라 사례다.
  - 5A "대상을 평가할 때 점 앞의 null을 먼저 확인한다(키 식도 평가하지 않는다)"
    - 치환: `null[key()]` → `null.q[key()]`
    - 출력: `["src next return TypeError","1"]` (×○)
  - 5B "키 식까지 평가한 뒤 대상 평가에서 null을 확인한다"
    - 치환: `null[key()]` → `null[key()].q`
    - 출력: `["src next key return TypeError","1"]` (×○). 정답과의 차이는 두 번째 `next` 하나다.
- 정리표·본문 탐침(도우미는 같은 tgt/def/key와 배열을 받는 src(vals), Node vm)
  - 단순 대입 `tgt(0).v = (log.push('rhs'), 1)` → `tgt0 rhs set0=1`
  - 배열 패턴 기본값 `[tgt(0).v = def()] = src([undefined])` → `src tgt0 next def set0=D return`
  - 배열 패턴 null은 기본값을 쓰지 않음 `[tgt(0).v = def()] = src([null])` → `src tgt0 next set0=null return`
  - 대상이 패턴 `[{ a: tgt(0).v }] = src([{ get a() {…} }])` → `src next tgt0 get:a set0=1 return`
  - 이터레이터가 먼저 끝나면 `[tgt(0).v, tgt(1).v = def()] = src([1])` → `src tgt0 next set0=1 tgt1 next def set1=D` (return 없음)
  - next가 던지면 닫지 않음: 두 번째 next가 RangeError를 던지는 이터레이터 → `tgt0 next set0=1 tgt1 next RangeError` (return 없음)
  - GetIterator가 대상보다 먼저 `[tgt(0).v] = 5` → `TypeError`만(tgt0 없음)
  - IteratorClose가 원래 오류 유지: return이 RangeError를 던져도 `[null.z] = it` → `return TypeError`
- V8과 명세 차이(Node 24, sloppy·strict 같음)

  | 코드 | V8 결과 | 명세 |
  | - | - | - |
  | `({ a: tgt(0).v } = null)` | `tgt0 TypeError` | RequireObjectCoercible이 먼저라 TypeError만 |
  | `({ a: tgt(0).v } = undefined)` | `tgt0 TypeError` | TypeError만 |
  | `({ ...tgt(0).v } = null)` | `tgt0 TypeError` | TypeError만 |
  | `({ a: tgt(0).v, b: tgt(1).v } = null)` | `tgt0 TypeError`(첫 대상만) | TypeError만 |
  | `({ [key('a')]: tgt(0).v } = null)` | `TypeError` | 같음 |
  | `({ a: { b: tgt(0).v } } = null)` | `TypeError` | 같음 |
  | `({} = null)` | `TypeError` | 같음 |

### 사실 (코드)
- 겹치는 페이지
  - `app/concepts/spread-destructuring/content.mdx:75`: 할당 디스트럭처링은 "오른쪽을 먼저 평가한 뒤 DestructuringAssignmentEvaluation으로 꺼내 대입"하고, 스왑과 괄호를 다룬다. 예제 10은 `params-swap.js`다. 기본값 평가 시점(53-57행, 예제 7)은 선언 디스트럭처링을 다룬다. concept.test에 related 단언이 없다.
  - `app/concepts/spread-destructuring/meta.ts:116`: "for...of 머리와 catch 매개변수의 디스트럭처링, 계산된 키 패턴, 프로퍼티를 대상으로 하는 할당 디스트럭처링은 다루지 않습니다."
  - `app/concepts/operator-precedence/content.mdx:33-35`
    - 단순 대입은 왼쪽 대상을 먼저, 구조 분해 할당은 오른쪽을 먼저 평가한다.
    - 확인용 코드 `[(s += 'a', o).k] = (s += 'b', [1])`의 기록은 `ba`다.
    - "구조 분해 할당은 [스프레드와 디스트럭처링]에서 다룹니다"라고 쓴다.
    - `meta.ts:106`에 같은 문장이 있다. `concept.test.ts:654`에 탐침이 있고, `:799` "선수 개념과 관련 개념이 계획과 같다"(이름에 개수 없음)의 `:808`에 related 목록이 있다.
  - `app/concepts/iterable-for-of/content.mdx:66`, 예제 9: 배열 디스트럭처링이 끝나지 않은 이터레이터를 IteratorClose로 닫는다(정상 완료). 예외 때 닫는 것은 다루지 않는다.
  - 할당 디스트럭처링의 대상·값 평가 순서를 다루는 페이지는 없다(`DestructuringAssignment` grep 결과는 spread-destructuring 본문 1건).
  - `increment-decrement/meta.ts:77`, `for-let:65`, `error-handling:143`, `optional-chaining/meta.ts:91`: 미루는 문장이 아니거나 대상이 맞아 연결하지 않는다.
- 순서
  - order 320 spread-destructuring이 73번째, 330 set-map이 74번째다(새 페이지 뒤로 75번째). 321~329는 비어 있다.
  - 새 페이지는 74번째/107이다.
- 등록 위치(6e05fe8 기준)
  - `tests/e2e/navigation.spec.ts`
    - 117·188행 `toHaveCount(106)`, 125행 `106번째`
    - 학습 순서 블록. 809~818행 spread-destructuring의 다음 개념이 `/concepts/set-map`이고, 823~828행이 set-map 블록이다.
    - 137~162행 '객체' 순위 배열. 값 74·89·90·99·102가 +1 대상이고 개수는 24다.
  - `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`(2308행 106 포함)
  - `app/lib/concepts.test.ts:104,111-112`(106), `app/components/concept/ConceptPager.test.tsx:18,28`(106)
  - `docs/content-guide.md`(개념 목록), `tests/build/build-output.test.ts`(개념별 프리렌더 describe)
- tables.ts 칸은 `{row.kind}`로 그대로 그려지므로 백틱을 쓰지 않는다(`class-field-arrow-functions/tables.ts`의 `'메서드 m() {}'` 방식).
- 예제가 쓰는 문법의 장 순서
  - 36장 이전: 접근자(getter/setter, 16장), 계산된 메서드 이름 `[Symbol.iterator]()`(26장), 이터레이터(34장)
  - 뒷장(simplifications에 밝힌다): try/catch와 e.name(47장), JSON.stringify(43장). 밝히는 문장은 `arguments-object/meta.ts:75` 패턴을 따른다.
  - 모델 2C는 이터레이터를 직접 다루지만 모델 코드라 예제 원문이 아니다.
- MDN ko `Operators/Destructuring_assignment`는 301로 `Operators/Destructuring`(200)으로 옮겨진다. 참고 URL은 `https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Destructuring`을 쓴다.

### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴을 쓴다(class-field-arrow-functions와 같다).
  - 파일: meta.ts, content.mdx, route.tsx, tables.ts(결과 표·정리표 데이터, JSX rows.map), examples/*.js 5개, concept.test.ts
  - 시뮬레이터는 두지 않는다.
- 평가 순서는 log 배열로 보인다.
  - 대상: setter를 가진 객체를 돌려주는 `tgt(i)`
  - 값: 기록하는 이터레이터 `src()` 또는 getter 객체 `source`
  - 기본값: `def()`
  - 키: `key()`
- 설명의 축(동작 원리 h3)
  1. 할당 디스트럭처링은 오른쪽부터, 그다음 항목마다 차례로.
     - 단순 대입과 대비한다(operator-precedence 링크).
     - 배열 패턴은 이터레이터를 얻은 뒤(확인용 코드 `[tgt(0).v] = 5`가 tgt0 없이 TypeError) 요소마다 대상 → 다음 값 → 기본값 → 대입 순서다(명세 Note).
     - 근거는 예제 2다. 모델 2A·2B·2C는 결과와 이유에서 다룬다.
  2. 객체 패턴은 프로퍼티마다 키 → 대상 → 값 읽기 → 기본값 → 대입 순서다.
     - 근거는 예제 3이다. `get:b` 뒤에 def가 없어 값이 undefined일 때만 기본값을 쓴다는 것도 보인다.
  3. 대상은 자기 차례에 평가된다.
     - 앞 요소의 대입 결과가 뒤 대상의 식에 보인다(예제 4 2번 줄).
     - `arr[i++]`(1번 줄)는 사례로만 쓰고 순서의 증거라고 쓰지 않는다.
  4. 중간에 예외가 나면
     - 앞 대입은 남고 뒤 대입은 실행되지 않는다(예제 1).
     - `null[key()]` 대상은 평가 때 키 식까지 평가되고, 값을 꺼낸 뒤 대입(PutValue)할 때 TypeError가 난다(예제 5).
     - 대상 평가·기본값·대입에서 예외가 났고 이터레이터가 아직 끝나지 않았으면 닫는다. iterable-for-of에서 본 IteratorClose와 같고, 원래 오류가 그대로 던져진다.
     - `next` 자체가 던지면 닫지 않는다(확인용 코드).
  5. 대상이 패턴이면 먼저 평가할 대상이 없어 값부터 꺼내 안쪽 패턴으로 간다(정리표 탐침, 본문 한 문장).
  6. 정리표: 칸 중 예제에 없는 것은 "따로 실행해 확인한 값"이라고 밝힌다.
- 표현 원칙
  - "왼쪽/오른쪽을 먼저"는 단순 대입과 할당 디스트럭처링을 늘 구분해 쓴다. "패턴의 대상은 나중에 한꺼번에"로 쓰지 않는다.
  - 순서를 말할 때는 "대상이 패턴이 아니면", "값이 undefined면" 조건을 붙인다.
  - `null.z`의 TypeError 원인은 "대입할 때 null을 객체로 바꿀 수 없어서(PutValue의 ToObject)"다. "null.z를 평가해서"로 쓰지 않는다.
  - "롤백", "트랜잭션", "원자적" 같은 비유를 쓰지 않는다. "앞 대입은 이미 끝났다"로 쓴다.
  - 이터레이터 닫기는 "아직 끝나지 않았으면"([[Done]]이 false) 조건을 붙인다. "예외가 나면 항상 닫는다"로 쓰지 않는다.
  - 범위는 "할당 디스트럭처링(선언 없이 = 로 패턴에 대입)"이다. 선언 디스트럭처링으로 일반화하지 않는다.
- 버린 대안
  - 선언 디스트럭처링 순서까지 다룬다: 대상이 바인딩이라 대상 평가를 관찰할 지점이 없고 범위만 늘어난다.
  - rest 요소 순서, 계산된 키의 ToPropertyKey 지연: 예제가 늘고 관찰이 미묘하다.
  - V8과 명세 차이를 예제로 보인다: 사용자 결정에 따라 simplifications 한 문장으로 둔다.
  - 모델 2B를 `[...src()]` 치환으로 만든다: 스프레드가 이터레이터를 끝까지 돌아 next 횟수와 return 유무가 함께 바뀐다. 모델과 상관없는 차이가 섞여 버렸다.

## 4. 변경 파일
- 추가: `app/concepts/destructuring-assignment/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 5개, concept.test.ts)
- 수정(연결)
  - `app/concepts/spread-destructuring/meta.ts:116`, related
  - `app/concepts/spread-destructuring/content.mdx:75`: 문단 끝에 링크 한 문장
  - `app/concepts/operator-precedence/content.mdx:35`: 마지막 문장
  - `app/concepts/operator-precedence/meta.ts:106`, related
  - `app/concepts/operator-precedence/concept.test.ts:808`: related 목록
- 수정(순위·등록): navigation.spec.ts, helpers.ts, responsive.spec.ts, a11y.spec.ts, concepts.test.ts, ConceptPager.test.tsx, content-guide.md, build-output.test.ts
- finalize 때: `.claude/plans/concept-roadmap-extras-10.md` 4번 행 상태를 대기에서 완료로 바꾸고 이력 줄을 더한다.
- 변경하지 않음
  - 공통 코드
  - iterable-for-of·property-attributes·property-keys·error-handling: 링크만 받는다.
  - optional-chaining·increment-decrement·for-let·error-handling의 관련 문장: 미루는 대상이 맞거나 미루는 문장이 아니다.

## 5. 위험 요소
- 단순 대입과 할당 디스트럭처링을 섞는다 → 예제 2와 모델 2A, 정리표 1행, operator-precedence 연결 문장
- 요소 단위 순서를 뒤집은 오해(값 먼저) → 모델 2C·3B, 흔한 오해 1
- null.z 오류 시점을 잘못 쓴다 → 예제 5와 모델 5A·5B, 금지 패턴
- 이터레이터 닫기를 과잉 일반화한다 → 3절 표현 원칙, next가 던지는 반례와 먼저 끝나는 반례 탐침
- V8과 명세 차이 → simplifications 2의 조건을 2절 표와 맞추고, concept.test가 표의 V8 행을 모두 탐침한다. 정리표 객체 행에는 null 확인 단계를 쓰지 않는다.
- 요약·목표 과잉 일반화 → summary·goals에 "대상이 패턴이 아니면"과 "값이 undefined면" 조건을 넣는다.
- 오답 모델 손 계산 → 모두 치환 실행하고 횟수를 단언한다.
- 퀴즈 explanation 큰따옴표 → 예제 4 출력(`["X","Y","c"]`)은 explanation에 쓰지 않는다.
- 표 칸 백틱 → tables.ts 문자열에 백틱을 쓰지 않는다.
- 순위 누락 → 작업 4 완료 조건
- 장 순서: try/catch·e.name(47장)·JSON.stringify(43장)는 simplifications에 밝힌다. 제너레이터는 쓰지 않는다(46장).

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "destructuring-assignment|할당 디스트럭처링|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/destructuring-assignment`: 학습 순서 74 / 107, 이전 spread-destructuring, 다음 set-map
  2. 결과 표 5행·정리표 4행, 칸 글자가 tables.ts와 같고 백틱이 보이지 않는다
  3. 예제 5 퀴즈 오답·정답 피드백
  4. 375px 가로 스크롤 없음, 콘솔 오류 0
  5. spread-destructuring의 다음 개념과 set-map의 이전 개념이 새 페이지다. spread-destructuring·operator-precedence에 새 링크 문장이 있다.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 5개(부록 원문 그대로), meta.ts, route.tsx, tables.ts
- meta
  - slug `destructuring-assignment`, category `objects`, order 325, reviewedAt null
  - title: "할당 디스트럭처링: [x, null.z] = [1, 2]는 TypeError인데 x는 왜 이미 1일까"
  - summary(160자 이하, '객체' 없음): "선언 없이 = 로 패턴에 대입하는 할당 디스트럭처링이 항목마다 대상 평가, 값 꺼내기, 값이 undefined일 때의 기본값, 대입을 차례로 한다는 것을 기록 예제로 확인합니다. 중간에 TypeError가 나도 앞 대입이 남는 이유와 오류가 나는 시점도 봅니다."
  - tags('객체' 없음): '디스트럭처링', '할당 디스트럭처링', '구조 분해 할당', '평가 순서', '이터레이터', '기본값', 'PutValue', 'IteratorClose'
  - goals
    1. "할당 디스트럭처링은 오른쪽 식을 먼저 평가하고, 배열 패턴에서는 요소마다 대상 평가(대상이 패턴이 아닐 때), 다음 값 꺼내기, 기본값(값이 undefined일 때), 대입이 차례로 일어난다는 것을 예측할 수 있다."
    2. "객체 패턴에서는 프로퍼티마다 키, 대상, 값 읽기, 기본값(값이 undefined일 때), 대입이 차례로 일어난다는 것을 설명할 수 있다."
    3. "대상이 자기 차례에 평가되므로 앞 요소의 대입 결과가 뒤 대상의 식에 보인다는 것을 예측할 수 있다."
    4. "중간에 TypeError가 나면 앞 대입은 남고 뒤 대입은 일어나지 않으며, null.z나 null[k()]처럼 점·대괄호 앞이 null인 대상은 값을 꺼낸 뒤 대입할 때 오류가 난다는 것을 설명할 수 있다."
  - prerequisites: spread-destructuring('스프레드와 디스트럭처링'), iterable-for-of('이터러블과 for...of')
  - related: spread-destructuring, iterable-for-of, operator-precedence, property-attributes, property-keys, error-handling
  - simplifications(평문, 백틱 없음)
    1. 범위: "이 페이지는 선언 없이 = 로 패턴에 대입하는 할당 디스트럭처링만 다룹니다. var·let·const 선언과 매개변수의 디스트럭처링, rest 요소의 순서, 계산된 키를 프로퍼티 키로 바꾸는 시점은 다루지 않습니다."
    2. V8 차이: "명세는 객체 패턴에서 오른쪽 값이 null이나 undefined인지 먼저 확인해 TypeError를 냅니다. 이 페이지 예제를 실행한 Node 24(V8)는 첫 항목(rest 포함)의 키가 계산된 키가 아니고 대상이 o.p 같은 식이면 그 대상 식을 먼저 평가한 뒤 TypeError를 냅니다. 예제는 이 경우를 쓰지 않습니다."
    3. 이터레이터 닫기: "이터레이터를 닫는 IteratorClose와 return 메서드는 이터러블과 for...of 개념에서 다룹니다. 이 페이지는 대상 평가나 대입에서 예외가 났을 때 아직 끝나지 않은 이터레이터도 닫힌다는 것만 봅니다."
    4. 기본값 규칙: "기본값이 값이 undefined일 때만 쓰이는 규칙과 null·원시 값 디스트럭처링은 스프레드와 디스트럭처링 개념에서 다룹니다."
    5. 문법: "예제는 오류를 보이려고 try…catch와 e.name을 쓰고, 배열을 출력하려고 JSON.stringify를 씁니다. 오류 처리는 try/catch/finally 개념에서, JSON.stringify는 JSON 개념에서 다룹니다."
    6. 호스트: "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다."
  - references
    - 명세: Assignment Operators — Runtime Semantics: Evaluation(`sec-assignment-operators-runtime-semantics-evaluation`), DestructuringAssignmentEvaluation, IteratorDestructuringAssignmentEvaluation, KeyedDestructuringAssignmentEvaluation, PutValue, IteratorClose(앵커는 2절 사실의 id)
    - MDN ko: `Operators/Destructuring`
- tables.ts
  - resultRows 5행: 예제 제목과 expectedOutput을 ' / '로 이은 값
  - summaryRows 4행(형태 / 평가 순서). 칸 문자열에 백틱을 쓰지 않는다.

    | 형태 | 평가 순서 |
    | - | - |
    | 단순 대입 대상 = 식 | 대상 → 오른쪽 식 → 대입 |
    | 배열 패턴 [대상 = 기본값] = 식 | 오른쪽 식 → 요소마다(대상 → 다음 값 → 값이 undefined면 기본값 → 대입) → 끝나지 않았으면 닫기 |
    | 객체 패턴 ({ [키]: 대상 = 기본값 } = 식) | 오른쪽 식 → 프로퍼티마다(키 → 대상 → 값 읽기 → 값이 undefined면 기본값 → 대입) |
    | 대상이 패턴 [{ a: 대상 }] = 식 | 오른쪽 식 → 다음 값 → 안쪽 패턴(대상 → 값 읽기 → 대입) → 끝나지 않았으면 닫기 |
- 완료 조건: `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts`가 통과하고, 예제가 부록과 같다.

### 2. 본문
- 대상: content.mdx. 필수 h2(동작 원리/예제/결과와 이유)를 두고, h3는 3절 축 1~6 순서로 쓴다.
- 퀴즈(정답 위치 1·2·1·0·2)
  - 예제 1: `['TypeError / old x old y', 'TypeError / 1 old y', 'TypeError / 1 3']`, answer 1 (1A, 1B)
  - 예제 2: `['src tgt0 tgt1 next set0=1 next set1=2 return', 'src next tgt0 set0=1 next tgt1 set1=2 return', 'src tgt0 next set0=1 tgt1 next set1=2 return', 'src next next return tgt0 set0=1 tgt1 set1=2']`, answer 2 (2A, 2C, 2B)
  - 예제 3: `['key:a get:a def tgt0 set0=D get:b tgt1 set1=B', 'key:a tgt0 get:a def set0=D tgt1 get:b set1=B', 'key:a get:a def get:b tgt0 set0=D tgt1 set1=B']`, answer 1 (3B, 3A)
  - 예제 4: `['["X","Y","c"] 2 / ["p","Z"] 1', '["X","Y","c"] 2 / ["Z","q"] 1']`, answer 0 (4A)
  - 예제 5: `['src next return TypeError / 1', 'src next key return TypeError / 1', 'src next key next return TypeError / 1']`, answer 2 (5A, 5B)
- 결과와 이유
  - 도입: "모델은 예제 코드를 고쳐 실제로 실행한 값"이라고 밝힌다.
  - 결과 표를 둔다.
  - 예제별 단락: 줄마다 이유, 모델의 치환·출력·○×를 쓴다.
  - 예제 4의 1번 줄은 모델 4A에서도 같다(○)고 밝힌다.
- 흔한 오해 Callout 3개
  1. "할당 디스트럭처링은 패턴의 대상을 모두 평가한 뒤 값을 대입한다": 예제 2와 모델 2A, 예제 4의 2번 줄과 모델 4A를 든다. 요소마다 값을 먼저 꺼낸다고 보는 모델 2C·3B도 다르다고 쓴다.
  2. "오류가 나면 디스트럭처링 전체가 없던 일이 된다": 예제 1의 x와 모델 1A를 든다.
  3. "null.z는 평가하는 순간 TypeError다": 예제 5의 key와 두 번째 next, 모델 5A·5B를 든다.
- 주의
  - 3절 표현 원칙을 따른다.
  - 절 번호, "테스트", eval을 쓰지 않는다.
  - 확인용 코드는 본문에 "확인용 코드:"로 적고(operator-precedence 방식), concept.test에 같은 코드를 둔다.
- 완료 조건: 본문의 모든 결과 주장이 예제 출력, 모델 실행, 탐침 가운데 하나로 뒷받침된다. result-tables 테스트가 통과한다.

### 3. concept.test
- 예제를 실행하고, 'use strict' 접두를 붙여도 같은지 확인한다. 제목 그대로의 코드도 탐침한다.
- 오답 모델 10개(1A·1B·2A·2B·2C·3A·3B·4A·5A·5B)를 치환으로 실행한다. 치환 횟수를 단언하고, 2절 값·○×와 대조한다.
- 퀴즈 choices와 answer를 확인한다.
- 2절의 정리표·본문 탐침 8개를 둔다.
- V8 차이 탐침: 2절 표 7행 모두. simplifications 2의 조건과 맞아야 한다.
- 금지 패턴(mdx·simplifications·goals)
  - 정규식: `/롤백/`, `/트랜잭션/`, `/원자적/`, `/복사/`, `/테스트/`, `/\beval\b/`, `/null\.z(를|는|가) 평가(하|할|되)/`, `/항상 닫/`
  - mdx는 Callout title 속성을 지우고 검사한다. 흔한 오해 3의 제목은 잘못된 주장을 인용한 것이기 때문이다.
- 메타('객체' 미포함, summary 160자 이하)와 연결을 단언한다.
- 완료 조건: `npx vitest run app/concepts/destructuring-assignment`가 통과한다.

### 4. 순위·등록
- 6e05fe8(class-field-arrow-functions)과 같은 종류로 등록한다.
- 완료 조건
  - 순위 파일에 `/ 106`·`106번째`·`toHaveCount(106)`·`toBe(106)`이 0건이다.
  - navigation의 `학습 순서 N`이 원본에서 N≥74인 것만 +1 되었다(스크립트로 대조). 새 블록은 74다(이전 spread-destructuring, 다음 set-map).
  - spread-destructuring 블록의 다음 개념 href와 set-map 블록의 이전 개념 href가 새 slug다.
  - '객체' 순위 배열의 값 74·89·90·99·102가 75·90·91·100·103이고, 개수 24는 그대로다.
  - ConceptPager는 `107 / 107`이다.

### 5. 연결
- spread-destructuring
  - meta.ts:116 → "for...of 머리와 catch 매개변수의 디스트럭처링, 바인딩 패턴의 계산된 키는 다루지 않습니다. 프로퍼티를 대상으로 하는 할당 디스트럭처링과 할당 패턴의 키·대상·값이 평가되는 순서는 할당 디스트럭처링 개념에서 다룹니다."
  - related에 새 slug를 더한다.
  - content.mdx:75: 문단 끝("괄호가 없으면 SyntaxError입니다." 뒤)에 "대상이 프로퍼티일 때 대상과 값이 어떤 순서로 평가되는지는 [할당 디스트럭처링](/concepts/destructuring-assignment)에서 다룹니다."를 더한다.
- operator-precedence
  - content.mdx:35 마지막 문장 → "구조 분해 할당은 [스프레드와 디스트럭처링](/concepts/spread-destructuring)에서, 패턴 안의 대상과 값이 평가되는 순서는 [할당 디스트럭처링](/concepts/destructuring-assignment)에서 다룹니다."
  - meta.ts:106 → "왼쪽이 배열·객체 모양인 구조 분해 할당은 오른쪽을 먼저 평가한 뒤 패턴에 대입합니다. 이 동작은 스프레드와 디스트럭처링 개념에서, 패턴 안의 평가 순서는 할당 디스트럭처링 개념에서 다룹니다."
  - related와 concept.test.ts:808의 related 목록에 새 slug를 더한다.
- 완료 조건: 두 페이지의 테스트와 content-integrity가 통과하고, diff가 위 문장·related·테스트 목록뿐이다.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목을 실행한다.
- 완료 조건: 모두 통과한다.

## 9. 추가 개선 후보
- 선언 디스트럭처링과 할당 디스트럭처링의 순서가 관찰 가능하게 다른지 확인한다(탐침 `var [a = def(), b] = src([undefined, 2])` → `src next def next return`).
- 계산된 키의 ToPropertyKey 지연(`[o[k]] = …`에서 toString이 값을 꺼낸 뒤 불린다)

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)
### examples/partial-assign.js
```js
var x = 'old x';
var y = 'old y';
try {
  [x, null.z, y] = [1, 2, 3];
} catch (e) {
  console.log(e.name);
}
console.log(x, y);
```
### examples/iterator-interleave.js
```js
var log = [];
function tgt(i) {
  log.push('tgt' + i);
  return {
    set v(value) {
      log.push('set' + i + '=' + value);
    },
  };
}
function src() {
  log.push('src');
  var n = 0;
  return {
    [Symbol.iterator]() {
      return {
        next() {
          n += 1;
          log.push('next');
          return { value: n, done: n > 2 };
        },
        return() {
          log.push('return');
          return {};
        },
      };
    },
  };
}
[tgt(0).v, tgt(1).v] = src();
console.log(log.join(' '));
```
### examples/object-order.js
```js
var log = [];
function key(name) {
  log.push('key:' + name);
  return name;
}
function tgt(i) {
  log.push('tgt' + i);
  return {
    set v(value) {
      log.push('set' + i + '=' + value);
    },
  };
}
function def() {
  log.push('def');
  return 'D';
}
var source = {
  get a() {
    log.push('get:a');
    return undefined;
  },
  get b() {
    log.push('get:b');
    return 'B';
  },
};
({ [key('a')]: tgt(0).v = def(), b: tgt(1).v = def() } = source);
console.log(log.join(' '));
```
### examples/target-timing.js
```js
var arr = ['a', 'b', 'c'];
var i = 0;
[arr[i++], arr[i++]] = ['X', 'Y'];
console.log(JSON.stringify(arr), i);
var list = ['p', 'q'];
var k = 0;
[k, list[k]] = [1, 'Z'];
console.log(JSON.stringify(list), k);
```
### examples/throw-timing.js
```js
var log = [];
function key() {
  log.push('key');
  return 'z';
}
function src() {
  log.push('src');
  var n = 0;
  return {
    [Symbol.iterator]() {
      return {
        next() {
          n += 1;
          log.push('next');
          return { value: n, done: n > 2 };
        },
        return() {
          log.push('return');
          return {};
        },
      };
    },
  };
}
var x = 'old';
try {
  [x, null[key()]] = src();
} catch (e) {
  log.push(e.name);
}
console.log(log.join(' '));
console.log(x);
```

## 구현 진행

- baseline (2026-12-09, `6e05fe8`): lint·format:check·typecheck 통과, npm test 220 파일 8804개 통과, test:build 820개 통과
- [x] 1. 예제·메타·표 데이터 — 예제 5개가 부록 원문과 바이트 일치(cmp), examples·content-integrity 통과. MDN은 `Operators/Destructuring`(200)
- [x] 2. 본문 — h3 6개(축 1~6), 퀴즈 5개(정답 위치 1·2·1·0·2), 모델 10개 ○×, 흔한 오해 3개, result-tables 통과. 메인이 문장 3곳 보강: 확인용 코드의 `src(값 배열)` 설명, 흔한 오해 3에 점 표기 `null.z` 탐침, simplifications 3에 "기본값 평가" 추가(본문 축 4와 일치)
- [x] 3. concept.test — 64개 통과. 계획 외 추가(서브에이전트): 대상 평가·기본값 평가 예외 때 닫기 탐침(`src return RangeError`, `src tgt0 next return RangeError`), 점 표기 `[tgt(0).v, null.z] = src([1, 2])` → `src tgt0 next set0=1 next return TypeError`, 정리표 단계 대조
- [x] 4. 순위·등록 — 학습 순서 80건 원본 대조(N≥74만 +1, 새 74 블록), `/ 106` 등 0건, '객체' 배열 74·89·90·99·102 → 75·90·91·100·103(24개 유지), 이웃 href, ConceptPager 107, build-output describe 추가
- [x] 5. 연결 — spread-destructuring meta.ts:116·related·content.mdx:75, operator-precedence content.mdx:35·meta.ts:106·related·concept.test related
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 221 파일 8886개 통과, test:build 827개 통과, e2e navigation 16 + 새 페이지 8 통과. 브라우저(임시 dev-check 5191, launch.json 원복): 학습 순서 74 / 107·이전 spread-destructuring·다음 set-map, 정리표 4행(백틱 없음)·결과 표 5행, 예제 5 퀴즈 오답·정답 피드백, 375px scrollWidth 375, 콘솔 오류 0, spread-destructuring·operator-precedence 새 링크 문장
- 리뷰 1차(메인 + Opus 교차, 명세 정확성): Critical·High 0, Medium 3·Low 10. 프로젝트 기준(명세와 다른 서술·근거 없는 결과 주장은 심각도 높음)으로 메인이 모두 반영하고 재검증 통과(lint·format·typecheck, npm test 8890, test:build 827, e2e 24)
  - Medium(수정): 결과와 이유 예제 2의 "세 모델 모두 tgt0과 next의 앞뒤나 return 위치"가 2A에 틀림 → 모델별 차이로 / "그 요소의 처리는 일어나지 않지만"이 예제 5와 충돌 → "나머지 처리" / summary에 "대상이 패턴이 아닐 때" 조건 추가(156자)
  - Low(수정): 도입 조건 범위와 계산된 키 / 명세 Note를 "까닭" 대신 "유지된다고 적습니다" / 근거 탐침 없던 조건 2개에 확인용 코드 추가(먼저 끝나면 뒤 요소는 next 없음, 이미 끝난 뒤 대입 예외는 닫지 않음) / 예제 5의 "그 사이에" → "catch로 넘어가기 전에" / 모델 5A "점 앞" → "대괄호 앞" / 흔한 오해 3에 값을 읽는 null.z는 그 자리에서 TypeError 문장 / simplifications 2를 안쪽 객체 패턴까지 넓히고 V8 탐침 추가(`[{ a: tgt(0).v }] = src([null])` → `src next tgt0 return TypeError`) / simplifications 3 "닫기가 일어나는 조건만 확인" / goals 1·2 조건 보충, 정리표 2행 "끝나지 않았으면 다음 값" / simplifications 5에 RangeError(에러 객체 개념)
- 외부 검토 반영(2026-12-09, 5건 모두 실행·코드로 확인 후 수정): 재검증 통과(lint·format·typecheck, npm test 8892, test:build 827, e2e 24)
  - 중간 1: 정리표 배열 행에 "이터레이터 얻기(이터러블이 아니면 TypeError)", 객체 행에 "null·undefined 확인(명세, 표 위 문장 참고)", 4행 이름을 "배열 요소의 대상이 패턴"으로 바꾸고 안쪽은 "그 패턴의 행을 따른다". 객체 패턴 절 본문과 표 위 문장에 명세의 null 확인과 V8 차이 안내
  - 중간 2: "이터레이터가 끝났다" 정의(done: true를 받았거나 next 호출·결과 읽기가 예외, 명세의 [[Done]]) 추가. "먼저 끝나면" → "next가 done: true를 돌려준 뒤의 요소", next가 던지면 "그때 끝난 상태가 되므로" 닫지 않음
  - 낮음 3: goal 4 "맨 마지막 점·대괄호 바로 앞의 값이 null인 대상", 본문에 null.q[key()]는 대상 평가 중 TypeError(모델 5A)
  - 낮음 4: simplifications 2를 "명세와 엔진의 차이:"로 표시하고 조건을 "첫 항목이 rest 요소이거나 계산된 키가 아닌 프로퍼티이고 대상이 o.p·o[k()]처럼 참조를 만드는 식이면 … 둘째 항목부터는 평가하지 않습니다"로. 위치는 사용자 결정(단순화에 한 문장)과 기존 페이지 관례(event-handler-scope·form-named-access)대로 simplifications에 둠(별도 메타 필드 없음, 만들면 공통 코드 변경). V8 탐침 2개 추가(`o[key('p')]` → `key:p TypeError`, 둘째 항목 rest 미평가)
  - 낮음 5: 결과와 이유 도입 "모델은 실제와 다른 규칙을 가정하고, 그 규칙대로 동작하도록 예제 코드를 고쳐 실행한 결과입니다."
- 외부 재검토 반영(2026-12-09, 3건 + 선택 2건 모두 수정): 재검증은 아래 줄
  - 1: 「중간에 예외가 나면」 둘째 문단에서 null.q[key()] 문장을 문단 끝으로 옮김("다만 마지막 접근의 앞부분 식 자체는 대상 평가 때 평가됩니다."). 끼운 문장 뒤 "오류는 값을 꺼낸 뒤 대입할 때"의 주어가 바뀌던 문제
  - 2: 객체 패턴 절 첫 문장 "명세상, 받은 값이 null이나 undefined인지부터 확인해"
  - 3: simplifications 2 "참조를 만드는 식" → "o.p·o[k()] 같은 프로퍼티 접근식", "(키 식 포함)" → "(o[k()]의 k() 포함)". Node 24 vm에서 with + Proxy has 트랩 탐침: `({ a: x } = null)`·`({ x } = null)`·`({ ...r } = null)`은 has:x 없이 TypeError, `({ a: x.p } = null)`은 has:x 후 TypeError, 대조군 `({ a: x } = {})`은 has:x. 식별자 대상은 명세 순서대로 null 확인이 먼저
  - 선택: 정리표 4행 안쪽 괄호에 "꺼낸 값의 null·undefined 확인" 추가 / src([1]) 확인용 코드와 기록을 "값 1" 설명 앞으로
- reviewedAt: 사용자 결정으로 2026-12-09 기록(meta.ts, concept.test 단언 갱신)

## 구현 결과

### 계획 대비 실제 구현
- 계획한 범위대로 구현했다: 예제 5, 퀴즈 5(정답 위치 1·2·1·0·2), 결과 표 5행, 정리표 4행, 모델 10개 실행 대조, 흔한 오해 3, spread-destructuring·operator-precedence 연결, 74번째 이후 순위 +1과 등록(전체 107).
- 달라진 점:
  - 리뷰와 외부 검토로 본문에 "이터레이터가 끝났다"의 정의(명세의 [[Done]])와 객체 패턴의 명세상 null·undefined 확인, V8 차이 안내를 더했다.
  - 정리표에 이터레이터 얻기와 null·undefined 확인 단계를 넣고, 넷째 행을 "배열 요소의 대상이 패턴"으로 바꿨다.
  - simplifications 2는 "명세와 엔진의 차이:"로 표시하고 조건을 "프로퍼티 접근식"으로 좁혔다. V8 탐침 표는 10행이 되었다.
  - 학습 목표 1·2·4에 조건(이터레이터가 끝나지 않았을 때, 대상이 패턴이 아닐 때, 맨 마지막 점·대괄호 바로 앞의 값이 null)을 넣었다.
- reviewedAt은 사용자 결정으로 2026-12-09.

### 코드 리뷰
- 1차 리뷰(메인 + Opus 교차, 명세 정확성): Critical·High 0, Medium 3·Low 10을 프로젝트 기준대로 모두 반영했다.
- 외부 검토 2회: 1회차 5건, 재검토 3건과 선택 2건을 모두 반영했다. 남긴 Medium·Low 없음.

### 후속 작업
- [ ] 선언 디스트럭처링과 할당 디스트럭처링의 순서가 관찰 가능하게 다른지(`var [a = def(), b] = src([undefined, 2])` → `src next def next return`). 별도 개념 후보.
- [ ] 계산된 키의 ToPropertyKey 지연(`[o[k]] = …`에서 toString이 값을 꺼낸 뒤 불린다). 별도 개념 후보.

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [무검토 승인] 결과를 최종 값이 아니라 기록 문자열(`src tgt0 next set0=1 …`)로 보였다 — 최종 값만으로는 "오른쪽 식 → 모든 대상 → 모든 값"(모델 2A) 같은 순서 모델을 배제할 수 없다. 이터러블과 대상 식이 부를 때마다 기록을 남기는 trace 도우미를 concept.test에 두고, 모델 10개는 예제 원문을 치환(횟수 단언)해 실제로 실행했다.
- [무검토 승인] 예제 5에 `null[key()]`를 쓰고 모델 5A(`null.q[key()]`)·5B(`null[key()].q`)와 대조했다 — "대상 평가 때 null을 확인한다"와 "값을 꺼낸 뒤 대입할 때 오류가 난다"를 가르는 증거는 오류보다 먼저 일어난 두 번째 `next` 하나다.
- [Claude 판단] 외부 검토 낮음 4(엔진 차이를 단순화와 분리)에 대해 위치는 옮기지 않고 "명세와 엔진의 차이:" 표시만 붙였다 — 메타에 별도 필드가 없어 만들면 공통 레이아웃 코드를 바꿔야 하고, 앞서 사용자가 "단순화에 한 문장"으로 정했으며 event-handler-scope·form-named-access도 같은 자리에 둔다.
- [Claude 판단] 재검토의 "식별자 대상은 순서가 어긋나지 않는다"를 그대로 받지 않고 with + Proxy has 트랩으로 실행해 확인한 뒤 조건을 "프로퍼티 접근식"으로 좁혔다 — 대조군(`= {}`)에서 has:x가 나와 탐침이 동작함을 함께 보였다.
- [Claude 판단] 1차 리뷰의 Medium·Low 13건을 사용자에게 묻지 않고 모두 고쳤다 — 이 프로젝트에서는 명세와 다른 서술·근거 없는 결과 주장이 결과가 맞아도 심각도가 높다.
- V8이 명세와 다르게 대상 식을 먼저 평가하는 경우는 simplifications에 한 문장으로 밝히고 예제는 그 경우를 쓰지 않는다 — 사용자 결정.

#### 배경지식
- 단순 대입은 왼쪽 참조를 먼저 평가하지만, 왼쪽이 패턴이면 오른쪽 식을 먼저 평가한 뒤 DestructuringAssignmentEvaluation을 한다.
- 배열 패턴: GetIterator → 요소마다(대상이 패턴이 아니면 대상 평가 → 끝나지 않았으면 IteratorStepValue → 값이 undefined면 기본값 → PutValue 또는 안쪽 패턴) → [[Done]]이 false일 때만 IteratorClose. [[Done]]은 done: true를 받거나 next 호출·결과 읽기가 예외일 때 true가 된다.
- 객체 패턴: RequireObjectCoercible → 프로퍼티마다 키 → 대상 → GetV → 기본값 → PutValue.
- 프로퍼티 접근식을 평가할 때는 앞부분 값을 확인하지 않고 참조만 만든다. null 확인은 PutValue의 ToObject에서 일어난다.
- IteratorClose는 원래 throw completion을 유지한다(return이 불려도 원래 예외가 이어진다).

#### 확인 질문
1. `[x, null.z] = [1, 2]`에서 TypeError가 나는데도 x가 1인 이유는? 오류는 정확히 어느 단계에서 나는가?
   <details><summary>답</summary>요소마다 대상 평가 → 값 꺼내기 → 대입을 차례로 하므로 첫 요소의 대입이 이미 끝났다. `null.z`는 대상 평가 때 참조만 만들고, 두 번째 값을 꺼낸 뒤 PutValue가 null을 ToObject로 바꾸지 못해 TypeError가 난다. 근거: 예제 1·5, content.mdx 「중간에 예외가 나면」.</details>
2. 예제 5에서 모델 5B(`null[key()].q`)의 출력이 실제와 다른 단 하나의 지점은 무엇이고, 그것이 무엇을 증명하는가?
   <details><summary>답</summary>두 번째 `next`. 5B는 key까지 평가하지만 대상 평가에서 오류가 나 값을 꺼내지 않는다. 실제 기록에는 오류 전에 두 번째 next가 있으므로 오류가 값을 꺼낸 뒤 대입할 때 난다는 것을 보여 준다. 근거: 결과와 이유 예제 5.</details>
3. `next`가 예외를 던지면 return(닫기)이 불리지 않는데, 대입에서 예외가 나면 불리는 이유는? 대입 예외인데도 닫지 않는 경우는?
   <details><summary>답</summary>next가 던지면 그때 [[Done]]이 true가 되어 IteratorClose를 하지 않는다. 대입 예외는 이터레이터가 아직 끝나지 않았으므로 닫는다. 이미 done: true를 받은 뒤의 대입 예외(`[tgt(0).v, null.z] = src([1])` → `… next TypeError`)는 닫지 않는다. 근거: content.mdx 「중간에 예외가 나면」.</details>
4. simplifications 2의 조건을 "참조를 만드는 식"이 아니라 "프로퍼티 접근식"으로 쓴 이유는?
   <details><summary>답</summary>명세상 식별자 대상도 참조로 평가되지만, Node 24에서 with + Proxy has 트랩으로 확인하니 `({ a: x } = null)` 등 식별자 대상은 null 확인 전에 평가되지 않았고 `({ a: x.p } = null)`만 x를 먼저 찾았다. 근거: 계획 구현 진행 "외부 재검토 반영".</details>

