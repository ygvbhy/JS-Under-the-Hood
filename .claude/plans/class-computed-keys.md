# 클래스의 계산된 키(class-computed-keys) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-04
- 기준: `main` @ `4290a55`

## 0. 요약
- 목적: "클래스의 계산된 키: [key()] = val()에서 key()는 왜 한 번만 불릴까" 페이지 `class-computed-keys`를 추가한다(order 248, 학습 순서 42번째/100, ecmascript, category objects). 클래스 요소의 계산된 키는 클래스 정의를 평가할 때마다 소스 순서대로 한 번 평가되어 키가 되고, 인스턴스 필드의 값은 `new`마다, static 필드의 값과 static 블록은 모든 요소의 키를 평가한 뒤 소스 순서대로 실행된다는 것을 명세(ClassDefinitionEvaluation 등)와 실행 결과로 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 5개, 퀴즈 5개, 결과 표 5행, 평가 시점 정리표 5행, 흔한 오해 3개, 시뮬레이터 없음), 연결 3곳(class-basics·class-accessors·static-private-inheritance simplifications), 42번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: static 필드의 키와 값을 묶는 틀린 순서 설명, 객체 키 변환·같은 키 필드/메서드의 과잉 일반화(Symbol.toPrimitive·static 쌍 반례), 기본 생성자 경로를 [[Construct]]로 잘못 설명하는 것, 클래스 이름 TDZ의 원인 혼동, 장 순서, 순위 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE HIGH 1·MEDIUM 4·LOW 4, Critic REVISE HIGH 2·MEDIUM 7·LOW 3 → 기본 생성자 경로 명시, 같은 키 문장을 인스턴스 필드·static 아닌 메서드로 한정, 객체 키 toString 조건 한정·출처를 to-primitive로, "클래스 정의를 평가할 때마다 한 번", 예제 4를 typeof로, 예제 5 재구성(정의 직후 count, 계산된 키 m과 필드 m 겹침), 2A를 자연스러운 모델로, 정리표 행·칸 확정, grep 완료 조건 한정, related 보강, category objects, firstProseLine 조건, eval 항목 삭제. 수정은 메인이 Node 재실행으로 확인, 2차 검토 생략)
- 미확정: 없음(2026-12-04 사용자 결정: 클래스 이름 TDZ·static 블록·계산된 이름 접근자(class-accessors 연결)·객체 키 toString과 같은 키 필드/메서드 넣기, class-basics의 "필드 초기화 순서의 세부"와 static-private-inheritance의 "계산된 이름"도 연결)

## 1. 요구사항
- 로드맵 9의 2번(`.claude/plans/concept-roadmap-extras-9.md:40`, `:52-56`)을 실행 결과로 보인다.
  - 계산된 키는 클래스 정의를 평가할 때 소스 순서대로 한 번 평가된다(필드·메서드·접근자·static 필드 종류와 상관없이). `new`로는 다시 평가되지 않는다(예제 1·3). 함수 안의 클래스 식처럼 클래스 정의 자체를 다시 평가하면 그때마다 다시 평가된다(본문 한 문장, simplifications).
  - 인스턴스 필드의 값(초기화 식)은 `new`마다 필드 소스 순서대로 평가된다. 정의할 때 정해진 키에 그때의 값이 들어간다(예제 1·3).
  - static 필드의 값과 static 블록은 클래스의 모든 요소(뒤쪽 메서드·접근자 포함)의 키를 평가한 뒤 소스 순서대로 실행된다(예제 1·2).
  - 계산된 이름의 접근자도 키는 정의할 때 한 번 평가되고 읽을 때 다시 평가되지 않는다(예제 2).
  - 계산된 키를 평가하는 동안 클래스 안쪽 이름 바인딩은 있지만 초기화 전이라 ReferenceError다(바깥에 같은 이름의 변수가 있어도 바깥을 읽지 않는다). 필드 초기화 식(인스턴스·static)은 바인딩이 초기화된 뒤 실행되어 클래스 이름을 쓸 수 있다(예제 4, `typeof`로 확인).
  - 예제의 `k`처럼 `toString`만 직접 정의한(Symbol.toPrimitive가 없고 toString이 원시 값을 돌려주는) 객체를 키로 쓰면, 정의할 때(첫 `new` 전에) 그 `toString`이 한 번 불려 키가 정해진다. 어떤 메서드를 어떤 순서로 부르는지는 to-primitive가 다룬다(예제 5).
  - 같은 키의 인스턴스 필드와 static이 아닌 메서드가 있으면 메서드는 프로토타입에, 필드는 인스턴스 자기 프로퍼티로 생겨 인스턴스에서는 필드가 보인다. 소스에서 필드가 앞에 있어도 그렇다(예제 5).
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt·본문은 바꾸지 않는다. 연결은 세 페이지 simplifications의 해당 문장과 related만 고친다.
- 제외 범위: 파생 클래스의 필드 초기화 순서(class-inheritance 예제 7로 링크), private 이름(계산할 수 없음), 심벌 키(심벌 개념), ToPrimitive의 세부(객체를 원시 값으로 개념), 필드 초기화 식 안의 화살표 함수와 `this`(화살표 함수 개념), static 필드와 static 메서드가 같은 키인 경우, 필드끼리·메서드끼리 같은 키(오해 정정에서 한 문장만), static 메서드, 데코레이터, 키 평가 중 예외가 난 뒤의 상태.

