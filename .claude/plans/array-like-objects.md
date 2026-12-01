# 유사 배열 객체 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-01
- 기준: `main` @ `a7fe1a5`

## 0. 요약
- 목적: 로드맵 7의 2번. `length`와 인덱스 키만 가진 유사 배열 객체에는 배열 메서드가 없지만, `map`·`slice`·`push` 같은 배열 메서드는 `this`의 `length`와 인덱스만 읽는 범용 메서드라서 `call`로 빌려 쓰면 동작한다는 것을 명세(LengthOfArrayLike·ArraySpeciesCreate·push의 Set)로 설명한다. `concat`처럼 `this`를 다르게 다루는 메서드는 따로 보인다.
- 범위: 새 개념 폴더 `app/concepts/array-like-objects/`(order 274, 47번째/90, ecmascript 예제 8개·퀴즈 8개·결과 표 8행·정리표 9×4·흔한 오해 4개, 시뮬레이터 없음), 미뤘던 6개 페이지 연결, 순위 테스트 갱신 / 공통 코드는 바꾸지 않는다.
- 위험: 뒤 순서 개념(이터러블 310, 심벌 300)을 전제로 쓰거나, 메서드마다 다른 빈 인덱스 처리(HasProperty로 건너뜀 vs Get으로 읽음)를 일반화해 틀리게 쓰는 것.
- 복잡도: 중간 · Consensus: 수행 (명세 정확성이 핵심이고 메서드별 분기가 많아 일반화 오류 위험이 큼)
- 미확정: 없음(reviewedAt 문서·관례 충돌은 2026-12-01 사용자 결정으로 관례대로 유지)

## 1. 요구사항
- 요구사항
  - 제목: "유사 배열 객체: 배열이 아닌데 왜 빌려 쓴 배열 메서드는 동작할까"(2026-12-01 사용자 결정. 로드맵 원안 "왜 배열 메서드가 동작할까"는 유사 배열 객체에 메서드가 있다고 읽힐 수 있어 변경).
  - 핵심 범위(로드맵): `Array.from`의 유사 배열 경로, `map.call`이 진짜 배열을 돌려주는 것, `push`·`pop`을 빌려 쓰면 `length`를 만들거나 고치는 것, 빈 인덱스(`map.call`은 구멍을 남기고 `Array.from`은 `undefined`를 채움, `Array(3)` 대비), `length` 변환(없으면 0, `'2'`는 2).
  - 추가 범위(사용자가 4개 모두 선택): 문자열에 빌려 쓰기(읽는 메서드는 동작, `push`·`reverse`는 TypeError), `Array.from`의 mapFn, `concat`이 유사 배열을 펼치지 않음, `Array.prototype.slice.call(arguments)`로 진짜 배열 만들기.
  - 표 + 퀴즈(로드맵). 시뮬레이터 없음.
- 유지해야 하는 기존 동작
  - 공통 코드(`app/components`, `app/simulator`, `app/lib` 소스, 라우트) 변경 없음.
  - 연결하는 기존 페이지의 `reviewedAt`은 바꾸지 않는다(2026-12-01 사용자 결정, 관례대로 유지).
- 제외 범위
  - `Array.of`(`array-index-length` 예제 6이 다룸), 이터레이터 경로(`iterable-for-of`), `Symbol.isConcatSpreadable`(심벌 페이지가 다루지 않음 → 별도 개념), 타입 있는 배열, DOM 컬렉션(`live-html-collection`이 `forEach.call`을 다룸), `length` 상한 2^53−1과 그 TypeError, 다른 realm.

## 2. 사실과 추정
### 사실 (코드에서 확인)
- 유사 배열 객체의 정의와 `like[5] = 'c'`가 `length`를 바꾸지 않는 것, `Array.isArray(like)`가 false인 것은 `array-index-length`가 다룬다 — `app/concepts/array-index-length/content.mdx:40-44`. 이 페이지는 정의를 다시 설명하지 않고 링크한다.
- `Array.from`이 `Symbol.iterator`가 없으면 `length`로 읽는 것은 `iterable-for-of`(order 310, 뒤 순서)가 예제 3의 7번 줄로 보인다 — `app/concepts/iterable-for-of/content.mdx:34`, `examples/iterable-check.js:7`. 새 페이지(274)는 이터레이터 경로를 설명하지 않고 링크한다(대상 페이지가 그 하위 주제를 실제로 다루므로 링크 규칙 적용).
- `call`·`apply`는 `this-binding`(190)이 다룬다 — `app/concepts/this-binding/content.mdx:56-58`.
- 문자열의 ToObject·래퍼 객체·`length` 쓰기 불가는 `primitive-methods`(180)가 다룬다 — `app/concepts/primitive-methods/content.mdx:11`, `:33`.
- `arguments`가 배열이 아니고 배열 메서드가 없다는 것과 "배열 메서드를 빌려 쓰는 방법은 … 아직 다루지 않은 별도 개념"이라는 문장 — `app/concepts/arrow-functions/content.mdx:251`, `meta.ts:96`.
- 미룬 문장: `array-higher-order-functions/meta.ts:102`("유사 배열에 빌려 쓰는 범용성은 다루지 않습니다"), `array-method-pitfalls/meta.ts:103`("배열 메서드를 유사 배열에 빌려 쓰는 경우는 다루지 않습니다"), `array-subclass/meta.ts:100`("배열 메서드를 배열이 아닌 값에 빌려 쓰는 경우(IsArray가 false이면 늘 Array)는 다루지 않습니다"), `array-index-length/meta.ts:103`("Array.from은 이터러블과 for...of 개념과 …에서 다룹니다").
- `arrow-functions/content.mdx:21`에도 같은 문장이 있다("앞의 것은 배열로 바꾸는 용도로는 이 사이트에서 아직 다루지 않은 별도 개념이고"). `arguments-object/meta.ts:63`은 "arguments를 배열로 바꾸는 방법은 다루지 않습니다."라고 미뤘다(related에 `iterable-for-of` 없음, `:29-37`).
- `arguments`와 문자열은 이터러블이다(`iterable-for-of/content.mdx:32`). 그래서 `Array.from(arguments)`·`Array.from('abc')`는 이터레이터 경로이고, 유사 배열 경로는 이 페이지의 객체 리터럴(`Symbol.iterator`가 없는 일반 객체)에만 해당한다.
- `primitive-methods/content.mdx:33`은 문자열 `length` 대입이 sloppy mode에서는 무시되고 strict mode에서는 TypeError라고 설명한다. 배열 메서드는 Set(O, P, V, true)로 써서 실패하면 모드와 상관없이 TypeError다(예제 6이 sloppy·strict 모두 TypeError).
- `concat`은 `this`도 첫 항목으로 IsConcatSpreadable에 넘긴다. `Array.prototype.concat.call(al, ['y'])`는 길이 2이고 첫 요소가 `al`이다(Node 확인). `Array.prototype.toString.call(al)`은 `'[object Object]'`(join이 없어 Object.prototype.toString으로 감)이라 모든 배열 메서드가 length·인덱스만 쓰는 것은 아니다.
- 문자열에 빌려 쓴 쓰기 메서드: `reverse.call('a')`·`reverse.call('')`는 오류가 없다(길이 2 이상에서 인덱스 0에 쓸 때 실패). `push.call(Object('abc'), 'd')`는 새 인덱스 3에 쓰고(`w[3] === 'd'`) `length`에서 실패한다. `pop`은 DeletePropertyOrThrow에서 실패한다. 이 페이지는 `push`·`reverse`만 보인다.
- `JSON.stringify`의 키 순서는 `property-order/meta.ts:74`가 "JSON 개념에서 다룹니다"로 미뤘다. 예제 3의 `{"0":"a","3":"b","length":4}`는 정수 키가 먼저 나오는 순서에 기댄다.
- `navigation.spec.ts`의 '객체' 검색 개수 단언 4곳(`:40, :55, :116, :158`의 `toHaveCount(23)`)과 array-subclass 블록의 다음 개념 href, number-pitfalls 블록의 이전 개념 href가 바뀐다(Architect 계산: 새 순위 배열 [4,14,24,25,26,27,29,30,32,34,36,37,39,43,47,59,60,61,63,64,75,76,84,87] — 구현 때 실행으로 확인).
- 페이지 제목: array-index-length '배열은 객체다', string-utf16 '문자열 길이와 UTF-16', live-html-collection 'HTMLCollection은 살아 있다', iterable-for-of '이터러블과 for...of', array-subclass '내장 생성자 상속'. simplifications는 이 이름으로 가리킨다(`property-order/meta.ts:74`의 "'배열은 객체다' 개념" 관례).
- `live-html-collection`은 `Array.prototype.forEach.call(HTMLCollection)`과 forEach의 LengthOfArrayLike·HasProperty를 다룬다 — `app/concepts/live-html-collection/content.mdx:60-64`. 겹치지 않게 DOM 컬렉션은 다루지 않는다고 밝힌다.
- `array-subclass`가 `Array.from`의 `this`(생성자) 처리와 species를 다룬다 — `app/concepts/array-subclass/content.mdx:25`.
- order: `array-subclass` 273(`app/concepts/array-subclass/meta.ts:12`), `number-pitfalls` 275(`app/concepts/number-pitfalls/meta.ts:12`). 274 앞에 46개가 있어 47번째/90이 된다. 선수 개념 this-binding 190, arrow-functions 250, array-index-length 260, array-higher-order-functions 272보다 크다(`app/lib/concepts.ts:33`의 테스트 조건).
- 카테고리: 이웃 배열 페이지는 모두 `objects` — `app/concepts/array-*/meta.ts`.
- summary ≤160자 — `tests/content-integrity.test.ts:61-64`. 홈 검색은 title·summary·tags — `app/lib/concepts.ts:97-98`.
- 순위 테스트 갱신 패턴은 직전 커밋 `a7fe1a5`와 같다(concepts.test.ts total, ConceptPager.test.tsx total, navigation.spec.ts 개수·마지막·`객체` 검색 순위 배열·pager 블록, helpers.ts 경로 상수, a11y.spec.ts, responsive.spec.ts, build-output.test.ts, content-guide.md 경로 목록).
- 예제 8개 초안을 Node vm(프로젝트 실행기와 같은 방식, 새 컨텍스트)에서 sloppy·`'use strict';` 두 방식으로 실행해 출력이 같음을 확인했다(아래 작업 순서 1의 기대 출력).
- 추가 확인(Node vm): `filter.call({ length: 3, 0: 'a', 2: 'c' }, () => true)`는 `["a","c"]`, `slice.call({ length: -1, 0: 'a' })`는 `[]`, `slice.call({ length: 1.9, 0: 'a', 1: 'b' })`는 `["a"]`, `Object('ab')`에 `push.call(w, 'c')`를 하면 TypeError(메시지 "read only property 'length'")이고 그 뒤 `w[2]`는 `'c'`·`w.length`는 2, `reverse.call(Object('ab'))`는 TypeError(메시지 "read only property '0'"), `[].concat(al)`은 길이 1이고 `c[0] === al`.

