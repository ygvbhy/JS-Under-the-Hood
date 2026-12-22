# 정규식 단어 경계 개념 페이지 구현 계획

- 상태: 완료
- 작성일: 2026-12-22
- 기준: `main` @ `f266f1c`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 페이지 "정규식 단어 경계: `/\b한글\b/`는 왜 '한글 공부'에서 매치하지 않을까"가 생깁니다.
- 예제 6개와 퀴즈 6개, 표 2개로 다음을 설명합니다.
  - `\b`가 단어로 보는 글자는 영문자(A~Z, a~z)·숫자(0~9)·밑줄이라, 한글과 공백 사이에는 경계가 없습니다.
  - `u` 플래그를 붙여도 한글은 단어 글자가 되지 않습니다. `u`와 `i`를 함께 쓸 때 특수한 글자 두 개만 더해집니다.
  - 한글까지 단어로 보려면 `\p{L}`(유니코드가 글자로 분류한 문자) 등과 전방·후방 탐색으로 경계를 직접 씁니다.
  - 그렇게 써도 '한글은'처럼 조사가 붙은 말은 가려내지 못합니다.
  - `[\b]`와 문자열 안의 `'\b'`는 경계가 아니라 백스페이스 글자입니다.
- 학습 순서에서 "정규식 전방·후방 탐색" 바로 뒤에 들어갑니다. 전체 개념은 124개가 됩니다.
- 기존 정규식 페이지 3개(전방·후방 탐색, 캡처 그룹, 플래그)가 새 페이지를 가리킵니다.

**바뀌지 않는 것**
- 기존 페이지는 새 페이지를 가리키는 문장만 추가하거나 바꿉니다. 예제와 나머지 설명, 화면 공통 부품은 그대로입니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 시뮬레이터는 넣지 않습니다 — 단계가 짧아 경계 위치를 `|`로 표시한 출력으로 충분합니다.
- 유니코드 속성은 `\p{L}`·`\p{M}`·`\p{N}` 셋만 다룹니다 — 경계를 직접 쓰는 데 필요한 것만 넣습니다. 나머지는 다루지 않는다고 밝힙니다.
- 백스페이스 함정은 로드맵에 없던 내용이지만 넣습니다 — `\b`를 문자열로 쓸 때 바로 만나는 실수입니다.
- 기존 페이지 3개의 검토 날짜는 그대로 둡니다 — 연결 문장만 바뀌고, 이전에도 그렇게 했습니다.
- 전체 화면 검사 대신 새 페이지와 학습 순서에 관한 검사만 실행합니다 — 공통 코드를 바꾸지 않을 때의 프로젝트 규칙입니다.
- 한국어 단어 나누기(형태소 분석, `Intl.Segmenter`)는 다루지 않습니다 — 정규식의 규칙이 아닙니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**진행 순서**
1. 예제와 페이지 작성 — 예제 6개, 표 데이터, 본문, 페이지 정보를 만듭니다.
2. 내용 검증 테스트 — 예제 출력, 틀린 설명의 출력, 표의 값을 실제 실행과 대조합니다.
3. 기존 페이지 연결 — 정규식 페이지 3개에서 새 페이지를 가리킵니다.
4. 순서와 개수 갱신 — 학습 순서, 화면 검사, 빌드 검사, 안내 문서를 124개에 맞춥니다.
5. 전체 검증 — 코드 검사·테스트·빌드와 관련 화면 검사를 실행하고 화면을 직접 확인합니다.

**규모**: 파일 약 26개 · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 설명의 정확성이 핵심)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항

- 로드맵 14(`.claude/plans/concept-roadmap-extras-14.md`)의 1번. slug `regexp-word-boundary`, category `objects`, order 297, 순위 73/124, 앞 `regexp-lookaround`(72), 뒤 `symbol`(74).
- 유지: 기존 예제·출력·본문 의미, 공통 코드(`app/components`, `app/simulator`, `app/lib/*.ts`의 비테스트 코드).
- 제외: 시뮬레이터, `\p{Script=…}` 등 다른 속성, `v` 플래그의 집합 연산, `^`·`$`, `Intl.Segmenter`, 형태소, `\s`·`\S`의 상세.
- 이 페이지보다 뒤 순서의 개념(symbol 이후)을 설명에 쓰지 않는다. `\p{…}`는 이 페이지에서 처음 정의한다.

## 2. 사실과 추정

### 사실