## 2. 사실과 추정
### 사실
- 실행(Node v24.23.0, `tests/helpers/run-example.ts`의 `runExample`, 예제 원문은 부록. `'use strict';\n`을 붙여도 5개 모두 출력이 같다):
  - 1 definition-order `['["key1","key2","key3","key4","val3"]', '["val1","val4","val1","val4"]', '["k1","k4"] ["constructor","k2"] ["k3"]']`
  - 2 static-after-keys `['["key1","key2","key3","val1","block","val2"]', 'g g 0']`
  - 3 value-per-new `['["id0","b"] ["id0","b"]', '1 2 3 4']`
  - 4 class-name-tdz `['ReferenceError', 'function function']`
  - 5 object-key-shadow `['1', '1 function', 'string true']`
- 오답 모델 실행(같은 실행기, scratchpad `ck/models.mts`. 문자열 치환은 split/join으로 전부 바꾸고 횟수 단언, 도우미는 원문 앞에 붙임):
  - 1 A "계산된 키를 new마다 평가"(인스턴스 필드 두 줄을 `constructor() { this[key(1)] = val(1); this[key(4)] = val(4); }`로) `['["key2","key3","val3"]', '["key1","val1","key4","val4","key1","val1","key4","val4"]', 셋째 줄 같음]` / B "static 필드는 그 자리에서 키와 값을 함께"(`static [key(3)] = val(3);` → `static [(key(3), val(3), 'k3')] = 3;`) `['["key1","key2","key3","val3","key4"]', 둘째·셋째 같음]` / C "메서드 키가 필드 키보다 먼저"(메서드 줄을 첫 필드 앞으로) `['["key2","key1","key3","key4","val3"]', 둘째·셋째 같음]`
  - 2 A "static 요소(필드 값·블록)는 모두 그 자리에서"(static 필드 둘을 1B처럼, 블록을 `static [(log.push('block'), 'b0')] = 0;`으로) `['["key1","val1","block","key2","val2","key3"]', 'g g 0']` / B "접근자 키는 읽을 때마다 평가"(`get [key(3)]() {` → `get k3() { key(3);`) `['["key1","key2","val1","block","val2"]', 'g g 2']` / C "static 블록은 static 필드가 모두 끝난 뒤"(블록 줄을 두 번째 static 필드 뒤로) `['["key1","key2","key3","val1","val2","block"]', 'g g 0']`
  - 3 A "키를 new마다"(필드 둘을 생성자 대입으로) `['["id0","b"] ["id2","b"]', '1 2 undefined 4']` / B "값도 정의할 때 한 번"(도우미 `var V1, V2;`, 값을 키 식 안에서 미리 평가해 상수로) `['["id0","b"] ["id0","b"]', '1 2 1 2']`
  - 4 A "계산된 키에서는 안쪽 이름이 보이지 않아 바깥 변수를 읽는다"(`class Name { [Name]() {} }` → `class Name { [(0, eval)('Name')]() {} }`, 테스트 코드 안에서만) `['ok', 'function function']` / C "필드 초기화 식도 정의할 때 평가"(`label = typeof Self; static tag = typeof Self;` → `label = 1; static tag = 1; [typeof Self] = 2;`) `['ReferenceError', 'ReferenceError']`
  - 5 A "객체 키는 new마다 문자열로"(`[k]()`를 `m()`으로 두고 생성자에서 `String(k)`) `['0', '2 function', 'string true']` / B "나중에 쓴 메서드가 이긴다"(필드 줄 삭제) `['1', '1 function', 'function false']` / C "객체 키는 toString과 상관없이 [object Object]"(`[k]()` → `['[object Object]']()`) `['0', '0 undefined', 'string true']`
  - SAME_AS_ANSWER(출력 줄별 ○ 같음 / × 다름): 1A ××○ · 1B ×○○ · 1C ×○○ / 2A ×○ · 2B ×× · 2C ×○ / 3A ×× · 3B ○× / 4A ×○ · 4C ○× / 5A ××○ · 5B ○○× · 5C ××○
  - 줄 안의 증거 범위(결과와 이유에 밝힐 것): 예제 1 셋째 줄(키가 생기는 곳)은 어느 모델도 가르지 않는다. 예제 1 첫 줄에서 B는 `val3`의 위치(`key4` 앞), C는 `key2`의 위치가 가른다. 예제 2 둘째 줄의 `g g`는 모든 모델이 같고 `0`만 B를 가른다. 예제 4 둘째 줄은 C만 가른다. 예제 5 첫 줄 `1`은 "정의할 때 변환"(A·C는 0), 둘째 줄의 `function`은 C만, 셋째 줄은 B만 가른다.