### 추정
- 없음 (명세 단계 문구는 작업 순서 2에서 현재 초안(tc39.es/ecma262)과 대조한다).

## 3. 구현 전략
- 표 + 퀴즈(operator-precedence·array-subclass와 같은 구성). 예제 하나에 규칙 하나를 두고, 각 예제의 출력 줄이 서로 다른 틀린 모델을 배제하게 짠다.
- 설명의 뼈대는 명세 단계다.
  - 배열 메서드 NOTE: "의도적으로 범용(generic)이며 this 값이 배열일 필요가 없다"(map 등 Array.prototype 메서드의 NOTE). Array.from의 NOTE는 뜻이 달라(this가 Array 생성자일 필요가 없음) 이 인용에 쓰지 않는다. "배열 메서드는 모두"처럼 일반화하지 않고 메서드 이름으로 한정한다.
  - 공통 첫 단계: `O = ToObject(this)`, `len = LengthOfArrayLike(O)`(= ToLength(Get(O, "length"))).
  - 결과 배열: `map`·`filter`·`slice`·`concat`은 ArraySpeciesCreate를 쓰고, `IsArray(O)`가 false이면 ArrayCreate로 보통 배열을 만든다(species는 `array-subclass` 링크). `Array.from`은 다르다. `this`(여기서는 `Array`)가 생성자이면 그것을 `length`로 불러 결과를 만든다(`array-subclass` 링크). 두 출처를 본문에서 나눠 쓴다.
  - 빈 인덱스: `map`·`filter`·`slice`·`indexOf`는 HasProperty가 false인 인덱스를 건너뛴다. `Array.from`의 유사 배열 경로와 `join`은 HasProperty 없이 Get으로 읽는다(`join`은 undefined를 빈 문자열로).
  - 쓰기: `push`는 Set(O, ToString(len), E)로 `len` 위치에 쓰고 Set(O, "length", len+n)으로 길이를 고친다. `pop`은 `len`이 0이면 Set(O, "length", 0)을 하고 undefined를 돌려준다. 그렇지 않으면 마지막 인덱스를 지우고 길이를 줄인다.
  - `concat`: `this`를 첫 항목으로, 인수를 그 뒤 항목으로 두고 각 항목에 IsConcatSpreadable을 적용한다. `Symbol.isConcatSpreadable` 프로퍼티가 없으면 IsArray로 정하므로 유사 배열은 `this`든 인수든 펼치지 않고 요소 하나로 넣는다. `concat`은 `this`의 `length`를 읽지 않는다(심벌 경로는 별도 개념, 심벌 자체는 심벌 개념).
  - 문자열: ToObject가 String 객체를 만들고, 그 인덱스 프로퍼티와 `length`는 쓰기 불가다. 읽는 메서드는 동작한다. 길이 2 이상인 문자열에서 `reverse`는 인덱스 0에 쓰다가, `push`는 새 인덱스에 쓴 뒤 `length`를 바꾸다가 TypeError가 난다. 배열 메서드는 Set의 마지막 인수(실패하면 던질지)를 true로 주므로 sloppy mode에서도 TypeError다(원시 값의 메서드 호출 페이지의 대입은 sloppy mode에서 무시되는 것과 다른 이유). "문자열에 쓰는 메서드는 TypeError"로 일반화하지 않는다. 원시 문자열 값이 그대로인 것은 원시 값이 바뀌지 않고 메서드가 ToObject로 만든 별도 객체에 쓰려 했기 때문이며, 예제 6의 마지막 줄 `abc`를 TypeError가 변경을 막은 증거로 쓰지 않는다(오류가 없었어도 원시 값은 같다).
- 틀린 모델은 예제 원문을 치환하거나 모델 함수로 바꿔 실행하고, 그 출력을 퀴즈 오답과 "모델이라면" 문장의 근거로 쓴다(이전 개념과 같은 방식).
- 버린 대안
  - 시뮬레이터: 메서드마다 단계가 짧고 상태가 객체 하나라 표와 결과 설명으로 충분하다(로드맵도 표 + 퀴즈).
  - 이터레이터 경로까지 설명: 이터러블(310)이 뒤 순서라 장 순서 규칙에 어긋난다. 링크만 둔다.
  - 문자열의 `push` 부분 효과(인덱스 3에 쓰인 뒤 실패)를 예제로 보이기: 래퍼 객체가 버려져 독자용 예제로는 관찰할 수 없다. 본문 서술의 근거는 concept.test 탐침(`Object('abc')`)으로 두고, 예제는 TypeError와 원래 문자열만 보인다.

## 4. 변경 파일
- 추가: `app/concepts/array-like-objects/`
  - `meta.ts`, `content.mdx`, `route.tsx`(기존과 동일한 얇은 모듈), `concept.test.ts`
  - `examples/`: `borrow-map.js`, `length-only.js`, `push-pop.js`, `missing-index.js`, `from-map-fn.js`, `strings.js`, `arguments-slice.js`, `concat.js`(5줄, `this` 줄 포함)
- 수정(연결, 콘텐츠): `arrow-functions/content.mdx:21`·`:251`·`meta.ts:96`·related, `arguments-object/meta.ts:63`·related, `array-higher-order-functions/meta.ts:102`·related, `array-method-pitfalls/meta.ts:103`·related, `array-subclass/meta.ts:100`·related, `array-index-length/meta.ts:103`·related. 교체 문구는 작업 순서 4. `reviewedAt`은 그대로 둔다(사용자 결정).
- 수정(순위·등록, 기계적): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 계획 문서: `.claude/plans/array-like-objects.md`(이 문서), 로드맵 7은 finalize 때 갱신.
- 변경하지 않음: 공통 컴포넌트·시뮬레이터·lib 소스. `iterable-for-of`·`live-html-collection`·`this-binding`(뒤 순서이거나 이미 자기 범위를 다 다룸).

