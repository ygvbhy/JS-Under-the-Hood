# 정규식 플래그(regexp-flags) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-11-30
- 기준: `main` @ `579e5f6`

## 0. 요약
- 목적: "정규식의 .은 왜 줄바꿈과 매치되지 않을까"를 묻는 `regexp-flags` 페이지를 추가한다(order 291, 학습 순서 52번째/86, ecmascript, category objects). 플래그가 정하는 정규식 레코드 값([[DotAll]]·[[Multiline]]·[[IgnoreCase]]·[[Unicode]])과 그 값을 보는 명세 단계(CompileAtom의 `.`, CompileAssertion의 `^`·`$`, Canonicalize, 코드 포인트 입력, flags getter)로 s·m·i·u를 설명하고 Node 실행으로 보인다.
- 범위: 새 개념 폴더(ecmascript 예제 6개, 퀴즈 6개, 결과 표 6행, 플래그 표 8행, 흔한 오해 4개, 시뮬레이터 없음)와 regexp-lastindex simplifications·string-replace-split 본문 한 문장·simplifications 연결. 52번째 이후 순위 +1('객체' 검색 목록의 52 이상 포함), e2e·빌드·content-guide 등록. 공통 코드 소스는 바꾸지 않는다.
- 위험: "m이 .을 줄바꿈과 매치시킨다", "$는 끝 줄바꿈 앞에서도", "i는 toLowerCase 비교", "u면 .은 화면의 한 글자", "flags는 쓴 순서" 같은 틀린 모델, 패턴 수정자(ES2025)를 무시한 전칭 서술, 이스케이프(`\u2028`)가 실제 문자로 들어가는 사고.
- 복잡도: 중간 · Consensus: 수행(Architect REVISE: HIGH 1·MEDIUM 2·LOW 6, Critic REVISE: HIGH 1·MEDIUM 4·LOW 5 → 패턴 수정자 한정, i 원인 단계 분리와 I4 모델·예제 3 보강, 치환 횟수 확정, flags getter 증거 줄 추가, 자소 클러스터 연결 문구, 앵커·d행·u+v 출처 정정)
- 미확정: 없음(string-replace-split 연결은 2026-11-30 사용자가 "문구 고치고 연결"을 고름)

## 1. 요구사항
- 로드맵(`.claude/plans/concept-roadmap-extras-6.md` 2번, 2026-11-27 사용자 확정): 제목 "정규식 플래그: .은 왜 줄바꿈과 매치되지 않을까", 31장(서로게이트 쌍은 `string-utf16`), order 291(`string-utf16` 290과 `tagged-templates` 292 사이), ecmascript, 표 + 퀴즈.
- 사용자 선택(2026-11-30):
  - 핵심: `.`이 줄 끝 문자와 매치되지 않고 s로 바뀜, `^`·`$`가 m으로 줄마다 매치, i 플래그, u 없이 `.`이 코드 유닛 하나와 매치되어 서로게이트 쌍을 한 칸으로 보지 못함.
  - 추가 4개 모두: 줄 끝 문자 종류(\r·U+2028·U+2029, NEL은 아님, `$`는 끝 \n 앞에서 매치 안 함), i와 u의 대소문자 비교(Kelvin 기호·ſ·ß), flags 문자열과 플래그 getter(순서 고정, 중복·모르는 플래그 SyntaxError, 프로토타입 getter), u와 문자 클래스(`[😀]`).
  - 시뮬레이터 없음(표 + 퀴즈).
- 유지할 동작: 기존 85개 페이지 내용·순서(52번째 이후 +1 외), 공통 코드.
- 제외 범위: g·y 플래그와 lastIndex(`regexp-lastindex`가 다룸), d·v 플래그(표에 한 줄씩만), 패턴 수정자 `(?s:…)`·`(?i:…)`·`(?m:…)`(ES2025, 패턴 일부의 레코드 값을 바꿈), 패턴 문법 전반(이 페이지는 `.`, `^`, `$`, 문자 그대로의 글자, 문자 클래스 `[ ]`, `+`만 씀), 부록 B의 웹 호환 패턴 문법, 자소 클러스터 분할, 로캘 의존 비교(Intl·localeCompare), replace·split(`string-replace-split` 295), matchAll의 빈 매치 위치 이동(`match-all`).

## 2. 사실과 추정
### 사실 (코드·실행·명세에서 확인)
- 순위: order가 291보다 작은 개념 51개 → 52번째/86. 이전 `string-utf16`(290, 51번째), 다음 `tagged-templates`(292, 52→53번째). `tests/e2e/navigation.spec.ts:477-503`이 string-utf16의 다음(tagged-templates)·tagged-templates의 이전(string-utf16)과 '학습 순서 51 / 85'·'52 / 85'를 고정한다.
- 홈 '객체' 검색(title·summary·tags 대상, `app/lib/concepts.ts:96-98`): 새 개념은 걸리지 않아 22개 그대로다. 순위 목록(`tests/e2e/navigation.spec.ts:120` 이하)의 52 이상이 +1 → `['4','13','23','24','25','26','28','29','31','33','35','36','38','42','56','57','58','60','61','72','80','83']`(Architect가 listConcepts 방식으로 재계산해 확인, 구현 때 다시 확인).
- 개념 수 85 고정 위치: `app/lib/concepts.test.ts:104·111·112`, `app/components/concept/ConceptPager.test.tsx:18·28`, `tests/e2e/navigation.spec.ts:98·106·167`과 각 '/ 85' 줄, `tests/e2e/responsive.spec.ts:1954`. 579e5f6 diff와 같은 자리.
- 등록 패턴(579e5f6과 같음): `tests/e2e/helpers.ts`(PATH 상수), `tests/e2e/a11y.spec.ts`(개념 페이지 케이스), `tests/e2e/responsive.spec.ts`(표 region 가로 스크롤), `tests/build/build-output.test.ts`의 '프리렌더 (static-private-inheritance)' 형식 블록(htmlToText가 &quot;를 풀므로 `["a","b","c"]` 대조는 1674줄 선례와 같음), `docs/content-guide.md` 경로 목록. route.tsx는 `app/concepts/static-private-inheritance/route.tsx`와 같다.
- 겹침(본문 확인):
  - `regexp-lastindex`(280): g·y와 lastIndex. simplifications 1(`app/concepts/regexp-lastindex/meta.ts:94`) "정규 표현식 패턴 문법과 i·m·s·u·v·d 플래그는 다루지 않습니다. 예제의 ^는 문자열의 시작을 뜻하는 것으로만 씁니다. u·v 플래그에서 한 칸이 코드 포인트가 되는 점은 예제 7의 반복문 주의로만 언급합니다."
  - `string-utf16`(290): 서로게이트 쌍, ZWJ 이모지가 코드 포인트 5개라는 것(content.mdx:35), `'ß'.toUpperCase()`가 `'SS'`(예제 6). 자소 클러스터 분할(Intl.Segmenter)은 다루지 않는다(meta.ts:99). 정규식 언급 0건.
  - `string-replace-split`(295, 뒤): `content.mdx:9`와 217줄 퀴즈 explanation이 정규식 `/./`를 "줄 끝 문자를 제외한 아무 글자 하나"로 쓰고, `meta.ts:83`이 "u·v 플래그와 빈 매치에서 위치를 한 칸 넘기는 규칙은 다루지 않습니다". "아무 글자 하나"는 u가 없으면 코드 유닛 하나다(사용자 결정으로 문구를 고쳐 연결, 작업 순서 5).
  - `match-all`(315, 뒤): u 플래그가 빈 매치의 다음 위치를 서로게이트 쌍 단위로 옮긴다는 것(content.mdx:169). 이 페이지는 AdvanceStringIndex를 다루지 않는다.
  - `automatic-semicolon-insertion`·`expressions-statements`: 정규식 리터럴 자체를 미뤘을 뿐 플래그 언급 없음 → 연결하지 않는다.
