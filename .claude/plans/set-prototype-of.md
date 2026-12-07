# 프로토타입 바꾸기(set-prototype-of) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-07
- 기준: `main` @ `f279112`

## 0. 요약
- 목적: "프로토타입 바꾸기: Object.setPrototypeOf는 왜 순환이면 TypeError일까" 페이지 `set-prototype-of`를 추가한다(order 309, 학습 순서 65번째/101, ecmascript, category objects). [[SetPrototypeOf]]가 성공·실패를 불리언으로 돌려주고 `Object.setPrototypeOf`·`__proto__` setter는 false를 TypeError로, `Reflect.setPrototypeOf`는 false 그대로 돌려준다는 것, 일반 객체의 실패 조건(확장 불가에 다른 값, 순환), `Object.prototype`의 SetImmutablePrototype, 원시 값 인수, 일반 객체가 아닌 [[GetPrototypeOf]](Proxy)에서 순환 검사가 멈추는 것을 명세와 실행으로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 5개, 퀴즈 5개, 결과 표 5행, 결과 정리표 7행, 흔한 오해 3개, 시뮬레이터 없음), 연결 3페이지(prototype-chain meta·본문, object-literal-proto meta 2곳·본문 2곳, property-attributes 본문 59·61행), 65번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드는 바꾸지 않는다.
- 위험: 순환 검사 범위의 일반화("직접 부모만"·"끝까지"·"Proxy가 있으면 검사 안 함"), Object.prototype의 원인을 확장 불가나 순환으로 오인, "같은 값이면 언제나 성공", 관찰 못 하는 단계 순서 주장, 순환 체인에서 프로퍼티 읽기, 장 순서, 순위 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE MEDIUM 4·LOW 6, Critic REVISE HIGH 4·MEDIUM 3·LOW 3 → 예제 2를 `Object.create(null)`로(`{}`는 순환 검사로도 거부됨), 예제 5를 Proxy가 대상 쪽을 감싸는 배치와 Proxy보다 먼저 대상을 만나는 대조 줄로, 예제 1의 `__proto__` 줄을 별도 객체로(모델 예측값 유효화)·모델 D 추가, 예제 3에 `__proto__` 줄, "같은 값이면 언제나"·"Proxy가 있으면 멈춤" 범위 한정, 정리표 7행 칸 값 확정·concept.test가 칸마다 탐침 식으로 대조, 연결 누락(prototype-chain 본문 14행, object-literal-proto meta 96행·본문 45행) 추가, property-attributes 61행 충돌은 사용자 결정으로 좁힘, 관찰 가능한 순서만 주장, proxy-reflect 실패 알림 표 링크, 판 차이([[Setter]]) 회피. 수정은 메인이 Node 재실행으로 확인, 2차 검토 생략)
- 미확정: 없음(2026-12-07 사용자 결정: Proxy 순환 예제로, 호스트 immutable prototype 제외, property-attributes 61행을 좁히고 연결)

## 1. 요구사항
- 로드맵 9의 3번(`.claude/plans/concept-roadmap-extras-9.md:41`, `:57-61`)을 실행 결과로 보인다.
  - 순환(예제 1): `a ← b ← c`일 때 `Object.setPrototypeOf(a, c)`는 TypeError, `Reflect.setPrototypeOf(a, c)`와 `Reflect.setPrototypeOf(a, a)`는 false이고 프로토타입은 그대로. 검사는 직접 부모가 아니라 새 프로토타입의 체인을 따라 올라간다. 별도 객체 `d ← g`에서 `d.__proto__ = g`도 TypeError(sloppy 스크립트에서도 — setter가 스스로 던짐).
  - `Object.prototype`(예제 2): 프로토타입이 null인 `bare`로 바꾸려 하면 TypeError·false(체인에 `Object.prototype`이 없으니 순환이 아님), 같은 값 null이면 성공, `Object.isExtensible(Object.prototype)`는 true. 원인은 SetImmutablePrototype.
  - 확장 불가 객체(예제 3): 다른 프로토타입은 TypeError·false, 지금과 같은 프로토타입은 true, `obj.__proto__ = proto`도 TypeError.
  - 원시 값(예제 4): `Object.setPrototypeOf(1, null)`은 1 그대로, 문자열도 그대로(래퍼 객체 아님). 프로토타입 인수가 객체·null이 아니면 원시 값이어도 TypeError(관찰 가능한 순서: 프로토타입 인수 검사가 원시 값 반환보다 먼저), `null` 대상은 TypeError, `Reflect.setPrototypeOf(1, null)`은 TypeError.
  - 일반 객체가 아닌 [[GetPrototypeOf]](예제 5): `a ← b`에서 b를 감싼 Proxy `px`로 `Reflect.setPrototypeOf(a, px)`는 true — 체인을 따라가다 px에서 멈춰 순환(a → px → a)이 생긴다. 반대로 Proxy보다 먼저 대상을 만나면(`p2 ← m ← n`에서 `Reflect.setPrototypeOf(m, n)`) false. 프로퍼티는 읽지 않는다.
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt은 바꾸지 않는다. 연결은 8절 작업 6의 문장과 related만.
- 제외 범위: Proxy의 `setPrototypeOf` 트랩과 불변식(proxy-reflect 미룸은 연결하지 않음), 호스트의 immutable prototype(window·location, HTML 표준) — 단순화 한 줄, 모듈 네임스페이스 객체, `extends null`(class-inheritance 미룸은 연결하지 않음), 성능, 순환 체인에서 프로퍼티 읽기.

## 2. 사실과 추정
### 사실
- 실행(Node v24.23.0, `runExample`, 예제 원문은 부록. `'use strict';\n`을 붙여도 5개 모두 출력이 같다):
  - 1 cycle `['TypeError', 'false false true', 'TypeError']`
  - 2 object-prototype `['TypeError', 'true false', 'true true']`
  - 3 non-extensible `['TypeError', 'true false true', 'TypeError']`
  - 4 primitive-arguments `['true string', 'TypeError', 'TypeError', 'TypeError']`
  - 5 proxy-cycle `['true', 'true true', 'false']`
