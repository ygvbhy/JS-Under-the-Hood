# DOMException(dom-exception) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-04
- 기준: `main` @ `b5a975f`

## 0. 요약
- 목적: "DOMException: querySelector('<')의 오류는 왜 SyntaxError의 인스턴스가 아닐까" 페이지 `dom-exception`을 추가한다(order 473, 학습 순서 96번째/98, category browser, browser 예제 7개(.js), 사용자 검토 1차로 예제 7 추가). DOMException이 생성자가 아니라 `name`으로 종류를 나타내고 `DOMException.prototype`이 `Error.prototype`을 잇는다는 것, 읽기 전용 `name`, 생성자와 `code`(레거시 숫자), 같은 웹 API가 ECMAScript 오류와 DOMException을 모두 던질 수 있다는 것, Error.isError를 Chromium 실행 결과로 설명한다.
- 범위: 새 개념 폴더(예제 7개, 퀴즈 7개, 결과 표 7행, 흔한 오해 3개, 시뮬레이터 없음), 연결 6곳(error-objects meta+본문, structured-clone, classlist-style meta+본문, dom-manipulation, live-html-collection, type-checking meta+본문), 96번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드는 바꾸지 않는다.
- 위험: Web IDL 예외 분류를 넓게 일반화하는 것(세 종류 중 둘만 다룸, 사용자 코드가 던진 값의 전파), 구현이 정하는 message에 기대는 줄, [[ErrorData]] 근거를 산문에서 가져오는 것, 표준과 Chromium이 다른 동작(태그 삭제)을 표준처럼 쓰는 것, 예제 3의 sloppy mode 전제.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE HIGH 1·MEDIUM 2·LOW 4, Critic REVISE HIGH 1·MEDIUM 5·LOW 6 → 예제 2 넷째 줄을 message와 무관한 줄로 교체, 예제 4에 `String(a)`, 예제 5에 querySelectorAll·matches 줄, 모델 4A를 기본 이름까지 검사하도록 고침(2번 줄에서 멈춤), 예외 분류를 세 종류로 한정, stack을 표준-Chromium 차이에서 뺌, [[ErrorData]]는 알고리즘 단계만 근거, code의 "—" 근거 분리, strict 대조 방식 확정, 연결 6곳·본문 링크 2곳 추가(사용자 결정). 수정은 메인이 모두 Chromium 재실행으로 확인했고 2차 검토는 생략)
- 미확정: 없음(2026-12-04 사용자 결정: Error.isError 예제 포함, 생성자와 code 예제 포함, structuredClone 복제 제외, 연결 5곳(dom-manipulation 수정 포함) + type-checking 연결, classlist-style 본문 링크)

## 1. 요구사항
- 로드맵 8의 5번(`.claude/plans/concept-roadmap-extras-8.md:24`, `:55-59`)의 주장을 실행 결과로 보인다.
  - `document.querySelector('<')`가 던진 `e`는 `e.name`이 `'SyntaxError'`이지만 `e instanceof SyntaxError`는 false, `instanceof DOMException`·`instanceof Error`는 true. `JSON.parse('<')`의 오류는 이름이 같고 `instanceof SyntaxError` true, `instanceof DOMException` false(예제 1).
  - `DOMException.prototype`의 프로토타입은 `Error.prototype`이고, 생성자 `DOMException`의 프로토타입은 `Error`가 아니다(`SyntaxError`는 `Error`). 태그는 `[object DOMException]`(class string), `toString`은 `Error.prototype.toString`을 물려받는다(예제 2).
  - `name`은 `DOMException.prototype`의 getter만 있는 접근자라 sloppy mode에서 대입이 무시되고, strict mode에서는 TypeError다. ECMAScript 오류는 대입하면 자기 프로퍼티가 생긴다(예제 3).
  - 생성자(사용자 결정): `new DOMException(message, name)`의 기본 이름 `'Error'`(이름 표에 없음), 표에 없는 이름도 받음, `code`는 이름에서 정해지고 레거시 코드가 없는 이름(`NotAllowedError`)과 표에 없는 이름은 0, `String(a)`는 `'SyntaxError: m'`(예제 4).
  - 같은 웹 API도 두 종류를 던질 수 있다: 선택자 실패는 DOMException, 필요한 인수가 빠지면 Web IDL 오버로드 판정의 TypeError. `createElement('1a')` InvalidCharacterError(5), 조상을 자식으로 넣기 HierarchyRequestError(3), `querySelectorAll`·`matches`의 선택자 실패도 "SyntaxError" DOMException(예제 5).
  - Error.isError(ES2026판, 사용자 결정)는 [[ErrorData]] 슬롯을 보고, Web IDL은 DOMException 인스턴스를 만들 때 이 슬롯을 붙인다: `Error.isError(e)` true, 체인만 같은 `Object.create(DOMException.prototype)`은 instanceof true인데 false, ECMAScript SyntaxError true, 모양만 같은 일반 객체 false(예제 6).
  - 종류를 가리는 방법: `e instanceof DOMException && e.name === '…'`. code로 가리지 않는다.
- 유지해야 하는 기존 동작: 다른 페이지 예제·expectedOutput·reviewedAt 불변. 연결은 8절 작업 6의 문장과 related만.
- 제외 범위: DOMException 파생 인터페이스(QuotaExceededError 등, Web IDL의 셋째 예외 종류), structuredClone 복제(사용자 결정), `message` 내용(구현이 정함), `stack`, 다른 realm의 DOMException(realm 개념), 프로미스 거부로 받는 DOMException(AbortSignal 등), Error.isError와 Proxy, `Symbol.toStringTag`를 지운 경우의 태그(표준과 Chromium이 다름), 콜백·형 변환에서 사용자 코드가 던진 값의 전파, 각 DOM 알고리즘의 다른 오류 조건.

## 2. 사실과 추정
### 사실
- 실행(Playwright Chromium 156.0.8078.4, 예제 원문은 부록. runtime browser, kind js(`/example.js`)):
  - 1 same-name `['SyntaxError SyntaxError','false true','true false','true true']`
  - 2 prototype-chain `['true','true','false true','[object DOMException] true']`
  - 3 name-getter `['false function undefined','SyntaxError','TypeError true']`
  - 4 constructor-code `['SyntaxError 12 true','Error 0','NotAllowedError 0 NoSuchName 0','false true SyntaxError: m']`
  - 5 api-errors `['SyntaxError 12 true','InvalidCharacterError 5 true','HierarchyRequestError 3 true','TypeError undefined false','SyntaxError 12 true SyntaxError 12 true']`
  - 6 is-error `['true true','false true','true false']`
