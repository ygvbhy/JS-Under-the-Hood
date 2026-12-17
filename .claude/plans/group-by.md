# Object.groupBy와 Map.groupBy(group-by) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-16
- 기준: `main` @ `12d5800`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "Object.groupBy와 Map.groupBy: Object.groupBy의 결과에는 왜 hasOwnProperty가 없을까"가 학습 순서 86번째(전체 121개)로 추가됩니다. 앞은 "Set과 Map", 뒤는 "script의 async와 defer"입니다.
- 페이지가 실행 결과로 보이는 것
  - Object.groupBy가 돌려주는 객체는 프로토타입이 null이라서 hasOwnProperty·toString·constructor 같은 이름을 Object.prototype에서 물려받지 않습니다. 같은 그룹을 Object.assign으로 일반 객체에 넣으면 그 이름들이 읽힙니다.
  - Object.groupBy는 콜백이 돌려준 키를 프로퍼티 키(문자열 또는 심벌)로 바꿉니다. 그래서 1과 '1', -0과 0이 한 그룹이 되고, 서로 다른 두 객체도 '[object Object]' 한 그룹이 됩니다.
  - Map.groupBy는 키를 프로퍼티 키로 바꾸지 않고, -0만 0으로 바꿔 씁니다. 그래서 1과 '1'은 다른 그룹이고, NaN은 한 그룹으로 모이고, -0과 0은 키가 0인 한 그룹이 됩니다. 묶인 값 자체는 -0 그대로 남습니다.
  - 그룹은 키가 처음 나온 순서로 생깁니다. Map.groupBy 결과는 그 순서를 그대로 보이지만, Object.groupBy 결과의 키 목록은 배열 인덱스 모양의 키('2', '10' 같은)가 앞으로 옵니다(일반 객체의 키 나열 규칙).
  - 두 함수는 forEach처럼 인덱스로 돌지 않고 이터러블을 이터레이터로 돕니다. 그래서 문자열은 코드 포인트 단위로 묶이고(이모지 하나가 한 값), 이 예제의 배열 빈 자리는 undefined로 한 번 불리고, 콜백은 값과 순번 두 개만 받고, Symbol.iterator가 없는 유사 배열은 TypeError입니다.
  - Map을 상속한 클래스에서 groupBy를 불러도 결과는 그 클래스가 아니라 Map입니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, Object.groupBy·Map.groupBy 비교 표(9행), 흔한 오해 4개를 둡니다.
