# Set 집합 메서드(set-methods) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-17
- 기준: `main` @ `9f63fcc`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "Set 집합 메서드: `a.difference(b)`는 왜 b가 작으면 has 대신 keys를 부를까"가 학습 순서 87번째(전체 122개)로 추가됩니다. 앞은 "Object.groupBy와 Map.groupBy", 뒤는 "script의 async와 defer"입니다.
- 페이지가 실행 결과로 보이는 것
  - union 같은 메서드의 인수는 Set이 아니어도 됩니다. 크기(size)·has·keys를 가진 객체면 되고, 그래서 Map도 받지만 배열은 size가 없어 TypeError입니다. 인수가 진짜 Set이어도 그 size·has·keys를 읽어 씁니다.
  - union·intersection·difference·symmetricDifference는 원래 Set을 바꾸지 않고 새 Set을 돌려주고, 나머지 셋(isSubsetOf·isSupersetOf·isDisjointFrom)은 true나 false를 돌려줍니다.
  - 메서드는 인수에서 size·has·keys를 차례로 읽으며 하나씩 바로 검사합니다(앞의 것이 잘못되면 뒤의 것은 읽지 않습니다). 그 메서드가 쓰지 않는 것(union의 has)도 읽고, 쓰지 않을 keys가 함수가 아니어도 TypeError입니다.
  - difference·intersection·isDisjointFrom은 내 원소 수와 인수의 size를 비교해, 인수가 크거나 같으면 내 원소마다 인수의 has를 부르고, 작으면 인수의 keys를 돕니다(크기가 같을 때도 has 쪽인 것을 따로 실행해 확인합니다). 비교에 쓰는 것은 실제 원소 수가 아니라 size 값입니다.
  - 결과 순서: intersection은 어느 쪽을 돌았느냐에 따라 순서가 바뀌고, difference는 늘 원래 Set 순서, union은 원래 Set의 값 뒤에 새 값이 keys 순서로 붙습니다.
  - isSubsetOf·isSupersetOf는 size만 보고 has·keys를 부르지 않은 채 false를 돌려주기도 합니다.
  - 일곱 메서드가 인수의 크기에 따라 무엇을 부르는지 한 표로 비교합니다.