- 명세(ES2026판 scratchpad `es2026.html`과 초안 `esdraft.html` — 이 범위는 변수 이름만 다르고(env→envRecord, F→ctorFunc 등) 의미는 같다. 링크는 선례대로 tc39.es/ecma262, 본문에 알고리즘 변수 이름과 절 번호를 쓰지 않는다):
  - ClassDefinitionEvaluation: classEnv를 만들고 classBinding이 있으면 `CreateImmutableBinding`(초기화하지 않음). 요소를 평가하기 전에 LexicalEnvironment를 classEnv로 둔다. "For each ClassElement e of elements"에서 static 여부에 따라 proto 또는 클래스 객체를 대상으로 ClassElementEvaluation. 필드 결과(ClassFieldDefinition Record)는 instanceFields 또는 staticElements에, static 블록 결과는 staticElements에 쌓는다. 루프 뒤 LexicalEnvironment를 되돌리고 `InitializeBinding(classBinding, F)`, `F.[[Fields]]`를 instanceFields로, staticElements를 차례로 DefineField 또는 블록 함수 Call.
  - ClassFieldDefinitionEvaluation: `Let name be ? Evaluation of ClassElementName`. 초기화 식이 있으면 OrdinaryFunctionCreate로 함수를 만들어 [[Initializer]]로 두고 평가하지 않는다(그때의 LexicalEnvironment = classEnv).
  - ComputedPropertyName의 Evaluation: AssignmentExpression 평가 뒤 `ToPropertyKey(propName)`. ToPropertyKey는 `ToPrimitive(argument, string)`.
  - 메서드·접근자는 ClassElementEvaluation 중에 키를 평가하고 proto(또는 static이면 클래스 객체)에 곧바로 정의한다.
  - DefineField: 초기화 함수를 receiver로 Call한 뒤 `CreateDataPropertyOrThrow(receiver, fieldName, initValue)`.
  - InitializeInstanceElements(O, constructor): constructor.[[Fields]]를 차례로 DefineField. 부르는 곳은 두 경로다: (가) 생성자를 쓰지 않은 클래스의 기본 생성자 — ClassDefinitionEvaluation이 만드는 Abstract Closure를 CreateBuiltinFunction으로 감싼 함수가, 기반 클래스면 OrdinaryCreateFromConstructor 뒤 InitializeInstanceElements(이 페이지 예제 5개가 모두 이 경로). (나) 생성자를 직접 쓴 기반 클래스 — ECMAScript 함수 객체의 [[Construct]]가 객체를 만들고 this를 묶은 뒤 본문 전에. 파생 클래스는 super() 뒤(class-inheritance). 오답 모델 1A·3A·5A는 생성자를 직접 써서 (나) 경로.
- 기존 페이지:
  - class-basics(230): 절 "인스턴스 필드와 static"(content.mdx:39-43), "호이스팅과 TDZ"(:13-17), "클래스 이름 바인딩"(:33-37, 안쪽 이름은 변경할 수 없는 바인딩, 클래스 식 이름은 클래스 안에서만 보임). meta.ts:107 "…필드 초기화 순서의 세부, 계산된 메서드 이름은 다루지 않습니다." → 연결(작업 6).
  - class-inheritance(240): 절 "필드 초기화 순서"(content.mdx:40-44, 예제 7). 링크만.
  - class-accessors(245): meta.ts:106 → 연결(작업 6). concept.test.ts:187은 RangeError 문장만 검사.
  - static-private-inheritance(247): 절 "static 블록은 클래스 평가 때 한 번 실행된다"(content.mdx:41-43, static 필드와 소스 순서대로) — 새 페이지 주장과 충돌 없음. meta.ts:90 "계산된 이름, 데코레이터, static private 접근자는 다루지 않고" → 연결(작업 6, 사용자 결정).
  - property-keys(90): 계산된 프로퍼티 이름(content.mdx:30, 예제 4)과 객체 키가 `"[object Object]"`(예제 6). 변환 과정은 to-primitive로 미룸(content.mdx:22). 링크는 "계산된 키의 결과가 문자열 키가 된다"까지만.
  - tdz(140): let·const만, class는 class-basics로 미룸(tdz meta.ts:77). 링크.
  - 뒤 순서: arrow-functions(250), function-name(257), symbol(300), to-primitive(305), error-handling(470) — 본문 "다룹니다"/simplifications 개념 이름으로만.
  - array-subclass meta.ts:100(`static get [Symbol.species]()`)은 미룸이 아니라 서술이고 심벌 키라 연결하지 않는다.