- 오답 모델(scratchpad `sp/models.mts`, 식을 그 모델에서 실제로 나오는 값으로 치환 — 치환 뒤 남은 줄이 그 모델에서 프로퍼티 탐색 순환에 빠지지 않는지 확인함, split/join 전부 치환·횟수 단언):
  - 1 A "순환 검사 없음" `['ok', 'true true false', 'ok']` / B "새 프로토타입이 대상이거나 그 직접 프로토타입이 대상일 때만 거부" `['ok', 'true false false', 'TypeError']`(셋째 줄 `g`의 직접 프로토타입이 `d`라 B도 거부 — 2026-12-07 구현 중 정정) / C "`__proto__` 대입은 실패를 조용히 무시" `['TypeError', 'false false true', 'ok']` / D "Reflect는 순환도 만든다(Object.setPrototypeOf만 검사)" `['TypeError', 'true true false', 'TypeError']`
  - 2 A "Object.prototype은 확장 불가라서" `['TypeError', 'true false', 'true false']` / B "일반 객체 규칙(순환 검사)만" `['ok', 'true true', 'false true']` / C "다른 값이면 조용히 무시" `['ok', 'true false', 'true true']`
  - 3 A "preventExtensions는 프로퍼티 추가만 막는다" `['ok', 'true true false', 'ok']` / B "확장 불가면 같은 값도 거부" `['TypeError', 'false false true', 'TypeError']` / C "조용히 무시" `['ok', 'true false true', 'ok']`
  - 4 A "원시 값을 래퍼 객체로 바꿔 돌려준다" `['false object', 'TypeError', 'TypeError', 'TypeError']` / B "원시 값이면 프로토타입 인수를 보기 전에 돌려준다" `['true string', 'ok', 'TypeError', 'TypeError']` / C "Reflect도 원시 값은 그대로" `['true string', 'TypeError', 'TypeError', 'ok']`
  - 5 A "Proxy 너머까지(그 [[GetPrototypeOf]]로) 따라가 검사" `['false', 'false true', 'false']` / D "체인에 Proxy가 있으면 검사하지 않는다" `['true', 'true true', 'true']`
  - SAME_AS_ANSWER: 1A ××× · 1B ××○ · 1C ○○× · 1D ○×○ / 2A ○○× · 2B ××× · 2C ×○○ / 3A ××× · 3B ○×○ · 3C ×○× / 4A ×○○○ · 4B ○×○○ · 4C ○○○× / 5A ××○ · 5D ○○×
  - 줄 안의 증거 범위: 예제 1 둘째 줄 가운데 `Reflect.setPrototypeOf(a, a)`(false)는 A와 B를 가른다. 예제 2 둘째 줄의 첫 값 `true`(같은 값 null)는 어느 모델도 가르지 않는다. 예제 4 셋째 줄(`null` 대상)은 어느 모델도 가르지 않는다. 예제 5 둘째 줄의 둘째 값(px의 프로토타입이 a)은 어느 모델도 가르지 않는다.
- 정리표 탐침(Node 실행, concept.test가 칸마다 같은 식을 runExample로 실행해 대조): 1행 `Object.setPrototypeOf(o, Object.prototype) === o`→true("대상을 그대로 돌려줌"), `Reflect.setPrototypeOf(o, Object.prototype)`→true / 6행 `Object.setPrototypeOf({}, 2)`·`Reflect.setPrototypeOf({}, 2)`→TypeError / 7행 `Object.setPrototypeOf(undefined, {})`·`Reflect.setPrototypeOf(null, {})`→TypeError(나머지 행은 예제와 같은 식).
- 명세(ES2026판·초안 사본 scratchpad `spec/es2026.html`·`spec/esdraft.html`. OrdinarySetPrototypeOf·Object.setPrototypeOf·Reflect.setPrototypeOf·SetImmutablePrototype은 변수 이름만 다름. set Object.prototype.__proto__ 절은 초안이 접근자 어트리뷰트 이름을 [[Setter]]로 바꿨으므로 본문에는 어트리뷰트 이름을 쓰지 않고 "setter"라고만 쓴다. 절 번호 쓰지 않음):
  - OrdinarySetPrototypeOf(O, V): V가 지금 [[Prototype]]과 SameValue면 true → [[Extensible]]이 false면 false → p = V부터 반복: p가 null이면 끝, p가 O면 false, p의 [[GetPrototypeOf]]가 일반 객체의 것이 아니면 끝, 아니면 p = p.[[Prototype]] → [[Prototype]]을 V로 두고 true. Note: 일반 객체의 [[GetPrototypeOf]]·[[SetPrototypeOf]]만 쓰는 체인에는 순환이 없음을 보장.
  - Object.setPrototypeOf(O, proto): RequireObjectCoercible(O) → proto가 객체·null 아니면 TypeError → O가 객체 아니면 O 반환 → status false면 TypeError → O 반환. 관찰 가능한 순서는 "proto 검사가 원시 값 반환보다 먼저"(예제 4 둘째 줄)뿐 — RequireObjectCoercible과 proto 검사의 순서는 관찰할 수 없으므로 주장하지 않는다.
  - Reflect.setPrototypeOf: target이 객체 아니면 TypeError → proto 검사 → [[SetPrototypeOf]] 결과 그대로.
  - set Object.prototype.__proto__: RequireObjectCoercible(this) → proto가 객체·null 아니면 undefined → this가 객체 아니면 undefined → status false면 TypeError.
  - Object.prototype: [[Extensible]] 초기값 true, [[SetPrototypeOf]]만 immutable prototype exotic object의 것. SetImmutablePrototype: 지금 프로토타입과 SameValue면 true, 아니면 false. 명세 Note는 호스트 환경에 다른 immutable prototype 객체가 있을 수 있다고 적는다.
  - Proxy [[SetPrototypeOf]]: 트랩이 없으면 target.[[SetPrototypeOf]](V)로 넘긴다. 트랩이 false를 돌려주면 같은 값이어도 false(Node: `Reflect.setPrototypeOf(new Proxy({}, { setPrototypeOf() { return false; } }), Object.prototype)` false) — 그래서 "같은 값이면 성공"은 일반 객체와 Object.prototype으로 한정.
  - Proxy가 끼면 Object.setPrototypeOf도 순환을 만든다(Node: 트랩 없는 Proxy 배치에서 `Object.setPrototypeOf(target, child) === target` true) — 오해 ① 정정에 쓴다.
