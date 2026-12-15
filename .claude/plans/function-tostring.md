# 함수의 toString(function-tostring) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-15
- 기준: `main` @ `c95c15a`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "함수의 toString: f.toString()은 왜 주석까지 그대로 돌려줄까"가 학습 순서 52번째(전체 119개)로 추가됩니다. 앞은 "함수의 name", 뒤는 "배열은 객체다"입니다.
- 페이지가 실행 결과로 보이는 것
  - 직접 쓴 함수의 toString은 함수를 쓴 글자 그대로를 돌려줍니다. 안쪽 주석과 줄바꿈은 남고, 함수 바깥에 붙은 주석은 빠집니다.
  - 변수에 담은 익명 함수의 이름은 변수 이름이지만 toString에는 그 이름이 없습니다. 계산된 키로 만든 메서드도 계산하기 전의 식이 그대로 나옵니다.
  - 클래스의 toString은 constructor가 아니라 클래스 전체이고, static 메서드의 toString에는 static이 없습니다.
  - 소스 텍스트가 없는 내장 함수와 bind로 만든 함수는 `function max() { [native code] }`처럼 정해진 모양의 문자열을 돌려줍니다. 내장 함수의 이 이름은 처음 붙은 이름이라, name을 바꿔도 그대로 max입니다.
  - Function 생성자로 만든 함수는 넘긴 문자열로 새로 만든 소스(`function anonymous(a,b` 줄바꿈 `) {` …)를 돌려줍니다.
  - String(f)와 f + ''는 결국 함수의 toString을 찾아 부르므로 덮어쓰면 결과가 바뀌지만, Function.prototype.toString을 직접 부르면 소스가 나옵니다. 함수가 아닌 값에 부르면 TypeError입니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, 함수를 만든 방법별 비교 표(10행), 흔한 오해 4개를 둡니다.
- "함수의 name" 페이지가 "toString이 쓰는 처음 이름([[InitialName]])은 다루지 않는다"고 적어 둔 문장이 새 페이지를 가리키게 바뀝니다.
- 52번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

- (외부 검토 반영, 사용자 결정) 모든 개념 페이지의 인라인 코드가 연속 공백을 그대로 보여 줍니다. 지금은 `"\n  "`의 공백 두 칸이 한 칸으로 보입니다("DOM 트리와 노드" 페이지도 해당). 코드 칸의 줄바꿈 금지 설정은 그대로입니다.

