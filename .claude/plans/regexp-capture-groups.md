# 정규식 캡처 그룹 개념 추가 구현 계획

- 상태: 완료
- 작성일: 2026-12-02
- 기준: `main` @ `e37a406`

## 0. 요약
- 목적: 로드맵 7의 3번. 캡처 그룹의 번호(캡처 그룹의 여는 괄호 순서), 그룹마다 캡처 칸이 하나라 반복하면 마지막 반복에서의 값만 남는 것, 참여하지 않은 그룹은 undefined, 최종 매치의 반복이 시작될 때마다 안쪽 캡처를 지우는 것, 역참조·(?:)·이름 있는 그룹을 명세(CompileAtom의 CountLeftCapturingParensBefore + 1, RepeatMatcher, BackreferenceMatcher, RegExpBuiltinExec)로 설명한다.
- 범위: 새 개념 폴더 `app/concepts/regexp-capture-groups/`(order 293, 56번째/91, ecmascript 예제 7개·퀴즈 7개·결과 표 7행·정리표 8×4·흔한 오해 4개, 시뮬레이터 없음), 패턴 문법을 미룬 4개 페이지 연결, 순위 테스트 갱신 / 공통 코드는 바꾸지 않는다.
- 위험: "괄호마다 번호", "반복하면 마지막 값"처럼 일반화해 (?:)·탐색·패턴 수정자 괄호나 마지막 반복에서 참여하지 않은 그룹(undefined)이 반례가 되는 것, 뒤 순서 페이지(string-replace-split 295, match-all 315)의 범위를 전제로 쓰는 것.
- 복잡도: 중간 · Consensus: 수행(명세 정확성이 핵심이고 일반화 반례 위험이 큼)
- 미확정: 없음

## 1. 요구사항
- 요구사항(로드맵 3번 + 사용자 결정 2026-12-02)
  - 제목: "정규식 캡처 그룹: 반복한 그룹은 왜 마지막 값만 남을까"(로드맵 원안)
  - 핵심: 캡처 번호는 캡처 그룹의 여는 괄호 순서, 수량자로 반복한 그룹은 마지막 반복의 값, 매치에 참여하지 않은 그룹은 undefined(결과 배열의 자기 프로퍼티로 존재), 반복할 때마다 안쪽 캡처를 undefined로 되돌려 앞 반복에서 매치한 그룹도 undefined가 되는 것, 역참조 `\1`(그룹이 undefined이면 빈 문자열처럼 통과), 캡처하지 않는 그룹 `(?:…)`(번호를 받지 않음), 이름 있는 그룹 `(?<이름>…)`·`\k<이름>`·`groups`(프로토타입 null, 이름 있는 그룹이 없으면 undefined)
  - 사용자 결정: 전방·후방 탐색은 다루지 않음, 중복 이름 그룹(ES2025)은 다루지 않음, 표 + 퀴즈(시뮬레이터 없음)
- 유지: 공통 코드 변경 없음, 연결 수정 페이지의 reviewedAt은 관례대로 유지(2026-12-01 사용자 결정과 같은 관례)
- 제외: 치환 문자열의 `$n`·`$<name>`과 치환 함수(string-replace-split), matchAll(match-all), d 플래그의 indices(regexp-flags 표에 한 줄), 탐색, 패턴 수정자 `(?i:…)`, 중복 이름 그룹, `{n,m}` 수량자, 문자 클래스 이스케이프 전체(\w·\d만 정의), 백트래킹의 일반 설명

## 2. 사실과 추정
### 사실
- `regexp-lastindex`(280)가 exec 결과 배열의 `[0]`과 `index`, g·y의 lastIndex를 다룬다 — `app/concepts/regexp-lastindex/content.mdx:24`. 캡처는 다루지 않는다. simplifications는 "정규 표현식 패턴 문법과 d·v 플래그는 다루지 않고"(`meta.ts:95`).
- `regexp-flags`(291)가 쓰는 패턴 문법은 `.`, `^`, `$`, 문자 그대로의 글자, 유니코드 이스케이프, 문자 클래스 `[ ]`, 수량자 `+`뿐이고 "그 밖의 문법은 다루지 않습니다", 패턴 수정자 `(?s:…)`(ES2025)도 다루지 않는다 — `meta.ts:96`. 플래그 표의 d 행에 "캡처 그룹의 시작·끝 위치(indices)"가 한 줄 있다 — `content.mdx:294`.
- `string-replace-split`(295, 뒤 순서)은 치환 문자열의 `$n`·`$<name>`, 치환 함수 인수의 캡처를 다루고 "정규 표현식의 패턴 문법(\\d, [0-9], 그룹 문법 등)은 다루지 않습니다" — `content.mdx:25-32`, `meta.ts:87`.
- `match-all`(315, 뒤 순서)은 exec 결과 배열의 캡처·index·input·groups 모양을 다루고 "(?=[0-9]), (?:), 캡처 그룹과 이름 있는 그룹 문법은 다루지 않습니다" — `content.mdx:37`, `meta.ts:89`.
- 이웃: tagged-templates 292, string-replace-split 295. 앞에 55개가 있어 56번째/91. 카테고리는 정규식 페이지와 같은 `objects`(`regexp-lastindex/meta.ts:8`, `regexp-flags/meta.ts:11`).
- 명세(tc39.es 현재 초안, curl로 확인)
  - left-capturing parenthesis는 `Atom :: ( GroupSpecifier_opt Disjunction )`의 `(`뿐이다(탐색·(?:)·패턴 수정자 괄호는 아님). CompileAtom의 이 생성 규칙은 `parenIndex = CountLeftCapturingParensBefore(Atom)`(그 그룹의 여는 괄호보다 왼쪽에 있는 left-capturing parenthesis 수, 감싸는 그룹 포함)를 구하고 그룹이 매치할 때 `capability[parenIndex + 1]`을 그 매치 범위(CaptureRange, 시작·끝 인덱스)로 둔다. 그래서 번호 = 왼쪽 개수 + 1 = 여는 괄호 순서다. 캡처 칸은 그룹마다 하나이고, 결과 배열 길이는 캡처 그룹 수(CountLeftCapturingParensWithin) + 1이다.
  - 그룹이 수량자로 여러 번 매치하면 매번 같은 칸 `capability[parenIndex + 1]`을 새 범위로 바꾸므로 최종 결과에는 마지막 반복에서의 값이 남는다("마지막 값만 남는" 원인).
  - RepeatMatcher: 반복을 한 번 더 시도할 때 captures의 사본(`a copy of matchState.[[Captures]]`)에서 parenIndex+1부터 parenIndex+parenCount(그 수량자 안의 캡처)를 undefined로 둔다. 사본이라 실패한 반복 시도는 흔적을 남기지 않는다(`/(?:(a)|b)+/.exec('ac')` → `["a","a"]`). min이 0이고 반복이 위치를 옮기지 않으면 그 반복은 실패한다(빈 반복 규칙, `/(a*)+b/.exec('b')` → `["b",""]`, `/(a*)*b/.exec('b')` → `["b",undefined]`).
  - BackreferenceMatcher: 역참조를 평가하는 그 시점의 x.[[Captures]]에서 가리키는 캡처가 undefined이면 `c(x)`를 돌려준다(빈 문자열처럼 통과). 그래서 앞 참조 `/\1(a)/.exec('aa')` → `["a","a"]`, 자기 참조 `/(a\1)+/.exec('aaaa')` → `["aaaa","a"]`처럼 최종 결과에 값이 있는 그룹도 역참조 시점에는 비어 있을 수 있다.
  - 부록 B: u 플래그가 없는 패턴은 웹 호환 문법으로 파싱되어(CountLeftCapturingParens·ParsePattern이 B.1.2에서 고쳐짐) 캡처 그룹 수보다 큰 `\n`은 8진 이스케이프가 되고(`/(a)\2/.test('a\x02')` true, u면 SyntaxError) 이름 있는 그룹이 없으면 `\k<x>`는 글자 그대로다.
  - 이름 있는 그룹도 같은 여는 괄호 순서로 번호를 받는다(`/(?<x>a)(b)(?<y>c)/.exec('abc')` → `["abc","a","b","c"]`). groups에는 참여하지 않은 이름도 undefined 값의 자기 프로퍼티로 생긴다.
  - 정리표 칸은 JSX 문자열이라 `'\w'`는 `w`로 풀리고 `'\1'`은 ESM에서 SyntaxError다. tagged-templates는 칸에 `\\`를 겹으로 쓰고 concept.test에서 `unescapePairs`로 푼다(`app/concepts/tagged-templates/concept.test.ts:543-562`, `content.mdx:254`).
  - MDN의 그룹·역참조 문서는 ko가 없고 en-US만 있다(regexp-flags도 en-US, `regexp-flags/meta.ts:4`).
  - RegExpBuiltinExec: 정규식에 GroupName이 있으면 `groups`를 OrdinaryObjectCreate(null)로, 없으면 undefined로 만들고, 각 캡처를 CreateDataPropertyOrThrow로 결과 배열에 넣는다(undefined도 자기 프로퍼티).