- 예제 5개(예측 퀴즈 5개), 결과 표, 일곱 메서드 비교 표(7행), 흔한 오해 4개를 둡니다.
- "Set과 Map" 페이지의 도입부와 설명 목록, "Promise와 Map·Set의 상속" 페이지의 설명 목록과 본문 한 문장에 있는 "Set 메서드(union 등)는 다루지 않는다" 문장이 새 페이지를 가리키게 바뀝니다. 그 페이지들의 검토 날짜는 그대로입니다.
- 87번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 페이지 본문과 예제(위 미룸 문장 제외). "Promise와 Map·Set의 상속"의 "union 같은 메서드도 species를 읽지 않는다" 문장은 그대로 둡니다.
- "Set과 Map"의 getOrInsert 미룸 문장은 그대로 둡니다.
- 사이트 공통 화면과 공통 코드.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/set-methods`, 학습 순서는 로드맵대로 "Object.groupBy와 Map.groupBy" 바로 뒤입니다. 제목은 로드맵 가제 그대로입니다.
- 제목의 "왜"는 명세가 정한 단계(크기 비교 분기)로 답합니다. 작은 쪽을 돌면 빠르다는 성능·설계 의도는 명세가 적지 않아 쓰지 않습니다(groupBy 때와 같은 결정).
- 로드맵 예제 그대로 "크기 10인 인수"는 실제로 값이 하나뿐인 객체로 만듭니다. 비교에 쓰는 것이 실제 개수가 아니라 size 값이라는 것을 같은 예제로 보이기 위해서입니다.
- "set-like 객체"라는 말은 명세 용어가 아니라(명세는 Set Record) MDN이 쓰는 말이라, 이 페이지에서는 "size·has·keys를 가진 객체"라고 한 번 정의하고 씁니다.
- 결과 Set이 상속한 클래스가 아니라 Set이라는 것(species)은 "Promise와 Map·Set의 상속"이 이미 다루므로 다시 예제로 보이지 않고 링크만 합니다.
- 다루지 않는 것: has가 원래 Set을 바꾸는 경우, keys가 같은 값을 여러 번 내는 경우, 결과를 정한 뒤 keys 이터레이터를 닫는 단계, has의 반환값을 불리언으로 바꾸는 단계, keys가 객체가 아닌 값을 돌려줄 때의 오류, keys가 낸 -0을 +0으로 바꾸는 단계, 숫자가 아닌 size를 숫자로 바꾸는 규칙과 size가 Infinity인 경우(size는 소수점 아래를 버린 값이 음수이면 RangeError라는 것까지만 씁니다), 메서드를 Set이 아닌 값에 빌려 부를 때의 오류.
- 같은 크기·진짜 Set 인수·읽기 순서처럼 예제에 없는 주장은 확인용 코드로 실행해 테스트로 고정합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "작은 쪽을 돈다"는 일곱 메서드 중 세 개에만 맞습니다(union·symmetricDifference는 늘 keys를 돌고, isSubsetOf·isSupersetOf는 크기로 먼저 끝내기도 하고 그렇지 않으면 각각 has·keys만 씁니다). 문장마다 어느 메서드 이야기인지 한정합니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 5개, 메타데이터, 결과 표·비교 표 데이터를 만듭니다.
2. 본문 — 동작 원리 7개 절, 예제·퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표, 확인용 코드, 금지 표현을 테스트로 고정합니다.
4. 순위·등록 — 학습 순서가 밀린 테스트와 e2e·빌드 검사 등록을 맞춥니다.
5. 연결 — "Set과 Map"과 "Promise와 Map·Set의 상속"의 미룸 문장을 새 페이지에 연결합니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 모두 실행하고 화면을 확인합니다.

**규모**: 파일 약 22개(새 파일 10개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (메서드별 분기 일반화 위험, 명세 판 차이, 원인 귀속)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 13의 4번(`.claude/plans/concept-roadmap-extras-13.md` 개념 목록 4행, "계획 때 확인할 것" 4번)을 새 개념 페이지로 쓴다.
  - 명세의 GetSetRecord(객체 아니면 TypeError → size Get → ToNumber, NaN이면 TypeError → ToIntegerOrInfinity, 음수면 RangeError → has Get, 호출 가능 아니면 TypeError → keys Get, 호출 가능 아니면 TypeError)와 일곱 메서드의 크기 비교 분기로 설명한다.
  - 결과 순서(intersection이 어느 쪽 순서를 따르는지 등)를 실행과 명세로 확인한다(로드맵 지시).
  - `set-map`의 SameValueZero는 링크하고, `promise-map-set-subclass`의 species 문장과 겹치지 않게 한다(로드맵 지시).
- 유지할 동작: 공통 코드, 다른 개념 본문·예제(5단계 미룸 문장 제외).
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 밝힘): has 호출 중 this Set이 바뀌는 경우(원소 수를 다시 세고 같은 원소를 두 번 볼 수 있다는 NOTE), keys 이터레이터가 같은 값을 여러 번 내는 경우, isSupersetOf·isDisjointFrom이 결과를 정한 뒤 IteratorClose로 keys 이터레이터를 닫는 것, keys가 객체가 아닌 값을 돌려줄 때의 TypeError(GetIteratorFromMethod), has 반환값의 ToBoolean, size의 ToIntegerOrInfinity(정수 아닌 값 버림·Infinity), keys 값의 CanonicalizeKeyedCollectionKey(-0 → +0), this가 Set이 아닐 때의 TypeError(RequireInternalSlot), 결과 Set의 species(링크), 성능·설계 의도, 이후 판의 기능.

## 2. 사실과 추정
### 사실
- 명세 사본: 초안 `/private/tmp/claude-502/s/944311936319/scratchpad/gb/draft.html`(2026-12-16 받음), ES2025 `/private/tmp/claude-502/s/944311936319/scratchpad/ih/spec/es2025.html`, ES2024 `gb/es2024.html`(Set 메서드·GetSetRecord 0건 → ES2025에 추가). 추출기 `gb/sec.py <파일> <id…>`, 초안 추출본 `sm/spec.txt`.
  - GetSetRecord(`sec-getsetrecord`): 위 1절 순서. 초안·ES2025 모두 같은 단계, 변수 이름만 다름(ES2025 `numSize`, 초안 `numberSize`).
  - union(`sec-set.prototype.union`)·symmetricDifference: 크기 비교 없이 GetIteratorFromMethod(other, keys)로 keys를 돌고, 결과 목록은 this의 [[SetData]]로 시작해 새 값을 끝에 붙인다(symmetricDifference는 this에 있던 값을 지운다).
  - intersection(`sec-set.prototype.intersection`): `SetDataSize(this) ≤ other.[[Size]]`면 this를 index 순으로 돌며 has를 Call(true면 결과 끝에 붙임) → 결과는 this 순서. 아니면 keys를 돌며 this에 있으면 붙임 → 결과는 keys 순서.
  - difference(`sec-set.prototype.difference`): 결과 목록을 this의 [[SetData]]로 시작하고, ≤이면 has로, 아니면 keys로 찾은 값을 그 자리에서 empty로 바꾼다 → 결과는 늘 this 순서.
  - isSubsetOf: `SetDataSize(this) > other.[[Size]]`면 바로 false(has를 부르지 않음), 아니면 this마다 has. isSupersetOf: `SetDataSize(this) < other.[[Size]]`면 바로 false(keys를 부르지 않음), 아니면 keys를 돌며 this에 없으면 IteratorClose 후 false. isDisjointFrom: ≤이면 has, 아니면 keys(this에 있으면 IteratorClose 후 false).
  - Set을 돌려주는 네 메서드(union·intersection·difference·symmetricDifference)의 결과는 `OrdinaryObjectCreate(%Set.prototype%, « [[SetData]] »)`로 만든다. isSubsetOf·isSupersetOf·isDisjointFrom은 불리언을 돌려준다(확인용 코드 `typeof`)(species를 읽지 않음, `promise-map-set-subclass/content.mdx:61`이 이미 씀).
  - 판 차이: ES2025 사본은 this를 `O`, 인수 레코드를 `otherRec`, 이터레이터를 `keysIter`, 원소를 `e`로 쓰고 초안은 `set`·`otherRecord`·`keysIterator`·`entry`로 쓴다. 단계는 같다. 인용 후보 중 두 사본에 같은 글자로 있는 문장(사본은 NBSP를 공백으로 바꿔 비교): `Let rawSize be ? Get(obj, "size").`, `Let has be ? Get(obj, "has").`, `Let keys be ? Get(obj, "keys").`, `If IsCallable(keys) is false, throw a TypeError exception.`, `If intSize < 0, throw a RangeError exception.`, `Let result be OrdinaryObjectCreate(%Set.prototype%, « [[SetData]] »).`. 크기 비교 문장(`If SetDataSize(set.[[SetData]]) ≤ otherRecord.[[Size]], then`)은 판마다 변수 이름이 달라 인용하지 않고 풀어 쓴다.
- 실행(Node 24.23 vm, `sm/run.mjs`, 5개 모두 `'use strict';` 접두에도 같은 출력, Node 22.23.4에서도 같은 출력): 부록 "예제 출력".
- 오답 모델 12개(`sm/models.mjs`, 모두 실제와 다르고 strict 접두에도 같은 출력): 부록.
- 비교 표 7행(`sm/table.mjs`, strict 동일): 부록.
- 확인용 코드(`sm/check.mjs`, 실측, strict 동일): 부록.
- 기존 페이지 겹침(절까지 읽음):
  - `set-map`(330): SameValueZero, 삽입 순서. 도입부 `content.mdx:5` "ES2025의 Set 메서드(`union` 등), 성능, 가비지 컬렉션은 별도 개념이고, `try...catch`는 …에서 다룹니다." 설명 목록 `meta.ts:104` "ES2025판의 Set 메서드(union 등), ES2026판의 getOrInsert는 책 범위 밖이라 다루지 않습니다. Map.groupBy는 …". 두 문장 모두 테스트가 고정하지 않는다(`set-map/concept.test.ts` grep 0건). related는 `meta.ts:32-44`(11개, 끝이 `group-by`).
  - `promise-map-set-subclass`(443, 뒤 순서): `content.mdx:61` "새 `Set`을 돌려주는 ES2025판의 `union` 같은 메서드도 species를 읽지 않고 `Set.prototype`을 프로토타입으로 결과를 만듭니다."(`concept.test.ts:127`이 문장 전체 고정 → 고치지 않음). `content.mdx:136` 목록 "ES2025판의 `Set.prototype.union` 같은 새 메서드(결과가 species를 읽지 않는다는 것만 위에서 썼습니다)", `meta.ts:86` "ES2025판의 Set.prototype.union 등은 species를 읽지 않는다는 것만 쓰고, …". related 고정 테스트 `concept.test.ts:583-597`("11개", 끝이 `group-by`).
  - `iterable-for-of`(310): 이터레이터 프로토콜, 배열의 `values()`. → 링크만.
  - `property-attributes`(150): 접근자 프로퍼티(get). 예제 3의 getter. → 링크만.
  - `group-by`(331): keys 등 없음. 연결하지 않음.
  - `grep -rn "union\|intersection\|difference\|isSubsetOf\|isDisjointFrom\|set-like\|GetSetRecord" app/concepts`(group-by 제외) 결과는 위 다섯 곳뿐.
- 장 순서(예제·본문이 쓰는 것): 객체 리터럴 getter(property-attributes 150), 화살표 없음, 배열 `includes`(array-method-pitfalls, 예제 사용 선례 있음), 배열 `values()`(iterable-for-of 310), 스프레드 `[...s]`(spread-destructuring 320), Map(set-map 330). **뒤 순서**: `JSON.stringify`(json 420), `try…catch`(error-handling 470), species(promise-map-set-subclass 443) → simplifications와 related로 밝힌다(group-by 관례).
- 순위: 현재 121개, order ≤ 332는 86개(`group-by` 331이 86번째). 새 개념은 87번째/122, 다음은 `script-async-defer`(340).
- 고정 테스트(group-by 때와 같은 묶음): `tests/e2e/navigation.spec.ts`(카드 수 121·마지막 121번째·`/ 121` pager 블록·'객체' 검색 26개(`:69, 84, 145, 190`)와 순위 배열 `:160-178`, group-by 블록 다음 href `:1012-1015`, script-async-defer 블록 이전 href `:1022-1025`), `tests/e2e/responsive.spec.ts:2582`(article 121)·경로 케이스, `tests/e2e/a11y.spec.ts`(경로 목록·케이스), `tests/e2e/helpers.ts:23` 뒤(경로 상수), `app/lib/concepts.test.ts:104·111·112`(121), `app/components/concept/ConceptPager.test.tsx`(121), `tests/build/build-output.test.ts:2808` 뒤(개념별 describe), `docs/content-guide.md:226`(경로 등록 목록 끝 `group-by` 뒤).
- 검색: `filterConcepts`(`app/lib/concepts.ts:91`)는 title·summary·tags. 새 summary에 '객체'가 있으므로 '객체' 검색 결과가 27개가 되고 순위 배열에 '87'이 들어가며 87 이상은 1씩 밀린다(101→102, 102→103, 112→113, 117→118).

### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/set-methods/examples/*.js` 5개, `meta.ts`, `tables.ts`, `route.tsx`(group-by와 같은 내용, slug만 다름).
- 현재: 없음.
- 변경:
  - 예제 5개는 부록 원문 그대로(줄 바꿈·공백 포함, 저장소 예제는 Prettier 제외).
  - `meta.ts`
    - slug `set-methods`, title `Set 집합 메서드: a.difference(b)는 왜 b가 작으면 has 대신 keys를 부를까`, category `objects`, order 332, reviewedAt `null`(마무리 때 그날 날짜).
    - summary(158자): `ES2025판 Set의 집합 메서드는 인수의 size·has·keys를 차례로 검사하고, difference 등은 size를 비교해 has를 부를지 keys를 돌지 정합니다. Map 같은 set-like 객체는 받고 배열은 TypeError인 이유와 결과 순서를 실행으로 확인합니다.`
    - tags: `Set`, `union`, `intersection`, `difference`, `symmetricDifference`, `isSubsetOf`, `isSupersetOf`, `isDisjointFrom`, `set-like`, `GetSetRecord`, `집합`.
    - goals 4개: (1) 집합 메서드의 인수는 size·has·keys를 가진 객체면 되므로 Map은 받고 배열은 TypeError라는 것과, union 같은 메서드는 원래 Set을 바꾸지 않고 새 Set을 돌려준다는 것을 예측 (2) 메서드가 쓰지 않을 것까지 size·has·keys를 차례로 읽으며 검사한다는 것을 호출 기록으로 설명 (3) difference·intersection·isDisjointFrom이 원래 Set의 원소 수와 인수의 size 값을 비교해 has를 부를지 keys를 돌지 정하고, intersection의 결과 순서가 그 분기에 따라 달라진다는 것을 예측 (4) union·symmetricDifference는 늘 keys를 돌고 isSubsetOf·isSupersetOf는 size만으로 false를 정하기도 한다는 것을 일곱 메서드 비교로 설명.
    - prerequisites: `set-map`, `iterable-for-of`, `property-attributes`.
    - related: `set-map`, `iterable-for-of`, `property-attributes`, `error-handling`, `json`, `promise-map-set-subclass`(모두 본문에서 링크한다).
    - examples 5개(id = 파일명 확장자 뺀 것, runtime `ecmascript`, expectedOutput = 부록 출력).
    - simplifications(본문과 같은 범위로):
      1. "Set의 집합 메서드는 ES2025판에 추가되어 책 범위 밖입니다. 예제는 Node 24의 vm에서 스크립트로 실행했고 'use strict'를 붙여도 출력이 같습니다. 예제의 console은 호스트가 제공하는 API입니다."
      2. "명세는 인수에서 읽은 size·has·keys를 Set Record로 묶습니다. 이 페이지는 그런 인수를 MDN처럼 set-like 객체라고 부르고, size·has·keys를 가진 객체라는 뜻으로만 씁니다."
      3. "has가 원래 Set을 바꾸는 경우, keys가 같은 값을 여러 번 내는 경우, 결과를 정한 뒤 keys 이터레이터를 닫는 단계, has의 반환값을 불리언으로 바꾸는 단계, keys가 객체가 아닌 값을 돌려줄 때의 TypeError, size가 정수가 아닐 때 버리는 단계, keys가 낸 -0을 +0으로 바꾸는 단계, 메서드를 Set이 아닌 값에 빌려 부를 때의 TypeError는 다루지 않습니다. 정수로 바꾼 size가 음수이면 RangeError라는 것까지만 씁니다."
      4. "결과 Set의 프로토타입이 하위 클래스가 아니라 Set.prototype이라는 것은 Promise와 Map·Set의 상속 개념에서 다룹니다. Set이 값을 SameValueZero로 구분하고 삽입 순서로 도는 것은 Set과 Map 개념에서, keys가 돌려주는 이터레이터는 이터러블과 for...of 개념에서, 예제의 getter는 프로퍼티 어트리뷰트 개념에서 다룹니다."
      5. "예제는 오류를 try…catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다. 출력에 Set의 값을 보이려고 JSON.stringify를 씁니다(JSON 개념)."
      6. "성능처럼 명세가 적지 않은 설계 의도는 다루지 않습니다."
      7. "명세 링크는 현재 초안입니다. ES2025판과 초안은 단계가 같고 변수 이름만 다릅니다. 인용은 두 판에 글자가 같은 문장만 씁니다."
    - references: 명세 초안 `sec-getsetrecord`, `sec-set.prototype.difference`, `sec-set.prototype.intersection`, `sec-set.prototype.union`, `sec-set.prototype.issubsetof`, MDN `Set`(영문, set-like 객체 절)·`Set.prototype.difference`(영문). URL은 `const SPEC = 'https://tc39.es/ecma262/#'` + id(초안 사본에서 id 존재 확인함).
  - `tables.ts`: `resultRows`(예제 5개, 칸은 출력 줄을 ` / `로 이은 것), `compareRows`(부록 비교 표 7행: 메서드, b.size 10일 때 부른 것, 결과, b.size 1일 때 부른 것, 결과). 칸에 백틱 금지, `<` 금지(결과 표 칸 규칙, docs/content-guide.md). 부른 것이 없으면 `없음`.
