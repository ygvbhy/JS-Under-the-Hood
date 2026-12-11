# 게으른 수량자(lazy-quantifiers) 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-11
- 기준: `main` @ `ccd5b46`

## 0. 요약
- 목적: 로드맵 11의 3번 "게으른 수량자: /a+?b/는 왜 'aaab'에서 'ab'가 아니라 'aaab' 전체와 매치될까" 페이지 `lazy-quantifiers`를 추가한다(order 294, 66번째/111, ecmascript, fundamentals). 명세 RepeatMatcher가 탐욕적이면 한 번 더 반복을, 게으르면 이어지는 패턴을 먼저 시도하고 실패하면 다른 쪽을 시도한다는 것과 RegExpBuiltinExec가 시작 위치를 0부터 옮기며 처음 성공한 위치를 쓴다는 것을 예제 6개와 시도 순서 표로 보인다.
- 범위: 새 개념 폴더(예제 6, 퀴즈 6, 결과 표 6행, 시도 순서 표 6행, 수량자 정리표 8행, 흔한 오해 3, 오답 모델 14), regexp-capture-groups의 미룸 문장 4곳(본문 13·195행, meta 92·94)을 링크로 좁히고 related에 새 slug, 66번째 이후 순위 +1과 등록. 공통 코드는 바꾸지 않는다.
- 위험: "게으른 = 가장 짧은 매치", "탐욕적 = 가장 긴 매치"로 쓰는 것(시작 위치가 먼저이고, 그 위치 안에서도 수량자마다 앞에서부터 횟수 우선순위를 따를 뿐 전체 길이를 최대·최소로 만들지 않는다), 제목 결과를 시작 위치 하나로 설명하는 것(같은 위치에서 뒤 패턴이 실패할 때마다 한 번 더 반복하는 것이 함께 필요), 백트래킹을 엔진 구현이나 성능으로 쓰는 것, 명세 두 판의 변수 이름 차이, 빈 반복 규칙을 다루는 것처럼 쓰는 것(사용자 결정: 다루지 않음), 순위 갱신 누락.
- 복잡도: 중간 · Consensus: 수행(명세 정확성이 최우선이고 오답 모델·시도 순서 표의 증거력이 결과를 좌우함, 직전 두 개념에서 계획 검토가 HIGH를 찾음)
- 미확정: 1건(책 31장의 수량자 서술 범위)

## 1. 요구사항
- 로드맵 11의 3번(`.claude/plans/concept-roadmap-extras-11.md` 28·46행, 62~66행 "계획 때 확인할 것")을 새 개념 페이지로 쓴다.
  - `*`·`{n}`·`{n,}`·`{n,m}`과 `+?`·`*?`·`??`·`{n,m}?`
  - 탐욕적 수량자가 길게 잡았다가 뒤 패턴이 실패하면 줄여 가는 것(백트래킹)
  - 게으른 수량자도 가장 왼쪽 시작 위치가 먼저라 `/a+?b/`가 `'aaab'` 전체와 매치되는 것
  - 캡처 그룹 값이 수량자 종류에 따라 달라지는 것
- 사용자 결정(2026-12-11)
  - 백트래킹 과정은 시도 순서 표로 보인다(시뮬레이터 없음). regexp-capture-groups의 미룸 문장을 새 페이지 링크로 좁힌다.
  - 빈 반복 규칙(최소 횟수를 채운 뒤 위치를 옮기지 않는 반복은 실패)은 다루지 않는다. simplifications에 밝히고 regexp-capture-groups의 해당 문장은 그대로 둔다.
- 유지할 동작: 공통 코드, 다른 개념 본문(regexp-capture-groups의 지정 문장 제외), 모든 기존 예제.
- 제외: 전방·후방 탐색, 패턴 수정자, 빈 반복 규칙, `|` 갈래의 시도 순서(regexp-capture-groups가 "왼쪽 갈래를 먼저"로 다룸), 성능·재앙적 백트래킹, u·v 플래그, 부록 B의 `{` 리터럴 처리(`/a{,3}/`).

## 2. 사실과 추정
### 사실
- 명세 RepeatMatcher(ES2026 22.2.2.3.1, 현재 초안 같은 절, 2026-12-11 tc39.es에서 받은 HTML로 대조): max가 0이면 이어지는 패턴(continuation c)을 부른다. min이 0이 아니면 한 번 더 반복을 시도한다. min이 0이면 greedy가 거짓일 때 c를 먼저 부르고 실패하면 한 번 더 반복을, 참일 때 한 번 더 반복을 먼저 시도하고 실패하면 c를 부른다. 반복할 때마다 그 항목 안의 캡처를 지운 사본으로 시작한다. 한 번 더 반복한 상태가 이전과 같은 위치면(min 0일 때) 실패한다(빈 반복 규칙, 이 페이지는 다루지 않음). 두 판의 차이는 변수 이름뿐이다(x/c/cap/Input → matchState/continue/capability/input).
- Note 1(두 판 같음): "A Quantifier can be non-greedy, in which case the Atom pattern is repeated as few times as possible while still matching the sequel, or it can be greedy, in which case the Atom pattern is repeated as many times as possible while still matching the sequel." — "while still matching the sequel"이 조건이다. Note는 비규범.
- 수량자 문법: QuantifierPrefix `*`·`+`·`?`·`{n}`·`{n,}`·`{n,m}`, 뒤에 `?`가 붙으면 greedy가 거짓(CompileQuantifier). 부록 B는 u·v 플래그 없는 패턴에서 `{,3}`처럼 수량자가 아닌 `{`를 문자로 읽는다(실행 `/a{,3}/.exec('a{,3}')[0]`은 `a{,3}`).
- RegExpBuiltinExec(두 판 같은 구조): g·y가 없으면 lastIndex를 0으로 두고, matcher가 실패하면 lastIndex를 AdvanceStringIndex로 한 칸 옮겨 다시 시도하고, 처음 성공한 위치의 결과를 쓴다. 그래서 "가장 왼쪽 시작 위치가 먼저"이고, 그 위치 안에서 수량자 시도 순서가 결과를 정한다.
- 실행(Node v24.23.0 vm, 예제마다 새 컨텍스트, 'use strict'; 접두에도 6개 모두 같음): 부록 예제 출력과 모델 출력.
- 탐침(Node vm): `/^<.>/.test('<a><b>')` true(1번만 반복해도 성공하지만 결과는 4번 반복한 `<a><b>`), `/^<.{6}/.test('<a><b>')` false(6번째 반복은 불가능), `/a??(ab)??b/.exec('abb')[0]` abb(0에서 `ab`도 가능), `/a+?/.exec('xaaay')` 1 [a], `/a??/.exec('xaaay')` 0 [], `/(a*?)(a+)/.exec('aaa')` ["aaa","","aaa"], `/a|ab/.exec('ab')[0]` a, `/(a?)+/.exec('b')` ["",""], `/(a*)*/.exec('b')` ["",undefined], `/a{,3}/.exec('a{,3}')[0]` a{,3}, `/<.{6}/.test('<a><b>')` false.
- 기존 서술
  - `app/concepts/regexp-capture-groups/content.mdx:13` "`?`와 `+`는 더 많이 반복하는 쪽을 먼저 시도합니다. … 적게 반복하는 쪽을 먼저 시도하는 `+?`·`??`는 다루지 않습니다(확인용 코드: `/(\w)+?/.exec('abc')`는 `["a","a"]`입니다)."
  - 같은 파일 195행 "이 페이지가 다루지 않는 것": "`*`와 `{n,m}` 수량자, 적게 반복하는 쪽을 먼저 시도하는 `+?`·`??`, … 백트래킹 과정, …"
  - `regexp-capture-groups/meta.ts:92` simplifications 1에 "*·{n,m} 수량자, 적게 반복하는 쪽을 먼저 시도하는 +?·??", 94행 simplifications 3에 "이 페이지는 그 과정을 설명하지 않고 … 다루지 않는 것은 백트래킹 과정과, … 빈 반복 규칙(예: /(a?)+/를 b에 적용하면 ["",""])". related는 39~46행. `regexp-capture-groups/concept.test.ts:597-599`는 `+?` 탐침만 있고 위 문장을 고정하지 않는다. 다른 concept.test가 이 본문을 읽는 곳은 `regexp-flags/concept.test.ts:707`(related 단언, 영향 없음).
  - `regexp-lastindex`(280)가 `m.index`와 lastIndex 시작 위치를 다룬다(`regexp-lastindex/content.mdx:221`). `regexp-flags`(291)가 `.`·`^`·`$`·`+`를 다룬다. `regexp-capture-groups`(293)가 그룹·`\d`·`?`를 다룬다.
  - match-all(315)·string-replace-split(295)·regexp-lastindex의 "그 밖의 패턴 문법" 미룸 문장은 `[0-9]`·`\d`·탐색 같은 이 페이지 밖 문법을 가리키므로 고치지 않는다.
