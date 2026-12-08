# 문자열 이스케이프(string-escapes) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-08
- 기준: `main` @ `c3a4c9c`

## 0. 요약
- 목적: 로드맵 10의 2번 "문자열 이스케이프: '\101'은 왜 sloppy mode에서는 'A'이고 strict mode에서는 SyntaxError일까" 페이지 `string-escapes`를 추가한다(order 178, 31번째/105, ecmascript, fundamentals). 명세의 문자열 리터럴 문법(EscapeSequence·LegacyOctalEscapeSequence·NonOctalDecimalEscapeSequence), SV, strict mode early error, 템플릿의 NotEscapeSequence를 실행 결과와 함께 보인다.
- 범위: 새 개념 폴더(예제 5, 퀴즈 5, 결과 표 5행, 정리표 12행, 흔한 오해 3)와 연결 3페이지(data-types·strict-mode·number-string-conversion의 simplifications와 related)를 바꾸고, 31번째 이후 순위 +1과 등록을 한다. 공통 코드는 바꾸지 않는다.
- 위험: 백슬래시가 든 표 칸이 화면과 테스트에서 다르게 처리되는 것(원문 대조는 통과하는데 화면 글자가 틀림), 4자리 유니코드 이스케이프가 도구 입력에서 실제 문자로 풀리는 사고(계획 초안에서도 7곳 재현), 8진수 이스케이프 규칙의 과잉 일반화, 순위 테스트 누락.
- 복잡도: 중간 · Consensus: 수행 1회. Architect와 Critic 모두 REVISE였고 공통 HIGH는 표 칸의 백슬래시 처리다. 이에 따라 결과 표·정리표를 데이터 파일과 `rows.map`으로 바꾸고 빌드 HTML 단언을 더했다. 그 밖의 반영 사항:
  - `.length`는 장 순서(primitive-methods 180)를 어겨 `===`로 바꿨다.
  - 예제 4의 근거를 Note에서 규범(Strict Mode Code·IsStrict)으로 옮겼다.
  - 템플릿 early error는 두 판에 모두 맞는 표현으로 쓴다.
  - number-string-conversion을 연결한다(AGENTS 링크 규칙).
  - 퀴즈 속성별 백슬래시 규칙과 선택지 해석 방식을 정했다.
  - 흔한 오해·정리표 설계를 확정하고 컴파일 모델 전체 줄을 정의했다.
  - 수정한 예제와 모델은 메인이 Node로 다시 실행했다. 2차 검토는 생략했다.
- 미확정: 없음

## 1. 요구사항
- 로드맵 10 문서(`.claude/plans/concept-roadmap-extras-10.md`) 개념 목록 2번 행과 "계획 때 확인할 것" 2번을 실행 결과로 보인다. 제목·order(178)는 로드맵 확정값을 따른다. slug는 `string-escapes`다.
- 예제 1 `same-value.js`(strict 접두에도 같음):
  - 1줄: `'\x41'`, `'\u0041'`, `'\u{41}'`, `'\u{000041}'`이 모두 `'A'`와 같다.
  - 2줄: `'\q' === 'q'`는 true, `'\q' === '\\q'`는 false, `'\0' === '\x00'`, `'\'' === "'"`.
  - 3줄: `'\\101' === '\\' + '101'`(`\\`가 백슬래시 하나이고 101은 숫자 글자로 남음), `'\t' === '\x09'`.
  - 출력 `['true true true true', 'true false true true', 'true true']`
- 예제 2 `legacy-octal.js`(sloppy 전제, strict 접두를 붙이면 파일 전체가 SyntaxError):
  - 1줄: `'\101'`은 `A`, `'\60' === '0'`, `'\377' === '\xFF'`, `'\8' === '8'`.
  - 2줄: `'\400' === ' 0'`(`\40` 다음에 글자 `0`), `'\400' === '\u{100}'`은 false, `'\18' === '\1' + '8'`.
  - 출력 `['A true true true', 'true false true']`
- 예제 3 `strict-only.js`: Function 생성자로 sloppy 본문과 `'use strict'; ` 본문을 각각 컴파일한다. strict 접두에도 같다.
  - 출력(실제 글자): `'\101' ok SyntaxError`, `'\0' ok ok`, `'\00' ok SyntaxError`, `'\08' ok SyntaxError`, `'\8' ok SyntaxError`, `'\q' ok ok`
- 예제 4 `directive-prologue.js`(strict 접두에도 같음):
  - 본문 `'\101'; 'use strict';`는 SyntaxError다. 지시어 프롤로그에 Use Strict Directive가 있으면 그 함수 코드 전체가 strict이고, 지시어보다 앞의 문자열 리터럴도 그 코드에 속하기 때문이다.
  - 본문 `0; '\101'; 'use strict';`는 ok다. `0;` 때문에 'use strict'가 지시어 프롤로그 밖이라 strict가 아니다.
  - 출력 `['SyntaxError ok']`
- 예제 5 `always-errors.js`(strict 접두에도 같음):
  - `'\x4'`, `'\u{110000}'`은 sloppy·strict 모두 SyntaxError다.
  - 태그 없는 템플릿 `` `\101` ``은 sloppy에서도 SyntaxError, `` `\0` ``과 `` `\q` ``는 ok/ok다.
  - 출력: `'\x4' SyntaxError SyntaxError`, `'\u{110000}' SyntaxError SyntaxError`, `` `\101` SyntaxError SyntaxError ``, `` `\0` ok ok ``, `` `\q` ok ok ``
- 유지해야 하는 기존 동작: 다른 페이지의 예제·expectedOutput·reviewedAt은 바꾸지 않는다. 연결은 작업 6의 문장과 related만 바꾼다.
- 제외 범위:
  - 줄 잇기(LineContinuation), LF·CR·U+2028·U+2029, 템플릿의 CR·CRLF→LF: data-types가 다룬다(본문 124-127행·meta.ts:78). "보았습니다"로 가리킨다.
  - BMP 밖 코드 포인트가 코드 유닛 2개가 되는 것: string-utf16(290) 예제 1이 다룬다. "다룹니다"로 가리킨다.
  - 태그드 템플릿의 cooked undefined·raw·String.raw: tagged-templates(292)가 다룬다. "다룹니다"로 가리킨다.
  - 식별자·정규식·JSON의 이스케이프, 성능·도구.

## 2. 사실과 추정
### 사실
- 실행: Node v24.23.0, `runInNewContext` + util.format(runExample과 같은 방식). 예제 원문은 부록에 있다(scratchpad `probe/n1.js`·`n2.js`·`ex3~5.js`에서 실행한 그대로). Architect·Critic도 각자 실행해 같은 출력을 확인했다.
  - 예제 1·3·4·5는 `'use strict';\n`을 붙여도 출력이 같다. 예제 3·4·5의 결과를 가르는 것은 컴파일할 본문 안의 'use strict' 지시어이고, Function 생성자로 만든 함수는 바깥 코드의 strict 여부를 물려받지 않는다(strict-mode content.mdx:39·268). 그래서 바깥 strict 여부는 결과와 무관하다.
  - 예제 2는 strict 접두를 붙이면 SyntaxError로 아무것도 출력하지 않는다(V8 메시지 "Octal escape sequences are not allowed in strict mode.").