- 선수 개념·문법 order: property-attributes 150(getOwnPropertyDescriptor·접근자), prototype-chain 170(Object.hasOwn 선례), regexp-lastindex 280(`test`·`match`·g), string-utf16 290. 291보다 뒤: try…catch(error-handling 470, simplifications에 밝힘), JSON(420, `JSON.stringify`는 AGENTS 예제 규칙의 허용 형식이며 앞선 페이지 선례 있음), replace(295, 쓰지 않음). 화살표 함수(250)는 order상 가능하지만 쓰지 않는다.
- 도서 31장의 플래그 범위(s·u·d·v가 31장에 있는지)는 도서로 확인하지 않았으므로 본문·simplifications에 도서 범위를 단정하지 않는다.
- 명세(초안 `tc39.es/ecma262/multipage`와 ES2026판 단일 페이지에서 앵커 확인, 2026-11-30): `sec-compileatom`, `sec-allcharacters`, `sec-compileassertion`, `sec-runtime-semantics-canonicalize-ch`, `sec-regexpinitialize`, `sec-regexpbuiltinexec`, `sec-get-regexp.prototype.flags`, `sec-get-regexp.prototype.dotAll`, `sec-line-terminators`(+ 본문 근거용 `sec-updatemodifiers`, `sec-parsepattern`).
  - RegExpInitialize: flags에 dgimsuvy 밖 글자가 있거나 같은 글자가 두 번이면 SyntaxError. flags의 i·m·s·u·v로 정규식 레코드의 [[IgnoreCase]]·[[Multiline]]·[[DotAll]]·[[Unicode]]·[[UnicodeSets]]를 정한다. u나 v면 패턴을 StringToCodePoints로, 아니면 16비트 요소 각각을 BMP 코드 포인트로 해석(UTF-16 디코딩 안 함). u와 v를 함께 주면 ParsePattern 첫 단계에서 SyntaxError. 리터럴의 중복·모르는 플래그는 IsValidRegularExpressionLiteral에 따른 조기 오류다.
  - UpdateModifiers(ES2025 패턴 수정자): `(?s:…)` 등이 그룹 안에서 레코드의 [[DotAll]]·[[IgnoreCase]]·[[Multiline]]만 바꾼다. 실행: `/a(?s:.)b/.test('a\nb')` true이고 그 flags는 `''`, `/(?m:^b)/.test('a\nb')` true, `/(?i:k)/.test('K')` true, `/(?-i:a)/i.test('A')` false.
  - CompileAtom `Atom :: .`: charSet = AllCharacters, regexpRecord.[[DotAll]]이 true가 아니면 LineTerminator 오른쪽의 코드 포인트를 뺀다. AllCharacters: u·v 중 하나가 있으면 모든 코드 포인트, 없으면 모든 코드 유닛(v+i는 별도 규칙).
  - LineTerminator(12.3): LF U+000A, CR U+000D, LS U+2028, PS U+2029 네 개. U+0085(NEL), VT, FF는 아니다.
  - CompileAssertion `^`: e = 0이거나, [[Multiline]]이고 input[e-1]이 LineTerminator면 성공. `$`: e = 입력 길이이거나, [[Multiline]]이고 input[e]가 LineTerminator면 성공.
  - Canonicalize: u·v 중 하나와 [[IgnoreCase]]가 있으면 CaseFolding.txt의 simple/common 매핑. [[IgnoreCase]]만 있으면 toUppercase 결과가 코드 유닛 하나가 아니면 그대로(ß → 'SS'라 ß 그대로), 원래 값이 128 이상인데 결과가 128 미만이면 그대로(ſ → 'S'라 ſ 그대로), 아니면 결과. Kelvin 기호 U+212A는 toUppercase가 자기 자신이라 그대로이고 'k'는 'K'(U+004B)가 되어 다르다(128 규칙과 무관). 인용 가능(초안·ES2026 같은 문장, u 갈래 NOTE): "The simple mapping always maps to a single code point, so it does not map, for example, ß (U+00DF LATIN SMALL LETTER SHARP S) to ss or SS."
  - RegExpBuiltinExec: flags에 u나 v가 있으면 input = StringToCodePoints(string), 아니면 코드 유닛 목록. "Each element of input is considered to be a character."
  - flags getter: this가 객체가 아니면 TypeError, hasIndices·global·ignoreCase·multiline·dotAll·unicode·unicodeSets·sticky를 차례로 Get해 ToBoolean이 true인 것의 글자(d g i m s u v y)를 붙인다. 이 순서는 알파벳순과 같다. dotAll 등은 RegExp.prototype의 접근자(setter undefined)이고 RegExpHasFlag가 [[OriginalFlags]]를 본다(정규식이 아닌 객체면 TypeError, RegExp.prototype이면 undefined).
- Node v24.22.3 vm 실행(8절 예제 원문): 출력은 expectedOutput과 같고, 파일 첫 줄에 `'use strict';`를 붙여도 6개 모두 출력이 같다. Architect·Critic이 각각 다시 실행해 일치를 확인했다.
- 틀린 모델 16개를 3절 방식으로 치환 실행한 결과는 3절과 같고 모두 정답과 다르다.
- 추가 확인(본문 근거, 예제 아님): `/a.b/.test('a\u000Bb')`·`'a\u000Cb'` true(VT·FF도 줄 끝 문자 아님), `/x$/m.test('x\n')` true, ZWJ 가족 이모지(`'\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'`)에 `/^.$/u` false·`match(/./gu).length` 5, `/^.$/v.test('😀')` true, `new RegExp('a', 'uv')` SyntaxError, `/[a-z]/i.test('\u212A')` false·`/[a-z]/iu` true(Canonicalize NOTE의 예), `RegExp.prototype.dotAll` undefined, dotAll getter를 `{}`에 부르면 TypeError, `/b/d.exec('ab').indices`는 `[[1,2]]`, 위 수정자 4건.

### 추정
- 없음

## 3. 구현 전략
- 직전 개념(static-private-inheritance)과 같은 구성: 도입 → 동작 원리 h3 → 예제(파일 import + 퀴즈) → 결과와 이유(줄 기준 문장, 결과 표, 예제별 설명, 플래그 표, 흔한 오해). 시뮬레이터 없음.
- 설명 축: 정규식 객체를 만들 때 RegExpInitialize가 flags의 글자로 정규식 레코드의 값([[DotAll]] 등)을 정하고, 패턴 의미의 각 단계가 그 값을 본다. `.`이 고르는 문자 집합([[DotAll]], s), `^`·`$`가 성공하는 위치([[Multiline]], m), 비교 전에 글자를 바꾸는 규칙([[IgnoreCase]], i), 패턴과 입력의 한 칸 단위(u)로 나눈다. 패턴 수정자가 이 값을 패턴 일부에서 바꿀 수 있다는 것은 한 문장으로 밝히고 다루지 않는다. "s 플래그일 때만", "플래그가 없으면 반드시" 같은 전칭은 쓰지 않는다.
- 예제는 아래 틀린 모델을 출력으로 배제하도록 짰다. 퀴즈 오답과 본문 근거 모델은 모두 예제 원문에 `rep(src, 찾는 문자열, 바꿀 문자열, 횟수)`로 리터럴 치환(횟수 단언)해 실행한 출력이다. 정규식 replace로 치환하지 않는다.
- 예제 파일의 `\n`·`\r`·`\t`·`\u2028`·`\u2029`·`\u0085`·`\u212A`·`\u017F`·`\uD83D`·`\uDE00`은 **이스케이프 글자 그대로** 파일에 있어야 한다(도구 입력에서 실제 문자로 풀리는 함정, 계획 작성 중에도 두 번 재발). 파일에 그대로 쓰는 비ASCII 글자는 `😀`·`가`·`ß` 셋뿐이다. concept.test·본문의 ZWJ 이모지도 `\u{…}`·`\u200D` 이스케이프로 쓴다. 쓰고 나서 바이트로 확인한다.
- 짝 없는 서로게이트는 출력하지 않는다(string-utf16 simplifications와 같은 기준). 예제 5는 불리언만 출력한다.
- 버린 대안: 시뮬레이터(사용자 선택), replace 사용(295 뒤), `\u{1F600}` 이스케이프를 u 없는 패턴에 쓰기(의미가 달라짐), v 플래그·수정자 예제(표·한 문장으로만), NEL 같은 문자를 리터럴로 파일에 두기(보이지 않아 검토 불가), 예제 3 ß 줄을 길이 규칙의 증거로 쓰기(한 글자씩 비교하는 어떤 모델도 false라 I2만 배제).