- "Set과 Map"의 "Map.groupBy는 다루지 않는다" 문장, "Promise와 Map·Set의 상속"의 같은 문장(설명 목록과 본문 한 문장)이 새 페이지를 가리키게 바뀝니다. 이전 개념 추가 때와 같은 방식이고, 그 페이지들의 검토 날짜는 그대로입니다.
- 86번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 페이지 본문과 예제(위 두 페이지의 미룸 문장 제외).
- "Set과 Map"의 Set 메서드(union 등)·getOrInsert 미룸 문장은 그대로 둡니다(Set 메서드는 로드맵 4번에서 다룹니다).
- 사이트 공통 화면과 공통 코드.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/group-by`, 학습 순서는 로드맵대로 "Set과 Map" 바로 뒤입니다.
- 로드맵 문구 "Map.groupBy가 키 값을 그대로(SameValueZero) 쓴다"는 바로잡습니다. Map.groupBy는 -0을 0으로 바꾼 키를 SameValue로 비교합니다(결과는 SameValueZero와 같지만 남는 키는 0).
- 명세 링크는 로드맵이 말한 ES2024판이 아니라 현재 초안을 가리킵니다(이 페이지가 쓰는 동작은 판마다 같습니다).
- 로드맵 가제의 "결과 객체에는"을 "Object.groupBy의 결과에는"으로 바꿉니다. Map.groupBy의 결과(Map)에서는 hasOwnProperty가 읽히므로, 가제대로면 두 결과 모두에 hasOwnProperty가 없다고 읽힐 수 있어서입니다.
- 프로토타입이 null이라서 생기는 차이는 "Object.assign으로 결과의 프로퍼티를 넣은 일반 객체"와 나란히 비교해 보입니다. 흔히 보는 "직접 짠 묶기 코드가 'toString' 같은 이름에서 깨지는 예"는 쓰지 않습니다. groupBy가 그 이름에서 깨지지 않는 이유는 프로토타입이 null이라서가 아니라 그룹을 다 모은 뒤 자기 프로퍼티로 만들기 때문이라, 원인을 잘못 보여 주기 때문입니다.
- Map을 상속한 클래스의 예제(예제 6)를 넣습니다. "Promise와 Map·Set의 상속" 페이지가 Map.groupBy를 다루지 않는다고 미뤄 둔 내용이 이것이라서입니다.
- 콜백·키 변환이 예외를 던질 때 이터레이터를 닫는 단계, 인수 검사(null을 넘기면 TypeError 등)의 자세한 단계, Map.groupBy가 set 메서드를 부르지 않는 것, 명세가 적지 않은 설계 의도는 다루지 않습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- 같은 결과를 내는 다른 원인이 많은 주제입니다(프로토타입이 null인 것, 자기 프로퍼티로 만드는 것, 키를 바꾸는 것, 키 나열 규칙). 문장마다 원인을 하나로 단정하기 전에 그 원인만 바꾼 코드를 실행해 확인합니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개, 메타데이터, 결과 표·비교 표 데이터를 만듭니다.
2. 본문 — 동작 원리 7개 절, 예제·퀴즈, 결과와 이유, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표, 확인용 코드, 금지 표현을 테스트로 고정합니다.
4. 순위·등록 — 학습 순서가 밀린 테스트와 e2e·빌드 검사 등록을 맞춥니다.
5. 연결 — "Set과 Map"과 "Promise와 Map·Set의 상속"의 미룸 문장을 새 페이지에 연결합니다.
6. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 모두 실행하고 화면을 확인합니다.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 단계 해석, 원인 귀속, 장 순서)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 13의 3번(`.claude/plans/concept-roadmap-extras-13.md` 개념 목록 3행, "계획 때 확인할 것" 3번)을 새 개념 페이지로 쓴다.
  - 명세의 GroupBy(RequireObjectCoercible → IsCallable → GetIterator → 반복: IteratorStepValue, Call(callback, undefined, « value, 𝔽(k) »), keyCoercion이 property면 ToPropertyKey, collection이면 CanonicalizeKeyedCollectionKey, AddValueToKeyedGroup), Object.groupBy(OrdinaryObjectCreate(null) + 그룹마다 CreateDataPropertyOrThrow), Map.groupBy(Construct(%Map%) + [[MapData]]에 엔트리 추가)로 설명한다.
  - Object.groupBy와 Map.groupBy를 한 페이지로 다룬다. 프로토타입이 null인 객체의 결과(`in`, `toString` 없음, `String(r)` TypeError)는 `prototype-chain`·`to-primitive`를 링크하고 다시 설명하지 않는다.
  - 로드맵이 계획 때 정하라고 한 것: 콜백의 두 번째 인수(순번) — 넣는다(예제 5). 이터러블 입력(문자열 등) — 넣는다(예제 5).
- 유지할 동작: 공통 코드, 다른 개념 본문·예제(5단계 미룸 문장 제외).
- 제외(본문 "이 페이지가 다루지 않는 것"과 `meta.simplifications`에 밝힘): 콜백·ToPropertyKey가 예외를 던질 때 IfAbruptCloseIterator로 이터레이터를 닫는 것, 2^53 − 1 한도, 인수 검사 순서의 자세한 단계(본문에는 "items가 null·undefined이거나 콜백이 함수가 아니면 TypeError"까지만), Map.groupBy가 `set`을 부르지 않고 [[MapData]]에 직접 넣는 것, 결과 프로퍼티의 어트리뷰트, 설계 의도, 이후 판의 기능.

## 2. 사실과 추정
### 사실
- 명세 사본: ES2025 `/private/tmp/claude-502/s/944311936319/scratchpad/ih/spec/es2025.html`, 현재 초안 `/private/tmp/claude-502/s/944311936319/scratchpad/gb/draft.html`(2026-12-16 받음), ES2024 `gb/es2024.html`, ES2023 `gb/es2023.html`. 추출기 `gb/sec.py <파일> <id…>`.
  - GroupBy(`sec-groupby`, ES2025 7.3.35): 1 RequireObjectCoercible(items) → 2 IsCallable(callback)이 false면 TypeError → 4 GetIterator(items, sync) → 6 반복: k ≥ 2^53−1이면 TypeError로 IteratorClose / IteratorStepValue / done이면 groups 반환 / `Let key be Completion(Call(callback, undefined, « value, 𝔽(k) »)).` / IfAbruptCloseIterator / property면 ToPropertyKey(+IfAbruptCloseIterator), 아니면 CanonicalizeKeyedCollectionKey / AddValueToKeyedGroup / k+1. **키 변환은 원소마다 콜백 직후에 한다**(실측: `callback a / toString a / callback b / toString b`).
  - AddValueToKeyedGroup(`sec-add-value-to-keyed-group`): groups에서 SameValue(g.[[Key]], key)가 true인 Record가 있으면 그 [[Elements]] 끝에 value를 붙이고, 없으면 새 Record를 groups 끝에 붙인다. → 그룹은 (변환된) 키가 처음 나온 순서로 생긴다.
  - CanonicalizeKeyedCollectionKey(`sec-canonicalizekeyedcollectionkey`): -0𝔽면 +0𝔽, 아니면 그대로. 키에만 적용되고 value는 그대로 붙는다.
  - Object.groupBy(`sec-object.groupby`, ES2025 20.1.2.13): `Let obj be OrdinaryObjectCreate(null).` → 그룹마다 CreateArrayFromList → `! CreateDataPropertyOrThrow(obj, key, elements)` → obj. Note: "The return value of groupBy is an object that does not inherit from %Object.prototype%." / "callback is called with two arguments: the value of the element and the index of the element."(두 Note는 비규범. 인용할 때는 규범 단계와 함께)
  - Map.groupBy(`sec-map.groupby`, ES2025 24.1.2.1): `Let map be ! Construct(%Map%).` → 그룹마다 엔트리 Record를 `map.[[MapData]]`에 덧붙임 → map. this를 쓰지 않으므로 하위 클래스에서 불러도 %Map% 인스턴스.
  - 인용 후보 세 문장(`Let obj be OrdinaryObjectCreate(null).`, `Let map be ! Construct(%Map%).`, `Let key be Completion(Call(callback, undefined, « value, 𝔽(k) »)).`)은 ES2025·초안 사본에 같은 글자로 있다(사본은 `!` 뒤와 `»` 앞이 줄바꿈 없는 공백 U+00A0, 본문은 일반 공백으로 쓴다).
  - 판 차이: ES2023에는 없음(`sec-object.groupby` 0건), ES2024에 추가. ES2024 GroupBy는 매개변수가 `callbackfn`, keyCoercion 값이 `property`·`zero`이고 zero일 때 "If key is -0𝔽, set key to +0𝔽."를 직접 쓴다. ES2025·초안은 `callback`, `collection`, CanonicalizeKeyedCollectionKey(관찰 결과 같음). ES2025와 초안은 Object.groupBy·Map.groupBy·AddValueToKeyedGroup의 반복 변수 이름(`g` → `group`)이 다르다. 인용은 ES2025와 초안에 글자가 같은 문장만(세 번째 인용은 ES2024에 없음).
- 실행(Node 24.23 vm, `gb/run.mjs`, 예제 5는 교차 검토 뒤 1행을 `'a😀a'`로 바꿈, 6개 모두 `'use strict';` 접두에도 같은 출력, Node 22.23.4에서도 같은 출력): 부록 "예제 출력".
- 오답 모델 13개(`gb/models.mjs` 12개 + `gb/models-extra.mjs` 1개, 모두 실제와 다르고 strict 접두에도 같은 출력, 교차 검토 뒤 3C를 SameValueZero 모델로 바꾸고 5B를 추가): 부록.
- 비교 표 9행(`gb/table.mjs`, strict 동일): 부록.
- 확인용 코드(실측): 키 변환 시점 `var log = []; function keyOf(n) { return { toString() { log.push('toString ' + n); return n; } }; } Object.groupBy(['a', 'b'], (x) => { log.push('callback ' + x); return keyOf(x); }); log.join(' / ')`가 `callback a / toString a / callback b / toString b`, `Object.groupBy(null, (x) => x)` TypeError, `Object.groupBy([1], 'x')` TypeError, `var u = [{ t: 'w' }]; Object.groupBy(u, (x) => x.t).w[0] === u[0]` true, `var a = [1, 2]; Object.groupBy(a, (x) => { if (x === 1) a.push(3); return 'k'; }).k`가 `[1,2,3]`.
- 기존 페이지 겹침(절까지 읽음):
  - `set-map`(order 330): "일반 객체의 키는 문자열로 바뀐다"(ToPropertyKey, `store[1]`·`store['1']`), "키는 SameValueZero로 구분한다"(NaN, -0 → +0 저장), "삽입 순서"(`{ b: 1, a: 2, 10: 3, 2: 4 }` 키 `["2","10","b","a"]` vs Map `["b","a",10,2]`). → 새 페이지는 규칙을 다시 설명하지 않고 링크하며, groupBy가 그 규칙을 어디서 쓰는지(키 변환 단계, 그룹 생성 순서)만 쓴다. `set-map/meta.ts:103` 미룸 문장 "ES2025판의 Set 메서드(union 등), ES2024판의 Map.groupBy, ES2026판의 getOrInsert는 책 범위 밖이라 다루지 않습니다."
  - `prototype-chain`(170): "Object.create와 null 프로토타입"(`'toString' in dict` false, hasOwnProperty 없음), 예제 10. "프로퍼티가 있는지 확인하기: in, Object.hasOwn, for...in". → 링크.
  - `to-primitive`(305): `Object.create(null)`의 `String(bare)` TypeError(예제 5). → 링크.
  - `property-order`(175): OrdinaryOwnPropertyKeys 세 묶음. → 링크.
  - `iterable-for-of`(310): 배열 이터레이터가 next마다 length를 다시 읽음, 구멍은 undefined 값(예제 7), 문자열은 코드 포인트(예제 8), 유사 배열은 이터러블이 아님(예제 3). → 링크하고 groupBy에 적용된 결과만 보인다.
  - `promise-map-set-subclass`(443, 뒤 순서): `meta.ts:85` "ES2024판의 Map.groupBy는 다루지 않습니다", `content.mdx:136` 본문 "ES2024판의 `Map.groupBy`,"; 절 "Map과 Set의 메서드는 species를 읽지 않는다"(:59). 새 페이지에서는 뒤 순서라 "별도 개념"으로만 링크한다.
  - `regexp-capture-groups`(293): 이름 있는 그룹의 `groups`도 프로토타입이 null(:53). 연결하지 않음(미룸 문장 없음).
  - `grep -rn "groupBy"` 결과는 위 세 곳(set-map meta, promise-map-set-subclass meta·content)뿐.
- 장 순서(예제·본문이 쓰는 것): `class extends`(class-inheritance 240), static 상속(static-private-inheritance 247), 화살표 함수(250), `Object.assign`(spread-destructuring 320), `Object.hasOwn`·`in`·`Object.getPrototypeOf`(prototype-chain 170), `String(obj)`(to-primitive 305), 스프레드 `[...m]`(320), `Reflect.ownKeys`(표 대응 코드만, proxy-reflect 307), Map(set-map 330). **뒤 순서**: `JSON.stringify`(json 420), `try…catch`(error-handling 470) → simplifications에 "JSON 개념", "try/catch/finally 개념"으로 밝히고 related에 json 추가(iterator-helpers·to-primitive 관례).
- 순위: 현재 120개, order ≤ 331은 85개(`set-map` 330이 85번째). 새 개념은 86번째/121, 다음은 `script-async-defer`(340).
- 고정 테스트(iterator-helpers 때와 같은 묶음): `tests/e2e/navigation.spec.ts`(카드 수 120·마지막 120번째·`/ 120` pager 블록·'객체' 검색 25개와 순위 배열 `[…,'83','85','100','101','111','116']`), `tests/e2e/responsive.spec.ts:2564`(article 120)·경로 케이스, `tests/e2e/a11y.spec.ts`(경로 목록·케이스), `tests/e2e/helpers.ts`(경로 상수), `app/lib/concepts.test.ts:104·111·112`(120), `app/components/concept/ConceptPager.test.tsx:18·28`(120), `tests/build/build-output.test.ts`(개념별 describe), `docs/content-guide.md:226`(경로 등록 목록).
- 검색: `filterConcepts`(`app/lib/concepts.ts:91`)는 title·summary·tags에 검색어가 들어 있는지 본다. 새 summary(아래)에 '객체'가 있으므로 '객체' 검색 결과가 26개가 되고 순위 배열에 '86'이 들어가며 86 이상은 1씩 밀린다(100→101, 101→102, 111→112, 116→117).

### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/group-by/examples/*.js` 6개, `meta.ts`, `tables.ts`, `route.tsx`(iterator-helpers와 같은 내용, slug만 다름).
- 현재: 없음.
- 변경:
  - 예제 6개는 부록 원문 그대로(줄 바꿈·공백 포함, 저장소 예제는 Prettier 제외).
  - `meta.ts`
    - slug `group-by`, title `Object.groupBy와 Map.groupBy: Object.groupBy의 결과에는 왜 hasOwnProperty가 없을까`, category `objects`, order 331, reviewedAt `null`(마무리 때 그날 날짜).
    - summary(157자): `Object.groupBy는 프로토타입이 null인 객체에 그룹을 담아 Object.prototype을 상속하지 않고 키를 프로퍼티 키로 바꿉니다. -0만 +0으로 바꿔 키를 쓰는 Map.groupBy와의 차이, 이터러블을 도는 방식, 하위 클래스에서의 결과를 실행으로 확인합니다.`
    - tags: `groupBy`, `Object.groupBy`, `Map.groupBy`, `그룹`, `null 프로토타입`, `ToPropertyKey`, `프로퍼티 키`, `SameValue`, `-0`, `NaN`, `이터러블`.
    - goals 4개: (1) Object.groupBy 결과는 프로토타입이 null이라 Object.prototype의 프로퍼티를 물려받지 않아, 그룹이 없는 constructor 같은 이름이 `in`·읽기에 걸리지 않고, Object.assign으로 일반 객체에 넣으면 걸린다는 것을 예측 (2) Object.groupBy는 키를 ToPropertyKey로 바꿔 묶고 Map.groupBy는 -0만 +0으로 바꾼 키를 SameValue로 묶는다는 차이로 결과 그룹 수를 예측 (3) 그룹은 변환된 키가 처음 나온 순서로 생기며 Object.groupBy 결과의 키 목록은 일반 객체의 키 나열 규칙을 따른다는 것을 설명 (4) 두 함수가 이터러블을 이터레이터로 돌며 콜백에 값과 순번만 넘기고, Map 하위 클래스에서 불러도 Map을 돌려준다는 것을 설명.
    - prerequisites: `set-map`, `prototype-chain`, `iterable-for-of`.
    - related: `set-map`, `prototype-chain`, `property-keys`, `property-order`, `to-primitive`, `iterable-for-of`, `spread-destructuring`, `static-private-inheritance`, `array-higher-order-functions`, `json`, `promise-map-set-subclass`.
    - examples 6개(id = 파일명 확장자 뺀 것, runtime `ecmascript`, expectedOutput = 부록 출력).
    - simplifications(초안, 본문과 같은 범위로):
      1. "Object.groupBy와 Map.groupBy는 ES2024판에 추가되어 책 범위 밖입니다. 예제는 Node 24의 vm에서 스크립트로 실행했고 'use strict'를 붙여도 출력이 같습니다. 예제의 console은 호스트가 제공하는 API입니다."
      2. "콜백이나 키 변환이 예외를 던지면 groupBy는 읽던 이터레이터를 닫고 그 예외를 던집니다. 이 단계와 순번이 2^53 − 1에 이르면 TypeError를 던지는 단계는 다루지 않습니다. items가 null·undefined이거나 콜백이 함수가 아니면 TypeError라는 것까지만 씁니다."
      3. "Map.groupBy는 결과 Map의 set 메서드를 부르지 않고 엔트리를 직접 넣습니다. 결과 프로퍼티의 어트리뷰트(쓰기·열거·삭제 가능)는 다루지 않습니다."
      4. "키를 프로퍼티 키로 바꾸는 ToPropertyKey와 객체가 문자열이 되는 과정은 프로퍼티 키·객체를 원시 값으로 개념에서, 일반 객체의 키 나열 순서는 프로퍼티 순서 개념에서, SameValueZero와 Map의 삽입 순서는 Set과 Map 개념에서, 배열 이터레이터가 구멍과 length를 다루는 방식은 이터러블과 for...of 개념에서 다룹니다."
      5. "예제는 오류를 try…catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다. 출력에 객체와 배열을 보이려고 JSON.stringify를 씁니다(JSON 개념)."
      6. "Map을 상속한 클래스의 다른 메서드와 생성자가 하위 클래스의 메서드를 부르는 규칙은 Promise와 Map·Set의 상속 개념에서 다룹니다."
      7. "명세 링크는 현재 초안입니다. ES2024판은 Map.groupBy의 -0 처리를 GroupBy 안의 한 단계로 쓰고, ES2025판과 초안은 CanonicalizeKeyedCollectionKey를 부르지만 결과는 같습니다. 인용은 ES2025판과 초안에 글자가 같은 문장만 씁니다."
    - references: 명세 초안 `sec-object.groupby`, `sec-map.groupby`, `sec-groupby`, `sec-add-value-to-keyed-group`, `sec-topropertykey`, MDN `Object.groupBy`(영문)·`Map.groupBy`(영문). URL은 `const SPEC = 'https://tc39.es/ecma262/#'` + id(존재 확인: 초안 사본에서 id 검색).
  - `tables.ts`: `resultRows`(예제 6개, 칸은 출력 줄을 ` / `로 이은 것), `compareRows`(부록 비교 표 9행: 상황, 입력 배열, 콜백, Object.groupBy 결과 키, Map.groupBy 결과 키). 칸에 백틱 금지, `<` 금지(결과 표 칸 규칙, docs/content-guide.md).
