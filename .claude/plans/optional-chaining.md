# 옵셔널 체이닝(optional-chaining) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-07
- 기준: `main` @ `3c90bdd`

## 0. 요약
- 목적: "옵셔널 체이닝: a가 null이면 a?.[k()]의 k()는 왜 호출되지 않고 (a?.b).c는 왜 TypeError일까" 페이지 `optional-chaining`을 추가한다(order 195, 학습 순서 33번째/104, ecmascript, category fundamentals). 명세(OptionalExpression·ChainEvaluation·EvaluateCall·AssignmentTargetType·early error)와 실행으로 다음을 설명한다.
  - `?.` 왼쪽이 null·undefined면 그 뒤에 이어지는 `.`·`[]`·`()` 체인 전체를 평가하지 않는다(키 식·인수 포함). 체인 바깥의 연산자 피연산자는 평가된다.
  - 괄호는 체인을 끊는다.
  - `?.()`는 메서드 호출의 this를 지키고, `?.`가 보는 것은 null·undefined뿐이다.
  - 옵셔널 체인을 대입·증감 대상으로 쓰거나 `new` 바로 뒤·태그드 템플릿의 태그로 괄호 없이 쓰면 SyntaxError다. 괄호로 감싸면 `new`와 태그드 템플릿은 허용되고 대입은 여전히 안 된다.
  - 건너뛴 `delete`는 true다.
  - 선언되지 않은 이름은 막지 못한다(`typeof`를 앞에 붙여도 ReferenceError).
- 범위:
  - 새 개념 폴더: 예제 5개, 퀴즈 5개, 결과 표 5행, 정리표, 흔한 오해 3개.
  - 연결 4페이지: short-circuit-evaluation·tagged-templates의 meta, primitive-methods의 meta와 본문 39행, operator-precedence 본문 135행(사용자 결정)과 그 concept.test의 related 고정 단언.
  - 33번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: 단축 평가 페이지와 겹치는 기본 동작을 다시 설명하는 것, "?.가 모든 오류를 막는다"류 과잉 일반화, SyntaxError를 실행 시점 오류처럼 쓰는 것, 장 순서(태그드 템플릿 292 뒤 순서), 순위 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE HIGH 2·MEDIUM 4·LOW 4, Critic REVISE HIGH 1·MEDIUM 5·LOW 5 → 대입·new·태그드 템플릿 일반화를 괄호 대비로 한정하고 예제 4 셋째 줄 추가, 체인 경계 `a?.b + key()`와 falsy `''?.length` 추가(모델 1C·3D), 제목에 조건(사용자 결정), 본문 미룸 문장(primitive-methods 39·operator-precedence 135, 사용자 결정) 연결, 1A·2B·this-binding:82의 기존 증명을 "보았습니다"로 돌리고 흔한 오해 ①을 1B로, typeof 서술 한정, 굽은 따옴표 보존, summary·첫 본문 줄·goals 확정, 정리표 3행 교체, references 보강, strict-mode 링크. 수정은 메인이 Node 재실행으로 확인, 2차 검토 생략)
- 미확정: 없음(2026-12-07 사용자 결정: order 25 → 195, 제목에 조건, operator-precedence 연결)

## 1. 요구사항
- 로드맵 10의 1번(`.claude/plans/concept-roadmap-extras-10.md` 개념 목록 1번 행, "계획 때 확인할 것" 1번)을 실행 결과로 보인다.
- 사용자 결정 세 가지를 따른다.
  - order는 195다(this-binding 190 뒤). 함수 호출(100)·new(160)·delete(property-keys 90)·strict mode(177)·this(190)를 전제로 쓴다.
  - 제목에 "a가 null이면" 조건을 넣는다.
  - operator-precedence 본문 135행의 "옵셔널 체이닝" 미룸을 연결한다.
- 예제 1 skip-chain:
  - `a = null`일 때 `a?.[key()]`, `a?.b.c(key())`, `a?.b[key()].d`는 모두 undefined이고 `key`는 0번 불린다.
  - 체인 바깥의 `a?.b + key()`는 `undefinedx`이고 key가 1번 불린다(체인은 이어지는 `.`·`[]`·`()`까지).
  - `o`가 객체면 `o?.[key()].y`는 1이고 key가 1번 불린다.
  - 줄마다 `calls`를 0으로 다시 세운다.
- 예제 2 parentheses: `a?.b.c`는 undefined, `(a?.b).c`는 TypeError, `(a?.b)?.c`는 undefined다. `o?.x.y`와 `(o?.x).y`는 둘 다 1이다(읽기 결과는 같음).
- 예제 3 call-this:
  - `q.fn?.()`, `q?.fn()`, `(q?.fn)()`은 true, `(0, q.fn)?.()`는 false다.
  - `g = 5`의 `g?.()`는 TypeError, `''?.length`는 0, `box.m?.()`(값 undefined)는 undefined다.
- 예제 4 syntax-errors: `new Function`으로 컴파일한 결과다.
  - `a?.b = 1`, `a?.b++`, `[a?.b] = [1]`은 SyntaxError다.
  - `new a?.b()`와 ``a?.b`x` ``는 SyntaxError, `delete a?.b`는 ok다.
  - 괄호로 감싼 `new (a?.b)()`와 ``(a?.b)`x` ``는 ok, `(a?.b) = 1`은 SyntaxError다.
- 예제 5 delete-typeof:
  - `delete a?.b`는 true, `delete p?.k`는 true이고 그 뒤 `'k' in p`는 false다.
  - 선언되지 않은 `notDeclared?.x`와 `typeof notDeclared?.x`는 둘 다 ReferenceError, `typeof notDeclared`는 'undefined'다.
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt은 바꾸지 않는다. 연결은 작업 6의 문장·related·operator-precedence concept.test의 related 단언만 바꾼다.
- 제외 범위:
  - `??`와의 조합: short-circuit-evaluation이 다룬다.
  - private 이름 `a?.#x`: 뒤 순서 개념(클래스)이라 다루지 않는다.
  - 꼬리 호출 위치, `eval?.()`의 간접 호출: global-object가 다룬다. 이 페이지에서는 언급하지 않는다.
  - 성능, 도구, 새 판 제안.

## 2. 사실과 추정
### 사실
- 실행: Node v24.23.0, `runExample`, 예제 원문은 부록. `'use strict';\n`을 붙여도 5개 모두 출력이 같다. 예제 4는 Function 생성자로 만든 함수의 본문이 바깥 strict를 물려받지 않기 때문이다(strict-mode content.mdx:268).
  - 1 skip-chain `['undefined undefined undefined 0', 'undefinedx 1', '1 1']`
  - 2 parentheses `['undefined TypeError undefined', '1 1']`
  - 3 call-this `['true true true false', 'TypeError 0 undefined']`
  - 4 syntax-errors `['SyntaxError SyntaxError SyntaxError', 'SyntaxError SyntaxError ok', 'ok ok SyntaxError']`
  - 5 delete-typeof `['true true false', 'ReferenceError ReferenceError undefined']`
