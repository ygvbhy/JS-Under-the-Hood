# realm 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-02
- 기준: `main` @ `78948dc`

## 0. 요약
- 목적: 로드맵 7의 4번. iframe의 배열이 `instanceof Array`는 false인데 `Array.isArray`는 true인 이유를 realm(Realm Record의 [[Intrinsics]]·[[GlobalObject]])과 OrdinaryHasInstance·IsArray로 설명하고, 다른 realm의 Error, 배열 메서드의 realm 단계(ArraySpeciesCreate), 심벌 공유, structuredClone 결과의 realm(this의 relevant realm)을 Chromium 실행으로 보인다.
- 범위: 새 개념 폴더 `app/concepts/realm/`(order 379, 72번째/92, category objects, browser 예제 7개(번호 예제 6개 + 정리표 예제)·퀴즈 6개·결과 표 6행·정리표 2행·흔한 오해 4개, 시뮬레이터 없음), 다른 realm을 미룬 8개 페이지 연결(structured-clone의 부정확한 문장 정정 포함), 순위 테스트 갱신 / 공통 코드는 바꾸지 않는다.
- 위험: "realm마다 따로"를 심벌·structuredClone까지 일반화하거나, structuredClone을 "메서드의 realm"으로, ArraySpeciesCreate를 "늘 현재 realm"으로, 오류 realm을 "늘 그 함수의 realm"으로 넓게 쓰는 것.
- 복잡도: 중간 · Consensus: 수행 완료(Architect·Critic 1회, HIGH 3건·MEDIUM 7건 반영)
- 미확정: 없음

## 1. 요구사항
- 요구사항(로드맵 7의 4번 + 사용자 결정 2026-12-02)
  - 제목: "realm: iframe에서 만든 배열은 왜 instanceof Array가 false일까"(로드맵 원안), slug `realm`, category `objects`(사용자 결정), order 379(dom-manipulation 377과 event-propagation-delegation 380 사이), 표 + 퀴즈(시뮬레이터 없음)
  - 핵심: iframe 배열의 `instanceof Array` false·`Array.isArray` true·`instanceof W.Array` true, realm마다 내장 생성자·프로토타입·전역이 따로 있는 것, `Object.prototype.toString` 태그
  - 사용자가 고른 하위 주제(4개 모두): 배열 메서드의 realm 단계, 다른 realm의 Error, 심벌 공유(`Symbol.for`·well-known), structuredClone 결과의 realm
  - 사용자 요청: 개발 서버를 켜 둔다(5173에서 실행 중, 새 폴더를 만든 직후 재시작)
- 유지: 공통 코드 변경 없음, 연결 수정 페이지의 reviewedAt은 관례대로 유지
- 제외: cross-origin iframe과 WindowProxy 접근 제한, worker·ShadowRealm·Node vm, document.domain, 탐색 때 Window 재사용, 템플릿 객체의 realm별 [[TemplateMap]], 프록시·bound 함수의 GetFunctionRealm, Function 생성자의 realm, private 요소, postMessage, 문서에서 뗀 iframe, 다른 realm의 Array 서브클래스·species(내장 생성자 상속으로 넘김)
- 로드맵 원안과 달라진 점: `new W.Array`·`new W.Error` 대신 iframe 코드가 만든 배열 리터럴(srcdoc)과 `W.make()`를 쓴다. 로드맵의 "structuredClone 결과가 현재 realm의 객체"는 "this의 relevant realm"으로 고친다(finalize 때 로드맵 진행 기록에 남긴다).

## 2. 사실과 추정
### 사실 (코드·명세·실행에서 확인)
- 다른 realm을 미룬 문장(연결 대상, 위치 확인 완료)
  - `type-checking/meta.ts:111`, `content.mdx:221`: "다른 realm(iframe)의 instanceof·Array.isArray … 다루지 않습니다". related는 `type-checking/concept.test.ts:677`이 toEqual로 고정.
  - `error-objects/meta.ts:123`, `content.mdx:61`: "다른 realm의 Error와 instanceof는 다루지 않습니다"(order 471, 뒤 순서)
  - `error-handling/meta.ts:141`: "다른 realm에서 만든 에러는 결과가 다를 수 있고"(order 470)
  - `symbol/meta.ts:107`: "렐름 사이의 공유와 WeakMap의 심벌 키는 다루지 않습니다"('렐름' 표기)
  - `array-subclass/meta.ts:101`: "ArraySpeciesCreate의 다른 realm 단계 … 다루지 않습니다"
  - `array-like-objects/meta.ts:123`, `content.mdx:145`: "다른 realm은 다루지 않습니다". related는 `array-like-objects/concept.test.ts:912`가 toEqual로 고정하고, `:932`가 본문 링크 대상이 related에 있는지 검사.
  - `structured-clone/meta.ts:124`: "결과 객체는 호출된 structuredClone 메서드가 속한 전역 객체(this)의 realm에서 만들어져 … iframe 등 다른 realm은 다루지 않습니다"(order 425) — "메서드가 속한 전역 객체"는 표준(this의 relevant realm)과 다르다(아래 실행).
  - `global-object/meta.ts:125`: "… 여러 realm은 다루지 않습니다"
  - 나머지 6개 페이지의 concept.test는 해당 문장·related를 고정하지 않는다(Architect 확인).
  - 연결하지 않음: `tagged-templates/meta.ts:92`([[TemplateMap]]), `proxy-reflect`(meta·content의 "다른 realm"), `static-private-inheritance`(private 요소), `error-objects/content.mdx:7`("realm은 이 페이지에서 다루지 않습니다" — newTarget realm의 %Error.prototype% 대체 단계라 이 페이지 범위 밖).
