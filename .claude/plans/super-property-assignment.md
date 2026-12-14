# super 프로퍼티 대입(super-property-assignment) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-13
- 기준: `main` @ `7796745`

## 0. 요약
- 목적: 로드맵 12의 2번 "super 프로퍼티 대입: super.x = 2는 왜 부모가 아니라 this에 x를 만들까" 페이지 `super-property-assignment`를 추가한다(order 246, 45번째/115, ecmascript, objects). `super.x = v`는 `this.x = v`와 같은 `[[Set]]`이지만 찾기 시작하는 곳이 메서드가 정의된 객체([[HomeObject]])의 [[Prototype]]이고 값을 받는 쪽(명세 알고리즘의 receiver 매개변수)은 `this`라는 것을 명세와 실행으로 보인다.
- 범위: 새 개념 폴더(예제 4, 퀴즈 4, 결과 표 4행, 비교 표 5행, 흔한 오해 3, 오답 모델 9, 확인용 코드 2), 미룸 문장 연결 5곳(class-accessors 본문·meta, class-inheritance meta, object-literal-proto 본문·meta)과 related, 45번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: "부모의 x를 바꾼다"·"this.x = v와 같다" 오해를 예제가 실제로 배제하는지(예제 2는 후자를 배제하지 못함), "this에 x가 없을 때"처럼 자기 프로퍼티 조건을 빼먹는 문장, 쓰는 쪽 조건 누락, Node 24가 명세와 다른 시점에 부모 쪽 기준 객체를 읽는 차이, 장 순서(객체 리터럴 메서드의 super는 250), 순위 갱신 누락.
- 복잡도: 중간 · Consensus: 수행. 1차 검토에서 Critic HIGH 3·MEDIUM 4·LOW 5, Architect MEDIUM 1·LOW 3을 반영함(변경 이력)
- 미확정: 1건(책 25장이 super 프로퍼티 대입을 다루는지)

## 1. 요구사항
- 로드맵 12의 2번(`.claude/plans/concept-roadmap-extras-12.md` 개념 목록 2번 행, "계획 때 확인할 것" 2번)을 새 개념 페이지로 쓴다.
  - 부모 쪽(`A.prototype`)에 쓰기 가능한 데이터 프로퍼티가 있거나 프로퍼티가 없을 때 `super.x = v`가 `this`에 자기 프로퍼티를 만드는 것(Receiver가 `this`)
  - 그 뒤 `super.x`로 읽으면 부모 쪽 값
  - 부모 쪽의 쓰기 불가 프로퍼티면 TypeError(클래스 코드는 strict)
  - 객체 리터럴 메서드의 `super` 대입
- 로드맵 "계획 때 확인할 것"에 대한 결정
  - class-accessors 예제 3(부모에 setter가 있는 `super.v = x`)과 arrow-functions 예제 5(객체 리터럴 메서드의 `super` 읽기)는 링크하고 다시 설명하지 않는다. setter 경우는 비교 표 한 행으로만 둔다.
  - 부모 쪽 접근자에 setter가 없는 경우(getter만)는 예제 4에 넣는다.
  - `this`에 이미 자기 x가 있는 경우(쓰기 가능한 데이터면 값만 바뀜, 접근자이거나 쓰기 불가면 TypeError)는 본문 한 문단과 concept.test 탐침으로 다루고 예제로 만들지 않는다("조건 나열은 전부" 교훈).
  - 객체 리터럴 메서드의 `super`는 뒤 순서(arrow-functions 250의 "메서드 축약과 super")라서 본문 산문 안의 인라인 확인용 코드 두 개로만 보이고(class-extends-null `content.mdx:33`의 확인용 코드와 같은 방식, concept.test 1:1), simplifications에 개념 이름(화살표 함수와 메서드 축약)과 related로 밝힌다. 로드맵이 실행한 형태(부모 쪽 `base`에 `z = 1`, `true 5 1`)는 부모를 정하려면 `Object.setPrototypeOf`(309)나 리터럴의 `__proto__`(421)가 필요해 쓰지 않는다. 대신 객체 리터럴의 [[Prototype]]인 `Object.prototype`을 부모 쪽으로 써서, 없는 이름(`z`)과 쓰기 가능한 데이터 프로퍼티(`constructor`) 두 경우를 보인다.
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외: static 메서드의 `super` 대입, `super[식] = v`의 키 변환 시점, 파생 생성자에서 `super()` 전의 `super.x = v`, 부모 쪽에 Proxy가 있는 경우, [[HomeObject]]의 [[Prototype]]이 null인 경우(extends null 클래스의 메서드), 판 이력.

## 2. 사실과 추정
### 사실
- 명세(초안 = tc39.es/ecma262, ES2026 = tc39.es/ecma262/2026, 2026-12-11 받은 HTML을 2026-12-13 대조). 단계 의미는 같고 변수 이름이 다르다(초안 envRecord·refRecord·obj·propertyKey·receiver·existingDesc / ES2026 env·V·O·P·Receiver·existingDescriptor). 접근자 필드도 초안 `ownDesc.[[Setter]]` / ES2026 `ownDesc.[[Set]]`로 다르다.
  - SuperProperty Evaluation(`sec-super-keyword-runtime-semantics-evaluation`): `super.IdentifierName`은 GetThisEnvironment → `actualThis`를 GetThisBinding으로 얻고 → MakeSuperPropertyReference(actualThis, propertyKey, strict)를 돌려준다.
  - MakeSuperPropertyReference(`sec-makesuperpropertyreference`): baseValue를 GetSuperBase로 얻어 Reference Record `{ [[Base]]: baseValue, …, [[ThisValue]]: actualThis }`를 돌려준다. 두 판 공통 문자열: "[[ThisValue]]: actualThis".
  - GetSuperBase(`sec-getsuperbase`): 함수의 [[HomeObject]]가 undefined면 undefined, 아니면 "Return ! home.[[GetPrototypeOf]]()."(두 판 같은 문장).
  - PutValue(`sec-putvalue`): 프로퍼티 참조면 base를 ToObject하고 `base.[[Set]](이름, 값, GetThisValue(참조))`를 부르며, 결과가 false이고 참조가 strict면 TypeError. Super Reference의 GetThisValue는 [[ThisValue]]다. (변수 이름이 판마다 달라 풀어 쓴다.)
  - OrdinarySetWithOwnDescriptor(`sec-ordinarysetwithowndescriptor`): 자기 프로퍼티가 없으면 [[Prototype]]의 [[Set]]을 같은 Receiver로 부르고, 체인 끝까지 없으면 쓰기 가능한 데이터 프로퍼티처럼 처리한다. 데이터 프로퍼티면 "If ownDesc.[[Writable]] is false, return false."(두 판 같음) → Receiver가 객체가 아니면 false → Receiver의 자기 프로퍼티가 없으면 CreateDataProperty(Receiver, …), 자기 프로퍼티가 접근자면 false, 쓰기 불가면 false, 아니면 `{ [[Value]]: V }`로 [[DefineOwnProperty]](값만 바꿈). 접근자면 setter가 없을 때 "If setter is undefined, return false."(두 판 같음), 있으면 Receiver를 this로 setter 호출.
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, `'use strict';` 접두에도 4개 모두 같음): 부록 예제와 오답 모델 9개 출력(스크래치패드 `sp/ex/*.js`, `sp/models.mjs`로 실행).
- 탐침(Node vm, concept.test 근거. 본문에 쓰는 것은 각 줄 끝의 표시)
  - 체인 어디에도 없음: `class A {}`, `class B extends A { put() { super.y = 3; } }`의 `b.put()` 뒤 `Object.hasOwn(b, 'y')` true, `b.y` 3, `'y' in A.prototype` false(본문 축 2).
  - `this`에 이미 쓰기 가능한 자기 데이터 프로퍼티(열거 불가) x가 있으면 `super.x = 5` 뒤 `b.x` 5, `Object.keys(b).length` 0(열거 불가 유지), `A.prototype.x` 1(본문 축 2).
  - `this`의 자기 x가 쓰기 불가면 TypeError, 자기 x가 setter 있는 접근자면 TypeError이고 그 setter는 불리지 않음(본문 축 2).
  - 확장 불가(`Object.freeze`)한 `this`에 없는 이름을 `super`로 대입하면 TypeError(본문 축 2, 프로토타입 체인 링크).
  - 할아버지 쪽(`A`의 부모) setter: `class G2 extends G1`(G1은 G0을 상속, G0에 setter)의 `super.g = 7`은 G0의 setter를 `this`로 부름(`_g` 7, 자기 g 없음). "부모 쪽부터 체인을 따라 올라간다"의 근거(본문 축 1).
  - 빌린 메서드(`call`)로 `this`를 바꾸는 경우는 본문에 쓰지 않는다. `B.prototype.put.call(A.prototype)`이면 `A.prototype.x`가 2가 되고(`2 true`, Receiver가 부모 쪽 그 자체), `call(5)`이면 TypeError(Receiver가 객체가 아님)라 "this가 무엇이든 부모 쪽은 그대로"는 틀린 문장이다.
  - 서브클래스 setter가 있으면 `'v' in d`는 true, `Object.hasOwn(d, 'v')`는 false이고, `super.v = 3` 뒤 자기 v(3)가 생긴다. 그래서 조건은 "this에 x가 없을 때"가 아니라 "this에 자기 x가 없을 때"다(예제 3이 같은 상황).
  - 객체 리터럴(본문 확인용 코드 1:1): `const o = { put() { super.z = 5; return super.z; } }`의 `console.log(o.put(), o.z, Object.hasOwn(o, 'z'))`는 `undefined 5 true`. `const p = { put() { super.constructor = 5; return super.constructor === Object; } }`의 `console.log(p.put(), p.constructor, Object.hasOwn(p, 'constructor'), Object.prototype.constructor === Object)`는 `true 5 true true`(sloppy·strict 같음).
  - 객체 리터럴 sloppy: 쓰기 불가 데이터 프로퍼티를 가진 부모 쪽으로 `super.k = 2`를 하면 오류 없이 무시되고(`1 false`), `'use strict';` 접두에서는 TypeError(simplifications 2).
  - Node 24 시점 차이: `super.x = (Object.setPrototypeOf(B.prototype, Other.prototype), 2)`(Other.prototype.x는 쓰기 불가)에서 명세대로라면 기준 객체는 오른쪽 값을 평가하기 전에 정해진 `A.prototype`이라 성공해야 하지만 Node 24는 TypeError(바뀐 기준 객체를 씀). 복합 대입도 같다: A·Other에 get/set x가 있을 때 `super.x += (Object.setPrototypeOf(B.prototype, Other.prototype), '!')`는 `O set A!`(읽기는 바꾸기 전 `A.prototype`, 쓰기는 `Other.prototype`. 명세는 둘 다 `A.prototype`). simplifications 3, 본문은 기준 객체를 정하는 시점을 단정하지 않는다.
  - 클래스 필드 `x = 0`이 있는 인스턴스에서 `super.x = 2`는 자기 x의 값만 바꾼다(`2 1 true`, Critic 탐침).