- strict 대조(메인·Architect 실행): 지시어를 1번 줄 맨 앞(도우미와 `try {`보다 앞)에 둔 `"'use strict'; " + 감싼 원문`은 예제 3만 `['false function undefined','(9번 줄에서 TypeError로 멈춤)']`(= 모델 3C)이고 나머지 5개는 원래 출력과 같다. 감싸지 않고 붙이면 pageerror로 실행기가 실패하고, `try {` 뒤에 두면 지시어가 아니다.
- 탐침(본문 근거로 쓰지 않는 것 포함, 같은 Chromium):
  - `e.message`는 구현이 정한 문장(출력하지 않음). `name`·`message`·`code`는 `DOMException.prototype`의 get만 있는 접근자, 레거시 상수는 생성자와 프로토타입 모두에 있음(`e.SYNTAX_ERR` 12). `DOMException.prototype`에 자기 toString 없음. `fake.name`(체인만 같은 객체)은 TypeError.
  - `new DOMException('', 'SyntaxError')`의 `String(...)`은 `'SyntaxError'`(Error.prototype.toString의 빈 문자열 분기 — 예제 2에서 String 비교 줄을 뺀 이유). `new DOMException('m', 'QuotaExceededError').code` 22(표에 Deprecated로 남음, 본문에 일반화하지 않음).
  - `DOMException('x')`(new 없음) TypeError. `Error.isError(DOMException.prototype)` false. `Error.isError(new QuotaExceededError('m'))` true(파생 인터페이스, 다루지 않음). `document.querySelector({ toString() { throw 42 } })`는 42를 그대로 던짐(Critic, simplifications).
  - 자기 `stack`: API가 던진 DOMException에는 있고 `new DOMException(…)`에는 없음(Critic). ECMAScript는 stack을 정하지 않고 Web IDL은 [[Stack]] 슬롯과 "should also expose" 문장만 둔다 → 표준-Chromium 차이로 분류하지 않고 "다루지 않음"으로만.
  - 표준과 Chromium이 다른 것: `delete DOMException.prototype[Symbol.toStringTag]` 뒤 `Object.prototype.toString.call(e)`가 Chromium에서 `[object Object]`. ECMAScript Object.prototype.toString은 [[ErrorData]]가 있으면 builtinTag `Error`이므로 표준대로면 `[object Error]`. 본문에 쓰지 않고 simplifications 한 문장.
- 오답 모델 실행(같은 Chromium, scratchpad `models.mts`. 원문을 첫 줄 앞 `try {`와 마지막 줄 끝 `} catch`로 감싸 줄 번호 유지, 도우미는 첫 줄 앞에 붙임. STOP 줄은 `example.js:줄:열` 프레임 중 도우미 영역(1번 줄이고 열 ≤ 도우미 길이+7)이 아닌 첫 프레임. 치환은 문자열만 쓰고 전부 바꾸며 횟수를 단언한다 — 모델 1A의 정규식은 문자열 치환 6개(각 1회)로 푼다):
  - 1 A "instanceof는 이름을 본다"(`a|b instanceof SyntaxError|DOMException|Error` → `x.name === C.name`, 6개) `['SyntaxError SyntaxError','true true','false false','false false']` / B "DOMException의 SyntaxError는 SyntaxError의 하위 종류"(`a instanceof SyntaxError` → `(a instanceof SyntaxError || a instanceof DOMException)`) `[…,'true true','true false','true true']` / C "DOMException은 Error 계층 밖"(`a instanceof Error` → `(a instanceof Error && !(a instanceof DOMException))`) `[…,'false true','true false','false true']`
  - 2 A "생성자도 Error를 잇는다"(도우미 `Object.setPrototypeOf(DOMException, Error);`) `['true','true','true true','[object DOMException] true']` / B "Error와 무관"(도우미 `Object.setPrototypeOf(DOMException.prototype, Object.prototype);`) `['true','false','false true','[object DOMException] false']` / C "태그는 name"(`Object.prototype.toString.call(e)` → `'[object ' + e.name + ']'`) `['true','true','false true','[object SyntaxError] true']`
  - 3 A "name은 인스턴스의 쓰기 가능한 자기 데이터 프로퍼티"(도우미: querySelector를 감싸 던진 오류에 writable 자기 name 정의) `['true function undefined','TypeError','TypeError true']` / B "setter도 있는 접근자"(도우미: WeakMap에 저장하는 setter로 재정의) `['false function function','TypeError','TypeError true']` / C "대입이 막히면 언제나 TypeError"(`e.name = 'TypeError';` → `(function () { 'use strict'; e.name = 'TypeError'; })();`) `['false function undefined','(9번 줄에서 TypeError로 멈춤)']`
  - 4 A "생성자는 이름 표에 있는 이름만 받는다"(도우미: 이름(생략하면 기본값 'Error')이 표 33개 밖이면 TypeError를 던지는 생성자로 바꿈, prototype·SYNTAX_ERR 유지) `['(2번 줄에서 TypeError로 멈춤)']` / B "기본 이름은 'DOMException'" `['SyntaxError 12 true','DOMException 0','NotAllowedError 0 NoSuchName 0','false true SyntaxError: m']` / C "이름이 SyntaxError면 SyntaxError의 인스턴스"(`a instanceof SyntaxError` → `(a instanceof SyntaxError || a.name === 'SyntaxError')`) `[…,'true true SyntaxError: m']`
  - 5 A "인수가 빠져도 DOMException(이름 TypeError)"(도우미: 인수 0개면 `new DOMException('', 'TypeError')`를 던지는 querySelector) 넷째 줄 `'TypeError 0 true'` / B "querySelector의 오류는 언제나 SyntaxError DOMException" `'SyntaxError 12 true'` / C "빠진 인수는 문자열 'undefined'로 바뀐다(오류 없음)" `'undefined'`. 1·2·3·5번 출력 줄은 세 모델 모두 답과 같다.
  - 6 A "Error.isError는 instanceof Error와 같다"(`Error.isError(` 4회 치환) `['true true','true true','true false']` / B "name·message가 있으면 true" `['true true','true true','true true']` / C "플랫폼 객체라 false" `['false true','false true','true false']`
  - SAME_AS_ANSWER(출력 줄별, ○ 같음 / × 다름 / – 멈춰서 없음): 1A ○××× · 1B ○×○○ · 1C ○○○× / 2A ○○×○ · 2B ○×○× · 2C ○○○× / 3A ××○ · 3B ××○ · 3C ○–– / 4A –––– · 4B ○×○○ · 4C ○○○× / 5A·5B·5C ○○○×○ / 6A ○×○ · 6B ○×× · 6C ×○○