- 이웃과 순위: order < 379인 개념이 71개라 72번째/92. dom-manipulation 71번째(`tests/e2e/navigation.spec.ts:767`), event-propagation-delegation 72번째(`:781`) → 73번째가 된다. '객체' 검색 순위 배열(`:126-149`)은 76·77·85·88만 +1.
- 선수 개념 order: prototype-chain 170, global-object 205, symbol 300, type-checking 302, iterable-for-of 310, script-async-defer 340(load 시점, `script-async-defer/content.mdx:29`). 뒤 순서: structured-clone 425, json 420, error-handling 470, error-objects 471, event-propagation-delegation 380(addEventListener).
- 홈 검색(`app/lib/concepts.ts:91` filterConcepts)은 title·summary·tags만 본다. '객체' 검색 단언 24개(`navigation.spec.ts:42,57`)를 유지하려고 title·summary·tags에 '객체'를 쓰지 않는다(structured-clone 관례, `structured-clone/concept.test.ts:87`).
- 브라우저 예제 실행기(`tests/helpers/run-browser-example.ts`)
  - Architect가 저장소 밖에서 실제 `runBrowserExample`로 초안 예제 7개를 3회 실행: 출력이 계획 값과 같고 안정적이다. srcdoc iframe은 등록되지 않은 요청이 없고 main frame 이동 검사를 통과하며, 부모 `load` 때 iframe 스크립트가 이미 실행되어 있다(`W.location.href`는 `about:srcdoc`). 기본 settleMs 300으로 안정된다.
  - iframe 안의 throw·처리되지 않은 rejection은 pageerror로 실패한다. iframe 안의 `console.log`는 수집기가 iframe에도 설치되지만 main frame 것만 읽어 조용히 사라진다(`:115`, `:162`) → concept.test로 막는다.
- 비교표 검증: structured-clone은 `compare-table.js`가 행마다 JSON 배열을 출력하고 concept.test가 `tableBody`로 표를 읽어 행 단위로 대조한다(`structured-clone/concept.test.ts:15-47`).
- ECMAScript 현재 초안(tc39.es/ecma262, curl로 확인)
  - Realms: 모든 ECMAScript 코드는 평가되기 전에 realm과 연결된다. Realm Record는 [[AgentSignifier]], [[Intrinsics]](이 realm의 코드가 쓰는 내장 값), [[GlobalObject]], [[GlobalEnv]], [[TemplateMap]] 등을 가진다.
  - 실행 컨텍스트의 Realm 구성 요소. current realm은 실행 중인 실행 컨텍스트의 Realm. %이름% 표기는 current realm의 내장 객체를 가리킨다(sec-well-known-intrinsic-objects).
  - ArrayCreate: proto가 없으면 %Array.prototype%(Critic 확인). BuiltinCallOrConstruct: 호출 컨텍스트의 Realm을 func.[[Realm]]으로 둔다(Critic 확인).
  - OrdinaryHasInstance: `prototype`을 읽어 왼쪽 값의 프로토타입 체인을 SameValue로 비교.
  - IsArray: 객체가 아니면 false, Array exotic object이면 true, Proxy이면 대상으로 다시 판정(취소된 프록시는 TypeError).
  - ArraySpeciesCreate: IsArray가 true이면 `constructor`를 읽고, 생성자이면 current realm과 GetFunctionRealm(생성자)이 다르고 그 생성자가 그 realm의 %Array%일 때 undefined로 바꿔 현재 realm의 ArrayCreate로 간다. NOTE: 웹 브라우저와의 호환을 위해서다.
  - Well-Known Symbols: "Unless otherwise specified, well-known symbols values are shared by all realms".
  - Symbol.for: 둘러싼 agent의 Agent Record의 [[GlobalSymbolRegistry]](현재 초안). ES2026판까지는 모든 realm 공유로 적었다고 symbol 페이지가 밝힘(`symbol/meta.ts:107`).
  - 오류 객체의 realm: "Throw a TypeError exception"은 ThrowCompletion(새 TypeError)만 말하고 realm을 직접 적지 않는다. 간접 근거는 %이름%의 current realm 규칙과 ECMAScript 함수 [[Call]] NOTE("error is created in calleeContext with func's associated Realm Record")뿐이다(Critic 확인).
- WHATWG HTML(curl로 확인, Critic이 연결 단계 확인)
  - iframe의 post-connection steps → create a new child navigable → create a new browsing context and document → obtain a similar-origin window agent → create a new realm(전역 객체는 새 Window, global this는 WindowProxy).
  - obtain a similar-origin window agent: 같은 browsing context group·같은 site 키면 같은 agent를 쓴다.
  - iframe은 문서의 load event를 늦출 수 있다("potentially delays the load event").
  - 초기 about:blank이고 같은 origin-domain이면 탐색 때 Window를 재사용한다(document-lifecycle "create and initialize a Document object") → 본문은 "부모와 다른 realm"까지만 쓴다.
  - structuredClone 메서드 단계: StructuredDeserializeWithTransfer(serialized, this의 relevant realm).
  - realm·전역 객체·environment settings object는 1:1:1.
- Chromium 실행(개발 서버 탭 + Critic의 Playwright 탐침, srcdoc iframe, 2026-12-02)
  - 아래 예제 출력 전부.
  - `structuredClone.call(W, [1]) instanceof W.Array` true(부모의 메서드라도 this가 W면 W 배열), `W.structuredClone.call(window, [1]) instanceof Array` true, `const f = W.structuredClone; f([1])` → W 배열.
  - `Array.isArray(new Proxy(list, {}))` true.
  - W의 map에 넘긴 부모 콜백이 던진 `new Error` → `instanceof Error` true, `instanceof W.Error` false.
  - iframe의 `class Sub extends Array` 인스턴스에 `Array.prototype.map.call(W.sub, f)` → `instanceof W.Array` true, `instanceof Array` false(constructor가 %Array%가 아니면 그 생성자를 쓴다).
  - `new W.Array(-1)` → `instanceof RangeError` false, `instanceof W.RangeError` true, name `RangeError`.
  - `W.Array.prototype.map.call([1], f) instanceof W.Array` true, `Array.from(list) instanceof Array` true.

### 추정
- 없음(실행기 동작은 Architect가 실제 실행기로 확인했다. 작업 순서 1에서 `npm test`로 다시 확인한다).