- 순서와 순위: order 294 앞 개념 65개(regexp-capture-groups 293이 마지막), 다음 string-replace-split 295. 새 순위 66 / 111. `tests/e2e/navigation.spec.ts`의 "학습 순서 N / 110" 가운데 N≥66과 '객체' 순위 배열의 69 이상 9개가 +1. 110을 고정한 곳: navigation.spec·concepts.test·ConceptPager.test·responsive.spec(01915a0·ccd5b46과 같은 위치). hoisting 21 그대로.
- 장 순서: 예제는 exec·`m.index`(regexp-lastindex 280)·`.`·`$`(regexp-flags 291)·그룹·`\d`(regexp-capture-groups 293)·화살표 함수(250)·조건 연산자만 쓴다. JSON(420)·spread(320)는 쓰지 않는다(출력은 `m[0]`·`m[1]`·`m.index`와 대괄호로 감싼 문자열). 전방 탐색 `(?=…)`은 concept.test의 모델 치환에만 쓴다.
- 선례: ccd5b46(parseint-radix)·01915a0(bitwise-operators)과 같은 종류의 변경.
### 추정
- 없음

## 3. 구현 전략
- 기존 개념 폴더 패턴(parseint-radix와 같다): meta.ts, content.mdx, route.tsx, tables.ts(결과 표·시도 순서 표·수량자 정리표, JSX rows.map), examples/*.js 6개, concept.test.ts. 시뮬레이터 없음(사용자 결정).
- 제목: "게으른 수량자: /a+?b/는 왜 'aaab'에서 'ab'가 아니라 'aaab' 전체와 매치될까"(로드맵 가제 그대로). 첫 문장에 `*`를 쓰지 않는다(firstProseLine이 `*`를 지움).
- 설명의 축(동작 원리 h3)
  1. 수량자의 모양: `*`(0번 이상), `+`(1번 이상), `?`(0번 또는 1번), `{n}`, `{n,}`, `{n,m}`. 뒤에 `?`를 붙이면 게으른 수량자. `+`·`?`는 regexp-flags·regexp-capture-groups 링크. 수량자 정리표. 예제 4.
  2. 탐욕적 수량자는 한 번 더 반복을 먼저 시도한다: 최소 횟수를 채운 뒤에는 한 번 더 반복하는 쪽을 먼저 시도하고, 그 뒤 패턴이 실패하면 한 번 덜 반복한 상태로 돌아가 뒤 패턴을 시도한다(백트래킹). 시도 순서 표의 `/<.+>/` 두 행. 예제 1·2.
  3. 게으른 수량자는 이어지는 패턴을 먼저 시도한다: 최소 횟수를 채운 뒤에는 뒤 패턴을 먼저 시도하고, 실패하면 한 번 더 반복한다. 최소 횟수 전에는 반복이 강제된다(`/a{2,}?/`). 시도 순서 표의 `/<.+?>/`·`/a+?b/` 행. 예제 1·3.
  4. 시작 위치가 먼저다: exec는 시작 위치 0에서 시도하고 실패할 때만 한 칸 옮긴다(regexp-lastindex 링크). 제목의 `aaab`는 두 규칙이 함께 만든다. (a) 시작 위치 0을 먼저 시도하고, (b) 그 위치에서 `a+?`가 뒤의 `b`가 실패할 때마다 한 번 더 반복한다(시도 순서 표 4~6행). (a)만 있고 (b)가 없다면(게으른 수량자가 최소 횟수에서 늘리지 않는다면) 0에서 실패해 2의 `ab`가 된다(모델 3C). 탐욕적 `/a*/`는 `'baaa'`에서 0의 빈 매치가 된다. 예제 3의 3번 줄은 0에서 실패해 시작 위치가 1로 옮겨진 경우다. 예제 3.
  5. 그 시작 위치에서도 전체 길이를 최대·최소로 만들지 않는다: 탐욕적은 뒤 패턴이 성공하면 줄이지 않으므로 `/a*(ab)?/`는 `'aab'`에서 `aa`이고, `$`처럼 뒤가 실패하게 만들면 줄여서 `aab`가 된다. 게으른 수량자도 앞의 수량자부터 적은 횟수를 먼저 시도할 뿐이라 `/a*?(ab)*?b/`는 `'aabb'`에서 0의 `aab`(전체가 더 짧음)가 아니라 `aabb`다(`a*?`가 0번인 갈래를 끝까지 시도한 뒤에 1번으로 늘림). 명세 Note 1의 "as few times as possible while still matching the sequel"은 수량자마다의 우선순위를 설명한 비규범 문장이다. 예제 6.
  6. 캡처 그룹 값: 같은 매치 전체라도 그룹이 나눠 가지는 글자가 수량자 종류로 달라진다. 예제 5와 예제 2의 m[1].
- 시도 순서 표(tables.ts trialRows, 6행, 시작 위치는 모두 0이라 열을 두지 않고 표 앞 문장에 쓴다): 패턴 / 수량자가 반복한 글자 / 이어서 시도한 것 / 결과. 명세가 정한 시도 순서를 이 두 문자열에 적용한 것이라고 밝힌다. 표가 실행으로 입증하는 것은 각 행의 성공·실패(concept.test가 행 순서대로 둔 횟수 고정 sticky 패턴으로 대조, 이 패턴은 tables.ts에 두지 않는다)이고, 순서 자체는 명세가 정한 것이다. 순서를 관찰로 보이는 근거는 표 앞 문장에 확인용 코드로 쓴다: `/^<.>/.test('<a><b>')`는 true(1번 반복해도 성공)인데 결과는 4번 반복한 `<a><b>`이고, `/^<.{6}/.test('<a><b>')`는 false(6번째 반복은 불가능해 첫 행에서 실패).
- 표현 원칙
  - "게으른 수량자는 가장 짧은 매치를 찾는다", "탐욕적 수량자는 가장 긴 매치를 찾는다"를 사실로 쓰지 않는다(오답 모델 이름·Callout 제목으로만). 명세 Note의 조건 "while still matching the sequel"과 시작 위치 규칙을 함께 쓴다.
  - 제목 결과의 원인은 시작 위치와 같은 위치 안의 반복 늘리기 두 가지로 쓴다. 시작 위치 하나로 쓰지 않는다(모델 3C 반례).
  - "이어지는 패턴을 먼저"에는 "최소 횟수를 채운 뒤"를 붙인다(summary 포함).
  - "되돌아간다/줄인다"는 명세의 시도 순서(한 번 더 반복을 시도한 갈래가 실패하면 다른 갈래를 시도)로 설명한다. 엔진의 스택·메모리·성능을 쓰지 않는다. 재앙적 백트래킹·시간 복잡도를 쓰지 않는다.
  - 명세 판 차이는 변수 이름뿐이므로 변수 이름(x, c, matchState, continue)과 절 번호를 본문에 쓰지 않는다. RepeatMatcher·RegExpBuiltinExec·greedy 같은 연산·필드 이름은 두 판 공통이라 쓸 수 있다.
  - 명세 인용은 Note(비규범)이면 그렇다고 밝히고 규범 근거(RepeatMatcher의 단계)를 함께 쓴다.
  - 빈 반복 규칙은 다루지 않는다고만 쓴다(simplifications). `/(a?)+/` 같은 예를 결과 설명에 쓰지 않는다.
  - `|`는 왼쪽 갈래를 먼저 시도한다는 것만 regexp-capture-groups가 다룬다(`regexp-capture-groups/content.mdx:12`). 갈래와 수량자가 섞였을 때의 시도 순서(명세 Note 2)는 두 페이지 모두 다루지 않는다고 같게 쓴다.
  - 출력 줄은 `m[0]`·`m[1]`·`m.index`와 `[ ]`로 감싼 문자열이다. 빈 문자열은 `[]`로 보인다고 처음 쓸 때 밝힌다.
  - 오답 모델 도우미 코드는 concept.test에만 두고 본문에는 규칙만 산문으로 쓴다.
- 버린 대안
  - 시뮬레이터: 사용자 결정.
  - JSON.stringify 출력: 뒤 순서(420)라 쓰지 않는다.
  - `String.prototype.match`: 결과는 같지만 exec가 regexp-lastindex·regexp-capture-groups와 일관된다.

## 4. 변경 파일
- 추가: `app/concepts/lazy-quantifiers/`(meta.ts, content.mdx, route.tsx, tables.ts, examples/ 6개, concept.test.ts)
- 수정(연결, 사용자 결정)
  - `app/concepts/regexp-capture-groups/content.mdx:13`: "적게 반복하는 쪽을 먼저 시도하는 `+?`·`??`는 다루지 않습니다(확인용 코드: …)." → "적게 반복하는 쪽을 먼저 시도하는 `+?`·`??`는 [게으른 수량자](/concepts/lazy-quantifiers)에서 다룹니다(확인용 코드: …)." 괄호 안 확인용 코드는 그대로.
  - 같은 파일 195행: 첫 문장의 목록에서 "`*`와 `{n,m}` 수량자, 적게 반복하는 쪽을 먼저 시도하는 `+?`·`??`, "를 빼고 "백트래킹 과정"을 "갈래와 수량자가 섞였을 때의 시도 순서"로 바꾼다. 첫 문장("…다루지 않습니다.") 바로 뒤, 둘째 문장("치환 문자열의…") 앞에 "`*`·`{n,m}` 수량자와 `+?`·`??`, 수량자가 반복 횟수를 시도하는 순서(백트래킹)는 [게으른 수량자](/concepts/lazy-quantifiers)에서 다룹니다."를 넣는다. 빈 반복 규칙에 관한 새 문장은 넣지 않는다(사용자 결정: 그 페이지의 기존 문장 유지).
  - `regexp-capture-groups/meta.ts:92`: "*·{n,m} 수량자, 적게 반복하는 쪽을 먼저 시도하는 +?·??, "를 빼고, 그 목록이 끝나는 문장("…부록 B의 웹 호환 문법(…)은 다루지 않습니다.") 바로 뒤에 "*·{n,m} 수량자와 +?·??는 게으른 수량자 개념에서 다룹니다."를 넣는다.
  - `regexp-capture-groups/meta.ts:94`: "이 페이지는 그 과정을 설명하지 않고" → "이 페이지는 그 과정을 설명하지 않고(수량자가 반복 횟수를 시도하는 순서는 게으른 수량자 개념에서 다룹니다)", "다루지 않는 것은 백트래킹 과정과," → "다루지 않는 것은 갈래와 수량자가 섞였을 때의 시도 순서와,". 빈 반복 규칙 문장은 그대로.
  - `regexp-capture-groups/meta.ts` related 끝에 'lazy-quantifiers'.
- 수정(순위·등록): navigation.spec.ts(N≥66 +1, 110→111, 새 블록 66, regexp-capture-groups 다음·string-replace-split 이전 href, '객체' 순위 69 이상 +1), helpers.ts(LAZY_QUANTIFIERS_PATH), responsive.spec.ts(110→111, 가로 스크롤 케이스, region 이름은 "예제 결과 표"), a11y.spec.ts(케이스 '게으른 수량자'), concepts.test.ts(110→111), ConceptPager.test.tsx(111), content-guide.md(e2e 목록 끝에 `lazy-quantifiers`), build-output.test.ts(describe: "예제 결과 표"·"시도 순서 표"·"수량자 정리표" region, details 6개)
- finalize 때: 로드맵 11 문서 3번 행 대기→완료, 진행 기록.
- 변경하지 않음: 공통 코드, regexp-capture-groups의 지정 문장 밖·예제·concept.test(문장 고정 단언 없음), regexp-flags·regexp-lastindex·match-all·string-replace-split.

## 5. 위험 요소
- "게으른 = 가장 짧은 매치" → 예제 3·예제 6의 3번 줄, 모델 3A·6C, 흔한 오해 1
- 제목 결과를 시작 위치 하나로 설명 → 축 4의 두 원인, 모델 3C(예제 3에서 3A와 같은 출력, 예제 1의 2번 줄에서 TypeError로 배제), 시도 순서 표 4~6행
- "탐욕적 = 가장 긴 매치" → 예제 3 2번 줄·예제 6, 모델 3B·6A, 흔한 오해 2
- `|` 범위가 두 페이지에서 엇갈림 → 표현 원칙, 4절 문장, 작업 5 완료 조건
- "탐욕적은 되돌리지 않는다" → 예제 2·6, 모델 2A·6B, 흔한 오해 3
- 시도 순서 표의 증거력: 표의 성공·실패는 횟수 고정 패턴으로 대조되지만 "순서"는 명세가 정한 것이다 → 표 앞 문장과 simplifications에 밝힘
- 백트래킹을 엔진 구현·성능으로 → 표현 원칙, 금지 패턴 `/메모리|스택|재앙/`("성능"은 simplifications의 "다루지 않는" 문장과 충돌하므로 금지 패턴에 넣지 않고, simplifications는 "실행 시간"으로 쓴다)
- 모델 이름이 금지 패턴에 걸림 → "가장 짧은/긴 매치" 표현은 금지 패턴으로 막지 않는다(모델 이름·Callout에 써야 함). 대신 리뷰에서 사실 서술로 쓰였는지 확인한다.
- 퀴즈 choices·explanation의 `<a>`·`<a><b>`가 태그로 해석됨 → JSX 속성 문자열 안이라 글자로 그려지는지 build HTML과 브라우저로 확인(작업 2 완료 조건)
- 판 차이 변수 이름 → 금지 패턴 `/matchState|continuation|capability/`(MatcherContinuation 대신 "이어지는 패턴"으로 씀)
- 빈 반복 규칙 혼입 → 사용자 결정, 금지 패턴 `/\(a\?\)\+/`
- regexp-capture-groups 문장 수정이 지시어·범위를 깨뜨림 → 작업 5 완료 조건에 수정 문장 앞뒤 확인
- 순위 갱신 누락 → 작업 4 스크립트 대조
- '객체' 검색 수 → title·summary·tags에 '객체' 없음
- 표 칸 `<`·백틱(패턴 `/<.+>/`가 칸에 들어감) → tables.ts + rows.map(데이터 표는 normalizeCell 대상 밖), 칸에 백틱 금지. MDX 산문의 `<`는 인라인 코드 안에만.
- MDX JSX 문자열 따옴표(머리글) → 큰따옴표 문자열, test:build
- 장 순서 → 2절의 장 순서 항목, 확인용 코드·모델 설명에 쓰는 문법까지 order 확인(parseint-radix 교훈)

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "lazy-quantifiers|게으른 수량자|홈 학습 순서 보기"`
- 브라우저(dev 서버 재시작)
  1. `/concepts/lazy-quantifiers`: 학습 순서 66 / 111, 이전 regexp-capture-groups, 다음 string-replace-split
  2. 결과 표 6행·시도 순서 표 6행·수량자 정리표 8행, 칸의 `<`가 글자로 보이고 백틱이 보이지 않는다. 예제 1 퀴즈 선택지의 `<a><b>`가 글자로 보인다
  3. 예제 3 퀴즈 오답·정답 피드백
  4. 375px 문서 가로 스크롤 없음, 콘솔 오류 0
  5. regexp-capture-groups의 다음, string-replace-split의 이전이 새 페이지. regexp-capture-groups 13행·195행 새 링크 문장