- 장 순서: order 248은 25장 위치. 앞 순서 예제에 `.join(` 0건(첫 사용 270) → 로그는 `JSON.stringify(log)`. `.push`는 class-basics(230) 예제, `Object.getOwnPropertyNames`는 property-order(175), `hasOwnProperty`는 class-basics, static 블록은 static-private-inheritance(247), 클래스 식 이름은 class-basics. try…catch는 class-basics처럼 simplifications에 밝힘. 예제에 `=>`·`for`·`while`·`**` 0건.
- 순위: order < 248인 개념 41개 → 42번째/100. 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(99→100, hoisting 20 그대로), `app/components/concept/ConceptPager.test.tsx:18,28`(1/100, 100/100), `tests/e2e/navigation.spec.ts`(:111·:182 99→100, :119 '100번째', 모든 `/ 99` → `/ 100`, `학습 순서 N` 중 N≥42 +1, static-private-inheritance 블록(:352~)의 다음 href와 arrow-functions 블록(:366~)의 이전 href를 새 경로로, 사이에 새 블록(42 / 100, 이전 static-private-inheritance, 다음 arrow-functions), '객체' 순위 배열(:131-156) 중 42 이상 +1, 개수 24 그대로), `tests/e2e/responsive.spec.ts:2190`(99→100, 새 가로 스크롤 케이스), `tests/e2e/helpers.ts`(CLASS_COMPUTED_KEYS_PATH), `tests/e2e/a11y.spec.ts`(새 케이스 '개념 페이지: 클래스의 계산된 키'), `tests/build/build-output.test.ts`(:2138 선례대로 결과 표 region·퀴즈 5개), `docs/content-guide.md:225` 목록.
- 빌드 검사 `firstProseLine`(tests/build/build-output.test.ts:31-44)은 링크 정규식을 먼저 적용한 뒤 `` ` ``·`*`·`_`를 지운다 → 첫 본문 줄에 `[…](…)` 모양 코드(`[key(2)]() {}`, `get [key]()`)·`_`·`*`를 넣지 않는다(`[key()] = val()`는 안전).
- 표 형식: 정리표 머리가 결과·출력으로 시작하지 않고 첫 칸이 `예제 N`이 아니면 result-tables 형식 검사 대상이 아니다(tests/helpers/result-tables.ts:96-138).

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈. 동작 원리 h3:
  1. 클래스를 정의할 때 요소를 소스 순서대로 평가한다(요소 루프, 메서드·접근자는 이때 정의. class-basics 링크)
  2. 계산된 키는 이때 한 번 평가되어 키가 된다(ComputedPropertyName → ToPropertyKey, property-keys 링크는 결과까지, 예제 5의 `k`처럼 toString만 정의한 객체는 그 toString이 불림 — 메서드 순서는 to-primitive "다룹니다". 클래스 정의를 다시 평가하면 다시 평가됨)
  3. 필드의 값은 함수로 저장되고 나중에 평가된다(ClassFieldDefinitionEvaluation, InitializeInstanceElements의 두 경로 (가)(나), 예제는 (가), 파생 클래스는 class-inheritance 링크)
  4. static 필드의 값과 static 블록은 모든 키 뒤에 소스 순서대로(staticElements, static-private-inheritance 링크)
  5. 키를 평가하는 동안 클래스 이름은 초기화 전(classEnv의 안쪽 바인딩, class-basics "클래스 이름 바인딩"·tdz 링크, 바깥 같은 이름 변수를 읽지 않음)
  6. 같은 키의 인스턴스 필드와 메서드(프로토타입의 메서드, 인스턴스의 필드. static 쌍은 다루지 않음)
  7. 평가 시점 정리표(아래)
  8. 이 페이지가 다루지 않는 것
- 정리표(인라인 JSX, aria-label "클래스 요소별 평가 시점 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 머리 `요소 | 키를 평가하는 때 | 값·본문을 실행하는 때 | 생기는 곳`, 5행, concept.test가 행 수와 첫 칸을 확인):
  - 인스턴스 필드 | 클래스를 정의할 때, 소스 순서대로 한 번 | `new`마다, 객체를 만든 직후 필드 소스 순서대로(생성자 본문보다 먼저) | 인스턴스(자기 데이터 프로퍼티) — 예제 1·3
  - 메서드 | 클래스를 정의할 때 | 부를 때 | 프로토타입 — 예제 1
  - 접근자(get) | 클래스를 정의할 때 | 프로퍼티를 읽을 때 | 프로토타입 — 예제 2
  - static 필드 | 클래스를 정의할 때 | 정의의 끝, 모든 키를 평가한 뒤 static 블록과 함께 소스 순서대로 | 클래스 — 예제 1·2
  - static 블록 | 키 없음 | 정의의 끝, static 필드와 함께 소스 순서대로 | 프로퍼티를 만들지 않음 — 예제 2
- 오답 모델은 concept.test에서 runExample로 실행(number-limits 패턴), 퀴즈 선택지 = 정답 + 모델 출력(예제 1·2·5는 4개, 3·4는 3개, 정답 위치 분산).
- 버린 대안: `log.join(' ')`(앞 순서에 join 없음), 클래스 선언 `class D { [D.name]() {} }`(바깥 선언 바인딩도 TDZ라 안쪽 바인딩이 원인임을 가르지 못함), `Self.name`(함수의 name 개념이 뒤 순서 → `typeof`), 예제 1에 "인스턴스 값도 정의할 때" 모델(둘째 줄이 빈 배열, 예제 3에서 다룸), 2A "값만 그 자리·블록은 끝"(섞인 모델), static 메서드 정리표 행(예제 근거 없음), 시뮬레이터.

## 4. 변경 파일
- 추가: `app/concepts/class-computed-keys/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 5개)
- 수정(연결): class-basics meta.ts:107·related, class-accessors meta.ts:106·related, static-private-inheritance meta.ts:90·related
- 수정(순위·등록): 2절 순위 목록
- 변경하지 않음: 공통 코드(tests/helpers 포함), 연결 페이지의 예제·본문·reviewedAt

