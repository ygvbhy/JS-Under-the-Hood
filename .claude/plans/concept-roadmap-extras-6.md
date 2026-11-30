# 추가 게시글 로드맵 6 (미뤄 둔 주제 5개)

- 상태: 승인
- 작성일: 2026-11-27
- 기준: `main` @ `1f9a599`

## 배경

- 추가 게시글 로드맵 5는 2026-11-27 완료했습니다. 완료한 개념은 관계 비교 `b1a365b`, switch와 let `8affe20`, 내장 생성자 상속 `c22d9fb`, 에러 객체 `3c056fe`, Proxy와 Reflect `5d12ca4`입니다.
- 사용자 요청으로 다음 후보를 추천했습니다(2026-11-27). 추천 방법은 다음과 같습니다.
  - 기존 84개 페이지의 `meta.simplifications`에서 "다루지 않는다", "별도 개념", "범위 밖"이라고 밝힌 문장 309개를 모아 주제별로 묶었습니다.
  - 후보마다 `app/concepts`의 본문(`content.mdx`)과 예제를 grep했고, 걸린 페이지의 해당 절을 직접 읽어 남은 범위를 판정했습니다(후보 겹침 확인 교훈).
  - 핵심 동작은 Node(ECMAScript)와 Playwright Chromium(브라우저)으로 실행해 확인했습니다.
- 사용자가 추천 5개로 초안을 요청했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 개념마다 계획 문서를 씁니다. 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | static과 private의 상속 | `class-basics`가 private 필드와 static을, `class-accessors`가 private 접근자와 static 접근자를 다룬다. `class-basics` simplifications는 "private 메서드, static 블록, `#x in obj` 검사는 다루지 않음", `class-accessors`는 "static 블록, static private 요소 전반(서브클래스를 this로 읽으면 TypeError가 되는 경우 포함), `#v in obj` 검사는 다루지 않음", `class-inheritance`는 "private 필드의 상속은 다루지 않음"이라 밝혔다. `#x in` 문법은 본문 grep 0건 | static private 필드를 가진 클래스를 상속하면 서브클래스를 `this`로 한 static 메서드가 TypeError인 것(private 요소는 그 클래스 객체 자신에게만 있음), private 메서드는 프로토타입에 없다는 것, `#x in obj`로 브랜드 검사하기, static 블록이 클래스 평가 때 한 번 실행되는 것 |
| 2 | 정규식 플래그 i·m·s·u | `regexp-lastindex`가 g·y 플래그와 lastIndex만 다룬다. `match-all`은 g 검사와 flags 복사만 다룬다. `automatic-semicolon-insertion`·`expressions-statements`가 정규식 리터럴 자체를 미뤘다 | `.`이 줄 끝 문자와 매치되지 않고 s 플래그로 바뀌는 것, `^`·`$`가 m 플래그로 줄마다 매치되는 것, i 플래그, `.`이 u 플래그 없이는 코드 유닛 하나와 매치되어 서로게이트 쌍(이모지)을 한 글자로 보지 못하는 것 |
| 3 | 타입 확인 방법 비교 | `typeof-operator` simplifications가 "instanceof 같은 다른 타입 확인 방법은 다루지 않음", `prototype-chain`이 "Symbol.hasInstance를 직접 정의한 경우는 다루지 않음", `error-objects`가 "Object.prototype.toString이 만드는 [object Error] 문자열은 다루지 않음"이라 밝혔다. `prototype-chain`은 OrdinaryHasInstance를, `symbol`은 `Symbol.toStringTag`로 태그를 바꾸는 것을, `array-subclass`는 하위 클래스 인스턴스의 `Array.isArray`를 이미 다룬다 | `Object.create(Array.prototype)`이 `instanceof Array`는 true인데 `Array.isArray`는 false인 것(프로토타입 체인 검사와 Array exotic object 판정의 차이), Object.prototype.toString의 내장 태그(`[object Null]`·`[object Array]`)와 그 판정 근거, `Symbol.hasInstance`로 instanceof를 바꾸는 것, 확인 방법마다 무엇을 보는지 비교 |
| 4 | window의 이름 접근 | `html-attribute-dom-property` simplifications가 "문서의 id로 요소에 닿는 window의 이름 프로퍼티처럼 named getter로 요소에 닿는 경로는 다루지 않음"이라 밝혔다. `global-object`는 전역 객체 프로퍼티와 전역 환경 레코드를 다루지만 이 경로는 없다(본문 grep 0건) | id만 준 요소를 선언 없이 이름으로 읽을 수 있는 것, 그 이름이 window의 자기 프로퍼티가 아니라는 것(`'box' in window` true, `Object.hasOwn` false), 같은 id가 둘이면 컬렉션이 되는 것, 기존 전역(`alert`)과 `let` 선언이 이기는 것 |
| 5 | 객체 리터럴의 `__proto__` | `prototype-chain`이 `Object.prototype`의 `__proto__` 접근자와 `Object.create(null)`을 다루고, simplifications에 "객체 리터럴의 `__proto__:` 문법과 Object.setPrototypeOf는 다루지 않음"이라 밝혔다. `class-inheritance`는 "객체 리터럴 메서드의 super(`__proto__`와 함께 쓰는 경우)", `json`은 "JSON.parse의 `__proto__` 키 같은 세부"를 미뤘다 | 객체 리터럴의 `__proto__: 값`은 프로퍼티가 아니라 프로토타입을 정하는 특별한 문법이라는 것, JSON.parse·계산된 키 `['__proto__']`·단축 표기는 자기 프로퍼티를 만든다는 것, 리터럴에 두 번 쓰면 SyntaxError, `Object.create(null)` 객체에 대입하면 접근자가 없어 자기 프로퍼티가 생기는 것 |