**바뀌지 않는 것**
- 다른 페이지 본문과 예제("함수의 name"의 단순화 문장 하나 제외).
- 사이트 공통 화면(인라인 코드의 공백 표시 제외).

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/function-tostring`, 학습 순서는 로드맵대로 "함수의 name" 바로 뒤입니다.
- 시뮬레이터 없이 표와 퀴즈로 만듭니다. 출력이 문자열 하나라 단계로 보일 것이 없습니다.
- 여러 줄이거나 공백이 중요한 출력은 따옴표로 감싼 문자열(줄바꿈은 `\n`)로 찍습니다. 한 줄짜리 native code 문자열과 이름은 그대로 찍습니다.
- `[native code]` 문자열의 정확한 모양은 엔진이 정합니다. 페이지의 값은 V8의 값(Node 24와 Chromium에서 같은 값 확인)이라고 밝히고, 명세가 정한 것은 문법과 내장 함수의 이름 부분뿐이라고 씁니다.
- constructor를 쓰지 않은 클래스는 명세상 내장 함수로 만들어지지만 소스 텍스트가 있어 클래스 소스를 돌려줍니다. "내장 함수는 native code"라고 일반화하지 않고 "소스 텍스트가 있으면 먼저 그것"으로 씁니다(앞 순서 "클래스 상속과 super" 페이지와 같은 설명).
- f + ''는 toString보다 valueOf를 먼저 시도하지만 함수의 valueOf가 함수 자신을 돌려줘 toString으로 넘어갑니다. 이 순서는 "객체를 원시 값으로"로 넘기고 단순화에 밝힙니다.
- 제너레이터와 async 함수의 toString은 뒤 순서 개념이라 예제에 쓰지 않고, 같은 규칙이라는 것만 밝힙니다.
- String(f)가 toString을 찾는 자세한 단계는 뒤 순서 개념인 "객체를 원시 값으로"로 넘깁니다.
- 오류 이름을 보이려고 try...catch를 씁니다(앞 순서 페이지들과 같은 방식, "try/catch/finally"로 넘김).
- 로드맵에서 "한 페이지로 작다"고 보류했던 주제라서, 예제 6개가 서로 다른 규칙을 하나씩 보이도록 나눴습니다(소스 범위, 이름과의 차이, 클래스, 소스가 없는 함수, Function 생성자, 문자열 변환).

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- 엔진이 소스를 "저장한다"처럼 구현을 단정하지 않아야 합니다. 명세는 함수를 만들 때 소스 텍스트를 함수의 내부 칸에 정해 둔다고만 하고, 엔진이 그것을 어떻게 갖고 있는지는 정하지 않습니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 6개와 페이지 정보, 표에 들어갈 값을 만듭니다.
2. 본문 — 설명, 퀴즈, 표, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표 값, 금지 표현, 링크를 실행으로 검사합니다.
4. 순위·등록 — 학습 순서 번호와 사이트 전체 테스트의 고정값을 갱신합니다.
5. 연결 — "함수의 name" 페이지의 미룸 문장을 새 페이지로 연결합니다.
6. 전체 검증과 브라우저 확인.

**규모**: 파일 약 21개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세가 정한 것과 V8 값의 구분, 장 순서 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 13의 1번(`.claude/plans/concept-roadmap-extras-13.md` 개념 목록 1행, "계획 때 확인할 것" 1번)을 새 개념 페이지로 쓴다.
  - 명세의 Function.prototype.toString(먼저 [[SourceText]]가 있으면 그것, 없는 내장 함수는 NativeFunction 문법 + [[InitialName]] 부분, 그 밖의 호출 가능한 객체는 NativeFunction 문법, 아니면 TypeError — 분기 조건은 "함수 종류"가 아니라 "[[SourceText]]가 있는가"가 먼저)과 [[SourceText]]를 정하는 단계로 설명한다.
  - bound 함수 문자열은 V8 실측과 명세가 요구하는 범위를 구별한다.
  - 로드맵이 "한 페이지로 작다"고 보류했던 주제라 예제가 한 페이지를 채우는지 판정: 예제 6개가 각각 다른 규칙을 보이고 오답 모델 14개가 모두 배제된다(부록) → 충분하다고 판정.
  - `function-name`의 미룸 문장([[InitialName]])을 새 페이지로 연결한다(AGENTS.md 링크 규칙, 5단계).
- 유지할 동작: 공통 코드, 다른 개념 본문·예제.
- 제외: 제너레이터·async 함수·async 화살표 함수의 toString(같은 규칙, 뒤 순서), 클래스 필드 초기화식, eval, Proxy로 감싼 함수(그 밖의 호출 가능한 객체 분기의 예로 한 문장만), 심벌 키 내장 메서드의 이름 부분, HostHasSourceTextAvailable로 소스를 숨기는 호스트(문장만).

## 2. 사실과 추정
### 사실
- 명세(초안 tc39.es/ecma262 multipage `fundamental-objects.html`·`ecmascript-language-functions-and-classes.html`, ES2026 단일 페이지, 사본 `/private/tmp/claude-502/s/772224708651/scratchpad/spec/`, 2026-12-15 확인)
  - Function.prototype.toString(`sec-function.prototype.tostring`, 두 판 단계 같음)
    1. (먼저) func가 객체이고 [[SourceText]]가 있고 코드 포인트 열이며 HostHasSourceTextAvailable(func)가 true면 CodePointsToString(func.[[SourceText]])를 돌려준다.
    2. func가 built-in function object면 구현 정의 문자열. "The representation must have the syntax of a NativeFunction."(두 판 글자 같음, 인용 후보) [[InitialName]]이 문자열이면 NativeFunctionAccessor_opt PropertyName 부분이 [[InitialName]]이어야 한다.
    3. 객체이고 IsCallable이면 구현 정의 문자열, NativeFunction 문법(이름 요구 없음). bound 함수·Proxy가 여기에 해당한다(bound function exotic object는 built-in function object가 아님).
    4. "Throw a TypeError exception."
  - NativeFunction 문법: `function NativeFunctionAccessor_opt PropertyName_opt ( FormalParameters ) { [ native code ] }`, NativeFunctionAccessor는 `get`/`set`. PropertyName에 공백 든 `bound add`는 맞지 않는다.
  - constructor 없는 클래스의 기본 생성자: ClassDefinitionEvaluation이 CreateBuiltinFunction(…, « [[ConstructorKind]], [[SourceText]], [[PrivateMethods]], [[Fields]] », …)로 만들고(두 판, 초안 변수 ctorFunc/ES2026 F) 그 뒤 [[SourceText]]를 클래스 전체로 정한다 → built-in function object지만 1단계에서 소스를 돌려준다(실측 `class K {}` → `class K {}`, Node·Chromium). 앞 순서 `app/concepts/class-inheritance/content.mdx:26`(order 240)이 이미 "기본 생성자는 내장 함수지만 String(Cat)은 클래스 소스"라고 쓴다.
  - 정적 메서드: `ClassElement : static MethodDefinition`은 두 판 모두 "Return ? MethodDefinitionEvaluation of MethodDefinition …"(Critic 확인) → `static`은 소스 텍스트에 없다. getter는 `MethodDefinition : get ClassElementName …`이라 `get`이 들어간다(클래스 `static get x()`의 toString도 `"get x() { return 1; }"`).
  - HostHasSourceTextAvailable(`sec-hosthassourcetextavailable`): 호스트가 소스 텍스트 제공을 막을 수 있게 하는 연산, 기본 구현은 true.
  - [[SourceText]] 지정: "Let sourceText be the source text matched by FunctionDeclaration."(두 판 글자 같음, 인용 후보). FunctionExpression, ArrowFunction, MethodDefinition(getter·setter 포함, `get`이 소스에 들어감), ClassDeclaration·ClassExpression도 같은 형태. 클래스는 ClassDefinitionEvaluation이 생성자 함수의 [[SourceText]]를 클래스 전체로 정한다(초안 "Set ctorFunc.[[SourceText]] to sourceText.", ES2026 "Set F.[[SourceText]] to sourceText" → 변수 이름이 달라 인용하지 않음). static 메서드는 `static MethodDefinition`의 MethodDefinition만 MethodDefinitionEvaluation에 넘기므로 `static`이 빠진다(구현 때 해당 단계 문장을 두 판에서 다시 확인).
  - CreateDynamicFunction(`sec-createdynamicfunction`): 판마다 단계 표현이 다르다(초안에 HostGetCodeForEval 단계가 더 있고 HostEnsureCanCompileStrings의 위치·인수가 다름). sourceString 조립 방식은 같다. 매개변수 문자열을 ","로 잇고, "Let bodyParseString be the string-concatenation of 0x000A (LINE FEED), bodyString, and 0x000A (LINE FEED)."(두 판 글자 같음), sourceString = prefix + " anonymous(" + 이은 매개변수 + LF + ") {" + bodyParseString + "}"(초안 변수 joinedParamsString, ES2026 P → 인용하지 않음), SetFunctionName(…, "anonymous")(변수 이름 다름).
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, `'use strict';` 접두에도 모두 같음, 스크래치패드 `ts/ex/*.js`, `ts/models.mjs`, `ts/p1.js`)
  - 부록 예제 6개 출력, 오답 모델 14개 출력과 ○×(부록).
  - 내장 함수의 name을 바꿔도 toString은 [[InitialName]]: `Object.defineProperty(Math.max, 'name', { value: 'biggest' })` 뒤 name은 biggest, toString은 `function max() { [native code] }`(Node 24, Playwright Chromium 모두). bind 함수 문자열 `function () { [native code] }`도 Chromium에서 같음.
  - `add.valueOf = function () { return 'v'; }` 뒤 `add + ''`는 `v`, `String(add)`는 소스(Critic 탐침) → f + ''는 valueOf가 먼저.
  - 탐침(`ts/p1.js`): `Object.getOwnPropertyDescriptor(Map.prototype,'size').get.toString()` → `function get size() { [native code] }`, `[][Symbol.iterator].toString()` → `function values() { [native code] }`, `new Proxy(add, {}).toString()` → `function () { [native code] }`, `Function.prototype.toString()` → `function () { [native code] }`, `${add}`도 toString과 같음. (Map·심벌은 뒤 순서라 예제에 쓰지 않음)
  - 비교 표 값(부록 "비교 표").
- 기존 서술(겹침)
  - 미룸 문장: `app/concepts/function-name/meta.ts:94` simplifications 끝 "…private 메서드, Function.prototype.toString이 쓰는 [[InitialName]]은 다루지 않습니다." → 5단계에서 연결. function-name concept.test는 simplifications를 고정하지 않는다(grep `InitialName` 결과 meta.ts만).
  - `class-inheritance/content.mdx:26`(240): 기본 생성자가 내장 함수인데 `String(Cat)`이 클래스 소스를 돌려준다는 서술 → 새 페이지 축 4에서 링크.
  - `event-handler-scope`(385, `content.mdx:166`·`:309`)가 핸들러 함수 소스 첫 줄을 탐침으로 쓴다(미룸 아님, 바꾸지 않음).
  - `function-name`(257)은 name만(비교 표 `content.mdx:258-266`이 `new Function`의 name 'anonymous'를 보임), `function-definitions`(95)는 `new Function`의 스코프만 다룬다.
  - `to-primitive`(305) `content.mdx:18-26`이 valueOf·toString 순서(OrdinaryToPrimitive)를 다룬다 → 단순화 5의 링크 대상으로 맞다.
- 순서와 장: 앞 순서로 쓸 수 있는 것 — 함수 정의 방법(95), 프로퍼티 어트리뷰트·getter·defineProperty(150), this와 call·bind(190), 클래스(230), 클래스 상속(240), 화살표 함수와 메서드 축약(250), 함수의 name(257), 암묵적 타입 변환(30). JSON.stringify(json 420)와 Math(math 278)는 뒤 순서지만 출력 도구로 쓰는 선례가 많다(property-keys 등) → 단순화에 "출력에 공백·줄바꿈을 보이려고 JSON.stringify를 쓴다" 한 문장. 뒤 순서 — 객체를 원시 값으로(305), 심벌(300), Set과 Map(330), 제너레이터(450), async/await(460), try/catch/finally(470). try...catch와 e.name은 앞 순서 페이지 선례가 있다(`app/concepts/property-attributes/meta.ts:93`, `class-basics/meta.ts:112`, `function-name/meta.ts:98`).
- 순위와 고정값: function-name(51), array-index-length(52)이므로 새 순위 52 / 119.
  - navigation.spec: 분모는 1번 블록을 포함한 모든 pager 행에서 118 → 119("/ 118" 92곳). function-name 블록(`tests/e2e/navigation.spec.ts:510-522`)의 다음 href `'/concepts/array-index-length'` → 새 경로, array-index-length 블록(`:524-`)의 이전 href `'/concepts/function-name'` → 새 경로. 그 사이에 새 블록(52 / 119, 이전 `/concepts/function-name`, 다음 `/concepts/array-index-length`). 52 이상 순위 +1, 118 → 119(`:128`, `:136` '118번째', `:200`, pager 행 전부).
  - '객체' 순위 배열(`navigation.spec.ts:150-176`, 검색은 title·summary·tags만 봄 `app/lib/concepts.ts:96-98` — goals에 '객체'가 들어가도 무관): 52 이상 값 +1('52'→'53', '57'→'58', '74'→'75', '75'→'76', '76'→'77', '78'→'79', '81'→'82', '83'→'84', '98'→'99', '99'→'100', '109'→'110', '114'→'115'). 개수 25 그대로(새 페이지 title·summary·tags에 '객체'를 넣지 않는다).
  - 118 고정 위치: `tests/e2e/responsive.spec.ts:2528`, `app/lib/concepts.test.ts:104,111,112`, `app/components/concept/ConceptPager.test.tsx:18,28`.
  - helpers.ts에 `FUNCTION_TOSTRING_PATH` 추가(FUNCTION_NAME_PATH `tests/e2e/helpers.ts:20` 근처). a11y.spec·responsive.spec에 새 페이지 케이스, build-output.test에 describe, docs/content-guide.md e2e 등록 목록에 slug 추가(c95c15a와 같은 패턴).
- 선례: c95c15a(generator-finally), 30033b3(regexp-lookaround). firstProseLine 검사(test:build)는 첫 문단에 `*`를 허용하지 않는다(yield-star 교훈) — 첫 문단에 주석 `/* */` 코드를 넣지 않는다.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/function-tostring/`(examples 6개, meta.ts, route.tsx, tables.ts)
- 현재: 없음
- 변경
  - examples: 부록 원문 그대로(원본 `/private/tmp/claude-502/s/772224708651/scratchpad/ts/ex/`의 source-text.js·name-vs-source.js·class-source.js·native-code.js·new-function.js·string-conversion.js, `cp`).
  - meta: slug `function-tostring`, category `fundamentals`(function-name과 같음), order 258, reviewedAt null
    - title: "함수의 toString: f.toString()은 왜 주석까지 그대로 돌려줄까"
    - summary(155자, '객체' 없음): "함수의 toString은 함수를 만들 때 정해진 소스 텍스트를 주석과 공백까지 그대로 돌려줍니다. name과는 따로 정해지고, 클래스는 클래스 전체를, 내장 함수와 bind 함수는 [native code] 형식을 돌려주며, Function 생성자는 소스 텍스트를 새로 만듭니다."
    - tags('객체' 없음): 'toString', 'Function.prototype.toString', '소스 텍스트', '[[SourceText]]', 'NativeFunction', 'native code', 'bind', 'Function 생성자', '클래스'
    - goals(백틱 없음) 5개
      1. toString이 함수를 만들 때 문법 규칙이 가리킨 범위의 소스 텍스트를 돌려주므로 안쪽 주석·공백은 남고 바깥 주석은 빠진다는 것을 설명할 수 있다.
      2. name은 함수를 만들 때 따로 정해지므로 변수에 담은 익명 함수 식과 계산된 키 메서드의 toString에는 name이 보이지 않는다는 것을 예측할 수 있다.
      3. 클래스의 toString은 constructor 메서드가 아니라 클래스 전체이고 static 메서드의 toString에는 static이 없다는 것을 예측할 수 있다.
      4. 소스 텍스트가 없는 내장 함수와 bind 함수는 NativeFunction 문법의 문자열을 돌려주며, 명세가 정한 것은 그 문법과 내장 함수의 이름 부분(처음 이름이라 name을 바꿔도 그대로)뿐이라는 것을 설명할 수 있다.
      5. Function 생성자가 인수 문자열로 소스 텍스트를 새로 만든다는 것과, String(f)와 f + ''는 결국 f의 toString 프로퍼티를 부르지만 Function.prototype.toString을 직접 부르면 덮어쓴 toString과 상관없다는 것을 설명할 수 있다.
    - prerequisites: { label: '함수를 정의하는 방법', slug: 'function-definitions' }, { label: '함수의 name', slug: 'function-name' }
    - related: function-definitions, function-name, class-basics, class-inheritance, this-binding, property-attributes, to-primitive, json, math, error-handling
    - simplifications 8개(아래 1~8)
    - examples(expectedOutput은 부록 출력 그대로)
    - simplifications(평문, 백틱 없음)
      1. 실행: Node 24 vm 스크립트, 'use strict'를 붙여도 출력이 같다. console은 호스트 API다.
      2. native code 문자열의 정확한 모양(공백, bind 함수에 이름을 넣을지)은 구현이 정한다. 페이지의 값은 V8의 값(Node 24와 Chromium에서 같음)이고, 명세가 정한 것은 NativeFunction 문법과 내장 함수의 이름 부분이다.
      3. 명세는 호스트가 함수의 소스 텍스트를 내주지 않게 할 수 있는 자리(HostHasSourceTextAvailable)를 두며 기본은 내준다. 예제를 실행한 Node는 내줬다.
      4. 제너레이터 함수·async 함수도 같은 규칙으로 소스 텍스트를 돌려주지만 뒤 순서 개념이라 예제로 보이지 않는다. 클래스 필드 초기화식, eval, Proxy로 감싼 함수는 다루지 않는다.
      5. String(f)와 f + ''가 toString을 찾아 부르는 단계는 객체를 원시 값으로 개념에서 다룬다. f + ''는 toString보다 valueOf를 먼저 시도하지만 함수가 물려받은 valueOf가 함수 자신(원시 값이 아님)을 돌려주어 toString으로 넘어간다.
      8. 출력에 공백과 줄바꿈을 보이려고 JSON.stringify(JSON 개념)를 쓰고, 예제의 Math.max·Math.abs는 내장 함수의 예로만 쓴다(Math 개념).
      6. 예제의 try…catch는 오류 이름을 보이려는 용도이며 try/catch/finally 개념에서 다룬다.
      7. 명세: 링크는 현재 초안이다. 클래스의 소스 텍스트를 정하는 단계와 Function 생성자가 소스 문자열을 만드는 단계는 판마다 변수 이름과 단계 표현이 달라 풀어 쓰고, 인용은 두 판에 글자가 같은 문장만 쓴다. 명세는 소스 텍스트를 함수의 내부 칸([[SourceText]])으로 설명할 뿐 엔진이 그것을 어떤 형태로 두는지는 정하지 않는다.
    - references: Function.prototype.toString(`sec-function.prototype.tostring`), HostHasSourceTextAvailable(`sec-hosthassourcetextavailable`), CreateDynamicFunction(`sec-createdynamicfunction`), ClassDefinitionEvaluation(`sec-runtime-semantics-classdefinitionevaluation`), InstantiateOrdinaryFunctionDeclaration(`sec-runtime-semantics-instantiateordinaryfunctionobject`, 초안 절 이름. ES2026 이름은 InstantiateOrdinaryFunctionObject), MDN en-US Function.prototype.toString(구현 때 curl로 200 확인, 앵커도 확인)
  - tables.ts
    - resultRows 6행: 첫 칸 `예제 N: <제목>`(본문 `### 예제 N: …` 제목과 같음), 결과 칸은 expectedOutput을 ` / `로 이은 값. 본문은 `{resultRows.map((row) => (`로 그리고 concept.test가 검사한다.
    - compareRows 10행(만든 방법 / 코드 / name / toString 결과). toString 결과 칸은 JSON.stringify 값(부록 "비교 표"). 칸은 평문.
