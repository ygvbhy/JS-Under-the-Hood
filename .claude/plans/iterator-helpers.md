# 이터레이터 헬퍼(iterator-helpers) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-16
- 기준: `main` @ `c15b74e`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "이터레이터 헬퍼: it.map(f)는 왜 콜백을 바로 부르지 않을까"가 학습 순서 80번째(전체 120개)로 추가됩니다. 앞은 "이터러블과 for...of", 뒤는 "matchAll"입니다.
- 페이지가 실행 결과로 보이는 것
  - 이터레이터의 map은 부르는 동안 원본에서 값을 꺼내지 않고 콜백도 부르지 않습니다(원본의 next 메서드를 꺼내 두지만 next를 부르지는 않습니다). 결과의 next를 부를 때마다 원본에서 값 하나를 꺼내 콜백에 넘깁니다.
  - filter 뒤에 map을 이으면 값 하나가 filter와 map을 차례로 지나갑니다. 배열은 filter를 모두 끝낸 뒤 map을 시작합니다.
  - take(2)는 두 값을 내준 뒤 next를 한 번 더 부를 때 원본을 닫습니다(원본에 return이 있으면 부름). 두 번째 값을 내줄 때가 아니고, 원본이 먼저 끝나면 닫지 않습니다.
  - return이 없는 배열 이터레이터는 take가 닫을 수 없어서 남은 값을 이어서 읽을 수 있습니다.
  - for...of를 break로 끝내면 헬퍼를 거쳐 원본의 return까지 불립니다. 아직 시작하지 않은 헬퍼의 return()도 원본을 닫습니다.
  - toArray·find 같은 메서드는 부르는 동안 바로 값을 꺼내고, find는 값을 찾으면 읽던 이터레이터를 닫습니다(끝까지 못 찾으면 닫지 않음).
  - 헬퍼는 Iterator.prototype의 메서드라서 직접 만든 일반 이터레이터에는 없고, Iterator.from으로 감싸면 쓸 수 있습니다.
- 예제 7개(예측 퀴즈 7개), 결과 표, 메서드별 비교 표(11행), 흔한 오해 4개를 둡니다.
- "이터러블과 for...of", "matchAll", "제너레이터" 페이지가 "이터레이터 헬퍼는 다루지 않는다"고 적어 둔 문장이 새 페이지를 가리키게 바뀝니다. "제너레이터" 페이지는 본문 한 문장도 바뀝니다(이전 개념 추가 때와 같은 방식, 그 페이지의 검토 날짜는 그대로).
- 80번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 페이지 본문과 예제(위 세 페이지의 미룸 문장 제외).
- "async 제너레이터" 페이지의 "Iterator helpers는 다루지 않는다" 문장은 그대로 둡니다. 새 페이지는 동기 이터레이터의 헬퍼만 다루기 때문입니다(비동기 이터레이터에는 이 헬퍼가 없습니다).
- 사이트 공통 화면과 공통 코드.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/iterator-helpers`, 학습 순서는 로드맵대로 "이터러블과 for...of" 바로 뒤입니다.
- 로드맵 초안은 제너레이터로 예제를 만들었지만, 제너레이터는 뒤 순서 개념(학습 순서 111번째)이라 예제에 쓰지 않습니다. 대신 "이터러블과 for...of"에서 본 것처럼 next와 return을 가진 이터레이터를 직접 만들고, 앞 순서 개념인 Object.setPrototypeOf로 Iterator.prototype을 프로토타입으로 정해 헬퍼를 쓰게 합니다.
- 제목의 예시 코드는 그래서 `g().map(f)` 대신 `it.map(f)`입니다.
- 전역 Iterator는 `instanceof Iterator`와, 이터레이터를 넘긴 Iterator.from만 다룹니다. 배열·문자열 같은 이터러블을 넘긴 Iterator.from, Iterator를 상속하는 클래스, `new Iterator()`가 TypeError인 것은 다루지 않습니다.
- "닫는다"는 "원본에 return이 있으면 부르고, 없으면 아무것도 하지 않는다"로 한 번 정의하고 페이지 전체에서 그 뜻으로만 씁니다.
- 본문에서 예제로 보이지 않는 두 가지(원본이 먼저 끝나면 take가 닫지 않는 것, 끝까지 못 찾은 find가 닫지 않는 것)는 짧은 확인용 코드를 문장에 적고 테스트로 실행해 검증합니다.
- 예제로 자세히 보이는 메서드는 map·filter·take·toArray·find입니다. drop·flatMap·forEach·reduce·some·every는 비교 표 한 행씩으로만 보입니다.
- 시뮬레이터 없이 표와 퀴즈로 만듭니다(로드맵 결정). 실행 순서는 출력 줄 순서로 보입니다.
- ES2025에 추가된 기능이라 책 범위 밖이라는 것을 단순화 목록에 밝힙니다(로드맵 결정).
- 명세는 헬퍼 결과를 제너레이터와 같은 장치로 정의합니다. 이 페이지는 "next가 불릴 때마다 멈춘 자리에서 한 단계씩 이어 간다"로만 설명하고 제너레이터 페이지로 넘깁니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "take는 원본을 끝낸다", "map은 부를 때 아무것도 하지 않는다"처럼 일반화하면 틀립니다. 원본에 return이 없으면 닫을 방법이 없어 남은 값이 그대로 남고(예제 4가 반례), map은 부를 때 원본의 next 메서드를 꺼내 둡니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 7개와 페이지 정보, 표에 들어갈 값을 만듭니다.
2. 본문 — 설명, 퀴즈, 표, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표 값, 금지 표현, 링크를 실행으로 검사합니다.
4. 순위·등록 — 학습 순서 번호와 사이트 전체 테스트의 고정값을 갱신합니다.
5. 연결 — "이터러블과 for...of", "matchAll", "제너레이터"의 미룸 문장을 새 페이지로 연결합니다.
6. 전체 검증과 브라우저 확인.

**규모**: 파일 약 24개(새 파일 12개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 단계 해석과 장 순서, 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 13의 2번(`.claude/plans/concept-roadmap-extras-13.md` 개념 목록 2행, "계획 때 확인할 것" 2번)을 새 개념 페이지로 쓴다.
  - 명세(ES2025)의 Iterator.prototype.map·filter·take·toArray·find, 헬퍼 결과(%IteratorHelperPrototype%의 next·return), take가 한도에 이르면 IteratorClose로 원본을 닫는 단계로 설명한다.
  - `iterable-for-of`의 이터레이터 프로토콜(next·return·IteratorClose)은 링크하고 다시 설명하지 않는다. 제너레이터의 지연 실행도 링크만 한다(뒤 순서).
  - 배열 메서드와 결과·실행 순서를 대비하는 예제(예제 2, 비교 표)를 둔다. 순서 주장은 다른 모델을 배제하는 출력으로(부록 오답 모델).
  - 전역 Iterator·Iterator.from: 이터레이터를 넘긴 Iterator.from과 `instanceof Iterator`만 넣는다(예제 7).
- 유지할 동작: 공통 코드, 다른 개념 본문·예제(5단계의 미룸 문장 제외).
- 제외: drop·flatMap·forEach·reduce·some·every의 자세한 단계(비교 표 행만), 콜백의 두 번째 인수(counter), 콜백이 예외를 던질 때 원본 닫기, 인수 검사(take·drop의 RangeError, 콜백이 함수가 아닐 때 TypeError — 본문에서 "콜백이 함수인지 확인한다"까지만 쓰고 그때 원본을 닫는다는 말은 쓰지 않는다), Iterator 상속 클래스와 `new Iterator()`, Iterator.prototype의 constructor·Symbol.toStringTag 접근자, 꺼내 둔 next를 쓰므로 나중에 원본의 next 프로퍼티를 바꿔도 헬퍼가 예전 next를 부른다는 것(GetIteratorDirect는 축 1에서 한 구절로만), 이터러블·문자열을 넘긴 Iterator.from(GetIteratorFlattenable), Iterator.concat 등 이후 판 기능, 비동기 이터레이터.

## 2. 사실과 추정
### 사실
- 명세(ES2025 단일 페이지 `https://262.ecma-international.org/16.0/`, 초안 multipage `control-abstraction-objects.html` 2026-12-15 사본 `/private/tmp/claude-502/s/772224708651/scratchpad/spec/draft-control-abstraction-objects.html`, ES2025 사본 `/private/tmp/claude-502/s/944311936319/scratchpad/ih/spec/es2025.html`, 추출기 `ih/sec.py`)
  - Iterator.prototype.map(`sec-iterator.prototype.map`): this가 객체가 아니면 TypeError, mapper가 호출 가능하지 않으면 원본을 닫고 TypeError, GetIteratorDirect(O), closure(반복: IteratorStepValue(iterated) → done이면 끝 → Call(mapper, undefined, « value, counter ») → Yield(mapped)) → CreateIteratorFromClosure(closure, "Iterator Helper", %IteratorHelperPrototype%, …) 반환. **map을 부르는 동안 closure는 실행되지 않는다.**
  - filter: 같은 구조, ToBoolean(selected)가 true일 때만 Yield(value).
  - take: 인수 검사 뒤 closure "a. Let remaining be integerLimit. b. Repeat, i. If remaining = 0, then 1. Return ? IteratorClose(iterated, ReturnCompletion(undefined)). … iii. Let value be ? IteratorStepValue(iterated)." → 한도 확인이 원본을 읽기 **전**이다. 그래서 2개를 내준 뒤 세 번째 next에서 원본을 읽지 않고 닫는다.
  - toArray: GetIteratorDirect 후 IteratorStepValue를 done까지 반복, CreateArrayFromList.
  - find: 반복하며 predicate가 참이면 "return ? IteratorClose(iterated, NormalCompletion(value))".
  - %IteratorHelperPrototype%.next: "Return ? GeneratorResume(this value, undefined, "Iterator Helper")."
  - %IteratorHelperPrototype%.return: [[GeneratorState]]가 suspended-start면 completed로 바꾸고 원본에 IteratorClose 후 {value: undefined, done: true}. 아니면 GeneratorResumeAbrupt(return completion) → closure의 Yield 자리에서 "IfAbruptCloseIterator(completion, iterated)"가 원본을 닫는다.
  - IteratorClose(`sec-iteratorclose`): GetMethod(iterator, "return")이 undefined면 아무것도 부르지 않는다(iterable-for-of 본문이 이미 서술 `app/concepts/iterable-for-of/content.mdx:42`).
  - Iterator.from: GetIteratorFlattenable(O, iterate-string-primitives)(값에 Symbol.iterator가 있으면 먼저 불러 이터레이터를 얻음 — `Iterator.from([1,2])`는 `[object Array Iterator]`, 감싸지 않음) → OrdinaryHasInstance(%Iterator%, 이터레이터)가 true면 그 이터레이터를 그대로 돌려주고, 아니면 %WrapForValidIteratorPrototype%을 프로토타입으로 한 래퍼를 돌려준다. 래퍼의 next는 원본의 next를 부르고, 래퍼의 return은 원본에 return이 있으면 부르고 없으면 `{value: undefined, done: true}`를 돌려준다(실측 `typeof w.return` → function, `w.return()` → `{"done":true}`). 이 return 분기는 예제로 보이지 않고 본문에도 쓰지 않는다(Critic 2회차: 원본에 return이 없으면 IteratorClose는 래퍼가 없어도 오류 없이 아무것도 부르지 않으므로 예제 7의 `[1,1]`은 이 분기의 증거가 아니다 — 모델 7A도 `[1,1]`).
  - %IteratorHelperPrototype%[%Symbol.toStringTag%]의 초깃값은 "Iterator Helper"(ES2025 27.1.2.1.3) → `Object.prototype.toString.call(helper)`가 `[object Iterator Helper]`. `type-checking`(302, 앞 순서) `content.mdx:45-49`가 Object.prototype.toString과 Symbol.toStringTag를 다룬다.
  - 닫기 조건(Critic 실측, `ih/probe-mine.js`): take는 원본이 먼저 done이면 IteratorClose를 부르지 않는다(take closure "If value is done, return ReturnCompletion(undefined)" — HTML 태그 때문에 grep으로 글자 대조가 안 되므로 인용하지 않고 풀어 씀). 값이 1, 2, 3이고 return을 기록하는 원본의 `take(5).toArray()` → next 1~4, return 없음, `[1,2,3]`. 값이 정확히 두 개인 원본의 `take(2).toArray()` → next 1 / next 2 / return(원본이 아직 done을 내지 않았으므로). find는 끝까지 못 찾으면 닫지 않는다: 값 1, 2인 원본의 `find((x) => x > 5)` → next 1~3, return 없음, undefined.
  - GetIteratorDirect는 원본의 next를 Get한다: next를 getter로 둔 원본에 map을 부르면 `get next`가 'map을 부른 뒤'보다 먼저 찍힌다(실측). 그래서 "부를 때 아무것도 읽지/하지 않는다"는 틀리고 "원본에서 값을 꺼내지 않는다(next를 부르지 않는다)·콜백을 부르지 않는다"가 맞다.
  - %Iterator% 생성자: 전역 Iterator 프로퍼티의 초깃값, 상속 가능하게 설계됨.
  - 판 차이(ES2025 ↔ 초안): 동작은 같다. 초안은 변수 이름이 obj(ES2025는 O), 헬퍼의 내부 칸이 [[UnderlyingIterators]] 리스트(ES2025는 [[UnderlyingIterator]]), 닫기가 IteratorCloseAll, take에 "numberLimit > 2^53 - 1이면 RangeError" 단계가 더 있고 remaining을 Number로 센다, counter가 Number. → 본문은 내부 칸 이름을 쓰지 않고 "원본 이터레이터"로 쓴다. 인용은 두 판 글자가 같은 문장만: "Return ? IteratorClose(iterated, ReturnCompletion(undefined))."(take), "Let value be ? IteratorStepValue(iterated)."(map·take·filter), "If ToBoolean(result) is true, return ? IteratorClose(iterated, NormalCompletion(value))."(find, 두 판 확인). 구현 때 인용 문장마다 두 사본에서 글자를 다시 grep한다.
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, 스크래치패드 `ih/run.mjs`·`ih/models.mjs`·`ih/table.mjs`, 예제 원본 `ih/ex/`)
  - 예제 7개 출력(부록), `'use strict';` 접두에도 모두 같음.
  - 오답 모델 12개 모두 실제와 다른 출력, strict 접두에도 같은 출력(부록).
  - 비교 표 11행(부록).
  - `Object.prototype.toString.call([1,2].values().map((x) => x))` → `[object Iterator Helper]`, 그 프로토타입의 프로토타입이 `Iterator.prototype`.