- 오답 모델: scratchpad `oc/models.mts`. 코드를 모델대로 바꿔 실제로 실행했고, split/join으로 전부 치환한 뒤 횟수를 단언했다.
  - 1A "바로 다음 한 단계만 건너뛴다"(`(a?.b).c(key())`, `(a?.b)[key()].d`) `['undefined TypeError TypeError 1', 'undefinedx 1', '1 1']`. 점 표기 경우는 short-circuit-evaluation 예제 5(`guest?.profile.age`)가 이미 배제했다. 이 페이지에서는 퀴즈 오답으로만 쓰고 "보았습니다"로 가리킨다.
  - 1B "키 식과 인수는 먼저 평가하고 접근·호출만 건너뛴다"(각 식 앞에서 `var k = key();`) `['undefined undefined undefined 3', 'undefinedx 1', '1 1']`
  - 1C "식 전체를 건너뛴다"(`a?.b + key()`→`a == null ? undefined : a.b + key()`) `['undefined undefined undefined 0', 'undefined 0', '1 1']`
  - 2A "괄호로 감싸도 같은 체인이다"(괄호 제거) `['undefined undefined undefined', '1 1']`
  - 2B "건너뛴 체인의 결과는 왼쪽 값(null)이다"(`a == null ? a : …`) `['null TypeError null', '1 1']`. short-circuit-evaluation의 흔한 오해(content.mdx:233)가 이미 정정했다. 퀴즈 오답으로만 쓴다.
  - 3A "?.()로 부르면 this를 잃는다"(`q.fn?.()`→`(0, q.fn)()`) `['false true true false', 'TypeError 0 undefined']`
  - 3B "괄호로 감싸면 this를 잃는다"(`(q?.fn)()`→`(0, q?.fn)()`) `['true true false false', 'TypeError 0 undefined']`
  - 3C "함수가 아니면 ?.()는 undefined"(`typeof g === 'function' ? g() : undefined`) `['true true true false', 'undefined 0 undefined']`
  - 3D "falsy면 건너뛴다"(`'' ? ''.length : undefined`) `['true true true false', 'TypeError undefined undefined']`
  - 4A "대입 대상으로 쓸 수 있다"(대입 세 문장의 `?.`를 `.`로 바꿔 컴파일) `['ok ok ok', 'SyntaxError SyntaxError ok', 'ok ok SyntaxError']`
  - 4B "태그드 템플릿도 체인에 이어 쓸 수 있다"(``a?.b`x` ``→``a.b`x` ``) `['SyntaxError SyntaxError SyntaxError', 'SyntaxError ok ok', 'ok ok SyntaxError']`
  - 4C "괄호로 감싸도 new와 태그드 템플릿은 안 된다"(셋째 줄의 괄호 제거) `[…, …, 'SyntaxError SyntaxError SyntaxError']`
  - 4D "괄호로 감싸면 대입도 된다"(`(a?.b) = 1`→`(a.b) = 1`) `[…, …, 'ok ok ok']`
  - 5A "?.는 선언되지 않은 이름도 막는다"(`typeof notDeclared === 'undefined' ? undefined : notDeclared.x`) `['true true false', 'undefined undefined undefined']`
  - 5B "typeof를 앞에 붙이면 ReferenceError가 나지 않는다" `['true true false', 'ReferenceError undefined undefined']`
  - 5C "건너뛴 delete는 false다"(`delete a?.b`→`false`) `['false true false', …]`
  - SAME_AS_ANSWER:
    - 예제 1: 1A ×○○ · 1B ×○○ · 1C ○×○
    - 예제 2: 2A ×○ · 2B ×○
    - 예제 3: 3A ×○ · 3B ×○ · 3C ○× · 3D ○×
    - 예제 4: 4A ×○○ · 4B ○×○ · 4C ○○× · 4D ○○×
    - 예제 5: 5A ○× · 5B ○× · 5C ×○
  - 줄 안의 증거 범위:
    - 예제 1 셋째 줄과 예제 2 둘째 줄은 대조용이라 어느 모델도 가르지 않는다(왼쪽이 null이 아닐 때).
    - 예제 3 첫 줄의 `q?.fn()`과 `(0, q.fn)?.()`는 어느 모델도 가르지 않는다. this-binding content.mdx:82가 "`book?.whoAmI()`는 this를 유지"를 설명했고, 예제 11이 쉼표를 다뤘다. 그래서 확인용으로 둔다.
    - 예제 3 둘째 줄의 `box.m?.()`는 대조용이다.
    - 예제 4 둘째 줄의 `new a?.b()`와 `delete a?.b`는 어느 모델도 가르지 않는다(문법 대조).
- 확인용 코드: concept.test가 실행해 대조하고, 본문에 결과를 쓴다.
  1. `new Function('a', 'a?.b\n`c`')`는 SyntaxError, `new Function('a', 'a.b\n`c`')`는 ok다. 명세 Note의 ASI 이유를 보이는 대조다.
  2. strict 접두에서 `Object.freeze({ k: 1 })`인 `fr`의 `delete fr?.k`는 TypeError다. 건너뛰지 않으면 일반 delete라는 증거다.
