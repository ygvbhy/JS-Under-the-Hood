import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/'

export const concept = {
  slug: 'typed-array',
  title: 'TypedArray: Uint8Array에 256을 넣으면 왜 0일까',
  summary:
    'TypedArray에 대입한 값은 숫자로 바뀐 뒤 요소 타입에 맞게 저장됩니다. Uint8Array는 256을 0, -1을 255로 감싸고 Uint8ClampedArray는 0~255로 자릅니다. 범위 밖 인덱스에는 저장되지 않고 같은 ArrayBuffer의 뷰는 바이트를 공유합니다.',
  category: 'objects',
  order: 279,
  tags: [
    'TypedArray',
    'Uint8Array',
    'Uint8ClampedArray',
    'Int8Array',
    'Float32Array',
    'BigInt64Array',
    'ArrayBuffer',
    'subarray',
    '오버플로',
    '바이트',
  ],
  goals: [
    'TypedArray에 대입한 값이 먼저 ToNumber(BigInt64Array는 ToBigInt)로 바뀐 뒤 요소 타입의 변환(ToUint8, ToUint8Clamp, ToInt8, binary32 반올림, ToBigInt64)을 거쳐 저장된다는 것을 설명하고, 256, -1, 1.5, 2.5, 0.1을 대입한 결과를 예측할 수 있다.',
    '길이가 2인 TypedArray에 5나 -1 같은 숫자 키로 직접 대입하면 값 변환은 일어나지만 아무것도 저장되지 않고 length도 그대로라는 것을 배열과 비교해 예측할 수 있다.',
    '같은 ArrayBuffer를 보는 TypedArray들이 바이트를 공유하고, subarray는 같은 버퍼를 보는 뷰를, slice는 새 버퍼에 복사한 TypedArray를 만든다는 것을 구별할 수 있다.',
    'TypedArray가 Array exotic object가 아니라서 Array.isArray가 false이고 push가 없으며, constructor와 Symbol.species를 바꾸지 않은 map은 같은 요소 타입의 TypedArray를 만들어 결과에도 대입 변환이 적용된다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '숫자 타입', slug: 'number-type' },
    { label: '숫자의 함정', slug: 'number-pitfalls' },
    { label: '배열의 인덱스와 length', slug: 'array-index-length' },
    { label: '유사 배열 객체', slug: 'array-like-objects' },
  ],
  related: [
    'number-type',
    'number-pitfalls',
    'bigint',
    'math',
    'number-limits',
    'array-index-length',
    'array-like-objects',
    'array-subclass',
    'error-handling',
    'web-worker',
    'btoa-text-encoder',
  ],
  examples: [
    {
      id: 'integer-conversion',
      file: 'integer-conversion.js',
      runtime: 'ecmascript',
      expectedOutput: ['0,255,1,7', '255,0,2,2', '-56,-128'],
    },
    {
      id: 'float-bigint',
      file: 'float-bigint.js',
      runtime: 'ecmascript',
      expectedOutput: ['0.10000000149011612 false', 'true', 'TypeError', '-9223372036854775808'],
    },
    {
      id: 'out-of-range',
      file: 'out-of-range.js',
      runtime: 'ecmascript',
      expectedOutput: ['undefined undefined 2 0,1', '9 9 6 0,1,5,-1', '1 2'],
    },
    {
      id: 'shared-buffer',
      file: 'shared-buffer.js',
      runtime: 'ecmascript',
      expectedOutput: ['7 2 true', '5 0 true false'],
    },
    {
      id: 'not-an-array',
      file: 'not-an-array.js',
      runtime: 'ecmascript',
      expectedOutput: ['false undefined 2', '0,56 true', '0,51000 true'],
    },
  ],
  simplifications: [
    '예제는 오류를 try와 catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다.',
    "console.log는 값을 출력하는 호스트 API이고 ECMAScript 언어의 일부가 아닙니다. 예제는 Node의 vm에서 스크립트로 실행한 결과이고, 5개 모두 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
    'TypedArray와 ArrayBuffer는 이 사이트가 따르는 책의 범위 밖이어서, 이 페이지는 대입 변환·범위 밖 인덱스·버퍼 공유·배열과의 차이로 범위를 좁혔습니다.',
    'ES2024판에 추가된 resizable ArrayBuffer와 transfer, ES2025판에 추가된 Float16Array, ES2026판에 추가된 Uint8Array.fromBase64 등은 다루지 않습니다. resizable 버퍼를 보는 길이 추적 TypedArray는 버퍼 크기에 따라 length가 바뀝니다. 이 페이지의 예제는 모두 고정 길이 ArrayBuffer를 봅니다.',
    '버퍼를 postMessage로 옮겨 detach되는 경우는 Web Worker 개념에서 다룹니다. SharedArrayBuffer, Atomics, DataView는 다루지 않습니다.',
    '바이트를 base64 문자열로 바꾸고 되돌리는 방법은 btoa와 TextEncoder 개념에서 다룹니다.',
    '여러 바이트 요소의 바이트 순서는 구현이 정하므로 다루지 않습니다. 예제는 모두 1바이트 요소 뷰로 바이트 공유를 보입니다.',
    'length 대입, 이터레이터, 서브클래싱, Symbol.toStringTag는 다루지 않습니다. TypedArray 생성자에 배열이나 이터러블을 넘기는 형태도 다루지 않습니다.',
    '프로퍼티 키 목록의 순서는 다루지 않습니다. 예제 3의 Object.keys는 범위 밖 인덱스가 프로퍼티로 생기지 않았다는 것을 보이는 데만 씁니다.',
    '연산 이름은 ES2026판 기준입니다. ES2023판은 Integer-Indexed exotic object와 IntegerIndexedElementSet, ES2024판부터는 TypedArray Exotic Objects 절과 TypedArraySetElement라고 부르며, ES2023판과 ES2024판에서 TypedArraySetElement(IntegerIndexedElementSet)와 [[Set]]의 단계는 같습니다. ToUint8·ToInt8·ToUint16·ToBigInt64의 단계는 ES2026판 문장입니다. 이후 초안은 같은 계산을 ToUint8·ToInt8·ToUint16은 ToIntegerOrInfinity와 ToFixedSizeInteger로, ToBigInt64는 ToBigInt와 ToFixedSizeInteger로 나누어 적으며 결과는 같습니다.',
    'subarray·slice·map의 결과 타입과 버퍼는 constructor와 Symbol.species를 바꾸지 않았을 때를 기준으로 씁니다. 바꾼 경우는 다루지 않습니다.',
    '상속한 객체를 통한 대입(Receiver가 그 TypedArray가 아닌 경우)은 다루지 않습니다. 범위 밖 숫자 키 대입 규칙은 TypedArray에 직접 대입하는 경우입니다.',
    '결과 정리표의 칸은 예제가 아니라 별도로 실행한 확인용 코드(t[0] = 값 뒤 t[0])로 확인한 값입니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — TypedArraySetElement',
      url: `${SPEC}sec-typedarraysetelement`,
    },
    {
      label: 'ECMAScript 명세 — TypedArray의 [[Set]]',
      url: `${SPEC}sec-typedarray-set`,
    },
    {
      label: 'ECMAScript 명세 — IsValidIntegerIndex',
      url: `${SPEC}sec-isvalidintegerindex`,
    },
    {
      label: 'ECMAScript 명세 — ToUint8',
      url: `${SPEC}sec-touint8`,
    },
    {
      label: 'ECMAScript 명세 — ToUint8Clamp',
      url: `${SPEC}sec-touint8clamp`,
    },
    {
      label: 'ECMAScript 명세 — ToInt8',
      url: `${SPEC}sec-toint8`,
    },
    {
      label: 'ECMAScript 명세 — NumericToRawBytes',
      url: `${SPEC}sec-numerictorawbytes`,
    },
    {
      label: 'ECMAScript 명세 — ToBigInt',
      url: `${SPEC}sec-tobigint`,
    },
    {
      label: 'ECMAScript 명세 — The TypedArray Constructors',
      url: `${SPEC}table-the-typedarray-constructors`,
    },
    {
      label: 'ECMAScript 명세 — %TypedArray%.prototype.subarray',
      url: `${SPEC}sec-%25typedarray%25.prototype.subarray`,
    },
    {
      label: 'ECMAScript 명세 — %TypedArray%.prototype.slice',
      url: `${SPEC}sec-%25typedarray%25.prototype.slice`,
    },
    {
      label: 'ECMAScript 명세 — %TypedArray%.prototype.map',
      url: `${SPEC}sec-%25typedarray%25.prototype.map`,
    },
    {
      label: 'ECMAScript 명세 — TypedArraySpeciesCreate',
      url: `${SPEC}typedarray-species-create`,
    },
    {
      label: 'ECMAScript 명세 — IsArray',
      url: `${SPEC}sec-isarray`,
    },
    { label: 'MDN — TypedArray', url: `${MDN}TypedArray` },
    { label: 'MDN — Uint8ClampedArray', url: `${MDN}Uint8ClampedArray` },
    { label: 'MDN — ArrayBuffer', url: `${MDN}ArrayBuffer` },
  ],
  reviewedAt: '2026-12-07',
} satisfies ConceptMeta
