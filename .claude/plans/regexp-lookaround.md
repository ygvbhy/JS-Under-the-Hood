# 정규식 전방·후방 탐색(regexp-lookaround) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-14
- 기준: `main` @ `9fd8b5e`

## 0. 한눈에 보기

**무엇이 바뀌나**
- 새 개념 페이지 "정규식 전방·후방 탐색: (?<=(\d+)(\d+))$는 왜 '1053'에서 그룹이 '1'과 '053'일까"가 학습 순서 71번째(전체 117개)로 추가됩니다. 앞은 "문자열 replace와 split", 뒤는 "심벌"입니다.
- 페이지가 실행 결과로 보이는 것
  - 전방·후방 탐색은 그 자리에서 조건만 확인하고 글자를 소비하지 않습니다(빈 문자열 매치, 바꾸기를 하면 글자 사이에 끼워 넣음).
  - 부정 탐색 안의 그룹은 안쪽이 한 글자를 잡았다가 실패해도 값을 남기지 않습니다(undefined). 그래도 그룹 번호는 받습니다.
  - 탐색은 한 번 성공하면 안으로 되돌아가 다른 경우를 시도하지 않습니다. 같은 모양의 보통 그룹은 되돌아갑니다. 탐색 안에서 잡은 그룹을 바깥에서 역참조하는 것은 됩니다.
  - 후방 탐색은 왼쪽(바로 이전) 글자를 확인하고, 부정 후방 탐색은 왼쪽 글자가 조건에 맞지 않을 때(문자열 처음 포함) 매치됩니다.
  - 후방 탐색 안은 이어진 부분을 오른쪽부터 매치하고 글자를 왼쪽으로 읽어서, 그룹 두 개가 나눠 가지는 글자와 역참조 결과가 달라집니다.
- 예제 5개, 예측 퀴즈 5개, 결과 표와 네 가지 탐색을 비교하는 표, 흔한 오해 4개를 둡니다.
- "정규식 캡처 그룹", "게으른 수량자", "matchAll" 세 페이지에서 전방·후방 탐색을 미룬 문장(또는 처음 언급한 문장)이 새 페이지를 가리키게 바뀝니다.
- 71번째 이후 개념의 학습 순서 번호가 하나씩 밀립니다.

**바뀌지 않는 것**
- 연결 문장 밖의 다른 페이지 본문과 예제, 사이트 공통 화면.

**Claude가 대신 정한 것** (다르면 말해 주세요)
- 주소는 `/concepts/regexp-lookaround`이고, 홈 분류는 주제가 가장 가까운 "정규식 캡처 그룹"·"정규식 플래그"와 같은 객체 쪽(objects)으로 둡니다. 앞 정규식 페이지들의 분류는 둘로 나뉘어 있습니다.
- 명세 설명(NOTE)에 있는 예제는 그대로 쓰지 않고 같은 성질을 보이는 예제를 새로 만들었습니다. 로드맵에 적힌 `'1053'` 예제와 후방 탐색 안의 역참조 예제는 씁니다.
- 후방 탐색도 안으로 되돌아가지 않는다는 것은 예제 없이 본문 한 문장과 실행 확인으로만 다룹니다(예제는 전방 탐색으로 보임).
- 후방 탐색 안에서 역참조를 그룹 오른쪽에 두면 아직 그룹이 정해지지 않아 늘 빈 매치로 성공한다는 것을 본문 한 문장으로 다룹니다(예제는 그룹 왼쪽에 둔 경우).
- "오른쪽부터"는 이어진 부분의 순서와 글자 읽는 방향에만 해당하고, `|` 갈래를 시도하는 순서와 후방 탐색 안에 넣은 전방 탐색의 방향은 그대로라는 것을 단순화 목록에 적습니다.
- 결과에 `null`·`undefined`·빈 문자열이 섞이는 곳은 `String(...)`이나 대괄호로 감싸 출력합니다.
- 바꾸기 예제는 `'$'` 대신 `'#'`를 넣습니다. `$`는 바꾸기 문자열에서 특별한 뜻이 있어서입니다.
- "matchAll" 페이지는 처음 언급한 문단(예제 설명 머리)에 링크를 걸고, 뒤의 예제 5 설명 문장과 시뮬레이터 안내 문구는 바꾸지 않습니다.
- "정규식 캡처 그룹" 페이지의 "탐색의 괄호는 캡처 번호를 받지 않는다"를 "탐색 자체의 괄호는 번호를 받지 않고, 그 안의 캡처 그룹은 받는다"로 보강합니다(새 페이지 내용과 엇갈려 읽히지 않게).
- `\b`·`^`·`$` 같은 다른 위치 조건의 상세와 탐색 안의 플래그·패턴 수정자는 다루지 않습니다.
- 책 31장이 전방·후방 탐색을 다루는지는 확인하지 못했습니다(작업 환경에 책 없음). 페이지는 책 범위를 언급하지 않습니다.

**확인이 필요한 것** (계획 승인과 별개로 답이 필요합니다)
- 없음

**주의할 점**
- "되돌아가지 않는다"와 "오른쪽부터"는 명세에서 비규범 설명(NOTE)이 먼저 눈에 띄지만, 본문은 근거를 규범 단계(탐색이 안쪽 결과로 다음 패턴을 한 번만 부르는 단계, backward 방향에서 순서와 글자 읽는 방향을 바꾸는 단계)로 함께 써야 합니다.

**진행 순서**
1. 예제·메타·표 데이터 — 예제 5개와 페이지 정보, 표에 들어갈 값을 만듭니다.
2. 본문 — 설명, 퀴즈, 표, 흔한 오해를 씁니다.
3. 개념 테스트 — 예제 출력, 오답 모델, 표 값, 금지 표현, 링크를 실행으로 검사합니다.
4. 순위·등록 — 학습 순서 번호와 사이트 전체 테스트의 고정값을 갱신합니다.
5. 연결 — 세 페이지의 문장을 새 페이지로 연결합니다.
6. 전체 검증과 브라우저 확인.

**규모**: 파일 약 27개(새 파일 11개) · 복잡도 중간 · 교차 검토(Consensus): 수행 (명세 서술 정확성 위험이 크고 연결 대상이 셋)

---

> 아래는 구현·리뷰 에이전트용 상세입니다. 승인할 때 읽지 않아도 됩니다.

## 1. 요구사항
- 로드맵 12의 4번(`.claude/plans/concept-roadmap-extras-12.md:29`, `:47`, 연결 대상 `:37`, "계획 때 확인할 것" 4번 `:64-67`)을 새 개념 페이지로 쓴다.
  - 명세의 Assertion 문법과 CompileAssertion(전방 탐색은 forward, 후방 탐색은 backward로 안쪽 패턴을 컴파일), 안쪽 매처가 성공하면 그 결과의 캡처만 쓰고 다른 선택지로 되돌아가지 않는 것, 부정 탐색이 캡처를 남기지 않는 것으로 설명한다.
  - 후방 탐색의 "오른쪽에서 왼쪽"은 명세 NOTE(비규범)와 규범 단계(MatchSequence·CharacterSetMatcher·BackreferenceMatcher의 backward 분기)를 함께 쓴다.
  - lazy-quantifiers의 시도 순서 설명과 연결하고, match-all의 `(?=[0-9])` 설명에 링크를 더한다.
- 유지할 동작: 공통 코드, 다른 개념 본문(연결 문장 제외), 모든 기존 예제.
- 제외: 다른 Assertion(`^`·`$`·`\b`·`\B`)의 상세, 탐색에 수량자를 붙이는 부록 B 문법, u·v 플래그에서 달라지는 점, 탐색 안의 플래그·패턴 수정자, d 플래그 indices.

