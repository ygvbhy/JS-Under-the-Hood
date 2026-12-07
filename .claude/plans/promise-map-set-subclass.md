# Promise와 Map·Set의 상속(promise-map-set-subclass) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-07
- 기준: `main` @ `2bff40a`

## 0. 요약
- 목적: "Promise와 Map·Set의 상속: Set 생성자는 왜 덮어쓴 add를 부를까" 페이지 `promise-map-set-subclass`를 추가한다(order 443, 학습 순서 93번째/103, ecmascript, category objects). 다음 네 가지를 명세와 실행으로 설명한다.
  - Set·Map 생성자는 인수가 undefined·null이 아니면 `this`의 `add`·`set`을 한 번 찾아 항목마다 부르고, 그 호출은 `super()` 안이라 생성자의 나머지 본문보다 먼저다.
  - `then`은 species로 결과 프로미스를 만들고, `catch`·`finally`는 `this`의 `then`을 부른다.
  - `Promise.resolve`는 인수가 프로미스이고 `constructor`가 같을 때만 인수를 그대로 돌려준다.
- 범위:
  - 새 개념 폴더: 예제 5개, 퀴즈 5개, 결과 표 5행, 정리표 6행, 흔한 오해 3개.
  - 연결 6페이지: array-subclass·class-inheritance·promise·promise-static-methods·set-map·symbol.
  - 93번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: Map·Set species를 "쓴다"고 쓰는 것, catch·finally를 species로 설명하는 것, PromiseResolve를 instanceof로 설명하는 것, 덮어쓴 메서드 호출 범위의 과잉 일반화, 순위 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회. Architect는 REVISE(HIGH 1·MEDIUM 4·LOW 4), Critic은 REVISE(HIGH 1·MEDIUM 7·LOW 10)였고 다음을 반영했다.
  - 문구와 연결:
    - catch·finally는 `this`의 `then`을 불러 결과를 얻는다(정리표 행 분리, goals 3).
    - Promise.all은 새 페이지가 확인용 코드로 받치고, promise-static-methods의 "공통 뼈대" 1단계에 링크한다(서로 미루는 연결 해소).
    - symbol 연결 추가, "인수가 undefined·null이 아니면", PromiseResolve는 "인수가 프로미스이고"로 쓴다.
  - 예제와 증거:
    - 예제 3에 `adds` 카운터를 넣어 "생성 중 호출"을 단독으로 보인다(모델 3C 추가).
    - "한 번·이터레이터 전"은 getter 확인용 코드로 보인다.
    - 모델 5A·5B는 `Promise.resolve`를 패치해 실행한다.
  - 수정한 부분은 메인이 Node 재실행으로 확인했고, 2차 검토는 생략했다.
- 미확정: 없음. 2026-12-07 사용자 결정:
  - 호출 시점 함정을 예제로 넣는다.
  - Promise.all은 한 문장과 링크로 다룬다.
  - await는 Consensus 뒤 재결정으로 예제 없이 async-await 링크로 가리킨다.

## 1. 요구사항
- 로드맵 9의 5번(`.claude/plans/concept-roadmap-extras-9.md:43`, `:67-71`)을 실행 결과로 보인다.
  - 예제 1 Set·Map 생성자: 덮어쓴 메서드를 부른다.
    - `LogSet`의 `new LogSet([1, 2, 2])`는 `add`를 3번 부르고(중복도 부름), size는 2, `instanceof LogSet`은 true다.
    - `LogMap`은 `set`을 2번 부른다.
  - 예제 2 `add`가 함수가 아닐 때: `NoAdd.prototype.add = undefined`.
    - `new NoAdd([1])`은 TypeError다.
    - `new NoAdd()`·`new NoAdd(null)`의 size는 0이다(찾지 않음).
    - `new NoAdd([])`는 원소가 없어도 TypeError다.
  - 예제 3 호출 시점(사용자 결정):
    - `Count`(super 뒤 `this.count = 0`, add가 전역 `adds`와 count를 올림)의 `new Count([1, 2])`는 `2 0 2`다. add가 2번 불렸지만 count는 본문이 0으로 덮었다.
    - 그 뒤 `c.add(3)`이면 `3 1 3`이다.
    - 필드 `add = function …`인 `FieldAdd`는 생성 중 호출이 0이다.
  - 예제 4 Promise species: `MyP.resolve(1).then(f)`는 MyP 생성자를 2번 부르고 결과가 MyP다. species를 Promise로 바꾼 `PlainThen`은 `then`·`catch` 결과가 PlainThen이 아니다.
  - 예제 5 PromiseResolve: `Promise.resolve(mp) === mp`는 false, `MyP.resolve(mp) === mp`는 true다. `Promise.resolve(pp) === pp`는 true, `MyP.resolve(pp) === pp`는 false이고 그 결과는 MyP다.
  - 정적 메서드(사용자 결정, 한 문장): `MyP.all([])`·`MyP.race([])`의 결과는 MyP다(확인용 코드). promise-static-methods "공통 뼈대" 1단계에 링크한다.
  - await(사용자 재결정): 예제 없이 "하위 클래스 프로미스를 await하면 어떤 경로를 타는지는 [async/await](/concepts/async-await)에서 다룹니다".
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt은 바꾸지 않는다. 연결은 작업 6의 문장과 related만 바꾼다.
- 제외 범위:
  - GetPromiseResolve가 `this`의 `resolve`를 읽는 것과 resolve를 바꾼 경우.
  - `this`가 생성자가 아닐 때의 TypeError(promise-static-methods가 다루므로 본문에 다시 쓰지 않음).
  - WeakMap·WeakSet, ES2025판 Set.prototype.union 등, ES2024판 Map.groupBy.
  - RegExp 상속, `Reflect.construct`, species가 Promise·하위 클래스가 아닌 생성자를 돌려주는 경우, 성능.

## 2. 사실과 추정
### 사실
- 실행: Node v24.23.0, `runExample`, 예제 원문은 부록. `'use strict';\n`을 붙여도 5개 모두 출력이 같다.
  - 1 set-adder `['3:add 1,add 2,add 2', '2 true', '2:set a,set b 2']`
  - 2 missing-adder `['TypeError', '0 0', 'TypeError']`
  - 3 adder-timing `['2 0 2', '3 1 3', '0 1']`
  - 4 promise-species `['2 true true', 'true false false']`
  - 5 promise-resolve `['false true', 'true false true']`