- 기존 서술(겹침, `grep -rnE "이터레이터 헬퍼|Iterator\.prototype\.(map|…)|Iterator\.from|\.toArray\(|\.take\(|…" app/concepts` 결과)
  - 미룸 문장 1: `app/concepts/iterable-for-of/meta.ts:110` "이터레이터 헬퍼(Iterator.prototype.map 등)와 전역 Iterator는 ES2025에 추가되어 책 범위 밖이라 다루지 않습니다. Iterator.prototype은 배열 이터레이터의 프로토타입 체인에 있는 객체라는 이름만 언급합니다." → 5단계.
  - 미룸 문장 2: `app/concepts/match-all/meta.ts:96` "matchAll이 돌려주는 이터레이터는 %Iterator.prototype%을 상속하므로 ES2025에 추가된 이터레이터 헬퍼(map, toArray 등)도 쓸 수 있지만, 이 페이지는 헬퍼를 다루지 않습니다." → 5단계. `match-all/concept.test.ts:194-198`은 `typeof it.map`만 검사하고 문장을 고정하지 않는다.
  - `iterable-for-of`(310): next가 본문보다 먼저, break → IteratorClose → return(`content.mdx:36-42`, 예제 4), 끝난 이터레이터 재사용(예제 5), 배열 이터레이터 체인의 %Iterator.prototype%(`content.mdx:46`). → 새 페이지는 이 내용을 전제로 링크한다.
  - `match-all`(315) `content.mdx:54`: matchAll 이터레이터에 return이 없어 break 뒤 이어 꺼낼 수 있음 → 예제 4(배열 이터레이터, return 없음)와 같은 원리. 본문에서 링크해도 되지만 뒤 순서(315)라 "별도 개념"이 아니라 링크로 가리킨다(페이지 있음).
  - `generator`(450): 제너레이터 객체가 %Iterator.prototype%을 상속(`content.mdx:58`). 헬퍼의 "멈췄다 이어 가는" 장치의 링크 대상. 미룸 문장 3: `app/concepts/generator/meta.ts:134` "GeneratorFunction 생성자와 Iterator helpers는 다루지 않습니다."와 본문 `content.mdx:104` "`GeneratorFunction` 생성자, Iterator helpers도 다루지 않습니다." → 5단계(Architect 지적, 영문 "Iterator helpers"는 처음 grep에 안 걸렸음). 선례 c95c15a가 generator meta·content의 미룸 문장을 같은 방식으로 바꾸고 generator의 reviewedAt은 그대로 뒀다. generator 테스트는 이 문장을 고정하지 않는다(grep 결과 없음).
  - `async-generator`(475) `meta.ts:182`·`content.mdx:101`의 "Iterator helpers"는 그대로 둔다: 새 페이지는 동기 이터레이터의 %Iterator.prototype% 헬퍼만 다루고, async 이터레이터에는 ES2025에 헬퍼가 없다.
  - `array-higher-order-functions`(272): 배열 map·filter 콜백 호출 순서. 예제 2의 배열 쪽 전제.
- 순서와 장: 앞 순서로 쓸 수 있는 것 — 화살표 함수(250), 배열 고차 함수(272), 프로토타입 체인·instanceof(170, `app/concepts/prototype-chain/content.mdx:124` "instanceof는 체인에서 prototype을 찾는다"), 프로토타입 바꾸기 Object.setPrototypeOf(309), 이터러블과 for...of·Array.prototype.values(310), typeof(앞). 뒤 순서 — JSON(420, 출력 도구 선례 다수 → 단순화 한 문장), 제너레이터(450), matchAll(315). try...catch는 쓰지 않는다.
- 순위와 고정값: iterable-for-of 79, match-all 80 → 새 순위 80 / 120.
  - `tests/e2e/navigation.spec.ts`: "/ 119" 93곳 → "/ 120", 80 이상 순위 +1, 119 → 120(`:129`, `:137` '119번째', `:201`, `:1460` '119 / 119'), iterable-for-of 블록(`:903-915`)의 다음 href 리터럴 `'/concepts/match-all'` → 새 경로, match-all 블록(`:917-929`)의 이전 href 리터럴 `'/concepts/iterable-for-of'` → 새 경로, 그 사이에 새 블록(80 / 120, 이전 `'/concepts/iterable-for-of'`, 다음 `'/concepts/match-all'`). 이 파일은 ITERABLE_FOR_OF_PATH·MATCH_ALL_PATH를 import하지 않고 리터럴을 쓰므로 인접 블록처럼 리터럴로 쓴다(또는 ITERATOR_HELPERS_PATH import).
  - '객체' 순위 배열(`navigation.spec.ts:152-176`): 80 이상 +1 → '82'→'83', '84'→'85', '99'→'100', '100'→'101', '110'→'111', '115'→'116'(79 이하는 그대로). 개수 25 그대로(새 페이지 title·summary·tags에 '객체'를 넣지 않는다. 검색은 title·summary·tags만 봄 `app/lib/concepts.ts:96-98`).
  - 119 고정 위치: `tests/e2e/responsive.spec.ts:2546`, `app/lib/concepts.test.ts:104,111,112`, `app/components/concept/ConceptPager.test.tsx:18,28`.
  - `tests/e2e/helpers.ts`에 `ITERATOR_HELPERS_PATH`(ITERABLE_FOR_OF_PATH `:111` 근처), a11y.spec·responsive.spec 새 케이스, build-output.test describe(function-tostring `tests/build/build-output.test.ts:2778-2791`과 같은 형태, details 7), `docs/content-guide.md:226` e2e 목록에 slug 추가(function-tostring 뒤). c15b74e와 같은 패턴.