- 기존 서술(연결 대상과 겹침)
  - `app/concepts/class-accessors/content.mdx:23`(절 "super로 부모의 접근자 부르기" 끝): "이 페이지는 `super.v = x`에서 부모 쪽에서 setter가 있는 접근자를 찾는 경우만 다룹니다." 다음은 h3 "필드는 대입이 아니라 정의다". 이 절이 `super.v`의 기준(MakeSuperPropertyReference·GetSuperBase)과 setter 경우(예제 3 `super-accessor.js`, `c._v` 5, 자기 v 없음)를 이미 설명한다.
  - `class-accessors/meta.ts:106` simplifications: "…부모 쪽에서 그런 접근자를 찾지 못할 때는 결과가 경우마다 달라서 다루지 않습니다." related 33~43행(9개). concept.test는 related를 고정하지 않는다.
  - `class-inheritance/meta.ts:114` simplifications: "객체 리터럴 메서드의 `super`(`__proto__`와 함께 쓰는 경우), 부모 쪽에서 setter가 있는 접근자를 찾지 못할 때의 `super.x = 1` 같은 프로퍼티 대입, 화살표 함수 안의 `super`와 `this`는 다루지 않습니다. … 접근자 오버라이드와 부모의 setter를 부르는 `super.x = 1`은 클래스의 getter와 setter 개념에서 다룹니다." 본문에는 `super` 대입 미룸 문장이 없다. class-inheritance 본문 절 "오버라이드와 super.method()"·"super는 정의된 곳이 정한다"(예제 5·6)가 [[HomeObject]]로 찾기 시작하는 곳을 설명한다. concept.test는 related를 고정하지 않는다.
  - `app/concepts/object-literal-proto/content.mdx:187`: "객체 리터럴 메서드의 `super`, `__defineGetter__` 같은 다른 레거시 메서드, … 다루지 않습니다." 같은 미룸이 `object-literal-proto/meta.ts:98` simplifications에도 있다("객체 리터럴 메서드의 super, __defineGetter__ 같은 다른 레거시 메서드, … 보안 주제도 다루지 않습니다."). object-literal-proto는 order 421(새 페이지보다 뒤). `object-literal-proto/concept.test.ts:785`가 related를 `toEqual`로 고정하고, simplifications는 개수(7)만 단언한다(777행).
  - `prototype-chain/content.mdx:43-60`(절 "대입은 자기 프로퍼티를 만든다: 섀도잉", "상속된 읽기 전용 프로퍼티와 setter")이 보통 대입의 `[[Set]]` 경우(없음·쓰기 가능 데이터 → 자기 프로퍼티, 쓰기 불가 → 실패, setter → 호출, getter만 → 실패, 확장 불가)를 다룬다. 새 페이지는 이 규칙을 링크하고 "찾기 시작하는 곳과 값을 받는 쪽"만 새로 설명한다.
  - `arrow-functions/content.mdx:31-35`(절 "메서드 축약과 super")과 예제 5 `method-super.js`가 객체 리터럴 메서드의 [[HomeObject]]와 `super` 읽기를 다룬다(order 250).
  - 다른 페이지에 `super` 대입 미룸 문장은 없다(`grep -rn "super" app/concepts/*/meta.ts app/concepts/*/content.mdx | grep "다루지\|별도\|범위 밖"`).
- 순서와 순위: order 246 앞 개념 44개(class-accessors 245가 44번째), 다음 static-private-inheritance 247. 새 순위 45 / 115.
  - navigation.spec: class-accessors 블록(44)의 다음 href와 static-private-inheritance 블록(45→46)의 이전 href는 문자열 리터럴(408~433행 부근). helpers.ts 64·87행에 CLASS_ACCESSORS_PATH·STATIC_PRIVATE_INHERITANCE_PATH.
  - '객체' 순위 배열(148~173행)에서 45 이상(`45`부터 `110`까지 13개) +1, 개수 25 그대로(제목·summary·tags에 '객체' 없음).
  - 114 고정 위치: navigation.spec 124·132·196행과 pager 행, responsive.spec 2454행, app/lib/concepts.test.ts 104·111·112행, ConceptPager.test.tsx 18·28행. build-output.test는 describe만 추가(7796745와 같음).