### 틀린 모델 (실행으로 배제, 치환 모델 16개)
- M1 `.`은 `\n`만 빼고 매치한다(예제 1, `/a.b/.test` 6곳 → `/a[^\n]b/.test` → `false true / true true true / true true`)
- M2 `.`은 NEL을 포함한 다섯 문자(LF·CR·LS·PS·NEL)를 뺀다(예제 1, 6곳 → `/a[^\n\r\u2028\u2029\u0085]b/.test` → `false true / false false false / false true`)
- N1 m 플래그가 `.`도 줄바꿈과 매치시킨다(예제 2, `/a.b/m.` 1곳 → `/a.b/ms.` → `false true false true / true false true / ["a","b","c"]`)
- N2 `$`는 문자열 끝의 줄바꿈 바로 앞에서도 매치한다(예제 2, `/a$/.test('a\n')` 1곳 → `/a(?=\n?$)/.test('a\n')` → `false true false true / false true true / ["a","b","c"]`)
- I1 i 플래그는 양쪽을 toLowerCase해 비교한다(예제 3, i가 붙은 test 9곳을 각각 1회 → `<문자열>.toLowerCase().includes(<패턴 글자>.toLowerCase())` → `false true true true / true true k true / false false S / false false SS`)
- I2(본문) i 플래그는 문자열 전체를 toUpperCase해 비교한다(같은 9곳 → toUpperCase → `false true true true / false false k true / true true S / true true SS`; 셋째·넷째 줄이 배제)
- I3 u는 i의 비교 방식을 바꾸지 않는다(예제 3, `/iu.` 3곳 → `/i.` → `false true true true / false false k true / false false S / false false SS`)
- I4(본문) u 없는 i도 toUppercase 결과를 예외 없이 쓴다(예제 3, `/s/i.test('\u017F')` 1곳 → `'\u017F'.toUpperCase() === 's'.toUpperCase()` → `false true true true / false true k true / true true S / false false SS`; 셋째 줄이 배제)
- I5(본문) u 없는 i는 ASCII만 대소문자를 무시한다(예제 3, `/\u00E9/i.test('\u00C9')` 1곳 → `'\u00C9' === '\u00E9'` → `false true true false / false true k true / false true S / false false SS`; 첫 줄 넷째 값이 배제)
- U1 `.`은 u 없이도 코드 포인트 하나와 매치한다(예제 4, u 없는 정규식 4곳 `/^.$/.test(smile)`·`/^..$/.test`·`match(/./)`·`/^.$/.test('가')`에 u 추가 → `2 true true / false false / 2 2 / true true / false 5`)
- U3 u는 `.`의 매치 단위를 바꾸지 않는다(예제 4, `/u.` 4곳 → `/.`, `/./u)` 1곳 → `/./)`, `/./gu)` 1곳 → `/./g)` → `2 false false / true true / 1 1 / true true / false 8`)
- G(본문) u가 있으면 `.`이 화면에 보이는 한 글자(자소 클러스터)와 매치한다(예제 4, `/^.$/u.test(family)` → `true`, `family.match(/./gu).length` → `1` → `2 false true / true false / 1 2 / true true / true 1`; 다섯째 줄이 배제)
- C1 u 없이도 `[😀]`는 이모지 하나를 담는다(예제 5, u 없는 정규식 4곳에 u 추가 → `true true / true false / false false false`)
- C2 u는 문자 클래스에 영향이 없다(예제 5, `/u.` 3곳 → `/.` → `false false / true true / true true true`)
- F1 flags는 쓴 순서 그대로다(예제 6, `re.flags` 1곳 → `'yusmig'`, `new RegExp('a', flags).flags` 1곳 → `(new RegExp('a', flags), flags)` → `yusmig a true false / false function / gsy / sm SyntaxError SyntaxError`)
- F4 중복 플래그는 하나로 합쳐진다(예제 6, `new RegExp('a', flags)` 1곳 → `new RegExp('a', [...new Set(flags)].join(''))` → `gimsuy a true false / false function / gsy / ms g SyntaxError`)
- (본문 근거, 모델 치환 아님) flags getter가 정규식 내부 값만 읽는다는 모델은 예제 6 셋째 줄(보통 객체에 `gsy`)이 배제하고, dotAll getter는 내부 값을 보므로 `{}`에 부르면 TypeError다(concept.test 확인 코드).

## 4. 변경 파일
- 추가: `app/concepts/regexp-flags/`(meta.ts, content.mdx, route.tsx, concept.test.ts, examples 6개).
- 수정(연결): `app/concepts/regexp-lastindex/meta.ts:94`의 첫 문장과 related += 'regexp-flags'. reviewedAt 그대로.
- 수정(연결, 사용자 결정): `app/concepts/string-replace-split/content.mdx:9`의 한 문장, `meta.ts:83`의 문장, related += 'regexp-flags'. reviewedAt 그대로.
- 수정(순위·등록): `app/lib/concepts.test.ts`, `app/components/concept/ConceptPager.test.tsx`, `tests/e2e/navigation.spec.ts`, `tests/e2e/helpers.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/responsive.spec.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md`.
- 계획 문서: `.claude/plans/regexp-flags.md`(이 문서), finalize 때 `.claude/plans/concept-roadmap-extras-6.md` 2번 행·진행 기록.
- 변경하지 않음: 공통 코드 소스, 그 밖의 개념 페이지(string-utf16·match-all 포함).

## 5. 위험 요소
- 원인 귀속: 제목 질문의 답을 "줄바꿈은 특별해서"로 쓰지 않는다. CompileAtom이 `.`의 문자 집합에서 LineTerminator 네 개를 빼고, [[DotAll]]이 true면 빼지 않는다. 정규식 객체에서 [[DotAll]]은 RegExpInitialize가 flags의 s로 정한다(작업 순서 2).
- 패턴 수정자: summary·goals·본문에 "s 플래그가 없으면 반드시", "s일 때만" 같은 전칭을 쓰지 않는다. 다루지 않는 것 절과 simplifications 3에 수정자를 밝힌다(작업 순서 1·2).
- 줄 끝 문자 범위: 명세의 LineTerminator 네 개로 한정한다. 예제가 보이는 것은 `.`에서 네 개 모두(\n·\r·LS·PS)와 NEL·탭, s에서는 \n, m에서는 \n과 LS뿐이다. "`^`·`$`의 줄 끝 문자도 네 개"는 명세 근거로 쓰고 예제가 보인 범위와 구분한다. 명세 표 번호는 본문에 쓰지 않는다(판마다 바뀜).
- m의 범위: m은 `^`·`$`만 바꾸고 `.`은 바꾸지 않는다(N1). `$`는 m 없이 끝 \n 앞에서 실패한다(N2).
- i 원인: 줄마다 다른 단계로 쓴다. Kelvin(둘째 줄)은 toUppercase가 자기 자신이라 'K'와 달라서, ſ(셋째 줄)는 128 미만으로 바뀌는 매핑을 쓰지 않는 예외 때문에(셋째 줄의 `'S'` 출력이 toUppercase 결과를 보임, I4 배제), ß(넷째 줄)는 패턴의 한 글자와 문자열의 두 글자를 한 글자씩 비교하므로 false다(I2 배제, 길이 규칙의 증거는 아님 — 명세 서술로만). 인용 NOTE는 u 갈래의 설명이다. "toLowerCase로 비교"라고 쓰지 않는다(I1). 유니코드 데이터 판(Node 24 기준)에 따른다.
- u의 범위: "u면 .이 한 글자"가 아니라 "코드 포인트 하나"(자소 클러스터 아님, ZWJ 이모지 5)로 한정. u는 문자열을 바꾸지 않는다(length 그대로).
- 문자 클래스: u 없는 `[😀]`는 코드 유닛 두 개를 담은 클래스로 해석된다(RegExpInitialize의 BMP 해석). 짝 없는 서로게이트는 출력하지 않는다.
- flags: 순서는 getter 단계 순서(d g i m s u v y)이고 알파벳순과 같다는 점을 밝힌다. 예제 6이 보이는 것은 쓴 순서와 무관(F1), 중복 SyntaxError(F4), getter가 프로퍼티를 읽어 불리언으로 본다(셋째 줄)까지다. u+v의 SyntaxError는 ParsePattern, 리터럴의 조기 오류는 IsValidRegularExpressionLiteral로 출처를 나눠 쓴다.
- 링크 정확성: "자소 클러스터는 string-utf16에서 다룬다"고 쓰지 않는다(그 페이지는 분할을 다루지 않음). "ZWJ로 이은 이모지가 코드 포인트 여러 개라는 점"까지만 가리킨다.
- 이스케이프 함정: 예제·본문·concept.test에 `\u2028` 등을 쓸 때 실제 문자가 들어가지 않았는지 바이트로 확인한다(concept.test 단언)(작업 순서 1·4).
- MDX: 표 칸의 백슬래시·중괄호는 JS 문자열(`{'a\\nb'}`), 표 칸에 `<` 금지, PredictQuiz explanation에 큰따옴표·백슬래시 금지(예제 2 출력의 `["a","b","c"]`는 선택지에서 작은따옴표 JS 문자열), Callout 제목에 맨 중괄호·백슬래시 금지.
- 순위 갱신 누락('객체' 목록 포함) → 잔존 grep과 e2e(작업 순서 4).
- try…catch(470) 선행 사용 → simplifications에 밝힌다.