- 이유: iterator-helpers와 같은 구성(표 데이터를 content와 test가 함께 씀). 시뮬레이터는 두지 않는다(로드맵 "표 + 퀴즈").
- 주의사항: 예제 줄 번호를 본문이 가리키므로 부록 원문을 그대로 쓴다. `console.log`에는 원시 값·불리언·`JSON.stringify` 결과만(AGENTS). `Object.getPrototypeOf(r)`를 직접 찍지 않는다(`=== null` 비교).
- 완료 조건: 6개 예제가 `npx vitest run tests/examples.test.ts -t group-by`(또는 파일 필터)로 통과, `npm run typecheck` 통과, summary 160자 이하.

### 2. 본문
- 대상: `app/concepts/group-by/content.mdx`.
- 변경(구성, iterator-helpers와 같은 형식):
  - 도입 2문단: 질문(“`Object.groupBy(...)`의 결과에서 `'hasOwnProperty' in r`은 왜 false일까요?”) → 한 문장 답(OrdinaryObjectCreate(null)) → 이 페이지가 따라가는 갈래와 전제(`set-map`, `prototype-chain`, `iterable-for-of`), 예제 실행 환경 한 문장.
  - `## 동작 원리`
    1. `### Object.groupBy는 프로토타입이 null인 객체에 그룹을 담는다` — GroupBy가 그룹 목록을 만들고, Object.groupBy가 `OrdinaryObjectCreate(null)`로 만든 객체에 그룹마다 배열을 자기 프로퍼티로 만든다(인용: `Let obj be OrdinaryObjectCreate(null).`). 예제 1 줄별. `in`·`toString`·`String(r)`은 `prototype-chain`·`to-primitive` 링크. 예제 2: `Object.assign({}, r)`로 r의 프로퍼티를 넣은 일반 객체 `plain`은 JSON이 같고(그룹 같음), 이 예제에서 둘의 다른 점은 프로토타입뿐이라 `constructor`가 `plain`에서만 `in`·읽기에 걸린다("옮긴다"라고 쓰지 않는다: r은 그대로 남는다. Object.assign은 [[Set]]을 쓰므로 키가 `__proto__`면 성립하지 않아 "이 예제에서"로 한정). 그룹 키와 같은 이름(예: 키 `toString`)은 결과의 자기 프로퍼티라 읽히므로 "그런 이름은 결과에서 읽히지 않는다"고 일반화하지 않는다(물려받지 않는다로 쓴다). `Object.hasOwn`은 둘 다 false(자기 프로퍼티만 봄). **금지**: "그래서 'toString' 같은 키도 안전하게 묶인다"처럼 null 프로토타입을 그룹 만들기의 원인으로 쓰기(자기 프로퍼티는 CreateDataPropertyOrThrow로 만들므로 프로토타입과 무관).
    2. `### Object.groupBy는 키를 프로퍼티 키로 바꾼다` — 콜백이 값마다 순서대로 불리고, 돌려준 값을 그때 ToPropertyKey로 바꾼 뒤(원소마다, 다음 원소 전에), 바뀐 키가 같은(SameValue) 그룹에 붙인다. 예제 3 위쪽(1~4행): `-0`·`0` → `'0'`, `1`·`'1'` → `'1'`, NaN → `'NaN'`이라 세 그룹 각 2개. ToPropertyKey·객체 키는 `property-keys`·`set-map` "일반 객체의 키는 문자열로 바뀐다" 링크. 서로 다른 객체·배열을 돌려주면 문자열로 바뀌어 합쳐진다(비교 표 행).
    3. `### Map.groupBy는 키를 프로퍼티 키로 바꾸지 않고 -0만 +0으로 바꾼다` — CanonicalizeKeyedCollectionKey 후 SameValue. 예제 3 아래쪽(5~7행): 4그룹, 타입 `number,number,string,number`, 첫 키는 +0(`Object.is(…, -0)` false)이지만 그룹에 묶인 첫 값은 -0 그대로(true). SameValueZero·-0 저장은 `set-map` 링크(같은 결과).
    4. `### 그룹은 키가 처음 나온 순서로 생긴다` — AddValueToKeyedGroup이 새 그룹을 끝에 붙임. "처음 나온 순서"의 근거는 명세 단계와 Map 쪽 출력이다(Object 쪽 출력은 키 나열 규칙 때문에 이 순서를 보여 주지 못하므로 근거로 쓰지 않는다). 예제 4: Map 키 `["b",10,"a",2]`(10이 두 번 나와도 처음 자리), Object 키 `["2","10","b","a"]`는 Object.groupBy가 같은 순서로 프로퍼티를 만들었지만 일반 객체 키 나열(OrdinaryOwnPropertyKeys)이 배열 인덱스 키를 앞에 오름차순으로 두기 때문(`property-order`·`set-map` "삽입 순서" 링크). 3행 값 `[10,10]`은 두 번 나온 10이 한 그룹.
    5. `### groupBy는 이터러블을 이터레이터로 돈다` — GetIterator로 이터레이터를 얻어 IteratorStepValue로 값을 꺼낸다. 예제 5: 1~2행 문자열 `'a😀a'`는 문자열 이터레이터가 코드 포인트 단위로 내주므로 길이 1인 값 2개와 길이 2인 값 1개(`["1:2","2:1"]`, forEach처럼 인덱스로 돌면 `["1:4"]` — 모델 5A). 구멍은 배열 이터레이터가 Get으로 읽어 이 예제에서는 `undefined` 값이 되고 콜백이 3번 불린다("구멍은 항상 undefined"로 쓰지 않는다: 프로토타입에 그 인덱스가 있으면 그 값). `typeof arr`가 undefined인 것은 콜백 인수가 값과 순번 둘이라서다(`Call(callback, undefined, « value, 𝔽(k) »)`). `Symbol.iterator`가 없는 유사 배열은 TypeError(forEach·Array.from이 length로 읽는 것과 대비 — `array-higher-order-functions`·`iterable-for-of` 링크). 대비 대상은 "forEach 같은 배열 메서드"로 한정한다(find는 구멍도 들르고 세 인수를 받는다). 확인용 코드: 콜백에서 push하면 `[1,2,3]`(배열 이터레이터가 length를 다시 읽음, `iterable-for-of` 예제 7). 콜백의 this는 본문에 쓰지 않는다(sloppy 일반 함수 콜백의 this는 전역 객체라 "this는 undefined"로 읽히는 문장이 틀린다).
    6. `### Map.groupBy는 하위 클래스에서 불러도 Map을 돌려준다` — `Construct(%Map%)`(인용 `Let map be ! Construct(%Map%).`): this를 보지 않는다. 예제 6: `TagMap.groupBy === Map.groupBy`는 static 상속(`static-private-inheritance` 링크), 결과는 `TagMap`이 아님. 하위 클래스 생성자의 동작은 [Promise와 Map·Set의 상속](/concepts/promise-map-set-subclass)에서 "다룹니다"(뒤 순서라 별도 개념 표현). 같은 이유로 Object.groupBy도 this를 쓰지 않는다는 문장은 쓰지 않는다(예제 없음, 불필요).
    7. `### Object.groupBy와 Map.groupBy 비교` — 비교 표(`compareRows`, `<Wide>`·region `aria-label`), 표 아래 한 문단(○× 같은 계산 규칙 없음, 칸은 결과 키를 그대로 보임: 문자열은 따옴표, -0은 `-0`, 객체·배열 키는 "객체"·"배열").
    8. `### 이 페이지가 다루지 않는 것` — simplifications 2·3·6·7과 같은 범위.
  - `## 예제`: 예제 6개 각각 `file=` 코드 블록 + `<PredictQuiz>`(정답 + 부록 오답 모델 출력을 선택지로, 설명에 각 모델이 그 선택지가 되는 이유).
    - 퀴즈 1: 실제 / 1A / 1B. 퀴즈 2: 실제 / 2A / 2B. 퀴즈 3: 실제 / 3C / 3B / 3D(3A는 TypeError로 멈춰 설명에서만 언급). 퀴즈 4: 실제 / 4A / 4B. 퀴즈 5: 실제 / 5A / 5B. 퀴즈 6: 실제 / 6A.
  - `## 결과와 이유`: `### 결과 표`(resultRows) → `### 예제 1`~`### 예제 6`(출력 줄별 원인, 다른 모델 배제) → `### 흔한 오해` Callout 4개:
    1. "Object.groupBy의 결과도 일반 객체라서 hasOwnProperty를 쓸 수 있다"
    2. "Object.groupBy는 콜백이 돌려준 값을 그대로 키로 쓴다"
    3. "groupBy는 forEach처럼 구멍을 건너뛰고 콜백에 (값, 인덱스, 배열)을 넘긴다"
    4. "Map을 상속한 클래스에서 groupBy를 부르면 그 클래스의 인스턴스가 나온다"
