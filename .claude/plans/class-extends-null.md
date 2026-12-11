# class extends null(class-extends-null) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-11
- 기준: `main` @ `acf0244`

## 0. 요약
- 목적: 로드맵 12의 1번 "class extends null: class N extends null {}은 왜 new N()이 TypeError일까" 페이지 `class-extends-null`을 추가한다(order 242, 43번째/114, ecmascript, objects). `extends` 절이 있으면 값이 null이어도 파생 클래스가 되어, 기본 생성자와 `super()`가 클래스의 [[Prototype]](`Function.prototype`)을 부모 생성자로 꺼내다 TypeError가 난다는 것, 프로토타입이 null이라서가 아니라는 것을 명세와 실행으로 보인다.
- 범위: 새 개념 폴더(예제 4, 퀴즈 4, 결과 표 4행, 비교 표 3행, 흔한 오해 3, 오답 모델 11과 확인용 코드 모델 1, 확인용 코드 2), 미룸 문장 연결 4곳(class-inheritance 본문·meta, set-prototype-of 본문·meta)과 related, 43번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: TypeError를 "프로토타입이 null이라서"로 귀속하는 것과 V8 메시지("Super constructor null of N")가 그 오해를 강화하는 것, 파생 생성자 규칙의 분기 누락(원시 값 return은 TypeError, 객체 return이면 필드가 설치되지 않음), 장 순서, 산문의 `{`·`}`, 순위 갱신 누락.
- 복잡도: 중간 · Consensus: 수행. 1차 검토에서 Critic HIGH 2·MEDIUM 3·LOW 5, Architect HIGH 1·MEDIUM 3·LOW 4를 반영함(변경 이력)
- 미확정: 1건(책 25장이 extends null을 다루는지)

## 1. 요구사항
- 로드맵 12의 1번(`.claude/plans/concept-roadmap-extras-12.md` 개념 목록 1번 행, "계획 때 확인할 것" 1번)을 새 개념 페이지로 쓴다.
  - `new N()`과 명시적 `super()`가 TypeError인 이유: 파생 생성자가 부모 생성자로 꺼내는 클래스의 [[Prototype]]이 `Function.prototype`이라 생성자가 아님
  - `N.prototype`의 프로토타입은 null, 클래스 자신의 프로토타입은 `Function.prototype`(extends가 없는 클래스와 같음)
  - 생성자에서 `Object.create(M.prototype)`을 return하면 만들 수 있지만 `Object.prototype`의 메서드가 없음
- 로드맵 "계획 때 확인할 것"에 대한 결정
  - `Object.create(null)`과의 비교는 비교 표 한 행으로만 두고, 근거는 prototype-chain 예제 10(`'toString' in dict`가 false)을 링크한다(확인용 코드를 새로 만들지 않음).
  - 클래스의 부모를 바꿔 `super()`가 생성자를 찾게 하는 방법은 확인용 코드 한 줄로만 보인다(set-prototype-of는 뒤 순서 309라 simplifications에 개념 이름으로 밝히고 related에 넣음). 방법으로 권하지 않는다.
  - class-inheritance 예제 10·예제 3·4·8과 겹치지 않게, 파생 생성자의 규칙은 링크로 넘기고 extends null에 적용한 결과만 보인다.
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외: Reflect.construct로 newTarget을 바꾸는 경우, 판 이력, 오류 메시지 문구의 엔진 간 차이(V8만 실측).

## 2. 사실과 추정
### 사실
- 명세(초안 = ES2027 초안 tc39.es/ecma262, ES2026 = tc39.es/ecma262/2026, 2026-12-11 받은 HTML로 대조). 단계 의미는 같고 변수 이름이 다르다(초안 ctorFunc·superCtor / ES2026 F·func). GetSuperConstructor의 반환 타입 표기도 다르다.
  - ClassDefinitionEvaluation: "If superclass is null, then"이면 protoParent는 null, constructorParent는 %Function.prototype%(extends가 없을 때도 %Function.prototype%). IsConstructor 검사는 null이 아닐 때만 한다. 이어서 ClassHeritage가 있으면 생성자 종류를 derived로 정한다(null이어도).
  - 기본 생성자: 비규범 NOTE "This branch behaves similarly to constructor(...args) { super(...args); }" 뒤 규범 단계가 생성자 함수의 [[GetPrototypeOf]]()를 꺼내 "If IsConstructor(func) is false, throw a TypeError exception."(두 판 같은 문장).
  - SuperCall: GetNewTarget → GetSuperConstructor(활성 함수의 [[GetPrototypeOf]]()를 호출 시점에 읽음) → ArgumentListEvaluation(인수 평가) → IsConstructor가 false면 TypeError. 인수는 생성자 검사보다 먼저 평가된다.
  - ECMAScript 함수의 [[Construct]]: kind가 derived면 this 객체를 만들지 않는다. 본문의 결과가 객체면 그 객체, 객체가 아니고 undefined가 아니면 TypeError, undefined면 this 바인딩을 읽는데 초기화되지 않았으면 ReferenceError(GetThisBinding). 객체를 return하면 InitializeInstanceElements가 실행되지 않으므로 그 클래스의 필드·private 요소가 그 객체에 설치되지 않는다.
  - Properties of the Function Prototype Object(`sec-properties-of-the-function-prototype-object`): "does not have a [[Construct]] internal method; it cannot be used as a constructor with the new operator."(두 판 같은 문장).
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, `'use strict';` 접두에도 4개 모두 같음): 부록 예제와 오답 모델 11개 출력.
- 확인용 코드(Node vm)
  - `new (Function.prototype)()`은 TypeError이고 `typeof Function.prototype`은 `function`.
  - `class N extends null {}` 뒤 `Object.setPrototypeOf(N, Object)`(뒤 순서 개념)를 하면 `typeof new N()`은 `object`이고 그 결과의 프로토타입의 프로토타입은 null(`object true`). "부모 생성자는 extends에 쓴 값(null)이다"라는 모델은 여기서도 TypeError를 예측한다.