## 3. 구현 전략
- 표 + 퀴즈(type-checking·structured-clone과 같은 구성). 예제 하나에 규칙 하나, 출력 줄마다 배제하는 틀린 모델이 있게 짠다. 어떤 모델도 배제하지 못하는 줄(예: `W.Symbol('k') === Symbol('k')`)은 넣지 않는다.
- 예제는 모두 `runtime: 'browser'` `.html`, 같은 골격: `<iframe srcdoc="<script>window.list = [1, 2];</script>">` + 부모 스크립트가 `window.addEventListener('load', () => { … })` 안에서 `const W = document.querySelector('iframe').contentWindow; const list = W.list;`로 읽는다. iframe 코드가 배열 리터럴로 만든 배열이라 "iframe에서 만든 배열"을 그대로 보인다(eval·Function 생성자 불필요). `console.log`는 부모에서만, 원시 값·불리언만. `addEventListener`·`load`는 결과를 보이는 도구로만 쓴다고 밝힌다(dom-manipulation `meta.ts:114` 선례).
- 설명의 뼈대
  1. realm = 내장 객체 묶음([[Intrinsics]]) + 전역 객체·전역 환경 + 그 realm에서 평가되는 코드. 배열 리터럴은 ArrayCreate가 %Array.prototype%(current realm의 것)을 프로토타입으로 준다.
  2. iframe이 문서에 들어가면 HTML이 새 browsing context를 만들며 새 realm(새 Window 전역)을 만든다. ECMAScript는 realm을 정의하고, 언제 만들지는 호스트가 정한다. 예제의 iframe 코드는 부모와 다른 realm에서 평가된다(어느 realm이 재사용되는지는 다루지 않음).
  3. `instanceof`는 type-checking에서 본 OrdinaryHasInstance(프로토타입 체인 비교)라 다른 realm의 `Array.prototype`을 못 찾는다. IsArray는 프로토타입 체인을 보지 않고 그 객체가 Array exotic object인지(프록시면 대상으로 다시) 보므로 realm과 무관하다. toString 태그도 IsArray로 `Array`.
  4. Error: `W.make()` 안의 `new Error`는 그 함수의 스코프 체인 끝이 iframe의 전역 환경이라 iframe의 `Error`를 찾고, 결과는 iframe의 %Error.prototype%을 프로토타입으로 갖는다. `new W.Array(-1)`이 던지는 RangeError는 W의 Array가 자기 단계에서 만든 오류라 W의 RangeError다 — 명세는 내장 함수를 부를 때 실행 컨텍스트의 Realm을 그 함수의 realm으로 두고 %이름%은 current realm의 것을 가리킨다고 하지만, 오류 객체의 realm을 단계에서 직접 적지는 않으므로 "실행 결과가 보이는 것 + 명세의 간접 근거"로 쓴다. 반례: W의 map에 넘긴 부모 콜백이 던진 오류는 부모의 Error(콜백 코드의 realm) — simplifications와 본문 한 문장. toString 태그는 [[ErrorData]]로 `Error`.
  5. ArraySpeciesCreate: 실행 중인 메서드의 realm이 current realm. `list.map`은 iframe의 map이라 current realm이 iframe이고 constructor(W.Array)와 같은 realm이라 그대로 W.Array. `Array.prototype.map.call(list)`는 부모 realm에서 실행되고 constructor가 다른 realm의 %Array%라 undefined로 바꿔 부모 Array. `W.Array.prototype.map.call([1])`은 반대 방향으로 iframe 배열 → "this 배열의 realm" 모델을 배제한다. 규칙은 "constructor가 다른 realm의 %Array%일 때만"이고 예제는 모두 이 경우라 "늘 현재 realm" 모델은 예제로 배제하지 못한다 → 본문에 그렇게 밝히고, 다른 realm의 서브클래스(그 생성자를 씀)는 simplifications에 확인 결과와 함께 두고 내장 생성자 상속 개념으로 넘긴다. `Array.from(list)`는 `this`인 부모 `Array`로 만든다(array-like-objects 링크).
  6. 심벌: well-known 심벌은 모든 realm이 같은 값(명세 문장 인용). 그래서 부모의 `for...of`가 같은 `Symbol.iterator` 키로 iframe의 `Array.prototype[Symbol.iterator]`를 찾아 iframe 배열을 순회한다. `Symbol.for`는 레지스트리에서 찾는데, 현재 초안은 레지스트리를 agent마다 두고(ES2026판까지는 모든 realm 공유) HTML에서 이 예제의 같은 출처 부모와 iframe은 같은 similar-origin window agent라 같은 레지스트리를 쓴다. `Symbol()`이 호출마다 새 심벌인 것은 symbol 페이지 링크.
  7. structuredClone은 HTML의 호스트 API로 결과를 `this`의 relevant realm에서 만든다. 부모의 `structuredClone(list)`는 부모 Array, `W.structuredClone([1])`은 iframe Array, `structuredClone.call(W, [1])`은 부모의 메서드인데도 iframe Array → "메서드의 realm"·"원본의 realm" 모델을 배제. this 없이 꺼내 부른 경우는 simplifications. 직렬화 자체는 structured-clone 페이지 링크.
- 뒤 순서 페이지(structured-clone 425, json 피함, error-handling 470, error-objects 471, event-propagation-delegation 380)는 본문에서 링크하고 그 페이지가 다루는 하위 주제만 넘긴다. JSON은 쓰지 않는다(예제 3을 `new W.Array(-1)`로). 이 페이지는 책 범위 밖임을 도입 문단과 simplifications에 밝힌다.
- 정리표: `compare-table.html`이 이 문서의 배열 `[1, 2]`와 iframe 배열 `W.list`에 확인 방법 5개(`instanceof Array`, `instanceof W.Array`, `Array.isArray`, toString 태그, `constructor === Array`)를 적용한 행을 JSON으로 출력하고, concept.test가 표를 행 단위로 대조한다(structured-clone 방식).
- 연결 문장: 그 페이지가 미룬 하위 주제를 이 페이지가 실제로 다루는 부분만 넘긴다. structured-clone `meta.ts:124`의 "메서드가 속한 전역 객체(this)"는 표준과 달라 링크가 틀린 원문을 보증하게 되므로 "this의 relevant realm"으로 정정한다(사용자 보고에 명시). error-handling의 "결과가 다를 수 있고"는 단정하지 않고 링크만 단다. symbol은 "렐름(realm) 사이의 공유는 realm 개념에서 다룹니다"로 표기를 맞춘다.
- 버린 대안: 시뮬레이터(로드맵 결정), `new W.Array`만 쓰는 예제(srcdoc이 실행기에서 동작함을 확인해 불필요), `W.JSON.parse` 오류 예제(json이 뒤 순서), eval·Function 생성자(독자용 eval 금지, Function 생성자 realm은 범위 밖).