## 7. 미확정 사항
- [미확정] 책 31장이 수량자·게으른 수량자를 어디까지 다루는지 확인하지 못했다(작업 환경에 책 없음). 페이지가 책 범위를 언급하지 않으므로 구현 방향에는 영향이 없다.

## 8. 작업 순서
### 1. 예제·메타·표 데이터
- 대상: examples 6개(부록 원문 그대로), meta.ts, route.tsx, tables.ts
- meta
  - slug `lazy-quantifiers`, category `fundamentals`, order 294, reviewedAt null
  - title: "게으른 수량자: /a+?b/는 왜 'aaab'에서 'ab'가 아니라 'aaab' 전체와 매치될까"
  - summary(160자 이하, '객체' 없음): "최소 횟수를 채운 뒤 탐욕적 수량자는 한 번 더 반복을, 게으른 수량자는 이어지는 패턴을 먼저 시도하고 실패하면 다른 쪽을 시도합니다. 시작 위치 0을 먼저 시도하고 그 위치에서 반복을 늘려 가므로 /a+?b/는 'aaab' 전체와 매치됩니다."
  - tags: '수량자', '게으른 수량자', '탐욕적 수량자', '백트래킹', '+?', '{n,m}', '정규 표현식', 'RepeatMatcher'
  - goals(백틱 없음)
    1. "*, +, ?, {n}, {n,}, {n,m}의 반복 범위와 뒤에 ?를 붙인 게으른 수량자를 구별할 수 있다."
    2. "탐욕적 수량자는 최소 횟수를 채운 뒤 한 번 더 반복을 먼저 시도하고, 뒤 패턴이 실패하면 한 번 덜 반복한 상태로 돌아가 다시 시도한다는 것을 시도 순서로 설명할 수 있다."
    3. "게으른 수량자는 최소 횟수를 채운 뒤 이어지는 패턴을 먼저 시도하고, 실패하면 한 번 더 반복한다는 것을 설명할 수 있다."
    4. "exec가 시작 위치 0부터 시도하고 실패할 때만 다음 위치로 옮긴다는 것과, 그 위치에서 게으른 수량자가 뒤 패턴이 실패할 때마다 한 번 더 반복한다는 것으로 /a+?b/가 'aaab' 전체와 매치되는 이유를 설명할 수 있다."
    5. "같은 문자열에서 캡처 그룹이 나눠 가지는 글자가 수량자 종류에 따라 달라지고, 탐욕적·게으른 수량자가 그 시작 위치에서 전체 매치를 가장 길게·짧게 만드는 것은 아니라는 것을 예측할 수 있다."
  - prerequisites: regexp-capture-groups('정규식 캡처 그룹'), regexp-flags('정규식 플래그'), regexp-lastindex('정규 표현식의 g 플래그')
  - related: regexp-capture-groups, regexp-flags, regexp-lastindex, string-replace-split, match-all
  - examples: greedy-lazy, give-back, leftmost, quantifiers, captures, not-longest(runtime ecmascript, expectedOutput은 부록 값)
  - simplifications(평문, 백틱 없음)
    1. 범위: "패턴 문법은 정규식 플래그·정규식 캡처 그룹 개념에서 본 문법과 이 페이지의 수량자만 씁니다. 전방·후방 탐색, 패턴 수정자, u·v 플래그는 다루지 않습니다. u·v 플래그가 없는 패턴에서 수량자 모양이 아닌 {는 부록 B의 웹 호환 문법에 따라 글자로 읽히며(예: /a{,3}/는 a{,3}과 매치), 이 페이지는 다루지 않습니다."
    2. 과정: "시도 순서 표는 명세 RepeatMatcher가 정한 시도 순서를 예제 문자열에 적용해 그린 것입니다. 표의 각 행이 성공하는지 실패하는지는 실행으로 확인했지만 순서 자체는 명세가 정한 것이며, 엔진이 내부에서 이 순서대로 일한다는 뜻은 아닙니다. 실행 시간은 다루지 않습니다. |가 왼쪽 갈래를 먼저 시도하는 것은 정규식 캡처 그룹 개념에서 다루고, 갈래와 수량자가 섞였을 때의 시도 순서는 다루지 않습니다."
    3. 빈 반복: "최소 횟수를 채운 뒤 위치를 옮기지 않는 반복을 실패로 처리하는 규칙(빈 반복 규칙)은 다루지 않습니다. 이 페이지 예제에서 수량자가 반복하는 항목(a, ., 숫자 하나, (a+) 같은 그룹, ab)은 모두 빈 문자열과 매치하지 않으므로 이 규칙이 일어나지 않습니다."
    4. 다른 개념: "exec 결과의 index와 lastIndex에서 시작 위치가 정해지는 것은 정규 표현식의 g 플래그 개념에서 다룹니다."
    5. 호스트: "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다."
  - references: 명세 RepeatMatcher(`sec-runtime-semantics-repeatmatcher-abstract-operation`)·CompileQuantifier·Quantifier 문법·RegExpBuiltinExec(앵커는 구현 때 HTML에서 존재 확인), MDN ko Quantifiers·RegExp.prototype.exec