- Web IDL(webidl.spec.whatwg.org, 2026-12-04 사본):
  - Exceptions: 예외는 simple exception, DOMException, DOMException 파생 인터페이스("The final kind of exception is a derived interface of DOMException") 세 종류. simple exception은 EvalError·RangeError·ReferenceError·TypeError·URIError이고, 빠진 것과 이유는 AggregateError·SuppressedError("designed only to wrap other errors"), SyntaxError("reserved for use by the JavaScript parser"), Error("reserved for use by authors"). 이것은 웹 API 명세가 던질 예외 종류의 규칙이다(ECMAScript 내장 함수 `JSON.parse`는 SyntaxError를 던진다).
  - 이름 표 절의 Note(비규범): "Don't confuse the "SyntaxError" DOMException defined here with JavaScript's SyntaxError." 이름 표(SyntaxError SYNTAX_ERR (12), InvalidCharacterError 5, HierarchyRequestError 3, NotAllowedError 레거시 코드 칸 "—"). 명세 작성자 규칙: create a DOMException은 "Assert: name appears in the DOMException names table."(생성자 단계에는 이 검사가 없다).
  - create an interface prototype object: "Otherwise, if interface is the DOMException interface, then set proto to realm.[[Intrinsics]].[[%Error.prototype%]]." 인터페이스 객체(생성자)의 [[Prototype]]은 상속하는 인터페이스가 없으면 %Function.prototype%.
  - internally create a new object implementing the interface: "If interface is DOMException, append [[ErrorData]] to slots." — 인스턴스의 근거는 이 알고리즘 단계만 쓴다. custom bindings 산문 "It also has [[ErrorData]] and [[Stack]] slots"의 "It"은 문법상 인터페이스 프로토타입 객체라 인스턴스의 근거로 쓰지 않는다(Chromium `Error.isError(DOMException.prototype)` false). 글자 그대로면 파생 인터페이스 인스턴스는 이 단계에 해당하지 않으므로 "DOMException 인스턴스"로만 쓴다.
  - create a DOMException: message는 "implementation-defined message".
  - DOMException IDL: `constructor(optional DOMString message = "", optional DOMString name = "Error")`, `readonly attribute DOMString name/message`, `readonly attribute unsigned short code`, 레거시 상수 25개, `stringifier` 없음. 생성자 단계 "Set this's name to name. Set this's message to message." code getter: "return the legacy code indicated in the DOMException names table for this's name, or 0 if no such entry exists in the table." → 표에 없는 이름의 0은 이 문장이 근거, 레거시 코드 칸이 "—"인 이름의 0은 문장이 직접 정하지 않으므로 Chromium 실행 결과로만 쓴다.
  - class string: "The class string of an interface prototype object is the interface's qualified name." → %Symbol.toStringTag% 프로퍼티.
  - overload resolution: 인수 개수에 맞는 항목이 없으면 "If S is empty, then throw a TypeError."
- DOM(dom.spec.whatwg.org): scope-match a selectors string "If selector is failure, then throw a "SyntaxError" DOMException."(querySelector·querySelectorAll), matches·closest도 같은 문장. createElement "If localName is not a valid element local name, then throw an "InvalidCharacterError" DOMException."(`'1a'`은 첫 코드 포인트가 ASCII alpha도 `:`·`_`·U+0080 이상도 아님). ensure pre-insert validity "If node is a host-including inclusive ancestor of parent, then throw a "HierarchyRequestError" DOMException."(append → pre-insert).
- ECMAScript(ES2026판, 초안 ES2027도 같음): Error.isError "If arg does not have an [[ErrorData]] internal slot, return false." SyntaxError "Indicates that a parsing error has occurred." NativeError 생성자의 [[Prototype]]은 %Error%. Error.prototype.toString은 name·message를 Get으로 읽고, name이 빈 문자열이면 msg, msg가 빈 문자열이면 name, 아니면 `name: msg`. Object.prototype.toString은 [[ErrorData]]면 builtinTag "Error"이고 %Symbol.toStringTag% 값이 문자열이면 그것을 쓴다. ES2025판에 Error.isError가 없다는 것은 사본으로 대조하지 않았다 → 본문은 realm 페이지와 같이 "ES2026판에서 추가된"으로만 쓴다.
- 기존 페이지(연결 대상):
  - error-objects(471) meta.ts:124 "Error.captureStackTrace, Error.isError, AggregateError 생성자와 errors 프로퍼티, SuppressedError, DOMException은 다루지 않습니다. …", content.mdx:61 "… `Error.isError`, … `DOMException`, … 다루지 않습니다."
  - structured-clone(425) meta.ts:126 "DOMException 자체(이름·코드·WebIDL 정의)는 다루지 않습니다. 예제는 …". :127(복제)은 바꾸지 않는다.
  - classlist-style(375) meta.ts:102 "… DOMException 자체는 다루지 않습니다. …", content.mdx:21 "앞의 것도 `DOMException`의 인스턴스라서 `e instanceof SyntaxError`는 `false`이고, `e.name`만 `'SyntaxError'`입니다." — 그 페이지 예제로는 보이지 않는 주장이고 새 페이지 예제 1이 보인다.
  - dom-manipulation(377) meta.ts:113 "… DOMException 자체와 오류 처리는 try/catch/finally 개념에서 다룹니다. …" — error-handling은 DOMException을 다루지 않음(grep 0건).
  - live-html-collection(360) meta.ts:120 "…, 선택자 문법, 잘못된 선택자가 던지는 SyntaxError는 다루지 않습니다."
  - type-checking(302) meta.ts:112 "… Proxy의 getPrototypeOf 트랩이 instanceof에 주는 영향, Error.isError는 다루지 않습니다. …", content.mdx:221 같은 문장. "DOM 객체의 태그도 다루지 않고"는 DOMException 하나만 다루는 새 페이지로 연결하지 않는다.
  - realm(379) content.mdx:31 "ES2026판에서 추가된 `Error.isError`도 인수에 `[[ErrorData]]` 슬롯이 있는지만 보므로 realm과 상관없이 판정합니다(아직 구현하지 않은 환경도 있습니다). … 프록시를 … 다시 판정하지 않…", meta.ts:109. 새 페이지의 Error.isError 서술은 이와 어긋나지 않게 쓰고 realm 무관성·프록시는 realm 링크로만 가리킨다. realm은 이번에 고치지 않는다(9절).
