# yield*(yield-star) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-09
- 기준: `main` @ `96b1dca`

## 0. 요약
- 목적: 로드맵 10의 5번 "yield*: g.throw()는 왜 안쪽 제너레이터의 catch에서 잡힐까" 페이지 `yield-star`를 추가한다(order 455, 101번째/108, ecmascript, execution). 명세의 yield* 평가는 바깥이 받은 완료(next·throw·return)를 안쪽 이터레이터에 같은 메서드가 있으면 그 메서드로 넘기고, 안쪽에 throw가 없으면 닫은 뒤 TypeError, return이 없으면 yield* 자리에서 바로 return이 진행된다. 이를 기록 예제로 보인다.
- 범위: 새 개념 폴더(예제 6, 퀴즈 6, 결과 표 6행, 정리표 3행, 흔한 오해 3), 연결 1페이지(generator), 101번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: return 분기를 "바깥도 끝난다"로 일반화하는 것(바깥 finally가 끼어든다), "있으면 전달"만 쓰고 없을 때 분기(TypeError·닫기·바로 return)를 빠뜨리는 것, for...of 재전달과 같다고 보는 오해, 안쪽 첫 next 인수, return 결과 값이 인수가 아닌 안쪽 결과라는 점, async 제너레이터로 일반화, 순위 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회. Architect·Critic 모두 REVISE였다. return 분기 과잉 일반화(바깥 finally 반례), for...of 닫기 조건, async 링크 범위, 요약 조건, generator 연결 행 번호(88), related error-objects, 남은 결정(인용 문장·금지 패턴·순위 파일)을 반영했다.
- 미확정: 없음

## 1. 요구사항
- 요구사항
  - 로드맵 10 문서 5번 행의 남은 범위: 바깥 next(x)의 인수가 안쪽으로 가는 것, throw·return이 안쪽으로 전달되는 것, 안쪽에 throw가 없으면 안쪽을 닫고 TypeError인 것, for...of로 다시 내보내는 대체 코드와의 차이.
  - 로드맵 "계획 때 확인할 것"
    - 명세의 yield* 평가(YieldExpression : yield * AssignmentExpression, received가 normal이면 next, throw이면 안쪽 throw를 찾고 없으면 닫은 뒤 TypeError, return이면 안쪽 return)로 설명한다.
    - 안쪽 return이 없을 때(예제 4 배열), 안쪽 return이 done이 아닌 결과를 돌려줄 때(정리표 탐침과 본문 한 문장)를 넣는다.
    - async 제너레이터의 yield*는 async-generator 링크로만 두고 다루지 않는다.
  - 프로젝트 규칙: 모든 출력 주장은 실행으로 검증, 오답 모델은 예제 코드를 고쳐 실제로 실행, 단순화는 meta.simplifications, 뒷장 개념은 링크·"별도 개념", 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결.
- 유지할 기존 동작: 다른 개념 페이지의 본문·예제(연결 문장 외), 공통 컴포넌트, 기존 학습 순서의 상대 순서.
- 제외 범위
  - async 제너레이터의 yield*(Await가 끼는 분기, AsyncIteratorClose)
  - 제너레이터 자체의 next·return·throw·finally 동작(generator 페이지), 첫 next 인수가 버려지는 규칙(generator), yield* 식의 값이 안쪽 return 값이 되는 것(generator 예제 8): 링크·한 문장만
  - 이터레이터 결과가 객체가 아닐 때의 TypeError, 닫을 때 return이 던지거나 객체가 아닌 값을 돌려줄 때의 분기, 실행 중인 제너레이터에 다시 위임하는 경우
  - Iterator.prototype 헬퍼, Symbol.dispose

## 2. 사실과 추정
### 사실 (코드·명세·실행으로 확인)
- 기존 서술
  - `app/concepts/generator/content.mdx:82-90` "yield*로 위임하기": 값 내보내기, done: true의 value가 식의 값, "바깥 next의 인수를 안쪽 next에 넘기며 return()·throw()는 안쪽 이터레이터에 그 메서드가 있으면 전달합니다… 이 페이지는 이 전달 동작을 예제로 다루지 않습니다."(88행. 86행은 명세 인용)
  - `app/concepts/generator/meta.ts:135` simplifications: "yield*는 바깥 next의 인수를 안쪽 next에 넘기고, return()·throw()는 안쪽 이터레이터에 그 메서드가 있으면 전달합니다(없을 때의 동작도 다루지 않습니다). …"
  - `app/concepts/generator/meta.ts:130`: try...catch...finally는 try/catch/finally 개념(error-handling, order 470)에서 다룬다는 단순화 선례.
  - `app/concepts/async-generator/meta.ts:181`: "async 제너레이터 안의 yield*는 실행 결과로 보이는 동작만 다루며, 위임 대상의 return과 throw 처리는 다루지 않습니다." — 새 페이지는 동기 yield*만 다루므로 이 문장은 연결하지 않는다.
  - `app/concepts/async-generator/content.mdx:97` 마지막 문장도 "yield*가 위임 대상에 return과 throw를 어떻게 전달하는지는 다루지 않습니다". 그래서 async yield*의 전달은 개념 이름으로 가리키지 않는다(링크 규칙).
  - 다른 개념에 yield* 서술 없음(`grep -rln "yield\*" app/concepts` → generator, async-generator만).
- order·순위
  - generator 450(100번째), async-await 460(101번째). order < 455인 개념 100개 → 새 페이지 101번째/108. 밀리는 7개: async-await 460, error-handling 470, error-objects 471, 472, 473, async-generator 475, es-modules 480(마지막 유지).
  - `tests/e2e/navigation.spec.ts`: 학습 순서 블록 1196행(101 async-await)~1280행(107), 카드 수 118행 `toHaveCount(107)`, 마지막 `107번째` 126행, 189행 article 107. '객체' 검색 순위 배열 141-164행(24개, 마지막 '103' → '104'). '객체' 검색 결과 수 72행 24(새 페이지 title·summary·tags에 '객체'를 넣지 않으면 유지). `app/lib/concepts.test.ts:104,111,112` 107. `app/components/concept/ConceptPager.test.tsx:18,28` 107. `tests/e2e/responsive.spec.ts:2326` `toHaveCount(107)`. category 'execution'(generator와 같음).