명세(ES2026판과 현재 초안. 아래 규칙은 두 판이 같고 매개변수 이름만 다르다):
- IsWordChar(rer, Input, e): e가 -1이거나 입력 길이이면 false, e번째 글자가 WordCharacters(rer)에 있으면 true.
- `\b`: 왼쪽(e-1)과 오른쪽(e)의 IsWordChar가 하나만 true이면 성공. `\B`: 둘이 같으면 성공. 둘 다 글자를 소비하지 않는다.
- WordCharacters(rer): "ASCII word characters"(영문 대소문자·숫자·밑줄 63자)에, Canonicalize하면 그 안에 드는 글자를 더한 집합. 더해지는 것은 u(또는 v)와 i가 함께 있을 때뿐이라고 명세가 Assert로 적는다. `\w`도 같은 연산을 쓴다.
- CompileToCharSet NOTE 5(두 판 동일): "Inside a CharacterClass, `\b` means the backspace character, while `\B` and backreferences raise errors." u가 없으면 부록 B 문법 때문에 `[\B]`는 오류가 아니라 글자 B와 매치한다(Node 24 실행). 그래서 이 NOTE는 인용하지 않는다. 본문은 규범 단계로 쓴다: ClassEscape `b`의 CharacterValue가 U+0008이고, CompileToCharSet이 그 글자 하나의 집합을 만든다.
- `source`는 원래 패턴과 다를 수 있다고 명세가 허용하므로 `source.length`를 근거로 쓰지 않는다.
- `\p{…}`는 u나 v가 있을 때의 문법이다. 없으면 부록 B에 따라 `\p`가 글자 p로 읽혀 `/\p{L}/`은 글자 그대로의 `p{L}`과 매치한다.

실행(Node 24.23.0, 유니코드 17.0):
- 전 코드 포인트에서 `/\w/iu`·`/\w/iv`에만 매치하는 글자는 U+017F와 U+212A 둘이다. `/\w/u`는 `/\w/`와 같다.
- `\b`와 `(?<=\w)(?!\w)|(?<!\w)(?=\w)`의 매치 위치가 플래그 6가지 × 길이 0~3 문자열 10,368가지에서 모두 같았다.
- 본문 탐침: `''.search(/\b/)` -1, `/\b/.test('한글')` false, `/\bcafe\b/.test('café')` false(패턴의 e와 é가 다른 글자라서), `/\bcaf\b/.test('café')` true, `/\bcafe\b/.test('cafe\u0301')` true, `/(?<![\p{L}\p{N}_])cafe(?![\p{L}\p{N}_])/u.test('cafe\u0301')` true이고 묶음에 `\p{M}`을 더하면 false, `/\b한글/.test('a한글')` true, `/\bs\b/i.test('s\u017F')` true이고 `iu`면 false. `/\bC\+\+\b/.test('C++ 언어')` false, `/(?<!\w)C\+\+(?!\w)/.test('C++ 언어')` true.
- 첫 글자와 끝 글자가 `\w`인 말(`a`, `a1`, `a-1`, `_`)은 `\b말\b`와 `(?<!\w)말(?!\w)`의 매치 위치가 1,372가지에서 모두 같았다.

기존 코드:
- `regexp-lookaround/meta.ts:79`가 `\b`·`\B`를 미뤘다. `regexp-capture-groups/meta.ts:94`가 "\\w는 i와 u(또는 v) 플래그를 함께 쓰면 범위가 달라집니다"만 적고 `content.mdx:14`가 `\w`·`\d`를 정의한다. `regexp-flags/meta.ts:97`이 "그 밖의 문법은 다루지 않습니다"라고 적는다.
- 고정된 값: `regexp-lookaround/concept.test.ts:712`(related), `regexp-flags/concept.test.ts:691·700`(simplifications 7개, related).
- `string-escapes/content.mdx:19`가 문자열의 `\b`가 백스페이스임을 다룬다(새 페이지에서 링크).

### 추정
- 없음

## 3. 작업 순서

### 1. 예제와 페이지 작성

- 대상: `app/concepts/regexp-word-boundary/`의 `examples/*.js` 6개, `tables.ts`, `meta.ts`, `content.mdx`, `route.tsx`
- 현재: 폴더 없음. `app/concepts/regexp-lookaround/`가 틀이다(route·표 region·퀴즈·문체·"출력 N번째 줄"과 "N행" 규칙을 그대로 따른다).
- 변경:

예제(코드와 출력은 실행으로 확인했다. `'use strict';`를 붙여도 같다). 표와 퀴즈에서 출력 줄은 기존 페이지처럼 ` / `로 잇는다(예제 출력에는 `/`가 없다). 아래 계획에서는 보기 쉽게 ` · `로 적었다.

`ascii-only.js` — 예제 1: 단어 문자는 영문자·숫자·밑줄뿐이다
```js
const text = 'cat 한글 공부';
console.log(/\bcat\b/.test(text), /\b한글\b/.test(text), /\b한글\b/u.test(text));
console.log(String('한글 a1_-é'.match(/\w/g)));
```
출력 `true false false` · `a,1,_`

`mark-boundaries.js` — 예제 2: 경계는 단어 문자와 아닌 것이 만나는 위치다
```js
console.log('cat, a_1'.replace(/\b/g, '|'));
console.log('한글a 공부'.replace(/\b/g, '|'));
console.log('한글'.replace(/\B/g, '|'));
```
출력 `|cat|, |a_1|` · `한글|a| 공부` · `|한|글|`

`around-ascii.js` — 예제 3: 한글이나 하이픈이 붙어도 경계가 될 수 있다
```js
const npm = /\bnpm\b/;
console.log(npm.test('npm은'), npm.test('npm-cli'), npm.test('npm_cli'), npm.test('npms'));
console.log(/\b한글\b/.test('한글'), /\b한글\b/.test('A한글B'));
```
출력 `true true false false` · `false true`