- 기존 페이지:
  - prototype-chain(170): content.mdx:14 "…, `Object.setPrototypeOf`는 별도 개념입니다.", meta.ts:118 "…, Object.setPrototypeOf는 다루지 않습니다." → 둘 다 연결.
  - property-attributes(150): content.mdx:59 "세 함수는 모두 대상 객체가 새 프로퍼티를 가질 수 있는지(확장 가능 여부)를 끕니다.", :61 "`Object.preventExtensions`는 새 프로퍼티 추가만 막습니다." → 사용자 결정으로 좁히고 연결(작업 6).
  - proxy-reflect(307): Proxy·Reflect, "실패 알림 비교 표"(content.mdx:441 근처 — 구현 때 정확한 위치 확인) — 새 페이지 h3 1에서 링크하고, 그 표의 sloppy 대입 무시와 달리 `__proto__` setter는 스스로 TypeError를 던진다는 대비만 쓴다. setPrototypeOf 트랩 미룸(meta.ts:119, content.mdx:67)은 연결하지 않는다.
  - object-literal-proto(421, 뒤 순서): content.mdx:45 "(확인용 코드, 예제로는 보이지 않습니다)", meta.ts:96 "[[SetPrototypeOf]]가 실패하는 경우(확장할 수 없는 객체, 프로토타입 순환 등)에 __proto__ 대입이 TypeError가 되는 것은 본문에서 설명만 하고 예제로 보이지 않습니다.", meta.ts:97·content.mdx:187 "Object.setPrototypeOf·Reflect.setPrototypeOf … 다루지 않습니다" → 연결(작업 6). 새 페이지에서는 `__proto__` setter의 다른 분기를 이 페이지 "다룹니다"로만 가리킨다.
  - class-inheritance(240) `extends null` 미룸, arrow-functions(250) 예제 5 — 변경 없음.
- 장 순서: order 309(proxy-reflect 307 뒤). 예제 API의 첫 사용: `Object.create`·`Object.getPrototypeOf` 170, `Object.preventExtensions` 150, `Reflect` 300, `new Proxy` 307, `Object.isExtensible`는 property-attributes 본문(content.mdx:112). try…catch는 simplifications(error-handling 470). 예제에 `=>`·`for`·`while`·`**`·`.join(` 0건.
- 순위: order < 309인 개념 64개 → 65번째/101. 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(100→101, hoisting 20 그대로), `ConceptPager.test.tsx:18,28`(1/101, 101/101), `tests/e2e/navigation.spec.ts`(:112·:183 100→101, :120 '101번째', 모든 `/ 100`→`/ 101`, N≥65 +1, proxy-reflect 블록(:675~)의 다음 href와 iterable-for-of 블록(:689~)의 이전 href를 새 경로로, 사이에 새 블록(65 / 101), '객체' 배열 중 65 이상 +1·개수 24 그대로), `tests/e2e/responsive.spec.ts:2206`과 새 케이스, `helpers.ts`(SET_PROTOTYPE_OF_PATH), `a11y.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md` 목록.
- 빌드 검사 `firstProseLine`: 첫 본문 줄에 `[…](…)` 모양 코드·`_`·`*` 금지(`__proto__`, `[[SetPrototypeOf]](` 금지).

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈. 동작 원리 h3:
  1. 프로토타입을 바꾸는 연산은 성공 여부를 불리언으로 돌려준다([[SetPrototypeOf]], Object.setPrototypeOf·`__proto__` setter는 false를 TypeError로, Reflect.setPrototypeOf는 false 그대로 — proxy-reflect의 실패 알림 비교 표 링크, `__proto__` setter는 sloppy에서도 TypeError라는 대비)
  2. 일반 객체와 Object.prototype에서는 같은 값이면 성공한다(OrdinarySetPrototypeOf·SetImmutablePrototype 첫 단계. 트랩이 있는 Proxy는 예외라는 한 문장)
  3. 확장 불가 객체는 다른 프로토타입으로 바꿀 수 없다(property-attributes 링크)
  4. 순환은 새 프로토타입의 체인을 따라 올라가며 검사한다(직접 부모만이 아님, 자기 자신도)
  5. Object.prototype은 프로토타입을 바꿀 수 없다(SetImmutablePrototype, 확장 가능 여부와 별개, 예제 2는 순환이 아닌 값으로 확인)
  6. 원시 값 인수(Object.setPrototypeOf는 대상이 원시 값이면 그대로 돌려줌, 프로토타입 인수 검사가 먼저, Reflect는 TypeError)
  7. 일반 객체가 아닌 [[GetPrototypeOf]]에서 검사가 멈춘다(따라 올라가다 Proxy처럼 일반 객체의 [[GetPrototypeOf]]가 아닌 객체에 이르면, 그 전에 대상을 만나지 않았을 때 거기서 멈춤. 명세 Note의 범위. 만들어진 순환 체인에서 프로퍼티를 읽으면 명세상 탐색이 끝나지 않을 수 있어 다루지 않는다 — 엔진의 결과는 단정하지 않음)
  8. 결과 정리표
  9. 이 페이지가 다루지 않는 것