- 오답 모델: scratchpad `ps/models.mts`. 코드를 모델대로 바꿔 실제로 실행했고, split/join으로 전부 치환한 뒤 횟수를 단언했다.
  - 1A "생성자는 덮어쓴 메서드를 부르지 않는다"(`calls.push` 두 줄 제거) `['0:', '2 true', '0: 2']`
  - 1B "중복은 add를 부르기 전에 걸러진다"(`[1, 2, 2]`→`[1, 2]`) `['2:add 1,add 2', '2 true', '2:set a,set b 2']`
  - 2A "함수가 아니면 Set.prototype.add를 쓴다"(`NoAdd.prototype.add = undefined;` 제거) `['ok', '0 0', 'ok']`
  - 2B "원소를 넣을 때만 add를 찾는다"(`new NoAdd([])`→`new NoAdd()`) `['TypeError', '0 0', 'ok']`
  - 3A "생성자 본문이 끝난 뒤 add가 불린다"(`super(items); this.count = 0;`→`super(); this.count = 0; if (items) items.forEach((v) => this.add(v));`) `['2 2 2', '3 3 3', '0 1']`
  - 3B "필드로 둔 add도 생성 중에 불린다"(`new FieldAdd([1])`→`new FieldAdd(); f.add(1);`) `['2 0 2', '3 1 3', '1 1']`
  - 3C "생성 중에는 덮어쓴 add를 부르지 않는다"(`super(items);`→`super(); if (items) items.forEach((v) => Set.prototype.add.call(this, v));`) `['0 0 2', '1 1 3', '0 1']`
  - 4A "then은 늘 Promise를 만든다"(`p.then(…)`→`Promise.prototype.then.call(Promise.resolve(p), …)`. 결과가 Promise가 되는 것은 `Promise.resolve(p)`가 새 Promise를 만들기 때문이다. 지연된 thenable Job이 로그 뒤에 MyP를 하나 더 만들지만 출력에는 영향이 없다) `['1 true false', 'true false false']`
  - 4B "then은 species가 아니라 constructor를 그대로 쓴다"(species 접근자 제거) `['2 true true', 'true true true']`
  - 5A "프로미스면 그대로 돌려준다"(예제 앞에서 `Promise.resolve`를 `x instanceof Promise`면 x를 돌려주게 패치) `['true true', 'true true false']`
  - 5B "instanceof로 검사한다"(`x instanceof this`면 x를 돌려주게 패치) `['true true', 'true false true']`
  - SAME_AS_ANSWER: 1A ×○× · 1B ×○○ / 2A ×○× · 2B ○○× / 3A ××○ · 3B ○○× · 3C ××○ / 4A ×○ · 4B ○× / 5A ×× · 5B ×○
  - 줄 안의 증거 범위:
    - 예제 1 둘째 줄은 어느 모델도 가르지 않는다.
    - 예제 2 둘째 줄은 두 모델을 가르지 않는다. 하지만 "undefined·null이면 찾지 않음"의 유일한 증거다. 늘 찾는 모델이면 잡히지 않은 TypeError가 난다. 결과와 이유에서 증거로 인용한다.
    - 예제 2 셋째 줄은 "원소가 없어도 찾는다"까지만 보인다. "반복 전"과 "한 번"은 확인용 코드(getter)의 몫이다.
    - 예제 3 셋째 줄은 B만 가른다.
    - 예제 5 둘째 줄은 A만 가른다.
    - super 안에서 `this.count`가 잠시 NaN이 되는 것은 관찰되지 않으므로 단정하지 않는다.
- 확인용 코드: 본문에 쓰고, concept.test가 sloppy·strict 둘 다로 실행해 대조한다.
  1. 프로토타입에 `add` getter를 둔 `G`: `new G([1, 2, 3])`에서 getter가 1번 불리고 size는 3이다.
  2. `set` getter와 이터러블 로그를 둔 Map 하위 클래스: 순서가 `get set,iter`다(이터레이터를 얻기 전에 찾음).
  3. `new Map([1])`은 TypeError다(항목이 객체가 아님). `set`이 함수가 아닌 Map 하위 클래스의 `new NoSet([])`도 TypeError다.
  4. `then() { return marker; }`인 하위 클래스: `u.catch(f) === marker`, `u.finally(f) === marker`가 모두 true다.
  5. `Object.getPrototypeOf(PlainThen.resolve(1).then(f)) === Promise.prototype`은 true다.
  6. `mp.constructor = Promise` 뒤 `Promise.resolve(mp) === mp`는 true, `MyP.resolve(mp) === mp`는 false다.
  7. `{ constructor: Promise, then: undefined }`인 o에 대해 `Promise.resolve(o) === o`는 false다(프로미스가 아님).
  8. `MyP.all([]) instanceof MyP`, `MyP.race([]) instanceof MyP`는 모두 true다.
- 명세(ES2026판 사본 `spec/es2026.html`, 절 번호 쓰지 않음):
  - Set(iterable):
    1. OrdinaryCreateFromConstructor로 만든다.
    2. iterable이 undefined·null이면 반환한다.
    3. `Get(set, "add")`를 하고, IsCallable이 아니면 TypeError를 던진다.
    4. GetIterator를 얻고, 반복하며 `Call(adder, set, « next »)`를 한다. 실패하면 IfAbruptCloseIterator가 처리한다.
  - Map(iterable): 같은 순서로 `Get(map, "set")`을 한다. AddEntriesFromIterable은 항목이 객체가 아니면 TypeError를 던지고, `"0"`·`"1"`을 읽어 `Call(adder, target, « k, v »)`를 한다.
  - `super(items)`는 부모의 [[Construct]]를 부르므로 adder 호출은 SuperCall이 돌아오기 전이다. 인스턴스 필드는 SuperCall 뒤 InitializeInstanceElements에서 정의된다. class-inheritance 절 "필드 초기화 순서"(content.mdx:40-44)와 예제 7이 같은 패턴(부모 생성자가 하위 클래스의 메서드를 부르고 필드는 나중)을 다룬다.
  - Promise.prototype.then: `C = SpeciesConstructor(promise, %Promise%)` 뒤 `NewPromiseCapability(C)`를 한다. SpeciesConstructor는 `constructor`를 읽고(undefined면 기본값), 객체면 그 `[%Symbol.species%]`를 읽는다(undefined·null이면 기본값).
  - catch는 `Invoke(promise, "then", …)`다. finally의 반환값도 마지막 단계 `Invoke(promise, "then", « thenFinally, catchFinally »)`의 결과다. finally가 직접 부르는 SpeciesConstructor의 C는 콜백 안에서 onFinally 결과를 `PromiseResolve(C, result)`로 감쌀 때만 쓰인다.
  - Promise.resolve(x): this가 객체가 아니면 TypeError를 던지고, 객체면 PromiseResolve(C, x)를 한다. PromiseResolve는 IsPromise(x)이고 `SameValue(Get(x, "constructor"), C)`면 x를 돌려주고, 아니면 NewPromiseCapability(C)로 resolve한다. 비형식 서문("a promise produced by this constructor")은 인용하지 않는다.
  - Promise.all 등은 this를 C로 NewPromiseCapability(C)를 한다(promise-static-methods content.mdx:12의 1단계).
  - get Map·Set [%Symbol.species%]는 this를 돌려주는 접근자다.
  - species 스캔: ES2026판 전문에서 `%Symbol.species%`를 직접 Get하는 곳은 SpeciesConstructor 정의와 ArraySpeciesCreate 두 곳이다. SpeciesConstructor 호출처는 RegExp 2, ArrayBuffer·SharedArrayBuffer 각 1, Promise 2(then·finally), TypedArraySpeciesCreate 1이다. Map·Set 메서드는 0건이다(ES2023~2026판 같음). ES2025판의 Set.prototype.union 등은 `OrdinaryObjectCreate(%Set.prototype%)`로 결과를 만든다. 접근자의 Note("should")는 인용하지 않는다.
