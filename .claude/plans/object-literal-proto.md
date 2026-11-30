# 객체 리터럴의 __proto__(object-literal-proto) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-11-30
- 기준: `main` @ `bf618bd` (작업 트리에 로드맵 6 문서의 4번 제외 기록만 미커밋)

## 0. 요약
- 목적: "객체 리터럴의 __proto__ 키: JSON.parse에서는 왜 프로토타입을 정하지 않을까"를 묻는 `object-literal-proto` 페이지를 추가한다(order 421, 학습 순서 74번째/88, ecmascript, category objects). PropertyDefinitionEvaluation이 계산된 키가 아닌 `__proto__: 값`만 [[SetPrototypeOf]]로 처리하고 ParseJSON 평가에서는 이 처리를 끈다는 것, 그 밖의 경로(계산된 키·단축 표기·메서드·객체 스프레드는 정의, 대입·Object.assign은 `Object.prototype.__proto__` 접근자)가 어떻게 갈리는지 명세 단계로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 7개, 퀴즈 7개, 결과 표 7행, 형태별 정리표 1개, 흔한 오해 4개, 시뮬레이터 없음)와 연결 2개 페이지(prototype-chain 본문·simplifications, json simplifications), 74번째 이후 순위 +1, '객체' 검색 23개, e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: "리터럴의 `__proto__:`도 접근자(setter)를 부른다", "`__proto__` 키는 모두 프로토타입을 정한다", "JSON.parse도 리터럴과 같다", "Object.assign이 Object.prototype을 바꾼다" 같은 틀린 모델과, 리터럴 규칙(명세 본문)과 접근자(Normative Optional, Legacy)를 섞어 쓰는 것, 로드맵이 적은 "부록 B" 근거가 현재 명세와 다른 것.
- 복잡도: 중간 · Consensus: 수행(Architect REVISE: HIGH 1·MEDIUM 4·LOW 5, Critic REVISE: HIGH 1·MEDIUM 7·LOW 10 → 첫 평문 줄의 `_` 제거, summary·정리표·h3 6의 조건 한정, setter 호출 수 탐침, related 3개 추가, 영어 인용 삭제, ParseJSON을 명세의 정의로 서술, 값 식 평가 명시, primitive-methods 판정 기록)
- 미확정: 없음(제목은 2026-11-30 사용자가 안 B를 골랐다)

## 1. 요구사항
- 로드맵(`.claude/plans/concept-roadmap-extras-6.md` 5번, 2026-11-27 확정, 4번은 2026-11-30 제외)의 5번 개념을 쓴다.
- 사용자 선택(2026-11-30): order 421(`json` 420과 `structured-clone` 425 사이), JSON.parse 포함 범위. 리터럴 문법, 계산된 키·단축 표기·메서드, JSON.parse, 객체 스프레드와 Object.assign의 차이, `Object.create(null)` 객체에 대입, 중복 SyntaxError를 다룬다.
- 시각화: 표 + 퀴즈(로드맵 안, 시뮬레이터 없음).
- 유지할 동작: 기존 87개 페이지 내용·순서(74번째 이후 +1, 5절의 연결 문장 외), 공통 코드.
- 제외 범위: `Object.setPrototypeOf`·`Reflect.setPrototypeOf` 자체, 객체 리터럴 메서드의 `super`(`arrow-functions` 예제 5가 `Object.setPrototypeOf`로 이미 다룸, `class-inheritance` simplifications는 그대로), `__defineGetter__` 같은 다른 레거시 메서드, 프로토타입 오염 같은 보안 주제, 클래스 필드 이름 `__proto__`, 디스트럭처링 패턴의 `__proto__`(중복 허용), JSON.rawJSON.

## 2. 사실과 추정
### 사실 (코드·실행·명세에서 확인)
- 순위: order가 421보다 작은 개념 73개 → 74번째/88. 이전 `json`(420, 73번째), 다음 `structured-clone`(425, 74→75번째). `tests/e2e/navigation.spec.ts:786-812`가 json 블록('학습 순서 73 / 87', 다음 structured-clone `:796-799`)과 structured-clone 블록('74 / 87', 이전 json `:805-808`)을 고정한다.
- 홈 검색(`app/lib/concepts.ts:91-99`, title·summary·tags 부분 문자열): 제목에 '객체'가 들어가므로 '객체' 검색 결과가 22 → 23개다. 고칠 곳: `tests/e2e/navigation.spec.ts:38`, `:53`, `:114`, `:155`의 `toHaveCount(22)`와 `:121-144` 순위 배열(73 다음에 '74'를 넣고 그 뒤 81·84 → 82·85). `tests/e2e/a11y.spec.ts:169`는 '?q=객체' axe 검사만(개수 없음). 구현 때 `sortByOrder(listConcepts())`로 다시 계산한다.
- 개념 수 87 고정 위치: `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`의 '/ 87'·`toHaveCount(87)`·'87번째' 줄들(`:99`, `:107`, `:168` 등), `tests/e2e/responsive.spec.ts`. 등록 파일 목록은 bf618bd와 같다(helpers 경로 상수, a11y '개념 페이지: 객체 리터럴의 __proto__ 키', responsive, build-output 프리렌더 블록, content-guide 경로 목록).
- 겹침(본문 확인):
  - `prototype-chain`(170): `Object.prototype`의 `__proto__` 접근자와 "Normative Optional, Legacy"(`content.mdx:14`, 오해 상자 `:411-416`), `Object.create(null)` 객체에서 `__proto__`가 `undefined`(`:122`, concept.test `:94`). `content.mdx:14` "이 페이지의 예제는 `__proto__`를 쓰지 않습니다. 객체 리터럴의 `__proto__:` 문법과 `Object.setPrototypeOf`는 별도 개념입니다.", simplifications `meta.ts:117` "… 객체 리터럴의 __proto__: 문법과 Object.setPrototypeOf는 다루지 않습니다." 상속된 setter에 대입하면 setter가 불린다(예제 7 `inherited-setter.js`, `content.mdx:52-`).
  - `spread-destructuring`(320): 객체 스프레드는 CopyDataProperties → CreateDataPropertyOrThrow(정의), Object.assign은 Set(대입), 대상의 setter 호출 여부(`content.mdx:11`, `:23-27`, 예제 3, 오해 상자 `:356`). `__proto__` 키는 다루지 않는다(grep 0).
  - `json`(420): JSON.parse와 reviver(`content.mdx:57-61`, 예제 7), simplifications `meta.ts:124` "replacer 배열의 숫자·래퍼 객체 항목, JSON.parse의 __proto__ 키 같은 세부는 다루지 않습니다.", `meta.ts:122` "… JSON.parse의 SyntaxError는 try...catch 대신 이 페이지의 테스트로 확인합니다."
  - `property-keys`(90): 계산된 프로퍼티 이름(예제 4, `content.mdx:103`).
  - `function-name`(257): simplifications `meta.ts:95` "리터럴의 __proto__: function () {}는 프로퍼티를 만들지 않고 프로토타입을 정하는 형태라 이름을 넘기지 않습니다(빈 문자열)." — 정확한 서술이고 "다루지 않음"이 아니므로 고치지 않는다.
  - `arrow-functions`(250): 객체 리터럴 메서드의 `super`를 `Object.setPrototypeOf(child, base)`로 보인다(예제 5 `method-super.js`, `content.mdx:35`).
  - `class-inheritance`(220대) simplifications `meta.ts:111` "객체 리터럴 메서드의 `super`(`__proto__`와 함께 쓰는 경우) … 다루지 않습니다" — 이 페이지가 super를 다루지 않으므로 고치지 않는다.
  - `primitive-methods`(180) simplifications `meta.ts:107` "대입할 이름이 체인에서 setter를 만나면(예: Object.prototype의 __proto__) setter가 호출되어 이 페이지의 규칙과 다르게 동작합니다"와 concept.test `:101`(strict `'a'.__proto__ = {}`). "다루지 않음" 문장이 아니고 새 페이지는 원시 값 수신자(setter의 "this가 객체가 아니면" 단계)를 다루지 않으므로 연결하지 않는다.
  - 단축 프로퍼티 표기(`{ x }`)를 설명한 페이지는 없다(grep "단축"·"shorthand": arrow-functions의 메서드 축약뿐) → 이 페이지가 한 문장으로 정의한다.