- 링크 대상(order < 473): error-handling, error-objects, type-checking, prototype-chain, strict-mode, property-attributes, realm, structured-clone, classlist-style, dom-manipulation, live-html-collection. 예제에 화살표 함수·클래스는 쓰지 않는다.
- 순위: order 473·474 비어 있음(uncaught-exceptions 472, async-generator 475). 473 → 96번째/98(uncaught-exceptions 95 다음, async-generator 96→97, es-modules 97→98). 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(97→98), `app/components/concept/ConceptPager.test.tsx:18,28`(1/98, 98/98), `tests/e2e/navigation.spec.ts`(:109·:180 97→98, :117 '98번째', 모든 `/ 97` → `/ 98`, async-generator 블록 96→97, es-modules 블록 97→98, uncaught-exceptions 블록의 다음 개념 href(:1111), async-generator 블록의 이전 개념 href(:1121), 그 사이 새 블록(96 / 98, 이전 uncaught-exceptions, 다음 async-generator), '객체' 순위 배열(최대 94)은 불변), `tests/e2e/responsive.spec.ts:2158`(97→98, 새 가로 스크롤 케이스), `tests/e2e/helpers.ts`(DOM_EXCEPTION_PATH), `tests/e2e/a11y.spec.ts`(새 케이스 '개념 페이지: DOMException'), `tests/build/build-output.test.ts`(form-named-access 선례 :2108-2121: 결과 표 region·퀴즈 6개), `docs/content-guide.md:225` 목록. Architect가 grep으로 96/97을 고정한 다른 곳이 없음을 확인했다.
- concept.test 선례: form-named-access/concept.test.ts, document-all/concept.test.ts(Chromium으로 모델 실행, beforeAll 30초, settleMs 0). kind 'js'는 source를 `/example.js`로 classic script로 연다(`tests/helpers/run-browser-example.ts`).
- 제목에 `<`가 들어가는 첫 개념이다. build-output의 escapeHtml과 ld+json은 문제없음(Architect 확인) → `npm run test:build`로 확인. 결과 표 normalizeCell은 `<[^>]*>`를 지우므로 `<`는 결과 칸에 두지 않는다(결과 출력에는 `<`가 없다).

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈. 동작 원리 h3:
  1. Web IDL이 정한 예외는 세 종류다(simple exception, DOMException, DOMException 파생 인터페이스. 이 페이지는 앞의 둘을 다룬다. simple exception에서 빠진 넷과 이유를 함께 쓰고, 이것이 웹 API 명세가 던질 종류의 규칙이며 ECMAScript 내장 함수 `JSON.parse`는 SyntaxError를 던진다는 것을 같은 절에 둔다)
  2. DOMException은 생성자가 아니라 이름으로 종류를 나타낸다(이름 표, querySelector → scope-match → "SyntaxError" DOMException, Note는 비규범이라고 밝히고 짧게 인용)
  3. `DOMException.prototype`은 `Error.prototype`을 잇는다(create an interface prototype object의 분기, 생성자는 %Function.prototype%, stringifier가 없어 `toString`은 `Error.prototype.toString`을 물려받음, 태그는 class string → type-checking·prototype-chain 링크)
  4. `name`과 `message`는 읽기 전용 접근자다(readonly attribute → getter만, sloppy에서 대입 무시·strict mode와 ES 모듈에서 TypeError(모델 3C가 strict 실행 결과) → strict-mode·property-attributes 링크, ECMAScript 오류는 대입하면 자기 프로퍼티 → error-objects 링크)
  5. 생성자와 `code`(기본 이름 'Error'는 이름 표에 없음, 생성자 단계에는 이름 검사가 없고 표 검사는 명세 작성자 쪽 Assert, code는 표에 없는 이름이면 0(명세 문장), 레거시 코드 칸이 "—"인 이름은 Chromium에서 0(실행 결과) → code로 가리지 않는다. `String(a)`는 Error.prototype.toString 형식)
  6. 같은 메서드도 두 종류를 모두 던질 수 있다(인수 누락 TypeError는 Web IDL 오버로드 판정, 선택자 실패는 DOM 알고리즘, querySelectorAll·matches도 같은 "SyntaxError" DOMException)
  7. Error.isError는 체인이 아니라 슬롯을 본다(ES2026판에서 추가된 함수라 구현하지 않은 환경도 있음, Web IDL은 DOMException 인스턴스를 만들 때 [[ErrorData]]를 붙임 — 알고리즘 단계 인용, realm 무관성·프록시는 realm 링크)
  8. 종류를 가리는 방법(`instanceof DOMException`과 `name`, 다른 realm에서는 instanceof가 false일 수 있음 → realm 링크)
  9. 이 페이지가 다루지 않는 것
- 오답 모델은 concept.test에서 Chromium으로 실행한다(form-named-access·document-all 패턴의 js판). 감싸기·STOP·치환 규칙은 2절과 같다. 감싼 원문(치환 없음)의 출력 = expectedOutput을 단언한다.
- strict 대조: `"'use strict'; " + wrap(src)`(지시어가 1번 줄 맨 앞)로 6개 예제를 실행해 예제 3만 `MODEL_OUTPUT[3].C`와 같고 나머지는 expectedOutput과 같음을 단언한다.
- 퀴즈 선택지 = 정답 + 2절 모델 출력(예제 6개 모두 4개). SAME_AS_ANSWER 행렬(2절)을 단언하고, 결과와 이유는 그 행렬대로 "이 줄은 X 모델과 같다"를 모두 밝힌다.
- 버린 대안: 시뮬레이터(로드맵 결정), 정리표(결과 표로 충분), structuredClone 줄(사용자 결정), AbortSignal.abort().reason(새 API 전제), 태그를 지우는 줄(표준과 Chromium이 다름), message 출력과 `String(e) === name + ': ' + message` 줄(구현이 정하는 message에 기대고 빈 문자열 분기에서 틀림), html 예제(마크업이 필요 없음), 정규식 Sub 타입(문자열 치환 6개로 충분).

## 4. 변경 파일
- 추가: `app/concepts/dom-exception/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 6개)
- 수정(연결): error-objects meta.ts:124·content.mdx:61·related, structured-clone meta.ts:126·related, classlist-style meta.ts:102·content.mdx:21·related, dom-manipulation meta.ts:113·related, live-html-collection meta.ts:120·related, type-checking meta.ts:112·content.mdx:221·related
- 수정(순위·등록): 2절 순위 목록
- 변경하지 않음: 공통 코드(tests/helpers 포함), 연결 페이지 예제·reviewedAt, structured-clone meta.ts:127, realm, 연결 문장 외 본문

## 5. 위험 요소
- 예외 분류 일반화 → h3 1을 "Web IDL이 정한 세 종류 중 둘", 빠진 넷과 이유, 웹 API 명세의 규칙으로 한정. 사용자 코드가 던진 값의 전파·파생 인터페이스는 simplifications — 작업 1·2
- message 의존 → 예제에서 `e.message`를 쓰지 않는다(예제 4의 `String(a)`는 message를 정한 생성자 값). 완료 조건 grep — 작업 1
- [[ErrorData]] 근거 → 알고리즘 단계만 인용, "DOMException 인스턴스"로 한정, "DOMException 계열"·"프로토타입에 슬롯" 금지 — 작업 2
- code의 "—" → 근거 종류를 나눠 씀, QuotaExceededError 22 같은 Deprecated 이름으로 일반화 금지 — 작업 2
- 표준과 Chromium 차이(태그 삭제) → simplifications 한 문장. stack은 이 목록에 넣지 않고 "다루지 않음"으로만 — 작업 1
- sloppy 의존 → strict 대조 단언 + 본문·simplifications(strict mode와 ES 모듈에서 TypeError) — 작업 1·2·4
- Error.isError → "ES2026판에서 추가", 구현하지 않은 환경, instanceof와의 차이, 프록시는 다시 판정하지 않는다는 명세 서술 한 줄(realm 교훈) — 작업 1·2
- 줄별 증거 범위 → SAME_AS_ANSWER 행렬 + 결과와 이유 — 작업 3·4
- 모델 실행 실패 → 치환 횟수, 감싼 원문 = expectedOutput, 모델 출력 = 선택지 — 작업 4
- '객체' 검색 → title·summary·tags에 '객체' 없음 단언 — 작업 1·4
- 순위 누락 → grep 완료 조건 + 블록 직접 검토 + 이웃 href 2곳 — 작업 5
- 연결 문장 왜곡 → 각 문장의 다른 내용은 유지, DOMException·Error.isError 부분만 개념 이름(meta)이나 링크(본문)로 — 작업 6
- MDX·제목의 `<` → 퀴즈 explanation 큰따옴표, `<`가 든 표 칸은 `<code>{"…"}</code>`, 제목은 test:build로 확인 — 작업 1·3·7
- 명세 절 번호 → 본문·references 라벨에 쓰지 않음 — 작업 1·2

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "dom-exception|DOMException|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/dom-exception`): (1) '학습 순서 96 / 98', 이전 uncaught-exceptions·다음 async-generator (2) 결과 표 region 6행 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) 제목의 `<`가 그대로 보임 (7) 홈 검색 'DOMException'에 새 페이지, uncaught-exceptions의 '다음 개념'이 새 페이지, error-objects·classlist-style·type-checking 본문 링크가 새 페이지로 이동.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 6개와 meta
- 대상: `examples/*.js`(부록 원문 그대로), `meta.ts`
- 변경: slug dom-exception, title "DOMException: querySelector('<')의 오류는 왜 SyntaxError의 인스턴스가 아닐까", category browser, order 473, reviewedAt null, summary 160자 이내('객체' 없음), goals·tags(DOMException, SyntaxError, instanceof, name, code, Error.isError, Web IDL, querySelector), prerequisites(error-handling, error-objects, type-checking, prototype-chain), examples 6개(runtime browser, expectedOutput 2절), simplifications(책 범위 밖·Web IDL, Chromium 156 결과, message는 구현이 정해 출력하지 않음, 예제 3 sloppy 전제와 strict mode·ES 모듈의 TypeError, 태그 삭제의 표준-Chromium 차이, stack 다루지 않음, 파생 인터페이스·복제·프로미스 거부·사용자 코드가 던진 값의 전파·다른 realm(realm 개념) 제외, Error.isError는 ES2026판에서 추가되어 구현하지 않은 환경이 있고 프록시를 다시 판정하지 않음, try…catch는 try/catch/finally 개념, console), references(Web IDL DOMException·이름 표·custom bindings·creating and throwing·overload resolution, DOM scope-match·createElement·ensure pre-insert validity, ECMAScript Error.isError·NativeError SyntaxError·JSON.parse·Object.prototype.toString·Error.prototype.toString, MDN DOMException·Error.isError — 앵커는 실제로 열어 확인, 라벨에 절 번호 없음), related(error-objects, error-handling, type-checking, prototype-chain, strict-mode, realm, structured-clone, classlist-style, dom-manipulation, live-html-collection).
- 완료 조건: `npx vitest run tests/examples.test.ts -t dom-exception` 6개 통과, 예제 6개가 부록과 글자 단위로 같음(cmp), content-integrity 통과, 예제 파일에 `.message` 0건.