- 이유: 기존 개념 폴더 패턴(c95c15a). JSON.stringify로 찍어 공백·줄바꿈을 보이고 한 출력이 한 줄이 되게 한다(여러 줄 문자열을 그대로 찍으면 결과 표의 ` / ` 연결과 줄 번호가 흐려짐). 오류는 try…catch와 e.name(선례). 예제는 앞 순서 문법만 쓴다(Map·심벌·제너레이터·템플릿 리터럴 없음).
- 주의사항: examples는 포맷하지 않는다(소스 텍스트가 곧 출력이라 공백 하나도 바뀌면 안 됨 — `app/concepts/*/examples/**`는 Prettier·ESLint 제외 확인). simplifications가 개념 이름으로 가리키는 페이지(객체를 원시 값으로, try/catch/finally, JSON, Math)는 related에 넣는다. 예제 파일은 LF 줄바꿈.
- 완료 조건: `npx vitest run tests/examples.test.ts`에서 function-tostring 예제 6개 통과, 예제가 원본과 `cmp` 일치, summary 160자 이하·'객체' 없음.

### 2. 본문
- 대상: `app/concepts/function-tostring/content.mdx`
- 변경: 필수 h2(동작 원리/예제/결과와 이유). 첫 문단은 질문으로 시작하고 전제 링크([함수를 정의하는 방법](/concepts/function-definitions), [함수의 name](/concepts/function-name))와 실행 환경(Node vm, console은 호스트 API)을 밝힌다. 첫 문단에 `*`·`/* */`를 쓰지 않는다. 동작 원리 h3 6개(제목에 `{`·`}` 없음)
  1. **toString은 함수를 만들 때 정한 소스 텍스트를 돌려준다**: Function.prototype.toString의 첫 분기(소스 텍스트가 있으면 그대로). 함수를 만드는 단계가 "Let sourceText be the source text matched by FunctionDeclaration."처럼 문법 규칙이 가리킨 범위를 정한다(인용). 그래서 안쪽 주석·줄바꿈은 남고 `var square = /* 앞 */ function … /* 뒤 */`의 바깥 주석은 빠진다(예제 1). 다시 만들어 내는 것이 아니다.
  2. **이름과 소스 텍스트는 따로 정해진다**: name은 함수를 만들 때 SetFunctionName이 정하고([함수의 name](/concepts/function-name) 링크, 다시 설명하지 않음) 소스 텍스트는 쓴 글자다. 변수에 담은 익명 함수 식은 name이 greet이어도 소스에는 이름이 없고, 계산된 키 메서드는 name이 계산한 값(ck)이지만 소스에는 계산 전 식이 있다. getter는 소스에 `get`이 들어 있다(예제 2).
  3. **클래스와 메서드의 소스 텍스트**: 클래스는 생성자 함수 자신의 소스 텍스트가 클래스 선언·식 전체다. constructor 메서드만이 아니다. 메서드의 소스 텍스트는 메서드 정의(MethodDefinition) 범위라 static 메서드는 `static`이 빠지고, getter는 `get`이 메서드 정의에 들어 있어 남는다(예제 3, 예제 2의 getter와 대비). [클래스는 함수다](/concepts/class-basics) 링크.
  4. **소스 텍스트가 없는 함수: native code**: toString은 먼저 소스 텍스트가 있는지 본다. constructor를 쓰지 않은 클래스의 기본 생성자는 명세상 내장 함수로 만들어지지만 소스 텍스트가 클래스 전체로 정해져 있어 클래스 소스가 나온다([클래스 상속과 super](/concepts/class-inheritance)에서 본 것). 소스 텍스트가 없는 내장 함수는 구현이 정한 문자열을 돌려주되 "The representation must have the syntax of a NativeFunction."(인용). 이름 부분은 함수의 처음 이름([[InitialName]])이어야 한다. 그래서 `Object.defineProperty`로 Math.max의 name을 biggest로 바꿔도 toString은 max다(예제 4, [프로퍼티 어트리뷰트와 접근자](/concepts/property-attributes) 링크). bind 함수처럼 그 밖의 호출 가능한 객체는 문법만 맞으면 되고, V8은 이름 없이 `function () { [native code] }`를 돌려준다(예제 4, name은 `bound add`). [this](/concepts/this-binding) 링크(bind). 문자열 모양은 V8 값이라고 밝힌다(단순화 2).
  5. **Function 생성자는 소스 텍스트를 새로 만든다**: 넘긴 매개변수 문자열을 쉼표로 잇고, 본문 앞뒤에 줄바꿈을 붙인 문자열(인용: bodyParseString 문장)과 함께 `function anonymous(` … `) {` … `}` 모양으로 조립한다. 그래서 `a`와 `b`가 공백 없이 `a,b`로 이어지고 줄바꿈이 세 번 들어간다(예제 5). 머리의 anonymous는 조립할 때 넣은 글자이고, name이 anonymous인 것은 [함수의 name](/concepts/function-name) 비교 표에서 본 것이다(새 사실처럼 쓰지 않음). [함수를 정의하는 방법](/concepts/function-definitions) 링크.
  6. **toString을 부르는 자리**: String(f)와 f + ''는 함수를 문자열로 바꿀 때 결국 f의 toString 프로퍼티를 찾아 부른다(f + ''는 valueOf를 먼저 시도하지만 함수 자신이 돌아와 toString으로 넘어간다 — 자세한 단계는 [객체를 원시 값으로](/concepts/to-primitive)에서 다룹니다). f에 자기 toString을 붙이면 그 결과가 나온다. Function.prototype.toString.call(f)는 그 프로퍼티를 찾지 않고 바로 이 메서드를 부르므로 소스가 나온다. 호출 가능하지 않은 값이면 마지막 단계 "Throw a TypeError exception."에 이른다(예제 6).