- 정리표(인라인 JSX, aria-label "프로토타입 바꾸기 결과 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 머리 `경우 | Object.setPrototypeOf | Reflect.setPrototypeOf | 이유`, 7행 칸 값 확정):
  1. 일반 객체에 지금과 같은 값 | 대상을 그대로 돌려줌 | true | 첫 단계에서 같은 값이면 바로 성공
  2. 확장할 수 없는 대상에 다른 값 | TypeError | false | 확장할 수 없으면 실패(예제 3)
  3. 일반 객체만으로 된 체인에서 순환이 생기는 값 | TypeError | false | 새 프로토타입의 체인에서 대상을 만나면 실패(예제 1)
  4. Object.prototype에 다른 값 | TypeError | false | 같은 값만 허용하는 SetImmutablePrototype(예제 2)
  5. null·undefined가 아닌 원시 값 대상(프로토타입 인수는 객체나 null) | 대상을 그대로 돌려줌 | TypeError | Object.setPrototypeOf는 원시 값이면 그대로 돌려주고, Reflect.setPrototypeOf는 대상이 객체가 아니면 TypeError(예제 4)
  6. 프로토타입 인수가 객체도 null도 아님 | TypeError | TypeError | 두 함수 모두 프로토타입 인수를 먼저 검사
  7. 대상이 null이나 undefined | TypeError | TypeError | Object.setPrototypeOf는 RequireObjectCoercible, Reflect.setPrototypeOf는 대상이 객체가 아님
  (1·6·7행의 일부 칸은 예제가 아니라 탐침 식으로 확인한 값 — 본문 정리표 위 한 문장에 "일부 칸은 확인용 코드로 확인했다"고 밝힘)
- 오답 모델은 concept.test에서 runExample로 실행. 퀴즈 선택지 = 정답 + 모델 출력(예제 1은 5개, 2·3·4는 4개, 5는 3개, 정답 위치 분산).
- 버린 대안: 순환 체인에서 프로퍼티를 읽어 오류 보이기, 호스트 immutable prototype 예제(사용자 결정), `Object.setPrototypeOf(Object.prototype, {})`(`{}`가 `Object.prototype`을 상속해 일반 순환 검사로도 거부되어 원인을 가르지 못함), 예제 5의 `Reflect.setPrototypeOf(target, Object.create(new Proxy(target, {})))` 배치(끝까지 따라가는 모델도 true), 원시 값 결과 직접 출력(console 규칙), 시뮬레이터.

## 4. 변경 파일
- 추가: `app/concepts/set-prototype-of/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 5개)
- 수정(연결): prototype-chain meta.ts:118·content.mdx:14·related, object-literal-proto meta.ts:96·97·content.mdx:45·187·related, property-attributes content.mdx:59·61·related
- 수정(순위·등록): 2절 순위 목록
- 마무리 때: 이 계획 문서, 로드맵 9 문서 3번 행 상태
- 변경하지 않음: 공통 코드, proxy-reflect·class-inheritance·arrow-functions

## 5. 위험 요소
- 순환 검사 범위 → "직접 부모만"·"항상 끝까지"·"체인에 Proxy가 있으면 검사 안 함" 모두 금지, h3 7 문장 그대로 — 작업 2·3
- "같은 값이면 언제나 성공" → "일반 객체와 Object.prototype에서는" — 작업 2·3
- Object.prototype 원인 → "확장 불가"·"순환"이라 쓰지 않음, isExtensible true와 `bare`(체인에 Object.prototype 없음) 증거 — 작업 2·3
- 관찰 불가 순서 → RequireObjectCoercible과 proto 검사의 순서는 주장하지 않음 — 작업 2
- 순환 체인 접근 → 예제·본문 코드에서 그 체인의 프로퍼티를 읽지 않음, 엔진 오류 종류 단정 금지 — 작업 1·2·4
- 판 차이 → 접근자 어트리뷰트 이름 쓰지 않음 — 작업 2
- 장 순서 → 예제에 `\b(for|while)\b`·`=>`·`**`·`.join(` 0건 단언 — 작업 4
- 줄별 증거 범위 → SAME_AS_ANSWER와 "줄 안의 증거 범위"를 결과와 이유에 — 작업 3·4
- '객체' 검색 → title·summary·tags에 '객체' 없음 — 작업 1·4
- 첫 본문 줄 → `firstProseLine` 조건 — 작업 2
- 순위 누락 → 순위 파일 한정 grep + 블록 대조 + ConceptPager 마지막 줄 메인 확인 — 작업 5
- reviewedAt 단언 금지, MDX `{`·`}` 백틱, 표 칸 `<` 금지, 퀴즈 explanation 큰따옴표 금지, 독자용 본문에 eval·"테스트" 금지 — 작업 2·3·4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "set-prototype-of|프로토타입 바꾸기|홈 학습 순서 보기"`(property-attributes·prototype-chain·object-literal-proto 본문이 바뀌므로 그 페이지들의 e2e도 `-g`로 함께).
- 브라우저(dev 재시작 후 `/concepts/set-prototype-of`): (1) '학습 순서 65 / 101', 이전 proxy-reflect·다음 iterable-for-of (2) 결과 표 5행, 정리표 7행 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) prototype-chain·object-literal-proto·property-attributes에 새 문장·링크.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개와 meta
- 대상: `examples/*.js`(scratchpad `sp/ex/` 원본 = 부록), `meta.ts`, `route.tsx`
- 변경: slug set-prototype-of, title "프로토타입 바꾸기: Object.setPrototypeOf는 왜 순환이면 TypeError일까", category objects, order 309, reviewedAt null, summary 160자 이내('객체' 없음, 순환은 "일반 객체만으로 된 체인"으로 한정), goals(백틱 없음, 같은 한정), tags(setPrototypeOf, Reflect.setPrototypeOf, [[SetPrototypeOf]], __proto__, 순환, preventExtensions, immutable prototype, Proxy), prerequisites(prototype-chain, property-attributes, proxy-reflect), examples 5개, simplifications(try…catch는 try/catch/finally 개념, console 호스트, vm 스크립트·5개 모두 'use strict';를 붙여도 출력이 같음, Proxy의 setPrototypeOf 트랩과 불변식은 다루지 않음, 호스트의 immutable prototype(window·location)은 HTML 표준이 정하고 다루지 않음, `__proto__` setter의 다른 분기는 객체 리터럴의 __proto__ 키 개념, extends null·모듈 네임스페이스는 다루지 않음, 성능은 명세가 정하지 않아 다루지 않음, 순환 체인에서 프로퍼티를 읽는 경우는 다루지 않음, 정리표 일부 칸은 확인용 코드로 확인), references(OrdinarySetPrototypeOf `sec-ordinarysetprototypeof`, Object.setPrototypeOf `sec-object.setprototypeof`, Reflect.setPrototypeOf `sec-reflect.setprototypeof`, Immutable Prototype Exotic Objects `sec-immutable-prototype-exotic-objects`, Object.prototype `sec-properties-of-the-object-prototype-object`, Proxy [[SetPrototypeOf]] `sec-proxy-object-internal-methods-and-internal-slots-setprototypeof-v`, set Object.prototype.__proto__ `sec-set-object.prototype.__proto__`, MDN Object.setPrototypeOf·Reflect.setPrototypeOf — URL은 `https://tc39.es/ecma262/#…`, 라벨에 절 번호 없음), related(prototype-chain, property-attributes, proxy-reflect, object-literal-proto, error-handling).
- 완료 조건: `npx vitest run tests/examples.test.ts -t set-prototype-of` 5개 통과, 예제가 원본과 cmp 일치, content-integrity 통과.
### 2. 본문 content.mdx
- 변경: 3절 h3 1~9, 필수 h2, 링크는 prototype-chain·property-attributes·proxy-reflect(앞 순서, "보았습니다"), object-literal-proto(뒤 순서, "다룹니다").
- 완료 조건: content-integrity·result-tables 통과, 5절 금지 문장 0건(직접 확인), 명세 절 번호·알고리즘 변수 기호·접근자 어트리뷰트 이름 0건, firstProseLine 조건, `test:build` 통과.
### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 변경: 퀴즈 5개, 결과 표 5행, 정리표 7행(3절 칸 값 그대로), 결과와 이유(SAME_AS_ANSWER와 줄 안의 증거 범위), 흔한 오해 3개 — ① "Object.setPrototypeOf로는 순환을 못 만들지만 Reflect는 만들 수 있다"(정정: 둘 다 같은 [[SetPrototypeOf]]를 부르고 Reflect는 false를 돌려줄 뿐(예제 1, 모델 D). 반대로 Proxy가 끼어 검사가 멈추면 Object.setPrototypeOf도 순환을 만든다(확인용 코드)) ② "Object.prototype의 프로토타입을 못 바꾸는 건 확장할 수 없어서다"(정정: 확장 가능하고 SetImmutablePrototype, 같은 값은 허용, 순환이 아닌 값도 거부(예제 2)) ③ "preventExtensions는 새 프로퍼티 추가만 막는다"(정정: 프로토타입을 다른 값으로 바꾸는 것도 막음, 같은 값은 허용(예제 3)).
- 완료 조건: result-tables 통과, 퀴즈 answer = expectedOutput 연결 문자열, 오답 = 모델 출력 집합.
### 4. concept.test.ts
- 변경: 모델(2절, 치환 횟수 단언), runExample 대조, SAME_AS_ANSWER, 퀴즈 선택지, strict 접두 5개 동일, console.log 최상위 인수 -0 없음, 예제에 `\b(for|while)\b`·`=>`·`**`·`.join(` 0건, 예제 5에서 `a`·`px` 뒤 `.식별자` 프로퍼티 접근 0건(Object.getPrototypeOf 인수로만), mdx·simplifications에 `\beval\b` 0건, 정리표 7행·첫 칸과 칸마다 탐침 식(2절 탐침 + 예제와 같은 식)을 runExample로 실행해 칸 문자열과 대조, 결과 표 5행, title·summary·tags '객체' 없음, goals 백틱 없음, 연결 3페이지 문장·related. reviewedAt 단언 없음.
- 완료 조건: `npx vitest run app/concepts/set-prototype-of` 통과.
### 5. 순위·등록
- 완료 조건: 순위 파일 6개에 `/ 100`·`100번째`·`toHaveCount(100)`·`toBe(100)` 0건, navigation `학습 순서 N`이 원본 N≥65 +1과 같음(스크립트 대조), ConceptPager `101 / 101`(메인 확인), 새 블록과 이웃 href, '객체' 배열 원본 +1 대조.
### 6. 연결
- prototype-chain content.mdx:14 끝 "`Object.setPrototypeOf`는 별도 개념입니다." → "`Object.setPrototypeOf`는 [프로토타입 바꾸기](/concepts/set-prototype-of)에서 다룹니다." / meta.ts:118 끝 "…, Object.setPrototypeOf는 다루지 않습니다." → "…, Object.setPrototypeOf는 프로토타입 바꾸기 개념에서 다룹니다." / related 'set-prototype-of'
- property-attributes content.mdx:59 "새 프로퍼티를 가질 수 있는지(확장 가능 여부)를 끕니다." → "확장 가능 여부(새 프로퍼티를 가질 수 있는지 등)를 끕니다." / :61 "`Object.preventExtensions`는 새 프로퍼티 추가만 막습니다." → "`Object.preventExtensions`는 프로퍼티 쪽에서는 새 프로퍼티 추가만 막습니다. 확장할 수 없는 객체는 프로토타입을 다른 값으로 바꿀 수도 없는데, 이는 [프로토타입 바꾸기](/concepts/set-prototype-of)에서 다룹니다." / related
- object-literal-proto content.mdx:45 "(확인용 코드, 예제로는 보이지 않습니다)" → "(확인용 코드. 두 경우를 `__proto__` 대입으로 보이는 예제는 [프로토타입 바꾸기](/concepts/set-prototype-of)에 있습니다)" / meta.ts:96 → "[[SetPrototypeOf]]가 실패하는 경우(확장할 수 없는 객체, 프로토타입 순환 등)에 __proto__ 대입이 TypeError가 되는 것은 이 페이지에서는 설명만 하고, 예제는 프로토타입 바꾸기 개념에 있습니다." / meta.ts:97 "Object.setPrototypeOf·Reflect.setPrototypeOf, " 구절을 빼고 끝에 "Object.setPrototypeOf와 Reflect.setPrototypeOf는 프로토타입 바꾸기 개념에서 다룹니다." / content.mdx:187 첫 구절 "`Object.setPrototypeOf`와 `Reflect.setPrototypeOf` 자체, "를 빼고 끝에 "`Object.setPrototypeOf`와 `Reflect.setPrototypeOf`는 [프로토타입 바꾸기](/concepts/set-prototype-of)에서 다룹니다." / related
- 완료 조건: 세 페이지 테스트·content-integrity 통과, diff가 위 문장·related뿐, 원문의 다른 항목 보존. (object-literal-proto는 뒤 순서 페이지라 앞 순서 새 페이지를 가리키는 표현이 "에 있습니다"·"다룹니다" 어느 쪽이든 링크 규칙에 맞음)
### 7. 전체 검증과 브라우저 확인

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)