- tables.ts
  - resultRows 6행: 예제 제목과 expectedOutput을 ' / '로 이은 값
    - 예제 1: 탐욕적 수량자와 게으른 수량자
    - 예제 2: 뒤 패턴이 실패하면 한 번 덜 반복한다
    - 예제 3: 시작 위치가 먼저다
    - 예제 4: 수량자의 모양
    - 예제 5: 캡처 그룹이 나눠 가지는 글자
    - 예제 6: 전체 매치를 가장 길게·짧게 만들지는 않는다
  - trialRows 6행(부록 "시도 순서 표"). 타입 `{ pattern: string; taken: string; next: string; result: string }`. 행마다 실행할 sticky 확인 패턴은 concept.test.ts 안에 행 순서대로 둔다.
  - quantifierRows 8행(부록 "수량자 정리표"). 타입 `{ q: string; range: string; first: string; example: string; value: string }`(example은 실행할 식, value는 그 결과 `m[0]`을 `[ ]`로 감싼 값).
- 완료 조건: `npx vitest run tests/examples.test.ts` 통과, 예제가 부록과 바이트 일치.

### 2. 본문
- content.mdx. 필수 h2(동작 원리/예제/결과와 이유), h3는 3절 축 1~6. 수량자 정리표는 축 1, 시도 순서 표는 축 3 끝.
- 첫 문장: "`/a+?b/`를 `'aaab'`에 적용하면 매치는 `'ab'`가 아니라 `'aaab'` 전체입니다." 뒤에 "게으른 수량자는 적게 반복하는 쪽을 먼저 시도하지만, exec는 시작 위치 0을 먼저 시도하고, 그 위치에서 뒤의 `b`가 실패할 때마다 반복을 한 번씩 늘리기 때문입니다."
- 퀴즈 6개(정답 위치 1·0·2·1·2·0): 부록 "퀴즈"
- 결과와 이유: 도입 "이 절에서 N번 줄은 출력의 N번째 줄입니다. 각 모델은 실제와 다른 규칙을 하나 가정합니다. 모델 옆의 값은 그 규칙대로 동작하도록 예제 코드를 고쳐 실행한 결과입니다. 그 모델의 출력이 줄마다 정답과 같은지(○) 다른지(×)도 함께 적었습니다. 모델에 쓰는 도우미 함수는 각 모델 설명에 규칙을 적었습니다."(parseint-radix 문장), 결과 표, 예제별 단락.
- 흔한 오해 Callout 3개
  1. "게으른 수량자는 문자열에서 가장 짧은 매치를 찾는다": 예제 3·예제 6의 3번 줄, 모델 3A·6C. 시작 위치만으로 반박하지 않고 같은 위치의 반복 늘리기(시도 순서 표 4~6행)도 함께 쓴다.
  2. "탐욕적 수량자는 문자열에서 가장 긴 매치를 찾는다": 예제 3 2번 줄·예제 6, 모델 3B·6A
  3. "탐욕적 수량자는 한 번 잡은 글자를 돌려주지 않는다": 예제 2·6, 모델 2A·6B