- 장 순서: 예제는 클래스·`extends`·메서드·`super`(230·240), getter/setter(245), 클래스 `prototype`에 데이터 프로퍼티 대입(prototype-chain 170), `Object.defineProperty`(property-attributes 150), `Object.hasOwn`(class-accessors 예제에서 사용), `let`, `+=`, try…catch와 `e.name`(470, simplifications에 밝힘)만 쓴다. `Object.getPrototypeOf`·`Object.setPrototypeOf`·`Reflect`는 오답 모델(concept.test) 안에만 둔다. 객체 리터럴 메서드의 `super`(250)는 확인용 코드 하나에만 쓴다.
- 선례: 7796745와 같은 종류의 변경.
### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(class-extends-null과 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·비교 표, rows.map), examples/*.js 4개, concept.test.ts. 시뮬레이터 없음.
- 설명의 축(동작 원리 h3, 제목에 `{`·`}` 없음)
  1. **`super.x`는 찾기 시작하는 곳만 바꾼다:** `super.x`는 [[Base]]가 메서드의 [[HomeObject]]의 [[Prototype]](`B.prototype`의 메서드라면 `A.prototype`)이고 [[ThisValue]]가 지금의 `this`인 참조다(MakeSuperPropertyReference, GetSuperBase. 읽기는 class-inheritance·class-accessors 링크). 대입은 이 [[Base]]에서 `[[Set]]`을 시작하되 값을 받는 쪽(명세 알고리즘의 receiver 매개변수)으로 `this`를 넘긴다(PutValue). `this.x = v`는 `this`에서 시작하고 값을 받는 쪽도 `this`다. 다른 것은 시작하는 곳 하나다. 시작한 곳부터 체인을 따라 올라가 처음 만난 x를 보는 것은 [프로토타입 체인](/concepts/prototype-chain)의 대입과 같다. 다만 `this.x = v`는 `this`에 자기 x가 있으면 그것을 처음 만나지만, `super.x = v`는 부모 쪽에서 x를 만난 뒤 `this`의 자기 x를 따로 확인한다. 그래서 결과는 부모 쪽에서 처음 만난 x와 `this`의 자기 x 두 가지가 정한다(축 2). 이 둘째 확인은 프로토타입 체인 페이지가 다루지 않은 경우다.
  2. **부모 쪽의 쓰기 가능한 데이터 프로퍼티는 그대로 두고 this에 쓴다:** 처음 만난 x가 쓰기 가능한 데이터 프로퍼티이거나 체인 끝까지 없으면, 값은 그 프로퍼티가 아니라 값을 받는 쪽인 `this`에 쓰인다. `this`에 자기 x가 없으면 새로 만들고(CreateDataProperty), 쓰기 가능한 자기 데이터 프로퍼티가 있으면 그 값만 바꾼다(다른 속성 유지). `this`의 자기 x가 접근자이거나 쓰기 불가면 대입이 실패한다(그 접근자의 setter는 불리지 않는다). `this`가 확장 불가면 새 프로퍼티를 만들지 못해 실패한다. 예제 1: `A.prototype.x`는 1 그대로, `b`에 자기 x가 생기고, 메서드 안의 `super.x`는 여전히 `A.prototype`의 1을 읽는다.
  3. **읽기와 쓰기가 다른 곳에 닿는다:** `super.count += 1`은 `super.count`를 읽고(`Counter.prototype`의 값) 그 결과를 `super.count`에 대입한다(`this`의 자기 프로퍼티). 두 번째 호출도 부모 쪽의 0을 읽으므로 결과는 다시 1이다. 예제 2. 이 예제가 배제하는 것은 읽기 쪽 오해(`super.count`도 `this`의 count를 읽는다, 모델 2A)와 부모 쪽을 바꾼다는 오해(2B)다. "대입만 `this.x = v`와 같다"는 모델(`this.count = super.count + 1`)은 같은 `1 1 0`을 내므로 예제 2로는 배제하지 못하며, 본문은 예제 2를 그 근거로 쓰지 않는다.
  4. **this.x = v와는 찾기 시작하는 곳이 다르다:** `B.prototype`에 setter가 있으면 `this.v = 2`는 `this`에서 시작해 그 setter를 먼저 만나 부른다. `super.v = 3`은 `A.prototype`에서 시작하므로 `B.prototype`의 setter를 만나지 않고, `A.prototype`의 쓰기 가능한 데이터 프로퍼티를 만나 `this`에 자기 v를 만든다. 그 자기 v가 이후 `B.prototype`의 접근자를 가린다. 예제 3.
  5. **부모 쪽이 막으면 TypeError다:** 처음 만난 x가 쓰기 불가 데이터 프로퍼티이거나 getter만 있는 접근자이면 `[[Set]]`이 false를 돌려주고, 클래스 코드는 항상 strict mode라 TypeError다(PutValue). `this`에 정의하지도 않는다. setter가 있으면 그 setter를 `this`로 부른다(class-accessors 예제 3 링크). 예제 4와 비교 표.
  6. **객체 리터럴 메서드에서도 같다:** 먼저 뒤 개념 링크([화살표 함수와 메서드 축약](/concepts/arrow-functions)의 "메서드 축약과 super")와 "뒤 순서 개념"임을 밝히는 문장을 두고, 그다음에 확인용 코드를 둔다. 메서드 축약으로 정의한 메서드의 [[HomeObject]]는 그 객체 리터럴이 만든 객체이고, 그 [[Prototype]]은 `Object.prototype`이다. 확인용 코드 1: `Object.prototype`에 z가 없으므로 `super.z = 5`가 `o`에 자기 z를 만들고, `super.z`로 읽으면 `Object.prototype`에서 찾아 `undefined`다(`undefined 5 true`). 확인용 코드 2: `Object.prototype`의 쓰기 가능한 데이터 프로퍼티 `constructor`에 `super.constructor = 5`를 하면 `p`에 자기 `constructor`(5)가 생기고 `Object.prototype.constructor`는 그대로다(`true 5 true true`). 두 코드는 산문 안의 인라인 코드로 쓴다(class-extends-null `content.mdx:33` 방식).
- 예제·축 설명에서 이름은 각 예제의 것을 쓴다(예제 2는 `Counter`·`Clicks`, 나머지는 `A`·`B`).
- 비교 표(tables.ts compareRows, 5행): 부모 쪽에서 처음 만난 x / `super.x = v`의 결과 / 근거
  - 없음 / `this`에 자기 x(`this`에 자기 x가 없을 때) / 확인용 코드 1
  - 쓰기 가능한 데이터 프로퍼티 / `this`에 자기 x(`this`에 자기 x가 없을 때), 부모 쪽 값은 그대로 / 예제 1
  - setter가 있는 접근자 / setter를 `this`로 호출, 자기 x는 생기지 않음 / 클래스의 getter와 setter 예제 3
  - 쓰기 불가 데이터 프로퍼티 / TypeError / 예제 4
  - getter만 있는 접근자 / TypeError / 예제 4
  (표 칸은 평문, 백틱 없음. 표 아래 한 문장: `this`에 이미 자기 x가 있는 경우는 축 2를 보라)
- 표현 원칙
  - "부모의 x를 바꾼다", "super.x = v는 this.x = v와 같다"를 사실로 쓰지 않는다. "찾기 시작하는 곳은 부모 쪽, 값을 받는 쪽은 this"로 쓴다.
  - "프로토타입" 두 뜻: `A.prototype`처럼 구체 이름을 쓰거나 "메서드가 정의된 객체([[HomeObject]])의 [[Prototype]]"으로 쓴다. "부모 프로토타입", "부모의 프로토타입", "클래스의 프로토타입"은 쓰지 않는다.
  - "this에 자기 프로퍼티가 생긴다"는 항상 조건과 함께 쓴다(처음 만난 x가 쓰기 가능한 데이터이거나 없음, 그리고 this에 **자기** x가 없음). "this에 x가 없을 때"는 쓰지 않는다(체인으로 읽히는 x가 있어도 자기 x는 생긴다). h3 제목에도 같은 조건 원칙을 적용한다.
  - "부모의 x", "부모 값"처럼 static `A.x`로 읽힐 수 있는 말 대신 "부모 쪽(`A.prototype`)의 x", "부모 쪽 값"으로 쓴다.
  - 빌린 메서드(`call`)로 `this`를 바꾸는 경우는 쓰지 않는다("this가 무엇이든"류 문장 금지).
  - 부모 쪽 기준 객체를 "언제" 정하는지(오른쪽 값 평가 전/후) 본문에서 단정하지 않는다(Node 24 차이).
  - 인용은 두 판에서 문자 그대로 같은 문장만: "Return ! home.[[GetPrototypeOf]]().", "If ownDesc.[[Writable]] is false, return false.", "If setter is undefined, return false." 그 밖은 풀어 쓴다.
  - 산문의 `{`·`}`는 인라인 코드나 인용 블록 안에만 둔다.
  - 판 이력은 쓰지 않는다. 줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 예제 절 첫머리에 정의한다.
  - concept.test는 reviewedAt 값을 단언하지 않는다.