## 6. 검증 방법
- 정적: lint, format:check, typecheck, npm test, test:build, navigation e2e, `npx playwright test -g "regexp-flags|regexp-lastindex|string-replace-split|정규식 플래그|홈 학습 순서 보기"`.
- 브라우저(dev 서버 재시작 후): (1) /concepts/regexp-flags 학습 순서 52 / 86, 이전 string-utf16·다음 tagged-templates. (2) 결과 표 6행, 플래그 표 8행. (3) 퀴즈 2개 이상 정답·오답 피드백. (4) 375px에서 scrollWidth ≤ innerWidth. (5) 콘솔 오류 없음. (6) 코드 블록에 `\u2028` 등이 이스케이프 글자로 보이고 표 칸의 `\n`이 사라지지 않음. (7) regexp-lastindex의 새 simplifications 문장과 string-replace-split의 고친 본문 문장(링크 이동 포함)·simplifications 문장 렌더.

## 7. 미확정 사항
- 없음. string-replace-split 연결은 사용자가 "문구 고치고 연결"을 골랐다(2026-11-30). 이 페이지(295)는 `/./`를 "줄 끝 문자를 제외한 아무 글자 하나"로 쓰는데(content.mdx:9) u가 없으면 코드 유닛 하나라, 그대로 링크하면 부정확한 원문을 보증하므로 문구를 함께 고친다. 217줄 퀴즈 explanation은 예제가 ASCII라 그대로 둔다.

## 8. 작업 순서

### 1. 예제 6개와 meta
- 대상: `app/concepts/regexp-flags/examples/*.js`, `meta.ts`, `route.tsx`.
- 현재: 폴더 없음.
- 변경: 아래 예제를 글자 그대로 만든다(examples는 Prettier 제외라 줄 번호가 고정된다). 예제 순서·expectedOutput:
  1. `dot-line-terminator.js` — `.`과 줄 끝 문자, s 플래그: `['false true', 'false false false', 'true true']`
  2. `anchors-multiline.js` — `^`·`$`와 m 플래그: `['false true false true', 'false false true', '["a","b","c"]']`
  3. `ignore-case.js` — i 플래그와 u: `['false true true true', 'false true k true', 'false true S', 'false false SS']`
  4. `unicode-dot.js` — u 플래그와 `.`의 매치 단위: `['2 false true', 'true false', '1 2', 'true true', 'false 5']`
  5. `unicode-class.js` — u 플래그와 문자 클래스: `['false true', 'true true', 'false true false']`
  6. `flags.js` — flags 문자열과 플래그 getter: `['gimsuy a true false', 'false function', 'gsy', 'ms SyntaxError SyntaxError']`

#### dot-line-terminator.js
```js
const text = 'a\nb';
console.log(/a.b/.test(text), /a.b/s.test(text));
console.log(/a.b/.test('a\rb'), /a.b/.test('a\u2028b'), /a.b/.test('a\u2029b'));
console.log(/a.b/.test('a\u0085b'), /a.b/.test('a\tb'));
```
#### anchors-multiline.js
```js
const text = 'a\nb';
console.log(/^b/.test(text), /^b/m.test(text), /a$/.test(text), /a$/m.test(text));
console.log(/a.b/m.test(text), /a$/.test('a\n'), /^b/m.test('a\u2028b'));
console.log(JSON.stringify('a\nb\nc'.match(/^./gm)));
```
#### ignore-case.js
```js
console.log(/abc/.test('ABC'), /abc/i.test('ABC'), /ABC/i.test('abc'), /\u00E9/i.test('\u00C9'));
console.log(/k/i.test('\u212A'), /k/iu.test('\u212A'), '\u212A'.toLowerCase(), '\u212A'.toUpperCase() === '\u212A');
console.log(/s/i.test('\u017F'), /s/iu.test('\u017F'), '\u017F'.toUpperCase());
console.log(/ß/i.test('SS'), /ß/iu.test('SS'), 'ß'.toUpperCase());
```
#### unicode-dot.js
```js
const smile = '😀';
console.log(smile.length, /^.$/.test(smile), /^.$/u.test(smile));
console.log(/^..$/.test(smile), /^..$/u.test(smile));
console.log(smile.match(/./)[0].length, smile.match(/./u)[0].length);
console.log(/^.$/.test('가'), /^.$/u.test('가'));
const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
console.log(/^.$/u.test(family), family.match(/./gu).length);
```
#### unicode-class.js
```js
const smile = '😀';
console.log(/^[😀]$/.test(smile), /^[😀]$/u.test(smile));
console.log(/^[😀]+$/.test(smile), /^[😀]+$/.test('\uDE00\uD83D'));
console.log(/^[😀]+$/u.test('\uDE00\uD83D'), /[😀]/.test('\uD83D'), /[😀]/u.test('\uD83D'));
```
#### flags.js
```js
const re = /a/yusmig;
console.log(re.flags, re.source, re.dotAll, /a/.dotAll);
console.log(Object.hasOwn(re, 'dotAll'), typeof Object.getOwnPropertyDescriptor(RegExp.prototype, 'dotAll').get);
const getFlags = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags').get;
console.log(getFlags.call({ sticky: true, global: true, dotAll: 1 }));
function make(flags) {
  try {
    return new RegExp('a', flags).flags;
  } catch (e) {
    return e.name;
  }
}
console.log(make('sm'), make('gg'), make('x'));
```