## 5. 위험 요소
- static 순서 → "static 필드는 소스 순서대로 평가된다"처럼 키와 값을 묶은 문장 금지(키는 모든 요소에 걸쳐 소스 순서, 값과 블록은 그 뒤 소스 순서) — 작업 2·3
- 객체 키 변환 일반화 → "예제의 k처럼 toString만 정의한 객체" 조건 필수, property-keys에는 결과만 귀속, 순서는 to-primitive — 작업 2·3
- 같은 키 일반화 → "인스턴스 필드와 static이 아닌 메서드"로 한정, 오해 ③ 정정은 그 쌍에만 해당·필드끼리·메서드끼리는 나중 것이 남음 한 문장, static 쌍은 simplifications — 작업 2·3
- "한 번만" → "클래스 정의를 평가할 때마다 한 번" — 작업 1·2·3
- 생성자 경로 → 예제는 기본 생성자 경로, 직접 쓴 생성자는 [[Construct]] 경로, 둘 다 "객체를 만든 직후, 생성자 본문보다 먼저" — 작업 2
- 클래스 이름 TDZ 원인 → 바깥 `var Name`과 클래스 식으로 안쪽 바인딩이 보인다는 것까지, 클래스 선언의 바깥 바인딩 TDZ(class-basics)와 섞지 않음 — 작업 2
- 장 순서 → 예제에 `=>`·`for`·`while`·`**`·`.join(` 0건, 본문에 `.name` 증거 없음 — 작업 4
- 독자용 eval 금지 → mdx·simplifications에 `\beval\b` 0건 단언(모델 4A의 간접 eval은 concept.test 안에서만) — 작업 4
- 줄별 증거 범위 → SAME_AS_ANSWER와 "줄 안의 증거 범위"를 결과와 이유에 — 작업 3·4
- '객체' 검색 → title·summary·tags에 '객체' 없음 — 작업 1·4
- 첫 본문 줄 → `firstProseLine` 조건(2절) — 작업 2
- 순위 누락 → 순위 파일 한정 grep + 블록 직접 검토 + ConceptPager 마지막 줄 메인 확인 — 작업 5
- reviewedAt 단언 금지, MDX `{`·`}`(`static { }`·`[key()]`는 백틱 또는 `<code>{'…'}</code>`), 표 칸 `<` 금지, 퀴즈 explanation 큰따옴표 — 작업 2·3·4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "class-computed-keys|클래스의 계산된 키|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/class-computed-keys`): (1) '학습 순서 42 / 100', 이전 static-private-inheritance·다음 arrow-functions (2) 결과 표 5행, 정리표 5행 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) class-basics·class-accessors·static-private-inheritance 페이지 단순화 절에 새 문장, 관련 개념에 새 페이지.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개와 meta
- 대상: `examples/*.js`(부록 원문 그대로), `meta.ts`, `route.tsx`(선례와 같은 형태)
- 변경: slug class-computed-keys, title "클래스의 계산된 키: [key()] = val()에서 key()는 왜 한 번만 불릴까"(로드맵 가제의 value()를 예제 함수 이름 val()에 맞춤), category objects, order 248, reviewedAt null, summary 160자 이내('객체' 없음, "클래스를 정의할 때 한 번"), goals(백틱 없음), tags(계산된 키, computed key, 클래스 필드, static, static 블록, 초기화 순서, ToPropertyKey, TDZ), prerequisites(class-basics, property-keys, static-private-inheritance), examples 5개(ecmascript), simplifications(파생 클래스 순서는 클래스 상속과 super 개념, 클래스 정의를 다시 평가하면 키도 다시 평가됨, 객체 키는 toString만 정의한 경우만·어떤 메서드를 부르는지는 객체를 원시 값으로 개념, 심벌 키는 심벌 개념, 필드 초기화 식 안의 화살표 함수와 this는 화살표 함수와 메서드 축약 개념, static 필드와 static 메서드의 같은 키·static 메서드는 다루지 않음, private 이름은 계산할 수 없음, 키 평가 중 예외 뒤 상태는 다루지 않음, try…catch는 try/catch/finally 개념, console은 호스트 API, vm 스크립트 기준·클래스 본문은 항상 strict라 5개 모두 'use strict';를 붙여도 출력이 같음), references(ClassDefinitionEvaluation `sec-runtime-semantics-classdefinitionevaluation`, ClassFieldDefinitionEvaluation `sec-runtime-semantics-classfielddefinitionevaluation`, ClassElementEvaluation `sec-static-semantics-classelementevaluation`, DefineField `sec-definefield`, InitializeInstanceElements `sec-initializeinstanceelements`, ToPropertyKey `sec-topropertykey`, MDN 클래스 필드·static 초기화 블록 — 라벨에 절 번호 없음), related(class-basics, class-inheritance, class-accessors, static-private-inheritance, property-keys, tdz, to-primitive, symbol, arrow-functions, error-handling).
- 완료 조건: `npx vitest run tests/examples.test.ts -t class-computed-keys` 5개 통과, 예제가 부록과 cmp 일치, content-integrity 통과.
### 2. 본문 content.mdx
- 변경: 3절 h3 1~8, 필수 h2, 링크는 class-basics·class-inheritance·class-accessors·static-private-inheritance·property-keys·tdz(앞 순서는 "보았습니다"), to-primitive·symbol·arrow-functions(뒤 순서는 "다룹니다").
- 완료 조건: content-integrity·result-tables 통과, 5절 금지 문장 0건(직접 확인), 명세 절 번호·알고리즘 변수 이름 0건, 첫 본문 줄이 2절 firstProseLine 조건을 지킴, `test:build` 통과.
### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 변경: 퀴즈 5개, 결과 표 5행, 정리표 5행(3절 그대로), 결과와 이유 예제별(SAME_AS_ANSWER와 "줄 안의 증거 범위"), 흔한 오해 3개 — ① "계산된 키는 new마다 다시 평가된다"(정정: 클래스 정의를 평가할 때마다 한 번, 예제 1·3) ② "static 필드는 소스 순서대로 키와 값이 함께 평가된다"(정정: 모든 키 뒤에 값·블록, 예제 1·2) ③ "필드와 메서드가 같은 키면 나중에 쓴 쪽이 이긴다"(정정: 인스턴스 필드와 static이 아닌 메서드 쌍은 생기는 곳이 달라 인스턴스에서 필드가 보임, 예제 5는 필드가 앞인데도 필드. 필드끼리·메서드끼리는 나중 것이 남는다는 한 문장).
- 완료 조건: result-tables 통과, 퀴즈 answer 선택지 = expectedOutput을 ' / '로 이은 문자열, 오답 = 모델 출력 집합.
### 4. concept.test.ts
- 변경: 모델 정의(2절, 치환 횟수 단언), runExample 실행·출력 대조, SAME_AS_ANSWER, 퀴즈 선택지 대조, strict 접두 5개 동일, console.log 최상위 인수 -0 없음(선례 도우미), 예제에 `for`·`while`·`=>`·`**`·`.join(` 0건(예제는 함수 선언을 쓰므로 `function`은 검사하지 않음), mdx·simplifications에 `\beval\b` 0건, 정리표 5행과 첫 칸, title·summary·tags '객체' 없음, goals 백틱 없음, 연결 3곳 문장·related 검사. reviewedAt 단언 없음.
- 완료 조건: `npx vitest run app/concepts/class-computed-keys` 통과, 모델 출력이 2절과 같음.
### 5. 순위·등록
- 대상: 2절 순위 목록
- 완료 조건: `grep -n "/ 99\|99번째\|toHaveCount(99)\|toBe(99)" app/lib/concepts.test.ts app/components/concept/ConceptPager.test.tsx tests/e2e/navigation.spec.ts tests/e2e/responsive.spec.ts tests/e2e/a11y.spec.ts tests/build/build-output.test.ts` 0건(date·json·iife 페이지의 99는 순위와 무관), navigation `학습 순서 N`이 원본 N≥42에 +1 한 값과 같음(스크립트 대조), ConceptPager `100 / 100`(메인 확인), 새 블록과 이웃 href, '객체' 배열 원본 +1 대조.
### 6. 연결
- class-basics meta.ts:107 → "private 메서드, static 블록, `#x in obj` 검사는 static과 private의 상속 개념에서 다룹니다. 기반 클래스 필드의 초기화 시점과 계산된 메서드 이름은 클래스의 계산된 키 개념에서, 파생 클래스 필드의 초기화 순서는 클래스 상속과 super 개념에서 다룹니다. getter와 setter는 클래스의 getter와 setter 개념에서 다룹니다." / related 'class-computed-keys'
- class-accessors meta.ts:106 → 첫 문장을 "계산된 이름의 접근자(`get [key]()`)는 클래스의 계산된 키 개념에서 다룹니다. 심벌 키 접근자, static private 접근자는 다루지 않습니다."로, 뒷부분 그대로 / related
- static-private-inheritance meta.ts:90 → "… SyntaxError라 예제로 보이지 않습니다. 계산된 이름은 클래스의 계산된 키 개념에서 다루고, 데코레이터, static private 접근자는 다루지 않으며, 인스턴스의 private 접근자는 클래스의 getter와 setter 개념에서 다룹니다." / related
- 완료 조건: 세 페이지 테스트·content-integrity 통과, diff가 위 문장·related뿐, 원문 내용(다루지 않는 항목·다른 개념 안내)이 빠지지 않음.
### 7. 전체 검증과 브라우저 확인
- 6절 명령 전부 통과, 6절 브라우저 시나리오 6개.

