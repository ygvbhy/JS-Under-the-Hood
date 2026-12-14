import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'array-join',
  title: "배열의 문자열 변환: [null, undefined, 1].join()은 왜 ',,1'일까",
  summary:
    'join은 인덱스마다 요소를 읽어 구분자로 잇고 null·undefined는 빈 문자열, 나머지 값은 ToString으로 바꿉니다. 구멍은 프로토타입 체인에 그 인덱스가 없으면 undefined로 읽혀 빈 문자열이고, 요소가 배열이면 그 배열의 toString 결과가 됩니다.',
  category: 'objects',
  order: 271,
  tags: [
    'join',
    'toString',
    'Array.prototype.join',
    'ToString',
    '구분자',
    '구멍',
    '중첩 배열',
    'null',
    'undefined',
  ],
  goals: [
    'join이 인덱스 0부터 length − 1까지 Get으로 읽어, null·undefined면 빈 문자열, 아니면 ToString한 값을 구분자로 잇는다는 것을 설명할 수 있다.',
    'join 안의 null·undefined가 String(null)·String(undefined)와 달리 빈 문자열이 되고, 0·false는 그대로 문자열이 되는 것을 예측할 수 있다.',
    '프로토타입 체인에 그 인덱스가 없을 때 구멍과 Array(3)의 빈 자리가 빈 문자열이 되어 구분자만 남는 것을 예측할 수 있다.',
    '요소가 배열이면 그 배열의 toString 결과(쉼표로 이은 문자열)가 되어 바깥 구분자와 상관없다는 것을 예측할 수 있다.',
    "기본값 쉼표는 구분자가 undefined일 때만 쓰이고 null은 'null'이 되며, 배열의 toString이 join을 부른다는 것을 설명할 수 있다.",
  ],
  prerequisites: [
    { label: '배열은 객체다', slug: 'array-index-length' },
    { label: '암묵적 타입 변환', slug: 'type-coercion' },
    { label: '숫자와 문자열의 변환 규칙', slug: 'number-string-conversion' },
  ],
  related: [
    'array-index-length',
    'type-coercion',
    'number-string-conversion',
    'to-primitive',
    'array-like-objects',
    'symbol',
    'type-checking',
    'array-method-pitfalls',
  ],
  examples: [
    {
      id: 'null-undefined',
      file: 'null-undefined.js',
      runtime: 'ecmascript',
      expectedOutput: [',,1 null undefined', '[] [--0-false]'],
    },
    {
      id: 'holes',
      file: 'holes.js',
      runtime: 'ecmascript',
      expectedOutput: ['2 -1 1,,3', '[aa]'],
    },
    {
      id: 'nested',
      file: 'nested.js',
      runtime: 'ecmascript',
      expectedOutput: ['1,2,3 1-2,3', '[] [object Object]'],
    },
    {
      id: 'separator',
      file: 'separator.js',
      runtime: 'ecmascript',
      expectedOutput: ['1,2 1,2', '1null2 12'],
    },
    {
      id: 'to-string',
      file: 'to-string.js',
      runtime: 'ecmascript',
      expectedOutput: ['J J J', 'T T T 1,2'],
    },
  ],
  simplifications: [
    "예제는 Node 24의 vm에서 스크립트로 실행했고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다. 결과가 빈 문자열인 곳은 출력이 빈 칸으로 보이지 않게 대괄호로 감싸 출력했습니다.",
    '객체 요소와 String(배열)·템플릿 문자열이 원시 값으로 바뀌는 과정(배열이면 toString이 쓰이는 이유), 문자열과의 +로 배열을 바꾸는 경우(toString보다 valueOf를 먼저 찾습니다)는 객체를 원시 값으로 개념에서 다룹니다.',
    '요소나 구분자가 심벌이면 ToString이 TypeError를 던져 join도 TypeError입니다(심벌 개념에서 다룹니다). 배열의 join 프로퍼티가 함수가 아니면 toString은 원래의 내장 함수 Object.prototype.toString(명세의 %Object.prototype.toString%)을 대신 불러 [object Array]를 돌려주고, Object.prototype.toString 프로퍼티를 다른 함수로 바꿔도 결과가 같습니다(타입 확인 방법 개념에서 다룹니다). String(배열), 템플릿 문자열, 요소 변환, +는 모두 toString이나 valueOf보다 Symbol.toPrimitive 메서드를 먼저 찾습니다(심벌 개념에서 다룹니다).',
    "다루지 않는 것: this가 배열이 아닌 경우(유사 배열 객체 개념에서 다룹니다), 배열이 자기 자신을 요소로 담은 경우(명세의 join에는 같은 배열을 다시 만났는지 확인하는 단계가 없지만, Node 24에서는 다시 만난 배열 자리가 빈 문자열이 되어 [1]에 자기 자신을 넣은 배열의 join()이 '1,'입니다. 명세와 엔진이 다른 지점이라 다루지 않습니다), toLocaleString.",
    '명세 링크는 현재 초안을 가리키고, 초안은 join의 반복 단계를 JoinIndexedProperties라는 연산으로 따로 적습니다. 영어 인용은 초안과 ES2026판에서 문장이 같은 것만 씁니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — Array.prototype.join', url: `${SPEC}sec-array.prototype.join` },
    {
      label: 'ECMAScript 명세 — JoinIndexedProperties',
      url: `${SPEC}sec-joinindexedproperties`,
    },
    {
      label: 'ECMAScript 명세 — Array.prototype.toString',
      url: `${SPEC}sec-array.prototype.tostring`,
    },
    { label: 'ECMAScript 명세 — ToString', url: `${SPEC}sec-tostring` },
    { label: 'MDN — Array.prototype.join (영문)', url: `${MDN}Global_Objects/Array/join` },
  ],
  reviewedAt: '2026-12-14',
} satisfies ConceptMeta