## 4. 변경 파일
- 추가: `app/concepts/realm/` — `meta.ts`, `content.mdx`, `route.tsx`, `concept.test.ts`, `examples/`(`cross-realm-array.html`, `intrinsics.html`, `errors.html`, `species.html`, `symbols.html`, `structured-clone.html`, `compare-table.html`)
- 수정(연결: simplifications는 개념 이름 "realm 개념에서 다룹니다", 본문은 `[realm](/concepts/realm)` 링크, related에 'realm'):
  - `type-checking/meta.ts:111`·`content.mdx:221` + `concept.test.ts:677`(related toEqual)
  - `error-objects/meta.ts:123`·`content.mdx:61`
  - `error-handling/meta.ts:141`
  - `symbol/meta.ts:107`
  - `array-subclass/meta.ts:101`(다른 realm의 %Array% 단계만. 서브클래스 쪽은 이 페이지도 다루지 않으므로 그 부분 문장은 유지)
  - `array-like-objects/meta.ts:123`·`content.mdx:145` + `concept.test.ts:912`(related toEqual)
  - `structured-clone/meta.ts:124`(정정 + 연결)
  - `global-object/meta.ts:125`
  - reviewedAt 그대로.
- 수정(순위·등록): `app/lib/concepts.test.ts`(total 91→92, 마지막 position 92), `app/components/concept/ConceptPager.test.tsx`(91→92), `tests/e2e/navigation.spec.ts`(카드 92개, 마지막 92번째, '객체' 검색 순위 76·77·85·88 → 77·78·86·89, 72번째 이후 페이저 순위 +1, dom-manipulation의 다음·event-propagation-delegation의 이전이 realm), `tests/e2e/helpers.ts`(`REALM_PATH`), `tests/e2e/a11y.spec.ts`('개념 페이지: realm'), `tests/e2e/responsive.spec.ts`(가로 스크롤 테스트 + 카드 수 단언 `:2056` 부근), `tests/build/build-output.test.ts`(region 2개, `<details>` 6개 이상, 정답 문자열), `docs/content-guide.md`(e2e 대상 목록에 `realm`)
- 변경하지 않음: 공통 코드(`app/components/`·`app/simulator/`·`app/lib/`의 비테스트 파일, 실행기).
- 계획 문서: `.claude/plans/realm.md`. 로드맵 7 갱신은 finalize 때.

