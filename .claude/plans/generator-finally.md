# 제너레이터의 finally(generator-finally) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-15
- 기준: `main` @ `30033b3`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "제너레이터의 finally: finally에서 yield하면 return()은 왜 바로 끝나지 않을까"가 학습 순서 110번째(전체 118개)로 추가됩니다. 앞은 "제너레이터", 뒤는 "yield*"입니다.
- 페이지가 실행 결과로 보이는 것
  - try 블록 안에서 멈춘 제너레이터에 return('중단')을 부르면 finally가 실행됩니다. finally 안에 yield가 있으면 return()은 끝나지 않고 그 yield의 값을 done: false로 돌려줍니다.
  - 다음 next()에서 finally의 나머지가 실행되고, 그제야 '중단'이 done: true로 나옵니다.
  - finally 안의 yield에 next('V')로 값을 넘겨도 마지막에 나오는 값은 여전히 return()의 인수('x')입니다.
  - finally가 return하면 그 값이, throw하면 그 예외가 return()의 인수를 대신합니다(예제처럼 그 try 문 바깥에 다른 try 문이 없을 때).
  - finally의 yield에서 멈춘 동안 return()을 다시 부르면 그 yield 자리에서 새 return이 일어나, 예제에서는 finally의 나머지를 건너뛰고 새 인수로 끝납니다.
  - for...of에서 break했는데 finally 안의 yield에서 멈추면, 그 값은 버려지고 finally의 나머지는 실행되지 않은 채 제너레이터가 멈춰 남습니다. finally에 yield가 없거나 멈춘 yield가 try 밖이면 break 뒤 제너레이터는 끝납니다.