- 이유: 로드맵 "표 + 퀴즈". 원인 귀속 위험이 큰 문장(예제 2, 예제 4)을 각 절에 고정했다.
- 주의사항:
  - 명세 인용은 ES2025와 초안에 글자가 같은 문장만(위 두 문장과 `Let key be Completion(Call(callback, undefined, « value, 𝔽(k) »)).`). Note 인용은 규범 단계와 함께 쓰고 "비규범 Note"라고 밝힌다.
  - "복사"라는 말로 결과를 설명하지 않는다(AGENTS). 확인용 코드 `…w[0] === u[0]`(true)로 "배열에 담긴 값은 원래 값 그대로"라고만 쓴다.
  - 명세 절 번호를 라벨·본문에 쓰지 않는다.
  - MDX: 문자열 prop 안 작은따옴표, `{`, 백슬래시 주의(교훈). 표 칸 `<` 금지.
  - 끼운 문장 뒤 지시어·접속어 재확인(반복 교훈).
  - "아무것도 하지 않는다"·"항상" 같은 일반화 금지(교훈). 예: "Map.groupBy는 키를 바꾸지 않는다"가 아니라 "-0만 +0으로 바꾼다".
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts tests/examples.test.ts` 통과, `npm run lint`·`npm run format:check` 통과.

### 3. 개념 테스트
- 대상: `app/concepts/group-by/concept.test.ts`(iterator-helpers 형식).
- 변경:
  - 예제 6개: 실행 출력 = expectedOutput, `'use strict';` 접두 실행도 같은 출력.
  - 오답 모델 13개(3A 포함): 부록의 치환(예제 원문에서 정확히 한 번, `rep()`; 5A·5B는 세 곳 모두 바꿈)으로 실행한 출력이 부록 값과 같고 실제와 다름, 퀴즈 선택지 문자열이 그 출력과 같음.
  - 비교 표: `compareRows` 각 행을 부록 대응 코드(표 키 포맷 함수 포함)로 실행해 칸과 같음, strict도 같음.
  - 결과 표: `resultRows`의 출력 칸 = expectedOutput을 ` / `로 이은 것.
  - 확인용 코드 5개(2절 사실: 키 변환 시점, null·비함수 TypeError 2개, 같은 값 `=== true`, push `[1,2,3]`) 실행 결과 고정.
  - 금지 표현: 대상 텍스트는 content.mdx에서 `<Callout`…`</Callout>`과 `<PredictQuiz`…`/>` 블록을 뺀 뒤 백틱을 지운 것 + meta의 title·summary·goals·simplifications(백틱 없음). 정규식 목록(닫힘): `/키를 (바꾸지 않|그대로 쓰)/`(바로 뒤에 "고 -0만"이 오는 "키를 프로퍼티 키로 바꾸지 않고"는 허용하도록 `/(?<!프로퍼티 )키를 (바꾸지 않|그대로 쓰)/`), `/복사/`, `/안전하게 묶/`, `/숫자 모양 키/`, `/this는 undefined/`, `/구멍은 (항상|늘) undefined/`, `/배열 메서드처럼/`, `/옮겨 담/`. 오해 Callout·퀴즈 설명은 틀린 생각을 인용하므로 대상에서 뺀다.
  - 링크: 본문이 `prototype-chain`·`to-primitive`·`set-map`·`property-order`·`property-keys`·`iterable-for-of`·`static-private-inheritance`·`promise-map-set-subclass`·`json`을 가리킴, related와 대응.
  - 명세 인용 문장이 ES2025·초안 사본 둘 다에 있음(사본 경로는 테스트에 넣지 않는다 — 계획 단계에서 확인, 테스트는 인용 문자열이 본문에 그대로 있는지만).
- 완료 조건: `npx vitest run app/concepts/group-by` 통과(테스트 수 기록), 본문의 예제 줄 번호·출력 줄 번호가 예제 원문·expectedOutput과 맞음(이 단계 테스트로 고정).

### 4. 순위·등록
- 대상: `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `docs/content-guide.md`.
- 변경: 총 개수 120→121, 마지막 순위 121, pager `/ 120`→`/ 121`, 86 이상 순위 +1, 새 pager 블록(`group-by` 86/121, 이전 `set-map`, 다음 `script-async-defer`), '객체' 검색 26개·순위 배열에 '86' 추가 및 86 이상 +1, `GROUP_BY_PATH` 상수, a11y 케이스(이름 예: `Object.groupBy와 Map.groupBy`), responsive 가로 스크롤 케이스, build-output describe(결과 표·비교 표 region, 퀴즈 정답 6개가 프리렌더 HTML에 있음), content-guide 경로 목록 끝에 `group-by`.
- 이웃 pager 블록 2곳도 고친다: `set-map` 블록의 다음 개념 href `/concepts/script-async-defer` → `GROUP_BY_PATH`(`navigation.spec.ts:996-999`), `script-async-defer` 블록의 이전 개념 href `/concepts/set-map` → `GROUP_BY_PATH`(`:1006-1009`). '객체' 검색 `toHaveCount(25)`는 `:68, 83, 144, 188` 네 곳 모두 26, 순위 배열은 `:163-178`.
- 주의사항: 위 숫자·이웃 href 변경 외에 기존 케이스는 고치지 않고 추가만 한다. pager 블록 순위는 order 정렬로 다시 계산해 대조(iterator-helpers 때 94블록 대조 방식).
- 완료 조건: `npm run test:build` 통과, `npx playwright test tests/e2e/navigation.spec.ts` 통과, `npx playwright test -g "group-by|Object.groupBy와 Map.groupBy|홈 학습 순서 보기"` 통과.