- 명세(ES2026판 사본 `spec/es2026.html`, 절 번호 쓰지 않음):
  - OptionalExpression의 Evaluation: 왼쪽(MemberExpression·CallExpression·OptionalExpression)을 평가해 GetValue한 값이 undefined나 null이면 undefined를 돌려주고, 아니면 OptionalChain 전체를 ChainEvaluation한다. OptionalChain은 `?.` 뒤에 이어지는 Arguments·`[Expression]`·`.IdentifierName`(·TemplateLiteral은 early error)으로 이루어지므로, 그 안의 키 식과 인수가 함께 건너뛰어진다. 체인 밖의 `+` 피연산자나 바깥 함수의 다른 인수는 체인이 아니다.
  - ChainEvaluation `?. Arguments`는 `EvaluateCall(baseValue, baseReference, …)`다. EvaluateCall은 참조가 프로퍼티 참조면 GetThisValue를 this로 쓴다. 그래서 `q.fn?.()`의 this는 q다.
  - 괄호: ParenthesizedExpression은 OptionalExpression을 끝낸다. `(a?.b).c`의 `.c`는 undefined에 대한 일반 프로퍼티 접근이라 TypeError다. 괄호 식의 평가는 GetValue를 하지 않으므로(grouping Note) `(q?.fn)()`의 this는 q다. 쉼표 연산자는 GetValue로 값을 꺼낸다(this-binding 절 "괄호와 쉼표"·예제 11과 같은 원리).
  - `g?.()`: g가 null·undefined가 아니면 EvaluateCall로 호출하고 함수가 아니면 TypeError다. `?.`가 보는 것은 null·undefined뿐이다(`''?.length`는 0).
  - AssignmentTargetType: `LeftHandSideExpression : OptionalExpression`은 invalid다. 대입·증감·디스트럭처링 대상의 early error가 SyntaxError를 낸다. 괄호 식의 AssignmentTargetType은 안쪽 식의 것이라 `(a?.b) = 1`도 SyntaxError다.
  - `new a?.b()`: NewExpression·MemberExpression 문법이 OptionalChain을 받지 않는다. `new (a?.b)()`는 괄호 식이라 문법에 맞는다.
  - 태그드 템플릿: `OptionalChain : ?. TemplateLiteral`과 `OptionalChain TemplateLiteral`은 early error다. Note는 이것이 줄바꿈 뒤 템플릿에 ASI가 적용되는 것을 막아, 옵셔널 체이닝이 없는 `a.b`+줄바꿈+템플릿(그대로 태그드 템플릿)과 일관되게 하려는 것이라고 적는다. ``(a?.b)`x` ``는 괄호 식을 태그로 쓰는 것이라 문법에 맞는다.
  - delete의 Evaluation: 피연산자의 평가 결과가 참조가 아니면 true다. 건너뛴 `a?.b`는 undefined 값이라 true이고, 건너뛰지 않으면 프로퍼티 참조라 일반 delete다(strict에서 지울 수 없으면 TypeError).
  - 선언되지 않은 이름: OptionalExpression이 왼쪽에 GetValue를 하므로, 해석할 수 없는 참조에서 ReferenceError다. typeof는 피연산자가 해석할 수 없는 참조일 때 ReferenceError 없이 'undefined'를 돌려주는 특례가 있다(값이 undefined여도 'undefined'다). 하지만 `typeof notDeclared?.x`의 피연산자는 OptionalExpression이라, 그 평가 안의 GetValue가 먼저 던진다.
- 기존 페이지(연결 대상):
  - short-circuit-evaluation(20) meta.ts:81: "명세는 ?.를 연산자가 아니라 OptionalChain 문법으로 정의하지만, 이 페이지는 편의상 네 가지를 함께 ‘연산자’라고 부릅니다. ?.[]와 ?.(), 괄호로 체인이 끊기는 경우((a?.b).c)는 다루지 않습니다."
    - 굽은 따옴표 `‘연산자’`(U+2018·U+2019)다.
    - 본문 41-45행은 "체인의 나머지(그 인수 포함)를 평가하지 않는다"를 설명만 하고, 예제 5는 점 표기만 쓴다.
  - primitive-methods(180):
    - meta.ts:109 "옵셔널 체이닝은 기준 값이 null·undefined일 때 undefined를 돌려준다는 것만 다룹니다. ?.() 호출 형태와 나머지 식을 평가하지 않는 동작은 다루지 않습니다."
    - content.mdx:39 끝 "`?.`의 나머지 동작은 다루지 않습니다."
  - tagged-templates(292) meta.ts:94 "옵셔널 체이닝 뒤의 태그드 템플릿(SyntaxError)과 꼬리 호출 위치는 다루지 않습니다."
    - content.mdx:15가 `a.b`+줄바꿈+템플릿이 태그로 이어지는 현상을 다룬다.
  - operator-precedence(75) content.mdx:135 "…, 옵셔널 체이닝, 논리 대입, 세미콜론 자동 삽입, 엔진 최적화도 다루지 않습니다."(구현 때 원문 전체를 확인). concept.test.ts:799가 related를 `toEqual`로 고정한다.
  - 세 페이지(short-circuit·primitive-methods·tagged-templates)의 concept.test는 이 문장과 related를 단언하지 않는다(Architect 확인).
- 본문 링크 대상:
  - 앞 순서("보았습니다"):
    - short-circuit-evaluation(20): 기본 동작, 1A·2B 정정
    - typeof-operator(60)
    - property-keys(90): delete
    - function-definitions(95): Function 생성자
    - function-calls(100)
    - automatic-semicolon-insertion(105)
    - strict-mode(177): Function 생성자의 본문은 바깥 strict를 물려받지 않음, content.mdx:39·268
    - primitive-methods(180)
    - this-binding(190): `?.()`의 this(content.mdx:82), 괄호와 쉼표(예제 11)
  - 뒤 순서("다룹니다"): tagged-templates(292), error-handling(470)
- 장 순서: order 195. 예제는 함수 선언·함수 식·메서드 축약(this-binding 예제가 이미 씀)·`new Function`·`try…catch`(simplifications)·`delete`·`typeof`·`in`만 쓴다. `=>`·class·`JSON`·스프레드는 0건이다. 태그드 템플릿과 `new (a?.b)()`는 컴파일할 문자열 안에서만 쓴다.
- 순위: order < 195인 개념 32개 → 33번째/104. 이전은 this-binding(190), 다음은 execution-context(200)다.
  - navigation.spec.ts에는 this-binding·execution-context 블록이 없어 새 블록 1개만 추가한다(Architect 확인).
  - `/ 103`→`/ 104`, N≥33 +1, `103번째`→`104번째`, '객체' 순위 배열의 '34'부터 끝까지 16개 항목 +1(개수 24 그대로).
  - 그 밖의 등록 위치는 3c90bdd와 같은 종류다(concepts.test, ConceptPager.test, responsive, a11y, helpers, build-output, content-guide).
