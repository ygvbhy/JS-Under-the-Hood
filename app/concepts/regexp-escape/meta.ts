import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'regexp-escape',
  title: "RegExp.escape: RegExp.escape('a.b')는 왜 a까지 바꿔 \\x61\\.b일까",
  summary:
    'RegExp.escape는 문자열의 문법 글자가 글자로 읽히게 바꿉니다. 맨 앞 한 글자가 숫자나 영문자면 앞에 붙은 \\1이나 \\c와 이어지지 않게 \\x로 바꿉니다. 스페이스와 하이픈도 \\x로 바꿉니다. 결과에 수량자를 붙이려면 먼저 묶습니다.',
  category: 'objects',
  order: 298,
  tags: [
    'RegExp.escape',
    '정규식 이스케이프',
    '정규식',
    '특수 문자',
    'new RegExp',
    '역슬래시',
    'ES2025',
  ],
  goals: [
    '문자열을 그대로 넣어 만든 패턴이 글자 그대로와 다르게 읽히는 경우를 예측할 수 있다.',
    'RegExp.escape가 맨 앞 한 글자가 숫자나 영문자일 때 바꾸는 이유를 설명할 수 있다.',
    '문법 문자, 공백, 문장 부호 같은 글자 종류마다 RegExp.escape의 결과를 예측할 수 있다.',
    '바꾼 결과를 문자 클래스 안과 수량자 앞에 바르게 넣을 수 있다.',
    '문자열이 아닌 값을 넘기거나, 바뀐 결과를 다시 바꾸거나, replace의 바꿀 문자열에 쓸 때의 결과를 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
    { label: '정규식 플래그', slug: 'regexp-flags' },
    { label: '문자열 이스케이프', slug: 'string-escapes' },
  ],
  related: [
    'regexp-capture-groups',
    'regexp-flags',
    'regexp-word-boundary',
    'string-escapes',
    'string-replace-split',
    'match-all',
    'error-handling',
  ],
  examples: [
    {
      id: 'literal',
      file: 'literal.js',
      runtime: 'ecmascript',
      expectedOutput: ['true false', '\\x61\\.b true'],
    },
    {
      id: 'first-char',
      file: 'first-char.js',
      runtime: 'ecmascript',
      expectedOutput: ['false', 'true', '\\x310 \\x61b _a 한a'],
    },
    {
      id: 'punctuation',
      file: 'punctuation.js',
      runtime: 'ecmascript',
      expectedOutput: ['\\[x\\]\\x20\\x2d\\x20y\\/z', 'ok SyntaxError ok'],
    },
    {
      id: 'char-class',
      file: 'char-class.js',
      runtime: 'ecmascript',
      expectedOutput: ['1,+,1,-,9', '\\+-9 1,+,1,-,9', '\\+\\x2d9 +,-,9'],
    },
    {
      id: 'quantifier',
      file: 'quantifier.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true', 'true false'],
    },
    {
      id: 'limits',
      file: 'limits.js',
      runtime: 'ecmascript',
      expectedOutput: ['\\x35 TypeError TypeError', '\\. \\\\\\. false true', '\\$\\x26'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. Node 22에는 RegExp.escape가 없습니다.",
    'u·v 플래그가 없는 패턴의 결과는 부록 B의 웹 호환 문법을 구현한 엔진을 기준으로 합니다. 이 문법은 호스트가 웹 브라우저이면 필수이고 그 밖에서는 선택이며, Node 24는 구현합니다. 이 문법에 기대는 곳은 u 없이 쓴 (a)\\10(예제 2의 첫 줄과 직접 만든 함수를 비교한 문장), 본문의 \\01, \\c 뒤에 바꾼 결과를 붙인 \\c\\x41뿐이고, 이 문법이 없으면 이 패턴들은 SyntaxError입니다.',
    'u·v 플래그가 없는 패턴에서 U+FFFF보다 큰 글자는 코드 유닛 두 개로 읽혀, 뒤에 붙인 수량자는 뒤쪽 코드 유닛 하나에만 붙고 문자 클래스는 코드 유닛 하나하나에 매치합니다.',
    'RegExp.escape는 ES2025에 추가되었습니다. 명세 링크는 현재 초안을 가리키며, RegExp.escape와 EncodeForRegExpEscape의 단계는 ES2025·ES2026판과 같습니다(매개변수 이름만 다릅니다).',
    '오래된 환경을 위한 대체 코드, 정규식 서비스 거부 공격(ReDoS), 다른 언어의 비슷한 함수, 짝 없는 서로게이트를 이어 붙인 경우, v 플래그 집합 문법의 상세, RegExp.prototype.source가 쓰는 EscapeRegExpPattern은 다루지 않습니다.',
    'match의 결과 배열은 String(...)으로 감싸 출력했습니다.',
    '예제의 try…catch는 오류 이름을 보이려는 용도이며 try/catch/finally 개념에서 다룹니다. matchAll은 matchAll 개념에서 다룹니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — RegExp.escape', url: `${SPEC}sec-regexp.escape` },
    {
      label: 'ECMAScript 명세 — EncodeForRegExpEscape',
      url: `${SPEC}sec-encodeforregexpescape`,
    },
    { label: 'ECMAScript 명세 — 정규식 패턴 문법', url: `${SPEC}sec-patterns` },
    {
      label: 'ECMAScript 명세 — 부록 B 정규식 패턴 문법',
      url: `${SPEC}sec-regular-expressions-patterns`,
    },
    {
      label: 'MDN — RegExp.escape() (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/escape',
    },
    {
      label: 'TC39 제안 — RegExp Escaping (영문)',
      url: 'https://github.com/tc39/proposal-regex-escaping',
    },
  ],
  reviewedAt: '2026-12-24',
} satisfies ConceptMeta