### 5. 연결
- 대상: `app/concepts/set-map/meta.ts:103`, `app/concepts/promise-map-set-subclass/meta.ts:85`, `app/concepts/promise-map-set-subclass/content.mdx:136`.
- 변경:
  - set-map meta: Map.groupBy 부분만 "Map.groupBy는 Object.groupBy와 Map.groupBy 개념에서 다룹니다"로 바꾸고 Set 메서드·getOrInsert 미룸은 그대로. related에 `group-by`.
  - promise-map-set-subclass meta: "ES2024판의 Map.groupBy는 다루지 않습니다" → "Map.groupBy가 하위 클래스에서 불려도 Map을 돌려준다는 것은 Object.groupBy와 Map.groupBy 개념에서 다룹니다". related에 `group-by`.
  - promise-map-set-subclass content:136: 목록에서 "ES2024판의 `Map.groupBy`, "를 빼고, 문단 끝 링크 문장들 사이에 "`Map.groupBy`가 하위 클래스에서 불려도 `Map`을 돌려준다는 것은 [Object.groupBy와 Map.groupBy](/concepts/group-by)에서 다룹니다." 한 문장. 두 페이지 reviewedAt은 그대로.
  - `app/concepts/promise-map-set-subclass/concept.test.ts:583-594`의 테스트 "related에 연관 개념 10개가 있다"가 related를 `toEqual`로 고정하므로, 배열 끝에 `'group-by'`를 더하고 테스트 이름을 "11개"로 바꾼다(meta.ts related도 끝에 추가해 순서 일치). `set-map` concept.test는 related·simplifications를 고정하지 않는다(Architect 확인).
- 주의사항: 미룸 문장(meta.ts:85, content.mdx:136, set-map meta.ts:103)은 어떤 테스트도 고정하지 않는다. set-map 본문(`content.mdx:5`)의 "ES2025의 Set 메서드(`union` 등)… 별도 개념" 문장은 groupBy를 말하지 않으므로 그대로 둔다. 끼운 문장 앞뒤 지시어 확인.
- 완료 조건: `npx vitest run app/concepts/set-map app/concepts/promise-map-set-subclass tests/content-integrity.test.ts` 통과, `grep -rn "Map.groupBy" app/concepts --include=meta.ts`가 두 문장 모두 새 개념을 가리킴.

### 6. 전체 검증과 브라우저 확인
- 프로젝트 검증 순서 전부: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, 그 뒤 e2e 범위(4단계 완료 조건의 두 명령). 공통 코드를 바꾸지 않으므로 전체 e2e는 하지 않는다.
- dev 서버(새 폴더라 재시작)에서 `/concepts/group-by`: 퀴즈 6개 동작, 표 region 2개, pager 86/121, 콘솔 오류 0, 375px·다크에서 가로 스크롤 없음, 키보드로 퀴즈 선택.
- 완료 조건: 위 명령 모두 통과, 브라우저 확인 항목 기록.