#### cycle.js
```js
var a = {};
var b = Object.create(a);
var c = Object.create(b);
try {
  Object.setPrototypeOf(a, c);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(Reflect.setPrototypeOf(a, c), Reflect.setPrototypeOf(a, a), Object.getPrototypeOf(a) === Object.prototype);
var d = {};
var g = Object.create(d);
try {
  d.__proto__ = g;
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
```

#### object-prototype.js
```js
var bare = Object.create(null);
try {
  Object.setPrototypeOf(Object.prototype, bare);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(Object.setPrototypeOf(Object.prototype, null) === Object.prototype, Reflect.setPrototypeOf(Object.prototype, bare));
console.log(Object.getPrototypeOf(Object.prototype) === null, Object.isExtensible(Object.prototype));
```

#### non-extensible.js
```js
var proto = {};
var obj = Object.preventExtensions({});
try {
  Object.setPrototypeOf(obj, proto);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(Reflect.setPrototypeOf(obj, Object.prototype), Reflect.setPrototypeOf(obj, proto), Object.getPrototypeOf(obj) === Object.prototype);
try {
  obj.__proto__ = proto;
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
```

#### primitive-arguments.js
```js
console.log(Object.setPrototypeOf(1, null) === 1, typeof Object.setPrototypeOf('s', {}));
try {
  Object.setPrototypeOf(1, 2);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
try {
  Object.setPrototypeOf(null, {});
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
try {
  Reflect.setPrototypeOf(1, null);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
```