- 비교 표는 축 4 끝(h3 아님): 만든 방법 / 코드 / name / toString 결과. 표 아래 한 문장: native code 두 행은 V8 값이다. 클래스 행(constructor 없음)이 기본 생성자가 소스를 돌려주는 예다.
- "이 페이지가 다루지 않는 것" h3: 단순화 3·4 내용, 명세 판 차이 문장.
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행"), 여러 줄이거나 공백이 중요한 출력은 JSON.stringify로 감싼 문자열이라 줄바꿈이 `\n`으로 보인다는 것.
- 퀴즈 6개(PredictQuiz, 정답 위치 부록). 선택지 문자열은 [실제 출력, 모델 출력]의 줄을 ' / '로 이은 값과 같아야 한다(출력 안에 ', '가 있어 구분이 흐려지므로 ' / ', question에 "출력 줄을 ' / '로 이어 적은 값" 안내 — string-escapes 선례). JSX 속성에는 JS 이스케이프가 없으므로 `"`·`\`가 든 선택지는 `choices={[ … ]}` JS 배열 식으로 쓴다(속성 문자열 금지).
- 결과와 이유: 결과 표(resultRows) + 예제별 설명(모델 이름·출력·○×) + 흔한 오해 4개
  1. "toString은 함수를 문자열로 다시 만들어 준다(주석·공백 정리)" → 쓴 글자 그대로(예제 1, 모델 1A)
  2. "toString 결과의 함수 이름은 name이다" → 소스에 쓴 이름만 나온다(예제 2, 모델 2A). 내장 함수는 지금의 name이 아니라 처음 이름이다(예제 4, 모델 4C). Function 생성자의 anonymous는 소스 텍스트를 조립할 때 넣은 글자다(예제 5).
  3. "모든 함수의 toString은 소스 코드를 보여 준다" → 소스 텍스트가 없는 내장 함수와 bind 함수는 native code(예제 4, 모델 4A). 반대로 "내장 함수는 모두 native code"도 아니다(기본 생성자, 비교 표 클래스 행).
  4. "String(f)는 toString을 덮어써도 소스를 돌려준다" → 덮어쓴 toString이 불린다. 소스가 필요하면 Function.prototype.toString을 직접 부른다(예제 6, 모델 6A)
- 이유: c95c15a의 본문 구조(축별 h3, 비교 표, 다루지 않는 것, 예제, 결과와 이유, 흔한 오해)를 따른다.
- 주의사항
  - "저장/기억/보관" 같은 엔진 구현 서술 금지(단순화 7). "만들 때 정한 소스 텍스트", "함수의 내부 칸 [[SourceText]]"로 쓴다.
  - native code 문자열을 명세가 정한 것처럼 쓰지 않는다. 명세가 정한 것: NativeFunction 문법, 내장 함수의 이름 부분. 나머지(공백, bind 함수의 이름 유무)는 V8 값.
  - "bind 함수는 이름이 없다"로 일반화하지 않는다(name은 bound add, toString 문자열에 이름이 없는 것은 V8의 선택이고 명세가 이름을 요구하지 않을 뿐).
  - 예제 6의 `add + ''`가 valueOf를 먼저 시도한다는 것은 축 6의 괄호 한 마디와 단순화 5로만 밝히고, 자세한 순서(OrdinaryToPrimitive)는 to-primitive 링크로 넘긴다.
  - "내장 함수는 native code"로 일반화하지 않는다(기본 생성자 반례). "소스 텍스트가 없는 내장 함수"로 쓴다.
  - 확인용 코드 문장은 바로 앞 예제 코드로 읽히므로 다른 코드면 원문을 문장에 적는다.
  - 표 칸에 `<` 쓰지 않음, `<th>` 한 줄, 코드 칸 nowrap, Prettier 통과. MDX 본문의 `{`·`}`·`\`(예: `\n`, `{ [native code] }`)는 코드 스팬 안에서만(제목에 맨 `{}` 금지 — error-objects 교훈).
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, 동작 원리의 h3 목록이 위 6개 + "이 페이지가 다루지 않는 것"(7개)과 일치.

### 3. 개념 테스트
- 대상: `app/concepts/function-tostring/concept.test.ts`
- 변경(generator-finally·regexp-lookaround concept.test 패턴)
  - 예제 출력: runExample로 실행해 expectedOutput과 같고 `'use strict';` 접두에도 같음.
  - 결과 표: `{resultRows.map((row) => (`, region aria-label "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 행 6개, `row.output === expectedOutput.join(' / ')`, `### ${row.example}` 제목이 본문에 있음.
  - 오답 모델: 부록 "오답 모델"의 치환(`rep(code, from, to)`, 치환 대상이 정확히 한 번 나와야 함)을 예제 원문에 적용해 실행한 출력이 부록의 모델 출력과 같고(strict 접두에도 같음) ○× 문자열이 부록과 같다. 본문 "결과와 이유"의 예제별 설명이 모델마다 이름·출력·○×를 적고 테스트가 그 문장을 찾는다.
  - 퀴즈: content.mdx에서 `choices={…}` 식을 정규식으로 뽑아 vm으로 평가한 배열(generator-finally `concept.test.ts:328-329`, string-escapes `:380` 방식 — 따옴표 종류·이스케이프 표기에 의존하지 않음)이 [실제 출력, 모델 출력들]의 줄을 ' / '로 이은 문자열 집합과 같고 answer가 실제 출력 위치.
  - 비교 표: `{compareRows.map((row) => (`, region aria-label "비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 머리글 4개, 행 10개. 각 행의 코드 칸을 실행해 name·toString(JSON.stringify) 칸과 대조(행별 실행 코드는 부록).
  - 명세 인용(기본 생성자 문장은 인용하지 않고 풀어 씀): 인용 문장 3개("Let sourceText be the source text matched by FunctionDeclaration.", "The representation must have the syntax of a NativeFunction.", "Let bodyParseString be the string-concatenation of 0x000A (LINE FEED), bodyString, and 0x000A (LINE FEED).")와 "Throw a TypeError exception."이 본문에 글자 그대로.
  - 문구: 본문에 "V8" 한정이 native code 설명과 비교 표 아래에 있음, "Function.prototype.toString을 직접" 문장 존재.
  - 금지 표현(이유 주석): 본문 전체와 meta 문자열에 '저장', '기억', '보관'(엔진 구현 서술), '항상'(조건부 결과)이 없음. 모델 설명도 이 낱말을 쓰지 않는다(예외 구간 없음). 모델 1A는 "정리해서 돌려준다"로 쓰고 '다시 만든'은 금지어로 두지 않는다.
  - "내장 함수는 native code" 일반화 금지: 본문에 "소스 텍스트가 없는 내장 함수" 표현이 있고, `내장 함수는 [native code]`·`내장 함수는 native code` 같은 단정 문장이 없음.
  - 링크: 본문 내부 링크가 function-definitions·function-name·class-basics·class-inheritance·this-binding·property-attributes·to-primitive만 가리키고, simplifications의 개념 이름(객체를 원시 값으로, try/catch/finally, JSON, Math)이 related와 대응.
- 완료 조건: `npx vitest run app/concepts/function-tostring` 통과, 오답 모델 14개가 모두 실제와 다른 줄을 가짐.

### 4. 순위·등록
- 대상: `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 변경: 2절 "순위와 고정값"대로. 새 pager 블록(52 / 119, 이전 `/concepts/function-name`, 다음 `/concepts/array-index-length`), function-name 블록 다음 href → `FUNCTION_TOSTRING_PATH`, array-index-length 블록 이전 href → `FUNCTION_TOSTRING_PATH`, 52 이상 순위 +1, 118 → 119, '객체' 배열 52 이상 값 +1. a11y(axe)·responsive(가로 스크롤)·build-output(generator-finally describe `tests/build/build-output.test.ts:2764-2776`와 같은 형태, region 2개, details `toBe(6)`)·content-guide 목록(generator-finally 뒤에 function-tostring)은 c95c15a와 같은 형태.
- 주의사항: 순위 대조는 숫자뿐 아니라 pager href(이전·다음)까지 확인. 52 이상 블록이 많으므로(약 67개) 스크립트로 바꾼 뒤 diff를 사람이 확인한다.
- 완료 조건: `npx vitest run app/lib app/components` 통과, `npx playwright test tests/e2e/navigation.spec.ts`는 5단계(build 뒤).

### 5. 연결
- 대상: `app/concepts/function-name/meta.ts`
- 변경: simplifications `:94` 끝 "…다른 클래스를 상속한 클래스에서 name을 지운 경우(프로토타입 체인에서 부모 클래스의 name을 읽습니다), private 메서드, Function.prototype.toString이 쓰는 [[InitialName]]은 다루지 않습니다." → "…private 메서드는 다루지 않습니다. Function.prototype.toString이 쓰는 [[InitialName]]은 함수의 toString 개념에서 다룹니다."(앞부분은 그대로). related에 'function-tostring' 추가.
- 이유: AGENTS.md 링크 규칙(대상 페이지가 그 하위 주제를 실제로 다룸 — 새 페이지 축 4와 예제 4가 [[InitialName]]을 보인다). c95c15a의 generator meta 수정과 같은 형태.
- 주의사항: function-name 본문(content.mdx)은 바꾸지 않는다. concept.test는 이 문장을 고정하지 않는다.
- 완료 조건: `npx vitest run app/concepts/function-name tests/content-integrity.test.ts` 통과, `grep -n "InitialName" app/concepts/function-name/meta.ts`가 "함수의 toString 개념에서 다룹니다"를 보임.

### 6. 전체 검증과 브라우저 확인
- 명령: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "function-tostring|함수의 toString|홈 학습 순서 보기"`. 공통 코드는 바꾸지 않으므로 전체 e2e는 하지 않는다.
- 브라우저(dev 서버 재시작 후): `/concepts/function-tostring`에서 제목, 퀴즈 6개, 결과 표·비교 표, pager(이전 함수의 name, 다음 배열은 객체다), 콘솔 오류 0.
- 완료 조건: 위 명령 모두 통과, 브라우저 시나리오 확인.

## 4. 검증 방법
- 정적: lint, format:check, typecheck, npm test(예제 L1, result-tables, content-integrity, 개념 테스트), test:build.
- e2e: navigation.spec 전체 + 새 페이지 관련(a11y, responsive, 홈 학습 순서 보기).
- 브라우저: 3절 6단계 시나리오. 회귀: function-name·array-index-length pager.

## 마무리 때 할 일
- finalize 때 `.claude/plans/concept-roadmap-extras-13.md` 1번 상태를 '완료'로 바꾸고 진행 기록을 더한다. 로드맵 13 문서(미커밋)는 이 커밋에 함께 넣는다.

## 5. 추가 개선 후보
- 흔한 오해 후보 "toString 결과를 다시 실행하면 같은 함수가 된다"(메서드 소스는 그 자체로 식이 될 수 없음, native code) — Critic 선택 제안, 이번 범위에서 뺌.
- `event-handler-scope`(385)가 핸들러 함수의 소스 텍스트 첫 줄을 탐침으로 쓰는 문장(`content.mdx:309`)에 새 페이지 링크를 더할지(미룸 문장이 아니라 이번 범위에서 뺌).

## 부록

### 예제 (원본 `ts/ex/`)

source-text.js
```js
function add(a /* 첫째 */, b) {
  return a + b; // 합
}
var square = /* 앞 */ function (x) { return x * x; } /* 뒤 */;
console.log(JSON.stringify(add.toString()));
console.log(JSON.stringify(square.toString()));
```
출력: `"function add(a /* 첫째 */, b) {\n  return a + b; // 합\n}"` / `"function (x) { return x * x; }"`

name-vs-source.js
```js
var greet = function () { return 'hi'; };
var key = 'c';
var obj = {
  [key + 'k']() { return 1; },
  get size() { return 2; },
};
var sizeGetter = Object.getOwnPropertyDescriptor(obj, 'size').get;
console.log(greet.name);
console.log(JSON.stringify(greet.toString()));
console.log(obj.ck.name);
console.log(JSON.stringify(obj.ck.toString()));
console.log(sizeGetter.name);
console.log(JSON.stringify(sizeGetter.toString()));
```
출력: `greet` / `"function () { return 'hi'; }"` / `ck` / `"[key + 'k']() { return 1; }"` / `get size` / `"get size() { return 2; }"`

class-source.js
```js
class Point {
  constructor(x) { this.x = x; }
  static origin() { return new Point(0); }
  norm() { return Math.abs(this.x); }
}
console.log(JSON.stringify(Point.toString()));
console.log(JSON.stringify(Point.origin.toString()));
console.log(JSON.stringify(Point.prototype.norm.toString()));
```
출력: `"class Point {\n  constructor(x) { this.x = x; }\n  static origin() { return new Point(0); }\n  norm() { return Math.abs(this.x); }\n}"` / `"origin() { return new Point(0); }"` / `"norm() { return Math.abs(this.x); }"`

native-code.js
```js
function add(a, b) { return a + b; }
var addOne = add.bind(null, 1);
console.log(Math.max.toString());
Object.defineProperty(Math.max, 'name', { value: 'biggest' });
console.log(Math.max.name);
console.log(Math.max.toString());
console.log(addOne.name);
console.log(addOne.toString());
```
출력: `function max() { [native code] }` / `biggest` / `function max() { [native code] }` / `bound add` / `function () { [native code] }`

new-function.js
```js
var sum = new Function('a', 'b', 'return a + b');
console.log(JSON.stringify(sum.toString()));
console.log(sum.name);
console.log(sum(1, 2));
```
출력: `"function anonymous(a,b\n) {\nreturn a + b\n}"` / `anonymous` / `3`

string-conversion.js
```js
function add(a, b) { return a + b; }
console.log(String(add) === add.toString());
add.toString = function () { return '숨김'; };
console.log(String(add));
console.log(add + '');
console.log(JSON.stringify(Function.prototype.toString.call(add)));
try {
  Function.prototype.toString.call({});
} catch (e) {
  console.log(e.name);
}
```
출력: `true` / `숨김` / `숨김` / `"function add(a, b) { return a + b; }"` / `TypeError`

### 오답 모델 (`ts/models.mjs`, 치환은 예제 원문에서 정확히 한 번, 14개 모두 strict 접두에도 같은 출력)
- 1A 정리 모델("주석을 지우고 공백을 정리해 돌려준다"): 5·6행의 `X.toString()`을 `norm(X.toString())`으로(`norm`은 `/\/\*[\s\S]*?\*\/|\/\/.*$/gm`을 지우고 `\s+`를 공백 하나로, `/ ([,)])/g`를 `$1`로). 출력 `"function add(a, b) { return a + b; }"` / `"function (x) { return x * x; }"` → ×○
- 1B 줄 모델("함수가 있는 줄을 통째로 돌려준다"): 6행의 `square.toString()`을 4행 전체 문자열로. 출력 1번째 줄 같음 / `"var square = /* 앞 */ function (x) { return x * x; } /* 뒤 */;"` → ○×
- 2A 이름 모델("toString은 name으로 머리를 쓴다"): `greet.toString()` → `greet.toString().replace('function ', 'function ' + greet.name)`, `obj.ck.toString()` → 계산된 키 부분을 `obj.ck.name`으로. 출력 `greet` / `"function greet() { return 'hi'; }"` / `ck` / `"ck() { return 1; }"` / `get size` / `"get size() { return 2; }"` → ○×○×○○
- 2B 계산된 키 모델("계산된 키만 계산한 값으로 적힌다"): `obj.ck.toString()`만 2A처럼. → ○○○×○○
- 2C get 빠짐 모델("static처럼 get도 소스에서 빠진다"): `sizeGetter.toString()` → `sizeGetter.toString().replace('get ', '')`. 6번째 줄 `"size() { return 2; }"` → ○○○○○×
- 3A constructor 모델("클래스의 toString은 constructor 메서드의 소스"): `Point.toString()` → 그 둘째 줄을 trim. 출력 `"constructor(x) { this.x = x; }"` / 같음 / 같음 → ×○○
- 3B static 모델("static 메서드의 소스에는 static이 붙는다"): `Point.origin.toString()` → `'static ' + Point.origin.toString()` → ○×○
- 4A 원래 소스 모델("bind 함수는 원래 함수의 소스를 돌려준다"): `addOne.toString()` → `add.toString()`. 5번째 줄 `function add(a, b) { return a + b; }` → ○○○○×
- 4B 이름 넣기 모델("bind 함수의 문자열에는 name이 들어간다"): → `'function ' + addOne.name + '() { [native code] }'`. 5번째 줄 `function bound add() { [native code] }`(NativeFunction 문법에도 맞지 않음) → ○○○○×
- 4C 지금 이름 모델("내장 함수 문자열의 이름은 지금의 name이다"): 6행의 `Math.max.toString()`(7행 `console.log(addOne.name);` 앞의 것) → `'function ' + Math.max.name + '() { [native code] }'`. 3번째 줄 `function biggest() { [native code] }` → ○○×○○
- 5A 한 줄 모델("넘긴 문자열을 공백 하나로 이어 붙인다"): → `'function anonymous(' + ['a', 'b'].join(', ') + ') { ' + 'return a + b' + ' }'`. 1번째 줄 `"function anonymous(a, b) { return a + b }"` → ×○○
- 5B 본문 모델("넘긴 본문 문자열만 돌려준다"): → `'return a + b'`. 1번째 줄 `"return a + b"` → ×○○
- 6A 직접 꺼냄 모델("String()과 + ''는 toString 프로퍼티와 상관없이 소스를 꺼낸다"): 4·5행을 `Function.prototype.toString.call(add)`로. 2·3번째 줄 `function add(a, b) { return a + b; }` → ○××○○
- 6B 덮어쓰기 따름 모델("Function.prototype.toString.call도 덮어쓴 toString을 따른다"): 6행을 `add.toString()`으로. 4번째 줄 `"숨김"` → ○○○×○

### 퀴즈 (정답 위치, 선택지는 출력 줄을 ' / '로 이음)
1. 예제 1: [1A, 실제, 1B] → 1
2. 예제 2: [실제, 2A, 2B, 2C] → 0
3. 예제 3: [3A, 3B, 실제] → 2
4. 예제 4: [4A, 4C, 실제, 4B] → 2
5. 예제 5: [5B, 5A, 실제] → 2
6. 예제 6: [6A, 실제, 6B] → 1

### 비교 표 (행별 실행 코드: 각 행은 새 컨텍스트에서 코드 + `console.log(fn.name); console.log(JSON.stringify(fn.toString()));`)
| 만든 방법 | 코드(실행 시 fn에 담음) | name | toString 결과 |
| - | - | - | - |
| 함수 선언 | `function f(a) { return a; }` | f | `"function f(a) { return a; }"` |
| 변수에 담은 익명 함수 식 | `var g = function () {};` | g | `"function () {}"` |
| 화살표 함수 | `var h = (x) => x;` | h | `"(x) => x"` |
| 계산된 키 메서드 | `var o = { ['a' + 'b']() {} };` (fn = o.ab) | ab | `"['a' + 'b']() {}"` |
| getter | `var o = { get v() { return 1; } };` (fn = getter) | get v | `"get v() { return 1; }"` |
| 클래스 | `class K { static s() {} m() {} }` | K | `"class K { static s() {} m() {} }"` |
| static 메서드 | 같은 K (fn = K.s) | s | `"s() {}"` |
| bind 함수 | `f.bind(null)` | bound f | `"function () { [native code] }"`(V8) |
| 내장 함수 | `Math.max` | max | `"function max() { [native code] }"`(V8) |
| Function 생성자 | `new Function('a', 'return a')` | anonymous | `"function anonymous(a\n) {\nreturn a\n}"` |

## 변경 이력
- 2026-12-15 (계획 교차 검토): Architect·Critic 공통 HIGH — `function-name/meta.ts:94`의 [[InitialName]] 미룸 문장을 놓쳐 "연결할 곳 없음"이라 적었던 것을 고쳐 5단계(연결) 추가, 0번 반영. Critic MEDIUM — "내장 함수는 native code" 일반화를 "소스 텍스트가 먼저"로 고치고 기본 생성자(class-inheritance:26) 링크, f + ''의 valueOf 선시도를 단순화 5에 명시, getter를 가르는 모델 2C 추가. 메인 추가 — 예제 4에 name을 바꿔도 toString은 처음 이름이라는 줄과 모델 4C. Architect MEDIUM — 퀴즈 선택지 추출 방식(vm 평가)과 구분자 ' / ', JSX 속성 이스케이프, 백슬래시 코드 스팬, JSON.stringify·Math 단순화, 금지어 결정. LOW — 1A 출력 다듬음, 참고 라벨(초안 이름), CreateDynamicFunction 판 차이 표현, 0번 출력 형식 문장, 예제 5 name은 function-name 링크, Chromium 실측, build-output details 6.
- 2026-12-15 (외부 검토, 사용자 결정 "공통 CSS 수정"): 1) 인라인 code가 연속 공백을 접어 출력 값(`\n  return`)이 한 칸으로 보임 → `app/app.css` `.concept-article :not(pre) > code`에 `white-space-collapse: preserve`(nowrap 표 34곳을 깨지 않도록 shorthand 대신 longhand. 이 규칙은 레이어 밖이라 Tailwind `whitespace-nowrap`보다 우선함), 이 페이지 결과 표 출력 칸에 `whitespace-pre-wrap`. 공통 코드 변경이라 전체 e2e 실행. 2) NativeFunction 이름 부분에 get/set 접두를 빠뜨려 모델 4B 근거("공백이 들어서")가 부정확 → 문법 설명과 4B 근거 수정(V8 `Map.prototype` size getter `function get size() { [native code] }` 실측). 3) 모델 1A 설명에 실제 정리 함수가 하는 "쉼표·닫는 괄호 앞 공백 제거"가 빠짐 → 설명 보강(예제는 그대로). 4) Function 생성자 "문법 규칙이 없어서" → "프로그램 소스에 이 함수를 적은 자리가 없어서 … 조립한 문자열은 함수로 파싱". 선택 사항 "ES2019부터"는 판 이력을 본문에 쓰지 않는 기존 결정에 따라 넣지 않음. 0번 반영. 공백 보존의 부작용 점검(빌드 HTML의 pre 밖 code 중 연속 공백·줄바꿈·앞뒤 공백 스캔): strict-mode 결과 표 칸의 `<code>`가 Prettier로 3줄로 접힌 JSX 텍스트라 줄바꿈이 그대로 보이게 됨 → `{'...'}` 한 줄 문자열로 바꿈(result-tables 검사기는 이 형태를 읽음). 백틱 감싸기용 끝 공백이 코드 상자 안에 보이게 된 3곳(string-replace-split의 ``$` `` 2곳, optional-chaining의 태그드 템플릿 2곳) → 앞뒤에 공백을 하나씩 둬 CommonMark가 지우게 함, optional-chaining concept.test 고정 문장 갱신. 나머지(`get `·`bound `·`'use strict'; `·`A `·`안녕 ` 등)는 의도한 끝 공백이라 그대로 보이는 것이 맞음

## 구현 진행

- baseline (2026-12-15, `c95c15a`): lint 오류·경고 0 / format:check 통과 / typecheck 오류 0 / npm test 232파일·9799 통과 / test:build·e2e 미실행(직전 커밋 c95c15a에서 통과)
- 작업 전 미커밋: `.gitignore`(작업 전부터), `.claude/plans/concept-roadmap-extras-13.md`(로드맵 문서, 이 작업 커밋에 함께 넣기로 함)
- [x] 1. 예제·메타·표 데이터 — 예제 6개 원본과 cmp 일치, examples.test 통과, summary 155자·'객체' 없음(simplifications 5의 개념 이름만), related 10개, references 6개(MDN 200 확인). 메인이 예제 4 결과 표 제목을 "…native code 문자열을 돌려주고 내장 함수의 이름은 처음 이름이다"로 고침(예제 4가 [[InitialName]]도 보이므로)
- [x] 4. 순위·등록 — navigation(52 블록 추가, 51·53 href, ≥52 +1, 분모 119, '객체' 배열 ≥52 +1), helpers·a11y·responsive·concepts.test·ConceptPager.test·build-output(details 6)·content-guide. vitest app/lib app/components 통과(1단계 뒤), typecheck 통과
- [x] 5. 연결 — function-name meta simplifications [[InitialName]] 문장 → "함수의 toString 개념에서 다룹니다", related에 function-tostring 추가(메인 직접, 한두 줄)
- [x] 2. 본문 — content-integrity·result-tables 1878 통과, prettier 통과, typecheck 통과, 금지어 0, 내부 링크 7개 slug. 메인 검토로 3곳 수정: 첫 문단 "(함수 문법이 가리킨 글자 범위)"는 Function 생성자에 맞지 않아 "직접 쓴 함수라면"으로 한정, 축 1에 호스트 조건(HostHasSourceTextAvailable) 괄호, 축 4 "내장 함수 객체가 아닌 호출 가능한 객체" → "소스 텍스트가 없고 내장 함수 객체도 아닌"
- [x] 3. 개념 테스트 — concept.test.ts 55개 통과(예제·strict, 결과 표, 오답 모델 14개 소스 치환 실행·○×·본문 문장, 퀴즈 6개 vm 평가·정답 위치, 비교 표 10행 실행 대조, 명세 인용 4·인용 블록 4개, 문구·금지어, 기본 생성자·valueOf 탐침, 링크 7개·related, function-name 연결, 동작 원리 h3 7개와 비교 표 위치)
- 계획 수정(사실 오기): 오답 모델 수 "15개" → "14개"(부록의 모델 목록은 처음부터 14개, 계획 검토 때 셈을 잘못함). 승인 조건 영향 없음
- [x] 6. 전체 검증 — lint 0·format:check 통과·typecheck 통과, npm test 233파일·9873 통과, test:build 911 통과, e2e navigation 16 통과·새 페이지 관련 8 통과. dev 화면: 제목, h3 21개(동작 원리 7 + 예제 6 + 결과와 이유 8), 퀴즈 6(라디오 20 = 3+4+3+4+3+3), 비교 표 10행·결과 표 6행, pager 52/119(이전 함수의 name, 다음 배열은 객체다), 콘솔 오류 0
- 리뷰 1차(sub agent 2개: 정확성·요구사항 Opus, 엣지 케이스·테스트·렌더링 Sonnet): High 5 (메인 직접 수정, 문장 단위) · Low 9 (보고) → 재리뷰 통과
  - High 수정: `content.mdx` 모델 2A 배제 근거가 실제 출력을 거꾸로 말함("이름과 키 식이 보이므로" → "이름이 없고 키 식이 그대로 있으므로") / 모델 1A 2번째 줄이 같은 원인 오귀속("바깥 주석이 없어서" → "square 소스 텍스트 안에 지울 주석·겹친 공백이 없어서") / 예제 4 3번째 줄 원인("같은 toString을 다시 낸 값이라" → "이름 부분이 name이 아니라 [[InitialName]]이라") / `meta.ts` summary "내장 함수와 bind 함수는 native code" 일반화 → "소스 텍스트가 없는 내장 함수와 bind 함수는"(159자, 끝 문장 "소스를 새로 조립합니다") / 본문 "다루지 않는 것"의 심벌(뒤 순서) 언급이 simplifications에 없음 → simplifications 4에 추가. concept.test에 5개 문장 고정 추가(55개 유지, 단언 추가)
  - Low(남김): `concept.test.ts` 긴 본문 문장 toContain 고정(문장 다듬기에 깨짐, 사실은 검증 못 함) / 결과와 이유의 행 번호·패치 서술은 기계 검증 없음(수동 대조 일치) / `tables.ts` 비교 표의 클래스·static 행이 같은 코드 칸(대상은 표 아래 문장으로만 구별) / Chromium 같은 값 주장은 수동 실측 기록만 근거 / 예제 6 1번째 줄 `true`는 덮어쓰기 전 기준선이라 예측 가치 낮음 / 비교 표 4번째 머리글 줄바꿈 가능 / responsive e2e가 첫 region만 기다림(선례와 같음) / `content.mdx:41` NativeFunction 이름 부분이 accessor 접두(get/set)를 포함하고 [[InitialName]]이 String일 때만이라는 조건 생략 / `meta.ts` 참고 링크 라벨은 초안 이름인데 앵커는 ES2026 이름(초안에 `sec-runtime-semantics-instantiateordinaryfunctiondeclaration` 앵커도 있음, 링크는 동작) / 첫 문단에 전제 링크가 아니라 둘째 문단에 있음(내용 누락 없음) / `content.mdx:97` "문법 규칙이 없어서"는 해석 / 로드맵 13 문서 49행 "기록" 표현(finalize 때 다듬을지)
- 리뷰 반영 뒤 재검증: lint 0·format:check·typecheck 통과, npm test 233파일·9873 통과(concept.test 55), test:build 911 통과, e2e navigation 16·새 페이지 관련 8 통과
- 승인 시점 상태(계획 문서·검수 가이드 제외): `git status --short` → ` M .gitignore`(작업 전), ` M app/components/concept/ConceptPager.test.tsx`, ` M app/concepts/function-name/meta.ts`, ` M app/lib/concepts.test.ts`, ` M docs/content-guide.md`, ` M tests/build/build-output.test.ts`, ` M tests/e2e/a11y.spec.ts`, ` M tests/e2e/helpers.ts`, ` M tests/e2e/navigation.spec.ts`, ` M tests/e2e/responsive.spec.ts`, `?? .claude/plans/concept-roadmap-extras-13.md`(작업 전), `?? app/concepts/function-tostring/`(11개 파일) / `git diff --stat`(.gitignore 제외) 9 files +171 −113
- 외부 검토 반영(2026-12-15, 변경 이력 참고, 메인 직접 수정: CSS 1줄·클래스 1개·문장 4곳·다른 페이지 마크업 3곳·테스트 고정): 브라우저에서 계산된 스타일 확인(인라인 code `white-space-collapse: preserve`, 비교 표 code는 preserve+nowrap 유지, 결과 표 칸 pre-wrap, 두 칸 공백 폭이 한 칸보다 넓음), 빌드 HTML 공백 스캔 재실행으로 남은 항목이 의도한 끝 공백뿐임을 확인. 재리뷰(메인): 수정 diff와 공통 CSS 사용처(인라인 code 전체, nowrap 표 34곳) 확인, 새 문제 없음
- 외부 검토 반영 뒤 재검증: lint 0·format:check·typecheck 통과, npm test 233파일·9873 통과, test:build 911 통과, 전체 npm run e2e 1123 통과·3 건너뜀(공통 코드 변경이라 전체 실행)
- 승인 시점 상태(갱신, 계획 문서·검수 가이드 제외): 위 목록에 ` M app/app.css`, ` M app/concepts/optional-chaining/concept.test.ts`, ` M app/concepts/optional-chaining/content.mdx`, ` M app/concepts/strict-mode/content.mdx`, ` M app/concepts/string-replace-split/content.mdx` 추가 / `git diff --stat`(.gitignore 제외) 14 files +181 −121
- 외부 재검토(2026-12-15): 모델 1A 설명의 "닫는 괄호"가 `}`까지로 읽힐 수 있음 → 정리 함수(NORM)의 정규식 `/ ([,)])/`과 같게 "쉼표와 닫는 소괄호 `)` 앞 공백"으로 좁힘(본문·concept.test 고정 문장·주석). 재검증: lint 0·format·typecheck 통과, function-tostring·content-integrity·result-tables·examples 2782 통과(문장만 바뀌어 빌드·e2e 재실행 안 함)

## 구현 결과

### 계획 대비 실제 구현
- 계획 단계 1~6대로 구현했다. 계획의 오답 모델 수 "15개"는 셈 오류라 14개로 바로잡았다(승인 조건 영향 없음).
- 계획 밖으로 넓어진 것(외부 검토, 사용자 결정 "공통 CSS 수정"): `app/app.css`의 인라인 code에 `white-space-collapse: preserve`를 넣어 모든 개념 페이지가 출력 값의 연속 공백을 보이게 했다. 그 부작용으로 strict-mode 결과 표 칸 1곳(여러 줄 JSX 텍스트 → 한 줄 문자열), string-replace-split 2곳·optional-chaining 2곳(코드 스팬 끝 공백 → 앞뒤 공백)의 마크업을 고쳤다(보이는 글자는 같음). 공통 코드 변경이라 전체 e2e를 실행했다.
- `docs/content-guide.md`에 인라인 code 공백 보존과 그에 따른 작성 규칙(표 칸 `<code>`는 한 줄 문자열, 백틱 든 코드 스팬은 앞뒤 공백)을 더했다.

### 코드 리뷰
- 리뷰 1차 High 5건(모델 2A 근거 방향, 모델 1A 원인, 예제 4 원인, summary 일반화, 심벌 단순화 누락)을 문장 단위로 고치고 테스트로 고정했다. 외부 검토 4건(공백 표시, NativeFunction get/set 접두, 모델 1A 규칙, Function 생성자 문장)과 재검토 1건(1A의 "닫는 소괄호")도 반영했다.
- 남긴 Low: 긴 문장 toContain 고정의 취약성, 결과와 이유의 행 번호 서술 무검증, 비교 표 클래스·static 행 같은 코드 칸, Chromium 같은 값 주장은 수동 실측 근거, 예제 6 첫 줄 기준선, 비교 표 머리글 줄바꿈, responsive e2e 첫 region만 대기, 참고 링크 라벨/앵커 판 차이. 선택 사항 "ES2019부터"는 판 이력을 본문에 쓰지 않는 기존 결정으로 넣지 않았다.

### 후속 작업
- [ ] 로드맵 13의 2번 이터레이터 헬퍼(사용자 확인 후 계획).

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 공백 보존을 `white-space: pre-wrap`이 아니라 longhand `white-space-collapse: preserve`로 넣었다 — `.concept-article :not(pre) > code` 규칙은 레이어 밖이라 Tailwind 유틸리티(`@layer utilities`)보다 항상 우선한다. shorthand를 쓰면 표 34곳의 `[&_code]:whitespace-nowrap`이 지닌 줄바꿈 금지(text-wrap-mode)까지 덮어쓴다. longhand는 공백 접기만 바꿔 nowrap 표는 preserve+nowrap(= pre)가 된다.
- [Claude 판단] 공통 CSS 변경 뒤 빌드 HTML 전체를 스캔해(pre 밖 code 중 연속 공백·줄바꿈·앞뒤 공백) 부작용 3페이지의 마크업을 고쳤다 — 여러 줄로 접힌 JSX `<code>` 텍스트는 MDX가 줄바꿈을 남겨 엉뚱한 자리에서 줄이 바뀌었고, 백틱을 감싸려고 끝에만 둔 공백은 CommonMark가 지우지 않아 코드 상자 안에 보였다. `get `·`bound `·`'use strict'; `처럼 공백까지가 값인 것은 그대로 두었다.
- [Claude 판단] 리뷰 High 5건을 사용자와 논의 없이 문장 단위로 고치고 concept.test에 고정했다 — 모두 명세·실행 결과와 어긋난 서술이라 정확성 원칙상 남길 수 없었다.
- [무검토 승인] toString의 첫 분기를 "내장 함수인가"가 아니라 "소스 텍스트가 있는가"로 설명했다 — `constructor`를 쓰지 않은 클래스의 기본 생성자는 명세상 내장 함수(CreateBuiltinFunction)지만 [[SourceText]]가 클래스 전체로 정해져 클래스 소스를 돌려준다(비교 표 클래스 행).
- [무검토 승인] 오답 모델 14개를 예제 원문의 한 곳을 치환(`rep(…, 1)`)해 실제로 실행하고 ○×를 계산했다 — 손으로 쓴 오답 값이 아니라 그 모델대로 동작하는 코드의 출력이라, 모델이 어느 줄에서 깨지는지가 실행으로 보증된다.
- 인라인 코드 공백 문제를 이 페이지만이 아니라 공통 CSS에서 고쳤다(사용자 결정) — 퀴즈 선택지와 본문 코드는 공통 컴포넌트·공통 스타일이 그려 페이지 안에서는 고칠 수 없었고, DOM 트리와 노드 페이지의 `"\n  "`도 같은 문제였다.

#### 배경지식
- `Function.prototype.toString`: [[SourceText]]가 있고 HostHasSourceTextAvailable이 true면 그 글자 그대로, 내장 함수면 NativeFunction 문법의 구현 정의 문자열(이름 부분 `get`/`set` 접두 + PropertyName은 [[InitialName]]), 그 밖에 호출 가능하면 NativeFunction 문법만, 아니면 TypeError.
- [[SourceText]]는 함수를 정의한 문법이 가리킨 글자 범위다. 메서드는 MethodDefinition이라 `get`은 들어가고 `static`(ClassElement 쪽 글자)은 빠진다. CreateDynamicFunction은 매개변수를 `,`로 잇고 본문 앞뒤에 줄바꿈을 붙여 소스를 조립한다.
- CSS 캐스케이드: 레이어 밖 선언은 레이어 안 선언보다 우선한다(특정도와 무관). `white-space`는 `white-space-collapse`와 `text-wrap-mode`의 shorthand다.
- CommonMark 코드 스팬은 앞뒤가 모두 공백일 때만 한 칸씩 지운다. MDX의 JSX 텍스트는 줄바꿈을 남긴다(`{'…'}` 문자열 식은 그대로).

#### 확인 질문
1. `constructor`를 쓰지 않은 `class K {}`는 명세상 내장 함수인데 왜 `K.toString()`이 `[native code]`가 아니라 클래스 소스인가?
   <details><summary>답</summary>toString은 먼저 [[SourceText]]가 있는지 보고, 기본 생성자는 CreateBuiltinFunction으로 만들지만 [[SourceText]]를 클래스 전체로 정해 두기 때문이다. 그래서 "내장 함수는 native code"로 일반화하지 않는다(계획 2절, `content.mdx` 축 4, 비교 표 클래스 행).</details>
2. 공백 보존에 `white-space: pre-wrap`을 쓰면 무엇이 깨지는가?
   <details><summary>답</summary>그 규칙은 레이어 밖이라 Tailwind의 `[&_code]:whitespace-nowrap`보다 우선해, 비교 표 등 34곳의 코드 칸이 줄바꿈 금지를 잃고 줄이 바뀐다. longhand `white-space-collapse`만 바꾸면 text-wrap-mode는 유틸리티 값(nowrap)이 남는다(`app/app.css`, 계획 변경 이력).</details>
3. 공백 보존을 켠 뒤 strict-mode 결과 표 칸은 왜 고쳐야 했고, 어떻게 고쳤는가?
   <details><summary>답</summary>Prettier가 `<code>` 안 긴 텍스트를 세 줄로 접어 두었는데 MDX가 그 줄바꿈을 텍스트에 남겨, 공백을 보존하면 그 자리에서 줄이 바뀌었다. `{'…'}` 한 줄 문자열로 바꿨고 result-tables 검사기는 이 형태를 읽는다(`app/concepts/strict-mode/content.mdx`, 계획 변경 이력).</details>
4. 모델 4B("bind 함수 문자열에 name이 들어간다")의 `function bound add() { [native code] }`가 NativeFunction 문법에 맞지 않는 이유는 공백 때문인가?
   <details><summary>답</summary>아니다. 이름 부분은 PropertyName 하나 앞에 `get`/`set`만 올 수 있다. `function get size() { [native code] }`(V8의 Map size getter)처럼 공백 자체는 허용되지만 `bound`는 get/set이 아니라 그 꼴이 아니다(`content.mdx` 모델 4B, concept.test 탐침).</details>
5. 모델 1A가 배제되는 근거는 어느 출력 줄이고, 2번째 줄이 정답과 같은 이유는 무엇인가?
   <details><summary>답</summary>1번째 줄: 실제 출력에는 주석과 `\n`이 남아 있다. 2번째 줄은 `square`의 소스 텍스트(함수 식 범위) 안에 지울 주석도 겹친 공백도 없어서 같다. 바깥 주석은 처음부터 소스 텍스트에 없다(`content.mdx` 결과와 이유 예제 1).</details>