- 장 순서: 계산된 키(90), 함수 정의·Function 생성자(`function-definitions` 95), defineProperty(150), new(160), Object.create·getPrototypeOf·hasOwn(170), 메서드 축약(250), 객체 스프레드·Object.assign(320), JSON.parse·stringify(420)는 모두 앞이다. try…catch(470)·e.name(471)은 뒤 → `switch-let`·`structured-clone`처럼 오류 종류를 보이는 용도로만 쓰고 simplifications에 밝힌다.
- 명세(현재 초안, `scratchpad/expr.html`·`fo.html`·`sd.html` 2026-11-30 tc39.es multipage):
  - 리터럴의 `__proto__` 처리는 부록 B가 아니라 본문 13.2.5(Object Initializer)에 있다. 옛 앵커 `sec-__proto__-property-names-in-object-initializers`가 본문 Early Errors 절에 붙어 있다. 로드맵의 "부록 B" 표현은 쓰지 않는다. 언제 옮겨졌는지는 쓰지 않는다(판 이력 미확인).
  - PropertyDefinitionEvaluation(`PropertyName : AssignmentExpression`): ParseJSON 평가 중이면 isProtoSetter false, 아니면 키가 "__proto__"이고 IsComputedPropertyKey가 false일 때 true. isProtoSetter가 false일 때만 익명 함수에 NamedEvaluation. isProtoSetter면 값이 객체나 null일 때 `obj.[[SetPrototypeOf]](값)`을 하고, 아니면 아무것도 하지 않고 끝난다(프로퍼티도 만들지 않음). 그 밖에는 CreateDataPropertyOrThrow.
  - 단축 표기(`PropertyDefinition : IdentifierReference`)와 MethodDefinition은 이 분기가 없다 → 자기 프로퍼티를 만든다.
  - Early Errors(단축 표기·메서드·접근자의 `__proto__`도 PropertyNameList에 들어가지만 "`PropertyName : AssignmentExpression` 형태 둘 이상" 조건에 세지 않는다. 목록에서 빠지는 것은 계산된 키뿐): PropertyNameList에 "__proto__"가 둘 이상이고 그중 둘 이상이 `PropertyName : AssignmentExpression` 형태면 SyntaxError. ParseJSON용 스크립트에는 적용하지 않는다. NOTE 1: PropertyNameList는 ComputedPropertyName으로 정의한 이름을 포함하지 않는다.
  - ParseJSON: ECMA-404 검사 → "(" + text + ");"를 Script로 파싱 → 평가. NOTE 1은 같은 소스 텍스트가 JSON으로 평가될 때와 PrimaryExpression으로 평가될 때 결과가 다를 수 있다고 쓴다(17단어 문장이라 인용하지 않고 풀어 씀, ParseJSON 참고 링크), NOTE 2 중복 이름은 앞 값이 덮어쓰인다. 초안의 ParseJSON은 JSON Parse Record({[[ParseNode]], [[Value]]})를 돌려주는 등 판마다 단계 구성이 달라 단계 번호를 쓰지 않는다(Architect 확인).
  - Conformance(2절): 구현은 Normative Optional 절을 구현하지 않을 수 있고, 웹 브라우저는 일반적으로 모두 구현해야 한다. Legacy 기능은 새 코드에서 쓰거나 있다고 가정하지 말라고 쓴다(`scratchpad/conf.html`).
  - `Object.prototype.__proto__`(20.1.3.8): 접근자 { [[Enumerable]]: false, [[Configurable]]: true }, "Normative Optional, Legacy". setter: RequireObjectCoercible(this) → 값이 객체도 null도 아니면 undefined 반환 → this가 객체가 아니면 undefined → `this.[[SetPrototypeOf]](값)`이 false면 TypeError. getter: ToObject(this).[[GetPrototypeOf]]().
- 실행(Node 24.22.3, vm 스크립트, `scratchpad/olp/*.js`, `scratchpad/olp/run.mjs`): 8절 원문의 출력은 8절과 같다. 7개 모두 첫 줄에 `'use strict';`를 붙여도 출력이 같다(sloppy 의존 없음). 비ASCII 글자 없음. 모델 14개의 출력은 8절 3단계 표와 같다(`scratchpad/olp/models.mjs`).
- 확인용 탐침(본문 근거, `scratchpad/probe.js`·`probe2.js`): `{ __proto__: null }`은 프로토타입 null, `{ __proto__: undefined }`는 바뀌지 않고 자기 프로퍼티 없음, `{ get __proto__() {} }`는 자기 접근자 프로퍼티, `JSON.parse(text, (k, v) => v)`도 자기 프로퍼티, `Object.preventExtensions({})`에 `o.__proto__ = {}`는 sloppy·strict 모두 TypeError(같은 프로토타입이면 통과), 순환(`a.__proto__ = b`, b의 프로토타입이 a)은 TypeError, strict에서 `o.__proto__ = 5`는 오류 없음, `JSON.stringify({ __proto__: { x: 1 } })`은 `{}`, `JSON.stringify(JSON.parse('{"__proto__":{"x":1}}'))`는 키를 그대로 씀, 이스케이프를 쓴 문자열 키(`'\x5f_proto__':`)도 키의 값이 "__proto__"라 프로토타입을 정함, 값 식은 평가된다(`{ __proto__: (n++, 5) }` 뒤 n은 1, 키 0개), `{ __proto__: null, get __proto__() {} }`은 SyntaxError가 아님, `Object.prototype.__proto__ = {}`는 TypeError(immutable prototype), Proxy의 set 트랩이나 직접 정의한 `__proto__` setter가 체인에 있으면 대입 결과가 달라진다(Critic 탐침), setter 호출 수 탐침(Object.prototype의 접근자를 세는 setter로 감쌈): 리터럴 0회, 대입 1회, `Object.assign` 1회, 객체 스프레드 0회(출력 `0 hi / 1 hi / 2`, `scratchpad/probe3.js`), 디스트럭처링 패턴의 `__proto__` 중복은 SyntaxError가 아님.

### 추정
- 없음.

## 3. 구현 전략
- type-checking·regexp-flags와 같은 구성(표 + 퀴즈, 예제 원문 리터럴 치환으로 틀린 모델 실행, 결과 설명의 "모델이라면" 문장 대조)을 따른다. 시뮬레이터는 만들지 않는다.
- 제목 질문의 답: 리터럴의 `__proto__: 값`은 PropertyDefinitionEvaluation이 키 글자를 보고 프로토타입을 정하는 특별 처리이고, JSON.parse는 같은 글자를 ECMAScript 리터럴로 평가하면서 이 처리만 끄기 때문에 보통 자기 프로퍼티가 된다. 그래서 같은 텍스트가 리터럴에서는 프로토타입, JSON.parse에서는 데이터가 된다.
- 핵심 구분은 "정의(CreateDataPropertyOrThrow)"와 "대입(Set → 체인의 `__proto__` 접근자)"과 "리터럴 특별 처리([[SetPrototypeOf]] 직접)" 세 경로다. 형태별 정리표(쓰는 방식 / 경로 / 프로토타입이 바뀌나 / 자기 프로퍼티가 생기나)를 동작 원리 마지막 절에 두고, 각 행을 예제 출력이 뒷받침하게 한다(표 칸은 예제 줄 번호를 단다). concept.test가 행마다 그 형태의 코드를 실행해 "프로토타입이 바뀌나 / 자기 프로퍼티가 생기나" 칸과 대조한다(regexp-flags 교훈).
- 예제 3은 `delete Object.prototype.__proto__`로 접근자를 없앤 뒤에도 리터럴은 프로토타입을 정하고 대입은 자기 프로퍼티를 만든다는 것을 보인다. "리터럴도 setter를 부른다" 모델을 배제하는 유일한 출력이라 넣는다(접근자가 명세상 선택 기능이라는 설명의 근거도 됨). 예제 3이 배제하는 것은 "리터럴도 대입처럼 Set을 한다" 모델뿐이고 "접근자가 있으면 setter, 없으면 직접"이라는 섞인 모델은 배제하지 못하므로, h3 3의 "리터럴은 접근자를 부르지 않는다"는 setter 호출 수 탐침(concept.test의 본문 근거)으로 뒷받침하고 본문에는 "setter를 감싸 호출 횟수를 세면 리터럴은 0번"을 확인용 코드로 짧게 보인다. 예제 3 소개에 "이 예제는 접근자를 지운 상태를 흉내 냅니다. 브라우저 콘솔에서 따라 할 때는 새로 연 빈 페이지에서 실행합니다"를 쓴다.
- ParseJSON은 "명세가 결과를 이렇게 정의한다"를 주어로 쓴다. 엔진이 실제로 텍스트를 괄호로 감싸 스크립트로 파싱한다고 쓰지 않는다(simplifications 6). 제목의 "왜"는 명세 단계로만 답하고 설계 동기(보안·호환성)를 지어내지 않는다.
- 버린 대안: (a) order 171 리터럴만 — 사용자가 421을 골랐다. (b) `Object.setPrototypeOf` 비교 절 — 범위가 커지고 arrow-functions가 이미 쓴다. (c) 프로토타입 오염 사례 — 보안 주제는 정확한 범위를 잡기 어렵고 예제 5의 셋째 줄(다른 객체는 그대로)로 오해만 막는다. (d) 디스트럭처링 패턴 — 장 순서상 가능하지만 주제와 멀다.