### 2. 본문 content.mdx
- 변경: 3절 h3 1~9, 필수 h2 3개, 인용은 2절 원문 문장(짧게, Note는 비규범이라고 밝힘), 링크는 2절 링크 대상만.
- 완료 조건: content-integrity·result-tables 통과, async-generator·es-modules 링크 0건, "parser" 문장이 웹 API 명세 규칙으로 한정됐는지 직접 확인, `[object Error]`를 Chromium 결과로 쓴 문장 0건, "DOMException 계열" 0건, 본문에 `\d+\.\d+(\.\d+)? ` 꼴 명세 절 번호 0건(grep).

### 3. 퀴즈·결과 표·결과와 이유·흔한 오해
- 변경: 퀴즈 6개(선택지 = 정답 + 2절 모델 출력, 정답 위치 분산), 결과 표 6행, 결과와 이유 예제별(줄마다 배제 모델과 같은 출력 모델 — SAME_AS_ANSWER와 일치, 예제 3은 모델 3C가 strict mode 결과임을 밝힘), 흔한 오해 3개(① "이름이 SyntaxError면 instanceof SyntaxError로 잡힌다" ② "DOMException은 Error가 아니다" ③ "code로 종류를 가린다"(레거시 코드가 없는 이름·표에 없는 이름은 0)).
- 완료 조건: result-tables 통과, 퀴즈 answer 인덱스의 선택지 = expectedOutput 연결 문자열.

### 4. concept.test.ts
- 변경: 모델 정의(2절), 감싸기·STOP·치환 범위와 횟수 단언, Chromium 실행(beforeAll 30초, Promise.all, settleMs 0), 선택지 대조, SAME_AS_ANSWER 행렬, 감싼 원문 = expectedOutput, strict 대조(3절), title·summary·tags에 '객체' 없음, 연결 6곳 문구·related 검사.
- 완료 조건: `npx vitest run app/concepts/dom-exception` 통과(시간 기록), 모델 출력이 2절과 같음.

### 5. 순위·등록
- 대상: 2절 순위 목록
- 완료 조건: `grep -rn "/ 97\|97번째\|toHaveCount(97)\|toBe(97)" app tests docs` 0건, navigation 학습 순서 1~98 연속(블록 직접 검토), ConceptPager `98 / 98`(메인이 직접 확인), 새 블록과 이웃 href 2곳.

### 6. 연결
- error-objects meta.ts:124 → "Error.captureStackTrace, AggregateError 생성자와 errors 프로퍼티, SuppressedError는 다루지 않습니다. DOMException과 Error.isError는 DOMException 개념에서 다룹니다. (뒤 문장 유지)" / content.mdx:61 목록에서 `Error.isError`·`DOMException`을 빼고 "`DOMException`과 `Error.isError`는 [DOMException](/concepts/dom-exception)에서 다룹니다."를 더함 / related
- structured-clone meta.ts:126 → "DOMException 자체(이름·코드·WebIDL 정의)는 DOMException 개념에서 다룹니다. (뒤 문장 유지)" / related
- classlist-style meta.ts:102 → "… 던져지는 것은 DOMException이며 DOMException 자체는 DOMException 개념에서 다룹니다. 오류 처리는 …" / content.mdx:21 "… `e.name`만 `'SyntaxError'`입니다([DOMException](/concepts/dom-exception))." / related
- dom-manipulation meta.ts:113 → "… 던져지는 것은 DOMException이며 DOMException 자체는 DOMException 개념에서, 오류 처리는 try/catch/finally 개념에서 다룹니다. …" / related
- live-html-collection meta.ts:120 → "namedItem, getElementsByName, matches와 closest, 선택자 문법은 다루지 않습니다. 잘못된 선택자가 던지는 SyntaxError DOMException은 DOMException 개념에서 다룹니다." / related
- type-checking meta.ts:112 → "… Proxy의 getPrototypeOf 트랩이 instanceof에 주는 영향은 다루지 않습니다. Error.isError는 DOMException 개념에서 다룹니다. (뒤 문장 유지)" / content.mdx:221 "Proxy의 `getPrototypeOf` 트랩이 `instanceof`에 주는 영향은 다루지 않고, `Error.isError`는 [DOMException](/concepts/dom-exception)에서 다룹니다." / related
- 완료 조건: 여섯 페이지 테스트·content-integrity 통과, diff가 위 문장·related뿐.

### 7. 전체 검증과 브라우저 확인
- 6절 명령 전부 통과, 6절 브라우저 시나리오 7개.

## 9. 추가 개선 후보
- realm content.mdx:31·meta.ts:109의 Error.isError 서술에서 새 페이지로 역방향 링크(새 페이지는 realm과 프록시를 다루지 않으므로 일부만 해당).

## 부록: 예제 원문(Chromium 156에서 실행 확인)

#### same-name.js
```js
var a;
try {
  document.querySelector('<');
} catch (e) {
  a = e;
}
var b;
try {
  JSON.parse('<');
} catch (e) {
  b = e;
}
console.log(a.name, b.name);
console.log(a instanceof SyntaxError, b instanceof SyntaxError);
console.log(a instanceof DOMException, b instanceof DOMException);
console.log(a instanceof Error, b instanceof Error);
```

#### prototype-chain.js
```js
var e;
try {
  document.querySelector('<');
} catch (x) {
  e = x;
}
console.log(Object.getPrototypeOf(e) === DOMException.prototype);
console.log(Object.getPrototypeOf(DOMException.prototype) === Error.prototype);
console.log(Object.getPrototypeOf(DOMException) === Error, Object.getPrototypeOf(SyntaxError) === Error);
console.log(Object.prototype.toString.call(e), DOMException.prototype.toString === Error.prototype.toString);
```