- Node 24.22.3 실행(vm, sloppy·strict 같음): 아래 예제 7개 출력. 그 밖에 `/((a)(b))/.exec('ab')` → `["ab","ab","a","b"]`, `/(?:(a)|(b))+/.exec('ab')` → `["ab",undefined,"b"]`, `/(a)?b\1/.exec('b')` → `["b",undefined]`, `/(\w)\1/.exec('ab')` → null, `1 in /(a)|(b)/.exec('b')` true, `/(z)((a+)?(b+)?(c))*/.exec('zaacbbbcac')` → `["zaacbbbcac","z","ac","a",undefined,"c"]`.

### 추정
- 없음

## 3. 구현 전략
- 표 + 퀴즈(operator-precedence·array-like-objects와 같은 구성). 예제 하나에 규칙 하나, 예제 출력 줄마다 배제하는 틀린 모델이 있게 짠다. 틀린 모델은 예제 원문 치환(정규식 패턴을 모델에 맞게 바꾸거나 결과 배열을 모델 함수로 변환)으로 실행해 퀴즈 오답과 "모델이라면" 문장을 만든다.
- 이 페이지가 정의하는 패턴 문법: 그룹 `( )`, `(?: )`, `(?<이름> )`, 선택 `|`, 수량자 `?`(+는 regexp-flags), 플래그가 없을 때의 `\w`(영문자·숫자·밑줄)·`\d`(숫자), 역참조 `\n`(n이 캡처 그룹 수 이하일 때)·`\k<이름>`. `*`는 쓰지 않는다. "괄호마다 번호"가 아니라 "캡처 그룹의 여는 괄호" 순서로 쓰고, 캡처하지 않는 괄호는 (?:)만 정의하되 탐색·패턴 수정자 괄호도 번호를 받지 않는다는 것은 simplifications에만 둔다.
- "마지막 값만 남는" 원인은 두 사실로 쓴다: 캡처 칸이 그룹마다 하나다, 그룹이 매치할 때마다 같은 칸을 새 범위로 바꾼다. "덮어쓴다/복사한다" 같은 비유를 원인처럼 쓰지 않고, 칸에 담기는 것은 문자열이 아니라 매치 범위라는 것은 simplifications에 둔다(결과 배열을 만들 때 범위로 문자열을 꺼낸다).
- 반복마다 지우는 규칙은 "최종 매치에 들어간 각 반복이 시작될 때"로 쓴다. 역참조 규칙은 "역참조에 닿은 시점에 그 그룹이 아직 값이 없으면"으로 쓴다.
- JSX의 백슬래시: 정리표 칸과 `{'…'}` 문자열에는 `\\`를 겹으로 쓰고 concept.test는 tagged-templates의 `unescapePairs` 방식으로 풀어 대조하며, build-output 테스트에서 렌더된 텍스트 `/(\w)+/`·`/(\w)\1/`를 단언한다. 큰따옴표 JSX 속성(PredictQuiz `explanation`, `question`)은 이스케이프를 풀지 않으므로 홑으로 쓴다. 표 안의 `|`는 그대로(마크다운 `\|` 금지).
- 출력: exec 결과 배열은 `JSON.stringify`(undefined가 null로 보이므로 undefined 여부는 `=== undefined`로 따로 출력), 값 비교는 원시 값만.
- 정리표는 칸에 `<`를 쓰지 않는다(이름 있는 그룹 행은 표에 넣지 않고 예제 7과 본문으로 다룬다).
- 버린 대안: 시뮬레이터(사용자 결정), 탐색·중복 이름 그룹(사용자 결정), `match` 메서드로 출력(regexp-lastindex가 g 없는 match = exec 한 번이라 다뤘지만 exec로 통일하는 편이 명세 서술과 맞음).

## 4. 변경 파일
- 추가: `app/concepts/regexp-capture-groups/` — `meta.ts`, `content.mdx`, `route.tsx`, `concept.test.ts`, `examples/`(`numbering.js`, `non-capturing.js`, `repeat-last.js`, `not-participating.js`, `reset-each-repeat.js`, `backreference.js`, `named-groups.js`)
- 수정(연결): `regexp-lastindex/meta.ts:95`, `regexp-flags/meta.ts:96`, `string-replace-split/meta.ts:87`, `match-all/meta.ts:89` + 각 related. 그룹 부분만 새 페이지로 가리키고 나머지는 그대로. reviewedAt 그대로.
- 수정(순위·등록): `app/lib/concepts.test.ts`(90→91), `ConceptPager.test.tsx`, `tests/e2e/{navigation,a11y,responsive}.spec.ts`, `tests/e2e/helpers.ts`, `tests/build/build-output.test.ts`, `docs/content-guide.md`
- 계획 문서: `.claude/plans/regexp-capture-groups.md`. 로드맵 7은 finalize 때.