- 명세(ES2023~2026판 사본과 draft(2027), 절 번호 쓰지 않음):
  - String Literals:
    - 문법: `EscapeSequence :: CharacterEscapeSequence | 0 [lookahead ∉ DecimalDigit] | LegacyOctalEscapeSequence | NonOctalDecimalEscapeSequence | HexEscapeSequence | UnicodeEscapeSequence`. `CharacterEscapeSequence :: SingleEscapeCharacter | NonEscapeCharacter`이다.
    - SingleEscapeCharacter는 `' " \ b f n r t v`다(Table "String Single Character Escape Sequences", 앵커 `table-string-single-character-escape-sequences`).
    - NonEscapeCharacter는 EscapeCharacter(SingleEscapeCharacter·DecimalDigit·`x`·`u`)도 LineTerminator도 아닌 글자이고, SV는 그 글자다. 그래서 `\q`는 `q`다. `x`·`u`·숫자는 NonEscapeCharacter가 될 수 없으므로, `\x4`(HexEscapeSequence는 `x HexDigit HexDigit`)와 `\u12`는 어느 생성 규칙에도 맞지 않아 SyntaxError다.
  - LegacyOctalEscapeSequence:
    - 문법: `0 [lookahead ∈ {8, 9}] | NonZeroOctalDigit [lookahead ∉ OctalDigit] | ZeroToThree OctalDigit [lookahead ∉ OctalDigit] | FourToSeven OctalDigit | ZeroToThree OctalDigit OctalDigit`.
    - 세 자리는 첫 자리가 0~3일 때만 읽으므로 최대 `\377`(0xFF)이다.
    - `\400`은 FourToSeven OctalDigit(`\40`, 공백) 다음에 글자 `0`이다. `\08`은 `0 [lookahead ∈ {8,9}]`(NUL) 다음에 글자 `8`이다. `\00`·`\01`은 ZeroToThree OctalDigit이다.
  - `NonOctalDecimalEscapeSequence :: one of 8 9`이고, SV는 글자 `8`·`9`다.
  - UnicodeEscapeSequence: `u Hex4Digits | u{ CodePoint }`이고, `CodePoint :: HexDigits but only if the MV of HexDigits ≤ 0x10FFFF`다. 앞자리 0의 개수는 제한하지 않는다. `u{ CodePoint }`의 SV는 UTF16EncodeCodePoint로 정한다.
  - Early Errors: `EscapeSequence :: LegacyOctalEscapeSequence`·`NonOctalDecimalEscapeSequence`는 strict 코드에서 SyntaxError다.
    - 문구는 2023·2024판이 "the source text matched by this production is strict mode code", 2025·2026판·draft가 "IsStrict(this production) is true"다.
    - Note 1: "In non-strict code, this syntax is Legacy."
    - Note 2(비규범)는 지시어보다 앞의 문자열 리터럴에도 이 규칙을 적용해야 한다며 `function invalid() { "\7"; "use strict"; }`를 예로 든다.
    - 부록 C도 같은 제한을 나열한다.
  - 예제 4의 규범 근거는 두 가지다.
    - Strict Mode Code 절: 함수 코드는 FunctionBody가 Use Strict Directive를 담은 지시어 프롤로그로 시작하면 strict다. Function 생성자에 넘긴 본문도 같다.
    - IsStrict: 지시어보다 앞의 리터럴도 그 함수 코드에 속한다.
    - strict-mode content.mdx:37이 "판정된 함수 코드는 통째로 strict(지시어보다 앞의 매개변수 목록도)"를 다뤘으므로 "보았습니다"로 가리킨다.
  - 위치: 이 문법은 명세 본문의 문자열 리터럴 절에 있다. 절의 `oldids`에 `sec-additional-syntax-string-literals`가 있지만 옮겨진 시점은 사본(2023+)으로 확인하지 않았으므로 판 이력은 쓰지 않는다. 부록 B의 LegacyOctalEscapeSequence는 정규식용이라 무관하다.
  - 템플릿(Template Literal Lexical Components): `TemplateEscapeSequence :: CharacterEscapeSequence | 0 [lookahead ∉ DecimalDigit] | HexEscapeSequence | UnicodeEscapeSequence`다.
    - LegacyOctal·NonOctalDecimal이 없다. `0 DecimalDigit`, `DecimalDigit but not 0`, 불완전한 `x`·`u`, NotCodePoint는 NotEscapeSequence다.
    - Early Errors의 문구는 판마다 다르다. ES2026은 "[Tagged]가 설정되지 않았고 NotEscapeSequence를 Contains", draft는 "TemplateStrings(cooked)에 undefined가 있음"이다(`\ NotEscapeSequence`의 TV가 undefined). 결과는 같다.
    - 본문은 두 판에 모두 맞게 "태그 없는 템플릿에 NotEscapeSequence가 있으면 SyntaxError"로 쓰고, 한 판의 문구를 인용하지 않는다. 이 규칙은 strict 여부와 무관하다.
  - references 앵커: `sec-literals-string-literals`, `sec-string-literals-early-errors`, `sec-static-semantics-sv`, `table-string-single-character-escape-sequences`, `sec-template-literal-lexical-components`, `sec-static-semantics-template-early-errors`, `sec-strict-mode-code`, `sec-directive-prologues-and-the-use-strict-directive`. 모두 es2026·draft 사본에 있다(Architect 확인). MDN(ko) URL은 구현 때 확인하고, 확인되지 않으면 넣지 않는다.
- 기존 페이지(겹침·연결):
  - data-types(7):
    - 본문 120-127행 "문자열을 만드는 세 가지 따옴표"가 줄바꿈 금지·줄 잇기·템플릿 줄바꿈과 CR·CRLF→LF를 다룬다.
    - meta.ts:78 끝: "…이스케이프 시퀀스는 \\n만 쓰고, 그 밖의 이스케이프 규칙(따옴표와 템플릿의 차이 포함)은 다루지 않습니다."
  - strict-mode(177):
    - content.mdx:37 "판정된 함수 코드는 통째로 strict"
    - content.mdx:39 Function 생성자를 문법 검사 도구로 쓰는 이유
    - 예제 3 `syntax-errors.js`의 `check` 패턴
    - 예제 `directive-position.js`의 지시어 위치
    - content.mdx:22·concept.test.ts:80의 `'use\u0020strict'`는 지시어가 아니라는 내용(지시어 판별 주제라 별개)
    - meta.ts:80 "…8진수 이스케이프 시퀀스, 08과 09 같은 리터럴, 블록 안의 함수 선언(부록 B)은 제외합니다. …"
    - meta.ts:86의 try 관례 문장
  - number-string-conversion(55):
    - 예제 4가 레거시 8진수 "리터럴" `010`을 다룬다.
    - meta.ts:102: "…08·09처럼 8진수가 아닌 숫자가 섞인 형태와 문자열 안의 8진수 이스케이프는 다루지 않습니다. …"
    - 이 페이지도 "명세 본문의 … 문법에 Legacy로 표시"라는 같은 표현을 쓴다.
  - tagged-templates(292): content.mdx:45-51 "잘못된 이스케이프" 절이 템플릿의 NotEscapeSequence, `\1`·`\8`·`\01`, `\0`, `\q`를 설명한다. 태그 없는 템플릿의 SyntaxError는 설명만 하고 예제는 없다(51행). 51행은 draft 표현("cooked 값에 undefined가 있는 템플릿은 조기 오류")을 쓴다.
  - string-utf16(290): 예제 1 `length-units.js:5`, 본문 13행.
  - es-modules(480): content.mdx:18 "모듈 코드는 … 항상 strict mode".
  - function-definitions(95): Function 생성자.
  - 연결하지 않음:
    - variable-declaration meta.ts:68(식별자 이스케이프): 이 페이지가 다루지 않는다.
    - json meta.ts:121: 로드맵 결정에 따라 연결하지 않는다.
  - data-types·strict-mode·number-string-conversion의 concept.test와 다른 테스트는 연결할 문장과 related를 고정 단언하지 않는다(Architect·Critic 확인. number-string-conversion concept.test.ts:449-451은 존재만 검사한다).
