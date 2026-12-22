import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/'

export const concept = {
  slug: 'regexp-flags',
  title: '정규식 플래그: .은 왜 줄바꿈과 매치되지 않을까',
  summary:
    '정규식의 .이 줄 끝 문자와 매치되지 않는 이유와 이를 바꾸는 s 플래그, m 플래그가 바꾸는 ^와 $, i 플래그의 대소문자 비교, u 플래그가 정하는 매치 단위, flags 문자열을 실행으로 확인합니다.',
  category: 'objects',
  order: 291,
  tags: [
    '정규 표현식',
    'RegExp',
    '플래그',
    'dotAll',
    'multiline',
    'ignoreCase',
    'unicode',
    'flags',
    '줄 끝 문자',
    '서로게이트 쌍',
    'case folding',
  ],
  goals: [
    '.이 줄 끝 문자 네 개를 뺀 문자와 매치하고 s 플래그가 켜는 dotAll이 그 제외를 없앤다는 것으로 줄바꿈 매치 결과를 설명할 수 있다.',
    'm 플래그가 ^와 $의 성공 위치만 바꾸고 .은 바꾸지 않는다는 것을 예측할 수 있다.',
    'i 플래그의 비교가 u 플래그 유무에 따라 toUppercase 기반 규칙과 simple case folding으로 나뉜다는 것을 설명할 수 있다.',
    'u 플래그가 패턴과 문자열을 코드 포인트 단위로 보게 해 .과 문자 클래스의 결과가 달라지고, flags 문자열이 정해진 순서로 만들어진다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '정규 표현식의 g 플래그', slug: 'regexp-lastindex' },
    { label: '문자열 길이와 UTF-16', slug: 'string-utf16' },
    { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
  ],
  related: [
    'regexp-lastindex',
    'string-utf16',
    'match-all',
    'string-replace-split',
    'property-attributes',
    'prototype-chain',
    'regexp-capture-groups',
    'regexp-word-boundary',
  ],
  examples: [
    {
      id: 'dot-line-terminator',
      file: 'dot-line-terminator.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true', 'false false false', 'true true'],
    },
    {
      id: 'anchors-multiline',
      file: 'anchors-multiline.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true false true', 'false false true', '["a","b","c"]'],
    },
    {
      id: 'ignore-case',
      file: 'ignore-case.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'false true true true',
        'false true k true',
        'false true S',
        'false false SS',
      ],
    },
    {
      id: 'unicode-dot',
      file: 'unicode-dot.js',
      runtime: 'ecmascript',
      expectedOutput: ['2 false true', 'true false', '1 2', 'true true', 'false 5'],
    },
    {
      id: 'unicode-class',
      file: 'unicode-class.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true', 'true true', 'false true false'],
    },
    {
      id: 'flags',
      file: 'flags.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'gimsuy a true false',
        'false function',
        'gsy',
        'ms SyntaxError SyntaxError',
      ],
    },
  ],
  simplifications: [
    "예제는 Node vm에서 strict mode가 아닌 스크립트로 실행했고 console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 모든 예제는 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. 실행 환경은 Node 하나이며 다른 엔진에서는 확인하지 않았습니다.",
    '예제 6은 오류를 보이려고 try…catch와 e.name을 쓰며, 오류 처리는 try/catch/finally 개념에서 다룹니다.',
    '패턴 문법은 ., ^, $, 문자 그대로의 글자, 16진수 네 자리로 쓰는 유니코드 이스케이프(예제 3 첫 줄), 문자 클래스 [ ], 수량자 +만 쓰고, 캡처 그룹·(?:)·이름 있는 그룹 문법은 정규식 캡처 그룹 개념에서 다루며 그 밖의 문법은 다루지 않습니다. 예제 3 첫 줄의 두 이스케이프 중 패턴 쪽은 정규식 패턴을 해석할 때, 문자열 쪽은 문자열 리터럴을 평가할 때 글자가 됩니다. 패턴의 일부에서 i·m·s를 켜고 끄는 패턴 수정자((?s:…) 등, ES2025)와 u 플래그가 없는 패턴에 적용되는 부록 B의 웹 호환 문법도 다루지 않습니다. 유니코드 속성 이스케이프 중 \\p{L}·\\p{M}·\\p{N}은 정규식 단어 경계 개념에서 다룹니다.',
    'g·y 플래그와 lastIndex는 정규 표현식의 g 플래그 개념에서 다루고, d·v 플래그는 플래그 표의 한 줄로만 다룹니다. u 플래그가 빈 매치 뒤의 다음 위치를 정하는 방식은 matchAll 개념에서 다룹니다.',
    'i 플래그의 비교 결과는 구현(엔진)이 따르는 유니코드 데이터 판에 따르며, 예제 3의 출력은 Node 24에서 확인한 것입니다. 명세가 정한 두 갈래는 언어별 조정이 없는 Unicode Default Case Conversion의 toUppercase와 CaseFolding.txt의 simple·common 매핑이므로 로캘에 따라 달라지지 않습니다. Canonicalize의 단계는 풀어 썼고 AllCharacters와 Canonicalize에서 v와 i를 함께 쓴 경우의 규칙은 다루지 않습니다.',
    'u 플래그의 한 칸은 코드 포인트이며 화면에 보이는 한 글자(자소 클러스터)가 아닙니다. 서로게이트 쌍과, ZWJ로 이은 이모지가 코드 포인트 여러 개라는 점은 문자열 길이와 UTF-16 개념에서 다루고, 자소 클러스터 분할은 다루지 않습니다. 짝 없는 서로게이트는 호스트마다 출력이 달라 불리언 결과로만 보입니다.',
    '명세 링크는 현재 초안을 가리킵니다. 영어 인용은 초안과 ES2026판에서 같은 문장만 쓰고 알고리즘 단계는 풀어 썼습니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — CompileAtom', url: `${SPEC}sec-compileatom` },
    { label: 'ECMAScript 명세 — AllCharacters', url: `${SPEC}sec-allcharacters` },
    { label: 'ECMAScript 명세 — CompileAssertion', url: `${SPEC}sec-compileassertion` },
    {
      label: 'ECMAScript 명세 — Canonicalize',
      url: `${SPEC}sec-runtime-semantics-canonicalize-ch`,
    },
    { label: 'ECMAScript 명세 — RegExpInitialize', url: `${SPEC}sec-regexpinitialize` },
    { label: 'ECMAScript 명세 — RegExpBuiltinExec', url: `${SPEC}sec-regexpbuiltinexec` },
    {
      label: 'ECMAScript 명세 — get RegExp.prototype.flags',
      url: `${SPEC}sec-get-regexp.prototype.flags`,
    },
    {
      label: 'ECMAScript 명세 — get RegExp.prototype.dotAll',
      url: `${SPEC}sec-get-regexp.prototype.dotAll`,
    },
    { label: 'ECMAScript 명세 — Line Terminators', url: `${SPEC}sec-line-terminators` },
    { label: 'MDN — 정규 표현식', url: `${MDN}Guide/Regular_expressions` },
    { label: 'MDN — RegExp.prototype.dotAll', url: `${MDN}Reference/Global_Objects/RegExp/dotAll` },
    {
      label: 'MDN — RegExp.prototype.multiline',
      url: `${MDN}Reference/Global_Objects/RegExp/multiline`,
    },
    {
      label: 'MDN — RegExp.prototype.ignoreCase',
      url: `${MDN}Reference/Global_Objects/RegExp/ignoreCase`,
    },
    {
      label: 'MDN — RegExp.prototype.unicode',
      url: `${MDN}Reference/Global_Objects/RegExp/unicode`,
    },
    { label: 'MDN — RegExp.prototype.flags', url: `${MDN}Reference/Global_Objects/RegExp/flags` },
  ],
  reviewedAt: '2026-11-30',
} satisfies ConceptMeta