- 기존 페이지(연결 대상 6, 모두 앞 순서이며 각 concept.test는 이 문장과 related를 단언하지 않음):
  - array-subclass(273) meta.ts:105 "Error 상속은 에러 객체 개념에서 다루고, Map·Set·Promise·RegExp 같은 다른 내장 생성자의 상속과 species, Reflect.construct는 다루지 않습니다."
  - class-inheritance(240) meta.ts:110 "…, 그 밖의 내장 객체 상속, `Map`·`Promise` 같은 다른 생성자의 species, mixin, `Reflect.construct`는 다루지 않습니다."
  - promise(430) meta.ts:111 "Promise 서브클래싱과 Symbol.species, Promise.withResolvers, Promise.try는 다루지 않습니다."
  - promise-static-methods(442):
    - meta.ts:86 "생성자의 resolve를 바꾼 경우와 Promise 서브클래싱은 다루지 않고, this가 생성자가 아닐 때 TypeError가 던져진다는 것은 한 문장으로만 언급합니다."
    - content.mdx:6 "…, `Promise.try`, Promise 서브클래싱, 처리되지 않은 거부, …는 다루지 않습니다."
    - content.mdx:19 끝 "이 페이지는 `this`가 `Promise`인 호출만 다룹니다."
  - set-map(330) meta.ts:107 "Map·Set 서브클래싱, Symbol.species, forEach의 thisArg는 다루지 않습니다."
  - symbol(300) meta.ts:108 "…, 다른 생성자의 Symbol.species와 그 밖의 well-known 심벌은 이름만 언급하고 다루지 않습니다."
- 본문 링크 대상:
  - 앞 순서("보았습니다"):
    - class-inheritance: 필드 초기화 순서 절과 예제 7.
    - array-subclass: species, ArraySpeciesCreate, `static get [Symbol.species]`.
    - symbol: well-known 심벌.
    - set-map.
    - promise: content.mdx:61 `Promise.resolve(inner) === inner`, :67 finally가 then을 부름.
    - promise-static-methods: 공통 뼈대 1단계.
  - 뒤 순서("다룹니다"): error-handling(470), async-await(460, content.mdx:88의 "`constructor`가 `%Promise%`가 아닌 프로미스도 같은 경로").
- 장 순서: order 443. 예제는 class·extends·super·static get·Symbol.species·클래스 필드·instanceof·Set·Map·Promise만 쓴다. 모델 3A·3C에만 화살표 함수가 있다. 예제에 `async`·`await`·`JSON`·`for…of`·스프레드는 0건이다.
- 순위: order < 443인 개념 92개 → 93번째/103. 고칠 곳:
  - `app/lib/concepts.test.ts`(102→103), `ConceptPager.test.tsx`(1/103, 103/103)
  - `tests/e2e/navigation.spec.ts`:
    - `toHaveCount(102)` 두 곳, '103번째', 모든 `/ 102`→`/ 103`, N≥93 +1.
    - promise-static-methods 블록(:1059~)의 다음 href와 mutation-observer 블록(:1076~)의 이전 href를 새 경로로 바꾸고, 그 사이에 새 블록(93 / 103)을 넣는다.
    - '객체' 검색 순위 배열의 95·98을 96·99로 바꾼다(개수 그대로).
  - `tests/e2e/responsive.spec.ts`(`toHaveCount(102)`→103, 새 케이스)
  - `helpers.ts`(PROMISE_MAP_SET_SUBCLASS_PATH)
  - `a11y.spec.ts`(새 케이스, 이름 "개념 페이지: Promise와 Map·Set의 상속")
  - `tests/build/build-output.test.ts`(새 describe)
  - `docs/content-guide.md` 목록 끝
- 빌드 검사 `firstProseLine`: 첫 본문 줄에 `[…](…)` 모양 코드·`_`·`*`를 쓰지 않는다.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈 형식이다.
- 제목은 로드맵 가제의 `new LogSet([1, 2])`가 예제 입력 `[1, 2, 2]`와 어긋나서 "Set 생성자는 왜 덮어쓴 add를 부를까"로 바꾼다.
- 동작 원리 h3:
  1. Set·Map 생성자는 this의 add·set을 찾아 항목마다 부른다(명세 단계, 중복도 add를 부름, 찾을 때 프로토타입 체인을 따르므로 하위 클래스 프로토타입의 메서드가 먼저 나옴, Map은 항목이 객체여야 하고 0·1을 읽음).
  2. add·set은 인수가 undefined·null이 아니면 이터레이터를 얻기 전에 한 번 찾는다. 빈 배열이어도 찾고, 함수가 아니면 TypeError다. "한 번"과 "이터레이터 전"은 확인용 코드 1·2로 보인다.
  3. 그 호출은 super() 안에서 일어난다. 생성자의 나머지 본문이 그 뒤라 초기화가 덮어쓰고, 필드는 SuperCall 뒤 정의되므로 필드로 둔 add는 생성 중에 쓰이지 않는다. class-inheritance의 "필드 초기화 순서"와 예제 7에 링크하고 다시 설명하지 않는다.
  4. then은 species로 결과 프로미스의 생성자를 고른다(SpeciesConstructor, array-subclass의 species 링크, species를 Promise로 바꾸면 결과의 프로토타입이 Promise.prototype — 확인용 코드 5).
  5. catch와 finally는 this의 then을 불러 그 결과를 돌려준다. 그래서 then을 덮어쓰지 않았다면 결과도 species를 따른다. 확인용 코드 4가 덮어쓴 then의 반환값이 그대로 나오는 것을 보이고, promise의 finally 설명(content.mdx:67)에 링크한다. finally의 SpeciesConstructor는 콜백 결과를 감쌀 때만 쓴다는 것은 한 문장으로 쓴다.
  6. Promise.resolve는 인수가 프로미스이고 constructor가 같을 때만 인수를 그대로 돌려준다.
     - PromiseResolve, instanceof가 아니라 constructor 프로퍼티(확인용 코드 6), 프로미스가 아니면 constructor가 같아도 아님(확인용 코드 7), promise의 `Promise.resolve(inner) === inner` 링크.
     - 정적 메서드 한 문장: "`MyP.all([])`처럼 정적 메서드를 하위 클래스로 부르면 결과도 하위 클래스 프로미스입니다(확인용 코드 8). 호출한 생성자로 결과 프로미스를 만드는 단계는 [Promise 정적 메서드](/concepts/promise-static-methods)의 공통 뼈대에서 보았습니다."
     - await 한 문장: "하위 클래스 프로미스를 await하면 어떤 경로를 타는지는 [async/await](/concepts/async-await)에서 다룹니다."
  7. Map·Set의 Symbol.species는 있지만 Map·Set 메서드는 읽지 않는다. 문안 확정: "`Map`과 `Set`에도 `this`를 돌려주는 `Symbol.species` 접근자가 있지만, ES2026판 명세에서 이 접근자를 읽는 `Map`·`Set`의 메서드는 없습니다. 새 `Set`을 돌려주는 ES2025판의 `union` 같은 메서드도 species를 읽지 않고 `Set.prototype`을 프로토타입으로 결과를 만듭니다." union은 이 문장 하나로만 쓰고 예제·확인용 코드는 없다(판 표기).
  8. 정리표
  9. 이 페이지가 다루지 않는 것
