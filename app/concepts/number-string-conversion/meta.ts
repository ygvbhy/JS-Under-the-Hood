import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'number-string-conversion',
  title: "숫자와 문자열의 변환 규칙: Number('0x10')은 16인데 Number('-0x10')은 왜 NaN일까",
  summary:
    "문자열을 숫자로 읽는 문법에서 부호는 10진 표기에만 붙고, 숫자는 그 값으로 되돌아오는 자릿수가 가장 적은 숫자열로 쓰이다가 그 숫자열이 나타내는 값이 아주 크거나 작으면 지수 표기가 됩니다. 두 방향의 규칙과 -0이 '0'이 되는 이유를 봅니다.",
  category: 'fundamentals',
  order: 55,
  tags: [
    '숫자 변환',
    '문자열 변환',
    'Number()',
    'String()',
    'StringToNumber',
    'StringNumericLiteral',
    'Number::toString',
    '지수 표기',
    '16진수 문자열',
    '숫자 구분자',
    'Infinity',
    '레거시 8진수',
    '-0',
    '자릿수가 가장 적은 숫자열',
  ],
  goals: [
    '문자열이 숫자로 바뀔 때 앞뒤 공백, 부호, 0x 같은 접두사, 지수 표기, Infinity가 각각 어떻게 읽히고 문자열 전체가 문법에 맞지 않으면 NaN이 된다는 것을 예측할 수 있다.',
    "Number('-0x10')이 NaN이고 -Number('0x10')이 -16인 이유를 부호가 10진 표기에만 붙는 문법으로 설명할 수 있다.",
    '문자열의 숫자 문법이 소스 코드의 숫자 리터럴 문법과 다른 점(구분자, Infinity, 앞자리 0)을 구분할 수 있다.',
    "숫자가 문자열로 바뀔 때 그 값으로 되돌아오는 자릿수가 가장 적은 숫자열이 쓰이고, 그 숫자열이 나타내는 값이 10의 21제곱 이상이거나 10의 -6제곱 미만이면 지수 표기가 되며, -0은 '0'이 된다는 것을 예측할 수 있다.",
  ],
  prerequisites: [
    { label: '암묵적 타입 변환', slug: 'type-coercion' },
    { label: '숫자 타입', slug: 'number-type' },
    { label: '동등 비교', slug: 'equality-operators' },
  ],
  related: [
    'type-coercion',
    'number-type',
    'equality-operators',
    'property-keys',
    'strict-mode',
    'primitive-methods',
    'global-object',
    'number-pitfalls',
    'bigint',
    'to-primitive',
    'string-escapes',
  ],
  examples: [
    {
      id: 'hex-sign',
      file: 'hex-sign.js',
      runtime: 'ecmascript',
      expectedOutput: ['16 3 15', 'NaN NaN -16'],
    },
    {
      id: 'decimal',
      file: 'decimal.js',
      runtime: 'ecmascript',
      expectedOutput: ['-12.5 0.5 5', '1000 NaN NaN NaN'],
    },
    {
      id: 'literal-vs-string',
      file: 'literal-vs-string.js',
      runtime: 'ecmascript',
      expectedOutput: ['1000 NaN', 'Infinity -Infinity NaN'],
    },
    {
      id: 'legacy-octal',
      file: 'legacy-octal.js',
      runtime: 'ecmascript',
      expectedOutput: ['8 10 8 8'],
    },
    {
      id: 'exponent-boundary',
      file: 'exponent-boundary.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '"100000000000000000000" "1e+21" "1.2e+21"',
        '"0.00000123" "1e-7" "1.23e-7"',
      ],
    },
    {
      id: 'shortest',
      file: 'shortest.js',
      runtime: 'ecmascript',
      expectedOutput: ['"0.1" true', '"9223372036854776000" 808 true'],
    },
    {
      id: 'negative-zero',
      file: 'negative-zero.js',
      runtime: 'ecmascript',
      expectedOutput: ['"0" "0" "0"', 'true false'],
    },
  ],
  simplifications: [
    '문자열을 숫자로 읽는 규칙은 명세의 StringNumericLiteral 문법과 StringToNumber로, 숫자를 문자열로 쓰는 규칙은 Number::toString으로 설명하며 단계 번호는 쓰지 않습니다. 공백으로 읽는 글자의 전체 목록(WhiteSpace와 LineTerminator)은 다루지 않고 예제는 스페이스, 탭, 줄바꿈만 씁니다.',
    'Number::toString은 가장 작은 자릿수 k에서 조건을 만족하는 숫자열이 여럿일 때 마지막 자리를 하나로 정하지 않습니다(명세 Note 2는 값에 가까운 쪽을 권합니다). 이 페이지 예제와 표의 값은 후보가 하나인 값만 골랐습니다. "다시 숫자로 바꾸면 같은 값"이라는 관찰은 명세 Note 1이 -0을 빼고 적은 것입니다. Note 1 자체는 규범이 아니지만 Number::toString이 고르는 숫자열의 조건과 유효 숫자 20자리 이하 문자열의 변환 규칙에서 따라 나옵니다(Number 값의 그 숫자열은 17자리 이하). 이 페이지는 이를 예제 값과 확인용 표본에서 실행으로 확인합니다.',
    "예제 4는 sloppy mode 스크립트를 전제합니다. 010 같은 레거시 8진수 리터럴은 명세가 숫자 리터럴의 early error 절 노트에서 sloppy mode 코드의 Legacy 문법이라고 밝힌 형태이고, strict mode 코드와 ES 모듈(항상 strict)에서는 SyntaxError라 예제 4는 그대로 실행되지 않으며, strict mode는 strict mode 개념에서 다룹니다. 08·09처럼 8진수가 아닌 숫자가 섞인 형태는 다루지 않고, 문자열 안의 8진수 이스케이프는 문자열 이스케이프 개념에서 다룹니다. 나머지 예제는 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
    '10진 표기의 숫자 리터럴과 문자열은 유효 숫자가 20자리를 넘으면 반올림 방식이 구현에 따라 다를 수 있습니다(RoundMVResult). 0x·0b·0o 표기는 이 단계를 거치지 않습니다. 이 페이지의 10진 리터럴과 문자열은 모두 20자리 이하입니다.',
    '앞부분만 읽는 parseInt·parseFloat와 소스 코드의 Infinity가 전역 객체의 프로퍼티를 가리키는 식별자라는 것은 전역 객체 개념에서, 기수를 주는 toString(16)은 원시 값의 메서드 개념에서, toFixed·toPrecision·toExponential은 숫자의 함정 개념에서, BigInt와 문자열 사이의 변환은 BigInt 개념에서 다룹니다. 객체가 원시 값으로 바뀐 뒤 이 규칙이 적용되는 과정은 객체를 원시 값으로 개념에서, 숫자가 프로퍼티 키로 바뀌는 경우는 프로퍼티 키 개념에서 다룹니다.',
    'console.log는 호스트 API이고 문자열을 따옴표 없이 출력하며, Node는 -0을 -0으로 출력합니다. 그래서 문자열 결과는 JSON.stringify로 감싸고 -0은 Object.is로 확인합니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — 문자열 타입에 적용하는 ToNumber (StringNumericLiteral)',
      url: `${SPEC}sec-tonumber-applied-to-the-string-type`,
    },
    { label: 'ECMAScript 명세 — StringToNumber', url: `${SPEC}sec-stringtonumber` },
    {
      label: 'ECMAScript 명세 — StringNumericValue',
      url: `${SPEC}sec-runtime-semantics-stringnumericvalue`,
    },
    { label: 'ECMAScript 명세 — RoundMVResult', url: `${SPEC}sec-roundmvresult` },
    {
      label: 'ECMAScript 명세 — Number::toString',
      url: `${SPEC}sec-numeric-types-number-tostring`,
    },
    { label: 'ECMAScript 명세 — 숫자 리터럴', url: `${SPEC}sec-literals-numeric-literals` },
    {
      label: 'ECMAScript 명세 — 숫자 리터럴의 조기 오류',
      url: `${SPEC}sec-numeric-literals-early-errors`,
    },
    { label: 'ECMAScript 명세 — ToString', url: `${SPEC}sec-tostring` },
    {
      label: 'ECMAScript 명세 — Number 생성자',
      url: `${SPEC}sec-number-constructor-number-value`,
    },
    { label: 'ECMAScript 명세 — 단항 - 연산자', url: `${SPEC}sec-unary-minus-operator` },
    { label: 'MDN — Number', url: `${MDN}Global_Objects/Number` },
    { label: 'MDN — Infinity', url: `${MDN}Global_Objects/Infinity` },
    {
      label: 'MDN — 어휘 문법 (숫자 리터럴)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar#numeric_literals',
    },
  ],
  reviewedAt: '2026-12-03',
} satisfies ConceptMeta