## 5. 위험 요소
- "realm마다 따로" 일반화 → 심벌(공유)·structuredClone(this의 realm)·`map.call`(현재 realm)이 반례 → 예제 5·6·4와 흔한 오해 ②③④.
- structuredClone을 "메서드의 realm"으로 쓰는 것 → 예제 6 셋째 줄 `structuredClone.call(W, [1])`로 배제, structured-clone meta 정정.
- ArraySpeciesCreate를 "늘 현재 realm"으로 쓰는 것 → "constructor가 다른 realm의 %Array%일 때만"으로 한정, 서브클래스 반례는 simplifications(작업 순서 2·3).
- IsArray를 "Array exotic object인지만"으로 쓰는 것 → "프록시면 대상으로 다시"를 함께 쓰고 프록시 분기는 Proxy와 Reflect 개념으로.
- 오류 realm 과잉 → "내장 함수가 자기 단계에서 만든 오류"로 한정하고 명세가 직접 적지 않음을 밝히며, 콜백 오류 반례를 둔다.
- 심벌 레지스트리 판 차이·agent 전제 → 초안(agent)과 ES2026판(모든 realm)을 symbol 페이지와 같은 방식으로, 같은 agent는 "이 예제의 같은 출처 iframe"으로 한정.
- `W === window` false를 "전역 객체가 다르다"로 바로 쓰면 WindowProxy 구분이 빠짐 → 본문은 "iframe의 전역(contentWindow)", WindowProxy는 simplifications.
- 뒤 순서 개념 → addEventListener·load(도구로만, event-propagation-delegation 링크, load 시점은 script-async-defer 링크), try…catch(error-handling), Error 생성자(error-objects), structuredClone 직렬화(structured-clone).
- 링크가 부정확한 원문을 보증 → 연결 문장마다 이 페이지가 그 하위 주제를 실제로 다루는지·원문 인과가 맞는지 읽고 고친다.
- iframe 안 console.log가 조용히 사라짐 → concept.test가 srcdoc 문자열 안에 `console`이 없음을 검사.
- 순위 테스트 → 72번째 이후 +1, total 91→92, '객체' 검색 24개 유지(title·summary·tags에 '객체' 금지, concept.test로 고정).
- MDX 함정: 표 칸 `<`, 맨 `{`, goals 백틱 금지, 명세 절 번호 금지, 인라인 코드 줄바꿈 공백(빌드 후 grep), 첫 문단 `**` 규칙.

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "realm|홈 학습 순서 보기"`
- 브라우저(폴더 생성 직후 dev 재시작, http://localhost:5173/concepts/realm): 학습 순서 72 / 92, 이전 dom-manipulation·다음 event-propagation-delegation, 정리표·결과 표 region 2개, 퀴즈 6개(오답 선택 시 피드백), 375px 가로 스크롤 없음, 다크 모드, 콘솔 오류 0. type-checking·array-like-objects 등 연결 페이지의 관련 개념에 realm 카드.

## 7. 미확정 사항
- 없음

## 8. 작업 순서

### 1. 폴더 골격과 실행기 재확인
- 대상: `app/concepts/realm/`(`route.tsx`, 예제 1만 등록한 최소 `meta.ts`, `examples/cross-realm-array.html`)
- 변경: 예제 1과 최소 meta를 만들고 dev 서버를 재시작(preview_stop → preview_start "dev")한다. `npx vitest run tests/examples.test.ts -t realm`으로 예제 1을 실행한다.
- 완료 조건: 예제 1이 `['false true true', 'false object']`로 통과, `/concepts/realm`이 dev에서 열림.

### 2. 예제 7개와 meta
- 예제(부모 스크립트는 `window.addEventListener('load', () => { … })` 안, `const W = document.querySelector('iframe').contentWindow; const list = W.list;`, srcdoc은 필요한 값만):
  1. `cross-realm-array.html` → `false true true` / `false object`
     `list instanceof Array, Array.isArray(list), list instanceof W.Array` / `W.Array === Array, typeof list`
  2. `intrinsics.html` → `true false false` / `false false false` / `false true`
     `Object.getPrototypeOf(list) === W.Array.prototype, Object.getPrototypeOf(list) === Array.prototype, [] instanceof W.Array` / `W.Object.prototype === Object.prototype, W.Array.prototype.map === Array.prototype.map, W === window` / `list.constructor === Array, list.constructor === W.Array`
  3. `errors.html`(srcdoc에 `window.make = () => new Error('boom');`) → `false true RangeError` / `false [object Error] boom`
     `try { new W.Array(-1); } catch (e) { console.log(e instanceof RangeError, e instanceof W.RangeError, e.name); }` / `const err = W.make(); console.log(err instanceof Error, Object.prototype.toString.call(err), err.message);`
  4. `species.html` → `true false` / `true true` / `true`
     `list.map((x) => x * 2) instanceof W.Array, list.map((x) => x * 2) instanceof Array` / `Array.prototype.map.call(list, (x) => x * 2) instanceof Array, Array.from(list) instanceof Array` / `W.Array.prototype.map.call([1], (x) => x) instanceof W.Array`
  5. `symbols.html` → `true app.k` / `true` / `3`
     `W.Symbol.for('app.k') === Symbol.for('app.k'), Symbol.keyFor(W.Symbol.for('app.k'))` / `W.Symbol.iterator === Symbol.iterator` / `let sum = 0; for (const x of list) sum += x; console.log(sum);`
  6. `structured-clone.html` → `true false` / `false true` / `true`
     `structuredClone(list) instanceof Array, structuredClone(list) instanceof W.Array` / `W.structuredClone([1]) instanceof Array, W.structuredClone([1]) instanceof W.Array` / `structuredClone.call(W, [1]) instanceof W.Array`
  7. `compare-table.html` → `["[1, 2]",true,false,true,"[object Array]",true]` / `["W.list",false,true,true,"[object Array]",false]`(라벨·열 순서는 이 값 그대로, 실행 출력으로 채움)
- meta: slug `realm`, title(요구사항), category `objects`, order 379, prerequisites(type-checking, prototype-chain, symbol, global-object — 기존 label 표기 그대로), related(type-checking, prototype-chain, symbol, global-object, array-subclass, array-like-objects, iterable-for-of, script-async-defer, structured-clone, error-objects, error-handling, proxy-reflect, event-propagation-delegation, execution-context 중 실제로 링크한 것), tags(realm, 렐름, iframe, contentWindow, instanceof, Array.isArray, Intrinsics, ArraySpeciesCreate, Symbol.for, well-known symbol, structuredClone, cross-realm — '객체' 금지), references(명세 Realms·Execution Contexts·Well-Known Intrinsic Objects·ArrayCreate·OrdinaryHasInstance·IsArray·ArraySpeciesCreate·Well-Known Symbols·Symbol.for·Object.prototype.toString, HTML iframe 처리 모델(create a new child navigable)·create a new browsing context and document·similar-origin window agent·structuredClone, MDN instanceof(다른 realm 절)·Array.isArray·Symbol.for — 열어서 확인한 URL·앵커만), reviewedAt null. expectedOutput은 `[]`로 두고 실행 출력으로 채운 뒤 위 값과 대조(다르면 멈추고 원인 조사).
- summary(158자, '객체' 없음): "iframe은 새 realm을 만들고 realm마다 Array 같은 내장 생성자가 따로 있습니다. iframe 배열의 instanceof Array가 false이고 Array.isArray가 true인 이유와 Error·map·심벌·structuredClone의 realm을 봅니다."
- goals(백틱 금지)
  1. realm이 내장 생성자·프로토타입 묶음과 전역을 따로 가진다는 것과 iframe이 새 realm을 만든다는 것을 설명할 수 있다.
  2. 다른 realm의 배열과 Error에서 instanceof가 false이고 Array.isArray와 Object.prototype.toString은 realm과 상관없는 이유를 설명할 수 있다.
  3. 다른 realm의 배열에 map을 부를 때 결과 배열의 realm이 constructor와 실행 중인 메서드의 realm으로 정해지는 과정을 예측할 수 있다.
  4. 심벌은 realm 사이에서 같고 structuredClone 결과는 this의 realm에서 만들어진다는 것을 realm마다 따로인 내장 생성자와 구분해 설명할 수 있다.
- simplifications(안)
  1. realm은 ECMAScript 개념이고 iframe·Window·structuredClone은 HTML 호스트의 것이다. 결과는 Chromium(같은 출처 srcdoc iframe)에서 실행한 값이며 다른 브라우저는 확인하지 않았다. 이 주제는 책 범위 밖이다.
  2. contentWindow는 Window가 아니라 WindowProxy이고, cross-origin iframe의 접근 제한, 탐색 때 Window를 재사용하는 경우, document.domain은 다루지 않는다. 같은 출처의 부모와 iframe이 같은 agent라는 것은 HTML의 browsing context group·site 조건에 따른 것이며 그 조건 자체는 다루지 않는다.
  3. 심벌 레지스트리: 현재 초안은 agent마다, ES2026판까지는 모든 realm이 공유하는 목록으로 정의(symbol 페이지와 같은 서술). Symbol()이 호출마다 새 심벌인 것은 심벌 개념에서 다룬다.
  4. ArraySpeciesCreate는 constructor가 다른 realm의 %Array%인 경우만 보인다. 다른 realm의 서브클래스 인스턴스는 그 생성자를 써서 그 realm의 서브클래스로 만들어지며(확인용 실행), 서브클래스·species는 내장 생성자 상속 개념에서 다룬다. 프록시·bound 생성자의 GetFunctionRealm은 다루지 않는다. IsArray가 프록시를 대상으로 다시 판정하는 것은 Proxy와 Reflect 개념에서 다룬다.
  5. 오류 객체가 어느 realm에서 만들어지는지는 명세의 단계가 직접 적지 않는다. 내장 함수를 부를 때 실행 컨텍스트의 Realm이 그 함수의 realm이 되고 %이름%이 current realm의 내장 객체를 가리킨다는 간접 근거와 실행 결과로 설명한다. 콜백이 던진 오류는 그 콜백 코드의 realm의 것이다(W의 map에 넘긴 부모 콜백의 Error는 부모의 Error, 확인용 실행).
  6. structuredClone의 결과는 this의 relevant realm에서 만들어진다. this 없이 꺼내 부른 경우(그 함수의 전역이 this가 됨)와 WebIDL의 this 처리는 다루지 않는다. 직렬화 자체는 structuredClone 개념에서 다룬다.
  7. 다루지 않는 것: worker·ShadowRealm·Node vm 같은 다른 realm, Function 생성자의 realm, 템플릿 객체의 realm별 [[TemplateMap]], private 요소, postMessage, 문서에서 뗀 iframe.
  8. 예제의 addEventListener('load', …)는 iframe 스크립트가 실행된 뒤에 읽으려고만 쓰며 이벤트 API는 이벤트 전파와 위임 개념에서, load 시점은 script 태그의 async와 defer 개념에서 다룬다(실제 title로 표기). 예제 3의 try…catch는 오류를 보이려고만 쓰며 try/catch/finally 개념에서, new Error는 에러 객체 개념에서 다룬다. 예제의 console.log는 호스트 API이고 부모 문서에서만 부른다.
  9. 명세 링크는 현재 초안을 가리키며 영어 인용은 초안과 ES2026판에서 같은 문장만 쓴다(ES2026판 문장은 구현 때 확인, 확인 못 하면 인용하지 않고 풀어 쓴다).
- 완료 조건: `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts -t realm` 통과, expectedOutput이 위 값과 같음.

### 3. 본문 content.mdx
- 구성: 도입(질문 + 책 범위 밖 + 예제 골격) → `## 동작 원리`(realm이란 / iframe은 새 realm을 만든다 / instanceof와 IsArray / 다른 realm의 Error / 배열 메서드가 만드는 배열의 realm / 심벌은 realm 사이에서 같다 / structuredClone은 this의 realm에 만든다) → `## 예제`(### 예제 1~6, 각 file= + PredictQuiz) → `## 결과와 이유`(결과 표 6행 `예제 N: …`·`결과` 열, 예제별 줄 단위 설명, 확인 방법 정리표(compare-table), 흔한 오해 4개).
- 흔한 오해: ① "배열인지는 instanceof Array로 확인하면 된다" ② "realm마다 모든 것이 따로다(심벌도)" ③ "다른 realm 배열에 map을 부르면 늘 그 배열의 realm에 결과가 생긴다"(map.call은 현재 realm, 단 constructor가 %Array%일 때만이라고 한정) ④ "structuredClone은 원본이나 메서드의 realm에 값을 만든다".
- 퀴즈: 예제마다 1개, 오답은 틀린 모델의 출력, 정답 위치를 섞는다.
- 표 region `aria-label`: "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", "확인 방법 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)". 칸에 `<` 금지.
- 완료 조건: `npm test` 전체 통과, `npm run build` 성공, `grep -o '<code>[^<]*  [^<]*</code>' build/client/concepts/realm/index.html` 0건.

