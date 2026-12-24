# RegExp.escape(regexp-escape) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-24
- 기준: `main` @ `d59c15f`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "RegExp.escape: RegExp.escape('a.b')는 왜 a까지 바꿔 \x61\.b일까"가 학습 순서 74번째(전체 129개)로 추가됩니다. 앞은 "정규식 단어 경계", 뒤는 "심벌"입니다.
- 페이지가 실행 결과로 보이는 것
  - 사용자가 준 글자를 정규식에 그대로 넣으면 점 하나가 "아무 글자"로 읽힙니다. RegExp.escape로 바꿔 넣으면 점도 글자로 읽힙니다.
  - 맨 앞 한 글자가 숫자나 영문자이면 그것도 바꿉니다. 제목의 a는 \x61이 되는데, 글자 a를 번호로 적은 표기입니다.
  - 이유는 앞에 이어 붙인 패턴과 합쳐지지 않게 하려는 것입니다. 숫자는 \1 같은 표기와, 영문자는 \c라는 표기와 합쳐질 수 있습니다.
  - 공백과 하이픈 같은 글자도 번호 표기로 바꿉니다. 공백은 \x20, 하이픈은 \x2d입니다.
  - 대괄호 안에 넣어도, 넣은 글자의 하이픈이 범위가 되지 않습니다. 문법 글자에만 역슬래시를 붙이는 직접 만든 함수는 이것을 놓칩니다.
  - 바꾼 결과 뒤에 반복 기호를 붙이면 전체가 아니라 마지막 글자에 붙습니다. 묶은 다음 붙여야 합니다.
  - 문자열이 아니면 오류가 납니다. 바뀐 글자가 있는 결과를 한 번 더 바꾸면 원래 글자를 찾지 못합니다. replace의 바꿀 문자열을 만드는 함수도 아닙니다.
