# form 컨트롤의 이름 접근(form-named-access) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-03
- 기준: `main` @ `8d5295c`

## 0. 요약
- 목적: "form 컨트롤의 이름 접근: form.action은 왜 input 요소일까" 페이지 `form-named-access`를 추가한다(order 372, 학습 순서 73번째/97, browser 예제 6개(.html), category browser). form의 named getter와 Web IDL `[LegacyOverrideBuiltIns]`가 IDL 속성·메서드·`Object.prototype` 메서드까지 가리는 것, 이름 있는 프로퍼티가 form 자신의 프로퍼티인 것(window와 대비), RadioNodeList·past names map, 대입이 프로토타입 접근자에 닿는 경우와 막히는 경우, 피하는 방법을 Chromium 실행 결과로 설명한다.
- 범위: 새 개념 폴더(예제 6개, 퀴즈 6개, 결과 표 6행, 흔한 오해 3개, 시뮬레이터 없음), 연결(html-attribute-dom-property simplifications, event-handler-scope 본문 30행 링크, live-html-collection related), 73번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드는 바꾸지 않는다.
- 위험: Web IDL·ECMAScript 단계를 넓게 일반화하는 것(대입은 접근자일 때만 어트리뷰트에 닿음), 표준과 Chromium이 다른 동작(delete, expando, ownKeys, RadioNodeList 동일성)을 표준처럼 쓰는 것, 예제 6의 연결되지 않은 form이라는 숨은 조건, 줄별 증거 범위 과장.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE MEDIUM 2·LOW 3, Critic REVISE HIGH 2·MEDIUM 6·LOW 4 → 대입 범위 한정과 예제 5에 접근자 아닌 이름 줄 추가, 예제 3의 RadioNodeList 동일성 줄 교체, 예제 2의 Object.keys 줄 삭제, configurable 서술 삭제, 예제 3·4·5 모델 보완, 같은 출력 줄은 행렬로 전부 밝힘, form.elements 우회 조건화, 인용 위치·STOP 줄 규칙 보완. 수정은 메인이 모두 Chromium 재실행으로 확인했고 2차 검토는 생략)
- 미확정: 없음(2026-12-03 사용자 결정: RadioNodeList·past names map 포함, 읽기/쓰기 차이 포함, name="submit" 예제 포함)

## 1. 요구사항
- 로드맵 8 4번(`.claude/plans/concept-roadmap-extras-8.md:23`, `:41`)과 '계획 때 확인할 것' 4번의 주장을 실행 결과로 보인다.
  - `<form action="/go">` 안에 `<input name="action">`, `<input name="id">`가 있으면 `form.action`·`form.id`가 input 요소이고 `getAttribute`는 그대로다. `'action' in HTMLFormElement.prototype`이 true인데도 가려진다(상속한 `Element.prototype.id`도).
  - window의 이름 접근(live-html-collection)과 달리 form은 프로토타입의 내장 프로퍼티(IDL 속성, `Object.prototype.toString`)를 가린다: Web IDL `[LegacyOverrideBuiltIns]`. 이름 있는 프로퍼티는 form 자신의 프로퍼티(own, writable false, enumerable false)다.
  - 같은 이름 컨트롤이 여럿이면 RadioNodeList, 한 번 form의 이름으로 읽은 컨트롤은 이름을 바꿔도 옛 이름으로 닿고(past names map) form owner가 바뀌면 지워진다. `form.elements`는 past names를 쓰지 않는다(사용자 결정).
  - 대입(사용자 결정, 범위 한정): `form.action = '/x'`는 action 어트리뷰트를 바꾸고 strict mode에서도 오류가 없다. Web IDL [[Set]]이 `LegacyPlatformObjectGetOwnProperty(O, P, true)`로 이름 있는 프로퍼티를 무시해 프로토타입의 접근자(반영 setter)에 닿기 때문이다. 프로토타입 체인에 접근자가 없는 이름(`name="q"`)은 OrdinarySetWithOwnDescriptor가 receiver의 [[GetOwnProperty]](이름 있는 프로퍼티, writable false)를 보고 false를 돌려줘 대입이 반영되지 않는다(sloppy 예제로 보임).
  - `name="submit"`이면 `form.submit`이 input이라 부를 수 없고(typeof 'object'), `HTMLFormElement.prototype.submit.call(form)`은 오류 없이 부를 수 있다. `name="elements"`면 `form.elements`도 가려지고, 프로토타입의 `elements` getter를 call해 피할 수 있다(사용자 결정).
  - 피하는 방법: `getAttribute`, `form.elements.이름`(HTMLFormControlsCollection에는 `[LegacyOverrideBuiltIns]`가 없어 `form.elements.length`는 가려지지 않음. 단 `form.elements` 자체가 가려지지 않았을 때), 프로토타입의 getter·메서드를 call로 빌리기, 내장 속성과 겹치는 name·id를 쓰지 않기.
- 유지해야 하는 기존 동작: 다른 페이지 예제·expectedOutput·reviewedAt 불변. 연결은 simplifications 문장 하나, event-handler-scope 본문 한 곳의 링크, related만.
- 제외 범위: img 요소와 image button의 이름 접근 세부, supported property names의 순서와 past names map의 나이(age), form 어트리뷰트로 정한 form owner, expando와 같은 이름 컨트롤의 경쟁·delete·ownKeys(표준과 Chromium이 다름), RadioNodeList 동일성, 접근자가 없는 이름에 strict mode로 대입하는 경우(예제 없음), DOM clobbering 보안 주제, `document`의 이름 접근, `requestSubmit`.