- 이유: group-by와 같은 구성(표 데이터를 content와 test가 함께 씀). 시뮬레이터는 두지 않는다(로드맵 "표 + 퀴즈").
- 주의사항: 예제 줄 번호를 본문이 가리키므로 부록 원문을 그대로 쓴다. `console.log`에는 원시 값·불리언·`JSON.stringify` 결과만(AGENTS). Set을 직접 찍지 않는다(`[...s]`를 JSON으로).
- 완료 조건: 5개 예제가 `npx vitest run tests/examples.test.ts`에서 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/set-methods/content.mdx`.
- 변경(구성, group-by와 같은 형식):
  - 도입 2문단: 질문("`new Set([1, 2, 3]).difference(b)`는 b의 size가 10이면 has를 세 번 부르고, 1이면 keys만 부릅니다. 왜일까요?") → 한 문장 답(명세가 원래 Set의 원소 수와 인수의 size를 비교해 분기를 정함) → 이 페이지가 따라가는 갈래와 전제(`set-map`, `iterable-for-of`, `property-attributes`), 예제 실행 환경 한 문장.
  - `## 동작 원리`
    1. `### 인수는 size·has·keys를 가진 객체면 된다` — 일곱 메서드는 인수에서 GetSetRecord로 size·has·keys를 읽는다. set-like 객체를 여기서 정의. 예제 1: Map은 세 가지를 가져서 받고, keys가 키만 내므로 `[1,2,3]`(entries가 아님). 배열은 size가 없어 Get이 undefined → ToNumber가 NaN → TypeError(인용 `Let rawSize be ? Get(obj, "size").`). 배열이 이터러블이라도 받지 않는다(모델 1A 배제). 9행 `a.size` 2: 결과는 새 Set이고 a는 그대로(모델 1C 배제). 10~11행: 직접 만든 객체도 받는다. 인수가 진짜 Set이어도 내부 데이터를 바로 쓰지 않고 그 Set의 size·has·keys를 읽어 부른다(확인용 코드: has를 바꾼 하위 클래스 인스턴스를 인수로 주면 그 has가 불림). 새 Set을 돌려주는 것은 union·intersection·difference·symmetricDifference 넷이고(인용 `Let result be OrdinaryObjectCreate(%Set.prototype%, « [[SetData]] »).`), 나머지 셋은 불리언을 돌려준다고 이 절에서 밝힌다. 결과 Set의 프로토타입이 하위 클래스가 아니라는 것은 [Promise와 Map·Set의 상속](/concepts/promise-map-set-subclass) 링크(뒤 순서 개념).
    2. `### size·has·keys를 차례로 읽으며 하나씩 검사한다` — GetSetRecord가 size를 읽어 검사하고, has를 읽어 검사하고, keys를 읽어 검사한다(앞에서 오류가 나면 뒤는 읽지 않는다 — 확인용 코드 2개: size가 없으면 `get size / TypeError`, has가 함수가 아니면 `get has / TypeError`)(인용 `Let has be ? Get(obj, "has").`, `Let keys be ? Get(obj, "keys").`), has·keys가 호출 가능하지 않으면 TypeError(인용 `If IsCallable(keys) is false, throw a TypeError exception.`), size가 음수면 RangeError(인용 `If intSize < 0, throw a RangeError exception.`, 확인용 코드). 예제 2: union도 has를 읽는다(1번째 줄 `get size / get has / get keys / keys`), difference도 keys를 읽는다(2번째 줄). 14행: difference가 has로 갈 상황(size 10)에서도 keys가 함수가 아니면 TypeError. 19행: size가 없으면 union도 TypeError(union은 size를 비교에 쓰지 않는데도). "필요한 것만 읽는다"(모델 2A)·"size가 없으면 0"(모델 2B) 배제.
    3. `### difference는 원래 Set의 원소 수와 인수의 size를 비교한다` — difference·intersection·isDisjointFrom: 원래 Set의 원소 수 ≤ 인수의 size면 원래 Set의 원소를 순서대로 돌며 인수의 has를 부르고, 아니면 인수의 keys를 돈다. 같을 때는 has 쪽이다(확인용 코드: size 3인 인수로 세 메서드 모두 has 쪽). difference·intersection은 끝까지 돌고, isDisjointFrom은 겹치는 값을 찾으면 그 자리에서 false로 끝난다. 예제 3: size 10 → `has 1 / has 2 / has 3`, size 1 → `keys`, 결과는 둘 다 `[1,3]`. 이 객체는 size가 10이라고 말할 뿐 keys가 내는 값은 하나다 → 비교에 쓰는 것은 실제 개수가 아니라 size 값(GetSetRecord가 읽은 값). 이 절은 세 메서드에 한정한다고 밝히고 나머지는 비교 절로 미룬다. "늘 has"(3A)·"늘 keys"(3B)·"반대 분기"(3C)·"keys로 실제 개수를 세어 비교"(3D) 배제.
    4. `### 결과 순서는 메서드와 분기가 정한다` — intersection: has 쪽이면 원래 Set을 돌며 붙이므로 원래 Set 순서, keys 쪽이면 keys 순서(예제 4 2·3행: `[3,2]` vs `[2,3]`). difference: 결과 목록을 원래 Set의 값으로 시작해 찾은 값을 빼므로 어느 쪽이든 원래 Set 순서(4행). union: 원래 Set의 값 뒤에 keys가 낸 새 값을 붙인다(5행 `[3,1,2,0]`). 4행 difference는 순서 규칙을 보이는 대조용이고, 어떤 오답 모델도 배제하지 않으므로 배제 근거로 쓰지 않는다. symmetricDifference는 원래 Set의 값으로 시작해 keys가 낸 값이 원래 Set에 있으면 지우고 없으면(결과에도 없을 때) 끝에 붙인다(확인용 코드 `[1,3,4,5]`, 2026-12-17 외부 검토로 추가). 같은 값 판정과 삽입 순서는 `set-map` 링크. "늘 원래 Set 순서"(4A)·"늘 인수 순서"(4B)·"union은 인수 값 먼저"(4C) 배제.
    5. `### isSubsetOf와 isSupersetOf는 size만으로 false를 정하기도 한다` — isSubsetOf는 원래 Set의 원소 수 > size면 has를 부르지 않고 false, isSupersetOf는 원래 Set의 원소 수 < size면 keys를 부르지 않고 false. 예제 5: 10행 size 1이라 `false []`(인수의 has라면 둘 다 true였을 값인데도), 12행 size 2라 has를 두 번 불러 true, 14행 size 3이라 `false []`. "size를 보지 않고 끝까지 확인"(5A) 배제.
    6. `### 일곱 메서드 비교` — 비교 표(`compareRows`, `<Wide>`·region `aria-label`), 표 아래 한 문단: union·symmetricDifference는 크기와 관계없이 keys, isSubsetOf는 has 쪽만, isSupersetOf는 keys 쪽만 쓰고 나머지 세 메서드가 크기로 고른다. 표의 b는 `has(v)`가 `v === 2`, `keys()`가 `[2]`를 내는 객체이고 원래 Set은 `[1, 2, 3]`이라고 밝힌다. isDisjointFrom의 has 쪽이 `has 1, has 2`에서 멈추는 것은 2가 겹쳐 답이 정해졌기 때문이고, isSubsetOf의 has 쪽이 `has 1`에서 멈추는 것은 1이 인수에 없어 답이 정해졌기 때문이라고 한 문장씩(첫 원소만 본다는 오해 방지).
    7. `### 이 페이지가 다루지 않는 것` — simplifications 3·4·6·7과 같은 범위.
  - `## 예제`: 예제 5개 각각 `file=` 코드 블록 + `<PredictQuiz>`(정답 + 부록 오답 모델 출력을 선택지로, 설명에 각 모델이 그 선택지가 되는 이유).
    - 퀴즈 1: 실제 / 1C / 1A(선택지 끝에 "그다음 11행에서 TypeError로 멈춤"). 1B는 3행에서 바로 멈춰 결과와 이유에서만 쓴다. 퀴즈 2: 실제 / 2A / 2B. 퀴즈 3: 실제 / 3A / 3B / 3C(3D는 결과와 이유와 오해 3에서). 퀴즈 4: 실제 / 4A / 4B / 4C. 퀴즈 5: 실제 / 5A.
  - `## 결과와 이유`: `### 결과 표`(resultRows) → `### 예제 1`~`### 예제 5`(출력 줄별 원인, 다른 모델 배제) → `### 흔한 오해` Callout 4개:
    1. "Set 메서드의 인수는 Set이어야 한다(또는 이터러블이면 된다)"
    2. "메서드는 자기가 쓰는 메서드만 인수에서 읽는다"
    3. "difference는 인수의 실제 원소 수를 세어 작은 쪽을 돈다"
    4. "intersection의 결과는 늘 원래 Set의 순서다"
