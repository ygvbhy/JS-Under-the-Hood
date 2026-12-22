import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'regexp-word-boundary',
  title: "정규식 단어 경계: /\\b한글\\b/는 왜 '한글 공부'에서 매치하지 않을까",
  summary:
    '\\b는 양옆 중 하나만 단어 문자인 위치입니다. 단어 문자는 영문자·숫자·밑줄이라 한글과 공백 사이에는 경계가 없고 u 플래그를 붙여도 같습니다. 한글까지 단어로 보려면 \\p{L}과 전방·후방 탐색으로 경계를 직접 씁니다.',
  category: 'objects',
  order: 297,
  tags: [
    '단어 경계',
    'word boundary',
    '\\b',
    '\\w',
    '유니코드 속성',
    '\\p{L}',
    '정규식',
    '백스페이스',
  ],
  goals: [
    '\\b가 보는 단어 문자가 영문자·숫자·밑줄이고, u 플래그만으로는 한글이 더해지지 않는다는 것을 설명할 수 있다.',
    '양옆 중 하나만 단어 문자인 위치가 경계라는 규칙으로 \\b와 \\B가 매치하는 위치를 예측할 수 있다.',
    '\\p{L}이 u나 v 플래그가 있을 때만 유니코드 속성 이스케이프로 읽힌다는 것을 설명할 수 있다.',
    '전방·후방 탐색과 \\p로 한글에도 통하는 경계를 직접 쓰고, 조사는 가려내지 못한다는 한계를 설명할 수 있다.',
    '문자 클래스와 문자열 안의 \\b가 백스페이스라는 것을 알고, 문자열로 패턴을 만들 때 역슬래시를 두 번 쓸 수 있다.',
  ],
  prerequisites: [
    { label: '정규식 전방·후방 탐색', slug: 'regexp-lookaround' },
    { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
    { label: '정규식 플래그', slug: 'regexp-flags' },
  ],
  related: [
    'regexp-lookaround',
    'regexp-capture-groups',
    'regexp-flags',
    'string-escapes',
    'string-utf16',
    'array-join',
  ],
  examples: [
    {
      id: 'ascii-only',
      file: 'ascii-only.js',
      runtime: 'ecmascript',
      expectedOutput: ['true false false', 'a,1,_'],
    },
    {
      id: 'mark-boundaries',
      file: 'mark-boundaries.js',
      runtime: 'ecmascript',
      expectedOutput: ['|cat|, |a_1|', '한글|a| 공부', '|한|글|'],
    },
    {
      id: 'around-ascii',
      file: 'around-ascii.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true false false', 'false true'],
    },
    {
      id: 'property-escape',
      file: 'property-escape.js',
      runtime: 'ecmascript',
      expectedOutput: ['p p,L,한글', 'p{L} false'],
    },
    {
      id: 'custom-boundary',
      file: 'custom-boundary.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '한글 한글날 옛한글 (한글) 한글은 한글2 한글_a',
        '# 한글날 옛한글 (#) 한글은 한글2 한글_a',
      ],
    },
    {
      id: 'backspace',
      file: 'backspace.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true true', 'false false true'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. match의 결과 배열은 String(...)으로 감싸 출력했습니다(String(배열)은 배열의 문자열 변환 개념에서 다룹니다).",
    'u·v 플래그가 없는 패턴의 결과는 부록 B의 웹 호환 문법을 구현한 엔진을 기준으로 합니다. 이 문법은 호스트가 웹 브라우저이면 필수이고 그 밖에서는 선택이며, Node 24는 구현합니다. 예제 4의 둘째 줄이 오류 없이 \\p를 글자 p로 읽는 것은 이 문법 때문이고, 이 문법이 없으면 u 없는 /\\p{L}/은 SyntaxError입니다. 이 문법에 기대는 곳은 예제 4의 둘째 줄과 본문에서 u·v 없이 쓴 \\p와 [\\B]뿐이고, u·v가 없는 나머지 패턴은 이 문법이 없어도 결과가 같습니다.',
    '단어 문자에 긴 s(U+017F)와 켈빈 기호(U+212A)가 더해지는 조건은 본문에서 플래그로만 설명합니다. u(또는 v) 패턴에서는 패턴 수정자 (?i:…)로 i를 켠 구간에도 두 글자가 더해지고, (?-i:…)로 끈 구간에는 더해지지 않습니다.',
    '유니코드 속성은 일반 범주의 값 L·M·N만 다룹니다. 일반 범주의 다른 값, 다른 속성, v 플래그의 집합 문법은 다루지 않습니다.',
    '예제와 설명의 é와 한글은 따로 밝힌 곳을 빼면 합쳐진 형태(NFC)입니다. NFD로 분해된 문자열이면 \\w가 é의 e를 찾고, 합쳐진 형태로 쓴 /한글/은 매치하지 않습니다. normalize는 문자열 길이와 UTF-16 개념에서 다룹니다.',
    '한국어의 형태소를 나누는 일, Intl.Segmenter, 자소 클러스터(화면에서 한 글자로 보이는 단위)는 다루지 않습니다.',
    '명세 링크는 현재 초안을 가리킵니다. 규범 단계의 매개변수 이름은 풀어 썼고, 이 페이지에서 쓰는 규칙은 ES2026판과 같습니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — CompileAssertion', url: `${SPEC}sec-compileassertion` },
    {
      label: 'ECMAScript 명세 — IsWordChar',
      url: `${SPEC}sec-runtime-semantics-iswordchar-abstract-operation`,
    },
    { label: 'ECMAScript 명세 — WordCharacters', url: `${SPEC}sec-wordcharacters` },
    { label: 'ECMAScript 명세 — CompileToCharSet', url: `${SPEC}sec-compiletocharset` },
    {
      label: 'ECMAScript 명세 — CharacterValue',
      url: `${SPEC}sec-patterns-static-semantics-character-value`,
    },
    {
      label: 'ECMAScript 명세 — 부록 B 정규식 패턴 문법',
      url: `${SPEC}sec-regular-expressions-patterns`,
    },
    {
      label: '유니코드 기술 표준 #18 — Compatibility Properties (영문)',
      url: 'https://www.unicode.org/reports/tr18/#Compatibility_Properties',
    },
    {
      label: 'MDN — Word boundary assertion (영문)',
      url: `${MDN}Regular_expressions/Word_boundary_assertion`,
    },
    {
      label: 'MDN — Unicode character class escape (영문)',
      url: `${MDN}Regular_expressions/Unicode_character_class_escape`,
    },
    {
      label: 'MDN — Character class escape (영문)',
      url: `${MDN}Regular_expressions/Character_class_escape`,
    },
  ],
  reviewedAt: '2026-12-22',
} satisfies ConceptMeta