- 빌드 검사 `firstProseLine`: 첫 본문 줄(작업 2의 확정 문안)에는 `](`가 이어지는 코드, `_`, `*`가 없다.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈 형식이다.
- 동작 원리 h3:
  1. `?.`는 왼쪽만 보고, 건너뛰면 그 뒤에 이어지는 체인 전체를 평가하지 않는다. 내용은 다음과 같다.
     - OptionalExpression·OptionalChain. 단축 평가 페이지의 설명은 "보았습니다"로 가리키고, 이 페이지는 `?.[]`·호출 형태에서 키 식과 인수가 평가되지 않는 것을 예제로 확인한다.
     - 체인은 이어지는 `.`·`[]`·`()`까지이고, `a?.b + key()`의 `key()`는 평가된다(예제 1).
  2. 괄호는 체인을 끊는다(ParenthesizedExpression, `(a?.b).c` TypeError, 왼쪽이 null이 아니면 읽기 결과는 같음 — 예제 2).
  3. `?.()`는 메서드 호출의 this를 지키고, `?.`가 보는 것은 null·undefined뿐이다. 내용은 다음과 같다.
     - EvaluateCall. this-binding:82의 설명을 "보았습니다"로 가리키고, `q.fn?.()`·`(q?.fn)()`을 예제로 확인한다.
     - 괄호와 쉼표는 this-binding 예제 11에 링크한다.
     - `g?.()` TypeError, `''?.length` 0(예제 3).
  4. 옵셔널 체인을 쓸 수 없는 자리. 내용은 다음과 같다.
     - 대입·증감 대상이면 AssignmentTargetType이 invalid다.
     - `new` 바로 뒤는 문법에 없다.
     - 태그드 템플릿의 태그로 쓰면 early error이고, ASI Note를 확인용 코드로 보인다.
     - 괄호로 감싸면 `new`·태그드 템플릿은 허용되고 대입은 여전히 SyntaxError다.
     - 소스를 읽는 단계의 오류라 `new Function`으로 컴파일해 보인다(function-definitions·strict-mode 링크, 예제 4).
  5. 건너뛴 `delete`는 true이고, 선언되지 않은 이름은 막지 못한다(delete Evaluation, 확인용 코드 2, GetValue, typeof 특례와의 차이 — typeof-operator 링크, 예제 5).
  6. 정리표
  7. 이 페이지가 다루지 않는 것
- 정리표: 인라인 JSX, aria-label "옵셔널 체이닝 결과 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)". 머리는 `식 | 결과 | 이유`이고 7행이다. 조건은 표 위 한 문장으로 적는다: `a`는 null, `q`는 메서드 `fn`을 가진 객체, `notDeclared`는 선언되지 않은 이름.
  1. `a?.b.c(k())` | undefined(k 호출 없음) | 체인 전체를 건너뜀
  2. `a?.b + k()` | 'undefinedx'처럼 k가 호출됨 | `+`는 체인 바깥
  3. `(a?.b).c` | TypeError | 괄호가 체인을 끊음
  4. `q.fn?.()` | this가 q | 프로퍼티 참조로 호출
  5. `(a?.b) = 1` | SyntaxError | 괄호로 감싸도 대입 대상이 될 수 없음
  6. `delete a?.b` | true | 참조가 아닌 값의 delete
  7. `notDeclared?.x` | ReferenceError | 왼쪽 이름을 먼저 찾음
  - concept.test가 행마다 탐침을 실행해 대조한다. 1·2행은 호출 횟수를 함께 확인하고, 4행은 `this === q`, 5행은 Function 생성자 컴파일이다. 탐침 식은 행마다 concept.test에 적는다.
  - 칸의 코드는 `<code>{'…'}</code>` 또는 `{'…'}`로 쓰고, 백틱이 든 코드는 표에 넣지 않는다.
- 퀴즈: 선택지는 정답과 모델 출력이다.
  - 예제 1은 4개, 예제 2는 3개, 예제 3은 5개, 예제 4는 5개, 예제 5는 4개다.
  - 정답 위치는 퀴즈 1~5에서 2·3·1·4·3번째(1부터)다.
  - 줄 이음은 ` / `다.
- 흔한 오해 3개:
  - ① "`?.` 뒤의 키 식과 인수는 먼저 평가되고 접근만 건너뛴다" — 정정: 체인 안의 키 식과 인수는 평가되지 않는다(예제 1, 모델 B).
  - ② "괄호로 감싸도 같다" — 정정: 괄호가 체인을 끊는다. 읽기는 TypeError, 대입은 괄호로 감싸도 SyntaxError다(예제 2·4, 모델 2A·4D).
  - ③ "`?.`를 쓰면 선언되지 않은 변수도 안전하다" — 정정: ReferenceError이고, typeof를 붙여도 마찬가지다(예제 5, 모델 A·B).
- MDX:
  - ``a?.b`x` ``처럼 백틱이 든 코드는 본문에서 이중 백틱 인라인 코드로 쓴다.
  - 퀴즈 선택지·explanation에는 쓰지 않는다(선택지는 컴파일 결과 문자열이라 해당 없음).
- 버린 대안:
  - eval: 독자용 eval 금지.
  - 실행 중 SyntaxError를 잡는 것처럼 쓰는 것.
  - `a?.#x`.
  - 시뮬레이터.