## 4. 검증 방법
- 정적: 6단계 명령. 단계마다 해당 vitest 범위.
- 브라우저: 6단계 시나리오. 회귀: "Set과 Map", "Promise와 Map·Set의 상속" 페이지가 열리고 새 링크가 `/concepts/group-by`로 이동.

## 마무리 때 할 일
- reviewedAt을 마무리 날짜로, 로드맵 13 문서 3번 행 상태·제목·진행 기록 갱신.

## 부록

### 예제 (원본 `gb/ex/`)

#### null-prototype.js
```js
var r = Object.groupBy([1, 2, 3, 4, 5], (n) => (n % 2 ? 'odd' : 'even'));
console.log(JSON.stringify(r));
console.log(Object.getPrototypeOf(r) === null);
console.log('hasOwnProperty' in r, typeof r.toString);
console.log(Object.hasOwn(r, 'odd'));
try {
  console.log(String(r));
} catch (e) {
  console.log(e.name);
}
```

#### group-lookup.js
```js
var r = Object.groupBy(['x', 'y', 'x'], (w) => w);
var plain = Object.assign({}, r);
console.log(JSON.stringify(r) === JSON.stringify(plain));
console.log('constructor' in r, 'constructor' in plain);
console.log(typeof r.constructor, typeof plain.constructor);
console.log(Object.hasOwn(r, 'constructor'), Object.hasOwn(plain, 'constructor'));
```

#### keys.js
```js
var items = [-0, 0, 1, '1', NaN, NaN];
var o = Object.groupBy(items, (x) => x);
console.log(JSON.stringify(Object.keys(o)));
console.log(o['0'].length, o['1'].length, o.NaN.length);
var m = Map.groupBy(items, (x) => x);
console.log(m.size, JSON.stringify([...m.keys()].map((k) => typeof k)));
console.log(Object.is([...m.keys()][0], -0), Object.is(m.get(0)[0], -0));
```

#### key-order.js
```js
var items = ['b', 10, 'a', 2, 10];
var o = Object.groupBy(items, (x) => x);
console.log(JSON.stringify(Object.keys(o)));
var m = Map.groupBy(items, (x) => x);
console.log(JSON.stringify([...m.keys()]));
console.log(JSON.stringify(o['10']), JSON.stringify(m.get(10)));
```

#### iterable.js
```js
var s = Object.groupBy('a😀a', (c) => c.length);
console.log(JSON.stringify(Object.keys(s).map((k) => k + ':' + s[k].length)));
var seen = [];
var r = Object.groupBy([1, , 3], (v, i, arr) => {
  seen.push(i + ':' + v + ':' + typeof arr);
  return typeof v;
});
console.log(seen.join(' '));
console.log(JSON.stringify(Object.keys(r)));
try {
  Object.groupBy({ length: 1, 0: 'a' }, (x) => x);
  console.log('그룹을 만듦');
} catch (e) {
  console.log(e.name);
}
```

#### map-subclass.js
```js
class TagMap extends Map {}
var m = TagMap.groupBy([1, 2, 3], (n) => (n % 2 ? 'odd' : 'even'));
console.log(TagMap.groupBy === Map.groupBy);
console.log(m instanceof TagMap, m instanceof Map);
console.log(Object.getPrototypeOf(m) === Map.prototype);
console.log(JSON.stringify([...m]));
```

### 예제 출력 (Node 24.23 vm, strict 접두에도 같음, Node 22.23.4도 같음)
- null-prototype: `{"odd":[1,3,5],"even":[2,4]}` / `true` / `false undefined` / `true` / `TypeError`
- group-lookup: `true` / `false true` / `undefined function` / `false false`
- keys: `["0","1","NaN"]` / `2 2 2` / `4 ["number","number","string","number"]` / `false true`
- key-order: `["2","10","b","a"]` / `["b",10,"a",2]` / `[10,10] [10,10]`
- iterable: `["1:2","2:1"]` / `0:1:undefined 1:undefined:undefined 2:3:undefined` / `["number","undefined"]` / `TypeError`
- map-subclass: `true` / `false true` / `true` / `[["odd",[1,3]],["even",[2]]]`

### 오답 모델 (`gb/models.mjs`·`gb/models-extra.mjs`, 13개 모두 실제와 다르고 strict 접두에도 같은 출력)
- 1A 일반 객체 모델: `Object.groupBy(` → `plainGroupBy(` + `function plainGroupBy(items, f) { return Object.assign({}, Object.groupBy(items, f)); }` → `{"odd":[1,3,5],"even":[2,4]}` / `false` / `true function` / `true` / `[object Object]`
- 1B Map 모델: `Object.groupBy(` → `Map.groupBy(` → `{}` / `false` / `true function` / `false` / `[object Map]`
- 2A 결과도 일반 객체: 1행을 `var r = Object.assign({}, Object.groupBy(['x', 'y', 'x'], (w) => w));` → `true` / `true true` / `function function` / `false false`
- 2B in도 자기 프로퍼티만 봄: `'constructor' in r, 'constructor' in plain` → `Object.hasOwn(r, 'constructor'), Object.hasOwn(plain, 'constructor')` → `true` / `false false` / `undefined function` / `false false`
- 3A Map.groupBy도 키를 문자열로: `Map.groupBy(items, (x) => x)` → `Map.groupBy(items, (x) => String(x))` → `["0","1","NaN"]` / `2 2 2` / `3 ["string","string","string"]` / TypeError로 멈춤(`m.get(0)`이 undefined)
- 3B Map.groupBy가 ===로 비교(NaN 따로, 처음 키 -0 유지): `strictGroup(items)`(=== 비교, size/keys/get만 가진 객체) → `["0","1","NaN"]` / `2 2 2` / `5 ["number","number","string","number","number"]` / `true true`
- 3C Map.groupBy가 SameValueZero로 묶고 처음 나온 키(-0)를 그대로 둠(로드맵 문구의 오해): `svzGroup(items)` → `["0","1","NaN"]` / `2 2 2` / `4 ["number","number","string","number"]` / `true true`
- 3D Map.groupBy가 -0을 바꾸지 않고 SameValue로 비교: `isGroup(items)` → `["0","1","NaN"]` / `2 2 2` / `5 ["number","number","number","string","number"]` / `true false`
- 4A Object 결과도 처음 나온 순서: `JSON.stringify(Object.keys(o))` → `JSON.stringify([...Map.groupBy(items, (x) => String(x)).keys()])` → `["b","10","a","2"]` / `["b",10,"a",2]` / `[10,10] [10,10]`
- 4B 나올 때마다 그룹을 맨 뒤로: `reGroup(items)`(delete 후 set) → `["2","10","b","a"]` / `["b","a",2,10]` / `[10,10] [10,10]`
- 5A forEach처럼(forEach.call: 인덱스로 돌며 구멍 건너뜀, 배열도 넘김, 유사 배열 허용): 세 곳 `Object.groupBy(` → `arrayLikeGroup(` → `["1:4"]` / `0:1:object 2:3:object` / `["number"]` / `그룹을 만듦`
- 5B 이터레이터로 돌지만 콜백에 배열(items)도 넘김: 세 곳 `Object.groupBy(` → `passItemsGroup(` + `function passItemsGroup(items, f) { return Object.groupBy(items, (v, i) => f(v, i, items)); }` → `["1:2","2:1"]` / `0:1:object 1:undefined:object 2:3:object` / `["number","undefined"]` / `TypeError`
- 6A this로 만든다: `TagMap.groupBy([1, 2, 3], …)` → `new TagMap(Map.groupBy([1, 2, 3], …))` → `true` / `true true` / `false` / `[["odd",[1,3]],["even",[2]]]`
- 모델 함수 원문은 `gb/models.mjs`·`gb/models-extra.mjs`.