"다루지 않는다"고 밝힌 페이지(연결 대상 후보, 대상 페이지가 그 하위 주제를 실제로 다룰 때만 연결):

- 1번: `class-basics`, `class-accessors`, `class-inheritance`(각 simplifications). `arguments-object`의 "static 블록의 arguments"는 새 페이지가 그 하위 주제를 다룰 때만.
- 2번: `regexp-lastindex`(계획 때 simplifications 확인), `automatic-semicolon-insertion`·`expressions-statements`(정규식 리터럴 자체를 미룬 것이라 연결하지 않을 가능성이 큼)
- 3번: `typeof-operator`, `prototype-chain`, `error-objects`(각 simplifications), `symbol`(본문 연결 여부)
- 4번: `html-attribute-dom-property`(simplifications)
- 5번: `prototype-chain`, `class-inheritance`, `json`(각 simplifications)

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 시각화 (안) | 상태 |
| - | - | - | - | - | - | - | - |
| 1 | static과 private의 상속: 서브클래스에서 static private 필드를 읽으면 왜 TypeError일까 | 25장 | `class A { static #count = 0; static inc() { return ++this.#count; } }`, `class B extends A {}`에서 `A.inc()` 1, `B.inc()` TypeError(`Object.getPrototypeOf(B) === A`는 true). private 메서드 `#m`을 가진 클래스의 `Object.getOwnPropertyNames(C.prototype)`은 `constructor`뿐. `#m in new C()` true, `#m in {}` false. static 블록에서 대입한 `D.x`는 1 (Node) | ecmascript | 247 (`class-accessors` 245와 `arrow-functions` 250 사이) | 표 + 퀴즈 | 완료 |
| 2 | 정규식 플래그: `.`은 왜 줄바꿈과 매치되지 않을까 | 31장 (서로게이트 쌍은 `string-utf16`) | `/a.b/.test('a\nb')` false, `/a.b/s` true. `/^b/.test('a\nb')` false, `/^b/m` true. `/abc/.test('ABC')` false, `/abc/i` true. `'😀'.length` 2, `/^.$/.test('😀')` false, `/^.$/u` true. `/a/gimsuy.flags` `'gimsuy'` (Node) | ecmascript | 291 (`string-utf16` 290과 `tagged-templates` 292 사이) | 표 + 퀴즈 | 완료 |
| 3 | 타입 확인 방법: instanceof의 결과는 왜 클래스가 바꿀 수 있을까 (원안 제목 `Object.create(Array.prototype)`… 는 array-subclass와 겹쳐 2026-11-30 변경) | 19장 (instanceof), 27장 (Array.isArray), 33장 (심벌) | `Object.create(Array.prototype) instanceof Array` true, `Array.isArray(같은 값)` false, `Object.prototype.toString.call(같은 값)` `'[object Object]'`, `Object.prototype.toString.call([])` `'[object Array]'`, `Object.prototype.toString.call(null)` `'[object Null]'`, `{ [Symbol.toStringTag]: 'X' }`는 `'[object X]'`. `static [Symbol.hasInstance](n) { return n % 2 === 0; }`인 클래스 `Even`에서 `2 instanceof Even` true, `3 instanceof Even` false (Node) | ecmascript | 302 (`symbol` 300과 `to-primitive` 305 사이) | 표 + 퀴즈 | 완료 |
| 4 | window의 이름 접근: id만 준 요소를 왜 선언 없이 이름으로 쓸 수 있을까 | 21장 (전역 객체), 39장 (DOM) | `<div id="box">`에서 `typeof box` `'object'`, `box === document.getElementById('box')` true, `'box' in window` true, `Object.hasOwn(window, 'box')` false. 같은 id 두 개면 `dup.length` 2. `<input id="alert">`가 있어도 `typeof alert` `'function'`. 다음 스크립트에서 `let box = 1`을 선언하면 `box`는 1이고 `typeof window.box`는 `'object'` (Chromium) | browser | 372 (`html-attribute-dom-property` 370과 `classlist-style` 375 사이) | 표 + 퀴즈 | 제외 (2026-11-30, `live-html-collection` 예제 8과 중복) |
| 5 | 객체 리터럴의 `__proto__` 키: JSON.parse에서는 왜 프로토타입을 정하지 않을까 (원안 제목 `JSON.parse로 만든 객체의`… 는 2026-11-30 사용자 결정으로 변경) | 19장 (JSON.parse는 43장) | `JSON.parse('{"__proto__":{"x":1}}').x` undefined이고 자기 프로퍼티 `__proto__`가 있으며 프로토타입은 `Object.prototype`. `{ __proto__: { x: 1 } }.x` 1이고 자기 프로퍼티 없음. `{ ['__proto__']: { x: 1 } }.x` undefined이고 자기 프로퍼티 있음. `Object.create(null)` 객체에 `n.__proto__ = { x: 1 }`을 대입하면 `n.x` undefined이고 자기 프로퍼티 생김. `o.__proto__ = 5`는 프로토타입을 바꾸지 않음. `({ __proto__: 1, __proto__: 2 })` SyntaxError (Node) | ecmascript | 421 (`json` 420과 `structured-clone` 425 사이) | 표 + 퀴즈 | 완료 |