`property-escape.js` — 예제 4: \p는 u나 v 플래그가 있어야 유니코드 속성이다
```js
const text = 'p{L} 한글_1';
console.log(String(text.match(/\p{L}+/u)), String(text.match(/\p{L}+/gu)));
console.log(String(text.match(/\p{L}/)), /\p{L}/.test('한글'));
```
출력 `p p,L,한글` · `p{L} false`

`custom-boundary.js` — 예제 5: 탐색과 \p로 경계를 직접 쓴다
```js
const text = '한글 한글날 옛한글 (한글) 한글은 한글2 한글_a';
console.log(text.replace(/\b한글\b/g, '#'));
console.log(text.replace(/(?<![\p{L}\p{M}\p{N}_])한글(?![\p{L}\p{M}\p{N}_])/gu, '#'));
```
출력 `한글 한글날 옛한글 (한글) 한글은 한글2 한글_a` · `# 한글날 옛한글 (#) 한글은 한글2 한글_a`

`backspace.js` — 예제 6: 문자 클래스와 문자열 안의 \b는 백스페이스다
```js
const typed = new RegExp('\bcat\b');
const escaped = new RegExp('\\bcat\\b');
console.log(typed.test('a cat'), typed.test('\x08cat\x08'), escaped.test('a cat'));
console.log(/[\b]/.test('a cat'), /[\b]/.test('b'), /[\b]/.test('\x08'));
```
출력 `false true true` · `false false true`

오답 모델 17개(`W`=`[\p{L}\p{M}\p{N}_]`, `WB`=`(?:(?<=W)(?!W)|(?<!W)(?=W))`, `SB`=W 자리에 `\S`):

| 모델 | 뜻 | 치환 | 출력 | 표시 |
| - | - | - | - | - |
| 1A | 한글과 é도 단어 문자 | `\b`→WB, `\w`→W, u 추가 | `true true true` · `한,글,a,1,_,é` | ×× |
| 1B | u를 붙이면 유니코드 기준이 된다 | 셋째 식만 WB | `true false true` · `a,1,_` | ×○ |
| 2A | 경계는 공백으로 나뉜 덩어리의 끝 | `\b`→SB, `\B`→`(?<=\S)(?=\S)` | `|cat,| |a_1|` · `|한글a| |공부|` · `한|글` | ××× |
| 2B | `\b`는 단어의 시작만 | `\b`→`(?<!\w)(?=\w)`, `\B`→`(?<=\w)|(?!\w)` | `|cat, |a_1` · `한글|a 공부` · `|한|글|` | ××○ |
| 2C | 한글도 단어 문자 | `\b`→WB, `\B`→`(?<=W)(?=W)` | `|cat|, |a_1|` · `|한글a| |공부|` · `한|글` | ○×× |
| 3A | 공백과 문자열 끝만 경계 | `\b`→SB | `false false false false` · `true false` | ×× |
| 3B | 한글도 단어 문자 | `\b`→WB | `false true false false` · `true false` | ×× |
| 3C | 문자열의 처음과 끝은 늘 경계 | `\b`→`(?:\b|^)`, `(?:\b|$)` | `true true false false` · `true true` | ○× |
| 4A | u가 없어도 속성 | 둘째 console.log의 두 식에 u | `p p,L,한글` · `p true` | ○× |
| 4B | `\p{L}`은 영문자만 | `\p{L}+`→`[a-z]+`, i 추가 | `p p,L` · `p{L} false` | ×○ |
| 4C | `\p{L}`은 `\w`에 한글을 더한 것 | `\p{L}+`→`[\p{L}\p{N}_]+` | `p p,L,한글_1` · `p{L} false` | ×○ |
| 5A | 부정 탐색에 `\w`를 써도 된다 | W→`\w` | (첫 줄 같음) · `# #날 옛# (#) #은 한글2 한글_a` | ○× |
| 5B | 조사를 알아보고 끊는다 | 뒤쪽 탐색에 `(?=은)` 갈래 | (첫 줄 같음) · `# 한글날 옛한글 (#) #은 한글2 한글_a` | ○× |
| 5C | 글자(`\p{L}`)만 보면 된다 | W→`\p{L}` | (첫 줄 같음) · `# 한글날 옛한글 (#) 한글은 #2 #_a` | ○× |
| 6A | 문자열의 `'\b'`도 경계 | `'\bcat\b'`→`'\\bcat\\b'` | `true true true` · `false false true` | ×○ |
| 6B | `[\b]`도 경계 | `[\b]`→`\b` | `false true true` · `true true false` | ○× |
| 6C | `\b`가 글자 b가 된다 | `'\bcat\b'`→`'bcatb'`, `[\b]`→`[b]` | `false false true` · `false true false` | ×× |

2B의 `\B` 치환은 "시작이 아닌 위치"라는 모델의 뜻을 그대로 옮긴 것이다.

퀴즈(선택지 순서, 정답 0부터): Q1 [1A, 정답, 1B] 1 · Q2 [정답, 2A, 2B] 0 · Q3 [3A, 3B, 정답] 2 · Q4 [4A, 정답, 4C] 1 · Q5 [5A, 5B, 정답] 2 · Q6 [정답, 6A, 6C] 0. 2C·3C·4B·5C·6B는 결과와 이유에서만 다룬다. 퀴즈 설명은 정답의 규칙 한 문장과 선택지가 된 모델마다 틀린 이유 한 문장으로 쓴다.