- 예제 6개(예측 퀴즈 6개), 결과 표, "글자마다 무엇으로 바뀌나" 표(15행), 흔한 오해 4개를 둡니다.
- "matchAll" 페이지의 RegExp.escape 문장에 새 페이지 링크를 겁니다. 그 페이지의 검토일은 그대로 둡니다.
- 74번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- "matchAll" 외 다른 개념 페이지의 본문.
- 사이트 공통 화면과 공통 코드. 홈 검색도 그대로입니다.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/regexp-escape`이고, 홈에서는 직전 "정규식 단어 경계"처럼 "객체와 프로토타입" 분류에 넣습니다.
- 예제는 다른 정규식 페이지처럼 Node에서 실행합니다. RegExp.escape는 Node 24에는 있고 22에는 없습니다. Node 22에서는 지금도 "matchAll" 페이지의 테스트가 같은 이유로 실패하므로, 테스트에 Node 24가 필요한 것은 새로 생기는 조건이 아닙니다.
- 로드맵에 없던 내용을 넣습니다. 바꾼 결과 뒤에 반복 기호를 붙이는 경우, 직접 만든 함수와의 차이, replace의 바꿀 문자열에 잘못 쓰는 경우입니다. 쓸 때 바로 만나는 실수입니다.
- 뺀 것: 오래된 환경을 위한 대체 코드, 정규식 보안 문제(느린 패턴 공격), 다른 언어의 비슷한 함수.
- 단계별 그림(시뮬레이터)은 두지 않습니다. 표로 충분합니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- 맨 앞 글자를 바꾸는 이유는 명세에 적혀 있습니다. 하이픈을 역슬래시 대신 번호 표기로 바꾸는 이유는 적혀 있지 않습니다. 그래서 의도를 짐작해 쓰지 않고, 역슬래시만 붙였을 때의 실행 결과만 보입니다.

**진행 순서**
1. 예제와 페이지 작성 — 예제 6개, 표 데이터, 본문, 퀴즈를 만듭니다.
2. matchAll 연결 — 새 페이지를 가리키는 문장과 관련 개념 목록을 고칩니다.
3. 개념 테스트 — 표와 본문의 값을 실행 결과와 묶고, 틀린 설명으로는 같은 결과가 나오지 않는지 확인합니다.
4. 순위·등록 — 학습 순서 번호와 화면 검사 목록을 맞춥니다.
5. 전체 검증과 브라우저 확인 — 프로젝트 검증 순서를 실행하고 화면을 확인합니다.

**규모**: 파일 약 22개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 해석과 일반화 위험)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 15의 1번(`.claude/plans/concept-roadmap-extras-15.md` 개념 목록 1행)을 새 개념 페이지로 쓴다: 첫 글자를 바꾸는 이유, 문법 문자·공백·문장 부호의 표기, 다른 패턴 뒤에 붙일 때, 문자열이 아닌 인수.
- 유지할 동작: 공통 코드, `match-all`의 예제·`reviewedAt`, 다른 개념의 본문.
- 제외(`meta.simplifications`): 폴리필, ReDoS, 다른 언어의 함수, 짝 없는 서로게이트를 이어 붙인 경우, v 플래그 집합 문법의 상세, `RegExp.prototype.source`가 쓰는 EscapeRegExpPattern.

## 2. 사실과 추정
### 사실
명세 사본(2026-12-24 받음): `S=/private/tmp/claude-502/s/454145310216/scratchpad/esc/spec/`(`draft`, `es2025`, `es2026`의 `.html`·`.txt`). `RegExp.escape`와 EncodeForRegExpEscape의 단계는 세 판이 같다(매개변수 이름만 다름).
- `RegExp.escape(string)`: 문자열이 아니면 TypeError(ToString으로 바꾸지 않는다. String 객체도 TypeError). 코드 포인트마다 결과를 이어 붙인다. 결과가 아직 빈 문자열이고 그 코드 포인트가 DecimalDigit이나 AsciiLetter이면 `\x`와 16진수 두 자리, 아니면 EncodeForRegExpEscape.
- 그 단계의 NOTE가 첫 글자를 바꾸는 이유를 적는다: 숫자는 `\0`이나 `\1` 뒤, 영문자는 `\c` 뒤에 붙였을 때 앞 이스케이프의 연장으로 읽히지 않게 한다. 절의 도입 문장은 "패턴에서 특별할 수 있는 글자를 같은 뜻의 이스케이프로 바꾼다"는 일반적인 이유를 적는다. 문장 부호·공백에 역슬래시 대신 `\x` 표기를 쓰는 이유는 적혀 있지 않다. 영문자는 `\1`과 합쳐지지 않는다(`'(a)\\1' + 'b'`는 `'aab'`에 매치).
- EncodeForRegExpEscape: ① SyntaxCharacter(`^ $ \ . * + ? ( ) [ ] { } |`)와 `/`는 역슬래시를 붙임 ② ControlEscape 표의 글자(탭·줄바꿈·VT·FF·CR)는 `\t \n \v \f \r` ③ `, - = < > # & ! % : ; @ ~ ' \`` 와 `"`, WhiteSpace·LineTerminator, 짝 없는 서로게이트는 0xFF 이하면 `\xHH`, 아니면 `\uHHHH` ④ 나머지는 그대로. 밑줄, 맨 앞이 아닌 영문자·숫자, 한글, 이모지, 그 밖의 제어 문자는 ④다.
- `u`(또는 `v`)가 있으면 역슬래시 뒤에 올 수 있는 문장 부호(IdentityEscape)는 SyntaxCharacter와 `/`뿐이다. 그래서 문자 클래스 밖의 `\-`는 `u`·`v`에서 SyntaxError이고 `\x2d`는 된다. 클래스 안에서는 `u`·`v`에서도 `\-`가 된다(ClassEscape의 `[+UnicodeMode] -`). `\,`와 `\ `는 `u`의 클래스 안에서도 SyntaxError다. `u`가 없으면 `\-`는 본문 문법에서도 된다(부록 B 아님).
- `(a)\1` 뒤에 `0`을 그냥 붙이면 `\10`이다. 그룹이 1개인 패턴에서 `\10`은 본문 문법으로는 early error이고, 부록 B 문법에서는 8진수 이스케이프(U+0008)다. 예제 2의 첫 줄이 오류 없이 `false`인 것은 부록 B를 구현한 엔진이라서다. `u`가 있으면 SyntaxError. 부록 B에 기대는 곳은 `u` 없는 `(a)\10`(예제 2, 직접 만든 함수와의 비교), `\01`(확인용), `\c\x41`(확인용)이다. `\c` 뒤에 글자를 바꿔 붙이면 제어 문자로 합쳐지지는 않지만, `\c`가 역슬래시와 c 두 글자로 남으므로 `'A'`가 아니라 `'\\cA'`에 매치한다.
- 실행(Chromium 156.0.8078.4, Chrome 159.0.8154.113, Node 24.23.0 vm): 예제·모델 결과가 세 환경에서 같고 `'use strict'`를 붙여도 같다. 오답 모델 19개는 실제와도 서로와도 겹치지 않는다.
- 전수 확인(Chromium 두 버전): 모든 코드 포인트에서 `^결과$`와 `^[결과]$`(플래그 없음·u·v, 플래그 없는 클래스의 U+FFFF 초과는 u로 대신)가 그 글자에 매치했다(실패 0). `(a)\1`, `\0`, `a`, `[a]`, `x` 뒤에 ASCII 두 글자 문자열을 바꿔 붙인 61,440가지도 모두 그 글자 그대로 매치했다. "어디에 붙여도 된다"고 일반화하지 않는다. 반례: 역슬래시 하나로 끝난 패턴 뒤(`'\\' + RegExp.escape('a')`는 `'a'`에 매치하지 않음), 앞 패턴의 범위 뒤(`'[a-' + RegExp.escape('z') + ']'`는 범위로 남음).
- 플래그는 바꾼 결과에도 적용된다: `i`면 `'A.B'`에도 매치한다. 바뀌는 글자가 없는 문자열(`'_a'`, `'한글'`, `'😀'`, `''`)은 두 번 불러도 결과가 같다. `RegExp.escape('$1')`은 `\$1`이라 `replace`의 바꿀 문자열로 주면 `$1`이 여전히 해석된다(`'x'.replace(/(x)/, …)`가 `\x`).
- 지원: Node 22.23.4에는 없고 24.14.0·24.23.0에는 있다. Node 22에서 `match-all/concept.test.ts:286`이 이미 `RegExp.escape is not a function`으로 실패한다(실행 확인). `.nvmrc`는 24.
- 기존 페이지: `match-all/content.mdx:48`이 `RegExp.escape`를 한 문장으로 소개하고 `match-all/meta.ts:103`이 "어떤 글자를 어떻게 바꾸는지는 다루지 않습니다"라고 미룬다. `match-all/concept.test.ts`에는 related·simplifications를 고정한 단언이 없다. 연결할 페이지: `regexp-capture-groups/content.mdx:27`((?:…)와 수량자)·`:45`(역참조), `regexp-flags`(u·i), `string-escapes`(문자열 리터럴의 `\\`), `string-replace-split/content.mdx:23`(`$&`)·`:34`(함수의 반환값은 해석되지 않음), `regexp-word-boundary/content.mdx`(`C++`과 `\b`), `error-handling`(뒤 순서, 예제 3·6의 try/catch).
- 순위: 현재 128개, order 298 앞은 73개 → 74번째/129(`symbol`은 74→75). 이전 `regexp-word-boundary`(297), 다음 `symbol`(300).
- 고정 테스트: `navigation.spec.ts`(카드 수, 마지막 순위, 모든 `/ 128`, '객체' 검색 순위 배열, `regexp-word-boundary`·`symbol` 블록), `responsive.spec.ts`의 카드 수, `app/lib/concepts.test.ts`, `ConceptPager.test.tsx` 두 줄, `build-output.test.ts`, `a11y.spec.ts`, `helpers.ts`, `docs/content-guide.md` 경로 목록. 새 title·summary·tags에 '객체'를 쓰지 않는다.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제와 페이지 작성
- 대상: `app/concepts/regexp-escape/`의 `examples/*.js` 6개, `tables.ts`, `meta.ts`, `content.mdx`, `route.tsx`
- 현재: 없음. `app/concepts/regexp-word-boundary/`가 틀이다(route, 표 region, 퀴즈, 문체, "출력 N번째 줄"과 "N행" 규칙).
- 변경:
  - 예제는 부록 원문 그대로, runtime `ecmascript`, expectedOutput은 부록 출력.
  - `meta.ts`: slug `regexp-escape`, title `RegExp.escape: RegExp.escape('a.b')는 왜 a까지 바꿔 \x61\.b일까`, category `objects`, order 298, reviewedAt `null`.
    - summary: `RegExp.escape는 문자열의 문법 글자가 글자로 읽히게 바꿉니다. 맨 앞 한 글자가 숫자나 영문자면 앞에 붙은 \1이나 \c와 이어지지 않게 \x로 바꿉니다. 스페이스와 하이픈도 \x로 바꿉니다. 결과에 수량자를 붙이려면 먼저 묶습니다.`(160자 이하 확인)
    - tags: `RegExp.escape`, `정규식 이스케이프`, `정규식`, `특수 문자`, `new RegExp`, `역슬래시`, `ES2025`.
    - goals 5개(백틱 금지, "~할 수 있다"): 문자열을 그대로 넣은 패턴이 다르게 읽히는 경우 예측 / 맨 앞 한 글자가 숫자나 영문자일 때 바꾸는 이유 설명 / 글자 종류별 결과 예측 / 문자 클래스 안과 수량자 앞에 바르게 넣기 / 문자열이 아닌 값을 넘기거나, 바뀐 결과를 다시 바꾸거나, replace의 바꿀 문자열에 쓸 때의 결과 예측.
    - prerequisites: `regexp-capture-groups`, `regexp-flags`, `string-escapes`. related 7개(본문에서 모두 링크): `regexp-capture-groups`, `regexp-flags`, `regexp-word-boundary`, `string-escapes`, `string-replace-split`, `match-all`, `error-handling`.
    - simplifications: 실행 환경(Node 24 vm, strict 접두 같음, console은 호스트 API)과 Node 22에는 없다는 것 / ES2025에 추가, 명세 링크는 현재 초안이고 ES2025·ES2026판과 단계가 같음 / 부록 B 문법에 기대는 곳 전부(예제 2의 첫 줄, 본문에서 `u` 없이 쓴 `(a)\10`·`\01`·`\c`)를 `regexp-word-boundary/meta.ts`의 둘째 항목 형식으로 / `u`·`v` 없이는 U+FFFF보다 큰 글자가 코드 유닛 두 개라서 수량자가 뒤의 하나에만 붙는다는 것 / 제외 목록 / match의 결과 배열을 String으로 출력 / try/catch는 try/catch/finally 개념, matchAll은 matchAll 개념에서.
    - references: 명세 `sec-regexp.escape`, `sec-encodeforregexpescape`, `sec-patterns`(IdentityEscape·SyntaxCharacter), `sec-regular-expressions-patterns`(부록 B), MDN en `RegExp/escape`(200 확인, ko는 404), 제안서 저장소 `tc39/proposal-regex-escaping`(200).
  - `tables.ts`: `resultRows`(6행), `charRows`(15행, 부록).
  - `content.mdx`
    - 도입: `new RegExp('a.b').test('axb')`가 `true`인 것, `RegExp.escape('a.b')`의 결과, 첫 글자를 바꾸는 이유 한 문장 → 예제 1·2.
    - `## 동작 원리`
      1. `### 문자열을 그대로 넣으면 문법으로 읽힌다` — `new RegExp(문자열)`은 문자열을 패턴으로 읽는다. 점은 줄 끝 문자를 뺀 아무 글자(`match-all`과 같은 표현), `'a(b'`는 SyntaxError. 문자열 리터럴의 `'\\1'`은 글자 두 개(`string-escapes` 링크). `matchAll`에 문자열을 넘길 때도 같다(`match-all` 링크).
      2. `### 글자마다 정해진 표기로 바꾼다` — 규칙 네 가지, 글자 표(15행). 클래스 밖에서 역슬래시만 붙인 `\-`는 `u`·`v`에서 SyntaxError(예제 3, `regexp-flags` 링크). 클래스 안에서는 된다는 한 문장을 붙인다(확인용). 바꾼 표기는 같은 글자를 뜻하므로 `i` 플래그도 그대로 적용된다(확인용).
      3. `### 맨 앞 한 글자가 숫자나 영문자이면 바꾼다` — NOTE의 숫자 문장 인용 1개. 숫자는 `\0`·`\1` 뒤, 영문자는 `\c` 뒤라고 나눠 적는다. `\1` 뒤의 `0`(예제 2), `\0` 뒤의 `1`, `\c` 뒤의 `A`(확인용). 영문자가 `\1`과 합쳐진다고 쓰지 않는다. `\c`는 제어 문자로 합쳐지지 않는다는 것까지만 쓴다. `\x`는 16진수를 정확히 두 자리만 읽어서 `\x310`은 `1`과 `0`. `RegExp.escape`는 앞에 무엇을 붙일지 모르므로 맨 앞이면 늘 바꾼다: 이어 붙이지 않아도 `\x61`이 나오는 이유.
      4. `### 문자 클래스 안에 넣어도 -가 범위가 되지 않는다` — 예제 4. 넣은 문자열 안의 `-`에 한정한다(`'[a-'` 뒤에 붙이면 범위로 남음). 문법 문자만 바꾸는 직접 만든 함수와 비교. 같은 함수는 첫 글자도 바꾸지 않아 `\1` 뒤의 `0`에서 같은 문제가 남는다(확인용).
      5. `### 결과는 한 덩어리가 아니다` — 예제 5. 수량자는 바로 앞 항목 하나에 붙고 `ab`에서는 `b`다(`regexp-capture-groups` 링크). 모든 문자열에서 "마지막 글자"라고 일반화하지 않는다(`u` 없는 이모지는 코드 유닛 하나). `C++`에 `\b`를 붙이는 문제는 이스케이프로 풀리지 않는다(`regexp-word-boundary` 링크).
      6. `### 문자열만 받고, 결과는 정규식 패턴이다` — 예제 6. try/catch 안내에 `error-handling` 링크. 문자열이 아니면 TypeError. 첫 호출에서 바뀐 글자가 있으면 두 번째 호출은 그 표기의 역슬래시를 다시 바꾼다. `replace`의 바꿀 문자열을 만드는 함수가 아니다(역슬래시가 결과에 남고 `$1`은 여전히 해석된다). 글자 그대로 넣으려면 함수로 넘긴다(`string-replace-split` 링크).
    - `## 예제` 6개 + 퀴즈, `## 결과와 이유`: 결과 표 → 예제별 행 번호 원인과 모델 배제(전부) → `### 흔한 오해` Callout 4개(요지는 부록). 퀴즈의 선택지 순서와 정답 위치도 부록대로 한다.