## 4. 변경 파일
- 추가: `app/concepts/object-literal-proto/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples 7개).
- 수정(연결, related += 'object-literal-proto', reviewedAt 그대로):
  - `app/concepts/prototype-chain/content.mdx:14` 마지막 문장 → "객체 리터럴의 `__proto__:` 문법은 [객체 리터럴의 `__proto__`](/concepts/object-literal-proto)에서 다루고, `Object.setPrototypeOf`는 별도 개념입니다."
  - `app/concepts/prototype-chain/meta.ts:117` 마지막 문장 → "객체 리터럴의 __proto__: 문법은 객체 리터럴의 __proto__ 개념에서 다루고, Object.setPrototypeOf는 다루지 않습니다."
  - `app/concepts/json/meta.ts:124` → "replacer 배열의 숫자·래퍼 객체 항목 같은 세부는 다루지 않습니다. JSON.parse의 __proto__ 키는 객체 리터럴의 __proto__ 개념에서 다룹니다."
- 수정(순위·등록): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`(json 블록의 다음, 새 블록, structured-clone 블록의 이전·순위, 74 이상 +1, '객체' 23개·순위 배열), `tests/e2e/helpers.ts`(`OBJECT_LITERAL_PROTO_PATH`), `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md`(경로 목록).
- 계획 문서: 이 문서, finalize 때 로드맵 6 문서 5번 행·진행 기록.
- 변경하지 않음: 공통 코드 소스, spread-destructuring·function-name·class-inheritance·arrow-functions 본문(9절 후보).

## 5. 위험 요소
- 원인 귀속(제목): JSON.parse가 프로토타입을 정하지 않는 이유는 "JSON은 다른 문법이라서"가 아니라 ParseJSON이 텍스트를 ECMAScript 리터럴로 평가하면서 isProtoSetter를 false로 두기 때문이다. "JSON.parse는 CreateDataProperty로 직접 만든다"처럼 별도 생성 알고리즘이 있는 것으로 쓰지 않는다(현재 명세 기준, 판 이력은 쓰지 않음) → 작업 순서 2 h3 4, concept.test 금지 구절.
- 리터럴 vs 접근자: 리터럴은 `Object.prototype.__proto__` setter를 부르지 않고 [[SetPrototypeOf]]를 직접 부른다(예제 3이 보임). "리터럴도 대입처럼 setter를 거친다"·"리터럴이 `__proto__` 접근자를 쓴다"를 쓰지 않는다.
- 키 형태: 식별자와 문자열 리터럴 키 모두 프로토타입을 정한다(예제 1 둘째 줄). "따옴표를 쓰면 보통 프로퍼티"를 쓰지 않는다. 조건은 "계산된 키가 아니고 `키: 값` 형태"다. 단축 표기·메서드·getter·setter는 이 형태가 아니다.
- 값 조건: 객체·null이면 프로토타입, 그 밖(5, undefined)이면 아무 일도 없다 — 자기 프로퍼티도 생기지 않는다(예제 2 첫 줄). "프로퍼티로 남는다"를 쓰지 않는다.
- 대입: `o.__proto__ = v`와 `o[key] = v`는 같은 Set이고, 체인에서 `Object.prototype`의 접근자를 만나면 setter가 불린다(prototype-chain 예제 7 링크). setter는 값이 객체·null이 아니면 아무것도 하지 않는다(sloppy·strict 모두 오류 없음, strict-mode 링크 불필요). [[SetPrototypeOf]]가 false면(확장 불가, 순환 등) TypeError — 확인용 코드로만, 예제로 보이지 않는다고 simplifications에 밝힌다. 체인에 접근자가 없으면(`Object.create(null)`, `{ __proto__: null }`, 접근자를 지운 경우) 자기 데이터 프로퍼티가 생긴다.
- Object.assign: 대상의 프로토타입만 바뀐다. `Object.prototype` 자체나 다른 객체는 바뀌지 않는다(예제 5 셋째 줄). "Object.assign이 Object.prototype을 오염시킨다"고 쓰지 않는다. 다만 바뀐 프로토타입이 어디서 왔는지(파싱한 데이터의 객체)는 쓴다.
- 접근자의 지위: `Object.prototype.__proto__`는 "Normative Optional, Legacy"라 구현이 갖지 않을 수 있지만(웹 브라우저는 일반적으로 구현해야 함, Conformance) 리터럴 규칙은 선택 기능이 아니다. 주어는 "구현"으로 쓴다. Deno 등 특정 호스트의 동작은 단정하지 않는다(확인 안 함).
- 중복: 두 번 이상의 `키: 값` 형태만 SyntaxError, 계산된 키·단축 표기·메서드(getter·setter 포함)는 제외(계산된 키는 이름 목록에 없고, 나머지는 목록에 있지만 세지 않음 — "목록에 없다"는 계산된 키에만 씀), JSON.parse는 허용(뒤 값이 남음). 디스트럭처링 패턴은 언급하지 않는다(simplifications).
- 장 순서: try…catch·e.name은 예제 7의 오류 이름 확인 도구로만, Function 생성자는 문법 검사 도구로만(switch-let 문구 재사용), simplifications에 밝힌다.
- MDX: 본문의 `__proto__`는 반드시 백틱 안에 쓴다(맨글자 `__proto__`는 마크다운 강조로 읽혀 밑줄이 사라진다) — concept.test로 백틱 밖 `__proto__` 0개 단언(JSX 속성 문자열 제외). 표 칸 `<` 금지, 표 칸의 중괄호·따옴표는 JS 문자열(`{"{ __proto__: base }"}`), PredictQuiz explanation에 큰따옴표·백슬래시 금지, Callout 제목에 맨 중괄호 금지, 제목·Callout 제목의 `__proto__`는 JSX 속성/메타 문자열이라 그대로.
- 첫 평문 줄: `tests/build/build-output.test.ts:31-44`의 `firstProseLine`은 content.mdx 첫 평문 줄에서 `` ` ``·`*`·`_`를 지운 뒤 렌더 텍스트에 있는지 본다 → 첫 평문 줄에 `__proto__`·`*`를 쓰면 test:build가 실패한다(Architect HIGH). 도입 첫 문단은 `_`·`*` 없는 문장으로 쓰고 코드 질문은 둘째 문단에 둔다(concept.test로 같은 함수를 흉내 내 단언).
- 결과 표 칸: 출력에 `"`가 든 칸(예제 4 셋째 줄, 예제 7 다섯째 줄)은 `{'{"__proto__":{"shared":1}} {}'}`처럼 작은따옴표 JSX 문자열로 쓴다(`tests/helpers/result-tables.ts:17-25` normalizeCell). 맨글자 `"__proto__"`는 강조로 바뀐다.
- 조건 한정(Critic HIGH): summary·goal·h3·정리표에서 "프로토타입을 정한다/바꾼다"는 항상 "값이 객체나 null이면"과 "체인에 Object.prototype의 접근자가 있으면"을 붙인다(예제 2 첫 줄, 예제 6 둘째·셋째 줄, 예제 3이 범위 안 반례). 값이 객체·null이 아니어도 값 식은 평가된다("아무 일도 일어나지 않는다"를 쓰지 않고 "프로토타입도 바뀌지 않고 프로퍼티도 생기지 않는다").
- 대입의 인과(Critic MEDIUM): Set에는 `__proto__` 이름을 위한 특별 규칙이 없다. 프로토타입이 바뀌는 것은 체인에서 만난 `Object.prototype`의 setter가 [[SetPrototypeOf]]를 부르기 때문이다. "접근자를 만날 때만 바뀐다" 같은 전칭은 Proxy·직접 정의한 setter 반례가 있어 쓰지 않고, 그런 체인은 simplifications 5에 밝힌다.
- Callout 4는 "`Object.assign` 한 번"의 범위로 쓰고(재귀 병합이 안전하다는 함의를 피함), 예제 5의 `parsed.__proto__`는 자기 데이터 프로퍼티를 읽으며 대상이 받은 프로토타입은 그 값과 같은 객체라고 결과와 이유에 쓴다.
- 예제 4의 리터럴 `{"__proto__": {"shared": 1}}`은 JSON 텍스트와 글자가 같아야 비교가 성립한다 → concept.test로 두 텍스트가 같음을 단언.
- 홈 검색: '객체'가 제목에 들어가 검색 개수·순위 배열이 바뀐다(작업 순서 4에서 계산값으로 고침).
- 순위 갱신 누락 → 잔존 grep('/ 87', total 87, '87번째')과 e2e.
- 영어 인용은 쓰지 않는다(ParseJSON NOTE 1이 17단어 한 문장이라 자르지 않고 풀어 씀).

## 6. 검증 방법
- 정적: lint, format:check, typecheck, npm test, test:build, navigation e2e, `npx playwright test -g "object-literal-proto|객체 리터럴의 __proto__ 키|prototype-chain|프로토타입 체인|json|JSON|홈 학습 순서 보기"`(구현 때 a11y·responsive 케이스 이름에 맞춰 정한다).
- 브라우저(dev 서버 재시작 후): (1) /concepts/object-literal-proto 학습 순서 74 / 88, 이전 json·다음 structured-clone. (2) 결과 표 7행, 형태별 정리표 행·열. (3) 퀴즈 2개 이상 정답·오답 피드백. (4) 본문의 `__proto__`가 밑줄 그대로 보임(강조로 바뀌지 않음). (5) 375px에서 scrollWidth ≤ innerWidth. (6) 콘솔 오류 없음. (7) prototype-chain 본문의 새 링크, 홈 '객체' 검색 23개.

