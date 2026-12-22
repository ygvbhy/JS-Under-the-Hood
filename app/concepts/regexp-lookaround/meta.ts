import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'regexp-lookaround',
  title: "정규식 전방·후방 탐색: (?<=(\\d+)(\\d+))$는 왜 '1053'에서 그룹이 '1'과 '053'일까",
  summary:
    '(?=X)·(?!X)·(?<=X)·(?<!X)는 그 자리에서 X가 매치되는지만 확인하고 글자를 소비하지 않습니다. 부정 탐색 안의 그룹은 undefined이고, 탐색 안으로는 되돌아가지 않으며, 후방 탐색 안은 이어진 부분을 오른쪽부터 매치해 그룹이 나눠 가지는 글자가 달라집니다.',
  category: 'objects',
  order: 296,
  tags: [
    '전방 탐색',
    '후방 탐색',
    'lookahead',
    'lookbehind',
    '정규식',
    '캡처 그룹',
    '역참조',
    '폭이 0인 매치',
  ],
  goals: [
    '탐색이 그 자리에서 조건만 확인하고 글자를 소비하지 않아 빈 문자열과 매치한다는 것을 설명할 수 있다.',
    '부정 탐색 안의 그룹은 번호를 받지만, 안쪽이 글자를 잡았다가 실패해도 값은 undefined라는 것을 예측할 수 있다.',
    '탐색은 처음 성공한 결과만 쓰고 안으로 되돌아가지 않아 같은 모양의 보통 그룹과 결과가 다를 수 있고, 탐색 안의 그룹은 바깥에서 역참조할 수 있다는 것을 설명할 수 있다.',
    '후방 탐색과 부정 후방 탐색이 매치 위치의 왼쪽(이전 글자)을 확인한다는 것을 예측할 수 있다.',
    '후방 탐색 안이 이어진 부분을 오른쪽부터 매치하고 글자를 왼쪽으로 읽어, 그룹이 나눠 가지는 글자와 역참조 결과가 달라지는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
    { label: '게으른 수량자', slug: 'lazy-quantifiers' },
    { label: '정규식 플래그', slug: 'regexp-flags' },
  ],
  related: [
    'regexp-capture-groups',
    'lazy-quantifiers',
    'regexp-flags',
    'string-replace-split',
    'match-all',
    'array-join',
    'regexp-word-boundary',
  ],
  examples: [
    {
      id: 'zero-width',
      file: 'zero-width.js',
      runtime: 'ecmascript',
      expectedOutput: ['price #100 price #00', '[] 1'],
    },
    {
      id: 'negative',
      file: 'negative.js',
      runtime: 'ecmascript',
      expectedOutput: ['a [undefined] 2', 'a [a] 2'],
    },
    {
      id: 'no-backtrack',
      file: 'no-backtrack.js',
      runtime: 'ecmascript',
      expectedOutput: ['null 12x1,1 12x12,12'],
    },
    {
      id: 'lookbehind',
      file: 'lookbehind.js',
      runtime: 'ecmascript',
      expectedOutput: ['1,3 2', 'null null'],
    },
    {
      id: 'right-to-left',
      file: 'right-to-left.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 053 105 3', 'null b,a'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. null·undefined·빈 문자열이 섞인 결과는 String(...)이나 대괄호로 감싸 출력했습니다(String(배열)은 배열의 문자열 변환 개념에서 다룹니다).",
    '예제 패턴은 u·v 플래그가 없어 (?=·(?!가 부록 B의 웹 호환 문법으로 파싱되지만, 의미는 본문의 규칙과 같습니다(부록 B가 같은 규칙을 쓴다고 정합니다). 탐색에 수량자를 붙이는 것처럼 u·v 플래그가 없을 때만 허용되는 문법과 u·v 플래그에서 달라지는 점은 다루지 않습니다.',
    '"오른쪽부터"는 후방 탐색 안에서 이어진 부분의 순서와 글자를 읽는 방향에 대한 것입니다. | 갈래를 시도하는 순서는 방향과 상관없이 왼쪽 갈래부터이고, 후방 탐색 안에 넣은 전방 탐색은 여전히 오른쪽 글자를 확인합니다. 이 경우들은 예제로 보이지 않습니다.',
    '다루지 않는 것: ^·$ 같은 다른 위치 조건의 상세, 탐색 안의 플래그·패턴 수정자, d 플래그의 indices. 바꾸기 문자열의 $ 패턴은 문자열 replace와 split 개념에서 다룹니다(예제는 #를 씁니다). 되돌아감(백트래킹)과 수량자가 시도하는 순서는 게으른 수량자 개념에서, 역참조와 그룹 번호는 정규식 캡처 그룹 개념에서 다룹니다. \\b·\\B는 정규식 단어 경계 개념에서 다룹니다.',
    '명세 링크는 현재 초안을 가리키고, 규범 단계는 판마다 변수 이름이 달라 풀어 썼습니다. 영어 인용은 초안과 ES2026판에서 문장이 같은 NOTE(비규범 설명)만 쓰고, 그 내용의 규범 근거는 본문에 단계로 적었습니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — CompileAssertion', url: `${SPEC}sec-compileassertion` },
    { label: 'ECMAScript 명세 — CompileSubpattern', url: `${SPEC}sec-compilesubpattern` },
    { label: 'ECMAScript 명세 — MatchSequence', url: `${SPEC}sec-matchsequence` },
    {
      label: 'ECMAScript 명세 — CharacterSetMatcher',
      url: `${SPEC}sec-runtime-semantics-charactersetmatcher-abstract-operation`,
    },
    {
      label: 'ECMAScript 명세 — BackreferenceMatcher',
      url: `${SPEC}sec-backreference-matcher`,
    },
    {
      label: 'ECMAScript 명세 — 부록 B CompileAssertion',
      url: `${SPEC}sec-compileassertion-annexb`,
    },
    {
      label: 'MDN — Lookahead assertion (영문)',
      url: `${MDN}Regular_expressions/Lookahead_assertion`,
    },
    {
      label: 'MDN — Lookbehind assertion (영문)',
      url: `${MDN}Regular_expressions/Lookbehind_assertion`,
    },
  ],
  reviewedAt: '2026-12-14',
} satisfies ConceptMeta