- meta:
  - slug `regexp-flags`, title "정규식 플래그: .은 왜 줄바꿈과 매치되지 않을까", category `objects`(regexp-lastindex·match-all과 같음), order 291, reviewedAt null.
  - summary(160자 이하, '객체' 없음, 전칭 없음): "정규식의 .이 줄 끝 문자와 매치되지 않는 이유와 이를 바꾸는 s 플래그, m 플래그가 바꾸는 ^와 $, i 플래그의 대소문자 비교, u 플래그가 정하는 매치 단위, flags 문자열을 실행으로 확인합니다."
  - tags: '정규 표현식', 'RegExp', '플래그', 'dotAll', 'multiline', 'ignoreCase', 'unicode', 'flags', '줄 끝 문자', '서로게이트 쌍', 'case folding'.
  - goals(백틱 금지, 4개): (1) .이 줄 끝 문자 네 개를 뺀 문자와 매치하고 s 플래그가 켜는 dotAll이 그 제외를 없앤다는 것으로 줄바꿈 매치 결과를 설명할 수 있다. (2) m 플래그가 ^와 $의 성공 위치만 바꾸고 .은 바꾸지 않는다는 것을 예측할 수 있다. (3) i 플래그의 비교가 u 플래그 유무에 따라 toUppercase 기반 규칙과 simple case folding으로 나뉜다는 것을 설명할 수 있다. (4) u 플래그가 패턴과 문자열을 코드 포인트 단위로 보게 해 .과 문자 클래스의 결과가 달라지고, flags 문자열이 정해진 순서로 만들어진다는 것을 예측할 수 있다.
  - prerequisites: regexp-lastindex(정규 표현식의 g 플래그), string-utf16(문자열 길이와 UTF-16), property-attributes(프로퍼티 어트리뷰트와 접근자).
  - related: regexp-lastindex, string-utf16, match-all, string-replace-split, property-attributes, prototype-chain.
  - simplifications(7개):
    1. 예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고 console은 호스트 API다. 모든 예제는 파일 첫 줄에 'use strict';를 붙여도 출력이 같다. 실행 환경은 Node 하나다.
    2. 예제 6은 오류를 보이려고 try…catch와 e.name을 쓴다. 오류 처리는 try/catch/finally 개념에서 다룬다.
    3. 패턴 문법은 ., ^, $, 문자 그대로의 글자, 문자 클래스 [ ], 수량자 +만 쓰고 그 밖의 문법은 다루지 않는다. 패턴의 일부에서 i·m·s를 켜고 끄는 패턴 수정자((?s:…) 등, ES2025)와 u 플래그가 없는 패턴에 적용되는 부록 B의 웹 호환 문법도 다루지 않는다.
    4. g·y 플래그와 lastIndex는 정규 표현식의 g 플래그 개념에서 다루고, d·v 플래그는 플래그 표의 한 줄로만 다룬다. u 플래그가 빈 매치 뒤의 다음 위치를 정하는 방식은 matchAll 개념에서 다룬다.
    5. i 플래그의 비교는 호스트가 따르는 유니코드 데이터 판에 따르며 로캘과는 무관하다(Node 24 기준으로 확인). Canonicalize의 단계는 풀어 썼고 v와 i를 함께 쓴 경우의 규칙은 다루지 않는다.
    6. u 플래그의 한 칸은 코드 포인트이며 화면에 보이는 한 글자(자소 클러스터)가 아니다. 서로게이트 쌍과, ZWJ로 이은 이모지가 코드 포인트 여러 개라는 점은 문자열 길이와 UTF-16 개념에서 다루고, 자소 클러스터 분할은 다루지 않는다. 짝 없는 서로게이트는 호스트마다 출력이 달라 불리언 결과로만 보인다.
    7. 명세 링크는 현재 초안을 가리킨다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 썼다.
  - references: 명세 9개(CompileAtom `sec-compileatom`, AllCharacters `sec-allcharacters`, CompileAssertion `sec-compileassertion`, Canonicalize `sec-runtime-semantics-canonicalize-ch`, RegExpInitialize `sec-regexpinitialize`, RegExpBuiltinExec `sec-regexpbuiltinexec`, get RegExp.prototype.flags `sec-get-regexp.prototype.flags`, get RegExp.prototype.dotAll `sec-get-regexp.prototype.dotAll`, Line Terminators `sec-line-terminators`) + MDN 6개(Guide/Regular_expressions, RegExp/dotAll, RegExp/multiline, RegExp/ignoreCase, RegExp/unicode, RegExp/flags — 모두 200 확인, 2026-11-30).
- 이유: 본문과 퀴즈가 이 출력에 기대고, 시뮬레이터가 없으므로 예제가 유일한 실행 근거다.
- 주의사항: 예제 파일 끝 개행 1개, 탭 없음. 이스케이프는 글자 그대로(3절). `e.name`만 쓴다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t regexp-flags` 통과(6개 출력 일치), 예제 원문이 이 절과 글자까지 같음(스크립트로 대조), 비ASCII 글자는 😀·가·ß뿐(스크립트), summary 160자 이하.

### 2. 본문 동작 원리
- 대상: `content.mdx`의 도입과 `## 동작 원리`.
- 변경: 도입 문단(질문: "`/a.b/.test('a\nb')`는 왜 false일까요? `.`은 아무 글자와 매치된다고 배웠는데…", 플래그가 바꾸는 네 가지를 확인한다는 안내, g·y는 [정규 표현식의 g 플래그](/concepts/regexp-lastindex) 링크) 뒤 h3 7개:
  1. `.은 줄 끝 문자를 뺀 문자와 매치한다` — RegExpInitialize가 flags로 레코드 값을 정한다는 것(한 번만 설명), CompileAtom·AllCharacters, LineTerminator 네 개(LF·CR·LS·PS), NEL·VT·FF·탭은 해당 없음, [[DotAll]](s 플래그로 켜짐)이면 빼지 않음.
  2. `m 플래그는 ^와 $가 성공하는 위치만 바꾼다` — CompileAssertion, [[Multiline]](m), m 없는 `$`는 끝 \n 앞에서 실패, m은 `.`과 무관, `^`·`$`가 보는 줄 끝 문자도 같은 네 개(명세 근거, 예제는 \n과 LS).
  3. `i 플래그는 비교하기 전에 글자를 바꾼다` — Canonicalize 두 갈래. u 없는 갈래는 toUppercase와 두 예외, 줄마다 원인을 나눔(Kelvin: 자기 자신, ſ: 128 예외·셋째 줄 'S', ß: 한 글자씩이라 SS와 다름). u 갈래는 simple case folding, NOTE 인용 1문장(ß). `'ß'.toUpperCase()`가 'SS'인 것은 [문자열 길이와 UTF-16](/concepts/string-utf16)에서 본 것과 같지만 정규식은 글자 하나씩 바꾼다.
  4. `u 플래그는 한 칸을 코드 포인트로 바꾼다` — RegExpInitialize(패턴)·RegExpBuiltinExec(입력)의 StringToCodePoints, [문자열 길이와 UTF-16](/concepts/string-utf16)의 서로게이트 쌍 전제, u는 문자열 자체(length)를 바꾸지 않음, 한 칸은 코드 포인트이지 화면의 한 글자가 아님(ZWJ 이모지).
  5. `u가 없으면 문자 클래스도 코드 유닛을 담는다` — `[😀]`가 두 코드 유닛의 클래스, 거꾸로 된 순서·반쪽도 매치.
  6. `flags는 정해진 순서로 만든 문자열이다` — flags getter 단계(d g i m s u v y, 알파벳순과 같음, 각 프로퍼티를 Get해 ToBoolean — 예제 6 셋째 줄), dotAll 등은 RegExp.prototype의 접근자([프로퍼티 어트리뷰트와 접근자](/concepts/property-attributes)), RegExpInitialize의 SyntaxError(중복·모르는 글자), u와 v를 함께 주면 ParsePattern의 SyntaxError, 리터럴의 중복 플래그는 실행 전 조기 오류라 생성자로 보인다.
  7. `이 페이지가 다루지 않는 것` — 1절 제외 범위 요약(패턴 수정자는 "패턴의 일부에서 [[DotAll]]·[[IgnoreCase]]·[[Multiline]]을 바꿀 수 있다"는 한 문장, [matchAll](/concepts/match-all) 링크 포함).
- 이유: 제목 질문의 답(1)과 대비(2)를 명세 단계로 묶는다.
- 주의사항: 5절 위험 요소. 영어 인용은 Canonicalize NOTE 한 문장만. 본문 인라인 코드의 `\u2028`도 이스케이프 글자 그대로(실제 문자 금지). 문장을 끼운 뒤 다음 문장의 지시어를 다시 읽는다.
- 완료 조건: h3 7개가 이 목록과 같음(concept.test), 동작 원리 링크 4종(`[정규 표현식의 g 플래그](/concepts/regexp-lastindex)`, `[문자열 길이와 UTF-16](/concepts/string-utf16)`, `[프로퍼티 어트리뷰트와 접근자](/concepts/property-attributes)`, `[matchAll](/concepts/match-all)`)이 있음(concept.test), content-integrity 통과, content.mdx에 U+2028·U+2029·U+0085·U+200D 실제 문자 0개.