- 이유: 직전 정규식 개념과 같은 구성. 런타임은 `match-all` 테스트가 이미 Node 24를 전제하므로 다른 정규식 페이지와 같은 `ecmascript`로 둔다(로드맵의 확인 사항).
- 주의사항: "특수 문자"는 SyntaxCharacter를 말할 때 "문법 문자"로 쓴다. 문장 부호를 `\x`로 바꾸는 "이유"를 명세의 의도처럼 쓰지 않는다. "어디에 붙여도 안전하다", "그 글자만 찾는다"고 쓰지 않는다. "바꾸면 `$` 패턴이 해석되지 않는다"고 쓰지 않는다. "흔히 쓰는 함수"라고 쓰지 않고 "문법 글자에만 역슬래시를 붙이는 함수"라고 쓴다. 출력의 `\x61`은 글자 네 개이지 문자열 리터럴의 이스케이프가 아니다. MDX 문자열·JSX의 역슬래시와 `{` 주의(결과 표와 퀴즈의 `\\`는 화면에서 하나로 보이는지 확인). `console.log` 첫 인수의 `%` 금지. 표준 절 번호 금지. 독자용 본문에 "테스트"를 쓰지 않는다. 끼운 문장 뒤 지시어 재확인.
- 완료 조건: `npx vitest run tests/examples.test.ts -t regexp-escape`, `tests/content-integrity.test.ts`, `tests/result-tables.test.ts` 통과, typecheck·lint·format:check 통과, summary 160자 이하.

