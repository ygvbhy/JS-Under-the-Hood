import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'string-escapes',
  title:
    "문자열 이스케이프: '\\101'은 왜 sloppy mode에서는 'A'이고 strict mode에서는 SyntaxError일까",
  summary:
    '문자열 리터럴의 이스케이프 시퀀스가 어떤 글자 값이 되는지, 레거시 8진수 이스케이프가 strict mode에서 SyntaxError인 이유, 태그 없는 템플릿이 sloppy mode에서도 거부하는 형태를 실행 결과로 확인합니다.',
  category: 'fundamentals',
  order: 178,
  tags: [
    '이스케이프 시퀀스',
    '문자열 리터럴',
    '레거시 8진수 이스케이프',
    'LegacyOctalEscapeSequence',
    '\\x',
    '\\u',
    '\\0',
    'strict mode',
    'SyntaxError',
    '템플릿 리터럴',
  ],
  goals: [
    '\\x41과 \\u{41}처럼 표기가 달라도 같은 코드 유닛이 되면 값이 같고, \\q처럼 특별한 뜻이 없는 글자 앞의 백슬래시는 값에 남지 않지만 x·u 앞의 백슬래시는 뒤의 16진수가 규칙에 맞지 않으면 SyntaxError이고 숫자 앞의 백슬래시는 NUL·레거시 8진수·\\8·\\9 규칙을 따른다는 것을 설명할 수 있다.',
    '레거시 8진수 이스케이프가 읽는 자릿수(첫 자리가 0~3일 때만 세 자리, 최대 \\377)와 \\0의 조건(뒤에 10진 숫자가 없을 때만), \\8·\\9의 값을 예측할 수 있다.',
    '따옴표 문자열의 \\101·\\00·\\08·\\8은 strict mode 코드에서 소스를 읽는 단계에서 SyntaxError이고 \\0·\\q는 아니라는 것과, 지시어보다 앞에 쓴 그런 문자열도 그 함수 코드가 strict이면 SyntaxError라는 것을 구별할 수 있다.',
    '따옴표 문자열의 \\x4와 \\u{110000}은 sloppy mode와 strict mode 모두에서 SyntaxError이고, 태그 없는 템플릿 리터럴은 sloppy mode에서도 \\101을 거부한다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '데이터 타입', slug: 'data-types' },
    { label: 'strict mode', slug: 'strict-mode' },
  ],
  related: [
    'data-types',
    'strict-mode',
    'number-string-conversion',
    'function-definitions',
    'string-utf16',
    'tagged-templates',
    'es-modules',
    'error-handling',
  ],
  examples: [
    {
      id: 'same-value',
      file: 'same-value.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true true true', 'true false true true', 'true true'],
    },
    {
      id: 'legacy-octal',
      file: 'legacy-octal.js',
      runtime: 'ecmascript',
      expectedOutput: ['A true true true', 'true false true'],
    },
    {
      id: 'strict-only',
      file: 'strict-only.js',
      runtime: 'ecmascript',
      expectedOutput: [
        "'\\101' ok SyntaxError",
        "'\\0' ok ok",
        "'\\00' ok SyntaxError",
        "'\\08' ok SyntaxError",
        "'\\8' ok SyntaxError",
        "'\\q' ok ok",
      ],
    },
    {
      id: 'directive-prologue',
      file: 'directive-prologue.js',
      runtime: 'ecmascript',
      expectedOutput: ['SyntaxError ok'],
    },
    {
      id: 'always-errors',
      file: 'always-errors.js',
      runtime: 'ecmascript',
      expectedOutput: [
        "'\\x4' SyntaxError SyntaxError",
        "'\\u{110000}' SyntaxError SyntaxError",
        '`\\101` SyntaxError SyntaxError',
        '`\\0` ok ok',
        '`\\q` ok ok',
      ],
    },
  ],
  simplifications: [
    "예제 2는 sloppy mode 스크립트를 전제합니다. \\101 같은 레거시 8진수 이스케이프와 \\8·\\9는 명세가 문자열 리터럴의 early error 절 노트에서 sloppy mode 코드의 Legacy 문법이라고 밝힌 형태이고, strict mode 코드와 ES 모듈(항상 strict mode)에서는 SyntaxError입니다. 그래서 예제 2를 strict mode 코드로 실행하면 아무것도 출력되지 않습니다. 나머지 예제는 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. ES 모듈은 ES 모듈 개념에서 다룹니다.",
    '예제 3·4·5는 Function 생성자로 본문을 컴파일해 SyntaxError 여부만 봅니다. 오류를 보이려고 try…catch와 e.name을 쓰며, 오류 처리는 try/catch/finally 개념에서 다룹니다. 이 페이지의 SyntaxError는 소스를 읽는(컴파일하는) 단계에서 정해지는 오류입니다.',
    '줄 잇기, 줄바꿈 문자, 템플릿의 CR·CRLF가 LF로 바뀌는 것은 데이터 타입 개념에서 보았습니다. U+FFFF를 넘는 코드 포인트가 코드 유닛 두 개가 되는 것은 문자열 길이와 UTF-16 개념에서, 태그드 템플릿의 cooked·raw 값은 태그드 템플릿 개념에서 다룹니다.',
    '식별자·정규식·JSON 문자열의 이스케이프는 다루지 않습니다.',
    '결과와 이유의 모델 가운데 예제 3~5의 모델은 엔진의 규칙을 바꿀 수 없어서, 문법 규칙을 그렇게 바꿨을 때의 결과를 규칙대로 계산한 값입니다. 엔진을 고쳐 실행한 값이 아닙니다.',
    '정리표의 칸은 예제와, 예제에 없어서 따로 실행한 확인용 코드로 확인한 값입니다.',
    '예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과입니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — String Literals',
      url: `${SPEC}sec-literals-string-literals`,
    },
    {
      label: 'ECMAScript 명세 — 문자열 리터럴의 Early Errors',
      url: `${SPEC}sec-string-literals-early-errors`,
    },
    {
      label: 'ECMAScript 명세 — SV(String Value)',
      url: `${SPEC}sec-static-semantics-sv`,
    },
    {
      label: 'ECMAScript 명세 — String Single Character Escape Sequences',
      url: `${SPEC}table-string-single-character-escape-sequences`,
    },
    {
      label: 'ECMAScript 명세 — Template Literal Lexical Components',
      url: `${SPEC}sec-template-literal-lexical-components`,
    },
    {
      label: 'ECMAScript 명세 — 템플릿 리터럴의 Early Errors',
      url: `${SPEC}sec-static-semantics-template-early-errors`,
    },
    { label: 'ECMAScript 명세 — Strict Mode Code', url: `${SPEC}sec-strict-mode-code` },
    {
      label: 'ECMAScript 명세 — Directive Prologues and the Use Strict Directive',
      url: `${SPEC}sec-directive-prologues-and-the-use-strict-directive`,
    },
    { label: 'MDN — Strict mode', url: `${MDN}Strict_mode` },
    {
      label: 'MDN — SyntaxError: "0"-prefixed octal literals and octal escape seq. are deprecated',
      url: `${MDN}Errors/Deprecated_octal_literal`,
    },
  ],
  reviewedAt: '2026-12-08',
} satisfies ConceptMeta