## 2. 사실과 추정
### 사실
- 실행(Playwright Chromium 156.0.8078.4, `http://example.test/`에서 연 문서. 예제 원문은 이 문서 끝 부록):
  - 1 shadow-attributes `['INPUT /go','INPUT f','true string']`
  - 2 own-property `['true false false','INPUT function false']`
  - 3 elements-radio `['true','[object RadioNodeList] 2 L','true','object number']`
  - 4 past-names `['true true true','true true','true true']`
  - 5 read-write `['INPUT /next','INPUT /strict','object']`
  - 6 method-shadow `['object undefined','function undefined','function','false']` — 연결되지 않은 form에 `submit.call`하면 Chromium이 콘솔에 "Form submission canceled because the form is not connected" 경고를 내지만, 실행기는 페이지의 console 함수만 래핑하고(`tests/helpers/run-browser-example.ts:38-64` installConsoleCollector) `page.on('console')`을 구독하지 않으므로 출력에 들어가지 않는다.
- 탐침(본문 근거로 쓰지 않는 것 포함): descriptor configurable true(본문에 쓰지 않음), 프로토타입 action getter를 call하면 `http://example.test/go`, 컨트롤을 form에서 지우면 `form.id`가 다시 `f`, strict에서 `form.q = 1`·`form.submit = …`·`form.toString = 1`은 TypeError(Critic 탐침).
- 표준과 Chromium이 다른 것(본문에 쓰지 않고 simplifications에 한 문장): `delete form.action`이 Chromium에서 true(표준 [[Delete]]는 false), expando 뒤 같은 이름 컨트롤을 넣으면 Chromium은 컨트롤(표준 visibility의 own property 단계대로면 expando), `Reflect.ownKeys(form)`·`Object.getOwnPropertyNames(form)`에 이름이 빠짐(표준 [[OwnPropertyKeys]]는 visible 이름을 넣음), `form.elements.size === form.elements.size`가 true(표준 namedItem은 "create a new RadioNodeList").
- 오답 모델 실행(같은 Chromium, scratchpad `run-models2.mjs`. 치환은 원문 스크립트 줄에만, 도우미는 `<script>` 줄에 붙여 줄 번호 유지):
  - 1 A "window처럼 내장 IDL 속성이 이긴다"(form.action·form.id를 각 프로토타입 getter의 call로 치환) `['undefined /go','undefined f','true string']` / B "HTMLFormElement 자기 속성만 가려지고 상속한 Element.id는 안 가려진다"(form.id만) `['INPUT /go','undefined f','true string']` / C "컨트롤이 프로토타입의 IDL 속성을 지운다"(도우미 `delete HTMLFormElement.prototype.action; delete Element.prototype.id;`) `['INPUT /go','INPUT f','false undefined']`
  - 2 A "form도 Object.prototype 메서드는 못 가린다"(`form.toString.tagName`→`Object.prototype.toString.tagName`) 둘째 줄 `'undefined function false'` / B "window도 id로 toString을 가린다"(`typeof toString`→`typeof document.getElementById('toString')`) `'INPUT object false'`. 첫 줄은 두 모델 모두 답과 같다. (초안의 C `'box' in window` 치환은 다른 이유로 같은 값을 만들어 뺐다)
  - 3 A "같은 이름이 여럿이면 첫 컨트롤"(`form.size`→`form.querySelector('[name=size]')` 4회) `['true','[object HTMLInputElement] undefined M','false','object number']` / B "NodeList를 돌려준다"(`form.size`→`document.getElementsByName('size')` 4회) `['true','[object NodeList] 2 undefined','true','object number']` / C "form.elements도 내장 속성을 가린다"(`typeof form.elements.length`→`typeof form.elements.namedItem('length')`) `['true','[object RadioNodeList] 2 L','true','object object']`
  - 4 A "form.이름도 지금 이름만 본다"(`form.a|b|c|d`→`form.elements.…` 7회) `['false true true','true true','true true']` / B "form.elements로 읽어도 옛 이름이 남는다"(`var b = form.elements.b;`→`var b = form.b;`) `['true true true','false true','true true']` / C "트리에 남아 있는 한 옛 이름이 남는다"(form을 Proxy로 감싸 이름으로 읽은 요소를 기록하고, 실제가 undefined이면 기록한 요소가 연결돼 있을 때 그것을 돌려줌 — HTML 독자용 설명의 "for as long as the element remains in the tree"를 옮긴 것) `['true true true','true true','false false']`
  - 5 A "가려진 프로퍼티라 대입도 막힌다"(대입을 named 서술자 기준으로: writable false면 sloppy 무시·strict TypeError) `['INPUT /go','(14번 줄에서 TypeError로 멈춤)']` / B "대입이 form 자신의 문자열 프로퍼티를 만든다"(form을 Proxy로 감싸 대입 값을 자기 값으로 기록하고 읽을 때 우선) `['undefined /go','undefined /go','string']` / C "대입 뒤에는 IDL 속성이 이긴다"(`form.action.tagName`→프로토타입 getter call 2회) `['undefined /next','undefined /strict','object']`
  - 6 A "메서드는 가려지지 않는다"(`typeof form.submit,`→`typeof HTMLFormElement.prototype.submit,`) 첫 줄 `'function undefined'` / B "form.elements는 가려지지 않는다"(10번 줄의 `form.elements`를 프로토타입 getter call로) `'object function'` / C 두 치환 모두 `'function function'`. 둘째~넷째 줄은 세 모델 모두 답과 같다.
  - 인라인 스크립트 오류의 `e.stack`은 `at … (http://example.test/:줄:열)` 형식이고 줄은 html 파일 줄이다(메인 탐침). 도우미 안에서 던지면 첫 프레임이 `<script>` 줄이므로 STOP 줄은 "`<script>` 줄이 아닌 첫 프레임의 줄"로 정한다(예제 5 A는 14).