- 이유: 로드맵 "표 + 퀴즈". 일반화 위험이 큰 문장(절 3의 범위, 절 4의 메서드별 순서)을 각 절에 고정했다.
- 주의사항:
  - 명세 인용은 ES2025와 초안에 글자가 같은 문장만(2절 사실의 여섯 문장 중에서). 크기 비교 문장은 인용하지 않는다.
  - "복사"라는 말로 결과를 설명하지 않는다(AGENTS. 명세의 "a copy of set.[[SetData]]"도 "원래 Set의 값으로 시작하는 새 목록"으로 쓴다).
  - "작은 쪽을 돈다"는 절 3의 세 메서드로 한정하고, 같을 때는 원래 Set 쪽(has)이라고 쓴다. "항상"·"늘" 일반화 금지(union·symmetricDifference·isSubsetOf·isSupersetOf 반례).
  - "size"는 인수의 size 프로퍼티 값, "원소 수"는 원래 Set의 원소 수로 구분해 쓴다.
  - 명세 절 번호를 라벨·본문에 쓰지 않는다. MDX: 문자열 prop 안 작은따옴표, `{`, 백슬래시 주의. 표 칸 `<` 금지. 끼운 문장 뒤 지시어·접속어 재확인(반복 교훈).
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts tests/examples.test.ts` 통과, `npm run lint`·`npm run format:check` 통과.

### 3. 개념 테스트
- 대상: `app/concepts/set-methods/concept.test.ts`(group-by 형식).
- 변경:
  - 예제 5개: 실행 출력 = expectedOutput, `'use strict';` 접두 실행도 같은 출력.
  - 오답 모델 13개(오류로 멈추는 1A·1B 포함, `error: 'TypeError'`): 부록의 치환(예제 원문에서 정확히 n번, `rep()`)으로 실행한 출력이 부록 값과 같고 실제와 다름, 퀴즈 선택지 문자열이 그 출력과 같음(1A는 출력 줄 + 멈춤 문구).
  - 비교 표: `compareRows` 각 행을 부록 대응 코드로 실행해 칸과 같음, strict도 같음.
  - 결과 표: `resultRows`의 출력 칸 = expectedOutput을 ` / `로 이은 것.
  - 확인용 코드(부록) 실행 결과 고정, 본문에 쓴 것(읽기 순서 2개, 같은 크기, 진짜 Set 인수, 음수 size, typeof)은 본문 문자열과 함께.
  - 금지 표현: 대상 텍스트는 content.mdx에서 Callout·PredictQuiz 블록을 뺀 뒤 백틱을 지운 것 + meta의 title·summary·goals·simplifications. 정규식 목록(닫힘): `/복사/`, `/(항상|늘) (작은|더 작은) 쪽/`, `/원소 수를 세/`, `/Set이어야/`, `/이터러블이면 (된다|받는다)/`, `/(쓰는|필요한) (것|메서드)만 읽/`, `/먼저 모두 읽/`, `/(일곱|모든) 메서드[^.]*새 Set/`. 오해 Callout·퀴즈 설명은 틀린 생각을 인용하므로 대상에서 뺀다.
  - 링크: 본문이 `set-map`·`iterable-for-of`·`property-attributes`·`promise-map-set-subclass`·`error-handling`·`json`을 가리킴, related와 같은 집합.
  - 명세 인용 문자열이 본문에 그대로 있음.
  - 본문이 가리키는 예제 줄 번호가 예제 원문과 맞음.
- 완료 조건: `npx vitest run app/concepts/set-methods` 통과(테스트 수 기록).

### 4. 순위·등록
- 대상: `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `docs/content-guide.md`.
- 변경: 총 개수 121→122, 마지막 순위 122, pager `/ 121`→`/ 122`, 87 이상 순위 +1, 새 pager 블록(`set-methods` 87/122, 이전 `GROUP_BY_PATH`, 다음 `/concepts/script-async-defer`), 이웃 블록 2곳(group-by 다음 href → `SET_METHODS_PATH`, script-async-defer 이전 href → `SET_METHODS_PATH`), '객체' 검색 27개(네 곳)·순위 배열에 '87' 추가 및 87 이상 +1, `SET_METHODS_PATH` 상수, a11y 케이스(이름 `Set 집합 메서드`), responsive 가로 스크롤 케이스, build-output describe(결과 표·비교 표 region, 퀴즈 정답 5개가 프리렌더 HTML에 있음), content-guide 경로 목록 끝에 `set-methods`.
- 주의사항: 숫자·이웃 href 변경 외에 기존 케이스는 고치지 않고 추가만 한다. pager 블록 순위는 order 정렬로 다시 계산해 대조.
- 완료 조건: `npm run test:build` 통과, `npx playwright test tests/e2e/navigation.spec.ts` 통과, `npx playwright test -g "set-methods|Set 집합 메서드|홈 학습 순서 보기"` 통과.

### 5. 연결
- 대상: `app/concepts/set-map/content.mdx:5`, `app/concepts/set-map/meta.ts:104`·related, `app/concepts/promise-map-set-subclass/meta.ts:86`·related, `app/concepts/promise-map-set-subclass/content.mdx:136`, `app/concepts/promise-map-set-subclass/concept.test.ts:583-597`.
- 변경:
  - set-map content:5: "ES2025의 Set 메서드(`union` 등), 성능, 가비지 컬렉션은 별도 개념이고," → Set 메서드를 빼고 링크 문장으로: "ES2025의 Set 메서드(`union` 등)는 [Set 집합 메서드](/concepts/set-methods)에서 다루고, 성능과 가비지 컬렉션은 별도 개념이며," 뒤 문장 "`try...catch`는 …에서 다룹니다."와 이어지게 접속을 다시 확인.
  - set-map meta:104: "ES2025판의 Set 메서드(union 등), ES2026판의 getOrInsert는 책 범위 밖이라 다루지 않습니다." → "ES2026판의 getOrInsert는 책 범위 밖이라 다루지 않습니다. ES2025판의 Set 메서드(union 등)는 Set 집합 메서드 개념에서 다룹니다." (Map.groupBy 문장 유지). related 끝에 `set-methods`.
  - promise-map-set-subclass meta:86: "ES2025판의 Set.prototype.union 등은 species를 읽지 않는다는 것만 쓰고, Map.groupBy가" → "ES2025판의 Set.prototype.union 등은 species를 읽지 않는다는 것만 쓰고, 이 메서드들이 인수를 읽는 방식은 Set 집합 메서드 개념에서, Map.groupBy가"(문장 끝 "…개념에서 다룹니다."는 그대로). related 끝에 `set-methods`.
  - promise-map-set-subclass content:136: 목록에서 "ES2025판의 `Set.prototype.union` 같은 새 메서드(결과가 species를 읽지 않는다는 것만 위에서 썼습니다), "를 빼고(group-by 때 `Map.groupBy`를 뺀 방식), `Map.groupBy` 링크 문장 바로 뒤에 "ES2025판의 `union` 같은 Set의 집합 메서드가 인수를 읽는 방식은 [Set 집합 메서드](/concepts/set-methods)에서 다룹니다." 한 문장. species를 읽지 않는다는 것은 같은 페이지 61행이 이미 쓴다. 두 페이지 reviewedAt은 그대로.
  - promise-map-set-subclass concept.test:583-597: "11개" → "12개", 배열 끝에 `'set-methods'`.