- 렌더링(Architect·Critic이 @mdx-js/mdx 3.1.1로 확인):
  - `normalizeCell`(tests/helpers/result-tables.ts:17-25)은 MDX 원문에서 태그와 `{'…'}`의 따옴표만 벗기고, JS 이스케이프·마크다운·JSX 식 평가는 반영하지 않는다.
    - 날 텍스트 칸의 `'\u{110000}'`은 `{110000}`이 JSX 식으로 평가되어 화면이 틀려진다.
    - 칸 안의 `` `\101` ``은 코드 스팬이 되어 백틱이 사라진다.
    - 두 경우 모두 원문 대조는 통과한다.
  - `{"'\\101'"}`처럼 쓰면 화면은 맞지만 normalizeCell 결과에 백슬래시가 2개 남아 대조가 실패한다. `{"'\101'"}`처럼 쓰면 MDX 식 파싱 오류로 빌드가 실패한다.
  - 표를 데이터 파일로 두고 `{rows.map(...)}`로 그리는 선례가 있다(relational-comparison `pairs.ts`, content.mdx:187). result-tables는 이런 표를 건너뛴다(result-tables.ts:59).
  - PredictQuiz:
    - `question`·`explanation` 속성 문자열은 백슬래시를 글자 그대로 받는다(선례 regexp-capture-groups content.mdx:292).
    - `choices={[…]}`는 JS 식이라 백슬래시를 `\\`로 써야 한다.
    - 선택지 파서 선례(optional-chaining concept.test.ts:345-346, tagged-templates concept.test.ts:609-612)는 작은따옴표 문자열만 읽는다. 선택지에 `'`가 들어가면 Prettier가 큰따옴표로 바꿀 수 있다(선례 promise-static-methods content.mdx:202).
  - simplifications는 평문으로 렌더링된다(SimplificationNote.tsx:9). 그래서 백틱을 쓰지 않고, TS 소스에서는 백슬래시를 `\\`로 쓴다.
  - 제목에 백슬래시가 든 개념은 처음이다. `<title>`(escapeHtml)과 JSON-LD headline(build-output.test.ts:311)은 기존 공통 검사가 잡는다.
- 순위: order < 178인 개념이 30개이므로 새 개념은 31번째/105다. 이전은 strict-mode(177), 다음은 primitive-methods(180)다.
  - navigation.spec.ts에 30~32번 블록이 없으므로 새 블록 1개만 추가한다. 영향받는 `학습 순서 N`은 원래 31 이상이다.
  - 104 고정값 위치(Architect 확인):
    - ConceptPager.test.tsx:18,28
    - app/lib/concepts.test.ts:104,111,112
    - responsive.spec.ts:2270
    - navigation.spec.ts:115,123,186과 `/ 104` 블록들
    - content-guide.md:225 목록
    - result-tables.test.ts:231은 하한(≥103)이라 바꾸지 않는다.
  - '객체' 순위 배열(navigation.spec.ts:137-162)의 '31'부터 끝까지 18개를 +1 한다(개수 24는 그대로). 홈 검색 필드는 title·summary·tags뿐이므로(app/lib/concepts.ts:91-99) 새 페이지는 이 셋에 '객체'를 넣지 않는다.
  - 그 밖의 등록 위치(helpers 경로 상수, a11y·responsive 새 케이스, build-output 새 describe)는 fd8568e와 같은 종류다.
- 장 순서(order 178): 예제는 다음만 쓴다.
  - `===`, 문자열 `+`, 함수 선언, `new Function`(function-definitions 95), `try…catch`·`e.name`(simplifications로 밝힘. strict-mode와 같은 방식)
  - 템플릿 리터럴은 data-types(7)에서 보았다.
  - 문자열 `.length`·`charCodeAt`(primitive-methods 180), `JSON`, `=>`, class, 태그드 템플릿, `String.raw`는 0건이다.
- 빌드 검사 `firstProseLine`(build-output.test.ts:31)은 백틱·`*`·`_`만 지우고 HTML 텍스트에서 찾는다. 첫 본문 줄에는 백슬래시·따옴표·`<`·`&`를 넣지 않는다.

### 추정
- 없음

## 3. 구현 전략
- optional-chaining(fd8568e)과 같은 구성: 표 + 퀴즈, 시뮬레이터 없음. 예제 5개에 각각 퀴즈 1개, 결과 표 5행, 정리표 12행, 흔한 오해 3개.
- SyntaxError는 소스를 읽는 단계의 오류이므로 strict-mode 예제 3과 같은 `tryCompile`(Function 생성자)로 보인다. 독자용 본문에 eval을 쓰지 않는다.
  - 컴파일할 소스를 문자열로 넘기려면 백슬래시를 `\\`로 써야 한다. 그래서 예제 1의 3줄에서 `'\\101' === '\\' + '101'`을 먼저 보인다.
  - 예제 3·5의 `check`는 소스 문자열 자체를 출력해, 독자가 실제 글자(`'\101'`)를 보게 한다.
- 레거시 이스케이프 값은 sloppy 스크립트(예제 2)에서만 직접 쓴다. 이 예제가 sloppy 전제라는 것은 본문과 simplifications에 밝힌다(AGENTS.md 예제 규칙). 예제 1에는 레거시 형태를 넣지 않아 strict에서도 결과가 같다.
- 표: 결과 표와 정리표는 데이터 파일 `tables.ts`(`resultRows`, `summaryRows`)에 TS 문자열로 두고 `{rows.map(...)}`로 그린다(relational-comparison 선례). 칸 텍스트는 `<code>{row.x}</code>`처럼 JSX 식으로 넣으므로 백슬래시·중괄호·백틱이 글자 그대로 보인다.
  - result-tables 자동 대조 대상에서 빠지므로 concept.test가 대조한다. `resultRows`의 출력 칸은 expectedOutput을 ' / '로 이은 값과 같아야 하고, `summaryRows`의 칸은 탐침 결과와 같아야 한다.
  - 빌드 HTML 단언을 더한다(build-output의 새 describe). 프리렌더 HTML 텍스트에 `'\u{110000}' SyntaxError SyntaxError`, `` `\101` SyntaxError SyntaxError ``, `'\101' ok SyntaxError`가 글자 그대로 있어야 한다.
- 정리표(`summaryRows`): 열은 형태 / 따옴표 sloppy / 따옴표 strict / 태그 없는 템플릿이고, 칸에는 `ok` 또는 `SyntaxError`만 쓴다.
  - 행은 12개이고 한 행에 형태 하나다: `\n`, `\x41`, `\u0041`, `\u{41}`, `\q`, `\0`(행 머리에 "뒤에 10진 숫자가 없을 때"), `\101`, `\00`, `\08`, `\8`, `\x4`, `\u{110000}`.
  - concept.test는 각 형태를 따옴표 리터럴로 sloppy·strict 본문에 넣어 컴파일한다. 템플릿 열은 sloppy·strict 본문 둘 다로 컴파일해 결과가 같은지도 단언한다.
- 퀴즈 속성 규칙: `question`·`explanation`은 큰따옴표 속성 문자열로 쓴다. 백슬래시는 글자 그대로 쓰고 큰따옴표는 쓰지 않는다. `choices`는 JS 배열이라 백슬래시를 `\\`로 쓴다.
  - concept.test는 choices 배열 원문을 vm으로 평가해 실제 문자열을 얻고 비교한다. 정규식으로 따옴표를 잡지 않는다(Prettier 따옴표 변환에 견딤).
  - 빌드 HTML에서 퀴즈 하나의 선택지 글자도 확인한다(작업 7).