## 4. 변경 파일
- 추가: `app/concepts/optional-chaining/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 5개)
- 수정(연결):
  - short-circuit-evaluation meta.ts:81
  - primitive-methods meta.ts:109·content.mdx:39
  - tagged-templates meta.ts:94
  - operator-precedence content.mdx:135·concept.test.ts:799(related 단언)
  - 네 페이지의 related
- 수정(순위·등록): 2절 순위 목록
- 마무리 때: 이 계획 문서, 로드맵 10 문서 1번 행(order 25 → 195, 제목 변경 반영)
- 변경하지 않음: 공통 코드, short-circuit-evaluation 본문

## 5. 위험 요소
- 겹침 → 단축 평가의 기본 동작(1A·2B)과 this-binding:82는 다시 설명하지 않고 "보았습니다"로 가리킨다. 흔한 오해에 1A를 쓰지 않는다 — 작업 2·3
- 과잉 일반화:
  - "체인 전체"는 이어지는 `.`·`[]`·`()`까지로 한정한다.
  - "대입·new·태그드 템플릿에 못 쓴다"는 "괄호 없이"로 한정한다.
  - "괄호는 결과를 바꾸지 않는다"는 "읽기 결과"로 한정한다.
  - "?.는 오류를 막는다"류 문장을 쓰지 않는다.
  - 작업 2·4
- SyntaxError 시점 → "소스를 읽는(컴파일하는) 단계"로 쓴다 — 작업 2·4
- typeof → "undefined면 'undefined'"와 "해석할 수 없는 참조 특례"를 구분해 쓴다 — 작업 2
- 굽은 따옴표 → short-circuit meta.ts:81은 원문 글자를 보존하고 끝 구절만 바꾼다 — 작업 6
- 장 순서 → 태그드 템플릿은 "다룹니다"로만 쓰고, 예제에 화살표 함수·class를 쓰지 않는다 — 작업 2·4
- '객체' 검색 → title·summary·tags에 '객체' 없음 — 작업 1·4
- 첫 본문 줄 → 확정 문안 — 작업 2
- 순위 누락 → 순위 파일 grep + 블록 대조 + ConceptPager 마지막 줄 — 작업 5
- 기타: reviewedAt 단언 금지, MDX `{`·`}` 백틱, 표 칸 `<` 금지, 퀴즈 explanation 큰따옴표 금지, 독자용 본문에 eval·"테스트" 금지 — 작업 2·3·4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "optional-chaining|옵셔널 체이닝|연산자 우선순위|홈 학습 순서 보기"`(operator-precedence 본문이 바뀌므로 함께, a11y 케이스 이름은 그 페이지의 기존 이름을 grep해 맞춘다)
- 브라우저(dev 재시작 후 `/concepts/optional-chaining`):
  1. '학습 순서 33 / 104', 이전 this-binding·다음 execution-context
  2. 결과 표 5행, 정리표 7행
  3. 퀴즈 하나의 오답·정답 피드백
  4. 375px에서 scrollWidth 375
  5. 콘솔 오류 0
  6. 연결 4페이지의 새 문장·링크

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개와 meta
- 대상: `examples/*.js`(scratchpad `oc/ex/` 원본 = 부록), `meta.ts`, `route.tsx`
- 변경:
  - 기본 필드:
    - slug: optional-chaining
    - title: "옵셔널 체이닝: a가 null이면 a?.[k()]의 k()는 왜 호출되지 않고 (a?.b).c는 왜 TypeError일까"
    - category: fundamentals, order: 195, reviewedAt: null
  - summary(129자, 그대로): "a가 null·undefined이면 ?. 뒤에 이어지는 프로퍼티 접근·호출(키 식과 인수 포함)을 평가하지 않습니다. 괄호는 그 체인을 끊어 (a?.b).c가 TypeError이고, 옵셔널 체인은 대입·증감 대상이 될 수 없습니다."
  - goals(그대로, 백틱 없음):
    1. "a가 null·undefined일 때 ?. 뒤에 이어지는 .·[]·() 체인이 평가되지 않아 키 식과 인수도 평가되지 않지만, 체인 바깥의 연산자 피연산자는 평가된다는 것을 예측할 수 있다."
    2. "괄호가 옵셔널 체인을 끊어 (a?.b).c가 TypeError가 되는 것과, ?.()가 메서드 호출의 this를 유지하고 ?.가 보는 것은 null·undefined뿐이라는 것을 설명할 수 있다."
    3. "옵셔널 체인을 대입·증감 대상으로 쓰거나 new 바로 뒤나 태그드 템플릿의 태그로 괄호 없이 쓰면 소스를 읽는 단계에서 SyntaxError이고, 괄호로 감싸면 new와 태그드 템플릿은 허용되지만 대입은 여전히 안 된다는 것을 구별할 수 있다."
    4. "건너뛴 delete가 true인 이유와, 선언되지 않은 이름에는 ?.를 써도(typeof를 붙여도) ReferenceError라는 것을 예측할 수 있다."
  - tags: 옵셔널 체이닝, ?., ?.[], ?.(), OptionalChain, 단락, this, delete, typeof, SyntaxError
  - prerequisites(`{ label, slug }`, label은 각 페이지 title의 콜론 앞): short-circuit-evaluation, function-calls, this-binding
  - examples 5개
  - simplifications:
    - try…catch는 try/catch/finally 개념에서 다룬다.
    - console은 호스트 API다.
    - vm 스크립트로 실행했고, 5개 모두 'use strict';를 붙여도 출력이 같다(예제 4는 Function 생성자의 본문이 바깥 strict를 물려받지 않기 때문).
    - SyntaxError는 Function 생성자로 문자열을 컴파일해 보인다.
    - `??`와의 조합은 단축 평가 개념에서 다룬다.
    - private 이름(`a?.#x`)은 뒤 순서 개념(클래스)이라 다루지 않는다. 꼬리 호출 위치와 `eval?.()`도 다루지 않는다.
    - 명세의 OptionalExpression·OptionalChain은 문법 이름이고, 이 페이지는 편의상 연산자라고도 부른다.
    - 태그드 템플릿 자체는 태그드 템플릿 개념에서 다룬다.
    - 정리표 칸은 확인용 코드로 확인했다.
  - references(라벨에 절 번호 없음, 앵커는 es2026·esdraft 사본에 모두 있음을 확인함):
    - Optional Chains 문법 `sec-optional-chains`
    - OptionalExpression Evaluation `sec-optional-chaining-evaluation`
    - ChainEvaluation `sec-optional-chaining-chain-evaluation`
    - EvaluateCall `sec-evaluatecall`
    - Grouping Operator Evaluation `sec-grouping-operator-runtime-semantics-evaluation`
    - AssignmentTargetType `sec-static-semantics-assignmenttargettype`
    - Assignment Early Errors `sec-assignment-operators-static-semantics-early-errors`
    - Update Early Errors `sec-update-expressions-static-semantics-early-errors`
    - Left-Hand-Side Early Errors(태그드 템플릿) `sec-left-hand-side-expressions-static-semantics-early-errors`
    - delete Evaluation `sec-delete-operator-runtime-semantics-evaluation`
    - typeof Evaluation `sec-typeof-operator-runtime-semantics-evaluation`
    - MDN Optional chaining
  - related: short-circuit-evaluation, operator-precedence, typeof-operator, property-keys, function-definitions, function-calls, automatic-semicolon-insertion, strict-mode, primitive-methods, this-binding, tagged-templates, error-handling
- 완료 조건: `npx vitest run tests/examples.test.ts -t "^optional-chaining 예제"` 5개 통과(examples.test의 실제 테스트 이름을 확인해 앞을 고정한다. short-circuit-evaluation의 예제 id `optional-chaining`이 함께 걸리지 않게 한다). 예제가 원본과 cmp 일치, content-integrity 통과.
### 2. 본문 content.mdx
- 첫 본문 줄(그대로): "`a`가 `null`일 때 `a?.[k()]`를 평가하면 `k()`는 한 번도 호출되지 않고, `(a?.b).c`처럼 괄호로 감싸면 TypeError가 납니다."
- 변경: 3절 h3 1~7과 필수 h2를 쓴다. 링크는 2절 목록대로 건다.
- 완료 조건: content-integrity·result-tables 통과, 5절 금지 문장 0건, 명세 절 번호 0건, firstProseLine 조건, `test:build` 통과.
### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 완료 조건:
  - result-tables 통과
  - 퀴즈 answer = expectedOutput 연결 문자열, 오답 = 모델 출력 집합, 정답 위치 2·3·1·4·3
  - 정리표 7행 탐침 대조
  - 결과와 이유에 SAME_AS_ANSWER와 줄 안의 증거 범위