- 주의사항: `promise-map-set-subclass/content.mdx:61`과 그 고정 테스트(`concept.test.ts:127`)는 고치지 않는다. 끼운 문장 앞뒤 지시어 확인.
- 완료 조건: `npx vitest run app/concepts/set-map app/concepts/promise-map-set-subclass tests/content-integrity.test.ts` 통과, `grep -rn "Set 메서드\|union" app/concepts/set-map app/concepts/promise-map-set-subclass --include=*.ts --include=*.mdx`의 미룸 문장이 모두 새 개념을 가리킴.

### 6. 전체 검증과 브라우저 확인
- 프로젝트 검증 순서 전부: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, 그 뒤 e2e 범위(4단계 완료 조건의 두 명령). 공통 코드를 바꾸지 않으므로 전체 e2e는 하지 않는다.
- dev 서버(새 폴더라 재시작)에서 `/concepts/set-methods`: 퀴즈 5개 동작, 표 region 2개, pager 87/122, 콘솔 오류 0, 375px·다크에서 가로 스크롤 없음, 키보드로 퀴즈 선택.
- 완료 조건: 위 명령 모두 통과, 브라우저 확인 항목 기록.

## 4. 검증 방법
- 정적: 6단계 명령. 단계마다 해당 vitest 범위.
- 브라우저: 6단계 시나리오. 회귀: "Set과 Map", "Promise와 Map·Set의 상속" 페이지가 열리고 새 링크가 `/concepts/set-methods`로 이동.

## 마무리 때 할 일
- reviewedAt을 마무리 날짜로, 로드맵 13 문서 4번 행 상태·진행 기록 갱신.

## 부록

### 예제 원문 (본문 순서, 파일 이름)

예제 1 `set-like.js`
```js
var a = new Set([1, 2]);
var m = new Map([[3, 'x'], [1, 'y']]);
console.log(JSON.stringify([...a.union(m)]));
try {
  console.log(JSON.stringify([...a.union([5])]));
} catch (e) {
  console.log(e.name);
}
console.log(a.size);
var like = { size: 1, has(v) { return v === 4; }, keys() { return [4].values(); } };
console.log(JSON.stringify([...a.union(like)]));
```

예제 2 `set-record.js`
```js
var log = [];
var b = {
  get size() { log.push('get size'); return 10; },
  get has() { log.push('get has'); return function (v) { log.push('has ' + v); return false; }; },
  get keys() { log.push('get keys'); return function () { log.push('keys'); return [].values(); }; },
};
var a = new Set([1, 2]);
a.union(b);
console.log(log.join(' / '));
log = [];
a.difference(b);
console.log(log.join(' / '));
try {
  a.difference({ size: 10, has() { return false; }, keys: 1 });
} catch (e) {
  console.log(e.name);
}
try {
  a.union({ has() { return false; }, keys() { return [].values(); } });
} catch (e) {
  console.log(e.name);
}
```

예제 3 `size-branch.js`
```js
var log = [];
function setLike(size) {
  return {
    size: size,
    has(v) { log.push('has ' + v); return v === 2; },
    keys() { log.push('keys'); return [2].values(); },
  };
}
var a = new Set([1, 2, 3]);
console.log(JSON.stringify([...a.difference(setLike(10))]), log.join(' / '));
log = [];
console.log(JSON.stringify([...a.difference(setLike(1))]), log.join(' / '));
```

예제 4 `result-order.js`
```js
var a = new Set([1, 2, 3]);
console.log(JSON.stringify([...a.intersection(new Set([3, 2]))]));
console.log(JSON.stringify([...a.intersection(new Set([3, 2, 9, 8]))]));
console.log(JSON.stringify([...a.difference(new Set([3]))]), JSON.stringify([...a.difference(new Set([3, 9, 8, 7]))]));
console.log(JSON.stringify([...new Set([3, 1]).union(new Set([2, 1, 0]))]));
```

예제 5 `size-shortcut.js`
```js
var log = [];
function setLike(size, values) {
  return {
    size: size,
    has(v) { log.push('has ' + v); return values.includes(v); },
    keys() { log.push('keys'); return values.values(); },
  };
}
var a = new Set([1, 2]);
console.log(a.isSubsetOf(setLike(1, [1, 2])), JSON.stringify(log));
log = [];
console.log(a.isSubsetOf(setLike(2, [1, 2])), JSON.stringify(log));
log = [];
console.log(a.isSupersetOf(setLike(3, [1])), JSON.stringify(log));
```

### 예제 출력 (Node 24.23·22.23.4, strict 동일)
- 예제 1: `[1,2,3]` / `TypeError` / `2` / `[1,2,4]`
- 예제 2: `get size / get has / get keys / keys` / `get size / get has / get keys / has 1 / has 2` / `TypeError` / `TypeError`
- 예제 3: `[1,3] has 1 / has 2 / has 3` / `[1,3] keys`
- 예제 4: `[3,2]` / `[2,3]` / `[1,2] [1,2]` / `[3,1,2,0]`
- 예제 5: `false []` / `true ["has 1","has 2"]` / `false []`

### 오답 모델 (치환은 예제 원문에서 정확히 n번, 앞에 붙이는 함수는 첫 줄 앞에)
| id | 예제 | 모델 | 치환 | 출력 |
| - | - | - | - | - |
| 1A | 1 | 인수를 for...of로 돈다(이터러블이면 된다) | 앞에 `function iterUnion(s, o) { var r = new Set(s); for (var v of o) r.add(v); return r; }`, `a.union(` → `iterUnion(a, ` 3번 | `[1,2,[3,"x"],[1,"y"]]` / `[1,2,5]` / `2` 다음 11행에서 TypeError(like는 이터러블 아님) |
| 1B | 1 | 인수는 Set이어야 한다 | 앞에 `function setUnion(s, o) { if (!(o instanceof Set)) throw new TypeError('not a Set'); return s.union(o); }`, `a.union(` → `setUnion(a, ` 3번 | 3행에서 바로 TypeError(출력 없음) |
| 1C | 1 | union은 a에 더한다 | 앞에 `function addUnion(s, o) { var n = Number(o.size); if (Number.isNaN(n)) throw new TypeError(); for (var v of o.keys()) s.add(v); return s; }`, `a.union(` → `addUnion(a, ` 3번 | `[1,2,3]` / `TypeError` / `3` / `[1,2,3,4]` |
| 2A | 2 | 쓰는 것만 읽는다 | 앞에 `function lazyUnion(s, o) { var k = o.keys; var r = new Set(s); for (var v of k.call(o)) r.add(v); return r; }` 와 `function lazyDiff(s, o) { var n = Number(o.size); if (Number.isNaN(n)) throw new TypeError(); var r = new Set(s); if (s.size <= n) { var h = o.has; for (var v of s) if (h.call(o, v)) r.delete(v); } else { for (var w of o.keys()) r.delete(w); } return r; }`, `a.union(` → `lazyUnion(a, ` 2번, `a.difference(` → `lazyDiff(a, ` 2번 | `get keys / keys` / `get size / get has / has 1 / has 2` (3·4번째 줄 없음) |
| 2B | 2 | size가 없으면 0으로 본다 | 19행 `  a.union({ has()` → `  a.union({ size: 0, has()` 1번 | `get size / get has / get keys / keys` / `get size / get has / get keys / has 1 / has 2` / `TypeError` (4번째 줄 없음) |
| 3A | 3 | 늘 has로 묻는다 | 앞에 `function hasDiff(s, o) { var r = new Set(); for (var v of s) if (!o.has(v)) r.add(v); return r; }`, `a.difference(` → `hasDiff(a, ` 2번 | `[1,3] has 1 / has 2 / has 3` / `[1,3] has 1 / has 2 / has 3` |
| 3B | 3 | 늘 keys를 돈다 | 앞에 `function keysDiff(s, o) { var r = new Set(s); for (var v of o.keys()) r.delete(v); return r; }`, `a.difference(` → `keysDiff(a, ` 2번 | `[1,3] keys` / `[1,3] keys` |
| 3C | 3 | 분기가 반대다(인수가 크면 keys) | 앞에 `function revDiff(s, o) { var r = new Set(s); if (s.size <= o.size) { for (var v of o.keys()) r.delete(v); } else { for (var w of s) if (o.has(w)) r.delete(w); } return r; }`, `a.difference(` → `revDiff(a, ` 2번 | `[1,3] keys` / `[1,3] has 1 / has 2 / has 3` |
| 3D | 3 | keys로 실제 개수를 세어 비교한다 | 앞에 `function countDiff(s, o) { var n = [...o.keys()].length; var r = new Set(s); if (s.size <= n) { for (var v of s) if (o.has(v)) r.delete(v); } else { for (var w of o.keys()) r.delete(w); } return r; }`, `a.difference(` → `countDiff(a, ` 2번 | `[1,3] keys / keys` / `[1,3] keys / keys` |
| 4A | 4 | intersection은 늘 원래 Set 순서 | 앞에 `function thisInter(s, o) { var r = new Set(); for (var v of s) if (o.has(v)) r.add(v); return r; }`, `a.intersection(` → `thisInter(a, ` 2번 | `[2,3]` / `[2,3]` / `[1,2] [1,2]` / `[3,1,2,0]` |
| 4B | 4 | intersection은 늘 인수 순서 | 앞에 `function otherInter(s, o) { var r = new Set(); for (var v of o.keys()) if (s.has(v)) r.add(v); return r; }`, `a.intersection(` → `otherInter(a, ` 2번 | `[3,2]` / `[3,2]` / `[1,2] [1,2]` / `[3,1,2,0]` |
| 4C | 4 | union은 인수 값이 먼저 | `new Set([3, 1]).union(new Set([2, 1, 0]))` → `new Set([...new Set([2, 1, 0]), ...new Set([3, 1])])` 1번 | `[3,2]` / `[2,3]` / `[1,2] [1,2]` / `[2,1,0,3]` |
| 5A | 5 | size를 보지 않고 끝까지 확인한다 | 앞에 `function allSub(s, o) { for (var v of s) if (!o.has(v)) return false; return true; }` 와 `function allSup(s, o) { for (var v of o.keys()) if (!s.has(v)) return false; return true; }`, `a.isSubsetOf(` → `allSub(a, ` 2번, `a.isSupersetOf(` → `allSup(a, ` 1번 | `true ["has 1","has 2"]` / `true ["has 1","has 2"]` / `true ["keys"]` |

