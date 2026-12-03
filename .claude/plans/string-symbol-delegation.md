# 문자열 메서드의 심벌 위임(string-symbol-delegation) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-03
- 기준: `main` @ `d37c71c`

## 0. 요약
- 목적: "문자열 메서드의 심벌 위임: 'abc'.startsWith(/a/)는 왜 TypeError일까" 페이지 `string-symbol-delegation`을 추가한다(order 317, 학습 순서 65번째/95, ecmascript, category objects). replace·replaceAll·split·search·match가 인수의 Symbol.replace 같은 메서드를 찾아 일을 넘기는 것(GetMethod → Call), startsWith·endsWith·includes가 IsRegExp로 정규식을 거부하는 것, IsRegExp가 [[RegExpMatcher]]보다 Symbol.match를 먼저 보는 것을 설명한다.
- 범위: 새 개념 폴더(ecmascript 예제 7개, 퀴즈 7개, 결과 표 7행, 메서드별 정리표 1개, 흔한 오해 3개, 시뮬레이터 없음), 연결 4개 페이지(string-replace-split meta 3곳+본문 2곳, regexp-lastindex·match-all·symbol meta. string-replace-split meta.ts:86의 과한 일반화 수정 포함), 65번째 이후 순위 +1과 e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: ES2026판과 V8의 원시 값 인수 처리 차이를 예제가 밟는 것, IsRegExp 단계 순서처럼 출력으로 구별되지 않는 주장을 예제 증거처럼 쓰는 것, 위임된 메서드가 받는 첫 인수를 "문자열"로 일반화하는 것, 순위·이웃 링크 고정 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회(Architect REVISE: MEDIUM 4·LOW 6, Critic REVISE: MEDIUM 7·LOW 5 → summary 159자로, 예제 2에 null 줄, Q1~Q7 오답 모델을 코드 수준으로 고정, JSON.stringify 장 순서 문장·related json, simplifications 3의 search 범위 분리, 판 차이 한 문장, string-replace-split meta.ts:86·94·content.mdx:359 연결, 도입 인과를 "인수를 문자열로 바꾸기 전에"로, h3 2 "명세 단계상"·ToBoolean, h3 3 탐침, navigation 이웃 href·95/95 완료 조건, console 문장, Note 번호 금지, 계획 문서·로드맵 행. 수정이 문구·예제 한 줄·검사 범위에 그쳐 2차 검토는 생략)
- 미확정: 없음(2026-12-03 사용자 결정: replaceAll만 포함(matchAll의 객체 경로는 matchAll 페이지 단순화 목록 그대로), 판 차이는 simplifications 한 문장). 보고 시 확인: string-replace-split meta.ts:86 문장 수정

## 1. 요구사항
- 로드맵 8 2번(`.claude/plans/concept-roadmap-extras-8.md`)의 주장을 실행 결과로 보인다.
  - startsWith·includes(·endsWith)에 정규식을 주면 TypeError. indexOf는 IsRegExp 검사가 없어 ToString('/a/')으로 찾는다.
  - IsRegExp: 객체가 아니면 false → Symbol.match를 Get해 undefined가 아니면 ToBoolean → 아니면 [[RegExpMatcher]] 유무. 실제 정규식은 RegExp.prototype[Symbol.match](함수, 참 같은 값)를 상속해 명세 단계상 Symbol.match 단계에서 true가 된다(슬롯 단계도 true라 출력으로는 구별되지 않음 — "명세 단계상"으로 표시). Symbol.match를 false나 null로 바꾼 정규식은 통과(ToString → '/a/'. null은 GetMethod와 달리 "없음"이 아니라 ToBoolean으로 false), undefined로 바꾼 정규식만 슬롯 단계로 넘어가 다시 TypeError, Symbol.match가 true인 일반 객체도 TypeError.
  - replace·replaceAll·split·search·match: 인수가 객체이면 GetMethod(인수, @@replace 등)로 메서드를 찾아 Call(메서드, 인수, « this 값, … »). 정규식이 아닌 일반 객체도 받는다. 메서드가 없으면(undefined) replace·replaceAll·split은 ToString으로 글자 그대로, search·match는 RegExpCreate로 정규식을 만들어 그 정규식의 심벌 메서드를 Invoke.
  - 정규식의 동작도 이 경로를 지난다: RegExp.prototype[Symbol.replace]가 일한다. 자기 프로퍼티로 덮으면 그 함수가, undefined로 덮으면 ToString('/b/') 글자 그대로 찾기가 된다.
  - replaceAll은 IsRegExp가 true일 때만 g 검사를 한다. Symbol.match를 false로 바꾼 g 없는 정규식은 g 검사를 건너뛰고 RegExp.prototype[Symbol.replace]에 넘겨져 첫 번째만 바뀐다('aa' → 'ba').
  - startsWith 등이 정규식을 거부하는 이유는 명세 Note가 "앞으로의 판에서 정규식 인수를 받는 확장을 정의할 수 있도록"이라고 밝힌 것만 쓴다(비규범 Note의 설명이라고 표시).
- 유지해야 하는 기존 동작: 다른 페이지 예제·expectedOutput·reviewedAt 불변. 연결은 문장 일부와 related만.
- 제외 범위: matchAll의 객체 경로(matchAll 페이지 simplifications 그대로), RegExp.prototype[@@replace]·[@@split] 내부(lastIndex, species), RegExp 생성자의 IsRegExp 사용, 원시 값 인수의 프로토타입에 심벌 메서드를 두는 경우(판 차이), Symbol.match 외 거짓 같은 값 목록, 메서드를 다른 this로 부르는 generic 호출.

## 2. 사실과 추정
### 사실
- 실행(Node v24.22.3, 실행기와 같은 `runInNewContext` + `util.format`, `scratchpad/sym/runex.js`, `'use strict';\n` 접두 비교 차이 없음):
  - 1 reject-regexp `['TypeError','TypeError','1 -1']`, 2 is-regexp `['false true','TypeError','true','TypeError']`(검토 후 null 줄 추가), 3 replace-method `['X:abc:z X:a-a:z','azc']`, 4 other-methods `['["split","a-b",2]','42 match:abc']`, 5 regexp-own `['function azc','own','abc azc']`, 6 string-pattern `['0 1','["a","c"] a!c','SyntaxError']`, 7 replaceall-no-g `['TypeError','ba']`.
  - 그 밖: `'a'.endsWith(/a/)` TypeError, `'a'.replace(o,'b')`에서 메서드의 this === o, `[Symbol.replace]: null`이면 GetMethod가 undefined로 다뤄 ToString 경로, `[Symbol.replace]: 1`이면 TypeError, `'aXa'.replaceAll({[Symbol.replace]…})` 위임, `'a+b'.match('+')` SyntaxError.
  - 판 차이: `String.prototype[Symbol.split] = …; 'a-b'.split('-')`가 Node에서 "hijacked"(예전 판 동작), `Number.prototype[Symbol.search]`도 `'a1'.search(1)`에서 불림.