## 5. 위험 요소
- 메서드별 빈 인덱스 처리를 "배열 메서드는 빈 인덱스를 건너뛴다"로 일반화 → `Array.from`·`join`은 Get으로 읽으므로 틀린 문장이 된다 → 본문은 메서드를 이름으로 한정하고, 정리표의 "빈 인덱스" 열을 탐침으로 대조한다(작업 순서 3).
- "배열 메서드는 length를 읽는다"를 "length가 숫자여야 한다"로 오해하게 씀 → ToLength 변환(`'2'`→2, 없으면 0)을 예제 2로 보이고, 음수·소수는 본문에 쓰면 탐침으로 확인한다.
- 결과 배열을 "this와 같은 종류"로 오해 → 예제 1·7이 `Array.isArray` true를 보이고, ArraySpeciesCreate 분기는 `this`가 배열이 아닐 때로 한정해 쓴다(배열이면 species, `array-subclass`).
- 뒤 순서 개념 전제: `Symbol.iterator`·`Symbol.isConcatSpreadable`·스프레드·for...of를 예제에 쓰지 않는다. 본문 언급은 링크 규칙(페이지가 있고 그 하위 주제를 다루면 링크, 아니면 "별도 개념")을 따른다 → 작업 순서 2의 grep 점검.
- `push`의 문자열 실패 단계를 틀리게 서술(예: "인덱스가 쓰기 불가라서") → 새 인덱스는 쓰기 가능하고 `length`에서 실패한다는 탐침을 concept.test에 둔다.
- `concat` 설명에 "펼친다/안 펼친다"를 배열 여부로만 쓰면 `Symbol.isConcatSpreadable` 반례가 생긴다 → "그 심벌이 없으면"으로 한정하고 simplifications에 밝힌다.
- 순위 테스트: 47번째 이후 개념의 위치가 모두 +1, total 89→90. `객체` 검색 결과에 새 페이지(title에 "객체")가 들어가 순위 배열이 바뀐다 → 작업 순서 5에서 navigation.spec을 실제로 실행해 확인.
- 연결 문장이 새 페이지가 다루지 않는 범위까지 보증 → 각 문장을 새 페이지 본문 절과 대조(역방향 링크 교훈).
- "배열 메서드는 this에 length와 인덱스만 요구한다"를 모든 배열 메서드로 일반화 → `concat`(this를 펼치지 않음)·`toString`이 반례 → summary·goals·본문·Callout을 메서드 이름으로 한정하고, 예제 8의 둘째 줄로 `concat`의 `this` 처리를 보인다.
- 문자열 쓰기 실패의 일반화·원인 오귀속 → `reverse`는 길이 2 이상으로 한정, `push`는 `length`에서 실패, sloppy mode에서도 TypeError인 이유(Set의 throw 인수) → concept.test 탐침.
- 예제 3의 키 순서(`"3"`이 `"length"`보다 앞)를 독자가 삽입 순서로 오해 → simplifications에 "JSON.stringify의 키 순서는 JSON 개념에서 다룬다"를 넣고 related에 `json`.
- 홈 카드·SEO: 새 폴더 추가 후 dev 서버 재시작 필요.

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "array-like-objects|유사 배열 객체|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작 후 `/concepts/array-like-objects`)
  1. 페이저가 "학습 순서 47 / 90", 이전 array-subclass, 다음 number-pitfalls인지 확인.
  2. 정리표·결과 표 region과 퀴즈 8개가 보이는지, 퀴즈 하나에서 오답 선택 후 정답 확인 피드백이 나오는지 확인.
  3. 375px에서 `document.documentElement.scrollWidth <= innerWidth`, 콘솔 오류 0.
  4. `array-subclass` 페이지의 "다음 개념"이 새 페이지인지, `arrow-functions`의 링크가 새 페이지로 가는지 확인.

## 7. 미확정 사항
- 없음
- (해결) 연결 수정한 기존 페이지의 `reviewedAt`: `docs/content-guide.md:229`(본문을 고치면 갱신)와 지금까지의 관례(연결·범위 문구만 바꾸면 그대로, 예: `8ff708d`·`3c056fe`·`a7fe1a5`)가 달랐다. 2026-12-01 사용자 결정으로 관례대로 그대로 둔다(arrow-functions 본문 포함).

## 8. 작업 순서

### 1. 예제·meta·route
- 대상: `app/concepts/array-like-objects/examples/*.js`, `meta.ts`, `route.tsx`
- 변경: 아래 예제 8개를 그대로 만든다(줄 바꿈·공백 그대로, examples는 Prettier 제외). 원본은 `/private/tmp/claude-502/-Users-samg--claude-spares-spare-t3AqvH/9bf5d676-4166-4758-8719-b68b4ceee080/scratchpad/alo/ex/`에도 있다. 기대 출력(Node vm, sloppy·strict 같음):
  1. `borrow-map.js`
     ```js
     const al = { 0: 'a', 1: 'b', length: 2 };
     console.log(typeof al.map, Array.isArray(al));
     const upper = Array.prototype.map.call(al, (s) => s.toUpperCase());
     console.log(JSON.stringify(upper), Array.isArray(upper));
     const copy = Array.from(al);
     console.log(JSON.stringify(copy), Array.isArray(copy));
     ```
     → `undefined false` / `["A","B"] true` / `["a","b"] true`
  2. `length-only.js`
     ```js
     const noLength = { 0: 'a', 1: 'b' };
     const textLength = { 0: 'a', 1: 'b', 2: 'c', length: '2' };
     const extraKey = { 0: 'a', 1: 'b', 5: 'f', length: 2 };
     console.log(JSON.stringify(Array.prototype.slice.call(noLength)));
     console.log(JSON.stringify(Array.prototype.slice.call(textLength)));
     console.log(JSON.stringify(Array.prototype.slice.call(extraKey)));
     ```
     → `[]` / `["a","b"]` / `["a","b"]`
  3. `push-pop.js`
     ```js
     const box = {};
     console.log(Array.prototype.push.call(box, 'x'), JSON.stringify(box));
     const gap = { 0: 'a', length: 3 };
     Array.prototype.push.call(gap, 'b');
     console.log(JSON.stringify(gap));
     const stack = { 0: 'a', 1: 'b', length: 2 };
     console.log(Array.prototype.pop.call(stack), JSON.stringify(stack));
     const empty = {};
     Array.prototype.pop.call(empty);
     console.log(JSON.stringify(empty));
     ```
     → `1 {"0":"x","length":1}` / `{"0":"a","3":"b","length":4}` / `b {"0":"a","length":1}` / `{"length":0}`
  4. `missing-index.js`
     ```js
     const sparse = { 1: 'b', length: 3 };
     const mapped = Array.prototype.map.call(sparse, (s) => s.toUpperCase());
     console.log(JSON.stringify(mapped), 0 in mapped);
     const copied = Array.from(sparse);
     console.log(JSON.stringify(copied), 0 in copied);
     console.log(1 in Array(3), 1 in Array.from({ length: 3 }));
     ```
     → `[null,"B",null] false` / `[null,"b",null] true` / `false true`
  5. `from-map-fn.js`
     ```js
     console.log(JSON.stringify(Array.from({ length: 3 }, (v, i) => i * 2)));
     console.log(JSON.stringify(Array(3).map((v, i) => i * 2)));
     console.log(JSON.stringify(Array.from({ length: 2 }, (v) => typeof v)));
     ```
     → `[0,2,4]` / `[null,null,null]` / `["undefined","undefined"]`
  6. `strings.js`
     ```js
     const word = 'abc';
     console.log(JSON.stringify(Array.prototype.map.call(word, (c) => c + c)));
     console.log(Array.prototype.join.call(word, '-'), Array.prototype.indexOf.call(word, 'c'));
     try { Array.prototype.push.call(word, 'd'); } catch (e) { console.log(e.name); }
     try { Array.prototype.reverse.call(word); } catch (e) { console.log(e.name); }
     console.log(word);
     ```
     → `["aa","bb","cc"]` / `a-b-c 2` / `TypeError` / `TypeError` / `abc`
  7. `arguments-slice.js`
     ```js
     function list() {
       const args = Array.prototype.slice.call(arguments);
       return JSON.stringify(args) + ' ' + Array.isArray(args) + ' ' + Array.isArray(arguments);
     }
     console.log(list('a', 'b'));
     ```
     → `["a","b"] true false`
  8. `concat.js`
     ```js
     const al = { 0: 'a', 1: 'b', length: 2 };
     const joined = ['x'].concat(al, ['y']);
     console.log(joined.length, joined[1] === al, joined[2]);
     const self = Array.prototype.concat.call(al, ['y']);
     console.log(self.length, self[0] === al);
     ```
     → `3 true y` / `2 true`