## 5. 위험 요소
- 번호 규칙 일반화("괄호 순서") → (?:), 탐색, 수정자 괄호가 반례 → "캡처 그룹의 여는 괄호"로 쓰고 예제 2 셋째 줄 `/(?:a)(b)/`로 보이고 simplifications에 나머지 괄호를 밝힌다.
- "반복한 그룹은 마지막 반복의 값"을 "마지막으로 매치한 값"으로 쓰면 예제 5(마지막 반복에서 참여 안 하면 undefined)와 모순 → "마지막 반복에서의 값(그 반복에서 참여하지 않았으면 undefined)"로 쓴다. 제목의 "마지막 값"도 본문 첫 절에서 이 뜻으로 밝힌다.
- 역참조 일반화("같은 문자열과 매치") → 참여하지 않은 그룹이면 빈 문자열처럼 통과(예제 6 둘째 줄), i 플래그면 대소문자 무시 비교(Canonicalize) → i 플래그 역참조는 simplifications.
- 결과 배열의 undefined를 "구멍"으로 오해 → `1 in m` true로 보임(예제 4).
- groups 일반화 → 이름 있는 그룹이 없으면 undefined, 있으면 프로토타입 null(예제 7).
- 뒤 순서 개념: `$n`·matchAll은 링크만(string-replace-split, match-all). JSON.stringify의 null 변환은 JSON 개념으로 링크(json 420)하되 배열 요소 자리로 한정. getPrototypeOf는 prototype-chain(170).
- 표 칸 `<` 금지, MDX `{`, 첫 줄 백틱 금지, 명세 절 번호 금지, 정규식 백슬래시가 도구 입력에서 풀리는 함정(예제는 scratchpad 원본 `cmp`). `(?<y>…)`·`\k<ch>`는 본문에서 반드시 백틱 안에, 제목과 결과 표의 예제 이름 칸에는 `<`를 쓰지 않는다(normalizeCell이 `<…>`를 지움).
- JSX 문자열의 백슬래시가 풀려 화면에 `/(w)+/`가 보이는데 테스트는 통과하는 경우 → 겹백슬래시 + unescapePairs 대조 + build-output 렌더 텍스트 단언(작업 순서 2·5).
- 부록 B 반례(`\2` 8진 이스케이프, 그룹 없는 `\k<x>`) → 역참조를 "n이 캡처 그룹 수 이하일 때"로 한정하고 simplifications 1에 부록 B 문법 제외를 밝힌다.
- 흔한 오해 4("참여하지 않은 그룹은 빈 문자열")가 string-replace-split의 `$n`(참여 안 한 그룹은 빈 문자열로 치환) 서술과 충돌해 보이는 것 → "exec 결과 배열에서는"으로 한정하고 치환은 그 개념으로 링크.
- 순위 테스트: 56번째 이후 +1, total 90→91, '객체' 검색 결과에 새 페이지가 들어가지 않도록 title·summary·tags에 '객체'를 쓰지 않는다(들어가면 개수 단언도 바뀜) → navigation e2e로 확인.