## 7. 미확정 사항
- 없음. 제목은 2026-11-30 사용자가 안 B "객체 리터럴의 __proto__ 키: JSON.parse에서는 왜 프로토타입을 정하지 않을까"를 골랐다(안 A "객체 리터럴의 __proto__: …"는 `__proto__: JSON.parse`라는 코드처럼 읽힐 수 있어 버림).

## 8. 작업 순서

### 1. 예제 7개와 meta
- 대상: `app/concepts/object-literal-proto/examples/*.js`, `meta.ts`, `route.tsx`.
- 변경: 아래 예제를 글자 그대로 만든다(Prettier 제외, 줄 번호 고정, `scratchpad/olp/`와 같음). 순서·expectedOutput:
  1. `literal-forms.js` — `['hi false true', 'hi false true', 'undefined true true']`
  2. `other-forms.js` — `['true false', 'undefined true true', 'function true true']`
  3. `no-accessor.js` — `['false', 'hi false', 'undefined true']`
  4. `json-parse.js` — `['undefined true true', '1 false', '{"__proto__":{"shared":1}} {}']`
  5. `assign-vs-spread.js` — `['1 false 7', 'undefined true 7', 'true undefined']`
  6. `assignment.js` — `['base false', 'true false', 'undefined true true']`
  7. `duplicate.js` — `['SyntaxError', 'SyntaxError', 'ok', 'ok', '["__proto__"] 2']`

#### literal-forms.js
```js
const base = { greet: 'hi' };
const a = { __proto__: base };
const b = { '__proto__': base };
const c = { ['__proto__']: base };
console.log(a.greet, Object.hasOwn(a, '__proto__'), Object.getPrototypeOf(a) === base);
console.log(b.greet, Object.hasOwn(b, '__proto__'), Object.getPrototypeOf(b) === base);
console.log(c.greet, Object.hasOwn(c, '__proto__'), c.__proto__ === base);
```

#### other-forms.js
```js
const base = { greet: 'hi' };
const n = { __proto__: 5 };
console.log(Object.getPrototypeOf(n) === Object.prototype, Object.hasOwn(n, '__proto__'));
const __proto__ = base;
const s = { __proto__ };
console.log(s.greet, Object.hasOwn(s, '__proto__'), s.__proto__ === base);
const m = { __proto__() { return 'method'; } };
console.log(typeof m.__proto__, Object.hasOwn(m, '__proto__'), Object.getPrototypeOf(m) === Object.prototype);
```

#### no-accessor.js
```js
const base = { greet: 'hi' };
delete Object.prototype.__proto__;
const literal = { __proto__: base };
const assigned = {};
assigned.__proto__ = base;
console.log('__proto__' in {});
console.log(literal.greet, Object.hasOwn(literal, '__proto__'));
console.log(assigned.greet, Object.hasOwn(assigned, '__proto__'));
```

#### json-parse.js
```js
const parsed = JSON.parse('{"__proto__": {"shared": 1}}');
const literal = {"__proto__": {"shared": 1}};
console.log(parsed.shared, Object.hasOwn(parsed, '__proto__'), Object.getPrototypeOf(parsed) === Object.prototype);
console.log(literal.shared, Object.hasOwn(literal, '__proto__'));
console.log(JSON.stringify(parsed), JSON.stringify(literal));
```

#### assign-vs-spread.js
```js
const parsed = JSON.parse('{"__proto__": {"shared": 1}, "id": 7}');
const assigned = Object.assign({}, parsed);
const spread = { ...parsed };
console.log(assigned.shared, Object.hasOwn(assigned, '__proto__'), assigned.id);
console.log(spread.shared, Object.hasOwn(spread, '__proto__'), spread.id);
console.log(Object.getPrototypeOf(assigned) === parsed.__proto__, ({}).shared);
```

#### assignment.js
```js
const base = { kind: 'base' };
const key = '__proto__';
const plain = {};
plain[key] = base;
console.log(plain.kind, Object.hasOwn(plain, '__proto__'));
plain.__proto__ = 5;
console.log(Object.getPrototypeOf(plain) === base, Object.hasOwn(plain, '__proto__'));
const dict = Object.create(null);
dict.__proto__ = base;
console.log(dict.kind, Object.hasOwn(dict, '__proto__'), Object.getPrototypeOf(dict) === null);
```

#### duplicate.js
```js
function tryCompile(code) {
  try {
    new Function(code);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(tryCompile('return { __proto__: null, __proto__: null };'));
console.log(tryCompile('return { __proto__: null, "__proto__": null };'));
console.log(tryCompile('return { __proto__: null, ["__proto__"]: null };'));
console.log(tryCompile('var __proto__ = null; return { __proto__: null, __proto__ };'));
const twice = JSON.parse('{"__proto__": 1, "__proto__": 2}');
console.log(JSON.stringify(Object.keys(twice)), twice.__proto__);
```

- meta:
  - slug `object-literal-proto`, title '객체 리터럴의 __proto__ 키: JSON.parse에서는 왜 프로토타입을 정하지 않을까'(7절), category objects, order 421, reviewedAt null(finalize 때 사용자에게 물음).
  - summary(158자, 그대로): "값이 객체나 null이면 객체 리터럴의 __proto__: 값은 자기 프로퍼티 없이 프로토타입을 정하고, 대입과 Object.assign은 체인의 Object.prototype 접근자가 바꿉니다. 계산된 키·JSON.parse·객체 스프레드에서는 같은 글자가 자기 프로퍼티가 됩니다."
  - tags: '__proto__', '객체 리터럴', '프로토타입', '[[Prototype]]', 'JSON.parse', 'Object.assign', '객체 스프레드', '계산된 프로퍼티 이름', 'Object.create'
  - goals(4개, 백틱 없음):
    1. 객체 리터럴에서 계산된 키가 아닌 __proto__: 값만 값이 객체나 null일 때 프로토타입을 정하고 자기 프로퍼티를 만들지 않으며, 그 밖의 값이면 값은 평가되지만 프로토타입도 바뀌지 않고 프로퍼티도 생기지 않는다는 것을 설명할 수 있다.
    2. 리터럴의 __proto__: 처리가 Object.prototype의 __proto__ 접근자를 부르지 않는 다른 규칙이라는 것과, 대입에는 __proto__를 위한 특별 규칙이 없어 체인에서 만난 그 접근자의 setter가 프로토타입을 바꾼다는 것을 구분할 수 있다.
    3. 명세가 JSON.parse의 결과를 같은 텍스트를 리터럴로 평가하되 이 처리를 끈 것으로 정의하기 때문에 자기 프로퍼티가 생긴다는 것과, 그 결과를 객체 스프레드와 Object.assign에 넘길 때 결과가 갈리는 이유를 설명할 수 있다.
    4. 같은 리터럴에 __proto__: 값을 두 번 쓰면 SyntaxError가 되는 조건과 예외(계산된 키·단축 표기·메서드와 접근자, JSON.parse)를 예측할 수 있다.
  - prerequisites: prototype-chain, property-keys, spread-destructuring, json.
  - related: prototype-chain, json, spread-destructuring, property-keys, property-attributes, function-definitions, arrow-functions, function-name, error-handling, new-operator(simplifications가 개념 이름으로 가리키는 페이지 포함).
  - examples: 위 7개, 모두 `runtime: 'ecmascript'`.
  - simplifications(7개):
    1. 예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고, 7개 모두 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다.
    2. 예제 7은 함수를 정의하는 방법 개념에서 다룬 Function 생성자를 문법 검사 도구로만 씁니다. try…catch와 e.name은 오류 종류를 보이려는 용도로만 씁니다(try/catch/finally 개념에서 다룹니다). new는 new 연산자 개념에서 다룹니다. 오류 메시지 문구는 엔진마다 달라 인용하지 않습니다.
    3. Object.prototype의 __proto__ 접근자는 명세에서 "Normative Optional, Legacy"로 분류되어 ECMAScript 구현이 갖지 않을 수 있습니다(웹 브라우저는 일반적으로 구현해야 합니다). 예제 3은 접근자를 지워 그런 상태를 흉내 냅니다. 객체 리터럴의 __proto__: 처리는 선택 기능이 아닙니다.
    4. [[SetPrototypeOf]]가 실패하는 경우(확장할 수 없는 객체, 프로토타입 순환 등)에 __proto__ 대입이 TypeError가 되는 것은 본문에서 설명만 하고 예제로 보이지 않습니다.
    5. 대입 설명은 체인이 Object.prototype으로 이어지는 보통 객체 기준입니다. 체인에 Proxy가 있거나 __proto__ setter를 직접 정의한 경우는 다루지 않습니다. Object.setPrototypeOf·Reflect.setPrototypeOf, 객체 리터럴 메서드의 super, __defineGetter__ 같은 다른 레거시 메서드, 디스트럭처링 패턴의 __proto__, 클래스 필드 이름 __proto__, 프로토타입 오염 같은 보안 주제도 다루지 않습니다.
    6. JSON.parse의 설명은 명세가 결과를 정의하는 방식이며, 엔진이 실제로 텍스트를 괄호로 감싸 스크립트로 파싱한다는 뜻은 아닙니다. reviver가 있을 때도 자기 프로퍼티가 생기지만 예제로 보이지 않습니다. JSON.rawJSON 같은 새 판 기능과 ParseJSON의 단계 번호는 다루지 않습니다.
    7. 리터럴의 __proto__: 값이 익명 함수일 때 name을 받지 않는 것은 함수의 name 개념에서 다룹니다.
  - references: ECMAScript — Object Initializer Early Errors(`#sec-object-initializer-static-semantics-early-errors`), PropertyDefinitionEvaluation(`#sec-runtime-semantics-propertydefinitionevaluation`), Object.prototype.__proto__(`#sec-object.prototype.__proto__`), ParseJSON(`#sec-ParseJSON`), JSON.parse(`#sec-json.parse`), Object.assign(`#sec-object.assign`), CopyDataProperties(`#sec-copydataproperties`), OrdinarySetWithOwnDescriptor(`#sec-ordinarysetwithowndescriptor`), MDN 객체 초기자(ko), MDN Object.prototype.__proto__(ko). 구현 때 모든 앵커를 tc39.es 사본에서 확인한다(없는 앵커 금지).