- `meta.ts`
  - slug `array-like-objects`, title "유사 배열 객체: 배열이 아닌데 왜 빌려 쓴 배열 메서드는 동작할까", category `objects`, order 274, reviewedAt null.
  - summary(156자, 160자 이하 단언): "유사 배열 객체에는 배열 메서드가 없지만, map·slice·push 같은 메서드는 this의 length와 인덱스만 읽어 call로 빌려 쓸 수 있습니다. 결과가 진짜 배열인 이유와 push가 length를 고치는 방식, 빈 인덱스·문자열·concat에서 달라지는 점을 봅니다."
  - tags: 유사 배열, 유사 배열 객체, array-like, 배열 메서드 빌려 쓰기, 범용 메서드, generic, call, Array.from, Array.prototype.map, push, pop, slice, concat, length, LengthOfArrayLike, ToLength, ArraySpeciesCreate, arguments, 문자열
  - goals(백틱 금지)
    1. 유사 배열 객체에는 배열 메서드가 없지만 map·slice·push 같은 배열 메서드는 this의 length와 인덱스만 읽으므로 call로 빌려 쓸 수 있고, 그 length는 ToLength로 바꿔 읽는다는 것을 설명할 수 있다.
    2. 빌려 쓴 map·slice·filter의 결과가 this와 상관없이 진짜 배열이고 Array.from도 진짜 배열을 만들지만 그 결과를 만드는 곳이 다르다는 것과, push와 pop이 length를 직접 읽고 고친다는 것을 예측할 수 있다.
    3. 빈 인덱스를 map·slice·filter·indexOf는 건너뛰고 Array.from과 join은 읽는다는 것과, Array(3)과 Array.from({ length: 3 })의 차이를 구분할 수 있다.
    4. 문자열에는 읽는 메서드를 빌려 쓸 수 있지만 길이 2 이상의 문자열에 reverse와 push를 쓰면 sloppy mode에서도 TypeError라는 것과, concat은 유사 배열을 this든 인수든 펼치지 않는다는 것을 예측할 수 있다.
  - prerequisites: this-binding('this'), arrow-functions('화살표 함수와 메서드 축약'), array-index-length('배열은 객체다'), array-higher-order-functions('배열 고차 함수') — label은 각 페이지의 기존 prerequisites 표기를 따른다.
  - related: array-index-length, array-higher-order-functions, array-method-pitfalls, array-subclass, arrow-functions, arguments-object, this-binding, primitive-methods, iterable-for-of, live-html-collection, string-utf16, symbol, json, error-handling, property-order
  - examples 8개(위 출력).
  - simplifications(개념 이름은 실제 제목으로)
    1. "유사 배열 객체의 정의와 배열의 length 동작은 '배열은 객체다' 개념에서 다룹니다. 이 페이지는 배열 메서드를 Array.prototype의 메서드에 call을 붙여 빌려 쓰는 경우만 보이고, apply·bind로 빌리는 방법은 같은 원리라 따로 보이지 않습니다."
    2. "Array.from은 인수가 이터러블이면 이터레이터로 읽으며 이터러블과 for...of 개념에서 다룹니다. arguments와 문자열은 이터러블이라 Array.from에 넘기면 그 경로로 읽힙니다. 이 페이지는 Symbol.iterator가 없는 객체 리터럴을 Array.from에 넘겨 length와 인덱스로 읽는 경로만 다룹니다. Array.from의 this(생성자)는 내장 생성자 상속 개념에서, Array.of는 '배열은 객체다' 개념에서 다룹니다."
    3. "this가 배열일 때 결과 배열을 species로 만드는 경우는 내장 생성자 상속 개념에서 다룹니다. 다른 realm은 다루지 않습니다."
    4. "concat이 항목을 펼칠지는 Symbol.isConcatSpreadable 프로퍼티가 있으면 그 값으로 정합니다. 이 경로는 별도 개념이고(심벌 자체는 심벌 개념에서 다룹니다), 이 페이지는 그 프로퍼티가 없는 경우만 다룹니다. toString처럼 length와 인덱스를 직접 읽지 않는 배열 메서드도 있으며, 이 페이지는 본문에 이름을 쓴 메서드만 다룹니다."
    5. "length의 상한(2^53 − 1)과 그것을 넘길 때의 TypeError, this가 null이나 undefined일 때의 TypeError, 문자열에 빌려 쓴 pop·sort 같은 다른 쓰기 메서드는 다루지 않습니다."
    6. "문자열은 UTF-16 코드 유닛 단위로 인덱스가 매겨지며 '문자열 길이와 UTF-16' 개념에서 다룹니다. 예제는 ASCII 문자만 씁니다. DOM 컬렉션에 배열 메서드를 빌려 쓰는 경우는 'HTMLCollection은 살아 있다' 개념에서 다룹니다."
    7. "JSON.stringify는 빈 인덱스와 undefined를 모두 null로 쓰므로 빈 인덱스인지는 in으로 따로 확인합니다. JSON.stringify의 키 순서는 JSON 개념에서 다룹니다(정수 키는 프로퍼티 순서 개념에서 본 Object.keys와 같은 순서로 앞에 옵니다 — 이 괄호는 property-order 본문과 대조해 맞을 때만 쓴다). try와 catch는 오류 이름을 보이는 용도로만 쓰며 오류 처리는 try/catch/finally 개념에서 다룹니다. 예제는 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console.log는 호스트 API입니다."
  - references(URL·앵커는 실제로 열어 존재를 확인한 것만): 명세 Array.from, Array.prototype.map, ArraySpeciesCreate, Array.prototype.push, Array.prototype.pop, Array.prototype.concat, IsConcatSpreadable, LengthOfArrayLike, ToLength, String 이그조틱 객체, MDN Array.from(), MDN Function.prototype.call()
- 완료 조건: `npx vitest run tests/examples.test.ts -t "array-like-objects"` 통과(테스트 이름이 `$slug 예제 실행`), 예제 파일 8개가 scratchpad 원본과 `cmp` 일치.