- WHATWG HTML(forms.html "The form element"):
  - IDL `[Exposed=Window, LegacyOverrideBuiltIns, LegacyUnenumerableNamedProperties] interface HTMLFormElement : HTMLElement`, `getter Element (unsigned long index); getter (RadioNodeList or Element) (DOMString name);`, `[CEReactions, ReflectSetter] attribute USVString action`.
  - supported property names: form owner가 이 form인 listed 요소(image button 제외)의 id·name, img 요소의 id·name, past names map 항목.
  - named property 값: listed 후보의 live RadioNodeList → 비었으면 img 후보 → 비었으면 past names map → 여럿이면 RadioNodeList → 하나면 past names map에 기록하고 그 노드. 규범 문장 "If an element listed in a form element's past names map changes form owner, then its entries must be removed from that map." 독자용 설명(form[name])의 "for as long as the element remains in the tree"는 비규범이고 예제 4의 셋째 줄이 규범 쪽(모델 C 배제).
  - form submission algorithm("To submit a form element …")의 첫 단계 "If form cannot navigate, then return."이고 submit() 메서드는 "submit this from this"다. links.html "An element element cannot navigate if … element is not an a element and is not connected."
- Web IDL:
  - named property visibility: supported property name이 아니면 false → O가 own property P를 가지면 false → `[LegacyOverrideBuiltIns]`면 true → 체인에 named properties object가 아닌 객체가 own P를 가지면 false → true. 순서 문장 "Indexed properties. Own properties… Then, if [LegacyOverrideBuiltIns]: Named properties. Properties from the prototype chain."
  - LegacyPlatformObjectGetOwnProperty(O, P, ignoreNamedProps): ignoreNamedProps false이고 visibility true면 desc {Value, Writable: named property setter 유무, Enumerable: `[LegacyUnenumerableNamedProperties]`면 false, Configurable: true}.
  - [[GetOwnProperty]] = …(O, P, false). [[Set]]: named property setter가 없으면 `ownDesc = …(O, P, true)` → `OrdinarySetWithOwnDescriptor`.
- ECMAScript OrdinarySetWithOwnDescriptor: ownDesc가 undefined면 부모의 [[Set]]으로 올라가고, 끝에서 기본 데이터 서술자가 된다. 데이터 서술자면 "Let existingDescriptor be ? Receiver.[[GetOwnProperty]](P)"를 보고 writable false면 false. 접근자면 setter를 부른다(Critic 확인). → action(접근자)은 setter, q·submit·toString(접근자 아님)은 false.
- window(Window는 `[Global]`)는 named properties object가 프로토타입 체인에 있고 `[LegacyOverrideBuiltIns]`와 함께 쓸 수 없다(live-html-collection content.mdx:98-118).
- 기존 페이지:
  - html-attribute-dom-property(370) meta.ts:149 "form 요소에서 컨트롤의 name으로 그 컨트롤에 닿는 form.이름, 문서의 id로 요소에 닿는 window의 이름 프로퍼티처럼 named getter로 요소에 닿는 경로는 다루지 않습니다(window의 경우는 HTMLCollection은 살아 있다 페이지에서 다룹니다)." related :31-39.
  - event-handler-scope(385) content.mdx:30 "`q`는 `form`이 이름으로 노출하는 컨트롤(HTML 표준의 `form` 요소 절)이고…". q·URL은 내장 속성과 겹치지 않아 링크가 틀린 원인을 보증하지 않는다(Critic 확인). 이 페이지가 뒤 순서라 링크는 뒤→앞.
  - 링크 대상(order < 372): live-html-collection, html-attribute-dom-property, property-attributes, prototype-chain, strict-mode, type-checking, typeof-operator. event-handler-scope·error-handling은 링크하지 않는다. 예제에 try·catch·addEventListener를 쓰지 않는다(장 순서).
- 순위: order 371~374 비어 있음. 372 → 73번째/97(html-attribute-dom-property 72 다음, classlist-style 73→74). 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(96→97), `app/components/concept/ConceptPager.test.tsx:18,28`(1/97, 97/97), `tests/e2e/navigation.spec.ts`(:108·:179 96→97, :116 '97번째', `학습 순서 N / 96`은 N≥73이면 N+1 — grep으로 안 잡히므로 블록 목록을 직접 검토, '객체' 배열(:129-154)의 81,82,90,93 → 82,83,91,94, html-attribute-dom-property 블록(:783-795)의 다음 개념 href를 새 경로로, classlist-style 블록의 이전 개념 href를 새 경로로, 그 사이 새 블록), `tests/e2e/responsive.spec.ts:2142`(96→97, 새 가로 스크롤 케이스), `tests/e2e/helpers.ts`(FORM_NAMED_ACCESS_PATH), `tests/e2e/a11y.spec.ts`(새 케이스), `tests/build/build-output.test.ts`(document-all 선례대로 프리렌더 describe: 결과 표 6행·퀴즈 6개), `docs/content-guide.md:225` 목록.
- concept.test 선례: document-all/concept.test.ts:134-175(PREFIX·SUFFIX, applySubs 횟수 단언, STOP 변환, MODEL_OUTPUT·SAME_AS_ANSWER, beforeAll 30초, Promise.all, settleMs 0). kind 'html'은 source를 `/`로 그대로 서빙하고 감싼 try·catch 안의 예외는 pageerror가 아니다(run-browser-example.ts).

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈. 동작 원리 h3:
  1. form은 컨트롤의 name·id로 그 컨트롤에 닿는다(named getter, supported property names, 하나면 그 요소)
  2. 이름이 내장 속성보다 먼저다: `[LegacyOverrideBuiltIns]`(visibility 단계 순서, IDL 속성·상속한 `Element.id`·`Object.prototype.toString`. window는 `[Global]`이라 체인의 named properties object이고 가리지 못함 → live-html-collection 링크)
  3. 이름 있는 프로퍼티는 form 자신의 프로퍼티다(Object.hasOwn true, 서술자 writable false·enumerable false → property-attributes 링크. configurable과 Object.keys는 쓰지 않음)
  4. 같은 이름이 여럿이면 RadioNodeList, 바꾼 이름은 past names map(form.elements와의 차이, form owner가 바뀌면 지워짐 — 규범 문장 근거)
  5. 대입은 프로토타입의 접근자에 닿을 때만 반영된다([[Set]]의 ignoreNamedProps → OrdinarySetWithOwnDescriptor. action은 반영 setter → html-attribute-dom-property 링크, strict에서도 오류 없음 → strict-mode 링크. 접근자가 없는 q는 반영되지 않음)
  6. 메서드와 elements도 가려진다, 피하는 방법(getAttribute, form.elements.이름과 그 조건, 프로토타입 getter·메서드 call, 겹치는 이름 피하기). 예제 6의 form은 연결되지 않아 submit 호출이 이동 없이 돌아온다는 조건을 밝히고, 둘째 줄은 "오류 없이 부를 수 있다"까지만 주장한다.
  7. 이 페이지가 다루지 않는 것