### 4. concept.test.ts
- 정리표 행 = compare-table expectedOutput 행 단위 대조, 퀴즈 정답이 해당 예제 출력과 일치, 정답 위치가 모두 같지 않음, title·summary·tags에 '객체' 없음, order 379·category objects·모두 browser, 예제 파일에 eval·Function 생성자·JSON 없음, 모든 예제가 srcdoc iframe을 쓰고 srcdoc 문자열 안에 `console`이 없음.
- 완료 조건: `npx vitest run app/concepts/realm` 통과.

### 5. 연결과 순위·등록 테스트
- 4절 "수정(연결)"·"수정(순위·등록)" 반영.
- 완료 조건: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build` 통과, `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "realm|홈 학습 순서 보기"` 통과.

### 6. 브라우저 확인
- 6절 브라우저 시나리오.
- 완료 조건: 6절 항목 모두 확인, 스크린샷 1장.

## 구현 진행

- baseline (2026-12-02, `78948dc`): lint·format:check·typecheck 통과, `npm test` 205파일 7660개 통과. test:build·e2e는 baseline 미실행(직전 커밋에서 통과, 5단계에서 실행).
- [x] 1. 폴더 골격과 실행기 재확인 — `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts -t realm` 20개 통과(srcdoc 예제 포함), dev 재시작 후 `/concepts/realm`이 "학습 순서 72 / 92"로 열림
- [x] 2. 예제 7개와 meta — expectedOutput이 계획 값과 같음(실행 통과), prettier·typecheck·lint 통과. 메인 수정: simplifications 9를 확정 문구로(ES2026판 2026 PDF가 아닌 tc39.es/ecma262/2026에서 well-known 심벌 문장이 초안과 같고, 레지스트리는 ES2026판 "shared by all realms"·초안 agent 단위임을 확인), MDN instanceof를 `#instanceof_and_multiple_realms` 앵커로. 참고 링크 앵커 19개 모두 존재 확인(명세 11개 curl, HTML 4개 curl, MDN 3개)
- [x] 3. 본문 content.mdx — Sonnet 작성(1회는 API 인증 오류로 중단, 재개). 메인 검토로 7곳 수정: StructuredDeserializeWithTransfer 이름, 같은 realm이면 constructor의 Symbol.species로 만든다는 단계, 출력으로 구별 안 되는 "toString 태그도 realm을 따른다" 모델 삭제, toString 태그는 Symbol.toStringTag로 바뀔 수 있다는 한정, 흔한 오해 1의 "현재 realm"→"그 코드가 속한 realm", 퀴즈 해설 띄어쓰기. `npx vitest run app/concepts/realm tests/result-tables.test.ts tests/content-integrity.test.ts` 1494개 통과, `npm run build` 성공, `<code>` 연속 공백 grep 0건
- [x] 4. concept.test.ts — 정리표 행·칸 대조, 퀴즈 정답 6개=expectedOutput, 정답 위치 2·0·1·3·2·3, 메타·예제 파일 조건. 위 명령에 포함되어 통과. 본문 링크 slug 13개 = meta.related 13개

