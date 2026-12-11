import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/'

export const concept = {
  slug: 'parseint-radix',
  title: "parseInt의 기수: ['1', '2', '3'].map(parseInt)는 왜 [1, NaN, NaN]일까",
  summary:
    'map은 콜백에 값·인덱스·배열을 넘기고 parseInt는 둘째 인수를 ToInt32로 바꿔 기수로 씁니다. 기수가 0이면 10진수, 0이 아니고 2~36 밖이면 NaN이고, 그 기수의 숫자가 아닌 글자에서 읽기를 멈추는 규칙과 0x 접두사, map(Number)와의 차이를 봅니다.',
  category: 'fundamentals',
  order: 281,
  tags: ['parseInt', '기수', 'radix', 'map', '콜백 인수', 'ToInt32', 'NaN', 'parseFloat'],
  goals: [
    "map이 콜백에 값, 인덱스, 배열 세 인수를 넘기고 parseInt가 둘째 인수를 기수로 쓰기 때문에 ['1', '2', '3'].map(parseInt)가 1, NaN, NaN이 된다는 것을 설명할 수 있다.",
    '기수를 ToInt32로 바꾼 값이 0이면 10진수(0x로 시작하면 16진수), 0이 아니고 2~36 밖이면 문자열의 내용과 상관없이 NaN이라는 것을 예측할 수 있다.',
    'parseInt가 그 기수의 숫자가 아닌 첫 글자에서 읽기를 멈추고, 읽은 숫자가 없을 때만 NaN이라는 것을 기수 범위 밖의 NaN과 구별할 수 있다.',
    '0x 접두사는 기수를 ToInt32로 바꾼 값이 0이거나 16일 때만 떼어진다는 것과, 기수가 정수 부분만 남고 2의 32제곱으로 나눈 나머지로 감기며 그 값이 2의 31제곱 이상이면 음수가 되어 NaN이 된다는 것을 예측할 수 있다.',
    "map(Number), map(parseFloat), 화살표 함수로 기수를 고정하는 방법의 결과와, Number와 parseInt가 '12px'과 빈 문자열에서 다른 값을 내는 것을 설명할 수 있다.",
  ],
  prerequisites: [
    { label: '전역 객체', slug: 'global-object' },
    { label: '배열 고차 함수', slug: 'array-higher-order-functions' },
    { label: '비트 연산자', slug: 'bitwise-operators' },
  ],
  related: [
    'global-object',
    'array-higher-order-functions',
    'bitwise-operators',
    'type-coercion',
    'arguments-object',
    'arrow-functions',
    'number-string-conversion',
    'symbol',
    'bigint',
  ],
  examples: [
    {
      id: 'map-parseint',
      file: 'map-parseint.js',
      runtime: 'ecmascript',
      expectedOutput: ['1,NaN,NaN', '3,3,3', '1 NaN NaN'],
    },
    {
      id: 'radix-range',
      file: 'radix-range.js',
      runtime: 'ecmascript',
      expectedOutput: ['11 11 3 37', 'NaN NaN NaN NaN', '10,NaN,2,3'],
    },
    {
      id: 'stop-reading',
      file: 'stop-reading.js',
      runtime: 'ecmascript',
      expectedOutput: ['1 NaN 255 15', '35 35 NaN', '7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7'],
    },
    {
      id: 'radix-toint32',
      file: 'radix-toint32.js',
      runtime: 'ecmascript',
      expectedOutput: ['3 17 11', '3 17'],
    },
    {
      id: 'hex-prefix',
      file: 'hex-prefix.js',
      runtime: 'ecmascript',
      expectedOutput: ['16 16 16 0', '26 NaN 1'],
    },
    {
      id: 'fixes',
      file: 'fixes.js',
      runtime: 'ecmascript',
      expectedOutput: ['1,2,3 1,2,3', '1.5,2,3', 'NaN,0,7 12,NaN,7'],
    },
  ],
  simplifications: [
    'map이 thisArg로 콜백의 this를 정하는 것과 forEach·filter 같은 다른 고차 함수에 parseInt를 넘기는 경우는 다루지 않습니다. 배열의 구멍에서 콜백을 부르지 않는 것은 배열 고차 함수 개념에서 다룹니다.',
    '인수를 먼저 문자열로 바꾸고 앞쪽 공백을 건너뛰는 기본 규칙은 전역 객체 개념에서 본 것을 전제합니다. 이 페이지는 기수가 정하는 숫자 범위와 그 밖의 글자에서 멈추는 규칙을 다룹니다. 부호(+, -)는 떼어 두었다가 결과의 부호로 쓴다는 것만 적고, 결과가 -0이 되는 경우와 Number.parseInt는 다루지 않습니다.',
    '명세는 기수가 2, 4, 8, 10, 16, 32가 아닐 때 결과를 구현이 근사한 정수로 둘 수 있게 하고, 10진수에서 유효 숫자가 20개를 넘으면 그 뒤를 0으로 바꿀 수 있게 합니다. 내장 함수에 정해진 것보다 많은 인수를 줄 때도 구현이 그 인수에 동작을 정할 수 있습니다. 예제의 값은 Node 24에서 실행한 결과입니다.',
    '예제 1은 콜백이 받은 인수의 개수를 arguments로 확인하며 arguments 객체 개념에서 다룹니다. 기수의 ToInt32는 비트 연산자 개념에서, Number가 문자열을 숫자로 읽는 규칙은 암묵적 타입 변환 개념에서 다룹니다. TypeError를 보이는 확인용 코드에 쓴 Symbol()은 심벌 개념에서, 2n은 BigInt 개념에서 다룹니다.',
    "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — parseInt ( string, radix )',
      url: `${SPEC}sec-parseint-string-radix`,
    },
    { label: 'ECMAScript 명세 — Array.prototype.map', url: `${SPEC}sec-array.prototype.map` },
    { label: 'ECMAScript 명세 — ToInt32', url: `${SPEC}sec-toint32` },
    {
      label: 'ECMAScript 명세 — Number ( value )',
      url: `${SPEC}sec-number-constructor-number-value`,
    },
    { label: 'ECMAScript 명세 — parseFloat ( string )', url: `${SPEC}sec-parsefloat-string` },
    { label: 'MDN — parseInt()', url: `${MDN}parseInt` },
    { label: 'MDN — Array.prototype.map()', url: `${MDN}Array/map` },
    { label: 'MDN — parseFloat()', url: `${MDN}parseFloat` },
    { label: 'MDN — Number()', url: `${MDN}Number/Number` },
  ],
  reviewedAt: '2026-12-11',
} satisfies ConceptMeta