- 오답 모델은 concept.test에서 Chromium으로 실행한다(document-all 패턴의 html판). 인라인 스크립트 본문을 감싸는 `try {`는 `<script>` 줄 끝에, `} catch (e) { … }`는 `</script>` 앞 줄 끝에 붙여 줄 번호를 유지하고, 모델 도우미(`__set`·Proxy 감싸기)도 `<script>` 줄에 붙인다. STOP 줄은 `/example\.test\/:(\d+):\d+/g`의 프레임 중 `<script>` 줄이 아닌 첫 줄. 치환은 `<script>`~`</script>` 사이 줄에만 적용하고 횟수를 단언한다. 감싼 원문(치환 없음)의 출력 = expectedOutput을 단언한다.
- 퀴즈 선택지 = 정답 + 2절 모델 출력(예제 1·3·4·5·6은 4개, 예제 2는 3개). 줄마다 모델과 같은지는 concept.test의 SAME_AS_ANSWER 행렬로 전부 단언하고, 결과와 이유는 그 행렬대로 "이 줄은 X 모델과 같다"를 모두 밝힌다.
- 버린 대안: 시뮬레이터(로드맵 결정), 손 계산 모델, 연결된 form으로 submit 호출(페이지 이동 → 실패), requestSubmit+이벤트 취소(40장 전제), expando·delete·ownKeys·RadioNodeList 동일성 예제(표준과 Chromium이 달라 원인을 표준으로 설명할 수 없음), 정리표(결과 표로 충분), 예제 2의 `Object.keys` 줄(Chromium에선 enumerable 때문이 아니라 ownKeys에서 빠져 결과만 같음), strict mode 접근자 없는 이름 대입 예제(try·catch가 뒷장이고 잡히지 않은 예외는 테스트 실패).

## 4. 변경 파일
- 추가: `app/concepts/form-named-access/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.html 6개)
- 수정(연결): html-attribute-dom-property meta.ts:149 문장 + related, event-handler-scope content.mdx:30 링크 + related, live-html-collection related
- 수정(순위·등록): 2절 순위 목록
- 변경하지 않음: 공통 코드(tests/helpers 포함), 연결 페이지 예제·reviewedAt, event-handler-scope 30행 외 본문

## 5. 위험 요소
- 대입 범위 일반화 → h3 5 제목·본문·퀴즈 해설·흔한 오해 ②를 "프로토타입의 접근자(IDL 속성)에 닿을 때"로 한정하고 q 줄로 반대 경우를 보인다 — 작업 1·2·3
- Web IDL 단계 요약 오류 → 2절 원문 문장을 짧게 인용, own property 단계를 빼지 않되 expando 결과는 예로 들지 않는다 — 작업 2
- 표준과 Chromium 차이 → simplifications 한 문장(delete·expando·ownKeys·RadioNodeList 동일성은 다루지 않고, 확인용 실행에서 Chromium이 표준 단계와 달랐다) — 작업 1
- 예제 6 숨은 조건 → 본문 h3 6·결과와 이유·simplifications에 "연결되지 않은 form은 cannot navigate라 제출 알고리즘이 첫 단계에서 돌아온다" — 작업 1·2·3
- 비규범 문장 → 근거는 규범 문장만, "remains in the tree"는 모델 C의 출처로만 언급 — 작업 2·3
- 줄별 증거 범위 → SAME_AS_ANSWER 행렬 단언 + 결과와 이유에 같은 줄 전부 — 작업 3·4
- 모델 실행 실패 → 치환 횟수, 감싼 원문 = expectedOutput, 모델 출력 = 선택지 단언 — 작업 4
- 장 순서 → 예제 파일에 `try`·`catch`·`addEventListener` 없음 단언(화살표 함수는 26장이라 허용하지만 예제에는 쓰지 않음) — 작업 4
- '객체' 검색 → title·summary·tags에 '객체' 없음 단언 — 작업 1·4
- 순위 누락 → grep 완료 조건 + `학습 순서 N` 블록 직접 검토 + 이웃 href 2곳 — 작업 5
- 연결 문장 왜곡 → html-attribute-dom-property는 form 부분만 개념 이름으로, window 부분 유지. event-handler-scope는 괄호만 링크로 — 작업 6
- MDX: 퀴즈 explanation의 큰따옴표, 태그 표기는 인라인 코드로만 — 작업 3

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "form-named-access|form 컨트롤의 이름 접근|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/form-named-access`): (1) '학습 순서 73 / 97', 이전 html-attribute-dom-property·다음 classlist-style (2) 결과 표 6행 region (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) 홈 검색 'form'에 새 페이지, html-attribute-dom-property의 '다음 개념'이 새 페이지, event-handler-scope 본문 링크가 새 페이지로 이동.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 6개와 meta
- 대상: `examples/*.html`(부록 원문 그대로), `meta.ts`
- 변경: slug form-named-access, title "form 컨트롤의 이름 접근: form.action은 왜 input 요소일까", category browser, order 372, reviewedAt null, summary 160자 이내('객체' 없음), goals·tags, examples 6개(runtime browser, expectedOutput 2절), simplifications(책 범위 밖·39장 전제와 Web IDL, Chromium 156 결과, img·image button·순서·age·form 어트리뷰트 제외, 표준과 Chromium 차이 4가지는 다루지 않음, 접근자 없는 이름의 strict 대입은 예제 없음(확인용 실행에서 TypeError, 명세상 [[Set]]이 false), 예제 6의 연결되지 않은 form, DOM clobbering, console), references(HTML form element·named getter·past names map·form submission·cannot navigate, Web IDL LegacyOverrideBuiltIns·named property visibility·legacy platform object [[GetOwnProperty]]/[[Set]]·LegacyUnenumerableNamedProperties, ECMAScript OrdinarySetWithOwnDescriptor, MDN HTMLFormElement·elements·RadioNodeList — 앵커는 실제로 열어 확인), related(html-attribute-dom-property, live-html-collection, property-attributes, prototype-chain, strict-mode, typeof-operator).
- 완료 조건: `npx vitest run tests/examples.test.ts -t form-named-access` 6개 통과, 예제 6개가 부록과 글자 단위로 같음, content-integrity 통과.