### 비교 표 (a = `new Set([1, 2, 3])`, b = `{ size, has(v) { return v === 2; }, keys() { return [2].values(); } }`)
| 메서드 | b.size 10일 때 부른 것 | 결과 | b.size 1일 때 부른 것 | 결과 |
| - | - | - | - | - |
| union | keys | [1,2,3] | keys | [1,2,3] |
| intersection | has 1, has 2, has 3 | [2] | keys | [2] |
| difference | has 1, has 2, has 3 | [1,3] | keys | [1,3] |
| symmetricDifference | keys | [1,3] | keys | [1,3] |
| isSubsetOf | has 1 | false | 없음 | false |
| isSupersetOf | 없음 | false | keys | true |
| isDisjointFrom | has 1, has 2 | false | keys | false |

대응 코드(행마다 `${m}`을 메서드 이름으로):
```js
var log = [];
function setLike(size) { return { size: size, has(v) { log.push('has ' + v); return v === 2; }, keys() { log.push('keys'); return [2].values(); } }; }
var a = new Set([1, 2, 3]);
function show(r) { return JSON.stringify(r instanceof Set ? [...r] : r); }
var r1 = a.${m}(setLike(10)); var l1 = log.join(', ') || '없음'; log = [];
var r2 = a.${m}(setLike(1)); var l2 = log.join(', ') || '없음';
console.log([show(r1), l1, show(r2), l2].join(' | '));
```

### 확인용 코드 (실측, strict 동일, `sm/check.mjs`·`sm/check2.mjs`와 같은 문면)
본문에 쓰는 것:
- 객체 검사(리뷰 뒤 추가): `try { new Set([1]).union(5); } catch (e) { console.log(e.name); }` → `TypeError`
- 읽기 순서 1: `var log = []; try { new Set([1]).union({ get size() { log.push('get size'); return undefined; }, get has() { log.push('get has'); return function () {}; }, keys() { return [].values(); } }); } catch (e) { log.push(e.name); } console.log(log.join(' / '))` → `get size / TypeError`
- 읽기 순서 2: `var log = []; try { new Set([1]).union({ size: 1, get has() { log.push('get has'); return 1; }, get keys() { log.push('get keys'); return function () {}; } }); } catch (e) { log.push(e.name); } console.log(log.join(' / '))` → `get has / TypeError`
- 같은 크기: `var log = []; var a = new Set([1, 2, 3]); var b = { size: 3, has(v) { log.push('has ' + v); return v === 2; }, keys() { log.push('keys'); return [2].values(); } }; console.log(JSON.stringify([...a.difference(b)]), log.join(', ')); log = []; console.log(JSON.stringify([...a.intersection(b)]), log.join(', ')); log = []; console.log(a.isDisjointFrom(b), log.join(', '))` → `[1,3] has 1, has 2, has 3` / `[2] has 1, has 2, has 3` / `false has 1, has 2`
- 진짜 Set 인수: `var log = []; class S extends Set { has(v) { log.push('S.has ' + v); return super.has(v); } } console.log(JSON.stringify([...new Set([1, 2]).intersection(new S([2, 3, 4]))]), log.join(', '))` → `[2] S.has 1, S.has 2` (class extends·super는 class-inheritance 240, 본문에 코드로 쓴다)
- 음수 size: `try { new Set([1]).union({ size: -1, has() {}, keys() {} }); } catch (e) { console.log(e.name); }` → `RangeError`
- 반환 타입: `console.log(typeof new Set([1]).isSubsetOf(new Set([1])), typeof new Set([1]).isDisjointFrom(new Set([2])))` → `boolean boolean`
- 새 Set: `var a = new Set([1]); var r = a.union(new Set([2])); console.log(r !== a, Object.getPrototypeOf(r) === Set.prototype, a.size)` → `true true 1`
테스트에만 두는 것(다루지 않음 항목의 근거, 본문에 쓰지 않음):
- `var log = []; console.log(new Set([1, 2]).isSupersetOf({ size: 2, has() {}, keys() { var i = 0; return { next() { i++; log.push('next ' + i); return { done: false, value: i === 1 ? 9 : 1 }; } }; } }), log.join(' / '))` → `false next 1` (리뷰 뒤 본문 "없는 값이 나오면 그 자리에서 끝남"의 근거로 추가)
- `console.log(JSON.stringify([...new Set([1, 2, 3]).difference({ size: '2', has(v) { return v === 1; }, keys() { return [3].values(); } })]))` → `[1,2]`
- `try { new Set([1]).union({ size: 1, has() {}, keys() { return 1; } }); } catch (e) { console.log(e.name); }` → `TypeError`
- `console.log(JSON.stringify([...new Set([1, 2]).intersection({ size: 5, has(v) { return v === 1 ? 'yes' : 0; }, keys() { return [].values(); } })]))` → `[1]`
- `console.log(Object.is([...new Set([1]).union({ size: 1, has() {}, keys() { return [-0].values(); } })][1], 0))` → `true`
- `try { Set.prototype.union.call([1], new Set()); } catch (e) { console.log(e.name); }` → `TypeError`
- `try { new Set([1]).union({ size: -0.5, has() {}, keys() { return [].values(); } }); console.log('ok'); } catch (e) { console.log(e.name); }` → `ok` (정수로 바꾸면 -0이라 음수 검사에 걸리지 않음, 2026-12-17 본문 검토에서 추가)

## 구현 진행

- baseline (2026-12-17, `9f63fcc`): lint 0 / format:check 통과 / typecheck 0 / npm test 235파일 10019 통과
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업과 무관)
- [x] 1. 예제·메타·표 데이터 — 예제 5개가 계획 원문과 바이트 동일(cmp), typecheck 0, `vitest tests/examples.test.ts -t set-methods` 5 통과, summary 158자. 계획과 다른 점: prerequisites 라벨과 simplification 4의 개념 이름을 실제 제목에 맞춰 "프로퍼티 어트리뷰트와 접근자"로 씀(다른 meta 22곳과 같음). 결과 표 출력 칸은 줄 안에 ` / `가 있어도 줄을 ` / `로 잇는 iterator-helpers 관례를 따름
- [x] 4. 순위·등록 — diff 확인: 총수 122, '객체' 27개 4곳·순위 배열 `…86,87,102,103,113,118`, set-methods pager 블록(87/122, 이전 GROUP_BY_PATH, 다음 script-async-defer)과 이웃 href 2곳, a11y·responsive 케이스, build-output describe(region `예제 결과 표`·`일곱 메서드 비교 표`, details 5). 서브에이전트가 pager 95블록을 order 정렬과 대조(불일치 0). build·e2e는 6단계에서
- [x] 5. 연결 — set-map content:5·meta:104(+related), promise-map-set-subclass meta:86(+related)·content:136(목록 항목 제거 + 링크 한 문장)·concept.test 12개. `vitest app/lib app/components app/concepts/set-map app/concepts/promise-map-set-subclass` 13파일 162 통과(메인 실행)
- [x] 2. 본문 — 서브에이전트 작성 뒤 메인이 전문을 읽고 5곳 수정: (1) "음수이면 RangeError"는 `size: -0.5`가 오류 없이 지나가므로(실측, 정수로 바꾸면 -0) "정수로 바꾼 값이 음수이면"으로 좁힘(본문 2곳·다루지 않는 것·meta simplification 3·계획 문구) (2) 퀴즈 1 설명 "size가 없는 like" → "Symbol.iterator가 없는 like"(like는 size 1) (3) 예제 2 설명 "12행의 difference" → "11행 difference의 로그를 12행이 찍은 것" (4) 진짜 Set 인수 확인용 코드를 출력 주장 코드 블록 대신 다른 확인용 코드처럼 인라인 원문으로(AGENTS 예제 규칙) (5) 도입 "일곱 갈래" → "다섯 갈래로 따라간 뒤 표로 비교". 금지 정규식 8개 0건(서브에이전트), `vitest content-integrity·result-tables·examples` 2784 통과(메인), prettier 통과