- 명세(tc39 ES2027 초안, 2026-12-09 받음): YieldExpression : yield * AssignmentExpression 평가(`sec-generator-function-definitions-runtime-semantics-evaluation`)
  - GetIterator 후 received = NormalCompletion(undefined)로 시작해 반복한다.
  - received가 normal: Call(next, iterator, « received.[[Value]] »). 결과가 객체가 아니면 TypeError. IteratorComplete가 true면 IteratorValue를 반환(yield* 식의 값). 아니면 sync는 GeneratorYield(innerResult) — 결과 객체를 그대로 내보낸다.
  - throw: GetMethod(iterator, "throw"). 있으면 Call 후 next와 같이 처리(NOTE: 안쪽 throw의 예외는 전파). 없으면 IteratorClose(iteratorRecord, NormalCompletion(empty))로 닫은 뒤 TypeError(NOTE: protocol violation).
  - return: GetMethod(iterator, "return"). 없으면 ReturnCompletion(received.[[Value]]). 있으면 Call(return, iterator, « received.[[Value]] »), 객체 아니면 TypeError, done이 true면 ReturnCompletion(IteratorValue), 아니면 GeneratorYield(innerReturnResult)로 내보내고 위임 계속.
  - next는 GetIterator 때 한 번 읽어 둔 [[NextMethod]]를 부르고, throw·return은 받을 때마다 GetMethod로 찾는다(탐침 next-cached: 위임 중 next를 바꿔도 `next1,next1`).
  - 인용 후보 가운데 ES2026판(`https://tc39.es/ecma262/2026/`)과 현재 초안에 똑같이 있는 문장: "Let received be NormalCompletion(undefined).", "Else, set received to Completion(GeneratorYield(innerResult)).", "NOTE: The next step throws a TypeError to indicate that there was a yield* protocol violation: iterator does not have a throw method." (두 판은 genKind·generatorKind 이름이 다르므로 그 이름이 든 문장은 인용하지 않는다)
  - %ArrayIteratorPrototype%에는 next와 @@toStringTag만 있고(`sec-%arrayiteratorprototype%-object`), %Iterator.prototype%에도 throw·return이 없다.
  - 제너레이터의 throw()·return()은 GeneratorResumeAbrupt로 멈춘 yield 지점에서 재개(generator 페이지에서 다룸).
- 실행(Node v24.23.0 vm, 부록 원문, 'use strict' 접두에도 같음)
  - forward-next-throw.js → `["[\"i1\",\"i2\",\"rec\",\"o\",\"done\"]", "got X | caught E | fin | r=ret"]`
  - forward-return.js → `["{\"value\":\"x\",\"done\":true}", "inner fin | outer fin", "return(x)", "{\"value\":\"R\",\"done\":true}"]`
  - missing-throw.js → `["closed | outer caught TypeError false"]`
  - array-delegate.js → `["undefined undefined", "caught TypeError false", "true", "{\"value\":\"x\",\"done\":true}"]`
  - for-of-vs-yield-star.js → `["yield*: got X | caught E | fin", "for...of: got undefined | fin | outer caught E"]`
  - pass-through.js → `["a=B undefined C", "true true"]`
- 오답 모델(치환 실행, 도우미는 코드 앞에 붙임, sloppy·strict 같음)
  - 1A "yield*는 for...of로 다시 내보내는 것과 같다": forward-next-throw.js `var r = yield* inner();` → `var r; for (var v of inner()) { yield v; }` → 출력 없이 E로 멈춤(throw가 바깥 yield 자리에서 나고 outer에 catch가 없다) — ××
  - 1C "바깥 next의 인수는 안쪽에 넘어가지 않는다": `yield* inner()` → `yield* fwdNoArg(inner())`(next는 인수 없이, throw·return은 전달) → `["i1","i2","rec","o","done"]` / `got undefined | caught E | fin | r=ret` — ○×
  - 2A "return()은 안쪽에 전달되지 않는다": forward-return.js `yield* inner();` → `yield* noReturn(inner());`, `  return(v) {` → `  ret(v) {` → `{"value":"x","done":true}` / `outer fin` / (return(x) 줄 없음) / `{"value":"x","done":true}` — ○×(줄 없음)×
  - 2B "g.return(v)의 결과 값은 언제나 v다": `yield* it;` → `yield* ignoreResult(it);` → 4번 줄 `{"value":"x","done":true}` — ○○○×
  - 3A "안쪽에 throw가 없으면 원래 예외가 그대로 전달된다": missing-throw.js에 `throw(e) { this.return(); throw e; }` 메서드 추가 → `closed | outer caught Error true` — ×
  - 3B "안쪽에 throw가 없으면 닫지 않는다": `  return() {` → `  ret() {` → `outer caught TypeError false` — ×
  - 4A "배열에 위임해도 제너레이터에 위임할 때처럼 예외가 그대로 잡힌다": `yield* [1, 2, 3];` → `yield* (function* () { yield 1; yield 2; yield 3; })();` → `undefined undefined` / `caught Error true` / `true` / `{"value":"x","done":true}` — ○×○○
  - 5A "yield*는 for...of와 같다": for-of-vs-yield-star.js viaStar의 `    yield* inner();` → for...of 3줄 → 두 줄 모두 `got undefined | fin | outer caught E` — ×○
  - 6A "바깥 next('B')의 인수가 안쪽 첫 next로 간다": `yield* it;` → `yield* withFirst(it, a);` → `a=B B C` / `true true` — ×○
  - 6B "yield*는 안쪽 결과로 새 결과를 만든다": `yield* it;` → `yield* copy(it);` → `a=B undefined C` / `false false` — ○×
  - 도우미 원문은 부록 "모델 도우미"
- 탐침(정리표·본문 근거)
  - throw 결과가 done: `inner`가 catch에서 `return 'r2'` → `g.throw('E')`가 `{"value":"r=r2","done":false}`(yield* 식의 값이 r2)
  - 안쪽 throw 메서드가 던짐: catch 없는 inner에 위임 중 `g.throw('E')` → outer의 catch가 E(`{"value":"outer caught E","done":true}`)
  - return이 done이 아님: return이 `{ value: 'cleanup', done: false }`인 이터레이터 → `g.return('x')`가 `{"value":"cleanup","done":false}`, 이어서 `g.next()`가 `{"value":"v","done":false}`(위임 계속)
  - 닫을 때 return의 인수 개수 0(`arguments.length` 0)
  - 이터레이터 결과가 그대로: pass-through.js 2번 줄
  - 바깥 finally가 끼어듦: `function* o() { try { yield* [1, 2, 3]; } finally { yield 'f'; } }`에 `g.return('x')` → `{"value":"f","done":false}`, 이어 `g.next()` → `{"value":"x","done":true}`. 안쪽이 제너레이터여도 같다. return 분기는 yield* 자리의 return 완료일 뿐 바깥이 곧바로 끝나는 것이 아니다.
  - for...of 닫기 조건: 루프 본문의 `try { yield v; } catch`가 잡으면 `g.throw('E')` → `{"value":"i2","done":false}`, 기록 `outer caught E`(안쪽 안 닫힘). for...of 위임 중 `g.return('x')` → `{"value":"x","done":true}`, `inner fin`(for...of도 안쪽 return을 부르지만 인수 없이 부르고 결과를 쓰지 않는다).
  - 제목 그대로: `function* inner() { try { yield 1; } catch (e) { yield 'caught ' + e; } }`에 위임 중 `g.throw('E')` → `{"value":"caught E","done":false}`