## 9. 추가 개선 후보
- 없음

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)

#### definition-order.js
```js
var log = [];
function key(n) { log.push('key' + n); return 'k' + n; }
function val(n) { log.push('val' + n); return n; }
class C {
  [key(1)] = val(1);
  [key(2)]() {}
  static [key(3)] = val(3);
  [key(4)] = val(4);
}
console.log(JSON.stringify(log));
log = [];
var a = new C();
var b = new C();
console.log(JSON.stringify(log));
console.log(JSON.stringify(Object.keys(a)), JSON.stringify(Object.getOwnPropertyNames(C.prototype)), JSON.stringify(Object.keys(C)));
```

#### static-after-keys.js
```js
var log = [];
function key(n) { log.push('key' + n); return 'k' + n; }
function val(n) { log.push('val' + n); return n; }
class C {
  static [key(1)] = val(1);
  static { log.push('block'); }
  static [key(2)] = val(2);
  get [key(3)]() { return 'g'; }
}
console.log(JSON.stringify(log));
log = [];
var c = new C();
console.log(c.k3, c.k3, log.length);
```

#### value-per-new.js
```js
var n = 0;
function next() { n++; return n; }
class P {
  ['id' + n] = next();
  b = next();
}
var p1 = new P();
var p2 = new P();
console.log(JSON.stringify(Object.keys(p1)), JSON.stringify(Object.keys(p2)));
console.log(p1.id0, p1.b, p2.id0, p2.b);
```

#### class-name-tdz.js
```js
var Name = 'outer';
try {
  var X = class Name { [Name]() {} };
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
try {
  var Y = class Self { label = typeof Self; static tag = typeof Self; };
  console.log(new Y().label, Y.tag);
} catch (e) {
  console.log(e.name);
}
```

#### object-key-shadow.js
```js
var count = 0;
var k = { toString: function () { count++; return 'm'; } };
class H {
  m = 'field';
  [k]() { return 'method'; }
}
console.log(count);
var h1 = new H();
var h2 = new H();
console.log(count, typeof H.prototype.m);
console.log(typeof h1.m, h1.hasOwnProperty('m'));
```