- [x] 3. 개념 테스트 — `concept.test.ts` 592줄, describe 11개, `vitest app/concepts/set-methods` 52 통과(메인 실행). 모델 13개 치환이 `sm/models.mjs`와 같음(메인이 읽어 대조), 퀴즈 선택지·결과 표·비교 표 실행 대조·확인용 코드 13개(본문 7 + 테스트 전용 6, size -0.5 포함)·명세 인용 6·금지 정규식 8·"정수로 바꾼" 문장 규칙·링크 집합·예제 줄 지칭
- [x] 6. 전체 검증과 브라우저 확인 — lint·format:check·typecheck 통과, npm test 236파일 10089 통과(baseline 10019 + 70), test:build 932 통과, navigation.spec 16 통과, `-g "set-methods|Set 집합 메서드|홈 학습 순서 보기"` 8 통과. dev(재시작): 퀴즈 5개(선택지 16)·정답 확인 버튼 5·region 2·pager 87/122, 퀴즈 3 오답 선택→정답·설명 표시, 375px 다크 가로 스크롤 없음(scrollWidth 375), 현재 로드의 콘솔 오류 0(목록의 500은 재시작 전 이전 로드)
- 리뷰 1차(sub agent 2: 정확성·요구사항 Opus, 엣지·테스트 Sonnet): High 6 (메인 재현 확인, 메인 직접 수정) · Medium·Low 보고
  - High: (1) 모델 1C 배제 문장 "1번째 줄까지는 같지만" → 실제로 2번째 줄 TypeError도 같음 → "2번째 줄까지는" (2) meta goal 2 "잘못되어 있으면 TypeError" → 음수 size는 RangeError → "오류(TypeError, 정수로 바꾼 size가 음수이면 RangeError)" (3) 오해 상자 3 "size가 10이면 has 쪽" 조건 누락(원소 11개 Set이면 keys, 실측) → "원소가 3개인 a에서는" (4) isSubsetOf·isSupersetOf 절 "값마다 has를 부르고" 조기 종료 누락 → "false가 나오면/없는 값이 나오면 그 자리에서 false로 끝" + isSupersetOf 근거 확인용 코드 테스트 추가(`false next 1`) (5) 계획 1절 요구사항인 GetSetRecord 첫 단계(객체가 아니면 TypeError) 누락 → 본문 한 문장과 확인용 코드(`union(5)` → TypeError, 본문 검사 8개로) (6) `concept.test.ts`가 `reviewedAt`을 null로 고정해 마무리 때 실패 → 단언 삭제(group-by와 같음)
  - Medium: 퀴즈 5개의 정답이 모두 첫 선택지(`answer={0}`, 지침 규칙은 없음, group-by·iterator-helpers는 분산) / "결과와 이유"의 모델 실행 값이 테스트로 고정되지 않음(group-by는 `modelOutput` 대조, 2A·2B는 줄을 쉼표로 적어 그대로 못 씀) / 예제 줄 지칭 테스트가 본문 "N행"을 파싱하지 않음(group-by와 같은 약점)
  - Low: 동작 원리 절(예제 4 설명)이 정의 전인 "다른 모델"을 가리킴 / 오해 상자 2 제목 "쓰는 메서드만"(size는 메서드 아님) / 결과 표·퀴즈의 ` / `가 줄 구분과 로그 구분을 겸함(iterator-helpers 관례) / 명세 인용 테스트의 NBSP 단언이 상수를 검사 / "정수로 바꾼" 규칙 필터가 "음수" 없는 문장을 못 봄 / 금지 정규식이 "필요한 프로퍼티만 읽"을 못 잡음 / group-by에 있는 첫 줄 질문·표 아래 문단 단언 없음 / '객체' 검색 개수가 summary 문자열에 기댐 / responsive 케이스가 비교 표 region을 따로 보지 않음(group-by와 같음)
  - 재리뷰(메인): 수정 diff 6곳과 앞뒤 문장 지시어 확인, `vitest app/concepts/set-methods` 54 통과
- 변경 이력 성격: 승인 조건(0절)은 그대로이고 문구 정확성·계획 요구사항 반영·테스트 수정이라 재승인 불필요

- 외부 검토(2026-12-17, 사용자 전달) 5건 판정·반영(메인 직접, content.mdx·tables.ts·meta.ts·concept.test.ts):
  - (2) 메서드 정의 없음 → 결과 Set 문단에 넷의 정의(합집합·교집합·차집합·대칭차집합), 불리언 문단에 셋의 정의(부분집합·상위집합·서로소). symmetricDifference 처리(원래 Set에 있으면 지우고, 없고 결과에도 없으면 끝에 붙임)와 확인용 코드 `[1,3,4,5]`를 결과 순서 절에 추가(초안 단계 iv·v 확인, "순서는 다루지 않음" 문장 대체)
  - (3) size가 어긋나면 틀린 답 → 비교 표 아래 문단: 표의 isSupersetOf size 10은 `false`이지만 집합으로는 true, GetSetRecord 검사 범위와 일치 확인 단계 없음. 테스트 전용 확인 코드 `false true` 추가
  - (4) size 변환: `"3"`·null·true·[]·Infinity 통과, BigInt·Symbol은 ToNumber에서 TypeError, -Infinity는 RangeError(Node 24 실측). Set Record [[Size]]는 "non-negative integer or +∞"(두 판 사본 확인) → "정수로 바꾼"을 "소수점 아래를 버린"으로(본문 2곳·goal 2·simplification 3·테스트 문장 규칙), 첫 절 "크기를 나타내는 숫자" → "값(명세가 숫자로 바꿈)", size -0.5 확인용 코드를 본문으로 올림, 다루지 않는 것에 "숫자가 아닌 size 변환 규칙과 Infinity" 추가(테스트 전용 확인 코드 `ok ok ok TypeError TypeError ok`)
  - (5) 줄 구분자: 퀴즈 질문·선택지·결과 표·"결과와 이유"의 모델 값에서 줄 사이를 ` | `로(한 줄 안 로그는 ` / ` 유지), 예제 절 안내 문장 추가. 판 비교 "변수 이름만" → "변수 이름과 일부 문구만"(symmetricDifference "Otherwise let"/"; else let", Set Record 정의 "Record value"/"Record" 사본 대조)
  - (1) 제안서 details.md의 설계 이유(작은 쪽 크기에 비례하는 시간 등)는 원문 확인(web-fetch)했으나 반영 보류: 0절 "명세가 적지 않은 설계 의도는 쓰지 않음"과 groupBy 때 사용자 결정과 충돌 → 사용자 판단
  - 반영 뒤 검증(메인): lint·format:check·typecheck 통과, npm test 236파일 10094 통과, test:build 932, navigation.spec 16, `-g "set-methods|Set 집합 메서드|홈 학습 순서 보기"` 8 통과, dev 화면(새 문장·` | `·라디오 16·콘솔 오류 0). 승인 시점 상태의 파일 목록·diff stat은 그대로(바뀐 파일은 새 폴더 안과 계획 문서뿐)
  - 재승인: (2)~(5)는 문구 정확성·요구사항 보완이라 불필요. (1)을 넣으면 0절 결정이 바뀌므로 사용자 결정 필요

- 외부 재검토(2026-12-17, 사용자 전달) 3건:
  - (2) "숫자로 바꿀 수 없는 값은 그 단계에서 TypeError" 부정확: `'abc'`는 NaN으로 바뀐 뒤 NaN 검사에서 TypeError, valueOf가 던지는 객체는 그 오류(EvalError 실측) → "BigInt와 Symbol은 숫자로 바꾸는 단계에서 TypeError, 'abc'처럼 NaN이 되는 값은 그다음 NaN 검사에서 TypeError". 테스트 전용 확인 코드에 'abc' 추가
  - (3) 줄 구분자 미적용 3곳(모델 2A·2B 값, 같은 크기 확인용 코드 결과) → ` | `로. 본문 확인용 코드 테스트가 여러 줄 결과를 ` | `로 이은 문자열로 대조하게 바꿈
  - (1) 설계 이유: 재검토는 방침 유지 시 "다루지 않는 것"에 제안서 details.md(Time complexity 절) 링크 한 줄을 제안. 1차 때와 같이 사용자 판단으로 보류
  - 검증(메인): lint·format:check·typecheck 통과, npm test 236파일 10094, test:build 932, navigation.spec 16, 관련 e2e 8 통과. 재승인 불필요(문구 정확성)