## 계획 때 확인할 것

- 1번
  - 명세의 PrivateGet·PrivateElementFind(private 요소는 객체 자신의 [[PrivateElements]]에서만 찾음), ClassDefinitionEvaluation이 static private 요소를 클래스 객체에만 더한다는 것, PrivateMethodOrAccessorAdd, `#x in obj`의 PrivateIdentifier 관계식, ClassStaticBlock 평가로 설명한다.
  - `class-accessors`의 private 접근자 절과 겹치지 않게, private 접근자 자체는 링크로 넘긴다.
  - static 메서드 안의 `this`가 서브클래스가 되는 이유는 `this-binding`(메서드 호출)과 `class-inheritance`(생성자 쪽 체인)를 전제로 링크한다.
  - 해법(`this.#count` 대신 `A.#count`로 클래스 이름을 쓰기)을 권할 때 한계를 확인한다.
  - private 메서드가 인스턴스마다 복사된다는 표현은 명세 NOTE대로 "명세를 쉽게 쓰기 위한 방식"으로 한정한다(`class-accessors` simplifications와 같은 기준).
- 2번
  - 명세의 RegExp 패턴 의미(CharacterSetMatcher, LineTerminator, dotAll·multiline·ignoreCase·unicode 플래그가 정하는 Canonicalize와 매치 단위)로 설명한다.
  - 정규식 패턴 문법(문자 클래스, 수량자, 그룹)은 여러 페이지가 미뤘으므로 이 페이지에서 쓰는 범위를 `.`·`^`·`$`와 문자 그대로의 글자로 좁힐지 정한다.
  - u 플래그의 코드 포인트 매치는 `string-utf16`의 서로게이트 쌍 설명을 전제로 링크한다. v 플래그(ES2024)와 i 플래그의 유니코드 대소문자 접기 세부는 범위에서 뺄지 정한다.
  - 줄 끝 문자 종류(`\n` 외 `\r`·U+2028·U+2029)를 예제에 넣을 때 U+2028 이스케이프 함정(도구 입력에서 실제 문자로 풀림)을 확인한다.