### 4. concept.test.ts
- 변경:
  - 모델(2절, 치환 횟수 단언), runExample 대조, SAME_AS_ANSWER, 퀴즈 선택지와 정답 위치, strict 접두 5개 동일.
  - 예제에 `=>`·`\bclass\b`·`JSON`·`\.\.\.` 0건.
  - 정리표 7행 탐침(sloppy·strict), 확인용 코드 1·2, 결과 표 5행.
  - title·summary·tags에 '객체' 없음, summary 160자 이하, goals 백틱 없음, 첫 본문 줄 확정 문안.
  - mdx·simplifications에 `\beval\b`·"테스트" 0건.
  - 금지 정규식(mdx):
    - `/\?\.(는|를 쓰면)[^.\n]*오류(를 막|가 나지 않)/`
    - `/실행하면 SyntaxError/`
    - `/대입·증감·`?new`?·태그드 템플릿에는 쓸 수 없/`(괄호 조건 없는 일반화)
    - `/괄호(는|가) 결과를 바꾸지 않/`
  - 연결 4페이지 문장과 related.
  - reviewedAt 단언 없음.
- 완료 조건: `npx vitest run app/concepts/optional-chaining` 통과.
### 5. 순위·등록
- 완료 조건:
  - 순위 파일에 `/ 103`·`103번째`·`toHaveCount(103)`·`toBe(103)` 0건.
  - navigation `학습 순서 N`이 원본 N≥33 +1과 같다(스크립트 대조).
  - ConceptPager `104 / 104`.
  - '객체' 배열 '34'부터 16개 +1.
### 6. 연결
- short-circuit-evaluation meta.ts:81: 원문 글자(굽은 따옴표 포함)를 그대로 두고 끝 구절 "…, 괄호로 체인이 끊기는 경우((a?.b).c)는 다루지 않습니다."를 "…, 괄호로 체인이 끊기는 경우((a?.b).c)는 옵셔널 체이닝 개념에서 다룹니다."로 바꾼다. related에 추가한다.
- primitive-methods:
  - meta.ts:109 → "옵셔널 체이닝은 기준 값이 null·undefined일 때 undefined를 돌려준다는 것만 다룹니다. ?.() 호출 형태와 나머지 식을 평가하지 않는 동작은 옵셔널 체이닝 개념에서 다룹니다."
  - content.mdx:39 끝 "`?.`의 나머지 동작은 다루지 않습니다." → "`?.`의 나머지 동작은 [옵셔널 체이닝](/concepts/optional-chaining)에서 다룹니다."
  - related에 추가한다.
- tagged-templates meta.ts:94 → "옵셔널 체이닝 뒤의 태그드 템플릿(SyntaxError)은 옵셔널 체이닝 개념에서 다루고, 꼬리 호출 위치는 다루지 않습니다." related에 추가한다.
- operator-precedence:
  - content.mdx:135의 "옵셔널 체이닝, " 항목을 목록에서 빼고, 문장 끝에 "옵셔널 체이닝은 [옵셔널 체이닝](/concepts/optional-chaining)에서 다룹니다."를 넣는다. 원문 전체를 확인해 문장을 자연스럽게 맞춘다.
  - related에 추가하고, concept.test.ts:799의 related `toEqual`도 같게 갱신한다.
- 완료 조건: 네 페이지 테스트·content-integrity 통과, diff가 위 문장·related·operator-precedence related 단언뿐.
### 7. 전체 검증과 브라우저 확인
- 완료 조건: 6절 정적 명령 전부 0·통과, e2e 두 명령 통과, 브라우저 6항목 확인.

## 변경 이력
- 2026-12-08 (구현 중 발견): 8절 작업 1의 simplifications "꼬리 호출 위치와 `eval?.()`도 다루지 않는다"가 작업 4의 "simplifications에 `\beval\b` 0건"과 충돌해 `eval?.()`를 빼고 "꼬리 호출 위치도 다루지 않습니다"만 남겼다(1절 제외 범위 "이 페이지에서는 언급하지 않는다"와 일치) — 작업 1·4
- 2026-12-08 (Opus 명세 검토, HIGH 0·MEDIUM 4·LOW 9): 반영 — 괄호로 감싼 `new (a?.b)()`·``(a?.b)`x` ``는 문법 검사만 통과하고 a가 null이면 실행 시 TypeError(확인용 코드 3 추가, goals 3 "문법상 허용"), 디스트럭처링(spread-destructuring 320)이 뒤 순서라 simplifications·본문 "다룹니다" 링크·related 추가, SyntaxError simplification을 "이 페이지의 SyntaxError"로 한정, "쓸 수 없는 자리" 목록을 "예를 들어"로 한정, OptionalChain 정의 문장(첫 `?.` 뒤는 점 없는 이름, private·템플릿 형태 제외 명시), references에 문법 절 `sec-left-hand-side-expressions`·디스트럭처링 early error `sec-destructuring-assignment-static-semantics-early-errors` 추가(명세 앵커 13개), `(a?.b)?.c` "괄호 뒤에", `q?.fn()`은 `?.fn`이 만든 참조로 호출, `new` 문법은 "OptionalExpression을 받지 않으므로", ASI Note 주어(생성 규칙의 존재), 정리표 7행 이유 칸, goals 2 조건(a가 null·undefined일 때), typeof 특례 범위("해석할 수 없는 참조"). 미반영 — L6(본문에 'use strict' 넣어도 같음): 현재 문장이 정확하고 새 주장에 탐침이 더 필요해 넣지 않음 — 작업 1~4
- 2026-12-08 (사용자 검토 1차, 낮음 5건+권고 1건, 모두 Node로 재확인): ① "`new` 바로 뒤"를 "`new`와 인수 목록 사이의 생성자 식"으로 넓히고 확인용 코드 4(`new a.b?.c()`·`new a?.()` SyntaxError, `new a()?.b` ok) 추가, goals 3·본문 33행·불릿·퀴즈 4 해설 갱신 ② Note 도입 문장을 "문법에서 빼는 대신 생성 규칙을 두고 early error로 막은 이유"로 ③ 예제 4의 strict 인과 문장(도입 33행·예제 머리말·simplifications)을 "본문에 'use strict';를 넣어 컴파일해도 결과가 같다"로 바꾸고 확인용 코드 5 추가, strict-mode 링크는 delete 절(strict mode 표의 얼린 객체 delete)로 옮김 ④ "왼쪽이 null이 아니면" 4곳을 "null·undefined가 아니면"으로 ⑤ simplifications의 "편의상 ?.를 연산자라고도 부릅니다" 삭제(본문에서 ?.를 연산자라 부른 곳 없음) ⑥ 권고: 왼쪽이 통과한 뒤 중간 값이 undefined인 `o = {}`의 `o?.b.c` TypeError를 확인용 코드 6으로 첫 절에 추가(단축 평가 페이지에 없음) — 작업 1~4
- 2026-12-08 (사용자 재검토, 아주 낮음 2건): Note 도입 문장에 주어("옵셔널 체인 뒤의 템플릿을") 추가, `new` 불릿에 "인수 목록을 생략한 `new a?.b`도 마찬가지" 추가(확인용 코드 4에 탐침 추가, 학습 목표는 그대로) — 작업 2·4

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)
(scratchpad `oc/ex/*.js`와 같음)