- 버린 대안
  - 예제 4를 쓰기 불가 데이터 하나로 줄이기: getter만 있는 접근자가 로드맵의 "setter가 없는 경우" 결정 사항이고, 4C 모델(쓰기 불가는 부모 것만 막는다)을 배제하려면 두 줄이 대비되어야 한다.
  - `this`에 이미 x가 있는 경우를 예제로: 예제가 5개가 되고 핵심(찾기 시작하는 곳)과 거리가 멀다. 본문 한 문단 + 탐침.
  - static 메서드의 `super` 대입 예제: static-private-inheritance(247)와 겹치고 핵심 규칙이 같다.
  - 시뮬레이터: 로드맵 "표 + 퀴즈".

## 4. 변경 파일
- 추가: `app/concepts/super-property-assignment/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 4개, concept.test.ts)
- 수정(연결)
  - `class-accessors/content.mdx:23` 끝 문장: "이 페이지는 `super.v = x`에서 부모 쪽에서 setter가 있는 접근자를 찾는 경우만 다룹니다." → "이 페이지는 `super.v = x`에서 부모 쪽에서 setter가 있는 접근자를 찾는 경우만 다루고, 그런 접근자를 찾지 못할 때는 [super 프로퍼티 대입](/concepts/super-property-assignment)에서 다룹니다."
  - `class-accessors/meta.ts:106`: "…부모 쪽에서 그런 접근자를 찾지 못할 때는 결과가 경우마다 달라서 다루지 않습니다." → "…부모 쪽에서 그런 접근자를 찾지 못할 때는 super 프로퍼티 대입 개념에서 다룹니다." related 끝에 'super-property-assignment'.
  - `class-inheritance/meta.ts:114`: 첫 문장에서 "부모 쪽에서 setter가 있는 접근자를 찾지 못할 때의 `super.x = 1` 같은 프로퍼티 대입, "을 빼고, 마지막 문장을 "접근자 오버라이드와 부모의 setter를 부르는 `super.x = 1`은 클래스의 getter와 setter 개념에서, 부모 쪽에서 setter가 있는 접근자를 찾지 못할 때의 `super.x = 1` 같은 프로퍼티 대입은 super 프로퍼티 대입 개념에서 다룹니다."로 바꾼다. related 끝에 'super-property-assignment'.
  - `object-literal-proto/content.mdx:187`: 첫 문장("객체 리터럴 메서드의 `super`, … 새 판 기능은 다루지 않습니다.")은 그대로 두고, 그 바로 뒤(다음 문장 "`Object.setPrototypeOf`와 …" 앞)에 새 문장 "다만 객체 리터럴 메서드의 `super`로 하는 대입은 [super 프로퍼티 대입](/concepts/super-property-assignment)에서 다룹니다."를 넣는다(읽기는 계속 다루지 않음).
  - `object-literal-proto/meta.ts:98`: "… 프로토타입 오염 같은 보안 주제도 다루지 않습니다." 바로 뒤에 "다만 객체 리터럴 메서드의 super로 하는 대입은 super 프로퍼티 대입 개념에서 다룹니다."를 넣는다. related 끝에 'super-property-assignment', `object-literal-proto/concept.test.ts:785` 고정값 갱신.
- 수정(순위·등록): navigation.spec.ts(N≥45 +1, 114→115, 새 블록 45(이전 '/concepts/class-accessors', 다음 '/concepts/static-private-inheritance'), class-accessors 블록 다음 href·static-private-inheritance 블록 이전 href, '객체' 배열 45 이상 +1), helpers.ts(SUPER_PROPERTY_ASSIGNMENT_PATH), responsive.spec.ts(114→115, 가로 스크롤 케이스), a11y.spec.ts(케이스 'super 프로퍼티 대입'), app/lib/concepts.test.ts(115), ConceptPager.test.tsx(115), content-guide.md(e2e 목록 끝 `super-property-assignment`), build-output.test.ts(describe: "예제 결과 표"·"비교 표" region, details 4개)
- finalize 때: 로드맵 12 문서 2번 행 대기→완료, 진행 기록, reviewedAt 그날 날짜.
- 변경하지 않음: 공통 코드, 연결 문장 밖의 다른 개념, 연결 대상 페이지의 예제.

## 5. 위험 요소
- "부모의 x를 바꾼다" → 예제 1(모델 1A)·예제 2(2B)·예제 3(3B), 흔한 오해 1
- "super.x = v는 this.x = v와 같다" → 예제 3(3A)만 배제한다. 예제 1·2·4는 같은 출력이 나와 배제하지 못한다(예제 2는 `this.count = super.count + 1`도 `1 1 0`, 예제 4는 `this.g/this.r`도 같은 출력). 흔한 오해 2의 근거는 예제 3뿐
- "대입 뒤 super.x는 this의 값"·"super.count도 this의 count를 읽는다" → 예제 1(1B), 예제 2(2A)
- "this에 x가 없을 때"류 조건 누락 → 표현 원칙, 금지 패턴 `/this에 x가 없/`
- "부모 쪽 속성과 상관없이 this에 정의" / "쓰기 불가는 부모 것만 막는다" → 예제 4(4A·4C), 흔한 오해 3
- 쓰는 쪽 조건 누락(this에 이미 x) → 축 2 문단, 탐침, 표현 원칙
- Node 24 시점 차이 → 표현 원칙, simplifications 3, 탐침
- 장 순서 → 2절, 금지 패턴(예제): `/getPrototypeOf|setPrototypeOf|Reflect\.|\.push\(|\.join\(|JSON\./`
- 객체 리터럴 sloppy 실패 무시 → simplifications 2, 탐침, 확인용 코드는 실패하지 않는 경우만
- "프로토타입" 두 뜻 → 금지 패턴
- 산문의 `{`·`}` → 표현 원칙, build로 확인
- 순위 갱신 누락 → 작업 4 스크립트 대조
- 끼운 문장 뒤 지시어(class-accessors 23행 뒤는 h3, object-literal-proto 187행 다음 문장 "`Object.setPrototypeOf`와 …"에는 지시어 없음, meta 98 다음 문장도 확인) → 작업 5 완료 조건
- 객체 리터럴 확인용 코드가 뒤 순서 문법 → 링크와 "뒤 순서" 문장을 코드 앞에, simplifications 2, related

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "super-property-assignment|super 프로퍼티 대입|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/super-property-assignment`: 학습 순서 45 / 115, 이전 class-accessors, 다음 static-private-inheritance
  2. 결과 표 4행·비교 표 5행, 칸에 백틱이 보이지 않음
  3. 예제 2 퀴즈 오답·정답 피드백
  4. 375px 가로 스크롤 없음, 콘솔 오류 0
  5. class-accessors의 다음·static-private-inheritance의 이전이 새 페이지, class-accessors 23행과 object-literal-proto 187행의 새 링크, 축 6의 arrow-functions 링크

## 7. 미확정 사항
- [미확정] 책 25장이 `super` 프로퍼티 대입을 다루는지 확인하지 못했다(작업 환경에 책 없음). 페이지가 책 범위를 언급하지 않으므로 구현 방향에는 영향이 없다.

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 4개(부록 원문 그대로, 원본: /private/tmp/claude-502/s/772224708651/scratchpad/sp/ex/data-parent.js·counter.js·skip-own-setter.js·parent-blocks.js), meta.ts, route.tsx, tables.ts
- meta
  - slug `super-property-assignment`, category `objects`, order 246, reviewedAt null
  - title: "super 프로퍼티 대입: super.x = 2는 왜 부모가 아니라 this에 x를 만들까"
  - summary(159자, '객체' 없음): "super.x = v는 메서드의 [[HomeObject]]가 가진 [[Prototype]]부터 x를 찾지만 값은 this가 받습니다. 처음 만난 x가 쓰기 가능한 데이터 프로퍼티면 그 값은 그대로이고 this에 자기 x가 없을 때 생기며, 다시 읽은 super.x는 부모 쪽 값입니다."
  - tags: 'super', 'super 대입', '[[HomeObject]]', '[[Set]]', 'receiver', '섀도잉', 'setter', '데이터 프로퍼티', 'TypeError'
  - goals(백틱 없음)
    1. "super.x = v가 메서드의 [[HomeObject]](B.prototype에 정의된 메서드라면 B.prototype)가 가진 [[Prototype]]에서 x를 찾기 시작하고, 값을 받는 쪽으로 this를 넘기는 대입이라는 것을 설명할 수 있다."
    2. "부모 쪽에서 처음 만난 x가 쓰기 가능한 데이터 프로퍼티이거나 체인에 x가 없으면 값이 this에 쓰여, this에 자기 x가 없으면 새로 생기고 쓰기 가능한 자기 x가 있으면 값만 바뀐다는 것을 예측할 수 있다."
    3. "super.count += 1이 부모 쪽 값을 읽고 this에 쓰기 때문에 여러 번 불러도 값이 늘지 않는 이유를 설명할 수 있다."
    4. "super.v = x가 this.v = x와 달리 서브클래스 prototype의 setter를 건너뛰는 것을 찾기 시작하는 곳의 차이로 설명할 수 있다."
    5. "부모 쪽에서 처음 만난 x가 쓰기 불가 데이터 프로퍼티이거나 getter만 있는 접근자이면 클래스 안의 super 대입이 TypeError라는 것을 예측할 수 있다."
  - prerequisites: class-inheritance('클래스 상속과 super'), class-accessors('클래스의 getter와 setter'), prototype-chain('프로토타입 체인'), property-attributes('프로퍼티 어트리뷰트와 접근자')
  - related: class-inheritance, class-accessors, prototype-chain, property-attributes, strict-mode, arrow-functions, error-handling
  - examples: data-parent.js ['2 1', 'true 1'], counter.js ['1 1 0'], skip-own-setter.js ['1 false', '1 true 3 1'], parent-blocks.js ['TypeError', 'TypeError', 'false false getter 1']
  - simplifications(평문, 백틱 없음) — related 대응 표는 작업 3 완료 조건
    1. 실행: Node 24 vm 스크립트이고 'use strict'를 붙여도 출력이 같다. 클래스 본문은 항상 strict mode라 예제의 대입 실패는 TypeError로 드러난다. console은 호스트 API, 예제의 try…catch와 e.name은 try/catch/finally 개념에서 다룬다. → strict-mode, error-handling
    2. 객체 리터럴: 메서드 축약과 [[HomeObject]]는 화살표 함수와 메서드 축약 개념에서 다룬다. 객체 리터럴 메서드는 클래스와 달리 strict mode가 아닐 수 있어, sloppy mode에서는 실패한 super 대입이 오류 없이 무시된다. → arrow-functions, strict-mode
    3. Node 24: 명세는 super.x = v에서 부모 쪽 기준 객체를 오른쪽 값을 평가하기 전에 정하지만, Node 24에서는 오른쪽 값을 평가하는 도중에 [[HomeObject]]의 [[Prototype]]을 바꾸면 대입에 바뀐 쪽을 쓴다(+= 같은 복합 대입도 쓰기는 바뀐 쪽). 이 페이지의 예제는 그렇게 바꾸지 않아 영향이 없다.
    4. 다루지 않음: static 메서드의 super 대입, super[식] = v에서 키를 변환하는 시점, 파생 생성자에서 super()를 부르기 전의 super 대입, 부모 쪽에 Proxy가 있는 경우, 메서드가 정의된 객체의 [[Prototype]]이 null인 경우.
    5. 명세: 링크는 초안, 인용은 두 판에서 같은 문장만. 판마다 변수 이름이 다른 단계는 풀어 썼다.
  - references: SuperProperty Evaluation(`sec-super-keyword-runtime-semantics-evaluation`), MakeSuperPropertyReference(`sec-makesuperpropertyreference`), GetSuperBase(`sec-getsuperbase`), PutValue(`sec-putvalue`), OrdinarySetWithOwnDescriptor(`sec-ordinarysetwithowndescriptor`), MDN en-US super(앵커는 구현 때 존재 확인)
- tables.ts: resultRows 4행(예제 제목 + 출력), compareRows 5행(3절)
- 완료 조건: `npx vitest run tests/examples.test.ts -t super-property-assignment` 통과, 예제가 부록과 바이트 일치, summary 160자 이하·'객체' 없음.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~6. 비교 표는 축 5 끝.
- 첫 문장: "`super.x = 2`를 실행하면 부모 클래스 쪽의 `x`가 2가 될까요?"로 시작해 답(아니오, `this`에 생김)을 동작 원리에서 보인다.
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행").
- 퀴즈 4개(정답 위치 2·1·0·3): 부록
- 흔한 오해 3개
  1. "super.x = v는 부모 클래스 쪽의 x를 바꾼다": 예제 1(`A.prototype.x` 1), 예제 2(`Counter.prototype.count` 0), 예제 3(`A.prototype.v` 1), 모델 1A·2B·3B
  2. "super.x = v는 this.x = v와 같다": 예제 3(서브클래스 prototype의 setter를 건너뜀)만, 모델 3A
  3. "super로 대입하면 부모 쪽 프로퍼티의 속성과 상관없이 this에 쓴다": 예제 4, 모델 4A·4C
- 확인용 코드(축 6, 산문 안 인라인 코드, concept.test와 1:1): 2절 탐침의 객체 리터럴 두 줄. 화살표 함수와 메서드 축약 링크와 "뒤 순서" 문장이 코드보다 앞.
- 완료 조건: 본문 모든 결과 주장이 예제·모델·확인용 코드·탐침·명세 문장으로 뒷받침, 예제 2를 "this.x = v와 같다" 배제 근거로 쓰지 않음, `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, `npm run build`로 MDX 컴파일.

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 탐침.
- 오답 모델 9개(부록) 치환 실행. 치환은 모두 같은 줄 안에서 해 행 번호가 원본과 같게 한다. 치환 횟수 단언, 부록 값과 대조, 퀴즈 오답 칸과 대조.
- 탐침: 2절 탐침 목록 전부(본문 문장과 1:1인 것은 문장 단언도).
- 퀴즈 choices·answer, 결과 표·비교 표 칸 대조, 확인용 코드 1:1.
- 인용문이 두 판 공통 문장인지(문자열 고정).
- 금지 패턴: 본문 `/테스트/`, `/\beval\b/`, `/\d+번 줄/`, 용어 `/부모 프로토타입|부모의 프로토타입|클래스의 프로토타입|this에 x가 없|부모의 x|부모 값/`(본문·goals·summary·Callout 제목 포함), 예제 `/getPrototypeOf|setPrototypeOf|Reflect\.|\.push\(|\.join\(|JSON\./`.
- "대입만 this.x = v와 같다" 모델(`this.count = super.count + 1`)이 예제 2에서 정답과 같은 출력이라는 것을 단언해, 예제 2가 그 모델을 배제하지 못함을 고정한다.
- 메타(summary 160자 이하, '객체' 없음, reviewedAt 값은 단언하지 않음), 연결 단언(class-accessors 23행·meta 106, class-inheritance meta 114, object-literal-proto 187행·meta 98, related).
- simplifications ↔ related 대응: 단순화가 이름으로 가리키는 개념(try/catch/finally=error-handling, 화살표 함수와 메서드 축약=arrow-functions, strict mode=strict-mode)이 모두 related에 있음을 단언.
- 완료 조건: `npx vitest run app/concepts/super-property-assignment` 통과.

### 4. 순위·등록
- 7796745와 같은 종류. 완료 조건: `/ 114`·`114번째`·`toHaveCount(114)`·`toBe(114)` 0건, navigation N≤44 그대로·N≥45 +1(스크립트 대조), 새 블록 45, class-accessors 다음·static-private-inheritance 이전 href, '객체' 배열 45 이상 +1·개수 25, ConceptPager `115 / 115`, concepts.test 115.

### 5. 연결
- 4절 문장 5곳(class-accessors content 23·meta 106, class-inheritance meta 114, object-literal-proto content 187·meta 98)과 related. 완료 조건: `npx vitest run app/concepts/class-accessors app/concepts/class-inheritance app/concepts/object-literal-proto` 통과, diff가 4절 문장·related·object-literal-proto 고정값뿐, 수정 문장 다음 문장의 지시어 유지.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목.

## 9. 추가 개선 후보
- static 메서드의 `super` 대입, 파생 생성자에서 `super()` 전의 `super.x = v`(ReferenceError).

## 변경 이력
- 2026-12-13 (계획 검토): Architect(PASS)·Critic(REVISE) 독립 검토 반영 — 영향 단계 1·2·3·5. 반례는 모두 Node 24로 재현 확인
  - Critic HIGH: summary·비교 표의 "this에 x가 없을 때"를 "this에 자기 x가 없을 때"로(서브클래스 setter가 있으면 `'v' in d`가 true여도 자기 v가 생김), summary의 "메서드가 정의된 곳"·"부모의 x"를 [[HomeObject]]·"부모 쪽"으로 바꾸고 '객체' 없이 159자로 다시 썼다.
  - Critic HIGH: 축 2 제목에 "쓰기 가능한"을 넣었다.
  - Critic HIGH: 예제 2는 "대입만 this.x = v와 같다"(`this.count = super.count + 1` → `1 1 0`)를 배제하지 못하므로 흔한 오해 2의 근거에서 빼고 예제 3만 남겼다. 모델 2A 이름을 읽기·쓰기 모델로 바꾸고, 배제 못 함을 concept.test에 고정한다.
  - Critic MEDIUM: 축 1에 "부모 쪽에서 만난 x와 this의 자기 x 두 가지가 결과를 정한다"를 넣었다. goal 2를 생성·값 변경 조건으로 고쳤다. 객체 리터럴은 `constructor`(쓰기 가능한 데이터) 확인용 코드를 더해 로드맵의 데이터 프로퍼티 경우를 장 순서 안에서 보이고(로드맵의 `true 5 1` 형태를 쓰지 않는 이유 기록), 확인용 코드는 산문 인라인 코드로 했다. 빌린 메서드 문장은 반례(`call(A.prototype)`, `call(5)`)로 쓰지 않기로 확정했다.
  - Architect MEDIUM: object-literal-proto `meta.ts:98`의 같은 미룸 문장도 연결 대상에 넣었다.
  - LOW: 두 비교 표 행의 조건 통일, receiver 표기, Node 24 복합 대입 차이(simplifications 3), object-literal-proto 문장을 통째로 확정, 예제별 이름 사용, 객체 리터럴 링크를 확인용 코드 앞에 둠.
- 2026-12-14 (리뷰 High): 축 4의 "서브클래스에 setter가 있어 'v' in b가 true인 때도"는 원인 오귀속(`A.prototype.v`만으로도 true) → 예제 3의 `b`가 체인에서 v가 읽히지만 자기 v가 없다는 문장으로. 비교 표 실패 두 행 "TypeError"는 strict 조건 누락(sloppy 객체 리터럴은 무시) → "대입 실패(strict mode 코드에서는 TypeError)"와 표 앞 안내 문장 — 영향 단계 2·3
- 2026-12-14 (외부 검토, 사용자 전달): 전부 Node 24로 재현 후 반영 — 영향 단계 1·2·3
  - 중간: 표 아래 안내문이 3~5행까지 축 2로 넘겼음(3~5행은 자기 x와 무관: 자기 쓰기 가능 r + 부모 쓰기 불가 → TypeError·r 그대로, 필드 x + 부모 setter → setter만) → 3~5행 문장과 1~2행 한정. 축 1 "두 가지가 정합니다"를 쓰기 가능 데이터·없음 조건과 확장 가능 여부로 한정
  - 낮음: "지금 실행 중인 메서드"→"super가 들어 있는 메서드"(화살표 함수 안 super 실행 확인, 단순화 4에 화살표 함수와 메서드 축약 개념 언급), 4A·4B 줄 수 차이와 4B의 남은 한 줄 설명, ○× 비교 방식 문장, 복합 대입은 참조 한 번(축 3)
  - 사소: 확장 불가 예를 Object.freeze→Object.preventExtensions, "자기 x가 없을 때"로 범위 한정(자기 쓰기 가능 x가 있으면 값 바뀜 확인)
  - 리뷰 1차 Medium(빌린 메서드 범위 선언)도 함께 단순화 4에 넣음(메인 판단, 사용자 보고)

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### data-parent.js → `2 1` / `true 1`
```js
class A {}
A.prototype.x = 1;
class B extends A {
  put() {
    super.x = 2;
    console.log(this.x, super.x);
  }
}
const b = new B();
b.put();
console.log(Object.hasOwn(b, 'x'), A.prototype.x);
```
### counter.js → `1 1 0`
```js
class Counter {}
Counter.prototype.count = 0;
class Clicks extends Counter {
  click() {
    super.count += 1;
    return this.count;
  }
}
const c = new Clicks();
console.log(c.click(), c.click(), Counter.prototype.count);
```
### skip-own-setter.js → `1 false` / `1 true 3 1`
```js
class A {}
A.prototype.v = 1;
let calls = 0;
class B extends A {
  set v(x) {
    calls += 1;
  }
  viaThis() {
    this.v = 2;
  }
  viaSuper() {
    super.v = 3;
  }
}
const b = new B();
b.viaThis();
console.log(calls, Object.hasOwn(b, 'v'));
b.viaSuper();
console.log(calls, Object.hasOwn(b, 'v'), b.v, A.prototype.v);
```
### parent-blocks.js → `TypeError` / `TypeError` / `false false getter 1`
```js
class A {
  get g() {
    return 'getter';
  }
}
Object.defineProperty(A.prototype, 'r', { value: 1, writable: false });
class B extends A {
  setG() {
    super.g = 1;
  }
  setR() {
    super.r = 2;
  }
}
const b = new B();
try {
  b.setG();
} catch (e) {
  console.log(e.name);
}
try {
  b.setR();
} catch (e) {
  console.log(e.name);
}
console.log(Object.hasOwn(b, 'g'), Object.hasOwn(b, 'r'), b.g, b.r);
```

### 오답 모델(치환 실행 결과, 같은 줄 안 치환, 치환 대상은 각 1회)
- 1A "super.x = 2는 부모 쪽 x를 바꾼다": 5행 `super.x = 2;` → `Object.getPrototypeOf(B.prototype).x = 2;` → `2 2 / false 2`
- 1B "대입한 뒤에는 super.x도 this의 x를 읽는다": 6행 `console.log(this.x, super.x);` → `console.log(this.x, this.x);` → `2 2 / true 1`
- 2A "super.count도 this.count처럼 읽고 쓴다": 5행 → `this.count += 1;` → `1 2 0`
- (배제 못 함, concept.test 단언만) "대입만 this.x = v와 같다": 5행 → `this.count = super.count + 1;` → `1 1 0`(정답과 같음)
- 2B "super.count += 1은 부모 쪽 count를 늘린다": 5행 → `Object.getPrototypeOf(Clicks.prototype).count += 1;` → `1 2 2`
- 3A "super.v = 3은 this.v = 3과 같다(B의 setter를 부른다)": 12행 → `this.v = 3;` → `1 false / 2 false undefined 1`
- 3B "super.v = 3은 부모 쪽 v를 바꾼다": 12행 → `Object.getPrototypeOf(B.prototype).v = 3;` → `1 false / 1 false undefined 3`
- 4A "super 대입은 부모 쪽 속성과 상관없이 this에 정의한다": 9행 `super.g = 1;`과 12행 `super.r = 2;`를 각각 `Object.defineProperty(this, 'g'|'r', { value: 1|2, writable: true, enumerable: true, configurable: true });`로 → `true true 1 2`
- 4B "실패한 super 대입은 조용히 무시된다": 9행·12행을 `Reflect.set(Object.getPrototypeOf(B.prototype), 'g'|'r', 1|2, this);`로 → `false false getter 1`
- 4C "쓰기 불가는 부모 것만 막고 this에는 쓸 수 있다": 12행만 4A와 같이 → `TypeError / false true getter 2`

### 퀴즈(정답 위치 2·1·0·3)
- 예제 1: ['2 2 / false 2'(1A), '2 2 / true 1'(1B), '2 1 / true 1'(정답)]
- 예제 2: ['1 2 0'(2A), '1 1 0'(정답), '1 2 2'(2B)]
- 예제 3: ['1 false / 1 true 3 1'(정답), '1 false / 2 false undefined 1'(3A), '1 false / 1 false undefined 3'(3B)]
- 예제 4: ['true true 1 2'(4A), 'false false getter 1'(4B), 'TypeError / false true getter 2'(4C), 'TypeError / TypeError / false false getter 1'(정답)]

### 비교 표(compareRows)
| 부모 쪽에서 처음 만난 x | super.x = v의 결과 | 근거 |
| - | - | - |
| 없음 | this에 자기 x(this에 자기 x가 없을 때) | 확인용 코드 1 |
| 쓰기 가능한 데이터 프로퍼티 | this에 자기 x(this에 자기 x가 없을 때), 부모 쪽 값은 그대로 | 예제 1 |
| setter가 있는 접근자 | setter를 this로 호출, 자기 x는 생기지 않음 | 클래스의 getter와 setter 예제 3 |
| 쓰기 불가 데이터 프로퍼티 | TypeError | 예제 4 |
| getter만 있는 접근자 | TypeError | 예제 4 |

## 구현 진행

- baseline (2026-12-14, `7796745`): lint·format:check·typecheck 통과 / npm test 228 파일·9493 테스트 통과 / test:build·e2e는 직전 커밋(7796745)에서 통과
- 작업 전 미커밋: 없음(이 계획 문서만 untracked)
- [x] 1. 예제·메타·표 — 예제 4개 부록 원본과 `cmp` 일치, summary 159자·'객체' 없음, examples.test 4 통과
- [x] 2. 본문 — 메인 검토 후 직접 수정 5곳: 축 1 "super.x = v에는 확인이 하나 더 있다"는 명세와 다름(`this.x = v`도 OrdinarySetWithOwnDescriptor에서 receiver의 자기 프로퍼티를 확인함) → "처음 만난 x와 this의 자기 x가 다를 수 있다"로, 축 1 `A` 상속 전제 추가, 축 2 "이때" 조건 접속, 축 5 문장 주어, 멈추는 모델이 없어 "멈춤 행" 안내 2문장 삭제
- [x] 3. concept.test — 71개 통과(오답 모델 9, 배제 못 하는 모델 단언, 탐침, 금지 패턴, 연결 단언)
- [x] 4. 순위·등록 — navigation "학습 순서 N / M" 88개를 HEAD와 스크립트 대조(N≤44 그대로, N≥45 +1, 새 45 하나), '객체' 배열 13개 +1·25개 유지, `/ 114` 등 0건. 전체 테스트는 단계 6에서
- [x] 5. 연결 — 5곳 문장이 계획 4절과 글자 그대로, related 3곳 + object-literal-proto 고정값, 수정 문장 다음 문장 지시어 없음(diff 확인)
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과 / npm test 229 파일·9581 통과 / test:build 883 통과 / e2e navigation 16·새 페이지 관련 8 통과 / 브라우저: 학습 순서 45 / 115, 이전 class-accessors·다음 static-private-inheritance, 비교 표 5행·결과 표 4행 백틱 없음, 예제 2 퀴즈 오답·정답 피드백, 375px scrollWidth 375, 콘솔 오류 0, 빌드 HTML에서 class-accessors·object-literal-proto 본문 링크와 static-private-inheritance 이전 링크 확인
- 리뷰 1차(sub agent 2: 정확성·요구사항 Opus, 엣지 케이스·테스트 Sonnet): High 2 (수정, 단계 2·3) · Medium 1 · Low 12 (보고) → 메인 재리뷰 통과, 전체 검증 재실행 통과(npm test 229·9581, test:build 883, e2e 16·8)
  - Medium: `content.mdx:3,15,19` 메서드를 빌려 this를 부모 쪽 객체 자신이나 객체가 아닌 값으로 바꾸면 "부모 쪽 값은 그대로"·"차이는 시작하는 곳 하나"가 깨짐(재현: `call(P.prototype)` → P.prototype.x 2, `call(undefined)`는 super 대입 ok·this 대입 TypeError). 본문엔 안 쓰기로 계획했으나 simplifications "다루지 않는 것"에 범위 선언이 없음
  - Low: `content.mdx:19` 부모 쪽 체인에 x가 없을 때 "처음 만나는 x는 부모 쪽의 것" 표현 / `content.mdx:11` [[Base]]·[[ThisValue]]를 앞 페이지에서 "본 것처럼" / `content.mdx:93` "Object.prototype에서 찾아 undefined"(찾지 못함) / `content.mdx:128` 퀴즈 2 설명의 "그 결과" 모호 / `meta.ts:8` 제목에 자기 프로퍼티 조건 없음(로드맵 결정) / `object-literal-proto/content.mdx:187` 링크 대상이 __proto__ 부모 경우는 보이지 않음(규칙은 같음)
  - Low(테스트 증거력): `concept.test.ts` ○× 표시 단언이 같은 표시 쌍(2A/2B 등) 맞바뀜을 못 잡음 / 본문 "N행" 번호를 단언하지 않음 / 퀴즈 explanation 안 모델 값 미대조 / "예제 2는 읽기 쪽 근거로만" 단언 정규식이 좁음
  - 마무리 때: 로드맵 12 문서 2번 행 대기→완료
- 외부 검토 반영(2026-12-14): 중간 1·낮음 3·사소 1 수정 + 리뷰 1차 Medium 반영, 탐침 단언 추가(개념 테스트 73) → 재검증 npm test 229·9583, test:build 883, e2e 16·8 통과. 리뷰 1차 Low 중 `content.mdx:11`(용어 "본 것처럼")·`:19`·`:93`·퀴즈 2 설명·제목·링크 범위·테스트 증거력 4는 그대로
- 참고: 셸 기본 Node가 v20.12.2로 바뀌어 vitest가 시작 오류(rolldown styleText) → `nvm use 24` 후 실행
- 승인 시점 상태(2026-12-14): 수정 14(ConceptPager.test.tsx, class-accessors content·meta, class-inheritance meta, object-literal-proto concept.test·content·meta, app/lib/concepts.test.ts, docs/content-guide.md, tests/build/build-output.test.ts, tests/e2e a11y·helpers·navigation·responsive) +177 −114, 신규 app/concepts/super-property-assignment/(9 파일)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 4, 퀴즈 4, 결과 표 4행·비교 표 5행, 흔한 오해 3, 오답 모델 9, 확인용 코드 2, 연결 5곳, 순위 +1). 계획에 없던 것: 예제 2 절에 "예제 2는 this.x = v와 같은지 가려내지 못한다" 문장, 축 5 표 앞에 확인용 코드 1의 위치 안내, MDN은 앵커 없는 URL.
- 달라진 점(변경 이력): 비교 표 실패 두 행 칸을 "TypeError"에서 "대입 실패(strict mode 코드에서는 TypeError)"로, 표 아래 안내문을 3~5행/1~2행으로 나눔, 확장 불가 예를 Object.preventExtensions로, 단순화 4에 빌린 메서드와 화살표 함수 안 super 범위 추가.

### 코드 리뷰
- 리뷰 1차 High 2(축 4 원인 오귀속, 비교 표 strict 조건 누락) 수정, Medium 1(빌린 메서드 범위 선언)은 외부 검토 반영 때 함께 수정. 외부 검토 중간 1·낮음 3·사소 1 수정. 리뷰 1차 Low 중 문구 4(11·19·93행 일부, 퀴즈 2 설명)·제목의 조건·object-literal-proto 링크 범위·테스트 증거력 4는 그대로 둠(사용자 승인).

### 후속 작업
- [ ] (선택) 리뷰 1차 Low: `content.mdx:11` [[Base]]·[[ThisValue]]를 앞 페이지에서 "본 것처럼" 받는 표현, `:93` "Object.prototype에서 찾아 undefined", 퀴즈 2 설명의 "그 결과", concept.test ○× 쌍 단언 강화
- [ ] 로드맵 12의 3번 배열의 문자열 변환(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 축 1의 "super.x = v에는 확인이 하나 더 있다"를 지움 — `this.x = v`도 OrdinarySetWithOwnDescriptor에서 같은 receiver 자기 프로퍼티 확인을 거친다. 다른 것은 확인 단계 수가 아니라 처음 만나는 x와 this의 자기 x가 서로 다를 수 있다는 점이라 그렇게 다시 썼다(`content.mdx:19`).
- [Claude 판단] 리뷰 High 두 건을 사용자 논의 없이 수정 — "서브클래스 setter가 있어 'v' in b가 true"는 `A.prototype.v`만으로도 true라 원인 오귀속, 비교 표의 조건 없는 TypeError는 sloppy 객체 리터럴에서 무시되는 경우를 덮어 strict 조건을 칸에 넣었다(`tables.ts`, `content.mdx:35·49`).
- [무검토 승인] 예제 2를 "super.x = v는 this.x = v와 같다" 오해의 근거로 쓰지 않음 — `this.count = super.count + 1`도 `1 1 0`이라 배제하지 못한다. 그 오해의 근거는 서브클래스 setter를 건너뛰는 예제 3뿐이고, concept.test가 이 한계를 단언한다.
- [무검토 승인] 객체 리터럴 메서드의 super는 Object.prototype을 부모 쪽으로 쓰는 확인용 코드 두 개로만 보임 — 로드맵의 `__proto__: base` 형태는 뒤 순서 개념(setPrototypeOf 309, 리터럴 __proto__ 421)이 필요해 장 순서를 어긴다.
- [무검토 승인] 본문은 부모 쪽 기준 객체를 정하는 시점을 단정하지 않음 — 명세는 오른쪽 값 평가 전에 정하지만 Node 24는 평가 중 바뀐 [[Prototype]]을 쓴다(복합 대입은 읽기 이전·쓰기 이후). 차이는 단순화 3에만 적었다.
- [무검토 승인] 단순화 4에 "메서드를 빌려 this를 부모 쪽 객체 자신이나 객체가 아닌 값으로 바꾸는 경우"를 다루지 않는다고 추가 — `call(P.prototype)`이면 부모 쪽 값이 바뀌고 `call(undefined)`이면 super 대입은 되고 this 대입은 TypeError라, 본문의 일반 서술이 깨진다.
- 외부 검토 반영: 비교 표 3~5행은 this의 자기 x와 무관(부모 쪽 setter 호출이나 this를 보기 전 실패), 화살표 함수 안 super는 감싼 메서드의 [[HomeObject]], 복합 대입은 참조를 한 번 만든다, 확장 불가 예는 preventExtensions.

#### 배경지식
- `super.x`는 [[Base]]가 메서드 [[HomeObject]]의 [[Prototype]](GetSuperBase), [[ThisValue]]가 지금의 this인 참조다(MakeSuperPropertyReference). PutValue는 `base.[[Set]](x, v, this)`를 부르고, false이고 strict면 TypeError다.
- OrdinarySetWithOwnDescriptor: 자기 프로퍼티가 없으면 [[Prototype]]으로 같은 receiver를 넘기며 올라가고, 끝까지 없으면 쓰기 가능한 데이터처럼 처리한다. 데이터 프로퍼티면 쓰기 불가 → false, 그다음 receiver의 자기 프로퍼티를 확인해 없으면 CreateDataProperty, 접근자·쓰기 불가면 false, 아니면 값만 바꾼다. 접근자면 setter가 없을 때 false, 있으면 receiver를 this로 부른다.
- 클래스 본문은 항상 strict mode, 객체 리터럴 메서드는 sloppy일 수 있다(실패 무시).
- 복합 대입은 왼쪽 참조를 한 번 평가해 같은 참조로 GetValue와 PutValue를 한다.

#### 확인 질문
1. 예제 3에서 `this.v = 2`는 setter를 부르고 `super.v = 3`은 부르지 않는다. 두 대입의 차이를 명세 단계 하나로 말하면?
   <details><summary>답</summary>찾기 시작하는 곳. `this.v`는 this에서 시작해 B.prototype의 setter를 먼저 만나고, `super.v`는 [[HomeObject]](B.prototype)의 [[Prototype]]인 A.prototype에서 시작해 쓰기 가능한 데이터 v를 만나 receiver인 b에 자기 v를 만든다. 값을 받는 쪽은 둘 다 this다(`content.mdx` 축 1·4, 예제 3).</details>
2. 왜 예제 2(`super.count += 1` → `1 1 0`)는 "super.x = v는 this.x = v와 같다"는 오해를 배제하지 못하나?
   <details><summary>답</summary>읽기는 super.count로, 쓰기만 this.count로 하는 모델(`this.count = super.count + 1`)도 `1 1 0`을 낸다. 그래서 그 오해의 근거는 예제 3뿐이다(계획 3절 축 3, concept.test 오답 모델 describe).</details>
3. 비교 표의 실패 두 행 칸이 그냥 "TypeError"가 아니라 "대입 실패(strict mode 코드에서는 TypeError)"인 이유는? 어떤 코드에서 달라지나?
   <details><summary>답</summary>[[Set]]이 false를 돌려준 뒤 TypeError를 던지는 것은 참조가 strict mode 코드일 때뿐이다(PutValue). 클래스는 항상 strict지만 sloppy mode 객체 리터럴 메서드에서는 오류 없이 무시된다(`tables.ts`, `content.mdx:49`, 단순화 2).</details>
4. this에 이미 쓰기 가능한 자기 x가 있을 때, 부모 쪽 x가 (a) 쓰기 가능한 데이터 (b) 쓰기 불가 데이터 (c) setter 접근자이면 각각 결과는?
   <details><summary>답</summary>(a) 자기 x의 값만 바뀐다(다른 속성 유지), (b) receiver를 보기 전에 false → TypeError, 자기 x 그대로, (c) setter를 this로 부르고 자기 x 그대로. 그래서 비교 표 3~5행은 자기 x와 무관하다(`content.mdx:85`, concept.test 표 아래 문단 탐침).</details>
5. 본문이 "부모 쪽 기준 객체를 언제 정하는지"를 말하지 않는 이유는?
   <details><summary>답</summary>명세(MakeSuperPropertyReference가 GetSuperBase를 바로 부름)와 Node 24 실행이 다르다. 오른쪽 값을 평가하는 도중 [[Prototype]]을 바꾸면 Node 24는 바뀐 쪽에 대입한다. 예제는 영향이 없어 단순화 3에만 적었다(계획 2절 탐침, concept.test Node 24 탐침).</details>