#### proxy-cycle.js
```js
var a = {};
var b = Object.create(a);
var px = new Proxy(b, {});
console.log(Reflect.setPrototypeOf(a, px));
console.log(Object.getPrototypeOf(a) === px, Object.getPrototypeOf(px) === a);
var p2 = new Proxy({}, {});
var m = Object.create(p2);
var n = Object.create(m);
console.log(Reflect.setPrototypeOf(m, n));
```


## 변경 이력
- 2026-12-07 (사용자 재검토 Low 2건): simplifications의 "명세는 탐색이 끝나지 않는다는 것만 정합니다"가 명세가 비종료를 규정하는 듯 읽혀 "알고리즘을 그대로 따르면 끝나지 않고, 명세는 이때의 결과를 따로 정하지 않습니다"로 / 순환의 문제에 없는 키 대입의 [[Set]](OrdinarySetWithOwnDescriptor가 parent.[[Set]]에 맡김)도 더하고 확인용 코드에 `a.nope = 1`(Node RangeError, sloppy·strict) 추가 — 단계 1·2·4
- 2026-12-07 (사용자 검토 Low 5건): ① summary 첫 문장 "프로토타입을 못 바꾸면"이 예제 4(원시 값 대상은 못 바꿔도 대상 반환·Reflect TypeError)와 어긋남 → "[[SetPrototypeOf]]가 false면"으로 ② `__proto__` setter의 TypeError는 대입하는 객체가 Object.prototype의 접근자를 상속할 때만 — h3 1에 전제·Normative Optional, Legacy(prototype-chain 링크)·접근자 없는 객체는 object-literal-proto 링크 추가, `bare.__proto__ = bare` 탐침 ③ 순환이 문제인 이유(일반 객체의 [[Get]]·[[HasProperty]]가 프로토타입에 맡겨 없는 키 탐색이 명세상 끝나지 않음)를 h3 4에, 예제 5 배치에서 `a.nope`·`'nope' in a`가 Node에서 RangeError(명세가 정한 결과 아님)를 h3 7에 확인용 코드로 — 제외 범위였던 "순환 체인에서 프로퍼티 읽기"를 사용자 요청으로 엔진 결과 한 문장까지 넓힘, references에 OrdinaryGet·OrdinaryHasProperty ④ Proxy에는 [[Prototype]] 슬롯이 없음(ProxyCreate) — 예제 5 설명을 `Object.getPrototypeOf(px)`의 위임과 슬롯 기준 순환(a → px → 대상 b → a)으로 ⑤ 배열·함수도 [[GetPrototypeOf]]·[[SetPrototypeOf]]를 일반 객체의 정의대로 써서 같은 규칙 — h3 2에 한 문장, 탐침. 검토의 Deno 언급은 확인하지 않아 넣지 않음 — 단계 1·2·4
- 2026-12-07 (구현 중 메인 검증): 모델 1B가 셋째 줄 `d.__proto__ = g`까지 '0;'으로 치환해 ok를 예측했으나, `g`의 직접 프로토타입이 `d`이므로 B도 거부해 TypeError가 맞음 → 치환 2개로 줄이고 출력 `['ok', 'true false false', 'TypeError']`·행렬 ××○, 퀴즈 선택지·결과와 이유 문장 수정 — 단계 3·4
- 2026-12-07 (구현 중 메인 검증): summary가 확장 불가·Object.prototype을 '다른 값' 한정 없이 실패 경우로 적어 한정 추가, h3 5와 goals 4를 '다른 프로토타입으로'로 한정, 정리표 6행 이유 '먼저 검사'(Reflect는 대상 검사가 먼저)를 'TypeError'로, 본문 h3 6의 '관찰할 수 있는 순서는 하나' 삭제(null 대상도 순서를 드러냄), 본문의 명세 매개변수 이름(O·proto·target)을 대상·프로토타입 인수로 — 단계 1·2·3
- 2026-12-07 (구현 중 발견): property-attributes content.mdx:59 계획 문구를 그대로 넣으면 "대상 객체가 확장 가능 여부를 끕니다"로 주어가 어긋나 "대상 객체의 확장 가능 여부(…)를 끕니다"로 조사만 바꿈 — 단계 6

## 구현 진행