#### name-getter.js
```js
var e;
try {
  document.querySelector('<');
} catch (x) {
  e = x;
}
var desc = Object.getOwnPropertyDescriptor(DOMException.prototype, 'name');
console.log(Object.hasOwn(e, 'name'), typeof desc.get, typeof desc.set);
e.name = 'TypeError';
console.log(e.name);
var s = new SyntaxError('x');
s.name = 'TypeError';
console.log(s.name, Object.hasOwn(s, 'name'));
```

#### constructor-code.js
```js
var a = new DOMException('m', 'SyntaxError');
var b = new DOMException('m');
var c = new DOMException('m', 'NotAllowedError');
var d = new DOMException('m', 'NoSuchName');
console.log(a.name, a.code, a.code === DOMException.SYNTAX_ERR);
console.log(b.name, b.code);
console.log(c.name, c.code, d.name, d.code);
console.log(a instanceof SyntaxError, a instanceof DOMException, String(a));
```

#### api-errors.js
```js
function info(f) {
  try {
    f();
  } catch (e) {
    return e.name + ' ' + e.code + ' ' + (e instanceof DOMException);
  }
}
console.log(info(function () { document.querySelector('<'); }));
console.log(info(function () { document.createElement('1a'); }));
console.log(info(function () { document.body.append(document.documentElement); }));
console.log(info(function () { document.querySelector(); }));
console.log(info(function () { document.querySelectorAll('<'); }), info(function () { document.body.matches('<'); }));
```

#### is-error.js
```js
var e;
try {
  document.querySelector('<');
} catch (x) {
  e = x;
}
var fake = Object.create(DOMException.prototype);
console.log(Error.isError(e), e instanceof DOMException);
console.log(Error.isError(fake), fake instanceof DOMException);
console.log(Error.isError(new SyntaxError('<')), Error.isError({ name: 'SyntaxError', message: '<' }));
```


## 변경 이력

- 2026-12-04 (사용자 검토 1차, 5건): ① 클래스 본문은 항상 strict라 `DOMException`을 상속한 클래스 생성자의 `this.name = …`은 클래식 스크립트에서도 TypeError, 이름은 `super(message, name)`으로 넘김 ② 읽기 전용이 막는 것은 대입뿐이고 `Object.defineProperty`로 자기 프로퍼티를 만들면 `e.name`·`String(e)`가 바뀌지만 `code`는 내부 이름으로 계산 → ①②를 새 예제 7 `subclass-name.js`로 검증(출력 `['X X: m 12','TypeError','OkError 0 true OkError: m']`, 모델 A "클래스 안 대입도 무시"(`this.name = …` → `Reflect.set(…)`) `[…,'no error',…]` / B "defineProperty로도 못 바꿈"(`Reflect.defineProperty(Object.preventExtensions(e), …)`) `['SyntaxError SyntaxError: m 12',…]` / C "code도 바뀐 name을 따름"(`e.code` → `new DOMException('', e.name).code`) `['X X: m 0',…]`, SAME_AS_ANSWER 7A ○×○ · 7B ×○○ · 7C ×○○, strict로 감싸도 같은 출력 — Chromium 156 실행). 예제에 `class`가 들어가므로 concept.test의 "class 0건" 단언은 예제 7만 허용으로 바꾼다(클래스는 25장, order 473보다 앞) ③ 흔한 오해 ③ "이름이 다른 오류가 같은 code"를 "레거시 코드가 없는 이름은 모두 0이라 0으로는 구별할 수 없다"로(0이 아닌 레거시 코드 22개는 이름과 일대일) ④ 용어: "오버로드 판정" → "오버로드 해석 알고리즘(오버로드가 없는 연산에도 적용)", "저자" → "웹 개발자(명세 용어로 author)", "새 값을 안에서 만드는 알고리즘" → "새 객체를 내부적으로 만드는 알고리즘" ⑤ 웹 API가 내부에서 `JSON.parse`를 부르면 ECMAScript SyntaxError가 그대로 전달됨(Infra "parse a JSON string to a JavaScript value: Return ? Call(%JSON.parse%, …)") → 예제 5 끝에 13번 줄 `new Response('<').json().catch(…)` 추가(여섯째 출력 `'SyntaxError true false'`, 세 모델 모두 같음) — 단계 1·2·3·4
- 2026-12-04 (사용자 재검토, 3건): ① 예제 5의 13번 줄은 던지지 않고 거부된 프로미스를 돌려주므로 `.catch`로 받고 출력은 동기 코드 뒤에 나온다는 구절 추가 ② 예제 7 모델 B를 실제 `Object.defineProperty`의 실패 방식(DefinePropertyOrThrow — mode와 상관없이 TypeError)에 맞춰 `Object.defineProperty(Object.preventExtensions(e), …)`로 바꿈 → 출력 `(2번 줄에서 TypeError로 멈춤)`(Chromium 156), SAME_AS_ANSWER 7A ○×○ · 7B ––– · 7C ×○○ ③ references에 Infra parse a JSON string to a JavaScript value(`#parse-a-json-string-to-a-javascript-value`), Fetch Body json()(`#dom-body-json`), ECMAScript Strict Mode Code(`#sec-strict-mode-code`, ES2026 "All parts of a ClassDeclaration or a ClassExpression are strict mode code.") 추가 — 단계 1·3·4

## 구현 진행