## 2. 사실과 추정
### 사실
- 명세(초안 tc39.es/ecma262 multipage `text-processing.html`, ES2026 tc39.es/ecma262/2026, 2026-12-14 받은 HTML, 사본 `/private/tmp/claude-502/s/772224708651/scratchpad/spec/draft-tp.html`·`es2026.html`)
  - CompileAssertion(`sec-compileassertion`): `(?=`·`(?!`는 CompileSubpattern(Disjunction, …, forward), `(?<=`·`(?<!`는 backward. 긍정은 안쪽 매처를 "받은 상태를 그대로 돌려주는" continuation(d)으로 부르고, 실패면 failure, 성공이면 그 결과의 캡처와 원래 위치(EndIndex)로 새 MatchState를 만들어 바깥 continuation을 한 번 부른다(바깥이 실패해도 안쪽의 다른 경우로 돌아갈 길이 없음). 부정은 안쪽 결과가 failure가 아니면 failure, failure면 탐색에 들어오기 전 상태 그대로로 바깥 continuation(failure에는 캡처가 없음). 긍정 후방 탐색 단계는 긍정 전방 탐색과 방향만 다르다.
  - 규범 단계의 변수 이름은 판마다 다르다(초안 regexpRecord·matchState·continue·result, ES2026 rer·x·c·r). 규범 단계는 인용하지 않고 풀어 쓴다.
  - MatchSequence(`sec-matchsequence`): forward면 m1 뒤 m2, backward면 m2(오른쪽 Term)를 먼저 부르고 m1을 continuation으로.
  - CharacterSetMatcher(`sec-runtime-semantics-charactersetmatcher-abstract-operation`): backward면 현재 위치의 왼쪽 글자(e − 1)를 읽는다. BackreferenceMatcher(`sec-backreference-matcher`): backward면 현재 위치에서 끝나는 왼쪽 구간과 비교, 그룹이 아직 undefined면 빈 매치로 성공.
  - CompileSubpattern Note 2: 갈래(`|`) 시도 순서는 direction과 무관. Term :: Assertion Note 4: Assertion 매처는 direction과 무관(후방 탐색 안의 전방 탐색은 여전히 오른쪽).
  - 부록 B(`sec-compileassertion-annexb`, B.1.2.6): u·v 플래그가 없으면 `(?=`·`(?!`는 QuantifiableAssertion으로 파싱되지만 CompileAssertion 규칙을 그대로 쓴다.
  - 두 판에 글자 그대로 있는 NOTE 문장(비규범): "If Disjunction can match at the current position in several ways, only the first one is tried."(CompileAssertion Note 3), "When direction is backward, the evaluation order of Alternative and Term are reversed."(CompileSubpattern Note 3). 인용은 이 둘만(부정 탐색 Note 4는 바깥 역참조 이야기라 인용하지 않음).
- 실행(Node v24.23.0 vm, util.format 출력, 예제마다 새 컨텍스트, `'use strict';` 접두에도 모두 같음, 스크래치패드 `la/ex/*.js`, `la/models.js`, `la/p2.js`, `la/p3.js`. `la/p.js`는 join 출력이라 null이 빈 칸으로 보이므로 근거로 쓰지 않는다)
  - 부록 예제 5개와 오답 모델 11개 출력(부록).
  - 탐침
    - `/(?=(\d+))/.exec('123')` → `['', '123']`, `/(?=(\d+?))/.exec('123')` → `['', '1']`
    - `/(?!(\d))\w/.exec('a1')` → `['a', undefined]`
    - `'2026-12-14'.match(/(?<=-)\d+/g)` → `12,14`
    - 후방 탐색도 안으로 되돌아가지 않음: `String(/(?<=(\d+))x\1/.exec('12x2'))` → `null`, `String(/(\d+)x\1/.exec('12x2'))` → `2x2,2`
    - 후방 탐색 안 역참조를 그룹 오른쪽에: `String(/(?<=(a)\1)b/.exec('ab'))`, `('aab')` → 둘 다 `b,a`(빈 매치로 성공)
    - 갈래 순서: `String(/(?<=(b|ab))c/.exec('abc'))` → `c,b`, `String(/(?<=(ab|b))c/.exec('abc'))` → `c,ab`
    - 후방 탐색 안의 전방 탐색: `String(/(?<=(?=a)\w)b/.exec('ab'))` → `b`
    - 쓰이지 않은 갈래의 그룹: `String(/(?=(a)|b)\w/.exec('b'))` → `b,`
    - 문자열 처음의 부정 후방 탐색: `'b'.match(/(?<!a)b/).index` → `0`
    - 탐색 안 그룹 번호: `/(?=(a))(b)?/.exec('ab').length` → 3
- 기존 서술(연결 대상)
  - `app/concepts/regexp-capture-groups/content.mdx:195`(절 "이 페이지가 다루지 않는 것"): "전방·후방 탐색, 패턴 수정자, … d 플래그의 `indices`는 다루지 않습니다." `regexp-capture-groups/meta.ts:93` simplifications: "… 전방·후방 탐색, 패턴 수정자, 그 밖의 이스케이프, … 다루지 않습니다. … 탐색과 패턴 수정자의 괄호는 캡처 번호를 받지 않습니다. …". category objects, order 293(앞). concept.test는 related·이 문장을 고정하지 않는다(Architect 확인, `:564`가 `(?!x)(b)` 번호만 고정).
  - `app/concepts/lazy-quantifiers/meta.ts:81` simplifications: "… 전방·후방 탐색, 패턴 수정자, u·v 플래그는 다루지 않습니다. …". `lazy-quantifiers/concept.test.ts:763`이 `'전방·후방 탐색, 패턴 수정자, u·v 플래그'`를 toContain으로, `:752`가 related를 toEqual로 고정. category fundamentals, order 294(앞).
  - `app/concepts/match-all/content.mdx:58`(예제 절 머리, 첫 언급): "예제 5와 시뮬레이터의 `(?=[0-9])`는 바로 뒤에 숫자가 오는 위치에서 빈 문자열에 매치하는 패턴입니다" 부근, `:210`(예제 5 설명), `match-all/meta.ts:91`: "… 예제의 [0-9]와 (?=[0-9])는 다루지 않습니다. …". order 315(뒤), category objects. concept.test는 이 문장·related를 고정하지 않는다(Architect 확인).
  - regexp-flags(291, objects) 예제 `anchors-multiline.js`가 `^`·`$` 앵커를 쓴다. 역참조 `\1`은 regexp-capture-groups(293), 수량자·되돌아감(백트래킹)은 lazy-quantifiers(294), replace는 string-replace-split(295), `String(배열)`은 array-join(271). 부정 문자 클래스 `[^…]`는 앞 순서 페이지에 없다(모델에 쓰지 않음).
- 순서와 순위: order 296 앞 개념 70개(string-replace-split 295가 70번째), 다음 symbol 300. 새 순위 71 / 117.
  - navigation.spec: string-replace-split 블록(`tests/e2e/navigation.spec.ts:774-787` 부근, 70)의 다음 href `'/concepts/symbol'`, symbol 블록(`:788-800` 부근, 71→72)의 이전 href `'/concepts/string-replace-split'`.
  - '객체' 순위 배열(`navigation.spec.ts:148-175`)에서 71 이상인 값 10개(73, 74, 75, 77, 80, 82, 97, 98, 108, 112) +1, 개수 25 그대로(검색은 title·summary·tags만 봄, `app/lib/concepts.ts:92-98`).
  - 116 고정 위치: navigation.spec 카드 수(126·198행)·마지막 순위(134행)·모든 pager 행(`/ 116`), responsive.spec 홈 학습 순서 카드 수(2492행), `app/lib/concepts.test.ts:104,111,112`, `ConceptPager.test.tsx:18,28`. build-output.test는 describe 추가(선례 9fd8b5e, array-join 블록 2733행).