## 3. 구현 전략
- 기존 개념 폴더 패턴(destructuring-assignment와 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·정리표, JSX rows.map), examples/*.js 6개, concept.test.ts. 시뮬레이터 없음.
- 설명의 축(동작 원리 h3)
  1. 위임하는 동안 바깥은 받은 것을 안쪽으로 넘긴다: received가 next·throw·return 중 무엇인지에 따라, 안쪽에 같은 메서드가 있으면 그것을 부른다. GeneratorYield 문장은 generator 페이지가 이미 인용했으므로 다시 인용하지 않는다. 제목의 답: g.throw('E')는 안쪽 throw('E')가 되어 안쪽 제너레이터가 멈춘 yield 지점에서 예외로 재개되므로 안쪽 catch가 잡는다(generator 링크). 예제 1.
  2. next의 인수와 결과 객체: 위임이 시작될 때 안쪽 첫 next는 undefined를 받는다(received의 초기값, "Let received be NormalCompletion(undefined)." 인용). "인수 없이 부른다"고 쓰지 않는다(예제는 인수 개수를 구별하지 못한다). 바깥 next(x)의 인수는 그다음부터 안쪽 next(x)로 간다. 안쪽이 끝나지 않은 결과는 새로 만들지 않고 그대로 바깥 결과가 된다(동기 제너레이터). 예제 6.
  3. return: 안쪽 return(v)를 부르고, 끝난 결과면 yield* 자리에서 그 value로 return이 진행된다(인수 v가 아니라 안쪽이 돌려준 값). 바깥에 finally가 있으면 그 finally가 실행되고, finally 안의 yield가 값을 내보낼 수도 있다(탐침 "바깥 finally가 끼어듦", 본문 한 문장). 예제 2는 안쪽 finally가 바깥 finally보다 먼저인 것을 보인다. 안쪽 return이 끝나지 않은 결과를 주면 그 결과를 바깥 결과로 내보내고 위임을 계속한다(탐침).
  4. 안쪽에 throw가 없으면: 안쪽을 닫고(return이 있으면 부른다) TypeError(명세 NOTE 인용). 원래 예외는 바깥에 전달되지 않는다. 예제 3. 기록은 closed가 catch보다 먼저라는 것만 보인다. TypeError가 만들어진 시점은 주장하지 않는다.
  5. 배열에 위임하면: 배열 이터레이터에는 throw·return이 없다. throw는 닫기 단계에서 부를 return이 없어 바로 TypeError, return은 안쪽을 부르지 않고 yield* 자리에서 return이 진행된다. 예제 4.
  6. for...of로 다시 내보내는 코드와의 차이: next 인수가 가지 않고, throw는 바깥 yield 자리에서 난다. 예제 5처럼 그 예외가 for...of 밖으로 나가면 for...of가 안쪽을 return으로 닫는다(안쪽 catch는 못 보고 finally만 실행). return(v)는 for...of도 안쪽 return을 부르지만 인수 없이 부르고 결과를 쓰지 않는다(탐침, 한 문장). 안쪽 return 값을 식의 값으로 받지 못하는 것은 generator 예제 3·8 링크.
  7. 정리표
- 표현 원칙
  - "전달한다"에는 늘 "안쪽에 그 메서드가 있으면"을 붙이고, 없을 때 분기를 함께 쓴다.
  - return 분기는 "yield* 자리에서 return이 진행된다"로 쓴다. "바깥도 끝난다", "바깥이 v로 끝난다"로 쓰지 않는다(바깥 finally 반례).
  - for...of가 안쪽을 닫는 것은 "예외가 for...of 밖으로 나갈 때"로 한정한다.
  - "결과를 그대로 넘긴다"는 동기 제너레이터의 yield*로 한정한다(async는 AsyncGeneratorYield로 value만).
  - return 분기에서 진행되는 return의 값은 "안쪽 return이 돌려준 결과의 value"로 쓴다. "인수가 그대로 돌아온다"로 쓰지 않는다(안쪽에 return이 없을 때만 인수).
  - 안쪽 첫 next의 인수는 "undefined"로 쓴다. "첫 next 인수는 버려진다"(generator 규칙)와 섞지 않는다: 예제 6의 B는 바깥의 yield 식 값이 되고, 안쪽 첫 next는 그와 별개로 undefined를 받는다.
  - "TypeError"의 이유는 "안쪽에 throw가 없어 위임 규약을 어겼기 때문"(명세 NOTE)이다. 메시지 문자열은 쓰지 않는다(엔진마다 다름).
- 버린 대안
  - 시뮬레이터: 분기는 정리표로 충분하고 예제가 기록 문자열을 출력한다.
  - finally 안의 return으로 안쪽 결과 값을 바꾸는 예: finally의 return 덮어쓰기는 error-handling(470, 뒤 순서)의 주제다. 직접 만든 이터레이터의 return(v)로 보인다.
  - 이터레이터 결과가 객체가 아닐 때, 닫을 때 return이 던질 때: 분기가 늘고 관찰 가치가 낮다(simplifications).
  - async 제너레이터 yield*: 제외(사용자 로드맵 결정).

## 4. 변경 파일
- 추가: `app/concepts/yield-star/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 6개, concept.test.ts)
- 수정(연결)
  - `app/concepts/generator/content.mdx:88` 마지막 문장 "이 페이지는 이 전달 동작을 예제로 다루지 않습니다." → "이 전달 동작과 안쪽에 그 메서드가 없을 때의 동작은 [`yield*`](/concepts/yield-star)에서 다룹니다."
  - `app/concepts/generator/meta.ts:135` → "yield*가 바깥 next의 인수를 안쪽 next에 넘기고 return()·throw()를 안쪽 이터레이터에 전달하는 동작과, 안쪽에 그 메서드가 없을 때의 동작은 yield* 개념에서 다룹니다. 이 페이지는 yield*가 안쪽 값을 내보내고 안쪽의 return 값을 식의 값으로 쓰는 동작만 예제로 다룹니다."
  - generator related에 'yield-star'(generator concept.test에는 related 단언과 88행 문장 의존 검사가 없다 — Architect 확인).
- 수정(순위·등록): navigation.spec.ts, helpers.ts(YIELD_STAR_PATH), responsive.spec.ts, a11y.spec.ts, concepts.test.ts, ConceptPager.test.tsx, content-guide.md, build-output.test.ts
- finalize 때: `.claude/plans/concept-roadmap-extras-10.md` 5번 행 대기→완료, 이력 줄.
- 변경하지 않음: 공통 코드, async-generator(새 페이지가 async yield*의 return·throw를 다루지 않음), iterable-for-of·error-handling(링크만 받음).

## 5. 위험 요소
- return 분기 과잉 일반화 → 표현 원칙, goal 3·정리표 문구, 금지 패턴 `/바깥도 끝/`, 바깥 finally 탐침
- "있으면 전달"만 쓰고 없을 때를 빠뜨림 → 정리표 3행 2열 구성, 예제 3·4, 금지 패턴 `/항상 전달/`
- for...of 재전달과 같다는 오해 → 예제 5, 모델 1A·5A, 흔한 오해 1
- 안쪽 첫 next 인수 → 예제 6, 모델 6A, 표현 원칙
- return 결과 값 → 예제 2 4번 줄, 모델 2B
- async 일반화 → 표현 원칙, simplifications 1
- 장 순서: try/catch/finally(47장, error-handling 470)와 e.name·Error(error-objects 471)는 뒤 순서 → generator 선례대로 simplifications에 개념 이름으로 밝힌다. 객체 리터럴의 계산된 키 [Symbol.iterator]와 메서드 축약은 앞 장(iterable-for-of, symbol).
- 오답 모델 손 계산 → 모두 치환 실행, 횟수 단언
- 퀴즈 explanation 큰따옴표 → JSON 출력(`{"value":...}`)은 explanation에 쓰지 않는다
- 표 칸 백틱·`<` → tables.ts 문자열에 쓰지 않는다
- 순위 누락 → 작업 4 완료 조건
- 요약·태그의 '객체' → '객체' 검색 수 24 유지(title·summary·tags에 '객체' 없음)

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "yield-star|yield\*|홈 학습 순서 보기"`(a11y 케이스 이름은 작업 4에서 정한 것)
- 브라우저(dev 서버 재시작)
  1. `/concepts/yield-star`: 학습 순서 101 / 108, 이전 generator, 다음 async-await
  2. 결과 표 6행·정리표 3행, 칸 글자가 tables.ts와 같고 백틱이 보이지 않는다
  3. 예제 3 퀴즈 오답·정답 피드백
  4. 375px 가로 스크롤 없음, 콘솔 오류 0
  5. generator의 다음 개념과 async-await의 이전 개념이 새 페이지, generator 88행 새 링크 문장(링크 텍스트가 코드 서식 yield*로 보인다)

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 6개(부록 원문 그대로), meta.ts, route.tsx, tables.ts
- meta
  - slug `yield-star`, category `execution`, order 455, reviewedAt null
  - title: "yield*: g.throw()는 왜 안쪽 제너레이터의 catch에서 잡힐까"
  - summary(155자, '객체' 없음): "yield*로 위임하는 동안 바깥 제너레이터에 부른 next·throw·return이 안쪽에 같은 메서드가 있으면 그 메서드로 넘어가는 규칙을 기록 예제로 확인합니다. 안쪽에 throw나 return이 없을 때의 동작과, for...of로 다시 내보내는 코드와의 차이도 봅니다."
  - tags: 'yield*', '제너레이터', '위임', 'next', 'throw', 'return', '이터레이터', 'IteratorClose'
  - goals
    1. "yield*로 위임하는 동안 바깥 제너레이터에 부른 next(x)·throw(e)·return(v)가 안쪽 이터레이터에 그 메서드가 있으면 같은 메서드 호출로 넘어간다는 것을 예측할 수 있다."
    2. "위임이 시작될 때 안쪽 첫 next는 undefined를 받고, 동기 제너레이터의 yield*는 안쪽이 끝나지 않은 결과를 그대로 바깥 결과로 내보낸다는 것을 설명할 수 있다."
    3. "안쪽 return(v)가 끝난 결과를 돌려주면 yield* 자리에서 그 value로 return이 진행되고, 안쪽에 return이 없으면 안쪽을 부르지 않고 v로 return이 진행된다는 것을 설명할 수 있다."
    4. "안쪽에 throw가 없으면 안쪽을 닫은 뒤 TypeError가 나며, 배열에 위임할 때도 그렇다는 것을 예측할 수 있다."
    5. "yield*와 for...of로 값을 다시 내보내는 코드가 next의 인수와 throw에서 다르게 동작한다는 것을 설명할 수 있다."
  - prerequisites: generator('제너레이터'), iterable-for-of('이터러블과 for...of')
  - related: generator, iterable-for-of, async-generator, error-handling, error-objects
  - simplifications(평문, 백틱 없음)
    1. 범위: "이 페이지는 동기 제너레이터 안의 yield*만 다룹니다. async 제너레이터 안의 yield*는 단계가 달라 다루지 않습니다. 값을 내보내는 동작은 async 제너레이터 개념에서 볼 수 있고, return·throw 전달은 이 사이트에서 다루지 않습니다."
    2. 다루지 않는 분기: "이터러블이 아닌 값에 위임할 때, 안쪽 next·throw·return이 객체가 아닌 값을 돌려줄 때, throw·return 자리에 함수가 아닌 값이 있을 때(null은 없는 것으로 봅니다)의 TypeError와, 안쪽을 닫을 때 return이 예외를 던질 때의 동작은 다루지 않습니다. next는 위임을 시작할 때 한 번 읽어 두고 throw·return은 받을 때마다 찾는다는 차이도 다루지 않습니다."
    3. 제너레이터 기본: "제너레이터의 next·return·throw가 멈춘 yield 지점에서 재개되는 것, 첫 next의 인수가 쓰이지 않는 것, yield* 식의 값이 안쪽 return 값이 되는 것은 제너레이터 개념에서 다룹니다."
    4. 문법: "예제는 try…catch…finally와 e.name, e.message, new Error를 쓰고 출력에 JSON.stringify를 씁니다. 오류 처리는 try/catch/finally 개념에서, 에러 객체는 에러 객체 개념에서, JSON.stringify는 JSON 개념에서 다룹니다. 예제 1·5는 g.throw('E')로 문자열 'E'를 넘깁니다."
    5. 호스트: "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다."
  - references: 명세 yield* 평가(`sec-generator-function-definitions-runtime-semantics-evaluation`), GeneratorYield(`sec-generatoryield`), IteratorClose(`sec-iteratorclose`), Generator.prototype.throw·return(`sec-generator.prototype.throw`, `sec-generator.prototype.return`), %ArrayIteratorPrototype%(`sec-%arrayiteratorprototype%-object`), MDN ko `Operators/yield*`(200 확인)
- tables.ts
  - resultRows 6행: 예제 제목과 expectedOutput을 ' / '로 이은 값
  - summaryRows 3행(바깥에 부른 것 / 안쪽에 그 메서드가 있으면 / 없으면). 칸에 백틱·`<` 없음.

    | 바깥에 부른 것 | 안쪽에 그 메서드가 있으면 | 없으면 |
    | - | - | - |
    | next(x) | 안쪽 next(x)를 부른다(위임이 시작될 때 첫 호출은 undefined). 끝나지 않은 결과는 그대로 바깥 결과, 끝난 결과의 value는 yield* 식의 값 | 다루지 않음 |
    | throw(e) | 안쪽 throw(e)를 부르고 결과를 next와 같이 처리한다. 안쪽이 던지면 바깥의 yield* 자리에서 그 예외가 난다 | 안쪽을 닫고(return이 있으면 부른다) TypeError. 원래 예외는 전달되지 않는다 |
    | return(v) | 안쪽 return(v)를 부른다. 끝난 결과면 yield* 자리에서 그 value로 return이 진행되고(바깥 finally는 실행된다), 끝나지 않은 결과면 그 결과를 바깥 결과로 내보내고 위임을 계속한다 | 안쪽을 부르지 않고 yield* 자리에서 v로 return이 진행된다 |
- 완료 조건: `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts` 통과, 예제가 부록과 바이트 일치.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~7 순서.
- 퀴즈 6개(정답 위치를 섞는다: 1·0·2·1·0·2)
  - 예제 1: `['오류로 멈춘다(출력 없음)', '["i1","i2","rec","o","done"] / got X | caught E | fin | r=ret', '["i1","i2","rec","o","done"] / got undefined | caught E | fin | r=ret']`, answer 1 (1A, 1C)
  - 예제 2: `['{"value":"x","done":true} / inner fin | outer fin / return(x) / {"value":"R","done":true}', '{"value":"x","done":true} / outer fin / {"value":"x","done":true}', '{"value":"x","done":true} / inner fin | outer fin / return(x) / {"value":"x","done":true}']`, answer 0 (2A, 2B)
  - 예제 3: `['closed | outer caught Error true', 'outer caught TypeError false', 'closed | outer caught TypeError false']`, answer 2 (3A, 3B)
  - 예제 4: `['undefined undefined / caught Error true / true / {"value":"x","done":true}', 'undefined undefined / caught TypeError false / true / {"value":"x","done":true}']`, answer 1 (4A)
  - 예제 5: `['yield*: got X | caught E | fin / for...of: got undefined | fin | outer caught E', 'yield*: got undefined | fin | outer caught E / for...of: got undefined | fin | outer caught E']`, answer 0 (5A)
  - 예제 6: `['a=B B C / true true', 'a=B undefined C / false false', 'a=B undefined C / true true']`, answer 2 (6A, 6B)
- 결과와 이유: 도입 "모델은 실제와 다른 규칙을 가정하고, 그 규칙대로 동작하도록 예제 코드를 고쳐 실행한 결과입니다."(destructuring 문장 재사용), 결과 표, 예제별 단락(줄마다 이유, 모델 치환·출력·○×).
- 흔한 오해 Callout 3개
  1. "yield*는 for...of로 값을 하나씩 다시 내보내는 것과 같다": 예제 5와 모델 1A·5A
  2. "바깥에 부른 throw는 안쪽에 throw가 없어도 원래 예외 그대로 전달된다": 예제 3·4, 모델 3A·4A
  3. "g.return(v)는 위임 중에도 언제나 {value: v, done: true}를 돌려준다": 예제 2 4번 줄, 모델 2B, 탐침(안쪽 return이 done이 아닌 결과, 바깥 finally의 yield)
- 주의: 3절 표현 원칙, 절 번호·"테스트"·eval 금지, 확인용 코드는 "확인용 코드:"로 적고 concept.test에 같은 코드를 둔다.
- 완료 조건: 본문의 모든 결과 주장이 예제 출력·모델 실행·탐침 가운데 하나로 뒷받침된다. result-tables 테스트 통과.

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 그대로의 탐침.
- 오답 모델 10개(1A·1C·2A·2B·3A·3B·4A·5A·6A·6B) 치환 실행, 치환 횟수 단언, 2절 값과 대조.
- 퀴즈 choices·answer 확인.
- 2절 탐침 9개(바깥 finally, for...of 닫기 조건·return, next-cached 포함). 결과 표 칸과 expectedOutput 대조(destructuring concept.test 방식). 본문 인용문이 2절의 두 판 공통 문장 가운데 하나인지 확인.
- 금지 패턴(mdx·simplifications·goals, Callout title 속성은 지우고 검사): `/테스트/`, `/\beval\b/`, `/복사/`, `/항상 전달/`, `/그대로 전달/`, `/바깥도 끝/`, `/is not a function|not an object/`(엔진 메시지 문자열 미사용)
- 메타('객체' 미포함, summary 160자 이하)와 연결 단언.
- 완료 조건: `npx vitest run app/concepts/yield-star` 통과.

### 4. 순위·등록
- 96b1dca(destructuring-assignment)와 같은 종류.
- 완료 조건
  - 순위 파일(tests/e2e/navigation.spec.ts, tests/e2e/responsive.spec.ts, app/lib/concepts.test.ts, app/components/concept/ConceptPager.test.tsx)에 `/ 107`·`107번째`·`toHaveCount(107)`·`toBe(107)` 0건
  - navigation `학습 순서 N`이 원본 N≥101만 +1(스크립트 대조). 새 블록 101(이전 generator, 다음 async-await). generator 블록의 다음 href와 async-await 블록의 이전 href가 새 slug.
  - '객체' 순위 배열 마지막 '103' → '104', 개수 24 그대로
  - ConceptPager `108 / 108`, concepts.test 108, 마지막 개념 es-modules '108번째'
  - helpers.ts `YIELD_STAR_PATH`, a11y 케이스 이름 'yield*', responsive 가로 스크롤 케이스, content-guide 목록, build-output describe(결과 표·정리표 region, details 6개)

### 5. 연결
- generator content.mdx:88, meta.ts:135, related
- 완료 조건: generator 테스트와 content-integrity 통과, diff가 위 문장·related·테스트 목록뿐.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목.

## 9. 추가 개선 후보
- async 제너레이터의 yield* 전달(Await, AsyncIteratorClose)
- 이터레이터 결과가 객체가 아닐 때·닫을 때 return이 던질 때의 분기

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)
### forward-next-throw.js
```js
var log = [];
function* inner() {
  try {
    var a = yield 'i1';
    log.push('got ' + a);
    yield 'i2';
  } catch (e) {
    log.push('caught ' + e);
    yield 'rec';
  } finally {
    log.push('fin');
  }
  return 'ret';
}
function* outer() {
  var r = yield* inner();
  log.push('r=' + r);
  yield 'o';
}
var g = outer();
var results = [g.next('ignored'), g.next('X'), g.throw('E'), g.next(), g.next()];
console.log(JSON.stringify(results.map(function (res) {
  return res.done ? 'done' : res.value;
})));
console.log(log.join(' | '));
```
### forward-return.js
```js
var log = [];
function* inner() {
  try {
    yield 'i1';
    yield 'i2';
  } finally {
    log.push('inner fin');
  }
}
function* outer() {
  try {
    yield* inner();
    log.push('after');
  } finally {
    log.push('outer fin');
  }
}
var g = outer();
g.next();
console.log(JSON.stringify(g.return('x')));
console.log(log.join(' | '));
var it = {
  [Symbol.iterator]() {
    return this;
  },
  next() {
    return { value: 'v', done: false };
  },
  return(v) {
    console.log('return(' + v + ')');
    return { value: 'R', done: true };
  },
};
function* outer2() {
  yield* it;
}
var g2 = outer2();
g2.next();
console.log(JSON.stringify(g2.return('x')));
```
### missing-throw.js
```js
var log = [];
var it = {
  [Symbol.iterator]() {
    return this;
  },
  next() {
    return { value: 'v', done: false };
  },
  return() {
    log.push('closed');
    return { done: true };
  },
};
function* outer() {
  try {
    yield* it;
  } catch (e) {
    log.push('outer caught ' + e.name + ' ' + (e.message === 'boom'));
  }
}
var g = outer();
g.next();
g.throw(new Error('boom'));
console.log(log.join(' | '));
```
### array-delegate.js
```js
var it = [1, 2, 3][Symbol.iterator]();
console.log(typeof it.throw + ' ' + typeof it.return);
function* outer() {
  try {
    yield* [1, 2, 3];
  } catch (e) {
    console.log('caught ' + e.name + ' ' + (e.message === 'boom'));
  }
}
var g = outer();
g.next();
console.log(g.throw(new Error('boom')).done);
var g2 = outer();
g2.next();
console.log(JSON.stringify(g2.return('x')));
```
### for-of-vs-yield-star.js
```js
var log;
function* inner() {
  try {
    var a = yield 'i1';
    log.push('got ' + a);
    yield 'i2';
  } catch (e) {
    log.push('caught ' + e);
  } finally {
    log.push('fin');
  }
}
function* viaStar() {
  try {
    yield* inner();
  } catch (e) {
    log.push('outer caught ' + e);
  }
}
function* viaFor() {
  try {
    for (var v of inner()) {
      yield v;
    }
  } catch (e) {
    log.push('outer caught ' + e);
  }
}
function run(label, outer) {
  log = [];
  var g = outer();
  g.next();
  g.next('X');
  g.throw('E');
  console.log(label + ': ' + log.join(' | '));
}
run('yield*', viaStar);
run('for...of', viaFor);
```
### pass-through.js
```js
var args = [];
var res = { value: 'v', done: false };
var it = {
  [Symbol.iterator]() {
    return this;
  },
  next(x) {
    args.push(String(x));
    return res;
  },
};
function* outer() {
  var a = yield 'o1';
  args.push('a=' + a);
  yield* it;
}
var g = outer();
g.next('A');
var r1 = g.next('B');
var r2 = g.next('C');
console.log(args.join(' '));
console.log((r1 === res) + ' ' + (r2 === res));
```

### 모델 도우미
```js
function fwdNoArg(it) { return { [Symbol.iterator]() { return this; }, next() { return it.next(); }, throw(e) { return it.throw(e); }, return(v) { return it.return(v); } }; }
function noReturn(it) { return { [Symbol.iterator]() { return this; }, next(v) { return it.next(v); }, throw(e) { return it.throw(e); } }; }
function ignoreResult(it) { return { [Symbol.iterator]() { return this; }, next(v) { return it.next(v); }, return(v) { it.return(v); return { value: v, done: true }; } }; }
function copy(it) { return { [Symbol.iterator]() { return this; }, next(v) { var r = it.next(v); return { value: r.value, done: r.done }; } }; }
function withFirst(it, first) { var used = false; return { [Symbol.iterator]() { return this; }, next(v) { if (!used) { used = true; return it.next(first); } return it.next(v); } }; }
```

## 구현 진행

- baseline (2026-12-09, `96b1dca`): 이 커밋 내용으로 돌린 직전 전체 검증에서 lint·format:check·typecheck 통과, npm test 221 파일 8892개 통과, test:build 827개 통과. 그 뒤 바뀐 것은 destructuring-assignment의 reviewedAt뿐이고, 해당 테스트와 정적 검사를 다시 돌려 통과
- [x] 1. 예제·메타·표 데이터 — 예제 6개가 부록 원문과 바이트 일치(cmp), meta가 계획 값(summary 155자, '객체' 없음), tables.ts resultRows 6·summaryRows 3(백틱·`<` 없음)
- [x] 2. 본문 — h3 7개(축 순서), 퀴즈 6개(정답 1·0·2·1·0·2), 결과와 이유 모델 10개 ○×, 흔한 오해 3개, 명세 인용은 두 판 공통 2문장. 정리표 region 라벨 "전달 규칙 정리표(…)". 메인이 문구 5곳 수정: 도입 첫 문장에 "throw가 있으면", 동작 원리 첫 문단 과잉 일반화("next·throw·return이 불릴 때마다 기록") 정리, 실행 근거 없던 async 결과 서술 삭제(범위 한정 문장으로), "부려"→"불러", 흔한 오해 1의 차이 설명에 조건과 for...of 닫기 조건. 서브에이전트 판단: 모델 2A ○×××(3줄 출력), 예제 h3의 `yield\*`는 Prettier 이스케이프(렌더 영향 없음, concept.test가 되돌려 비교), 예제 제목 6개 직접 정함
- [x] 3. concept.test — 58개 통과(예제·strict, 제목 탐침, 모델 10개 치환 실행·횟수 단언, 퀴즈, 탐침 10개, 정리표, 금지 패턴, 메타)
- [x] 4. 순위·등록 — 학습 순서 81→82개, 원본 N≥101만 +1(스크립트 대조 True), 새 블록 101(이전 generator·다음 async-await), 순위 4파일에 107 고정값 0건(navigation의 `107 / 108`은 107번째 블록), '객체' 배열 103→104(24개), ConceptPager·concepts.test 108, helpers·a11y('yield*')·responsive·content-guide·build-output(region 2개, details 6)
- [x] 5. 연결 — generator content.mdx:88·meta.ts:135 문장, related에 yield-star. concepts.test·ConceptPager·generator·yield-star 테스트 116개 통과
- [x] 6. 전체 검증과 브라우저 확인 — lint·format:check·typecheck 통과, npm test 222 파일 8968개 통과. test:build 첫 실행에서 1건 실패(공통 firstProseLine이 첫 문단의 `*`를 지워 `yield*`가 `yield`로 대조됨) → 선례(timers의 `**`)대로 공통 검사는 두고 첫 문단에서 `yield*`를 빼고 둘째 문단에 "여기서 위임은 `yield*` 식으로 하는 위임입니다."를 더함. 재실행: test:build 834개 통과, yield-star 57개·content-integrity·result-tables 통과, 정적 검사 통과. e2e navigation 16 + 새 페이지 관련 8(수정 후 새 페이지 6 재실행) 통과. 브라우저(dev 5174): 학습 순서 101 / 108·이전 generator·다음 async-await, generator 100 / 108 다음 yield-star, async-await 102 / 108 이전 yield-star, 정리표 3행·결과 표 6행(백틱 없음), 퀴즈 6개, 예제 3 퀴즈 오답·정답 피드백, h3의 yield* 정상 표시, generator 88행 링크 텍스트가 코드 서식 yield*, 375px scrollWidth 375, 콘솔 오류 0
- 리뷰 1차(메인 + Opus 교차, 명세 정확성): Critical 0. Opus HIGH 4·MEDIUM 1·LOW 4를 반례 탐침(p1~p4)으로 모두 재현했고, 프로젝트 기준(명세와 다른 서술·근거 없는 주장은 심각도 높음)으로 메인이 모두 반영
  - HIGH(수정): 도입 "안쪽 catch가 잡는다"에 "그 yield를 감싼 try … catch가 있으면" 조건(catch가 yield 밖이면 `outer caught E`) / for...of 닫기를 "예외가 났을 때 … 밖으로 나갈 때"로, 흔한 오해 1은 "루프를 빠져나갈 때(예외·return·break) 인수 없는 return으로"(break도 닫음 `fin | after`) / for...of 닫기의 "인수 없이, 결과 안 씀"에 탐침 추가(return이 R을 돌려줘도 `{"value":"x","done":true} 0`) / generator 예제 3·8을 근거로 든 문장 삭제(예제 8 본문은 "for...of가 버려서가 아니라"라고 적고, 여기서 버려지는 것은 IteratorClose가 받은 return 결과)
  - MEDIUM(수정): 배열과 대비하는 대상을 "catch가 없는 제너레이터"로(본문·모델 4A·퀴즈 4)
  - LOW(수정): 배열 이터레이터는 "next·throw·return 가운데 next만"(체인에 map 등 있음) / 감싸개 정의에 "넘기는 방식을 바꾸는" / 모델 4A 1번 줄 이유를 "고치지 않은 예제 첫 두 줄" / simplifications 2에 "안쪽에 next가 없거나 함수가 아닐 때"
  - 참고(이번 변경 밖, 고치지 않음): generator/content.mdx:88의 기존 문장 "위임 중에 바깥에 return()을 부르면 안쪽 제너레이터의 finally 블록이 실행됩니다"에 "멈춘 yield가 try…finally 안에 있으면" 조건이 없음
  - 재검증 통과: lint·format:check·typecheck, npm test 222 파일 8969개, test:build 834개, e2e navigation 16 + 새 페이지 관련 8
- 외부 검토 반영(2026-12-09, 4건 모두 실행으로 확인 후 수정)
  - 중간 1: for...of 루프 본문에서 예외를 잡는 확인용 코드가 다른 inner로 돌린 값(`{"value":"i2","done":false}`)이라 예제 5와 섞여 읽힘. 예제 5의 inner와 같은 호출 순서로 바꿔 `{"done":true}` / `got undefined | outer caught E | fin`(루프가 계속되어 안쪽이 끝까지 실행됨, 닫힘=return 호출 아님)으로 고치고 탐침도 교체
  - 낮음~중간 2: r=r2 확인용 코드가 예제 1의 outer로 읽히면 `{"value":"o","done":false}`. "예제 1과 다른 코드"라고 밝히고 inner·outer 코드를 문장에 적음. 같은 문제가 생길 수 있는 확인용 코드 4곳(도입부, cleanup, 닫을 때 인수 개수, for...of return)도 바깥·안쪽 코드를 적음. 코드 블록 대신 문장 안 코드로 둔 이유: AGENTS.md "출력을 주장하는 본문 코드 블록은 examples/ 파일을 file=로 가져온다" 규칙(확인용 코드는 concept.test 탐침으로 대조)
  - 낮음 3: 예제 6의 유보를 지우고 "안쪽 첫 next는 undefined를 인수 하나로 받는다, for...of는 인수 없이 부른다"(탐침 `1,1 0,0` 추가). 예제 3의 "TypeError 시점은 주장하지 않는다"를 명세 단계 순서(IteratorClose 다음 TypeError, NOTE의 "The next step")로 교체
  - 낮음 4: "안쪽이 throw로 던질 때도" → "안쪽 throw 메서드가 예외를 던지면(안쪽 제너레이터가 그 예외를 잡지 못하면)"
  - 도입 첫 문단에 `function*`이 들어가 firstProseLine 검사가 깨지지 않게 확인용 코드 문장을 둘째 문단으로 분리
  - 재검증 통과: lint·format:check·typecheck, npm test 222 파일 8970개, test:build 834개, e2e navigation 16 + 새 페이지 관련 8
- reviewedAt: 사용자 결정으로 2026-12-09 기록(meta.ts, concept.test 단언 갱신)

## 구현 결과

### 계획 대비 실제 구현
- 계획한 범위대로 구현했다: 예제 6, 퀴즈 6(정답 위치 1·0·2·1·0·2), 결과 표 6행, 정리표 3행, 오답 모델 10개 치환 실행, 흔한 오해 3, generator 연결, 101번째 이후 순위 +1과 등록(전체 108).
- 달라진 점:
  - 공통 빌드 검사 firstProseLine이 첫 문단의 `*`를 지워 대조하므로, 도입 첫 문단에서 `yield*`·`function*`을 빼고 둘째 문단으로 옮겼다(공통 검사는 바꾸지 않음).
  - 리뷰와 외부 검토로 조건을 더했다: 안쪽 catch는 "그 yield를 감싼 try … catch가 있으면", for...of 닫기는 "루프를 빠져나갈 때(예외·return·break)", 배열과 대비하는 대상은 "catch가 없는 제너레이터".
  - 계획 표현 원칙의 "인수 없이 부른다고 쓰지 않는다"는 외부 검토 뒤 탐침(`1,1 0,0`)을 더해 "안쪽 첫 next는 undefined를 인수 하나로 받는다, for...of는 인수 없이 부른다"로 단정했다. 예제 3의 TypeError 순서도 명세 단계 순서로 단정했다.
  - 확인용 코드는 앞 예제와 섞이지 않게 안쪽·바깥 코드를 문장에 적었다(본문 코드 블록 규칙 때문에 블록으로 바꾸지 않음). 탐침은 12개가 되었다.
- reviewedAt은 사용자 결정으로 2026-12-09.

### 코드 리뷰
- 1차 리뷰(메인 + Opus 교차): 코드 Critical·High 0, 명세 정확성 HIGH 4·MEDIUM 1·LOW 4를 반례 탐침으로 재현해 모두 반영했다.
- 외부 검토 1회: 4건(중간 1, 낮음~중간 1, 낮음 2)을 모두 반영했다. 남긴 Medium·Low 없음.

### 후속 작업
- [ ] generator/content.mdx 88행 "위임 중에 바깥에 return()을 부르면 안쪽 제너레이터의 finally 블록이 실행됩니다"에 "멈춘 yield가 try…finally 안에 있으면" 조건 보충(이번 변경 밖).
- [ ] async 제너레이터의 yield* 전달(Await, AsyncIteratorClose). 별도 개념 후보.

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [무검토 승인] 모델 1A·5A를 "yield*를 for...of로 다시 내보내는 코드로 바꾼 것"으로 만들고 예제 5에서 두 방식을 같은 호출로 비교했다 — 가장 흔한 대체 코드와의 차이(next 인수, throw 위치)가 제목 질문의 답과 직결된다.
- [무검토 승인] 안쪽 return 결과 값을 직접 만든 이터레이터의 return(v)로 보였다 — finally 안의 return으로 값을 바꾸는 방법은 finally 덮어쓰기(error-handling, 뒤 순서)의 주제라서 쓰지 않았다.
- [Claude 판단] Opus 교차 검토의 HIGH 4·MEDIUM 1·LOW 4를 사용자에게 묻지 않고 모두 고쳤다 — 반례 탐침(catch가 yield 밖, break로 닫힘, return 인수 0, 배열 이터레이터 체인)을 직접 재현했고, 이 프로젝트는 명세와 다른 서술을 결과가 맞아도 심각도 높게 본다.
- [Claude 판단] 빌드 검사 실패를 공통 검사 수정이 아니라 첫 문단 문장 조정으로 풀었다 — timers의 `**` 선례가 있고, 공통 테스트를 바꾸면 범위가 넓어진다.
- [Claude 판단] 외부 검토의 "확인용 코드를 코드 블록으로" 권고는 AGENTS.md 규칙(출력을 주장하는 본문 코드 블록은 examples/ 파일) 때문에 문장 안 코드로 안쪽·바깥 코드를 모두 적는 방식으로 반영했다.
- return 분기를 "yield* 자리에서 return이 진행된다"로 쓰고 바깥 finally의 yield 예외를 함께 적었다 — 계획 검토의 Critic 지적과 반례 실행으로 정했다(사용자가 계획을 승인).

#### 배경지식
- yield* 평가는 received를 NormalCompletion(undefined)로 시작해 반복한다. normal이면 [[NextMethod]]를 received의 값 하나로 부르고, throw면 GetMethod(iterator, "throw")가 있으면 부르고 없으면 IteratorClose 뒤 TypeError, return이면 GetMethod(iterator, "return")이 없으면 ReturnCompletion(v), 있으면 부르고 done이면 그 value로 ReturnCompletion, 아니면 그 결과를 내보낸다.
- 동기 yield*는 끝나지 않은 안쪽 결과 객체를 GeneratorYield로 그대로 내보낸다.
- next는 GetIterator 때 한 번 읽어 두고 throw·return은 받을 때마다 찾는다.
- 배열 이터레이터(%ArrayIteratorPrototype%)에는 next만 있고 throw·return이 없다.
- for...of는 안쪽 next를 인수 없이 부르고(IteratorNext), 루프를 빠져나갈 때 IteratorClose로 return을 인수 없이 부르며 그 결과는 객체인지만 본다.

#### 확인 질문
1. 위임 중 바깥에 `g.throw(new Error('boom'))`을 불렀는데 catch가 받은 것이 TypeError이고 message가 boom이 아닌 경우는 언제이고, 그 전에 무슨 일이 일어나는가?
   <details><summary>답</summary>안쪽 이터레이터에 throw가 없을 때다. 명세는 IteratorClose로 안쪽을 닫고(return이 있으면 인수 없이 부른다) 위임 규약 위반 TypeError를 던진다. 원래 예외는 전달되지 않는다. 근거: 예제 3(`closed | outer caught TypeError false`), 예제 4(배열).</details>
2. `g.return('x')`가 `{"value":"R","done":true}`를 돌려주거나 `{"value":"f","done":false}`를 돌려주는 경우는 각각 무엇인가? "바깥도 끝난다"가 틀린 이유는?
   <details><summary>답</summary>안쪽 return이 `{ value: 'R', done: true }`를 돌려주면 yield* 자리에서 R로 return이 진행된다(예제 2 4번 줄). 바깥 try … finally 안에 yield가 있으면 return이 진행되는 중 finally의 yield가 값을 내보내 done이 false다(탐침). return 분기는 yield* 자리의 return 완료일 뿐이다.</details>
3. 예제 6에서 바깥 `next('B')`의 B는 어디로 가고, 안쪽 첫 next는 무엇을 받는가? for...of로 바꾸면 무엇이 달라지는가?
   <details><summary>답</summary>B는 바깥의 `yield 'o1'` 식 값(a)이 된다. 안쪽 첫 next는 received의 초기값 undefined를 인수 하나로 받는다(arguments.length 1). for...of는 next를 인수 없이 부른다(0). 근거: 예제 6, 탐침 `1,1 0,0`.</details>
4. 왜 firstProseLine 실패를 공통 검사를 고치지 않고 본문 첫 문단으로 풀었는가?
   <details><summary>답</summary>검사는 첫 문단에서 마크다운 기호 `*`·`_`·백틱을 지운 뒤 HTML과 대조한다. timers의 `**` 선례처럼 첫 문단에 `*`가 든 코드를 두지 않는 것이 이 저장소의 해결 방식이고, 공통 테스트를 바꾸면 범위가 넓어진다. 근거: 계획 구현 진행 6단계.</details>