- baseline (2026-12-07, `f279112`): lint 0 / format:check 0 / typecheck 0 / `npm test` 214 files·8364 passed
- [x] 1. 예제 5개와 meta — 원본과 cmp 일치 5개, examples -t set-prototype-of 5 passed
- [x] 2. 본문 content.mdx — content-integrity·result-tables 통과, 메인 검토로 위 변경 이력 수정 반영
- [x] 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해 — 모델 1B 정정 반영
- [x] 4. concept.test.ts — 오답 모델 14개·행렬·퀴즈·정리표 탐침·연결 단언, reviewedAt 단언 없음
- [x] 5. 순위·등록 — 순위 파일에 `/ 100` 등 0건, navigation 학습 순서 74→75개 원본 N≥65 +1 스크립트 대조 true, ConceptPager 1/101·101/101 메인 확인
- [x] 6. 연결 — 세 페이지 diff가 계획 문장·related뿐(object-literal-proto concept.test의 related 정확 일치 단언에 한 항목 추가), 영향 범위 vitest 22 files·2824 passed
- [x] 7. 전체 검증과 브라우저 확인 — lint 0 / format:check 0 / typecheck 0 / `npm test` 215 files·8431 passed / `test:build` 783 passed / e2e navigation 16 passed, `-g "set-prototype-of|프로토타입 바꾸기|홈 학습 순서 보기|prototype-chain|프로토타입 체인|property-attributes|프로퍼티 어트리뷰트|object-literal-proto|__proto__ 키"` 46 passed / 브라우저(임시 포트 5191 dev): 학습 순서 65 / 101·이전 proxy-reflect·다음 iterable-for-of, 정리표 7행·결과 표 5행, 퀴즈 1 오답 피드백, 375px scrollWidth 375, 콘솔 오류 0, proxy-reflect `id="실패-알림-비교-표"` 존재, 세 페이지에 새 링크
- Opus 명세 검토: High 0 · Medium 4 · Low 7 → M1 "같은 값이면 성공" 규칙을 "일반 객체와 Object.prototype에 한정"이라 단정(배열·함수·트랩 없는 Proxy도 true) → "모든 객체에 보장되지는 않음 + 트랩 예외"로 / M2 "일반 객체만으로 된 체인"이 Object.prototype(immutable prototype exotic)을 포함하는 체인과 어긋남 → 첫 줄·goals·정리표 3행·49행·simplifications를 "체인에 Proxy가 없으면"으로, simplifications에 정확한 멈춤 조건 한 문장 / M3 summary가 Proxy 있는 체인의 실패(예제 5 셋째 줄)를 배제하는 듯 읽힘 → "Proxy보다 먼저 대상을 만나는 순환" / M4 예제 1 둘째 줄 가운데 값은 A·D가 true → 문장 정정, L1(B 둘째 줄 값은 첫 줄 결과를 이어받음) 함께 / L2 모델 4B 이름에 null·undefined 제외, L3·3C 모델 C 주체 명시, L4 예제 5 모델 D→B, L5 c의 체인에 Object.prototype, L6 simplifications "immutable prototype 객체로 보이는 것", L7 퀴즈 5 해설·정리표 1행 "처음 검사" 반영. 제목은 유지. 남은 Low: property-attributes content.mdx:10 "새 프로퍼티를 추가할 수 있는지를 나타내는 [[Extensible]]"(59행 "등"보다 좁음, 범위 밖), arrow-functions content.mdx:35의 Object.setPrototypeOf 설명 링크(범위 밖) — 재검증 vitest 2426 passed, eslint·prettier·typecheck 0
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 0. Low: summary 둘째 문장이 "…다른 값을 줄 때입니다"로 주어가 생략돼 다소 어색(160자 제한) — 사용자 판단. Opus 수정 뒤 재검증: format·lint 0, `test:build` 783 passed, e2e `-g "set-prototype-of|프로토타입 바꾸기|홈 학습 순서 보기"` 8 passed·navigation 16 passed
- 사용자 검토 Low 5건 반영 후 재검증: vitest(set-prototype-of·examples·content-integrity·result-tables) 2429 passed, lint·format·typecheck 0, `test:build` 783 passed, e2e `-g "set-prototype-of|프로토타입 바꾸기|홈 학습 순서 보기"` 8 passed, 브라우저(5173 dev, HMR) 새 문장 5곳·description·표 7/5행·콘솔 오류 0. 수정 범위 재리뷰(메인): Critical/High 0
- 사용자 재검토 Low 2건 반영 후 재검증: vitest(set-prototype-of·content-integrity·result-tables) 1676 passed, eslint·format·typecheck 0, `test:build` 783 passed, e2e `-g "set-prototype-of|프로토타입 바꾸기"` 6 passed, 브라우저(5173) 새 문장 3곳·콘솔 오류 0. 수정 범위 재리뷰(메인): Critical/High 0

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 새 개념 폴더(예제 5·퀴즈 5·정리표 7행·결과 표 5행·흔한 오해 3), 연결 3페이지, 65번째 이후 순위 +1을 구현했다. reviewedAt 2026-12-07(사용자 결정).
- 달라진 점(변경 이력):
  - 모델 1B의 셋째 줄 예측을 TypeError로 정정했다.
  - 순환 범위 표현을 "일반 객체만으로 된 체인"에서 "체인에 Proxy가 없으면"으로 바꿨다.
  - property-attributes 59행의 조사를 바꿨다.
  - 사용자 검토로 다음을 넓혔다. 순환이 문제인 이유([[Get]]·[[HasProperty]]·대입의 [[Set]]), 순환 체인에서 없는 키를 찾을 때 Node가 내는 RangeError(확인용 코드, 엔진 결과로 명시), Proxy에 [[Prototype]] 슬롯이 없다는 점, 배열·함수에도 같은 규칙이 적용된다는 점, `__proto__` setter는 접근자를 상속할 때만 적용된다는 전제, summary를 [[SetPrototypeOf]] 기준으로 고친 것. 이에 따라 제외 범위였던 "순환 체인에서 프로퍼티 읽기"를 엔진 결과 한 문장까지 다루게 되었다.

### 코드 리뷰
- Opus 명세 검토 Medium 4건(같은 값 규칙 범위, 체인 용어, summary, 모델 D 줄별 서술)과 Low 6건을 수정했다. critical-code-review는 Critical/High 0건이다.
- 사용자 검토 Low 5건과 재검토 Low 2건을 모두 반영했다. 남긴 Low는 summary 둘째 문장 표현(사용자 승인), property-attributes 10행의 [[Extensible]] 설명 범위, arrow-functions 35행 링크다.