- 완료 조건: examples.test 통과, 예제 파일이 `scratchpad/olp/`와 `cmp` 일치, summary 158자(160자 이하).

### 2. 본문 동작 원리
- 대상: `content.mdx` 도입과 `## 동작 원리`.
- 변경: 도입 두 문단. 첫 문단(첫 평문 줄)은 `_`·`*`·`__proto__` 없이 "같은 글자로 쓴 객체가 리터럴과 JSON.parse에서 다른 결과를 낸다"는 질문을 쓴다. 둘째 문단에 코드 질문(`JSON.parse('{"__proto__": ...}')`의 결과는 왜 리터럴과 다른가)과 링크(prototype-chain, json). h3(이 문구 그대로):
  1. `### 리터럴의 \`__proto__: 값\`은 프로퍼티가 아니라 프로토타입을 정한다` — PropertyDefinitionEvaluation의 분기(키 "__proto__", 계산된 키 아님), 값이 객체·null이면 [[SetPrototypeOf]], 그 밖의 값이면 값 식은 평가되지만 프로토타입도 바뀌지 않고 프로퍼티도 생기지 않음, 식별자·문자열 키 모두(예제 1 첫·둘째 줄, 예제 2 첫 줄). `{ __proto__: null }`은 null 프로토타입(prototype-chain의 `Object.create(null)` 링크, 확인용 코드).
  2. `### 계산된 키·단축 표기·메서드는 자기 프로퍼티를 만든다` — IsComputedPropertyKey(property-keys 링크), 단축 표기 정의 한 문장(`{ x }`는 `{ x: x }`와 같은 이름·값의 프로퍼티를 정의), 이 둘과 메서드(arrow-functions 링크)·getter는 다른 생성 규칙이라 분기가 없음, 자기 데이터 프로퍼티가 접근자를 가린다(예제 1 셋째 줄 `c.__proto__ === base`, 예제 2 둘째·셋째 줄).
  3. `### 리터럴은 \`Object.prototype\`의 접근자를 부르지 않는다` — 접근자의 속성·Normative Optional, Legacy(prototype-chain 링크), 리터럴은 [[SetPrototypeOf]]를 직접 부른다, setter를 감싸 호출 횟수를 세면 리터럴은 0번·대입은 1번(확인용 코드 한 블록, concept.test 근거), 구현이 접근자를 갖지 않을 수 있음(웹 브라우저는 일반적으로 구현), 접근자를 지운 뒤 리터럴은 그대로이고 대입은 자기 프로퍼티(예제 3).
  4. `### JSON.parse는 같은 글자를 리터럴로 평가하면서 이 처리를 끈다` — "명세는 JSON.parse의 결과를 이렇게 정의한다"를 주어로 ParseJSON(ECMA-404 검사 → 괄호로 감싼 Script 평가, isProtoSetter false, json 링크), NOTE 1의 뜻을 한국어로 풀어 씀(인용 없음), 설계 동기는 쓰지 않음, JSON.stringify는 자기 프로퍼티 `__proto__`를 다시 쓰고 리터럴 쪽은 `{}`(예제 4).
  5. `### 객체 스프레드는 정의하고 \`Object.assign\`은 대입한다` — spread-destructuring 링크(정의 vs Set), 대입은 대상의 체인에서 접근자를 만나 setter가 불리고 대상의 프로토타입이 `parsed`의 자기 데이터 프로퍼티 `__proto__`에 든 바로 그 객체가 된다, 스프레드는 setter를 부르지 않음(확인용 코드의 호출 수), 다른 객체(`{}`)와 `Object.prototype`은 그대로(예제 5).
  6. `### 대입에는 \`__proto__\`를 위한 특별 규칙이 없다` — `o.__proto__ = v`·`o[key] = v`는 보통 Set이고(prototype-chain 예제 7 상속된 setter 링크), 프로토타입이 바뀌는 것은 체인에서 만난 `Object.prototype`의 setter가 [[SetPrototypeOf]]를 부르기 때문, setter 단계(값이 객체·null이 아니면 아무것도 안 함 — strict에서도 오류 없음, [[SetPrototypeOf]]가 false면 TypeError — 확장 불가·순환 등, 확인용 코드), 체인에 그 접근자가 없는 객체는 자기 데이터 프로퍼티(예제 6). 보통 객체 체인 기준(simplifications 5).
  7. `### \`__proto__: 값\`을 두 번 쓰면 SyntaxError` — Early Errors 조건(둘 이상의 `키: 값` 형태), 계산된 키는 이름 목록에 없음(NOTE 1), 단축 표기·메서드·getter·setter는 목록에 있지만 그 형태가 아니라 세지 않음, ParseJSON에는 적용 안 함·뒤 값이 남음(예제 7).
  8. `### 쓰는 방식마다 정리하기` — 형태별 정리표(열: 쓰는 방식 / 명세 경로 / 프로토타입 / 자기 프로퍼티 / 예제). 행: `{ __proto__: obj }`·`{ '__proto__': obj }`(리터럴 특별 처리, 바뀜, 없음, 예제 1), `{ __proto__: 5 }`(리터럴 특별 처리, 그대로, 없음, 예제 2), `{ ['__proto__']: obj }`·`{ __proto__ }`·메서드(정의, 그대로, 생김, 예제 1·2), `JSON.parse` 텍스트(정의, 그대로, 생김, 예제 4), `{ ...src }`(정의, 그대로, 생김, 예제 5), 값이 객체인 `Object.assign`·`o.__proto__ =`·`o[key] =`(대입 → 접근자 setter, 바뀜, 없음, 예제 5·6), 값이 5인 `o.__proto__ = 5`(대입 → 접근자 setter가 무시, 그대로, 없음, 예제 6 둘째 줄), 체인에 접근자 없는 객체에 대입(대입 → 데이터 프로퍼티, 그대로, 생김, 예제 3·6). 각 행의 "바뀜"은 보통 객체 체인 기준이다. 표 위 문장: 표의 칸은 예제 출력이 보인 결과이고, 명세 경로 열은 그 이유다.
  9. `### 이 페이지가 다루지 않는 것` — 1절 제외 범위.