본문 구성(h2 `동작 원리`·`예제`·`결과와 이유`):
1. 도입: `/\bcat\b/.test('cat food')`는 true인데 `/\b한글\b/.test('한글 공부')`는 false다. `\b`는 언어의 단어가 아니라 정해진 글자 집합으로 위치를 판정하기 때문이다. 첫 문단에 `*`·`_`를 쓰지 않는다.
2. `### 단어 문자는 영문자·숫자·밑줄뿐이다`: WordCharacters. `\w`와 같은 집합. 한글과 é는 없다. u만으로는 같고, u와 i를 함께 쓰면 ſ와 켈빈 기호가 더해진다(정규식 플래그 링크의 Canonicalize).
3. `### 경계는 양옆 중 하나만 단어 문자인 위치다`: IsWordChar 두 번. 문자열의 처음과 끝은 바깥쪽을 단어 문자가 아닌 것으로 본다. 그래서 '한글 공부'의 어떤 위치도 경계가 아니다(확인용 코드 `/\b/.test('한글 공부')` false). `\B`는 양옆이 같은 위치. 소비하지 않는 점은 전방·후방 탐색 링크. `\b`를 탐색으로 풀어 쓰면 `(?<=\w)(?!\w)|(?<!\w)(?=\w)`이다.
4. `### 글자가 붙어 있어도 경계가 될 수 있다`: 'npm은', 'npm-cli', 'A한글B'. 밑줄은 단어 문자.
5. `### \p는 유니코드 속성으로 글자를 고른다`(제목에 중괄호 금지): L은 유니코드가 글자(Letter)로, M은 결합 부호(Mark)로, N은 숫자(Number)로 분류한 문자다. `\w`의 숫자는 0~9뿐이지만 N에는 `²`, `Ⅷ`도 든다. u나 v가 필요. 글자 표(아래)를 여기에 둔다. 결과는 구현이 따르는 유니코드 데이터 판에 따른다.
6. `### 경계를 직접 쓴다`: 부정 후방 탐색 + 부정 전방 탐색. `(?<!\w)…(?!\w)`의 `\w`를 묶음 W로 바꾼 것. 5A처럼 `\w`를 그대로 두면 한글 앞뒤를 막지 못한다. N과 밑줄이 없으면 '한글2'·'한글_a'에서 '한글'을 떼어 낸다(5C). `\p{M}`이 필요한 이유는 `'cafe\u0301'`(문자열 길이와 UTF-16 링크). 한계: '한글은'. 찾는 말의 첫 글자와 끝 글자가 묶음 안에 있으면, 단어 문자의 집합을 이 묶음으로 바꾼 `\b`를 양쪽에 둔 것과 결과가 같다(원래의 `\b`와 같다는 뜻이 아니다. 끝 글자가 묶음 밖인 'C++'는 두 방법의 결과가 다르다).
7. `### 문자 클래스와 문자열 안의 \b는 백스페이스다`: 명세 단계를 풀어 쓰고 영어 인용은 넣지 않는다. 문자열 이스케이프 링크. 글자 b가 되는 것도 아니다(6C). `new RegExp`에는 `'\\b'`.
8. 흔한 오해 4개: `\b`는 띄어쓰기 위치다 / u를 붙이면 한글에도 `\b`가 통한다 / 문자열의 처음과 끝은 늘 경계다 / 문자열로 만든 패턴에서도 `'\b'`라고 쓰면 된다.

글자 표 `charRows`(열: 글자, `\w`, `\p{L}`, `\p{M}`, `\p{N}`, 묶음 W. 값은 실행 결과):

| 글자 | \w | \p{L} | \p{M} | \p{N} | 묶음 |
| - | - | - | - | - | - |
| a | ○ | ○ | × | × | ○ |
| 1 | ○ | × | × | ○ | ○ |
| _ | ○ | × | × | × | ○ |
| é (U+00E9) | × | ○ | × | × | ○ |
| 한 | × | ○ | × | × | ○ |
| 결합 양음 부호 (U+0301) | × | × | ○ | × | ○ |
| - | × | × | × | × | × |

meta:
- title `정규식 단어 경계: /\b한글\b/는 왜 '한글 공부'에서 매치하지 않을까`(JS 문자열에서는 `\\b`)
- summary(160자 이하): `\b는 양옆 중 하나만 단어 문자인 위치입니다. 단어 문자는 영문자·숫자·밑줄이라 한글과 공백 사이에는 경계가 없고 u 플래그를 붙여도 같습니다. 한글까지 단어로 보려면 \p{L}과 전방·후방 탐색으로 경계를 직접 씁니다.`
- prerequisites: regexp-lookaround, regexp-capture-groups, regexp-flags. related: regexp-lookaround, regexp-capture-groups, regexp-flags, string-escapes, string-utf16, array-join.
- tags 8개: 단어 경계, word boundary, \b, \w, 유니코드 속성, \p{L}, 정규식, 백스페이스. 제목·요약·태그에 "객체"를 쓰지 않는다(홈 검색 결과 27개를 고정한 e2e가 있다).
- goals 5개(백틱 없음):
  1. \b가 보는 단어 문자가 영문자·숫자·밑줄이고, u 플래그만으로는 한글이 더해지지 않는다는 것을 설명할 수 있다.
  2. 양옆 중 하나만 단어 문자인 위치가 경계라는 규칙으로 \b와 \B가 매치하는 위치를 예측할 수 있다.
  3. \p{L}이 u나 v 플래그가 있을 때만 유니코드 속성이라는 것을 설명할 수 있다.
  4. 전방·후방 탐색과 \p로 한글에도 통하는 경계를 직접 쓰고, 조사는 가려내지 못한다는 한계를 설명할 수 있다.
  5. 문자 클래스와 문자열 안의 \b가 백스페이스라는 것을 알고, 문자열로 패턴을 만들 때 역슬래시를 두 번 쓸 수 있다.