## 변경 이력

- 2026-12-04 (사용자 검토, Low 3건): ① 필드 초기화 시점을 "생성자의 매개변수 기본값과 본문보다 먼저"로(node: ["field","param","body"], [[Construct]]가 InitializeInstanceElements를 OrdinaryCallEvaluateBody 전에), simplifications 한 줄과 related default-parameters 추가 ② 계산된 키 결과 "심벌이 아니면 문자열 키"를 본문 15행·simplifications에도 ③ "이름 있는 클래스 선언이나 … 클래스 식", "이름 없는 클래스에는"(export default class는 classBinding undefined) — 영향 단계 1·2·3·4
- 2026-12-04 (리뷰 High): 작업 3 흔한 오해 ③의 "필드끼리·메서드끼리는 나중 것이 남는다" 문장 삭제(반례: 인스턴스·static 필드 공존, getter·setter 합침), arrow-functions 링크·related 제거, 연결 범위에 static-private-inheritance 본문 49행 추가 — 영향 단계 2·3·4·6

## 구현 진행

- baseline (2026-12-04, `4290a55`): 직전 커밋 직전 같은 내용으로 lint 0 / format:check 0 / typecheck 0 / test 213 files·8312 passed / test:build 769 passed(이후 변경 없음, 재실행 생략)
- [x] 1. 예제 5개와 meta — 예제 scratchpad 원본과 cmp 일치, examples 통과. MDN 클래스 필드는 ko 문서가 없어(404) en-US(선례 class-basics와 같음)
- [x] 2·3. 본문·퀴즈·표 — content-integrity·result-tables 통과. 메인 검토 수정 1건: 정리표 인스턴스 필드 칸 "생성자 본문보다 먼저"를 기반/파생으로 나눔(파생은 super() 뒤)
- [x] 5. 순위·등록 — 학습 순서 원본 N≥42 +1과 일치(스크립트 대조, 새 42만 추가), '객체' 배열 원본 +1 일치, ConceptPager 100/100 메인 확인, 순위 파일 grep 0건
- [x] 6. 연결 — class-basics·class-accessors·static-private-inheritance 문장과 related, 원문 안내 보존 확인
- [x] 4. concept.test.ts — 29개 통과(모델 13개 출력·SAME_AS_ANSWER·퀴즈·정리표·결과 표·eval 0건·연결 3곳), reviewedAt 단언 없음
- [x] 7. 전체 검증 — lint 0 / format 0 / typecheck 0 / test 214 files·8364 passed / test:build 776 passed / e2e navigation 16, `-g "class-computed-keys|클래스의 계산된 키|홈 학습 순서 보기"` 8 passed. 브라우저(dev 재시작): 학습 순서 42 / 100·이웃 링크, 정리표 5행·결과 표 5행, 퀴즈 4 오답 피드백, 375px scrollWidth 375, 콘솔 오류 0, 연결 3곳 페이지에 새 문장·링크
- 리뷰 1차(메인 + Opus 명세 대조): High 1 · Medium 3 · Low 4 → 모두 수정(문장 수정), 재검증 통과(lint·format·typecheck 0, 영향 범위 vitest 2539 passed, test:build 776 passed, e2e 12 passed)
  - High(수정): 오해 ③의 "필드끼리나 메서드끼리 키가 같으면 나중에 쓴 것이 남습니다" — 인스턴스 필드와 static 필드는 둘 다 남고(`1 2`), getter·setter는 합쳐짐, 예제 근거 없음 → 문장 삭제
  - Medium(수정): arrow-functions가 필드 초기화 식을 다루지 않는데 링크 → "다루지 않습니다"로, related에서 arrow-functions 제거(concept.test 갱신)
  - Medium(수정): 이름 없는 클래스 식에는 안쪽 바인딩이 없음(`var Y = class { [Y]() {} }`는 키 'undefined') → "이름이 있는 클래스이면", goals도 한정
  - Medium(수정): private 메서드는 프로토타입에 정의되지 않음 → "private이 아닌 메서드와 접근자"
  - Low(수정): property-keys 링크 "심벌이 아니면 문자열 키", 정리표 메서드·접근자 "(static이면 클래스)", strict 이유 문장, static-private-inheritance 본문 49행도 연결("공개 요소의 계산된 이름", meta.ts:90도 같은 범위로)
  - 리뷰 수정 뒤 전체 `npm test` 214 files·8364 passed
- 사용자 검토 반영(Low 3건, 변경 이력) — 재검증: lint·format·typecheck 0, test 214 files·8364 passed, test:build 776 passed, e2e 새 페이지 6 passed. 재리뷰: 본문에 조건 없는 "생성자 본문보다 먼저"·"문자열 키가 된다" 잔여 0건

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(예제 5개·퀴즈 5개·정리표 5행·결과 표 5행·흔한 오해 3개, 연결 3곳, 순위 +1, concept.test 29개). reviewedAt 2026-12-07을 같은 커밋에 기록(사용자 결정).
- 달라진 점: ① 흔한 오해 ③의 "필드끼리·메서드끼리는 나중 것이 남는다" 문장 삭제(리뷰 High) ② arrow-functions 링크·related 제거, default-parameters related 추가 ③ static-private-inheritance 본문 49행도 연결 ④ 정리표 인스턴스 필드 칸을 기반/파생으로 나누고 "매개변수 기본값과 본문보다 먼저"로(메인 검토·사용자 검토) ⑤ MDN 클래스 필드는 ko 문서가 없어 en-US.