## 6. 검증 방법
- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build`
- e2e: `npx playwright test tests/e2e/navigation.spec.ts && npx playwright test -g "regexp-capture-groups|정규식 캡처 그룹|홈 학습 순서 보기"`
- 브라우저(dev 재시작): 56 / 91·이전 tagged-templates·다음 string-replace-split, region 2개, 퀴즈 7개와 오답 피드백, 375px 가로 스크롤 없음, 콘솔 오류 0

## 7. 미확정 사항
- 없음

## 8. 작업 순서

### 1. 예제·meta·route
- 예제 7개(scratchpad `rcg/ex/` 원본 그대로, sloppy·strict 출력 같음):
  1. `numbering.js` → `["12-345","12-345","12","345"] 4`
     ```js
     const m = /((\d+)-(\d+))/.exec('tel 12-345');
     console.log(JSON.stringify(m), m.length);
     ```
  2. `non-capturing.js` → `["abab"]` / `["abab","ab"]` / `["ab","b"]`
     ```js
     console.log(JSON.stringify(/(?:ab)+/.exec('abab')));
     console.log(JSON.stringify(/(ab)+/.exec('abab')));
     console.log(JSON.stringify(/(?:a)(b)/.exec('ab')));
     ```
  3. `repeat-last.js` → `["abc","c"]` / `["1-2-3-","3"]`
     ```js
     console.log(JSON.stringify(/(\w)+/.exec('abc')));
     console.log(JSON.stringify(/(?:(\d)-)+/.exec('1-2-3-')));
     ```
  4. `not-participating.js` → `3 true b true` / `2 true`
     ```js
     const m = /(a)|(b)/.exec('b');
     console.log(m.length, m[1] === undefined, m[2], 1 in m);
     const q = /(x)?y/.exec('y');
     console.log(q.length, q[1] === undefined);
     ```
  5. `reset-each-repeat.js` → `ab true b` / `ab true`
     ```js
     const m = /(?:(a)|(b))+/.exec('ab');
     console.log(m[0], m[1] === undefined, m[2]);
     const n = /(?:(a)|b)+/.exec('ab');
     console.log(n[0], n[1] === undefined);
     ```
  6. `backreference.js` → `true false zz` / `bc true`
     ```js
     const twice = /(\w)\1/;
     console.log(twice.test('aa'), twice.test('ab'), twice.exec('xyzzy')[0]);
     const m = /(a)?b\1c/.exec('bc');
     console.log(m[0], m[1] === undefined);
     ```
  7. `named-groups.js` → `{"y":"2024","mo":"11"} 2024 true` / `zz z true undefined`
     ```js
     const m = /(?<y>\d+)-(?<mo>\d+)/.exec('2024-11');
     console.log(JSON.stringify(m.groups), m[1], m.groups.y === m[1]);
     const same = /(?<ch>\w)\k<ch>/.exec('xyzzy');
     console.log(same[0], same.groups.ch, Object.getPrototypeOf(m.groups) === null, typeof /(\d+)/.exec('7').groups);
     ```
- meta: slug `regexp-capture-groups`, title(요구사항), category `objects`, order 293, prerequisites(regexp-lastindex '정규 표현식의 g 플래그', regexp-flags '정규식 플래그' — 기존 label 표기 확인), related(regexp-lastindex, regexp-flags, string-replace-split, match-all, prototype-chain, json), tags(정규 표현식, 정규식, 캡처 그룹, 그룹, 역참조, 이름 있는 그룹, groups, exec, 수량자, RepeatMatcher, BackreferenceMatcher, CountLeftCapturingParensBefore, capture group, backreference — '객체' 금지), simplifications(아래), references(명세 Patterns 문법, CompileAtom, CountLeftCapturingParensBefore(앵커 `sec-countleftcapturingparensbefore` 존재 확인), CountLeftCapturingParensWithin, RepeatMatcher, BackreferenceMatcher, RegExpBuiltinExec, MDN en-US Groups and backreferences 등 — 존재 확인한 URL·앵커만), reviewedAt null.
- summary(144자, '객체' 없음): "정규식의 캡처 그룹은 여는 괄호 순서로 번호를 받고, 그룹마다 칸이 하나라 수량자로 반복하면 마지막 반복에서의 값만 남습니다. 매치에 참여하지 않은 그룹이 undefined가 되는 이유, 반복마다 안쪽 캡처를 지우는 규칙, 역참조와 이름 있는 그룹을 봅니다."
- goals(백틱 금지)
  1. 캡처 그룹의 번호가 캡처 그룹의 여는 괄호 순서로 정해지고 (?:)는 번호를 받지 않는다는 것을 설명할 수 있다.
  2. 그룹마다 캡처 칸이 하나라 수량자로 반복한 그룹에는 마지막 반복에서의 값만 남는다는 것과, 최종 매치에 들어간 반복이 시작될 때마다 그 안의 캡처를 지운다는 것을 예측할 수 있다.
  3. 매치에 참여하지 않은 그룹이 exec 결과에서 undefined라는 것과, 역참조가 아직 값이 없는 그룹을 가리키면 빈 문자열처럼 통과한다는 것을 예측할 수 있다.
  4. 이름 있는 그룹이 번호도 받고 프로토타입이 null인 groups에 이름으로도 담기며, 이름 있는 그룹이 없으면 groups가 undefined라는 것을 설명할 수 있다.
- simplifications 안
  1. 패턴 문법은 이 페이지가 정의한 그룹·`|`·`?`·`\w`·`\d`·역참조와 정규식 플래그 개념에서 본 문법만 쓴다. 전방·후방 탐색, 패턴 수정자, `*`·`{n,m}` 수량자, 그 밖의 이스케이프, u 플래그가 없는 패턴에 적용되는 부록 B의 웹 호환 문법(캡처 그룹 수보다 큰 `\n`이 8진 이스케이프가 되는 것 등)은 다루지 않는다. 탐색과 패턴 수정자의 괄호는 캡처 번호를 받지 않는다. `\w`는 i와 u(또는 v) 플래그를 함께 쓰면 범위가 달라진다.
  2. 같은 이름의 그룹을 `|`의 다른 갈래에 두는 기능(ES2025), i 플래그에서 역참조가 대소문자를 무시하고 비교하는 것, 역참조가 자기를 포함하는 그룹이나 뒤에 나오는 그룹을 가리키는 경우는 다루지 않는다(그 경우도 역참조 시점에 값이 없으면 빈 문자열처럼 통과한다).
  3. 매치는 한 위치에서 여러 갈래·반복 횟수를 시도하고 실패하면 되돌아가는(백트래킹) 과정으로 정해진다. 이 페이지는 그 과정을 설명하지 않고 최종 매치에서 캡처가 어떤 값이 되는지만 다룬다. 실패한 반복 시도는 캡처를 바꾸지 않으며, 위치를 옮기지 않는 반복은 실패로 처리되는 규칙도 다루지 않는다. 명세의 캡처 칸에는 문자열이 아니라 매치 범위(시작·끝 위치)가 담기고 결과 배열을 만들 때 문자열로 꺼낸다.
  4. 치환 문자열의 `$1`·`$<이름>`(참여하지 않은 그룹은 빈 문자열로 치환)과 치환 함수는 문자열 replace와 split 개념에서, matchAll의 매치 결과는 matchAll 개념에서 다룬다. d 플래그의 indices는 다루지 않는다(정규식 플래그 개념의 표에 한 줄로만 나온다).
  5. 결과 배열은 `JSON.stringify`로 출력하며 배열 요소 자리의 undefined는 null로 쓰인다(JSON 개념에서 다룸). 그래서 undefined인지는 `=== undefined`로 따로 출력한다. `Object.getPrototypeOf`는 프로토타입 체인 개념에서 본 것이다.
  6. 예제는 첫 줄에 `'use strict';`를 붙여도 출력이 같다. `console.log`는 호스트 API다. 명세 링크는 현재 초안을 가리킨다.
- 완료 조건: `npx vitest run tests/examples.test.ts -t "regexp-capture-groups"` 통과, 예제 7개가 scratchpad `rcg/ex/` 원본과 `cmp` 일치, summary 144자·'객체' 미포함.

### 2. content.mdx
- 구성: 도입(질문형: `/(\w)+/.exec('abc')`의 1번 그룹이 왜 `'abc'`나 `'a'`가 아니라 `'c'`인가) + `## 동작 원리` + `## 예제`(7개 + 퀴즈) + `## 결과와 이유`(결과 표 7행, 예제별 설명, 흔한 오해 4개).
- 동작 원리 h3
  1. 그룹과 이 페이지의 패턴 문법(`( )`, `|`, `?`, 플래그가 없을 때의 `\w`·`\d` 정의, exec 결과의 `[0]`·`index`는 regexp-lastindex 링크)
  2. 캡처 번호는 캡처 그룹의 여는 괄호 순서다(CompileAtom의 CountLeftCapturingParensBefore + 1, 감싸는 바깥 그룹이 앞 번호, 예제 1, 결과 배열의 `length`는 캡처 그룹 수 + 1, 이름 있는 그룹이 섞여도 같은 순서 — 확인용 코드)
  3. `(?: )`는 묶기만 하고 번호를 받지 않는다(예제 2)
  4. 그룹마다 캡처 칸이 하나라 수량자로 반복한 그룹에는 마지막 반복에서의 값이 남는다(그룹이 매치할 때마다 같은 칸을 새 범위로 바꿈, 예제 3)
  5. 매치에 참여하지 않은 그룹은 undefined다(결과 배열의 자기 프로퍼티, 예제 4)
  6. 최종 매치에 들어간 반복이 시작될 때마다 그 반복 안의 캡처를 지운다(RepeatMatcher가 사본에서 지움, 예제 5, 제목의 "마지막 값"의 정확한 뜻: 마지막 반복에서 참여하지 않으면 undefined, 실패한 반복 시도는 흔적을 남기지 않음 — 확인용 코드)
  7. 역참조 `\n`(n은 캡처 그룹 수 이하)은 그 시점에 캡처한 문자열과 같은 글자를 요구하고, 역참조에 닿은 시점에 그룹이 아직 값이 없으면 빈 문자열처럼 통과한다(BackreferenceMatcher, 예제 6)
  8. 이름 있는 그룹은 번호도 받고 groups에 이름으로도 담긴다(예제 7, groups의 프로토타입 null, 이름 있는 그룹이 없으면 groups가 undefined)
  9. 정리표 8×4(아래), region aria-label "캡처 그룹 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"
  10. 이 페이지가 다루지 않는 것