- 완료 조건: h3 9개 문구 그대로(백틱 포함), 링크 대상 slug 모두 존재, 금지 구절 0개("부록 B", "Annex B", "리터럴도 setter", "리터럴은 setter를 부", "Object.prototype을 오염", "따옴표를 쓰면 보통", "아무 일도 일어나지", "만날 때만", "엔진은 괄호"), 영어 인용 0개, 백틱 밖 `__proto__` 0개, `firstProseLine` 흉내(첫 평문 줄에서 `` ` ``·`*`·`_`를 지워도 원문과 같음).

### 3. 예제·퀴즈·결과와 이유·흔한 오해
- 대상: `content.mdx`의 `## 예제`, `## 결과와 이유`.
- 퀴즈(예제마다 1개, 3지선다, 오답은 모델의 실제 실행 출력, 선택지는 이 순서 그대로, answer `[1, 0, 2, 1, 0, 2, 1]`, 줄은 ' / '로 이음):

| 예제 | 선택지 0 | 선택지 1 | 선택지 2 |
| - | - | - | - |
| 1 | L1 `__proto__`는 보통 키(식별자·문자열 키 모두 계산된 키처럼): undefined true false / undefined true false / undefined true true | 정답: hi false true / hi false true / undefined true true | L2 키 글자가 `__proto__`면 모두 프로토타입(계산된 키도): hi false true / hi false true / hi false true |
| 2 | 정답: true false / undefined true true / function true true | O1 객체가 아닌 값은 보통 프로퍼티로 남는다: true true / undefined true true / function true true | O2 단축 표기·메서드도 `__proto__: 값`처럼: true false / hi false true / function false false |
| 3 | S1 리터럴도 대입처럼 접근자를 거친다: false / undefined true / undefined true | S2 대입도 접근자 없이 프로토타입을 정한다: false / hi false / hi false | 정답: false / hi false / undefined true |
| 4 | J1 JSON.parse도 리터럴처럼 프로토타입을 정한다: 1 false false / 1 false / {} {} | 정답: undefined true true / 1 false / {"__proto__":{"shared":1}} {} | J2 따옴표 키 리터럴은 JSON처럼 자기 프로퍼티: undefined true true / undefined true / {"__proto__":{"shared":1}} {"__proto__":{"shared":1}} |
| 5 | 정답: 1 false 7 / undefined true 7 / true undefined | A1 스프레드도 assign처럼 대입한다: 1 false 7 / 1 false 7 / true undefined | A2 assign도 스프레드처럼 정의한다: undefined true 7 / undefined true 7 / false undefined |
| 6 | B1 대괄호 대입은 계산된 키처럼 정의한다: undefined true / false true / undefined true true | B2 null 프로토타입 객체에서도 접근자가 불린다: base false / true false / base false false | 정답: base false / true false / undefined true true |
| 7 | D1 리터럴에서 이름이 같으면 형태와 상관없이 SyntaxError: SyntaxError / SyntaxError / SyntaxError / SyntaxError / ["__proto__"] 2 | 정답: SyntaxError / SyntaxError / ok / ok / ["__proto__"] 2 | D2 JSON 텍스트도 중복 금지 규칙을 따른다: SyntaxError / SyntaxError / ok / ok / SyntaxError |

  - 예제 7 퀴즈 질문에 "오류로 멈추면 그 줄 자리에 오류 이름을 씁니다" 표기 규칙을 넣는다(D2).
- 결과 표 7행(예제별 출력 줄을 ' / '로, `tests/helpers/result-tables` 형식, `"`가 든 칸은 작은따옴표 JSX 문자열).
- 흔한 오해 Callout 4개(제목 그대로, JSX 속성 문자열):
  1. "객체 리터럴의 __proto__는 __proto__라는 이름의 프로퍼티를 만든다" — 예제 1 첫 줄, 예제 2 첫 줄(값이 5여도 프로퍼티 없음).
  2. "리터럴의 __proto__도 Object.prototype의 접근자가 처리한다" — 예제 3.
  3. "JSON.parse의 결과는 같은 글자의 객체 리터럴과 같다" — 예제 4.
  4. "Object.assign 한 번으로 Object.prototype이 바뀐다" — 예제 5 셋째 줄(이 호출은 대상의 프로토타입만 바꿈, 스프레드는 자기 프로퍼티). 재귀 병합은 다루지 않는다고 상자 안에서 한 문장으로 한정.
- 결과와 이유 `### 예제 N`마다 "모델이라면 … 줄이 `…`" 문장(위 표의 모델과 같은 값). D2는 "멈춥니다" 표기.
- 완료 조건: content-integrity·result-tables·examples 통과, 퀴즈 answer와 선택지가 이 표와 같음, prettier 통과.

### 4. concept.test·순서·등록
- 대상: `concept.test.ts`, 순위·등록 파일 8개.
- concept.test(type-checking 패턴):
  - 예제 조건: 등록 순서 = `### 예제 N`의 file= 순서, eval 없음, 비ASCII 0, 7개 모두 'use strict' 접두에서 출력 같음, 예제 4의 JSON 텍스트와 리터럴 글자가 같음(`'{"__proto__": {"shared": 1}}'` 문자열과 리터럴 원문 대조).
  - 틀린 모델: 리터럴 치환(횟수 단언) 14개 — `scratchpad/olp/models.mjs`의 표 그대로(L1 2곳, L2 1곳, O1 1곳, O2 2곳, S1 1곳, S2 1곳, J1 1곳, J2 1곳, A1 1곳, A2 1곳, B1 1곳, B2 1곳, D1 2곳, D2 1곳). 모델 실행이 던지면 오류 이름을 마지막 줄로. 출력이 3단계 표와 같고, 각 모델은 정답과 적어도 한 줄 다르다(모델이 바꾼 줄 위치를 단언해 섞인 모델 방지: L1은 1·2줄, L2는 3줄, O1은 1줄, O2는 2·3줄, S1은 2줄, S2는 3줄, J1은 1·3줄, J2는 2·3줄, A1은 2줄, A2는 1·3줄, B1은 1·2줄, B2는 3줄, D1은 3·4줄, D2는 5줄이 정답과 다르고 나머지 줄은 같다).
  - 퀴즈(선택지·answer·질문 표기 규칙), 결과 표, 형태별 정리표(행 수·열 머리, 칸에 `<` 없음, region 래퍼), 결과와 이유 모델 문장 대조.
  - 형태별 정리표 대조: 행마다 그 형태의 코드를 vm에서 실행해 "프로토타입"·"자기 프로퍼티" 칸과 같음을 단언.
  - 본문의 실행 근거(확인용 코드): setter 호출 수(리터럴 0, 대입 1, Object.assign 1, 스프레드 0), 값 식 평가(`{ __proto__: (n++, 5) }` 뒤 n 1·키 0), getter와 `__proto__:`를 함께 써도 SyntaxError 아님, 이스케이프 문자열 키도 프로토타입을 정함, `{ __proto__: null }` 프로토타입 null, `{ __proto__: undefined }` 그대로·자기 프로퍼티 없음, getter `__proto__`는 자기 접근자, `Object.preventExtensions` 대상 대입 TypeError(sloppy·strict), 순환 대입 TypeError, strict에서 `o.__proto__ = 5` 오류 없음, reviver가 있는 JSON.parse도 자기 프로퍼티, `Object.prototype.__proto__` 속성(enumerable false, configurable true, get·set 함수).
  - 홈 검색: `filterConcepts([concept], '객체')`가 이 개념을 찾는다(제목에 '객체'가 있으므로, 다른 페이지의 '없음' 단언과 반대).
  - 메타(order 421, summary 158자, category objects, goals 4개 백틱 없음, simplifications 7개, prerequisites·related), 영어 인용 0개, 독자용 본문 '테스트'·eval 없음, h3 9개, Callout 4개 제목, 맨 중괄호 없음, 백틱 밖 `__proto__` 0개, 2단계 금지 구절 없음.
- 순위·등록: 87→88, json 블록 '다음'을 object-literal-proto로, 새 블록(74 / 88, 이전 json, 다음 structured-clone), structured-clone 블록 '이전'을 object-literal-proto·순위 75로, 74 이상 +1, '객체' 23개·순위 배열 재계산, helpers `OBJECT_LITERAL_PROTO_PATH`, a11y '개념 페이지: 객체 리터럴의 __proto__ 키', responsive 표 region, build-output 프리렌더 블록(region·퀴즈 정답 7개), content-guide 경로 목록에 `object-literal-proto`.
- 완료 조건: concept.test 통과, '/ 87'·total 87·'87번째' 잔존 grep 0, '객체' 목록이 계산값과 같음.

### 5. 연결
- 대상: 4절의 prototype-chain(content.mdx·meta.ts), json(meta.ts).
- 완료 조건: 각 문장이 4절 문구와 같음, related에 object-literal-proto, reviewedAt 그대로, 링크한 하위 주제를 새 페이지가 실제로 다룸(리터럴 문법은 h3 1·예제 1, JSON.parse의 `__proto__` 키는 h3 4·예제 4).

### 6. 전체 검증
- 완료 조건: 6절 정적 검증 모두 통과, 브라우저 시나리오 7개 확인.

## 9. 추가 개선 후보
- `class-inheritance` meta.ts:111의 "객체 리터럴 메서드의 `super`(`__proto__`와 함께 쓰는 경우)"는 `arrow-functions` 예제 5가 `Object.setPrototypeOf`로 다룬다 — 화살표 함수와 메서드 축약 개념을 가리키도록 고칠 수 있다.
- `spread-destructuring`의 "객체 스프레드와 Object.assign" 절에 `__proto__` 키에서 결과가 갈리는 경우를 새 페이지로 연결할 수 있다(그 절은 "다루지 않음" 문장이 아니라 이번에는 두었다).
- finalize 때 로드맵 6 진행 기록에 적을 차이: 로드맵이 연결 후보로 둔 `class-inheritance`는 이 페이지가 super를 다루지 않아 연결하지 않았다. 근거 표현 "부록 B"는 현재 명세 본문 13.2.5로 바로잡았다.

## 변경 이력
- 2026-11-30 (사용자 결정, 외부 검토 4): 제목 유지, h3 4 끝에 ECMA-404 사실 문단 추가(JSON 객체는 이름·값 쌍의 표기, 이름 문자열에 제한 없음, 이름의 의미는 처리하는 쪽에 맡김 — ECMA-404 2판 PDF 원문 확인, 설계 동기·판 이력은 쓰지 않음), references에 ECMA-404 추가 — 영향 단계 1·2
- 2026-11-30 (사용자 외부 검토, 낮음~중간 1·낮음 4): (1) "처음 만난 프로퍼티를 씁니다"가 값을 그 프로퍼티에 써넣는 것으로 읽힘 → 처음 만난 프로퍼티의 종류별 동작(접근자면 setter, 쓰기 가능 데이터면 o 자신에 자기 프로퍼티, 쓰기 불가면 실패, 프로토타입 쪽 프로퍼티는 그대로)과 `parsed`를 프로토타입으로 삼은 객체 예 / (2) 대입 연산자는 추상 연산 Set이 아니라 [[Set]]을 부름 → "둘 다 o의 [[Set]]을 부릅니다"(Object.assign의 Set 표현은 유지) / (3) 중복 early error는 `__proto__: 값`에만 있고 `{ a: 1, a: 2 }`는 strict에서도 오류 아님, 디스트럭처링 대입 패턴에는 적용 안 됨 → 절 끝 두 문장, goal 4·simplifications 5 / (5) ParseJSON 반환값 → "reviver가 없으면 이 평가 결과 값이 그대로 JSON.parse의 결과". 모두 실행·명세로 확인, concept.test 탐침 2개와 금지 구절 3개 추가. (4) 제목의 "왜"는 사용자 결정 대기 — 영향 단계 1·2·4
- 2026-11-30 (리뷰 지적, Opus 명세 리뷰): 대입은 체인에서 처음 찾은 프로퍼티를 쓰므로 자기 데이터 프로퍼티 `__proto__`가 있으면 setter가 불리지 않고 프로토타입이 그대로라는 것(h3 6 문단 추가, 정리표 6행 "대상에 자기 __proto__ 프로퍼티가 없을 때", summary "체인에서 먼저 만난 Object.prototype 접근자", simplifications 5, concept.test 탐침), summary의 스프레드 표현을 "계산된 키·단축 표기·JSON.parse"로, Callout 4를 "__proto__ 키의 대입이 바꾸는 프로토타입은 대상의 것"으로, 예제 7 퀴즈 이유를 PropertyNameList 기준으로, h3 3의 출력 주장 코드 블록을 확인용 코드 문장으로(concept.test는 파일 없는 js 블록 0개 단언), 확인용 코드 정의 문장을 도입 끝으로, JSON 링크를 ECMA-404 자리로, setter 단계(null·this 조건)·확장 불가는 다른 프로토타입일 때·확장 가능한 null 프로토타입 객체·Early Error는 파싱 단계·stringify는 열거 가능·reviver는 값을 그대로 돌려줄 때·Object.prototype에 shared가 생기지 않았다는 범위로 정정. 요구사항 범위 안의 High 수정이라 재승인 없음 — 영향 단계 1·2·3·4

## 구현 진행

- baseline (2026-11-30, `bf618bd`): lint 오류 0 / format:check 통과 / typecheck 오류 0 / npm test 201 파일 7160개 통과
- [x] 1. 예제 7개와 meta — 예제 7개는 scratchpad/olp에서 cp(cmp 일치), meta summary 158자·related 10개·references 10개(앵커 확인), examples.test 통과
- [x] 2. 본문 동작 원리 — h3 9개 계획 문구, 첫 평문 줄에 `_`·`*`·백틱 없음, setter 호출 수 확인용 코드 출력 `0,1,2,2`를 메인이 vm으로 재실행해 주석과 일치 확인. 메인 검토로 고침: "확인용 코드" 정의 문장을 첫 쓰임 앞으로, h3 3의 "그래서"를 "리터럴의 규칙은 이 접근자와 별개로 정의되어 있으므로"로, [[SetPrototypeOf]] 실패 경우에 "등"
- [x] 3. 예제·퀴즈·결과와 이유·흔한 오해 — 퀴즈 answer [1,0,2,1,0,2,1], 결과 표 7행, 정리표 8행×5열, Callout 4개, content-integrity·examples·result-tables 2048개 통과, prettier·typecheck 통과, 금지 구절 0
- [x] 4. concept.test·순서·등록 — concept.test 94개(모델 14개 출력·다른 줄 위치, 정리표 8행 실행 대조, 본문 근거 탐침), 87→88, 새 개념 74번째, '객체' 23개·순위 [4,13,23,24,25,26,28,29,31,33,35,36,38,42,57,58,59,61,62,73,74,82,85](실제 meta로 계산), '/ 87'·'87번째' 잔존 0. 하위 에이전트가 영어 연속 검사·백틱 밖 `__proto__` 검사에 위반을 넣어 실패하는 것을 확인한 뒤 원상 복구(cmp)
- [x] 5. 연결 — prototype-chain content.mdx:14·meta.ts:117, json meta.ts:124 문구 교체, related += object-literal-proto, reviewedAt 그대로. 본문 링크 텍스트는 새 제목에 맞춰 "객체 리터럴의 `__proto__` 키"(계획 4절의 "키" 없는 문구에서 제목 확정에 따라 바꿈), simplifications도 "객체 리터럴의 __proto__ 키 개념"
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 202 파일 7281개, test:build 691개, navigation e2e 16개, 관련 -g e2e 30개 통과. 브라우저(dev 재시작): 74 / 88·이전 json·다음 structured-clone, 정리표 8×5·결과 표 7행, 본문 강조(strong) 0개(`__proto__` 밑줄 유지), 퀴즈 오답·정답 피드백, 375px scrollWidth 375/375, 콘솔 오류 0, prototype-chain 새 링크 렌더
- 리뷰 1차(Opus 명세): High 1 · Medium 6 · Low 16. 사용자 기준(명세와 다른 설명·오개념 위험은 심각도 높음)으로 High 1, Medium 1·2·5(사실과 다른 일반화·명세와 다른 이유)와 Medium 4(content-guide "출력을 주장하는 코드는 examples에" 위반)를 High로 올려 수정, Medium 3·6(지시어·링크 규칙)과 정확성 관련 Low 8개도 함께 수정(변경 이력 2026-11-30)
  - 남긴 Low(표현): `content.mdx:23` "접근자가 바꾸는 쪽은 대입" 모호 / `content.mdx:1` "같은 글자로 쓴 객체가 … 프로토타입을 정하고"(정하는 것은 키) / goal 3·h3 4의 "이 처리를"이 따로 읽히면 대상 없음 / 정리표 3행 "정의(CreateDataPropertyOrThrow 등)"에 DefineMethodProperty 미기재 / Callout 1 "자기 프로퍼티가 생기는 쪽"에 접근자 누락 / function-name simplifications에 역방향 개념 이름 추가 가능 / 중복 규칙 문단에 디스트럭처링 패턴 예외(cover grammar) 미언급(다루지 않는 것에는 있음)
  - 재검증: lint·format:check·typecheck 통과, npm test 202 파일 7282개, test:build 691개, navigation e2e 16개, 관련 -g e2e 30개 통과. 마지막 문장 한정(스프레드 결과 범위) 뒤 format:check·concept.test·content-integrity 재통과
- 리뷰 2차(사용자 외부 검토): 1·2·3·5 반영(변경 이력), concept.test 탐침 2개·금지 구절 3개 추가. 재검증: lint·format:check·typecheck 통과, npm test·test:build 통과(본문 문장만 바뀌어 e2e는 1차 결과 유지), 브라우저에서 새 문장 렌더·강조 0·콘솔 오류 0. 4(제목의 "왜")는 사용자 결정 대기
- 외부 검토 4 반영(제목 유지, ECMA-404 문단·참고 자료): lint·format:check·typecheck 통과, npm test 202 파일 7284개, test:build 691개 통과, 브라우저에서 새 문단·ECMA-404 링크 렌더, 강조 0
- 마무리(2026-12-01): 사용자 최종 승인, 사용자 결정으로 reviewedAt '2026-12-01' 기록(concept.test의 reviewedAt 단언도 같은 값으로, 다른 개념과 같은 방식). format:check·lint·typecheck 통과, npm test 1건(reviewedAt null 단언) 실패 → 단언 갱신 뒤 concept.test·content-integrity 1245개 통과, test:build 691개 통과

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 7개·퀴즈 7개·결과 표 7행·정리표 8×5·흔한 오해 4개, order 421·74번째/88, 시뮬레이터 없음).
- 달라진 점: 리뷰와 외부 검토로 대입 설명을 "[[Set]]이 체인에서 처음 만난 프로퍼티의 종류에 따라 동작"으로 바꾸고 자기 `__proto__` 프로퍼티가 먼저 찾아지는 경우를 더했다. 중복 early error의 범위(`__proto__: 값`에만, 디스트럭처링 대입 패턴 제외)와 ParseJSON 결과가 JSON.parse 결과가 되는 조건(reviver 없음)을 더했다. 사용자 결정으로 제목은 유지하고 ECMA-404 사실 문단과 참고 자료를 더했다(변경 이력). 연결 링크 텍스트는 확정 제목에 맞춰 "객체 리터럴의 `__proto__` 키"로 썼다.
- reviewedAt은 사용자 결정으로 2026-12-01로 기록했다.

