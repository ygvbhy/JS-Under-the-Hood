# 배열의 문자열 변환(array-join) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-14
- 기준: `main` @ `c993f68`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "배열의 문자열 변환: [null, undefined, 1].join()은 왜 ',,1'일까"가 학습 순서 54번째(전체 116개)로 추가됩니다. 앞은 "배열 메서드의 함정", 뒤는 "배열 고차 함수"입니다.
- 페이지가 실행 결과로 보이는 것
  - null·undefined 요소는 빈 문자열이 됩니다. `String(null)`이 'null'인 것과 다르고, 0·false는 그대로 '0'·'false'입니다.
  - 구멍(비어 있는 자리)도 보통 빈 문자열이 되고 구분자는 그대로 붙습니다.
  - 배열 요소는 그 배열을 쉼표로 이은 문자열이 됩니다. 바깥 구분자와는 상관없습니다.
  - 구분자를 생략하거나 undefined로 주면 쉼표이고, null을 주면 'null'이 구분자가 됩니다.
  - 배열의 toString은 join을 부르고, String(배열)·템플릿 문자열·다른 배열의 요소가 될 때는 배열의 toString을 거칩니다.
- 예제 5개, 예측 퀴즈 5개, 결과 표와 값별 비교 표, 흔한 오해 4개를 둡니다.
- "객체를 원시 값으로" 페이지의 "join의 세부는 다루지 않는다" 문장이 새 페이지를 가리키게 바뀝니다.
- 54번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 다른 페이지 본문과 예제, 사이트 공통 화면.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/array-join`으로 정했습니다 — 페이지의 중심이 join이라서.
- 로드맵에 적힌 항목은 이렇게 나눴습니다.
  - 예제로 보임: null·undefined·구멍·Array(3)·중첩 배열·빈 배열·`{}`·구분자 undefined와 null·toString이 join을 부름
  - 비교 표로만 보임: -0이 '0'이 됨(앞 페이지 "숫자와 문자열의 변환 규칙"이 이미 다룸)
  - 단순화 목록으로만 밝힘: 심벌 요소나 심벌 구분자는 TypeError(심벌은 뒤 순서 개념)
  - 제외: 배열이 자기 자신을 담은 경우(명세가 따로 정하지 않아 엔진 결과를 사실처럼 쓸 수 없음)
- 배열끼리 `+`로 더하는 경우(`[1, 2] + [3]`, `[] + ''`)는 다루지 않고 "객체를 원시 값으로" 페이지로 넘깁니다. `+`는 toString 앞에 다른 메서드를 먼저 찾는 다른 경로라서, 이 페이지는 `.join()`·`.toString()`·String()·템플릿 문자열만 씁니다.
- join 프로퍼티를 함수가 아닌 값으로 바꾸면 toString이 `[object Array]`를 돌려주는 경우는 단순화 목록에만 적습니다. 그 문자열은 뒤 순서 개념("타입 확인 방법")이 설명합니다.
- 빈 문자열이 결과인 곳은 출력이 빈 칸으로 보이지 않게 대괄호로 감싸 출력합니다(예: `[]`, `[aa]`).
- "유사 배열 객체"·"배열 메서드의 함정" 페이지에서 join을 언급하는 문장에 새 링크를 더하지 않습니다. 미룸 문장이 아니라서 이번 범위에서 뺐습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- 배열 요소와 String(배열)이 왜 toString을 거치는지는 뒤 순서 개념("객체를 원시 값으로")의 내용입니다. 이 페이지는 결과와 링크만 두고 그 과정은 설명하지 않아야 합니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 5개와 페이지 정보, 표에 들어갈 값을 만듭니다.
2. 본문 — 설명, 퀴즈, 표, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표 값, 금지 표현, 링크를 실행으로 검사합니다.
4. 순위·등록 — 학습 순서 번호와 사이트 전체 테스트의 고정값을 갱신합니다.
5. 연결 — "객체를 원시 값으로" 페이지의 미룸 문장을 새 페이지로 연결합니다.
6. 전체 검증과 브라우저 확인.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 서술 정확성과 장 순서 위험이 큼)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 12의 3번(`.claude/plans/concept-roadmap-extras-12.md:28`, `:46`, "계획 때 확인할 것" 3번 `:60-63`)을 새 개념 페이지로 쓴다.
  - 명세의 Array.prototype.join(요소가 undefined나 null이면 빈 문자열, 아니면 ToString, 구분자가 undefined면 ","), Array.prototype.toString(join을 부름)으로 설명한다.
  - 순환 배열은 쓰지 않거나 단순화로만 밝힌다.
  - `to-primitive`·`type-coercion`과 겹치지 않게 객체의 원시 값 변환은 링크로 두고, `+`로 배열을 더하는 경우를 얼마나 다룰지 정한다 → 다루지 않고 링크(0번).
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외: `+`로 배열 더하기, 심벌 요소·구분자(단순화만), join이 함수가 아닐 때의 toString 대체(단순화만), 순환 배열, this가 배열이 아닌 경우(유사 배열), toLocaleString, 요소 객체가 toString을 직접 정의한 경우의 일반론(예제 5의 배열 한 개는 예외).

## 2. 사실과 추정
### 사실
- 명세(초안 tc39.es/ecma262 multipage, ES2026 tc39.es/ecma262/2026, 2026-12-14 받은 HTML, 사본 `/private/tmp/claude-502/s/772224708651/scratchpad/spec/`)
  - ES2026 Array.prototype.join(`sec-array.prototype.join`): ToObject(this) → LengthOfArrayLike → separator가 undefined면 sep ",", 아니면 ToString(separator) → R 빈 문자열, k = 0부터 len 직전까지: k > 0이면 R에 sep, element = Get(O, k)(HasProperty 단계 없음), "If element is neither undefined nor null, then" ToString(element)를 R에 이어 붙임 → R.
  - 초안 join은 같은 단계를 JoinIndexedProperties(obj, length, separatorString)(`sec-joinindexedproperties`)로 분리했다. 반복 단계와 "If element is neither undefined nor null, then" 문장은 같다(초안 변수 obj·length·separatorString·result·elementString, ES2026 O·len·sep·R·S). 구분자 단계 문장은 두 판이 다르다(초안 "If separator is undefined, let separatorString be ","; else …", ES2026 두 문장).
  - Array.prototype.toString(`sec-array.prototype.tostring`, 두 판 같음): "Let func be ? Get(array, "join")." → "If IsCallable(func) is false, set func to the intrinsic function %Object.prototype.toString%." → Call(func, array). 세 문장 모두 두 판 HTML에 글자 그대로 있음(메인 확인).
  - ToString(`sec-tostring`): String이면 그대로, Symbol이면 TypeError, undefined → "undefined", null → "null", 불리언·Number(Number::toString)·BigInt, 객체면 ToPrimitive(arg, string) 뒤 ToString(변수 이름·절 번호만 판마다 다름).
  - `+`는 ToPrimitive default 힌트로 OrdinaryToPrimitive가 valueOf를 먼저 찾는다(반례 `a.valueOf = () => 'V'`이면 `String(a)`·템플릿은 `1,2`, `a + ''`는 `V`). 그래서 `+ ''`는 예제에서 뺐다.
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, `'use strict';` 접두에도 모두 같음, 스크래치패드 `aj/ex/*.js`, `aj/models.js`, `aj/probe.js`, `aj/p2.js`)
  - 부록 예제 5개와 오답 모델 11개 출력(부록).
  - 탐침: `[Symbol()].join()` → TypeError, `[1, 2].join(Symbol())` → TypeError, `b.join = 1; b.toString()` → `[object Array]`, `Array.prototype[1] = 'P'`이면 `[0, , 2].join()` → `0,P,2`, `Object.prototype[1] = 'O'`이면 `0,O,2`, `[0, -0].join()` → `0,0`, `[1, 2].join(-0)` → `102`, `[-0].join()` → `0`, `[[2, [3]]].join()` → `2,3`, `[1, 2].join([2, [3]])` → `12,32`, `[].join('x')` → 빈 문자열, `[,].join('x')` → 빈 문자열, `[1, 2].join(['', ''])` → `1,2`, `[0, false, '', null, -0].join('-')` → `0-false---0`, 순환 `c = [1]; c.push(c); String(c)` → V8 `1,`(쓰지 않음).
- 기존 서술(겹침)
  - `app/concepts/to-primitive/meta.ts:93` simplifications: "Array.prototype.toString은 join을 부르며 join의 세부(null·undefined 요소, 중첩 배열)는 다루지 않습니다. …". to-primitive(order 305) `content.mdx:28`이 `a + 1` → `"1,21"`, `[] + []` → `""`, `[] + {}`를 보인다(배열 `+`는 to-primitive가 다룸). to-primitive concept.test는 related·이 문장을 고정하지 않는다(`:550`, `:611`만 관련, Architect 확인).
  - `type-coercion`(30) `content.mdx:75`: 객체는 문자열로 바꿔야 하는 연산에서 먼저 원시 값으로 바뀌고 `{ x: 1, y: 2 }`는 `"[object Object]"`(과정은 to-primitive 링크). 예제에 템플릿 리터럴 사용(`examples/to-string.js`). 제목 '암묵적 타입 변환: …'.
  - `array-index-length`(260) 절 "희소 배열과 구멍"(`content.mdx:26-30`): 구멍을 읽으면 자기 프로퍼티가 없어 프로토타입 체인을 찾고 `undefined`. `Array(3)`은 length만 3이고 요소 프로퍼티는 없다(`content.mdx:48`). 제목 '배열은 객체다: …'.
  - `number-string-conversion`(55) 절 "-0은 '0'이 된다"(`content.mdx:41-43`).
  - `array-like-objects`(274, 뒤) `content.mdx:31`: join은 Get으로 읽고 undefined·null을 빈 문자열로, 유사 배열·문자열에서 join 빌려 쓰기. 미룸 문장이 아니라 바꾸지 않는다.
  - `symbol`(300, 뒤) `content.mdx:15`: 심벌을 문자열과 더하거나 템플릿에 넣으면 TypeError. `type-checking`(302, 뒤) 절 "Object.prototype.toString은 …"(`content.mdx:45-47`).
- 순서와 순위: order 271 앞 개념 53개(array-method-pitfalls 270이 53번째), 다음 array-higher-order-functions 272. 새 순위 54 / 116.
  - navigation.spec: array-method-pitfalls 블록(`tests/e2e/navigation.spec.ts:535-547`, 53)의 다음 href 문자열 `'/concepts/array-higher-order-functions'`, array-higher-order-functions 블록(`:549-`, 54→55)의 이전 href 문자열 `'/concepts/array-method-pitfalls'`. helpers.ts에 ARRAY_METHOD_PITFALLS_PATH(`tests/e2e/helpers.ts:68`).
  - '객체' 순위 배열(`navigation.spec.ts:148-175`)에서 54 이상인 값(56, 72, 73, 74, 76, 79, 81, 96, 97, 107, 111) 11개 +1, 개수 25 그대로. '객체' 검색은 title·summary·tags만 본다(`app/lib/concepts.ts:91-99`).
  - 115 고정 위치: navigation.spec 125·133·197행과 pager 행, responsive.spec 2474행, `app/lib/concepts.test.ts:104,111,112`, `app/components/concept/ConceptPager.test.tsx:18,28`. build-output.test는 describe 추가(pager 검사는 sortByOrder로 자동).
- 선례: c993f68(super-property-assignment)과 같은 종류의 변경.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/array-join/`(examples 5개, meta.ts, route.tsx, tables.ts)
- 현재: 없음
- 변경
  - examples: 부록 원문 그대로(원본 `/private/tmp/claude-502/s/772224708651/scratchpad/aj/ex/`의 null-undefined.js·holes.js·nested.js·separator.js·to-string.js, `cp`).
  - meta: slug `array-join`, category `objects`, order 271, reviewedAt null
    - title: "배열의 문자열 변환: [null, undefined, 1].join()은 왜 ',,1'일까"
    - summary(152자, '객체' 없음): "join은 인덱스마다 요소를 읽어 구분자로 잇고 null·undefined는 빈 문자열, 나머지 값은 ToString으로 바꿉니다. 구멍은 프로토타입 체인에 그 인덱스가 없으면 undefined로 읽혀 빈 문자열이고, 배열 요소는 그 배열의 toString 결과가 됩니다."
    - tags: 'join', 'toString', 'Array.prototype.join', 'ToString', '구분자', '구멍', '중첩 배열', 'null', 'undefined'
    - goals(백틱 없음) 5개
      1. join이 인덱스 0부터 length − 1까지 Get으로 읽어, null·undefined면 빈 문자열, 아니면 ToString한 값을 구분자로 잇는다는 것을 설명할 수 있다.
      2. join 안의 null·undefined가 String(null)·String(undefined)와 달리 빈 문자열이 되고, 0·false는 그대로 문자열이 되는 것을 예측할 수 있다.
      3. 프로토타입 체인에 그 인덱스가 없는 구멍과 Array(3)의 빈 자리가 빈 문자열이 되어 구분자만 남는 것을 예측할 수 있다.
      4. 배열 요소가 그 배열의 toString 결과(쉼표로 이은 문자열)가 되어 바깥 구분자와 상관없다는 것을 예측할 수 있다.
      5. 기본값 쉼표는 구분자가 undefined일 때만 쓰이고 null은 'null'이 되며, 배열의 toString이 join을 부른다는 것을 설명할 수 있다.
    - prerequisites: { label: '배열은 객체다', slug: 'array-index-length' }, { label: '암묵적 타입 변환', slug: 'type-coercion' }, { label: '숫자와 문자열의 변환 규칙', slug: 'number-string-conversion' }
    - related: array-index-length, type-coercion, number-string-conversion, to-primitive, array-like-objects, symbol, type-checking, array-method-pitfalls
    - examples: null-undefined [',,1 null undefined', '[] [--0-false]'], holes ['2 -1 1,,3', '[aa]'], nested ['1,2,3 1-2,3', '[] [object Object]'], separator ['1,2 1,2', '1null2 12'], to-string ['J J J', 'T T T 1,2']
    - simplifications(평문, 백틱 없음) 5개
      1. 실행: Node 24 vm 스크립트, 'use strict'를 붙여도 출력이 같다. console은 호스트 API. 빈 문자열은 대괄호로 감싸 출력했다.
      2. 객체 요소와 String(배열)·템플릿 문자열이 원시 값으로 바뀌는 과정(배열이면 toString이 쓰이는 이유), 문자열과의 +로 배열을 바꾸는 경우(toString보다 다른 메서드를 먼저 찾음)는 객체를 원시 값으로 개념에서 다룬다. → to-primitive
      3. 요소나 구분자가 심벌이면 ToString이 TypeError를 던져 join도 TypeError다(심벌 개념). 배열의 join 프로퍼티가 함수가 아니면 toString은 Object.prototype.toString을 대신 불러 [object Array]를 돌려준다(타입 확인 방법 개념). → symbol, type-checking
      4. 다루지 않음: this가 배열이 아닌 경우(유사 배열 객체 개념에서 다룬다), 배열이 자기 자신을 요소로 담은 경우(명세의 join에는 같은 배열을 다시 만났는지 확인하는 단계가 없다), toLocaleString. → array-like-objects
      5. 명세: 링크는 현재 초안이고, 초안은 join의 반복 단계를 JoinIndexedProperties라는 연산으로 따로 적는다. 인용은 초안과 ES2026판에서 문장이 같은 것만 쓴다.
    - references: Array.prototype.join(`sec-array.prototype.join`), JoinIndexedProperties(`sec-joinindexedproperties`), Array.prototype.toString(`sec-array.prototype.tostring`), ToString(`sec-tostring`), MDN en-US Array.prototype.join(앵커 없음, 구현 때 curl로 200 확인)
  - tables.ts
    - resultRows 5행: 첫 칸 `예제 N: <제목>`, 결과 칸은 expectedOutput을 ` / `로 이은 값(열 머리 '결과'로 두면 `tests/result-tables.test.ts`가 자동 대조).
    - compareRows 5행(값 / String(값) / 배열 요소일 때 / 구분자일 때). 칸은 평문, 백틱 없음.
      - null: 'null' / 빈 문자열 / 'null'
      - undefined: 'undefined' / 빈 문자열 / 쉼표(기본값)
      - 구멍: 값 없음 / 빈 문자열(프로토타입 체인에 그 인덱스가 없을 때) / 해당 없음
      - -0: '0' / '0' / '0'
      - [2, [3]]: '2,3' / '2,3' / '2,3'
    - 비교 표는 rows.map으로 그리므로 result-tables가 대조하지 않는다. concept.test가 칸마다 대응 식을 실행해 대조한다(3단계).
- 이유: 기존 개념 폴더 패턴(c993f68과 같다), 시뮬레이터 없음(로드맵 "표 + 퀴즈"). 빈 문자열 결과는 console.log가 빈 칸으로 보여 대괄호로 감싼다(JSON.stringify는 json 420이 뒤 순서). 예제는 `.join()`·`.toString()`과 앞 순서 문법(배열 리터럴, 구멍, Array(3), String(), 템플릿, 함수 식 대입)만 쓰고 `+ ''`는 쓰지 않는다(2절, valueOf 경로).
- 주의사항: examples는 포맷하지 않는다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t array-join` 통과(필터가 slug를 잡는지 확인, 안 되면 파일 단위 실행), 예제가 원본과 `cmp` 일치, summary 160자 이하·'객체' 없음.

### 2. 본문
- 대상: `app/concepts/array-join/content.mdx`
- 변경: 필수 h2(동작 원리/예제/결과와 이유). 동작 원리 h3 6개(제목에 `{`·`}` 없음)
  1. **join은 요소를 하나씩 읽어 구분자로 잇는다**: 인덱스 0부터 length − 1까지 Get으로 읽고, 둘째 자리부터 앞에 구분자를 붙인다(length가 n이고 1 이상이면 구분자 n − 1개, length가 0이면 빈 문자열). 인용 "If element is neither undefined nor null, then".
  2. **null과 undefined는 빈 문자열이 된다**: 그 밖의 값만 ToString. `String(null)`은 'null'([암묵적 타입 변환](/concepts/type-coercion))인데 join 안에서는 빈 문자열이고, 0과 false는 거짓 같은 값이어도 '0'·'false'로 남는다(예제 1). -0은 ToString이 '0'([숫자와 문자열의 변환 규칙](/concepts/number-string-conversion), 비교 표).
  3. **구멍도 빈 문자열이 된다**: 구멍은 자기 프로퍼티가 없어 Get이 프로토타입 체인을 찾고, 체인에도 그 인덱스가 없으면 undefined라서 빈 문자열([배열은 객체다](/concepts/array-index-length)). 구분자는 그대로 붙어 `[, 1].join('-')`은 '-1'. `Array(3)`은 요소 프로퍼티가 없고 length가 3이라 인덱스 0~2 사이에 구분자 둘, 'aa'(예제 2).
  4. **배열 요소는 쉼표로 이은 문자열이 된다**: 요소가 배열이면 ToString이 먼저 원시 값으로 바꾸고([암묵적 타입 변환](/concepts/type-coercion)에서 본 객체의 변환), 배열은 그 배열의 toString 결과, 곧 구분자 없이 부른 join의 결과(쉼표)가 된다. 그래서 바깥 구분자가 '-'여도 안쪽은 쉼표(예제 3 `1-2,3`). 빈 배열은 빈 문자열, `{}`는 '[object Object]'. 요소 변환이 join이 아니라 toString을 거친다는 증거는 예제 5 둘째 줄(`[other].join('-')`이 'T'). 왜 toString이 쓰이는지는 [객체를 원시 값으로](/concepts/to-primitive)(뒤 순서 개념)로 넘긴다.
  5. **구분자는 undefined일 때만 기본값 쉼표가 된다**: 인수를 생략하면 구분자는 undefined라 쉼표, `join(undefined)`도 쉼표, 그 밖의 값은 ToString이라 `null`은 'null'(예제 4). 요소의 null(빈 문자열)과 다르다. 구분자 단계는 판마다 문장이 달라 풀어 쓴다.
  6. **배열의 toString은 join을 부른다**: 인용 "Let func be ? Get(array, "join")."; 배열에 join을 다시 정의하면 toString·String(배열)·템플릿이 그것을 부른다(예제 5 첫 줄). 반대로 toString을 다시 정의하면 String(배열)·템플릿·다른 배열의 요소가 될 때 그 toString이 불리고, join을 직접 부른 결과는 그대로다(예제 5 둘째 줄). 왜 이 자리들이 toString을 거치는지는 결과로만 보이고 [객체를 원시 값으로](/concepts/to-primitive) 링크. `+`는 다른 경로라 다루지 않는다고 한 문장으로 밝힌다(단순화 2와 대응).
- 비교 표는 축 5 끝: 값 / String(값) / 배열 요소일 때 / 구분자일 때. 표 아래 한 문장: 구멍 행은 프로토타입 체인에 그 인덱스가 없을 때 기준이고, 0과 false처럼 거짓 같은 값은 빈 문자열이 되지 않는다(-0 행).
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행"), 빈 문자열을 대괄호로 감싼 이유.
- 퀴즈 5개(정답 위치 3·0·1·2·0): 부록.
- 흔한 오해 4개
  1. "join은 요소마다 String()을 부른다": 예제 1, 모델 1A
  2. "구멍은 건너뛴다": 예제 2, 모델 2A
  3. "중첩 배열은 바깥 구분자로 끝까지 펼쳐진다": 예제 3, 모델 3A
  4. "구분자도 요소처럼 null·undefined면 빈 문자열이 된다": 예제 4, 모델 4A
- 결과와 이유: 예제마다 소제목, 모델 설명(모델 코드의 map·filter·flat·Array.from·JSON·Array.prototype.join.call 같은 이름은 쓰지 않고 말로), ○× 표시(같은 순서 줄끼리, 정답보다 줄이 적으면 빠진 줄은 ×). 예제 1 절에 모델 1C("거짓 같은 값은 모두 빈 문자열")를 함께 쓴다.
- 표현 원칙
  - "join은 null을 무시한다/건너뛴다"를 쓰지 않는다(구분자는 붙는다). "빈 문자열이 된다"로 쓴다.
  - 구멍 문장은 항상 "프로토타입 체인에 그 인덱스가 없으면" 조건과 함께 쓴다(summary·goals·표 칸·본문).
  - "중첩 배열을 평탄화한다"를 쓰지 않는다.
  - ToPrimitive가 toString을 고르는 과정(valueOf·hint)을 본문에서 설명하지 않는다(장 순서).
  - "요소 n개면 구분자 n−1개"처럼 요소 수로 쓰지 않고 length로 쓴다(Array(3)에는 요소 프로퍼티가 없음).
  - "구분자는 undefined일 때만 쉼표"처럼 쓰지 않고 "기본값 쉼표는 구분자가 undefined일 때만"으로 쓴다(`join(',')`도 쉼표).
  - 인용은 두 판 공통 문장 두 개만: "If element is neither undefined nor null, then", "Let func be ? Get(array, "join")."
  - 산문의 `{`·`}`는 인라인 코드 안에만. 판 이력을 쓰지 않는다(JoinIndexedProperties는 단순화 5의 현재 구조 설명만).
- 이유: 로드맵의 오해 포인트를 예제 5개에 나누고, 각 예제가 짝지은 오해 모델을 출력으로 배제한다.
- 완료 조건: 본문 결과 주장이 예제·모델·탐침·명세 문장으로 뒷받침, `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, `npm run build`로 MDX 컴파일.

### 3. concept.test
- 대상: `app/concepts/array-join/concept.test.ts`
- 변경: c993f68 concept.test(`app/concepts/super-property-assignment/concept.test.ts`)의 구조를 따른다.
  - 예제 실행 + 'use strict' 접두 같음, 제목 탐침(`[null, undefined, 1].join()` → ',,1').
  - 오답 모델 11개(부록) 같은 줄 안 치환 실행, 치환 횟수 1 단언, 부록 값·퀴즈 오답 칸·○× 표시와 대조. 행 번호가 원본과 같음.
  - 탐침: 2절 탐침 전부(심벌 요소·구분자 TypeError, join = 1이면 [object Array], Array.prototype·Object.prototype의 인덱스가 구멍을 채움, -0, `[].join('x')`·`[,].join('x')` 빈 문자열, `join(['', ''])`이 쉼표, valueOf 반례로 `+`가 다른 경로).
  - 비교 표 칸 대조: 칸마다 대응 식을 정해 실행한다. String(값) 칸은 `String(v)`, 배열 요소 칸은 `[v].join()`(구멍 행은 `[, ].join()`과 같은 길이 1 배열로, 빈 문자열은 '빈 문자열' 표기와 대응), 구분자 칸은 `[1, 2].join(v)`의 가운데 조각(undefined는 쉼표(기본값), 구멍 행 '해당 없음'·'값 없음'은 문자열 그대로 단언).
  - 퀴즈 choices·answer, 결과 표 칸 대조.
  - 인용문이 두 판 공통 문장인지(문자열 고정).
  - 금지 패턴
    - 본문 전체 `/테스트/`, `/\beval\b/`, `/\d+번 줄/`
    - 동작 원리 절·summary·goals·simplifications·표 칸에서만 `/무시|건너뛴|평탄화/`(흔한 오해 절·결과와 이유 절은 오해를 인용하므로 제외)
    - 동작 원리 절·summary·goals에서 `/valueOf|hint|힌트/`
    - 예제 파일과 결과와 이유 절에서 `/getPrototypeOf|setPrototypeOf|Reflect\.|JSON\.|\.map\(|\.filter\(|\.flat\(|Array\.from|join\.call/`
    - 예제 파일에서 `/\+ ''/`
    - 구멍 조건: summary·goals·compareRows의 구멍 행·본문 축 3에 "프로토타입 체인에 그 인덱스가 없" 문구가 있는지
  - 메타(summary 160자 이하·'객체' 없음, reviewedAt 값은 단언하지 않음), 연결 단언(to-primitive meta 93), related, simplifications ↔ related 대응(객체를 원시 값으로=to-primitive, 심벌=symbol, 타입 확인 방법=type-checking, 유사 배열 객체=array-like-objects).
- 완료 조건: `npx vitest run app/concepts/array-join` 통과.

### 4. 순위·등록
- 대상: tests/e2e/navigation.spec.ts(N≥54 +1, 115→116, 새 블록 54(이전 '/concepts/array-method-pitfalls', 다음 '/concepts/array-higher-order-functions'), array-method-pitfalls 블록 다음 href·array-higher-order-functions 블록 이전 href를 새 페이지로, '객체' 배열 54 이상 11개 +1), helpers.ts(ARRAY_JOIN_PATH), responsive.spec.ts(115→116, 가로 스크롤 케이스), a11y.spec.ts(케이스 '배열의 문자열 변환'), app/lib/concepts.test.ts(116), ConceptPager.test.tsx(116), content-guide.md(e2e 목록 끝 `array-join`), build-output.test.ts(describe: "예제 결과 표"·"비교 표" region, details 5개)
- 이유: c993f68과 같은 등록 패턴(시뮬레이터가 없어도 a11y·responsive 케이스를 더한 선례).
- 완료 조건: `/ 115`·`115번째`·`toHaveCount(115)`·`toBe(115)` 0건, navigation N≤53 그대로·N≥54 +1(HEAD와 스크립트 대조), 새 블록 54, '객체' 배열 11개 +1·개수 25, ConceptPager `116 / 116`.

### 5. 연결
- 대상: `app/concepts/to-primitive/meta.ts:93`
- 변경: "Array.prototype.toString은 join을 부르며 join의 세부(null·undefined 요소, 중첩 배열)는 다루지 않습니다." → "Array.prototype.toString은 join을 부르며, join의 세부(null·undefined 요소, 중첩 배열)는 배열의 문자열 변환 개념에서 다룹니다." 같은 항목의 다음 문장은 그대로. related 끝에 'array-join'.
- 이유: AGENTS.md 링크 규칙(대상 페이지가 그 하위 주제를 실제로 다룸).
- 주의사항: array-like-objects 31행, to-primitive content 28행, array-method-pitfalls meta 109행은 미룸이 아니라 바꾸지 않는다(0번 결정).
- 완료 조건: `npx vitest run app/concepts/to-primitive` 통과, diff가 이 문장과 related뿐.

### 6. 전체 검증과 브라우저 확인
- 4절 명령과 브라우저 시나리오. 마무리 때 로드맵 12 문서 3번 행 대기→완료와 진행 기록, reviewedAt 그날 날짜(finalize-work).

## 4. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build` (셸 Node가 24인지 먼저 확인: `source ~/.nvm/nvm.sh && nvm use 24`)
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "array-join|배열의 문자열 변환|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/array-join`: 학습 순서 54 / 116, 이전 array-method-pitfalls, 다음 array-higher-order-functions
  2. 결과 표 5행·비교 표 5행, 칸에 백틱이 보이지 않음
  3. 예제 3 퀴즈 오답·정답 피드백
  4. 375px 가로 스크롤 없음, 다크 모드에서 표·퀴즈가 읽힘, 키보드(Tab)로 표 영역·퀴즈 선택지에 닿음, 콘솔 오류 0
  5. 회귀: array-method-pitfalls의 다음·array-higher-order-functions의 이전이 새 페이지

## 5. 추가 개선 후보
- array-like-objects `content.mdx:31`, to-primitive `content.mdx:28`, array-method-pitfalls `meta.ts:109`에 새 페이지 링크(미룸 문장이 아니라 이번 범위 밖).

## 변경 이력
- 2026-12-14 (계획 검토): Architect PASS(LOW 3), Critic REVISE(MEDIUM 5, LOW 6) 반영 — 영향 단계 1·2·3. 반례는 모두 Node 24로 재현 확인
  - 구멍 조건을 summary·goals·비교 표·0번에도 넣고 concept.test로 검사(Object.prototype[1]도 구멍을 채움)
  - 예제 5를 join만 바꾸는 형태에서 join 바꾸기(첫 줄)와 toString 바꾸기(둘째 줄)로 나눔. "String()·템플릿·요소 변환이 join을 직접 부른다" 모델(5B)을 배제하고, `+ ''`는 valueOf 경로라 예제에서 뺌
  - 예제 1의 둘째 대괄호를 `[undefined, null, 0, false]`로 넓혀 "거짓 같은 값은 빈 문자열" 모델(1C)을 배제
  - 금지 패턴 범위를 절 단위로 못박음, "요소 n개" → length 기준, "구분자는 undefined일 때만 쉼표" → "기본값 쉼표는 undefined일 때만", 로드맵 항목 배치를 0번에 나열, 브라우저 확인에 다크 모드·키보드, 비교 표 칸 평가 식 지정
- 2026-12-14 (리뷰 High): 구분자가 "구멍·null 자리마다" 붙는다는 표현(인덱스 0의 null·구멍 앞에는 구분자가 없음: `[null, 1].join('-')` → `-1`, `[,].join('-')` → 빈 문자열)을 "요소와 상관없이 length − 1개"로(도입·축 2·퀴즈 2 설명), 예제 5 제목의 "요소 변환은 toString을 거친다"를 "배열 요소의 변환"으로(원시 값 요소는 toString 메서드를 부르지 않음), 비교 표 앞 "칸은 모두 실행값"을 실행값·말로 적은 칸·식 없는 칸으로 나눠 씀, goal 3의 조건을 구멍과 Array(3) 모두에 걸리게(Array.prototype[0]이 있으면 `Array(3).join('a')`는 `xaa`), 축 3 "체인의 값도 같은 규칙" 탐침에 null 경우 추가 — 영향 단계 1·2·3
- 2026-12-14 (외부 검토, 사용자 전달): 5건 모두 Node 24로 재현 후 반영 — 영향 단계 1·2·3
  - 중간: "배열 요소"가 "요소가 배열"(요약·목표 4·축 4 제목·예제 3·5 제목·퀴즈 3 설명·모델 3B)과 "배열 안의 요소"(비교 표 열) 두 뜻 → 앞의 뜻은 "요소가 배열이면", 표 열은 "join의 요소일 때"로. concept.test에 "배열 요소" 금지 단언 추가
  - 중간: 순환 배열 단순화에 Node 24 실측(`[1]`에 자기 자신을 넣은 배열의 join()과 String()이 '1,')과 "명세와 엔진이 다른 지점"을 함께 적음(탐침 추가)
  - 낮음: join이 함수가 아닐 때 부르는 것은 내장 %Object.prototype.toString%(프로퍼티를 바꿔도 [object Array], 탐침), 모든 경로가 Symbol.toPrimitive를 먼저 찾음(단순화 3, 탐침 `P P P P 1,2`), `+`의 "다른 메서드" → valueOf(본문 한 문장·단순화 2, 금지 패턴은 그 한 문장만 예외), ToString과 메서드 toString 구분 문장(축 1 첫 등장)
  - 계획의 "본문에 valueOf 금지" 원칙은 사용자 요청으로 `+` 문장 하나만 예외

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### null-undefined.js → `,,1 null undefined` / `[] [--0-false]`
```js
const parts = [null, undefined, 1];
console.log(parts.join(), String(null), String(undefined));
console.log('[' + [null].toString() + ']', '[' + [undefined, null, 0, false].join('-') + ']');
```
### holes.js → `2 -1 1,,3` / `[aa]`
```js
const gap = [, 1];
console.log(gap.length, gap.join('-'), [1, , 3].join());
console.log('[' + Array(3).join('a') + ']');
```
### nested.js → `1,2,3 1-2,3` / `[] [object Object]`
```js
const nested = [1, [2, [3]]];
console.log(nested.join(), nested.join('-'));
console.log('[' + [[]].toString() + ']', [{}].join());
```
### separator.js → `1,2 1,2` / `1null2 12`
```js
const pair = [1, 2];
console.log(pair.join(), pair.join(undefined));
console.log(pair.join(null), pair.join(''));
```
### to-string.js → `J J J` / `T T T 1,2`
```js
const list = [1, 2];
list.join = function () {
  return 'J';
};
console.log(list.toString(), String(list), `${list}`);
const other = [1, 2];
other.toString = function () {
  return 'T';
};
console.log(String(other), `${other}`, [other].join('-'), other.join());
```

### 오답 모델(같은 줄 안 치환, 치환 대상은 각 1회, 원본 `aj/models.js`)
- 1A "join은 요소마다 String()을 부른다": 2행 `parts.join()`, 3행 `[null].toString()`·`[undefined, null, 0, false].join('-')` 앞에 `.map(String)` → `null,undefined,1 null undefined / [null] [undefined-null-0-false]`
- 1B "null·undefined 요소는 구분자째 빠진다": 같은 세 곳에 `.filter((v) => v != null)` → `1 null undefined / [] [0-false]`
- 1C "거짓 같은 값은 모두 빈 문자열이 된다": 같은 세 곳에 `.map((v) => (v ? v : ''))` → `,,1 null undefined / [] [---]`
- 2A "구멍은 건너뛴다": 2행 `gap.join('-')`·`[1, , 3].join()`, 3행 `Array(3).join('a')`에 `.filter(() => true)` → `2 1 1,3 / []`
- 2B "구멍은 undefined라 'undefined'로 쓴다": 같은 세 곳을 `Array.from(…, String).join(…)` → `2 undefined-1 1,undefined,3 / [undefinedaundefinedaundefined]`
- 3A "중첩 배열은 바깥 구분자로 끝까지 펼쳐진다": 2행 `nested.join('-')`→`nested.flat(Infinity).join('-')` → `1,2,3 1-2-3 / [] [object Object]`
- 3B "배열 요소는 대괄호째 쓴다": 2행 두 join과 3행 `[[]].toString()`에 배열이면 JSON 표기 → `1,[2,[3]] 1-[2,[3]] / [[]] [object Object]`
- 4A "구분자도 null·undefined면 빈 문자열": 2행 `pair.join(undefined)`·3행 `pair.join(null)` → `pair.join('')` → `1,2 12 / 12 12`
- 4B "구분자는 String(구분자)라 undefined는 'undefined'": 2행 `pair.join(undefined)`→`pair.join(String(undefined))` → `1,2 1undefined2 / 1null2 12`
- 5A "toString은 join을 찾지 않고 따로 요소를 잇는다": 2행 `list.join = function () {`→`list.joined = function () {` → `1,2 1,2 1,2 / T T T 1,2`
- 5B "String()·템플릿·요소 변환은 toString 없이 join을 직접 부른다": 10행의 `String(other)`, `` `${other}` ``, `[other].join('-')`를 각각 `other.join()`, `` `${other.join()}` ``, `[other.join()].join('-')`로 → `J J J / 1,2 1,2 1,2 1,2`

### 퀴즈(정답 위치 3·0·1·2·0)
- 예제 1: ['null,undefined,1 null undefined / [null] [undefined-null-0-false]'(1A), '1 null undefined / [] [0-false]'(1B), ',,1 null undefined / [] [---]'(1C), ',,1 null undefined / [] [--0-false]'(정답)]
- 예제 2: ['2 -1 1,,3 / [aa]'(정답), '2 1 1,3 / []'(2A), '2 undefined-1 1,undefined,3 / [undefinedaundefinedaundefined]'(2B)]
- 예제 3: ['1,2,3 1-2-3 / [] [object Object]'(3A), '1,2,3 1-2,3 / [] [object Object]'(정답), '1,[2,[3]] 1-[2,[3]] / [[]] [object Object]'(3B)]
- 예제 4: ['1,2 12 / 12 12'(4A), '1,2 1undefined2 / 1null2 12'(4B), '1,2 1,2 / 1null2 12'(정답)]
- 예제 5: ['J J J / T T T 1,2'(정답), '1,2 1,2 1,2 / T T T 1,2'(5A), 'J J J / 1,2 1,2 1,2 1,2'(5B)]

## 구현 진행

- baseline (2026-12-14, `c993f68`): lint·format:check·typecheck 통과 / npm test 229 파일·9583 테스트 통과 / test:build·e2e는 직전 커밋(c993f68)에서 통과
- 작업 전 미커밋: 없음(이 계획 문서만 untracked)
- [x] 1. 예제·메타·표 — 예제 5개 원본과 `cmp` 일치, summary 152자·'객체' 없음, examples.test 5 통과
- [x] 2. 본문 — 메인 검토 후 1문장 수정(축 3 "체인에 그 인덱스가 있으면 … 문자열로 바뀝니다" → "다른 요소와 같은 규칙으로 쓰입니다": 체인의 값이 null·undefined면 문자열로 바뀌지 않음). 서브에이전트 차이 2건 수용: 결과와 이유 절 금지 패턴은 표 JSX(rows.map) 밖 산문에만 적용, "기본값 쉼표…" 문구는 축 5 제목에 둠
- [x] 3. concept.test — 60개 통과(오답 모델 11, 탐침, 비교 표 칸 식 실행, 금지 패턴, 연결 단언)
- [x] 4. 순위·등록 — navigation "학습 순서 N / M" 89개를 HEAD와 스크립트 대조(N≤53 그대로, N≥54 +1, 새 54 하나), '객체' 배열 11개 +1·25개 유지, `/ 115` 등 0건(grep). 전체 테스트는 단계 6에서
- [x] 5. 연결 — to-primitive meta 93 문장이 계획 작업 5와 글자 그대로, related 끝에 array-join(diff 확인), to-primitive concept.test는 고정값 없음
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과 / npm test 230 파일·9661 통과 / test:build 890 통과 / e2e navigation 16·새 페이지 관련 8 통과 / 브라우저(dev 재시작): 학습 순서 54 / 116, 이전 array-method-pitfalls·다음 array-higher-order-functions, 비교 표·결과 표 5행 백틱 없음, 예제 3 퀴즈 오답 피드백, 375px scrollWidth 375(비교 표만 영역 안 가로 스크롤), 다크 모드 표 글자색 적용, 표 영역 tabIndex 0, 현재 로드 4xx·5xx 0(콘솔의 500 4건은 서버 재시작 중 실패한 첫 이동의 기록, 서버 로그 오류 없음)
- 리뷰 1차(sub agent 2: 정확성·요구사항 Opus, 엣지 케이스·테스트 Sonnet): High 5 (수정, 단계 1·2·3) · Medium 1 · Low 5 (보고) → 메인 재리뷰 통과, 전체 검증 재실행 통과(npm test 230·9661, test:build 890, e2e 16·8)
  - Medium: `concept.test.ts` 결과와 이유 ○× 단언이 모델 문장 단위가 아니라 절 단위 toContain이라 같은 표시 쌍(3A/3B, 4A/4B, 5A/5B)의 표시·출력 맞바뀜을 못 잡음
  - Low: `content.mdx:23·113`·`tables.ts` 결과 표 제목의 "구멍도 빈 문자열" 조건 생략(본문에 조건 있음) / `content.mdx:87`·단순화 2의 "+만 다른 경로" 대비가 Symbol.toPrimitive(뒤 순서 심벌)를 언급하지 않음 / 축 3의 Get 메커니즘(체인 값 읽기)은 예제가 아니라 탐침으로만 보임 / `concept.test.ts` JSX 머리글 홑따옴표 단언이 0건이어도 통과(다른 단언이 머리글을 고정) / `matrixOf`가 정답 줄 수만큼만 비교(현재 모델은 줄 수 같음)
  - 마무리 때: 로드맵 12 문서 3번 행 대기→완료, reviewedAt
- 외부 검토 반영(2026-12-14): 중간 2·낮음 3 수정 → 재검증 npm test 230·9662, test:build 890, e2e 16·8 통과
- 승인 시점 상태(2026-12-14): 수정 9(ConceptPager.test.tsx, to-primitive meta, app/lib/concepts.test.ts, docs/content-guide.md, tests/build/build-output.test.ts, tests/e2e a11y·helpers·navigation·responsive) +167 −109, 신규 app/concepts/array-join/(11 파일)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 5, 퀴즈 5, 결과 표 5행·비교 표 5행, 흔한 오해 4, 오답 모델 11, to-primitive 연결, 순위 +1). 서브에이전트 차이 2건(결과와 이유 절 금지 패턴은 표 JSX 밖 산문에만, "기본값 쉼표…" 문구는 축 5 제목에)을 수용했다.
- 달라진 점(변경 이력): 리뷰 High로 구분자 개수 표현·예제 5 제목·비교 표 안내·goal 3·축 3 탐침을, 사용자 검토로 "배열 요소"의 두 뜻(요소가 배열이면 / join의 요소일 때), 순환 배열의 Node 24 결과, 내장 %Object.prototype.toString%, Symbol.toPrimitive, `+`의 valueOf(본문 한 문장 예외), ToString과 toString 구분을 반영했다.

### 코드 리뷰
- 리뷰 1차 High 5 수정, 사용자 외부 검토 중간 2·낮음 3 반영. Medium 1(○× 단언이 절 단위라 같은 표시 쌍의 맞바뀜을 못 잡음)·Low 5는 그대로 둠(사용자 승인).

### 후속 작업
- [ ] (선택) concept.test 결과와 이유 ○× 단언을 모델 문장 단위로 강화, 결과 표·예제 2 제목의 구멍 조건
- [ ] (선택) array-like-objects 31행·to-primitive 본문 28행·array-method-pitfalls meta 109행에 새 페이지 링크
- [ ] 로드맵 12의 4번 정규식 전방·후방 탐색(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰 High 다섯 건을 사용자 논의 없이 수정 — "구멍·null 자리마다 구분자"는 인덱스 0 앞에는 구분자가 없어 틀린 모델(`[null, 1].join('-')` → `-1`)이라 "요소와 상관없이 length − 1개"로, "요소 변환은 toString을 거친다"는 원시 값 요소(숫자)가 toString 메서드를 부르지 않아 범위를 좁혔고, 비교 표의 "모두 실행값"·goal 3 조건 범위·축 3 null 탐침도 고쳤다(`content.mdx` 축 1~3, `tables.ts`).
- [Claude 판단] 축 3의 "체인에 그 인덱스가 있으면 그 값이 문자열로 바뀝니다"를 "다른 요소와 같은 규칙으로 쓰입니다"로 고침 — 체인의 값이 null·undefined면 문자열로 바뀌지 않고 빈 문자열(`0,,2`).
- [무검토 승인] 예제 5를 join 바꾸기(첫 줄)와 toString 바꾸기(둘째 줄)로 나눔 — join만 바꾸면 "String()·템플릿·요소 변환이 join을 직접 부른다" 모델(5B)도 `J`를 내서 배제하지 못한다. 둘째 줄 `T T T 1,2`가 그 모델을 배제한다.
- [무검토 승인] `+ ''`를 예제에서 빼고 `+`로 배열 더하기를 객체를 원시 값으로 개념에 넘김 — `+`는 toString보다 valueOf를 먼저 찾는 다른 경로라 `a.valueOf`를 바꾸면 String·템플릿은 `1,2`인데 `a + ''`만 `V`다.
- [무검토 승인] 예제 1의 둘째 대괄호를 `[undefined, null, 0, false]`로 — `[null, undefined, 1]`만으로는 "거짓 같은 값은 빈 문자열" 모델(1C)도 `,,1`을 내서 배제하지 못한다.
- [무검토 승인] 주소 `array-join`, 심벌 요소·join이 함수가 아닐 때는 단순화 목록에만(뒤 순서 개념).
- 사용자 검토 반영: "배열 요소"를 "요소가 배열이면"과 "join의 요소일 때"로 나눔, 순환 배열의 Node 24 결과('1,')와 명세 차이, 내장 %Object.prototype.toString%, 모든 경로의 Symbol.toPrimitive 우선, `+`의 valueOf, ToString(추상 연산)과 toString(메서드) 구분.

#### 배경지식
- join(ES2026, 초안은 반복을 JoinIndexedProperties로 분리): 구분자가 undefined면 ",", 아니면 ToString(구분자). k = 0부터 length − 1까지 k > 0이면 구분자를 붙이고, Get으로 읽은 element가 "neither undefined nor null"일 때만 ToString(element)를 붙인다. Get이라 구멍은 프로토타입 체인을 찾는다.
- Array.prototype.toString: Get(array, "join")이 함수면 부르고, 아니면 내장 %Object.prototype.toString%.
- ToString(추상 연산): null → "null", undefined → "undefined", Symbol → TypeError, 객체 → ToPrimitive(string) 뒤 ToString. 배열은 Symbol.toPrimitive가 없으면 toString이 쓰여 join 결과가 된다(과정은 객체를 원시 값으로).
- `+`는 ToPrimitive default 힌트라 valueOf를 먼저 찾고, 배열의 valueOf가 배열 자신이라 결국 toString에 닿는다.

#### 확인 질문
1. `[null, undefined, 1].join()`은 `',,1'`인데 `String(null)`은 `'null'`이다. 같은 null이 왜 다르게 되나?
   <details><summary>답</summary>join은 element가 undefined나 null이면 ToString을 부르지 않고 아무것도 이어 붙이지 않는다("If element is neither undefined nor null, then"). String(null)은 ToString(null) = "null". 구분자는 요소와 상관없이 length − 1개라 쉼표 둘이 남는다(`content.mdx` 축 1·2, 예제 1).</details>
2. 예제 5에서 join만 바꾸는 줄로는 무엇을 배제하지 못해서 toString을 바꾸는 줄을 더했나?
   <details><summary>답</summary>"String()·템플릿·요소 변환이 toString 없이 join을 직접 부른다" 모델(5B). 이 모델도 join을 바꾸면 J를 낸다. toString을 바꾸면 실제로는 String·템플릿·`[other].join('-')`이 T이고 `other.join()`만 1,2이며, 5B 모델은 모두 1,2다(계획 변경 이력, concept.test 오답 모델).</details>
3. `[1, [2, [3]]].join('-')`이 `'1-2-3'`이 아니라 `'1-2,3'`인 이유는? 안쪽 쉼표는 어디서 오나?
   <details><summary>답</summary>요소가 배열이면 ToString이 그 배열을 원시 값으로 바꾸고, 배열은 toString → 인수 없이 부른 join이라 기본값 쉼표로 잇는다. 바깥 구분자는 바깥 join에만 쓰인다(축 4, 예제 3, 모델 3A).</details>
4. 비교 표의 구멍 행에 "프로토타입 체인에 그 인덱스가 없을 때" 조건이 붙는 이유는? 조건이 깨지면 무엇이 달라지나?
   <details><summary>답</summary>join은 HasProperty 없이 Get으로 읽어 구멍이면 프로토타입 체인을 찾는다. `Array.prototype[1] = 'P'`이면 `[0, , 2].join()`은 `0,P,2`, `Array.prototype[0]`이 있으면 `Array(3).join('a')`는 `xaa`다(축 3, concept.test 탐침).</details>
5. 배열을 `String(arr)`로 바꿀 때와 `arr + ''`로 바꿀 때 결과가 달라질 수 있는 경우는?
   <details><summary>답</summary>배열에 valueOf를 정의하면 `+`는 toString보다 valueOf를 먼저 찾아 그 값을 쓰고, String·템플릿은 toString을 쓴다(`V` vs `1,2`). Symbol.toPrimitive를 정의하면 둘 다 그것을 먼저 쓴다(단순화 2·3, concept.test 탐침).</details>