- 오답 모델(퀴즈 오답·흔한 오해의 근거): concept.test가 실행하거나 단언한다.
  - 치환 모델(치환 횟수를 단언한 뒤 실행):
    - 1P "모르는 이스케이프는 백슬래시를 남긴다": 예제 1의 `'\q'` 2곳을 `'\\q'`로 바꾼다. 출력 `['true true true true', 'false true true true', 'true true']`.
    - 1B "`\\101`도 뒤의 `\101`을 다시 읽는다": 예제 1의 3줄 `'\\101' ===`을 `'\\\101' ===`로 바꾸고 sloppy로 실행한다. 출력 `['true true true true', 'true false true true', 'false true']`.
    - 2G "8진수는 항상 세 자리까지 읽는다": 예제 2의 `'\400' ===` 2곳을 `'\u{100}' ===`로 바꾼다. 출력 `['A true true true', 'false true true']`.
    - 2D "백슬래시 뒤 숫자는 10진수 코드다": 예제 2의 `\101`·`\60`·`\377`·`\8`·`\400`·`\18`·`\1`을 그 10진 값의 `\u{16진}`으로 바꾼다. 출력 `['e false false false', 'false false false']`.
  - 컴파일 모델: 엔진을 바꿀 수 없으므로 생성 규칙을 바꾼 결과를 줄 전체 상수로 두고, 근거를 테스트 주석에 적는다. 각 모델이 실제와 다른 줄과 같은 줄을 단언하고, 같은 줄이 같은 이유도 주석에 적는다.
    - 3Z "`\0`으로 시작하면 모두 레거시 8진수"(`0 [lookahead ∉ DecimalDigit]` 대안 제거): `'\101' ok SyntaxError`, `'\0' ok SyntaxError`, `'\00' ok SyntaxError`, `'\08' ok SyntaxError`, `'\8' ok SyntaxError`, `'\q' ok ok`. 2번 줄만 다르다.
    - 3N "`\0`은 뒤 글자와 상관없이 NUL"(`\0`을 뒤 숫자와 무관한 NUL로, 뒤 숫자는 글자로): `'\101' ok SyntaxError`, `'\0' ok ok`, `'\00' ok ok`, `'\08' ok ok`, `'\8' ok SyntaxError`, `'\q' ok ok`. 3·4번 줄이 다르다.
    - 3E "`\8`·`\9`은 8진수가 아니므로 strict에서도 허용"(NonOctalDecimal을 NonEscapeCharacter로): 5번 줄만 `'\8' ok ok`.
    - 4A "strict는 지시어 뒤부터": `ok ok`. strict-mode content.mdx:37이 이미 배제한 모델임을 본문에 밝힌다.
    - 4B "'use strict' 문자열이 본문 어디에 있든 strict": `SyntaxError SyntaxError`. strict-mode의 지시어 위치 예제가 배제한다.
    - 5X "`x`·`u` 뒤가 맞지 않으면 `\q`처럼 그 글자로 읽는다"(x·u를 NonEscapeCharacter로): `'\x4' ok ok`, `'\u{110000}' ok ok`, 나머지 3줄은 실제와 같다(템플릿 규칙은 바꾸지 않음).
    - 5T "템플릿도 따옴표 문자열과 같은 규칙": `'\x4' SyntaxError SyntaxError`, `'\u{110000}' SyntaxError SyntaxError`, `` `\101` ok SyntaxError ``, `` `\0` ok ok ``, `` `\q` ok ok ``. 3번 줄만 다르다.
  - 퀴즈 선택지: 예제 1 = 정답·1P·1B, 예제 2 = 정답·2G·2D, 예제 3 = 정답·3Z·3N·3E, 예제 4 = 정답·4A·4B, 예제 5 = 정답·5X·5T. 정답 위치는 2·1·3·2·3으로 흩뜨린다.
- 버린 대안:
  - `String.raw`로 컴파일 소스 쓰기: 태그드 템플릿(292)이 뒤 순서이고, 이 페이지가 템플릿의 이스케이프를 다루므로 혼란스럽다.
  - `JSON.stringify`·`.length`로 값 보이기: `.length`는 장 순서를 어긴다. JSON은 NUL 같은 제어 문자를 4자리 유니코드 이스케이프로 출력해 도구 입력 사고 위험이 있다. `===`로 충분하다.
  - 결과 표를 MDX 원문 표로 두고 result-tables 자동 대조 쓰기: 예제 3·5 칸에서 화면과 원문 대조가 어긋난다(2절 렌더링).
  - 예제 3·4·5를 한 파일로 합치기: 퀴즈 단위가 커진다.