### 2. 본문 content.mdx
- 변경: 3절 h3 1~7, 필수 h2 3개, 인용은 2절 원문 문장(짧게), 링크는 2절 링크 대상만.
- 완료 조건: content-integrity·result-tables 통과, event-handler-scope·error-handling 링크 0건, "remains in the tree"를 근거로 쓴 문장 0건, "configurable"·`Object.keys` 서술 0건(grep).

### 3. 퀴즈·결과 표·결과와 이유·흔한 오해
- 변경: 퀴즈 6개(선택지 = 정답 + 2절 모델 출력, 정답 위치 분산), 결과 표 6행, 결과와 이유 예제별(줄마다 배제 모델과 같은 출력 모델 — SAME_AS_ANSWER와 일치), 흔한 오해 3개(① "window처럼 form도 내장 프로퍼티는 못 가린다" ② "가려졌으니 form.action에 대입해도 소용없다"(접근자인 action은 반영, 접근자 없는 이름은 반영 안 됨) ③ "form.elements로 읽으면 언제나 안전하다"(name="elements"면 form.elements 자체가 가려짐)).
- 완료 조건: result-tables 통과, 퀴즈 answer 인덱스의 선택지 = expectedOutput 연결 문자열.

### 4. concept.test.ts
- 변경: 모델 정의(2절), 감싸기·STOP 규칙·치환 범위와 횟수 단언, Chromium 실행(beforeAll 30초, Promise.all, settleMs 0), 선택지 대조, SAME_AS_ANSWER 행렬, 감싼 원문 = expectedOutput, 예제 파일에 `try`·`catch`·`addEventListener` 없음, title·summary·tags에 '객체' 없음, 연결 3곳 문구·related 검사.
- 완료 조건: `npx vitest run app/concepts/form-named-access` 통과(시간 기록), 모델 출력이 2절과 같음.

### 5. 순위·등록
- 대상: 2절 순위 목록
- 완료 조건: `grep -rn "/ 96\|96번째\|toHaveCount(96)\|toBe(96)" app tests docs` 0건(function-definitions의 `order toBe(95)`는 무관), navigation의 `학습 순서 N` 블록 중 N≥73 전부 +1(직접 검토), ConceptPager `97 / 97`(서브에이전트 실수 이력 — 메인이 직접 확인), 새 블록과 이웃 href 2곳, '객체' 배열 82,83,91,94.

### 6. 연결
- html-attribute-dom-property meta.ts:149 → "form 요소에서 컨트롤의 name으로 그 컨트롤에 닿는 form.이름은 form 컨트롤의 이름 접근 개념에서, 문서의 id로 요소에 닿는 window의 이름 프로퍼티는 HTMLCollection은 살아 있다 페이지에서 다룹니다." + related 'form-named-access'
- event-handler-scope content.mdx:30 "(HTML 표준의 `form` 요소 절)" → "([form 컨트롤의 이름 접근](/concepts/form-named-access))" + related
- live-html-collection related 'form-named-access'
- 완료 조건: 세 페이지 테스트·content-integrity 통과, diff가 위 문장·related뿐.

### 7. 전체 검증과 브라우저 확인
- 6절 명령 전부 통과, 6절 브라우저 시나리오 6개.

## 부록: 예제 원문(Chromium 156에서 실행 확인)

#### shadow-attributes.html
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<form id="f" action="/go"><input name="action"><input name="id"></form>
<form id="g" action="/go"></form>
<script>
var form = document.getElementById('f');
console.log(form.action.tagName, form.getAttribute('action'));
console.log(form.id.tagName, form.getAttribute('id'));
console.log('action' in HTMLFormElement.prototype, typeof document.getElementById('g').action);
</script>
</body>
</html>
```

#### own-property.html
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<form id="f"><input name="action"><input name="toString"></form>
<p id="box"></p>
<p id="toString"></p>
<script>
var form = document.getElementById('f');
var desc = Object.getOwnPropertyDescriptor(form, 'action');
console.log(Object.hasOwn(form, 'action'), desc.writable, desc.enumerable);
console.log(form.toString.tagName, typeof toString, Object.hasOwn(window, 'box'));
</script>
</body>
</html>
```