### 후속 작업
- [ ] (선택) property-attributes content.mdx:10 "새 프로퍼티를 추가할 수 있는지를 나타내는 [[Extensible]]"를 59행 "등"과 맞출지
- [ ] (선택) arrow-functions content.mdx:35의 `Object.setPrototypeOf` 설명에 프로토타입 바꾸기 링크를 더할지
- [ ] 로드맵 9의 4번 TypedArray(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 모델 1B("새 프로토타입이나 그 직접 프로토타입이 대상일 때만 거부")의 출력을 `ok / true false false / TypeError`로 정정. 셋째 줄 `d.__proto__ = g`는 `g`의 직접 프로토타입이 `d`라 이 모델도 거부한다. 계획 때는 이 줄까지 ok로 치환했는데, 메인이 구현 검증에서 모델 규칙을 줄마다 다시 적용해 찾았다.
- [Claude 판단] 순환 검사 범위 표현을 "일반 객체만으로 된 체인"에서 "체인에 Proxy가 없으면"으로 바꿈(Opus M2). `Object.prototype`은 immutable prototype exotic object라서 "일반 객체만"이라는 표현과 페이지 안의 정의가 어긋났다. 정확한 멈춤 조건("[[GetPrototypeOf]]가 일반 객체의 것이 아닌 객체")은 h3 7과 simplifications에 남겼다.
- [Claude 판단] "같은 값이면 성공" 규칙을 "일반 객체와 Object.prototype에 한정"이라 쓰지 않고 "모든 객체에 보장되지는 않음 + false 트랩 Proxy 예외"로 씀(Opus M1). 배열·함수·트랩 없는 Proxy도 같은 값이면 true이기 때문이다.
- [무검토 승인] 예제 2의 새 프로토타입으로 `{}`가 아니라 `Object.create(null)`을 씀. `{}`는 `Object.prototype`을 상속하므로 일반 순환 검사만으로도 거부되어 원인(SetImmutablePrototype)을 가를 수 없다.
- [무검토 승인] 예제 5를 두 배치로 구성함. Proxy가 대상 쪽을 감싸는 배치(true)는 "Proxy 너머까지 따라간다" 모델을 배제하고, Proxy보다 대상을 먼저 만나는 배치(false)는 "Proxy가 있으면 검사하지 않는다" 모델을 배제한다.
- property-attributes 61행 "preventExtensions는 새 프로퍼티 추가만 막습니다"를 지우지 않고 "프로퍼티 쪽에서는"으로 좁힌 뒤 새 페이지로 연결함(사용자 결정).
- 순환 체인에서 없는 키를 찾을 때 Node가 내는 RangeError를 확인용 코드 한 문장으로 넣음(사용자 요청). 명세는 알고리즘이 끝나지 않는다는 데서 멈추고 그 결과를 정하지 않으므로 "엔진의 결과"로 밝혔다.

#### 배경지식
- OrdinarySetPrototypeOf의 순서: 같은 값이면 true, 확장 불가면 false, 새 프로토타입부터 올라가며 null이면 끝, 대상이면 false, [[GetPrototypeOf]]가 일반 객체의 것이 아니면 끝. 이 검사를 모두 지나면 바꾸고 true.
- `Object.setPrototypeOf`와 `__proto__` setter는 false를 TypeError로 바꾸고, `Reflect.setPrototypeOf`는 false를 그대로 돌려준다. setter는 스스로 던지므로 sloppy mode에서도 TypeError다.
- Object.prototype의 [[SetPrototypeOf]]는 SetImmutablePrototype이다(같은 값만 true). [[Extensible]]은 true다.
- Proxy에는 [[Prototype]] 슬롯이 없다(ProxyCreate). 트랩이 없으면 [[GetPrototypeOf]]·[[Get]]·[[Set]]·[[HasProperty]]를 대상에 맡긴다.
- OrdinaryGet·OrdinaryHasProperty·OrdinarySetWithOwnDescriptor는 자기 프로퍼티가 없으면 프로토타입에 같은 연산을 맡긴다. 그래서 순환 체인에서 없는 키를 찾으면 명세의 알고리즘이 끝나지 않는다.

#### 확인 질문
1. 예제 2에서 `Object.create(null)` 대신 `{}`를 새 프로토타입으로 쓰면 왜 원인을 증명할 수 없나?
   <details><summary>답</summary>`{}`의 체인에는 `Object.prototype`이 있어서, 일반 순환 검사만 있는 모델(2B)로도 거부된다. `bare`는 체인에 `Object.prototype`이 없어 순환이 아니므로, 실패의 원인은 SetImmutablePrototype만 남는다(계획 3절 버린 대안, 본문 h3 5).</details>
2. 예제 5 셋째 줄(`Reflect.setPrototypeOf(m, n)`이 false)이 없으면 어떤 틀린 모델을 배제할 수 없나?
   <details><summary>답</summary>"체인에 Proxy가 하나라도 있으면 순환을 검사하지 않는다"(예제 5 모델 B). 첫째·둘째 줄은 이 모델과 정답이 같고(○○×), 셋째 줄만 다르다(결과와 이유 예제 5, concept.test SAME_AS_ANSWER).</details>
3. 모델 1B가 예제 1 셋째 줄에서 정답과 같은 TypeError를 내는 이유는 무엇이고, 그러면 1B를 배제하는 증거는 어느 줄인가?
   <details><summary>답</summary>`g`의 직접 프로토타입이 `d`라서 "직접 프로토타입까지만 검사"하는 모델도 거부한다. 1B를 배제하는 것은 대상이 두 단계 위에 있는 `c`를 준 첫째 줄이다. 둘째 줄 값이 다른 것은 첫 줄 결과를 이어받은 것이다(변경 이력, 본문 결과와 이유 예제 1).</details>
4. 같은 값으로 바꾸는 것이 언제나 성공한다고 쓰면 무엇이 틀리나?
   <details><summary>답</summary>`setPrototypeOf` 트랩이 false를 돌려주는 Proxy는 같은 값이어도 false다. 반대로 "일반 객체와 Object.prototype에 한정"이라고 쓰면 배열·함수·트랩 없는 Proxy도 true라는 사실과 어긋난다. 그래서 "보장되지 않음 + 예외"로 썼다(본문 h3 2, concept.test 탐침).</details>
5. 순환 체인에서 `a.nope`가 RangeError라는 것을 명세의 결과라고 쓰면 왜 틀리나?
   <details><summary>답</summary>명세의 OrdinaryGet 등은 프로토타입에 계속 맡겨 끝나지 않을 뿐, 그때의 결과를 정하지 않는다. RangeError는 Node(V8)가 실행 한계에서 멈춘 결과다(본문 h3 7 마지막 문단, simplifications).</details>