- 탐침(본문에 쓰는 것은 아래 메시지 문구 하나, 나머지는 concept.test 근거)
  - 오류 메시지: Node 24 vm과 Playwright Chromium 모두 `new N()`의 `e.message`가 `Super constructor null of N is not a constructor`. `class D extends Object {}` 뒤 `Object.setPrototypeOf(D, Function.prototype)`을 해도 `Super constructor null of D is not a constructor`라서, 문구의 null은 명세가 검사하는 값(`Function.prototype`)과 다르다.
  - 원시 값 return: `class P extends null { constructor() { return 1; } }`의 `new P()`는 TypeError(`return null`도 TypeError, `return undefined`는 ReferenceError).
  - 필드: `class M extends null { x = 1; constructor() { return Object.create(M.prototype); } }`의 결과는 `'x' in m`이 false.
  - 클래스 식 `class extends null`도 TypeError, 화살표 함수 안의 `super(...)`도 인수 평가 뒤 TypeError.
- 기존 서술(연결 대상과 겹침)
  - `app/concepts/class-inheritance/content.mdx:56`(절 "extends 대상" 둘째 문단 끝): "… `extends null`이면 `prototype`의 `[[Prototype]]`이 `null`이 됩니다. 8번 줄이 `true`를 출력합니다. 이 클래스로 인스턴스를 만드는 일은 이 페이지에서 다루지 않습니다." 다음은 "## 예제".
  - `class-inheritance/meta.ts:111` simplifications. related 33~46행(12개).
  - class-inheritance가 이미 다루는 파생 생성자 규칙: super 전 this 접근 ReferenceError(20행, 예제 3), super 없이 끝나면 ReferenceError(24행, 예제 4 `NoSuper`), 객체 return이면 그 객체·원시 값 return이면 TypeError(절 "파생 생성자의 return과 new.target", 예제 8 `derived-return.js`). 새 페이지는 이 규칙을 링크하고 extends null에 적용한 결과만 보인다.
  - `class-inheritance/concept.test.ts:152-155`는 extends null 탐침(프로토타입)으로 위 문장을 고정하지 않는다.
  - `app/concepts/set-prototype-of/content.mdx:147`, `set-prototype-of/meta.ts:79`: "클래스의 extends null과 모듈 네임스페이스 객체의 프로토타입도(은) 다루지 않습니다". related 34~40행(5개).
  - 두 페이지의 concept.test는 related나 이 문장을 `toEqual`로 고정하지 않는다. 다른 페이지에 `extends null`과 관련 미룸 문장은 없다(Architect grep).
  - `prototype-chain` 예제 10이 `Object.create(null)`의 `'toString' in dict`가 false임을 보인다.
- 순서와 순위: order 242 앞 개념 42개(class-inheritance 240이 42번째), 다음 class-accessors 245. 새 순위 43 / 114.
  - navigation.spec: class-inheritance 블록의 다음 href와 class-accessors 블록의 이전 href는 문자열 리터럴('/concepts/class-accessors', '/concepts/class-inheritance', 378~404행 부근). helpers.ts 62·64행에 CLASS_INHERITANCE_PATH·CLASS_ACCESSORS_PATH.
  - '객체' 순위 배열(146~170행)에서 43 이상(`44`부터 `109`까지 13개) +1, 개수 25 그대로(제목·summary·tags에 '객체' 없음).
  - 113 고정 위치: navigation.spec 123·131·195행과 pager 행, responsive.spec 2436행, app/lib/concepts.test.ts 104·111·112행, ConceptPager.test.tsx 18·28행. build-output.test는 describe만 추가(acf0244와 같음).
- 장 순서: 예제는 클래스·생성자·`super`(230·240), `new`(160), 생성자 함수의 `prototype` 대입·`Object.create`·`Object.getPrototypeOf`·`instanceof`(prototype-chain 170), `typeof`, `let`과 문자열 연결, try…catch와 `e.name`(try/catch/finally 470 뒤 순서, class-inheritance와 같이 simplifications에 밝힘)만 쓴다. 배열 메서드(260 이후)·JSON(420)·Reflect(307)는 쓰지 않는다. `Object.setPrototypeOf`(309)는 본문의 확인용 코드 한 줄에만 쓰고 simplifications에 개념 이름(프로토타입 바꾸기)과 related로 밝힌다. 오답 모델 코드는 concept.test 안에만 둔다.
- 선례: acf0244·7352e30과 같은 종류의 변경.
### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(reflect-construct와 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·비교 표, rows.map), examples/*.js 4개, concept.test.ts. 시뮬레이터 없음.
- 설명의 축(동작 원리 h3)
  1. **정의는 성공한다:** `extends 42`와 달리 null은 허용되어 정의 단계에서 오류가 없다(class-inheritance 링크). `N.prototype`의 [[Prototype]]은 null이 되고, 클래스 자신의 [[Prototype]]은 `Function.prototype`이다. 클래스 자신 쪽은 extends가 없는 클래스와 같고, `extends X`라면 X가 들어갔을 자리라고 대비해 쓴다. 예제 1의 출력 1·3번째 줄.
  2. **그래도 파생 클래스다:** 명세는 `extends` 절이 있으면 값과 상관없이 생성자 종류를 derived로 정한다. 파생 클래스의 생성자는 this 객체를 직접 만들지 않고 부모 생성자에게 맡긴다(class-inheritance 링크).
  3. **부모 생성자로 꺼낸 Function.prototype이 생성자가 아니다:** 기본 생성자와 `super()`는 부모 생성자를 extends에 쓴 값이 아니라 클래스의 현재 [[Prototype]]에서 꺼낸다(GetSuperConstructor, 기본 생성자의 규범 단계). 그 값 `Function.prototype`은 호출할 수 있지만 [[Construct]]가 없어 생성자가 아니다(명세 20.2.3 문장, 확인용 코드). 그래서 `new N()`이 TypeError다(예제 1의 출력 2번째 줄). `super(인수)`는 인수를 먼저 평가한 뒤 검사하므로 `arg`가 기록되고 TypeError가 난다(예제 2). 클래스의 [[Prototype]]을 생성자로 바꾸면 같은 클래스가 만들어진다는 확인용 코드로 "extends에 쓴 값(null)을 본다"는 모델을 배제한다(뒤 개념 링크).
  4. **오류 메시지의 null:** Node·Chromium(V8)의 메시지는 "Super constructor null of N is not a constructor"라고 null을 표시하지만, 명세는 문구를 정하지 않고 검사하는 값은 `Function.prototype`이다. 부모를 `Function.prototype`으로 바꾼 다른 클래스에서도 같은 문구가 나온다(탐침, 본문에는 사실만 쓰고 V8 내부 동작은 단정하지 않음).
  5. **프로토타입이 null이라서가 아니다:** 생성자 함수 `F`의 `prototype`을 null로 두고 `class C extends F`로 만들면, C도 파생 클래스이고 `C.prototype`의 [[Prototype]]이 null인데 `new C()`가 성공한다(예제 4). 다른 점은 부모 생성자가 생성자라는 것 하나다.
  6. **생성자를 직접 써도:** super를 부르지 않고 본문이 끝나면 ReferenceError(class-inheritance 예제 4의 규칙), 원시 값을 return하면 TypeError(예제 8의 규칙, 링크). `Object.create(M.prototype)`의 결과를 return하면 그 값이 결과가 된다(예제 3). 그 값의 체인은 `M.prototype` 다음이 null이라 `toString`이 없고, 클래스의 인스턴스 필드·private 요소는 설치되지 않는다(simplifications, 탐침).