- 선례: c15b74e(function-tostring), c95c15a(generator-finally)의 폴더 구성(meta·content·route·tables.ts·concept.test.ts·examples).
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/iterator-helpers/`(examples 7개, meta.ts, route.tsx, tables.ts)
- 현재: 없음
- 변경
  - examples: 부록 원문 그대로(원본 `/private/tmp/claude-502/s/944311936319/scratchpad/ih/ex/`의 lazy-map.js·pull-order.js·take-close.js·no-return.js·break-close.js·find-close.js·which-iterators.js, `cp`).
  - meta: slug `iterator-helpers`, category `execution`(iterable-for-of와 같음), order 311, reviewedAt null
    - title: "이터레이터 헬퍼: it.map(f)는 왜 콜백을 바로 부르지 않을까"
    - summary(145자, '객체' 없음): "이터레이터 헬퍼 map·filter·take는 부르는 순간 원본에서 값을 꺼내지 않고, 헬퍼의 next를 부를 때마다 원본에서 값을 하나씩 꺼내 체인 끝까지 보냅니다. take·find가 원본의 return을 부르는 때와 배열 메서드와의 차이를 실행 결과로 확인합니다."
    - tags('객체' 없음): '이터레이터 헬퍼', 'iterator helpers', 'Iterator.prototype', 'Iterator.from', 'map', 'filter', 'take', 'toArray', 'find', '지연 평가', 'lazy', 'IteratorClose', 'return'
    - goals(백틱 없음) 4개
      1. 이터레이터의 map·filter·take가 부르는 순간 원본에서 값을 꺼내지 않고 콜백도 부르지 않으며, 결과의 next가 불릴 때마다 원본에서 값 하나를 꺼내 처리한다는 것을 출력 순서로 예측할 수 있다.
      2. 이터레이터 헬퍼 체인에서는 값 하나가 체인 전체를 지나간 뒤 다음 값을 읽고, 배열 메서드 체인은 한 메서드가 배열 전체를 처리한 뒤 다음 메서드로 넘어간다는 차이를 설명할 수 있다.
      3. take가 한도를 채운 뒤 next가 다시 불릴 때, find가 값을 찾았을 때, for...of를 break로 끝낼 때 원본의 return이 불리고, 원본이 먼저 끝나거나 return이 없으면 불리지 않는다는 것을 예측할 수 있다.
      4. 헬퍼가 Iterator.prototype의 메서드라서 그 체인에 없는 직접 만든 이터레이터에는 없고, 이터레이터를 넘긴 Iterator.from이 그런 이터레이터는 감싸고 이미 체인에 있는 이터레이터는 그대로 돌려준다는 것을 설명할 수 있다.
    - prerequisites: { label: '이터러블과 for...of', slug: 'iterable-for-of' }, { label: '배열 고차 함수', slug: 'array-higher-order-functions' }, { label: '프로토타입 바꾸기', slug: 'set-prototype-of' }
    - related: iterable-for-of, array-higher-order-functions, set-prototype-of, prototype-chain, type-checking, arrow-functions, match-all, generator, json
    - simplifications(평문, 백틱 없음) 9개
      1. 이터레이터 헬퍼와 전역 Iterator는 ES2025에 추가되어 책 범위 밖입니다. 예제는 Node 24의 vm에서 스크립트로 실행했고 'use strict'를 붙여도 출력이 같습니다. 예제의 console은 호스트가 제공하는 API입니다.
      2. 명세는 헬퍼가 돌려주는 값(Iterator Helper)을 제너레이터와 같은 장치로 정의합니다. 이 페이지는 next가 불릴 때마다 멈춘 자리에서 한 단계씩 이어 간다는 것만 설명하며, 그 장치는 제너레이터 개념에서 다룹니다.
      3. 예제의 직접 만든 이터레이터는 Object.setPrototypeOf로 Iterator.prototype을 프로토타입으로 정해 헬퍼를 쓰게 했습니다(예제 7의 Iterator.from으로 감싸도 됩니다). Iterator를 상속하는 클래스와 new Iterator(), 배열·문자열 같은 이터러블을 넘긴 Iterator.from(먼저 Symbol.iterator로 이터레이터를 얻습니다)과 감싼 이터레이터의 return 동작은 다루지 않습니다.
      4. drop·flatMap·forEach·reduce·some·every는 비교 표에서 부르는 순간의 동작만 보입니다. 콜백이 받는 두 번째 인수(몇 번째 값인지), 콜백이 예외를 던질 때 원본을 닫는 것, 인수 검사(take의 RangeError, 콜백이 함수가 아닐 때의 TypeError)는 다루지 않습니다.
      5. 헬퍼가 만들 때 꺼내 둔 원본의 next 메서드를 쓴다는 것(GetIteratorDirect)은 한 문장으로만 설명하고 예제로 보이지 않습니다. Iterator.prototype의 constructor·Symbol.toStringTag 접근자, 이후 판에 더해진 Iterator.concat, 비동기 이터레이터는 다루지 않습니다.
      6. next·return과 IteratorClose, for...of의 break는 이터러블과 for...of 개념에서 다룬 것을 전제로 합니다.
      7. 출력에 결과 객체와 배열을 보이려고 JSON.stringify를 씁니다(JSON 개념). JSON.stringify는 값이 undefined인 프로퍼티를 빼므로 끝난 결과 객체가 {"done":true}로 보입니다.
      8. 명세 링크는 현재 초안입니다. ES2025판과 초안은 헬퍼가 원본을 가리키는 내부 칸의 이름과 변수 이름, take의 인수 검사 한 단계가 다르지만 이 페이지가 보이는 동작은 같습니다. 인용은 두 판에 글자가 같은 문장만 씁니다.
      9. matchAll이 돌려주는 이터레이터가 Iterator.prototype을 상속한다는 것은 matchAll 개념에서 다룹니다.
    - examples(expectedOutput은 부록 출력 그대로)
    - references: ECMAScript Iterator.prototype.map(`https://tc39.es/ecma262/#sec-iterator.prototype.map`), take(`#sec-iterator.prototype.take`), find(`#sec-iterator.prototype.find`), %IteratorHelperPrototype%.return(`#sec-%25iteratorhelperprototype%25.return`, 구현 때 실제 열리는 앵커 형식 확인), Iterator.from(`#sec-iterator.from`), IteratorClose(`#sec-iteratorclose`), MDN en-US Iterator(`https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Iterator`). 구현 때 curl로 200과 앵커 존재 확인.
  - tables.ts
    - resultRows 7행: 첫 칸 `예제 N: <제목>`(본문 `### 예제 N: …` 제목과 같음). 제목: 1 "map은 next가 불릴 때 값을 하나씩 꺼낸다", 2 "filter와 map 체인: 배열과 이터레이터", 3 "take는 다음 next에서 원본을 닫는다", 4 "return이 없는 원본은 닫히지 않는다", 5 "break와 return()은 원본까지 닫는다", 6 "find는 부르는 동안 값을 꺼내고 찾으면 닫는다", 7 "헬퍼가 있는 이터레이터와 Iterator.from", 결과 칸은 expectedOutput을 ` / `로 이은 값. 본문은 `{resultRows.map((row) => (`로 그리고 concept.test가 검사한다.
    - methodRows 11행(호출 / 돌려주는 것 / 부르는 동안 원본 기록 / 결과). 부록 "비교 표" 값. 결과 칸 표시 함수(테스트도 같은 함수로 대조): `(r) => (r !== null && typeof r === 'object' && !Array.isArray(r) ? Object.prototype.toString.call(r) : String(JSON.stringify(r)))` → 헬퍼는 `[object Iterator Helper]`, 배열은 `[1,2,3]`, forEach는 `undefined`, 나머지는 JSON 값. 기록 칸은 log를 ` / `로 이은 값, 비면 `없음`.
- 이유: 기존 개념 폴더 패턴(c15b74e). 출력 줄 순서가 곧 실행 순서의 증거라 next·콜백이 각각 console.log한다. 결과 객체는 JSON.stringify로 한 줄.
- 주의사항: examples는 포맷하지 않는다(`app/concepts/*/examples/**`는 Prettier·ESLint 제외). 예제는 앞 순서 문법만(제너레이터·템플릿 리터럴·try 없음). simplifications가 개념 이름으로 가리키는 페이지(제너레이터, 이터러블과 for...of, JSON)는 related에 있다. 예제 파일 LF, 끝 줄바꿈 하나.
- 완료 조건: `npx vitest run tests/examples.test.ts -t iterator-helpers`에서 예제 7개 통과, 예제가 부록 원문과 같음(스크래치패드가 지워졌으면 부록이 기준), summary 160자 이하·'객체' 없음.