- [x] 5. 연결·등록 — related에 'realm' 추가 8개(type-checking, error-objects, error-handling, symbol, array-subclass, array-like-objects, structured-clone, global-object), 본문 링크 3개(type-checking, error-objects, array-like-objects), simplifications 해당 문장 갱신. structured-clone 메타의 "결과는 메서드의 realm" 취지 문장을 "this의 relevant realm"으로 정정(`structuredClone.call(W, [1])` 실행으로 확인). 순위·등록: concepts.test(92), ConceptPager.test, navigation/helpers/a11y/responsive e2e, build-output, content-guide. 전체 검증: lint·format:check·typecheck 통과, `npm test` 206파일 7722개 통과, `npm run test:build` 720개 통과, `npx playwright test tests/e2e/navigation.spec.ts` 16개, `-g "realm|홈 학습 순서 보기"` 8개 통과
- [x] 6. 브라우저 확인(dev 5173) — 학습 순서 72 / 92, 이전 dom-manipulation·다음 event-propagation-delegation, region 2개(결과 표·정리표), 정답 확인 버튼 6개, 퀴즈 1 오답 선택 시 "오답입니다. 정답은 3번입니다." 피드백, 1024px·375px 모두 scrollWidth = innerWidth, 다크 모드 정상, 콘솔 오류 0
- [x] 리뷰(critical-code-review, 메인 + Opus 명세 검토) — High 1건 수정: content.mdx "오류는 늘 그 오류를 만든 함수의 realm" 반례가 그 모델을 배제하지 못함(부모 콜백의 Error는 만든 쪽 realm과 일치, [[Call]] NOTE도 만든 쪽 realm 지지) → 배제 대상을 "iframe의 내장 메서드를 실행하다가 나온 오류는 늘 iframe의 것"으로, 이유를 "콜백 안의 식별자 Error가 부모 전역에서 찾아짐"으로 고침. prettier·`npx vitest run app/concepts/realm tests/content-integrity.test.ts tests/result-tables.test.ts` 1494개 통과. Medium 1(meta simplifications 5 "콜백이 던진 오류는 그 콜백 코드의 realm" 과잉 일반화, 탐침: 콜백 안 `W.Array(-1)`은 W.RangeError)·Low 5는 보고만
- [x] Medium 수정(사용자 요청 2026-12-02) — meta.ts simplifications 5의 마지막 문장을 "W의 map에 넘긴 부모 콜백 안에서 new Error로 만든 오류는 W의 map을 거쳐 나와도 부모의 Error의 인스턴스(확인용 실행), 콜백 안에서 다른 realm의 내장 함수를 불러 나온 오류는 다를 수 있으며 다루지 않음"으로 좁힘. prettier·typecheck·관련 vitest 1494개 통과. Low 5건은 그대로
- [x] 외부 검토 반영(사용자 전달 2026-12-02, 6건 모두 명세·실행으로 확인 후 반영) — (1) 심벌 과잉 일반화: 절 제목 "well-known 심벌은 realm 사이에서 같다", goals는 "well-known 심벌(과 같은 agent의 Symbol.for 심벌)", 심벌은 원시 값이라 realm을 기록하는 곳이 없고 따로인 것은 Symbol 함수라는 문장 추가, 예제 5 둘째 줄을 `W.Symbol === Symbol, W.Symbol.iterator === Symbol.iterator`(false true)로 바꿔 퀴즈·결과 표·build-output 정답 갱신, for...of는 %Symbol.iterator%를 키로 쓴다고 수정(검토 수정안의 "Symbol.for 심벌은 realm 사이에서 같다" 제목은 초안의 agent 단위 레지스트리와 어긋나 좁힘). (2) "부모의 Error로는 알아볼 수 없다"→"부모의 Error를 쓴 instanceof로는", Error.isError는 [[ErrorData]]만 본다(ES2026판·초안 sec-error.iserror 확인)는 명세 서술과 흔한 오해 2 추가, 예제로는 넣지 않고 simplifications에 밝힘, 참고 링크 추가. (3) "iframe의 배열"이 프로토타입 기준 약칭이고 보통 객체에는 realm 슬롯이 없다는 정의 추가. (4) 예제 2 해설의 "전역이 realm마다 따로"를 "W와 window도 서로 다른 값"으로 낮춤. (5) Array의 Symbol.species는 this를 돌려주는 getter("Return the this value" 확인). (6) console.log 문장의 인과 분리, browsing context 번역을 "브라우징 컨텍스트"로. 검증: lint·format:check·typecheck 통과, `npm test` 206파일 7722개 통과, `npm run test:build` 720개 통과, e2e navigation 16개·`-g "realm|홈 학습 순서 보기"` 8개 통과, dev 페이지 콘솔 오류 0
- [x] 외부 재검토 반영(사용자 전달 2026-12-02, 3건 확인 후 반영) — (1) "배열 같은 보통 객체"는 배열이 Array exotic object라 용어 충돌 → "함수 객체에는 [[Realm]] 슬롯이 있지만 배열처럼 함수가 아닌 객체에는 없다"(실행 컨텍스트 외에 Script/Module Record도 [[Realm]]을 가지므로 기록 주체를 전수 나열하던 문장도 함께 뺌). (2) Error.isError에 ES2026판 추가·미구현 환경 가능·프록시는 다시 판정하지 않아 false(명세 단계: 객체 아님→false, [[ErrorData]] 없음→false)를 보탬, simplifications도 갱신. (3) summary의 "심벌의 realm"을 "Error·map·structuredClone 결과의 realm, well-known 심벌의 공유"로(156자). 검증: lint·format:check·typecheck 통과, `npm test` 7722개, test:build 720개, e2e navigation 16개·`-g "realm|홈 학습 순서 보기"` 8개 통과

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 7개, 퀴즈 6개, 결과 표·정리표, 흔한 오해 4개, 연결 8개 페이지, 순위·등록 갱신).
- 계획 뒤에 달라진 점은 리뷰와 외부 검토에서 나왔다. 예제 5의 둘째 줄을 `W.Symbol === Symbol, W.Symbol.iterator === Symbol.iterator`(`false true`)로 바꿨고, 심벌 절의 범위를 well-known 심벌로 좁혔다. `Error.isError`를 명세 서술로만 추가했고, summary를 바꿨다(156자). reviewedAt은 사용자 결정으로 2026-12-02로 기록했다.

### 코드 리뷰
- 수정: High 1(오류 realm 반례가 배제한다는 모델을 실제로는 배제하지 못함), Medium 1(콜백 오류 일반화, 사용자 요청), 외부 검토 6건과 재검토 3건.
- 남긴 것: Low 2건(아래 후속 작업).