### 코드 리뷰
- Opus 명세 리뷰 High 1과 명세 부정확 Medium 4개(High로 올림), Medium 2개, 정확성 Low 8개를 고쳤다. 외부 검토 1·2·3·5를 반영하고 4는 사용자 결정(제목 유지, JSON 문장 추가)으로 처리했다.
- 남긴 Low(표현 6건): `content.mdx:23` "접근자가 바꾸는 쪽은 대입" 모호 / `content.mdx:1` "같은 글자로 쓴 객체가 … 프로토타입을 정하고" / goal 3·h3 4 "이 처리를" / 정리표 3행 DefineMethodProperty 미기재 / Callout 1 접근자 누락 / function-name simplifications 역방향 개념 이름(디스트럭처링 예외는 외부 검토 3으로 반영).

### 후속 작업
- [ ] 남긴 Low 표현 6건 정리(선택)
- [ ] `class-inheritance` meta.ts의 "객체 리터럴 메서드의 super(`__proto__`와 함께 쓰는 경우)"를 화살표 함수와 메서드 축약 개념으로 가리키기(추가 개선 후보)
- [ ] `spread-destructuring`의 객체 스프레드와 Object.assign 절에서 이 페이지로 연결(추가 개선 후보)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 대입 `o.__proto__ = v`는 `__proto__` 전용 규칙이 아니라 보통의 [[Set]]으로 설명했다 — 체인에서 처음 만난 프로퍼티가 `Object.prototype`의 접근자면 setter가 [[SetPrototypeOf]]를 부르고, 자기(또는 중간) 데이터 프로퍼티 `__proto__`가 먼저 찾아지면 프로토타입은 그대로다. "대입은 setter를 부른다"로 일반화하는 대안은 `JSON.parse` 결과 객체에서 틀리므로 버렸다(리뷰 High, h3 6, concept.test 자기 `__proto__` 우선 탐침).
- [Claude 판단] 로드맵이 근거로 적은 "명세 부록 B"를 현재 명세 본문 13.2.5(PropertyDefinitionEvaluation의 isProtoSetter, Early Errors)로 바로잡고, `Object.prototype.__proto__` 접근자는 Normative Optional, Legacy로 따로 썼다. 두 규칙을 한 덩어리로 쓰면 "리터럴도 setter를 부른다"는 오개념이 생기기 때문이다(h3 1·3, 예제 3).
- [Claude 판단] "리터럴은 접근자를 부르지 않는다"는 setter를 호출 횟수를 세는 함수로 바꿔 끼운 확인용 코드(리터럴 0번, 대입 1번, Object.assign 1번, 스프레드 0번)와 예제 3(접근자를 지워도 리터럴은 프로토타입을 정함)으로 보였다. 출력을 주장하는 코드 블록은 content-guide 규칙 때문에 본문 문장으로 바꿨다(리뷰 Medium 4).
- [Claude 판단] 로드맵의 연결 후보 `class-inheritance`는 이 페이지가 super를 다루지 않아 연결하지 않고 추가 개선 후보로 남겼다.
- [무검토 승인] JSON.parse의 결과를 InternalizeJSONProperty가 아니라 ParseJSON이 텍스트를 괄호로 감싸 스크립트로 평가하되 그 평가 중 isProtoSetter가 false인 것으로 설명했다(계획 2절, h3 4).
- [무검토 승인] 틀린 모델 14개를 예제 원문 치환으로 실행해 퀴즈 오답과 "모델이라면" 문장의 출력을 대조하는 검증 방식(concept.test `describe('틀린 모델')`).
- order 421과 JSON.parse 포함, 제목 안 B, 외부 검토 4에 대한 "제목 유지·ECMA-404 사실 문단", reviewedAt 기록은 사용자가 직접 정했다.