### 2. matchAll 연결
- 대상: `app/concepts/match-all/content.mdx:48`, `app/concepts/match-all/meta.ts:33·103`
- 변경: 항목 끝에 "어떤 글자를 어떻게 바꾸는지는 [RegExp.escape](/concepts/regexp-escape)에서 다룹니다."를 새 문장으로 더한다. meta의 "RegExp.escape가 어떤 글자를 어떻게 바꾸는지는 다루지 않습니다"를 "…는 RegExp.escape 개념에서 다룹니다"로, `related`에 `regexp-escape`를 더한다.
- 이유: 미뤄 둔 내용이 생겼으므로 프로젝트 규칙대로 가리킨다.
- 주의사항: `reviewedAt`은 그대로 둔다. 다른 문장은 바꾸지 않는다.
- 완료 조건: `npx vitest run app/concepts/match-all tests/content-integrity.test.ts` 통과.

### 3. 개념 테스트
- 대상: `app/concepts/regexp-escape/concept.test.ts`(`regexp-word-boundary/concept.test.ts` 형식, Node vm)
- 변경: 메타 조건 / 결과 표·퀴즈·배제 문장 대조 / 부록의 치환을 적용한 모델 19개의 출력 = 부록 출력, 실제와 다르고 서로 겹치지 않음 / strict 접두 동일 / 글자 표 15행을 실행해 모든 칸 대조 / 확인용 코드의 결과와 본문 문장 대조 / ASCII 128자의 분류(역슬래시 15자, `\x` 17자, 제어 이스케이프 5자)가 본문 설명과 같음 / 인용 1개 / 행 번호 / 금지 표현(`어디에 붙여도`, `그 글자만 찾`, `흔히`; Callout·퀴즈 제외) / 본문 링크 = related / `match-all`이 새 페이지를 링크.
- 이유: 표와 본문의 값이 실행 결과와 어긋나면 실패하게 한다.
- 주의사항: reviewedAt 값을 고정하지 않는다. 전수 확인(모든 코드 포인트)은 넣지 않는다(느림. 계획에 결과만 기록).
- 완료 조건: `npx vitest run app/concepts/regexp-escape` 통과. 표의 한 칸과 본문의 값 하나를 바꾸면 실패하는지 확인하고 되돌린다.

### 4. 순위·등록
- 대상: 2절 고정 테스트 목록, `docs/content-guide.md`
- 변경: 128→129, 74 이상 순위 +1, 새 pager 블록(74/129, 이전 `/concepts/regexp-word-boundary`, 다음 `/concepts/symbol`), 이웃 두 블록의 href, `REGEXP_ESCAPE_PATH`, a11y 케이스 `RegExp.escape`, responsive 가로 스크롤 케이스, build-output describe(표 region 2개, `<details` 6개), content-guide 경로 목록.
- 이유: 새 개념마다 바뀌는 고정값이다.
- 주의사항: `ConceptPager.test.tsx` 두 줄. 순위는 order 정렬로 다시 계산해 대조한다.
- 완료 조건: `npx vitest run app/lib app/components/concept` 통과, `grep -rn "/ 128" tests/e2e app/components app/lib` 0건.

### 5. 전체 검증과 브라우저 확인
- 대상: 전체. 변경: 없음(검증만). 로드맵 갱신과 reviewedAt은 마무리 때 한다.
- 이유: 이웃 개념과 순위 변경의 회귀를 확인한다.
- 완료 조건: 4절 전부 통과.