#### skip-chain.js
```js
function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var calls = 0;
function key() {
  calls = calls + 1;
  return 'x';
}
var a = null;
var o = { x: { y: 1 } };
console.log(show(function () { return a?.[key()]; }), show(function () { return a?.b.c(key()); }), show(function () { return a?.b[key()].d; }), calls);
calls = 0;
console.log(show(function () { return a?.b + key(); }), calls);
calls = 0;
console.log(show(function () { return o?.[key()].y; }), calls);
```

#### parentheses.js
```js
function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var a = null;
var o = { x: { y: 1 } };
console.log(show(function () { return a?.b.c; }), show(function () { return (a?.b).c; }), show(function () { return (a?.b)?.c; }));
console.log(show(function () { return o?.x.y; }), show(function () { return (o?.x).y; }));
```

#### call-this.js
```js
function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var q = {
  fn() {
    return this === q;
  },
};
console.log(q.fn?.(), q?.fn(), (q?.fn)(), (0, q.fn)?.());
var g = 5;
var box = { m: undefined };
console.log(show(function () { return g?.(); }), show(function () { return ''?.length; }), show(function () { return box.m?.(); }));
```

#### syntax-errors.js
```js
function tryCompile(body) {
  try {
    new Function('a', body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(tryCompile('a?.b = 1;'), tryCompile('a?.b++;'), tryCompile('[a?.b] = [1];'));
console.log(tryCompile('new a?.b();'), tryCompile('a?.b`x`;'), tryCompile('delete a?.b;'));
console.log(tryCompile('new (a?.b)();'), tryCompile('(a?.b)`x`;'), tryCompile('(a?.b) = 1;'));
```

#### delete-typeof.js
```js
function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var a = null;
var p = { k: 1 };
console.log(delete a?.b, delete p?.k, 'k' in p);
console.log(show(function () { return notDeclared?.x; }), show(function () { return typeof notDeclared?.x; }), typeof notDeclared);
```

## 구현 진행

- baseline (2026-12-08, `3c90bdd`): lint 0 / format:check 통과 / typecheck 0 / `npm test` 217파일 8593개 통과
- [x] 1. 예제 5개와 meta — 5개 cmp 일치, `npx vitest run tests/examples.test.ts -t "^optional-chaining 예제"` 5 통과(763 skip)
- [x] 2. 본문 content.mdx — 첫 줄 확정 문안, 링크 대상 내용 확인(short-circuit 예제 5·233행, this-binding 80·82행·예제 11, strict-mode 268행, property-keys 37행, function-definitions 21행). 메인이 47행·흔한 오해 ③의 오류 시점 문구를 "값을 꺼내는 중에"·"건너뛸지 정하기 전에"로 고침
- [x] 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해 — 정답 위치 2·3·1·4·3, 정리표 7행 탐침(sloppy·strict) 통과
- [x] 4. concept.test.ts — 49개 통과, reviewedAt 단언 없음
- [x] 5. 순위·등록 — navigation 원본 77개 대조(N≥33 +1, 새 블록 33), '객체' 배열 16개 +1, `/ 103` 계열 0건, ConceptPager `104 / 104`
- [x] 6. 연결 — 4페이지 문장·related·operator-precedence related 단언, 굽은 따옴표 보존. 관련 vitest 20파일 2144개 통과
- Opus 명세 검토: HIGH 0 · MEDIUM 4 · LOW 9 → MEDIUM 4·LOW 8 반영(변경 이력 둘째 항목), L6 미반영. 반영 뒤 메인이 M1 문장을 대입 문장 뒤 별도 문단으로 옮김(확인용 코드 3 추가)
- [x] 7. 전체 검증과 브라우저 확인 — lint·format:check·typecheck 0, `npm test` 218파일 8666개, `test:build` 804개, e2e navigation 16·관련 14 통과. 브라우저(dev): 학습 순서 33 / 104(이전 this-binding·다음 execution-context), 정리표 7행·결과 표 5행, 퀴즈 1 오답·정답 피드백, 375px scrollWidth 375, 콘솔 오류 0, 연결 4페이지 링크·새 문장
- 리뷰 1차(critical-code-review): Critical/High 0 · Low 1 (보고)
  - Low: `app/concepts/optional-chaining/content.mdx` 정리표 조건 문장에 `k`가 `'x'`를 돌려주는 함수라는 말이 없어 2행 `'undefinedx'처럼`의 `x`가 어디서 왔는지 표만 보면 알 수 없음
- 사용자 검토 1차(낮음 5·권고 1): 모두 반영(변경 이력 셋째 항목). 확인용 코드 4(new 생성자 식)·5(예제 4 본문 strict 무관)·6(중간 값 undefined) 추가, 메인이 예제 1 결과와 이유의 "null이 아닐 때" 1곳을 추가로 고침. 재검증: lint·format:check·typecheck 0, `npm test` 218파일 8669개, `test:build` 804개, e2e navigation 16·관련 14 통과. 수정 범위 재리뷰: Critical/High 0
- 사용자 재검토(아주 낮음 2): 반영. 재검증: lint·format:check·typecheck 0, `npm test` 218파일 8669개, `test:build` 804개, e2e navigation 16·관련 14 통과

## 구현 결과

### 계획 대비 실제 구현
- 계획 8절 작업 1~7대로 구현했다. 바뀐 것은 `변경 이력`에 있다.
  - simplifications에서 `eval?.()` 언급을 뺐다(금지 문구 규칙과 충돌).
  - Opus 명세 검토 반영: 괄호로 감싼 `new`·태그의 실행 시 TypeError, 디스트럭처링 "다룹니다" 링크, 명세 앵커 13개.
  - 사용자 검토 2회 반영: `new` 범위를 생성자 식(인수 목록 생략 포함)으로, 예제 4의 strict 인과 문장, null·undefined 표기 통일, 체인 중간 값 `undefined` 사례.
- 확인용 코드는 계획의 2개에서 6개가 되었다. 예제(5개, 계획 부록과 같음)는 바꾸지 않았다.
- reviewedAt은 사용자 확인 후 2026-12-08로 기록했다.

### 코드 리뷰
- critical-code-review: Critical/High 0. Opus 명세 검토: HIGH 0, MEDIUM 4·LOW 8 반영. L6은 처음에 미반영했으나 사용자 검토 1차의 ③으로 반영되었다.
- 사용자 승인으로 남긴 Low 1건: 정리표 조건 문장에 `k`가 `'x'`를 돌려주는 함수라는 말이 없다(`content.mdx` 정리표 위 조건 문장).