- 비교 표(tables.ts compareRows, 3행): 만드는 방법 / 결과 / 체인(결과 → 그다음) / toString / 근거.
  - `new N()`(extends null, 기본 생성자) / TypeError / - / - / 예제 1
  - 생성자에서 `return Object.create(M.prototype)`(extends null) / M의 인스턴스 / M.prototype → null / 없음 / 예제 3
  - `new C()`(prototype이 null인 생성자 함수 F를 extends) / C의 인스턴스 / C.prototype → null / 없음 / 예제 4
  (`Object.create(null)`은 표 아래 한 문장으로 prototype-chain 예제 10을 링크)
- 표현 원칙
  - TypeError의 원인을 "프로토타입이 null이라서", "null을 상속할 수 없어서"로 쓰지 않는다. "부모 생성자로 꺼낸 클래스의 [[Prototype]](`Function.prototype`)이 생성자가 아니라서"로 쓴다.
  - "extends null은 extends 하지 않은 것과 같다"를 사실로 쓰지 않는다(파생 여부가 다름).
  - 파생 생성자의 return 규칙은 세 갈래(객체·undefined·그 밖의 값)를 모두 지키며 쓴다. "생성자에서 값을 돌려주면 된다"처럼 쓰지 않는다.
  - 기본 생성자는 명세 NOTE(비규범)를 인용으로만 보이고 규범 단계(클래스의 [[Prototype]]을 꺼내 생성자인지 검사)를 함께 쓴다. spread는 뒤 순서(320)라 설명은 "받은 인수를 그대로 넘겨 super()를 부르는 생성자와 비슷하게"로 쓴다.
  - 인용은 두 판에서 문자 그대로 같은 문장만 쓴다: "If superclass is null, then", 기본 생성자 NOTE, "If IsConstructor(func) is false, throw a TypeError exception.", Function prototype의 "does not have a [[Construct]] internal method; it cannot be used as a constructor with the new operator." 변수 이름이 들어간 다른 단계는 풀어 쓴다.
  - 산문의 `{`·`}`는 모두 인라인 코드나 인용 블록 안에만 둔다(MDX가 맨 중괄호를 식으로 읽음). h3 제목에 `{`·`}`를 쓰지 않는다. NOTE 인용은 인용 블록 안 인라인 코드로 둔다.
  - 판 이력은 쓰지 않는다. 오류 메시지는 실측한 V8(Node 24, Playwright Chromium) 문구로만 쓴다.
  - 줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 예제 절 첫머리에 정의한다.
  - concept.test는 reviewedAt 값을 단언하지 않는다.
- 버린 대안
  - 예제 3을 두 클래스(this 접근)로 두기: class-inheritance 예제 3과 겹친다.
  - `Object.create(null)` 확인용 코드: prototype-chain 예제 10과 겹친다.
  - 시뮬레이터: 로드맵 "표 + 퀴즈".

