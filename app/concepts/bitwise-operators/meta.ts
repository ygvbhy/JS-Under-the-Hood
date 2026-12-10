import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'
const MDN_EN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'bitwise-operators',
  title: '비트 연산자: x | 0은 왜 소수점을 버리고 2 ** 32 | 0은 왜 0일까',
  summary:
    '비트 연산자는 Number 피연산자를 ToInt32·ToUint32로 32비트 정수로 바꿔 계산합니다. x | 0이 소수 부분을 0 쪽으로 버리고 2 ** 32 | 0이 0인 이유, 시프트 횟수를 32로 나눈 나머지만 쓰는 규칙, &·^·|가 ===보다 늦게 묶이는 우선순위를 봅니다.',
  category: 'fundamentals',
  order: 77,
  tags: [
    '비트 연산자',
    'ToInt32',
    'ToUint32',
    '시프트',
    '2의 보수',
    '>>>',
    '32비트 정수',
    '우선순위',
  ],
  goals: [
    '&, |, ^, ~와 시프트 연산자가 ToNumeric으로 바꾼 값이 Number인 피연산자를 ToInt32로 32비트 정수로 바꾼 뒤 계산하고, >>>의 왼쪽 피연산자와 시프트 횟수는 ToUint32로 바꾼다는 것을 설명할 수 있다.',
    'x | 0과 ~~x가 소수 부분을 0 쪽으로 버리고 2의 32제곱으로 나눈 나머지를 부호 있는 32비트 범위로 맞춘 값이라는 것을 알고, Math.floor·Math.trunc와 결과가 달라지는 입력을 예측할 수 있다.',
    'NaN, Infinity, null, undefined가 0이 되고 문자열은 먼저 숫자로 바뀐다는 것을 예측할 수 있다.',
    '시프트 횟수는 32로 나눈 0 이상의 나머지만 쓰이고, >>는 맨 앞 비트를 채우고 >>>는 0을 채운다는 것을 비트열로 설명할 수 있다.',
    '&, ^, |는 ===보다 늦게 묶여 n & 1 === 0이 n & (1 === 0)으로 계산되지만 시프트는 ===보다 먼저 묶인다는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '연산자 우선순위와 평가 순서', slug: 'operator-precedence' },
    { label: '숫자 타입', slug: 'number-type' },
    { label: '암묵적 타입 변환', slug: 'type-coercion' },
  ],
  related: [
    'operator-precedence',
    'type-coercion',
    'number-type',
    'number-string-conversion',
    'math',
    'bigint',
    'to-primitive',
    'global-object',
    'equality-operators',
  ],
  examples: [
    {
      id: 'truncate',
      file: 'truncate.js',
      runtime: 'ecmascript',
      expectedOutput: ['3 -3', '3 -3', '-4 -3'],
    },
    {
      id: 'wrap',
      file: 'wrap.js',
      runtime: 'ecmascript',
      expectedOutput: ['2147483647 -2147483648', '0 5 2147483647', '1410065408 0'],
    },
    {
      id: 'convert',
      file: 'convert.js',
      runtime: 'ecmascript',
      expectedOutput: ['0 0 0', '0 0 1', '12 0 16 7'],
    },
    {
      id: 'bits',
      file: 'bits.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 7 6', '-6 5 0', '255 2'],
    },
    {
      id: 'shift',
      file: 'shift.js',
      runtime: 'ecmascript',
      expectedOutput: ['1073741824 -2147483648 1 2', '-4 -3 15', '-1 4294967295 -2147483648'],
    },
    {
      id: 'precedence',
      file: 'precedence.js',
      runtime: 'ecmascript',
      expectedOutput: ['0 true', '6 1', 'true 3 1'],
    },
  ],
  simplifications: [
    '이 페이지는 Number 피연산자의 비트 연산만 다룹니다. BigInt끼리의 비트 연산과 Number와 BigInt를 섞을 때의 TypeError는 BigInt 개념에서 다룹니다.',
    '비트열 표는 명세가 &, |, ^, ~와 시프트를 32비트 2의 보수 비트열로 정의하는 방식을 그린 것입니다. 엔진이 숫자를 그런 형태로 보관한다는 뜻이 아니며, Number 값 자체의 비트 배치는 다루지 않습니다.',
    "피연산자가 객체일 때 먼저 원시 값으로 바꾸는 단계는 객체를 원시 값으로 개념에서 다룹니다. '12px'처럼 숫자로 읽을 수 없는 문자열이 NaN이 되는 것은 암묵적 타입 변환 개념에서, '0x10' 같은 문자열 숫자 문법은 숫자와 문자열의 변환 규칙 개념에서 다룹니다.",
    '복합 대입 연산자(&=, |=, ^=, <<=, >>=, >>>=), 비트 연산을 플래그나 마스크로 쓰는 방법, 시프트와 곱셈의 속도 비교는 다루지 않습니다. 연산자 전체의 우선순위 표는 싣지 않고 우선순위 절에 나온 연산자만 다룹니다.',
    '예제 1과 결과와 이유의 모델은 비교를 위해 Math.floor, Math.trunc, Math.max, Math.min, Math.abs를 쓰며 이 함수들은 Math 개념에서 다룹니다. 모델 하나는 parseInt를 쓰며 전역 객체 개념에서 다룹니다. -0과 0을 가리는 Object.is는 동등 비교 개념에서 다룹니다.',
    "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    { label: 'ECMAScript 명세 — ToInt32', url: `${SPEC}sec-toint32` },
    { label: 'ECMAScript 명세 — ToUint32', url: `${SPEC}sec-touint32` },
    { label: 'ECMAScript 명세 — NumberBitwiseOp', url: `${SPEC}sec-numberbitwiseop` },
    {
      label: 'ECMAScript 명세 — Number::bitwiseNOT',
      url: `${SPEC}sec-numeric-types-number-bitwiseNOT`,
    },
    {
      label: 'ECMAScript 명세 — Number::leftShift',
      url: `${SPEC}sec-numeric-types-number-leftShift`,
    },
    {
      label: 'ECMAScript 명세 — Number::signedRightShift',
      url: `${SPEC}sec-numeric-types-number-signedRightShift`,
    },
    {
      label: 'ECMAScript 명세 — Number::unsignedRightShift',
      url: `${SPEC}sec-numeric-types-number-unsignedRightShift`,
    },
    { label: 'ECMAScript 명세 — 이항 비트 연산자', url: `${SPEC}sec-binary-bitwise-operators` },
    { label: 'ECMAScript 명세 — 비트 시프트 연산자', url: `${SPEC}sec-bitwise-shift-operators` },
    {
      label: 'ECMAScript 명세 — ApplyStringOrNumericBinaryOperator',
      url: `${SPEC}sec-applystringornumericbinaryoperator`,
    },
    { label: 'MDN — 비트 AND (&)', url: `${MDN}Operators/Bitwise_AND` },
    { label: 'MDN — 비트 OR (|)', url: `${MDN}Operators/Bitwise_OR` },
    { label: 'MDN — 비트 NOT (~)', url: `${MDN}Operators/Bitwise_NOT` },
    { label: 'MDN — 왼쪽 시프트 (<<)', url: `${MDN}Operators/Left_shift` },
    { label: 'MDN — 오른쪽 시프트 (>>)', url: `${MDN}Operators/Right_shift` },
    { label: 'MDN — Bitwise XOR (^)', url: `${MDN_EN}Operators/Bitwise_XOR` },
    { label: 'MDN — Unsigned right shift (>>>)', url: `${MDN_EN}Operators/Unsigned_right_shift` },
  ],
  reviewedAt: '2026-12-10',
} satisfies ConceptMeta
