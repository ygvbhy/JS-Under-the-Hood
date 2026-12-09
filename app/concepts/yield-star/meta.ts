import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'yield-star',
  title: 'yield*: g.throw()는 왜 안쪽 제너레이터의 catch에서 잡힐까',
  summary:
    'yield*로 위임하는 동안 바깥 제너레이터에 부른 next·throw·return이 안쪽에 같은 메서드가 있으면 그 메서드로 넘어가는 규칙을 기록 예제로 확인합니다. 안쪽에 throw나 return이 없을 때의 동작과, for...of로 다시 내보내는 코드와의 차이도 봅니다.',
  category: 'execution',
  order: 455,
  tags: ['yield*', '제너레이터', '위임', 'next', 'throw', 'return', '이터레이터', 'IteratorClose'],
  goals: [
    'yield*로 위임하는 동안 바깥 제너레이터에 부른 next(x)·throw(e)·return(v)가 안쪽 이터레이터에 그 메서드가 있으면 같은 메서드 호출로 넘어간다는 것을 예측할 수 있다.',
    '위임이 시작될 때 안쪽 첫 next는 undefined를 받고, 동기 제너레이터의 yield*는 안쪽이 끝나지 않은 결과를 그대로 바깥 결과로 내보낸다는 것을 설명할 수 있다.',
    '안쪽 return(v)가 끝난 결과를 돌려주면 yield* 자리에서 그 value로 return이 진행되고, 안쪽에 return이 없으면 안쪽을 부르지 않고 v로 return이 진행된다는 것을 설명할 수 있다.',
    '안쪽에 throw가 없으면 안쪽을 닫은 뒤 TypeError가 나며, 배열에 위임할 때도 그렇다는 것을 예측할 수 있다.',
    'yield*와 for...of로 값을 다시 내보내는 코드가 next의 인수와 throw에서 다르게 동작한다는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '제너레이터', slug: 'generator' },
    { label: '이터러블과 for...of', slug: 'iterable-for-of' },
  ],
  related: ['generator', 'iterable-for-of', 'async-generator', 'error-handling', 'error-objects'],
  examples: [
    {
      id: 'forward-next-throw',
      file: 'forward-next-throw.js',
      runtime: 'ecmascript',
      expectedOutput: ['["i1","i2","rec","o","done"]', 'got X | caught E | fin | r=ret'],
    },
    {
      id: 'forward-return',
      file: 'forward-return.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '{"value":"x","done":true}',
        'inner fin | outer fin',
        'return(x)',
        '{"value":"R","done":true}',
      ],
    },
    {
      id: 'missing-throw',
      file: 'missing-throw.js',
      runtime: 'ecmascript',
      expectedOutput: ['closed | outer caught TypeError false'],
    },
    {
      id: 'array-delegate',
      file: 'array-delegate.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'undefined undefined',
        'caught TypeError false',
        'true',
        '{"value":"x","done":true}',
      ],
    },
    {
      id: 'for-of-vs-yield-star',
      file: 'for-of-vs-yield-star.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'yield*: got X | caught E | fin',
        'for...of: got undefined | fin | outer caught E',
      ],
    },
    {
      id: 'pass-through',
      file: 'pass-through.js',
      runtime: 'ecmascript',
      expectedOutput: ['a=B undefined C', 'true true'],
    },
  ],
  simplifications: [
    '이 페이지는 동기 제너레이터 안의 yield*만 다룹니다. async 제너레이터 안의 yield*는 단계가 달라 다루지 않습니다. 값을 내보내는 동작은 async 제너레이터 개념에서 볼 수 있고, return·throw 전달은 이 사이트에서 다루지 않습니다.',
    '이터러블이 아닌 값에 위임할 때, 안쪽에 next가 없거나 함수가 아닐 때, 안쪽 next·throw·return이 객체가 아닌 값을 돌려줄 때, throw·return 자리에 함수가 아닌 값이 있을 때(null은 없는 것으로 봅니다)의 TypeError와, 안쪽을 닫을 때 return이 예외를 던질 때의 동작은 다루지 않습니다. next는 위임을 시작할 때 한 번 읽어 두고 throw·return은 받을 때마다 찾는다는 차이도 다루지 않습니다.',
    '제너레이터의 next·return·throw가 멈춘 yield 지점에서 재개되는 것, 첫 next의 인수가 쓰이지 않는 것, yield* 식의 값이 안쪽 return 값이 되는 것은 제너레이터 개념에서 다룹니다.',
    "예제는 try…catch…finally와 e.name, e.message, new Error를 쓰고 출력에 JSON.stringify를 씁니다. 오류 처리는 try/catch/finally 개념에서, 에러 객체는 에러 객체 개념에서, JSON.stringify는 JSON 개념에서 다룹니다. 예제 1·5는 g.throw('E')로 문자열 'E'를 넘깁니다.",
    "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label:
        'ECMAScript 명세 — yield* 평가(Generator Function Definitions: Runtime Semantics: Evaluation)',
      url: `${SPEC}sec-generator-function-definitions-runtime-semantics-evaluation`,
    },
    { label: 'ECMAScript 명세 — GeneratorYield', url: `${SPEC}sec-generatoryield` },
    { label: 'ECMAScript 명세 — IteratorClose', url: `${SPEC}sec-iteratorclose` },
    {
      label: 'ECMAScript 명세 — Generator.prototype.throw',
      url: `${SPEC}sec-generator.prototype.throw`,
    },
    {
      label: 'ECMAScript 명세 — Generator.prototype.return',
      url: `${SPEC}sec-generator.prototype.return`,
    },
    {
      label: 'ECMAScript 명세 — %ArrayIteratorPrototype%',
      url: `${SPEC}sec-%arrayiteratorprototype%-object`,
    },
    { label: 'MDN — yield*', url: `${MDN}Operators/yield*` },
  ],
  reviewedAt: '2026-12-09',
} satisfies ConceptMeta