### 2. 본문
- 대상: `app/concepts/iterator-helpers/content.mdx`
- 변경: 필수 h2(동작 원리/예제/결과와 이유). 첫 문단은 질문으로 시작하고 전제 링크([이터러블과 for...of](/concepts/iterable-for-of), [배열 고차 함수](/concepts/array-higher-order-functions))와 실행 환경(Node vm, console은 호스트 API)을 밝힌다. 첫 문단에 `*`를 쓰지 않는다. 동작 원리 h3 6개(제목에 `{`·`}` 없음)
  1. **헬퍼는 부를 때 원본에서 값을 꺼내지 않는다**: map은 this를 원본으로 잡고 콜백이 함수인지 확인하고 원본의 next 메서드를 꺼내 둔 뒤(GetIteratorDirect, next를 부르지는 않음), 나중에 실행할 단계(값 하나 읽기 → 콜백 → 내주기)를 담은 헬퍼 결과를 돌려준다. 그 단계는 결과의 next가 불릴 때 실행되고, 값 하나를 내주면 멈췄다가 다음 next에서 이어 간다("Let value be ? IteratorStepValue(iterated)." 인용). 그래서 예제 1의 'map을 부른 뒤'가 맨 처음이고 next 1 → map 1 → 결과 순서다. 명세가 이 결과를 제너레이터와 같은 장치로 정의한다는 것은 한 문장 + [제너레이터](/concepts/generator) 링크. 예제 1의 Object.setPrototypeOf는 헬퍼를 쓰려고 Iterator.prototype을 프로토타입으로 정한 것이라는 한 문장(이유는 축 6, [프로토타입 바꾸기](/concepts/set-prototype-of) 링크).
  2. **값 하나가 체인 끝까지 간다**: filter의 결과에 map을 부르면 map의 원본은 filter의 결과다. toArray가 map 결과의 next를 부르면 map이 filter 결과의 next를, filter가 배열 이터레이터의 next를 부른다. filter는 조건이 참인 값이 나올 때까지 원본을 읽는다. 배열의 filter는 새 배열을 다 만든 뒤 map이 시작한다([배열 고차 함수](/concepts/array-higher-order-functions)). 예제 2.
  3. **take는 한도를 채운 뒤 다음 next에서 원본을 닫는다**: take의 단계는 원본을 읽기 전에 남은 개수가 0인지 본다. 0이면 "Return ? IteratorClose(iterated, ReturnCompletion(undefined))."(인용) — IteratorClose는 원본의 return을 찾아 부른다([이터러블과 for...of](/concepts/iterable-for-of)에서 본 것). 그래서 두 값을 내줄 때는 닫지 않고, 세 번째 next에서 원본을 읽지 않은 채 닫는다(예제 3). 무한 이터레이터도 take로 끝낼 수 있다. 끝난 헬퍼의 next는 계속 끝 결과다. 반대로 한도를 채우기 전에 원본이 done을 내면 그대로 끝나고 닫지 않는다. 확인용 코드는 문장에 원문을 적는다: 값이 1, 2, 3이고 next와 return을 기록하는 원본(축 3에서 이 문장으로 처음 정의하고, 축 5의 확인용 코드와 비교 표가 "축 3의 원본"으로 다시 가리킴)에 `take(5).toArray()`를 부르면 next가 네 번 불리고 return은 불리지 않으며 결과는 `[1,2,3]`(concept.test가 실행해 대조). 첫머리에서 "닫는다 = IteratorClose: 원본에 return이 있으면 부르고 없으면 아무것도 하지 않는다"를 한 번 정의한다(이후 축은 이 뜻으로만 씀).
  4. **return이 없는 원본은 닫히지 않는다**: IteratorClose는 return 메서드가 없으면 아무것도 부르지 않는다. 배열 이터레이터에는 return이 없으므로(예제 4의 1행 `undefined`) take(2).toArray() 뒤에도 같은 이터레이터에서 남은 값 3, 4, 5를 읽는다. take가 세 번째 값을 미리 읽지 않는다는 것도 이 출력이 보인다(4번째가 아니라 3부터). [matchAll](/concepts/match-all)의 이터레이터도 return이 없어 break 뒤 이어 꺼낼 수 있다는 것과 같은 원리.
  5. **헬퍼를 닫으면 원본도 닫힌다**: for...of를 break로 끝내면 IteratorClose가 헬퍼의 return을 부른다. 헬퍼의 return은 멈춰 있던 단계를 return으로 끝내고, 그 자리의 단계가 원본을 닫는다. 아직 next를 한 번도 부르지 않은 헬퍼의 return()은 단계를 시작하지 않고 바로 원본을 닫는다(예제 5). find·some·every는 결과가 정해지면 자기가 읽던 이터레이터를 닫고, 끝까지 결과가 정해지지 않아 done이 나오면 닫지 않는다(확인용 코드: 같은 원본의 `find((x) => x > 5)`는 next 네 번, return 없음, undefined — concept.test가 대조. "If ToBoolean(result) is true, return ? IteratorClose(iterated, NormalCompletion(value))." 인용). 예제 6은 find가 filter 결과를 닫고, 그 닫기가 원본까지 이어진다. toArray·find처럼 헬퍼를 돌려주지 않는 메서드는 부르는 동안 자기(this) 이터레이터의 next를 결과가 정해지거나 done이 나올 때까지 부른다(예제 6에서 find가 직접 부르는 것은 filter 결과의 next이고, filter가 다시 원본의 next를 부른다. 'filter를 부른 뒤'가 next 1보다 앞).
  6. **헬퍼는 Iterator.prototype에 있다**: 헬퍼는 Iterator.prototype의 메서드다. 전역 Iterator의 prototype 프로퍼티가 [이터러블과 for...of](/concepts/iterable-for-of)에서 본 %Iterator.prototype%이라는 것을 한 문장으로 밝힌다(예제 7의 `arrayIt instanceof Iterator`가 true). 배열 이터레이터·헬퍼 결과는 체인에 Iterator.prototype이 있어 쓸 수 있고([matchAll](/concepts/match-all)의 이터레이터도 같다), next만 가진 일반 객체 이터레이터는 체인에 없어 쓸 수 없다([프로토타입 체인](/concepts/prototype-chain), instanceof). 이터레이터를 넘긴 Iterator.from은 이미 체인에 있으면 그대로 돌려주고, 아니면 감싼 이터레이터를 돌려준다. 감싼 이터레이터의 next는 원본의 next를 부른다(예제 7의 `wrapped.take(2).toArray()`가 `[1,1]`). 감싼 이터레이터의 return 동작은 쓰지 않는다(단순화 3). 예제 7의 `[1,1]`을 return과 엮어 "그래서 오류 없이 끝난다"처럼 쓰지 않는다(return이 없는 이터레이터를 닫아도 오류가 나지 않는 것은 축 4의 IteratorClose 규칙). "이터레이터를 넘기면"은 "Symbol.iterator가 자기 자신을 돌려주는 이터레이터를 넘기면"으로 쓴다(Iterator.from도 먼저 Symbol.iterator를 부르기 때문, 배열 이터레이터는 상속한 메서드가 this를 돌려줌).
- 비교 표(축 5 끝, h3 아님): "부르는 순간 무엇을 하나" — 호출 / 돌려주는 것 / 부르는 동안 원본 기록 / 결과(methodRows). 표 앞 문장: 원본은 값 1, 2, 3을 내고 next와 return을 기록하는 이터레이터다. 결과 칸은 헬퍼면 Object.prototype.toString의 결과, 그 밖에는 JSON.stringify 값이다. 헬퍼 결과의 프로토타입(%IteratorHelperPrototype%)의 Symbol.toStringTag가 "Iterator Helper"라서 `[object Iterator Helper]`가 나온다([타입 확인 방법](/concepts/type-checking)). 표 아래: 헬퍼를 돌려주는 다섯 메서드는 기록이 없고, 나머지는 부르는 동안 원본을 읽으며, some·every·find는 결과가 정해지면 return을 부른다.
- "이 페이지가 다루지 않는 것" h3: 단순화 4·5 내용과 판 문장.
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행"), 결과 객체와 배열은 JSON.stringify로 찍는다는 것.
- 퀴즈 7개(PredictQuiz). 선택지는 [실제 출력, 모델 출력]의 줄을 ' / '로 이은 값(question에 "출력 줄을 ' / '로 이어 적은 값" 안내, function-tostring 선례). 정답 위치는 부록 표대로 섞는다. 따옴표가 든 선택지는 `choices={[ … ]}` JS 배열 식으로 쓴다.
- 결과와 이유: 결과 표(resultRows) + 예제별 설명(모델 이름·출력·실제와 다른 줄) + 흔한 오해 4개
  1. "이터레이터의 map도 배열 map처럼 바로 전부 처리한다" → 부를 때는 원본에서 값을 꺼내지 않고 콜백도 부르지 않으며 next마다 하나(예제 1, 모델 1A·1B)
  2. "filter().map() 체인은 이터레이터에서도 filter를 다 끝내고 map을 한다" → 값 하나가 끝까지(예제 2, 모델 2A)
  3. "take(n)은 n번째 값을 내줄 때 원본을 끝낸다" → 한도를 채운 뒤 그다음 next에서 닫고, 원본에 return이 없으면 닫을 수 없으며, 원본이 먼저 끝나면 닫지 않는다(예제 3·4, 확인용 코드, 모델 3A·4A·4B)
  4. "헬퍼는 모든 이터레이터에 있다" → Iterator.prototype을 상속한 것만(예제 7, 모델 7A)