- 선례: 9fd8b5e(array-join)과 같은 종류의 변경.
### 추정
- 없음

## 3. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: `app/concepts/regexp-lookaround/`(examples 5개, meta.ts, route.tsx, tables.ts)
- 현재: 없음
- 변경
  - examples: 부록 원문 그대로(원본 `/private/tmp/claude-502/s/772224708651/scratchpad/la/ex/`의 zero-width.js·negative.js·no-backtrack.js·lookbehind.js·right-to-left.js, `cp`).
  - meta: slug `regexp-lookaround`, category `objects`, order 296, reviewedAt null
    - title: "정규식 전방·후방 탐색: (?<=(\\d+)(\\d+))$는 왜 '1053'에서 그룹이 '1'과 '053'일까"(문자열 안 백슬래시 이스케이프, 화면에는 `\d`)
    - summary(157자, '객체' 없음): "(?=X)·(?!X)·(?<=X)·(?<!X)는 그 자리에서 X가 매치되는지만 확인하고 글자를 소비하지 않습니다. 부정 탐색 안의 그룹은 undefined이고, 탐색 안으로는 되돌아가지 않으며, 후방 탐색 안은 이어진 부분을 오른쪽부터 매치해 그룹이 나눠 가지는 글자가 달라집니다."
    - tags: '전방 탐색', '후방 탐색', 'lookahead', 'lookbehind', '정규식', '캡처 그룹', '역참조', '폭이 0인 매치'
    - goals(백틱 없음) 5개
      1. 탐색이 그 자리에서 조건만 확인하고 글자를 소비하지 않아 빈 문자열과 매치한다는 것을 설명할 수 있다.
      2. 부정 탐색 안의 그룹은 번호를 받지만, 안쪽이 글자를 잡았다가 실패해도 값은 undefined라는 것을 예측할 수 있다.
      3. 탐색은 처음 성공한 결과만 쓰고 안으로 되돌아가지 않아 같은 모양의 보통 그룹과 결과가 다를 수 있고, 탐색 안의 그룹은 바깥에서 역참조할 수 있다는 것을 설명할 수 있다.
      4. 후방 탐색과 부정 후방 탐색이 매치 위치의 왼쪽(바로 이전) 글자를 확인한다는 것을 예측할 수 있다.
      5. 후방 탐색 안이 이어진 부분을 오른쪽부터 매치하고 글자를 왼쪽으로 읽어, 그룹이 나눠 가지는 글자와 역참조 결과가 달라지는 것을 설명할 수 있다.
    - prerequisites: regexp-capture-groups, lazy-quantifiers, regexp-flags(label은 각 title 앞부분)
    - related: regexp-capture-groups, lazy-quantifiers, regexp-flags, string-replace-split, match-all, array-join
    - examples: zero-width ['price #100 price #00', '[] 1'], negative ['a [undefined] 2', 'a [a] 2'], no-backtrack ['null 12x1,1 12x12,12'], lookbehind ['1,3 2', 'null null'], right-to-left ['1 053 105 3', 'null b,a']
    - simplifications(평문, 백틱 없음) 5개
      1. 실행: Node 24 vm 스크립트, 'use strict'를 붙여도 출력이 같다. console은 호스트 API. null·undefined·빈 문자열이 섞인 결과는 String(배열)이나 대괄호로 감싸 출력했다(String(배열)은 배열의 문자열 변환 개념에서 다룬다). → array-join
      2. 예제 패턴은 u·v 플래그가 없어 (?=·(?!가 부록 B의 웹 호환 문법으로 파싱되지만, 의미는 본문의 규칙과 같다(부록 B가 같은 규칙을 쓴다고 정한다). 탐색에 수량자를 붙이는 것처럼 u·v 플래그가 없을 때만 허용되는 문법과 u·v 플래그에서 달라지는 점은 다루지 않는다.
      3. "오른쪽부터"는 후방 탐색 안에서 이어진 부분의 순서와 글자를 읽는 방향에 대한 것이다. | 갈래를 시도하는 순서는 방향과 상관없이 왼쪽 갈래부터이고, 후방 탐색 안에 넣은 전방 탐색은 여전히 오른쪽 글자를 확인한다. 이 경우들은 예제로 보이지 않는다.
      4. 다루지 않음: ^·$·\b·\B 같은 다른 위치 조건의 상세, 탐색 안의 플래그·패턴 수정자, d 플래그의 indices. 바꾸기 문자열의 $ 패턴은 문자열 replace와 split 개념에서 다룬다(예제는 #를 쓴다). 되돌아감(백트래킹)과 수량자가 시도하는 순서는 게으른 수량자 개념에서, 역참조와 그룹 번호는 정규식 캡처 그룹 개념에서 다룬다. → string-replace-split, lazy-quantifiers, regexp-capture-groups
      5. 명세: 링크는 현재 초안이고, 규범 단계는 판마다 변수 이름이 달라 풀어 썼다. 영어 인용은 초안과 ES2026판에서 문장이 같은 NOTE(비규범 설명)만 쓰고, 그 내용의 규범 근거는 본문에 단계로 적었다.
    - references: CompileAssertion(`sec-compileassertion`), CompileSubpattern(`sec-compilesubpattern`), MatchSequence(`sec-matchsequence`), CharacterSetMatcher(`sec-runtime-semantics-charactersetmatcher-abstract-operation`), BackreferenceMatcher(`sec-backreference-matcher`), 부록 B CompileAssertion(`sec-compileassertion-annexb`), MDN en-US Lookahead assertion·Lookbehind assertion(앵커 없이 문서 URL, 200 확인됨)
  - tables.ts
    - resultRows 5행: 첫 칸 `예제 N: <제목>`, 결과 칸은 expectedOutput을 ` / `로 이은 값(열 머리 '결과', result-tables 자동 대조).
    - compareRows 4행(형태 / 확인하는 글자 / 매치되는 조건 / 안쪽 그룹)
      - (?=X) / 오른쪽 / X가 매치되면 / 안쪽이 잡은 값이 남음
      - (?!X) / 오른쪽 / X가 매치되지 않으면 / undefined
      - (?<=X) / 왼쪽 / X가 매치되면 / 안쪽이 잡은 값이 남음
      - (?<!X) / 왼쪽 / X가 매치되지 않으면(문자열 처음 포함) / undefined
      칸은 평문, 백틱 없음. 표 위 문장: 네 형태 모두 글자를 소비하지 않고 안으로 되돌아가지 않는다.
    - 비교 표는 rows.map이라 result-tables가 대조하지 않는다. concept.test가 행마다 대응 식을 실행해 대조한다(3단계).
- 이유: 기존 개념 폴더 패턴(9fd8b5e와 같다), 시뮬레이터 없음(로드맵 "표 + 퀴즈"). 예제는 앞 순서 문법만 쓴다(정규식 리터럴, `\d`·`\w`·그룹·역참조·`$`·`g`, `exec`·`match`·`replace`·`index`, `String(배열)`). 명세 NOTE의 예제는 쓰지 않고 같은 성질의 예제를 새로 만들었다(예제 3 `'12x1'`).
- 주의사항: examples는 포맷하지 않는다. 예제 파일의 정규식 백슬래시가 그대로인지 `cmp`로 확인.
- 완료 조건: `npx vitest run tests/examples.test.ts -t regexp-lookaround` 통과, 예제가 원본과 `cmp` 일치, summary 160자 이하·'객체' 없음.

### 2. 본문
- 대상: `app/concepts/regexp-lookaround/content.mdx`
- 변경: 필수 h2(동작 원리/예제/결과와 이유). 동작 원리 h3 5개(제목에 `{`·`}` 없음)
  1. **탐색은 위치만 확인하고 글자를 소비하지 않는다**: 긍정 탐색은 안쪽이 성공하면 원래 위치(탐색을 시작한 자리)로 새 상태를 만들어 다음 패턴으로 넘긴다. 그래서 `/(?=\d)/`는 숫자 앞의 빈 문자열과 매치하고 replace는 그 자리에 끼워 넣는다(예제 1). `\d`와 비교. 탐색 자체의 괄호는 번호를 받지 않고, 그 안의 캡처 그룹은 번호를 받는다([정규식 캡처 그룹](/concepts/regexp-capture-groups)).
  2. **부정 탐색 안의 그룹은 undefined다**: 부정 탐색은 안쪽이 실패해야 성공한다. 실패한 결과에는 캡처가 없고, 부정 탐색은 탐색에 들어오기 전 상태 그대로 다음 패턴으로 넘긴다. 그래서 예제 2 첫 줄에서 안쪽 `(a)`가 'a'를 잡았다가 `c`에서 실패해도 그룹은 undefined이고, 번호는 받아 `neg.length`가 2다. 긍정 탐색은 안쪽 결과의 캡처를 넘긴다(둘째 줄).
  3. **탐색 안으로는 되돌아가지 않는다**: 긍정 탐색은 안쪽을 "받은 상태를 그대로 돌려주는" 이어짐으로 한 번 실행하고, 그 결과로 다음 패턴을 한 번 부른다. 다음 패턴이 실패해도 안쪽의 다른 경우를 다시 시도할 길이 없다(바깥 패턴은 다른 시작 위치에서 다시 시도한다). 인용 Note 3 첫 문장. 예제 3: 보통 그룹 `(\d+)`는 '1'로 줄여 성공하지만 `(?=(\d+))`는 '12'로 고정되어 null이고, 안쪽 그룹이 '12'와 맞는 '12x12'에서는 역참조가 성공한다(탐색 안의 그룹도 역참조 가능). 후방 탐색도 같은 단계라 안으로 되돌아가지 않는다(본문 한 문장, 탐침). 되돌아감은 [게으른 수량자](/concepts/lazy-quantifiers) 링크.
  4. **후방 탐색은 왼쪽 글자를 확인한다**: `(?<=a)\d`는 바로 왼쪽이 a인 숫자, `(?<!a)\d`는 바로 왼쪽이 a가 아닌 숫자(문자열 처음도 해당)(예제 4). 후방 탐색 안의 글자 확인은 backward 방향이라 현재 위치의 왼쪽 글자를 읽는다(CharacterSetMatcher). 왼쪽 글자도 소비하지 않는다.
  5. **후방 탐색 안은 이어진 부분을 오른쪽부터 매치한다**: 후방 탐색은 안쪽을 backward 방향으로 만들고, backward에서는 이어진 두 부분 중 오른쪽을 먼저 매치한다(MatchSequence). 인용 CompileSubpattern Note 3 문장. `(?<=(\d+)(\d+))$`에서 오른쪽 그룹이 먼저 왼쪽으로 '1053' 전부를 잡고, 왼쪽 그룹이 한 글자는 있어야 하므로 오른쪽 그룹이 '053'으로 줄고 왼쪽 그룹이 '1'(예제 5 첫 줄. 전방 쪽 `(\d+)(\d+)$`는 왼쪽 그룹이 '1053'을 잡았다가 '105'로 줄어 대칭). 역참조도 backward면 현재 위치에서 끝나는 왼쪽 구간과 비교하고(BackreferenceMatcher), 오른쪽 부분이 먼저 매치되므로 `(?<=\1(a))`에서는 `(a)`가 먼저 정해진 뒤 `\1`이 그 왼쪽과 비교된다(예제 5 둘째 줄). 반대로 `\1`을 그룹 오른쪽에 두면 `\1`이 먼저 실행되는데 그때 그룹은 아직 undefined라 빈 매치로 늘 성공한다(본문 한 문장, 탐침). 갈래 순서와 안쪽 전방 탐색은 단순화 3으로.
- 비교 표는 축 4 끝: 형태 / 확인하는 글자 / 매치되는 조건 / 안쪽 그룹. 표 위 문장: 네 형태 모두 글자를 소비하지 않고 안으로 되돌아가지 않는다.
- 예제 절 첫머리: 줄 번호 규칙("출력 N번째 줄"/"N행"), String·대괄호 출력 이유.
- 퀴즈 5개(정답 위치 2·0·1·2·0): 부록.
- 흔한 오해 4개
  1. "탐색도 그 글자와 매치한다(소비한다)": 예제 1·4, 모델 1A·4A
  2. "부정 탐색 안에서 잡았던 그룹 값이 남는다": 예제 2, 모델 2B
  3. "전방 탐색 안의 수량자도 되돌아가 다시 시도된다": 예제 3, 모델 3A(3C로 "역참조할 수 없다"도 배제)
  4. "후방 탐색도 왼쪽에서 오른쪽으로 매치한다": 예제 5, 모델 5A
- 결과와 이유: 예제마다 소제목, 모델 설명(모델의 정규식은 말로 설명, 앞 순서에 없는 문법(`[^…]`, `(?!)`, `?` 붙은 탐색 등)은 쓰지 않음), ○× 표시(같은 순서 줄끼리, 정답보다 줄이 적으면 빠진 줄은 ×). 5B 설명에는 "가장 가까운 시작 위치부터 왼쪽에서 오른쪽으로 짧게 잡는 모델도 같은 출력"이라는 한계를 적는다.
- 표현 원칙
  - "되돌아가지 않는다"·"오른쪽부터"는 NOTE 인용만으로 근거 삼지 않고 규범 단계를 함께 쓴다.
  - 방향은 "오른쪽(이후 글자)"·"왼쪽(이전 글자)"로 쓴다. "앞 글자"·"뒤 글자"·"앞을 본다"·"뒤를 본다"는 쓰지 않는다("전방"과 반대로 읽힐 수 있음).
  - "탐색은 백트래킹하지 않는다"처럼 쓰지 않는다. "안으로 되돌아가지 않는다(바깥 패턴은 다른 시작 위치에서 다시 시도한다)"로 쓴다.
  - "후방 탐색은 오른쪽에서 왼쪽으로 매치한다"처럼 모든 것에 일반화하지 않는다. "이어진 부분의 순서와 글자를 읽는 방향"으로 한정한다.
  - 부정 탐색 그룹은 "번호는 받고 값은 undefined"를 함께 쓴다. "탐색의 괄호는 번호를 받지 않는다"는 "탐색 자체의 괄호"로 쓴다.
  - 인용은 두 판 공통 NOTE 문장 두 개만. 산문의 `{`·`}`는 인라인 코드 안에만. 판 이력을 쓰지 않는다.
- 이유: 로드맵의 오해 포인트를 예제 5개에 나누고, 각 예제가 짝지은 오해 모델을 출력으로 배제한다.
- 완료 조건: 본문 결과 주장이 예제·모델·탐침·명세 단계로 뒷받침, `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과, `npm run build`로 MDX 컴파일.

### 3. concept.test
- 대상: `app/concepts/regexp-lookaround/concept.test.ts`
- 변경: 9fd8b5e concept.test(`app/concepts/array-join/concept.test.ts`)의 구조를 따른다.
  - 예제 실행 + 'use strict' 접두 같음, 제목 탐침(`'1053'.match(/(?<=(\d+)(\d+))$/)`의 그룹 '1'·'053', index 4).
  - 오답 모델 11개(부록) 치환 실행, 치환 횟수 단언(3A·3C·4B·5A는 2회), 부록 값·퀴즈 오답 칸·○× 표시와 대조. ○× 단언은 모델 문장 단위로(모델 이름부터 다음 모델 이름 전까지 잘라 출력·표시를 함께 확인).
  - 탐침: 2절 탐침 전부(본문 문장과 1:1인 것은 문장 단언도).
  - 비교 표 칸 대조: 행마다 대응 식을 실행하고 칸 문자열은 정한 값으로 고정. 예: (?=X) 행은 `String('ab'.match(/a(?=(b))/))`이 `a,b`(안쪽이 잡은 값이 남음, 소비 안 함), (?!X) 행은 `String(/a(?!(c))/.exec('ab'))`이 `a,`, (?<=X) 행은 `String('ab'.match(/(?<=(a))b/))`이 `b,a`, (?<!X) 행은 `'b'.match(/(?<!a)b/).index`가 0.
  - 인용문이 두 판 공통 NOTE 문장인지(문자열 고정).
  - 금지 패턴: 본문 `/테스트/`, `/\beval\b/`, `/\d+번 줄/`, 동작 원리 절·summary·goals에서 `/탐색(은|도) (백트래킹|되돌아가)지 않/`, `/앞 글자|뒤 글자|앞을 본다|뒤를 본다/`, `/오른쪽에서 왼쪽으로 매치/`(일반화), 결과와 이유 절 산문과 예제 파일에서 `/\[\^|\(\?!\)|matchAll|JSON\.|getPrototypeOf|Reflect\./`.
  - 메타(summary 160자 이하·'객체' 없음, reviewedAt 값은 단언하지 않음), 연결 단언(regexp-capture-groups 본문·meta, lazy-quantifiers meta, match-all 본문·meta), related, simplifications ↔ related 대응(배열의 문자열 변환=array-join, 문자열 replace와 split=string-replace-split, 게으른 수량자=lazy-quantifiers, 정규식 캡처 그룹=regexp-capture-groups).
- 완료 조건: `npx vitest run app/concepts/regexp-lookaround` 통과.

### 4. 순위·등록
- 대상: tests/e2e/navigation.spec.ts(N≥71 +1, 모든 `/ 116` → `/ 117`, 카드 수·마지막 순위 117, 새 블록 71(이전 '/concepts/string-replace-split', 다음 '/concepts/symbol'), string-replace-split 블록 다음 href·symbol 블록 이전 href를 새 페이지로, '객체' 배열 71 이상 10개 +1), helpers.ts(REGEXP_LOOKAROUND_PATH), responsive.spec.ts(카드 수 117, 가로 스크롤 케이스), a11y.spec.ts(케이스 '정규식 전방·후방 탐색'), app/lib/concepts.test.ts(117), ConceptPager.test.tsx(117), content-guide.md(e2e 목록 끝 `regexp-lookaround`), build-output.test.ts(describe: "예제 결과 표"·"비교 표" region, details 5개)
- 이유: 9fd8b5e와 같은 등록 패턴.
- 완료 조건: 저장소 코드에서 `/ 116`·`116번째`·`toHaveCount(116)`·`toBe(116)` 0건, navigation의 "학습 순서 N / M"에서 N 값은 N≤70 그대로·N≥71 +1이고 M은 모두 117(HEAD와 스크립트 대조), 새 블록 71 하나, '객체' 배열 10개 +1·개수 25, ConceptPager `117 / 117`.

### 5. 연결
- 대상과 문장
  - `regexp-capture-groups/content.mdx:195`: 첫 문장 "전방·후방 탐색, 패턴 수정자, …"에서 "전방·후방 탐색, "을 빼고, 같은 문단의 `*`·`{n,m}` 문장 앞에 "전방·후방 탐색은 [정규식 전방·후방 탐색](/concepts/regexp-lookaround)에서 다룹니다."를 넣는다.
  - `regexp-capture-groups/meta.ts:93`: "전방·후방 탐색, 패턴 수정자, 그 밖의 이스케이프, …"에서 "전방·후방 탐색, "을 빼고 그 문장 뒤에 "전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다."를 넣는다. "탐색과 패턴 수정자의 괄호는 캡처 번호를 받지 않습니다."는 "탐색과 패턴 수정자 자체의 괄호는 캡처 번호를 받지 않습니다(그 안의 캡처 그룹은 받습니다)."로 바꾼다. related 끝에 'regexp-lookaround'.
  - `lazy-quantifiers/meta.ts:81`: "전방·후방 탐색, 패턴 수정자, u·v 플래그는 다루지 않습니다." → "패턴 수정자, u·v 플래그는 다루지 않고, 전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다." related 끝에 'regexp-lookaround'. `lazy-quantifiers/concept.test.ts:763`의 toContain 문자열을 새 문장의 해당 부분으로, `:752` related 고정값에 'regexp-lookaround'를 더한다(단언을 지우거나 약화하지 않음).
  - `match-all/content.mdx:58` 부근의 첫 언급 문장(예제 절 머리의 `(?=[0-9])` 설명)에 "([정규식 전방·후방 탐색](/concepts/regexp-lookaround))"를 마침표 앞에 넣는다. 210행 예제 5 설명과 시뮬레이터 안내 문구(`scenarios.ts:267`)는 바꾸지 않는다.
  - `match-all/meta.ts:91`: "… 예제의 [0-9]와 (?=[0-9])는 다루지 않습니다." → "… 예제의 [0-9]는 다루지 않고, (?=[0-9])는 정규식 전방·후방 탐색 개념에서 다룹니다." related 끝에 'regexp-lookaround'.
- 이유: AGENTS.md 링크 규칙(대상 페이지가 그 하위 주제를 실제로 다룸). 앞 순서 페이지(293·294)의 미룸 문장과 뒤 순서 match-all(315)의 첫 언급 문장이 해당.
- 주의사항: 수정 문장 바로 다음 문장의 지시어 확인. regexp-capture-groups 195행은 긴 목록이라 남은 목록 문장이 자연스러운지 확인. match-all 58행 문장의 정확한 원문은 구현 때 읽고 링크만 더한다.
- 완료 조건: `npx vitest run app/concepts/regexp-capture-groups app/concepts/lazy-quantifiers app/concepts/match-all` 통과, diff가 위 문장·related·고정값뿐.

### 6. 전체 검증과 브라우저 확인
- 4절 명령과 브라우저 시나리오. 마무리 때 로드맵 12 문서 4번 행(47행) 대기→완료와 진행 기록, reviewedAt 그날 날짜(finalize-work).

## 4. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build` (셸 Node가 24인지 먼저 확인: `source ~/.nvm/nvm.sh && nvm use 24`)
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "regexp-lookaround|정규식 전방·후방 탐색|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/regexp-lookaround`: 학습 순서 71 / 117, 이전 string-replace-split, 다음 symbol, 제목의 `\d`가 백슬래시 하나로 보임
  2. 결과 표 5행·비교 표 4행, 칸에 백틱이 보이지 않음
  3. 예제 5 퀴즈 오답·정답 피드백
  4. 375px 가로 스크롤 없음, 다크 모드에서 표·퀴즈가 읽힘, 표 영역 tabIndex, 콘솔 오류 0
  5. 회귀: string-replace-split의 다음·symbol의 이전이 새 페이지, regexp-capture-groups·match-all 본문의 새 링크

## 5. 추가 개선 후보
- 명세 NOTE 예제(`/(?=(a+))a*b\1/`)와의 대조, 탐색에 수량자를 붙이는 부록 B 문법, 갈래 순서·후방 탐색 안 전방 탐색의 예제화.

## 변경 이력
- 2026-12-14 (계획 검토): Architect REVISE(MEDIUM 1·LOW 4), Critic REVISE(HIGH 1·MEDIUM 7·LOW 7) 반영 — 영향 단계 1·2·3·5. 반례는 모두 Node 24로 재현(util.format 출력)
  - HIGH: 탐침 `/(?<=(a)\1)b/.exec('ab')` → null은 join 출력 오독. 실제 `b,a`(오른쪽에 둔 `\1`은 그룹이 아직 undefined라 빈 매치) → 사실 고침, 본문 한 문장으로 다룸
  - 예제 2 첫 줄 입력을 'ac'→'ab'로(안쪽 `(a)`가 'a'를 잡았다가 실패), 모델 2B를 "잡았던 값이 남는다"로 교체
  - 예제 3에 `'12x12'` 줄 추가, 모델 3C "탐색 안 그룹은 역참조할 수 없다" 배제
  - 후방 탐색 규범 근거에 CharacterSetMatcher·BackreferenceMatcher backward 분기 추가, "오른쪽에서 왼쪽" 일반화를 "이어진 부분의 순서·글자 읽는 방향"으로 한정(갈래 순서·안쪽 전방 탐색은 단순화 3), "앞 글자" → "왼쪽(이전) 글자", "되돌아가지 않음"을 후방 탐색까지, 부록 B 파싱 경로 명시, '1053' 시도 순서 서술 수정, Note 4 인용 제외
  - category objects로 확정, 모델 4A에서 `[^a]` 제거, match-all 링크를 첫 언급(58행 부근)으로, regexp-capture-groups meta "탐색 자체의 괄호" 보강, 비교 표 "안쪽이 잡은 값", 0번 범위 문구
- 2026-12-14 (리뷰 High): 모두 Node 24로 재현 — 영향 단계 1·2·3
  - 비교 표 (?<!X) 행 "(문자열 처음 포함)"과 축 4 "문자열 처음에는 … 성공"은 X가 빈 문자열과 매치될 수 있으면 틀림(`/(?<!a?)b/.exec('b')` → null) → 표 칸에서 괄호 삭제, 본문은 "(?<!a)처럼 안쪽이 글자를 하나 이상 요구하면"으로 한정하고 반례 문장 추가
  - 흔한 오해 3 제목·모델 3A 이름·퀴즈 3 설명의 "전방 탐색 안의 수량자도 되돌아가 다시 시도된다"는 부정하면 "탐색 안 수량자는 되돌아가지 않는다"로 읽힘(`/(?=(\d+)2)/.exec('12')` 그룹 '1') → "바깥이 실패하면 전방 탐색 안으로 되돌아가 다시 시도된다"로, 안쪽 실패 시 되돌아감은 평소와 같다는 문장 추가
  - 축 3 "바깥 패턴은 다른 시작 위치에서 다시 시도"는 탐색 왼쪽 선택지에서의 재시도를 빠뜨림(`/^(\d*?)(?=(\d+))\d*x\2$/` → 12x2,1,2) → "탐색보다 왼쪽에 있는 선택지나 다른 시작 위치에서, 그때 탐색은 새로 실행"
  - 후방 탐색 비되돌아감의 대조 `/(\d+)x\1/`은 다른 시작 위치라서 성공(원인 오귀속) → 같은 위치에서 `/(?<=(\d+?))x\1/` → x2,2 대조로 교체
  - 예제 3 null 원인에 "다른 시작 위치에서도 맞지 않아", 흔한 오해 4 "문자열 처음부터", 축 1 후방 탐색 정의 "지금 위치에서 끝나는 X가 왼쪽에", NOTE 인용 앞 문장 범위, 결과와 이유 예제 1 "4행"→"3행", 금지 정규식 `백트래킹(하)?지 않`, (?<!X) 행 undefined 단언, meta "String(...)"·따옴표·goal 4
- 2026-12-14 (외부 검토 6건): Node 24 실행·ES2026 CharacterSetMatcher로 확인 — 영향 단계 2·3
  - 축 4 "그 글자도 소비하지 않습니다"는 틀림(backward 분기가 f = e − 1로 위치를 옮김) → "읽고 위치를 한 칸 왼쪽으로 옮김, 탐색이 끝나면 시작한 위치로 돌아가 매치 결과에 안 들어감", 축 5 CharacterSetMatcher 문장도 같게
  - 모델 2A가 규칙을 1행에만 적용 → 3행도 `(?=(?:a)c)\w`로 바꿔 `a [undefined] 1 / a [undefined] 1`(××), 퀴즈 2 선택지·설명 갱신
  - 축 5 "전방 쪽 `(\d+)(\d+)$`" → "탐색 밖의 같은 패턴 `/(\d+)(\d+)$/`"
  - 축 3 예제 3 null 원인을 시작 위치별로(index 0은 \1 값 '12'와 '1' 또는 x 자리 숫자, index 1은 그룹 '2'와 '1', 그 뒤는 탐색이나 x부터 실패), 시작 위치별 탐침 단언 추가
  - 모델 1B 이름 → "위치의 오른쪽이 아니라 왼쪽(이미 지난 글자)을 확인한다"
  - 분류 '객체와 프로토타입'은 유지: regexp-flags·regexp-capture-groups·match-all도 objects(계획 검토 때 정함)
- 2026-12-14 (외부 재검토 3건, 문구만): 모델 1B 이름의 겹친 괄호 → "왼쪽, 즉 이미 지난 글자를", 결과와 이유 예제 3 "(다른 시작 위치에서도 맞지 않아)" → "매치되지 않아", 분류는 유지(위와 같음). 개념·표·무결성 테스트 1905 통과, prettier 통과 — 영향 단계 2

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### zero-width.js → `price #100 price #00` / `[] 1`
```js
const price = 'price 100';
console.log(price.replace(/(?=\d)/, '#'), price.replace(/\d/, '#'));
const found = 'abc'.match(/(?=b)/);
console.log('[' + found[0] + ']', found.index);
```
### negative.js → `a [undefined] 2` / `a [a] 2`
```js
const neg = /(?!(a)c)\w/.exec('ab');
console.log(neg[0], '[' + neg[1] + ']', neg.length);
const pos = /(?=(a)c)\w/.exec('ac');
console.log(pos[0], '[' + pos[1] + ']', pos.length);
```
### no-backtrack.js → `null 12x1,1 12x12,12`
```js
const inLook = /(?=(\d+))\d*x\1/.exec('12x1');
const plain = /(\d+)\d*x\1/.exec('12x1');
const again = /(?=(\d+))\d*x\1/.exec('12x12');
console.log(String(inLook), String(plain), String(again));
```
### lookbehind.js → `1,3 2` / `null null`
```js
const text = 'a1 b2 a3';
console.log(String(text.match(/(?<=a)\d/g)), String(text.match(/(?<!a)\d/g)));
console.log(String('xbc'.match(/(?<=a)b/)), String('ab'.match(/(?<!a)b/)));
```
### right-to-left.js → `1 053 105 3` / `null b,a`
```js
const behind = '1053'.match(/(?<=(\d+)(\d+))$/);
const ahead = '1053'.match(/(\d+)(\d+)$/);
console.log(behind[1], behind[2], ahead[1], ahead[2]);
console.log(String(/(?<=\1(a))b/.exec('ab')), String(/(?<=\1(a))b/.exec('aab')));
```

### 오답 모델(같은 줄 안 치환, 원본 `la/models.js`)
- 1A "탐색도 그 글자와 매치한다": `/(?=\d)/`→`/\d/`, `/(?=b)/`→`/b/` → `price #00 price #00 / [b] 1`
- 1B "전방 탐색은 그 글자 뒤 위치를 가리킨다": `/(?=\d)/`→`/(?<=\d)/`, `/(?=b)/`→`/(?<=b)/` → `price 1#00 price #00 / [] 2`
- 2A "탐색 안의 괄호는 번호를 받지 않는다": 1행 `/(?!(a)c)\w/`→`/(?!(?:a)c)\w/` → `a [undefined] 1 / a [a] 2`
- 2B "부정 탐색 안에서 잡았던 그룹 값이 남는다": 1행 `/(?!(a)c)\w/`→`/(?=(a)?)(?!ac)\w/` → `a [a] 2 / a [a] 2`
- 3A "전방 탐색 안의 수량자도 되돌아가 다시 시도된다": 1·3행 `/(?=(\d+))\d*x\1/`→`/(?=(\d+)\d*x\1)\d*x\1/`(2회) → `12x1,1 12x1,1 12x12,12`
- 3B "보통 그룹도 되돌아가지 않는다": 2행 `/(\d+)\d*x\1/`→`/(?=(\d+))\d*x\1/` → `null null 12x12,12`
- 3C "탐색 안의 그룹은 바깥에서 역참조할 수 없다": 1·3행 `/(?=(\d+))\d*x\1/`→`/(?=(\d+))\d*x(?!)/`(2회) → `null 12x1,1 null`
- 4A "후방 탐색도 그 글자와 매치한다": `/(?<=a)\d/g`→`/a\d/g`, `/(?<=a)b/`→`/ab/` → `a1,a3 2 / null null`
- 4B "후방 탐색은 오른쪽(이후 글자)을 확인한다": `(?<=a)`→`(?=a)`(2회), `(?<!a)`→`(?!a)`(2회) → `null 1,2,3 / null b`
- 5A "후방 탐색 안도 왼쪽에서 오른쪽으로 매치한다": 1행 `/(?<=(\d+)(\d+))$/`→`/^(?=(\d+)(\d+)$)/`, 4행 `\1(a)`→`(a)`(2회) → `105 3 105 3 / b,a b,a`
- 5B "후방 탐색 안의 수량자는 가장 짧게 잡는다": 1행 `/(?<=(\d+)(\d+))$/`→`/(?<=(\d+?)(\d+?))$/` → `5 3 105 3 / null b,a`

### 퀴즈(정답 위치 2·0·1·2·0)
- 예제 1: ['price #00 price #00 / [b] 1'(1A), 'price 1#00 price #00 / [] 2'(1B), 'price #100 price #00 / [] 1'(정답)]
- 예제 2: ['a [undefined] 2 / a [a] 2'(정답), 'a [undefined] 1 / a [a] 2'(2A), 'a [a] 2 / a [a] 2'(2B)]
- 예제 3: ['12x1,1 12x1,1 12x12,12'(3A), 'null 12x1,1 12x12,12'(정답), 'null 12x1,1 null'(3C)]
- 예제 4: ['a1,a3 2 / null null'(4A), 'null 1,2,3 / null b'(4B), '1,3 2 / null null'(정답)]
- 예제 5: ['1 053 105 3 / null b,a'(정답), '105 3 105 3 / b,a b,a'(5A), '5 3 105 3 / null b,a'(5B)]

## 구현 진행

- baseline (2026-12-14, `9fd8b5e`): lint·format:check·typecheck 통과 / npm test 230 파일·9662 테스트 통과 / test:build·e2e는 직전 커밋(9fd8b5e)에서 통과
- 작업 전 미커밋: `.gitignore`(`.atlas` 한 줄 추가, 이번 작업과 무관 — 손대지 않고 커밋에서 제외)
- [x] 1. 예제·메타·표 — 예제 5개 원본과 `cmp` 일치, summary 157자·'객체' 없음, examples.test 5 통과
- [x] 2. 본문 — 메인 검토 후 3문장 범위 수정: `$`는 "m 플래그가 없을 때" 문자열 끝, "첫 번째 방법은 안쪽 패턴의 시도 순서가 정한다(수량자라면 게으른 수량자의 순서)", "`(?<=(a)\1)b`는 늘 성공"을 "`\1`은 늘 빈 문자열과 매치되어 성공(그래서 'ab'에서도 b,a)"으로. resultRows 예제 제목은 서브에이전트가 정함(계획에 없음, 본문 h3·테스트와 같음)
- [x] 3. concept.test — 53개 통과(오답 모델 11, ○× 모델 문장 단위 단언, 탐침, 비교 표 칸 식 실행, 금지 패턴, 연결 단언)
- [x] 4. 순위·등록 — (e2e에서 실패 발견: 새 71번 블록의 이전 href가 자기 자신, symbol 블록의 이전 href가 그대로 — 서브에이전트의 N/M 숫자 대조는 href를 못 잡음. 메인이 두 줄 바로잡고 navigation e2e 16 통과) navigation "학습 순서 N / M" 90개를 HEAD와 스크립트 대조(N≤70 그대로, N≥71 +1, 새 71 하나, M 모두 117), '객체' 배열 10개 +1(74·75·76·78·81·83·98·99·109·113)·25개 유지, `/ 116` 등 0건. 전체 테스트는 단계 6에서
- [x] 5. 연결 — regexp-capture-groups 본문·meta(목록에서 빼고 새 문장, "탐색과 패턴 수정자 자체의 괄호…(그 안의 캡처 그룹은 받습니다)"), lazy-quantifiers meta·concept.test 763·752, match-all meta. match-all 본문 58행은 괄호 링크가 "패턴입니다(링크)."로 어색해 메인이 "…패턴입니다. 이런 전방 탐색은 [정규식 전방·후방 탐색](…)에서 다룹니다."로 별도 문장으로 바꿈. related 3곳 추가, 수정 문장 다음 지시어 없음
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과 / npm test 231 파일·9733 통과 / test:build 897 통과 / e2e navigation 16(href 수정 후)·새 페이지 관련 8 통과 / 브라우저(dev 재시작): 학습 순서 71 / 117, 이전 string-replace-split·다음 symbol, h1·title·og:title의 `\d` 백슬래시 하나, 비교 표 4행·결과 표 5행 백틱 없음·tabIndex 0, 예제 5 퀴즈 오답 피드백, 375px scrollWidth 375, 다크 모드 표 글자색, 현재 로드 4xx·5xx 0·서버 로그 오류 0(콘솔의 500·vite reload 오류는 서브에이전트 작업 중 예전 서버의 이전 로드 기록), 빌드 HTML에서 regexp-capture-groups·match-all 본문 링크와 이웃 pager 링크 확인
- 리뷰 1차(sub agent 2: 정확성·요구사항 Opus, 엣지 케이스·테스트 Sonnet): High 4(위 변경 이력, 수정) · Low 다수 일부 수정 · Low 4 보고 → 메인 재리뷰 통과, 전체 검증 재실행 통과(npm test 231·9733, test:build 897, e2e 16·8)
  - Low: `content.mdx` 본문 일부 숫자 문장(13·27행 index·그룹 값)은 탐침이 값만 증명하고 문장은 고정하지 않음 / 퀴즈 explanation·모델 설명의 효과 문장은 수작업 대조만 / 5B 한계 탐침이 시작 위치(slice(2))를 직접 정함 / goal 4가 한 글자 조건 예제 중심
- 외부 검토 반영 후 재검증(2026-12-14): lint·format:check·typecheck 통과 / npm test 231·9733 / test:build 897 / e2e navigation 16·새 페이지 8 / dev 화면에서 고친 문장 5개 확인, 서버 로그 오류 0
- 승인 시점 상태(2026-12-14): 수정 14(ConceptPager.test.tsx, lazy-quantifiers concept.test·meta, match-all content·meta, regexp-capture-groups content·meta, app/lib/concepts.test.ts, docs/content-guide.md, tests/build/build-output.test.ts, tests/e2e a11y·helpers·navigation·responsive) +177 −114, 신규 app/concepts/regexp-lookaround/(11 파일), 작업 전 미커밋 .gitignore는 제외

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 5, 퀴즈 5, 결과 표 5행·비교 표 4행, 흔한 오해 4, 오답 모델 11, 세 페이지 연결, 순위 +1, reviewedAt 2026-12-14). match-all 본문 연결은 괄호 링크가 어색해 별도 문장으로 바꿨다.
- 달라진 점(변경 이력): 리뷰 High로 부정 후방 탐색의 문자열 처음 조건·흔한 오해 3 제목·재시도 조건·후방 탐색 대조 예를, 사용자 검토로 CharacterSetMatcher가 위치를 옮긴다는 것·모델 2A를 두 줄에 적용(××)·"탐색 밖의 같은 패턴"·예제 3 시작 위치별 실패 원인·모델 1B 이름을 고쳤다. 0번의 "(문자열 처음 포함)"은 리뷰 High로 "안쪽이 글자를 하나 이상 요구하면"으로 좁혀졌다.

### 코드 리뷰
- 리뷰 1차 High 4 수정, 구현 중 e2e로 찾은 pager href 오류 1 수정, 사용자 외부 검토 중간 2·낮음 3 반영, 재검토 문구 2 반영. Low 4(숫자 문장 일부 미고정, 퀴즈 설명 수작업 대조, 5B 탐침 시작 위치 고정, goal 4 예가 한 글자 조건 중심)는 그대로 둠(사용자 승인). 분류 objects는 형제 정규식 페이지와 같아 유지.

### 후속 작업
- [ ] (선택) 정규식 페이지들의 분류(objects·fundamentals로 나뉨)를 한쪽으로 맞출지 사용자 결정
- [ ] (선택) 위 Low 4건 테스트 보강
- [ ] 로드맵 12의 5번 제너레이터의 finally(사용자 확인 후 계획)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰 High 네 건을 사용자 논의 없이 수정 — `(?<!X)`가 "문자열 처음에서도 매치"는 X가 빈 문자열과 매치될 수 있으면 틀려(`/(?<!a?)b/.exec('b')` → null) "안쪽이 글자를 하나 이상 요구하면"으로 좁혔고, "탐색 안 수량자는 되돌아가지 않는다"로 읽히던 흔한 오해 3 제목을 "바깥이 실패하면 …"으로(`/(?=(\d+)2)/.exec('12')` 그룹 '1'), 재시도에 탐색 왼쪽 선택지를 더했으며(`/^(\d*?)(?=(\d+))\d*x\2$/`), 후방 탐색 대조를 같은 위치에서 비교하는 `/(?<=(\d+?))x\1/`로 바꿨다(`content.mdx` 축 3·4).
- [Claude 판단] 재검토 3건 판단 — 겹친 괄호와 "맞지 않아"는 고치고, 분류 배지는 regexp-flags·regexp-capture-groups·match-all과 같은 objects라 유지했다.
- [무검토 승인] 분류 objects, 바꾸기 예제의 `'#'`, NOTE 예제 대신 새 예제, 후방 탐색의 비되돌아감과 `\1`을 그룹 오른쪽에 둔 경우는 본문 한 문장과 탐침으로만(0번 대신 정한 것).
- [무검토 승인] 근거를 NOTE만이 아니라 규범 단계(CompileAssertion의 continuation, MatchSequence·CharacterSetMatcher·BackreferenceMatcher의 backward 분기)로 함께 쓰고, NOTE는 두 판에서 문자 그대로 같은 두 문장만 인용.
- 사용자 검토 반영: CharacterSetMatcher는 안쪽에서 위치를 한 칸 왼쪽으로 옮기고 탐색이 끝나면 시작 위치로 돌아간다, 모델 2A는 규칙을 두 줄 모두에 적용, 예제 3의 실패 원인을 시작 위치마다 다르게 적음.

#### 배경지식
- 긍정 탐색(CompileAssertion): 안쪽을 "받은 상태를 그대로 돌려주는" continuation으로 한 번 실행하고, 성공하면 그 캡처와 원래 EndIndex로 바깥 continuation을 한 번 부른다. 그래서 글자를 남기지 않고, 바깥이 실패해도 안쪽의 다른 방법으로 돌아갈 길이 없다.
- 부정 탐색: 안쪽이 failure여야 원래 상태 그대로 바깥을 부르므로 안쪽 그룹은 늘 undefined다.
- backward: MatchSequence는 오른쪽 Term을 먼저, CharacterSetMatcher는 e − 1 위치 글자를 읽고 위치를 옮기며, BackreferenceMatcher는 현재 위치에서 끝나는 왼쪽 구간과 비교한다(그룹이 undefined면 빈 매치로 성공). `|` 갈래 순서와 안에 넣은 전방 탐색의 방향은 바뀌지 않는다.

#### 확인 질문
1. `/(?=(\d+))\d*x\1/`이 `'12x1'`에서 null인데 `/(\d+)\d*x\1/`은 매치하는 이유는? 탐색이 "실패하면 되돌아가지 않는다"와는 어떻게 다른가?
   <details><summary>답</summary>탐색은 안쪽의 첫 번째 방법(그룹 '12')만 쓰고 바깥 나머지가 실패해도 안으로 돌아가지 않는다. 보통 그룹은 '1'로 줄어든다. 안쪽 패턴 자체가 실패할 때의 되돌아감은 평소와 같다(`/(?=(\d+)2)/` 그룹 '1'). 축 3, 예제 3, 모델 3A.</details>
2. `(?<!a)b`는 `'b'`에서 매치하는데 `(?<!a?)b`는 왜 null인가? 비교 표 칸에서 "(문자열 처음 포함)"을 뺀 이유는?
   <details><summary>답</summary>문자열 처음에는 읽을 글자가 없어 `a`는 실패하지만 `a?`는 빈 문자열로 성공한다. 부정 탐색은 안쪽이 성공하면 실패하므로 null이다. 그래서 "문자열 처음"은 안쪽이 글자를 하나 이상 요구할 때만 성립한다. 축 4, `tables.ts` (?<!X) 행.</details>
3. 후방 탐색이 글자를 "소비하지 않는다"는 말과 CharacterSetMatcher가 위치를 왼쪽으로 옮긴다는 말은 어떻게 함께 참인가?
   <details><summary>답</summary>안쪽 단계는 e − 1 글자를 읽고 위치를 옮겨야 `(?<=ab)`처럼 다음 글자로 넘어간다. 탐색 전체가 성공하면 원래 EndIndex로 바깥을 부르므로 매치 결과에 남지 않는다. 축 4, 변경 이력 외부 검토.</details>
4. `/(?<=\1(a))b/`가 `'ab'`에서 null인데 `/(?<=(a)\1)b/`는 `'ab'`에서도 `b,a`인 이유는? 왼쪽에서 오른쪽으로 매치한다고 보면 결과가 어떻게 되나?
   <details><summary>답</summary>backward는 오른쪽 부분을 먼저 매치한다. 첫째는 `(a)`가 정해진 뒤 `\1`이 그 왼쪽과 비교되고, 둘째는 `\1`이 먼저 실행돼 그룹이 undefined라 빈 매치로 성공한다. 왼쪽부터라면 둘 다 빈 매치로 성공해 `b,a b,a`가 된다(모델 5A). 축 5, 예제 5.</details>
5. 모델 2A를 1행에만 적용했을 때 무엇이 잘못이었나?
   <details><summary>답</summary>모델은 "탐색 안의 괄호는 번호를 받지 않는다"는 규칙인데 3행 긍정 탐색에 적용하지 않아 ×○로 나왔다. 두 줄에 적용하면 `a [undefined] 1 / a [undefined] 1`(××). 결과와 이유 예제 2, concept.test 2A.</details>