### 3. 예제·퀴즈·결과와 이유
- 대상: `content.mdx`의 `## 예제`, `## 결과와 이유`.
- 변경:
  - 예제 절 머리 문단: vm 스크립트 실행, 'use strict' 붙여도 같음, console은 호스트 API.
  - 예제마다 `file=` 블록 + PredictQuiz(전체 출력 질문). 선택지(` / `는 줄 구분)와 answer:
    | 예제 | 선택지(순서대로) | answer |
    | - | - | - |
    | 1 | M1 `false true / true true true / true true`, 정답 `false true / false false false / true true`, M2 `false true / false false false / false true` | 1 |
    | 2 | 정답 `false true false true / false false true / ["a","b","c"]`, N1 `false true false true / true false true / ["a","b","c"]`, N2 `false true false true / false true true / ["a","b","c"]` | 0 |
    | 3 | I1 `false true true true / true true k true / false false S / false false SS`, I3 `false true true true / false false k true / false false S / false false SS`, 정답 `false true true true / false true k true / false true S / false false SS` | 2 |
    | 4 | U3 `2 false false / true true / 1 1 / true true / false 8`, 정답 `2 false true / true false / 1 2 / true true / false 5`, U1 `2 true true / false false / 2 2 / true true / false 5` | 1 |
    | 5 | 정답 `false true / true true / false true false`, C1 `true true / true false / false false false`, C2 `false false / true true / true true true` | 0 |
    | 6 | F1 `yusmig a true false / false function / gsy / sm SyntaxError SyntaxError`, F4 `gimsuy a true false / false function / gsy / ms g SyntaxError`, 정답 `gimsuy a true false / false function / gsy / ms SyntaxError SyntaxError` | 2 |
    explanation은 정답 이유 + 각 오답이 3절의 어느 모델인지.
  - 결과와 이유: 첫머리 줄 기준 문장 → 결과 표 6행(aria-label "예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)") → 예제별 설명(각 줄이 어떤 모델을 배제하는지, I2는 예제 3 셋째·넷째 줄, I4는 셋째 줄) → 플래그 표 → 흔한 오해 4개.
  - 플래그 표(aria-label "플래그 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)", 열: 플래그 / getter / 바꾸는 것 / 다루는 곳), flags 순서대로 8행:
    1. d / hasIndices / 매치 결과에 매치와 캡처 그룹의 시작·끝 위치(indices)를 더한다 / 다루지 않음
    2. g / global / lastIndex부터 찾고 lastIndex를 바꾼다 / 정규 표현식의 g 플래그
    3. i / ignoreCase / 비교 전에 글자를 Canonicalize로 바꾼다 / 예제 3
    4. m / multiline / ^와 $가 줄 끝 문자 옆에서도 성공한다 / 예제 2
    5. s / dotAll / .이 줄 끝 문자와도 매치한다 / 예제 1
    6. u / unicode / 패턴과 문자열의 한 칸을 코드 포인트로 본다 / 예제 4·5
    7. v / unicodeSets / u처럼 코드 포인트 단위이며 문자 클래스 문법을 넓힌다(u와 함께 쓸 수 없음) / 다루지 않음
    8. y / sticky / lastIndex 위치에서만 시도한다 / 정규 표현식의 g 플래그
  - 흔한 오해 Callout 4개(title): "m 플래그를 붙이면 .이 줄바꿈과 매치된다", "$는 문자열 끝의 줄바꿈 바로 앞에서도 매치된다", "i 플래그는 양쪽을 toLowerCase해 비교한다", "u 플래그를 붙이면 .이 화면에 보이는 한 글자와 매치된다".
- 이유: 결과 표·퀴즈가 expectedOutput과 오답 모델 실행에 묶여 자동 대조된다.
- 주의사항: 표 칸 `<` 금지, 코드 칸 nowrap, MDX 중괄호·백슬래시는 JS 문자열, Callout 제목에 맨 중괄호 금지. 예제 2 정답의 `["a","b","c"]`를 선택지·결과 표에 넣을 때 따옴표가 깨지지 않게 한다(concept.test 선택지 파서 확인).
- 완료 조건: 퀴즈 6개 선택지·answer가 이 표와 같음, 결과 표 행 6·플래그 표 행 8(concept.test), result-tables 통과, content-integrity 통과.

### 4. concept.test·순서·등록
- 대상: `concept.test.ts`, 2절 "개념 수 85 고정"·"등록 패턴"의 파일, navigation 순위.
- 변경:
  - concept.test(static-private-inheritance 구성 재사용):
    - 예제 파일 조건(6개 순서·file= 순서, eval 없음, 첫 줄 지시어 없음, 비ASCII 글자는 😀·가·ß뿐, `\u2028`·`\u2029`·`\u0085`·`\u212A`·`\u017F` 이스케이프 문자열이 해당 파일에 있음).
    - `'use strict';` 접두로 6개 출력이 같다.
    - 틀린 모델: 3절의 치환 모델 16개를 3절의 찾는 문자열·횟수 그대로 `rep()`로 치환해 실행한 출력이 퀴즈 오답 문자열(I2·I4는 본문 문장의 출력)과 같다. 정규식 replace 금지.
    - 퀴즈 6개 선택지·answer, explanation 따옴표·백슬래시 금지, answer 위치가 모두 같지는 않다.
    - 결과 표 6행 = expectedOutput, 플래그 표 8행·첫 열 순서가 `'dgimsuvy'`.
    - 본문의 실행 근거: 2절 "추가 확인" 목록 전부(VT·FF, `/x$/m`, ZWJ 이모지(이스케이프로), v 플래그 `.`, uv SyntaxError, `[a-z]` Kelvin, RegExp.prototype.dotAll undefined, dotAll getter의 `{}` TypeError, d indices, 패턴 수정자 4건).
    - 메타 조건: summary 160자 이하·'객체' 없음, order 291, category objects, reviewedAt null, goals 백틱 없음, simplifications 7개, h3 7개, Callout 4개 제목, 인용문은 Canonicalize NOTE 문장, 독자용 본문에 "테스트"·eval 없음, 제목·Callout에 맨 중괄호 없음, content.mdx·concept.test.ts에 U+2028·U+2029·U+0085·U+200D 실제 문자 없음.
  - 순위·등록: 개념 수 85→86, navigation의 52 이상 순위 +1과 새 블록(52 / 86, 이전 string-utf16·다음 tagged-templates), '객체' 22개 유지·순위 목록 52 이상 +1, helpers PATH, a11y 케이스 '개념 페이지: 정규식 플래그', responsive(표 region 2개 가로 스크롤, 홈 카드 86), build-output 블록(region 2개, details 6개 이상, 정답 문자열 6개 htmlToText), content-guide 경로 목록에 `regexp-flags`.
- 이유: 개념 수·순위가 여러 테스트에 고정되어 있고, 오답 모델이 실제 실행과 맞는지 자동으로 지킨다.
- 주의사항: navigation 순위 변경은 기계적 +1이지만 51 이하는 그대로 둔다. 기존 케이스는 고치지 않고 추가만 한다(content-guide 규칙).
- 완료 조건: concept.test 통과, `grep -rnE "/ 85([^0-9]|$)|toHaveCount\(85\)|85번째|toBe\(85\)" tests app` 잔존 0건(86으로 바뀜), '객체' 순위 목록을 listConcepts로 계산한 값과 같음, build-output 새 블록 통과.

### 5. 연결
- 대상: `app/concepts/regexp-lastindex/meta.ts:94`, `app/concepts/string-replace-split/content.mdx:9`, `app/concepts/string-replace-split/meta.ts:83`.
- 변경: regexp-lastindex 첫 문장 → "정규 표현식 패턴 문법과 d·v 플래그는 다루지 않고, i·m·s·u 플래그는 정규식 플래그 개념에서 다룹니다." 나머지 두 문장 그대로. related += 'regexp-flags'. reviewedAt 그대로.
  - string-replace-split content.mdx:9의 "`/./`처럼 정규식으로 주었을 때만 줄 끝 문자를 제외한 아무 글자 하나에 매치되는 기호가 됩니다." → "`/./`처럼 정규식으로 주었을 때만 줄 끝 문자를 제외한 문자 하나(u 플래그가 없으면 코드 유닛 하나)에 매치되는 기호가 됩니다([정규식 플래그](/concepts/regexp-flags))." 그 문장만 바꾼다.
  - string-replace-split meta.ts:83 "u·v 플래그와 빈 매치에서 위치를 한 칸 넘기는 규칙은 다루지 않습니다." → "u 플래그가 정하는 매치 단위는 정규식 플래그 개념에서 다루고, v 플래그와 빈 매치에서 위치를 한 칸 넘기는 규칙은 다루지 않습니다." related += 'regexp-flags'. reviewedAt 그대로.
- 이유: AGENTS.md 링크 규칙(하위 주제를 실제로 다룰 때 simplifications에서 개념 이름으로 가리키고 related에 더함). 새 페이지는 i·m·s·u를 예제로 다루고 d·v는 표 한 줄뿐이라 d·v는 "다루지 않음"에 남긴다.
- 주의사항: 바꾸는 범위는 지정한 문장뿐이다.
- 완료 조건: diff가 이 절의 문장·related 추가뿐, content-integrity(related slug 존재) 통과.