- 정리표: 인라인 JSX, aria-label "내장 생성자가 하위 클래스의 메서드를 찾는 곳 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)". 머리는 `연산 | 찾는 것 | 하위 클래스에서 일어나는 일`이고 6행이다.
  1. `new Set(iterable)` | this의 `add`(한 번) | 프로토타입에 정의한 add가 항목마다 불림
  2. `new Map(iterable)` | this의 `set`(한 번) | 프로토타입에 정의한 set이 항목마다 불림
  3. `then` | this의 `constructor`와 그 `Symbol.species` | species 생성자로 결과를 만듦(기본은 하위 클래스)
  4. `catch`·`finally` | this의 `then` | then이 돌려준 값을 결과로 돌려줌
  5. `Promise.resolve(x)` | x의 `constructor` | x가 프로미스이고 호출한 생성자와 같으면 x 그대로
  6. Map·Set의 메서드 | 없음 | species를 읽지 않음(ES2026판 명세)
  - concept.test는 행 수와 첫 칸을 대조한다. 칸의 주장은 예제와 확인용 코드가 받친다.
- 오답 모델은 concept.test에서 runExample로 실행한다. 퀴즈 선택지는 정답과 모델 출력이다(예제 3은 4개, 나머지는 3개). 정답 위치는 퀴즈 1~5에서 2·1·3·1·3번째(1부터)이고, 줄 이음은 ` / `다.
- 흔한 오해 3개:
  - ① "super(items) 뒤에 초기화하면 add에서 쓸 수 있다" — 정정: add는 super 안에서 먼저 불린다(예제 3, 모델 A·C).
  - ② "Promise 하위 클래스의 then은 Promise를 돌려준다" — 정정: species 기본은 하위 클래스(예제 4, 모델 A).
  - ③ "Promise.resolve는 프로미스를 받으면 늘 그대로 돌려준다" — 정정: constructor가 같을 때만(예제 5, 모델 A·B).
- 버린 대안:
  - console.log를 직접 부르는 로그 예제: 모델마다 줄 수가 달라 대조할 수 없다.
  - await 예제: 사용자 재결정으로 링크만 건다.
  - union 예제: ES2025판 기능이다.
  - 시뮬레이터.