- 정리표(칸 문구 그대로, `<` 없음, 코드 칸은 기존 패턴)

  | 패턴 | 문자열 | exec 결과 | 이유 |
  | - | - | - | - |
  | /((a)(b))/ | 'ab' | ["ab","ab","a","b"] | 캡처 그룹의 여는 괄호 순서로 번호를 매긴다 |
  | /(?:a)(b)/ | 'ab' | ["ab","b"] | (?: )는 번호를 받지 않는다 |
  | /(\w)+/ | 'abc' | ["abc","c"] | 마지막 반복에서의 값이 남는다 |
  | /(a)|(b)/ | 'b' | ["b",undefined,"b"] | 참여하지 않은 갈래의 그룹은 undefined |
  | /(a)?b/ | 'b' | ["b",undefined] | 0번 반복한 그룹도 undefined |
  | /(?:(a)|b)+/ | 'ab' | ["ab",undefined] | 마지막 반복이 시작될 때 그 그룹을 지우고 참여하지 않았다 |
  | /(\w)\1/ | 'ab' | null | 역참조는 캡처한 문자열과 같은 글자를 요구한다 |
  | /(a)?b\1/ | 'b' | ["b",undefined] | 역참조 시점에 값이 없는 그룹이면 빈 문자열처럼 통과한다 |

  (위는 마크다운 표기다. JSX 칸에서는 `|`를 그대로 쓰고 백슬래시는 `{'/(\\w)+/'}`처럼 겹으로 쓴다. exec 결과 칸은 JSON이 아니라 undefined를 그대로 쓴 배열 표기. concept.test가 칸을 unescapePairs로 풀어 행마다 실행 대조)
- 퀴즈 7개: "예제 N의 전체 출력은 무엇일까요? (여러 줄은 ' / '로 이어 적었습니다.)"(오류로 멈추는 모델이 있는 예제 6만 오류 표기 문구 추가), 보기 = 정답 + 모델 2개(작업 순서 3에서 실행으로 확정, 아래는 손 계산), 정답 위치 [0,2,1,0,2,1,0]
  1. A 안쪽 그룹부터(닫는 괄호 순서) `["12-345","12","345","12-345"] 4`, B 바깥 그룹만 캡처 `["12-345","12-345"] 2`
  2. A (?:)도 캡처 `["abab","ab"] / ["abab","ab"] / ["ab","a","b"]`, B (?:)는 값 없이 번호만 차지 `["abab",null] / ["abab","ab"] / ["ab",null,"b"]`
  3. A 반복마다 쌓인다 `["abc","a","b","c"] / ["1-2-3-","1","2","3"]`, B 첫 반복 값이 남는다 `["abc","a"] / ["1-2-3-","1"]`
  4. A 참여하지 않은 그룹은 빠지고 번호가 당겨진다 `2 false undefined true / 1 true`, B 빈 문자열이 된다 `3 false b true / 2 false`
  5. A 한 번 캡처한 값은 다음 반복에서 참여하지 않아도 남는다 `ab false b / ab false`, B 첫 반복의 값만 남는다 `ab false undefined / ab false`
  6. A 역참조 자리에 그 그룹의 괄호 안 패턴을 그대로 쓴다(수량자는 옮기지 않음) → `true true xy` 뒤 둘째 정규식(`/(a)?bac/`)이 null이라 TypeError, B 값이 없는 그룹의 역참조는 매치에 실패 → `true false zz` 뒤 TypeError
  7. A 이름 있는 그룹은 번호를 받지 않는다 `{"y":"2024","mo":"11"} undefined false / zz z true undefined`, B groups는 Object.prototype을 프로토타입으로 갖는다(규칙 하나) `{"y":"2024","mo":"11"} 2024 true / zz z false undefined`
- 흔한 오해 4개(Callout 제목 백틱 금지)
  1. 괄호를 열 때마다 번호가 붙는다 → 캡처 그룹의 여는 괄호만(예제 2)
  2. 반복한 그룹에는 매치한 값이 모두 담긴다 → 마지막 반복의 값(예제 3)
  3. 한 번 캡처한 그룹은 끝까지 값을 가진다 → 반복마다 지움(예제 5)
  4. 매치에 참여하지 않은 그룹은 빈 문자열이다 → exec 결과 배열에서는 undefined, 역참조에서는 빈 문자열처럼 통과(예제 4·6). 치환 문자열의 `$n`이 빈 문자열로 바뀌는 것은 문자열 replace와 split 개념에서 다룬다고 한 구절 붙인다.
- 완료 조건: content-integrity·result-tables 통과, 일반화 금지어 grep("괄호마다", "모든 괄호", "항상", "마지막으로 매치한") 결과 검토 기록, 명세 대조 기록(CompileAtom·CountLeftCapturingParensBefore·RepeatMatcher·BackreferenceMatcher·RegExpBuiltinExec), dev 화면에서 정리표의 `\w`·`\1`이 그대로 보이는지 확인.

### 3. concept.test.ts
- 메타 단언(slug·order 293·category·reviewedAt null·예제 7개·summary ≤160·'객체' 미포함 `filterConcepts([concept], '객체')` = []), 틀린 모델 14개 실행 대조(퀴즈 오답·본문 "모델이라면" 문장, 정답과 다른 줄), 정리표 8행 실행 대조(tableBody), 본문 탐침(`1 in`·`Object.hasOwn` undefined 캡처, groups 프로토타입 null, 이름 없는 groups undefined, 이름 있는 그룹 섞인 번호 `/(?<x>a)(b)(?<y>c)/`, 탐색·수정자 괄호 번호 `/(?!x)(b)/`·`/(?i:a)(b)/`, 실패한 반복 `/(?:(a)|b)+/.exec('ac')`, 앞·자기 참조 `/\1(a)/`·`/(a\1)+/`, 부록 B `\2`·u SyntaxError), 'use strict' 접두 동일, 정리표 칸은 unescapePairs(tagged-templates 방식)로 풀어 대조.
- 완료 조건: `npx vitest run app/concepts/regexp-capture-groups` 통과, 퀴즈 7개 모두 오답 2개가 모델 실행 출력과 같다는 단언.

### 4. 기존 페이지 연결
- `regexp-lastindex/meta.ts:95`: "정규 표현식 패턴 문법과 d·v 플래그는 다루지 않고," → "정규 표현식 패턴 문법 중 그룹은 정규식 캡처 그룹 개념에서 다루고 나머지 패턴 문법과 d·v 플래그는 다루지 않으며,"(문장 흐름에 맞게)
- `regexp-flags/meta.ts:96`: "…수량자 +만 쓰고 그 밖의 문법은 다루지 않습니다." → "…수량자 +만 쓰고, 그룹은 정규식 캡처 그룹 개념에서 다루며 그 밖의 문법은 다루지 않습니다."
- `string-replace-split/meta.ts:87`: "정규 표현식의 패턴 문법(\\d, [0-9], 그룹 문법 등)은 다루지 않습니다." → "정규 표현식의 그룹 문법은 정규식 캡처 그룹 개념에서 다루고, 그 밖의 패턴 문법(\\d, [0-9] 등)은 다루지 않습니다."(새 페이지는 `\d`를 예제용으로 한 줄 정의할 뿐이라 다룬다고 보지 않고 "다루지 않음"에 남긴다)
- `match-all/meta.ts:89`: "(예제의 [0-9], (?=[0-9]), (?:), 캡처 그룹과 이름 있는 그룹 문법)은 다루지 않습니다." → "중 (?:), 캡처 그룹과 이름 있는 그룹 문법은 정규식 캡처 그룹 개념에서 다루고, [0-9]와 (?=[0-9])는 다루지 않습니다."
- 각 related에 `regexp-capture-groups`. reviewedAt 그대로.
- 완료 조건: content-integrity 통과, 바꾼 문장과 새 페이지 절 대조표 기록.