### 후속 작업
- [ ] (선택) 정리표 조건 문장에 `k`의 반환값을 적을지 결정
- [ ] 로드맵 10의 2번 문자열 이스케이프(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] Opus가 지적한 디스트럭처링(order 320) 장 순서 문제를 예제에서 빼지 않고, simplifications·본문 "다룹니다" 링크·related로 처리했다. 대안은 예제 4에서 `[a?.b] = [1]` 칸을 빼는 것이었다. 하지만 대입 대상 규칙(AssignmentTargetType)이 디스트럭처링에도 걸린다는 것을 함께 보이는 편이 낫고, AGENTS.md도 "별도 개념으로 언급하고 밝히기"를 허용한다.
- [Claude 판단] 예제에 없는 주장(ASI 대조, 얼린 객체 delete, 괄호 `new`·태그의 TypeError, `new a.b?.c()`, 본문 strict 무관, `o?.b.c`)은 예제를 늘리지 않고 확인용 코드로 보였다. concept.test가 sloppy·strict 양쪽으로 실행해 대조한다. 예제를 바꾸면 퀴즈·모델·결과 표가 모두 다시 흔들리기 때문이다.
- [Claude 판단] strict mode 링크를 예제 4 문장에서 빼고 delete 절로 옮겼다. 사용자 검토로 "Function 생성자가 바깥 strict를 물려받지 않아서"라는 인과 문장을 지웠기 때문이다. 링크를 남길 자리로는, strict-mode 페이지 표에 얼린 객체의 delete가 TypeError라는 내용이 있는 delete 절을 골랐다.
- [무검토 승인] SyntaxError는 실행 중 try…catch로 잡을 수 없으므로, `new Function('a', 본문)`으로 컴파일해 SyntaxError인지 `ok`인지를 출력했다. 독자용 본문에 eval은 쓰지 않는다.
- [무검토 승인] 단축 평가 페이지가 이미 배제한 모델(1A 한 단계만 건너뜀, 2B 결과는 null)과 this-binding이 설명한 `?.()`의 this는 다시 증명하지 않고 "보았습니다"로 가리켰다. 흔한 오해 ①은 새 모델 1B(키 식·인수를 먼저 평가)로 바꿨다.
- 사용자 결정: order 195, 제목에 "a가 null이면", operator-precedence 연결(계획 때). 사용자 검토로 고친 것: `new` 범위(생성자 식 전체, 인수 목록 생략 포함), 예제 4의 strict 인과, "null·undefined가 아니면" 통일, "연산자" simplification 삭제, 체인 중간 값 사례, Note 도입 문장의 주어.

#### 배경지식
- OptionalExpression의 평가: 왼쪽을 평가해 GetValue한 값이 undefined·null이면 undefined를 돌려주고, 아니면 OptionalChain 전체(이어지는 `.`·`[]`·`()`)를 ChainEvaluation한다. 그래서 체인 안의 키 식·인수는 평가되지 않지만, 체인 바깥(`+`의 피연산자)과 체인 중간의 값은 이 판단과 무관하다.
- 괄호 식은 OptionalChain에 속하지 않아 체인을 끊는다. 괄호 식의 평가는 참조를 그대로 돌려주므로 `(q?.fn)()`의 this는 유지되고, AssignmentTargetType도 안쪽 식을 따르므로 `(a?.b) = 1`은 여전히 SyntaxError다.
- early error와 문법 불일치는 소스를 읽는 단계에서 정해진다. 그래서 `new` 생성자 식 안의 `?.`(문법에 없음)와 옵셔널 체인 뒤 템플릿(생성 규칙은 있지만 early error)은 둘 다 실행 전 SyntaxError다. 생성 규칙을 둔 이유는 ASI가 두 문장으로 나누는 것을 막기 위해서다(명세 Note).
- typeof의 특례는 피연산자가 해석할 수 없는 참조일 때만 적용된다. `typeof notDeclared?.x`는 피연산자가 OptionalExpression이고, 그 평가 안의 GetValue가 먼저 ReferenceError를 던진다.

#### 확인 질문
1. `a`가 null일 때 `a?.b.c(key())`에서는 key가 불리지 않는데, `a?.b + key()`에서는 왜 불리는가?
   <details><summary>답</summary>OptionalExpression이 건너뛰는 것은 `?.` 뒤에 이어지는 OptionalChain(`.`·`[]`·`()`)뿐이다. `+`의 오른쪽 피연산자는 체인이 아니라서 평가된다. 예제 1 둘째 줄 `undefinedx 1`, 모델 C(식 전체를 건너뜀)가 이 줄과 다르다(계획 2절, content.mdx "체인은 이어지는…" 문단).</details>
2. 괄호로 감싸면 `new (a?.b)()`는 SyntaxError가 아닌데, 이것을 "괄호로 감싸면 new에 써도 된다"고 하면 왜 틀리는가?
   <details><summary>답</summary>괄호는 문법 검사만 통과시킨다. `a`가 null이면 괄호 안이 undefined이고, undefined는 생성자가 아니라서 실행할 때 TypeError다(확인용 코드 3, 변경 이력 Opus M1).</details>
3. 예제 4는 왜 "Function 생성자가 바깥 strict를 물려받지 않아서" 결과가 같다고 쓰면 안 되었나?
   <details><summary>답</summary>그 사실 자체는 맞지만, 물려받았다면 결과가 달라졌을 것처럼 읽힌다. 실제로는 아홉 본문 첫 줄에 `'use strict';`를 넣어 컴파일해도 결과가 같아서, 이 문법 규칙들은 strict mode와 무관하다(확인용 코드 5, 사용자 검토 1차 ③).</details>
4. 예제에 없는 주장을 예제로 추가하지 않고 확인용 코드로 보인 이유와, 그것이 정확성을 어떻게 보장하나?
   <details><summary>답</summary>예제를 바꾸면 퀴즈 선택지·오답 모델의 출력·○× 표기·결과 표가 모두 바뀐다. 확인용 코드는 concept.test.ts '본문의 확인용 코드' describe에서 sloppy·strict 양쪽으로 실행하고, 본문 문장도 단언한다. 그래서 주장과 실행 결과가 어긋나면 `npm test`가 실패한다.</details>
5. `typeof notDeclared`는 'undefined'인데 `typeof notDeclared?.x`는 왜 ReferenceError인가?
   <details><summary>답</summary>typeof의 특례는 피연산자가 해석할 수 없는 참조일 때만 적용된다. `notDeclared?.x`는 OptionalExpression이고, 그 평가가 왼쪽 이름에 GetValue를 하다가 먼저 ReferenceError를 던진다. 모델 B(typeof를 붙이면 오류 없음)가 예제 5 둘째 줄과 다르다(content.mdx delete·typeof 절).</details>