- 명세:
  - 초안(`scratchpad/spec.html`)·ES2026: replace·replaceAll·split·search·match·matchAll 모두 "If <인수> is an Object, then … GetMethod(…, %Symbol.xxx%)". ES2024·ES2025(`scratchpad/sym/es2025.html`)는 "is neither undefined nor null". 매개변수 이름도 판마다 다름(regexp / regexpOrPattern) → 본문에 매개변수 이름 쓰지 않음.
  - IsRegExp(7.2.6): 객체 아님 → false; matcher = ? Get(arg, %Symbol.match%); undefined 아니면 ToBoolean(matcher); [[RegExpMatcher]] 있으면 true; false. 호출하는 알고리즘: startsWith·endsWith·includes·matchAll·replaceAll·RegExp(pattern, flags). RegExp.prototype[%Symbol.match%] 절의 Note: "The %Symbol.match% property is used by the IsRegExp abstract operation to identify objects that have the basic behaviour of regular expressions." (RegExp String Iterator 표의 언급은 슬롯 설명일 뿐 호출 아님)
  - startsWith·endsWith·includes의 Note(번호는 판마다 다름: 초안 startsWith Note 1, ES2026 셋 다 Note 2 → 본문·references에 Note 번호를 쓰지 않음): "Throwing an exception if the first argument is a RegExp is specified in order to allow future editions to define extensions that allow such argument values." (emu-note → 비규범)
  - startsWith 단계 순서: RequireObjectCoercible(this) → ToString(this) → IsRegExp(인수) → ToString(인수). 즉 검사는 "인수를 문자열로 바꾸기 전에" 일어난다("받자마자"가 아님).
  - replace: Call(replacer, searchValue, « thisValue, replaceValue »). split: Call(splitter, separator, « thisValue, substringLimit »). search·match: Call(…, « thisValue »), 없으면 RegExpCreate(…, undefined) 후 Invoke(regexp, %Symbol.search%/%Symbol.match%, « string »). thisValue는 ToString 전 값.
  - replaceAll: 객체이면 IsRegExp → true면 flags Get, g 없으면 TypeError → GetMethod(@@replace) → 있으면 Call.
  - 앵커 존재 확인: sec-isregexp, sec-getmethod, sec-well-known-symbols, sec-regexpcreate, sec-regexp.prototype-%symbol.replace%, sec-regexp.prototype-%symbol.match%, sec-string.prototype.{startswith,endswith,includes,replace,replaceall,split,search,match,indexof}. MDN ko String/startsWith·Symbol/replace·Symbol/match·Symbol/split·Symbol/search·String/search 200.
- 기존 페이지:
  - string-replace-split meta.ts:86 "문자열도 정규식도 아닌 첫 인수와 함수가 아닌 치환값은 문자열로 바뀐 뒤 같은 규칙을 따릅니다." — Symbol.replace·Symbol.split 메서드를 가진 일반 값은 문자열로 바뀌지 않고 위임되므로(새 예제 3·4) 과한 일반화다. meta.ts:94 "search와 match는 다루지 않습니다.", content.mdx:359 Callout "(그리고 이 페이지에서 다루지 않는 `match`, `search`)"도 새 페이지가 다루는 하위 주제(심벌 위임, 문자열 인수를 정규식으로 만듦)를 가리킨다.
  - match-all meta.ts:98 "예제의 JSON.stringify는 출력 확인용이며 JSON 개념에서 다룹니다."·:99 console 호스트 API 문장·related 'json' — 장 순서 선례(json order 420 > 317).
  - string-replace-split(295) content.mdx:11 "첫 인수가 정규식 객체일 때 `replace`와 `split`이 그 객체에 일을 넘기는 방식(`Symbol.replace`, `Symbol.split`)은 별도 개념이라 이 페이지에서 다루지 않습니다." meta.ts:89 "replace·replaceAll·split이 Symbol.replace·Symbol.split 메서드를 가진 객체(정규식 등)에 일을 넘기는 방식과, 인수가 정규식인지 판정하는 IsRegExp가 먼저 Symbol.match를 확인한다는 점은 별도 개념이라 다루지 않습니다." content.mdx:17 g·y 없는 정규식 replace는 첫 매치만(예제 7의 'ba' 설명에서 링크), :38 replaceAll의 g TypeError(예제 7 첫 줄에서 링크), meta.ts:97 try…catch 문구 선례.
  - regexp-lastindex(280) meta.ts:97 "replace·split·search와 match가 심벌 메서드를 거쳐 정규 표현식 쪽 검색을 부르는 방식은 별도 개념이라 다루지 않습니다."
  - match-all(315) meta.ts:93 "match와 search가 심벌 메서드에 일을 넘기는 방식은 다루지 않습니다." meta.ts:92(matchAll 객체 경로)는 그대로.
  - symbol(300) meta.ts:107 "…다른 생성자의 Symbol.species와 Symbol.match 같은 다른 well-known 심벌은 이름만 언급하고 다루지 않습니다." content.mdx:63-69 well-known 심벌은 알고리즘의 확장 지점(extension point)이 되는 프로퍼티 키.
  - to-primitive(305)·iterable-for-of(310): 같은 "well-known 심벌 메서드를 찾아 부르는" 패턴(ToPrimitive의 Symbol.toPrimitive, Symbol.iterator) — 본문 한 문장 비교 링크.
  - search·match에 문자열을 주는 경우는 어느 페이지도 다루지 않음(grep `\.search\(|\.match\('` 0건).