### 비교 표 (`gb/table.mjs`, 키 표시: 문자열은 JSON, 심벌은 toString, -0은 `-0`, 객체·배열은 "객체"·"배열", Object 쪽은 `Reflect.ownKeys`)
| 상황 | 입력 | 콜백 | Object.groupBy 키 | Map.groupBy 키 |
| - | - | - | - | - |
| 숫자와 같은 글자의 문자열 | `[1, "1"]` | `(x) => x` | `["1"]` | `[1, "1"]` |
| -0과 0 | `[-0, 0]` | `(x) => x` | `["0"]` | `[0]` |
| NaN 두 번 | `[NaN, NaN]` | `(x) => x` | `["NaN"]` | `[NaN]` |
| 불리언과 문자열 | `[true, "true"]` | `(x) => x` | `["true"]` | `[true, "true"]` |
| undefined·null | `[undefined, "undefined", null]` | `(x) => x` | `["undefined", "null"]` | `[undefined, "undefined", null]` |
| 서로 다른 객체 | `[{}, {}]` | `(x) => x` | `["[object Object]"]` | `[객체, 객체]` |
| 매번 새 배열 | `["a", "b", "a"]` | `(x) => [x]` | `["a", "b"]` | `[배열, 배열, 배열]` |
| 심벌 | `[Symbol.iterator]` | `(x) => x` | `[Symbol(Symbol.iterator)]` | `[Symbol(Symbol.iterator)]` |
| 순서 | `["b", 10, "a", 2]` | `(x) => x` | `["2", "10", "b", "a"]` | `["b", 10, "a", 2]` |

## 구현 진행

- baseline (2026-12-16, `12d5800`): lint 오류·경고 0 / format:check 통과 / typecheck 오류 0 / npm test 234파일 9949 통과. test:build·e2e는 baseline 미실행(직전 커밋 12d5800 마무리 때 918·navigation 16 통과).
- 작업 전 미커밋: `.gitignore`(사용자 변경, `.atlas` 추가)
- [x] 1. 예제·메타·표 데이터 — 예제 6개 원본과 diff 동일, `vitest tests/examples.test.ts -t group-by` 6 통과, typecheck 통과, summary 157자. route.tsx·content.mdx는 2단계에서(dev 서버 캐시 방지 순서)
- [x] 2. 본문 — content.mdx·route.tsx 작성(서브에이전트), 메인이 전문을 읽고 3곳 수정(오해 상자 "hasOwnProperty가 없습니다"→"물려받지 않습니다", 모델 소개 "규칙을 하나 가정"→"규칙을 가정"(5A는 여러 규칙), 유사 배열 대비 문장을 "Array.from과 call로 빌려 부른 forEach"로 좁히고 array-like-objects 링크·related 추가). 금지 정규식 8개 0건, prettier·lint·typecheck 통과, content-integrity·result-tables·examples 2766 통과
- [x] 3. 개념 테스트 — `concept.test.ts` 552줄, `npx vitest run app/concepts/group-by` 50 통과(메인 재실행). 오답 모델 13개(3A는 오류 모델), 퀴즈 선택지 집합, 결과·비교 표 실행 대조, 확인용 코드 5개, 인용 3문장, 금지 정규식 8개, 링크 12개, 줄 번호 고정
- [x] 4. 순위·등록 — 86번째/121, 이웃 href 2곳, '객체' 26개·순위 배열, 등록 8개 파일(diff 확인). pager 대조 스크립트 불일치 0(블록 파싱 94/95 — e2e로 최종 확인)
- [x] 5. 연결 — set-map meta 미룸 문장·related, promise-map-set-subclass meta·content 한 문장·related·concept.test 11개(diff 확인). 서브에이전트 실행: vitest 5파일 1708 통과
- [x] 6. 전체 검증과 브라우저 확인 — lint·format:check·typecheck 통과, npm test 235파일 10018 통과(baseline 9949 + 69), test:build 925 통과, navigation.spec 16 통과, `-g "group-by|Object.groupBy와 Map.groupBy|홈 학습 순서 보기"` 8 통과. dev(재시작): 퀴즈 6개·region 2개·pager 86/121·콘솔 오류 0, 퀴즈 3 선택→정답 표시 확인, 375px 다크 가로 스크롤 없음
- 리뷰 1차(sub agent 2: 정확성·요구사항 Opus, 엣지·테스트 Sonnet): High 7 (메인 재현 확인, 수정 진행) · Medium·Low 보고
  - High: (1) "일반 객체"를 Object.prototype 상속 객체 뜻으로 써서 prototype-chain의 정의(ordinary object, [[Prototype]]은 객체 또는 null)와 모순(오해 상자 제목·예제 2·모델 1A/2A·goals) (2) 도입부 "그룹이 놓이는 순서도 다릅니다"(그룹 순서는 같고 키 목록만 다름) (3) "객체를 돌려주면 '[object Object]'"·표 아래 "한 그룹이 됩니다" 과잉 일반화(배열은 '1,2' 등, 새 배열 행은 2그룹) (4) "o['10']과 m.get(10)이 같은 값"(`===` false) (5) try/catch/finally 링크·related 누락(AGENTS 링크 규칙, set-map·to-primitive 선례) (6) promise-map-set-subclass로 미루는 범위가 그 페이지 내용과 다름("다른 메서드가 하위 클래스 메서드를 부르는 규칙" → 실제는 생성자의 set 호출과 species 미사용) (7) 오해 상자 2가 Object.groupBy 오해에 Map 모델 3B~3D를 듦
  - Medium: `concept.test.ts:527-552` 줄 번호 고정이 본문 "N행" 지칭과 연결 안 됨(일부 줄 미고정, 현재 불일치 0) / `tests/build/build-output.test.ts` group-by describe가 표 행 수를 안 봄(iterator-helpers와 같은 약점) / 금지 정규식이 어순 변형·tables.ts 칸을 못 봄
  - Low: explanation 큰따옴표 단언이 정규식 때문에 자명, 3A 결과와 이유 출력 미검증, 표 아래 문단 문구 고정 단언, 모델 이름 역검증·simplifications→related 단언 없음(iterator-helpers에는 있음), "위 설명은 이 예제에 한정"의 지시 대상 모호(content.mdx:19), "3번째 줄까지는"(content.mdx:289) 표현
  - High 7건 수정(서브에이전트, content.mdx·meta.ts·tables.ts·concept.test.ts) → 메인 재리뷰에서 2곳 추가 수정("[[Prototype]]이 null이라는 점만 다릅니다" → "점이 다릅니다"(자기 프로퍼티도 다름), 배열 키 "내용이 같은 배열끼리" → "이은 문자열이 같은 배열끼리") → 재리뷰 통과. 금지 정규식 10개 0건, group-by·content-integrity·result-tables 1954 통과