## 4. 변경 파일
- 추가: `app/concepts/promise-map-set-subclass/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 5개)
- 수정(연결): array-subclass meta.ts:105, class-inheritance meta.ts:110, promise meta.ts:111, promise-static-methods meta.ts:86·content.mdx:6·:19, set-map meta.ts:107, symbol meta.ts:108. 각 related도 추가한다.
- 수정(순위·등록): 2절 순위 목록
- 마무리 때: 이 계획 문서, 로드맵 9 문서 5번 행 상태
- 변경하지 않음: 공통 코드, async-await·microtask-queue

## 5. 위험 요소
- Map·Set species → "Map·Set도 species로 결과를 만든다"고 쓰지 않는다. h3 7 확정 문안만 쓰고 Note는 인용하지 않는다 — 작업 2·4
- catch·finally → "catch·finally도 species를 쓴다"고 쓰지 않는다. "this의 then을 불러 그 결과" — 작업 2·3·4
- 과잉 일반화:
  - "덮어쓴 add는 항상 불린다" 금지. 인수가 undefined·null이 아닐 때, 프로토타입 체인에서 찾을 때로 한정하고, 필드는 생성 중 쓰이지 않는다고 쓴다.
  - summary는 "하위 클래스 프로토타입의 add·set"으로 쓴다.
  - 작업 1·2
- PromiseResolve → instanceof·"같은 클래스의 인스턴스"로 설명하지 않는다. 인수가 프로미스이고 `constructor` 프로퍼티가 SameValue일 때로 쓴다 — 작업 2·4
- 관찰 순서 → "이터레이터 전·한 번"은 확인용 코드 1·2로만 보인다. 그 밖의 단계 순서는 주장하지 않는다 — 작업 2
- 중복 서술 → promise-static-methods의 "this가 생성자가 아닐 때 TypeError"는 다시 쓰지 않는다(concept.test가 본문에 `생성자가 아닐` 0건 확인) — 작업 2·4
- 판 차이 → union은 ES2025판, groupBy는 ES2024판으로 밝힌다 — 작업 1·2
- '객체' 검색 → title·summary·tags에 '객체' 없음 — 작업 1·4
- 첫 본문 줄, reviewedAt 단언 금지, MDX `{`·`}` 백틱, 표 칸 `<` 금지, 퀴즈 explanation 큰따옴표 금지, 독자용 본문에 eval·"테스트" 금지 — 작업 2·3·4
- 순위 누락 → 순위 파일 grep + 블록 대조 + ConceptPager 마지막 줄 메인 확인 — 작업 5

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "promise-map-set-subclass|Promise와 Map·Set의 상속|Promise 정적 메서드|홈 학습 순서 보기"`
- 브라우저(dev 재시작 후 `/concepts/promise-map-set-subclass`):
  1. '학습 순서 93 / 103', 이전 promise-static-methods·다음 mutation-observer
  2. 결과 표 5행, 정리표 6행
  3. 퀴즈 하나의 오답·정답 피드백
  4. 375px에서 scrollWidth 375
  5. 콘솔 오류 0
  6. 연결 6페이지의 새 문장(promise-static-methods 본문 2곳 포함)

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개와 meta
- 대상: `examples/*.js`(scratchpad `ps/ex/` 원본 = 부록), `meta.ts`, `route.tsx`
- 변경:
  - slug promise-map-set-subclass, title "Promise와 Map·Set의 상속: Set 생성자는 왜 덮어쓴 add를 부를까", category objects, order 443, reviewedAt null.
  - summary(155자, 그대로): "Set·Map 생성자는 받은 항목마다 this의 add·set을 불러, 하위 클래스 프로토타입의 add·set이 super() 안에서 불립니다. then은 species로 하위 클래스 프로미스를 만들고, Promise.resolve는 같은 생성자의 프로미스만 그대로 돌려줍니다."
  - goals(그대로, 백틱 없음):
    1. "Set·Map 생성자가 인수가 undefined·null이 아니면 this의 add·set을 이터레이터를 얻기 전에 한 번 찾아(함수가 아니면 TypeError) 항목마다 부른다는 것을 명세 단계로 설명하고, 덮어쓴 메서드의 호출 횟수와 TypeError 여부를 예측할 수 있다."
    2. "그 호출이 super() 안에서 일어나 하위 클래스 생성자의 나머지 본문보다 먼저이고, 클래스 필드로 둔 add는 생성 중에 쓰이지 않는다는 것을 예측할 수 있다."
    3. "then이 SpeciesConstructor로 결과 프로미스의 생성자를 정해 하위 클래스 인스턴스를 만들고, catch·finally는 this의 then을 불러 그 결과를 돌려준다는 것과, Symbol.species를 Promise로 바꾸면 then의 결과가 Promise가 된다는 것을 설명할 수 있다."
    4. "Promise.resolve가 인수가 프로미스이고 그 constructor 프로퍼티가 호출한 생성자와 같을 때만 인수를 그대로 돌려준다는 것을 instanceof와 구별해 예측할 수 있다."
  - tags: 서브클래싱, extends Set, extends Map, extends Promise, Symbol.species, SpeciesConstructor, PromiseResolve, Promise.resolve, then, 생성자
  - prerequisites(`{ label, slug }`): 클래스 상속과 super(class-inheritance), 내장 생성자 상속(array-subclass), Set과 Map(set-map), 프로미스(promise). 각 페이지의 실제 title 앞부분을 label로 쓴다.
  - examples 5개
  - simplifications:
    - try…catch는 try/catch/finally 개념에서 다룬다. console은 호스트 API다. vm 스크립트로 실행했고, 5개 모두 'use strict';를 붙여도 출력이 같다.
    - 하위 클래스 프로미스를 await하는 경로는 async/await 개념에서 다룬다.
    - 정적 메서드는 결과가 하위 클래스라는 것만 보인다. GetPromiseResolve가 this의 resolve를 읽는 것과 resolve를 바꾼 경우는 다루지 않는다.
    - WeakMap·WeakSet은 다루지 않는다. ES2025판의 Set.prototype.union 등은 species를 읽지 않는다는 것만 쓰고, ES2024판의 Map.groupBy는 다루지 않는다.
    - RegExp 상속, Reflect.construct, species가 Promise와 하위 클래스가 아닌 생성자를 돌려주는 경우는 다루지 않는다.
    - Map·Set species 판정은 ES2026판 명세의 텍스트 기준이다.
    - 정리표 칸은 예제와 확인용 코드로 확인했다.
  - references(라벨에 절 번호 없음): Set `sec-set-iterable`, Map `sec-map-iterable`, AddEntriesFromIterable `sec-add-entries-from-iterable`, Promise.prototype.then `sec-promise.prototype.then`, Promise.prototype.catch `sec-promise.prototype.catch`, Promise.prototype.finally `sec-promise.prototype.finally`, SpeciesConstructor `sec-speciesconstructor`, Promise.resolve `sec-promise.resolve`, PromiseResolve `sec-promise-resolve`, get Map [%Symbol.species%] `sec-get-map-%25symbol.species%25`, get Set [%Symbol.species%] `sec-get-set-%25symbol.species%25`, MDN Symbol.species·Promise
  - related: class-inheritance, array-subclass, symbol, set-map, promise, promise-static-methods, async-await, error-handling
- 완료 조건: `npx vitest run tests/examples.test.ts -t promise-map-set-subclass` 5개 통과, 예제가 원본과 cmp 일치, content-integrity 통과.
### 2. 본문 content.mdx
- 변경: 3절 h3 1~9와 필수 h2를 쓴다. 링크와 문안은 3절대로 한다(h3 6·7은 확정 문안).
- 완료 조건: content-integrity·result-tables 통과, 5절 금지 문장 0건(직접 확인), 명세 절 번호 0건, firstProseLine 조건, `test:build` 통과.
### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 변경: 퀴즈 5개, 결과 표 5행, 정리표 6행, 결과와 이유(SAME_AS_ANSWER, 줄 안의 증거 범위, 예제 2 둘째 줄을 증거로 인용), 흔한 오해 3개.
- 완료 조건: result-tables 통과, 퀴즈 answer = expectedOutput 연결 문자열, 오답 = 모델 출력 집합, 정답 위치 2·1·3·1·3.
### 4. concept.test.ts
- 변경:
  - 모델(2절, 치환 횟수 단언), runExample 대조, SAME_AS_ANSWER, 퀴즈 선택지와 정답 위치, strict 접두 5개 동일.
  - 예제에 `\basync\b`·`\bawait\b`·`=>`·`JSON`·`\.\.\.`·`for\s*\(` 0건.
  - 확인용 코드 1~8을 sloppy·strict로 대조하고, 본문에 각 결과 문구가 있는지 확인한다.
  - 정리표 6행과 첫 칸, 결과 표 5행.
  - title·summary·tags에 '객체' 없음, goals 백틱 없음.
  - mdx·simplifications에 `\beval\b`·"테스트" 0건.
  - 금지 정규식(mdx): `/Map·Set도 species/`, `/catch[^.\n]*species로/`, `/finally[^.\n]*species로/`, `/생성자가 아닐/`, `/instanceof로 (검사|확인)합니다/` 0건.
  - 확정 문안(h3 6 정적 메서드·await 문장, h3 7 species 문장) 포함.
  - 연결 6페이지 문장과 related.
  - reviewedAt 단언 없음.