- simplifications: ① 예제의 strict 무관과 String()으로 감싼 이유(배열의 문자열 변환 개념에서 다룹니다) ② u가 없는 패턴의 부록 B(예제 4 둘째 줄은 이 문법 때문에 오류가 아니라 글자 p로 읽힌다. u가 없는 다른 예제의 결과는 본문 규칙과 같다) ③ 다른 유니코드 속성·v 플래그의 집합 문법은 다루지 않음 ④ 형태소·Intl.Segmenter·자소 클러스터는 다루지 않음 ⑤ 명세는 현재 초안 링크, 매개변수 이름은 풀어 씀, ES2026판과 규칙이 같음.
- references: 명세 `sec-compileassertion`, `sec-runtime-semantics-iswordchar-abstract-operation`, `sec-wordcharacters`, `sec-compiletocharset`, `sec-patterns-static-semantics-character-value`, 부록 B `sec-regular-expressions-patterns` / MDN `Regular_expressions/Word_boundary_assertion`, `Unicode_character_class_escape`, `Character_class_escape`(셋 다 200 확인). `reviewedAt: null`.

- 이유: 예제 1~3은 규칙, 4~5는 해법, 6은 함정이다. 한 예제에 합치면 어느 규칙이 출력을 냈는지 갈라 볼 수 없다. 시뮬레이터 대신 `replace`로 위치를 표시하면 결과가 그대로 증거가 된다.
- 주의사항: MDX 제목·산문에 맨 `{`·`<` 금지(코드 안에만). 역슬래시는 큰따옴표 JSX 속성(`title="…"`)에서는 하나, `{[…]}`·`{'…'}` 안의 JS 문자열에서는 둘을 쓴다. `U+0301`은 본문에서 이스케이프 표기로만 쓴다(도구 입력에서 실제 문자로 풀리지 않게 파일의 바이트를 확인). "단어"는 명세의 단어 문자와 한국어 낱말을 구분해 쓴다. 결과를 "한글을 지원하지 않아서"로 설명하지 않는다.
- 완료 조건: `npx vitest run tests/examples.test.ts tests/content-integrity.test.ts` 통과(데이터 파일로 그린 표는 2단계의 테스트가 검증한다), `npm run typecheck` 통과.

### 2. 내용 검증 테스트

- 대상: `app/concepts/regexp-word-boundary/concept.test.ts`
- 변경: `regexp-lookaround/concept.test.ts`의 구성을 따른다. 예제 조건(sloppy·strict), 모델 17개의 치환 횟수·출력·○×, 퀴즈, 결과 표, 글자 표(칸마다 `^…$` 정규식 실행), 2절의 본문 탐침, `\b`와 탐색으로 풀어 쓴 식의 비교(글자 `a 1 _ - 한 공백 U+017F`, 길이 0~3, 플래그 g·gi·gu·giu·gv·giv), meta.
  - 문구 규칙: 틀 페이지의 검사("테스트"·eval·"N번 줄" 금지, 백틱·중괄호, 첫 문단, h2·h3 순서, 흔한 오해 제목)를 그대로 쓴다. 더할 금지 표현은 "한글을 지원하지", "모든 언어의 글자", "source.length"이다. 필수 링크는 related 6개다.
- 이유: 페이지의 모든 결과 주장은 실행으로 검증한다(AGENTS.md).
- 주의사항: 모델은 원문 치환으로 만들고 치환 횟수를 단언한다. `reviewedAt`은 null 또는 날짜 형식만 단언한다.
- 완료 조건: 이 파일의 테스트가 모두 통과하고, 표의 한 칸과 모델 출력 하나를 일부러 바꾸면 실패한다(확인 뒤 되돌림).

### 3. 기존 페이지 연결

- 대상과 변경:
  - `regexp-lookaround/meta.ts:79`: "^·$·\\b·\\B 같은 다른 위치 조건의 상세" → "^·$ 같은 다른 위치 조건의 상세", 뒤에 "\\b·\\B는 정규식 단어 경계 개념에서 다룹니다." 추가. related에 추가, `concept.test.ts:712` 갱신, `:736`의 이름·related 대응 목록에도 추가.
  - `regexp-capture-groups`: `meta.ts:94` 끝을 "\\w는 i와 u(또는 v) 플래그를 함께 쓰면 범위가 달라지며, 정규식 단어 경계 개념에서 다룹니다."로. `content.mdx:195`에 "`\w`에 드는 글자와 단어 경계 `\b`는 [정규식 단어 경계](/concepts/regexp-word-boundary)에서 다룹니다." 추가. related 추가.
  - `regexp-flags`: `meta.ts:97`에 "유니코드 속성 이스케이프 중 \\p{L}·\\p{M}·\\p{N}은 정규식 단어 경계 개념에서 다룹니다."를 항목 맨 끝에 추가(중간에 넣으면 뒤의 "두 이스케이프"가 새 문장을 가리키는 것처럼 읽힌다). related 추가, `concept.test.ts:700` 갱신. 플래그 표의 문구는 그대로 둔다.