- 변경 이력 성격: 승인 조건(0절)은 그대로이고 문구 정확성과 AGENTS 링크 규칙(error-handling)·미룸 범위 수정이라 재승인 불필요
- 외부 검토(2026-12-17, 사용자 전달) Low 4건 확인·수정(메인 직접, content.mdx·concept.test.ts): (1) Array.from은 Symbol.iterator가 없을 때만 length·인덱스로 읽음(`Array.from('a😀a').length` 3 실행 확인) (2) AddValueToKeyedGroup이 붙이는 곳은 [[Elements]] List, 배열은 순회 뒤 CreateArrayFromList(초안 사본 확인) → "값 목록", 도입 문단 "돌려받은 키" → 값을 키로 바꾼다로 (3) 모델 3B~3D 대역 객체·4B delete/set 치환 방법 명시(Map이 -0 키를 +0으로 저장하는 것 실행 확인), 3B 문장은 금지 정규식에 걸려 3D와 같은 어순으로 (4) Object.assign "열거 가능한 자기 프로퍼티". 새 주장 확인용 테스트 1개 추가. 제목의 설계 이유(제안서) 문장은 사용자 판단으로 넘김. 재승인 불필요(문구 정확성)
- 승인 시점 상태(2026-12-16, 계획 문서·검수 가이드 제외):
```
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/promise-map-set-subclass/concept.test.ts
 M app/concepts/promise-map-set-subclass/content.mdx
 M app/concepts/promise-map-set-subclass/meta.ts
 M app/concepts/set-map/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/group-by/
 13 files changed, 178 insertions(+), 116 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 순위·등록, set-map·promise-map-set-subclass 연결). 달라진 점:
  - 리뷰 High 7건으로 "일반 객체" 용어(오해 상자 1 제목·예제 2·모델 1A/2A·goals), 도입부 순서 문장, 객체·배열 키 문장, 예제 4의 "같은 값", promise-map-set-subclass로 미루는 범위를 고치고 error-handling 링크·related를 더함(구현 진행).
  - 외부 검토 Low 4건으로 Array.from 조건, "값 목록"과 CreateArrayFromList, 모델 3B~3D 대역 객체·4B 치환 방법, "열거 가능한 자기 프로퍼티"를 고치고 확인용 테스트 1개를 더함(구현 진행).
  - 제안서의 설계 이유 문장은 넣지 않음(사용자 결정, 계획 0절 "명세가 적지 않은 설계 의도는 다루지 않음" 유지).
  - reviewedAt 2026-12-17 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 7건(명세·용어 정확성, AGENTS 링크 규칙) 수정·재리뷰 통과, 외부 검토 Low 4건 반영. 남긴 Medium 3건(줄 번호 고정과 본문 "N행" 미연결, build-output 표 행 수 미검사, 금지 정규식 어순 변형·tables.ts 미포착)과 Low 6건은 사용자 승인으로 그대로 둠.

### 후속 작업
- [ ] `concept.test.ts`의 줄 번호 고정을 본문 "N행" 지칭과 연결하기(iterator-helpers와 같은 약점)
- [ ] `tests/build/build-output.test.ts` group-by describe가 표 행 수도 보게 하기
- [ ] 로드맵 13의 4번 Set 집합 메서드(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 모델 3B~3D를 실제 Map이 아니라 키 목록·그룹 목록을 따로 두는 대역 객체로 실행함 — Map에 `-0`을 키로 넣으면 `+0`으로 저장되어 "-0을 그대로 두는" 모델을 Map으로는 만들 수 없다. 처음 3B를 Map으로 짰을 때 NaN이 합쳐져 실제와 같은 출력이 나와 모델을 배제하지 못했던 것도 이유.
- [Claude 판단] 리뷰 High 1에서 "일반 객체"를 "Object.prototype을 물려받는 객체"라는 뜻으로 쓰지 않기로 함 — prototype-chain의 정의(ordinary object, [[Prototype]]은 객체 또는 null)로는 groupBy 결과 r도 일반 객체라 모순. "`{}`로 만든 객체"처럼 만든 방법으로 부르고 금지 정규식으로 고정.
- [무검토 승인] 로드맵의 "Map.groupBy는 키를 그대로(SameValueZero) 쓴다"를 "-0만 +0으로 바꾼 뒤 SameValue로 묶는다"로 바로잡음 — 묶는 결과는 SameValueZero와 같지만 남는 키가 +0이고 묶인 값은 -0 그대로라 예제 3의 4번째 줄 `false true`로 갈린다.
- [무검토 승인] 제목을 "결과 객체에는" → "Object.groupBy의 결과에는"으로 좁힘 — Map.groupBy 결과(Map)에서는 hasOwnProperty가 읽힌다.
- [무검토 승인] "직접 짠 묶기 코드가 'toString'에서 깨지는 예"를 쓰지 않음 — groupBy가 그 이름에서 깨지지 않는 원인은 프로토타입이 null이라서가 아니라 그룹을 다 모은 뒤 자기 프로퍼티로 만들기 때문이라, 원인을 잘못 보여 준다.
- [무검토 승인] 예제 5 입력을 `'banana'` 대신 `'a😀a'`로 함 — `'banana'`는 이터레이터로 돌든 인덱스로 돌든 같은 결과라 두 모델을 가르지 못한다(계획 검토 Critic 지적).

#### 배경지식
- GroupBy: RequireObjectCoercible → IsCallable → GetIterator로 이터레이터를 얻고, 값마다 `Call(callback, undefined, « value, 𝔽(k) »)` 후 키 변환(Object는 ToPropertyKey, Map은 -0→+0), AddValueToKeyedGroup(SameValue로 같은 키를 찾아 [[Elements]] List에 붙이고 없으면 목록 끝에 새 그룹).
- Object.groupBy는 `OrdinaryObjectCreate(null)` 뒤 그룹마다 CreateArrayFromList로 배열을 만들어 CreateDataPropertyOrThrow, Map.groupBy는 `! Construct(%Map%)` 뒤 [[MapData]]에 직접 넣는다(this를 읽지 않고 set도 부르지 않음 → 하위 클래스에서도 Map).
- OrdinaryOwnPropertyKeys는 배열 인덱스 모양 문자열 키를 앞에 오름차순으로, 나머지 문자열 키를 만든 순서로 둔다. 그래서 그룹 생성 순서는 같아도 Object.keys 결과가 다르다.
- 문자열 이터레이터는 코드 포인트 단위, 배열 이터레이터는 next마다 length를 다시 읽는다. `Array.from`은 Symbol.iterator가 없을 때만 length·인덱스로 읽는다.

#### 확인 질문
1. 예제 3에서 `Map.groupBy`의 그룹 수는 SameValueZero로 묶는다고 봐도 4개로 같은데, 왜 SameValueZero 모델(3C)은 배제되는가?
   <details><summary>답</summary>3C는 처음 나온 키 -0을 그대로 둬서 4번째 줄이 `true true`가 되지만, 실제는 CanonicalizeKeyedCollectionKey로 키가 +0이 되고 묶인 첫 값만 -0이라 `false true`다(content.mdx 결과와 이유 예제 3, 계획 0절).</details>
2. 예제 4에서 그룹이 생기는 순서는 두 함수가 같은데 `Object.keys(o)`와 Map 키 목록이 다른 이유는? 그룹 순서가 다르다고 쓰면 무엇이 틀리는가?
   <details><summary>답</summary>GroupBy는 둘 다 키가 처음 나온 순서로 그룹을 만들고, 차이는 Object 쪽 키를 나열할 때 OrdinaryOwnPropertyKeys가 배열 인덱스 모양 키를 앞에 두는 데서 생긴다. "그룹 순서가 다르다"는 원인을 GroupBy에 잘못 돌린다(리뷰 High 2).</details>
3. 모델 3B~3D를 실제 Map으로 실행하지 않은 이유는? Map으로 짰다면 3D는 어떤 결과가 나오는가?
   <details><summary>답</summary>Map은 -0 키를 +0으로 저장해 "-0을 바꾸지 않는" 모델을 만들 수 없다. Map으로 짜면 -0과 0이 한 키로 합쳐져 그룹이 4개가 되고 3D가 실제와 구별되지 않는다(content.mdx 모델 3B 앞 문단, concept.test 확인용 코드).</details>
4. `Object.groupBy` 결과에 `'toString'` 그룹이 있으면 `r.toString`이 읽히는가? 그것이 "프로토타입이 null이라 toString이 없다"와 모순되지 않는 이유는?
   <details><summary>답</summary>읽힌다. 그 이름은 결과의 자기 프로퍼티로 만들어지기 때문이고, 프로토타입이 null이라는 것은 물려받는 이름이 없다는 뜻일 뿐이다(content.mdx 첫 절 끝 문단, 계획 0절 "직접 짠 묶기 코드" 판단).</details>
5. `class TagMap extends Map {}`에서 `TagMap.groupBy(...)`가 TagMap이 아니라 Map을 돌려주는 명세상의 이유는?
   <details><summary>답</summary>Map.groupBy가 this를 쓰지 않고 `! Construct(%Map%)`로 항상 내장 Map을 만들고 [[MapData]]에 직접 넣기 때문(content.mdx 하위 클래스 절, 예제 6).</details>