- 완료 조건: `npx vitest run app/concepts/promise-map-set-subclass` 통과.
### 5. 순위·등록
- 완료 조건:
  - 순위 파일(responsive 포함)에 `/ 102`·`102번째`·`toHaveCount(102)`·`toBe(102)` 0건.
  - navigation의 `학습 순서 N`이 원본 N≥93 +1과 같다(스크립트 대조).
  - ConceptPager `103 / 103`(메인 확인).
  - 새 블록과 이웃 href, '객체' 배열 95·98 → 96·99.
### 6. 연결
- array-subclass meta.ts:105 → "Error 상속은 에러 객체 개념에서, Map·Set·Promise의 상속과 species는 Promise와 Map·Set의 상속 개념에서 다루고, RegExp 같은 다른 내장 생성자의 상속과 species, Reflect.construct는 다루지 않습니다." / related
- class-inheritance meta.ts:110 → 끝부분 "…, 그 밖의 내장 객체 상속, `Map`·`Promise` 같은 다른 생성자의 species, mixin, `Reflect.construct`는 다루지 않습니다."를 "…, `Map`·`Set`·`Promise` 상속과 그 species는 Promise와 Map·Set의 상속 개념에서 다루고, 그 밖의 내장 객체 상속, mixin, `Reflect.construct`는 다루지 않습니다."로 / related
- promise meta.ts:111 → "Promise.withResolvers, Promise.try는 다루지 않습니다. Promise 서브클래싱과 Symbol.species는 Promise와 Map·Set의 상속 개념에서 다룹니다." / related
- promise-static-methods:
  - meta.ts:86 → "생성자의 resolve를 바꾼 경우는 다루지 않고, this가 생성자가 아닐 때 TypeError가 던져진다는 것은 한 문장으로만 언급합니다. Promise 서브클래싱(then과 Promise.resolve의 결과, 정적 메서드를 하위 클래스로 부른 결과)은 Promise와 Map·Set의 상속 개념에서 다룹니다."
  - content.mdx:6 → 목록에서 "Promise 서브클래싱, "을 빼고, 그 문장 뒤에 "Promise 서브클래싱은 [Promise와 Map·Set의 상속](/concepts/promise-map-set-subclass)에서 다룹니다."를 넣는다.
  - content.mdx:19 끝 "이 페이지는 `this`가 `Promise`인 호출만 다룹니다." → "이 페이지는 `this`가 `Promise`인 호출만 다루고, 하위 클래스로 부른 결과는 [Promise와 Map·Set의 상속](/concepts/promise-map-set-subclass)에서 다룹니다."
  - related
- set-map meta.ts:107 → "forEach의 thisArg는 다루지 않습니다. Map·Set 서브클래싱과 Symbol.species는 Promise와 Map·Set의 상속 개념에서 다룹니다." / related
- symbol meta.ts:108 끝 "…, 다른 생성자의 Symbol.species와 그 밖의 well-known 심벌은 이름만 언급하고 다루지 않습니다." → "…, Promise·Map·Set의 Symbol.species는 Promise와 Map·Set의 상속 개념에서 다루고, 그 밖의 생성자의 Symbol.species와 well-known 심벌은 이름만 언급하고 다루지 않습니다." / related
- 완료 조건:
  - 여섯 페이지 테스트·content-integrity 통과.
  - diff가 위 문장·related뿐이다(원문의 다른 항목 보존).
  - 각 페이지 concept.test·e2e·build 테스트가 바뀐 문장을 단언하는지 grep으로 확인한다(있으면 함께 갱신).
### 7. 전체 검증과 브라우저 확인
- 완료 조건: 6절 정적 명령 전부 0·통과, e2e 두 명령 통과, 브라우저 6항목 확인.

## 변경 이력

- 2026-12-07 (리뷰 지적): Opus 검토로 summary("새 인스턴스의 add·set")·goals[0]·goals[1](필드 add는 "Set 생성자 안에서는")을 바꿈 — 작업 1.
- 2026-12-07 (사용자 검토 5건과 선택 2건): 예제 2 해설을 Get과 IsCallable 구분 표현으로, "결과는 보통 Promise"를 "하위 클래스가 아닌 기본 Promise의 인스턴스"로, 정리표 Promise.resolve 행에 x.constructor 주어, "덮어쓴 add" 정의 문장 추가와 값 재대입은 "다시 대입"으로(summary는 "재정의한 add·set", 153자), 프로미스=IsPromise 문장과 예시 o를 thenable로. 사용자가 고른 선택 항목: 생성자 시그니처를 바꾼 Delay의 then·Promise.resolve TypeError(NewPromiseCapability), private 필드 #n의 new Pv([1]) TypeError — 둘 다 확인용 코드. private 필드는 class-basics(230) '### private 필드' 절로 링크하고 related에 class-basics 추가(링크 규칙) — 작업 1·2·4.
- 2026-12-07 (사용자 재검토 2건과 선택 1건, 메인 직접 수정): NewPromiseCapability 문장을 "C의 생성자가 넘겨받은 executor를 호출해 resolve·reject를 넘겨야 하고, new C(executor) 뒤에도 못 받으면 TypeError"로, "덮어쓴" 정의를 도입 첫 문장(같은 이름으로 다시 정의, 이 페이지에서는 덮어쓴다고 부름)으로 옮기고 goals[0]은 "하위 클래스가 다시 정의한 메서드", 선택 항목으로 Delay를 Fixed로 이름 변경 — 작업 1·2·4.

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)
(scratchpad `ps/ex/*.js`와 같음)

#### set-adder.js
```js
var calls = [];
class LogSet extends Set {
  add(v) {
    calls.push('add ' + v);
    return super.add(v);
  }
}
var s = new LogSet([1, 2, 2]);
console.log(calls.length + ':' + calls.join(','));
console.log(s.size, s instanceof LogSet);
calls = [];
class LogMap extends Map {
  set(k, v) {
    calls.push('set ' + k);
    return super.set(k, v);
  }
}
var m = new LogMap([['a', 1], ['b', 2]]);
console.log(calls.length + ':' + calls.join(','), m.size);
```

#### missing-adder.js
```js
class NoAdd extends Set {}
NoAdd.prototype.add = undefined;
try {
  new NoAdd([1]);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(new NoAdd().size, new NoAdd(null).size);
try {
  new NoAdd([]);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
```

#### adder-timing.js
```js
var adds = 0;
class Count extends Set {
  constructor(items) {
    super(items);
    this.count = 0;
  }
  add(v) {
    adds = adds + 1;
    this.count = this.count + 1;
    return super.add(v);
  }
}
var c = new Count([1, 2]);
console.log(adds, c.count, c.size);
c.add(3);
console.log(adds, c.count, c.size);
var fieldCalls = 0;
class FieldAdd extends Set {
  add = function (v) {
    fieldCalls = fieldCalls + 1;
    return Set.prototype.add.call(this, v);
  };
}
var f = new FieldAdd([1]);
console.log(fieldCalls, f.size);
```

