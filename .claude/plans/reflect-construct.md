# Reflect.construct와 함수 프록시(reflect-construct) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-11
- 기준: `main` @ `1f11fe3`

## 0. 요약
- 목적: 로드맵 11의 4번 "Reflect.construct와 함수 프록시: Reflect.construct(F, [], G)로 만든 객체는 왜 F의 인스턴스가 아닐까" 페이지 `reflect-construct`를 추가한다(order 308, 72번째/112, ecmascript, objects). Reflect.construct가 target의 [[Construct]]를 newTarget과 함께 부르므로 실행되는 본문과 내부 슬롯은 target의 것이고, new.target은 newTarget이며, target이 새 객체를 만들 때 프로토타입을 newTarget의 prototype에서 읽는다(객체가 아니면 target이 정한 기본값)는 것과, 함수를 감싼 프록시의 apply·construct 트랩, 호출·new 가능 여부를 대상이 정한다는 것을 예제 6개와 표 2개로 보인다.
- 범위: 새 개념 폴더(예제 6, 퀴즈 6, 결과 표 6행, 역할 표 5행, 트랩 표 2행, 흔한 오해 4, 오답 모델 19), 미룸 문장 연결 6곳(proxy-reflect 본문·meta, new-operator meta, class-inheritance meta, array-subclass meta, promise-map-set-subclass 본문·meta)과 related(promise-map-set-subclass는 related를 고정한 concept.test도 갱신), 72번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: 규칙 문장의 조건 누락(프로토타입은 newTarget의 prototype이 객체일 때·기반 생성자가 만든 새 객체일 때, "F의 인스턴스가 아니다"는 G.prototype 체인에 F.prototype이 없을 때, 원시 값 return 무시는 기반 생성자만), "트랩이 있으면 호출·new할 수 있다", 순위 갱신 누락과 '객체' 검색 결과(제목에 '객체'가 있어 25개가 됨).
- 복잡도: 중간 · Consensus: 수행(명세 정확성이 최우선이고 규칙 문장의 조건·오답 모델 증거력이 결과를 좌우함). 1차 검토에서 Architect HIGH 2·MEDIUM 4, Critic HIGH 1·MEDIUM 5를 반영함(변경 이력)
- 미확정: 없음(array-subclass·promise-map-set-subclass 연결은 두 검토 모두 규칙상 가능하다고 보아 연결로 정함. 사용자가 원하지 않으면 작업 5에서 두 페이지만 뺀다)

## 1. 요구사항
- 로드맵 11의 4번(`.claude/plans/concept-roadmap-extras-11.md` 29·47행, 67~71행 "계획 때 확인할 것")을 새 개념 페이지로 쓴다.
  - `Reflect.construct(F, args, G)`에서 new.target이 G이고 프로토타입이 `G.prototype`이라 `instanceof F`가 false인 것
  - 내장 생성자(`Date`)로 만들면 내부 슬롯은 Date인데 메서드는 G.prototype에서 찾는 것
  - newTarget·target이 생성자가 아니면 TypeError
  - apply·construct 트랩, 호출할 수 없는 대상을 감싼 프록시는 호출할 수 없는 것, construct 트랩이 객체가 아닌 값을 돌려주면 TypeError
- 사용자 결정(2026-12-11): 제목은 가제 앞말에 "함수 프록시"를 더해 "Reflect.construct와 함수 프록시: Reflect.construct(F, [], G)로 만든 객체는 왜 F의 인스턴스가 아닐까".
- 로드맵 "계획 때 확인할 것"에 대한 결정
  - `Reflect.apply`: apply 트랩 안에서 기본 동작을 넘기는 함수로 쓰고(proxy-reflect의 `Reflect.get`과 같은 역할), 축 5에 확인 단계(IsCallable, 인수 목록은 유사 배열 객체) 한 문장과 확인용 코드를 둔다. proxy-reflect에서 "Reflect.apply는 새 페이지에서 다룬다"고 연결하므로 필요하다. `Function.prototype.apply`와의 차이는 다루지 않는다.
  - Date 결과의 슬롯·프로토타입 불일치: proxy-reflect 예제 3(프록시는 Date 프로토타입을 읽지만 슬롯이 없음)과 반대 방향으로 연결한다. realm·array-subclass의 "내부 슬롯" 설명은 링크하지 않는다(내부 슬롯 개념은 proxy-reflect 링크로 충분).
  - GetPrototypeFromConstructor의 기본값 분기: 넣는다(예제 4의 4번 줄). 규칙 문장 "프로토타입은 newTarget의 prototype"이 조건 없이 틀리지 않게 하려면 필요하다. 다른 realm의 기본값은 다루지 않는다.
  - 제목의 instanceof는 `type-checking` 링크(OrdinaryHasInstance가 체인에서 prototype을 찾는 것).
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외: 다른 트랩(get 트랩으로 함수 프록시의 prototype 읽기를 바꾸는 것 포함), bind로 만든 함수를 target·newTarget으로 쓰는 경우, 다른 realm, `Function.prototype.apply`와 `Reflect.apply`의 차이, 꼬리 호출, 성능, ES5식 내장 생성자 상속 패턴.

## 2. 사실과 추정
### 사실
- 명세(초안 = ES2027 초안 tc39.es/ecma262, ES2026 = tc39.es/ecma262/2026, 2026-12-11 받은 HTML로 대조). 아래 절은 두 판에서 단계 의미가 같고 변수 이름만 다르다(ES2026 argumentsList/thisArgument/constructor/O/P, 초안 args·argList/thisArg/ctor/obj/proxy). GetPrototypeFromConstructor는 초안에서 단계 배치가 바뀌었다(ES2026: proto가 객체가 아니면 realm 기본값으로 바꾸고 return, 초안: 객체이면 바로 return하고 아니면 realm 기본값, NOTE 위치도 단계 안으로). 의미는 같다.
  - Reflect.construct(28.1.2): IsConstructor(target)가 false면 TypeError → newTarget이 없으면 target → 있으면 IsConstructor(newTarget)가 false면 TypeError → CreateListFromArrayLike(인수 목록) → Construct(target, 목록, newTarget).
  - Reflect.apply(28.1.1): IsCallable(target)가 false면 TypeError → CreateListFromArrayLike → PrepareForTailCall → Call(target, thisArg, 목록).
  - CreateListFromArrayLike(7.3.19): 객체가 아니면 TypeError, LengthOfArrayLike로 길이를 읽고 인덱스 프로퍼티를 Get.
  - Construct(7.3.14): ctor.[[Construct]](목록, newTarget). NOTE: newTarget이 없으면 `new F(...argumentsList)`와 같다.
  - 보통 함수의 [[Construct]](10.2.2): kind가 base이면 OrdinaryCreateFromConstructor(newTarget, "%Object.prototype%")로 this 객체를 만들고, PrepareForOrdinaryCall(func, newTarget)(new.target이 newTarget), InitializeInstanceElements(thisArg, func)(func의 필드만), 본문 실행. 결과가 객체면 그 객체, base이면 thisArg.
  - OrdinaryCreateFromConstructor(10.1.13) → GetPrototypeFromConstructor(10.1.14): Get(ctor, "prototype")이 객체이면 그것, 아니면 GetFunctionRealm(ctor)의 realm에서 intrinsicDefaultProto(호출한 쪽이 정함: 보통 함수는 %Object.prototype%, Date는 %Date.prototype%).
  - Date(21.4.2.1): 값을 계산한 뒤 OrdinaryCreateFromConstructor(NewTarget, "%Date.prototype%", « [[DateValue]] »)로 객체를 만든다.
  - 프록시 [[Call]](10.5.12): 취소 확인 → GetMethod(handler, "apply")가 없으면 Call(target, …) → 있으면 Call(trap, handler, « target, thisArg, 인수 배열 »). NOTE(두 판 같은 문장): "A Proxy exotic object only has a [[Call]] internal method if the initial value of its [[ProxyTarget]] internal slot is an object that has a [[Call]] internal method."
  - 프록시 [[Construct]](10.5.13): 취소 확인 → construct 트랩이 없으면 Construct(target, …, newTarget) → 있으면 Call(trap, handler, « target, 인수 배열, newTarget »), 결과가 객체가 아니면 TypeError. NOTE 1(두 판 같음) [[Construct]]도 같은 조건, NOTE 2 "The result of [[Construct]] must be an Object."
  - ProxyCreate(10.5.15): [[Call]]·[[Construct]]를 뺀 내부 메서드를 정하고, IsCallable(target)이면 [[Call]], IsConstructor(target)이면 [[Construct]]를 둔다(규범 근거. 위 NOTE는 비규범).
  - typeof(13.5.3.1): 객체가 [[Call]]을 가지면 "function"(그 밖 "object", IsHTMLDDA 제외).
  - InstanceofOperator(13.10.2)·OrdinaryHasInstance(7.3.21): Symbol.hasInstance가 없으면 오른쪽의 prototype을 왼쪽의 체인에서 찾는다.
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, `'use strict';` 접두에도 6개 모두 같음): 부록 예제 출력과 오답 모델 출력.
- 탐침(Node vm, strict 접두에도 같음)
  - `new Proxy(class {}, {})`를 호출하면 TypeError, `typeof`는 `function`. 같은 클래스를 감싸고 apply 트랩이 `'trap'`을 돌려주면 호출 결과 `trap`.
  - `Reflect.apply(Math.max, null, [1, 3])` 3, `Reflect.apply(Math.max, null, { length: 2, 0: 1, 1: 3 })` 3, `Reflect.apply(Math.max, null)` TypeError, `Reflect.apply({}, null, [])` TypeError. 예제 5의 `p`에 `Reflect.apply(p, null, [5])`는 12.
  - 본문 실행 중의 프로토타입: `function F() { this.early = typeof this.hello; }`에서 `Reflect.construct(F, [], G).early`는 `function`(예제 1의 `b.early`로 넣음). 본문이 시작될 때 새 객체가 이미 `G.prototype`을 프로토타입으로 가진다.
  - 생성자 확인은 prototype 프로퍼티가 아니라 [[Construct]]를 본다: `const m = { f() {} }.f; m.prototype = {};`이면 `Reflect.construct(F, [], m)`은 TypeError(메서드 축약은 생성자가 아님).
  - 파생 클래스 생성자가 원시 값 5를 return하면 `new D()`는 TypeError(명세 ECMAScript 함수 [[Construct]]의 마지막 단계, new-operator meta simplifications도 같은 내용). 원시 값 return을 무시하는 것은 기반 생성자다.
  - construct 트랩이 newTarget을 저장하면 `Reflect.construct(p, [], G)`에서 `seen === G` true(예제 5의 3번 줄 `r.nt === G`로 넣음).
  - `function F() { return { custom: true }; }`이면 `Reflect.construct(F, [], K)`의 프로토타입은 `Object.prototype`(본문이 돌려준 객체), `function P() { return 5; }`이면 `Reflect.construct(P, [], K) instanceof K` true.
  - construct 트랩이 `Reflect.construct(t, a, nt)`로 넘기면 `class X extends fwd {}`의 `new X()`에서 트랩의 newTarget은 X이고 결과는 `instanceof X` true.
  - `function F() { this.k = 1; }`과 `H.prototype = null`이면 `Reflect.construct(F, [], H)`의 프로토타입은 `Object.prototype`(같은 규칙이 target 종류에 따라 다른 기본값을 쓴다).
  - 취소한 함수 프록시의 `typeof`는 `function`.