- 주의사항
  - "take는 원본을 끝낸다/닫는다"로 일반화하지 않는다. "원본에 return이 있으면 부른다"로 쓴다(예제 4 반례). find·some·every도 "결과가 정해지면" 조건을 붙인다.
  - "헬퍼는 부를 때 아무것도 읽지/하지 않는다"로 쓰지 않는다(원본의 next 메서드를 꺼내 둠, next getter 실측). "값을 꺼내지 않는다·next를 부르지 않는다·콜백을 부르지 않는다"로 쓴다.
  - "헬퍼를 돌려주지 않는 메서드는 원본을 읽는다"가 아니라 "자기(this) 이터레이터의 next를 부른다"로 쓴다(체인에서 find가 직접 읽는 것은 filter 결과).
  - 인수 검사에서 원본을 닫는다는 말은 쓰지 않는다(제외 범위).
  - "지연 평가"는 명세 용어가 아니다. 처음 쓸 때 "next가 불릴 때 한 단계씩"으로 풀고 명세 용어처럼 쓰지 않는다.
  - 헬퍼 결과를 "제너레이터"라고 부르지 않는다(명세는 제너레이터와 같은 장치로 정의할 뿐, 헬퍼 결과는 제너레이터 객체가 아니다: 프로토타입이 %IteratorHelperPrototype%).
  - 엔진 구현(지연 실행을 "저장해 둔다" 등)으로 서술하지 않는다.
  - 내부 칸 이름([[UnderlyingIterator]]/[[UnderlyingIterators]])은 판마다 다르니 쓰지 않는다.
  - 확인용 코드 문장은 바로 앞 예제 코드로 읽히므로 다른 코드면 원문을 문장에 적는다.
  - 표 칸에 `<` 쓰지 않음, `<th>` 한 줄, 코드 칸 nowrap, 긴 코드 칸은 `<code>{'...'}</code>` 한 줄, Prettier 통과. MDX 본문의 `{`·`}`는 코드 스팬 안에서만.