## 4. 변경 파일
- 추가: `app/concepts/class-extends-null/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 4개, concept.test.ts)
- 수정(연결)
  - `class-inheritance/content.mdx:56`: "이 클래스로 인스턴스를 만드는 일은 이 페이지에서 다루지 않습니다." → "이 클래스로 인스턴스를 만들 때 TypeError가 나는 이유는 [class extends null](/concepts/class-extends-null)에서 다룹니다."
  - `class-inheritance/meta.ts:111`: "…그 클래스로 인스턴스를 만들 때의 동작(TypeError)은 다루지 않습니다." → "…그 클래스로 인스턴스를 만들 때의 동작(TypeError)은 class extends null 개념에서 다룹니다." related 끝에 'class-extends-null'.
  - `set-prototype-of/content.mdx:147`: "클래스의 `extends null`과 모듈 네임스페이스 객체의 프로토타입도 다루지 않습니다." → "모듈 네임스페이스 객체의 프로토타입도 다루지 않습니다. 클래스의 `extends null`은 [class extends null](/concepts/class-extends-null)에서 다룹니다."
  - `set-prototype-of/meta.ts:79`: "클래스의 extends null과 모듈 네임스페이스 객체의 프로토타입은 다루지 않습니다." → "모듈 네임스페이스 객체의 프로토타입은 다루지 않고, 클래스의 extends null은 class extends null 개념에서 다룹니다." related 끝에 'class-extends-null'.
- 수정(순위·등록): navigation.spec.ts(N≥43 +1, 113→114, 새 블록 43(이전 '/concepts/class-inheritance', 다음 '/concepts/class-accessors', 기존 블록과 같은 표기), class-inheritance 블록 다음 href·class-accessors 블록 이전 href, '객체' 배열 43 이상 +1), helpers.ts(CLASS_EXTENDS_NULL_PATH), responsive.spec.ts(113→114, 가로 스크롤 케이스), a11y.spec.ts(케이스 'class extends null'), app/lib/concepts.test.ts(114), ConceptPager.test.tsx(114), content-guide.md(e2e 목록 끝 `class-extends-null`), build-output.test.ts(describe: "예제 결과 표"·"비교 표" region, details 4개)
- finalize 때: 로드맵 12 문서 1번 행 대기→완료(로드맵 문서도 이 커밋에 포함), 진행 기록, reviewedAt 그날 날짜.
- 변경하지 않음: 공통 코드, 연결 문장 밖의 다른 개념, class-inheritance·set-prototype-of의 예제·concept.test.

## 5. 위험 요소
- 원인 오귀속("프로토타입이 null이라서") → 표현 원칙, 축 5와 예제 4, 모델 4A, 흔한 오해 1
- V8 메시지의 null이 오해를 강화 → 축 4, 흔한 오해 1, 예제는 e.name만 출력
- "부모 생성자는 extends에 쓴 값" 모델 → 축 3의 확인용 코드(setPrototypeOf, 뒤 개념 밝힘), concept.test 모델 실행
- "extends null = 상속 없음" → 예제 3 1번째 줄(ReferenceError), 모델 3A, 흔한 오해 2
- "정의할 때 TypeError" → 예제 1의 `defined`, 모델 1B
- "생성자를 쓰면 super()가 자동으로 불린다" → 예제 3, 모델 3B, 흔한 오해 3
- 오류 시점(new 시작 vs super 검사) → 예제 2(`arg`), 모델 2A
- return 규칙 과잉 일반화(원시 값, 필드 미설치) → 표현 원칙, 축 6, simplifications, goals
- 장 순서 → 2절, 금지 패턴(예제): `/\.push\(|\.join\(|JSON\.|setPrototypeOf|Reflect\./`
- 산문의 `{`·`}` → 표현 원칙, build로 확인
- 순위 갱신 누락 → 작업 4 스크립트 대조
- 끼운 문장 뒤 지시어(class-inheritance 56행·set-prototype-of 147행) → 작업 5 완료 조건

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "class-extends-null|class extends null|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/class-extends-null`: 학습 순서 43 / 114, 이전 class-inheritance, 다음 class-accessors
  2. 결과 표 4행·비교 표 3행, 칸에 백틱이 보이지 않음, NOTE 인용의 중괄호가 글자로 보임
  3. 예제 1 퀴즈 오답·정답 피드백
  4. 375px 가로 스크롤 없음, 콘솔 오류 0
  5. class-inheritance의 다음·class-accessors의 이전이 새 페이지, class-inheritance 56행과 set-prototype-of 147행의 새 링크

## 7. 미확정 사항
- [미확정] 책 25장이 `extends null`을 다루는지 확인하지 못했다(작업 환경에 책 없음). 페이지가 책 범위를 언급하지 않으므로 구현 방향에는 영향이 없다.

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 4개(부록 원문 그대로, 원본: /private/tmp/claude-502/s/772224708651/scratchpad/en/ex/basic.js·super-call.js·ctor-return.js·null-proto-parent.js), meta.ts, route.tsx, tables.ts
- meta
  - slug `class-extends-null`, category `objects`, order 242, reviewedAt null
  - title: "class extends null: class N extends null {}은 왜 new N()이 TypeError일까"
  - summary(158자, '객체' 없음): "extends null은 클래스를 파생 클래스로 만들어, 기본 생성자와 super()가 부모 생성자로 꺼낸 Function.prototype이 생성자가 아니라 TypeError가 납니다. 프로토타입이 null이어서가 아니며, Object.create의 결과를 return하면 됩니다."
  - tags: 'extends null', 'class', '파생 클래스', 'super', '기본 생성자', 'ConstructorKind', 'Function.prototype', 'TypeError', 'ReferenceError'
  - goals(백틱 없음)
    1. "class N extends null이 정의 단계에서는 성공하고, N.prototype의 프로토타입을 null로, N 자신의 프로토타입을 Function.prototype으로 정한다는 것을 설명할 수 있다."
    2. "extends 절이 있으면 값이 null이어도 파생 클래스가 되어, 기본 생성자와 super()가 클래스의 프로토타입에서 꺼낸 부모 생성자 Function.prototype이 생성자가 아니라 TypeError가 난다는 것을 설명할 수 있다."
    3. "super()의 인수가 생성자 검사보다 먼저 평가된다는 것으로 오류가 나는 지점을 예측할 수 있다."
    4. "프로토타입이 null인 생성자 함수를 상속한 클래스는 만들어진다는 반례로, TypeError의 원인이 프로토타입이 아니라 부모 생성자라는 것을 구별할 수 있다."
    5. "extends null 클래스의 생성자에서 super()를 부르지 않고 끝나면 ReferenceError, Object.create의 결과를 return하면 그 값이 결과가 된다는 것을 예측할 수 있다."
  - prerequisites: class-inheritance('클래스 상속과 super'), class-basics('클래스 기초'), prototype-chain('프로토타입 체인'), new-operator('new 연산자')
  - related: class-inheritance, class-basics, prototype-chain, new-operator, set-prototype-of, error-handling
  - examples: basic.js ['defined function', 'TypeError', 'true null'], super-call.js ['start > arg > TypeError'], ctor-return.js ['ReferenceError', 'true hi undefined'], null-proto-parent.js ['true true', 'true undefined']
  - simplifications(평문, 백틱 없음)
    1. 실행: Node 24 vm 스크립트, 'use strict' 접두에도 같음(클래스 본문은 항상 strict), console은 호스트 API, 예제의 try…catch와 e.name은 try/catch/finally 개념에서 다룸.
    2. 오류 메시지: 메시지 문구는 명세가 정하지 않으며, 본문의 문구는 Node 24와 Chromium에서 실측한 V8 문구다. 다른 엔진은 확인하지 않았다.
    3. 확인용 코드의 Object.setPrototypeOf는 프로토타입 바꾸기 개념에서 다루며, 이 페이지는 클래스의 부모를 바꾸는 방법을 권하거나 자세히 다루지 않는다. newTarget을 바꾸는 호출은 Reflect.construct와 함수 프록시 개념에서 다룬다.
    4. return한 값: 생성자에서 다른 값을 return하는 경로에서는 그 클래스의 인스턴스 필드와 private 요소가 설치되지 않으며, 이 페이지는 필드·private 요소가 없는 클래스만 예로 든다.
    5. 명세: 기본 생성자에 대한 명세 NOTE는 비규범이며 규범 단계는 클래스의 [[Prototype]]을 꺼내 생성자인지 검사하는 것이다. 명세 링크는 초안, 인용은 두 판 같은 문장만.
  - references: ClassDefinitionEvaluation(`sec-runtime-semantics-classdefinitionevaluation`), SuperCall(`sec-super-keyword-runtime-semantics-evaluation`), GetSuperConstructor(`sec-getsuperconstructor`), ECMAScript 함수 [[Construct]](`sec-ecmascript-function-objects-construct-argumentslist-newtarget`), Properties of the Function Prototype Object(`sec-properties-of-the-function-prototype-object`), IsConstructor(`sec-isconstructor`), MDN en-US extends(앵커는 구현 때 존재 확인)
- tables.ts: resultRows 4행(예제 제목 + 출력), compareRows 3행(3절)
- 완료 조건: `npx vitest run tests/examples.test.ts -t class-extends-null` 통과, 예제가 부록과 바이트 일치.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~6. 비교 표는 축 6 끝.
- 첫 문장: "`class N extends null {}`은 오류 없이 정의되지만, `new N()`을 부르면 TypeError가 납니다." 이어서 `N.prototype`의 프로토타입이 null이라서일까라는 질문(답은 아니오)으로 시작.
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행").
- 퀴즈 4개(정답 위치 1·0·2·1): 부록
- 흔한 오해 3개
  1. "프로토타입이 null이라서 인스턴스를 만들 수 없다": 예제 4(같은 조건에서 부모만 생성자면 성공), 모델 4A, V8 메시지의 null은 검사한 값이 아니라는 문장
  2. "extends null은 아무것도 상속하지 않는 기반 클래스와 같다": 예제 3 1번째 줄(ReferenceError), 모델 3A
  3. "super() 없이 생성자를 쓰면 기반 클래스처럼 만들어진다(super가 알아서 불린다)": 예제 3, 모델 3B
- 확인용 코드(본문, concept.test와 1:1): `new (Function.prototype)()`은 TypeError이고 `typeof Function.prototype`은 `function`. `class N extends null {}` 뒤 `Object.setPrototypeOf(N, Object)`를 하면 `typeof new N()`은 `object`이고 그 결과의 프로토타입의 프로토타입은 null.
- 완료 조건: 본문 모든 결과 주장이 예제·모델·확인용 코드·명세 문장으로 뒷받침, `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, `npm run build`로 MDX 컴파일(산문에 맨 중괄호 없음).

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 탐침.
- 오답 모델 11개(부록) 치환 실행. 치환은 모두 같은 줄 안에서 해 멈춤 행 번호가 원본과 같게 한다. 치환 횟수 단언, 부록 값과 대조, 퀴즈 오답 칸과 대조.
- "부모 생성자는 extends에 쓴 값이다" 모델을 확인용 코드에 적용한 실행(TypeError 예측)과 실제(object) 대조.
- 탐침: V8 메시지 문구(본문 문장과 1:1), 원시 값 return TypeError, 필드 미설치(simplifications 4 근거).
- 퀴즈 choices·answer, 결과 표·비교 표 칸 대조, 확인용 코드 1:1.
- 인용문이 두 판 공통 문장인지(문자열 고정), 규범 단계와 NOTE 구분 문장 단언.
- 금지 패턴: 본문 `/테스트/`, `/\beval\b/`, `/\d+번 줄/`, 원인 단정 `/null이라서 TypeError|null을 상속할 수 없/`(Callout 제목 제외), 예제 `/\.push\(|\.join\(|JSON\.|setPrototypeOf|Reflect\./`.
- 메타(summary 160자 이하, '객체' 없음, reviewedAt 값은 단언하지 않음), 연결 단언(class-inheritance 56행·meta 111, set-prototype-of 147행·meta 79, related).
- 완료 조건: `npx vitest run app/concepts/class-extends-null` 통과.

### 4. 순위·등록
- acf0244와 같은 종류. 완료 조건: `/ 113`·`113번째`·`toHaveCount(113)`·`toBe(113)` 0건, navigation N≤42 그대로·N≥43 +1(스크립트 대조), 새 블록 43, class-inheritance 다음·class-accessors 이전 href, '객체' 배열 43 이상 +1·개수 25(네 곳), ConceptPager `114 / 114`, concepts.test 114.

### 5. 연결
- 4절 문장과 related. 완료 조건: `npx vitest run app/concepts/class-inheritance app/concepts/set-prototype-of` 통과, diff가 4절 문장·related뿐, 수정 문장 다음 문장의 지시어 유지.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목.

### 7. 사용자 검토 반영(2026-12-11)
- 용어(검토 1): 클래스 자신의 프로토타입은 "클래스(N) 자신의 [[Prototype]]", 생성자 함수의 `prototype` 프로퍼티는 "`prototype` 프로퍼티가 null인 생성자 함수", 인스턴스 쪽은 "N.prototype의 프로토타입"으로 통일한다. goals 1·2·4, summary, 예제 4 제목(tables 포함), 축 1·3·5 제목과 문장, 세 갈래 문단과 흔한 오해 1·3, 퀴즈 explanation이 대상이다. "프로토타입"이 어느 것인지 문맥 없이 남는 곳을 없앤다.
- 읽는 시점(검토 2): 축 3의 "그 시점"을 "부모 생성자를 꺼내는 그때(명시적 `super(...)`라면 인수를 평가하기 전)"로 바꾼다. 명세 순서 문장에 V8 차이를 단순화 목록으로 넘긴다. simplifications에 추가: 명세는 인수 평가 전에 부모 생성자를 꺼내지만 Node 24에서는 인수를 평가하는 도중에 클래스 자신의 [[Prototype]]을 바꾸면 바뀐 값을 쓴다, 이 페이지의 예제는 그렇게 바꾸지 않아 영향이 없다. concept.test에 Node 탐침(`super(Object.setPrototypeOf(P, Object))` → object)을 둔다.
- 하위 클래스(검토 3): summary의 "Object.create의 결과를 return하면 됩니다"를 뺀다. 예제 3 설명 뒤에 확인용 코드 3을 둔다: `M`을 상속한 `class S extends M`의 `new S()`는 `S`의 인스턴스가 아니고(`instanceof S`가 false) `S`의 메서드가 없으며, `Object.create(new.target.prototype)`을 return하면 `S`의 인스턴스가 된다(new.target은 클래스 상속과 super의 "파생 생성자의 return과 new.target" 링크).
- 모델 4B(검토 4): 이름을 "클래스를 정의할 때 F.prototype이 null이면 C.prototype의 프로토타입으로 Object.prototype을 대신 쓴다"로 좁힌다. 예제 4 결과와 이유에 한 문장: `new F()`처럼 생성자 함수를 직접 부를 때는 `F.prototype`이 객체가 아니면 `Object.prototype`이 쓰이지만([프로토타입 체인](/concepts/prototype-chain)), `new C()`의 인스턴스 프로토타입은 newTarget인 `C`의 `prototype`에서 오므로 `F.prototype`은 관여하지 않는다. 두 사실을 concept.test 탐침으로 고정한다.
- 정의 조건(검토 5): 축 1에 "값이 생성자여도 그 `prototype` 프로퍼티가 객체도 null도 아니면 정의할 때 TypeError이고, 예제 4의 `F.prototype = null`은 이 검사를 통과한다"를 더하고 탐침으로 고정한다.
- 완료 조건: `npx vitest run app/concepts/class-extends-null tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, 용어 grep(아래 금지 패턴) 0건, summary 160자 이하·'객체' 없음, 전체 검증·test:build·새 페이지 e2e 통과.
  - 금지 패턴(본문·goals·summary, Callout 제목 포함): `/(^|[^.\w])프로토타입이 null인 (부모 )?생성자/`, `/클래스의 프로토타입/`, `/N 자신의 프로토타입/`, `/그 시점의/`

## 9. 추가 개선 후보
- 클래스의 부모를 바꿔 super()가 생성자를 찾게 하는 방법(set-prototype-of와 함께), Reflect.construct로 extends null 클래스를 만드는 경우.

## 변경 이력
- 2026-12-11 (계획 검토): Architect·Critic 독립 검토 반영 — 영향 단계 1·2·3
  - 원인 분리 반례 예제 4(prototype이 null인 생성자 함수 F를 extends하면 성공, Critic HIGH)를 넣고 모델 4A·4B를 더했다.
  - V8 메시지("Super constructor null of N")가 오해를 강화한다는 지적(두 검토 HIGH)에 축 4와 흔한 오해 1, simplifications 2를 더했다. 문구는 Node 24·Chromium 실측.
  - "부모 생성자는 extends에 쓴 값" 모델을 setPrototypeOf 확인용 코드(뒤 개념 밝힘)로 배제한다.
  - 파생 생성자 return 규칙의 원시 값 분기와 필드 미설치를 goals·축 6·simplifications에 넣었다.
  - class-inheritance 예제 3·4·8과의 겹침을 적고 예제 3을 한 예제(super 없음 + Object.create return)로 줄였다.
  - `Object.create(null)` 확인용 코드는 prototype-chain 예제 10 링크로 바꿨다.
  - 인용은 두 판 공통 문장으로 확정하고, 산문의 모든 중괄호 규칙으로 넓혔다. Function prototype 절을 references에 더했다.
  - summary를 '객체' 없이 정확하게 고쳤다(158자). navigation href 표기(문자열 리터럴)를 바로잡았다.

- 2026-12-11 (구현 중): 계획 문안과 달라진 점 — 영향 단계 2·3
  - 모델 2A 이름을 "TypeError는 인수를 평가하기 전에 난다"로 바꿨다. 치환(`super(` 앞 throw)이 생성자 본문 안이라 "new를 시작할 때(본문 전)"와 맞지 않았다. 출력은 같다.
  - 모델 3B 이름을 "`super()`가 알아서 불린다"로 바꿨다(엔진 표현 회피). 모델 4A 치환 위치는 부록 문안대로 5행 `const c = new C();` 앞 같은 줄이다.
  - 흔한 오해 3 제목을 "생성자를 직접 쓰면 super()가 알아서 불린다"로 좁혔다. 오해 2(기반 클래스와 같다, 모델 3A)와 겹치지 않고 근거 모델 3B와 맞추기 위해서다.
  - 세 갈래 문단 끝 문장에 "클래스의 프로토타입을 바꾸지 않는 한"을 더했다(확인용 코드 2가 반례). 단순화 4는 "객체를 return하는 경로"로 좁혔다.
  - concept.test에 Chromium 메시지 실측, return 세 갈래, private 요소 미설치, 호출 시점 프로토타입 탐침을 더했다(abort-controller 등과 같은 launchBrowser 방식).
- 2026-12-11 (사용자 검토): 용어 통일·V8 읽기 시점 차이·하위 클래스에서 깨지는 return·모델 4B 범위·정의 시점 조건 5건 반영 — 영향 단계 1~3, 작업 7(Node 24로 5건 모두 재현 확인)
## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### basic.js → `defined function` / `TypeError` / `true null`
```js
class N extends null {}
console.log('defined', typeof N);
try {
  new N();
} catch (e) {
  console.log(e.name);
}
console.log(Object.getPrototypeOf(N) === Function.prototype, Object.getPrototypeOf(N.prototype));
```
### super-call.js → `start > arg > TypeError`
```js
let steps = 'start';
class N extends null {
  constructor() {
    super((steps += ' > arg'));
    steps += ' > after super';
  }
}
try {
  new N();
} catch (e) {
  steps += ' > ' + e.name;
}
console.log(steps);
```
### ctor-return.js → `ReferenceError` / `true hi undefined`
```js
class A extends null {
  constructor() {}
}
try {
  console.log(typeof new A());
} catch (e) {
  console.log(e.name);
}
class M extends null {
  constructor() {
    return Object.create(M.prototype);
  }
  hello() {
    return 'hi';
  }
}
const m = new M();
console.log(m instanceof M, m.hello(), typeof m.toString);
```
### null-proto-parent.js → `true true` / `true undefined`
```js
function F() {}
F.prototype = null;
class C extends F {}
console.log(Object.getPrototypeOf(C.prototype) === null, Object.getPrototypeOf(C) === F);
const c = new C();
console.log(c instanceof C, typeof c.toString);
```

### 오답 모델(치환 실행 결과, 같은 줄 안 치환)
- 1A "extends null은 프로토타입 없는 인스턴스를 바로 만드는 기반 클래스다": `class N extends null {}`→`class N {} Object.setPrototypeOf(N.prototype, null);` → `defined function / true null`
- 1B "extends null이면 클래스 정의부터 TypeError다(extends 42처럼)": →`class N extends 42 {}` → `(1행에서 TypeError로 멈춤)`
- 1C "클래스 자신의 프로토타입도 null이다": 2행 앞에 같은 줄로 `Object.setPrototypeOf(N, null);` → `defined function / TypeError / false null`
- 2A "TypeError는 new를 시작할 때(생성자 본문 전에) 난다": 4행 `super(` 앞에 같은 줄로 `throw new TypeError();` → `start > TypeError`
- 2B "extends null은 extends Object와 같다": `extends null`→`extends Object` → `start > arg > after super`
- 3A "생성자를 직접 쓰면 super 없이 기반 클래스처럼 만들 수 있다": A의 `extends null` 제거 → `object / true hi undefined`
- 3B "생성자를 쓰면 엔진이 super()를 자동으로 부른다": A의 `constructor() {}`→`constructor() { super(); }` → `TypeError / true hi undefined`
- 3C "파생 생성자는 객체를 return해도 반드시 super()를 거친다": 11행 `return` 앞에 같은 줄로 `super();` → `ReferenceError / (17행에서 TypeError로 멈춤)`
- 3D "extends null이어도 체인 끝에는 Object.prototype이 있다": M의 `extends null` 제거 → `ReferenceError / true hi function`
- 4A "프로토타입 체인 끝이 null인 파생 클래스는 만들 수 없다": 5행 앞에 같은 줄로 `if (Object.getPrototypeOf(C.prototype) === null) throw new TypeError();` → `true true / (5행에서 TypeError로 멈춤)`
- 4B "prototype이 null이면 Object.prototype을 대신 쓴다": `F.prototype = null;`→`F.prototype = Object.prototype;` → `false true / true function`
- (확인용 코드) "부모 생성자는 extends에 쓴 값(null)이다": 확인용 코드에서 `new N()` 앞에 throw → TypeError(실제는 `object true`)

### 퀴즈(정답 위치 1·0·2·1)
- 예제 1: ['(1행에서 TypeError로 멈춤)'(1B), 'defined function / TypeError / true null'(정답), 'defined function / true null'(1A), 'defined function / TypeError / false null'(1C)]
- 예제 2: ['start > arg > TypeError'(정답), 'start > TypeError'(2A), 'start > arg > after super'(2B)]
- 예제 3: ['object / true hi undefined'(3A), 'TypeError / true hi undefined'(3B), 'ReferenceError / true hi undefined'(정답), 'ReferenceError / true hi function'(3D)]
- 예제 4: ['true true / (5행에서 TypeError로 멈춤)'(4A), 'true true / true undefined'(정답), 'false true / true function'(4B)]

### 비교 표(compareRows)
| 만드는 방법 | 결과 | 체인 | toString | 근거 |
| - | - | - | - | - |
| new N() (extends null, 기본 생성자) | TypeError | - | - | 예제 1 |
| 생성자에서 return Object.create(M.prototype) (extends null) | M의 인스턴스 | M.prototype 다음 null | 없음 | 예제 3 |
| new C() (prototype이 null인 생성자 함수 F를 extends) | C의 인스턴스 | C.prototype 다음 null | 없음 | 예제 4 |

## 구현 진행

- baseline (2026-12-11, `acf0244`): lint·format:check·typecheck 통과 / npm test 227 파일·9410 테스트 통과 / test:build·e2e는 직전 커밋(acf0244)에서 통과
- [x] 1~3. 개념 폴더(예제 4·meta·tables·content·concept.test) — 예제 원본과 바이트 일치, `npx vitest run app/concepts/class-extends-null` 통과, 메인이 본문 5곳(new로 호출, 세 갈래 끝 문장, 모델 1C 설명, 흔한 오해 3, 단순화 4)을 고침
- [x] 4. 순위·등록 — navigation pager 43~114 연속(스크립트 대조), '객체' 배열 43 이상 +1·25개, 113 고정 0건
- [x] 5. 연결 — class-inheritance 56행·meta, set-prototype-of 147행·meta, related. 다음 문장 지시어 없음
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 228파일·9487 통과, test:build 876 통과, e2e navigation 16·새 페이지 8 통과. 브라우저: 43 / 114·이전 class-inheritance·다음 class-accessors, 표 2개(3·4행, 백틱 없음), NOTE 중괄호 글자로 표시, 퀴즈 오답 피드백, 375px 가로 스크롤 없음, 콘솔 오류 0, 두 페이지 새 링크·class-inheritance 다음 개념
- 리뷰 1차(정확성·요구사항, 엣지 케이스·실패 경로 Sonnet 2): High 3 (수정, 메인 직접) · Low 1 (보고) → 수정 범위 재리뷰 통과
  - High(수정): `meta.ts` related에 reflect-construct 누락(단순화 3이 이름으로 가리킴, AGENTS 규칙) → 추가하고 concept.test related 고정값 갱신
  - High(수정): `content.mdx` 흔한 오해 3 끝 문장 "객체를 return해야"가 같은 페이지 확인용 코드 2의 반례로 깨짐 → "클래스의 프로토타입을 바꾸지 않는 한" 단서
  - High(수정): `content.mdx` 축 5 "예제 1과 4에서 달라진 것은 부모 생성자" 원인 귀속 → extends 값도 다르다는 것과 그것이 원인이 아님을 확인용 코드 2로 넘김
  - Low(보고): `content.mdx` 예제 절·`meta.ts` simplifications 1의 "클래스 본문은 항상 strict mode이고 … 붙여도 출력이 같습니다"가 인과로 읽힐 수 있음(출력이 같은 이유는 sloppy 의존 동작이 없어서)
- 리뷰 수정 뒤 전체 재검증: lint·format:check·typecheck 통과, npm test 228파일·9487 통과, test:build 876 통과, e2e 새 페이지 8 통과. 검수 가이드 `.claude/review/class-extends-null-2026-12-11.md`
- [x] 7. 사용자 검토 반영(5건, Node 24로 재현 확인 후) — 용어 통일(금지 패턴 6개 0건), Node 24 읽기 시점 차이(단순화 6·탐침 2), 확인용 코드 3(하위 클래스·new.target.prototype), 모델 4B 범위와 new F() 대비 문장, 정의 시점 prototype 검사 문장. 메인이 1C 설명·단순화 5·Node 24 괄호 용어를 더 고침. 재검증: lint·format:check·typecheck 통과, npm test 228파일·9493 통과, test:build 876 통과, e2e navigation 16·새 페이지 8 통과, 브라우저 h3 앵커·콘솔 오류 0
- [x] 사용자 재검토 반영(3건) — 모델 1A 이름을 "체인이 N.prototype에서 끝나는(Object.prototype이 없는) 인스턴스"로(결과와 이유·퀴즈 explanation), 확인용 코드 3 첫 문장 정리(concept.test 1:1 갱신), 3번 참조는 new-operator에 해당 동작이 없고 prototype-chain 33행이 다루므로 유지. 재검증: lint·format:check·typecheck 통과, npm test 228파일 통과, test:build 876 통과, e2e 새 페이지 8 통과

## 구현 결과

### 계획 대비 실제 구현

- 계획의 예제 4·퀴즈 4·표 2·흔한 오해 3·오답 모델 11·연결 4곳·순위 갱신을 그대로 구현했다. 확인용 코드는 사용자 검토로 3개가 되었다(하위 클래스).
- 달라진 점은 변경 이력에 있다: 모델 2A·3B·1A·4B 이름, 흔한 오해 3 제목, 세 갈래 문단의 단서, 용어 통일, Node 24 읽기 시점 차이(단순화 6), 정의 시점 prototype 검사, summary에서 return 해법 문장 제거.
- concept.test에 계획에 없던 탐침을 더했다: Chromium 메시지 실측, return 세 갈래, private 미설치, 호출 시점·인수 평가 중 [[Prototype]], new F()와 new C()의 프로토타입, G.prototype = 42.

### 코드 리뷰

- 자동 리뷰 High 3건(related의 reflect-construct, 흔한 오해 3 과잉 일반화, 예제 1·4 대비 원인 귀속)을 고쳤다. 사용자 검토 5건과 재검토 3건(그중 참조 링크 1건은 확인 후 유지)을 반영했다.
- 남긴 Low 1건: 예제 절·단순화 1의 "클래스 본문은 항상 strict mode이고 … 붙여도 출력이 같습니다"가 인과로 읽힐 수 있음(사용자가 고치지 않고 승인).

### 후속 작업

- [ ] 로드맵 12의 2번 super 프로퍼티 대입(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단

- [Claude 판단] V8 오류 메시지를 Node vm뿐 아니라 Chromium에서도 concept.test로 실측해 고정했다 — 본문이 "Node 24와 Chromium(V8)"이라고 쓰므로 두 실행 환경을 모두 근거로 둔다. 대안은 Node만 쓰고 본문을 "Node 24"로 좁히는 것.
- [Claude 판단] 요약문에서 "Object.create의 결과를 return하면 됩니다"를 빼고 "N.prototype의 프로토타입이 null이어서가 아닙니다"로 끝냈다 — 검토가 두 안을 주었고, 해법 문장은 하위 클래스에서 깨지며 '객체' 낱말 없이는 조건을 정확히 쓰기 어려워 원인 부정으로 마무리했다.
- [Claude 판단] 하위 클래스 문제를 단순화 목록이 아니라 본문 확인용 코드 3으로 보였다 — 단순화 목록도 실행 근거가 있어야 하고, new.target은 이미 배운 class-inheritance의 절이라 본문에서 링크할 수 있다.
- [무검토 승인] TypeError의 원인을 떼어 내는 반례로 예제 4(prototype 프로퍼티가 null인 생성자 함수 F를 extends하면 성공)를 넣었다 — 대안은 setPrototypeOf로 1A 모델을 보이는 것이었지만 뒤 순서 개념이라 본문 예제로 쓸 수 없었다.
- [무검토 승인] "부모 생성자는 extends에 쓴 값"이라는 모델은 뒤 순서 개념(setPrototypeOf)을 쓰는 확인용 코드 한 줄로만 배제하고, 예제에는 쓰지 않았다.
- 사용자 검토로 용어를 "클래스 자신의 [[Prototype]] / prototype 프로퍼티 / N.prototype의 프로토타입"으로 나눴고, Node 24가 super 인수 평가 중 바뀐 [[Prototype]]을 쓰는 차이를 단순화 목록에 밝혔다.

#### 배경지식

- ClassDefinitionEvaluation: heritage가 null이면 protoParent는 null, constructorParent는 %Function.prototype%. ClassHeritage가 있으면 값과 상관없이 [[ConstructorKind]]는 derived.
- 파생 생성자의 부모 생성자는 GetSuperConstructor가 활성 함수의 [[GetPrototypeOf]]()로 꺼낸다(extends에 쓴 값을 기억하지 않음). Function.prototype은 [[Call]]만 있고 [[Construct]]가 없다.
- 파생 생성자의 [[Construct]] 결과: 객체를 return하면 그 객체, undefined면 this 바인딩(초기화 안 됐으면 ReferenceError), 그 밖의 값이면 TypeError. 객체 return 경로에서는 인스턴스 필드·private 요소가 설치되지 않는다.
- 인스턴스의 [[Prototype]]은 newTarget의 prototype에서 온다. 생성자 함수를 직접 new하면 prototype이 객체가 아닐 때 Object.prototype으로 대신하지만, 클래스 정의는 F.prototype이 null이면 C.prototype의 프로토타입을 그대로 null로 둔다.

#### 확인 질문

1. `class N extends null {}`에서 `N.prototype`의 프로토타입이 null인 것은 왜 TypeError의 원인이 아닌가?
   <details><summary>답</summary>예제 4에서 `prototype` 프로퍼티가 null인 생성자 함수 F를 상속한 C도 `C.prototype`의 프로토타입이 null이지만 `new C()`가 성공한다. 차이는 부모 생성자로 꺼낸 값(F는 생성자, Function.prototype은 생성자가 아님)이다(content.mdx 축 5, 예제 4).</details>
2. V8 메시지 "Super constructor null of N"의 null은 무엇을 뜻하지 않는가, 그리고 그 근거는?
   <details><summary>답</summary>명세가 검사한 값이 null이라는 뜻이 아니다. 명세가 검사하는 값은 클래스 자신의 [[Prototype]]인 Function.prototype이고, `extends Object` 클래스의 [[Prototype]]을 Function.prototype으로 바꿔도 같은 문구가 나온다(축 4, concept.test 오류 메시지(V8)).</details>
3. 왜 요약문에서 "Object.create의 결과를 return하면 됩니다"를 뺐나? 그 해법이 깨지는 조건은?
   <details><summary>답</summary>`M.prototype`을 코드에 적으면 M을 상속한 S의 `new S()`가 S의 인스턴스가 되지 않는다(확인용 코드 3). 하위 클래스까지 고려하면 `Object.create(new.target.prototype)`을 쓴다. 해법을 요약에 두면 유일하고 안전한 방법처럼 읽힌다(사용자 검토 3).</details>
4. 명세와 Node 24가 다르게 동작하는 입력은 무엇이고, 페이지의 예제가 그 차이에 영향을 받지 않는 이유는?
   <details><summary>답</summary>`super(Object.setPrototypeOf(P, Object))`처럼 인수 평가 중 클래스 자신의 [[Prototype]]을 바꾸면 Node 24는 바뀐 값을 써서 성공하고, 명세대로면 인수 평가 전에 꺼낸 Function.prototype으로 TypeError다. 예제 2의 인수는 [[Prototype]]을 바꾸지 않는다(단순화 6, concept.test Node 24 탐침).</details>
5. Chromium 메시지 실측을 concept.test에서 빼면 무엇이 근거 없이 남는가?
   <details><summary>답</summary>본문 축 4와 단순화 2의 "Node 24와 Chromium(V8)에서" 중 Chromium 쪽 문구 주장이 실행 근거 없이 남는다(concept.test 오류 메시지(V8) > Chromium).</details>