- 기존 서술(연결 대상)
  - `app/concepts/proxy-reflect/content.mdx:67` "이 페이지가 다루지 않는 것": 트랩 목록의 `apply`, `construct`와 "`Reflect.apply`와 `Reflect.construct`, 함수 프록시"를 다루지 않는다고 쓴다. `proxy-reflect/meta.ts:119` simplifications 3도 같다. related는 46~59행(12개).
  - `app/concepts/new-operator/meta.ts:107` simplifications 1 "Reflect.construct는 별도 개념입니다". `new-operator/concept.test.ts:167-170`은 Reflect.construct 탐침(단순화 근거)으로 문장을 고정하지 않는다.
  - `app/concepts/class-inheritance/meta.ts:111` "그 밖의 내장 객체 상속, mixin, `Reflect.construct`는 다루지 않습니다".
  - `app/concepts/array-subclass/meta.ts:106` "RegExp 같은 다른 내장 생성자의 상속과 species, Reflect.construct는 다루지 않습니다". `array-subclass/concept.test.ts:203`이 오답 모델 치환에 `Reflect.construct(Array, [], OldArr)`를 쓴다(문장 고정 아님).
  - `app/concepts/promise-map-set-subclass/meta.ts:85`·`content.mdx:136`이 "Reflect.construct"를 다루지 않는다고 쓴다. `promise-map-set-subclass/concept.test.ts:583-595`가 `concept.related`를 9개로 `toEqual` 고정한다.
  - `new-operator/content.mdx:44-46` new.target 절, `:48-56` 생성자가 아닌 함수, 예제 3(원시 값 return 무시). `class-inheritance/content.mdx:18`(super()가 newTarget을 넘기고 객체의 프로토타입이 newTarget의 prototype), `:50`(new.target). `typeof-operator/content.mdx:48`([[Call]]이면 function). `type-checking`(302)이 instanceof와 `Object.prototype.toString` 태그를 다룬다. `proxy-reflect/content.mdx:29-31`(Date 슬롯과 프록시, 예제 3).
  - 다른 개념의 concept.test가 위 문장을 고정하는 곳은 없다(grep `Reflect.construct|Reflect.apply|함수 프록시` 결과는 위 두 곳뿐). related를 고정하는 곳은 promise-map-set-subclass 하나다(proxy-reflect·new-operator·class-inheritance·array-subclass는 고정하지 않음, Architect 확인).
  - proxy-reflect는 get·set·has·ownKeys 트랩만 다루고 나머지 트랩은 다루지 않는다(`proxy-reflect/content.mdx:67`). 저장소 meta는 error-handling을 "try/catch/finally 개념"으로 가리킨다(55곳). simplifications가 개념 이름으로 가리키면 그 slug를 related에 더한다(`docs/content-guide.md:238`).
- 순서와 순위: order 308 앞 개념 71개(proxy-reflect 307이 71번째), 다음 set-prototype-of 309. 새 순위 72 / 112. `tests/e2e/navigation.spec.ts`의 proxy-reflect 블록(785행 "71 / 111", 다음 href SET_PROTOTYPE_OF_PATH)과 set-prototype-of 블록(799행 "72 / 111", 이전 href PROXY_REFLECT_PATH)을 고친다. '객체' 검색은 제목·summary·tags를 본다(`app/lib/concepts.ts:96-98`). 제목에 '객체'가 있으므로 '객체' 순위 배열(navigation.spec 143-167행)에 '72'가 들어가고 73 이상 7개('73','76','78','93','94','103','107')가 +1, 개수 24→25(136·179행). 111을 고정한 곳: navigation.spec·`app/lib/concepts.test.ts`·`ConceptPager.test.tsx`·responsive.spec·build-output.test(1f11fe3과 같은 위치).
- 장 순서: 예제는 함수·new.target(160)·클래스와 필드(230·240)·Date(277)·`Object.prototype.toString`(302)·Proxy·Reflect(307)·`Object.getPrototypeOf`(170)·화살표 함수(250)·조건 연산자·유사 배열 객체(274)·`e.constructor.name`과 try…catch(예외 처리 470은 뒤 순서, proxy-reflect와 같이 simplifications에 밝힘)만 쓴다. spread(320)·for…of(310)·`Object.setPrototypeOf`(set-prototype-of 309)·JSON(420)은 예제·본문·확인용 코드에 쓰지 않는다(모델 1D의 `Object.setPrototypeOf`는 concept.test 안에만 두고 본문은 "만든 뒤 프로토타입만 바꾼다"로 쓴다).
- 선례: 1f11fe3(lazy-quantifiers)·ccd5b46(parseint-radix)과 같은 종류의 변경.
### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(lazy-quantifiers와 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·역할 표·트랩 표, JSX rows.map), examples/*.js 6개, concept.test.ts. 시뮬레이터 없음(로드맵 "표 + 퀴즈").
- 설명의 축(동작 원리 h3)
  1. Reflect.construct는 [[Construct]]를 직접 부른다: `new F(인수)`가 부르는 내부 메서드를 함수로 부르고, 세 번째 인수로 newTarget을 따로 줄 수 있다(생략하면 target). target과 newTarget이 생성자([[Construct]]를 가진 값, new-operator 링크)인지 확인하고(prototype 프로퍼티가 있어도 메서드 축약은 생성자가 아니라 TypeError, 확인용 코드. 예제 3만으로는 "newTarget에 객체 prototype이 없어서"라는 모델이 남으므로 이 확인용 코드와 예제 4의 4번 줄로 배제), 인수 목록은 유사 배열 객체(array-like-objects 링크)에서 읽는다. 예제 3.
  2. 본문은 target이, new.target과 프로토타입은 newTarget이 정한다: 기반 생성자(함수 선언·표현식, extends가 없는 클래스)의 [[Construct]]는 newTarget의 prototype을 프로토타입으로 한 새 객체를 먼저 만들고, new.target을 newTarget으로 둔 채 target의 본문을 실행한다. newTarget의 본문은 실행되지 않는다. 순서의 근거는 예제 1의 `b.early`(본문 안에서 이미 `G.prototype`의 `hello`가 보임, 모델 1E 배제). 그래서 F와 G가 서로 관계없는 함수이면 결과는 F의 본문이 채운 객체인데 `instanceof F`가 false다(instanceof는 F.prototype을 체인에서 찾음, type-checking 링크). 조건: 본문이 객체를 return하면 그 객체가 결과(new-operator 링크, 확인용 코드). 예제 1.
  3. 클래스 상속에서 본 경로: `new D()`의 기본 생성자가 super()로 B에 newTarget D를 넘기는 것(class-inheritance 링크)과 `Reflect.construct(B, [], D)`는 B 안의 new.target·프로토타입이 같다. 다른 점은 D의 생성자가 실행되지 않아 D의 필드가 없다는 것. 파생 클래스를 target으로 하면 그 [[Construct]]는 객체를 직접 만들지 않고 super()로 받는다(simplifications 4). newTarget.prototype에서 시작하는 프로토타입 체인에 F.prototype이 있으면 `instanceof F`는 true다(제목 결과의 조건). 예제 2.
  4. 내장 생성자: 슬롯은 target, 프로토타입은 newTarget: Date는 newTarget의 prototype으로 `[[DateValue]]` 슬롯을 가진 객체를 만든다. 그래서 `Date.prototype.getTime.call(d)`는 되는데 `d.getTime`은 없다. 반대로 G로 만들고 newTarget을 Date로 하면 `instanceof Date`가 true인데 `[[DateValue]]` 슬롯이 없는 객체다("보통 객체"라고 쓰지 않는다. Date 인스턴스도 명세상 ordinary object). proxy-reflect 예제 3(프록시는 Date의 메서드를 읽지만 슬롯이 없음)과 반대 방향이다. newTarget의 prototype이 객체가 아니면 target이 정한 기본 프로토타입(Date면 Date.prototype, 보통 함수면 Object.prototype)을 쓴다. 예제 4.
  5. 함수를 감싼 프록시의 apply·construct 트랩: [[Call]]은 apply 트랩(target, thisArg, 인수 배열), [[Construct]]는 construct 트랩(target, 인수 배열, newTarget)을 부른다. `p.call(…)`도 결국 p의 [[Call]]이라 트랩을 거친다. `new p()`의 newTarget은 프록시 자신, `Reflect.construct(p, 인수 목록, G)`이면 G(예제 5 2·3번 줄이 둘 다 true). Reflect.apply는 [[Call]]을 부르는 함수이고, 대상이 호출할 수 없거나 인수 목록이 객체가 아니면 TypeError(확인용 코드), 유사 배열 객체도 받는다. 트랩 표. 예제 5.
  6. 호출·new 가능 여부는 대상이 정한다: ProxyCreate는 대상이 호출 가능할 때만 [[Call]]을, 생성자일 때만 [[Construct]]를 둔다(규범 단계, NOTE는 비규범이라고 밝힘). 그래서 `{}`를 감싼 프록시는 apply 트랩이 있어도 `typeof`가 object이고 호출하면 TypeError, 화살표 함수를 감싼 프록시는 construct 트랩이 있어도 `new`가 TypeError이고 트랩은 불리지 않는다. 클래스는 [[Call]]을 가지므로(호출하면 TypeError를 던지는 [[Call]]) 클래스를 감싼 프록시는 호출할 수 있는 값이고, apply 트랩이 있으면 그 결과를 돌려준다(확인용 코드). construct 트랩이 객체가 아닌 값을 돌려주면 TypeError다. 함수 선언·표현식으로 만든 기반 생성자가 원시 값을 return하면 무시되는 것(new-operator 예제 3)과 다르다(파생 클래스 생성자의 원시 값 return은 TypeError라 대비 대상에서 뺀다). 예제 6.
  7. 이 페이지가 다루지 않는 것(본문 절).