- 이유: 대상 페이지가 실제로 다루는 것만 가리킨다. `string-replace-split`의 `\d`·`[0-9]`, `string-escapes`의 정규식 이스케이프 전반은 새 페이지가 다루지 않으므로 연결하지 않는다.
- 주의사항: 끼운 문장 뒤의 지시어가 다른 것을 가리키지 않는지 앞뒤를 읽는다. simplifications 개수(7개)와 세 페이지의 reviewedAt은 바꾸지 않는다.
- 완료 조건: 세 페이지의 `concept.test.ts` 통과, 새 `concept.test.ts`가 세 연결을 단언.

### 4. 순서와 개수 갱신

- 대상: `tests/e2e/{helpers,navigation,a11y,responsive}.spec.ts·ts`, `tests/build/build-output.test.ts`, `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `docs/content-guide.md`, 로드맵 14 문서
- 변경: 총 123→124. 순위 73 이상은 1씩 증가(73은 새 페이지, symbol은 74). `navigation.spec.ts`에 새 페이지의 pager 확인을 넣고 `regexp-lookaround`의 다음과 `symbol`의 이전을 새 페이지로 바꾼다. 검색 결과 순위 목록(`:154-182`)은 73 이상인 12개(`:170-181`, 75~119)만 1씩 올린다. 그 검색어에 새 페이지가 걸리는지는 테스트 실행으로 확인한다. `ConceptPager.test.tsx`는 첫·마지막뿐 아니라 파일 끝까지 확인한다. 빌드 검사는 표 region 2개("예제 결과 표", "글자 표")와 `<details` 6개.
- 이유: 개념 추가 때마다 고정값이 바뀐다.
- 주의사항: 일괄 치환은 73 이상만. pager href를 실제 순서와 대조한다.
- 완료 조건: 아래 검증 전부 통과.

### 5. 전체 검증

- 대상: 변경 전체. 코드 변경 없음(실패하면 해당 단계로 돌아간다).
- 변경: 4절의 명령과 브라우저 시나리오를 실행한다.
- 이유: 공통 코드는 바꾸지 않지만 순위와 연결이 여러 페이지에 걸친다.
- 완료 조건: 모든 명령 통과, 시나리오 확인.

## 4. 검증 방법

- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`를 동시에 → `npm test` → `npm run test:build` → `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "regexp-word-boundary|정규식 단어 경계|홈 학습 순서 보기"`(공통 코드를 바꾸지 않으므로 전체 e2e는 생략). Node 24로 실행한다.
- 브라우저(개발 서버 localhost:5173, 새 폴더라 재시작 필요):
  - 새 페이지에서 제목의 `\b` 두 곳에 역슬래시가 하나씩만 보이고, 표 2개가 데스크톱·375px에서 넘치지 않는다.
  - 퀴즈 6개의 정답과 설명이 맞고, 예제 2의 `|` 출력이 줄 구분자와 섞여 보이지 않는다.
  - 전방·후방 탐색 → 단어 경계 → 심벌 순으로 이전·다음이 이어진다. 콘솔 오류 0.

## 변경 이력

- 2026-12-22 (사용자 전달 검토): 본문 설명 6곳과 단순화 목록 4건(2건 추가), 참고 자료 1건을 고쳤다. 화면 구성과 예제는 그대로 — 영향 단계 1·2
- 2026-12-22 (사용자 전달 검토 2): 부록 B에 기대는 범위, `[\B]` 설명, "유니코드 속성 이스케이프" 용어를 다듬었다 — 영향 단계 1·2

## 구현 진행