- 3번
  - 명세의 InstanceofOperator(먼저 `@@hasInstance`를 찾고 없으면 OrdinaryHasInstance), IsArray(Array exotic object 판정, 프록시는 대상), Object.prototype.toString의 builtinTag 단계로 설명한다.
  - `prototype-chain`의 OrdinaryHasInstance와 `symbol`의 toStringTag 덮어쓰기는 다시 설명하지 않고 링크한다. 남는 범위가 충분한지 계획 때 다시 판정한다.
  - 다른 realm(iframe)의 배열은 browser 예제가 필요하고 `proxy-reflect` 등이 realm을 범위 밖으로 두었으므로, 다룰지 별도 개념으로만 언급할지 정한다.
  - `Array.isArray(new Proxy([], {}))`는 `proxy-reflect`가 이미 다루므로 링크만 한다.
- 4번
  - WHATWG HTML의 "Named access on the Window object"와 WindowProperties(named properties object, window의 프로토타입 체인에 있음)로 설명한다. ECMAScript 언어 동작이 아니라 호스트 동작임을 밝힌다.
  - `'box' in window` true와 `Object.hasOwn` false가 이 구조를 보이는지, 실제로 어느 객체에 있는지(`Object.getPrototypeOf(window)` 쪽) Chromium에서 확인한다.
  - 전역 환경 레코드(`global-object`)의 조회 순서(선언적 칸 → 객체 칸)로 `let` 선언이 이기는 이유를 설명하고, 같은 스크립트 안의 `var box` 같은 경우를 실행으로 확인한다.
  - `name` 어트리뷰트를 가진 form·img 등 다른 named access 대상을 범위에 넣을지 정한다. `html-attribute-dom-property`가 미룬 `form.이름` 경로는 별도로 남길 수 있다.
  - 브라우저 예제 규칙(content-guide "브라우저 예제")과 콘솔 출력 형식을 확인한다.
- 5번
  - 명세 부록 B의 `__proto__` Property Names in Object Initializers(PropertyDefinitionEvaluation의 특별 처리, 중복 시 Early Error), JSON.parse의 InternalizeJSONProperty·CreateDataProperty, `Object.prototype.__proto__` 접근자(setter가 객체나 null이 아니면 무시)로 설명한다.
  - JSON.parse는 43장이라 order를 `json`(420) 뒤 421로 두었다. JSON.parse를 빼고 리터럴만 다루면 `prototype-chain`(170) 근처로 옮길 수 있으므로 제목과 함께 다시 정한다.
  - 부록 B(웹 브라우저 호환 기능)가 정한 문법이라는 것과 호스트별 차이 여부를 밝힌다.
  - SyntaxError는 파싱 단계라 독자용 예제에 eval을 쓰지 않는다. `switch-let`이 문법 오류를 보인 방식(Function 생성자로 컴파일만)을 따른다.
  - `class-inheritance`가 미룬 "객체 리터럴 메서드의 super"를 함께 다룰지 정한다.

## 결정 (2026-11-27, 사용자 확정)

- 목록 5개와 순서를 초안대로 확정했다: 1 static과 private의 상속 → 2 정규식 플래그 → 3 타입 확인 방법 비교 → 4 window의 이름 접근 → 5 객체 리터럴의 `__proto__`.
- order는 초안대로다(247, 291, 302, 372, 421). 5번의 order는 JSON.parse를 제목에 둘지와 함께 계획 때 다시 정한다.

## 보류·제외

- 숫자 문자열 문법(`1_000`은 되는데 `Number('1_000')`은 왜 NaN일까): 빈 문자열·공백·`'12px'`은 `type-coercion`이, `parseInt`·`parseFloat`는 `global-object` 예제 8이 다뤄 남은 범위가 좁다. 예비 후보(로드맵 5에서 이어짐).
- 정렬(sort)의 기본 비교와 비교 함수: `array-method-pitfalls`가 다룬다. 제외.
- finally의 return이 앞선 return을 덮어쓰는 것: `error-handling`이 다룬다. 제외.
- delete의 실패, Object.freeze·seal·preventExtensions: `property-attributes`가 다룬다. 제외.
- 옵셔널 체이닝과 `??`: `short-circuit-evaluation`이 다룬다. 제외.
- 파생 클래스의 필드 초기화 순서: `class-inheritance` 예제 7이 다룬다. 제외.
- Intl·localeCompare·toLocaleString: 결과가 ECMA-402와 구현, 로캘에 따라 달라 실행 결과로 고정하기 어렵다. 제외.
- window의 이름 접근(4번): `live-html-collection`의 "id가 중복되면 어떻게 될까" 절과 예제 8(`duplicate-id.html`)이 원안의 주장(선언 없이 이름으로 읽기, `'box' in window` true와 `Object.hasOwn` false, named properties object, 같은 id 둘이면 `HTMLCollection`, `Window`가 이미 가진 이름 `name`·`toString`, 다음 스크립트의 `let box`)을 모두 Chromium 실행으로 다룬다. 로드맵 확정 때 "본문 grep 0건"은 잘못된 판정이었다. 남는 범위(`name` 어트리뷰트로 닿는 img·form·iframe, `document.이름`, 같은 스크립트의 `var box` 실행)는 좁아 2026-11-30 사용자 결정으로 제외했다.
- 블록 안 함수 선언, 리스너 옵션, WeakRef, 새 판 기능(이터레이터 헬퍼 등), 논리 대입: 로드맵 5와 같은 이유로 제외.