### 6. 전체 검증
- 대상: 저장소 전체.
- 변경: 없음(검증만).
- 완료 조건: lint·format:check·typecheck·npm test·test:build·navigation e2e·`-g "regexp-flags|regexp-lastindex|string-replace-split|정규식 플래그|홈 학습 순서 보기"` 통과, 6절 브라우저 시나리오 7개 확인.

## 9. 추가 개선 후보
- regexp-lastindex content.mdx:56(u·v에서 한 칸이 코드 포인트)과 match-all content.mdx:169에 새 페이지로 가는 본문 링크(Architect 제안, 범위 밖).
- 예제 1에 s와 \r·LS를 함께 쓴 줄, 예제 2에 m과 \r을 함께 쓴 줄(Critic 제안, 명세 근거로 충분해 넣지 않음).

## 변경 이력
- 2026-11-30 (리뷰 지적, Opus 명세 리뷰 High 1·Medium 3·Low 8): High — 예제 3이 "u 없는 i는 ASCII만 무시한다" 모델(I5)을 배제하지 못함 → 첫 줄에 `/\u00E9/i.test('\u00C9')`(true)를 더하고 I5를 본문 근거 모델로 추가, I1·I2 치환 9곳. Medium — 예제 4에 ZWJ 가족 이모지 줄(`false 5`)을 더해 자소 클러스터 모델(G, 본문)을 배제하고 U3 치환을 `/u.` 4곳·`/./u)`·`/./gu)`로, string-replace-split content.mdx:50의 같은 표현도 9줄과 같이 고침, 다루지 않는 것 절의 replace·split을 string-replace-split 링크로. Low — toUppercase와 toUpperCase가 같은 변환이라는 문장, simplifications 5에 AllCharacters 포함, '호스트'를 '구현(엔진)'으로, 동작 원리 도입 문장 범위, 플래그 표 u행에 i 비교 규칙, Callout 1 '플래그 중에서는', '확인용 코드' 정의 문장, concept.test 보강(ZWJ 문자열 대조·dotAll typeof·결과 설명의 모델 문장 대조). 퀴즈 3·4 선택지는 새 출력으로. 요구사항 범위 안의 High 수정이라 재승인 없음 — 영향 단계 1·2·3·4·5
- 2026-11-30 (사용자 외부 검토, 낮음 3·사소 4·선택 1): 도입과 플래그 표 u행에 'u는 패턴 문법도 바꾸지만 다루지 않음'(코드 포인트·속성 이스케이프 허용, 부록 B 불가) / 첫 절의 '줄바꿈이 특별해서가 아니다' 대비를 '특별 취급되는 것은 LineTerminator 네 개이고 제외 단계로 정해짐'으로 / v행을 '입력은 코드 포인트 단위지만 클래스가 여러 코드 포인트 문자열과도 매치'로, 동작 원리 도입에 v→[[UnicodeSets]]·이때 [[Unicode]] false / m행을 '^는 바로 뒤, $는 바로 앞' / simplifications 3에 16진수 네 자리 유니코드 이스케이프와 패턴·문자열 이스케이프의 해석 단계 / '정규식 객체에서 [[DotAll]]'을 '정규식 레코드의' / simplifications 5의 로캘 무관을 명세 근거로, Node 24는 출력 확인으로 분리 / 선택 사항: s의 CR·LS·PS를 확인용 코드로 확인해 '명세의 서술에 따른 것' 유보 2곳을 바꿈(예제 1은 그대로). concept.test에 실행 근거 3개(s와 CR·LS·PS, u 패턴 문법, v 문자열 클래스·unicode false)와 표 u·m행 단언. 요구사항 범위 안 수정이라 재승인 없음 — 영향 단계 2·3·4

## 구현 진행

- baseline (2026-11-30, `579e5f6`): lint 오류 0 / format:check 통과 / typecheck 오류 0 / npm test 199 파일 6948개 통과
- [x] 1. 예제 6개와 meta — 예제 6개가 계획 원문(scratchpad 검증본)과 cmp 일치, 비ASCII는 😀·가·ß뿐, examples.test 6개 통과, summary 115자, meta는 계획 항목과 같음(메인 확인), route.tsx는 static-private-inheritance와 동일. content.mdx는 placeholder(2단계에서 교체)
- [x] 2. 본문 동작 원리 — h3 7개 계획 문구 그대로, 링크 5종(regexp-lastindex·string-utf16·property-attributes·match-all·error-handling), content.mdx에 U+2028·U+2029·U+0085·U+212A·U+200D·U+017F 실제 문자 0개. 메인 검토로 `match(/./)`를 "돌려준 배열의 0번 요소"로(본문·퀴즈·결과 설명 3곳), 예제 6 "정렬되고"를 "getter의 순서대로"로, matchAll 범위를 "u 플래그가 빈 매치 뒤의 다음 위치"로 고침
- [x] 3. 예제·퀴즈·결과와 이유 — 퀴즈 answer [1,0,2,1,0,2]·선택지 계획 표와 같음, 결과 표 6행·플래그 표 8행, Callout 4개, content-integrity·result-tables·examples 1995개 통과, prettier 통과
- [x] 4. concept.test·순서·등록 — concept.test 66개 통과, 85 잔존 grep 0건, '객체' 22개·순위 목록을 sortByOrder(listConcepts())로 계산한 값과 같음, 치환 모델은 14개(계획의 '13개' 표기를 14개로 정정, 하위 에이전트 지적), concept.test·content.mdx 실제 문자 0개 단언 포함
- [x] 5. 연결 — regexp-lastindex meta 첫 문장·related, string-replace-split content.mdx:9 한 문장·meta.ts:83·related가 계획 문장과 같음(메인 diff 확인), reviewedAt 그대로
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 200 파일 7039개, test:build 677개, navigation e2e 16개, `-g "regexp-flags|regexp-lastindex|string-replace-split|정규식 플래그|홈 학습 순서 보기"` 12개 통과. 브라우저(dev 재시작): 52 / 86·이전 string-utf16·다음 tagged-templates, 표 6·8행, 퀴즈 6개 정답·오답 피드백, 375px scrollWidth 375/375, 콘솔 오류 0·4xx 0, 코드 블록 이스케이프 그대로(실제 문자 0), string-replace-split·regexp-lastindex 새 문장·링크 렌더
- 리뷰 1차(Opus 명세): High 1 · Medium 3 · Low 8 → High·Medium 모두, Low는 1~10 중 9개 수정(변경 이력 2026-11-30). 예제 3 첫 줄에 é 줄(I5 배제), 예제 4에 가족 이모지 줄(G 배제), 치환 모델 16개, 결과 설명의 모델 문장 12개를 모델 실행 출력과 대조하는 단언 추가, string-replace-split 50줄 같은 표현 수정. 메인 재검토로 '확인용 코드' 정의 문장을 괄호 밖으로 옮김
  - 남긴 Low: `app/concepts/regexp-flags/content.mdx` 플래그 표 g행은 exec/test 기준 단순화(표 아래 문장으로 밝히지 않음, 영향 작음) / `.claude/plans/regexp-flags.md`에 ſ 실제 문자(문서 본문, 배포 파일 아님)
  - 확인 필요(범위 밖): `app/concepts/match-all/content.mdx:41`의 `[[Unicode]]`는 RegExpStringIterator 슬롯(u·v 반영)이고 새 페이지의 `[[Unicode]]`는 RegExp Record 필드(u만)라 같은 이름이 다른 뜻으로 읽힐 수 있음 — 사용자 판단
- 리뷰 2차(사용자 외부 검토): 낮음 3 · 사소 4 · 선택 1 → 모두 반영(변경 이력 2026-11-30 두 번째 항목). 재검증: lint·format:check·typecheck, npm test 200 파일 7052개, test:build 677개, navigation e2e 16개, `-g` 12개 통과, dev 서버에서 바뀐 문장·표 칸 렌더와 콘솔 오류 0 확인
- reviewedAt: 사용자 요청으로 이 페이지와 static-private-inheritance 모두 2026-11-30으로 기록(남은 '검토 중' 페이지 0개)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. ecmascript 예제 6개·퀴즈 6개·결과 표 6행·플래그 표 8행·흔한 오해 4개, 시뮬레이터 없음, order 291(52번째/86), regexp-lastindex·string-replace-split 연결. reviewedAt은 사용자 요청으로 2026-11-30.
- 계획과 달라진 점(모두 변경 이력에 기록, 요구사항·범위 변화 없음):
  - Opus 리뷰로 예제 3 첫 줄에 U+00E9와 U+00C9 비교를, 예제 4에 ZWJ 가족 이모지 줄을 더해 "u 없는 i는 ASCII만 무시"·"u면 화면의 한 글자" 모델을 실행으로 배제했다. 치환 모델은 계획의 13개에서 16개로 늘었다.
  - 외부 검토로 u의 패턴 문법 변화·v의 문자열 클래스·[[UnicodeSets]]를 한 구절씩 밝히고, s의 CR·LS·PS를 확인용 코드로 확인해 '명세의 서술에 따른 것' 유보를 바꿨다.