- 확인용 코드(본문, concept.test와 1:1): `/^<.>/.test('<a><b>')` true, `/^<.{6}/.test('<a><b>')` false. 그 밖의 결과는 예제 출력과 모델로만 쓴다.
- 결과와 이유의 예제 3 단락은 3번 줄이 1A(`1 [aaa] 1 [aa]`)에서만 갈린다는 것과, 모델 3C가 1번 줄을 3A와 같게 만들고 예제 1의 2번 줄에서 exec가 null이라 TypeError로 멈춘다는 것을 쓴다.
- 완료 조건: 본문의 모든 결과 주장이 예제 출력·모델 실행·탐침 가운데 하나로 뒷받침된다. `npx vitest run tests/content-integrity.test.ts tests/result-tables.test.ts` 통과. `npm run build`로 MDX 컴파일(머리글 JSX 문자열 따옴표)과, 퀴즈 choices·explanation의 `<a>`·`<a><b>`가 build HTML에 글자로(이스케이프되어) 있는지 확인.

### 3. concept.test
- 예제 실행 + 'use strict' 접두 같음, 제목 탐침(`/a+?b/.exec('aaab')`의 `[0]`과 `index`).
- 오답 모델 14개(1A·1B·2A·2B·3A·3B·3C·4A·4B·5A·5B·6A·6B·6C, 부록 정의) 치환 실행, 치환 횟수 단언, 부록 값과 대조, 퀴즈 오답 칸이 모델 출력과 같은지.
- 퀴즈 choices·answer.
- 시도 순서 표 6행: concept.test 안의 행별 sticky 패턴을 실행해 result 칸(성공·실패와 매치)과 대조, 첫 행의 6번째 반복 시도가 실패하는지(`/<.{6}/y` false).
- 수량자 정리표 8행 실행 대조, 결과 표 칸과 expectedOutput 대조.
- 탐침: 2절 탐침 전부, 본문 확인용 코드 1:1, 인용문이 두 판 공통 문장인지.
- 금지 패턴(mdx·simplifications·goals, Callout title 속성은 지우고 검사): `/테스트/`, `/\beval\b/`, `/메모리|스택|재앙/`, `/matchState|continuation|capability/`, `/\(a\?\)\+/`, `/그보다 먼저 정해지는 것이 매치의 시작 위치/`. 산문 맨 `<` 없음, 첫 문단 `*` 없음.
- 메타('객체' 미포함, summary 160자 이하, reviewedAt 값은 단언하지 않음)와 연결 단언(regexp-capture-groups 13·195행 새 문장, meta 92·94행, related).
- 완료 조건: `npx vitest run app/concepts/lazy-quantifiers` 통과.

### 4. 순위·등록
- ccd5b46과 같은 종류.
- 완료 조건
  - 순위 파일에 `/ 110`·`110번째`·`toHaveCount(110)`·`toBe(110)` 0건(`navigation.spec.ts:128`의 마지막 카드 `110번째`는 `111번째`)
  - navigation `학습 순서 N`이 원본 N≥66만 +1(스크립트 대조, N≤65 그대로). 새 블록 66(이전 regexp-capture-groups, 다음 string-replace-split). regexp-capture-groups 블록의 다음 href와 string-replace-split 블록의 이전 href가 새 slug.
  - '객체' 순위 배열 54 이하 그대로, 69 이상 9개 +1(마지막 '107'), 개수 24 그대로
  - ConceptPager `111 / 111`, concepts.test 111, hoisting 21 그대로
  - helpers.ts `LAZY_QUANTIFIERS_PATH`, a11y 케이스 '게으른 수량자', responsive 가로 스크롤 케이스(region "예제 결과 표"), content-guide e2e 목록, build-output describe

### 5. 연결
- regexp-capture-groups content.mdx 13·195행, meta.ts 92·94행·related
- 완료 조건: `npx vitest run app/concepts/regexp-capture-groups app/concepts/regexp-flags tests/content-integrity.test.ts` 통과, diff가 4절 문장·related뿐, 수정한 문장 바로 뒤 문장의 지시어가 여전히 맞다, regexp-capture-groups 12행("왼쪽 갈래를 먼저 시도")과 새 페이지 simplifications 2·195행·meta 94행의 `|` 범위가 서로 맞다.

### 6. 전체 검증과 브라우저 확인
- 6절 명령과 브라우저 5항목.

## 변경 이력
- 2026-12-11 (계획 검토): Architect·Critic 독립 검토 반영 — 제목 결과의 원인을 시작 위치와 같은 위치의 반복 늘리기 두 가지로(모델 3C, 첫 문장·summary·goals 4·흔한 오해 1), 게으른 쪽 "그 위치의 가장 짧은 매치" 반례로 예제 6에 3번 줄과 모델 6C, `|` 범위를 두 페이지에서 "왼쪽 갈래 먼저만 regexp-capture-groups, 갈래와 수량자 혼합은 둘 다 다루지 않음"으로 통일하고 195행의 빈 반복 새 문장 제거, summary에 "최소 횟수를 채운 뒤", 시도 순서 표 첫 행에 6번째 반복 시도와 순서의 관찰 근거(확인용 코드 2개), 금지 패턴과 simplifications·모델 이름 충돌 정리, 시도 순서 표 start 열·check 필드 제거, 수량자 정리표 중복 정리와 {n}?, 순위 예외 문구, 삽입 위치 명시, 6A·6B를 예제 전체에 적용 — 영향 단계 1·2·3·5