#### elements-radio.html
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<form id="f"><input name="action"><input name="length"><input type="radio" name="size" value="M"><input type="radio" name="size" value="L" checked></form>
<script>
var form = document.getElementById('f');
console.log(form.elements.action === form.action);
console.log(Object.prototype.toString.call(form.size), form.size.length, form.size.value);
console.log(form.size[1] === form.elements.size[1]);
console.log(typeof form.length, typeof form.elements.length, form.elements.namedItem('length').tagName);
</script>
</body>
</html>
```

#### past-names.html
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<form id="f"><input name="a"><input name="b"></form>
<script>
var form = document.getElementById('f');
var a = form.a;
a.name = 'c';
console.log(form.a === a, form.c === a, form.elements.a === undefined);
var b = form.elements.b;
b.name = 'd';
console.log(form.b === undefined, form.d === b);
document.body.append(a);
console.log(form.a === undefined, form.c === undefined);
</script>
</body>
</html>
```

#### read-write.html
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<form id="f" action="/go"><input name="action"><input name="q"></form>
<script>
var form = document.getElementById('f');
form.action = '/next';
console.log(form.action.tagName, form.getAttribute('action'));
(function () {
  'use strict';
  form.action = '/strict';
})();
console.log(form.action.tagName, form.getAttribute('action'));
form.q = 'x';
console.log(typeof form.q);
</script>
</body>
</html>
```

#### method-shadow.html
```html
<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
</head>
<body>
<script>
var form = document.createElement('form');
form.innerHTML = '<input name="submit"><input name="elements">';
console.log(typeof form.submit, typeof form.elements.namedItem);
console.log(typeof HTMLFormElement.prototype.submit, String(HTMLFormElement.prototype.submit.call(form)));
console.log(typeof Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'elements').get.call(form).namedItem);
console.log(form.isConnected);
</script>
</body>
</html>
```


## 변경 이력

- 2026-12-03 (사용자 검토 1차, 8건): 예제 3의 13번 줄에 `form.elements.namedItem('length').tagName`을 더함(expectedOutput 넷째 줄 'object number INPUT', 모델 A·B 'object number INPUT', C 'object object INPUT' — Chromium 재실행 확인). 본문: 가시성 2번 단계를 "실제로 만들어진 own 프로퍼티"로, window의 named properties object 설명과 "점만 다릅니다" 범위 한정, strict mode 결과를 Perform 기준 한 가지 읽기로 통일, 도입부 "'/go'가 아니라" → "어트리뷰트를 반영한 문자열이 아니라", namedItem 우회 추가(피하는 방법·흔한 오해 ③·퀴즈 3 해설), past names map 조건(같은 이름의 다른 컨트롤이 없는 동안·덮어쓰기), "id나 name이 같은 컨트롤", 용어 named property getter. 완료 조건 변경 없음 — 단계 1·2·3·4.

## 구현 진행

- baseline (2026-12-03, `8d5295c`): lint·format:check·typecheck 통과, `npm test` 210파일 8065개 통과
- [x] 1·2·3. 예제 6개·meta·route·본문·퀴즈·결과와 이유 — 예제 6개가 부록과 cmp 일치, examples(form-named-access) 6개·content-integrity·result-tables 통과(메인 재실행). 퀴즈 정답 index 1,2,3,0,2,1. 메인 수정: 11행 "컨트롤이 있는 form에서만"→"그 이름의 컨트롤이 있을 때만", 39행 줄 번호(a.name은 11번 줄), 47행 ignoreNamedProps 범위를 "ownDesc를 구하는 이 단계"로 한정, 71행 "이동하는데"→"이동할 수 있는데", meta simplifications 4번째 문장(configurable·Object.keys는 표준과 Chromium이 같으므로 "Chromium이 다른 동작" 묶음에서 분리). HTMLFormControlsCollection·HTMLCollection IDL에 [LegacyOverrideBuiltIns]가 없음을 원문으로 확인. references 앵커는 서브에이전트가 확인(제출 알고리즘은 form-control-infrastructure.html#form-submission-algorithm).
- [x] 5·6. 순위·등록·연결 — grep 0건, navigation 학습 순서 1~97 연속(메인이 번호 흐름 확인), ConceptPager.test.tsx:28 '학습 순서 97 / 97', 연결 3곳은 계획 문장·related만(메인이 diff 확인). app/lib·app/components·연결 세 페이지 테스트 통과(새 meta 생성 뒤 메인 재실행).
- [x] 4. concept.test — 53개 통과(1.8초, 메인 재실행). 모델 출력이 2절과 같음(예제 5 A STOP 14번 줄), 감싼 원문 = expectedOutput, SAME_AS_ANSWER 행렬, 연결 3곳 검사. 예제 4 A 치환은 문자열 4개(form.a 3·b 1·c 2·d 1)로 쪼갬.
- 전체 검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 211파일 8143개, `npm run test:build` 755개, navigation.spec 16개, 축소 e2e 8개 통과.
- 브라우저 (dev 재시작 후 5173): 학습 순서 73 / 97·이전 html-attribute-dom-property·다음 classlist-style, 결과 표 region 6행, 코드 블록 6개·퀴즈 라디오 23개, 퀴즈 1 오답("오답입니다. 정답은 2번입니다.")·정답("정답입니다.") 피드백, 375px scrollWidth 375, 콘솔 오류 없음, event-handler-scope 본문·related의 새 링크, html-attribute-dom-property 다음 개념 링크, 홈 `?q=form` 결과에 새 페이지 — 모두 통과.
- 리뷰 1차 (critical-code-review, Opus 명세 검토 + 메인 판정): Opus는 High 0·Medium 4·Low 6으로 보고 → 메인이 사실 오류·같은 페이지 모순 6건을 High로 올려 수정 · Low 4 보고 → 수정 범위 재확인 통과
  - High 수정: ① meta simplifications "명세상 [[Set]]이 false를 돌려주고" — Web IDL [[Set]] 마지막 단계는 Perform이라 반환을 적지 않음 → "OrdinarySetWithOwnDescriptor는 false, Web IDL [[Set]]은 그 값을 돌려준다고 적지 않음, Chromium은 TypeError(확인용 실행)"로 ② 대입 반영 조건 "접근자가 있으면" → "setter가 있는 접근자"(elements·length는 setter 없음), q는 "체인에 그 이름의 프로퍼티가 없는 이름"으로 한정, 데이터 프로퍼티(submit·toString)·setter 없는 접근자 경로 한 항목 추가(h3 5 제목·예제 5 제목·흔한 오해 ②·goals 포함) ③ 11행 "그 이름의 컨트롤이 있을 때만"이 예제 4(past names)와 모순 → 예제 g가 보이는 범위로 ④ 우회법 "컨트롤은 form.elements.이름으로"에 같은 페이지 예제 3(length)이 반례 → 컬렉션 내장 이름과 겹치면 컬렉션 속성이 이긴다는 조건, 흔한 오해 ③에도 ⑤ "연결되지 않은 요소는 cannot navigate" → a 요소 예외 반영(본문·meta) ⑥ 47행 ignoreNamedProps "같은 이름의 프로퍼티가 없는 것으로" → "이름 있는 프로퍼티를 없는 것으로 보고 실제 own 프로퍼티만".
  - 재검증: lint·format:check·typecheck, `npm test` 211파일 8143개, `test:build` 755개 통과. e2e는 본문 문구만 바뀌어 다시 돌리지 않음.
  - Low: `content.mdx:25` "3번에서 끝난다는 점만 다릅니다"(own 여부 차이도 있음 — visibility 안의 차이로 한정 가능) / `content.mdx:39` past names는 현재 이름 후보가 없을 때만 보고 같은 이름의 다른 요소를 읽으면 항목이 대체됨(조건 미기재) / `meta.ts` simplifications RadioNodeList 동일성 차이에 form.이름(named getter)도 해당 / `content.mdx:29` "값은 컨트롤"(여럿이면 RadioNodeList) 미기재
- 사용자 검토 1차 (2026-12-03, 8건 반영 — 변경 이력 참고): 리뷰 1차 Low 중 content.mdx:25("점만")·:39(past names 조건)도 이 반영으로 해소. 남은 Low: `content.mdx:29` "값은 컨트롤"(여럿이면 RadioNodeList) 미기재 / `meta.ts` RadioNodeList 동일성 차이에 form.이름 미포함.
  - 재검증: lint·format:check·typecheck, `npm test` 211파일 8143개, `test:build` 755개, navigation.spec 16개, 축소 e2e 8개 통과(예제 3 변경으로 e2e도 다시 실행).

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. 예제 6개(html)·퀴즈 6개·결과 표 6행·흔한 오해 3개, 연결 3곳, 73번째 이후 순위 +1과 등록을 마쳤다.
- 달라진 점: 리뷰 1차에서 본문 6곳을 고쳤다. 사용자 검토 1차(8건)를 반영하면서 예제 3의 13번 줄에 `form.elements.namedItem('length').tagName`을 더했다(변경 이력). reviewedAt '2026-12-03'을 사용자 결정으로 같은 커밋에 기록했다.

### 코드 리뷰
- 리뷰 1차 High 6건(Perform 반환 서술, setter 조건, 예제 4와 모순, form.elements 우회 반례, cannot navigate의 a 예외, ignoreNamedProps 설명)은 메인이 고쳤다. 사용자 검토 8건도 반영했다.
- 사용자가 "승인, 마무리"를 골라 Low 2건(`content.mdx:29` 값이 RadioNodeList일 수 있음 미기재, `meta.ts` RadioNodeList 동일성 차이에 form.이름 미포함)은 남겼다.

### 후속 작업
- [ ] `content.mdx:29` "값은 컨트롤"에 "(여럿이면 RadioNodeList)" 보완 여부
- [ ] `meta.ts` simplifications의 RadioNodeList 동일성 문장을 form.이름까지 넓힐지

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰 1차 지적 6건을 High로 올려 승인 전에 고침 — Opus는 High 0으로 보고했지만, "그 이름의 컨트롤이 있을 때만"(예제 4와 모순)과 "컨트롤은 form.elements.이름으로"(예제 3의 length가 반례)처럼 같은 페이지 예제와 어긋나는 서술은 출력이 맞아도 높게 본다는 기준을 적용했습니다.
- [Claude 판단] 사용자 검토 5번(namedItem 추가)을 문장만이 아니라 예제 3의 줄로 뒷받침함 — 실행 결과를 주장하려면 예제로 검증해야 하므로 13번 줄에 `namedItem('length').tagName`을 더하고 오답 모델 3개를 다시 실행해 퀴즈·결과 표·concept.test를 함께 고쳤습니다.
- [Claude 판단] 사용자 검토 4번의 "'/go'를 푼 URL 문자열"은 쓰지 않음 — 페이지 예제가 URL 값을 출력하지 않아 "action 어트리뷰트를 반영한 문자열이 아니라"로만 고쳤습니다.
- [무검토 승인] 대입 서술을 "setter가 있는 접근자에 닿을 때만 반영"으로 한정하고 예제 5에 `name="q"` 줄을 둠 — Critic이 [[Set]]이 이름 있는 프로퍼티를 무시해도 프로토타입이 데이터 프로퍼티거나 체인에 없으면 OrdinarySetWithOwnDescriptor가 receiver의 named 서술자(writable false)를 보고 false를 돌려준다는 점을 찾았습니다.
- [무검토 승인] Chromium이 표준과 다른 네 가지(Reflect.ownKeys, delete, expando, RadioNodeList 동일성)는 본문에 쓰지 않고 simplifications 한 문장만 둠 — 결과의 원인을 표준으로 설명할 수 없기 때문입니다. 예제 3의 동일성 줄(`form.size === form.elements.size`)도 이 이유로 요소 비교로 바꿨습니다.
- [무검토 승인] 오답 모델을 concept.test에서 Chromium으로 실행(html판) — 인라인 스크립트를 `<script>` 줄과 `</script>` 앞 줄에 붙인 try로 감싸 줄 번호를 지키고, STOP 줄은 `<script>` 줄이 아닌 첫 프레임에서 정합니다. "트리에 남아 있는 한"·"자기 문자열 프로퍼티" 모델은 Proxy로 옮겼습니다.
- RadioNodeList·past names map 포함, 읽기/쓰기 차이 포함, name="submit" 예제 포함, 사용자 검토 8건 — 사용자가 고르거나 요청한 결정입니다.

#### 배경지식
- HTMLFormElement는 `[LegacyOverrideBuiltIns, LegacyUnenumerableNamedProperties]`와 named property getter를 가진 legacy platform object라, 이름 있는 프로퍼티가 form 자신의 own 프로퍼티(writable false, enumerable false)로 보이고 프로토타입의 내장 프로퍼티보다 먼저 보입니다.
- Web IDL named property visibility: 지원 이름이 아니면 false → 실제로 만들어진 own 프로퍼티가 있으면 false → `[LegacyOverrideBuiltIns]`면 true → 체인에 같은 이름이 있으면 false. Window는 `[Global]`이라 이 확장 어트리뷰트를 못 쓰고, 이름은 체인의 named properties object가 내놓습니다.
- named property 값: 현재 이름 후보(여럿이면 RadioNodeList) → 없을 때만 past names map. 하나를 읽으면 그 이름으로 기록하고, form owner가 바뀌면 지웁니다(규범 문장). form.elements는 past names를 쓰지 않습니다.
- Web IDL [[Set]]은 LegacyPlatformObjectGetOwnProperty(O, P, true)로 이름 있는 프로퍼티를 무시하고 OrdinarySetWithOwnDescriptor를 부릅니다(마지막 단계는 Perform). setter가 있는 접근자면 setter가 불리고, 아니면 receiver의 named 서술자 때문에 false입니다.
- 제출 알고리즘의 첫 단계 "If form cannot navigate, then return."이고, a가 아닌 요소는 연결되지 않으면 cannot navigate입니다.

#### 확인 질문
1. `form.action = '/next'`는 어트리뷰트를 바꾸는데 `form.q = 'x'`(name="q" 컨트롤)는 반영되지 않는다. 같은 [[Set]]을 지나는데 왜 결과가 다른가?
   <details><summary>답</summary>둘 다 ignoreNamedProps true로 ownDesc가 없어 프로토타입으로 올라갑니다. action은 HTMLFormElement.prototype에 setter가 있는 접근자가 있어 setter가 불립니다. q는 체인에 없어 기본 데이터 서술자가 되고, OrdinarySetWithOwnDescriptor가 receiver의 [[GetOwnProperty]](이름 있는 프로퍼티, writable false)를 보고 false를 돌려줍니다. 근거: content.mdx 대입 절, 예제 5.</details>
2. window에서 `id="toString"`인 요소가 있어도 `typeof toString`이 function인데, form에서는 `form.toString`이 input이다. 차이를 만드는 단계는?
   <details><summary>답</summary>named property visibility의 3번 단계입니다. form은 `[LegacyOverrideBuiltIns]`라 체인을 보기 전에 보임으로 끝나고, window는 `[Global]`이라 이것을 쓸 수 없어 4번에서 Object.prototype의 toString에 막힙니다. 근거: content.mdx 가시성 절, 예제 2.</details>
3. 예제 4에서 `form.elements.b`로 읽은 b는 이름을 바꾸면 옛 이름으로 닿지 않는다. 왜 form.b로 읽은 a와 다른가?
   <details><summary>답</summary>past names map에 기록하는 것은 form의 named property getter가 요소 하나를 돌려줄 때뿐입니다. HTMLFormControlsCollection의 namedItem은 기록하지 않습니다. 근거: content.mdx past names 절, 예제 4 둘째 줄, 모델 B.</details>
4. 예제 6에서 `HTMLFormElement.prototype.submit.call(form)`이 페이지를 이동시키지 않는 이유는? 연결된 form이면 무엇이 달라지는가?
   <details><summary>답</summary>form이 연결되지 않아 cannot navigate이고, 제출 알고리즘이 첫 단계에서 돌아옵니다. 연결된 form이면 제출이 진행되어 페이지가 이동할 수 있고, 예제 실행기는 페이지 이동을 실패로 칩니다. 근거: content.mdx 피하는 방법 절, meta simplifications.</details>
5. 예제 3의 셋째 줄을 `form.size === form.elements.size`에서 `form.size[1] === form.elements.size[1]`로 바꾼 이유는?
   <details><summary>답</summary>Chromium은 같은 RadioNodeList 객체를 돌려줘 true지만, 표준은 namedItem이 새 RadioNodeList를 만든다고 정해 같은 객체를 보장하지 않습니다. 요소 비교는 표준과 Chromium에서 같습니다. 근거: 계획 2절 Critic HIGH 2, meta simplifications.</details>