### 코드 리뷰
- 메인 + Opus 명세 대조: High 1(나중 것이 남는다 일반화)·Medium 3(arrow-functions 링크, 이름 없는 클래스 식, private 메서드)·Low 4 모두 수정. 사용자 검토 Low 3(매개변수 기본값보다 먼저, 심벌 조건, 이름 없는 클래스 선언) 수정. 남긴 지적 없음.

### 후속 작업
- 없음

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 4를 클래스 선언 `class D { [D.name]() {} }`가 아니라 바깥 `var Name`과 이름 있는 클래스 식으로 — 클래스 선언은 바깥 바인딩도 TDZ라 "안쪽 바인딩이 초기화 전"을 가르지 못함. 바깥 변수가 있는데도 ReferenceError라 안쪽 바인딩이 보이고 초기화 전이라는 것까지 보임.
- [Claude 판단] 흔한 오해 ③에서 "필드끼리·메서드끼리는 나중 것이 남는다" 문장을 지움(리뷰 High) — 인스턴스 필드와 같은 키의 static 필드는 둘 다 남고, getter·setter는 합쳐지는 반례가 있고 예제 근거가 없음. 좁혀서 남기는 대신 삭제를 고름.
- [Claude 판단] 인스턴스 필드 초기화를 기본 생성자 경로와 [[Construct]] 경로로 나눠 설명 — 예제는 모두 생성자가 없어 ClassDefinitionEvaluation이 만든 기본 생성자 경로를 탐(계획 검토 Architect HIGH).
- [Claude 판단] 로그 출력을 `log.join(' ')`이 아니라 `JSON.stringify(log)`로 — 앞 순서(order 248 미만) 예제에 join이 없어 장 순서를 지킴.
- 연결 범위를 3곳(class-basics의 "필드 초기화 순서", static-private-inheritance의 "계산된 이름" 포함)으로 넓힘 — 사용자 결정.
- 필드가 생성자의 매개변수 기본값보다도 먼저 초기화된다는 표현(사용자 검토) — [[Construct]]가 InitializeInstanceElements를 OrdinaryCallEvaluateBody 전에 함.

#### 배경지식
- ClassDefinitionEvaluation: 요소를 소스 순서대로 평가(계산된 키는 이때 ToPropertyKey), 메서드·접근자는 곧바로 정의, 필드 초기화 식은 함수로 저장, 루프 뒤 안쪽 이름 바인딩 초기화 → static 필드 값·static 블록을 소스 순서대로 실행.
- InitializeInstanceElements: new 때 저장된 필드를 차례로 DefineField(CreateDataPropertyOrThrow). 파생 클래스는 super() 뒤.
- 안쪽 이름 바인딩은 이름 있는 클래스에만 있고(CreateImmutableBinding), 요소 평가 중에는 초기화 전.
- ToPropertyKey는 ToPrimitive(string 힌트) — toString만 정의한 객체면 그 toString이 정의 시점에 불림.

#### 확인 질문
1. 예제 1에서 static 필드의 값 `val3`이 `key4` 뒤에 기록되는 이유는?
   <details><summary>답</summary>ClassDefinitionEvaluation이 모든 요소의 키를 평가한 뒤(루프가 끝난 뒤) staticElements를 소스 순서대로 실행하기 때문. "static 필드는 그 자리에서 키와 값을 함께" 모델이면 val3이 key4 앞에 온다(계획 2절 1B, 본문 static 절).</details>
2. 예제 4에서 클래스 선언 대신 바깥 `var Name`과 클래스 식을 쓴 이유는?
   <details><summary>답</summary>클래스 선언이면 바깥 선언 바인딩도 TDZ라 오류의 원인이 안쪽 바인딩인지 가를 수 없다. 바깥에 값이 있는 변수를 두면 "안쪽 이름이 안 보여 바깥을 읽는다"는 모델은 ok를 내므로 ReferenceError가 안쪽 바인딩의 증거가 된다(계획 3절 버린 대안, 모델 4A).</details>
3. 예제 5에서 `count`를 클래스 정의 직후(new 전)에도 찍는 이유는?
   <details><summary>답</summary>new를 한 뒤에만 찍으면 "첫 new 때 한 번 변환" 모델도 1이 나와 "정의할 때 변환"을 가르지 못한다(계획 검토 Critic MEDIUM, 줄 안의 증거 범위).</details>
4. "필드끼리·메서드끼리 키가 같으면 나중 것이 남는다"를 지운 이유는?
   <details><summary>답</summary>인스턴스 필드와 같은 키의 static 필드는 서로 다른 객체에 생겨 둘 다 남고(`1 2`), 같은 키의 get과 set은 하나의 접근자로 합쳐진다. 예제 근거도 없었다(구현 진행 리뷰 1차 High).</details>
5. 생성자를 직접 쓴 기반 클래스에서 필드와 매개변수 기본값 중 무엇이 먼저 평가되나?
   <details><summary>답</summary>필드. [[Construct]]가 this를 묶은 뒤 InitializeInstanceElements를 하고 그다음 OrdinaryCallEvaluateBody에서 매개변수 기본값과 본문을 평가한다. Node 실행 `["field","param","body"]`(변경 이력 사용자 검토).</details>