#### promise-species.js
```js
var made = 0;
class MyP extends Promise {
  constructor(executor) {
    made = made + 1;
    super(executor);
  }
}
var p = MyP.resolve(1);
var q = p.then(function (x) { return x; });
console.log(made, p instanceof MyP, q instanceof MyP);
class PlainThen extends Promise {
  static get [Symbol.species]() {
    return Promise;
  }
}
var r = PlainThen.resolve(1);
console.log(r instanceof PlainThen, r.then(function () {}) instanceof PlainThen, r.catch(function () {}) instanceof PlainThen);
```

#### promise-resolve.js
```js
class MyP extends Promise {}
var mp = MyP.resolve(1);
var pp = Promise.resolve(1);
console.log(Promise.resolve(mp) === mp, MyP.resolve(mp) === mp);
console.log(Promise.resolve(pp) === pp, MyP.resolve(pp) === pp, MyP.resolve(pp) instanceof MyP);
```

## 구현 진행

- baseline (2026-12-07, `2bff40a`): lint=0 fmt=0 tc=0  Test Files  216 passed (216)       Tests  8512 passed (8512) 
- [x] 1~4. 개념 폴더 — 예제 5개 cmp 일치, concept.test 51개. 구현자가 바꾼 점: h3 6 정적 메서드 문장의 "(확인용 코드 8)"은 계획 내부 표기라 "확인용 코드로 … 실행하면 둘 다 true"로 풀어 씀, Set 쪽 `get add,iter` 순서 확인용 코드 추가, `Promise[Symbol.species] === Promise` 등 보충 확인용 코드. 메인이 본문을 읽고 1곳 수정: 흔한 오해 ①의 "count는 add가 두 번 올린 2가 아니라"(생성 중 this.count는 undefined라 2가 되지 않음 — 거짓)를 "add는 두 번 불렸지만(adds가 2) count는 본문의 this.count = 0이 덮은 0"으로.
- [x] 5. 순위·등록 — navigation 원본 76건 대비 N≥93 +1 스크립트 대조 true, 새 블록 93 / 103, ConceptPager 103 / 103, '객체' 배열 96·99, responsive toHaveCount(103).
- [x] 6. 연결 6페이지 — diff가 계획 문장과 related뿐(promise-static-methods 본문 6·19행 포함), 각 concept.test는 문장·related 단언 없음.
- [x] 7. 전체 검증(메인 수정 전) — lint 0·format 0·typecheck 0, `npm test` 217 files·8586 passed, test:build 797 passed, e2e navigation 16 passed·`-g "promise-map-set-subclass|Promise와 Map·Set의 상속|Promise 정적 메서드|홈 학습 순서 보기"` 18 passed. 메인 수정 뒤 vitest(새 폴더·result-tables) 373 passed, prettier 통과. 브라우저(dev 재시작): 학습 순서 93 / 103, 이웃 promise-static-methods·mutation-observer, 정리표 6행·결과 표 5행, 퀴즈 1 오답 피드백, 375px scrollWidth 375, 콘솔 오류 0, class-inheritance에 `id="필드-초기화-순서"` 있음, promise-static-methods 본문 6·19행 새 링크.
- Opus 명세 검토: Critical·High 0, Medium 3·Low 6 모두 반영 → M1 SpeciesConstructor의 TypeError 분기(species가 생성자가 아님, constructor가 객체가 아님)를 본문과 확인용 코드 2개로, M2 생성 중 `this.count`는 1씩 오르지 않고 NaN(확인용 코드 `NaN,NaN`), M3 "정리하면"을 이터러블이 항목을 낼 때로 좁히고 빈 이터러블 호출 0번 확인용 코드·필드 add는 "Set 생성자 안에서는"(goals[1] 문안 변경). L: "this의 add"를 "새 인스턴스의 add"로(summary·goals[0]·h3·정리표, summary 문안 변경), AddEntriesFromIterable 한 번, 예제 2 둘째 줄 증거를 "IsCallable 검사에 이르지 않음"으로 좁히고 getter 확인용 코드에 인수 없음·null, 예제 5 해설 "=== 비교", symbol 링크는 "well-known 심벌"로. 구현자가 simplifications 금지 문구에 예외를 둔 것은 메인이 문장을 "생성자가 아닌 값일 때"로 바꿔 예외를 지움. 재검증 vitest 4 files·2483 passed, lint·format·typecheck 0, test:build 797 passed, e2e 8 passed.
- critical-code-review: Critical·High 0, Medium·Low 0.
- 사용자 검토 반영 뒤 재검증: vitest 4 files·2486 passed, lint·format·typecheck 0, test:build 797 passed, e2e `-g` 6 passed.
- 사용자 재검토 반영 뒤 재검증: vitest(새 폴더·content-integrity·result-tables) 1723 passed, lint·format·typecheck 0, test:build 797 passed, e2e `-g` 6 passed.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(새 폴더 9개 파일, 연결 6페이지, 순위·등록 8개 파일, reviewedAt 2026-12-07).
- 달라진 점(변경 이력):
  - Opus 검토로 summary·goals[0]·goals[1] 문안을 바꿨다.
  - 사용자 검토 두 차례로 다음을 더하거나 고쳤다.
    - "덮어쓴" 정의를 도입 첫 문장에 두고, 값 재대입은 "다시 대입"으로 바꿨다.
    - 프로미스=IsPromise 문장과 thenable 예시를 넣었다.
    - 정리표 Promise.resolve 행의 주어를 채웠다.
    - 생성자 시그니처를 바꾼 `Fixed`의 TypeError와 private 필드 TypeError를 넣었다(사용자가 고른 선택 항목). private 필드 설명에 class-basics 링크를 걸고 related에 추가했다.
  - 확인용 코드는 계획의 8개보다 늘었다. SpeciesConstructor TypeError 분기, NaN 기록, 빈 이터러블, 인수 없음·null의 getter, Set 쪽 `get add,iter`, species 접근자, Fixed, private 필드를 더했고, 모두 concept.test가 sloppy·strict로 실행한다.

### 코드 리뷰
- 메인 구현 검증에서 흔한 오해 ①의 거짓 문장("add가 두 번 올린 2") 1건을 고쳤다.
- Opus 명세 검토 Medium 3·Low 6과 사용자 검토 7건(선택 2건 포함), 재검토 3건(선택 1건 포함)을 모두 반영했다.
- critical-code-review는 지적 0건이다.