### 후속 작업
- [ ] (Low) `content.mdx`의 RangeError realm 근거와 `meta.ts` simplifications 5에서, "단계가 직접 적지 않는다" 대신 [[Call]] NOTE("error is created in calleeContext with F's associated Realm Record")를 인용할지 검토
- [ ] (Low) compare-table의 `JSON.stringify`(JSON 개념 order 420)에 대한 장 순서 안내를 simplifications에 넣을지 검토(type-checking meta.ts 선례)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] structuredClone 결과의 realm을 "this의 relevant realm"으로 설명하고, 이미 검토가 끝난 structured-clone 메타의 "호출된 메서드가 속한 전역 객체(this)의 realm" 문장도 함께 정정했다. 택하지 않은 대안은 "메서드의 realm"이다. 이유: HTML 원문이 StructuredDeserializeWithTransfer(serialized, this's relevant realm)이고, `structuredClone.call(W, [1])`이 iframe 배열을 낸다(예제 6 셋째 줄).
- [Claude 판단] 다른 realm의 오류 예제로 `W.JSON.parse` 대신 `new W.Array(-1)`의 RangeError를 썼다. 이유: JSON 개념(order 420)이 이 페이지(379)보다 뒤다.
- [Claude 판단] `Error.isError`는 예제 줄로 넣지 않고 명세 서술(ES2026판 추가, [[ErrorData]]만 보고 프록시는 false, 미구현 환경 가능)로만 넣었다. 대안은 예제 3에 넣는 것이었다. 이유: 이 메서드를 다루는 페이지가 없고 MDN이 아직 Baseline으로 분류하지 않는다.
- [Claude 판단] 외부 검토가 제안한 제목 "well-known 심벌과 Symbol.for 심벌은 realm 사이에서 같다"를 "well-known 심벌은 realm 사이에서 같다"로 좁혔다. 이유: 현재 초안은 GlobalSymbolRegistry를 agent 단위로 정의하므로, Symbol.for 심벌이 같은 것은 같은 agent일 때뿐이다.
- [무검토 승인] 예제마다 틀린 모델을 배제하는 줄을 두었다. 예제 4 셋째 줄(`W.Array.prototype.map.call([1])`)은 "결과는 대상 배열의 realm" 모델을, 예제 6 셋째 줄은 "메서드의 realm" 모델을 배제한다. 예제 4가 "늘 실행 중인 메서드의 realm" 모델과 구별되지 않는다는 한계는 본문에 밝혔다.
- 하위 주제 4개를 모두 넣고 category를 objects로 정한 것, Medium까지 고친 것, reviewedAt을 기록한 것은 사용자 결정이다.

#### 배경지식
- Realm Record는 [[Intrinsics]](내장 객체 한 벌)와 [[GlobalObject]]·[[GlobalEnv]]를 가진다. 명세의 `%이름%`은 current realm(실행 중인 실행 컨텍스트의 Realm)의 내장 객체를 가리킨다.
- 배열 리터럴은 ArrayCreate가 `%Array.prototype%`을 프로토타입으로 주므로, 배열의 프로토타입은 그 코드가 속한 realm의 것이다. 배열 자체에는 realm 슬롯이 없다.
- 내장 함수를 부르면 BuiltinCallOrConstruct가 실행 컨텍스트의 Realm을 그 함수의 [[Realm]]으로 둔다. 그래서 `map` 안의 ArraySpeciesCreate가 보는 current realm은 실행 중인 `map`의 realm이다.
- ArraySpeciesCreate는 constructor가 다른 realm의 `%Array%`이면 그 constructor를 버리고 current realm에서 배열을 만든다(웹 호환 NOTE). 서브클래스는 이 단계에 걸리지 않는다.
- OrdinaryHasInstance는 프로토타입 체인을 비교하고, IsArray는 Array exotic object인지만 본다(프록시는 대상으로 다시 판정).
- well-known 심벌은 "shared by all realms"이다. Symbol.for 레지스트리는 ES2026판에서는 모든 realm 공유, 초안에서는 agent 단위다. 같은 출처의 부모와 iframe은 같은 similar-origin window agent에 속한다.

#### 확인 질문
1. `Array.prototype.map.call(list, f)`의 결과는 왜 iframe 배열이 아니라 부모 배열인가? `list`가 iframe의 `class Sub extends Array` 인스턴스라면 무엇이 달라지는가?
   <details><summary>답</summary>부모의 map이 실행되므로 current realm은 부모다. list.constructor는 다른 realm(iframe)의 %Array%라서 ArraySpeciesCreate가 constructor를 undefined로 바꾸고 current realm에서 ArrayCreate한다. Sub이면 %Array%가 아니라서 이 단계에 걸리지 않고, Sub[Symbol.species](this를 돌려주는 getter)인 Sub로 만들어 iframe의 Sub 인스턴스가 된다(content.mdx '배열 메서드가 만드는 배열의 realm', 계획 문서 구현 진행).</details>
2. 예제 6의 셋째 줄 `structuredClone.call(W, [1])`이 없으면 어떤 모델을 배제하지 못하는가?
   <details><summary>답</summary>"결과는 호출한 structuredClone 메서드의 realm에 만들어진다"는 모델이다. 첫째·둘째 줄에서는 메서드와 this가 같은 realm이라 이 모델과 "this의 relevant realm" 모델이 같은 출력을 낸다. 셋째 줄은 메서드는 부모 것, this는 W라서 둘이 갈린다(content.mdx 예제 6 해설).</details>
3. 왜 Symbol.for의 결과 `true`(예제 5 첫째 줄)로 "Symbol.for 심벌은 모든 realm에서 같다"고 일반화하지 않았는가?
   <details><summary>답</summary>현재 초안은 레지스트리를 agent마다 하나로 정의한다. 예제의 부모와 iframe은 같은 agent라서 두 판(ES2026판의 모든 realm 공유, 초안의 agent 단위) 어느 쪽이어도 true다. 그래서 이 줄은 두 판을 구별하지 못하고, worker처럼 agent가 다르면 초안 기준으로는 같지 않을 수 있다(meta simplifications 3, content.mdx 심벌 절).</details>
4. 부모 콜백 안의 `new Error`는 iframe의 map을 거쳐 나오는데도 왜 부모의 Error인가? 이것으로 배제되는 모델과 배제되지 않는 모델은 무엇인가?
   <details><summary>답</summary>콜백 안의 식별자 Error가 콜백 코드의 스코프 체인 끝인 부모 전역에서 찾아지기 때문이다. 배제되는 모델은 "iframe의 내장 메서드를 실행하다가 나온 오류는 늘 iframe의 것"이다. 오류를 만든 쪽 realm이라는 모델은 배제되지 않는다(High 리뷰 지적, 계획 문서 구현 진행).</details>