#### 배경지식
- PropertyDefinitionEvaluation: `PropertyName : AssignmentExpression`에서 키가 계산된 키가 아닌 `__proto__`이고 ParseJSON 평가 중이 아니면 isProtoSetter가 true다. 값이 객체나 null이면 [[SetPrototypeOf]], 그 밖의 값이면 값 식만 평가하고 아무것도 정하지 않는다. 계산된 키·단축 표기·메서드는 이 경로가 아니라 자기 프로퍼티를 정의한다.
- Early Errors(13.2.5.1): PropertyNameList에 `"__proto__"`가 든 `PropertyName : AssignmentExpression`이 둘 이상이면 SyntaxError. 계산된 키는 목록에 들어가지 않고, ParseJSON과 디스트럭처링 대입 패턴(cover grammar)에는 적용되지 않는다.
- [[Set]](OrdinarySetWithOwnDescriptor): 체인에서 처음 만난 프로퍼티가 접근자면 setter를 수신자 `this`로 부르고, 쓰기 가능 데이터면 수신자에 자기 데이터 프로퍼티를 만들거나 바꾸며, 쓰기 불가면 실패한다.
- 객체 스프레드는 CopyDataProperties → CreateDataPropertyOrThrow(정의), Object.assign은 추상 연산 Set(대입)을 쓴다. 그래서 같은 `src`에서도 `__proto__` 키의 결과가 갈린다.
- `Object.prototype.__proto__` setter: RequireObjectCoercible → 값이 객체도 null도 아니면 아무것도 하지 않음 → this가 객체가 아니면 아무것도 하지 않음 → [[SetPrototypeOf]]가 false면 TypeError.
- ECMA-404는 JSON 객체 이름 문자열에 제한을 두지 않고 의미를 처리하는 쪽에 맡긴다.

#### 확인 질문
1. `JSON.parse`는 텍스트를 괄호로 감싼 스크립트로 평가하는데, 왜 `{"__proto__": {...}}`가 리터럴처럼 프로토타입을 정하지 않을까?
   <details><summary>답</summary>PropertyDefinitionEvaluation이 ParseJSON 평가 중이면 isProtoSetter를 false로 정하기 때문이다. 그래서 `__proto__`는 CreateDataPropertyOrThrow로 평범한 자기 데이터 프로퍼티가 된다. 같은 이유로 중복 early error도 적용되지 않는다(content.mdx h3 4, 예제 4 `json-parse.js`).</details>
2. 자기 `__proto__` 프로퍼티를 가진 `src`에서 `{ ...src }`와 `Object.assign({}, src)`의 결과가 왜 다를까?
   <details><summary>답</summary>스프레드는 CopyDataProperties → CreateDataPropertyOrThrow로 자기 프로퍼티를 정의하므로 결과에 자기 `__proto__` 프로퍼티가 생긴다. Object.assign은 Set → [[Set]]으로 대입하므로 대상의 체인에서 `Object.prototype` 접근자를 만나 setter가 대상의 프로토타입을 바꾼다(h3 5, 예제 5 `assign-vs-spread.js`).</details>
3. `const parsed = JSON.parse('{"__proto__":{}}')`에서 `parsed.__proto__ = base`는 왜 프로토타입을 바꾸지 않을까? `Object.create(parsed)`로 만든 객체에 같은 대입을 하면 무엇이 바뀔까?
   <details><summary>답</summary>[[Set]]이 체인에서 처음 만나는 것이 `parsed`의 자기 데이터 프로퍼티라서 setter가 불리지 않고 그 값만 바뀐다. `Object.create(parsed)`의 경우 처음 만나는 것은 프로토타입 쪽의 쓰기 가능 데이터 프로퍼티이므로, `parsed`는 그대로이고 그 자식 객체에 자기 `__proto__` 데이터 프로퍼티가 생긴다(h3 6, concept.test 자기 `__proto__` 우선·프로토타입 쪽 데이터 프로퍼티 탐침).</details>
4. `delete Object.prototype.__proto__` 뒤에도 `{ __proto__: base }`가 프로토타입을 정하는 이유는? 이 사실이 "리터럴도 setter를 부른다"는 모델을 어떻게 배제할까?
   <details><summary>답</summary>리터럴 규칙은 명세 본문의 PropertyDefinitionEvaluation에 있고 접근자(Normative Optional, Legacy)와 별개다. 접근자를 지운 뒤에도 리터럴은 `hi false`(프로토타입 설정, 자기 프로퍼티 없음)이고 대입만 자기 프로퍼티를 만든다(`undefined true`). setter를 부르는 모델이라면 리터럴도 대입처럼 결과가 바뀌어야 한다(예제 3 `no-accessor.js`, h3 3).</details>
5. `({ ['__proto__']: a, __proto__: b })`는 왜 SyntaxError가 아닐까? `({ a: 1, a: 2 })`는?
   <details><summary>답</summary>계산된 키는 PropertyNameList에 들어가지 않아 `__proto__: 값` 형태가 하나뿐이다(Note 1). `{ a: 1, a: 2 }`는 이 early error가 `__proto__`에만 있으므로 strict mode에서도 오류가 아니고 뒤의 값이 남는다(h3 7, 예제 7 `duplicate.js`).</details>