### 2. content.mdx
- 대상: `content.mdx`
- 구성: 도입(질문형, `typeof al.map`이 `'undefined'`인데 `Array.prototype.map.call(al, …)`은 진짜 배열을 돌려주는 대비) + `## 동작 원리` + `## 예제`(예제마다 h3 + `file=` 코드 + PredictQuiz) + `## 결과와 이유`(결과 표 8행, 예제별 h3 설명, 흔한 오해 Callout 4개). operator-precedence와 같은 구성.
- 동작 원리 h3
  1. 유사 배열 객체에는 배열 메서드가 없다 — `[[Prototype]]`이 Object.prototype이라 `map`이 없다. 정의는 [배열은 객체다](/concepts/array-index-length) 링크로 넘긴다.
  2. map·slice·push는 this의 length와 인덱스만 읽는다 — 명세의 NOTE(의도적으로 범용, this가 배열일 필요 없음), 첫 단계 ToObject(this) → LengthOfArrayLike = ToLength(Get(O, "length")). `length`가 없으면 0, `'2'`는 2, 길이 밖의 키는 읽지 않음(예제 2). `call`은 [this](/concepts/this-binding) 링크. "배열 메서드는 모두"로 쓰지 않고 이 페이지가 이름을 쓴 메서드로 한정하며, concat은 아래에서 다르다고 미리 밝힌다.
  3. 결과 배열은 this가 아니라 ArraySpeciesCreate가 만든다 — map·filter·slice는 IsArray(this)가 false이면 ArrayCreate로 보통 배열을 만든다(species는 [내장 생성자 상속](/concepts/array-subclass) 링크). 그래서 `Array.prototype.slice.call(arguments)`가 진짜 배열이다(예제 7, [화살표 함수와 메서드 축약](/concepts/arrow-functions)·[arguments 객체](/concepts/arguments-object) 링크 — 제목은 실제 meta 제목의 앞부분으로).
  4. push와 pop은 length를 직접 읽고 고친다 — push는 Set(O, ToString(len), E)로 `length` 위치에 쓰고 Set(O, "length", 새 길이)로 고친다(예제 3의 `gap`은 인덱스 3). pop은 len이 0이면 `length`를 0으로 쓰고 undefined를 돌려준다. 일반 객체는 대입으로 `length`가 따라오지 않으므로(배열은 객체다 예제 5) 메서드가 직접 쓴다.
  5. Array.from은 length만큼 인덱스를 읽어 새 배열을 만든다 — 인수에 이터레이터 메서드가 없으면(이 페이지의 객체 리터럴) ToObject → LengthOfArrayLike → `this`인 Array를 그 길이로 불러 배열을 만들고 k마다 Get한 값을 넣는다. mapFn이 있으면 읽은 값과 인덱스로 부른 결과를 넣는다. 이터레이터 경로·arguments·문자열은 [이터러블과 for...of](/concepts/iterable-for-of) 링크.
  6. 빈 인덱스는 메서드마다 다르다 — map·slice·filter·indexOf는 HasProperty가 false인 인덱스를 건너뛰고(map·slice는 결과에도 빈 인덱스를 남기고 filter는 남은 값만 모으며 indexOf는 비교하지 않음), Array.from과 join은 Get으로 읽는다(Array.from은 undefined를 넣고 join은 빈 문자열로 씀). 그래서 `Array(3)`(빈 인덱스만, 배열은 객체다 예제 6)과 `Array.from({ length: 3 })`(인덱스 0~2에 undefined)이 다르고, `Array(3).map`은 콜백을 부르지 않는다(예제 4·5).
  7. 문자열에는 읽는 메서드를 빌려 쓸 수 있다 — ToObject가 String 객체를 만들고([원시 값의 메서드 호출](/concepts/primitive-methods) 링크) 인덱스로 문자를 읽는다. 그 객체의 인덱스와 `length`는 쓰기 불가라 길이 2 이상의 문자열에서 `reverse`는 인덱스 0에 쓸 때, `push`는 새 인덱스 3에 쓴 뒤 `length`를 바꿀 때 실패한다. 배열 메서드는 실패하면 던지라는 인수(true)로 쓰므로 sloppy mode에서도 TypeError다(원시 값의 메서드 호출 페이지의 `str.length = 1`이 sloppy mode에서 무시되는 것과의 차이). 원래 문자열이 `'abc'` 그대로인 것은 원시 값이 바뀌지 않기 때문이고, 오류가 막았기 때문이라고 쓰지 않는다.
  8. concat은 유사 배열을 펼치지 않는다 — this를 첫 항목, 인수를 뒤 항목으로 두고 각각 펼칠지 판정한다. 판정용 심벌 프로퍼티가 없으면 IsArray로 정하므로 유사 배열은 this든 인수든 요소 하나로 들어간다(예제 8). concat은 this의 length를 읽지 않는다. 심벌 경로는 별도 개념.
  9. 메서드별 정리표 — region aria-label "빌려 쓴 배열 메서드 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)". 9행 × 4열, 칸 문구는 아래 그대로(탐침으로 대조):

     | 메서드 | 읽는 대상 | 빈 인덱스 | 결과 |
     | - | - | - | - |
     | map | this의 length와 인덱스 | 건너뛰고 결과에도 빈 인덱스로 남김 | 새 배열(길이는 this의 length) |
     | filter | this의 length와 인덱스 | 건너뜀 | 콜백이 참을 돌려준 값만 앞에서부터 모은 새 배열 |
     | slice | this의 length와 인덱스 | 건너뛰고 결과에도 빈 인덱스로 남김 | 새 배열 |
     | indexOf | this의 length와 인덱스 | 건너뜀(비교하지 않음) | 찾은 인덱스, 없으면 -1 |
     | join | this의 length와 인덱스 | 읽고 빈 문자열로 씀 | 문자열 |
     | push | this의 length | 읽지 않음 | length 위치부터 쓰고 length를 고침, 새 length를 돌려줌 |
     | pop | this의 length와 마지막 인덱스 | 마지막 인덱스가 비어 있으면 undefined를 돌려줌 | 마지막 인덱스를 지우고 length를 줄임, length가 0이면 length에 0을 씀 |
     | concat | this와 인수가 배열인지 | 읽지 않음 | 유사 배열은 펼치지 않고 요소 하나로 담은 새 배열 |
     | Array.from | 인수의 length와 인덱스 | 읽고 undefined를 넣음 | Array로 만든 새 배열(인덱스마다 프로퍼티가 생김) |

     (표 칸에 `<`를 쓰지 않는다. 코드 칸은 `<code>`·nowrap 기존 패턴.)
  10. 이 페이지가 다루지 않는 것 — simplifications 요약.
- 퀴즈 8개: 모두 "예제 N의 전체 출력은 무엇일까요?"(줄은 ` / `로 잇는 기존 표기). 보기 3개 = 정답 + 아래 모델 2개의 실행 출력(작업 순서 3의 모델 실행으로 확정, 아래 문자열은 손 계산 — 다르면 실행 결과를 쓰고 진행 기록에 남긴다). 정답 위치는 [1,0,2,1,0,2,1,0].
  1. 예제 1: A "length와 인덱스가 있으면 배열로 취급된다"(al을 진짜 배열로 치환) `function true / ["A","B"] true / ["a","b"] true`, B "빌려 쓴 map은 this와 같은 일반 객체를 돌려준다" `undefined false / {"0":"A","1":"B","length":2} false / ["a","b"] true`
  2. 예제 2: A "인덱스 키의 개수를 길이로 본다" `["a","b"] / ["a","b","c"] / ["a","b",null]`, B "length가 숫자가 아니면 0으로 본다" `[] / [] / ["a","b"]`
  3. 예제 3: A "인덱스 키의 개수를 길이로 보고 그 자리에 쓴다" `1 {"0":"x","length":1} / {"0":"a","1":"b","length":2} / b {"0":"a","length":1} / {"length":0}`, B "pop은 length가 없는 객체를 바꾸지 않는다" `… / {}`(앞 세 줄은 정답과 같음)
  4. 예제 4: A "빌려 쓴 map도 빈 인덱스를 undefined로 읽는다" → 2번 줄 콜백에서 TypeError로 멈춤(출력 없음), B "Array.from도 빈 인덱스를 건너뛴다" `[null,"B",null] false / [null,"b",null] false / false false`
  5. 예제 5: A "Array(3).map도 콜백을 부른다" `[0,2,4] / [0,2,4] / ["undefined","undefined"]`, B "Array.from({ length })도 빈 인덱스라 mapFn을 부르지 않는다" `[null,null,null] / [null,null,null] / [null,null]`
  6. 예제 6: A "원시 문자열에는 배열 메서드를 빌려 쓸 수 없다" → 2번 줄에서 TypeError로 멈춤(출력 없음), B "sloppy mode라 쓰기 실패는 조용히 무시된다" `["aa","bb","cc"] / a-b-c 2 / abc`
  7. 예제 7: A "빌려 쓴 slice는 arguments와 같은 일반 객체를 돌려준다" `{"0":"a","1":"b","length":2} false false`, B "slice.call은 arguments 자체를 배열로 바꾼다" `["a","b"] true true`
  8. 예제 8: A "concat은 유사 배열도 펼친다" `4 false b / 3 false`, B "concat은 인수만 판정하고 this는 늘 펼친다" `3 true y / 3 false`
  - 오류로 멈추는 모델의 보기 표기는 이전 개념(type-checking, operator-precedence)의 표기를 따른다.
- 흔한 오해 Callout 4개(제목에 백틱 금지)
  1. "빌려 쓴 map의 결과도 유사 배열 객체다" → 진짜 배열(예제 1·7)
  2. "map·slice는 인덱스 키의 개수를 길이로 본다" → length 프로퍼티를 ToLength로 읽음(예제 2)
  3. "push는 마지막 요소 바로 뒤에 넣는다" → length 위치(예제 3)
  4. "Array.from({ length: 3 })도 Array(3)처럼 빈 인덱스만 있다" → 인덱스마다 undefined 프로퍼티(예제 4·5)