## 4. 변경 파일
- 추가: `app/concepts/string-escapes/`(meta.ts, content.mdx, route.tsx, tables.ts, concept.test.ts, examples/*.js 5개)
- 수정(연결): data-types meta.ts:78·related, strict-mode meta.ts:80·related, number-string-conversion meta.ts:102·related
- 수정(순위·등록·빌드 단언): 2절 순위 목록, build-output.test.ts의 새 describe(표 칸 렌더링 단언 포함)
- 마무리 때: 이 계획 문서, 로드맵 10 문서 2번 행
- 변경하지 않음: 공통 코드(`tests/helpers/*` 포함), tagged-templates·string-utf16·variable-declaration·json

## 5. 위험 요소
- 4자리 유니코드 이스케이프(`\u0041` 꼴)가 도구 입력에서 실제 문자로 풀린다(메모리 교훈. 이 계획 초안에서도 7곳 재현) → 막는 곳: 작업 1·2·3·4.
  - 4자리 형태가 들어가는 파일(예제 1, tables.ts, content.mdx, meta.ts의 문자열)은 python `chr(92)`로 백슬래시를 만들어 쓰거나 자리표시자를 python으로 바꾼다.
  - 완료 조건으로 파일마다 백슬래시+`u0041` 개수를 grep해 의도한 개수와 대조한다.
  - concept.test는 예제 1 원문과 tables.ts에 `String.fromCharCode(92) + 'u0041'`이 있는지 단언한다.
- 표 칸 렌더링: 원문 대조가 통과해도 화면 글자가 틀릴 수 있다 → 표는 데이터 파일과 JSX 식으로 그리고, 빌드 HTML 텍스트 단언을 둔다. MDX 본문 문장 안의 이스케이프는 항상 인라인 코드로 쓰고, `{…}`가 든 형태(`\u{41}`)는 인라인 코드 안에 둔다(인라인 코드 안의 중괄호는 JSX 식이 아님). 확인은 빌드 HTML grep으로 한다 — 작업 2·3·7
- 과잉 일반화 → 작업 2·4:
  - "8진수 이스케이프는 세 자리까지"는 "첫 자리가 0~3일 때만 세 자리, 최대 \377"로 한정한다(`\400`).
  - "`\0`은 strict에서도 된다"는 "뒤에 10진 숫자가 오지 않을 때만"으로 한정한다(`\00`·`\08`).
  - `\8`·`\9`는 8진수가 아니지만 strict에서 SyntaxError다.
  - "특별한 뜻이 없는 글자는 그 글자가 된다"는 `x`·`u`·숫자를 뺀 글자로 한정한다(`\x4`).
  - "strict mode에서만 오류"는 따옴표 문자열로 한정한다(템플릿은 sloppy에서도 SyntaxError).
- 근거 → 작업 2:
  - 예제 4는 Note가 아니라 Strict Mode Code·IsStrict로 설명한다.
  - 템플릿 early error는 판 중립 표현으로 쓴다.
  - 예제 3·4·5가 strict 접두에도 같은 이유는 "결과를 가르는 것은 본문 안의 지시어이고, 바깥 strict 여부는 무관"으로 쓴다(optional-chaining 교훈: 반사실 인과 금지).
- SyntaxError 시점 → "소스를 읽는(컴파일하는) 단계"로 쓰고 "실행하면 SyntaxError"는 쓰지 않는다 — 작업 2·4
- 겹침 → tagged-templates "잘못된 이스케이프" 절을 다시 설명하지 않는다. 태그 없는 템플릿의 SyntaxError만 실행으로 보이고 태그드는 "다룹니다"로 가리킨다. data-types의 줄 잇기·CR LF는 "보았습니다"로 가리킨다 — 작업 2
- Callout 안 인라인 코드에 공백이 있으면 Prettier 줄바꿈으로 공백이 섞인다(content-guide.md:156, 예 `` `'\101'; 'use strict';` ``) → `<code>{"…"}</code>` 대신 그 줄은 Callout 밖 문단에 두거나, 빌드 후 `grep -o '<code>[^<]*  [^<]*</code>'`로 확인한다. JSX 문자열 식은 백슬래시 문제가 있으므로 Callout 안에는 공백 든 이스케이프 코드를 넣지 않는다 — 작업 2·7
- 첫 본문 줄 → 백슬래시·따옴표 없는 확정 문안, 줄 잇기를 포함하는 일반화 없음 — 작업 2
- 판 이력 → 이 문법이 언제 본문으로 옮겨졌는지 쓰지 않는다 — 작업 2
- 순위 누락 → 순위 파일 grep + 블록 대조 + ConceptPager 마지막 줄 — 작업 5
- 기타: reviewedAt 단언 금지, MDX `{`·`}` 백틱, 퀴즈 속성에 큰따옴표 금지, simplifications에 백틱 금지, 독자용 본문·simplifications에 eval·"테스트" 금지 — 작업 2·3·4

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "string-escapes|문자열 이스케이프|홈 학습 순서 보기"`(a11y 케이스 이름은 새로 정한 이름에 맞춘다)
- 빌드 HTML(`build/client/concepts/string-escapes/index.html`):
  - `<title>`과 og:title에 `'\101'`이 백슬래시 하나로 보인다.
  - 결과 표·정리표 칸에 `'\u{110000}' SyntaxError SyntaxError`, `` `\101` SyntaxError SyntaxError ``, `\u{41}`이 글자 그대로 있다.
  - 공백이 섞인 `<code>`가 0건이다.
- 브라우저(dev 재시작 후 `/concepts/string-escapes`):
  1. '학습 순서 31 / 105', 이전 strict-mode·다음 primitive-methods, 제목의 백슬래시
  2. 결과 표 5행, 정리표 12행의 칸 글자(백슬래시·중괄호·백틱이 하나씩 보이는지)
  3. 퀴즈 하나(예제 3)의 선택지 글자와 오답·정답 피드백
  4. 375px에서 scrollWidth 375
  5. 콘솔 오류 0
  6. 홈 학습 순서 보기에서 카드 제목의 백슬래시, data-types·strict-mode·number-string-conversion의 새 단순화 문장

## 7. 미확정 사항
- 없음

## 8. 작업 순서
### 1. 예제 5개, meta, route, tables.ts
- 대상: `app/concepts/string-escapes/examples/*.js`, `meta.ts`, `route.tsx`, `tables.ts`
- 현재: 없음
- 변경:
  - 부록 원문 그대로 예제 5개를 만든다(4자리 형태는 python).
  - meta:
    - title: 로드맵 확정값. TS 소스에서 `'\\101'`로 쓴다.
    - summary: 160자 이하, '객체' 없음.
    - category `fundamentals`, order 178.
    - tags: 이스케이프 시퀀스, 문자열 리터럴, 레거시 8진수 이스케이프, LegacyOctalEscapeSequence, \x, \u, \0, strict mode, SyntaxError, 템플릿 리터럴. '객체'는 넣지 않는다.
    - goals 4개(백틱 없음).
    - prerequisites: data-types, strict-mode.
    - related: data-types, strict-mode, number-string-conversion, function-definitions, string-utf16, tagged-templates, es-modules, error-handling.
    - examples·expectedOutput(1절), references(2절 앵커), reviewedAt null.
  - simplifications(평문, 백틱 없음, TS에서는 `\\`):
    - 예제 2는 sloppy mode 스크립트를 전제한다. \101 같은 레거시 8진수 이스케이프와 \8·\9는 명세 본문의 문자열 리터럴 문법에 Legacy로 표시된 형태이고, strict mode 코드와 ES 모듈(항상 strict)에서는 SyntaxError다. 그래서 예제 2를 strict 코드로 실행하면 아무것도 출력되지 않는다. 나머지 예제는 첫 줄에 'use strict';를 붙여도 출력이 같다. ES 모듈은 ES 모듈 개념에서 다룬다.
    - 예제 3·4·5는 Function 생성자로 본문을 컴파일해 SyntaxError 여부만 본다. 오류를 보이려고 try…catch와 e.name을 쓰며, 오류 처리는 try/catch/finally 개념에서 다룬다.
    - 줄 잇기, 줄바꿈 문자, 템플릿의 CR·CRLF가 LF로 바뀌는 것은 데이터 타입 개념에서 보았다. BMP 밖 코드 포인트가 코드 유닛 두 개가 되는 것은 문자열 길이와 UTF-16 개념에서, 태그드 템플릿의 cooked·raw 값은 태그드 템플릿 개념에서 다룬다.
    - 식별자·정규식·JSON 문자열의 이스케이프는 다루지 않는다.
    - 예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아니다.
  - tables.ts: `resultRows`(예제 번호·설명·출력 문자열), `summaryRows`(형태·sloppy·strict·템플릿).
- 이유: 1절 요구사항, 3절 표 방식
- 주의사항: 예제·tables의 문자열은 실제 글자와 TS 이스케이프를 혼동하지 않는다(TS `"'\\101'"` = 화면 `'\101'`).
- 완료 조건:
  - 5개 예제를 runExample로 실행한 출력이 1절과 같다. 예제 1·3·4·5는 strict 접두에도 같고, 예제 2는 strict 접두에서 SyntaxError다.
  - 백슬래시+`u0041` 개수: 예제 1에 1, tables.ts에 1, meta.ts에 0이다(grep).
  - typecheck 통과.

### 2. 본문 content.mdx
- `## 동작 원리`의 h3:
  1. 이스케이프 시퀀스는 값을 쓰는 표기다: `\x41`·`\u0041`·`\u{41}`은 같은 값이고, 어떤 표기를 썼는지는 값에 남지 않는다(data-types 예제 2와 같은 원리, 보았습니다). `\u{}`의 상한은 0x10FFFF이고 BMP 밖은 string-utf16에서 다룹니다.
  2. 한 글자 이스케이프와 특별한 뜻이 없는 글자: SingleEscapeCharacter 9개 목록과 NonEscapeCharacter(`\q`→q). `x`·`u`·숫자는 NonEscapeCharacter가 아니라는 것.
  3. `\0`과 레거시 8진수 이스케이프: `\0`의 조건, 세 자리 규칙과 `\377` 상한, `\400`·`\08`, `\8`·`\9`. 숫자 리터럴 `010`은 number-string-conversion에서 보았습니다.
  4. strict mode에서는 SyntaxError: early error, `\0`만 예외, 지시어보다 앞의 문자열(Strict Mode Code·IsStrict, strict-mode의 "함수 코드는 통째로 strict" 보았습니다), Function 생성자(function-definitions·strict-mode 보았습니다), 모듈(다룹니다).
  5. 템플릿 리터럴은 sloppy에서도 거부한다: TemplateEscapeSequence와 NotEscapeSequence, 태그 없는 템플릿의 SyntaxError(판 중립 표현). 태그드는 tagged-templates에서 다룹니다.
- 첫 본문 줄(확정 문안): "문자열 리터럴 안에서 백슬래시로 시작하는 이스케이프 시퀀스가 값의 어떤 코드 유닛이 되는지, 그리고 어떤 형태가 strict mode에서 거부되는지는 명세의 문법이 정합니다."
- 완료 조건:
  - 필수 h2 3개와 위 h3이 있다.
  - 5절 위험 항목의 한정 표현이 들어 있다.
  - 링크 대상이 그 하위 주제를 다루는지 확인했다(data-types 124-127행, strict-mode content.mdx:37·39, string-utf16 예제 1, tagged-templates 45-51행, es-modules 18행, number-string-conversion 예제 4, function-definitions의 Function 생성자).
  - content.mdx의 백슬래시+`u0041` 개수가 의도한 개수와 같다.

### 3. 퀴즈·결과 표·정리표·결과와 이유·흔한 오해
- 퀴즈 5개:
  - answer = expectedOutput을 ' / '로 이은 문자열, 오답 = 3절 모델 출력이다.
  - 선택지와 정답 위치는 3절을 따르고, 속성 규칙도 3절을 따른다.
- 결과 표: `resultRows.map`(5행).
- 정리표: `summaryRows.map`(12행).
- 흔한 오해 3개(확정):
  - ① "8진수 이스케이프는 세 자리까지 읽는다"(2G, `\400`)
  - ② "`\0`도 8진수라 strict에서 오류다"(3Z), 그리고 반대로 "`\0`으로 시작하면 strict에서도 괜찮다"(3N, `\00`·`\08`)
  - ③ "특별한 뜻이 없는 이스케이프는 모두 그 글자가 된다"(5X, `\x4`)
- 결과와 이유: 예제마다 줄 단위로 어느 줄이 어느 모델을 배제하는지 쓴다(3절의 다른 줄·같은 줄).
- 완료 조건: 퀴즈 정답 위치 2·1·3·2·3, 결과와 이유에 줄 단위 증거가 있고, 작업 4의 표·퀴즈 단언이 통과한다.

### 4. concept.test.ts
- 변경:
  - 예제 runExample 대조와 strict 접두 검사(예제 1·3·4·5는 같고, 예제 2는 SyntaxError).
  - 오답 모델:
    - 치환 모델(1P·1B·2G·2D)은 치환 횟수를 단언한 뒤 실행한다.
    - 컴파일 모델(3Z·3N·3E·4A·4B·5X·5T)은 줄 전체 상수로 두고 주석에 근거를 적는다. 다른 줄과 같은 줄을 단언한다.
  - 퀴즈:
    - choices 배열 원문을 vm으로 평가한다.
    - 선택지 집합 = 정답 + 모델 출력이고, 정답 위치를 단언한다.
    - 정답 = expectedOutput을 이은 문자열이다.
  - 표:
    - `resultRows`의 출력 = expectedOutput을 ' / '로 이은 값.
    - `summaryRows`의 각 칸 = Function 생성자 탐침 결과(템플릿 열은 sloppy·strict 둘 다 같음).
  - 예제 1 원문과 tables.ts에 백슬래시+`u0041`이 있다.
  - 예제에 `=>`·`\bclass\b`·`JSON`·`charCodeAt`·`String.raw`·`.length`가 0건이다.
  - meta:
    - title·summary·tags에 '객체'가 없다.
    - summary는 160자 이하다.
    - goals에 백틱이 없다.
    - simplifications에 백틱이 없다.
    - 첫 본문 줄이 확정 문안이다.
  - mdx·simplifications에 `\beval\b`·"테스트"가 0건이다.
  - 금지 정규식(mdx): `/실행하면 SyntaxError/`.
  - 필수 문구(mdx): 세 자리 한정("첫 자리가 0~3"), `\0` 한정("10진 숫자"), 템플릿 대비("sloppy mode에서도")가 각각 있다.
  - 연결 3페이지의 문장과 related.
  - reviewedAt은 단언하지 않는다.
- 완료 조건: `npx vitest run app/concepts/string-escapes` 통과(루트에서 실행).

### 5. 순위·등록
- 대상: 2절 순위 목록, build-output.test.ts 새 describe
- 변경: fd8568e와 같은 종류로 등록한다. build-output 새 describe에는 3절의 표 칸 렌더링 단언을 넣는다.
- 완료 조건:
  - 순위 파일에 `/ 104`·`104번째`·`toHaveCount(104)`·`toBe(104)`가 0건이다.
  - navigation의 `학습 순서 N`이 원본에서 N≥31인 것만 +1 되었다(스크립트로 대조). 새 블록은 31이다.
  - ConceptPager는 `105 / 105`다.
  - '객체' 배열은 '31'부터 18개가 +1 되었다.

### 6. 연결
- data-types meta.ts:78 끝: "이스케이프 시퀀스는 \\n만 쓰고, 그 밖의 이스케이프 규칙(따옴표와 템플릿의 차이 포함)은 다루지 않습니다." → "이스케이프 시퀀스는 \\n만 쓰고, 그 밖의 이스케이프 규칙(따옴표와 템플릿의 차이 포함)은 문자열 이스케이프 개념에서 다룹니다." related에 추가한다.
- strict-mode meta.ts:80: "8진수 이스케이프 시퀀스, 08과 09 같은 리터럴, 블록 안의 함수 선언(부록 B)은 제외합니다." → "08과 09 같은 리터럴, 블록 안의 함수 선언(부록 B)은 제외합니다. 8진수 이스케이프 시퀀스는 문자열 이스케이프 개념에서 다룹니다." 원래 어순을 유지하고 이스케이프 항목만 뺀다. related에 추가한다.
- number-string-conversion meta.ts:102: "08·09처럼 8진수가 아닌 숫자가 섞인 형태와 문자열 안의 8진수 이스케이프는 다루지 않습니다." → "08·09처럼 8진수가 아닌 숫자가 섞인 형태는 다루지 않고, 문자열 안의 8진수 이스케이프는 문자열 이스케이프 개념에서 다룹니다." related에 추가한다.
- 완료 조건: 세 페이지 테스트와 content-integrity가 통과하고, diff가 위 문장과 related뿐이다.

### 7. 전체 검증과 브라우저 확인
- 완료 조건: 6절 정적 명령이 모두 통과하고, e2e 두 명령이 통과하고, 빌드 HTML 3항목과 브라우저 6항목을 확인했다.

## 9. 추가 개선 후보
- tagged-templates content.mdx:51의 "이 경우는 예제로 두지 않았습니다" 뒤에 "따옴표 문자열과의 차이는 [문자열 이스케이프](/concepts/string-escapes)에서 보았습니다"를 더하는 역방향 링크. 미룸 문장이 아니므로 선택 사항이다.

## 부록: 예제 원문(Node v24.23.0에서 실행 확인)
- 아래의 `\` 하나는 파일의 백슬래시 한 글자다.

#### same-value.js
```js
console.log('\x41' === 'A', '\u0041' === 'A', '\u{41}' === 'A', '\u{000041}' === 'A');
console.log('\q' === 'q', '\q' === '\\q', '\0' === '\x00', '\'' === "'");
console.log('\\101' === '\\' + '101', '\t' === '\x09');
```

#### legacy-octal.js
```js
console.log('\101', '\60' === '0', '\377' === '\xFF', '\8' === '8');
console.log('\400' === ' 0', '\400' === '\u{100}', '\18' === '\1' + '8');
```

#### strict-only.js
```js
function tryCompile(body) {
  try {
    new Function(body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
function check(src) {
  console.log(src, tryCompile('return ' + src + ';'), tryCompile("'use strict'; return " + src + ';'));
}
check("'\\101'");
check("'\\0'");
check("'\\00'");
check("'\\08'");
check("'\\8'");
check("'\\q'");
```

#### directive-prologue.js
```js
function tryCompile(body) {
  try {
    new Function(body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(tryCompile("'\\101'; 'use strict';"), tryCompile("0; '\\101'; 'use strict';"));
```

#### always-errors.js
```js
function tryCompile(body) {
  try {
    new Function(body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
function check(src) {
  console.log(src, tryCompile('return ' + src + ';'), tryCompile("'use strict'; return " + src + ';'));
}
check("'\\x4'");
check("'\\u{110000}'");
check('`\\101`');
check('`\\0`');
check('`\\q`');
```

## 구현 진행

- baseline (2026-12-08, `c3a4c9c`): lint 오류·경고 0 / format:check 통과 / typecheck 통과 / npm test 218 파일 8669 테스트 통과. test:build·e2e는 마지막 전체 검증에서 실행.
- 예제 5개: 메인이 scratchpad에서 실행 검증한 파일(`probe/n1.js`·`n2.js`·`ex3~5.js`)을 그대로 복사했다(4자리 이스케이프 보존 확인, 예제 1에 1건).
- [x] 1. 예제·meta·route·tables — runExample 출력이 1절과 같음(concept.test), `u0041` 줄 수: 예제 1 1·tables.ts 1·meta.ts 0, typecheck 통과
- [x] 2. 본문 — 메인 검토 후 정확성 수정 5곳(아래 변경 이력), 링크 대상 확인(strict-mode 예제 1 `second()`가 4B 배제 근거임을 확인)
- [x] 3. 퀴즈·표·흔한 오해 — 정답 위치 2·1·3·2·3, 결과 표·정리표는 tables.ts + rows.map
- [x] 4. concept.test.ts — 58개 통과(치환 모델 4개 실행, 컴파일 모델 7개 줄 전체 상수와 근거 주석, choices는 vm 평가)
- [x] 5. 순위·등록 — `/ 104` 계열 0건, navigation 원본 78개 대조(N≥31 +1, 새 블록 31), '객체' 배열 18개 +1, ConceptPager `105 / 105`, build-output 새 describe(표 칸 글자 단언)
- [x] 6. 연결 — 세 meta 문장·related만 변경(원문 대조), 세 페이지 테스트 통과
- [x] 7. 전체 검증 — lint·format:check·typecheck 통과, npm test 219 파일 8745개 통과, test:build 812개 통과, e2e navigation 16개 + 새 페이지 관련 8개 통과. 빌드 HTML: `<title>`·og:title에 `'\101'`, 표 칸 `'\u{110000}' SyntaxError SyntaxError`·`` `\101` ``·`\u{41}` 글자 그대로, 공백 섞인 `<code>` 0건, 프리렌더 퀴즈 정답 글자 확인. 브라우저(5173 기존 dev 서버): 학습 순서 31 / 105·이전 strict-mode·다음 primitive-methods, 결과 표 5행·정리표 12행, 예제 3 퀴즈 오답·정답 피드백, 375px scrollWidth 375, 콘솔 오류 0, 홈 학습 순서 카드 제목의 백슬래시, 세 연결 페이지 새 문장

- 리뷰 1차(메인 + Opus 교차, 명세 정확성): Critical 0. 프로젝트 기준(명세와 다른 설명·오개념 위험은 심각도 높음)으로 High 5건을 수정한 뒤 재검증 통과(lint·format·typecheck, npm test 8745, test:build 812, e2e 24)
  - High(수정): 태그드 템플릿 예외를 빠뜨린 과잉 일반화(summary·goal 4·절 제목·예제 5 제목·퀴즈 5 해설) / goal 1과 흔한 오해 ③에서 숫자 앞 백슬래시를 "맞지 않으면 SyntaxError"로 묶음(숫자는 strict의 early error) / NotEscapeSequence 범위(백슬래시 바로 뒤 부분만) / 예제 4에서 '\101';도 지시어 프롤로그에 들어가는 이유 누락(본문·퀴즈 4 해설, strict-mode 예제 1 third 연결) / goal 3 "지시어보다 앞의 문자열도" 과잉 일반화
  - Medium(남김): `content.mdx` "코드 포인트"를 정의 없이 씀(order 178 이전 페이지에 없음, 정의는 string-utf16 290)
  - Low(남김): `content.mdx`·simplifications "문법에 Legacy로 표시"(실제로는 early error 절의 Note 1, number-string-conversion과 같은 표현) / 퀴즈 1 해설의 모델 A 설명이 2번 줄 첫 값만 말함(둘째 값도 바뀜) / `concept.test.ts` 363-371 줄 증거 검사가 첫 토큰만 봐 사실상 항상 통과, build-output에 정리표 렌더링 단언 없음 / `tables.ts` resultRows 출력의 손 복사와 `MODEL_COUNT` 중복, 본문 링크·문장 반복

## 변경 이력
- 2026-12-08 (구현 중 판단): 계획 범위 안의 세부 조정 — 재승인 불필요
  - simplifications에 2문장 추가(정리표 칸의 근거, 예제 3~5 모델은 규칙대로 계산한 값). 사실만 밝히는 문장 — 작업 1
  - 모델 3Z의 정의를 "`0 [lookahead ∉ DecimalDigit]` 대안 제거"에서 "`\0`을 LegacyOctalEscapeSequence로 옮김"으로 고침. 대안을 지우면 sloppy에서도 SyntaxError가 되어 계획의 출력과 맞지 않았다. 출력 상수는 계획과 같다 — 작업 3·4
  - MDN 링크: `Lexical_grammar`(ko)는 404라 빼고 `Strict_mode`와 `Errors/Deprecated_octal_literal`을 넣었다. 라벨은 실제 문서 제목으로 고쳤다 — 작업 1
  - 메인 검토 수정: 코드 포인트/코드 유닛 구분(`\x41`·4자리 `\u`는 코드 유닛 값, `\u{}`는 코드 포인트), "그 코드는 시작되지 않습니다"를 "그 소스 전체가 실행되지 않습니다"로, 템플릿 문단의 `\0` 예외 한정, 흔한 오해 ①의 "둘째 비교는 true" 오기, goals[0]의 "x·u·숫자 앞의 백슬래시는 그렇지 않다"(백슬래시가 남는다는 오독) — 작업 1·2·3
- 2026-12-08 (외부 검토 8건): 명세 원문(draft)과 대조해 반영, 요청 범위 안이라 재승인 불필요 — 작업 1·2·3
  - 중간 1: `\08`을 한 자리 레거시 8진수 이스케이프(`0 [lookahead ∈ {8, 9}]`)로 자릿수 목록에 넣고 따로 있던 항목을 지움. strict 절 이유를 "레거시 8진수 이스케이프로 읽히므로"로, 흔한 오해 ②를 "한 자리 레거시 8진수 이스케이프 `\0` 뒤에 글자 `8`"로
  - 낮음 2: goal 1과 흔한 오해 ③의 숫자 규칙에 `\8`·`\9`(NonOctalDecimalEscapeSequence) 추가
  - 낮음 3: 예제 4 근거를 Strict Mode Code의 Function 생성자 조항(마지막 인자 본문이 지시어 프롤로그로 시작)으로 바꾸고, 문자열 리터럴 early error 노트의 `function invalid() { "\7"; "use strict"; }`를 비규범 보조 예로 덧붙임. concept.test 단언도 이 문장으로 갱신
  - 낮음 4: "문법에 Legacy로 표시" → "early error 절 노트에서 sloppy mode 코드의 Legacy 문법이라고 밝힘"(본문·simplifications)
  - 낮음 5: "SyntaxError는 소스를 읽는 단계에서" → "이 SyntaxError는 early error라서"
  - nit 6: NotEscapeSequence 부분의 TV가 undefined이고 태그 없는 템플릿은 그런 부분을 허용하지 않는다는 문장을 판 중립으로 추가(draft "TemplateStrings cooked에 undefined", ES2026 "Contains NotEscapeSequence" 두 판 모두에 맞게)
  - nit 7: 예제 1·2의 `===`와 `+`가 섞인 비교에 괄호 추가(출력 동일, operator-precedence order 75로 장 순서 안). 본문 인용 2곳도 맞춤
  - nit 8: 본문·simplifications에 "Node 24" 명시. 제안의 "`\8`·`\9` 규칙은 ES2021판에 추가"(ES2020 사본 0건, ES2021 10건으로 사실 확인)는 이 페이지의 "판 이력을 쓰지 않는다" 결정과 `시점 오류 문구와 판 이력이 없다` 단언에 걸려 넣지 않음
- 2026-12-08 (외부 재검토 1건): 템플릿 TV 문장의 "부분"을 "그 이스케이프가 들어 있는 템플릿 조각 전체"로 고침(명세 "TV of TemplateCharacters는 어느 하나가 undefined면 undefined" 확인, tagged-templates의 "조각" 용어와 맞춤) — 작업 2

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다. 달라진 점은 `변경 이력`에 있다: simplifications 2문장 추가, 모델 3Z 정의 수정("대안 제거"로는 계획 출력과 맞지 않아 "`\0`을 Legacy로 옮김"), MDN 링크 교체, 외부 검토 8건·재검토 1건 반영(8번은 판 이력 문장을 빼고 Node 24만 명시).
- reviewedAt은 사용자 결정으로 2026-12-08을 기록했다. 로드맵 10 문서의 2번 행 상태를 완료로 바꿨다.

### 코드 리뷰
- 리뷰 1차 High 5건(태그드 예외 누락 일반화, 숫자 앞 백슬래시 오류 원인 혼동, NotEscapeSequence 범위, 예제 4 프롤로그 이유, goal 3 일반화)을 수정했다. 외부 검토로 Low "문법에 Legacy로 표시"도 해소했다.
- 사용자 결정으로 남긴 항목: Medium "코드 포인트" 미정의, Low 3건(퀴즈 1 해설 모델 A 둘째 값, concept.test 줄 증거 검사·정리표 빌드 단언, tables.ts 손 복사·본문 반복).

### 후속 작업
- [x] `content.mdx`의 "코드 포인트"를 첫 등장 위치에서 한 줄로 정의(order 178 이전 페이지에 정의 없음) — 2026-12-08 후속 정리, 코드 유닛과 함께 정의
- [x] number-string-conversion `meta.ts:103`·`content.mdx:27`의 "숫자 리터럴 문법에 Legacy로 표시"를 "early error 절 노트에서 Legacy 문법이라고 밝힘"으로 고치기(같은 위치 표현 문제)
- [ ] 남은 Low 3건(구현 진행의 리뷰 기록)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 외부 검토 8번은 "Node 24"만 넣고 "`\8`·`\9` 규칙은 ES2021판에 추가" 문장은 넣지 않았다 — 사실(ES2020 사본 0건, ES2021 10건)이지만 이 페이지는 판 이력을 쓰지 않기로 했고 `시점 오류 문구와 판 이력이 없다` 단언이 막는다. 버전 명시만으로 재현성 요구는 채운다.
- [Claude 판단] 템플릿 early error를 판 중립으로 썼다 — ES2026은 "NotEscapeSequence를 Contains", draft는 "TemplateStrings(cooked)에 undefined"라서 한 판 문구를 인용하지 않고 "NotEscapeSequence가 있으면 그 조각 전체의 TV가 undefined, 태그 없는 템플릿은 허용 안 함"처럼 두 판 모두에 맞는 사실만 썼다.
- [Claude 판단] 예제 3~5의 오답 모델은 엔진을 못 바꾸므로 생성 규칙을 바꾼 결과를 규칙대로 계산한 상수로 두고, 이 사실을 simplifications와 결과와 이유 도입부에 밝혔다. 모델 3Z는 `0 [lookahead ∉ DecimalDigit]` 대안을 지우면 sloppy에서도 SyntaxError라 계획 출력과 맞지 않아 "`\0`을 LegacyOctalEscapeSequence로 옮김"으로 정의했다.
- [무검토 승인] 결과 표·정리표를 `tables.ts` 데이터와 `rows.map` JSX로 그렸다 — 마크다운/인라인 표는 MDX가 백슬래시를 처리해 화면 글자가 원문과 달라질 수 있고 `normalizeCell`은 원문만 대조한다. 그래서 빌드 HTML 단언(build-output)을 따로 더했다.
- [무검토 승인] 예제 3~5는 Function 생성자로 본문을 sloppy/`'use strict';` 접두 두 번 컴파일한다 — early error는 소스 전체를 실행 못 하게 하므로 파일 첫 줄 지시어로는 줄별 비교가 불가능하다. Function 생성자로 만든 함수는 바깥 strict를 물려받지 않아(Strict Mode Code의 Function 생성자 조항) 결과가 본문 지시어로만 갈린다.
- `\08`은 `0 [lookahead ∈ {8, 9}]`인 한 자리 레거시 8진수 이스케이프 뒤 글자 `8`이다(외부 검토 반영). 값은 NUL이지만 NUL 이스케이프가 아니라 strict에서 SyntaxError다.

#### 배경지식
- 문자열 리터럴 early error: `EscapeSequence :: LegacyOctalEscapeSequence | NonOctalDecimalEscapeSequence`는 IsStrict이면 SyntaxError. Note 1이 "non-strict code에서 Legacy", Note 2가 지시어 앞 리터럴 예(`function invalid() { "\7"; "use strict"; }`)를 든다(비규범).
- LegacyOctalEscapeSequence는 세 자리를 첫 자리 0~3일 때만 읽는다(최대 `\377`). `\400`은 `\40`+`0`.
- 지시어 프롤로그는 본문 처음부터 이어지는 "문자열 리터럴 하나로 된 식 문"의 가장 긴 나열이라 `'\101';`도 프롤로그에 들어가고, strict 판정은 함수 코드 전체에 적용된다.
- 템플릿의 `\ NotEscapeSequence` TV는 undefined이고 TemplateCharacters는 하나라도 undefined면 전체가 undefined다(태그드 템플릿의 cooked 값).

#### 확인 질문
1. 예제 3을 Function 생성자로 컴파일하지 않고 예제 파일 첫 줄에 `'use strict';`를 붙여 strict 열을 얻을 수 없는 이유는?
   <details><summary>답</summary>레거시 8진수 이스케이프는 early error라 소스를 읽는 단계에서 정해져, strict 코드 안에 하나라도 있으면 소스 전체가 실행되지 않는다(본문 "strict mode에서는 SyntaxError" 절, 예제 2에 접두를 붙이면 SyntaxError만 남는 concept.test 단언).</details>
2. `'\101'; 'use strict';`는 SyntaxError인데 `0; '\101'; 'use strict';`는 컴파일되는 이유는? 첫 문이 `'a';`였다면?
   <details><summary>답</summary>지시어 프롤로그는 처음부터 이어지는 문자열 리터럴 식 문의 나열이라 앞의 경우 `'use strict'`가 프롤로그 안의 Use Strict Directive이고 strict 판정이 함수 코드 전체(앞의 `'\101'` 포함)에 적용된다. `0;`이 있으면 프롤로그가 끝나 지시어가 아니다. `'a';`는 문자열 식 문이라 프롤로그가 이어져 여전히 SyntaxError(content.mdx 예제 4 설명).</details>
3. `\08`의 값은 `\0`과 같은 NUL인데 strict mode에서 `\0`은 되고 `\08`은 SyntaxError인 이유는?
   <details><summary>답</summary>`\0`은 `0 [lookahead ∉ DecimalDigit]`인 NUL 이스케이프이고, 뒤에 8·9가 오면 `0 [lookahead ∈ {8, 9}]`인 LegacyOctalEscapeSequence로 읽힌다. 오류는 값이 아니라 어떤 생성 규칙으로 읽혔는지로 정해진다(content.mdx 자릿수 목록).</details>
4. 템플릿 early error를 "cooked 값에 undefined가 있으면 SyntaxError"라고 명세 문구 그대로 쓰지 않은 이유는?
   <details><summary>답</summary>ES2026판은 "NotEscapeSequence를 Contains"로, draft는 "TemplateStrings(cooked)에 undefined"로 문구가 달라 한 판만 인용하면 다른 판과 어긋난다. 그래서 두 판 모두 참인 사실만 썼다(계획 사실 절 템플릿 항목, 변경 이력 nit 6).</details>
5. 외부 검토가 제안한 "ES2021판에 추가" 문장을 넣지 않은 근거는? 넣으면 무엇이 깨지는가?
   <details><summary>답</summary>이 페이지는 판 이력을 쓰지 않기로 계획에서 정했고(작업 2), concept.test `시점 오류 문구와 판 이력이 없다`가 `/ES20\d\d/`를 막아 테스트가 실패한다(변경 이력 nit 8).</details>