### 코드 리뷰
- 리뷰 3회(계획 단계 Architect·Critic, Opus 명세, 사용자 외부 검토)의 지적을 모두 고쳤다. Consensus HIGH(패턴 수정자 반례)는 전칭 표현 제거와 다루지 않는 것 한 문장으로, Opus High(예제 3 증거 부족)는 예제 보강으로 해결했다.
- 남긴 항목: 플래그 표 g행의 exec/test 기준 단순화(Low), match-all의 `[[Unicode]]`와 이 페이지의 `[[Unicode]]`가 다른 대상이라는 표기 차이(범위 밖, 사용자 판단).

### 후속 작업
- [ ] (선택) match-all content.mdx:41의 `[[Unicode]]`(RegExpStringIterator 슬롯, u·v 반영)를 새 페이지의 정규식 레코드 필드와 구별되게 다듬기
- [ ] (선택) regexp-lastindex content.mdx:56과 match-all content.mdx:169에서 새 페이지로 가는 본문 링크(계획 9절)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 예제 3 첫 줄에 U+00E9 패턴과 U+00C9 문자열의 i 비교(true)를 더했다 — 대안: 켈빈 기호·U+017F·ß만 두기. 이유: 그 셋은 모두 u 없이 false라 "u 없는 i는 ASCII만 무시한다"는 틀린 모델에서도 같은 출력이 나온다. U+00E9 줄은 그 모델이면 false라 모델을 가른다.
- [Claude 판단] 예제 4에 ZWJ 가족 이모지 줄(`false 5`)을 더했다 — 이유: 이모지 하나(서로게이트 쌍)만으로는 "u면 .이 화면의 한 글자와 매치한다"는 모델과 "코드 포인트 하나"를 가르지 못한다. 코드 포인트 다섯 개인 글자는 두 모델의 출력이 다르다.
- [Claude 판단] ES2025 패턴 수정자 `(?s:…)` 때문에 "s 플래그일 때만" 같은 전칭을 summary·goals·본문에서 없애고, 다루지 않는 것 절에 "수정자를 쓰지 않은 패턴을 전제"로 한 문장을 두었다 — 대안: 수정자를 본문에서 설명. 이유: 페이지의 질문은 플래그이고, 수정자는 [[DotAll]] 등을 패턴 일부에서만 바꾸는 별도 문법이다.
- [Claude 판단] i의 원인을 줄마다 Canonicalize의 다른 단계로 나눴다 — U+00E9는 비ASCII도 toUppercase로 바꾼다는 근거, 켈빈 기호는 toUppercase가 자기 자신, U+017F는 128 이상→128 미만 매핑을 쓰지 않는 예외, ß는 한 글자씩 비교(길이 규칙의 근거는 명세). 이유: "toLowerCase로 비교한다"는 흔한 설명이 켈빈 기호에서 틀린다.
- [Claude 판단] 외부 검토의 선택 사항은 예제 1을 바꾸지 않고 확인용 코드로 처리했고, 예제 3을 리터럴 é로 바꾸지 않고 simplifications에 유니코드 이스케이프를 더했다 — 이유: 예제 출력을 바꾸면 퀴즈·표·모델·빌드 테스트가 모두 바뀌고, 실제 é 문자는 이스케이프 함정 방지 단언(실제 문자 금지)에 걸린다.
- 범위 선택: extras 4개(줄 끝 문자 종류, i와 u, flags와 getter, u와 문자 클래스)를 모두 넣고 표 + 퀴즈로 했고, string-replace-split은 문구를 고치고 연결했다(사용자 선택).

#### 배경지식
- CompileAtom은 `.`을 AllCharacters에서 LineTerminator(LF·CR·LS·PS) 네 개를 뺀 집합으로 만들고, 정규식 레코드의 [[DotAll]]이 true면 빼지 않는다. NEL·탭·세로 탭·폼 피드는 줄 끝 문자가 아니다.
- CompileAssertion에서 `^`는 위치 0이거나 [[Multiline]]이고 바로 앞이 줄 끝 문자일 때, `$`는 입력 끝이거나 [[Multiline]]이고 그 위치가 줄 끝 문자일 때 성공한다. m은 `.`을 바꾸지 않는다.
- Canonicalize는 u·v가 없으면 toUppercase(단, 결과가 코드 유닛 하나가 아니거나 128 이상→128 미만이면 원래 글자), 있으면 CaseFolding.txt의 simple·common 매핑을 쓴다. 둘 다 로캘과 무관하다.
- u·v가 있으면 RegExpInitialize는 패턴을 코드 포인트로, RegExpBuiltinExec는 입력을 코드 포인트로 나눈다. 그래서 u 없는 `[😀]`는 코드 유닛 두 개의 클래스다.
- flags getter는 hasIndices부터 sticky까지 d g i m s u v y 순서로 Get·ToBoolean해 문자열을 만든다. dotAll 같은 getter는 RegExp.prototype의 접근자이고 [[OriginalFlags]]를 읽는다.

#### 확인 질문
1. 예제 3에서 켈빈 기호·U+017F·ß 줄만 있으면 어떤 틀린 모델을 배제하지 못하나? 첫 줄 넷째 값이 그것을 어떻게 배제하나?
   <details><summary>답</summary>"u 없는 i는 ASCII 글자만 대소문자를 무시한다" 모델이다. 세 글자는 그 모델에서도 u 없이 false다. U+00E9와 U+00C9는 비ASCII인데 u 없이도 true이므로 그 모델(첫 줄 false true true false)을 배제한다(content.mdx i 절, concept.test 모델 I5, 변경 이력 1).</details>
2. `/s/i`가 U+017F와 매치하지 않는데 `/s/iu`는 매치하는 이유는? toUpperCase 결과는 'S'인데도 왜 매치하지 않나?
   <details><summary>답</summary>u 없는 갈래는 원래 글자가 128 이상이고 결과가 128 미만이면 원래 글자를 그대로 돌려주는 예외가 있어 U+017F가 바뀌지 않는다. u 있는 갈래는 simple case folding을 써서 둘이 같은 값이 된다(content.mdx i 절 셋째 항목, 예제 3 셋째 줄).</details>
3. u 플래그를 붙이면 `.`이 화면에 보이는 한 글자와 매치하나? 근거가 되는 출력은?
   <details><summary>답</summary>아니다. u의 한 칸은 코드 포인트다. ZWJ로 이은 가족 이모지는 코드 포인트 다섯 개라 `/^.$/u`가 false이고 `match(/./gu).length`가 5다(예제 4 다섯째 줄, 흔한 오해 4).</details>
4. "s 플래그가 있어야만 .이 줄바꿈과 매치한다"고 쓰면 무엇이 틀리나?
   <details><summary>답</summary>ES2025 패턴 수정자 `(?s:.)`는 flags에 s가 없어도 패턴 일부의 [[DotAll]]을 켠다(`/a(?s:.)b/`가 'a\nb'와 true이고 flags는 빈 문자열). 그래서 본문은 전칭을 쓰지 않고 수정자를 쓰지 않은 패턴을 전제로 밝혔다(다루지 않는 것 절, concept.test 본문의 실행 근거).</details>
5. `/a/yusmig.flags`가 'gimsuy'인 이유와, 보통 객체에 flags getter를 부르면 무엇이 나오는 이유는?
   <details><summary>답</summary>getter가 정해진 순서(d g i m s u v y)로 각 프로퍼티를 Get해 ToBoolean이 true인 글자를 잇기 때문이다. 프로퍼티를 읽는 것이므로 `{ sticky: true, global: true, dotAll: 1 }`이면 'gsy'가 나온다(content.mdx flags 절, 예제 6).</details>