- 순위: order 317 → 65번째/95(match-all 64 다음, spread-destructuring 65→66). 고칠 곳: `app/lib/concepts.test.ts:104,111-112`(94→95, hoisting position 19 그대로), `app/components/concept/ConceptPager.test.tsx:18,28`, `tests/e2e/navigation.spec.ts`(카드·article 94→95, '95번째', '/ 94'→'/ 95', 학습 순서 N≥65는 N+1, '객체' 검색 순위 배열 중 65 이상 6개(65,66,79,80,88,91) +1, match-all과 spread-destructuring 사이 새 블록, match-all 블록의 다음 개념 href(:678-681)와 spread-destructuring 블록의 이전 개념 href(:688-691)를 새 slug로), `tests/e2e/responsive.spec.ts:2108`(94→95) + `${PATH}: 가로 스크롤이 없다` 케이스, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md` 목록.
- '객체' 검색은 title·summary·tags를 본다 → 셋에 '객체'를 쓰지 않는다.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈(number-string-conversion 구조). 동작 원리 h3: (1) 정규식을 거부하는 메서드(IsRegExp 호출, Note의 이유) (2) IsRegExp는 Symbol.match를 먼저 본다 (3) 심벌 메서드에 일을 넘기는 메서드(GetMethod → Call, 받는 인수와 this) (4) 정규식도 같은 경로를 지난다(RegExp.prototype의 다섯 심벌 메서드 중 네 개, matchAll은 링크) (5) 메서드가 없을 때: 글자 그대로 vs 정규식으로 만들기 (6) replaceAll은 두 규칙을 함께 쓴다 (7) 메서드별 정리표 (8) 이 페이지가 다루지 않는 것. 명세 단계 번호·매개변수 이름은 쓰지 않는다.
- 예제의 try 블록은 결과를 console.log로 찍어 "던지지 않는 모델"의 출력이 보이게 한다.
- 틀린 모델은 예제 원문을 모델대로 바꾼 코드로 실행해 퀴즈 오답과 결과와 이유의 "모델이라면" 문장을 만든다(concept.test에서 재계산). 오류로 멈추는 모델은 "(N번 줄에서 TypeError로 멈춤)" 표기.
- 원시 값 인수에 심벌 메서드를 붙이는 예제는 쓰지 않는다(판 차이). simplifications에 한 문장.
- 버린 대안: 시뮬레이터(로드맵 결정), matchAll 객체 경로(사용자 결정), 식 평가 정리표(예제가 같은 식을 이미 보임 — 정리표는 규칙표로 하고 행마다 concept.test 탐침), 원시 값 프로토타입 예제(V8이 ES2026과 다름).

## 4. 변경 파일
- 추가: `app/concepts/string-symbol-delegation/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples/*.js 7개)
- 수정(연결): string-replace-split meta.ts:86·89·94·content.mdx:11·359, regexp-lastindex meta.ts:97, match-all meta.ts:93, symbol meta.ts:107, 각 related
- 수정(순위·등록): 2절 순위 목록
- 수정(계획): 이 계획 문서(구현 진행), `.claude/plans/concept-roadmap-extras-8.md` 2번 행 상태(finalize 때)
- 변경하지 않음: 공통 코드, 연결 페이지 예제·reviewedAt, to-primitive·iterable-for-of·error-handling(링크 대상)

## 5. 위험 요소
- 판 차이 → 예제 인수는 정규식·일반 객체·문자열 리터럴만, 문자열 인수일 때 String.prototype 등을 건드리지 않음. concept.test에서 예제 파일에 `String.prototype`·`Number.prototype` 문자열 0회 — 작업 1·4
- IsRegExp 단계 귀속 오류 → h3 2 문구 고정("명세 단계상 실제 정규식은 RegExp.prototype에서 상속한 Symbol.match가 참 같은 값이라 Symbol.match 단계에서 true가 된다. 슬롯은 Symbol.match가 undefined일 때만 본다"). 원인은 '함수'가 아니라 ToBoolean(fake의 true가 반례). 증거 범위: 3번 줄(false면 슬롯이 있어도 통과)이 "Symbol.match를 먼저 본다", noMatch 줄이 "undefined면 슬롯으로 넘어간다", nul 줄이 "null은 undefined와 다르다(GetMethod식 모델 배제)"를 보인다. 보통 정규식이 어느 단계에서 true가 되는지는 출력으로 구별되지 않으므로 증거라고 쓰지 않는다 — 작업 2·3
- 위임된 메서드의 첫 인수 일반화 → "메서드를 부른 this 값(예제에서는 문자열)"으로 쓰고 "문자열을 넘긴다"고 단정하지 않음 — 작업 2
- Note를 규범처럼 쓰기 → "명세 Note(설명용)가 밝힌 이유"로 — 작업 2
- "정규식만 위임한다"/"instanceof RegExp로 판정" 모델 → 예제 3·4(일반 객체 위임), 예제 5(정규식도 자기 프로퍼티 우선, undefined면 글자 그대로) — 작업 3
- search·match 문자열 인수가 정규식 패턴 → 예제 6, 'a+b' SyntaxError — 작업 3
- MDX: 정리표 칸의 `{`·`/`, 퀴즈 explanation의 큰따옴표·백슬래시 → 칸은 JSX 문자열, explanation 제약 검사 — 작업 3·4
- 도입 첫 문단 `**`·`_`·`*` → 고정 문구 — 작업 2
- 순위 누락 → grep 완료 조건 + `학습 순서 95 / 95`(ConceptPager.test.tsx:28)·`position toBe(95)`(concepts.test.ts:111) 존재 확인 + navigation 이웃 href 2곳 — 작업 5
- 장 순서(JSON.stringify는 json 420, try…catch는 error-handling 470) → simplifications 문장과 related — 작업 1
- 연결 페이지 문장 교체로 기존 서술이 틀어짐 → string-replace-split meta.ts:86은 조건만 좁히고 나머지 문장(치환값 생략, split undefined)은 그대로 — 작업 6
- '객체' 검색 개수 → title·summary·tags에 '객체' 없음 단언 — 작업 4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`, e2e `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "string-symbol-delegation|문자열 메서드의 심벌 위임|홈 학습 순서 보기"`.
- 브라우저(dev 재시작 후 `/concepts/string-symbol-delegation`): (1) '학습 순서 65 / 95', 이전 match-all·다음 spread-destructuring (2) 정리표 7행·결과 표 7행, region 2개 (3) 퀴즈 하나 오답·정답 피드백 (4) 375px scrollWidth 375 (5) 콘솔 오류 0 (6) string-replace-split 본문 11행·Callout 링크가 새 페이지로 이동, match-all의 '다음 개념'이 새 페이지.

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 7개와 meta
- 예제(글자 그대로, `scratchpad/sym/ex/`와 같음):
```js
// 1. reject-regexp.js — ['TypeError', 'TypeError', '1 -1']
try { console.log('abc'.startsWith(/a/)); } catch (e) { console.log(e.name); }
try { console.log('abc'.includes(/b/)); } catch (e) { console.log(e.name); }
console.log('x/a/'.indexOf(/a/), 'abc'.indexOf(/a/));
// 2. is-regexp.js — ['false true', 'TypeError', 'true', 'TypeError']
var re = /a/;
re[Symbol.match] = false;
console.log('abc'.startsWith(re), '/a/'.startsWith(re));
var noMatch = /a/;
noMatch[Symbol.match] = undefined;
try { console.log('abc'.startsWith(noMatch)); } catch (e) { console.log(e.name); }
var nul = /a/;
nul[Symbol.match] = null;
try { console.log('/a/'.startsWith(nul)); } catch (e) { console.log(e.name); }
var fake = { [Symbol.match]: true, toString() { return 'a'; } };
try { console.log('abc'.startsWith(fake)); } catch (e) { console.log(e.name); }
// 3. replace-method.js — ['X:abc:z X:a-a:z', 'azc']
var replacer = {
  [Symbol.replace](str, rep) {
    return 'X:' + str + ':' + rep;
  },
};
console.log('abc'.replace(replacer, 'z'), 'a-a'.replaceAll(replacer, 'z'));
console.log('abc'.replace({ toString() { return 'b'; } }, 'z'));
// 4. other-methods.js — ['["split","a-b",2]', '42 match:abc']
var custom = {
  [Symbol.split](str, limit) { return ['split', str, limit]; },
  [Symbol.search](str) { return 42; },
  [Symbol.match](str) { return 'match:' + str; },
};
console.log(JSON.stringify('a-b'.split(custom, 2)));
console.log('abc'.search(custom), 'abc'.match(custom));
// 5. regexp-own.js — ['function azc', 'own', 'abc azc']
var re = /b/;
console.log(typeof RegExp.prototype[Symbol.replace], 'abc'.replace(re, 'z'));
re[Symbol.replace] = function (str, rep) { return 'own'; };
console.log('abc'.replace(re, 'z'));
re[Symbol.replace] = undefined;
console.log('abc'.replace(re, 'z'), 'a/b/c'.replace(re, 'z'));
// 6. string-pattern.js — ['0 1', '["a","c"] a!c', 'SyntaxError']
console.log('a.c'.search('.'), 'a.c'.indexOf('.'));
console.log(JSON.stringify('a.c'.split('.')), 'a.c'.replace('.', '!'));
try { console.log('a+b'.search('+')); } catch (e) { console.log(e.name); }
// 7. replaceall-no-g.js — ['TypeError', 'ba']
var re = /a/;
try { console.log('aa'.replaceAll(re, 'b')); } catch (e) { console.log(e.name); }
re[Symbol.match] = false;
console.log('aa'.replaceAll(re, 'b'));
```
- meta: slug `string-symbol-delegation`, title `문자열 메서드의 심벌 위임: 'abc'.startsWith(/a/)는 왜 TypeError일까`, category objects, order 317, reviewedAt null.
  - summary(159자, '객체' 없음 — `node -e`로 측정): `replace·split·search·match는 인수의 Symbol.replace 같은 메서드에 일을 넘기고, startsWith·includes는 IsRegExp로 정규식을 거부합니다. IsRegExp가 Symbol.match를 먼저 본다는 것과 메서드가 없을 때의 규칙을 봅니다.`
  - tags('객체' 없음): 심벌 위임, Symbol.replace, Symbol.split, Symbol.search, Symbol.match, IsRegExp, startsWith, includes, endsWith, replaceAll, well-known 심벌, GetMethod, 정규식 판정.
  - goals(백틱 없음): (1) startsWith·endsWith·includes에 정규식을 주면 TypeError인 이유를 IsRegExp로 설명할 수 있다. (2) IsRegExp가 Symbol.match를 먼저 보고 그 값이 undefined일 때만 정규식 내부 슬롯을 본다는 것으로 Symbol.match를 바꾼 정규식과 일반 값의 결과를 예측할 수 있다. (3) replace·replaceAll·split·search·match가 인수의 심벌 메서드를 찾아 부르고, 없으면 replace·replaceAll·split은 글자 그대로, search·match는 정규식으로 만들어 찾는다는 것을 예측할 수 있다.
  - prerequisites: 심벌(symbol), 문자열 replace와 split(string-replace-split), 정규 표현식의 g 플래그(regexp-lastindex). label은 각 페이지 제목 앞부분.
  - related: symbol, string-replace-split, regexp-lastindex, match-all, to-primitive, iterable-for-of, error-handling, json.
  - simplifications(문구 그대로):
    1. `명세의 IsRegExp, GetMethod, Call, RegExpCreate와 String.prototype 메서드의 단계로 설명하며 단계 번호와 매개변수 이름은 쓰지 않습니다.`
    2. (사용자 결정: 한 문장) `ES2025판까지는 replace·replaceAll·split·search·match·matchAll이 undefined와 null이 아닌 모든 인수에서 심벌 메서드를 찾았고(ES2026판부터는 인수가 객체일 때만 찾습니다) 이 페이지 예제를 실행한 Node(V8)는 아직 예전 판처럼 문자열·숫자 인수도 String.prototype·Number.prototype에서 찾지만, 예제는 원시 값의 프로토타입에 심벌 메서드를 두지 않아 두 판의 결과가 같습니다.`
    3. `RegExp.prototype의 Symbol.replace·Symbol.split이 안에서 lastIndex와 플래그를 다루는 방식은 문자열 replace와 split 개념에서, Symbol.match의 g 플래그 동작은 정규 표현식의 g 플래그 개념에서 다루고, Symbol.search 안의 동작과 메서드 안의 생성자 선택(Symbol.species)은 다루지 않습니다. matchAll이 Symbol.matchAll 메서드에 넘기는 경로는 matchAll 개념에서 다룹니다. IsRegExp를 쓰는 RegExp 생성자의 동작은 다루지 않습니다.`
    4. `startsWith·endsWith·includes가 정규식을 거부하는 이유는 명세 Note(설명용)가 밝힌 것만 적었습니다. IsRegExp가 보통 정규식에서 Symbol.match 단계와 내부 슬롯 단계 중 어디서 true가 되는지는 명세 단계로 설명한 것이며 두 단계 모두 true라 출력으로는 구별되지 않습니다.`
    5. `예제의 try…catch는 오류를 보이려는 용도이며 try/catch/finally 개념에서 다룹니다. 위임된 메서드가 받는 첫 인수는 문자열 메서드를 부른 this 값이며 예제에서는 모두 문자열 리터럴입니다. 문자열 메서드를 다른 this로 부르는 경우는 다루지 않습니다.`
    6. `Symbol.match 값이 false·null이 아닌 다른 거짓 같은 값(0, 빈 문자열 등)이어도 IsRegExp는 false입니다. 예제는 false, null, undefined만 씁니다.`
    7. `예제의 JSON.stringify는 출력 확인용이며 JSON 개념에서 다룹니다.`
    8. `예제의 console은 ECMAScript 언어가 아니라 호스트가 제공하는 API입니다.`
  - references: tc39 앵커(2절) 중 본문이 쓰는 것(`%`는 이웃 페이지처럼 `%25`로 인코딩: string-replace-split/meta.ts:119 선례, 라벨에 절·Note 번호 없음), MDN ko 6개 + en-US Symbol/match.
- 완료 조건: examples.test 통과, 예제 7개가 scratchpad와 `cmp` 일치, summary 160자 이하·'객체' 없음, slug 모두 존재.

### 2. 본문 동작 원리
- 도입 첫 문단(고정, `*`·`_` 없음): "`'abc'.startsWith(/a/)`는 `false`를 돌려주는 대신 TypeError를 던집니다. 그런데 `'x/a/'.indexOf(/a/)`는 정규식을 문자열 `'/a/'`로 바꿔 `1`을 돌려줍니다. 두 메서드가 다른 이유는 `startsWith`가 인수를 문자열로 바꾸기 전에 정규식인지 검사하기 때문입니다. 이 페이지는 그 검사(IsRegExp)와, `replace`·`split`·`search`·`match`가 인수의 심벌 메서드에 일을 넘기는 방식을 봅니다." + 둘째 문단: [심벌](/concepts/symbol)의 well-known 심벌, [문자열 replace와 split](/concepts/string-replace-split)·[정규 표현식의 g 플래그](/concepts/regexp-lastindex) 전제.
- h3: 3절 순서. 핵심 문구:
  - h3 1: IsRegExp가 true면 TypeError, false면 ToString. Note 이유(설명용).
  - h3 2: Symbol.match를 Get(상속 포함) → undefined 아니면 ToBoolean → 아니면 [[RegExpMatcher]]. "명세 단계상" 실제 정규식은 상속한 RegExp.prototype[Symbol.match]가 참 같은 값이라 Symbol.match 단계에서 true(출력으로 구별되지 않는다는 것은 simplifications 4). null은 ToBoolean으로 false라 통과(h3 3의 GetMethod와 다름을 한 문장). RegExp.prototype[Symbol.match] 절 Note("IsRegExp가 정규식의 기본 동작을 가진 객체를 알아보는 데 쓴다")를 설명용으로 인용. 예제 2.
  - h3 3: 인수가 객체이면 GetMethod로 Symbol.replace(replace·replaceAll), Symbol.split, Symbol.search, Symbol.match를 찾는다. GetMethod는 값이 undefined·null이면 "없음", 함수가 아니면 TypeError(concept.test 탐침으로 검증). 있으면 그 메서드를 인수 자신을 this로 부르고, 메서드를 부른 this 값과(replace·replaceAll은 두 번째 인수, split은 limit도) 넘기며 반환값이 그대로 결과. symbol 페이지의 확장 지점, to-primitive·iterable-for-of와 같은 패턴 한 문장. 예제 3·4.
  - h3 4: RegExp.prototype에 Symbol.replace·split·search·match(·matchAll) 메서드가 있어 정규식 인수도 이 경로로 처리. 정규식의 검색 규칙은 그 메서드 안의 일(링크). 예제 5.
  - h3 5: 메서드가 없으면(인수가 원시 값이거나 메서드가 undefined·null) replace·replaceAll·split은 ToString으로 글자 그대로(string-replace-split), search·match는 RegExpCreate로 정규식을 만든 뒤 그 정규식의 Symbol.search·Symbol.match를 부름 → 문자열이 패턴으로 읽힘, 패턴 문법에 맞지 않으면 SyntaxError. 예제 6.
  - h3 6: replaceAll: IsRegExp true면 g 검사(string-replace-split 링크) 뒤 위임, false면 g 검사 없이 위임. 예제 7, 'ba'는 g 없는 정규식 replace 규칙(string-replace-split 링크).
  - h3 7: 정리표(작업 3). h3 8: 다루지 않는 것(matchAll 링크, RegExp 생성자, 판 차이는 simplifications로).
- 완료 조건: h3 순서·제목, 도입 첫 문단 `*`·`_` 없음, content-integrity 통과.

### 3. 예제·퀴즈·정리표·결과와 이유·흔한 오해
- `### 예제 N: …` 7개 + PredictQuiz(정답 = expectedOutput ' / ' 연결). 오답 모델(아래 값은 모델대로 계산한 것. concept.test가 모델 코드 치환 실행 또는 모델 함수로 재계산해 선택지와 대조. 오류로 멈추는 모델은 "(N번 줄에서 TypeError로 멈춤)" 표기. 선택지 순서는 구현 때 정하되 정답 위치를 퀴즈마다 섞는다):
  - Q1(정답 `TypeError / TypeError / 1 -1`): A 정규식을 패턴으로 검사 `true / true / 1 -1`, B indexOf처럼 ToString으로 바꿔 비교 `false / false / 1 -1`, C indexOf도 정규식을 패턴으로 검사 `TypeError / TypeError / 2 0`.
  - Q2(정답 `false true / TypeError / true / TypeError`): A 내부 슬롯만 본다 `(3번 줄에서 TypeError로 멈춤)`, B Symbol.match만 본다(undefined면 정규식 아님) `false true / false / true / TypeError`, C undefined나 null이면 슬롯을 본다(GetMethod식) `false true / TypeError / TypeError / TypeError`.
  - Q3(정답 `X:abc:z X:a-a:z / azc`): A 정규식만 위임하고 일반 값은 ToString('[object Object]'는 없음) `abc a-a / azc`, B replaceAll은 위임하지 않고 ToString `X:abc:z a-a / azc`, C 메서드에 두 번째 인수를 넘기지 않음 `X:abc:undefined X:a-a:undefined / azc`.
  - Q4(정답 `["split","a-b",2] / 42 match:abc`): A split이 limit을 넘기지 않음 `["split","a-b",null] / 42 match:abc`, B split만 위임하고 search·match는 ToString한 '[object Object]'를 글자 그대로 찾음(못 찾으면 search -1, match null) `["split","a-b",2] / -1 null`, C 위임된 결과를 split이 limit 길이로 자름 `["split","a-b"] / 42 match:abc`.
  - Q5(정답 `function azc / own / abc azc`): A instanceof RegExp면 자기 프로퍼티를 무시하고 내장 검색 `function azc / azc / azc a/z/c`, B undefined로 덮으면 상속한 메서드로 돌아감 `function azc / own / azc a/z/c`, C RegExp.prototype에 Symbol.replace가 없고 replace가 정규식 검색을 직접 하며 자기 프로퍼티 Symbol.replace만 본다 `undefined azc / own / azc a/z/c`.
  - Q6(정답 `0 1 / ["a","c"] a!c / SyntaxError`): A search도 replace처럼 글자 그대로 `1 1 / ["a","c"] a!c / 1`, B split도 search처럼 정규식 패턴으로 읽음 `0 1 / ["","","",""] a!c / SyntaxError`, C 패턴으로 읽을 수 없으면 글자 그대로 찾음 `0 1 / ["a","c"] a!c / 1`.
  - Q7(정답 `TypeError / ba`): A Symbol.match와 무관하게 정규식이면 g 검사 `TypeError / (4번 줄에서 TypeError로 멈춤)`, B IsRegExp가 false면 ToString한 '/a/'를 글자 그대로 찾음 `TypeError / aa`, C replaceAll이므로 모두 바뀜 `TypeError / bb`.
- 정리표 `메서드별 규칙`(머리 `메서드 | 정규식 검사(IsRegExp) | 찾는 심벌 메서드 | 메서드가 없을 때`, 7행: replace, replaceAll, split, search, match, startsWith·endsWith·includes, indexOf), region 래퍼 aria-label `메서드별 규칙 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)`. 행마다 concept.test 탐침.
- 결과 표 region 래퍼(`예제 결과 표(…)`), `## 결과와 이유`: 결과 표(`예제 | 결과` 7행) + `### 예제 N` 7개(줄 단위로 어떤 모델을 배제하는지) + `### 흔한 오해` 3개(Callout misconception, 제목 백틱 없음):
  1. "startsWith는 정규식을 이해하지 못해 문자열로 바꿔 비교한다"(예제 1)
  2. "IsRegExp는 진짜 정규식인지만 본다"(예제 2)
  3. "replace에 정규식을 주면 문자열 메서드가 직접 정규식 검색을 한다"(예제 3·5)
- 완료 조건: result-tables·content-integrity 통과, 퀴즈 7개 정답이 expectedOutput과 일치.

### 4. concept.test
- 탐침(본문 h3 3·정리표의 실행 근거): 위임된 메서드의 this가 인수 자신, `[Symbol.replace]: null`이면 ToString 경로, `[Symbol.replace]: 1`이면 TypeError, `'a'.endsWith(/a/)` TypeError, `Symbol.match = 0`인 정규식은 startsWith 통과, search·match에 문자열 인수면 정규식 패턴(`'a.c'.match('.').index === 0`), 정리표 7행 각 행의 주장.
- 검사: 예제 id·file·runtime·`### 예제 N` 순서, 예제 파일 비ASCII·eval·Function 없음·`String.prototype`/`Number.prototype` 없음, strict 접두 출력 동일, 퀴즈 오답 모델 재계산(모델 코드 치환 실행), 정리표 7행과 행별 탐침(endsWith TypeError, indexOf 무검사, search·match RegExpCreate, replaceAll IsRegExp+g, split ToString 등), 결과 표 7행, summary 160자·'객체' 없음, goals 백틱 없음, 도입 첫 문단 `*`·`_` 없음, explanation 큰따옴표·백슬래시 없음, 연결 4곳 문장.
- 완료 조건: `npx vitest run app/concepts/string-symbol-delegation` 통과.

### 5. 순위·등록
- 2절 순위 목록 전부. 새 navigation 블록(65 / 95, 이전 match-all, 다음 spread-destructuring)과 match-all 블록의 다음 개념·spread-destructuring 블록의 이전 개념 href 교체, a11y 케이스 `문자열 메서드의 심벌 위임`, responsive 가로 스크롤 케이스, build-output describe(region 2개, `<details>` 7개 이상, 정답 문자열), content-guide 목록.
- 완료 조건: `grep -rnE "/ 94\b|toHaveCount\(94\)|toBe\(94\)|94번째" app tests docs` 0건, `학습 순서 95 / 95`(ConceptPager.test.tsx)와 마지막 개념 `position toBe(95)`(concepts.test.ts) 존재, navigation.spec에서 `string-symbol-delegation` href가 3곳 이상(새 블록·이웃 2곳), `npm test`·`test:build` 통과.

### 6. 연결
- string-replace-split content.mdx:11 → "…일을 넘기는 방식(`Symbol.replace`, `Symbol.split`)은 [문자열 메서드의 심벌 위임](/concepts/string-symbol-delegation)에서 다룹니다." meta.ts:89 → "…은 문자열 메서드의 심벌 위임 개념에서 다룹니다." + related.
- string-replace-split meta.ts:86 첫 문장 → "문자열도 정규식도 아닌 첫 인수는 Symbol.replace·Symbol.split 메서드가 없으면 문자열로 바뀐 뒤 같은 규칙을 따르고(그런 메서드가 있으면 그 메서드에 넘겨지며 문자열 메서드의 심벌 위임 개념에서 다룹니다), 함수가 아닌 치환값은 문자열로 바뀝니다." 나머지 문장(치환값 생략, split undefined, 다루는 범위)은 그대로.
- string-replace-split meta.ts:94 → "search와 match는 다루지 않으며, 두 메서드가 심벌 메서드에 넘기는 방식과 문자열 인수를 정규식으로 만드는 방식은 문자열 메서드의 심벌 위임 개념에서 다룹니다."
- string-replace-split content.mdx:359 Callout "(그리고 이 페이지에서 다루지 않는 `match`, `search`)" → "(그리고 [문자열 메서드의 심벌 위임](/concepts/string-symbol-delegation)에서 다루는 `match`, `search`)". Prettier 줄바꿈 뒤 인라인 코드 공백 함정 확인.
- regexp-lastindex meta.ts:97 → "…부르는 방식은 문자열 메서드의 심벌 위임 개념에서 다룹니다." + related.
- match-all meta.ts:93 → "match와 search가 심벌 메서드에 일을 넘기는 방식은 문자열 메서드의 심벌 위임 개념에서 다룹니다." + related.
- symbol meta.ts:107 → "…Symbol.hasInstance는 타입 확인 방법 개념에서, Symbol.match·Symbol.replace·Symbol.split·Symbol.search는 문자열 메서드의 심벌 위임 개념에서 다루고, 다른 생성자의 Symbol.species와 그 밖의 well-known 심벌은 이름만 언급하고 다루지 않습니다." + related.
- 완료 조건: 네 페이지 테스트 통과, reviewedAt 불변.

### 7. 전체 검증
- AGENTS.md 검증 순서(e2e 축소 명령), 6절 브라우저 시나리오.

## 9. 추가 개선 후보
- string-replace-split content.mdx:38 "인수가 정규식이면(명세의 IsRegExp가 참이면)"에 이 페이지 링크를 거는 것. "정규식이면 = IsRegExp 참"을 보증하지 않도록 문장을 함께 다듬어야 해서 이번 범위에서는 뺀다.

## 변경 이력

- 2026-12-03 (사용자 검토 지적 5건): 실행으로 모두 확인 후 반영 — 단계 1·2·4. (1) simplifications 2의 엔진 서술을 실측 버전으로: Node v24.22.3(V8 13.6)은 예전 판, Chromium 156(앱 브라우저·Playwright)은 ES2026판. 검토의 Node 22·Chrome 158·타 엔진 패치는 직접 확인하지 않아 쓰지 않음 (2) IsRegExp 절 끝에 Symbol.match가 match의 GetMethod 키이기도 하다는 문단(false·true면 TypeError, undefined·null이면 메서드 없음) (3) search·match의 대체 경로를 "인수를 문자열로 바꾼 값을 패턴으로(undefined이면 빈 패턴) 플래그 없이"로, 정리표 2행·퀴즈 6 해설, simplifications에 /b/ 예와 빈 패턴 (4) replaceAll을 flags 프로퍼티 읽기(undefined·null이거나 g 없음 → TypeError)로, 정리표 행 (5) 27행 괄호를 나눠 참조 대상을 '이 글에서 단순화한 부분'으로. 새 주장은 concept.test 탐침·정리표 행 탐침으로 실행 대조. 요구사항 범위 안의 수정이라 재승인 없이 진행.
- 2026-12-03 (사용자 재검토 2건): content.mdx:143 '이 페이지가 다루지 않는 것'을 "명세 판과 엔진 버전에 따라 … 본문에서는 다루지 않고(차이는 '이 글에서 단순화한 부분')"로, content.mdx:25 주어를 "`Symbol.match` 프로퍼티는 IsRegExp가 값을 읽는 프로퍼티이면서 … 메서드이기도"로 — 단계 2.

## 구현 진행

- baseline (2026-12-03, `d37c71c`): lint·format:check·typecheck 통과, `npm test` 208파일 7881개 통과
- [x] 1·2·3. 예제 7개·meta·본문·퀴즈·정리표·결과와 이유 — 예제 7개 scratchpad와 cmp 일치, examples·content-integrity·result-tables 2236개 통과(메인 재실행). 메인 검토로 고침: try…catch 링크 라벨을 페이지 제목(try/catch/finally)으로, IsRegExp 원인 문장을 "Symbol.match 값이 undefined가 아니면"으로 한정, h3 3에 replaceAll은 그 전에 IsRegExp를 한다는 단서, "정규식이 특별 대우를 받지 않는다"를 "이 위임 단계에서"로 한정, `'.'` 패턴을 "줄 끝 문자를 제외한 글자 하나"로(본문·퀴즈 6), 예제 7의 링크 문장, 예제 6 제목의 겹친 콜론. 계획 references의 en-US Symbol/match는 ko 목록과 같은 문서라 뺐다(계획 표기 오류).
- [x] 5·6. 순위·등록·연결 — grep 0건, '객체' 순위 배열 65·66·79·80·88·91 → 66·67·80·81·89·92 확인, 새 navigation 블록과 이웃 href 2곳, 연결 diff에 reviewedAt 변화 없음. 메인 수정: ConceptPager.test.tsx 마지막 개념이 `94 / 95`로 잘못 바뀐 것을 `95 / 95`로(서브에이전트 보고와 달랐음).
- [x] 4. concept.test.ts — 61개 통과(퀴즈 오답 모델 Q1~Q7 실행 대조, IsRegExp 모델 4종, 탐침, 정리표 행별 탐침, 연결 4곳).
- 전체 검증 (메인 재실행): lint·format:check·typecheck 통과, `npm test` 209파일 7969개, `npm run test:build` 741개, navigation.spec 16개, 축소 e2e 8개 통과.
- 브라우저 (dev 5174): 학습 순서 65 / 95·이전 match-all·다음 spread-destructuring, region 2개 각 7행, 퀴즈 1 오답("오답입니다. 정답은 3번")·정답("정답입니다") 피드백, 375px scrollWidth 375(정리표 region만 498/343 가로 스크롤), 콘솔 오류 0, string-replace-split 본문 링크 클릭 시 새 페이지로 이동·Callout 링크 존재, match-all 다음 개념이 새 페이지 — 모두 통과.
- 리뷰 1차 (critical-code-review, Opus 명세 검토 + 메인 판정): High 3 (메인 수정) · Medium/Low 7 (보고) → 수정 범위 재확인 통과
  - High 수정: content.mdx:27 GetMethod 조건에 "원시 값 인수는 판마다 다름" 단서 / content.mdx:39 "인수가 원시 값이거나" → "심벌 메서드를 찾지 않거나 찾지 못하면"(135행과 모순 해소) / meta.ts simplifications에 split 구분자 undefined 예외 문장 추가 / simplifications 6 "false, null, undefined만" → "false, null, undefined, true만"
  - 재검증: lint·format:check·typecheck, `npm test` 209파일 7969개, `npm run test:build` 741개 통과. e2e는 본문 문구만 바뀌어 다시 돌리지 않음.
  - Medium: `content.mdx:35` "이 위임 단계에서 정규식을 따로 알아보지 않는다"는 replaceAll의 앞선 IsRegExp와 범위가 겹쳐 읽힐 수 있음
  - Low: `string-replace-split/meta.ts:88` replaceAll의 IsRegExp·GetMethod TypeError 경우 누락 / `content.mdx:93` split 행 "IsRegExp 호출하지 않음"은 문자열 메서드 자신 기준(RegExp 생성자 경유 호출은 있음) / `content.mdx:31` well-known 심벌 설명에 "대개" 없음(명세 typically) / `content.mdx:39`·퀴즈 6 "글자 하나"는 u 없으면 코드 유닛 하나 / `string-replace-split/content.mdx:38` 링크 후보(계획 9절) / `content.mdx:355` 예제 4 '-1 null' 모델은 RegExpCreate 경로와 다른 가정(모델 명시라 오류 아님)
- 사용자 검토 반영 (2026-12-03, 변경 이력 참고): 5건 모두 실행으로 확인 후 수정. concept.test 정리표 행 문구·탐침 갱신(replaceAll flags undefined·null, search/match의 /b/·undefined 빈 패턴) + 탐침 1개 추가(Symbol.match를 함수 아닌 값으로 덮으면 match TypeError). 메인 재검증: lint·format:check·typecheck, `npm test` 209파일 7970개, `test:build` 741개, navigation.spec 16개, 축소 e2e 8개 통과. 브라우저 375px scrollWidth 375·새 문단·단순화 문장 표시·콘솔 오류 0. 재리뷰에서 "그 전에 … 먼저" 겹친 표현만 다듬음.
- 사용자 재검토 2건 반영(문구만): concept.test·content-integrity 1301개, result-tables 278개, lint·typecheck·format, `test:build` 741개 통과.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했습니다(예제 7개, 퀴즈 7개, 정리표 7행, 결과 표 7행, 연결 4개 페이지, 순위·e2e 갱신). reviewedAt은 사용자 확인 후 2026-12-03으로 기록했습니다.
- 계획과 달라진 점: 사용자 검토 5건·재검토 2건을 반영해 본문 서술을 넓혔습니다(`변경 이력`). Symbol.match가 match의 GetMethod 키이기도 하다는 문단, search·match의 대체 경로(문자열로 바꾼 값을 패턴으로, undefined는 빈 패턴), replaceAll의 flags 프로퍼티 읽기, 엔진 서술을 실측 버전(Node v24.22.3·V8 13.6은 예전 판, Chromium 156은 ES2026판)으로 바꾼 것입니다. 완료 조건은 바꾸지 않았습니다.

### 코드 리뷰
- 1차 리뷰(Opus 명세 검토 + 메인 판정)에서 High 3건을 고쳤습니다: 원시 값 규칙 단정, split의 undefined 구분자 누락, simplifications 6의 예제 목록 오류. 이후 사용자 검토 7건도 모두 실행으로 확인하고 반영했습니다.
- 남긴 항목: Medium 1건(`content.mdx:37` "이 위임 단계에서" 범위)과 Low 5건(`## 구현 진행`의 리뷰 기록). 사용자가 남긴 채로 승인했습니다.

### 후속 작업
- [ ] `content.mdx:37` "이 위임 단계에서 정규식을 따로 알아보는 것이 아니라"를 replace·split·search·match로 한정할지 검토
- [ ] `string-replace-split/content.mdx:38` "인수가 정규식이면(명세의 IsRegExp가 참이면)"에 새 페이지 링크 추가 검토(9절)
- [ ] `string-replace-split/meta.ts:88`에 replaceAll의 IsRegExp·GetMethod TypeError 경우 보완 검토
- [ ] 프로젝트 Node 버전을 올리면 simplifications 2의 Node 엔진 서술 재확인

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 1차 리뷰 지적 중 판 차이 단정·split undefined·simplifications 6을 High로 판정해 승인 전 고침 — Opus는 High 없음이라 했지만, 페이지의 사실 주장이 틀리거나 같은 페이지 안에서 모순되면 결과가 맞아도 높게 본다는 기준(명세 정확성 우선)을 적용했습니다. 나머지는 범위 표현·용어 수준이라 보고만 했습니다.
- [Claude 판단] 사용자 검토 1번(엔진 동작)을 직접 확인한 버전으로만 씀 — 검토의 Node 22·Chrome 158·SpiderMonkey/JSC 패치 대신 실제로 실행한 Node v24.22.3(V8 13.6)과 Chromium 156(앱 브라우저·Playwright)을 적었습니다. 확인하지 않은 사실을 쓰지 않는다는 원칙 때문입니다.
- [무검토 승인] 예제가 원시 값의 프로토타입(String.prototype 등)을 건드리지 않게 설계 — 판 차이(ES2025: undefined·null 아닌 모든 인수, ES2026: 객체만)가 출력에 드러나지 않게 했고, concept.test가 예제 파일에 `String.prototype`·`Number.prototype`이 없는지 검사합니다.
- [무검토 승인] 예제 2에 `Symbol.match = null` 줄을 넣음 — IsRegExp는 null을 ToBoolean으로 false 처리하지만 GetMethod는 null을 "없음"으로 봅니다. 이 줄이 "undefined·null이면 슬롯을 본다"는 GetMethod식 모델을 배제합니다(true vs TypeError).
- [무검토 승인] 퀴즈 오답을 틀린 모델을 실제로 실행해 계산 — `concept.test.ts`의 `WRONG`이 String.prototype 메서드를 바꾼 접두 코드를 예제에 붙여 vm에서 돌리고, 그 출력이 퀴즈 오답과 같은지 대조합니다.
- 범위는 replaceAll만 포함하고 matchAll의 객체 경로는 matchAll 페이지 단순화 목록에 남김, 판 차이는 simplifications에 한 문장 — 사용자가 고른 결정입니다.

#### 배경지식
- IsRegExp: 객체가 아니면 false → `Symbol.match` 값을 읽어 undefined가 아니면 ToBoolean → undefined일 때만 [[RegExpMatcher]] 슬롯 확인. 보통 정규식은 상속한 `Symbol.match`(함수)로 이미 true라 두 단계는 출력으로 구별되지 않습니다.
- GetMethod: undefined·null이면 없음, 호출할 수 없는 값이면 TypeError. 그래서 같은 `Symbol.match = false`가 startsWith에서는 통과, match에서는 TypeError입니다.
- 위임 호출: `Call(method, 인수, « this 값, … »)`이고 반환값이 그대로 결과입니다. 정규식도 RegExp.prototype의 심벌 메서드를 상속해 같은 경로를 지납니다.
- 메서드가 없을 때: replace·replaceAll·split은 ToString으로 글자 그대로, search·match는 RegExpCreate(인수를 문자열로 바꾼 값, undefined면 빈 패턴).
- replaceAll은 IsRegExp가 true일 때만 flags 프로퍼티를 읽어 g를 검사하고, 그 뒤 Symbol.replace에 위임합니다.

#### 확인 질문
1. `re[Symbol.match] = false`로 바꾼 정규식은 `'/a/'.startsWith(re)`에서 true인데 `'abc'.match(re)`에서는 TypeError다. 왜 같은 프로퍼티가 두 메서드에서 다르게 작동하는가?
   <details><summary>답</summary>startsWith는 IsRegExp로 값을 읽어 ToBoolean(false)이라 정규식이 아니라고 보고 ToString한 '/a/'를 찾습니다. match는 GetMethod로 메서드를 찾는데 false는 undefined·null이 아니고 호출할 수도 없어 TypeError입니다. 근거: content.mdx 13~25행 절, concept.test 탐침 'Symbol.match를 함수가 아닌 값으로 덮으면'.</details>
2. 예제 2에서 `nul` 줄을 빼면 어떤 틀린 모델을 배제하지 못하게 되는가?
   <details><summary>답</summary>"Symbol.match가 undefined나 null이면 슬롯을 본다"는 GetMethod식 모델입니다. 이 모델은 nul 줄에서 TypeError를 내고 실제는 true입니다. 다른 줄(false, undefined, fake)은 실제와 같은 출력을 냅니다. 근거: content.mdx 결과와 이유 '예제 2', concept.test IS_REGEXP.getMethodStyle.</details>
3. 예제에서 `String.prototype[Symbol.replace]`를 정의해 보여 주면 왜 안 되는가?
   <details><summary>답</summary>원시 값 인수에서 심벌 메서드를 찾는지가 판마다 다르고(ES2025까지 찾음, ES2026부터 객체만), 엔진도 갈립니다(Node v24.22.3은 찾고 Chromium 156은 찾지 않음). 예제 출력이 실행 환경에 따라 달라집니다. 근거: meta.ts simplifications 2, concept.test '예제 파일 조건'.</details>
4. Opus 리뷰는 High가 없다고 했는데 왜 세 건을 High로 고쳤는가? 예를 들어 39행 "인수가 원시 값이거나"는 무엇과 충돌했는가?
   <details><summary>답</summary>39행은 ES2026 규칙을 판 표시 없이 단정해, 같은 페이지 135행(현 143행)의 "원시 값 인수는 판마다 달라 다루지 않는다"와 모순됐고, 예제를 검증한 V8에서는 틀린 서술이었습니다. 명세와 다른 설명은 결과가 맞아도 심각도를 높게 본다는 기준을 적용했습니다. 근거: 계획 `## 구현 진행` 리뷰 1차.</details>