- baseline (2026-12-22, `f266f1c`): lint·format:check·typecheck 통과 / 테스트 파일 237개, 테스트 10,178개 통과 / build·e2e는 5단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자의 `.atlas` 한 줄, 이번 작업과 무관). 로드맵 14 문서는 이번 작업 파일로 본다
- [x] 1. 예제와 페이지 작성 — 예제 6개를 sloppy·strict로 실행한 출력이 같음, 데스크톱·375px 화면 확인(퀴즈 6개, 표 2개, 콘솔 오류 0)
- [x] 2. 내용 검증 테스트 — `concept.test.ts` 69개 통과(오답 모델 17개 실행 포함)
- [x] 3. 기존 페이지 연결 — regexp-lookaround·regexp-capture-groups·regexp-flags의 문장과 related 확인
- [x] 4. 순서와 개수 갱신 — navigation e2e 16개 통과, 이전 regexp-lookaround·다음 symbol. 로드맵 14의 완료 기록은 마무리 때 한다
- [x] 5. 전체 검증 — lint·format:check·typecheck 통과, 테스트 파일 238개·10,266개 통과, 빌드 검사 946개 통과, 새 페이지 e2e 8개 통과(공통 코드 변경이 없어 전체 e2e는 생략)
- 최종 검증 중 1/3 묶음이 한 번 실패했다: 검사 6개를 동시에 돌릴 때 기존 `dom-exception`·`form-named-access` 테스트의 Chromium 종료가 10초를 넘겼다(이번 변경과 무관한 파일). 그 묶음만 다시 실행해 80개 파일이 모두 통과했다.
- 리뷰 1차(Sonnet 2개: 정확성·요구사항, 엣지 케이스·테스트): High 5 (모두 `content.mdx` 문장, 수정, 단계 1) · Medium 2 · Low 2 (보고, NFD 안내 1건은 2차에서 반영) → 재리뷰 통과
  - High(수정): 퀴즈 3 설명의 "양옆에 영문자가 있을 때"(반례 `'1한글_'`) / 퀴즈 6 설명의 "두 번 쓴 문자열만"(반례 `String.raw`) / 모델 2B의 "낱말이 시작하는 위치"(단어 문자 기준과 다름) / `'C++'` 문단의 단정과 "두 방법"의 대상 / 마지막 오해의 "그대로 쓰면"이 반대 코드를 가리킴
  - Medium: `concept.test.ts` 본문 설명 값 — 본문에 적힌 true·false를 바꿔도 통과한다(실행으로 확인, 지금 값은 모두 맞음)
  - Medium: `concept.test.ts` 글자 표 — 열 순서나 글자 라벨을 바꿔도 통과한다(실행으로 확인, 지금 표는 맞음)
  - Low: `examples/custom-boundary.js` — 묶음을 `[^\s()]`나 `[가-힣\w]`로 바꿔도 출력이 같아 예제만으로는 구별되지 않는다
  - Low: `content.mdx` — u가 없으면 글자를 UTF-16 코드 유닛으로 센다는 단서가 없다(`\B`가 이모지 안에서도 성공)
- 리뷰 2차(사용자 전달 검토 5건 + 선택 3건): 모두 Node 24 실행과 명세 원문으로 확인하고 반영
  - "뒤쪽 탐색"을 부정 전방 탐색으로 고침 / 풀어 쓴 식을 `(?:…)`로 묶음 / 일반 범주 속성의 값 셋으로 고침 / 부록 B는 브라우저 밖에서 선택 / 패턴 수정자 `(?i:…)`도 같음(Node 24 실행 `false` 확인) / NFC 전제 / 묶음 W는 이 페이지가 정한 것 / `[\B]`
  - 검토와 다르게 반영한 것: UTS #18의 `\w`에 `Ⅷ`이 빠진다는 설명은 맞지 않다(Alphabetic이라 든다). 전각 밑줄만 예로 썼다
  - 재검증: 테스트 파일 238개·10,277개, 빌드 검사 946개, e2e 24개, lint·format:check·typecheck 통과
- 리뷰 3차(사용자 전달 검토 Low 3건): 반영. 부록 B를 끈 파서(regexpp strict)로 페이지의 u·v 없는 패턴을 모두 검사해 `/\p{L}/`와 `[\B]`만 기대는 것을 확인. 용어는 지적된 세 곳 외 같은 표현도 함께 통일
  - 재검증: 테스트 10,277개, 빌드 검사 946개, e2e 24개, lint·format:check·typecheck 통과
- 승인 시점 상태 (계획 문서·검수 가이드 제외):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/regexp-capture-groups/content.mdx
 M app/concepts/regexp-capture-groups/meta.ts
 M app/concepts/regexp-flags/concept.test.ts
 M app/concepts/regexp-flags/meta.ts
 M app/concepts/regexp-lookaround/concept.test.ts
 M app/concepts/regexp-lookaround/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/regexp-word-boundary/
 .gitignore                                     |   1 +
 app/components/concept/ConceptPager.test.tsx   |   4 +-
 app/concepts/regexp-capture-groups/content.mdx |   2 +-
 app/concepts/regexp-capture-groups/meta.ts     |   3 +-
 app/concepts/regexp-flags/concept.test.ts      |   1 +
 app/concepts/regexp-flags/meta.ts              |   3 +-
 app/concepts/regexp-lookaround/concept.test.ts |   2 +
 app/concepts/regexp-lookaround/meta.ts         |   3 +-
 app/lib/concepts.test.ts                       |   6 +-
 docs/content-guide.md                          |   2 +-
 tests/build/build-output.test.ts               |  15 ++
 tests/e2e/a11y.spec.ts                         |   8 +
 tests/e2e/helpers.ts                           |   1 +
 tests/e2e/navigation.spec.ts                   | 231 +++++++++++++------------
 tests/e2e/responsive.spec.ts                   |  20 ++-
 15 files changed, 183 insertions(+), 119 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, 기존 페이지 3개 연결, 순위·등록). 달라진 점:
  - `\b`를 풀어 쓴 식을 `(?:…)`로 묶고, 유니코드 속성 설명을 "일반 범주 속성의 값 셋"으로 좁힘(전달받은 검토).
  - 계획에 없던 `[\B]`, 패턴 수정자, NFC 전제, 묶음 W와 UTS #18의 차이를 본문과 단순화 목록에 더함(전달받은 검토).
  - reviewedAt 2026-12-22 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 5건(본문 문장) 수정·재리뷰 통과. 전달받은 검토 2회(5건과 선택 3건, 다듬기 3건) 모두 반영. 남긴 Medium 2건(테스트 빈틈)과 Low 2건은 보고한 뒤 최종 승인으로 그대로 둠.