### 5. 순위·등록
- concepts.test(91), ConceptPager(1 / 91, 91 / 91), helpers(`REGEXP_CAPTURE_GROUPS_PATH`), navigation(카드 91, 마지막 91번째, 56 이상 position +1, '객체' 순위 배열의 56 이상 +1(새 페이지는 '객체' 검색에 없음), 새 pager 블록 56 / 91(이전 /concepts/tagged-templates, 다음 /concepts/string-replace-split), tagged-templates 블록 다음 href·string-replace-split 블록 이전 href 갱신, "/ 90" → "/ 91"), a11y(`개념 페이지: 정규식 캡처 그룹`), responsive(새 경로 가로 스크롤, 홈 91), build-output(region 2개, details 7개 이상, 정답 7개), content-guide 경로 목록.
- 완료 조건: npm test·test:build·navigation e2e·`-g` e2e 통과.

### 6. 전체 검증과 브라우저 확인
- 대상: 전체
- 완료 조건: 6. 검증 방법의 명령 전부 통과, 브라우저(dev 재시작) 56 / 91·이전 tagged-templates·다음 string-replace-split, region 2개, 정리표의 `\w`·`\1`이 화면에 그대로 보임, 퀴즈 7개와 오답 피드백, 375px 가로 스크롤 없음, 콘솔 오류 0을 "구현 진행"에 기록.

## 변경 이력
- 2026-12-02 (계획 검토 Architect·Critic): 캡처 번호 근거를 CompileAtom의 CountLeftCapturingParensBefore + 1로 정정, "마지막 값만 남는" 원인(그룹마다 칸 하나 + 매치마다 같은 칸을 새 범위로) 추가, 반복마다 지우는 범위를 최종 매치의 반복으로·역참조 규칙을 역참조 시점으로 한정, JSX 백슬래시 처리(겹백슬래시 + unescapePairs + build-output 렌더 단언), 부록 B 제외와 역참조 번호 조건, `*` 정의 제거, 예제 1의 `m.index` 제거, 퀴즈 6·7 모델을 규칙 하나로 확정, summary·goals 문구 확정, string-replace-split 연결 문장 확정, 흔한 오해 4 한정, MDN en-US, d 플래그 문구, 탐침 추가 — 영향 단계 1~6

- 2026-12-02 (Opus 명세 리뷰 High 2): "그룹이 매치할 때마다 같은 칸을 새 범위로 바꾼다"를 명세 모델(CompileAtom의 그룹 matcher도 캡처 목록 사본에 자기 칸을 둔 새 상태로 매치를 이어 감, 최종 매치가 된 경로의 값만 남음)로 고치고, "매치하지 않으므로 비어 있다"를 "최종 매치에서 그 그룹을 지나지 않았으므로"로 한정(반례 `/(a)?ab/`·`/(a)x|ab/` → 1번 undefined, `/(\w)+c/.exec('abc')` → `'b'`), `/(a\1)+/`의 원인에 반복 시작 시 지우기를 추가. Medium·Low: simplifications와 본문(앞·자기 참조) 모순 해소, build-output 백슬래시 단언을 표 칸 HTML로 좁힘, `\n`의 n은 1 이상, `1 in m`을 자기 프로퍼티 증거로 쓰지 않음, `\w` i+u 탐침, 수정자 탐침 건너뛰기를 드러나게, regexp-lastindex·regexp-flags 연결 문구를 "캡처 그룹·(?:)·이름 있는 그룹"으로 좁힘, 부록 B로 파싱되어도 결과가 같다는 구절 — 영향 단계 2·3·4·5

- 2026-12-02 (사용자 외부 검토 6건, 모두 낮음): 역참조 절 "두 경우"를 셋째 경우(같은 반복 안에서 앞 반복이 캡처한 그룹을 가리킴, `/(?:(a)|b\1)+/.exec('aba')` → `["aba","a"]`)까지 넓힘, `\d`의 밑줄 오기와 "플래그가 없을 때" 한정어 제거(`\d`는 플래그와 무관하게 0~9), `?`·`+`는 더 많이 반복하는 쪽을 먼저 시도한다는 정의 추가(`+?`·`??`는 다루지 않음), 명세 노트 확인용 코드의 `*` 예외 표기, 단순화 절의 빈 반복 규칙(최소 반복 횟수를 채운 뒤에만 실패)·문장 분리·"u·v 플래그가 없어" — 영향 단계 2·3

- 2026-12-02 (사용자 재검토 4건): 셋째 역참조 경우의 확인용 코드를 'aba'(지우지 않는 모델과 구별 안 됨)에서 'abba'(실제 ["abba","a"], 지우지 않는 모델 ["a","a"])로 바꾸고 반사실 문장 수정, 문법 문장을 예제와 정리표는 플래그 없이 아래 문법만·확인용 코드 몇 개는 예외(*, +?, 플래그)로, 명세 노트 확인용 코드 문장 복구, simplifications 역참조 항목에 셋째 경우 추가 — 영향 단계 2·3

## 구현 진행