- 완료 조건: `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, 동작 원리의 h3 목록이 위 6개 + "이 페이지가 다루지 않는 것"(7개)과 일치.

### 3. 개념 테스트
- 대상: `app/concepts/iterator-helpers/concept.test.ts`
- 변경(function-tostring concept.test 패턴)
  - 예제 출력: runExample로 실행해 expectedOutput과 같고 `'use strict';` 접두에도 같음.
  - 결과 표: `{resultRows.map((row) => (`, region aria-label "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 행 7개, `row.output === expectedOutput.join(' / ')`, `### ${row.example}` 제목이 본문에 있음.
  - 오답 모델: 부록 "오답 모델"의 변환(`rep(code, from, to)`는 치환 대상이 정확히 한 번 나와야 함, 필요하면 앞에 함수 정의를 붙임)을 예제 원문에 적용해 실행한 출력이 부록의 모델 출력과 같고(strict 접두에도 같음) 실제 출력과 다르다. 본문 "결과와 이유"의 예제별 설명이 모델 이름과 출력을 적고 테스트가 그 문장을 찾는다.
  - 퀴즈: content.mdx에서 `choices={…}` 식을 뽑아 vm으로 평가한 배열이 [실제 출력, 모델 출력들]의 줄을 ' / '로 이은 문자열 집합과 같고 answer가 실제 출력 위치(function-tostring concept.test와 같은 방식).
  - 비교 표: `{methodRows.map((row) => (`, region aria-label "비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 머리글 4개, 행 11개. 각 행의 호출을 부록 "비교 표"의 원본 코드와 함께 실행해 기록·결과 칸과 대조.
  - 명세 인용: 2절의 인용 문장 3개가 본문에 글자 그대로.
  - 확인용 코드: 축 3의 `take(5).toArray()`(next 1~4, return 없음, [1,2,3])와 축 5의 `find((x) => x > 5)`(next 1~4, return 없음, undefined)를 비교 표와 같은 원본으로 실행해 대조하고, 본문에 그 코드 원문이 있는지 확인.
  - 금지 표현(이유 주석): 본문·meta 문자열에 '저장', '기억', '보관'(엔진 구현 서술), /(부를 때|부르는 순간|부르는 동안|불러도)[^.]{0,20}아무것도/(GetIteratorDirect가 next를 읽음 — "닫는다" 정의 문장의 "없으면 아무것도 하지 않는다"는 걸리지 않게 문맥으로 한정, iterable-for-of 본문과 같은 표현)가 없음. "take는 원본을 끝" 같은 일반화 문장이 없고 "return이 있으면" 한정 문장이 있음. 헬퍼 결과를 "제너레이터 객체"라 부르는 문장이 없음.
  - 링크: 본문 내부 링크가 iterable-for-of·array-higher-order-functions·set-prototype-of·prototype-chain·type-checking·generator·match-all만 가리키고, simplifications의 개념 이름(제너레이터, 이터러블과 for...of, JSON, matchAll)이 related와 대응.
- 완료 조건: `npx vitest run app/concepts/iterator-helpers` 통과, 오답 모델 12개가 모두 실제와 다른 줄을 가짐.

### 4. 순위·등록
- 대상: `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 변경: 2절 "순위와 고정값"대로. a11y(axe)·responsive(가로 스크롤)·build-output(region 2개, details `toBe(7)`)·content-guide 목록(function-tostring 뒤에 iterator-helpers)은 c15b74e와 같은 형태.
- 주의사항: 순위 대조는 숫자뿐 아니라 pager href(이전·다음)까지 확인. 80 이상 블록(약 40개)은 스크립트로 바꾼 뒤 diff를 확인한다.
- 완료 조건: `npx vitest run app/lib app/components` 통과, navigation.spec은 6단계(build 뒤).

### 5. 연결
- 대상: `app/concepts/iterable-for-of/meta.ts`, `app/concepts/match-all/meta.ts`, `app/concepts/generator/meta.ts`, `app/concepts/generator/content.mdx`
- 변경
  - iterable-for-of `:110` → "이터레이터 헬퍼(Iterator.prototype.map 등)와 전역 Iterator는 ES2025에 추가되어 책 범위 밖이며 이터레이터 헬퍼 개념에서 다룹니다. 이 페이지는 Iterator.prototype을 배열 이터레이터의 프로토타입 체인에 있는 객체라는 이름만 언급합니다." related에 'iterator-helpers' 추가.
  - match-all `:96` → "matchAll이 돌려주는 이터레이터는 %Iterator.prototype%을 상속하므로 ES2025에 추가된 이터레이터 헬퍼(map, toArray 등)도 쓸 수 있습니다. 헬퍼는 이터레이터 헬퍼 개념에서 다룹니다." related에 'iterator-helpers' 추가.
  - generator meta `:134` "GeneratorFunction 생성자와 Iterator helpers는 다루지 않습니다." → "GeneratorFunction 생성자는 다루지 않습니다. Iterator helpers는 이터레이터 헬퍼 개념에서 다룹니다." related에 'iterator-helpers' 추가.
  - generator content `:104` "`GeneratorFunction` 생성자, Iterator helpers도 다루지 않습니다." → "`GeneratorFunction` 생성자도 다루지 않습니다. Iterator helpers는 [이터레이터 헬퍼](/concepts/iterator-helpers)에서 다룹니다." 같은 문단의 다른 문장은 그대로.
  - async-generator는 바꾸지 않는다(2절).
- 이유: AGENTS.md 링크 규칙(대상 페이지가 그 하위 주제를 실제로 다룸).
- 주의사항: iterable-for-of·match-all 본문(content.mdx)은 바꾸지 않는다. generator는 content.mdx의 그 한 문장만 바꾸고 reviewedAt은 그대로 둔다(선례 c95c15a). 세 concept.test는 이 문장을 고정하지 않는다(grep 확인). generator 본문의 그 문장에 새 링크가 생기므로 generator concept.test에 링크 허용 목록이 있으면 갱신한다.
- 완료 조건: `npx vitest run app/concepts/iterable-for-of app/concepts/match-all app/concepts/generator tests/content-integrity.test.ts` 통과, 세 meta에 "이터레이터 헬퍼 개념에서 다룹니다" 문장, generator content.mdx에 `/concepts/iterator-helpers` 링크.

### 6. 전체 검증과 브라우저 확인
- 명령: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "iterator-helpers|이터레이터 헬퍼|홈 학습 순서 보기"`. 공통 코드는 바꾸지 않으므로 전체 e2e는 하지 않는다.
- 브라우저(dev 서버 재시작 후): `/concepts/iterator-helpers`에서 제목, 퀴즈 7개, 결과 표·비교 표, pager(이전 이터러블과 for...of, 다음 matchAll), 375px 가로 스크롤 없음, 다크 모드, 콘솔 오류 0. 회귀: iterable-for-of·match-all pager와 단순화 문장, generator 본문 링크.
- 완료 조건: 위 명령 모두 통과, 브라우저 시나리오 확인.

## 4. 검증 방법
- 정적: lint, format:check, typecheck, npm test(예제 L1, result-tables, content-integrity, 개념 테스트), test:build.
- e2e: navigation.spec 전체 + 새 페이지 관련(a11y, responsive, 홈 학습 순서 보기).
- 브라우저: 3절 6단계 시나리오.

## 마무리 때 할 일
- finalize 때 `.claude/plans/concept-roadmap-extras-13.md` 2번 상태를 '완료'로 바꾸고 진행 기록을 더한다(로드맵 문서는 c15b74e에 커밋됨). 2번 행의 가제(`g().map(f)` → `it.map(f)`)와 오해 포인트(제너레이터 예 → 직접 만든 이터레이터, take는 다 채운 뒤 다음 next에서 닫음)도 실제에 맞게 고친다.

## 부록

### 예제 (원본 `ih/ex/`)

#### lazy-map.js
```js
function counter(limit) {
  var n = 0;
  return Object.setPrototypeOf({
    next() {
      n++;
      console.log('next ' + n);
      return n <= limit ? { value: n, done: false } : { value: undefined, done: true };
    },
  }, Iterator.prototype);
}
var tens = counter(3).map((x) => {
  console.log('map ' + x);
  return x * 10;
});
console.log('map을 부른 뒤');
console.log(JSON.stringify(tens.next()));
console.log(JSON.stringify(tens.next()));
```
#### pull-order.js
```js
var isEven = (x) => {
  console.log('filter ' + x);
  return x % 2 === 0;
};
var square = (x) => {
  console.log('map ' + x);
  return x * x;
};
var nums = [1, 2, 3, 4];
console.log(JSON.stringify(nums.filter(isEven).map(square)));
console.log('---');
console.log(JSON.stringify(nums.values().filter(isEven).map(square).toArray()));
```
#### take-close.js
```js
function naturals() {
  var n = 0;
  return Object.setPrototypeOf({
    next() {
      n++;
      console.log('next ' + n);
      return { value: n, done: false };
    },
    return() {
      console.log('return');
      return { done: true };
    },
  }, Iterator.prototype);
}
var firstTwo = naturals().take(2);
console.log(JSON.stringify(firstTwo.next()));
console.log(JSON.stringify(firstTwo.next()));
console.log('두 값을 받은 뒤');
console.log(JSON.stringify(firstTwo.next()));
console.log(JSON.stringify(firstTwo.next()));
console.log(JSON.stringify(naturals().take(2).toArray()));
```
#### no-return.js
```js
var it = [1, 2, 3, 4, 5].values();
console.log(typeof it.return);
console.log(JSON.stringify(it.take(2).toArray()));
console.log(JSON.stringify(it.toArray()));
```
#### break-close.js
```js
function naturals() {
  var n = 0;
  return Object.setPrototypeOf({
    next() {
      n++;
      console.log('next ' + n);
      return { value: n, done: false };
    },
    return() {
      console.log('return');
      return { done: true };
    },
  }, Iterator.prototype);
}
for (var x of naturals().map((v) => v * 10)) {
  console.log(x);
  if (x === 20) break;
}
console.log('---');
var unused = naturals().map((v) => v * 10);
console.log(JSON.stringify(unused.return()));
console.log(JSON.stringify(unused.next()));
```
#### find-close.js
```js
function naturals() {
  var n = 0;
  return Object.setPrototypeOf({
    next() {
      n++;
      console.log('next ' + n);
      return { value: n, done: false };
    },
    return() {
      console.log('return');
      return { done: true };
    },
  }, Iterator.prototype);
}
var lazy = naturals().filter((x) => x % 3 === 0);
console.log('filter를 부른 뒤');
console.log(lazy.find((x) => x > 4));
```
#### which-iterators.js
```js
var plain = { next() { return { value: 1, done: false }; } };
console.log(typeof plain.map);
var wrapped = Iterator.from(plain);
console.log(wrapped === plain, typeof wrapped.map);
console.log(JSON.stringify(wrapped.take(2).toArray()));
var arrayIt = [1, 2].values();
console.log(typeof arrayIt.map, Iterator.from(arrayIt) === arrayIt);
console.log(arrayIt instanceof Iterator, plain instanceof Iterator);
```

### 예제 출력 (Node 24 vm, strict 접두에도 같음)
1. lazy-map: `map을 부른 뒤` / `next 1` / `map 1` / `{"value":10,"done":false}` / `next 2` / `map 2` / `{"value":20,"done":false}`
2. pull-order: `filter 1` / `filter 2` / `filter 3` / `filter 4` / `map 2` / `map 4` / `[4,16]` / `---` / `filter 1` / `filter 2` / `map 2` / `filter 3` / `filter 4` / `map 4` / `[4,16]`
3. take-close: `next 1` / `{"value":1,"done":false}` / `next 2` / `{"value":2,"done":false}` / `두 값을 받은 뒤` / `return` / `{"done":true}` / `{"done":true}` / `next 1` / `next 2` / `return` / `[1,2]`
4. no-return: `undefined` / `[1,2]` / `[3,4,5]`
5. break-close: `next 1` / `10` / `next 2` / `20` / `return` / `---` / `return` / `{"done":true}` / `{"done":true}`
6. find-close: `filter를 부른 뒤` / `next 1` / `next 2` / `next 3` / `next 4` / `next 5` / `next 6` / `return` / `6`
7. which-iterators: `undefined` / `false function` / `[1,1]` / `function true` / `true false`

### 오답 모델 (`ih/models.mjs`, 치환은 예제 원문에서 정확히 한 번, 12개 모두 strict 접두에도 같은 출력, 모두 실제와 다름)
| 모델 | 예제 | 변환 | 출력 |
| - | - | - | - |
| 1A 즉시(map이 원본을 끝까지 읽고 콜백도 모두 부름) | 1 | `counter(3).map(` → `eagerMap(counter(3), `, 앞에 `function eagerMap(it, f) { var out = []; var r; while (!(r = it.next()).done) out.push(f(r.value)); return out.values(); }` | next 1 / map 1 / next 2 / map 2 / next 3 / map 3 / next 4 / map을 부른 뒤 / {"value":10,"done":false} / {"value":20,"done":false} |
| 1B 첫 next에 한꺼번에 | 1 | `counter(3).map(` → `batchMap(counter(3), `, 앞에 `function batchMap(it, f) { var buf = null; return { next() { if (!buf) { var vals = []; var r; while (!(r = it.next()).done) vals.push(r.value); buf = vals.map(f).values(); } return buf.next(); } }; }` | map을 부른 뒤 / next 1 / next 2 / next 3 / next 4 / map 1 / map 2 / map 3 / {"value":10,"done":false} / {"value":20,"done":false} |
| 2A 단계별(이터레이터 체인도 filter 전부 뒤 map 전부) | 2 | `nums.values().filter(isEven).map(square).toArray()` → `nums.values().toArray().filter(isEven).map(square)` | (앞 7줄 같음) / --- / filter 1 / filter 2 / filter 3 / filter 4 / map 2 / map 4 / [4,16] |
| 3A 바로 닫기(두 번째 값을 내줄 때 닫음) | 3 | 두 `naturals().take(2)`를 `eagerCloseTake(naturals(), 2)`로, 앞에 `function eagerCloseTake(it, k) { var left = k; var h = { next() { if (left === 0) return { value: undefined, done: true }; left--; var r = it.next(); if (left === 0) it.return(); return r; } }; return Object.setPrototypeOf(h, Iterator.prototype); }` | next 1 / {"value":1,"done":false} / next 2 / return / {"value":2,"done":false} / 두 값을 받은 뒤 / {"done":true} / {"done":true} / next 1 / next 2 / return / [1,2] |
| 3B 닫지 않음 | 3 | 같은 자리를 `noCloseTake`로, 앞에 3A에서 `if (left === 0) it.return();`을 뺀 함수 | next 1 / {"value":1,"done":false} / next 2 / {"value":2,"done":false} / 두 값을 받은 뒤 / {"done":true} / {"done":true} / next 1 / next 2 / [1,2] |
| 4A 끝까지 읽기 | 4 | `it.take(2).toArray()` → `it.toArray().slice(0, 2)` | undefined / [1,2] / [] |
| 4B 한 칸 더 읽기(다 찼는지 보려고 세 번째 값까지 읽음) | 4 | `it.take(2).toArray()` → `it.take(3).toArray().slice(0, 2)` | undefined / [1,2] / [4,5] |
| 5A 헬퍼만 닫힘(break가 원본의 return을 부르지 않음) | 5 | `for (var x of naturals().map((v) => v * 10)) {` → `for (var x of noReturn(naturals().map((v) => v * 10))) {`, 앞에 `function noReturn(h) { return { [Symbol.iterator]() { return this; }, next() { return h.next(); } }; }` | next 1 / 10 / next 2 / 20 / --- / return / {"done":true} / {"done":true} |
| 5B 시작 전 return()은 원본을 건드리지 않음 | 5 | `console.log(JSON.stringify(unused.return()));` 앞에 `unused = [].values().map((v) => v);` 줄 삽입 | next 1 / 10 / next 2 / 20 / return / --- / {"done":true} / {"done":true} |
| 6A find도 원본을 닫지 않음 | 6 | `lazy.find((x) => x > 4)` → `lazy.filter((x) => x > 4).next().value` | filter를 부른 뒤 / next 1 / … / next 6 / 6 |
| 7A 모든 이터레이터에 헬퍼가 있음 | 7 | 1행 객체 리터럴을 `Object.setPrototypeOf({ … }, Iterator.prototype)`로 | function / true function / [1,1] / function true / true true |
| 7B Iterator.from은 늘 새로 감쌈 | 7 | `Iterator.from(arrayIt) === arrayIt` → `Iterator.from({ next() { return arrayIt.next(); } }) === arrayIt` | undefined / false function / [1,1] / function false / true false |

퀴즈 선택지: 예제 1 [실제, 1A, 1B], 2 [2A, 실제], 3 [3A, 실제, 3B], 4 [4A, 4B, 실제], 5 [실제, 5A, 5B], 6 [6A, 실제], 7 [7A, 7B, 실제]. 정답 위치 0, 1, 1, 2, 0, 1, 2.

### 비교 표 (`ih/table.mjs`)
원본: `var log = []; function src() { var n = 0; return Object.setPrototypeOf({ next() { n++; log.push('next ' + n); return n <= 3 ? { value: n, done: false } : { value: undefined, done: true }; }, return() { log.push('return'); return { done: true }; } }, Iterator.prototype); }`, 각 행은 `var r = src().<호출>;` 뒤 log와 r을 본다.

| 호출 | 돌려주는 것 | 부르는 동안 원본 기록 | 결과 |
| - | - | - | - |
| map((x) => x * 10) | 헬퍼 | 없음 | [object Iterator Helper] |
| filter((x) => x > 1) | 헬퍼 | 없음 | [object Iterator Helper] |
| take(1) | 헬퍼 | 없음 | [object Iterator Helper] |
| drop(1) | 헬퍼 | 없음 | [object Iterator Helper] |
| flatMap((x) => [x, x]) | 헬퍼 | 없음 | [object Iterator Helper] |
| toArray() | 배열 | next 1 / next 2 / next 3 / next 4 | [1,2,3] |
| forEach((x) => {}) | undefined | next 1 / next 2 / next 3 / next 4 | undefined |
| reduce((a, b) => a + b) | 값 | next 1 / next 2 / next 3 / next 4 | 6 |
| some((x) => x === 2) | 불리언 | next 1 / next 2 / return | true |
| every((x) => x < 2) | 불리언 | next 1 / next 2 / return | false |
| find((x) => x === 2) | 값 | next 1 / next 2 / return | 2 |

## 구현 진행

- baseline (2026-12-16, `c15b74e`): lint 통과 / format:check 통과 / typecheck 통과 / npm test 통과 / test:build·e2e 미실행(6단계에서 실행)
- 작업 전 미커밋: `.gitignore`(사용자 변경, 이번 작업과 무관)
- [x] 1. 예제·메타·표 데이터 — 예제 7개가 부록 원본과 `cmp` 일치, expectedOutput 부록과 같음, summary 145자·'객체' 없음, 명세 앵커 5개·MDN 200 확인(서브에이전트, `%IteratorHelperPrototype%.return`은 `%25` 인코딩)
- [x] 2. 본문 — h3 7개, 인용 3개, 확인용 코드 2개. 계획과 다른 점: 축 6 Iterator.from 문장에 "Symbol.iterator가 없는 plain" 경우를 함께 적음(예제 7의 plain에는 Symbol.iterator가 없어 계획 문구만으로는 틀리게 읽힘, GetIteratorFlattenable과 같은 내용). 메인 검토로 3곳 수정: "넘긴 값" → "넘긴 객체"(`Iterator.from(5)`는 TypeError 실측), 퀴즈 7 해설(모델 7A는 마지막 줄 둘째 값이 다름), 퀴즈 5 해설(서로 다른 return을 "밀린다"로 묶지 않음)
- [x] 3. 개념 테스트 — `concept.test.ts` 53개(예제·strict, 모델 12개, 퀴즈, 결과·비교 표, 확인용 코드, 인용, 금지 표현 `/(부를 때|부르는 순간|부르는 동안|불러도)[^.]{0,20}아무것도/`, 링크)
- [x] 4. 순위·등록 — navigation.spec pager 블록 94개를 실제 order 정렬과 독립 대조(순위·이전·다음 href 불일치 0), '객체' 배열 80 이상 +1, 119 → 120
- [x] 5. 연결 — iterable-for-of·match-all·generator meta 문장과 related, generator content.mdx:104 한 문장(reviewedAt 그대로)
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 234 파일 9946 통과, test:build 918 통과, navigation.spec 16 통과, `-g "iterator-helpers|이터레이터 헬퍼|홈 학습 순서 보기"` 8 통과. 브라우저(dev 재시작): 제목, 퀴즈 7, region 2, pager 80 / 120(이전 이터러블과 for...of, 다음 matchAll), 콘솔 오류 0, 375px·다크 가로 스크롤 없음
- 리뷰 1차(정확성 Opus·엣지 Sonnet 찾기 → 메인 검증): High 8 (수정 중, 단계 2·3) · Medium 5 · Low 5 (보고)
  - High(명세 정확성·지침): "헬퍼" 용어가 메서드와 반환값을 겸함(h3가 toArray·find와 모순), summary·goals·첫 문단의 "next마다 하나"를 filter·take로 일반화, JSON 본문 링크 누락(AGENTS.md), "return 없는 원본은 닫히지 않는다"가 "닫는다" 정의와 충돌·return이 남은 값을 없앤다는 인과로 읽힘, GeneratorResume을 "값을 내줄 때"로 서술, goals[1]의 "체인 전체" 일반화(걸러진 값 반례), 판 차이 목록 누락(IteratorCloseAll), "아래 마지막 절" 오지시
  - Medium: `concept.test.ts:497` take 일반화 금지 정규식이 백틱 문장을 못 잡음(무효) / 금지 정규식 "아무것도"가 "부르면" 등 변형을 못 잡음 / 결과와 이유 ○×가 줄 수 다른 모델의 계산 규칙을 밝히지 않음(선례 generator-finally:214) / 모델 5A 설명(헬퍼는 닫힘)과 변환(헬퍼도 return 없음)이 엄밀히 다름(출력은 같음) / goals[3]의 Iterator.from 조건이 본문보다 넓음(Symbol.iterator가 다른 이터레이터를 돌려주는 객체)
  - Low: metaStrings가 references·prerequisites label 미포함 / 모델 5B가 원본과 끊긴 헬퍼로 바꿔치기(본문이 밝힘) / 결과와 이유의 줄 번호 서술은 테스트 미고정(수동 대조 일치) / 절 분할 문자열 의존 / 모델 이름 정규식이 "4A·4B"의 둘째 이름 미확인

## 변경 이력
- 2026-12-16 (리뷰 지적): High 8건 문구 수정(재승인 불필요 — 승인된 범위·동작 유지, 정확성 보정). 예제 4 제목·h3 "return이 없는 원본은 닫히지 않는다" → "return이 없는 원본은 닫아도 그대로다", 축 2 h3 → "값은 하나씩 체인을 지나간다", 축 1 h3 → "map·filter·take는 부를 때 원본에서 값을 꺼내지 않는다" — 영향 단계 2·3
- 리뷰 1차 High 8 수정 후 메인 재리뷰: 8건 반영 확인, 55행 "끝난 헬퍼라" → "헬퍼 결과라" 용어 통일(메인 직접). 재검증: lint·format:check·typecheck 통과, npm test·test:build·navigation.spec·관련 e2e 통과(아래 승인 시점 상태 참고)
- 승인 시점 상태(2026-12-16): git status — M .gitignore(작업 전) / M ConceptPager.test.tsx, generator/content.mdx, generator/meta.ts, iterable-for-of/meta.ts, match-all/meta.ts, app/lib/concepts.test.ts, docs/content-guide.md, tests/build/build-output.test.ts, tests/e2e/{a11y,helpers,navigation,responsive} / ?? app/concepts/iterator-helpers/(12개). diff --stat(기존 파일, .gitignore 제외) 12 files +172 −113
- 검수 가이드: `.claude/review/iterator-helpers-2026-12-16.md`
- 2026-12-16 (사용자 요청 — 외부 검토 5건, 재승인 불필요: 사용자 요청 반영·동작 범위 유지): ① 인수 검사 실패 시 예외 전에 원본을 닫는다는 것을 "다루지 않는 것"과 단순화에 한 문장으로 밝힘(1절 제외 항목의 "그때 원본을 닫는다는 말은 쓰지 않는다"를 뒤집음. Node 24.23 실측 take(-1)·map(1) 모두 return 호출 뒤 RangeError·TypeError, 명세 두 판 4~6단계와 일치. 검토자의 Node 22.23 실측은 return 미호출이라 실행 환경을 밝힘) ② "닫는다" 정의에 return 결과가 객체가 아니면 TypeError(닫는 이유가 예외면 그 예외가 그대로 나감, IteratorClose 5·7단계, iterable-for-of content.mdx:42가 이미 다룸) ③ 비교 표 아래 some·every·find는 원본이 끝나기 전에 결과가 정해질 때만 return(실측 some(x===9)·every(x<9) return 없음) ④ counter 설명을 "객체 리터럴은 자기 프로퍼티로 next만 가진 일반 객체, setPrototypeOf가 프로토타입을 바꿔 돌려줌"으로 ⑤ Iterator.from 문단과 goals[3]을 "얻은 이터레이터의 체인에 Iterator.prototype이 있으면 그대로, 없으면 감쌈"으로 풀어 씀(리뷰 Medium goals[3] 범위 지적도 해소). 확인용 실행은 concept.test에 추가 — 영향 단계 2·3
- 외부 검토 5건 반영(2026-12-16, 서브에이전트 + 메인 정의 문단 다듬기 — "이 규칙도 같은 페이지에서" 범위를 TypeError 규칙으로 한정, 예외 분기는 IteratorClose 5단계로 따로): 확인용 실행 테스트 3개 추가(take(-1) RangeError 전 return, return 비객체 TypeError·예외 분기, some·every 끝까지 읽으면 return 없음). 재검증: lint·format:check·typecheck 통과, npm test 234 파일 9949 통과, test:build 918, navigation.spec 16, 관련 e2e 8 통과. 리뷰 Medium의 goals[3] 범위 지적은 ⑤로 해소(남은 Medium 4)
- 2026-12-16 (사용자 요청 — 외부 재검토 3건): ① take(-1)의 return 호출은 Node 24.23에서 `return / RangeError`(명세와 같음)로 재확인, Node 22.23.4는 `RangeError`만(검토자 실측 재현) → 페이지는 Node 24 기준이라 문장 유지 ② Iterator.from 문단의 "자기 자신을 돌려주는 이터레이터는 체인에 Iterator.prototype이 있어" 일반화를 배열 이터레이터 한정으로(반례 `{ next, [Symbol.iterator]() { return this; } }`는 감싸짐, 실측 false) ③ "닫는다" 정의 문단에서 "그래서 … { done: true }" 문장을 TypeError 규칙 바로 뒤로 옮김 — 영향 단계 2(메인 직접 수정)
- 외부 재검토 반영 후 테스트 기대 문구 갱신(concept.test.ts, 예전 일반화 문장 금지 단언 추가). 1차 재검증은 format:check 실패(새 줄 길이) → prettier로 그 파일만 포맷 → 재검증: lint·format:check·typecheck 통과, npm test 234 파일 9949 통과, test:build 918, navigation.spec 16, 관련 e2e 8 통과(빌드의 chunk size 경고는 이전 실행에도 있던 기존 경고)
- 2026-12-16 (사용자 요청 — 외부 재검토 4차): take(-1)의 return 호출이 엔진 버전에 따라 다름(Node 24.23·검토자 Chrome 158은 return / RangeError, Node 22.23.4는 RangeError만, 메인 실측) → content.mdx "다루지 않는 것" 해당 문장 뒤에 Node 22.23 관찰 결과 한 문장(원인 '미구현'은 확인 못 해 쓰지 않음). Node 22 결과는 npm test(Node 24)로 자동 검증되지 않는 일회 실측 — 영향 단계 2(메인 직접 수정)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 순위·등록, 세 페이지 연결). 달라진 점:
  - 축 6 Iterator.from 문단: 계획 문구("Symbol.iterator가 자기 자신을 돌려주는 이터레이터")만으로는 예제 7의 plain(Symbol.iterator 없음)이 틀리게 읽혀, "이터레이터 얻기 → 체인 판정" 순서로 풀어 씀(외부 재검토로 배열 이터레이터 한정까지 좁힘).
  - 리뷰 High 8건으로 h3 세 개와 예제 4 제목이 바뀜(변경 이력).
  - 외부 검토로 계획 1절 제외 항목("인수 검사 실패 시 원본을 닫는다는 말은 쓰지 않는다")을 뒤집어 한 문장으로 밝히고 Node 22.23 관찰 결과를 덧붙임, "닫는다" 정의에 return 결과 TypeError 규칙과 예외 분기를 더함, some·every·find의 return 조건을 좁힘.
  - reviewedAt 2026-12-16 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 8건(명세 정확성·AGENTS 링크 규칙) 수정·재리뷰 통과. 외부 검토 3회(5건·3건·1건) 반영. 남긴 Medium 4건(take 금지 정규식 무효, "아무것도" 정규식 변형 미포착, ○× 줄 수 규칙 설명 없음, 모델 5A 설명과 변환 차이)과 Low 5건은 사용자 승인으로 그대로 둠.

### 후속 작업
- [ ] `concept.test.ts`의 take 일반화 금지 정규식을 백틱·임의 인자까지 잡게 고치기(현재 무효)
- [ ] "결과와 이유" 첫머리에 줄 수 다른 모델의 ○× 계산 규칙 한 문장(선례 generator-finally)
- [ ] 로드맵 13의 3번 Object.groupBy와 Map.groupBy(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제에 제너레이터 대신 `Object.setPrototypeOf(..., Iterator.prototype)`로 만든 이터레이터를 씀 — 로드맵 초안은 제너레이터였지만 제너레이터(order 450)가 이 페이지(311)보다 뒤 순서라 장 순서 규칙에 걸림. `Iterator.from`으로 감싸는 대안은 래퍼 층이 하나 더 생겨 원본의 next·return 기록을 설명하기 복잡해서 택하지 않음.
- [Claude 판단] "닫는다"를 "IteratorClose를 한다(return이 있으면 부르고 없으면 아무것도 하지 않음)"로 한 번 정의하고 그 뜻으로만 씀 — 리뷰에서 "return이 없는 원본은 닫히지 않는다"가 이 정의와 모순된다는 지적을 받아 "닫아도 그대로다"로 고침. return을 불러도 원본이 어떻게 되는지는 그 return이 정함.
- [Claude 판단] "헬퍼"(Iterator.prototype의 메서드)와 "헬퍼 결과"(map·filter·take·drop·flatMap이 돌려주는 이터레이터)를 나눠 부름 — 한 단어가 둘을 겸해 "헬퍼는 부를 때 값을 꺼내지 않는다"가 toArray·find와 모순됐던 리뷰 지적 때문.
- [무검토 승인] 메서드 비교 표 11행으로 drop·flatMap·forEach·reduce·some·every를 한 행씩만 보임 — 예제 수를 7개로 묶기 위한 범위 선택.
- 인수 검사 실패 시 원본을 닫는다는 문장과 Node 22.23 관찰 결과 — 사용자가 전달한 외부 검토로 넣음. Node 24.23은 명세대로 return / RangeError, Node 22.23.4는 RangeError만(메인 실측).
- async 제너레이터 페이지의 "Iterator helpers는 다루지 않습니다"는 그대로 둠 — 비동기 이터레이터에는 ES2025 헬퍼가 없어 새 페이지가 다루는 하위 주제가 아님(Node 24 `typeof (async function*(){})().map` → undefined).

#### 배경지식
- 헬퍼 결과는 명세가 제너레이터와 같은 장치(CreateIteratorFromClosure, next는 GeneratorResume)로 정의한다. 그래서 map을 불러도 단계가 실행되지 않고 결과의 next마다 멈춘 자리에서 이어 간다.
- map을 부를 때 GetIteratorDirect가 원본의 next 메서드를 Get한다. 값을 꺼내지는 않지만 "아무것도 하지 않는다"는 틀리다(next getter로 관찰 가능).
- take의 단계는 원본을 읽기 전에 남은 개수가 0인지 본다. 그래서 한도를 채운 뒤 "다음" next에서 원본을 읽지 않고 닫고, 원본이 먼저 done을 내면 닫지 않는다.
- IteratorClose: return이 없으면 아무것도 하지 않고, 있으면 부른 뒤 닫는 이유가 예외면 그 예외를, 아니면 결과가 객체인지 검사한다(아니면 TypeError).
- Iterator.from: GetIteratorFlattenable로 이터레이터를 얻은 뒤 OrdinaryHasInstance(%Iterator%, 이터레이터)로 체인을 보고 그대로 돌려주거나 %WrapForValidIteratorPrototype%으로 감싼다.

#### 확인 질문
1. 예제 3에서 `take(2)`가 두 번째 값을 내줄 때가 아니라 세 번째 next에서 return을 부르는 이유는 무엇이고, 그때 `next 3`이 찍히지 않는 이유는?
   <details><summary>답</summary>take의 단계가 원본을 읽기 전에 남은 개수가 0인지 먼저 보고, 0이면 "Return ? IteratorClose(iterated, ReturnCompletion(undefined))."로 원본을 읽지 않고 닫기 때문(content.mdx 축 3, 계획 2절 take 단계).</details>
2. 예제 4에서 배열 이터레이터를 `take(2).toArray()`로 쓴 뒤에도 `[3,4,5]`를 이어 읽을 수 있는 원인 두 가지는? return이 있는 원본이었다면 남은 값이 반드시 사라지는가?
   <details><summary>답</summary>닫기가 부를 return이 없어 원본에 아무 일도 없었고, take가 세 번째 값을 미리 읽지 않았기 때문(모델 4B 배제). return이 있어도 닫기는 그 return을 부를 뿐이고 원본이 어떻게 되는지는 return이 정한다(content.mdx 축 4, 리뷰 High H4).</details>
3. 예제에 제너레이터를 쓰지 않고 `Object.setPrototypeOf`를 쓴 이유는? 그 한 줄을 빼면 예제 1은 어떻게 되는가?
   <details><summary>답</summary>제너레이터가 뒤 순서 개념이라 장 순서 규칙(AGENTS.md)에 걸림. 빼면 객체 리터럴의 체인에 Iterator.prototype이 없어 map이 없으므로 counter(3).map에서 TypeError(예제 7의 typeof plain.map이 undefined와 같은 이유, 계획 0번 "Claude가 대신 정한 것").</details>
4. 페이지가 "map·filter·take는 부를 때 원본에서 값을 꺼내지 않는다"라고 쓰고 "아무것도 하지 않는다"라고 쓰지 않는 이유는?
   <details><summary>답</summary>GetIteratorDirect가 map 호출 중에 원본의 next 프로퍼티를 읽기 때문. next를 getter로 두면 'map을 부른 뒤'보다 먼저 get이 찍힌다(계획 2절 사실, Critic 1회차 HIGH, concept.test 금지 정규식).</details>
5. `Iterator.from(x) === x`가 true가 되려면 x에 어떤 조건이 필요한가? Symbol.iterator가 자기 자신을 돌려주기만 하면 충분한가?
   <details><summary>답</summary>얻은 이터레이터의 프로토타입 체인에 Iterator.prototype이 있어야 한다. 자기 자신을 돌려주는 것과는 별개 조건이라 `{ next, [Symbol.iterator]() { return this; } }`는 감싸진다(content.mdx 축 6, 외부 재검토 2번, concept.test 단언).</details>