- 2026-12-11 (사용자 검토): 7건 반영 — 탐욕적 "한 번 덜 반복"에 "반복하는 항목 안에 다른 선택지가 없으면" 조건(goal 2·본문, 항목 안 선택지가 있는 경우는 simplifications 새 항목과 탐침 `/(a+)+ab/.exec('aaab')` → ["aaab","aa"]), 빈 반복 항목 목록을 실제 예제(a, ., 숫자 하나, (ab))로, "최대·최소로 만들지 않는다" → "항상 최대·최소가 되지는 않는다"(h3·예제 6 제목·resultRows·goal 5), CompileQuantifier는 [[Greedy]] false Record를 돌려주고 CompileSubpattern의 Term 규칙이 RepeatMatcher에 넘김, 결정 시점은 반복을 시작하기 전마다(첫 반복 전 포함), 도입 문장의 반복을 늘리는 주체를 a+?로, `/a*/` 설명을 "한 번 더 반복하는 시도가 실패"로. 리뷰 Low(`?`는 → 끝에 붙인 `?`는)도 같은 문장 수정에 포함. 반영 중 끼운 문장 뒤 "이렇게" 지시어가 어긋나 순서를 바꿈 — 영향 단계 1·2·3
- 2026-12-11 (사용자 재검토): 도입부 "전체 길이를 가장 길게나 짧게 만들지는 않는 것" → "전체 길이가 항상 가장 길거나 짧아지지는 않는 것", 새 단순화 항목을 "RepeatMatcher 알고리즘이 정하는 순서이며 비규범 NOTE 2가 풀어 설명"으로 하고 예에 전체 매치 aaab도 적음 — 영향 단계 1·2
## 9. 추가 개선 후보
- 빈 반복 규칙(사용자 결정으로 제외)
- `|` 갈래와 수량자가 섞인 시도 순서(명세 Note 2의 `/(aa|aabaac|ba|b|c)*/`)

## 부록: 예제 원문(Node v24.23.0 vm에서 실행 확인)

### greedy-lazy.js → `<a><b> <a>` / `a1b2b a1b`
```js
console.log(/<.+>/.exec('<a><b>')[0], /<.+?>/.exec('<a><b>')[0]);
console.log(/a.*b/.exec('a1b2b3')[0], /a.*?b/.exec('a1b2b3')[0]);
```
### give-back.js → `aaab aa` / `12345 1234`
```js
const show = (m) => (m === null ? 'null' : m[0] + ' ' + m[1]);
console.log(show(/(a+)ab/.exec('aaab')));
console.log(show(/(\d+)\d/.exec('12345')));
```
### leftmost.js → `0 [aaab]` / `0 [] 1 [aaa]` / `1 [a] 1 [a]`
```js
const show = (m) => m.index + ' [' + m[0] + ']';
console.log(show(/a+?b/.exec('aaab')));
console.log(show(/a*/.exec('baaa')), show(/a+/.exec('baaa')));
console.log(show(/a+?/.exec('xaaay')), show(/a??a/.exec('xaaay')));
```
### quantifiers.js → `aa aaa aaaa` / `a aa []`
```js
const s = 'aaaa';
console.log(/a{2}/.exec(s)[0], /a{1,3}/.exec(s)[0], /a{2,}/.exec(s)[0]);
console.log(/a{1,3}?/.exec(s)[0], /a{2,}?/.exec(s)[0], '[' + /a*?/.exec(s)[0] + ']');
```
### captures.js → `abcabc abcab abc ab` / `[aaa][] [a][aa]`
```js
const m1 = /(.*)c/.exec('abcabc');
const m2 = /(.*?)c/.exec('abcabc');
console.log(m1[0], m1[1], m2[0], m2[1]);
const m3 = /(a+)(a*)/.exec('aaa');
const m4 = /(a+?)(a*)/.exec('aaa');
console.log('[' + m3[1] + '][' + m3[2] + ']', '[' + m4[1] + '][' + m4[2] + ']');
```
### not-longest.js → `[aa]` / `[aab]` / `[aabb]`
```js
console.log('[' + /a*(ab)?/.exec('aab')[0] + ']');
console.log('[' + /a*(ab)?$/.exec('aab')[0] + ']');
console.log('[' + /a*?(ab)*?b/.exec('aabb')[0] + ']');
```

### 오답 모델(치환 실행 결과, 치환 횟수)
- 1A "?를 붙여도 탐욕적 수량자와 같다": `+?`→`+`(1), `*?`→`*`(1) → `<a><b> <a><b> / a1b2b a1b2b`
- 1B "?를 붙이면 더 많이 반복한다(두 수량자의 이름을 반대로)": 탐욕적·게으른 패턴을 서로 바꿈(`/<.+>/`↔`/<.+?>/` 1+1, `/a.*b/`↔`/a.*?b/` 1+1) → `<a> <a><b> / a1b a1b2b`
- 2A "탐욕적 수량자는 한 번 잡은 글자를 돌려주지 않는다": `/(a+)ab/`→`/(?=(a+))\1ab/`(1), `/(\d+)\d/`→`/(?=(\d+))\1\d/`(1) → `null / null`
- 2B "캡처 그룹에는 처음 최대로 잡았던 글자가 남는다": `/(a+)ab/`→`/(?=(a+))a+ab/`(1), `/(\d+)\d/`→`/(?=(\d+))\d+\d/`(1) → `aaab aaa / 12345 12345`
- 3A "게으른 수량자는 문자열 전체에서 가장 짧은 매치를 찾는다": 도우미 `shortest(re, s)`(모든 시작·끝 위치 가운데 전체가 패턴과 맞는 가장 짧은 부분 문자열, 같으면 왼쪽), 1번 줄 `/a+?b/.exec('aaab')`→`shortest(/a+?b/, 'aaab')`(1) → `2 [ab] / 0 [] 1 [aaa] / 1 [a] 1 [a]`
- 3C "게으른 수량자는 최소 횟수에서 반복을 늘리지 않는다(시작 위치 규칙은 그대로)": `/a+?b/`→`/(?=(a))\1b/`(1), `/a+?/`→`/(?=(a))\1/`(1), `/a??a/`→`/a{0}a/`(1) → `2 [ab] / 0 [] 1 [aaa] / 1 [a] 1 [a]`(3A와 같은 출력). 같은 모델로 예제 1(`/<.+?>/`→`/<(?=(.))\1>/`, `/a.*?b/`→`/a.{0}b/`)을 실행하면 2번 줄에서 exec가 null이라 `[0]`에서 TypeError로 멈춘다.
- 3B "탐욕적 수량자는 문자열 전체에서 가장 긴 매치를 찾는다": 도우미 `longest(re, s)`, 2번 줄 두 곳(1+1) → `0 [aaab] / 1 [aaa] 1 [aaa] / 1 [a] 1 [a]`
- 4A "?를 붙여도 탐욕적 수량자와 같다"(1A와 같은 모델): `}?/`→`}/`(2), `*?/`→`*/`(1) → `aa aaa aaaa / aaa aaaa [aaaa]`
- 4B "*?는 적어도 한 번 반복한다": `/a*?/`→`/a+?/`(1) → `aa aaa aaaa / a aa [a]`
- 5A "?를 붙여도 탐욕적 수량자와 같다"(1A와 같은 모델): `*?)`→`*)`(1), `+?)`→`+)`(1) → `abcabc abcab abcabc abcab / [aaa][] [aaa][]`
- 5B "?를 붙이면 더 많이 반복한다"(1B와 같은 모델): 네 패턴을 짝끼리 바꿈(1+1+1+1) → `abc ab abcabc abcab / [a][aa] [aaa][]`
- 6A "탐욕적 수량자는 그 시작 위치에서 전체 매치가 가장 길어지는 횟수를 고른다": 도우미 `longestAt(re, s)`(시작 위치 0에서 끝 위치를 문자열 끝부터 줄이며 처음으로 전체가 맞는 것), 탐욕적 패턴의 1·2번 줄(1+1) → `[aab] / [aab] / [aabb]`
- 6B "탐욕적 수량자는 한 번 잡은 글자를 돌려주지 않는다"(2A와 같은 모델): `/a*(ab)?/`→`/(?=(a*))\1(ab)?/`(1), `/a*(ab)?$/`→`/(?=(a*))\1(ab)?$/`(1) → `[aa] / [] / [aabb]`
- 6C "게으른 수량자는 그 시작 위치에서 전체 매치가 가장 짧아지는 횟수를 고른다": 도우미 `shortestAt(re, s)`(시작 위치 0에서 끝 위치를 0부터 늘리며 처음으로 전체가 맞는 것), 3번 줄(1) → `[aa] / [aab] / [aab]`