- baseline (2026-12-02, `e37a406`): lint·format:check·typecheck 통과, npm test 204 파일 7550개 통과. test:build·e2e는 e37a406 커밋 때 통과(705개, e2e 24개).
- 보조 스킬: ponytail(이 세션에서 로드됨). RBP·composition 규칙 없음(route.tsx는 기존 얇은 모듈, 컴포넌트 구조 결정 없음).
- 단계 1~3(새 폴더)과 4~5(연결·순위)를 파일이 겹치지 않게 Sonnet 2개에 병렬로 맡긴다.
- [x] 1. 예제·meta·route — 예제 7개 scratchpad 원본과 `cmp` 일치, summary 144자·'객체' 없음, references 명세 앵커 7개·MDN en-US 5개 존재 확인(Sonnet curl)
- [x] 2. content.mdx — h3 10개, 정리표 8×4(겹백슬래시), 퀴즈 7개, 흔한 오해 4개. 명세 대조(CompileAtom·CountLeftCapturingParensBefore/Within·RepeatMatcher·BackreferenceMatcher·RegExpBuiltinExec) Sonnet 수행, 금지어 grep 0건. 메인 검토로 확인용 코드의 "아라비아 숫자 '٣'"를 "아랍 문자의 숫자"로 수정(한국어 "아라비아 숫자"는 0~9를 뜻해 오해 소지)
- [x] 3. concept.test.ts — 76개, 모델 14개 실제 출력이 계획 손 계산과 모두 일치, 정리표·결과 표 unescapePairs 대조, 탐침(이름 섞인 번호, 탐색·수정자 괄호, 실패한 반복, 앞·자기 참조, 부록 B, groups 자기 프로퍼티)
- [x] 4. 연결 — 4곳 문장 diff 확인(match-all은 "예제의"를 원문에서 유지), related 추가, reviewedAt 변경 없음. 대조: regexp-lastindex·regexp-flags·string-replace-split의 "그룹" → 동작 원리 h3 전체 / match-all의 (?:)·캡처·이름 있는 그룹 → h3 3·2·8. `regexp-flags/concept.test.ts`의 related 전체 비교 단언이 새 slug로 실패해 단언에 `regexp-capture-groups` 추가(계획 범위 밖이었던 짝 테스트)
- [x] 5. 순위·등록 — '객체' 순위 배열 [..,47,60,61,62,64,65,76,77,85,88](24개 유지), 이웃 href·56 / 91 블록
- [x] 6. 전체 검증 — lint·format:check·typecheck 통과, npm test 205 파일 중 regexp-flags 1건 실패 → 단언 수정 후 regexp-flags·새 개념 155개 통과, test:build 713개, navigation e2e 16개, `-g` e2e 8개 통과(브라우저 확인은 리뷰 후)
- 브라우저(dev 재시작): 56 / 91·이전 tagged-templates·다음 string-replace-split, region 2개, 정리표 코드 칸에 `/(\w)+/`·`/(\w)\1/`·`/(a)?b\1/`가 백슬래시 그대로 보임, 목록의 `\w`·`\d` 정의도 그대로, 퀴즈 7개·예제 6 오답 선택 후 "오답입니다. 정답은 2번" 피드백, 375px scrollWidth 375/375, 콘솔 오류 0
- 리뷰 1차(Opus 명세 리뷰, critical-code-review): High 2 수정, Medium 2·Low 6 중 7건 수정, Low 1 남김
  - High(수정): 캡처 칸을 "매치할 때마다 같은 칸을 바꾼다"는 시간 순서 모델 → CompileAtom의 그룹 matcher도 사본으로 이어 가고 최종 매치 경로의 값만 남는다로 수정, "매치하지 않으므로" → "최종 매치가 된 경로에서 지나지 않으므로", 반례 탐침 `/(\w)+c/`(b)·`/(a)?ab/`·`/(a)x|ab/`
  - High(수정): `/(a\1)+/`의 원인에 반복 시작 시 지우기 추가
  - Medium(수정): simplifications의 앞·자기 참조 문장과 본문 모순 해소, build-output 백슬래시 단언을 정리표 region의 code 칸으로 좁힘
  - Low(수정): `\n`의 n은 1 이상(`\0`은 NUL), 부록 B로 파싱되어도 결과가 같다는 구절, `1 in m`을 자기 프로퍼티 증거로 쓰지 않음, `\w` i+u 탐침, 수정자 탐침 `it.skipIf`로 건너뛰기 표시, regexp-lastindex·regexp-flags 연결 문구를 "캡처 그룹·(?:)·이름 있는 그룹"으로 좁힘
  - Low(남김): `concept.test.ts`의 중복 테스트(선택지 순서 전체 비교가 정답 위치·오답 집합 테스트를 포함, 행 4~6 탐침이 정리표 행 대조와 겹침, "모델은 14개" 메타 테스트) — 동작 영향 없음
  - 수정 후: lint·format:check·typecheck 통과, npm test 205 파일 7658개(건너뜀 0), test:build 713개, navigation e2e 16개, `-g` e2e 8개 통과
- 검수 가이드 `.claude/review/regexp-capture-groups-2026-12-02.md`
- 사용자 외부 검토 6건 반영(Sonnet 위임 후 메인 확인): 역참조 셋째 경우(`/(?:(a)|b\1)+/`), `\d` 밑줄 오기·한정어 제거, `?`·`+`의 많이 반복하는 쪽 먼저(`+?` 제외), `*` 예외 표기, 빈 반복 규칙 "최소 반복 횟수를 채운 뒤", 문장 분리, "u·v 플래그가 없어"(메인이 simplifications 1의 같은 조건 한 곳도 "u·v"로 맞춤). 재검증: lint·format:check·typecheck 통과, npm test 205 파일 7660개, test:build 713개, `-g` e2e 6개 통과
- 사용자 재검토 4건 반영(메인 직접 수정): 'abba' 확인용 코드와 지우지 않는 모델 대조 탐침(/(?:(a)|ba)+/ → ["a","a"]), 문법 예외 문장, 명세 노트 문장, simplifications 셋째 경우. 재검증: lint·format:check·typecheck 통과, npm test 205 파일 7660개, test:build 713개 통과
- 마무리(2026-12-02): 사용자 최종 승인, 사용자 결정으로 reviewedAt '2026-12-02' 기록(concept.test의 reviewedAt 단언도 같은 값으로)

## 구현 결과

### 계획 대비 실제 구현
- 계획대로 구현했다(order 293·56번째/91, 예제 7개·퀴즈 7개·결과 표 7행·정리표 8×4·흔한 오해 4개, 시뮬레이터 없음, 4개 페이지 연결).
- 달라진 점(변경 이력): Opus 리뷰로 캡처 칸을 "매치할 때마다 같은 칸을 바꾼다"(시간 순서 모델)에서 "그룹 matcher도 캡처 목록 사본으로 이어 가고 최종 매치 경로의 값만 남는다"로, "매치하지 않으므로"를 "최종 매치가 된 경로에서 지나지 않으므로"로 고치고 `/(a\1)+/`의 원인에 반복 시작 시 지우기를 더했다. 연결 문구는 "캡처 그룹·(?:)·이름 있는 그룹 문법"으로 좁혔다. 사용자 외부 검토 6건(역참조 셋째 경우, \d 정의, 수량자의 시도 순서, * 예외, 단순화 문구)과 재검토 4건(셋째 경우 확인용 코드를 'abba'로, 문법 예외 문장, 명세 노트 문장, simplifications)을 반영했다. 연결 작업 때문에 regexp-flags/concept.test.ts의 related 전체 비교 단언에 새 slug를 더했다.

### 코드 리뷰
- Opus 명세 리뷰 High 2·Medium 2·Low 5 수정, 사용자 외부 검토 6건·재검토 4건 반영.
- 남긴 Low 1건: concept.test.ts의 중복 테스트 일부(선택지 전체 비교, 행 4~6 탐침, 모델 수 메타 테스트). 확인 필요 1건: 패턴 수정자 탐침은 Node 22(engines 하한)에서 skipIf로 건너뛸 수 있다.