- 작성 규칙: 첫 평문 줄에 `` ` * _ `` 금지, 명세 절 번호 금지(연산 이름으로), 뒤 순서 개념은 링크 규칙(iterable-for-of·string-utf16·symbol·json·error-handling·live-html-collection), "배열 메서드는 모두/항상" 같은 일반화 금지, MDX `{` 주의, 표 칸 `<` 금지, 결과 설명의 "모델이라면" 문장은 작업 순서 3의 모델 출력과 같게.
- 완료 조건: `npm test`에서 content-integrity·result-tables 통과, 명세 단계 문구를 tc39.es/ecma262 현재 초안(Array.from·map NOTE·ArraySpeciesCreate·push·pop·concat·IsConcatSpreadable·LengthOfArrayLike·ToLength·String 이그조틱 객체의 프로퍼티 서술자)과 대조한 결과를 "구현 진행"에 기록, `grep -n "배열 메서드는 모두\|모든 배열 메서드\|항상" content.mdx meta.ts` 결과를 검토해 기록.

### 3. concept.test.ts
- 대상: `concept.test.ts`
- 변경
  - 메타 단언(slug, order 274, category objects, reviewedAt null, examples 8개, summary ≤160) + `filterConcepts([concept], '객체')`가 `[concept]`(navigation 순위 변경의 근거).
  - 틀린 모델: 위 퀴즈 모델 16개를 예제 원문 치환(또는 모델 함수 주입)으로 실행하고, 출력이 퀴즈 보기 문자열·본문 "모델이라면" 문장과 같음을 단언한다. 모델 하나에 규칙 하나. 모델 출력이 정답과 같은 줄은 그 줄이 그 모델을 배제하지 못한다는 뜻이므로 본문을 그 범위로 쓴다.
  - 본문 근거 탐침
    - `filter.call({ length: 3, 1: 'b', 2: 'c' }, (s) => s !== 'c')` → `["b"]`, `indexOf.call({ 1: 'b', length: 3 }, undefined)` → -1, `join.call({ 1: 'b', length: 3 }, '-')` → `-b-`, `pop.call({ length: 2, 0: 'a' })` → undefined와 `{"0":"a","length":1}`
    - `slice.call({ length: -1, 0: 'a' })` → `[]`, `slice.call({ length: 1.9, 0: 'a', 1: 'b' })` → `["a"]`(본문에 쓰는 경우)
    - `const w = Object('abc')`에 `push.call(w, 'd')` → TypeError, 그 뒤 `w[3] === 'd'`, `w.length === 3`; `reverse.call(Object('ab'))` → TypeError, 인덱스 0 서술자 writable false; `reverse.call('a')`는 오류 없음
    - `Array.prototype.concat.call(al)` → 길이 1, `[0] === al`
    - 빌려 쓴 map이 this의 constructor를 읽지 않음(IsArray false 분기): `constructor` getter로 확인
    - 정리표 9행을 `tableBody`로 읽어 칸 문구가 위 표와 같고, 행마다 해당 탐침이 있는지 대조
  - 예제 원문을 첫 줄 `'use strict';`로 실행해 출력이 같음을 단언(simplifications 7의 근거).
- 완료 조건: `npx vitest run app/concepts/array-like-objects` 통과, 퀴즈 8개 모두 오답 2개가 모델 실행 출력과 같다는 단언이 있음.

### 4. 기존 페이지 연결
- 교체 문구(나머지 문장은 그대로, related에 `array-like-objects` 추가)
  - `arrow-functions/content.mdx:21`: "앞의 것은 배열로 바꾸는 용도로는 이 사이트에서 아직 다루지 않은 별도 개념이고" → "앞의 것은 [유사 배열 객체](/concepts/array-like-objects)에서 다루고"
  - `arrow-functions/content.mdx:251`: "배열 메서드를 빌려 쓰는 방법은 배열로 바꾸는 용도로는 아직 다루지 않은 별도 개념이고" → "배열 메서드를 빌려 쓰는 방법은 [유사 배열 객체](/concepts/array-like-objects)에서 다루고"
  - `arrow-functions/meta.ts:96`: "배열 메서드를 빌려 쓰기는 배열로 바꾸는 용도로는 이 사이트에서 아직 다루지 않은 별도 개념으로만 언급하고," → "배열 메서드를 빌려 쓰는 방법은 유사 배열 객체 개념에서 다루고,"
  - `arguments-object/meta.ts:63`: "arguments를 배열로 바꾸는 방법은 다루지 않습니다." → "arguments를 배열로 바꾸는 방법 중 배열 메서드를 빌려 쓰는 방법은 유사 배열 객체 개념에서, 이터러블과 스프레드를 쓰는 방법은 이터러블과 for...of 개념과 스프레드와 디스트럭처링 개념에서 다룹니다." (related에 `iterable-for-of`도 추가)
  - `array-higher-order-functions/meta.ts:102`: "`thisArg`, 유사 배열에 빌려 쓰는 범용성은 다루지 않습니다." → "`thisArg`는 다루지 않고, 유사 배열에 빌려 쓰는 범용성은 유사 배열 객체 개념에서 다룹니다."
  - `array-method-pitfalls/meta.ts:103`: "배열 메서드를 유사 배열에 빌려 쓰는 경우는 다루지 않습니다." → "배열 메서드를 유사 배열에 빌려 쓰는 경우는 유사 배열 객체 개념에서 다룹니다."
  - `array-subclass/meta.ts:100`: 문장을 둘로 나눈다 — "ArraySpeciesCreate의 다른 realm 단계, species 생성자가 배열이 아닌 것을 돌려주는 경우는 다루지 않습니다. 배열 메서드를 배열이 아닌 값에 빌려 쓰는 경우(IsArray가 false이면 늘 Array)는 유사 배열 객체 개념에서 다룹니다."
  - `array-index-length/meta.ts:103`: "이터러블·스프레드·Array.from은 이터러블과 for...of 개념과 스프레드와 디스트럭처링 개념에서 다룹니다." → "이터러블·스프레드는 이터러블과 for...of 개념과 스프레드와 디스트럭처링 개념에서, Array.from은 유사 배열 객체 개념과 이터러블과 for...of 개념에서 다룹니다." (구현 전 원문 문장을 다시 읽어 정확한 부분만 바꾼다)
- 주의: 바꾼 문장마다 새 페이지의 어느 절·예제가 그 범위를 다루는지 대조표로 "구현 진행"에 남긴다(역방향 링크 교훈). `reviewedAt`은 그대로 둔다(사용자 결정).
- 완료 조건: `npm test`의 content-integrity(related slug 존재) 통과, `grep -rn "빌려 쓰.*다루지 않\|빌려 쓰.*별도 개념\|배열로 바꾸는 방법은 다루지 않" app/concepts`가 0건, 대조표 기록.

### 5. 순위·등록
- 대상과 변경
  - `app/lib/concepts.test.ts`: total 89→90, 마지막 position 90(hoisting 18은 그대로)
  - `ConceptPager.test.tsx`: `1 / 90`, `90 / 90`
  - `tests/e2e/helpers.ts`: `ARRAY_LIKE_OBJECTS_PATH = '/concepts/array-like-objects'`
  - `tests/e2e/navigation.spec.ts`: 카드 90, 마지막 `90번째`, '객체' 검색 개수 23→24(`:40, :55, :116, :158`), '객체' 순위 배열 갱신, array-subclass 블록의 다음 개념 href를 새 경로로, number-pitfalls 블록의 이전 개념 href를 새 경로로, 새 페이지 pager 블록(47 / 90, 이전 `/concepts/array-subclass`, 다음 `/concepts/number-pitfalls`) 추가, 47 이상 position +1, `/ 89` → `/ 90`
  - `tests/e2e/a11y.spec.ts`: `개념 페이지: 유사 배열 객체`(정답 확인 버튼 + axe)
  - `tests/e2e/responsive.spec.ts`: 새 경로 가로 스크롤 케이스(정리표·결과 표 region), 홈 카드 90
  - `tests/build/build-output.test.ts`: `프리렌더 (array-like-objects)` — 두 region 이름, `<details>` 8개 이상, 정답 8개 문자열
  - `docs/content-guide.md`: e2e 경로 목록 끝에 `array-like-objects`
- 주의: a7fe1a5의 같은 파일 변경을 패턴으로 따른다. 새 케이스를 더하고, 기존 케이스는 개수·순위·이웃 href처럼 새 개념 때문에 바뀌는 값만 고친다.
- 완료 조건: `npm test`·`npm run test:build` 통과, `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "array-like-objects|유사 배열 객체|홈 학습 순서 보기"` 통과.

### 6. 전체 검증과 브라우저 확인
- 완료 조건: 6. 검증 방법의 명령 전부 통과, 브라우저 시나리오 1~4 결과를 "구현 진행"에 기록.

## 변경 이력
- 2026-12-01 (계획 검토 Architect·Critic): 배열 메서드 일반화를 메서드 이름으로 한정하고 concat의 this 처리와 예제 8 둘째 줄 추가, Array.from 결과의 출처(this 생성자)를 ArraySpeciesCreate와 분리, simplifications 2를 객체 리터럴로 한정(arguments·문자열은 이터러블), 문자열 쓰기 실패를 reverse(길이 2 이상)·push(length에서 실패)로 한정하고 sloppy mode TypeError 이유 추가, 정리표 칸·퀴즈 모델 16개 확정, 연결 대상에 arrow-functions:21·arguments-object:63 추가와 교체 문구 확정, related에 string-utf16·symbol·json·error-handling·property-order 추가, 개념 이름을 실제 제목으로, navigation '객체' 개수와 이웃 href 추가, reviewedAt 문서·관례 충돌을 미확정으로 — 영향 단계 1~5
- 2026-12-01 (사용자 결정): 연결 수정한 기존 페이지의 reviewedAt은 관례대로 그대로 둔다 — 영향 단계 4

- 2026-12-01 (사용자 외부 검토 6건): (1) `Array.isArray(al)`의 false를 프로토타입 체인 탓으로 쓴 문장 분리(IsArray는 Array exotic object인지만 봄, type-checking 링크·related 추가, setPrototypeOf 반례 탐침) (2) 유사 배열 객체 정의가 관용적 정의임을 밝히고 명세 정의(LengthOfArrayLike가 정상 완료되는 객체 — `{}`·배열도 해당) 추가, h3 7을 '객체 리터럴로 만든 유사 배열 객체는 Array.prototype을 상속하지 않는다'로, 도입 첫 줄·summary·goals[0]을 '객체 리터럴로 만든'으로 한정 (3) 문자열 절의 '원시 값이라 word.map이 없다' → 'String.prototype에 map이 없어', 예제 6의 2번 줄을 `indexOf.call(word, 'bc')`와 `word.indexOf('bc')` 대비로 바꿔 출력 `a-b-c -1 1` (4) 'length와 인덱스만 읽는다' → '인덱스 키만 다룬다'(push는 쓰기만, h3 2·summary·goals[0]) (5) JSON.stringify의 null은 배열 요소 자리로 한정(예제 도입·simplifications 7) (6) filter '참을 돌려준 값' → '반환값이 truthy인 요소'(본문·정리표) — 영향 단계 1~3, 5(build-output 정답)

- 2026-12-01 (사용자 재검토 2건): 정의 문단 끝에 "이 페이지에서 '유사 배열 객체'라고만 쓰면 관용적 의미, 곧 배열이 아닌 객체를 가리킨다"는 문장 추가(뒤 절의 '배열이 아니므로'·concat 절과의 충돌 해소), 예제 6 퀴즈의 오답 모델 M6A('원시 문자열에는 빌려 쓸 수 없다', TypeError로 멈춤)를 M6C('빌려 쓴 indexOf도 부분 문자열을 찾는다', `a-b-c 1 1`)로 교체 — 영향 단계 2·3

## 구현 진행

- baseline (2026-12-01, `a7fe1a5`): lint 통과, format:check 통과, typecheck 통과, npm test 203 파일 중 202 통과 — 실패 2건(content-integrity "레지스트리 개념 수 = 폴더 수", "array-like-objects 폴더에 meta.ts, content.mdx, route.tsx")은 baseline 실행 중 examples를 새 폴더에 먼저 복사해서 생긴 것으로, 새 폴더가 완성되면 사라져야 한다(기존 실패 아님). test:build·e2e는 baseline 미실행(a7fe1a5 커밋 때 통과).
- 보조 스킬: ponytail 로드. RBP·composition 규칙 없음(route.tsx는 기존 얇은 모듈 그대로, 컴포넌트 구조 결정 없음).
- 단계 1~3(새 폴더)과 4~5(연결·순위)를 파일이 겹치지 않게 Sonnet 2개에 병렬로 맡겼다.
- [x] 1. 예제·meta·route — 예제 8개 scratchpad 원본과 `cmp` 일치, `npx vitest run tests/examples.test.ts -t "array-like-objects"` 8개 통과, summary 156자
- [x] 2. content.mdx — 명세 대조는 Sonnet이 tc39.es 현재 초안 HTML을 `curl`로 받아 Array.from·map·filter·slice·indexOf·join·push·pop·reverse·concat·IsConcatSpreadable·LengthOfArrayLike·ToLength·ArraySpeciesCreate·String 이그조틱 객체 단계를 읽음(범용 NOTE는 map·filter·slice·indexOf·join·push·pop·reverse·concat 모두에 있음). 메인 검토에서 일반화 2곳 수정: "이 메서드들은 길이 미만의 키만 읽거나 쓴다"(push는 length 위치부터 씀 → "읽는 인덱스는"), 첫 단계(ToObject·LengthOfArrayLike) 설명에서 concat 제외("`concat`을 뺀 이 메서드들", "유사 배열인 `this`의 `length`를 읽지 않으며"). 금지 일반화 grep 0건.
- [x] 3. concept.test.ts — 104개 테스트, 틀린 모델 16개 실행 출력이 계획의 손 계산과 모두 일치(오류로 멈추는 모델은 M4A·M6A), 정리표 9행 Proxy 로그·getter 대조, 본문 탐침
- [x] 4. 기존 페이지 연결 — 교체 8곳 diff 확인(계획 문구 그대로), related 추가, reviewedAt 변경 없음. 완료 조건 grep은 1건(`array-method-pitfalls/meta.ts`의 "reduce 콜백이나 sort … 다루지 않습니다"가 같은 줄에 있어 걸린 오탐) — 바꾼 문장 대조: arrow-functions 21·251·meta 96 / arguments-object 63 → 예제 7(slice.call(arguments))과 h3 "결과 배열은 …"; array-higher-order-functions 102 / array-method-pitfalls 103 → h3 "map·slice·push는 …"·정리표; array-subclass 100 → h3 "결과 배열은 this가 아니라 ArraySpeciesCreate가 만든다"; array-index-length 103 → h3 "Array.from은 length만큼 …"
- [x] 5. 순위·등록 — navigation 순위 배열은 Architect 추정과 같음, e2e로 확인
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 204 파일 7547개 통과(본문 3곳 수정 전), 수정 후 새 개념·content-integrity·result-tables 1523개 통과, test:build 705개 통과, navigation e2e 16개·`-g` e2e 8개 통과. 브라우저(dev 재시작): 47 / 90·이전 array-subclass·다음 number-pitfalls, region 2개, 퀴즈 8개, 예제 3 퀴즈 오답 선택 후 "오답입니다. 정답은 3번" 피드백, 375px scrollWidth 375/375, 콘솔 오류 0
- 리뷰 1차(Opus 명세 리뷰, critical-code-review): High 2 · Medium 2 수정, Low 2 수정, Low 2·확인 필요 2 보고
  - High(수정): goals[1]·본문 "결과는 this와 상관없이/어떤 객체이든 진짜 배열" → this가 배열이면 species를 따르므로 "this가 배열이 아니면"으로 한정(`meta.ts` goals, `content.mdx` h3 "결과 배열은…")
  - High(수정): goals[3]·본문 "길이 2 이상의 문자열에 reverse와 push" → push는 길이·인수 개수와 상관없이 length에서 실패하므로 조건 분리, 탐침 추가(`push.call('', 'x')`, `push.call('a')`)
  - Medium(수정): h3 "map·slice·push는 …만 읽는다"에 "유사 배열 객체에서" 한정(배열이면 map이 constructor도 읽음), push·pop이 length를 쓰는 원인을 "this가 배열이든 아니든 늘 쓴다"로 수정 + Proxy 배열 set 순서 탐침(`0`, `length`)
  - Low(수정): JSON 키 순서 단언이 공허(JSON.parse 결과도 정수 키가 앞) → `JSON.stringify(gap)` 문자열 직접 비교, 확인용 코드 문구를 탐침 방식(constructor 읽은 횟수 0)에 맞춤
  - Low(남김): `concept.test.ts`의 "정답과 다른 줄" 문장 테스트와 Callout 모델 테스트가 mdx를 읽지 않고 모델 실행만 대조(본문 문장 16개는 리뷰어가 직접 대조해 맞음) / 정리표·h3·선택지 전문 비교가 문구 변경마다 함께 바뀜(프로젝트 관례라 유지)
  - 확인 필요(남김): Array.from 경로 조건에 `Symbol.iterator`를 이터러블 링크와 함께 직접 씀(링크 대상이 그 분기를 다루므로 규칙 위반 아님으로 판단) / arguments-object의 새 문장 "스프레드와 디스트럭처링 개념에서"는 그 페이지 본문에 arguments가 없음 — arrow-functions의 기존 표현을 따른 것이라 이번 범위 밖
  - 수정 후: prettier·lint·typecheck 통과, 새 개념·content-integrity·result-tables·examples 2209개 통과, dev 화면에서 바뀐 h3 확인·콘솔 오류 0
- 최종 전체 검증(리뷰 수정 후): lint·format:check·typecheck 통과, npm test 204 파일 7548개 통과. 검수 가이드 `.claude/review/array-like-objects-2026-12-01.md`
- 사용자 외부 검토 6건 반영(변경 이력 참고, Sonnet 위임 후 메인 diff 확인): 재검증 lint·format:check·typecheck 통과, npm test 204 파일 7550개, test:build 705개, navigation e2e 16개, `-g` e2e 8개 통과. dev 화면에서 새 h3·예제 6 퀴즈 선택지(`a-b-c -1 1`) 확인, 콘솔 오류 0. summary는 지정 문장이 164자라 둘째 문장을 줄여 159자.
- 사용자 재검토 2건 반영(Sonnet 위임 후 메인 확인): 정의 문단 끝 문장 추가, 예제 6 퀴즈 오답 M6A → M6C(`a-b-c 1 1`, 둘째 줄만 다름), 질문의 오류 표기 문구 제거.
  - 재검증: lint·format:check·typecheck 통과, npm test 204 파일 7550개, test:build 705개, `-g` e2e 8개 통과
- 마무리(2026-12-01): 사용자 최종 승인, 사용자 결정으로 reviewedAt '2026-12-01' 기록(concept.test의 reviewedAt 단언도 같은 값으로)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(order 274·47번째/90, 예제 8개·퀴즈 8개·결과 표 8행·정리표 9×4·흔한 오해 4개, 시뮬레이터 없음, 6개 페이지 8문장 연결).
- 달라진 점(변경 이력): 메인 검토로 첫 단계·읽는 인덱스 일반화 2곳 한정(concat 제외, push는 길이 위치부터 씀). Opus 리뷰로 "결과는 this와 상관없이 진짜 배열"을 this가 배열이 아닐 때로, 문자열 실패 조건을 reverse(길이 2 이상)·push(늘 실패)로 나눔, h3에 "유사 배열 객체에서" 한정, push·pop이 length를 쓰는 이유 수정. 사용자 외부 검토 6건으로 IsArray와 프로토타입 분리(type-checking 링크), 관용적 정의와 명세 정의 병기·"객체 리터럴로 만든" 한정, 문자열 문장, 예제 6의 2번 줄 교체(`a-b-c -1 1`), "인덱스 키만 다룬다", JSON null 범위, filter truthy. 재검토로 "이 페이지의 유사 배열 객체는 관용적 의미" 문장 추가, 예제 6 퀴즈 오답 모델 교체. summary는 160자 제한 때문에 둘째 문장을 줄였다(159자).

### 코드 리뷰
- Opus 명세 리뷰 High 2·Medium 2·Low 2 수정, 사용자 외부 검토 6건·재검토 2건 반영.
- 남긴 Low 2건: "정답과 다른 줄" 문장 테스트와 Callout 모델 테스트가 mdx를 읽지 않고 모델 실행만 대조 / 정리표·h3·선택지 전문 비교 단언이 문구 변경마다 함께 바뀜. 확인 필요 2건: Array.from 조건에 Symbol.iterator를 링크와 함께 직접 씀 / arguments-object 새 문장이 가리키는 스프레드와 디스트럭처링 본문에는 arguments가 없음(arrow-functions 기존 표현을 따름).

### 후속 작업
- [ ] `array-index-length/content.mdx:44`의 유사 배열 정의도 관용적 정의라 명세 정의(LengthOfArrayLike)와 함께 쓰거나 새 페이지로 연결(선택)
- [ ] 남긴 Low 2건·확인 필요 2건 정리(선택)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 배열 메서드 설명을 "배열 메서드는 모두"가 아니라 메서드 이름으로 한정했다 — Critic이 concat(this를 펼칠지 판정할 뿐 length를 읽지 않음)과 toString을 반례로 들었다. 범용 NOTE가 있다는 것과 "length와 인덱스만 다룬다"는 것은 다른 주장이다(h3 2, simplifications 4).
- [Claude 판단] Array.from의 결과 출처를 ArraySpeciesCreate와 나눠 썼다 — map·filter·slice·concat은 ArraySpeciesCreate(this가 배열이 아니면 ArrayCreate), Array.from은 this(Array 생성자)를 길이로 불러 만든다(h3 3·5).
- [Claude 판단] 리뷰 High: 문자열 쓰기 실패 조건을 메서드별로 나눴다 — reverse는 길이 2 이상에서 인덱스 0에 쓸 때, push는 길이·인수와 상관없이 length를 쓸 때 실패하고, Set의 throw 인수가 true라 sloppy mode에서도 TypeError다. 예제 6 마지막 줄 abc는 오류의 증거가 아니라고 밝혔다(h3 7).
- [Claude 판단] 퀴즈 오답은 틀린 모델을 예제 원문 치환으로 실행한 출력만 쓰고, 모델이 정답과 같은 줄은 그 모델을 배제하지 못한다고 본문에 적었다(concept.test "틀린 모델", 결과와 이유).
- [무검토 승인] 정리표 9행의 "빈 인덱스" 열 문구(건너뛰고 남김 / 건너뜀 / 비교하지 않음 / 읽고 빈 문자열 / 읽고 undefined)를 계획에서 확정하고 행마다 Proxy get·has 로그로 대조했다.
- 제목("빌려 쓴 배열 메서드는"), 추가 범위 4개, 연결 페이지 reviewedAt 유지, 외부 검토 6건과 재검토 2건의 수정 방향(IsArray 분리, 관용적·명세 정의, 예제 6 indexOf 대비, 퀴즈 오답 교체)은 사용자가 정했다.

#### 배경지식
- 명세의 "array-like object"는 LengthOfArrayLike(ToLength(Get(obj, "length")))가 정상 완료되는 모든 객체다. length가 없는 {}나 배열도 해당한다. 흔히 쓰는 "length와 인덱스 키를 가진 배열 아닌 객체"는 관용적 정의다.
- map·filter·slice·indexOf·join·push·pop·reverse·concat에는 "의도적으로 범용" NOTE가 있다. concat을 뺀 이 메서드들은 ToObject(this) → LengthOfArrayLike로 시작한다.
- ArraySpeciesCreate는 IsArray(original)이 false이면 constructor를 읽지 않고 ArrayCreate한다. IsArray는 프로토타입이 아니라 Array exotic object인지(또는 Proxy 대상)를 본다.
- map·filter·slice·indexOf는 HasProperty로 빈 인덱스를 건너뛰고, Array.from의 유사 배열 경로와 join은 Get으로 읽는다.
- push는 Set(O, ToString(len), E, true) 후 Set(O, "length", …, true), pop은 len 0이면 length에 0을 쓴다. concat은 this와 인수에 IsConcatSpreadable(@@isConcatSpreadable → IsArray)을 적용하고, 펼치지 않는 항목은 length를 읽지 않는다.
- String 이그조틱 객체의 인덱스 프로퍼티와 length는 writable·configurable이 false다.

#### 확인 질문
1. `Array.prototype.map.call(al, f)`의 결과가 진짜 배열인 이유는? `this`가 species를 바꾼 배열 하위 클래스라면 무엇이 달라질까?
   <details><summary>답</summary>map은 결과를 ArraySpeciesCreate로 만들고, this가 배열이 아니면(IsArray false) constructor를 읽지 않고 ArrayCreate로 보통 배열을 만든다. this가 배열이면 constructor와 Symbol.species를 읽어 그 생성자로 만들므로 배열이 아닐 수도 있다(h3 3, 리뷰 High 1, array-subclass).</details>
2. 예제 4에서 map.call은 빈 인덱스를 남기는데 Array.from은 왜 undefined를 채울까? 이 차이로 Array(3).map과 Array.from({ length: 3 }, f)는 어떻게 갈릴까?
   <details><summary>답</summary>map은 인덱스마다 HasProperty로 확인해 없는 키를 건너뛰고 결과에도 비워 두지만, Array.from의 유사 배열 경로는 HasProperty 없이 Get으로 읽어 undefined를 CreateDataProperty로 넣는다. 그래서 Array(3).map은 콜백을 부르지 않아 [null,null,null](JSON 표시)이고, Array.from({ length: 3 }, f)는 인덱스마다 f를 부른다(h3 6, 예제 4·5).</details>
3. 문자열에 빌려 쓴 push는 왜 sloppy mode에서도 TypeError일까? `str.length = 1`이 sloppy mode에서 조용히 무시되는 것과 무엇이 다를까?
   <details><summary>답</summary>push는 마지막에 Set(O, "length", len, true)로 쓰는데 마지막 인수 true가 "실패하면 던져라"라서 모드와 상관없이 TypeError다. 대입식 str.length = 1은 PutValue가 strict 여부에 따라 던질지 정하므로 sloppy mode에서는 무시된다. push는 그 전에 새 인덱스에는 값을 쓴다(h3 7, 원시 값의 메서드 호출).</details>
4. `Array.isArray(al)`이 false인 것은 al의 프로토타입이 Object.prototype이기 때문일까?
   <details><summary>답</summary>아니다. IsArray는 프로토타입을 보지 않고 Array exotic object인지만 본다. 프로토타입을 Array.prototype으로 바꾼 유사 배열 객체도 false이고, 프로토타입을 null로 바꾼 배열도 true다. al.map이 undefined인 것만 프로토타입 체인 때문이다(h3 1, 외부 검토 1, type-checking).</details>
5. 예제 6 퀴즈에서 "빌려 쓴 indexOf도 부분 문자열을 찾는다"는 모델은 어느 출력 조각으로 배제될까? 왜 원래 예제(`indexOf.call(word, 'c')`)로는 배제되지 않았을까?
   <details><summary>답</summary>둘째 줄의 둘째 값이다. 빌려 쓴 indexOf는 요소(한 글자)마다 'bc'와 엄격 동등 비교해 -1이고, String.prototype.indexOf는 부분 문자열을 찾아 1이다. 찾는 값이 한 글자 'c'이면 두 방식 모두 2라 구별되지 않았다(예제 6, 외부 검토 3·재검토).</details>