### 퀴즈(정답 위치 1·0·2·1·2·0)
- 예제 1: ['<a><b> <a><b> / a1b2b a1b2b'(1A), '<a><b> <a> / a1b2b a1b'(정답), '<a> <a><b> / a1b a1b2b'(1B)]
- 예제 2: ['aaab aa / 12345 1234'(정답), 'null / null'(2A), 'aaab aaa / 12345 12345'(2B)]
- 예제 3: ['2 [ab] / 0 [] 1 [aaa] / 1 [a] 1 [a]'(3A, 3C도 같은 출력), '0 [aaab] / 1 [aaa] 1 [aaa] / 1 [a] 1 [a]'(3B), '0 [aaab] / 0 [] 1 [aaa] / 1 [a] 1 [a]'(정답)]
- 예제 4: ['aa aaa aaaa / aaa aaaa [aaaa]'(4A), 'aa aaa aaaa / a aa []'(정답), 'aa aaa aaaa / a aa [a]'(4B)]
- 예제 5: ['abcabc abcab abcabc abcab / [aaa][] [aaa][]'(5A), 'abc ab abcabc abcab / [a][aa] [aaa][]'(5B), 'abcabc abcab abc ab / [aaa][] [a][aa]'(정답)]
- 예제 6: ['[aa] / [aab] / [aabb]'(정답), '[aab] / [aab] / [aabb]'(6A), '[aa] / [] / [aabb]'(6B), '[aa] / [aab] / [aab]'(6C)]

### 시도 순서 표(시작 위치 0, check 열은 concept.test에만 둔다)
| 패턴 | 수량자가 반복한 글자 | 이어서 시도한 것 | 결과 | check(concept.test) |
| - | - | - | - | - |
| /<.+>/ | a><b> (5글자) | 6번째 반복(문자열 끝이라 불가), 그다음 6번 위치의 > | 실패, 한 번 덜 반복 | `/<.{6}/y` false, `/<.{5}>/y` false |
| /<.+>/ | a><b (4글자) | 5번 위치의 > | 성공: <a><b> | `/<.{4}>/y` true |
| /<.+?>/ | a (1글자, 최소) | 2번 위치의 > | 성공: <a> | `/<.{1}>/y` true |
| /a+?b/ | a (1글자, 최소) | 1번 위치의 b | 실패, 한 번 더 반복 | `/a{1}b/y` false |
| /a+?b/ | aa | 2번 위치의 b | 실패, 한 번 더 반복 | `/a{2}b/y` false |
| /a+?b/ | aaa | 3번 위치의 b | 성공: aaab | `/a{3}b/y` true |
(문자열: `<a><b>`, `aaab`. 각 행의 성공·실패만 실행으로 입증하고 순서는 명세가 정한다. 순서를 관찰로 보이는 근거는 `/^<.>/.test('<a><b>')`가 true인데 결과가 4번 반복이라는 것)

### 수량자 정리표
| 수량자 | 반복 횟수 | 먼저 시도하는 것 | 예 | 결과 |
| - | - | - | - | - |
| * | 0번 이상 | 한 번 더 반복 | /a*/.exec('aaab') | [aaa] |
| + | 1번 이상 | 한 번 더 반복(1번은 반드시) | /a+/.exec('aaab') | [aaa] |
| ? | 0번 또는 1번 | 한 번 반복 | /a?/.exec('aaab') | [a] |
| {n} | 정확히 n번({n}?도 같다) | (선택 없음) | /a{2}/.exec('aaab') | [aa] |
| {n,} | n번 이상 | 한 번 더 반복(n번은 반드시) | /a{2,}/.exec('aaab') | [aaa] |
| {n,m} | n번 이상 m번 이하 | 한 번 더 반복(m번까지) | /a{1,2}/.exec('aaab') | [aa] |
| +?, ??, {n,}?, {n,m}? | 뒤에 ?가 없는 모양과 같은 범위 | 이어지는 패턴(최소 횟수를 채운 뒤) | /a+?/.exec('aaab') | [a] |
| *? | 0번 이상 | 이어지는 패턴 | /a*?/.exec('aaab') | [] |

## 구현 진행

- baseline (2026-12-11, `ccd5b46`): lint 경고 0 / format:check 통과 / typecheck 오류 0 / npm test 224파일 9155개 통과. test:build·e2e는 baseline 미실행(전체 검증 때 실행).
- [x] 4. 순위·등록 — navigation `학습 순서 N / 110` 84곳 → `/ 111` 85곳, 새 블록 66을 빼면 N≤65 그대로·N≥66 전부 +1(메인 스크립트 대조 True), '객체' 순위 69 이상 +1(마지막 '107'), 등록 파일 diff 확인.
- [x] 5. 연결 — regexp-capture-groups content.mdx 13·195행, meta 92·94행·related를 계획 문장대로 수정(diff 확인), 다음 문장 지시어 유지, 빈 반복 규칙 문장 그대로.
- [x] 1·2·3. 개념 폴더(예제·메타·표·본문·concept.test) — 예제 6개가 부록과 같음(서브에이전트 vm 실행, 메인 examples.test 통과), concept.test 73개. 계획과 다른 점: MDN ko 문서가 404라 en-US(라벨 "(영문)"), h3 제목 두 개에 "최소 횟수를 채운 뒤"(표현 원칙), 예제 3 퀴즈는 3A·3C 출력이 같아 선택지 3개. 메인 검토에서 4곳 수정: 시도 순서의 관찰 근거 문장이 "먼저 시도했다는 뜻"으로 과하게 결론 냄 → "적은 횟수부터 시도하지 않는다, 모델 6A와는 예제 6으로 구별", 첫 행 "거기서 실패" → "6번째 반복 시도가 실패한 뒤 6번 위치의 >", 예제 2의 `\d` 설명 보강, 모델 2B 설명 "매치는 한 번 덜 반복" → "매치 자체는 실제 규칙대로"(치환 `(?=(a+))a+ab`와 맞춤), NOTE 인용을 40단어 문장 전체에서 두 판 공통 구절 "repeated as few times as possible while still matching the sequel"로 줄이고 인용 검사 정규식 조정.
- [x] 6. 전체 검증과 브라우저 확인 — lint 0 / format:check 통과 / typecheck 0 / npm test 225파일 9247개 통과 / test:build 855개 통과 / e2e navigation.spec 16개·`-g "lazy-quantifiers|게으른 수량자|홈 학습 순서 보기"` 8개 통과. 브라우저(dev 재시작): 학습 순서 66 / 111·이전 regexp-capture-groups·다음 string-replace-split, 표 region 3개 8·6·6행, 퀴즈 선택지의 `<a><b>`가 글자로 보임, 본문 백틱 노출 없음, 예제 3 오답·정답 피드백, 375px scrollWidth 375, 현재 로드의 실패 요청 0(콘솔의 500 두 건은 서버 재시작 중 이전 로드), regexp-capture-groups 다음·string-replace-split 이전이 새 페이지, regexp-capture-groups 13·195행 링크.
- 리뷰 1차(critical-code-review, 메인 직접): Critical/High 0 · Medium 0 · Low 1(보고만)
  - Low: `app/concepts/lazy-quantifiers/content.mdx:13` "`?`는 반복 횟수의 범위를 바꾸지 않고 시도하는 순서만 바꿉니다"의 `?`가 수량자 `?`와 끝에 붙는 `?` 중 무엇인지 앞 문장에 기대어 읽힌다. "끝에 붙인 `?`는"으로 바꾸면 분명해진다.