- baseline (2026-12-04, `b5a975f`): lint·format:check·typecheck 통과, `npm test` 211파일 8143개 통과
- [x] 1·2·3. 예제 6개·meta·route·본문·퀴즈·결과와 이유 — 예제 6개가 scratchpad 원문과 cmp 일치, examples(dom-exception) 6개·content-integrity·result-tables 통과(메인 재실행). 퀴즈 정답 index 2,0,3,1,2,1. 메인 수정: '다루지 않는 것' 넷째 항목이 이 페이지가 다루는 선택자 오류를 "다루지 않는다"고 쓴 문장을 고침(live-html-collection 언급 삭제, 선택자 문법 자체만 제외), 이름 표 문장을 "웹 API 명세가 던질 때 쓰는 이름"으로 한정, instanceof 설명에 Symbol.hasInstance를 바꾸지 않은 함수라는 조건, 생성자 [[Prototype]] 문장에 DOMException이 다른 인터페이스를 상속하지 않는다는 근거, code 구별 문장의 "—" 근거(Chromium) 분리, 다른 realm 문장을 원리 링크로만 한정(다른 realm의 DOMException은 실행하지 않음), meta simplifications 2곳 문장 정리, related에 property-attributes(본문 링크) 추가.
- [x] 5·6. 순위·등록·연결 — grep 0건, navigation 95 uncaught-exceptions·96 dom-exception·97 async-generator·98 es-modules(메인 확인), 연결 6곳은 계획 문장·related만(메인이 diff 확인). 메인 수정: ConceptPager.test.tsx:28을 서브에이전트가 '97 / 98'로 바꾼 것을 '98 / 98'로(마지막 개념 es-modules), type-checking/concept.test.ts의 related 고정 단언에 'dom-exception' 추가(계획 누락 — 연결 변경의 짝). 관련 테스트 25파일 1894개 통과(메인 재실행).
- [x] 4. concept.test — 64개 통과(1.4초, 메인 재실행). 모델 출력이 2절과 같음, 감싼 원문 = expectedOutput, SAME_AS_ANSWER 행렬, strict 대조(예제 3만 모델 3C), 연결 6곳 문구·related 검사. 메인 수정: meta goals의 백틱 제거(goals 백틱 금지 교훈 — 서브에이전트가 발견)와 그 단언 추가.
- 전체 검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 212파일 8232개, `npm run test:build` 762개, navigation.spec 16개, 축소 e2e 8개 통과.
- 브라우저 (dev 재시작 후 5173): 제목의 `<` 그대로 표시, 학습 순서 96 / 98·이전 uncaught-exceptions·다음 async-generator, 결과 표 region 6행, 코드 블록 6개·퀴즈 라디오 24개, 퀴즈 1 오답("오답입니다. 정답은 3번입니다.")·정답("정답입니다.") 피드백, 375px 다크 모드 scrollWidth 375, 콘솔 오류 없음, error-objects·classlist-style·type-checking 본문 링크와 related, uncaught-exceptions 다음 개념 링크, 홈 `?q=DOMException` 결과에 새 페이지 — 모두 통과.
- 리뷰 1차 (critical-code-review, Opus 명세 검토 + 메인 판정): Opus는 High 1·Medium 2·Low 5로 보고 → 메인이 명세 불일치·같은 페이지 근거 구분 어긋남 5건을 High로 올려 High 6건 수정 · Low 2 보고
  - High 수정: ① meta simplifications "사용자 코드가 던진 값은 DOM 메서드를 거쳐도 그대로 전파" — Web IDL "Unless specified otherwise"와 DOM inner invoke(리스너 예외는 보고)가 반례 → 선택자 toString 사례로 한정하고 표준이 보고하도록 정한 경우를 밝힘 ② content.mdx:11 "ECMAScript의 오류 가운데 빠진 것이 넷" — SuppressedError는 ES2026판에 없음(es2026 0건, 초안 36건) → "Web IDL은 JavaScript의 오류 가운데 빠진 넷", SuppressedError의 판 구절 추가 ③ summary·h3 "DOMException은 생성자가 아니라 name으로" — 파생 인터페이스(QuotaExceededError)는 생성자로 종류를 나타냄 → summary "기본 DOMException은", h3 "DOMException은 인터페이스 하나이고, 종류는 이름으로 나타낸다" ④ content.mdx:49 code의 "—"를 "명세 문장이 직접 정하는 값이 아니라"고 단정 — "such entry"가 두 가지로 읽힘 → "명세 문장이 이 경우를 분명히 가리키지 않아" ⑤ 흔한 오해 ③에 "—"인 이름의 Chromium 한정 추가(본문 근거 구분과 일치) ⑥ 예제 3 퀴즈 해설 "이 줄이 strict mode였다면"(strict mode는 줄 단위가 아님) → "예제가 strict mode였다면 9번 줄에서".
  - Low: `content.mdx` '동작 원리' 절의 줄 참조가 파일 줄("9번 줄")과 출력 줄("첫 줄")을 섞음(참조 값은 모두 맞고, 규칙 문장은 '예제'·'결과와 이유' 절에만 있음) / `content.mdx:57` 예제 5 넷째 줄은 값이 TypeError 인스턴스임을 출력으로 보이지 않음(명세 근거로만 서술, Chromium 탐침은 instanceof TypeError true)
  - 재검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 212파일 8232개, `test:build` 762개 통과. e2e는 본문 문구만 바뀌어 다시 돌리지 않음.
- 사용자 검토 1차 (2026-12-04, 5건 반영 — 변경 이력 참고): 예제 7 `subclass-name.js` 추가(퀴즈·결과 표 행·결과와 이유), 예제 5 끝 13번 줄(`response.json()` 거부 값), 본문 name 절에 defineProperty·클래스 strict 두 문단, 용어 3곳, 흔한 오해 ③ 문장. 메인 판단: 제안 ⑤의 "웹 API가 내부에서 JSON.parse를 부르면 그대로 전달"은 부르는 명세가 예외를 바꿔 던질 수 있어 "예외를 그대로 넘기는 경우"로 한정하고 response.json()을 그 예로 둠(Infra parse JSON은 `? Call(%JSON.parse%)`, Fetch json()은 "can reject with a SyntaxError"와 consume body의 errorSteps — 원문 확인). concept.test는 서브에이전트가 갱신(72개), build-output의 퀴즈 개수 7.
  - 재검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 212파일 8242개, `test:build` 762개, navigation.spec 16개, 축소 e2e 8개 통과.
- 사용자 재검토 (2026-12-04, 3건 반영 — 변경 이력 참고): 예제 5 13번 줄의 거부·`.catch`·출력 시점 구절, 예제 7 모델 B를 `(2번 줄에서 TypeError로 멈춤)`으로(퀴즈 선택지·결과와 이유·concept.test MODELS/MODEL_OUTPUT/SAME_AS_ANSWER), references 3개 추가(앵커는 사본에서 확인).
  - 재검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 212파일 8242개, `test:build` 통과. e2e는 문구·퀴즈 선택지만 바뀌어 다시 돌리지 않음.
- 마무리 (2026-12-04): 사용자 결정으로 reviewedAt '2026-12-04'를 같은 커밋에 기록했다(meta.ts와 concept.test의 단언을 함께 바꿈). concept.test·content-integrity 1350개, typecheck, `test:build` 재실행 통과.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. 연결 6곳·본문 링크 2곳, 96번째 이후 순위 +1과 등록을 마쳤다.
- 달라진 점: 사용자 검토 1차(5건)로 예제 7 `subclass-name.js`(defineProperty·클래스 본문 strict·super의 둘째 인수)를 더하고, 예제 5 끝에 `response.json()` 거부 줄을 더해 예제·퀴즈·결과 표가 7개가 됐다. 재검토(3건)로 예제 7 모델 B를 실제 defineProperty 실패 방식(2번 줄 TypeError)에 맞추고 references 3개를 더했다. 계획에 없던 짝 수정으로 type-checking/concept.test.ts의 related 고정 단언을 고쳤다.

### 코드 리뷰
- 리뷰 1차 High 6건(값 전파 일반화, SuppressedError 판, 파생 인터페이스로의 일반화, code "—" 해석 단정, 흔한 오해의 Chromium 한정, "이 줄이 strict mode")을 고쳤고, 구현 중 메인이 '다루지 않는 것'의 자기모순 문장·ConceptPager '97 / 98'·goals 백틱을 고쳤다.
- 사용자가 "승인, 마무리"를 골라 Low 2건(동작 원리 절의 줄 참조 기준 혼용, 예제 5 넷째 줄이 TypeError 인스턴스임을 출력으로 보이지 않음)은 남겼다.

