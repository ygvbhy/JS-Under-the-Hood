import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'number-limits',
  title: '숫자의 한계값: Number.MIN_VALUE는 가장 작은 수인데 왜 0보다 클까',
  summary:
    'Number 값의 개수는 정해져 있어 정확한 결과는 가장 가까운 값으로 반올림됩니다. MIN_VALUE와 MAX_VALUE 경계에서 0, -0, Infinity가 되는 조건을 실행 결과로 봅니다.',
  category: 'fundamentals',
  order: 52,
  tags: [
    'MIN_VALUE',
    'MAX_VALUE',
    '비정규 수',
    'denormalized',
    'subnormal',
    '언더플로',
    '오버플로',
    'Infinity',
    '-0',
    '반올림',
  ],
  goals: [
    'Number 값이 s × m × 2^e 꼴의 정규 수와 비정규 수, 0, 무한대, NaN으로 이루어져 값의 개수가 정해져 있다는 것을 설명할 수 있다.',
    'Number.MIN_VALUE가 가장 작은 양수이고 0보다 크다는 것과, MIN_VALUE 근처의 결과가 가장 가까운 MIN_VALUE의 배수로 반올림된다는 것을 예측할 수 있다.',
    'MIN_VALUE의 절반이 정확히 가운데라서 0이 되고 정확한 결과가 음수이면 -0이 된다는 것을 반올림 규칙으로 설명할 수 있다.',
    'Number.MAX_VALUE를 넘는 합이 MAX_VALUE로 돌아오는 경우와 Infinity가 되는 경우의 경계가 가운데라는 것을 설명할 수 있다.',
    '유효 숫자 20자리 이하의 숫자 리터럴과 문자열 변환도 같은 반올림 규칙을 따른다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '숫자 타입', slug: 'number-type' },
    { label: '동등 비교', slug: 'equality-operators' },
  ],
  related: ['number-type', 'number-string-conversion', 'number-pitfalls', 'equality-operators'],
  examples: [
    {
      id: 'smallest-positive',
      file: 'smallest-positive.js',
      runtime: 'ecmascript',
      expectedOutput: ['5e-324 true', 'true 0'],
    },
    {
      id: 'underflow-sign',
      file: 'underflow-sign.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true', 'true true -Infinity'],
    },
    {
      id: 'subnormal-rounding',
      file: 'subnormal-rounding.js',
      runtime: 'ecmascript',
      expectedOutput: ['5e-324 1e-323 1e-323', 'true 0 5e-324'],
    },
    {
      id: 'max-rounding',
      file: 'max-rounding.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true', 'Infinity Infinity -Infinity'],
    },
    {
      id: 'literal-boundary',
      file: 'literal-boundary.js',
      runtime: 'ecmascript',
      expectedOutput: ['true Infinity Infinity', 'Infinity -Infinity true'],
    },
  ],
  simplifications: [
    'Number.MIN_VALUE와 Number.MAX_VALUE는 Number의 프로퍼티입니다. 이 페이지는 두 이름을 값을 읽는 상수로만 쓰고, Number의 다른 프로퍼티와 메서드는 다루지 않습니다.',
    'Number 값을 s × m × 2^e 꼴로 설명하는 것은 명세가 Number 타입의 값을 정의하는 방식입니다. 이 값이 메모리에 놓이는 비트 배치(부호, 지수, 가수 비트)는 다루지 않습니다. 명세의 Note도 ArrayBuffer에서 관찰되는 비트 패턴이 내부 표현과 같지 않을 수 있다고 적습니다.',
    '거듭제곱 연산자 **의 결과는 명세가 implementation-approximated(구현이 근사한 값)로 정해 이 페이지의 식에는 쓰지 않습니다. 유효 숫자가 20자리를 넘는 십진 리터럴과 문자열은 21번째 자리부터를 어떻게 처리할지 구현이 고르므로(implementation-defined) 이 페이지의 리터럴은 모두 17자리 이하입니다.',
    '예제와 표의 경계 리터럴 2.2250738585072014e-308과 9.9792015476736e291은 읽으면 각각 정확히 2^-1022와 2^970이 되고, Node가 그 값을 출력하는 숫자열입니다. 5e-324, 1e-323, 1.1125369292536007e-308, 1.7976931348623157e+308, 2.2250738585072014e-308처럼 그 값으로 되돌아오는 자릿수가 가장 적은 숫자열이 여럿인 값은 명세가 출력의 마지막 자리를 하나로 정하지 않으며(명세의 Note는 값에 가까운 쪽을 권합니다), 이 페이지의 출력은 Node 실행 결과입니다. 자릿수가 가장 적은 숫자열은 숫자와 문자열의 변환 규칙 개념에서 다룹니다.',
    '정확한 수학적 결과를 Number 값으로 바꾸는 반올림(the Number value for x: 가장 가까운 값, 가운데면 짝수 쪽)은 한 가지이고, 이 반올림 방식을 바꾸는 방법은 ECMAScript에 없습니다. Math.round나 toFixed처럼 자기 규칙으로 자리를 고르는 메서드는 이 반올림과 별개입니다. 비정규 수가 계산을 느리게 하는지 같은 성능은 다루지 않습니다.',
    'Number.MIN_VALUE 정의에는 구현이 비정규 수를 지원하지 않으면 MIN_VALUE가 표현할 수 있는 가장 작은 양수여야 한다는 단서가 남아 있습니다. 이 페이지는 Number 타입이 비정규 수를 값으로 열거하는 명세의 정의에 따라 설명하고, 그런 구현이 적합한지는 판단하지 않습니다.',
    'Number.MAX_VALUE 정의 문장은 ES2026판의 것을 인용하며 초안(ES2027)은 표현이 조금 다릅니다. 이 페이지의 설명에는 영향이 없습니다.',
    '단항 -가 0에 부호를 붙이는 규칙은 이 페이지의 -0 설명에 쓰지 않습니다. 이 페이지에서 -0이 나오는 결과는 나눗셈과 곱셈의 반올림 결과이고, 문자열 Number("-1e309")는 문자열 문법의 부호 규칙으로 따로 설명합니다.',
    "console.log는 호스트 API이고 Node는 -0을 -0으로 출력하지만 호스트마다 다를 수 있어, 예제는 -0을 직접 출력하지 않고 Object.is와 1 / x로 확인합니다. 반복문 없이 보이려고 곱셈, 나눗셈, 리터럴로 경계 근처의 값을 골랐으며 이 식들이 경계의 전부는 아닙니다. 5개 예제 모두 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Number 타입',
      url: `${SPEC}sec-ecmascript-language-types-number-type`,
    },
    { label: 'ECMAScript 명세 — Number::add', url: `${SPEC}sec-numeric-types-number-add` },
    {
      label: 'ECMAScript 명세 — Number::subtract',
      url: `${SPEC}sec-numeric-types-number-subtract`,
    },
    {
      label: 'ECMAScript 명세 — Number::multiply',
      url: `${SPEC}sec-numeric-types-number-multiply`,
    },
    { label: 'ECMAScript 명세 — Number::divide', url: `${SPEC}sec-numeric-types-number-divide` },
    { label: 'ECMAScript 명세 — Number.MIN_VALUE', url: `${SPEC}sec-number.min_value` },
    { label: 'ECMAScript 명세 — Number.MAX_VALUE', url: `${SPEC}sec-number.max_value` },
    { label: 'ECMAScript 명세 — RoundMVResult', url: `${SPEC}sec-roundmvresult` },
    { label: 'MDN — Number.MIN_VALUE', url: `${MDN}Global_Objects/Number/MIN_VALUE` },
    { label: 'MDN — Number.MAX_VALUE', url: `${MDN}Global_Objects/Number/MAX_VALUE` },
  ],
  reviewedAt: '2026-12-04',
} satisfies ConceptMeta