### 후속 작업
- [ ] (선택) class-inheritance meta.ts:110의 "다루고, … 다루고" 반복 문장 다듬기

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 3에 전역 `adds` 카운터를 넣었다.
  - 처음 안은 "생성 중에는 덮어쓴 add를 아예 부르지 않는다" 모델(3C)도 같은 출력을 내서, "super 안에서 불린다"를 예제 단독으로 보이지 못했다(계획 Architect·Critic MEDIUM).
  - `adds`가 2이고 count가 0인 첫 줄(`2 0 2`)이 생성 중 호출과 본문의 재대입을 함께 보인다.
- [Claude 판단] catch·finally는 species가 아니라 "this의 then을 불러 그 결과를 돌려준다"로 설명하고 정리표 행을 나눴다(계획 Critic HIGH).
  - 명세에서 finally의 반환값은 `Invoke(promise, "then", …)`의 결과다. finally가 직접 고르는 SpeciesConstructor는 onFinally 결과를 감쌀 때만 쓴다.
  - `then`이 marker를 돌려주는 하위 클래스로 확인용 코드를 넣었다.
- [Claude 판단] 정적 메서드 서브클래싱은 두 페이지가 서로 미루던 것을 새 페이지가 확인용 코드(`MyP.all([])`·`MyP.race([])`)로 직접 받치게 했다. promise-static-methods 쪽 문장은 "하위 클래스로 부른 결과는 새 페이지에서"로 좁혔다(계획 Architect HIGH).
- [Claude 판단] "Map·Set 메서드는 species를 읽지 않는다"는 실행으로 보일 수 없는 부정 주장이다. ES2026판 명세에서 `%Symbol.species%`를 직접 읽는 곳(SpeciesConstructor·ArraySpeciesCreate)과 SpeciesConstructor 호출처 7곳을 검색해 판정했고, 문안을 고정하고 Note("should")는 인용하지 않았다.
- [Claude 판단] 흔한 오해 ①의 "count는 add가 두 번 올린 2"는 거짓이었다. 생성 중 `this.count`는 undefined라 `undefined + 1`이 NaN이다. 메인이 고쳤고, Opus 검토 뒤 NaN을 확인용 코드(`NaN,NaN`)로 본문에 밝혔다.
- 호출 시점 함정을 예제로, Promise.all을 한 문장과 링크로, await를 async-await 링크로(Consensus 뒤 재결정) 다룬 것, 선택 항목 Fixed·private 필드를 넣은 것은 사용자 결정이다.

#### 배경지식
- Set(iterable)·Map(iterable):
  - undefined·null이면 반환한다. 아니면 새 인스턴스에서 `add`·`set`을 한 번 Get하고 IsCallable이 아니면 TypeError를 던진다.
  - 그다음 GetIterator로 반복하며 항목마다 Call한다. Map은 AddEntriesFromIterable이 항목이 객체인지 검사한다.
  - Get은 새 인스턴스의 프로토타입 체인을 따르므로 하위 클래스가 재정의한 메서드가 먼저 찾아진다.
- 하위 클래스의 `super(items)`는 부모의 [[Construct]]를 부르므로 adder 호출은 SuperCall이 돌아오기 전이다. 인스턴스 필드(private 포함)는 그 뒤 InitializeInstanceElements에서 정의된다.
- Promise.prototype.then은 SpeciesConstructor(constructor를 읽고, undefined면 기본값, 객체면 Symbol.species, 생성자가 아니면 TypeError)로 C를 고르고 NewPromiseCapability(C)를 한다. NewPromiseCapability는 C가 넘겨받은 executor를 호출해 resolve·reject를 넘겨야 하고, 아니면 TypeError다. catch·finally는 this의 then을 부른다.
- PromiseResolve(C, x)는 IsPromise(x)이고 `Get(x, "constructor")`가 C와 SameValue면 x를 돌려준다. instanceof도 thenable 여부도 보지 않는다.

#### 확인 질문
1. 예제 3을 `console.log(c.count, c.size)`만으로 두면 왜 "add가 super() 안에서 불린다"의 증거가 되지 못하나?
   <details><summary>답</summary>"생성 중에는 덮어쓴 add를 부르지 않고 Set.prototype.add로만 넣는다" 모델(3C)도 count 0·size 2로 같은 출력을 낸다. 전역 `adds` 카운터가 2라는 것이 생성 중 호출을 보이고, count 0은 본문의 재대입을 보인다(계획 2절 모델 3C, content.mdx 예제 3).</details>
2. "catch·finally도 species로 결과를 만든다"고 쓰면 무엇이 틀리나?
   <details><summary>답</summary>둘은 this의 then을 불러(Invoke) 그 결과를 돌려준다. then을 덮어써 marker를 돌려주면 `u.catch(f) === marker`·`u.finally(f) === marker`가 모두 true다. finally의 SpeciesConstructor는 onFinally 결과를 PromiseResolve로 감쌀 때만 쓰인다(content.mdx catch·finally 절, 확인용 코드).</details>
3. `Promise.resolve(mp) === mp`가 false인데 `mp instanceof Promise`는 true다. 무엇을 비교하기 때문인가?
   <details><summary>답</summary>PromiseResolve는 instanceof가 아니라 `mp.constructor`(MyP)와 호출한 생성자(Promise)를 SameValue로 비교한다. `mp.constructor = Promise`로 바꾸면 true가 되는 것이 그 증거다. thenable처럼 프로미스가 아닌 값은 constructor가 같아도 그대로 돌려주지 않는다(content.mdx Promise.resolve 절).</details>
4. 필드로 둔 add와 private 필드 `#n`을 쓰는 add는 Set 생성자 안에서 각각 어떻게 되나?
   <details><summary>답</summary>둘 다 SuperCall 뒤에 정의된다. 필드 add는 생성 중 아직 없어서 Set.prototype.add가 쓰인다(호출 0, size 1). 프로토타입의 add가 `this.#n++`을 하면 #n이 아직 없어 `new Pv([1])`이 TypeError다(content.mdx 호출 시점 절).</details>
5. "Map·Set도 species로 파생 컬렉션을 만든다"를 왜 쓰지 않았나?
   <details><summary>답</summary>Map·Set에 species 접근자는 있지만 ES2026판 명세에서 그것을 읽는 Map·Set 메서드는 없다. SpeciesConstructor 호출처는 RegExp·ArrayBuffer·SharedArrayBuffer·Promise·TypedArraySpeciesCreate뿐이다. ES2025판 union 등도 `OrdinaryObjectCreate(%Set.prototype%)`로 결과를 만든다. 접근자 Note의 "should"를 인용하면 오해를 부른다(계획 2절 species 스캔).</details>