- 리뷰 수정 뒤 최종 검증(메인): lint·format:check·typecheck 통과, npm test 236파일 10091 통과, test:build 932 통과, navigation.spec 16 통과, `-g "set-methods|Set 집합 메서드|홈 학습 순서 보기"` 8 통과. 브라우저 화면은 리뷰 수정 전(문장만 바뀜)에 확인
- 승인 시점 상태(2026-12-17, 계획 문서·검수 가이드 제외):
```
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/promise-map-set-subclass/concept.test.ts
 M app/concepts/promise-map-set-subclass/content.mdx
 M app/concepts/promise-map-set-subclass/meta.ts
 M app/concepts/set-map/content.mdx
 M app/concepts/set-map/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/set-methods/
 14 files changed, 180 insertions(+), 118 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 순위·등록, set-map·promise-map-set-subclass 연결). 달라진 점:
  - 본문 검토와 리뷰 High 6건으로 모델 1C 배제 줄, goal 2의 오류 종류, 오해 상자 3의 원소 수 조건, isSubsetOf·isSupersetOf의 중간 종료, GetSetRecord의 객체 검사 단계를 고침(구현 진행).
  - 외부 검토 1차로 메서드 정의와 symmetricDifference 처리(확인용 코드 `[1,3,4,5]`, 계획의 "symmetricDifference 순서는 쓰지 않음"을 대체), size가 어긋나면 오류 없이 틀린 답이라는 문단, size 변환·Infinity와 "소수점 아래를 버린 값이 음수이면 RangeError"(계획의 "정수로 바꾼"을 대체), 줄 구분자 ` | `, 판 비교 "변수 이름과 일부 문구"를 반영. 2차로 변환 단계 TypeError 문장('abc'는 NaN 검사)과 구분자 누락 3곳을 고침.
  - 제안서(details.md)의 설계 이유와 그 위치 안내 링크는 넣지 않음(사용자 결정, 계획 0절 "명세가 적지 않은 설계 의도는 쓰지 않음" 유지).
  - reviewedAt 2026-12-18 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 6건 수정·재리뷰 통과, 외부 검토 2회(중간 1·낮음 7건 반영, 설계 이유 1건 사용자 결정으로 제외). 남긴 Medium 3건(퀴즈 정답이 모두 첫 선택지, "결과와 이유"의 모델 실행 값 미고정, 본문 "N행" 미파싱)과 Low는 사용자 승인으로 그대로 둠.

### 후속 작업
- [ ] 퀴즈 5개의 정답 위치를 섞기(지금 모두 `answer={0}`, group-by·iterator-helpers는 분산)
- [ ] `concept.test.ts`가 "결과와 이유"의 모델 실행 값과 본문 "N행" 지칭을 본문에서 읽어 대조하게 하기(group-by·iterator-helpers와 같은 약점)
- [ ] 로드맵 13의 5번 innerText와 textContent(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] RangeError 조건을 "소수점 아래를 버린 size가 음수이면"으로 씀 — 처음 "음수이면"은 `size: -0.5`가 통과해서 틀렸고(실측), 이어 쓴 "정수로 바꾼"은 [[Size]]가 "음이 아닌 정수 또는 +∞"라 `Infinity`·`-Infinity`에 맞지 않았다. ToIntegerOrInfinity가 하는 일을 결과로 풀어 쓴 표현이고, `-0.5`가 오류 없이 지나가는 확인용 코드를 본문에 둠.
- [Claude 판단] 줄 구분자를 ` | `로, 한 줄 안의 로그는 ` / ` 그대로 둠 — 예제 2·3은 로그를 `join(' / ')`로 찍어 줄 구분과 겹쳤다(외부 검토). 예제 파일을 바꾸면 expectedOutput·모델·계획 부록까지 바뀌므로 표기 쪽을 바꿈.
- [Claude 판단] symmetricDifference 처리를 쓰면서 순서 주장을 확인용 코드 `[1,3,4,5]`로 고정 — "끝에 붙인다"는 순서 주장이라, 인수 값이 앞에 오는 모델이면 `[4,5,1,3]`이 되는 입력을 골라 실행 증거를 둠.
- [Claude 판단] 리뷰 High 3: 오해 상자 3에 "원소가 3개인 `a`에서는"을 붙임 — size 10이면 늘 has 쪽이라는 뜻이 되지 않게. 원소 11개 Set이면 keys 쪽(실측).
- [무검토 승인] 제목 질문의 예제를 "size 10이라 말하지만 값은 하나뿐인 객체"로 만듦 — 분기가 keys가 내는 값의 개수가 아니라 GetSetRecord가 읽은 size 값으로 정해진다는 것(모델 3D 배제)을 같은 예제로 보이기 위해.
- 제안서의 설계 이유(작은 쪽 크기에 비례하는 시간 등)는 쓰지 않음 — 명세·실행으로 확인할 수 없는 내용이라 groupBy 때와 같이 사용자가 결정.

#### 배경지식
- GetSetRecord: 객체가 아니면 TypeError → `size` Get → ToNumber(BigInt·Symbol은 여기서 TypeError) → NaN이면 TypeError → ToIntegerOrInfinity → 음수면 RangeError → `has` Get·IsCallable → `keys` Get·IsCallable. 읽은 자리에서 바로 검사하므로 앞에서 실패하면 뒤는 읽지 않는다.
- 분기: difference·intersection·isDisjointFrom은 this의 원소 수 ≤ other.[[Size]]이면 this를 돌며 has, 크면 keys. isSubsetOf는 this가 크면 바로 false, isSupersetOf는 this가 작으면 바로 false. union·symmetricDifference는 늘 keys.
- 결과: 새 Set은 `OrdinaryObjectCreate(%Set.prototype%, « [[SetData]] »)`로 만들고(넷만), intersection은 has 쪽이면 this 순서·keys 쪽이면 keys 순서, difference는 this 순서, union은 this 뒤에 새 값, symmetricDifference는 this에 있는 값을 지우고 없는 새 값을 끝에 붙인다.
- 메서드는 size가 has·keys와 맞는지 확인하지 않으므로 직접 만든 객체의 size가 틀리면 오류 없이 집합으로서 틀린 답이 나온다.

#### 확인 질문
1. 예제 3의 `setLike(10)`은 `keys`가 값을 하나만 내는데 왜 `has` 쪽으로 가는가? 이 결과로 배제되는 모델은?
   <details><summary>답</summary>비교에 쓰는 것은 GetSetRecord가 읽은 size 값(10)이고, 원래 Set의 원소 수 3이 10보다 크지 않아 has 쪽이다. keys로 개수를 센다는 모델 3D는 1번째 줄이 `[1,3] keys / keys`가 되어 배제된다(content.mdx 예제 3 절, 결과와 이유 모델 3D).</details>
2. `size: -0.5`는 왜 RangeError가 아닌가? "정수로 바꾼 size가 음수이면"이라고 쓰면 어떤 값에서 부정확한가?
   <details><summary>답</summary>ToIntegerOrInfinity가 소수점 아래를 버려 0이 되므로 음수 검사에 걸리지 않는다. `Infinity`·`-Infinity`는 정수가 아니라 ±∞로 남는데(Set Record [[Size]]는 "음이 아닌 정수 또는 +∞"), "정수로 바꾼"은 이 값을 설명하지 못한다(content.mdx 둘째 절, 구현 진행 외부 검토 (4)).</details>
3. `union`은 `has`를 부르지 않는데, `has`가 함수가 아닌 객체를 넘기면 왜 TypeError인가?
   <details><summary>답</summary>GetSetRecord가 메서드와 상관없이 size·has·keys를 모두 읽어 검사하기 때문. 예제 2의 1번째 줄에 `get has`가 있고, 분기 프로퍼티만 읽는 모델 2A는 배제된다(content.mdx 예제 2, 오해 상자 2).</details>
4. 비교 표에서 `isSupersetOf`가 size 10일 때 `false`인 것은 "맞는 답"인가? 메서드가 오류를 내지 않는 이유는?
   <details><summary>답</summary>틀린 답이다. b가 실제로 내는 값은 2 하나라 [1,2,3]은 b를 포함한다. 메서드는 size를 has·keys와 맞춰 보지 않고, size 10이 원소 수 3보다 커서 keys를 부르지 않고 false를 돌려준다(content.mdx 비교 표 아래 문단).</details>
5. 퀴즈와 결과 표가 출력 줄 사이를 ` / ` 대신 ` | `로 잇게 된 이유는? 예제 3의 모델 3A 값으로 설명해 보라.
   <details><summary>답</summary>예제 3은 한 줄 안의 로그를 ` / `로 이어 찍으므로, 줄도 ` / `로 이으면 `[1,3] has 1 / has 2 / has 3 / [1,3] has 1 / …`에서 줄 경계를 알 수 없다. 출력 줄 비교로 모델을 배제하는 페이지라 경계가 보여야 한다(외부 검토 (5), content.mdx 예제 절 안내 문장).</details>