- 예제 8개(예측 퀴즈는 예제 1~5에 하나씩 5개), 결과 표와 경우별 비교 표, 흔한 오해 4개를 둡니다.
- "제너레이터" 페이지에서 "finally 안에서 yield·return하는 경우는 다루지 않는다"는 문장 세 곳이 새 페이지를 가리키게 바뀝니다.
- 110번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 페이지 본문과 예제, 사이트 공통 화면. "yield*" 페이지에 이미 있는 "finally 안 yield" 확인용 문장도 그대로 둡니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/generator-finally`로 정했습니다.
- 학습 순서는 로드맵에서 확정한 대로 "제너레이터" 바로 뒤로 둡니다. 그런데 이 자리는 "try/catch/finally" 개념(에러 처리 장)보다 앞입니다. 그래서 "finally가 return·throw로 끝나면 앞선 return을 대신한다"는 규칙은 이 페이지에 필요한 만큼만 한 문단으로 쓰고, 자세한 규칙은 그 페이지 링크로 넘깁니다. 대안은 순서를 "try/catch/finally" 뒤로 옮기는 것입니다. 그러면 이 규칙을 전제로 쓸 수 있지만 제너레이터 주제끼리 떨어집니다.
- 시뮬레이터 없이 표와 퀴즈로 만듭니다. 로드맵에는 "표 + 퀴즈 또는 시뮬레이터"로 적혀 있었습니다. 예제마다 출력 줄이 4~5줄이라 순서를 출력으로 충분히 보일 수 있습니다.
- 로드맵에 없던 세 가지를 넣었습니다. 실행해 보니 오해가 생기기 쉬운 지점이라서입니다.
  - finally의 yield에서 멈춘 동안 return()을 다시 부르는 경우(예제 4)
  - 같은 때 throw()를 부르는 경우(비교 표 한 행)
  - break 뒤 finally의 나머지가 실행되지 않고 제너레이터가 멈춘 채 남는 점(예제 5)
- for...of에서 break할 때 finally가 throw하면 그 예외는 break 문이 아니라 for...of 문 전체에서 나갑니다. 그래서 루프 본문 안에서 break를 try로 감싸도 잡히지 않습니다. 이 점은 예제 7로 보입니다(외부 검토 뒤 확인용 코드에서 예제로 올림).
- "완료"(return 완료·정상 완료)라는 말은 앞 순서 페이지 "표현식과 문"이 소개한 용어라서 그 페이지를 링크하고 그대로 씁니다.
- 예외 값은 Error가 아니라 문자열로 던집니다. 에러 객체 개념이 뒤 순서라서입니다.
- 다음은 다루지 않는다고 밝히기만 합니다.
  - async 제너레이터의 finally
  - yield*로 위임하는 중에 부른 return()(yield* 페이지가 다룸)
  - for...of 본문에서 예외가 나서 닫힐 때의 처리
  - finally가 break·continue로 끝나는 경우, 그 try 문 바깥에 다른 try 문이 있는 경우(결과가 달라짐. 규칙은 "try/catch/finally" 페이지로 넘김)

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "멈춘 동안 return 값을 어디에 기억하나"를 엔진 내부처럼 쓰지 않아야 합니다. 명세가 말하는 것은 "try 문이 블록의 완료를 받은 뒤 finally를 평가하다가 yield에서 멈추고, 재개되면 그 평가를 이어 간다"까지입니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 5개와 페이지 정보, 표에 들어갈 값을 만듭니다.
2. 본문 — 설명, 퀴즈, 표, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표 값, 금지 표현, 링크를 실행으로 검사합니다.
4. 순위·등록 — 학습 순서 번호와 사이트 전체 테스트의 고정값을 갱신합니다.
5. 연결 — "제너레이터" 페이지의 미룸 문장을 새 페이지로 연결합니다.
6. 전체 검증과 브라우저 확인.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 서술 정확성과 장 순서 위험이 큼)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 12의 5번(`.claude/plans/concept-roadmap-extras-12.md:29`, `:48`, "계획 때 확인할 것" 5번 `:69-72`)을 새 개념 페이지로 쓴다.
  - 명세의 GeneratorResumeAbrupt(return completion을 멈춘 yield 자리에 넣음), try 문의 finally 규칙(finally의 결과가 정상이 아니면 그것이 결과), IteratorClose(return의 결과가 객체인지만 확인)로 설명한다.
  - `generator`의 `return()`·`break` 설명과 `error-handling`의 "finally의 return이 앞선 return을 덮는다"를 링크하고 다시 설명하지 않는다(error-handling은 뒤 순서라 규칙 요약 한 문단 + 링크, 0번).
  - 시뮬레이터: 두지 않는다(0번).
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외: async 제너레이터, yield* 위임 중의 return()·throw() 전달, for...of 본문 예외로 닫힐 때(IteratorClose의 throw completion 분기), throw()로 재개된 예외가 finally를 지나는 일반 경우(비교 표의 "finally의 yield에서 멈춘 동안 throw" 한 행만 예외), 시작 전·completed 상태의 return()(generator 예제 5가 다룸, 링크만).

## 2. 사실과 추정
### 사실
- 명세(초안 tc39.es/ecma262 multipage — `control-abstraction-objects.html`, `ecmascript-language-statements-and-declarations.html`, `abstract-operations.html`(사본 draft-ao.html), ES2026 단일 페이지, 2026-12-15 받은 HTML, 사본 `/private/tmp/claude-502/s/772224708651/scratchpad/spec/`)
  - `%GeneratorPrototype%.return(value)`(`sec-generator.prototype.return`): ReturnCompletion(value)로 GeneratorResumeAbrupt를 부른다.
  - GeneratorResumeAbrupt(`sec-generatorresumeabrupt`): suspended-start면 completed로 바꾸고, completed면 return completion일 때 "Return CreateIteratorResultObject(abruptCompletion.[[Value]], true)"(두 판에 글자 그대로). suspended-yield면 executing으로 바꾸고 멈춘 평가를 abruptCompletion을 결과로 해서 재개한다. 초안은 RunSuspendedContext, ES2026은 "Resume the suspended evaluation of genContext using abruptCompletion as the result of the operation that suspended it"로 서술 방식이 다르다(매개변수 이름도 gen/generator로 다름) → 이 절의 문장은 인용하지 않고 풀어 쓴다.
  - GeneratorYield(`sec-generatoryield`): 상태를 suspended-yield로 바꾸고 호출한 쪽에 결과 객체를 돌려준다(초안 RunCallerContext, ES2026 서술형). 문장 "Set gen.[[GeneratorState]] to suspended-yield."는 변수 이름이 판마다 달라(gen/generator) 인용하지 않는다.
  - GeneratorStart(`sec-generatorstart`): 본문 평가가 return completion으로 끝나면 그 값으로 CreateIteratorResultObject(resultValue, true), throw면 그 예외를 돌려주고, 어느 쪽이든 completed가 된다.
  - TryStatement : try Block Finally(`sec-try-statement-runtime-semantics-evaluation`): 초안 "Let finallyResult be Completion(Evaluation of Finally). If finallyResult is a normal completion, set finallyResult to blockResult.", ES2026 "Let F be … If F is a normal completion, set F to B." → 변수 이름이 달라 인용하지 않고 풀어 쓴다.
  - 실행 컨텍스트의 code evaluation state: "Any state needed to perform, suspend, and resume evaluation of the code associated with this execution context."(ES2026 확인)
  - IteratorClose(`sec-iteratorclose`): GetMethod(iterator, "return") → Call(return, iterator)(인수 없음) → completion이 throw면 completion을 돌려줌 → innerResult가 throw면 그것을 돌려줌 → "If innerResult.[[Value]] is not an Object, throw a TypeError exception."(두 판에 글자 그대로) → completion을 돌려줌. 즉 결과 객체의 value·done은 보지 않는다.
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, `'use strict';` 접두에도 모두 같음, 스크래치패드 `gf/ex/*.js`, `gf/p1.js`, `gf/p2.js`, `gf/models.mjs`, `gf/models2.mjs`)
  - 부록 예제 5개와 오답 모델 13개 출력(부록).
  - 탐침(`p1.js`, `p2.js`)
    - finally에 yield 두 개: `return('x')` → f1 false, next → f2 false, next → x true, next → done true
    - finally의 yield에서 멈춘 동안 `throw(T)` → T를 던지고 그 뒤 next는 `{"done":true}`
    - 정상 흐름(return() 없이 next만): 1 false → f false → undefined true(finally의 yield는 정상 완료 흐름에서도 값을 내보냄)
    - 배열 디스트럭처링 `var [q] = it2`: q는 'a', finally의 'fs'만 기록되고 'fe'는 기록되지 않음, 이어서 `it2.next()`가 `{"done":true}`이고 'fe'가 기록됨
    - for...of 본문에서 throw(finally에 yield 있음) → 본문 예외가 바깥으로 나감
    - finally가 throw하는 제너레이터를 for...of에서 break → for...of 문이 finally의 예외로 끝남(`break got mfin`). 본문에서 break를 try...catch로 감싸도 안쪽 catch는 실행되지 않고 바깥 catch가 잡음(`v1.js`: `for 바깥 catch 정리 실패`). 본문이 throw하면 본문 예외가 이김(`body throw got body2`)
    - 일반화 반례(Critic 탐침 `gf/critic/probe1.js`·`probe2.js`, 메인이 `gf/v1.js`로 재현)
      - finally가 `break L`로 끝남: return('x') → try 뒤 코드가 실행되어 `next false`, 그다음 `undefined true`
      - 안쪽 finally가 throw하고 바깥 try...catch가 잡음: return('x') → `caught e false`, 그다음 `more false`
      - 안쪽 finally의 yield 뒤 바깥 finally가 `return 'outer'`: return('x') → `f false`, 그다음 `outer true`
      - 멈춘 yield가 try 밖(yield 0에서 break): 뒤 next → `undefined true`, finally 안 찍힘
      - finally 안에 중첩 try...finally(yield 'f1b'): 두 번째 return('y') → `f1b false`, 그다음 `y true`
      - IteratorClose가 결과의 value·done을 읽지 않음: getter 기록 `[]`(probe1 I)
- 기존 서술(겹침)
  - `app/concepts/generator/content.mdx:76` 끝 두 문장: "단, `finally` 블록 안에서 다시 `yield`하거나 `return`하면 `return()`의 결과가 인수와 `true`가 아닐 수 있고 제너레이터가 completed가 되지 않을 수도 있습니다. 이 경우는 이 페이지의 범위 밖입니다."
  - `app/concepts/generator/content.mdx:104`: "`finally` 안에서 다시 `yield`하거나 `return`하는 경우, `GeneratorFunction` 생성자, Iterator helpers도 다루지 않습니다."
  - `app/concepts/generator/meta.ts` simplifications 7번째: "finally 블록 안에서 다시 yield하거나 return하는 경우는 다루지 않습니다. 이때는 return()의 결과가 인수와 true가 아닐 수 있고 제너레이터가 completed가 되지 않을 수도 있습니다."
  - generator goals 4번째의 "(finally 블록 안에서 다시 yield하거나 return하지 않는 경우)"와 결과 표 `content.mdx:471`·`:498`의 "finally 안에서 yield·return하지 않는 경우"는 조건 표시라 그대로 둔다. generator concept.test는 이 문장들을 고정하지 않는다(grep 확인).
  - generator 예제 5 `return-finally.js`(finally에 yield 없는 return(), 시작 전·completed의 return()), 예제 7 `break-finally.js`(break가 finally를 실행).
  - `app/concepts/yield-star/content.mdx:51`·`:311`: yield* 바깥 finally의 yield 확인용 코드(`{"value":"f","done":false}` 뒤 `{"value":"x","done":true}`). 미룸 문장이 아니라 바꾸지 않는다.
  - `app/concepts/iterable-for-of/content.mdx:42`: break가 IteratorClose로 return을 부르고, return이 돌려준 값이 객체가 아니면 TypeError.
  - `app/concepts/error-handling`(order 470, 뒤 순서) `content.mdx:16-25` "finally가 try 문의 결과를 정하는 규칙", 예제 2 `finally-return.js`, `content.mdx:14` "try 블록 안에서 멈춘 제너레이터가 재개되지 않으면 finally는 실행되지 않습니다".
  - async-generator(475)는 finally 안의 yield를 다루지 않는다(본문 grep). 링크하지 않는다(yield-star 교훈: 대상이 다루지 않는 하위 주제는 개념 이름으로도 가리키지 않음).
- 순서(order): generator 450(109번째), yield-star 455(110번째), json 420·iterable-for-of 310·spread-destructuring 320은 앞, error-handling 470·error-objects 471·async-generator 475는 뒤.
- 순위와 고정값: 새 순위 110 / 118.
  - navigation.spec: generator 블록(`tests/e2e/navigation.spec.ts:1315-1327`, 109)의 다음 href `YIELD_STAR_PATH` → 새 경로, yield-star 블록(`:1329-`, 110→111)의 이전 href `'/concepts/generator'` → 새 경로. 그 사이에 새 블록(110, 이전 generator, 다음 yield-star) 추가. 110 이상 순위 +1.
  - '객체' 순위 배열(`navigation.spec.ts:149-175`)에서 110 이상인 값은 '113' 하나 → '114'. 개수 25 그대로(새 페이지의 title·summary·tags에 '객체'를 넣지 않는다. '객체' 검색은 title·summary·tags만 본다 `app/lib/concepts.ts:91-99`).
  - 117 고정 위치: navigation.spec 127·135('117번째')·199행과 pager 행 전부, responsive.spec 2510행, `app/lib/concepts.test.ts:104,111,112`, `app/components/concept/ConceptPager.test.tsx:18,28`.
  - helpers.ts에 `GENERATOR_FINALLY_PATH` 추가(GENERATOR_PATH `tests/e2e/helpers.ts:141` 근처). a11y.spec·responsive.spec에 새 페이지 케이스, build-output.test에 describe 추가, docs/content-guide.md e2e 등록 목록에 slug 추가(30033b3과 같은 패턴).
- 선례: 30033b3(regexp-lookaround)과 같은 종류의 변경. firstProseLine 검사(test:build)는 첫 문단에 `function*`·`yield*` 같은 별표를 허용하지 않는다(yield-star 교훈).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/generator-finally/`(examples 5개, meta.ts, route.tsx, tables.ts)
- 현재: 없음
- 변경
  - examples: 부록 원문 그대로(원본 `/private/tmp/claude-502/s/772224708651/scratchpad/gf/ex/`의 finally-yield.js·next-in-finally.js·finally-override.js·return-again.js·break-finally-yield.js, `cp`).
  - meta: slug `generator-finally`, category `execution`(generator·yield-star와 같음), order 452, reviewedAt null
    - title: "제너레이터의 finally: finally에서 yield하면 return()은 왜 바로 끝나지 않을까"
    - summary(157자, '객체' 없음): "return()이 try 안의 yield에서 재개되면 finally가 실행됩니다. finally 안의 yield는 그 값을 return()의 결과로 내보내며 다시 멈추고, 인수는 finally가 정상으로 끝나야 나오며 finally의 return·throw는 그 인수를 대신합니다."
    - tags('객체' 없음): '제너레이터', 'finally', 'return()', 'yield', 'try...finally', 'GeneratorResumeAbrupt', 'IteratorClose', 'break', 'suspended-yield'
    - goals(백틱 없음) 5개
      1. return()이 멈춘 yield 자리에서 return이 일어난 것처럼 재개하므로, 그 yield를 감싼 finally가 실행되고 finally 안의 yield가 다시 제너레이터를 멈춰 return()이 그 값과 false를 돌려준다는 것을 설명할 수 있다.
      2. finally가 정상으로 끝나야 return()의 인수가 done: true로 나오고, 그 사이 next에 넘긴 인수는 그 값을 바꾸지 않는다는 것을 예측할 수 있다.
      3. 그 try 문 바깥에 다른 try 문이 없을 때, finally가 return이나 throw로 끝나면 그 값이나 예외가 return()의 인수를 대신하고 제너레이터가 completed가 된다는 것을 예측할 수 있다.
      4. finally의 yield에서 멈춘 동안 다시 부른 return()은 그 yield 자리에서 새 return으로 재개된다는 것을 설명할 수 있다.
      5. for...of의 break가 부른 return()이 finally의 yield에서 멈추면 IteratorClose는 결과가 객체인지만 보고 그 값을 버리며, finally의 나머지는 누군가 다음 next를 부를 때까지 실행되지 않는다는 것을 설명할 수 있다.
    - prerequisites: { label: '제너레이터', slug: 'generator' }, { label: '이터러블과 for...of', slug: 'iterable-for-of' }
    - related: generator, iterable-for-of, expressions-statements, error-handling, yield-star, error-objects
    - examples: finally-yield ['정리 시작', '정리 중 false', '정리 끝', '중단 true', 'undefined true'], next-in-finally ['f1 false', 'a = V', 'f2 false', 'x true'], finally-override ['덮음 true', '잡음: 정리 실패', 'undefined true'], return-again ['f1 false', 'y true', 'undefined true'], break-finally-yield ['받음 1', '정리 시작', '루프 뒤', '정리 끝', 'undefined true']
    - simplifications(평문, 백틱 없음) 6개
      1. 실행: Node 24 vm 스크립트, 'use strict'를 붙여도 출력이 같다. console은 호스트 API다.
      2. try...finally 문이 결과를 정하는 규칙(finally가 정상으로 끝나면 앞선 완료, 아니면 finally의 완료)은 try/catch/finally 개념에서 다룬다. 이 페이지는 제너레이터의 return()에 필요한 만큼만 쓴다. 예제 3은 try...catch로 예외를 잡고 문자열을 던진다(에러 객체는 에러 객체 개념). → error-handling, error-objects
      3. yield*로 위임하는 중에 부른 return()·throw()가 안쪽으로 전달되는 동작은 yield* 개념에서 다룬다. → yield-star
      4. 다루지 않음: async 제너레이터의 finally, for...of 본문에서 예외가 나서 이터레이터를 닫을 때의 처리, throw()로 재개된 예외가 finally를 지나가는 일반 경우(비교 표의 한 행만 다룬다). finally가 break·continue로 끝나거나 그 try 문 바깥에 다른 try 문이 있으면 return()의 결과가 달라지며(앞선 return 완료가 버려지거나 바깥 catch·finally가 다시 결과를 정함), 이 규칙은 try/catch/finally 개념에서 다룬다.
      5. 명세: 링크는 현재 초안이다. GeneratorResumeAbrupt·GeneratorYield·try 문의 단계는 판마다 서술 방식과 변수 이름이 달라 풀어 쓰고, 인용은 두 판에 글자가 같은 문장만 쓴다.
      6. 명세는 finally의 yield에서 멈춘 동안의 앞선 return 완료를 try 문 평가 안의 알고리즘 변수로 설명하고, 멈춘 평가를 이어 가는 데 필요한 상태는 실행 컨텍스트의 코드 평가 상태라고만 한다(엔진이 어떤 형태로 두는지는 정하지 않는다). 이 페이지는 멈춘 finally 평가가 재개되어 이어진다는 것만 쓴다.
    - references: Generator.prototype.return(`sec-generator.prototype.return`), GeneratorResumeAbrupt(`sec-generatorresumeabrupt`), GeneratorYield(`sec-generatoryield`), GeneratorStart(`sec-generatorstart`), The try Statement Runtime Semantics: Evaluation(`sec-try-statement-runtime-semantics-evaluation`), IteratorClose(`sec-iteratorclose`), MDN en-US Generator.prototype.return(구현 때 curl로 200 확인)
  - tables.ts
    - resultRows 5행: 첫 칸 `예제 N: <제목>`(본문 `### 예제 N: …` 제목과 같음), 결과 칸은 expectedOutput을 ` / `로 이은 값. 본문은 `{resultRows.map((row) => (`로 그리므로 `tests/result-tables.test.ts`가 대조하지 않고 concept.test가 검사한다(3단계).
    - compareRows 6행(finally 블록 / return('x')의 결과 / 그다음 next()의 결과). 칸은 평문, 백틱 없음.
      1. 비어 있음(정상으로 끝남): x true / undefined true
      2. yield 'f'가 있음: f false / x true
      3. return 'o'로 끝남: o true / undefined true
      4. throw 'e'로 끝남: return()이 e를 던짐 / undefined true
      5. yield 'f'에서 멈춘 뒤 return('y')를 다시 부름: (두 번째 return의 결과) y true / undefined true
      6. yield 'f'에서 멈춘 뒤 throw('T')를 부름: (throw의 결과) T를 던짐 / undefined true
    - 비교 표는 rows.map으로 그리므로 result-tables가 대조하지 않는다. concept.test가 행마다 대응 코드를 실행해 대조한다(3단계).
- 이유: 기존 개념 폴더 패턴(30033b3과 같다). 출력 형식 `value + ' ' + done`은 generator 예제와 같게 맞춰 undefined를 그대로 보인다(JSON.stringify는 undefined value를 지워 `{"done":true}`가 되어 비교가 어려움). 예외는 문자열(error-objects 471이 뒤 순서). 예제는 앞 순서 문법만 쓴다(function*, try...finally, try...catch(generator 예제 6 선례), for...of, var).
- 주의사항: examples는 포맷하지 않는다. simplifications가 개념 이름으로 가리키는 페이지(try/catch/finally, 에러 객체, yield*)는 AGENTS.md 규칙대로 related에 넣는다.
- 완료 조건: `npx vitest run tests/examples.test.ts`에서 generator-finally 예제 5개 통과, 예제가 원본과 `cmp` 일치, summary 160자 이하·'객체' 없음(node로 글자 수 출력).

### 2. 본문
- 대상: `app/concepts/generator-finally/content.mdx`
- 변경: 필수 h2(동작 원리/예제/결과와 이유). 완료(정상 완료·return 완료·throw 완료)는 축 1에서 [표현식과 문](/concepts/expressions-statements)을 링크하고 한 문장으로 다시 정의한다(앞 순서 페이지 용어). 첫 문단에 `function*`·`yield*` 같은 별표를 쓰지 않는다. 첫 문단은 질문으로 시작하고 전제 링크([제너레이터](/concepts/generator), [이터러블과 for...of](/concepts/iterable-for-of))와 실행 환경(Node vm, console은 호스트 API)을 밝힌다. 동작 원리 h3 5개(제목에 `{`·`}` 없음)
  1. **return()은 멈춘 yield 자리에서 return으로 재개한다**: GeneratorResumeAbrupt가 suspended-yield인 제너레이터를 executing으로 바꾸고, 멈춘 yield 자리에서 return이 일어난 것처럼 재개한다([제너레이터](/concepts/generator) 예제 5 링크, 다시 설명하지 않음). 이 return은 그 yield를 감싼 try 문을 빠져나가므로 finally 블록이 평가된다. finally 블록도 보통 코드라 그 안에 yield가 있으면 그 자리에서 다시 멈출 수 있다.
  2. **finally 안의 yield는 return()의 결과가 된다**: finally 안의 yield는 GeneratorYield로 상태를 suspended-yield로 바꾸고 결과 `{ value: '정리 중', done: false }`를 return()을 부른 쪽에 돌려준다. 그래서 return()의 결과가 인수와 true가 아니다(예제 1 2번 줄). 제너레이터는 completed가 아니라 finally 안에서 멈춰 있다. 다음 next()로 재개되면 finally의 나머지(정리 끝)가 실행되고, finally가 정상으로 끝나면 try 문은 앞서 블록이 받은 return 완료를 결과로 삼는다. 이 return이 본문을 끝내 GeneratorStart가 그 값으로 `중단 true`를 만든다. try 문의 이 규칙(finally가 정상이면 앞선 완료)은 [try/catch/finally](/concepts/error-handling)에서 다루는 규칙의 한 경우라고 밝힌다(뒤 순서 링크). 멈춘 동안 finally 안의 yield에 next('V')로 값을 주면 그 yield 식의 값이 'V'가 될 뿐, 앞선 return 완료는 바뀌지 않는다(예제 2). 명세는 앞선 완료를 try 문 평가의 알고리즘 변수로 설명할 뿐이고, 엔진이 그 완료를 어디에 두는지는 쓰지 않는다(단순화 6).
  3. **finally가 return이나 throw로 끝나면 인수를 대신한다**: finally의 완료가 정상이 아니면 그 완료가 try 문의 결과이고 앞선 return 완료는 버려진다(규칙 한 문장 + error-handling 링크). 예제 3처럼 그 try 문 바깥에 다른 try 문이 없으면 이 완료가 곧 본문의 끝이다: finally의 `return '덮음'`이면 return()은 `덮음 true`, finally의 `throw '정리 실패'`면 return()이 그 예외를 던지고 어느 쪽이든 제너레이터는 completed. 한 문장으로 경계를 밝힌다: finally가 break·continue로 끝나거나 바깥에 다른 try 문이 있으면 결과가 달라지며 이 페이지는 다루지 않는다(단순화 4, error-handling 링크).
  4. **finally에서 멈춘 동안 다시 부른 return()과 throw()**: finally의 yield에서 멈춘 상태도 suspended-yield라서 return('y')는 그 yield 자리에서 새 return으로 재개된다. 예제 4에서는 이 return이 finally 블록의 완료가 되어 앞선 return 완료('x')를 대신하고, 그 yield 뒤의 문장(f1 뒤, yield 'f2')은 실행되지 않는다. "예제 4에서는"으로 한정한다(finally 안에 다시 try...finally가 있으면 그 finally가 또 실행된다 — 일반화 금지). throw('T')도 같은 자리에서 예외로 재개되어 T를 던진다(비교 표 6행).
  5. **break가 부른 return()이 finally에서 멈추면**: for...of의 break는 IteratorClose로 인수 없이 return()을 부른다([이터러블과 for...of](/concepts/iterable-for-of) 링크). 인용 "If innerResult.[[Value]] is not an Object, throw a TypeError exception." → 결과가 객체인지만 보고 value와 done은 보지 않는다. 그래서 finally가 내보낸 '정리 중'은 버려지고 루프는 끝난다. 제너레이터는 finally의 yield에서 멈춘 채 남으므로 '정리 끝'은 찍히지 않고, 누군가 그 제너레이터에 next()를 부를 때 실행된다(예제 5. 인수 없는 return()이라 마지막 값은 undefined). 배열 디스트럭처링도 같은 닫기를 거친다는 확인용 코드 한 문장(`var [q] = it2` 같은 코드 원문을 문장에 적고 "예제 5와 다른 코드"라고 밝힌다, yield-star 교훈). 확인용 코드: finally가 `throw '정리 실패'`인 제너레이터를 for...of에서 break하면 IteratorClose가 return()의 throw 완료를 돌려주므로 for...of 문이 그 예외로 끝난다. 루프 본문에서 break를 try...catch로 감싸도(`try { break; } catch (e) { … }`) 그 catch는 실행되지 않고 for...of 바깥의 catch가 잡는다(코드 원문을 문장에 적는다). 같은 축에서 한 문장으로 경계를 밝힌다: 멈춘 yield가 try 밖이거나 finally에 yield가 없으면 break 뒤 제너레이터는 completed다([제너레이터](/concepts/generator) 예제 7).
- 비교 표는 축 4 끝(h3 아님): finally 블록 / return('x')의 결과 / 그다음 next()의 결과. 표 아래 한 문장: 5·6행의 결과 칸은 첫 return('x')(f false) 뒤에 부른 두 번째 호출의 결과이고, 모든 행은 그 try 문 바깥에 다른 try 문이 없는 경우다.
- "이 페이지가 다루지 않는 것" h3: async 제너레이터, yield* 위임 중의 return()([yield*](/concepts/yield-star)), for...of 본문 예외로 닫힐 때, 시작 전·completed의 return()은 [제너레이터](/concepts/generator) 예제 5. 명세 판 차이 문장.
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행"), 출력 형식이 `value + ' ' + done`이라는 것.
- 퀴즈 5개(PredictQuiz, 정답 위치 1·0·2·3·1): 부록. 선택지 문자열은 오답 모델 출력을 ', '로 이은 값과 같아야 한다(3단계가 대조).
- 결과와 이유: 결과 표(resultRows) + 예제별 설명 + 흔한 오해 4개
  1. "return()은 항상 바로 끝난다" → finally 안의 yield가 있으면 그 값과 false(예제 1)
  2. "finally 안 yield의 값이 return()의 마지막 값이 된다" → 예제처럼 finally가 정상으로 끝나면 마지막 값은 return()의 인수이고, finally가 return·throw로 끝나면 그 값이나 예외다(예제 1·3, 바깥 try 없음 조건 명시)
  3. "finally는 시작하면 끝까지 실행된다" → 다시 부른 return()이나 break 뒤에는 나머지가 실행되지 않을 수 있다(예제 4·5)
  4. "finally 안에 yield가 있어도 break하면 제너레이터는 끝난다" → break가 부른 return()이 finally 안의 yield에서 멈추면 제너레이터는 그 자리에 멈춰 남는다(예제 5)
- 이유: 30033b3의 본문 구조(축별 h3, 비교 표, 다루지 않는 것, 예제, 결과와 이유, 흔한 오해)를 따른다.
- 주의사항
  - "기억한다/저장한다" 같은 엔진 구현 서술 금지(단순화 6). "멈춘 finally 평가가 이어진다"로 쓴다.
  - 위 축들의 결과 문장은 "그 try 문 바깥에 다른 try 문이 없고 finally가 break·continue로 끝나지 않을 때"를 전제로 한다. 이 전제를 축 3에 한 번 밝히고 goals 3·흔한 오해 2에도 붙인다.
  - "finally 안 yield가 있으면 completed가 되지 않는다"를 일반화하지 않는다: finally가 그 뒤 정상으로 끝나면 completed가 된다(예제 1 4번 줄). "return()을 부른 직후에는"으로 한정.
  - 확인용 코드 문장은 바로 앞 예제 코드로 읽히므로 다른 코드면 원문을 문장에 적는다.
  - error-handling(470)은 뒤 순서다. 그 페이지가 다루는 규칙은 "~에서 다룹니다"로 링크하고 이 페이지에서 결과에 필요한 한 경우만 쓴다.
  - 표 칸에 `<` 쓰지 않음, `<th>` 한 줄, Prettier 통과.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, 동작 원리의 h3 목록이 위 5개 + "이 페이지가 다루지 않는 것"(6개)과 일치(비교 표는 축 4 안).

### 3. 개념 테스트
- 대상: `app/concepts/generator-finally/concept.test.ts`
- 변경(regexp-lookaround/array-join concept.test 패턴)
  - 예제 출력: 각 예제를 runExample로 실행해 expectedOutput과 같고, `'use strict';` 접두에도 같음.
  - 결과 표: regexp-lookaround concept.test의 "결과 표" describe와 같게 — `import { compareRows, resultRows } from './tables'`와 `{resultRows.map((row) => (`가 본문에 있음, region aria-label "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 행 5개, `row.output === expectedOutput.join(' / ')`, `### ${row.example}` 제목이 본문에 있음, 백틱 없음.
  - 오답 모델: 부록의 치환을 적용해 실행한 출력이 부록의 모델 출력과 같고(strict 접두에도 같음) 실제 출력과 다른 줄이 있음. 판정은 regexp-lookaround의 matrixOf처럼 출력 줄마다 ○/×(정답 줄과 같으면 ○)로 모델마다 단언한다. 본문 "결과와 이유"의 예제별 설명이 모델마다 이름·출력·○× 문자열을 적고, 테스트가 그 문장을 본문에서 찾는다(regexp-lookaround concept.test 207~275행 패턴). 5B는 새 제너레이터의 시작 전 return()으로 "completed라면"의 출력을 흉내 낸 것이라고 본문 모델 문장에 밝힌다.
  - 퀴즈: content.mdx의 PredictQuiz 선택지가 [실제 출력, 모델 출력들]을 ', '로 이은 문자열 집합과 같고, answer가 실제 출력의 위치.
  - 비교 표: `{compareRows.map((row) => (`와 region aria-label "비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 머리글 3개(finally 블록 / return('x')의 결과 / 그다음 next()의 결과), 행 6개, 백틱 없음. 각 행을 대응 코드로 실행해 칸 값과 대조(행 1~6의 코드는 부록 "비교 표 코드").
  - 확인용 코드: 축 5의 디스트럭처링 문장, break+finally throw 문장(본문 안 try로 감싼 break 포함 — `for 바깥 catch` 쪽만 실행됨), 경계 문장(멈춘 yield가 try 밖이면 break 뒤 next가 `undefined true`이고 finally가 찍히지 않음)의 코드를 runExample로 실행해 문장 속 값과 대조.
  - 금지 표현(최소 목록, 금지 이유를 주석으로): 본문·meta 문자열에 '기억', '저장'(엔진 구현 서술), 'break 자리에서'(예외는 for...of 문에서 나감), '항상'(이 페이지 결과는 모두 조건부)이 없음.
  - 링크: 본문 내부 링크가 generator·iterable-for-of·expressions-statements·error-handling·yield-star만 가리키고, simplifications의 개념 이름(try/catch/finally, 에러 객체, yield*)이 related와 대응.
  - 명세 인용: 인용 문장 1개("If innerResult.[[Value]] is not an Object, throw a TypeError exception.")가 본문에 글자 그대로 있음. GeneratorResumeAbrupt의 completed 분기 문장은 이 페이지의 흐름(suspended-yield)이 아니라서 인용하지 않는다.
- 완료 조건: `npx vitest run app/concepts/generator-finally` 통과, 오답 모델 13개가 모두 실제와 다른 출력.

### 4. 순위·등록
- 대상: `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 변경: 2절 "순위와 고정값"대로. 새 pager 블록(110 / 118, 이전 `/concepts/generator`, 다음 `YIELD_STAR_PATH`), generator 블록 다음 href → `GENERATOR_FINALLY_PATH`, yield-star 블록 이전 href → `GENERATOR_FINALLY_PATH`, 110 이상 순위 +1, 117 → 118, '객체' 배열 '113' → '114'. a11y·responsive·build-output·content-guide는 30033b3과 같은 형태.
- 주의사항: 순위 대조는 숫자뿐 아니라 pager href(이전·다음)까지 확인(regexp-lookaround 교훈).
- 완료 조건: `npx vitest run app/lib app/components` 통과, `npx playwright test tests/e2e/navigation.spec.ts` 통과(4단계 뒤 build 필요하므로 6단계에서 실행해도 됨).

### 5. 연결
- 대상: `app/concepts/generator/content.mdx`, `app/concepts/generator/meta.ts`
- 변경
  - `content.mdx:76` 끝 두 문장 → "단, `finally` 블록 안에서 다시 `yield`하거나 `return`하면 `return()`의 결과가 인수와 `true`가 아닐 수 있고 제너레이터가 completed가 되지 않을 수도 있습니다. 이 경우는 [제너레이터의 finally](/concepts/generator-finally)에서 다룹니다."
  - `content.mdx:104`의 "`finally` 안에서 다시 `yield`하거나 `return`하는 경우, "를 빼고 문장 끝에 "`finally` 안에서 다시 `yield`하거나 `return`하는 경우는 [제너레이터의 finally](/concepts/generator-finally)에서 다룹니다."를 덧붙인다.
  - meta simplifications 7번째 → "finally 블록 안에서 다시 yield하거나 return하는 경우는 제너레이터의 finally 개념에서 다룹니다. 이때는 return()의 결과가 인수와 true가 아닐 수 있고 제너레이터가 completed가 되지 않을 수도 있습니다."
  - related에 'generator-finally' 추가.
- 이유: AGENTS.md 링크 규칙(뒤 페이지가 생기면 미룸 문장을 링크로). generator(450)보다 새 페이지(452)가 뒤라 "다룹니다" 형태.
- 주의사항: goals 4번째·결과 표의 조건 표시는 바꾸지 않는다. "completed가 되지 않을 수도"는 새 페이지 예제 1·5와 맞다(return() 직후 기준). yield-star·error-handling·iterable-for-of는 바꾸지 않는다.
- 완료 조건: `npx vitest run app/concepts/generator tests/content-integrity.test.ts` 통과, `grep -n "범위 밖" app/concepts/generator/content.mdx`에 finally 관련 줄 없음.

### 6. 전체 검증과 브라우저 확인
- 명령: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "generator-finally|제너레이터의 finally|홈 학습 순서 보기"`. 공통 코드는 바꾸지 않으므로 전체 e2e는 하지 않는다(e2e 범위 규칙).
- 브라우저(dev 서버 재시작 후): `/concepts/generator-finally`에서 제목, 퀴즈 5개, 결과 표·비교 표, pager(이전 제너레이터, 다음 yield*)를 확인. `/concepts/generator`의 76행·104행 대응 문장의 새 링크가 새 페이지로 이동하는지 확인.
- 완료 조건: 위 명령 모두 통과, 브라우저 시나리오 확인.

## 4. 검증 방법
- 정적: lint, format:check, typecheck, npm test(예제 L1, result-tables, content-integrity, 개념 테스트), test:build.
- e2e: navigation.spec 전체 + 새 페이지 관련(a11y, responsive, 홈 학습 순서 보기).
- 브라우저: 3절 6단계 시나리오. 회귀: generator 페이지 링크 두 곳과 pager.

## 마무리 때 할 일
- finalize 때 `.claude/plans/concept-roadmap-extras-12.md` 5번 상태를 '완료'로 바꾸고 진행 기록을 더한다(30033b3 선례).

## 5. 추가 개선 후보
- yield-star 51행의 확인용 코드 문장에 새 페이지 링크를 더할지(미룸 문장이 아니라 이번 범위에서 뺌).
- error-handling 14행("멈춘 제너레이터가 재개되지 않으면 finally는 실행되지 않는다")에 새 페이지 예제 5를 가리키는 링크를 더할지.

## 부록

### 예제 (원본 `gf/ex/`)

finally-yield.js
```js
function* task() {
  try {
    yield 1;
  } finally {
    console.log('정리 시작');
    yield '정리 중';
    console.log('정리 끝');
  }
}
var it = task();
it.next();
var r1 = it.return('중단');
console.log(r1.value + ' ' + r1.done);
var r2 = it.next();
console.log(r2.value + ' ' + r2.done);
var r3 = it.next();
console.log(r3.value + ' ' + r3.done);
```
출력: 정리 시작 / 정리 중 false / 정리 끝 / 중단 true / undefined true

next-in-finally.js
```js
function* task() {
  try {
    yield 1;
  } finally {
    var a = yield 'f1';
    console.log('a = ' + a);
    yield 'f2';
  }
}
var it = task();
it.next();
var r1 = it.return('x');
console.log(r1.value + ' ' + r1.done);
var r2 = it.next('V');
console.log(r2.value + ' ' + r2.done);
var r3 = it.next('W');
console.log(r3.value + ' ' + r3.done);
```
출력: f1 false / a = V / f2 false / x true

finally-override.js
```js
function* withReturn() {
  try {
    yield 1;
  } finally {
    return '덮음';
  }
}
var a = withReturn();
a.next();
var r1 = a.return('x');
console.log(r1.value + ' ' + r1.done);
function* withThrow() {
  try {
    yield 1;
  } finally {
    throw '정리 실패';
  }
}
var b = withThrow();
b.next();
try {
  b.return('x');
  console.log('돌아옴');
} catch (e) {
  console.log('잡음: ' + e);
}
var r2 = b.next();
console.log(r2.value + ' ' + r2.done);
```
출력: 덮음 true / 잡음: 정리 실패 / undefined true

return-again.js
```js
function* task() {
  try {
    yield 1;
  } finally {
    yield 'f1';
    console.log('f1 뒤');
    yield 'f2';
  }
}
var it = task();
it.next();
var r1 = it.return('x');
console.log(r1.value + ' ' + r1.done);
var r2 = it.return('y');
console.log(r2.value + ' ' + r2.done);
var r3 = it.next();
console.log(r3.value + ' ' + r3.done);
```
출력: f1 false / y true / undefined true

break-finally-yield.js
```js
function* task() {
  try {
    yield 1;
    yield 2;
  } finally {
    console.log('정리 시작');
    yield '정리 중';
    console.log('정리 끝');
  }
}
var it = task();
for (var v of it) {
  console.log('받음 ' + v);
  break;
}
console.log('루프 뒤');
var r = it.next();
console.log(r.value + ' ' + r.done);
```
출력: 받음 1 / 정리 시작 / 루프 뒤 / 정리 끝 / undefined true

### 오답 모델 (치환 → 출력, Node 24 vm 실행값, 모두 실제와 다름)

| 모델 | 내용 | 예제 | 치환 | 출력 |
| - | - | - | - | - |
| 1A | return()은 finally의 yield에서 멈추지 않는다 | 1 | `yield '정리 중';` → `void '정리 중';` | 정리 시작 / 정리 끝 / 중단 true / undefined true / undefined true |
| 1B | finally 안 yield의 값으로 끝난다 | 1 | `yield '정리 중';` → `return '정리 중';` | 정리 시작 / 정리 중 true / undefined true / undefined true |
| 1C | finally에서 멈추면 return 값이 잊힌다 | 1 | `it.return('중단')` → `it.return()` | 정리 시작 / 정리 중 false / 정리 끝 / undefined true / undefined true |
| 2A | 마지막 next의 인수가 결과 값이 된다 | 2 | `yield 'f2';` → `return yield 'f2';` | f1 false / a = V / f2 false / W true |
| 2B | finally의 첫 yield 값으로 끝난다 | 2 | `var a = yield 'f1';` → `return 'f1';` | f1 true / undefined true / undefined true |
| 3A | finally의 return은 무시된다 | 3 | `return '덮음';` → `'덮음';` | x true / 잡음: 정리 실패 / undefined true |
| 3B | finally의 throw는 return()을 막지 못한다 | 3 | `throw '정리 실패';` → `'정리 실패';` | 덮음 true / 돌아옴 / undefined true |
| 3AB | 3A와 3B 둘 다 | 3 | 3A·3B 치환 모두 | x true / 돌아옴 / undefined true |
| 4A | 다시 부른 return()도 처음 인수로 끝난다 | 4 | `it.return('y')` → `it.return('x')` | f1 false / x true / undefined true |
| 4B | 다시 부른 return()은 finally의 나머지를 이어 실행한다 | 4 | `it.return('y')` → `it.next()` | f1 false / f1 뒤 / f2 false / x true |
| 4C | finally의 나머지 문장을 실행한 뒤 y로 끝난다 | 4 | `it.return('y')` → `it.next()`, `yield 'f2';` → `return 'y';` | f1 false / f1 뒤 / y true / undefined true |
| 5A | break는 finally를 끝까지 실행한 뒤 루프를 나간다 | 5 | `yield '정리 중';` → `void '정리 중';` | 받음 1 / 정리 시작 / 정리 끝 / 루프 뒤 / undefined true |
| 5B | break 뒤 제너레이터는 completed다 | 5 | `var r = it.next();` → `var r = task().return();` | 받음 1 / 정리 시작 / 루프 뒤 / undefined true |

### 퀴즈 (선택지는 출력 줄을 ', '로 이은 값)
1. 예제 1(정답 1): [1A, 실제, 1B, 1C]
2. 예제 2(정답 0): [실제, 2A, 2B]
3. 예제 3(정답 2): [3A, 3B, 실제, 3AB]
4. 예제 4(정답 3): [4A, 4B, 4C, 실제]
5. 예제 5(정답 1): [5A, 실제, 5B]

### 비교 표 코드 (행 → 실행할 코드의 요지, 탐침 `p1.js`로 확인)
1. 비어 있음: `function* g() { try { yield 1; } finally { } }` → return('x') → `x true`, next → `undefined true`
2. `finally { yield 'f'; }` → `f false`, next → `x true`
3. `finally { return 'o'; }` → `o true`, next → `undefined true`
4. `finally { throw 'e'; }` → return('x')가 'e'를 던짐, next → `undefined true`
5. `finally { yield 'f'; }` → return('x') 뒤 return('y') → `y true`, next → `undefined true`
6. `finally { yield 'f'; }` → return('x') 뒤 throw('T') → 'T'를 던짐, next → `undefined true`

## 변경 이력
- 2026-12-15 (구현 중 메인 검토): 축 4 조건을 "그 yield를 감싼 다른 try 문이 없을 때"로, 축 5·오해 4 경계를 "감싼 finally가 모두 yield 없이 정상으로 끝나면"으로 좁힘(반례 `gf/v1.js` C, `gf/v2.js`) — 영향 단계 2·3. 승인 조건 유지, 재승인 불필요
- 2026-12-15 (리뷰 지적): "바깥 try" 조건을 "제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문"으로 바꾸고 "결과가 달라진다"를 "달라질 수 있다"로, 예제 2 제목·goals 2를 "앞선 return 완료를 바꾸지 않는다"로, summary를 "try 블록의 yield에서 return()으로 재개하면 그 try 문의 finally가 실행됩니다. finally에서 yield에 이르면 …"(155자)로 고침 — 영향 단계 1·2·3. 승인된 동작·범위 유지, 재승인 불필요
- 2026-12-15 (사용자 전달 외부 검토 7건 + 선택 1건, 모두 실행·명세로 확인 후 반영): goals 2·summary에 '감싼 try가 없을 때' 전제 / 축 5·예제 5에 '아무도 next()를 부르지 않으면 실행되지 않음' / 디스트럭처링 닫기 조건('이터레이터가 끝나지 않은 채 패턴이 다 채워지면') / '규칙을 하나(모델 3AB는 둘)' / 비교 표 머리글 4개('부른 호출' 열 추가, 5·6행 접두 제거) / '두 판'→'ES2026판과 현재 초안' / 다루지 않는 것에 실행 중 자기 return()의 TypeError / 인라인 확인용 코드 3개를 예제 6~8로 승격(퀴즈 없음, 결과 표 8행). 메인 검토로 예제 6 뒷부분 'return()이 불리지 않는다'를 명세 근거(배열 디스트럭처링은 [[Done]]이 false일 때만 IteratorClose)로 돌리고 출력으로 구별 못 함을 밝힘 — 영향 단계 1·2·3. 예제 수 증가는 0번에 반영, 최종 승인 때 확인
- 2026-12-15 (사용자 전달 재검토 1건 + 선택 1건): summary 전제를 goals와 같은 "그 try 문을 감싼 다른 try 문이 없으면"으로 / 예제 6 뒷부분에 자기 프로퍼티 `return`을 붙이는 `watch`를 넣어 return() 호출 여부를 출력으로 보임(앞선 '출력으로 구별 못 함' 문장 대체) — 영향 단계 1·2. 승인된 동작·범위 유지, 재승인 불필요

## 구현 진행

- baseline (2026-12-15, `30033b3`): lint 오류·경고 0 / format:check 통과 / typecheck 오류 0 / npm test 231파일·9733 통과 / test:build·e2e 미실행(직전 커밋 30033b3에서 통과)
- 작업 전 미커밋: `.gitignore`
- [x] 1. 예제·메타·표 데이터 — 예제 5개 원본과 cmp 일치, examples.test 5개 통과, summary 157자·'객체' 없음, tables.ts resultRows 5·compareRows 6(필드 finallyBlock/returnResult/nextResult), 결과 표 제목은 tables.ts가 정함(본문 h3가 따름)
- [x] 4. 순위·등록 — navigation(110 블록 추가, 109·111 href, ≥110 +1, 117→118, '객체' 113→114), helpers·a11y·responsive·concepts.test·ConceptPager.test·build-output·content-guide. vitest app/lib app/components 통과(e2e·test:build는 6단계)
- [x] 2. 본문 — prettier·content-integrity·result-tables·examples 통과, typecheck 통과. 메인 검토로 7곳 수정: 축 4 조건("yield 뒤에 try 없음"→"그 yield를 감싼 다른 try 문이 없음", 중첩 try...finally 반례), 축 5·오해 4 경계("finally에 yield 없으면 completed"→"감싼 finally가 모두 yield 없이 정상으로 끝나면", 반례 `finally { continue; }` 루프에서 break 뒤 next가 `3 false`, `gf/v2.js`), 첫 문단·완료 정의·디스트럭처링 문장·예제 1 줄 설명
- [x] 5. 연결 — generator content.mdx 76·104행, meta simplifications 7번째·related. vitest app/concepts/generator 통과
- [x] 3. 개념 테스트 — concept.test.ts 38개 통과(예제·오답 모델 13·○×·퀴즈·결과 표·비교 표 실행 대조·확인용 코드 5개·명세 인용·문구·링크)
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 232파일·9789 통과, test:build 904 통과, e2e navigation 16 통과·새 페이지 관련 8 통과. dev 화면: 제목, h3 6개, 퀴즈 5, 표 region 2(행 11), pager 110/118(이전 제너레이터, 다음 yield*), generator 페이지 새 링크 2곳, 콘솔·서버 오류 0
- 리뷰 1차(sub agent 2개: 정확성·요구사항 Opus, 엣지 케이스·테스트 Sonnet): High 3 (수정, 단계 2·1) · Medium 3 (수정) · Low 7 (보고) → 재리뷰 통과
  - High 수정: "바깥에 다른 try 문이 있으면 결과가 달라진다" → "달라질 수 있다"와 조건(반례: 바깥 catch·빈 바깥 finally여도 결과 같음, `gf/v3.js`) / "그 try 문 바깥의 try"가 return()을 부르는 쪽 try로 읽힘(예제 3 자체가 호출을 try로 감쌈) → "제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문" / 예제 2 제목·goals 2 "next 인수는 마지막 값을 바꾸지 않는다" → "앞선 return 완료를 바꾸지 않는다"(반례: finally가 `return yield` — 모델 2A 코드)
  - Medium 수정: 축 4 throw 문장 "예제 4와 같은 모양에서" + finally 안 try...catch 반례 / 첫 문단·summary "finally에서 yield에 이르면", "try 블록의 yield", "그 try 문의 finally" / 축 5·오해 4 괄호 "(예: 멈춘 yield가 try 밖)"
  - Low(남김): `app/concepts/generator-finally/content.mdx:11` return·throw 완료의 정의 근거로 링크한 표현과 문(5)은 정상 완료까지만 소개(본문이 한 문장으로 다시 정의) / `concept.test.ts` 모델 문장의 행 번호·치환 문자열을 MODELS와 묶지 않음 / 예제별 해설의 행 번호 대부분을 고정하지 않음(현재 값은 수동 대조 일치) / 비교 표 던짐 칸은 리터럴 비교 / 퀴즈 explanation 서술은 모델 이름만 검사 / runModel 오류 분기 미사용 / 표 key 유일성 단언 없음
  - 재검증: lint·format:check·typecheck 통과, npm test 232파일·9789 통과, test:build 904 통과, 새 페이지 관련 e2e 8 통과
- 승인 시점 상태(계획 문서·검수 가이드 제외): `git status --short` → ` M .gitignore`(작업 전), ` M app/components/concept/ConceptPager.test.tsx`, ` M app/concepts/generator/content.mdx`, ` M app/concepts/generator/meta.ts`, ` M app/lib/concepts.test.ts`, ` M docs/content-guide.md`, ` M tests/build/build-output.test.ts`, ` M tests/e2e/a11y.spec.ts`, ` M tests/e2e/helpers.ts`, ` M tests/e2e/navigation.spec.ts`, ` M tests/e2e/responsive.spec.ts`, `?? app/concepts/generator-finally/`(10개 파일) / `git diff --stat`(.gitignore 제외) 10 files +164 −106
- 외부 검토 반영 뒤 재검증: lint·format:check·typecheck 통과, npm test 232파일·9799 통과(concept.test 45), test:build 904 통과, e2e navigation 16·새 페이지 관련 8 통과
- 승인 시점 상태 갱신: 위와 같은 수정 파일 목록, `app/concepts/generator-finally/` 13개 파일(예제 8)
- 재검토 반영(2026-12-15): summary 전제를 "그 try 문을 감싼 다른 try 문이 없으면"으로 맞춤(158자, "거기서 yield하면 그 값이 결과가 됩니다"로 줄임). 예제 6 뒷부분에 `watch`(자기 프로퍼티 `return`)를 넣어 [p, q]에서 return()이 불리지 않음과 [s]에서 불림을 출력으로 보임(출력 8줄: … / return 불림 / s = 1). 해설은 return {}의 이유(정상 닫기의 TypeError 검사)와 덮어쓴 return이 제너레이터를 재개하지 않음을 밝힘. concept.test 행 번호·대조(watch 없으면 같은 출력)·return 1이면 TypeError·s = 1 단언 추가. 재검증: lint·format:check·typecheck 통과, npm test 232파일·9799 통과, test:build 904 통과, e2e navigation 16·새 페이지 관련 8 통과
- 승인 시점 상태: 파일 목록 변화 없음(예제 6·meta·tables·content·concept.test 내용만 변경)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(퀴즈 5, 흔한 오해 4, 오답 모델 13, 결과 표·비교 표, generator 페이지 연결, 순위 +1, reviewedAt 2026-12-15).
- 달라진 점(변경 이력): 예제가 5개에서 8개가 됐다. 외부 검토로 축 5의 인라인 확인용 코드 3개를 예제 6~8(퀴즈 없음)로 올렸다. 비교 표는 '부른 호출' 열을 더해 4열이 됐다. 축 4·5 조건은 구현 중 반례 실행으로 "그 yield를 감싼 다른 try 문이 없을 때", "감싼 finally가 모두 yield 없이 정상으로 끝나면"으로 좁혔다. 요약은 재검토로 "그 try 문을 감싼 다른 try 문이 없으면" 전제를 달고 158자로 맞췄다. 예제 6 뒷부분은 자기 프로퍼티 `return`을 붙이는 `watch`로 return() 호출 여부를 출력에 드러냈다.

### 코드 리뷰
- 리뷰 1차 High 3·Medium 3 수정(감싼 try 조건과 "달라질 수 있다", 예제 2 제목·goals 2, throw 문장, 첫 문단·summary), 사용자 외부 검토 7건 + 선택 1건, 재검토 1건 + 선택 1건 반영. Low 7(테스트 보강 위주: 해설 행 번호 일부 미고정, 모델 문장과 MODELS 분리, 비교 표 던짐 칸 리터럴 비교 등)은 그대로 둠(사용자 최종 승인).

### 후속 작업
- [ ] (선택) 리뷰 Low 7건 테스트 보강
- [ ] 로드맵 12 완료 — 다음 범위 사용자 확인

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰 High 세 건을 사용자 논의 없이 수정 — "바깥 try가 있으면 결과가 달라진다"는 바깥 catch·빈 바깥 finally여도 결과가 같은 반례(`o true`, `x true`) 때문에 "달라질 수 있다"로 바꿨고, "그 try 문 바깥의 try"는 return()을 부르는 쪽(예제 3이 호출을 try로 감쌈)으로 읽혀 "제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문"으로 바꿨으며, 예제 2 제목은 finally가 `return yield`이면 next 인수가 마지막 값이 되는 반례(`V true`) 때문에 "앞선 return 완료를 바꾸지 않는다"로 좁혔다(`content.mdx` 축 4, `meta.ts` goals 2).
- [Claude 판단] 구현 중 메인 검토로 축 4·5 경계를 반례로 좁힘 — finally 안 중첩 try...finally(두 번째 return이 `f1b false` 뒤 `y true`), `finally { continue; }` 루프에서 break 뒤 next가 `3 false`라서 "finally에 yield가 없으면 completed"를 "감싼 finally가 모두 yield 없이 정상으로 끝나면"으로 바꿨다(`content.mdx` 축 5, 오해 4).
- [Claude 판단] 두 차례 선택 사항을 모두 채택 — 실행 중인 자기 자신에게 return()을 부르면 TypeError(다루지 않는 것 한 줄), 예제 6에 자기 프로퍼티 `return`을 붙이는 `watch` 함수로 [p, q]에서는 return()이 불리지 않고 [s]에서는 불린다는 것을 출력으로 보였다. 제안의 두 번 반복 대신 함수 하나로 묶었다(`examples/destructuring-close.js` 23~33행).
- [Claude 판단] 예제 6 뒷부분 증거 문제 — 끝난 제너레이터의 return()은 본문을 실행하지 않아 finally 출력만으로는 호출 여부가 보이지 않는다는 것을 메인 검토로 찾아, 처음에는 명세 근거와 한계를 밝혔고 재검토 뒤 `watch`로 출력 증거를 더했다.
- [무검토 승인] 순서 452(generator 바로 뒤, error-handling 앞)를 유지하고 finally 덮어쓰기 규칙은 이 페이지에 필요한 만큼 한 문단으로 쓴 뒤 링크로 넘김. 시뮬레이터 없이 표 + 퀴즈. 로드맵에 없던 재호출 return()·throw() 행·break 뒤 멈춘 채 남음 추가(0번 대신 정한 것).

#### 배경지식
- GeneratorResumeAbrupt: suspended-yield 상태에서 return(x)는 멈춘 yield 자리를 return 완료로 재개한다. 감싼 try 문이 finally를 평가하다 yield에 이르면 GeneratorYield로 다시 멈추고, 그 값이 return()의 결과(done: false)가 된다. suspended-start면 completed로 바꾸고, completed면 `{ value: x, done: true }`를 돌려준다.
- try-finally 평가: finally가 정상 완료면 블록의 완료(여기서는 return x)를 그대로 이어 가고, finally가 return·throw로 끝나면 그 완료가 대신한다. 그 바깥에 다른 try 문이 있으면 그 문이 이 완료를 다시 처리하므로 결과가 달라질 수 있다.
- IteratorClose: return()을 인수 없이 부르고 결과 값은 버린다. 정상으로 닫을 때 결과가 객체가 아니면 TypeError를 던지고, return()이 던지면 그 예외가 IteratorClose를 부른 문(for...of 문, 디스트럭처링) 전체에서 나온다.
- 배열 디스트럭처링은 패턴을 다 채운 뒤 이터레이터가 끝나지 않았을 때만 IteratorClose를 부른다. GetMethod는 자기 프로퍼티를 먼저 찾으므로 제너레이터 객체에 붙인 `return`이 프로토타입의 return()을 가린다.

#### 확인 질문
1. finally 안의 yield에서 멈췄을 때 next('V')를 넘겨도 마지막 값이 'x'인 이유는? 어떤 finally면 'V'가 나오나?
   <details><summary>답</summary>next('V')는 yield 식의 값만 바꾸고 finally가 정상으로 끝나면 try 문은 블록의 완료(return 'x')를 이어 가므로 `x true`다. finally가 `return yield`처럼 그 값을 return하면 finally의 return 완료가 대신해 `V true`가 된다. 축 3, 예제 2, 모델 2A.</details>
2. "그 try 문을 감싼 다른 try 문이 없을 때"라는 조건에서 '감싼'이 제너레이터 본문 안의 try인 이유는? 이 조건이 깨지면 무엇이 달라질 수 있나?
   <details><summary>답</summary>return()을 부르는 쪽의 try는 제너레이터 본문의 완료 처리에 끼어들지 않는다(예제 3이 호출을 try로 감싸도 규칙은 같다). 본문 안 바깥 finally가 `return 'o'`면 안쪽 finally가 정상이어도 `o true`가 된다. 바깥 catch나 빈 바깥 finally는 결과를 바꾸지 않으므로 "달라진다"가 아니라 "달라질 수 있다"다. 축 4, 변경 이력 리뷰 지적, concept.test 감싼 try 반례.</details>
3. for...of에서 break했는데 finally 안의 yield에서 멈추면 '정리 끝'은 언제 찍히나? 아무도 next()를 부르지 않으면?
   <details><summary>답</summary>IteratorClose는 그 yield의 값을 버리고 루프를 끝내며, 제너레이터는 finally 안에서 멈춘 채 남는다. 나중에 next()를 부르면 그때 찍히고, 부르지 않으면 실행되지 않는다(`for (var v of task())`처럼 변수에 두지 않으면 부를 방법도 없다). 축 5, 예제 5, 모델 5A·5B.</details>
4. 예제 7에서 break를 안쪽 try...catch로 감쌌는데도 '안쪽 catch'가 찍히지 않는 이유는?
   <details><summary>답</summary>break는 안쪽 try 문을 먼저 빠져나가고, 그 뒤 for...of가 IteratorClose로 return()을 부른다. finally가 던진 예외는 IteratorClose가 돌려주어 for...of 문 전체가 그 예외로 끝나므로 바깥 try...catch만 잡는다. 축 5, 예제 7.</details>
5. 예제 6에서 `watch` 없이도 `[p, q]` 줄의 출력은 같은데 왜 `watch`가 필요했나? `return {}`를 `return 1`로 바꾸면?
   <details><summary>답</summary>끝난 제너레이터의 return()은 본문을 실행하지 않아 finally 출력으로는 호출 여부가 보이지 않는다. 자기 프로퍼티 `return`이 불리면 `return 불림`을 찍게 해 [p, q]에서는 안 불리고 [s]에서는 불린다는 것을 출력으로 구별한다. `return 1`이면 정상 닫기의 객체 검사로 TypeError가 난다(그래도 `s`는 1로 채워져 있다). 예제 6 해설, concept.test 예제 6~8 해설.</details>