## 4. 검증 방법
- 정적: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm test`(작업자 수를 제한한 묶음으로 동시에). 이어서 `npm run test:build`, 그다음 `npx playwright test tests/e2e/navigation.spec.ts`와 `npx playwright test -g "regexp-escape|RegExp.escape|match-all|홈 학습 순서 보기"`.
- 브라우저: `/concepts/regexp-escape`를 데스크톱과 375px·다크 모드로 열어 표 두 개가 표 안에서만 스크롤되는지, 역슬래시가 한 개로 보이는지(`\x61\.b`), 퀴즈 6개의 정답 판정, 이전/다음 링크를 확인한다.
- 회귀: `/concepts/match-all`의 새 링크, `/concepts/regexp-word-boundary`의 다음 링크, `/concepts/symbol`의 이전 링크, 홈의 `?q=escape` 검색.

## 부록

### 퀴즈와 흔한 오해

퀴즈 선택지는 아래 순서대로 두고, 값은 모델 출력과 정답 출력 그대로 쓴다. 해설은 `regexp-word-boundary`의 형식을 따른다.

- 예제 1: 1A, 1C, 정답, 1B
- 예제 2: 2A, 정답, 2B, 2C, 2D
- 예제 3: 3A, 3B, 3C, 정답
- 예제 4: 정답, 4A, 4B, 4C
- 예제 5: 5A, 5B, 정답, 5C
- 예제 6: 6A, 정답, 6B, 6C

흔한 오해(제목 — 요지)

- "RegExp.escape는 문법에 쓰는 글자만 바꾼다" — 맨 앞 한 글자가 숫자나 영문자이면 바꾸고, 공백과 문장 부호도 바꾼다(예제 2, 예제 3).
- "글자 앞에 역슬래시만 붙이면 어느 정규식에서나 그 글자다" — 클래스 밖의 `\-`는 `u`·`v`에서 SyntaxError다(예제 3).
- "바꾼 문자열 뒤에 +를 붙이면 전체가 반복된다" — `+`는 바로 앞 항목에 붙는다. `(?:…)`로 묶는다(예제 5).
- "한 번 더 불러도 결과가 같다" — 첫 호출에서 바뀐 글자가 있으면 결과가 달라지고 원래 글자를 찾지 못한다(예제 6). 바뀐 글자가 없으면 같다.

### 예제 원문과 출력

#### 예제 1: 사용자가 준 글자를 패턴에 넣기 (`literal.js`)

출력: `true false / \x61\.b true`

```js
const word = 'a.b';
const escaped = RegExp.escape(word);
console.log(new RegExp(word).test('axb'), new RegExp(escaped).test('axb'));
console.log(escaped, new RegExp(escaped).test('a.b'));
```

#### 예제 2: 첫 글자를 바꾸는 이유 (`first-char.js`)

출력: `false / true / \x310 \x61b _a 한a`

```js
const twice = '(a)\\1';
console.log(new RegExp(twice + '0').test('aa0'));
console.log(new RegExp(twice + RegExp.escape('0')).test('aa0'));
console.log(RegExp.escape('10'), RegExp.escape('ab'), RegExp.escape('_a'), RegExp.escape('한a'));
```

#### 예제 3: 공백과 문장 부호 (`punctuation.js`)

출력: `\[x\]\x20\x2d\x20y\/z / ok SyntaxError ok`

```js
function check(pattern, flags) {
  try {
    new RegExp(pattern, flags);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(RegExp.escape('[x] - y/z'));
console.log(check('\\-', ''), check('\\-', 'u'), check(RegExp.escape('-'), 'u'));
```

#### 예제 4: 문자 클래스 안에 넣기 (`char-class.js`)

출력: `1,+,1,-,9 / \+-9 1,+,1,-,9 / \+\x2d9 +,-,9`

```js
const picked = '+-9';
const escapeByHand = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function find(inside) {
  return String('1+1-9'.match(new RegExp('[' + inside + ']', 'g')));
}
console.log(find(picked));
console.log(escapeByHand(picked), find(escapeByHand(picked)));
console.log(RegExp.escape(picked), find(RegExp.escape(picked)));
```

#### 예제 5: 뒤에 수량자 붙이기 (`quantifier.js`)

출력: `false true / true false`

```js
const part = RegExp.escape('ab');
const bare = new RegExp('^' + part + '+$');
const grouped = new RegExp('^(?:' + part + ')+$');
console.log(bare.test('abab'), bare.test('abb'));
console.log(grouped.test('abab'), grouped.test('abb'));
```

#### 예제 6: 문자열이 아닌 값, 두 번, 바꿀 문자열 (`limits.js`)

출력: `\x35 TypeError TypeError / \. \\\. false true / \$\x26`

```js
function tryEscape(value) {
  try {
    return RegExp.escape(value);
  } catch (e) {
    return e.name;
  }
}
console.log(tryEscape('5'), tryEscape(5), tryEscape(null));
const once = tryEscape('.');
const again = tryEscape(once);
console.log(once, again, new RegExp(again).test('.'), new RegExp(again).test('\\.'));
console.log('x'.replace('x', tryEscape('$&')));
```

### 오답 모델 19개

`[찾을 글자, 바꿀 글자]`를 예제 소스에 차례로 적용한다. `RegExp.escape`를 바꾸는 모델은 소스 맨 앞에 적은 코드를 붙인다. 값은 Node 24에서 실행한 출력이다.

- 1A 첫 글자가 영문자면 그대로 둔다: `true false / a\.b true`

```js
// 맨 앞에 붙임
{ const R = RegExp.escape; RegExp.escape = (s) => R('_' + s).slice(1); }
```

- 1B 바뀐 \x61은 a와 매치하지 않는다: `true false / \x61\.b false`

```js
["new RegExp(escaped).test('a.b')","new RegExp(escaped.replace('\\\\x', '\\\\\\\\x')).test('a.b')"]
```

- 1C 문자열로 넘긴 점은 점과만 매치한다: `false false / \x61\.b true`

```js
["new RegExp(word).test('axb')","new RegExp(escaped).test('axb')"]
```

- 2A 이어 붙인 0은 앞의 \1과 합쳐지지 않는다: `true / true / \x310 \x61b _a 한a`

```js
["twice + '0'","twice + '(?:)0'"]
```

- 2B 영문자와 숫자를 모두 바꾼다: `false / true / \x31\x30 \x61\x62 _\x61 한\x61`

```js
// 맨 앞에 붙임
{ const R = RegExp.escape; RegExp.escape = (s) => [...s].map((c) => R(c)).join(''); }
```

- 2C 첫 글자면 무엇이든 바꾼다: `false / true / \x310 \x61b \x5fa \ud55ca`

```js
// 맨 앞에 붙임
{ const R = RegExp.escape; RegExp.escape = (s) => { const c = s.charCodeAt(0).toString(16); return (c.length > 2 ? '\\u' : '\\x') + c + s.slice(1); }; }
```

- 2D 처음 나오는 영문자나 숫자를 바꾼다: `false / true / \x310 \x61b _\x61 한\x61`

```js
// 맨 앞에 붙임
{ const R = RegExp.escape; RegExp.escape = (s) => s.replace(/[0-9A-Za-z]/, (c) => R(c)); }
```

- 3A 문법 문자만 바꾼다: `\[x\] - y/z / ok SyntaxError ok`

```js
// 맨 앞에 붙임
{ const R = RegExp.escape; RegExp.escape = (s) => s.replace(/[\^$\\.*+?()[\]{}|]/g, '\\$&'); }
```

- 3B 모두 역슬래시만 붙인다: `\[x\]\ \-\ y\/z / ok SyntaxError SyntaxError`

```js
// 맨 앞에 붙임
{ const R = RegExp.escape; RegExp.escape = (s) => s.replace(/[\^$\\.*+?()[\]{}|\/\s-]/g, '\\$&'); }
```

- 3C u 플래그가 있어도 \-는 하이픈이다: `\[x\]\x20\x2d\x20y\/z / ok ok ok`

```js
["check('\\\\-', 'u')","check('\\\\-', '')"]
```

- 4A 클래스에 이어 붙인 -는 늘 글자다: `+,-,9 / \+-9 +,-,9 / \+\x2d9 +,-,9`

```js
["  return String(","  inside = RegExp.escape(picked);\n  return String("]
```

- 4B 직접 만든 함수가 -에도 역슬래시를 붙인다: `1,+,1,-,9 / \+\-9 +,-,9 / \+\x2d9 +,-,9`

```js
["\\]\\\\]/g","\\]\\\\-]/g"]
```

- 4C RegExp.escape로 바꿔도 -는 범위다: `1,+,1,-,9 / \+-9 1,+,1,-,9 / \+\x2d9 1,+,1,-,9`

```js
["find(RegExp.escape(picked))","find(picked)"]
```

- 5A 바꾼 결과는 한 덩어리로 반복된다: `true false / true false`

```js
["'^' + part + '+$'","'^(?:' + part + ')+$'"]
```

- 5B 뒤에 붙인 +도 글자가 된다: `false false / false false`

```js
["'^' + part + '+$'","'^' + part + '\\\\+$'"]
["')+$'","')\\\\+$'"]
```

- 5C (?:…)로 묶어도 마지막 글자만 반복된다: `false true / false true`

```js
["'^(?:' + part + ')+$'","'^' + part + '+$'"]
```

- 6A 문자열로 바꿔서 처리한다: `\x35 \x35 \x6eull / \. \\\. false true / \$\x26`

```js
["RegExp.escape(value)","RegExp.escape(String(value))"]
```

- 6B 두 번 불러도 결과가 같다: `\x35 TypeError TypeError / \. \. true true / \$\x26`

```js
["tryEscape(once)","once"]
```

- 6C replace의 바꿀 문자열에도 쓸 수 있다: `\x35 TypeError TypeError / \. \\\. false true / $&`

```js
["'x'.replace('x', tryEscape('$&'))","'x'.replace('x', () => '$&')"]
```

### 글자 표(`charRows`)

열: 글자 | 맨 앞에 있을 때 | 밑줄 뒤에 있을 때(앞의 `_`는 빼고 적음) | 종류. 결과는 화면에 보이는 글자 그대로다.

```text
a | \x61 | a | 영문자
7 | \x37 | 7 | 숫자
_ | _ | _ | 그대로
한 | 한 | 한 | 그대로
😀 | 😀 | 😀 | 그대로
. | \. | \. | 문법 문자
/ | \/ | \/ | 문법 문자와 같은 표기
\ | \\ | \\ | 문법 문자
- | \x2d | \x2d | 문장 부호
공백 (U+0020) | \x20 | \x20 | 공백
탭 (U+0009) | \t | \t | 제어 이스케이프
줄바꿈 (U+000A) | \n | \n | 제어 이스케이프
NBSP (U+00A0) | \xa0 | \xa0 | 공백
줄 구분자 (U+2028) | \u2028 | \u2028 | 줄 끝 문자
U+D83D | \ud83d | \ud83d | 짝 없는 서로게이트
```

### 확인용 코드와 결과

오류면 이름만 적는다. Node 24.23.0에서 실행했다.

```text
RegExp.escape('C++')
→ \x43\+\+
RegExp.escape('')
→ (빈 문자열)
RegExp.escape('$&')
→ \$\x26
RegExp.escape.length
→ 1
new RegExp('a(b')
→ SyntaxError
new RegExp(RegExp.escape('a(b')).test('a(b')
→ true
new RegExp(RegExp.escape('a'), 'i').test('A')
→ true
new RegExp('\\0' + '1').test('\x01')
→ true
new RegExp('\\0' + RegExp.escape('1')).test('\x001')
→ true
new RegExp('\\c' + 'A').test('\x01')
→ true
new RegExp('\\c' + RegExp.escape('A')).test('\\cA')
→ true
new RegExp('(a)\\1' + '0', 'u')
→ SyntaxError
new RegExp('(a)\\1' + '0').test('a\x08')
→ true
new RegExp('^\\x310$').test('10')
→ true
new RegExp('\\-', 'v')
→ SyntaxError
new RegExp('[\\-]', 'u').test('-')
→ true
new RegExp('[\\-]', 'v').test('-')
→ true
new RegExp('[\\,]', 'u')
→ SyntaxError
new RegExp('(a)\\1' + 'b').test('aab')
→ true
new RegExp('\\c' + RegExp.escape('A')).test('A')
→ false
new RegExp(RegExp.escape('a.b'), 'i').test('A.B')
→ true
RegExp.escape(RegExp.escape('한글'))
→ 한글
new RegExp(RegExp.escape(RegExp.escape('ab'))).test('ab')
→ false
'x'.replace(/(x)/, RegExp.escape('$1'))
→ \x
new RegExp('[a-' + RegExp.escape('z') + ']').test('m')
→ true
new RegExp('[' + RegExp.escape('a-z') + ']').test('m')
→ false
new RegExp('\\' + RegExp.escape('a')).test('a')
→ false
new RegExp('\\ ', 'u')
→ SyntaxError
new RegExp('\\,', 'u')
→ SyntaxError
new RegExp('[&&]', 'v')
→ SyntaxError
new RegExp('[' + RegExp.escape('&&') + ']', 'v').test('&')
→ true
new RegExp('^' + RegExp.escape('😀') + '{2}$').test('😀😀')
→ false
new RegExp('^' + RegExp.escape('😀') + '{2}$', 'u').test('😀😀')
→ true
new RegExp('\\b' + RegExp.escape('C++') + '\\b').test('C++ 언어')
→ false
RegExp.escape()
→ TypeError
RegExp.escape(new String('a'))
→ TypeError
RegExp.escape(Symbol())
→ TypeError
'가격 $1.50'.replace(new RegExp(RegExp.escape('$1.50')), () => '$&')
→ 가격 $&
new RegExp('(a)\\1' + '0'.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test('aa0')
→ false
```

ASCII 128자를 밑줄 뒤에 두었을 때: 역슬래시를 붙이는 글자 15자(`$()*+./?[\]^{|}`), 제어 이스케이프 5자, `\x`로 바꾸는 글자 17자(공백과 문장 부호 16자), 그대로 두는 글자 91자(영문자·숫자·밑줄 63자와 제어 문자 28자).

## 변경 이력

- 2026-12-24 (리뷰 지적): 본문·퀴즈 해설 문장의 조건 보완, 모델 4B의 이름을 치환의 동작에 맞춤. 승인된 동작·범위는 그대로라 재승인 없이 진행 — 영향 단계 1·3
- 2026-12-24 (사용자 재검토 1건): 빈 문자열 뒤의 수량자는 앞 패턴의 마지막 항목에 붙고(오류 없이 뜻이 바뀜), 앞이 `^`처럼 수량자를 받지 못할 때만 SyntaxError라고 고침 — 영향 단계 1·3
- 2026-12-24 (사용자 검토 6건 + 선택 2건): 모두 확인해 반영. 승인된 범위의 설명을 보완한 것이라 재승인 없이 진행 — 영향 단계 1·3
  - `\01`·`\c\x41`에 u·v 조건 / 빈 문자열을 수량자·클래스에 넣는 경우 / 클래스 안의 U+FFFF 초과 글자 / 요약의 "공백"을 "스페이스"로 / 예제 4의 2행을 실제 함수 `escapeByHand`로(출력과 행 수 같음) / 인용의 `string` 풀이와 `\\c` 문단의 NOTE 근거
  - 선택: 클래스 안의 `&&`(v 플래그의 교집합)를 `-` 말고도 뜻이 있는 글자의 예로 더함. 분류는 다른 정규식 페이지(6개)와 같은 `objects`로 유지

## 구현 진행

- baseline (2026-12-24, `d59c15f`): lint 오류·경고 0 / typecheck 통과 / format:check 통과 / vitest(content-integrity·result-tables·app/lib·components/concept·match-all·regexp-word-boundary) 통과. build·e2e는 5단계에서 실행
- 작업 전 미커밋: `.gitignore`(사용자 변경), `.claude/plans/concept-roadmap-extras-15.md`(로드맵, 이번 커밋에 포함), `.claude/plans/regexp-escape.md`(이 문서)
- [x] 1. 예제와 페이지 작성 — 예제 6개가 부록과 글자까지 같음, examples.test 6개·content-integrity·result-tables 통과, summary 134자. 메인이 전문을 읽고 문장 4곳을 고침
- [x] 2. matchAll 연결 — 문장 하나, related, simplifications. match-all 테스트 통과
- [x] 3. 개념 테스트 — `concept.test.ts` 661줄. 글자 표의 한 칸과 본문 값을 바꾸면 실패하는 것을 확인하고 되돌림
- [x] 4. 순위·등록 — `/ 128` 0건, navigation 순위 103곳·이전/다음 href 203곳을 order 정렬과 대조해 불일치 0
- [x] 5. 전체 검증과 브라우저 확인 — lint·format·typecheck 통과, vitest 10549개(7550 + 2090 + 909), test:build 981개, e2e 36개(navigation 16 + 관련 20) 통과. 데스크톱·375px·다크, 역슬래시 표시, 퀴즈 6개 정답 판정, 이웃 링크, match-all의 새 링크, 홈 `?q=escape`(2개) 확인
- 리뷰 1차(Sonnet 2개: 정확성·요구사항 / 엣지 케이스·실패 경로, 메인이 Node 24로 재현): Critical 0 · High 3(수정) · Medium 2(수정) · Low 1(수정)
  - High: 예제 2 퀴즈 해설이 "맨 앞 글자만 바뀐다"로 읽힘 / 캡처 그룹이 없는 `'\\1'`을 "역참조처럼" 읽힌다고 씀(부록 B 8진수 이스케이프) / `replace` 문장의 조건 누락(바뀐 글자가 있을 때, `$` 뒤에 숫자가 올 때)
  - Medium: `\-`가 `u`·`v`에서 오류인 이유가 본문에 없음 / 실행 결과와 묶이지 않은 본문 값(U+0008, U+00FF 경계, 직접 만든 함수 문장, 예제 4·5 설명)
  - Low: 역슬래시로 끝난 앞 패턴 문장의 조건, 모델 4B의 이름
  - 첫 e2e 실행에서 15개 실패: 정적 서버(4173)를 함께 쓰는 두 묶음을 동시에 돌려 먼저 끝난 쪽이 서버를 닫음. 단독으로 재실행해 20개 통과
- 재리뷰(메인): 고친 문장을 실행과 명세로 다시 대조. 테스트 보강 중 `$1` 문장에 "찾는 정규식에 캡처 그룹이 있으면" 조건을 더함. 새 지적 없음
- 사용자 검토 반영(6건 + 선택 2건, `변경 이력` 참고): Chromium 156·Chrome 159·Node 24와 명세 원문으로 확인한 뒤 반영. 개념 테스트 102개. 재검증 vitest 10555개(7556 + 2090 + 909), test:build 981개, e2e 36개 통과
- 사용자 재검토 반영(1건): Node 24로 재현한 뒤 반영. 재검증 vitest 10555개, test:build 981개, e2e 36개 통과
- 승인 시점 상태(`git status --short`, 계획·로드맵 문서와 검수 가이드 제외):

```text
 M .gitignore
 M app/components/concept/ConceptPager.test.tsx
 M app/concepts/match-all/content.mdx
 M app/concepts/match-all/meta.ts
 M app/lib/concepts.test.ts
 M docs/content-guide.md
 M tests/build/build-output.test.ts
 M tests/e2e/a11y.spec.ts
 M tests/e2e/helpers.ts
 M tests/e2e/navigation.spec.ts
 M tests/e2e/responsive.spec.ts
?? app/concepts/regexp-escape/
 11 files changed, 181 insertions(+), 122 deletions(-)
```

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현(새 개념 폴더, `match-all`의 문장과 `related` 연결, 순위·등록). 달라진 점(`변경 이력`·`구현 진행` 참고):
  - 예제 4의 2행을 `replace` 호출에서 함수 `escapeByHand`로 바꿈. 출력과 행 수는 같다.
  - 빈 문자열을 수량자 앞이나 클래스에 넣는 경우, 클래스 안의 이모지와 `&&`(v 플래그의 교집합)를 더함.
  - `\01`·`\10`·`\c\x41`에 `u`·`v` 조건과 부록 B 문법에 기댄다는 말을 본문에도 적음.
  - 모델 4B의 이름을 치환의 동작에 맞춤. 확인용 코드를 부록보다 늘려 새 문장들을 실행 결과와 묶음(개념 테스트 102개).
  - reviewedAt 2026-12-24 기록(마무리 규칙).

### 코드 리뷰
- 리뷰 1차 High 3건·Medium 2건·Low 1건 모두 수정, 재리뷰 통과. 사용자가 전달한 검토 6건과 선택 사항 2건, 재검토 1건 모두 반영. 남긴 지적 없음.

### 후속 작업
- [ ] 로드맵 15의 2번 FormData 계획(시작 전 사용자 확인)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 첫 글자를 바꾸는 이유를 숫자(`\0`·`\1` 뒤)와 영문자(`\c` 뒤)로 나눠 적음 — 초안은 영문자에도 `\1`을 이유로 붙였는데, `(a)\1b`는 `'aab'`에 매치하므로 틀린 설명이었다.
- [Claude 판단] 하이픈을 `\-`가 아니라 `\x2d`로 바꾸는 "이유"를 쓰지 않음 — 명세에 이유가 없다. 역슬래시만 붙이면 `u`·`v`에서 SyntaxError가 되는 결과로만 보였다.
- [Claude 판단] "어디에 붙여도 안전하다"고 쓰지 않음 — 역슬래시 하나로 끝난 패턴 뒤, 앞 패턴의 범위 뒤에서는 뜻이 달라진다.
- [Claude 판단] 예제 4의 2행을 실제 함수로 바꿈 — 해설만 고치면 본문과 모델이 부르는 "직접 만든 함수"가 코드에 없게 된다.
- [무검토 승인] 예제를 브라우저가 아니라 Node에서 실행함 — Node 22에는 이 기능이 없지만 `match-all`의 기존 테스트가 이미 Node 24를 전제한다.
- [무검토 승인] 뒤에 수량자를 붙이는 경우, 직접 만든 함수와의 차이, `replace`의 바꿀 문자열을 로드맵보다 넓혀 넣음 — 쓸 때 바로 만나는 실수다.
- 빈 문자열과 수량자, 클래스 안의 이모지, `\01`·`\c\x41`의 조건, 요약의 "스페이스", 인용의 `string` 풀이 — 사용자가 전달한 검토로 반영.

#### 배경지식
- `RegExp.escape`는 코드 포인트마다 정해진 표기로 바꾼다. 문법 문자와 `/`는 역슬래시, 탭·줄바꿈 등은 `\t`·`\n`, 문장 부호와 공백은 `\x`나 `\u`다.
- `\x`는 16진수를 정확히 두 자리만 읽는다. 그래서 `\x310`은 `1`과 `0`이다.
- 캡처 그룹이 하나인 패턴의 `\10`은 부록 B 문법에서 8진수 이스케이프이고, `u`나 `v`가 있으면 SyntaxError다.
- 수량자는 바로 앞 항목 하나에 붙는다. 이어 붙인 문자열이 비어 있으면 앞 패턴의 항목에 붙는다.

#### 확인 질문
1. `RegExp.escape('10')`의 결과는 왜 `\x31\x30`이 아니라 `\x310`인가?
   <details><summary>답</summary>숫자와 영문자는 맨 앞 한 글자일 때만 바꾼다. `\x`는 두 자리만 읽으므로 `\x310`은 `1`과 `0`으로 읽힌다(content.mdx의 "맨 앞 한 글자가…" 절, 예제 2).</details>
2. 제목의 `a`를 그대로 두면 어떤 패턴 뒤에서 뜻이 바뀌는가? `\1` 뒤에서는 어떤가?
   <details><summary>답</summary>`\c` 뒤에 붙이면 `\ca`처럼 제어 문자 이스케이프로 읽힌다. `\1` 뒤에서는 합쳐지지 않는다. `\1`과 합쳐지는 것은 숫자다(같은 절).</details>
3. 문법 문자에만 역슬래시를 붙이는 함수로 바꾼 `'+-9'`를 `[`와 `]` 사이에 넣으면 왜 `1`도 찾는가?
   <details><summary>답</summary>`-`는 문법 문자(SyntaxCharacter)가 아니라 그대로 남아 `+`부터 `9`까지의 범위가 된다. `RegExp.escape`는 `\x2d`로 적는다(예제 4).</details>
4. `new RegExp('^ab' + RegExp.escape(input) + '+$')`에서 `input`이 빈 문자열이면 무슨 일이 생기는가?
   <details><summary>답</summary>오류 없이 `+`가 `b`에 붙어 `'abb'`에 매치한다. 바꾼 결과를 `(?:…)`로 묶으면 앞 항목에 붙지 않는다(content.mdx의 "결과는 한 덩어리가 아니다" 절).</details>
5. `RegExp.escape('$1')`을 `replace`의 바꿀 문자열로 주면 왜 안전하지 않은가?
   <details><summary>답</summary>결과 `\$1`의 역슬래시는 문자열에 남고, 찾는 정규식에 캡처 그룹이 있으면 `$1`이 여전히 해석된다. 글자를 그대로 넣으려면 함수를 넘긴다(content.mdx의 "문자열만 받고…" 절).</details>