### 후속 작업
- [ ] `content.mdx` 동작 원리 절의 줄 참조(파일 줄 / 출력 줄) 표기 통일 여부
- [ ] 예제 5 넷째 줄에 `instanceof TypeError`를 더할지
- [ ] realm content.mdx:31·meta.ts:109의 Error.isError 서술에서 새 페이지로 역방향 링크(9절)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰에서 Low로 보고된 5건 중 3건(code "—" 해석 단정, 흔한 오해의 Chromium 한정, "이 줄이 strict mode")을 High로 올려 고침 — 명세 해석을 단정하거나 같은 페이지의 근거 구분과 어긋나는 서술은 출력이 맞아도 높게 본다는 프로젝트 기준을 적용했습니다.
- [Claude 판단] 사용자 검토 ⑤의 "웹 API가 내부에서 JSON.parse를 부르면 SyntaxError가 그대로 전달된다"를 "예외를 그대로 넘기는 경우"로 좁힘 — Infra의 parse JSON은 `? Call(%JSON.parse%)`로 넘기기만 하고, 그것을 부르는 명세는 예외를 바꿔 던질 수 있으므로 response.json()(Fetch "can reject with a SyntaxError")을 그 예로만 두었습니다.
- [Claude 판단] 사용자 검토 ①②의 새 주장을 문장이 아니라 예제 7로 검증함 — 실행 결과 주장은 예제로 검증한다는 규칙에 따라 모델 3개를 Chromium에서 돌려 퀴즈 선택지로 쓰고, 예제에 class가 들어가므로 "class 0건" 단언을 예제 7만 허용으로 바꿨습니다.
- [무검토 승인] 예제 2 넷째 줄을 `String(e) === e.name + ': ' + e.message`에서 `DOMException.prototype.toString === Error.prototype.toString`으로 바꿈 — Architect가 앞의 줄은 구현이 정하는 message가 비어 있지 않을 때만 true(Error.prototype.toString의 빈 문자열 분기)라는 것을 찾았습니다.
- [무검토 승인] [[ErrorData]]의 근거를 Web IDL internally create 알고리즘 단계("If interface is DOMException, append [[ErrorData]] to slots")로만 씀 — custom bindings 산문의 "It"은 문법상 인터페이스 프로토타입 객체라 인스턴스의 근거가 아니고, Chromium에서 Error.isError(DOMException.prototype)는 false입니다.
- [무검토 승인] Symbol.toStringTag를 지운 뒤의 태그를 예제에 쓰지 않음 — 표준대로면 [[ErrorData]] 때문에 `[object Error]`인데 Chromium은 `[object Object]`라 원인을 표준으로 설명할 수 없습니다.
- Error.isError·생성자와 code 예제 포함, structuredClone 복제 제외, 연결 6곳과 classlist-style 본문 링크, 사용자 검토 5건·재검토 3건, reviewedAt 기록 — 사용자가 고르거나 요청한 결정입니다.

#### 배경지식
- Web IDL의 예외는 simple exception(EvalError·RangeError·ReferenceError·TypeError·URIError), DOMException, DOMException 파생 인터페이스 세 종류입니다. SyntaxError는 "reserved for use by the JavaScript parser"라 웹 API 명세가 던지는 simple exception에 없고, 웹 API의 문법 오류는 "SyntaxError" DOMException입니다.
- create an interface prototype object에 DOMException만의 분기가 있어 DOMException.prototype의 [[Prototype]]이 %Error.prototype%입니다. 생성자(interface object)는 상속하는 인터페이스가 없어 %Function.prototype%를 잇습니다.
- name·message·code는 readonly attribute라 DOMException.prototype의 getter만 있는 접근자입니다. 대입은 OrdinarySetWithOwnDescriptor가 false를 돌려 sloppy에서는 무시, strict(클래스 본문·ES 모듈 포함)에서는 TypeError입니다. Object.defineProperty는 막지 않고, code는 내부 이름으로 계산합니다.
- code getter는 이름 표의 레거시 코드를, 표에 항목이 없으면 0을 돌려줍니다. 생성자는 이름을 검사하지 않습니다(표 검사는 명세 작성자 쪽 Assert).
- Error.isError(ES2026)는 [[ErrorData]] 슬롯만 봅니다. Object.create(DOMException.prototype)은 instanceof DOMException이 true여도 false입니다.

#### 확인 질문
1. `querySelector('<')`의 오류는 `instanceof Error`가 true인데 `Object.getPrototypeOf(DOMException) === Error`는 false다. 두 결과가 어떻게 함께 성립하는가?
   <details><summary>답</summary>instanceof는 인스턴스의 프로토타입 체인을 봅니다. Web IDL은 DOMException.prototype의 [[Prototype]]을 %Error.prototype%로 정하므로 체인에 Error.prototype이 있습니다. 반면 생성자 함수(interface object)는 상속하는 인터페이스가 없어 %Function.prototype%를 잇습니다. 근거: content.mdx "DOMException.prototype은 Error.prototype을 잇는다" 절, 예제 2.</details>
2. 예제 3의 `e.name = 'TypeError'`는 아무 일도 하지 않는데, 예제 7의 클래스 생성자 안 `this.name = 'MyError'`는 TypeError다. 둘 다 클래식 스크립트인데 왜 다른가?
   <details><summary>답</summary>둘 다 setter 없는 접근자에 대입해 [[Set]]이 false를 돌려줍니다. 예제 3은 sloppy mode라 false가 무시되지만, 클래스 본문은 ECMAScript가 "All parts of a ClassDeclaration … are strict mode code"로 정해 항상 strict mode라 TypeError가 됩니다. 근거: content.mdx name 절, 예제 3·7, 변경 이력 사용자 검토 1차.</details>
3. 예제 2 넷째 줄을 `String(e) === e.name + ': ' + e.message`로 두면 어떤 조건에서 틀린 근거가 되는가?
   <details><summary>답</summary>Error.prototype.toString은 message가 빈 문자열이면 name만 돌려줍니다. API가 던진 DOMException의 message는 구현이 정하므로, 빈 message를 쓰는 구현에서는 같은 동작인데도 false가 됩니다. 그래서 message와 무관한 `DOMException.prototype.toString === Error.prototype.toString`으로 바꿨습니다. 근거: 계획 2절 탐침, 0절 Consensus.</details>
4. "response.json()이 SyntaxError로 거부된다"를 "웹 API가 JSON.parse를 부르면 언제나 SyntaxError가 전달된다"로 일반화하면 왜 안 되는가?
   <details><summary>답</summary>Infra의 parse a JSON string은 `? Call(%JSON.parse%)`로 예외를 넘기기만 하고, 그 알고리즘을 부르는 명세가 예외를 잡아 다른 것으로 던질 수 있습니다. Fetch의 json()은 consume body의 errorSteps로 그 예외를 그대로 거부 값으로 쓰는 경우입니다. 근거: content.mdx 첫 절, 변경 이력 사용자 검토 1차 ⑤.</details>
5. `code`가 0이면 어떤 오류인지 알 수 없는 이유와, 그 0의 근거가 두 가지로 나뉘는 이유는?
   <details><summary>답</summary>표에 없는 이름(Error, NoSuchName)은 code getter 문장의 "0 if no such entry exists"가 근거이고, 표에 있지만 레거시 코드 칸이 "—"인 이름(NotAllowedError)은 문장이 이 경우를 분명히 가리키지 않아 Chromium 실행 결과로만 보입니다. 둘 다 0이라 code로는 구별할 수 없고 instanceof DOMException과 name으로 가립니다. 근거: content.mdx 생성자와 code 절, 예제 4.</details>