- 역할 표(tables.ts roleRows 5행): 항목 / 정하는 쪽 / 근거 예제.
  - 실행되는 본문과 필드 초기화 → target(예제 1 `G body` 미출력, 예제 2 `d2.y` undefined)
  - new.target → newTarget(예제 1 `F G function`의 `G`, 예제 2 `D D`)
  - 새 객체의 프로토타입(기반 생성자·내장 생성자가 새 객체를 만들 때) → newTarget의 prototype, 객체가 아니면 target 종류의 기본 프로토타입(예제 1·4)
  - 내부 슬롯 → target(예제 4 `[object Date] 0`, `[object Object]`)
  - 결과 값 → target의 [[Construct]]: 본문이 돌려준 객체가 있으면 그 객체, 프록시면 construct 트랩의 결과(예제 5, 확인용 코드)
- 트랩 표(tables.ts trapRows 2행): 연산 / 내부 메서드 / 트랩과 받는 인수 / 같은 내부 메서드를 부르는 Reflect 함수 / 프록시가 이 내부 메서드를 갖는 조건.
  - `p(…)`, `p.call(…)` → [[Call]] → apply(target, thisArg, 인수 배열) → Reflect.apply → 대상이 호출 가능
  - `new p(…)`, `Reflect.construct(p, …)` → [[Construct]] → construct(target, 인수 배열, newTarget) → Reflect.construct → 대상이 생성자
- 표현 원칙
  - "프로토타입은 newTarget이 정한다"는 항상 조건과 함께 쓴다: target의 [[Construct]]가 새 객체를 만들 때 newTarget의 prototype을 읽는다. 객체가 아니면 기본 프로토타입. 새 객체를 직접 만드는 것은 기반 생성자·내장 생성자이고 파생 클래스는 super()로 받는다. 결과가 그 새 객체가 아닐 수 있다(본문이 객체 return, 프록시 트랩).
  - "F의 인스턴스가 아니다"는 "newTarget.prototype에서 시작하는 체인에 F.prototype이 없으면"으로 한정한다(예제 2 반례). 첫 문장·summary·goals도 같다.
  - 원시 값 return 대비는 "함수 선언·표현식으로 만든 기반 생성자"로 한정한다(축 6, 흔한 오해 4).
  - 매개변수 이름 args·argumentsList는 판마다 다르므로 산문·summary·goals에서 "인수 목록"으로 쓴다. target·newTarget은 두 판 공통이라 쓸 수 있다. 예제 코드의 트랩 매개변수 이름(args)은 코드라 그대로 둔다.
  - "Reflect.construct(F, args, G)는 new G()와 같다", "세 번째 인수는 프로토타입만 바꾼다"를 사실로 쓰지 않는다(Callout 제목·모델 이름으로만).
  - 호출·new 가능 여부는 "대상이 [[Call]]·[[Construct]]를 가졌는지"로 쓴다. "대상이 함수인지"로 쓰지 않는다(화살표 함수는 함수지만 생성자가 아님, 클래스는 [[Call]]을 가짐).
  - 엔진 내부 구현으로 쓰지 않는다. 내부 슬롯·내부 메서드는 명세의 객체 모델(simplifications).
  - 명세 판 차이는 변수 이름뿐이므로 변수 이름과 절 번호를 본문에 쓰지 않는다. 연산 이름(Construct, OrdinaryCreateFromConstructor, GetPrototypeFromConstructor, ProxyCreate, IsConstructor, IsCallable, CreateListFromArrayLike)은 두 판 공통이라 쓸 수 있다. 인용은 두 판 같은 문장(프록시 [[Call]]·[[Construct]] NOTE)만, 비규범임을 밝히고 ProxyCreate 단계를 함께 쓴다.
  - 확인용 코드는 concept.test와 1:1.
  - 출력 줄 설명은 "N번 줄은 출력의 N번째 줄"(lazy-quantifiers 결과와 이유 도입 문장).
- 버린 대안
  - 시뮬레이터: 로드맵 "표 + 퀴즈", 상태가 단계마다 바뀌는 개념이 아니다.
  - Reflect.apply를 별도 예제로: 범위가 넓어지고(Function.prototype.apply 비교) 로드맵 핵심이 아니다.
  - Array로 내장 생성자 예: Array 생성자의 길이 처리와 exotic 객체가 섞여 슬롯·프로토타입 분리가 흐려진다. Date는 proxy-reflect 예제 3과 짝이 된다.
  - proxy-reflect의 연산과 트랩 대응 표에 행 추가: 그 페이지 범위를 넓히는 변경이라 하지 않고 새 페이지에 작은 트랩 표를 둔다.

