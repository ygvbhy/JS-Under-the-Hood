import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/'

export const concept = {
  slug: 'lazy-quantifiers',
  title: "게으른 수량자: /a+?b/는 왜 'aaab'에서 'ab'가 아니라 'aaab' 전체와 매치될까",
  summary:
    "최소 횟수를 채운 뒤 탐욕적 수량자는 한 번 더 반복을, 게으른 수량자는 이어지는 패턴을 먼저 시도하고 실패하면 다른 쪽을 시도합니다. 시작 위치 0을 먼저 시도하고 그 위치에서 반복을 늘려 가므로 /a+?b/는 'aaab' 전체와 매치됩니다.",
  category: 'fundamentals',
  order: 294,
  tags: [
    '수량자',
    '게으른 수량자',
    '탐욕적 수량자',
    '백트래킹',
    '+?',
    '{n,m}',
    '정규 표현식',
    'RepeatMatcher',
  ],
  goals: [
    '*, +, ?, {n}, {n,}, {n,m}의 반복 범위와 뒤에 ?를 붙인 게으른 수량자를 구별할 수 있다.',
    '탐욕적 수량자는 최소 횟수를 채운 뒤 한 번 더 반복을 먼저 시도하고, 반복하는 항목 안에 다른 선택지가 없으면 뒤 패턴이 실패할 때 한 번 덜 반복한 상태로 돌아가 다시 시도한다는 것을 시도 순서로 설명할 수 있다.',
    '게으른 수량자는 최소 횟수를 채운 뒤 이어지는 패턴을 먼저 시도하고, 실패하면 한 번 더 반복한다는 것을 설명할 수 있다.',
    "exec가 시작 위치 0부터 시도하고 실패할 때만 다음 위치로 옮긴다는 것과, 그 위치에서 게으른 수량자가 뒤 패턴이 실패할 때마다 한 번 더 반복한다는 것으로 /a+?b/가 'aaab' 전체와 매치되는 이유를 설명할 수 있다.",
    '같은 문자열에서 캡처 그룹이 나눠 가지는 글자가 수량자 종류에 따라 달라지고, 탐욕적·게으른 수량자의 전체 매치가 그 시작 위치에서 항상 가장 길거나 짧아지지는 않는다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
    { label: '정규식 플래그', slug: 'regexp-flags' },
    { label: '정규 표현식의 g 플래그', slug: 'regexp-lastindex' },
  ],
  related: [
    'regexp-capture-groups',
    'regexp-flags',
    'regexp-lastindex',
    'string-replace-split',
    'match-all',
    'regexp-lookaround',
  ],
  examples: [
    {
      id: 'greedy-lazy',
      file: 'greedy-lazy.js',
      runtime: 'ecmascript',
      expectedOutput: ['<a><b> <a>', 'a1b2b a1b'],
    },
    {
      id: 'give-back',
      file: 'give-back.js',
      runtime: 'ecmascript',
      expectedOutput: ['aaab aa', '12345 1234'],
    },
    {
      id: 'leftmost',
      file: 'leftmost.js',
      runtime: 'ecmascript',
      expectedOutput: ['0 [aaab]', '0 [] 1 [aaa]', '1 [a] 1 [a]'],
    },
    {
      id: 'quantifiers',
      file: 'quantifiers.js',
      runtime: 'ecmascript',
      expectedOutput: ['aa aaa aaaa', 'a aa []'],
    },
    {
      id: 'captures',
      file: 'captures.js',
      runtime: 'ecmascript',
      expectedOutput: ['abcabc abcab abc ab', '[aaa][] [a][aa]'],
    },
    {
      id: 'not-longest',
      file: 'not-longest.js',
      runtime: 'ecmascript',
      expectedOutput: ['[aa]', '[aab]', '[aabb]'],
    },
  ],
  simplifications: [
    '패턴 문법은 정규식 플래그·정규식 캡처 그룹 개념에서 본 문법과 이 페이지의 수량자만 씁니다. 패턴 수정자, u·v 플래그는 다루지 않고, 전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다. u·v 플래그가 없는 패턴에서 수량자 모양이 아닌 {는 부록 B의 웹 호환 문법에 따라 글자로 읽히며(예: /a{,3}/는 a{,3}과 매치), 이 페이지는 다루지 않습니다.',
    '시도 순서 표는 명세 RepeatMatcher가 정한 시도 순서를 예제 문자열에 적용해 그린 것입니다. 표의 각 행이 성공하는지 실패하는지는 실행으로 확인했지만 순서 자체는 명세가 정한 것이며, 엔진이 내부에서 이 순서대로 일한다는 뜻은 아닙니다. 실행 시간은 다루지 않습니다. |가 왼쪽 갈래를 먼저 시도하는 것은 정규식 캡처 그룹 개념에서 다루고, 갈래와 수량자가 섞였을 때의 시도 순서는 다루지 않습니다.',
    "반복하는 항목 안에 수량자나 갈래가 있으면 반복 횟수를 줄이기 전에 마지막 반복 안의 다른 선택지를 먼저 시도합니다(RepeatMatcher 알고리즘이 정하는 순서이며, 비규범 NOTE 2가 이를 풀어 설명합니다. 예: /(a+)+ab/.exec('aaab')는 전체 매치 aaab, 그룹 aa). 이 페이지는 이 경우를 다루지 않고, 예제는 항목 안에 다른 선택지가 없는 패턴만 씁니다.",
    '최소 횟수를 채운 뒤 위치를 옮기지 않는 반복을 실패로 처리하는 규칙(빈 반복 규칙)은 다루지 않습니다. 이 페이지 예제에서 수량자가 반복하는 항목(a, ., 숫자 하나, (ab))은 모두 빈 문자열과 매치하지 않으므로 이 규칙이 일어나지 않습니다.',
    'exec 결과의 index와 lastIndex에서 시작 위치가 정해지는 것은 정규 표현식의 g 플래그 개념에서 다룹니다.',
    "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — RepeatMatcher',
      url: `${SPEC}sec-runtime-semantics-repeatmatcher-abstract-operation`,
    },
    { label: 'ECMAScript 명세 — CompileQuantifier', url: `${SPEC}sec-compilequantifier` },
    { label: 'ECMAScript 명세 — Quantifier', url: `${SPEC}sec-quantifier` },
    { label: 'ECMAScript 명세 — RegExpBuiltinExec', url: `${SPEC}sec-regexpbuiltinexec` },
    {
      label: 'MDN — Quantifier (영문)',
      url: `${MDN}Reference/Regular_expressions/Quantifier`,
    },
    {
      label: 'MDN — Quantifiers (영문)',
      url: `${MDN}Guide/Regular_expressions/Quantifiers`,
    },
    {
      label: 'MDN — RegExp.prototype.exec() (영문)',
      url: `${MDN}Reference/Global_Objects/RegExp/exec`,
    },
  ],
  reviewedAt: '2026-12-11',
} satisfies ConceptMeta