## 진행 기록

- 2026-11-27: 로드맵 5 완료 뒤 사용자 요청으로 후보를 추천했다. simplifications의 "다루지 않음" 문장 309개를 주제별로 묶고 겹침을 본문 단위로 확인했으며, 핵심 동작은 Node와 Chromium으로 실행해 확인했다. 사용자가 추천 5개로 초안을 요청했다.
- 2026-11-27: 사용자가 초안대로 확정했다. 다음은 1번 static과 private의 상속(사용자 확인 후 계획).
- 2026-11-30: 1번 `static-private-inheritance` 완료(order 247·38번째/85, category objects, ecmascript 예제 6개·퀴즈 6개·결과 표 6행·private 요소 위치 표 5행·흔한 오해 4개, 시뮬레이터 없음, class-basics·class-accessors·class-inheritance 연결, reviewedAt null). 다음은 2번 정규식 플래그(사용자 확인 후 계획).
- 2026-11-30: 2번 `regexp-flags` 완료(order 291·52번째/86, category objects, ecmascript 예제 6개·퀴즈 6개·결과 표 6행·플래그 표 8행·흔한 오해 4개, 시뮬레이터 없음, regexp-lastindex·string-replace-split 연결). 사용자 요청으로 이 페이지와 1번 `static-private-inheritance`의 reviewedAt을 2026-11-30으로 기록했다. 다음은 3번 타입 확인 방법(사용자 확인 후 계획).
- 2026-11-30: 3번 `type-checking` 완료(order 302·56번째/87, category objects, ecmascript 예제 7개(비교표 예제 포함)·퀴즈 6개·결과 표 6행·비교표 6×6·흔한 오해 4개, 시뮬레이터 없음, 연결 6개 페이지, reviewedAt 2026-11-30). 원안 제목 질문은 array-subclass가 이미 답해 사용자 결정으로 Symbol.hasInstance 중심으로 바꿨다. 4번(window의 이름 접근)은 live-html-collection(360)의 duplicate-id 예제·본문(274-344줄)과 겹치므로 계획 전에 남은 범위를 다시 판정한다. 다음은 4번(사용자 확인 후).
- 2026-11-30: 4번 window의 이름 접근을 다시 판정했다. `live-html-collection` 예제 8과 원안 주장이 모두 겹쳐 사용자 결정으로 제외했다(보류·제외 참고). 다음은 5번 객체 리터럴의 `__proto__`(사용자 확인 완료, 계획 작성).
- 2026-12-01: 5번 `object-literal-proto` 완료(order 421·74번째/88, category objects, ecmascript 예제 7개·퀴즈 7개·결과 표 7행·쓰는 방식별 정리표 8×5·흔한 오해 4개, 시뮬레이터 없음, prototype-chain 본문·simplifications와 json simplifications 연결, reviewedAt 2026-12-01). 제목은 JSON.parse를 질문에 둔 안 B로 바꿨다. 위 "계획 때 확인할 것"의 근거 표현 "명세 부록 B"는 현재 명세와 달라, 리터럴 규칙은 본문 13.2.5(PropertyDefinitionEvaluation의 isProtoSetter와 Early Errors)로, `Object.prototype.__proto__` 접근자는 Normative Optional, Legacy(20.1.3.8)로 구분해 썼다. JSON.parse는 InternalizeJSONProperty가 아니라 ParseJSON 평가에서 isProtoSetter가 false인 것으로 설명했다. 연결 후보였던 `class-inheritance`는 이 페이지가 super를 다루지 않아 연결하지 않았다. 로드맵 6은 4번 제외, 나머지 4개 완료. 다음 범위는 사용자 확인.