## 4. 변경 파일
- 추가: `app/concepts/reflect-construct/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 6개, concept.test.ts)
- 수정(연결)
  - `proxy-reflect/content.mdx:67`: 트랩 목록에서 `apply`, `construct`를 빼고 "`Reflect.apply`와 `Reflect.construct`, 함수 프록시, "를 뺀다. 그 문장 바로 뒤에 "함수를 감싼 프록시의 `apply`·`construct` 트랩과 `Reflect.apply`·`Reflect.construct`는 [Reflect.construct와 함수 프록시](/concepts/reflect-construct)에서 다룹니다."를 넣는다. 다음 문장("`getOwnPropertyDescriptor`와 …")의 지시어 확인.
  - `proxy-reflect/meta.ts:119`: 같은 목록을 빼고 문장 끝에 "apply·construct 트랩과 Reflect.apply·Reflect.construct, 함수 프록시는 Reflect.construct와 함수 프록시 개념에서 다룹니다."를 더한다. related 끝에 'reflect-construct'.
  - `new-operator/meta.ts:107`: "Reflect.construct는 별도 개념입니다" → "Reflect.construct는 Reflect.construct와 함수 프록시 개념에서 다룹니다". related 끝에 'reflect-construct'.
  - `class-inheritance/meta.ts:111`: "그 밖의 내장 객체 상속, mixin, `Reflect.construct`는 다루지 않습니다" → "그 밖의 내장 객체 상속과 mixin은 다루지 않고, `Reflect.construct`는 Reflect.construct와 함수 프록시 개념에서 다룹니다". related 끝에 'reflect-construct'.
  - `array-subclass/meta.ts:106`: "RegExp 같은 다른 내장 생성자의 상속과 species, Reflect.construct는 다루지 않습니다" → "RegExp 같은 다른 내장 생성자의 상속과 species는 다루지 않고, Reflect.construct는 Reflect.construct와 함수 프록시 개념에서 다룹니다". related 끝에 'reflect-construct'.
  - `promise-map-set-subclass/meta.ts:85`: 목록에서 "Reflect.construct, "를 빼고 문장 끝에 "Reflect.construct는 Reflect.construct와 함수 프록시 개념에서 다룹니다."를 더한다. `content.mdx:136`: 목록에서 "`Reflect.construct`, "를 빼고 그 문장 바로 뒤에 "`Reflect.construct`는 [Reflect.construct와 함수 프록시](/concepts/reflect-construct)에서 다룹니다."를 넣는다. related 끝에 'reflect-construct', `concept.test.ts:583-595`의 related 단언을 10개로 갱신(테스트 이름 "9개" → "10개"). 연결 문장은 Array·Promise에 대한 주장을 더하지 않는다.
- 수정(순위·등록): navigation.spec.ts(N≥72 +1, 111→112, 새 블록 72(이전 proxy-reflect, 다음 set-prototype-of), proxy-reflect 블록 다음 href·set-prototype-of 블록 이전 href, '객체' 순위 배열에 '72' 추가와 73 이상 +1, 개수 25), helpers.ts(REFLECT_CONSTRUCT_PATH), responsive.spec.ts(111→112, 가로 스크롤 케이스, region "예제 결과 표"), a11y.spec.ts(케이스 'Reflect.construct와 함수 프록시'), app/lib/concepts.test.ts(111→112), ConceptPager.test.tsx(112), content-guide.md(e2e 목록 끝에 `reflect-construct`), build-output.test.ts(describe: "예제 결과 표"·"역할 표"·"트랩 표" region, details 6개)
- finalize 때: 로드맵 11 문서 4번 행 대기→완료, 제목 변경 기록, 진행 기록.
- 변경하지 않음: 공통 코드, 연결 문장 밖의 다른 개념 본문·예제, promise-map-set-subclass의 related 단언 밖의 concept.test, type-checking·typeof-operator·realm·set-prototype-of.

## 5. 위험 요소
- 프로토타입 규칙 무조건화 → 표현 원칙, 예제 4의 4번 줄, 역할 표 3·5행, 확인용 코드(본문 객체 return), 모델 4C
- "F의 인스턴스가 아니다" 일반화 → 예제 2 2번 줄(`d2 instanceof B` true), 축 3, 표현 원칙
- "new G()와 같다" → 예제 1(`G body` 미출력, `b.by`는 G), 예제 2(`d2.y` undefined), 모델 1B·2A, 흔한 오해 1
- "세 번째 인수는 프로토타입만 바꾼다" → 예제 1 1번 줄, 모델 1C·1D, 흔한 오해 2
- 슬롯과 프로토타입 혼동 → 예제 4, 모델 4A·4B
- "트랩이 있으면 호출·new 가능" → 예제 6, 모델 6A, 흔한 오해 3
- construct 트랩 원시 값을 new 규칙과 같게 → 예제 6 5번 줄, 모델 6B, 흔한 오해 4(new-operator 예제 3 링크)
- "p.call은 트랩을 거치지 않는다" → 예제 5 1번 줄, 모델 5A
- newTarget 비교를 name으로 하면 프록시가 대상의 name을 돌려줘 구별 못 함 → 예제 5는 `newTarget === p`로 비교(탐침에서 `nt.name`이 대상 이름 K를 돌려줌)
- 판 차이(변수 이름·GetPrototypeFromConstructor 단계 배치) → 표현 원칙, 금지 패턴 `/argumentsList|thisArgument|intrinsicDefaultProto/`
- 장 순서(setPrototypeOf 309, spread 320) → 2절 장 순서, 금지 패턴 `/setPrototypeOf|\.\.\.args|for \(const/`(산문·예제)
- 순서 주장("새 객체를 먼저 만들고 본문 실행")의 증거 → 예제 1의 `b.early`, 모델 1E
- 예제 5의 newTarget 주장 → 2·3번 줄이 `o.nt === p`·`r.nt === G`(모델 5B 배제)
- 퀴즈의 멈춤 줄 번호 기준 → 코드 줄 번호로 통일, concept.test 대조
- simplifications가 가리키는 개념이 그 하위 주제를 실제로 다루는지(다른 트랩은 proxy-reflect가 다루지 않음) → simplifications 2, content-guide 238행
- related 고정 테스트(promise-map-set-subclass) → 작업 5
- 끼운 문장 뒤 지시어(proxy-reflect 67행 등 연결 문장) → 작업 5 완료 조건
- 순위·'객체' 갱신 누락 → 작업 4 스크립트 대조
- 표 칸 `<`·백틱 → tables.ts + rows.map, 칸에 백틱 금지
- MDX JSX 문자열 따옴표·meta.ts 작은따옴표 안 작은따옴표 → 큰따옴표 문자열, prettier --check, test:build

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "reflect-construct|Reflect.construct와 함수 프록시|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/reflect-construct`: 학습 순서 72 / 112, 이전 proxy-reflect, 다음 set-prototype-of
  2. 결과 표 6행·역할 표 5행·트랩 표 2행, 칸에 백틱이 보이지 않는다
  3. 예제 1 퀴즈 오답·정답 피드백
  4. 375px 문서 가로 스크롤 없음, 콘솔 오류 0
  5. proxy-reflect의 다음, set-prototype-of의 이전이 새 페이지. proxy-reflect 67행 새 링크 문장
  6. 홈 '객체' 검색 25개, 72번째 카드가 새 페이지

## 7. 미확정 사항
- 없음. array-subclass·promise-map-set-subclass 연결은 두 페이지의 Reflect.construct가 "내장 생성자를 target, 하위 클래스를 newTarget"으로 두는 같은 구조이고 새 페이지가 그 구조를 Date로 보이므로 연결한다(Architect·Critic 모두 규칙상 가능으로 판단). 사용자가 원하지 않으면 작업 5에서 두 페이지만 빼면 되고 다른 단계에는 영향이 없다.

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 6개(부록 원문 그대로), meta.ts, route.tsx, tables.ts
- meta
  - slug `reflect-construct`, category `objects`, order 308, reviewedAt null
  - title: "Reflect.construct와 함수 프록시: Reflect.construct(F, [], G)로 만든 객체는 왜 F의 인스턴스가 아닐까"
  - summary(155자, `[...s].length`로 측정): "Reflect.construct(F, 인수 목록, G)는 F의 본문을 new.target이 G인 채로 실행하고 새 객체의 프로토타입을 G.prototype에서 읽습니다. 함수 프록시의 apply·construct 트랩과, 호출·new 가능 여부를 대상이 정하는 것도 확인합니다." (단정하는 것은 "읽는다"까지이고, 결과의 프로토타입이 언제나 G.prototype이라고 쓰지 않는다)
  - tags: 'Reflect.construct', 'Reflect.apply', 'new.target', 'newTarget', '[[Construct]]', '[[Call]]', 'apply 트랩', 'construct 트랩', '함수 프록시', 'Proxy', 'instanceof', 'GetPrototypeFromConstructor', '내부 슬롯'
  - goals(백틱 없음)
    1. "Reflect.construct가 target의 [[Construct]]를 인수 목록, newTarget과 함께 부르며, 실행되는 본문은 target의 것이고 new.target은 newTarget이라는 것을 설명할 수 있다."
    2. "target이 새 객체를 만들 때 newTarget의 prototype을 프로토타입으로 쓰므로 결과가 F의 인스턴스가 아닌 경우와, newTarget.prototype에서 시작하는 프로토타입 체인에 F.prototype이 있어 인스턴스인 경우를 구별할 수 있다."
    3. "Date 같은 내장 생성자를 target으로 하면 내부 슬롯은 target이, 프로토타입은 newTarget이 정해 둘이 어긋날 수 있고, newTarget의 prototype이 객체가 아니면 target이 정한 기본 프로토타입이 쓰인다는 것을 예측할 수 있다."
    4. "target이나 newTarget이 생성자가 아니거나 인수 목록이 객체가 아니면 Reflect.construct가 TypeError를 던진다는 것을 예측할 수 있다."
    5. "함수를 감싼 프록시에서 apply·construct 트랩이 가로채는 연산과 받는 인수, 프록시를 호출하거나 new할 수 있는지는 트랩이 아니라 대상이 정한다는 것, construct 트랩이 객체가 아닌 값을 돌려주면 TypeError라는 것을 설명할 수 있다."
  - prerequisites: new-operator('new 연산자'), class-inheritance('클래스 상속과 super'), proxy-reflect('Proxy와 Reflect'), type-checking('타입 확인 방법'), date('Date')
  - related: new-operator, class-inheritance, proxy-reflect, type-checking, typeof-operator, arrow-functions, array-like-objects, date, prototype-chain, array-subclass, promise-map-set-subclass, realm, error-handling(simplifications가 개념 이름으로 가리키는 뒤 순서 개념 둘 포함)
  - examples: reflect-construct, class-target, not-constructor, builtin-date, function-proxy, callable(runtime ecmascript, expectedOutput은 부록 값)
  - simplifications(평문, 백틱 없음)
    1. 실행: "예제는 Node 24의 vm에서 strict mode가 아닌 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 예제의 try…catch는 try/catch/finally 개념에서 다룹니다."
    2. 범위: "이 페이지의 트랩은 apply와 construct입니다. get·set·has·ownKeys 트랩은 Proxy와 Reflect 개념에서 다루고, 그 밖의 트랩은 다루지 않습니다. 함수 프록시의 get 트랩으로 prototype 읽기를 바꾸는 경우, bind로 만든 함수를 target이나 newTarget으로 쓰는 경우, Reflect.apply와 Function.prototype.apply의 차이, 꼬리 호출은 다루지 않습니다."
    3. realm: "newTarget의 prototype이 객체가 아닐 때 쓰는 기본 프로토타입은 명세상 newTarget의 realm에서 가져옵니다. 예제는 모두 한 realm에서 실행하므로 이 경우를 구별하지 않으며, 다른 realm의 newTarget은 다루지 않습니다. realm은 realm 개념에서 다룹니다."
    4. 결과 값: "결과가 target이 만든 새 객체라는 설명은 target이 기반 생성자이거나 내장 생성자이고 본문이 다른 객체를 돌려주지 않는 경우입니다. 본문이 객체를 return하면 그 객체가 결과라는 것은 new 연산자 개념에서 다룹니다. target이 파생 클래스이면 자기 [[Construct]]에서 객체를 만들지 않고 super()가 newTarget을 그대로 부모에게 넘기며, 이것은 클래스 상속과 super 개념에서 다룹니다."
    5. 내부 슬롯: "내부 메서드([[Call]], [[Construct]])와 내부 슬롯([[DateValue]])은 명세의 객체 모델이며 엔진의 저장 방식이 아닙니다. instanceof는 Symbol.hasInstance를 정의하지 않은 생성자의 경우만 쓰며, instanceof의 규칙은 타입 확인 방법 개념에서 다룹니다."
    6. 명세: "명세 링크는 현재 초안(tc39.es/ecma262)을 가리킵니다. 영어 인용은 초안과 ES2026판에서 문장이 같은 것만 쓰고, 알고리즘 단계는 판마다 변수 이름이 달라 풀어 썼습니다."
  - references: Reflect.construct·Reflect.apply·Construct·OrdinaryCreateFromConstructor·GetPrototypeFromConstructor·ECMAScript 함수 [[Construct]]·프록시 [[Call]]·프록시 [[Construct]]·ProxyCreate·Date 생성자(앵커 `sec-date`)·OrdinaryHasInstance(앵커는 초안 HTML에서 확인: `sec-reflect.construct`, `sec-reflect.apply`, `sec-construct`, `sec-ordinarycreatefromconstructor`, `sec-getprototypefromconstructor`, `sec-ecmascript-function-objects-construct-argumentslist-newtarget`, `sec-proxy-object-internal-methods-and-internal-slots-call-thisargument-argumentslist`, `sec-proxy-object-internal-methods-and-internal-slots-construct-argumentslist-newtarget`, `sec-proxycreate`, `sec-date`, `sec-ordinaryhasinstance`), MDN en-US Reflect.construct·handler.apply·handler.construct·new.target(존재 확인)
- tables.ts
  - resultRows 6행: 예제 제목과 expectedOutput을 ' / '로 이은 값
    - 예제 1: 본문은 F, new.target과 프로토타입은 G
    - 예제 2: 클래스 상속과 같은 경로
    - 예제 3: 생성자 확인과 인수 목록
    - 예제 4: 슬롯은 target, 프로토타입은 newTarget
    - 예제 5: apply 트랩과 construct 트랩
    - 예제 6: 호출과 new 가능 여부는 대상이 정한다
  - roleRows 5행, trapRows 2행(3절).
- 완료 조건: `npx vitest run tests/examples.test.ts` 통과, 예제가 부록과 바이트 일치.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~7. 역할 표는 축 4 끝, 트랩 표는 축 5.
- 첫 문장: "서로 관계없는 두 함수 `F`와 `G`에서 `Reflect.construct(F, [], G)`는 `F`의 본문을 실행해 객체를 만드는데, 그 객체는 `F`의 인스턴스가 아니라 `G`의 인스턴스입니다." 이어서 세 질문(어느 본문이 실행되는가, 새 객체의 프로토타입과 new.target은 무엇인가, 함수를 감싼 프록시에서 이 연산을 누가 받는가)으로 페이지를 소개한다. 첫 문단에 `*` 없음.
- 퀴즈 6개(정답 위치 1·0·3·2·0·1): 부록 "퀴즈"
- 결과와 이유: 도입(lazy-quantifiers와 같은 문장), 결과 표, 예제별 단락.
- 흔한 오해 Callout 4개
  1. "Reflect.construct(F, args, G)는 new G(args)와 같다": 예제 1·2, 모델 1B·2A
  2. "세 번째 인수는 결과 객체의 프로토타입만 바꾼다": 예제 1 1번 줄(`F G function`), 모델 1C·1D·1E
  3. "프록시에 트랩이 있으면 그 연산을 할 수 있다": 예제 6, 모델 6A
  4. "construct 트랩도 생성자 함수처럼 원시 값을 돌려주면 무시한다": 예제 6 5번 줄, 모델 6B, new-operator 예제 3 링크. 대비 대상은 함수 선언·표현식으로 만든 기반 생성자로 한정한다.
- 확인용 코드(본문, concept.test와 1:1): 클래스를 감싼 프록시 호출 TypeError와 apply 트랩 결과 `trap`, `Reflect.apply(p, null, [5])` 12, `Reflect.apply({}, null, [])`·`Reflect.apply(Math.max, null)` TypeError, `Reflect.apply(Math.max, null, { length: 2, 0: 1, 1: 3 })` 3, 객체를 return하는 F의 `Reflect.construct(F, [], K)` 프로토타입이 `Object.prototype`, `H.prototype = null`일 때 보통 함수 target의 프로토타입이 `Object.prototype`, prototype을 붙인 메서드 축약 함수를 newTarget으로 주면 TypeError.
- 결과와 이유·퀴즈에서 "멈춤"은 코드 줄 번호로 쓴다("(N번 줄에서 TypeError로 멈춤)", dom-exception 퀴즈와 같은 관례). 출력 줄은 "출력 N번째 줄"로 써서 구별한다.
- 완료 조건: 본문의 모든 결과 주장이 예제 출력·모델 실행·탐침 가운데 하나로 뒷받침된다. `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과. `npm run build`로 MDX 컴파일 확인.

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 탐침(`Reflect.construct(F, [], G)`가 `instanceof F` false·`instanceof G` true).
- 오답 모델 19개(부록 정의) 치환 실행, 치환 횟수 단언, 부록 값과 대조, 퀴즈 오답 칸이 모델 출력과 같은지. 3A는 이름 비교가 아니라 IsConstructor 판정(`Reflect.construct(function () {}, [], t)`가 TypeError인지)으로 target만 확인하고 newTarget 자리에는 확인 없이 prototype 프로퍼티가 없는 생성자 대용(`const u = function () {}; u.prototype = undefined;`, 결과 프로토타입이 Object.prototype인 것을 계획 때 확인)을 넘긴다. 멈춤 줄은 코드 줄 번호로 대조한다.
- 퀴즈 choices·answer.
- 역할 표·트랩 표 각 행의 근거 실행(근거 예제 출력 줄 또는 탐침).
- 탐침: 2절 탐침 전부, 본문 확인용 코드 1:1, 인용문이 두 판 공통 문장인지(초안·ES2026 HTML 대조 결과를 문자열로 고정).
- 금지 패턴(mdx·simplifications·goals·summary, Callout title 속성은 지우고 검사): `/테스트/`, `/\beval\b/`, `/argumentsList|thisArgument|intrinsicDefaultProto/`, `/Reflect\.construct\(target, args/`, `/setPrototypeOf/`, `/\.\.\.args/`, `/메모리에|엔진이 저장/`, `/보통 객체/`, `/예외 처리 개념/`. 산문 맨 `<` 없음, 첫 문단 `*` 없음.
- 메타(summary 160자 이하, reviewedAt 값은 단언하지 않음)와 연결 단언(proxy-reflect 67행 새 문장, meta 119행, new-operator·class-inheritance·array-subclass·promise-map-set-subclass 문장, related).
- 완료 조건: `npx vitest run app/concepts/reflect-construct` 통과.

### 4. 순위·등록
- 1f11fe3과 같은 종류.
- 완료 조건
  - 순위 파일에 `/ 111`·`111번째`·`toHaveCount(111)`·`toBe(111)` 0건(마지막 카드 `112번째`)
  - navigation `학습 순서 N`이 원본 N≥72만 +1(스크립트 대조, N≤71 그대로). 새 블록 72(이전 proxy-reflect, 다음 set-prototype-of). proxy-reflect 블록의 다음 href와 set-prototype-of 블록의 이전 href가 새 slug.
  - '객체' 순위 배열 71 이하 그대로, '72' 추가, 73 이상 7개 +1(마지막 '108'), 개수 25(두 곳)
  - ConceptPager `112 / 112`, concepts.test 112, hoisting 21 그대로
  - helpers.ts `REFLECT_CONSTRUCT_PATH`, a11y 케이스 'Reflect.construct와 함수 프록시', responsive 가로 스크롤 케이스, content-guide e2e 목록, build-output describe

### 5. 연결
- 4절 연결 문장과 related, promise-map-set-subclass concept.test의 related 단언
- 완료 조건: `npx vitest run app/concepts/proxy-reflect app/concepts/new-operator app/concepts/class-inheritance app/concepts/array-subclass app/concepts/promise-map-set-subclass tests/content-integrity.test.ts` 통과, diff가 4절 문장·related뿐, 수정한 문장 바로 뒤 문장의 지시어가 여전히 맞다.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 6항목.

## 9. 추가 개선 후보
- new-operator meta 107행 "새 객체의 프로토타입은 명세상 newTarget의 prototype 프로퍼티로 정해집니다"는 prototype이 객체가 아닐 때의 기본값 분기를 밝히지 않는다(이번 연결 문장 밖이라 고치지 않음).
- bind로 만든 함수의 [[Construct]]가 newTarget을 바꾸는 규칙, 함수 프록시의 get 트랩으로 prototype 읽기를 바꾸는 경우.

## 변경 이력
- 2026-12-11 (계획 검토): Architect·Critic 독립 검토 반영 — summary 180자를 155자로 줄이고 프로토타입 주장을 "G.prototype에서 읽는다"로 한정(두 검토 HIGH), simplifications 2를 "get·set·has·ownKeys 트랩만 Proxy와 Reflect 개념"으로(Architect HIGH), related에 realm·error-handling, promise-map-set-subclass의 related 고정 테스트 갱신을 변경 목록에, 미확정이던 두 페이지 연결을 확정, 원시 값 return 대비와 "새 객체를 먼저 만든다"를 기반 생성자로 한정, 첫 문장·goal 2의 instanceof 조건, 예제 1에 `b.early`와 모델 1E(순서 증거), 예제 5를 `o.nt === p`·`r.nt === G`로(newTarget이 G임을 입증), 퀴즈·모델의 멈춤 줄을 코드 줄 번호로, Reflect.apply 확인 단계와 확인용 코드, 메서드 축약 newTarget 확인용 코드, 3A 구현을 IsConstructor 판정으로, "보통 객체"·"예외 처리 개념"·`args` 표기 금지 — 영향 단계 1·2·3·5
- 2026-12-11 (사용자 검토): 7건 반영 — (1) 파생 클래스 target 문장을 "새 객체를 만드는 쪽만 바뀌고 프로토타입은 newTarget.prototype이라 결론은 같다"로, 확인용 코드 `Reflect.construct(D0, [], G0)`(프로토타입 G0.prototype, instanceof D0·B0 false) (2) 내장 생성자 절 제목·역할 표·simplifications를 newTarget으로 객체를 만드는 내장 생성자로 한정하고 Proxy 생성자 반례(프로토타입 Object.prototype)와 Array·Map·Error 확인용 코드 (3) 줄 번호를 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적음(퀴즈·모델 멈춤 표기 "(N행에서 TypeError로 멈춤)" 포함) (4) 세 번째 인수에 undefined를 넘기면 생략으로 보지 않아 TypeError(확인용 코드) (5) 기본 생성자 서술을 명세 표현(비슷하게 동작, 현재 부모의 [[Construct]]를 newTarget과 함께 부름)으로, 판 이력은 쓰지 않음 (6) simplifications의 Symbol.hasInstance 문구를 "재정의하지 않아 Function.prototype의 메서드가 쓰이는 경우"로 (7) "두 판"을 그 자리에서 "현재 초안과 ES2026판"으로, 도입부 표 개수를 세 개로 — 영향 단계 1·2·3
- 2026-12-11 (사용자 재검토): Array를 "슬롯을 target이 정한다"의 예로 든 문장 수정 — "객체의 종류를 target이"로 바꾸고 Map·Error는 내부 슬롯([[MapData]]·[[ErrorData]]), Array는 GetPrototypeFromConstructor 뒤 ArrayCreate가 만드는 배열 이그조틱 객체([[DefineOwnProperty]]로 length를 맞춤)로 구분, array-index-length 링크, 확인용 코드 `a[3] = 1` 뒤 length 4·Array.isArray true — 영향 단계 2·3

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### reflect-construct.js → `F G function` / `true false true` / `hello`
```js
function F() {
  this.by = new.target ? new.target.name : 'none';
  this.early = typeof this.hello;
}
function G() {
  console.log('G body');
}
G.prototype.hello = function () {
  return 'hello';
};
const a = Reflect.construct(F, []);
const b = Reflect.construct(F, [], G);
console.log(a.by, b.by, b.early);
console.log(a instanceof F, b instanceof F, b instanceof G);
console.log(b.hello());
```
### class-target.js → `D D` / `true true true` / `D field undefined B field`
```js
class B {
  x = 'B field';
  constructor() {
    this.n = new.target.name;
  }
}
class D extends B {
  y = 'D field';
}
const d1 = new D();
const d2 = Reflect.construct(B, [], D);
console.log(d1.n, d2.n);
console.log(d1 instanceof B, d2 instanceof B, d2 instanceof D);
console.log(d1.y, d2.y, d2.x);
```
### not-constructor.js → `TypeError` / `TypeError` / `TypeError` / `a`
```js
function F(x) {
  this.x = x;
}
const arrow = () => {};
try {
  console.log(typeof Reflect.construct(arrow, []));
} catch (e) {
  console.log(e.constructor.name);
}
try {
  console.log(typeof Reflect.construct(F, [], arrow));
} catch (e) {
  console.log(e.constructor.name);
}
try {
  console.log(typeof Reflect.construct(F));
} catch (e) {
  console.log(e.constructor.name);
}
console.log(Reflect.construct(F, { length: 1, 0: 'a' }).x);
```
### builtin-date.js → `false true undefined` / `[object Date] 0` / `true [object Object]` / `true 5`
```js
function G() {}
const d = Reflect.construct(Date, [0], G);
console.log(d instanceof Date, d instanceof G, typeof d.getTime);
console.log(Object.prototype.toString.call(d), Date.prototype.getTime.call(d));
const fake = Reflect.construct(G, [], Date);
console.log(fake instanceof Date, Object.prototype.toString.call(fake));
function H() {}
H.prototype = null;
const h = Reflect.construct(Date, [5], H);
console.log(Object.getPrototypeOf(h) === Date.prototype, h.getTime());
```
### function-proxy.js → `8 10 function` / `1 true false` / `7 true`
```js
function add1(x) {
  return x + 1;
}
const p = new Proxy(add1, {
  apply(target, thisArg, args) {
    return Reflect.apply(target, thisArg, args) * 2;
  },
  construct(target, args, newTarget) {
    return { arg: args[0], nt: newTarget };
  },
});
console.log(p(3), p.call(null, 4), typeof p);
const o = new p(1);
console.log(o.arg, o.nt === p, o instanceof add1);
function G() {}
const r = Reflect.construct(p, [7], G);
console.log(r.arg, r.nt === G);
```
### callable.js → `object` / `TypeError` / `function 1` / `TypeError false` / `TypeError`
```js
const q = new Proxy({}, {
  apply() {
    return 1;
  },
});
console.log(typeof q);
try {
  console.log(q());
} catch (e) {
  console.log(e.constructor.name);
}
let called = false;
const r = new Proxy(() => 1, {
  construct() {
    called = true;
    return {};
  },
});
console.log(typeof r, r());
try {
  console.log(typeof new r());
} catch (e) {
  console.log(e.constructor.name, called);
}
const s = new Proxy(function () {}, {
  construct() {
    return 1;
  },
});
try {
  console.log(typeof new s());
} catch (e) {
  console.log(e.constructor.name);
}
```

### 오답 모델(치환 실행 결과, "N번 줄에서 TypeError로 멈춤"의 N은 코드 줄 번호)
- 1A "세 번째 인수는 무시된다": `Reflect.construct(F, [], G)`→`Reflect.construct(F, [])`(1) → `F F undefined / true true false / 15번 줄에서 TypeError로 멈춤`
- 1B "Reflect.construct(F, 인수 목록, G)는 new G()와 같다": →`new G()`(1) → `G body / F undefined undefined / true false true / hello`
- 1C "F를 일반 호출하고 결과의 프로토타입만 G.prototype이다": `const b = …;`→`const b = Object.create(G.prototype); F.call(b);`(1) → `F none function / true false true / hello`
- 1D "new F()로 만든 뒤 프로토타입만 G.prototype으로 바꾼다": →`const b = new F(); Object.setPrototypeOf(b, G.prototype);`(1) → `F F undefined / true false true / hello`
- 1E "new.target만 G로 두고 본문을 실행한 뒤 프로토타입을 G.prototype으로 바꾼다": →`const b = Reflect.construct(F, [], Object.defineProperty(function () {}, 'name', { value: 'G' })); Object.setPrototypeOf(b, G.prototype);`(1) → `F G undefined / true false true / hello`
- 2A "new D()와 같다": `Reflect.construct(B, [], D)`→`new D()`(1) → `D D / true true true / D field D field B field`
- 2B "세 번째 인수는 무시된다"(1A와 같은 모델): →`Reflect.construct(B, [])`(1) → `D B / true true false / D field undefined B field`
- 3A "newTarget은 생성자인지 확인하지 않는다": Reflect.construct를 target만 IsConstructor로 확인하고 newTarget 자리에 확인 없이 prototype이 없는 생성자 대용을 넘기는 함수로 바꿈(작업 3) → `TypeError / object / TypeError / a`
- 3B "인수 목록을 생략하면 빈 목록이다": 인수 목록이 undefined면 []로 → `TypeError / TypeError / object / a`
- 3C "인수 목록은 배열이어야 한다": 배열이 아니면 TypeError → `TypeError / TypeError / TypeError / 20번 줄에서 TypeError로 멈춤`
- 4A "내부 슬롯도 newTarget이 정한다": `Reflect.construct(Date, [0], G)`→`Reflect.construct(G, [0])`, `Reflect.construct(Date, [5], H)`→`Reflect.construct(H, [5])`(1+1) → `false true undefined / 4번 줄에서 TypeError로 멈춤`
- 4B "프로토타입도 target이 정한다": 세 생성 식을 `new Date(0)`, `new G()`, `new Date(5)`로(1+1+1) → `true false function / [object Date] 0 / false [object Object] / true 5`
- 4C "newTarget의 prototype이 객체가 아니면 Object.prototype을 쓴다": `H.prototype = null;`→`H.prototype = Object.prototype;`(1) → `false true undefined / [object Date] 0 / true [object Object] / 10번 줄에서 TypeError로 멈춤`
- 5A "apply 트랩은 p(…) 모양의 호출만 바꾼다": `p.call(null, 4)`→`add1.call(null, 4)`(1) → `8 5 function / 1 true false / 7 true`
- 5B "construct 트랩의 newTarget은 대상 함수다": `nt: newTarget }`→`nt: target }`(1) → `8 10 function / 1 false false / 7 false`
- 5C "construct 트랩이 무엇을 돌려주든 결과는 대상으로 만든 객체다": 트랩 본문을 `return Reflect.construct(target, args, newTarget);`로(1) → `8 10 function / undefined false true / undefined false`
- 6A "트랩이 있으면 그 연산을 할 수 있다": 대상 `{}`→`function () {}`, `() => 1`→`function () { return 1; }`(1+1) → `function / 1 / function 1 / object / TypeError`
- 6B "construct 트랩이 원시 값을 돌려주면 new처럼 무시한다": s의 트랩이 `Reflect.construct(function () {}, [])`를 돌려주게(1) → `object / TypeError / function 1 / TypeError false / object`
- 6C "프록시의 typeof는 언제나 object다": `typeof r, r()`→`'object', r()`(1) → `object / TypeError / object 1 / TypeError false / TypeError`

### 퀴즈(정답 위치 1·0·3·2·0·1)
- 예제 1: ['G body / F undefined undefined / true false true / hello'(1B), 'F G function / true false true / hello'(정답), 'F F undefined / true false true / hello'(1D), 'F G undefined / true false true / hello'(1E)]. 1A는 예제 2의 2B와 같은 모델이라 선택지에서 뺀다. 1C는 흔한 오해 2에서만 쓴다.
- 예제 2: ['D D / true true true / D field undefined B field'(정답), 'D D / true true true / D field D field B field'(2A), 'D B / true true false / D field undefined B field'(2B)]
- 예제 3: ['TypeError / object / TypeError / a'(3A), 'TypeError / TypeError / object / a'(3B), 'TypeError / TypeError / TypeError / (20번 줄에서 TypeError로 멈춤)'(3C), 'TypeError / TypeError / TypeError / a'(정답)]
- 예제 4: ['false true undefined / (4번 줄에서 TypeError로 멈춤)'(4A), 'true false function / [object Date] 0 / false [object Object] / true 5'(4B), 'false true undefined / [object Date] 0 / true [object Object] / true 5'(정답), 'false true undefined / [object Date] 0 / true [object Object] / (10번 줄에서 TypeError로 멈춤)'(4C)]
- 예제 5: ['8 10 function / 1 true false / 7 true'(정답), '8 5 function / 1 true false / 7 true'(5A), '8 10 function / 1 false false / 7 false'(5B), '8 10 function / undefined false true / undefined false'(5C)]
- 예제 6: ['function / 1 / function 1 / object / TypeError'(6A), 'object / TypeError / function 1 / TypeError false / TypeError'(정답), 'object / TypeError / function 1 / TypeError false / object'(6B), 'object / TypeError / object 1 / TypeError false / TypeError'(6C)]

## 구현 진행

- baseline (2026-12-11, `1f11fe3`): lint 경고 0 / format:check 통과 / typecheck 오류 0 / npm test 225파일 9248개 통과. test:build·e2e는 baseline 미실행(전체 검증 때 실행).
- [x] 5. 연결 — proxy-reflect content 67·meta 119, new-operator meta 107, class-inheritance meta 111, array-subclass meta 106, promise-map-set-subclass meta 85·content 136·concept.test related 10개, 각 related에 'reflect-construct'. 메인이 word-diff로 계획 문장과 대조, 다음 문장 지시어 유지.
- [x] 4. 순위·등록 — navigation `학습 순서 N` 85곳 → 86곳(메인 스크립트 대조: N≤71 그대로·N≥72 +1·새 72 하나), `/ 111` 잔존 0건, '객체' 배열에 '72' 추가·73 이상 +1(마지막 '108'). 계획과 달라진 사실: '객체' 개수 `toHaveCount(24)`는 두 곳이 아니라 네 곳(60·75·136·179행, 모두 '객체' 검색)이라 네 곳 모두 25.
- [x] 1·2·3. 개념 폴더 — 예제 6개가 부록과 바이트 일치(서브에이전트 대조, 메인 examples.test 통과), concept.test 60개. 서브에이전트가 계획과 달리 한 점: 본문 `p(...)`를 `p(…)`로(금지 패턴 `...`), "성능"은 다루지 않는 목록에 써서 금지어에서 뺌, 모델 1B는 출력이 4줄이라 줄 대응이 어긋남을 본문에 밝힘. 메인 검토에서 수정: "확인용 코드:" 10곳 중 같은 문단 반복 6곳을 2곳으로 합침(probe도 합침, 6곳), "호출하는 쪽이 정한 기본 프로토타입" → "`Date`가 정해 둔 기본 프로토타입", 모델 1E 설명 문장, Callout 제목의 `args`를 `Reflect.construct(F, [], G)는 new G()와 같다`로(표현 원칙).
- [x] 6. 전체 검증과 브라우저 확인 — lint 0 / format:check 통과 / typecheck 0 / npm test 226파일 9327개 통과 / test:build 862개 통과 / e2e navigation.spec 16개·`-g "reflect-construct|Reflect.construct와 함수 프록시|홈 학습 순서 보기"` 8개 통과. 브라우저(dev 재시작): 학습 순서 72 / 112·이전 proxy-reflect·다음 set-prototype-of, 표 region 3개 5·2·6행 백틱 없음, 퀴즈 6개, 예제 1 오답 피드백(정답 2번째 표시), 375px scrollWidth 375, 현재 로드 콘솔 오류 0(이전 로드의 HMR 오류만), proxy-reflect·set-prototype-of·promise-map-set-subclass에서 새 페이지 링크.
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 0 · Medium 0 · Low 2(보고만)
  - Low: `app/concepts/reflect-construct/content.mdx:5` 도입부 "예제 여섯 개와 표 두 개로 확인합니다"는 결과와 이유 절의 결과 표를 세지 않은 수다(역할 표·트랩 표). 읽기에는 문제없다.
  - Low: `app/concepts/reflect-construct/concept.test.ts:34` 모델의 멈춤 줄 번호를 V8 스택 문자열(`evalmachine.<anonymous>:N`)에서 읽는다. 테스트는 Node에서만 돌므로 지금은 문제없지만 Node 스택 형식이 바뀌면 이 단언이 깨진다.
- 사용자 검토 반영(2026-12-11, 7건): 먼저 실행·명세로 모두 사실임을 확인(파생 target의 프로토타입 G0.prototype·instanceof D0/B0 false, `Reflect.construct(Proxy, …, G)` 프로토타입 Object.prototype이고 Array·Map·Error·Function·Object는 G.prototype, newTarget undefined는 TypeError, 기본 생성자는 명세상 `Construct(현재 [[Prototype]], args, NewTarget)`이고 부모를 바꾸면 바뀐 부모가 불림, Function.prototype[Symbol.hasInstance] 존재). 메인이 직접 수정: 본문 7곳, 절 제목 "Date 같은 내장 생성자는…", 줄 번호 규칙("출력 N번째 줄"/"N행", 예제 절 첫머리 정의, 퀴즈·모델 멈춤 "(N행에서 TypeError로 멈춤)"), 확인용 코드 4개 추가(undefined newTarget, 파생 target, Array·Map·Error, Proxy 생성자), meta simplifications 4·5, 역할 표 3행, concept.test(멈춤 형식, 확인용 코드 10곳, 줄 번호 규칙 단언). 수정 중 끼운 Array·Proxy 문단이 예제 4의 출력 2·3번째 줄 설명 사이에 들어가 다음 문단 "출력 3번째 줄은"의 대상이 흐려져 예제 4 설명 뒤로 옮기고 "이렇게"를 풀어 씀. 기본 생성자의 판 이력("ES2022부터")은 쓰지 않음(판 이력 금지 결정). → lint 0 / format 통과 / typecheck 0 / npm test 226파일 9332개 / test:build 862개 / e2e navigation 16개·범위 8개 통과, dev 화면 확인(새 문장·제목·멈춤 표기, 콘솔 오류 0). 이전 Low 1(도입부 "표 두 개")은 이번에 해소.
- 사용자 재검토 반영(2026-12-11): 명세 Array ( ...values )가 GetPrototypeFromConstructor 뒤 ArrayCreate를 부르는 것과 실행(`Array.isArray` true, `a[3] = 1` 뒤 length 4)을 확인하고 Date 절 끝 문단을 고침, 확인용 코드 11곳.
- 마무리(2026-12-11): 사용자 결정으로 reviewedAt '2026-12-11' 기록(앞으로 마무리 때 묻지 않고 그날 날짜로 기록). 개념 테스트·content-integrity 1526개 통과.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 6, 퀴즈 6, 표 3, 흔한 오해 4, 오답 모델 19, 다른 개념 5개 연결, 순위 +1과 등록).
- 달라진 점
  - '객체' 검색 개수 단언이 두 곳이 아니라 네 곳이었다(네 곳 모두 25).
  - 확인용 코드: 처음에는 같은 문단의 반복 표시를 합쳐 6곳이 됐고, 사용자 검토·재검토로 5곳이 늘어 최종 11곳이 됐다.
  - 본문 `p(...)`를 `p(…)`로 썼다(금지 패턴 `...`).
- 사용자 검토 7건·재검토 1건으로 본문 규칙이 더 정확해졌다(변경 이력).
  - 파생 클래스를 target으로 해도 결론은 같다.
  - 내장 생성자는 newTarget으로 객체를 만드는 것만 해당하며, Proxy 생성자는 반례다.
  - 객체의 종류를 정하는 방식이 다르다. Map·Error는 내부 슬롯, Array는 배열 이그조틱 객체다.
  - 줄 번호를 "출력 N번째 줄"과 "N행"으로 나눴다.
  - newTarget에 undefined를 넘기면 TypeError다.
  - 기본 생성자를 명세 표현으로 서술했다.
  - Symbol.hasInstance 문구를 바로잡았다.

### 코드 리뷰
- 메인 직접 리뷰: Critical/High/Medium 0, Low 2건.
  - 도입부 "표 두 개"는 사용자 검토 때 해소했다.
  - 오답 모델이 멈춘 행을 V8 스택 문자열에서 읽는 점은 남겼다.
- 계획 Consensus(Architect·Critic)에서 HIGH 3·MEDIUM 9를 반영했다.

### 후속 작업
- [ ] (선택) new-operator meta 107행 "새 객체의 프로토타입은 명세상 newTarget의 prototype 프로퍼티로 정해집니다"에 prototype이 객체가 아닐 때의 기본값 조건 보강(9절)
- [ ] (선택) concept.test의 멈춤 행 계산이 Node 스택 형식에 의존하는 점(Low)
- [ ] 로드맵 11의 5번 AbortController(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 순서 주장("새 객체를 먼저 만들고 본문을 실행한다")의 근거로 예제 1에 `b.early`(본문 안 `typeof this.hello`)를 넣고, "본문 뒤 프로토타입 교체" 모델 1E로 배제했다. 계획 Critic 지적으로, 원래 예제는 그 모델과 출력이 같았다.
- [Claude 판단] array-subclass·promise-map-set-subclass의 Reflect.construct 미룸 문장도 새 페이지로 연결했다. 두 페이지의 구조(내장 생성자 target, 하위 클래스 newTarget)를 Date로 보이므로 링크 규칙상 가능하다고 보았다. 대신 Array·Promise에 대한 새 주장은 더하지 않았다.
- [Claude 판단] Reflect.apply는 별도 예제 없이 트랩 안의 전달, 트랩 표, 확인 단계(IsCallable, 유사 배열 인수 목록)의 확인용 코드로만 다뤘다. Function.prototype.apply 비교는 범위 밖이다.
- [무검토 승인] GetPrototypeFromConstructor의 기본값 분기(`H.prototype = null`)를 예제 4의 출력 4번째 줄로 넣었다. 기본값이 target 종류(Date → Date.prototype, 보통 함수 → Object.prototype)에 따라 다르다는 것도 보였다.
- 제목에 "함수 프록시"를 더했다(사용자 결정).
- 파생 클래스 target, Proxy 생성자 반례, Array의 배열 이그조틱 구분, 줄 번호 표기는 사용자 검토로 정했다.

#### 배경지식
- Reflect.construct의 단계
  - target이 IsConstructor인지 확인한다.
  - newTarget은 인수가 있으면(undefined 포함) IsConstructor인지 확인한다.
  - CreateListFromArrayLike로 인수 목록을 만들고, Construct(target, 목록, newTarget)을 부른다.
- 새 객체와 new.target
  - 기반 생성자의 [[Construct]]는 OrdinaryCreateFromConstructor(newTarget)로 새 객체를 먼저 만든다. 이때 GetPrototypeFromConstructor가 newTarget.prototype을 읽고, 객체가 아니면 newTarget realm의 기본값을 쓴다.
  - 그다음 new.target = newTarget인 채로 target의 본문을 실행한다.
  - 파생 클래스는 super()로 newTarget을 그대로 넘긴다.
- 내장 생성자는 대부분 newTarget에서 프로토타입을 읽는다.
  - Date·Map·Error는 슬롯을 단 보통 객체를 만든다.
  - Array는 ArrayCreate로 배열 이그조틱 객체를 만든다.
  - Proxy 생성자는 newTarget을 쓰지 않는다.
- 프록시의 내부 메서드
  - ProxyCreate는 대상이 IsCallable일 때만 [[Call]]을, IsConstructor일 때만 [[Construct]]를 둔다. typeof는 [[Call]]이 있는지를 본다.
  - 프록시 [[Construct]]는 트랩 결과가 객체가 아니면 TypeError다.

#### 확인 질문
1. `Reflect.construct(F, [], G)`의 결과가 F의 인스턴스가 아닌 이유는? 언제 F의 인스턴스가 되는가?
   <details><summary>답</summary>F의 본문이 실행되지만 새 객체의 프로토타입은 G.prototype에서 읽고, instanceof는 F.prototype을 체인에서 찾기 때문이다. G.prototype에서 시작하는 체인에 F.prototype이 있으면 true다. 예를 들어 `Reflect.construct(B, [], D)`(D extends B)는 `instanceof B`가 true다(예제 2, 본문 클래스 상속 절).</details>
2. 예제 1의 `b.early`가 없으면 어떤 틀린 모델을 배제하지 못하는가?
   <details><summary>답</summary>"new.target만 G로 두고 본문을 실행한 뒤 프로토타입을 G.prototype으로 바꾼다"(모델 1E)이다. 이 모델은 `b.by`, instanceof, `b.hello()`가 모두 실제와 같다. 본문 안에서 이미 hello가 보이는 것(`function`)으로만 구별된다(계획 변경 이력, 본문 "본문은 target이…" 절).</details>
3. `Reflect.construct(Date, [0], G)`와 `new Proxy(new Date(0), {})`는 어떻게 반대인가?
   <details><summary>답</summary>Reflect.construct 쪽은 [[DateValue]] 슬롯이 있지만 프로토타입이 G.prototype이라 getTime을 읽지 못한다. 프록시 쪽은 Date.prototype의 getTime을 읽지만 프록시에 슬롯이 없어 호출하면 TypeError다(예제 4, proxy-reflect 예제 3).</details>
4. `{}`를 감싼 프록시에 apply 트랩을 두면 왜 호출할 수 없는가? 클래스를 감싼 프록시는 왜 다른가?
   <details><summary>답</summary>ProxyCreate는 대상이 [[Call]]을 가질 때만 프록시에 [[Call]]을 둔다. `{}`에는 [[Call]]이 없으므로 트랩이 쓰일 곳이 없다. 클래스는 호출하면 TypeError를 던지는 [[Call]]을 가진다. 그래서 클래스를 감싼 프록시는 [[Call]]이 있고, apply 트랩이 있으면 그 결과를 돌려준다(예제 6, 확인용 코드).</details>
5. 왜 array-subclass·promise-map-set-subclass까지 연결했고, 무엇을 조심했는가?
   <details><summary>답</summary>두 페이지의 Reflect.construct가 "내장 생성자를 target, 하위 클래스를 newTarget"으로 두는 같은 구조이고, 새 페이지가 그 구조를 Date로 보이기 때문이다. 링크 문장에 Array·Promise에 대한 새 주장을 더하지 않았고, promise-map-set-subclass의 related 고정 테스트를 10개로 갱신했다(계획 4절·7절).</details>