### 후속 작업
- [ ] 로드맵 14의 2번 template 요소 계획(시작 전 사용자 확인)
- [ ] (선택) 본문에 적힌 true·false 값과 글자 표의 열 순서·라벨을 본문에서 읽어 대조하는 테스트

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 묶음 W의 차이를 보이는 예로 전각 밑줄만 씀 — 검토가 든 `Ⅷ`은 Alphabetic이라 UTS #18의 `\w`에도 든다. 실행해 보고 뺐다.
- [Claude 판단] 부록 B에 기대는 곳을 "예제 4와 `[\B]`"가 아니라 "u·v 없이 쓴 `\p`와 `[\B]`"로 적음 — 부록 B를 끈 파서로 페이지의 패턴을 모두 검사하니 본문 설명의 `/\p{L}/`도 해당했다.
- [무검토 승인] 백스페이스 함정을 범위에 넣음 — 로드맵에는 없었지만 `\b`를 문자열로 쓸 때 바로 만나는 실수다.
- [무검토 승인] 묶음에 `\p{M}`·`\p{N}`·밑줄까지 넣음 — `\p{L}`만 쓰면 `한글2`, `한글_a`, 결합 부호가 붙은 `cafe`에서 말이 떨어져 나온다.
- [무검토 승인] 형태소 분석과 `Intl.Segmenter`를 뺌 — 정규식의 규칙이 아니다. 대신 `한글은`을 잡지 못하는 한계를 밝힌다.
- 부정 전방 탐색 표기, 풀어 쓴 식의 묶음, 일반 범주, 부록 B의 선택 여부, 패턴 수정자, "유니코드 속성 이스케이프" 용어 — 사용자가 전달한 검토로 반영.

#### 배경지식
- `\b`는 IsWordChar를 양옆에 한 번씩 불러 둘 중 하나만 단어 문자일 때 성공한다. 문자열 바깥은 단어 문자가 아닌 것으로 본다.
- 단어 문자는 영문자·숫자·밑줄 63자다. `u`(또는 `v`)와 `i`를 함께 켜면 긴 s(U+017F)와 켈빈 기호(U+212A)가 더해진다.
- `\p{L}`은 `\p{General_Category=Letter}`의 줄임이고 `u`나 `v`가 있어야 한다. 없으면 부록 B의 문법이 `\p`를 글자 `p`로 읽는다.
- 부록 B는 호스트가 웹 브라우저이면 필수, 그 밖에서는 선택이다.

#### 확인 질문
1. `/\b한글\b/`는 `'한글'`에서 실패하는데 `'A한글B'`에서는 왜 매치하는가?
   <details><summary>답</summary>한글은 단어 문자가 아니고 문자열 바깥도 단어 문자가 아닌 것으로 보아 `'한글'`에는 경계가 없다. `A`와 `B`가 붙으면 양옆 중 하나만 단어 문자인 위치가 생긴다(content.mdx "경계는 양옆 중 하나만…", 예제 3).</details>
2. `\b`를 `(?<=\w)(?!\w)|(?<!\w)(?=\w)`로 바꿔 `cat` 앞에 그대로 붙이면 무엇이 깨지는가?
   <details><summary>답</summary>`|`가 패턴 전체를 갈라 첫 갈래에는 `cat`이 없다. 그래서 `'dog '`에서도 `true`가 된다. `(?:…)`로 묶어야 한다(content.mdx 같은 절, concept.test.ts 탐침).</details>
3. 직접 쓴 경계에서 `\p{L}`만 쓰면 어떤 입력에서 달라지는가? `\p{M}`은 왜 필요한가?
   <details><summary>답</summary>`한글2`와 `한글_a`에서 `한글`이 떨어져 나온다(모델 5C). `\p{M}`이 없으면 `'cafe\u0301'`에서 `cafe`가 매치한다(content.mdx "경계를 직접 쓴다").</details>
4. 첫 글자나 끝 글자가 묶음 밖인 말에서는 왜 `\b`와 부정 탐색의 결과가 다를 수 있는가?
   <details><summary>답</summary>`\b`는 한쪽이 단어 문자여야 하는데 `+`와 공백은 둘 다 아니다. 부정 탐색은 바깥 글자가 단어 문자가 아니기만 하면 된다. 그래서 `'C++ 언어'`에서 앞은 `false`, 뒤는 `true`다(content.mdx 같은 절).</details>
5. `new RegExp('\bcat\b')`는 왜 `'a cat'`에서 `false`인가?
   <details><summary>답</summary>문자열 리터럴의 `'\b'`가 먼저 백스페이스 글자(U+0008)가 되어 패턴에 경계가 없다. `'\\b'`로 써야 한다(예제 6).</details>