### 후속 작업
- [ ] string-replace-split 본문(`$n`·`(?<name>…)`), match-all 본문의 캡처 그룹 언급에서 이 페이지로 거는 링크(추가 개선 후보)
- [ ] concept.test.ts 중복 테스트 정리(선택)

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단
- [Claude 판단] 리뷰 High: "마지막 값만 남는" 원인을 시간 순서의 덮어쓰기가 아니라 상태마다 캡처 목록 사본을 가지고 최종 매치 경로의 상태만 결과가 되는 것으로 설명했다 — `/(\w)+c/.exec('abc')`의 1번이 'c'가 아니라 'b', `/(a)?ab/`의 1번이 undefined인 반례 때문이다(본문 "그룹마다 캡처 칸이 하나라…", "매치에 참여하지 않은 그룹은…").
- [Claude 판단] 계획 검토(Critic): 캡처 번호의 근거를 CountLeftCapturingParensWithin이 아니라 CompileAtom의 CountLeftCapturingParensBefore + 1로 잡았다 — Within은 결과 배열 길이(캡처 그룹 수 + 1)와 RepeatMatcher의 parenCount에 쓰인다.
- [Claude 판단] 계획 검토(Architect): 정리표 JSX 칸에 백슬래시를 겹으로 쓰고 concept.test에서 unescapePairs로 풀어 대조하며 build-output에서 정리표 region의 code 칸을 단언했다 — `'\w'`는 w로 풀리고 `'\1'`은 ESM에서 SyntaxError이며, 겹으로 쓰지 않으면 테스트는 통과하고 화면만 틀린다.
- [Claude 판단] 역참조 규칙을 "결과에서 undefined인 그룹"이 아니라 "역참조에 닿은 시점에 값이 없는 그룹"으로 한정했다 — 앞 참조 `/\1(a)/`, 자기 참조 `/(a\1)+/`, 같은 반복 안의 참조 `/(?:(a)|b\1)+/`에서 최종 결과엔 값이 있어도 통과한다.
- [무검토 승인] 퀴즈 오답 모델을 예제 원문 치환으로 실행해 정했고, 예제 6의 두 모델(괄호 안 패턴으로 치환, 값 없는 그룹의 역참조는 실패)은 모두 TypeError로 멈춘다.
- 전방·후방 탐색 제외, 중복 이름 그룹 제외, 표 + 퀴즈, 외부 검토 6건과 재검토 4건의 수정 방향(셋째 역참조 경우를 'abba'로 바꾼 것 포함), reviewedAt 기록은 사용자가 정했다.

#### 배경지식
- left-capturing parenthesis는 `Atom :: ( GroupSpecifier_opt Disjunction )`의 `(`뿐이다((?:)·탐색·패턴 수정자 괄호는 아님). 그룹의 번호는 그보다 왼쪽에 있는 left-capturing parenthesis 수(감싸는 그룹 포함) + 1이다.
- CompileAtom의 그룹 matcher는 그룹이 매치하면 캡처 목록 사본에 자기 칸(매치 범위)을 둔 새 상태로 매치를 이어 간다. RepeatMatcher는 반복을 한 번 더 시도할 때 사본에서 그 수량자 안의 캡처를 undefined로 둔다. 최종 매치가 된 경로의 상태만 결과가 되므로 버려진 반복·갈래 시도는 흔적을 남기지 않는다.
- BackreferenceMatcher는 그 시점의 캡처가 undefined이면 그대로 통과한다(빈 문자열처럼). `\n`은 n이 1 이상이고 캡처 그룹 수 이하일 때 역참조다(u·v 없는 패턴에서 그보다 크면 부록 B의 8진 이스케이프).
- RegExpBuiltinExec는 캡처를 CreateDataPropertyOrThrow로 넣어(undefined도 자기 프로퍼티) 결과 배열을 만들고, 이름 있는 그룹이 있으면 groups를 OrdinaryObjectCreate(null)로, 없으면 undefined로 둔다.
- `?`·`+`는 더 많이 반복하는 쪽을, `|`는 왼쪽 갈래를 먼저 시도한다.

#### 확인 질문
1. `/(\w)+/.exec('abc')`의 1번이 'c'인데 `/(\w)+c/.exec('abc')`의 1번은 왜 'b'일까?
   <details><summary>답</summary>상태마다 캡처 목록 사본을 가지고 최종 매치가 된 경로의 상태만 결과가 된다. `(\w)+`가 'a','b','c'를 모두 매치한 경로는 뒤의 c가 매치할 글자가 없어 버려지고, 'c'를 반복에 넣지 않은 경로가 최종 매치가 되므로 그 경로의 마지막 반복인 'b'가 남는다. "시간상 마지막 매치"가 아니라 "최종 매치 경로의 마지막 반복"이다(본문 "그룹마다 캡처 칸이 하나라…", 리뷰 High 1).</details>
2. 캡처 번호를 정하는 명세 연산은 CountLeftCapturingParensBefore일까 Within일까? 바깥 그룹이 안쪽 그룹보다 앞 번호인 이유는?
   <details><summary>답</summary>CompileAtom이 그룹마다 parenIndex = CountLeftCapturingParensBefore를 구하고 capability[parenIndex + 1]에 둔다. Before는 그 그룹의 여는 괄호보다 왼쪽에 있는 left-capturing parenthesis(감싸는 그룹 포함)를 세므로 여는 괄호 순서가 된다. Within은 결과 배열 길이(캡처 그룹 수 + 1)와 RepeatMatcher의 parenCount에 쓰인다(본문 "캡처 번호는…", 계획 변경 이력).</details>
3. `/(?:(a)|(b))+/.exec('ab')`에서 첫 반복에 'a'를 매치한 1번 그룹은 왜 undefined일까? 실패한 반복 시도도 캡처를 지울까?
   <details><summary>답</summary>둘째 반복이 시작될 때 RepeatMatcher가 사본에서 그 반복 안의 캡처(1·2번)를 undefined로 두고, 둘째 반복에서는 (b)만 매치해 1번이 비어 있다. 지우기는 사본에서 일어나므로 도중에 실패해 버려진 반복 시도는 흔적을 남기지 않는다(`/(?:(a)|b)+/.exec('ac')` → ["a","a"], 예제 5).</details>
4. `/(?:(a)|b\1)+/`의 셋째 경우를 'aba'가 아니라 'abba'로 보인 이유는?
   <details><summary>답</summary>'aba'에서는 반복 시작 시 지우지 않는 모델(\1이 'a'를 요구)도 둘째 반복이 'ba'를 한꺼번에 매치해 같은 ["aba","a"]가 나와 구별되지 않는다. 'abba'에서는 실제가 ["abba","a"](둘째·셋째 반복의 \1이 빈 문자열처럼 통과), 지우지 않는 모델이면 둘째 반복이 'b' 뒤에 'a'가 없어 실패해 ["a","a"]로 갈린다(재검토 1, concept.test 대조 탐침 /(?:(a)|ba)+/).</details>
5. 정리표 칸에 `{'/(\\w)+/'}`처럼 백슬래시를 겹으로 쓴 이유와, 겹으로 쓰지 않으면 무엇이 깨지고 무엇은 통과할까?
   <details><summary>답</summary>JSX 중괄호 안은 JS 문자열 리터럴이라 '\w'는 w로 풀려 화면에 /(w)+/가 보이고, '\1'은 ESM의 strict 8진 이스케이프라 SyntaxError다. tableBody는 원문을 디코드 없이 읽으므로 홑으로 쓰면 테스트는 통과하고 화면만 틀린다. 그래서 겹으로 쓰고 concept.test에서 unescapePairs로 풀며, build-output에서 정리표 region의 code 칸을 단언한다(계획 Architect HIGH).</details>
