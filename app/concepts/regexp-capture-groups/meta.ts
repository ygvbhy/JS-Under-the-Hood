import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/multipage/text-processing.html#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/'

export const concept = {
  slug: 'regexp-capture-groups',
  title: '정규식 캡처 그룹: 반복한 그룹은 왜 마지막 값만 남을까',
  summary:
    '정규식의 캡처 그룹은 여는 괄호 순서로 번호를 받고, 그룹마다 칸이 하나라 수량자로 반복하면 마지막 반복에서의 값만 남습니다. 매치에 참여하지 않은 그룹이 undefined가 되는 이유, 반복마다 안쪽 캡처를 지우는 규칙, 역참조와 이름 있는 그룹을 봅니다.',
  category: 'objects',
  order: 293,
  tags: [
    '정규 표현식',
    '정규식',
    '캡처 그룹',
    '그룹',
    '역참조',
    '이름 있는 그룹',
    'groups',
    'exec',
    '수량자',
    'RepeatMatcher',
    'BackreferenceMatcher',
    'CountLeftCapturingParensBefore',
    'capture group',
    'backreference',
  ],
  goals: [
    '캡처 그룹의 번호가 캡처 그룹의 여는 괄호 순서로 정해지고 (?:)는 번호를 받지 않는다는 것을 설명할 수 있다.',
    '그룹마다 캡처 칸이 하나라 수량자로 반복한 그룹에는 마지막 반복에서의 값만 남는다는 것과, 최종 매치에 들어간 반복이 시작될 때마다 그 안의 캡처를 지운다는 것을 예측할 수 있다.',
    '매치에 참여하지 않은 그룹이 exec 결과에서 undefined라는 것과, 역참조가 아직 값이 없는 그룹을 가리키면 빈 문자열처럼 통과한다는 것을 예측할 수 있다.',
    '이름 있는 그룹이 번호도 받고 프로토타입이 null인 groups에 이름으로도 담기며, 이름 있는 그룹이 없으면 groups가 undefined라는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '정규 표현식의 g 플래그', slug: 'regexp-lastindex' },
    { label: '정규식 플래그', slug: 'regexp-flags' },
  ],
  related: [
    'regexp-lastindex',
    'regexp-flags',
    'string-replace-split',
    'match-all',
    'prototype-chain',
    'json',
    'lazy-quantifiers',
    'regexp-lookaround',
    'regexp-word-boundary',
  ],
  examples: [
    {
      id: 'numbering',
      file: 'numbering.js',
      runtime: 'ecmascript',
      expectedOutput: ['["12-345","12-345","12","345"] 4'],
    },
    {
      id: 'non-capturing',
      file: 'non-capturing.js',
      runtime: 'ecmascript',
      expectedOutput: ['["abab"]', '["abab","ab"]', '["ab","b"]'],
    },
    {
      id: 'repeat-last',
      file: 'repeat-last.js',
      runtime: 'ecmascript',
      expectedOutput: ['["abc","c"]', '["1-2-3-","3"]'],
    },
    {
      id: 'not-participating',
      file: 'not-participating.js',
      runtime: 'ecmascript',
      expectedOutput: ['3 true b true', '2 true'],
    },
    {
      id: 'reset-each-repeat',
      file: 'reset-each-repeat.js',
      runtime: 'ecmascript',
      expectedOutput: ['ab true b', 'ab true'],
    },
    {
      id: 'backreference',
      file: 'backreference.js',
      runtime: 'ecmascript',
      expectedOutput: ['true false zz', 'bc true'],
    },
    {
      id: 'named-groups',
      file: 'named-groups.js',
      runtime: 'ecmascript',
      expectedOutput: ['{"y":"2024","mo":"11"} 2024 true', 'zz z true undefined'],
    },
  ],
  simplifications: [
    '패턴 문법은 이 페이지가 정의한 그룹·|·?·\\w·\\d·역참조와 정규식 플래그 개념에서 본 문법만 씁니다. 패턴 수정자, 그 밖의 이스케이프, u·v 플래그가 없는 패턴에 적용되는 부록 B의 웹 호환 문법(캡처 그룹 수보다 큰 \\n이 8진 이스케이프가 되는 것 등)은 다루지 않습니다. 전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다. *·{n,m} 수량자와 +?·??는 게으른 수량자 개념에서 다룹니다. 이 페이지의 패턴은 u·v 플래그가 없어 부록 B의 웹 호환 문법으로 파싱되지만, 번호와 결과는 본문 문법으로 설명한 것과 같습니다. 탐색과 패턴 수정자 자체의 괄호는 캡처 번호를 받지 않습니다(그 안의 캡처 그룹은 받습니다). \\w는 i와 u(또는 v) 플래그를 함께 쓰면 범위가 달라지며, 정규식 단어 경계 개념에서 다룹니다.',
    '같은 이름의 그룹을 |의 다른 갈래에 두는 기능(ES2025), i 플래그에서 역참조가 대소문자를 무시하고 비교하는 것, 역참조가 자기를 포함하는 그룹, 뒤에 나오는 그룹, 같은 반복 안에서 앞 반복이 캡처한 그룹을 가리키는 경우는 과정을 자세히 다루지 않고 확인용 코드로만 보입니다.',
    '매치는 한 위치에서 여러 갈래와 반복 횟수를 시도하고 실패하면 되돌아가는(백트래킹) 과정으로 정해집니다. 이 페이지는 그 과정을 설명하지 않고(수량자가 반복 횟수를 시도하는 순서는 게으른 수량자 개념에서 다룹니다) 최종 매치에서 캡처가 어떤 값이 되는지만 다룹니다. 실패한 반복 시도가 캡처를 바꾸지 않는 것은 본문에서 확인용 코드로 보입니다. 다루지 않는 것은 갈래와 수량자가 섞였을 때의 시도 순서와, 최소 반복 횟수를 채운 뒤에는 위치를 옮기지 않는 반복을 실패로 처리하는 규칙입니다(예: /(a?)+/를 b에 적용하면 ["",""]입니다). 명세의 캡처 칸에는 문자열이 아니라 매치 범위(시작·끝 위치)가 담기고, 결과 배열을 만들 때 그 범위로 문자열을 꺼냅니다.',
    '치환 문자열의 $1·$<이름>(참여하지 않은 그룹은 빈 문자열로 치환)과 치환 함수는 문자열 replace와 split 개념에서, matchAll의 매치 결과는 matchAll 개념에서 다룹니다. d 플래그의 indices는 다루지 않습니다(정규식 플래그 개념의 표에 한 줄로만 나옵니다).',
    '결과 배열은 JSON.stringify로 출력하며 배열 요소 자리의 undefined는 null로 쓰입니다(JSON 개념에서 다룹니다). 그래서 undefined인지는 === undefined로 따로 출력합니다. Object.getPrototypeOf는 프로토타입 체인 개념에서 본 것입니다.',
    "예제는 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console.log는 호스트 API입니다. 명세 링크는 현재 초안을 가리킵니다.",
  ],
  references: [
    { label: 'ECMAScript 명세 — Patterns', url: `${SPEC}sec-patterns` },
    { label: 'ECMAScript 명세 — CompileAtom', url: `${SPEC}sec-compileatom` },
    {
      label: 'ECMAScript 명세 — CountLeftCapturingParensBefore',
      url: `${SPEC}sec-countleftcapturingparensbefore`,
    },
    {
      label: 'ECMAScript 명세 — CountLeftCapturingParensWithin',
      url: `${SPEC}sec-countleftcapturingparenswithin`,
    },
    {
      label: 'ECMAScript 명세 — RepeatMatcher',
      url: `${SPEC}sec-runtime-semantics-repeatmatcher-abstract-operation`,
    },
    { label: 'ECMAScript 명세 — BackreferenceMatcher', url: `${SPEC}sec-backreference-matcher` },
    { label: 'ECMAScript 명세 — RegExpBuiltinExec', url: `${SPEC}sec-regexpbuiltinexec` },
    {
      label: 'MDN — Groups and backreferences',
      url: `${MDN}Guide/Regular_expressions/Groups_and_backreferences`,
    },
    {
      label: 'MDN — Capturing group',
      url: `${MDN}Reference/Regular_expressions/Capturing_group`,
    },
    {
      label: 'MDN — Non-capturing group',
      url: `${MDN}Reference/Regular_expressions/Non-capturing_group`,
    },
    { label: 'MDN — Backreference', url: `${MDN}Reference/Regular_expressions/Backreference` },
    {
      label: 'MDN — Named capturing group',
      url: `${MDN}Reference/Regular_expressions/Named_capturing_group`,
    },
  ],
  reviewedAt: '2026-12-02',
} satisfies ConceptMeta