- 사용자 검토 반영(2026-12-11): 본문 7곳·meta(goals 2·5, simplifications 6개)·tables·concept.test(탐침 추가, 단순화 6개) → lint 0 / format 통과 / typecheck 0 / npm test 225파일 9248개 / test:build 855개 / e2e 6개 통과, dev 화면에서 새 문장 확인.
- 사용자 재검토 반영(2026-12-11): 도입부 문장·simplifications 3. meta.ts에서 작은따옴표 문자열 안에 'aaab'를 넣어 문법 오류가 나 그 항목을 큰따옴표 문자열로 바꿈 → format·lint·typecheck 통과, concept·content-integrity·result-tables 1848개 / test:build 855개 / e2e 6개 통과.

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(예제 6, 퀴즈 6, 표 3, 흔한 오해 3, 오답 모델 14, regexp-capture-groups 연결, 순위 +1과 등록).
- 달라진 점: MDN 한국어 문서가 404라 영문(라벨 "(영문)"), h3 두 개에 "최소 횟수를 채운 뒤", 예제 3 퀴즈 선택지 3개(3A·3C 출력이 같음), NOTE 인용을 두 판 공통 구절로 줄임.
- 사용자 검토 7건·재검토 2건 반영으로 본문 규칙이 좁아졌다: 탐욕적 "한 번 덜 반복"은 반복하는 항목 안에 선택지가 없을 때(중첩 수량자는 simplifications), "항상 최대·최소가 되지는 않는다", CompileQuantifier·CompileSubpattern의 역할, 결정 시점, 도입 문장의 주어(변경 이력).
- reviewedAt은 사용자 결정으로 2026-12-11.

### 코드 리뷰
- 1차 리뷰(메인 직접): Critical·High·Medium 0, Low 1(끝에 붙인 `?` 표현)은 사용자 검토 반영 때 같은 문장에서 함께 고쳤다.
- 계획 Consensus(Architect·Critic)에서 HIGH 3·MEDIUM 5, 구현 후 메인 검토에서 본문 4곳을 고쳤다.

### 후속 작업
- [ ] 책 31장의 수량자 서술 범위 확인(미확정 사항).
- [ ] (선택) 빈 반복 규칙, 갈래와 수량자가 섞인 시도 순서(명세 NOTE 2)는 별도 개념 후보.

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 시도 순서의 관찰 근거(`/^<.>/`가 true인데 결과가 4번 반복)를 "먼저 시도했다는 뜻"이 아니라 "적은 횟수부터 시도하지 않는다"까지만 결론 내고, 모델 6A와의 구별은 예제 6에 맡겼다 — 그 관찰은 '그 위치에서 가장 긴 매치' 모델과도 맞는다.
- [Claude 판단] 명세 NOTE 1 전체 문장 인용 대신 두 판 공통 구절만 인용하고 비규범임을 밝혔다.
- [무검토 승인] 오답 모델 14개를 예제 원문 치환으로 실행하고 치환 횟수를 단언했다. "돌려주지 않는" 탐욕적 수량자는 전방 탐색 `(?=(a+))\1`로 흉내 냈다(명세상 전방 탐색 안으로는 되돌아가지 않음).
- 제목 결과는 시작 위치 0과 같은 위치의 반복 늘리기 두 원인으로 설명했다(계획 Critic 지적, 모델 3C).
- `|` 범위는 "왼쪽 갈래 먼저"만 regexp-capture-groups, 갈래와 수량자 혼합은 두 페이지 모두 다루지 않음으로 맞췄다(계획 검토).
- 탐욕적 "한 번 덜 반복"은 반복 항목 안에 선택지가 없을 때로 한정했다(사용자 검토, `/(a+)+ab/` 반례).

#### 배경지식
- RepeatMatcher: max가 0이면 이어지는 패턴. min이 0이 아니면 반복이 강제된다. min이 0이면 greedy가 참일 때 한 번 더 반복을 먼저, 거짓일 때 이어지는 패턴을 먼저 시도하고 실패하면 다른 쪽을 시도한다. 이 결정은 반복을 시작하기 전마다(첫 반복 전 포함) 일어난다.
- CompileQuantifier는 `?`가 붙으면 [[Greedy]] false인 Record를 돌려주고, Term :: Atom Quantifier 규칙이 그 값을 RepeatMatcher에 넘긴다.
- RegExpBuiltinExec는 g·y가 없으면 lastIndex 0부터 시도하고 실패하면 한 칸 옮겨 처음 성공한 위치를 쓴다.
- 반복 항목 안에 선택지가 있으면 반복 횟수를 줄이기 전에 마지막 반복 안의 선택지를 먼저 시도한다(명세 NOTE 2가 풀어 설명).

#### 확인 질문
1. `/a+?b/`가 `'aaab'`에서 `aaab`인 이유를 시작 위치 하나로 설명하면 어떤 모델을 배제하지 못하는가? 그 모델은 어떤 예제가 배제하는가?
   <details><summary>답</summary>"게으른 수량자가 최소 횟수에서 반복을 늘리지 않는다"(3C)는 시작 위치 규칙을 지키면서도 0에서 실패해 2의 `ab`를 낸다(3A와 같은 출력). 같은 모델을 예제 1에 적용하면 2번 줄 `/a.*?b/`의 exec가 null이라 TypeError로 멈추므로 예제 1이 배제한다(결과와 이유 예제 3, 시도 순서 표 4~6행).</details>
2. `/^<.>/.test('<a><b>')`가 true인데 `/<.+>/`의 결과가 `<a><b>`라는 관찰로 무엇까지 말할 수 있고, 무엇은 말할 수 없는가?
   <details><summary>답</summary>탐욕적 수량자가 적은 횟수부터 시도하지 않는다는 것까지다. "그 위치에서 전체 매치가 가장 길어지는 횟수를 고른다"(6A)도 같은 결과라 구별되지 않고, 예제 6의 `/a*(ab)?/`가 `aa`인 것이 6A를 배제한다(본문 시도 순서 절).</details>
3. "탐욕적 수량자는 뒤가 실패하면 한 번 덜 반복한다"가 틀리는 경우는? 예는?
   <details><summary>답</summary>반복하는 항목 안에 수량자나 갈래가 있을 때다. 반복 횟수를 줄이기 전에 마지막 반복 안의 선택지를 먼저 시도한다. `/(a+)+ab/.exec('aaab')`는 바깥 반복이 1번인 채 안쪽 `a+`가 `aa`로 줄어 전체 매치 aaab, 그룹 aa다(simplifications, 사용자 검토).</details>
4. `/a*?(ab)*?b/`가 `'aabb'`에서 `aab`가 아니라 `aabb`인 이유는?
   <details><summary>답</summary>게으른 수량자는 앞의 수량자부터 적은 횟수를 먼저 시도할 뿐 전체 길이를 최소로 만들지 않는다. `a*?`가 0번인 갈래를 모두 시도해 실패한 뒤 1번으로 늘리고, 그때 `(ab)*?`·`b`가 맞아 aabb가 된다. aab는 `a*?`를 2번으로 늘려야 나오므로 시도되지 않는다(예제 6의 3번 줄, 모델 6C).</details>
5. 왜 regexp-capture-groups의 `|` 범위 문장도 고쳤는가?
   <details><summary>답</summary>그 페이지 12행이 "왼쪽 갈래를 먼저 시도"를 이미 다루므로, 새 페이지가 `|` 순서를 그 페이지로 미루면서 그 페이지는 `|` 순서를 다루지 않는다고 쓰면 서로 모순이다. 그래서 "왼쪽 갈래 먼저"만 그 페이지가 다루고 갈래와 수량자 혼합은 둘 다 다루지 않는다고 맞췄다(계획 변경 이력).</details>
