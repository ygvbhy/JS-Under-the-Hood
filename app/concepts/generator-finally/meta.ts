import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'generator-finally',
  title: '제너레이터의 finally: finally에서 yield하면 return()은 왜 바로 끝나지 않을까',
  summary:
    'return()으로 try 블록의 yield에서 재개하면 finally가 실행되고, 거기서 yield하면 그 값이 결과가 됩니다. 그 try 문을 감싼 다른 try 문이 없으면 인수는 finally가 정상으로 끝나야 나오고 finally의 return·throw가 인수를 대신합니다.',
  category: 'execution',
  order: 452,
  tags: [
    '제너레이터',
    'finally',
    'return()',
    'yield',
    'try...finally',
    'GeneratorResumeAbrupt',
    'IteratorClose',
    'break',
    'suspended-yield',
  ],
  goals: [
    'return()이 멈춘 yield 자리에서 return이 일어난 것처럼 재개하므로, 그 yield를 감싼 finally가 실행되고 finally 안의 yield가 다시 제너레이터를 멈춰 return()이 그 값과 false를 돌려준다는 것을 설명할 수 있다.',
    '제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없을 때, finally가 정상으로 끝나면 return()의 인수가 done: true로 나오고, 그 사이 finally의 yield에 next로 넘긴 인수는 앞선 return 완료를 바꾸지 않는다는 것을 예측할 수 있다.',
    '제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없을 때, finally가 return이나 throw로 끝나면 그 값이나 예외가 return()의 인수를 대신하고 제너레이터가 completed가 된다는 것을 예측할 수 있다.',
    'finally의 yield에서 멈춘 동안 다시 부른 return()은 그 yield 자리에서 새 return으로 재개된다는 것을 설명할 수 있다.',
    'for...of의 break가 부른 return()이 finally의 yield에서 멈추면 IteratorClose는 결과가 객체인지만 보고 그 값을 버리며, finally의 나머지는 누군가 다음 next를 부를 때까지 실행되지 않는다는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '제너레이터', slug: 'generator' },
    { label: '이터러블과 for...of', slug: 'iterable-for-of' },
  ],
  related: [
    'generator',
    'iterable-for-of',
    'expressions-statements',
    'error-handling',
    'yield-star',
    'error-objects',
  ],
  examples: [
    {
      id: 'finally-yield',
      file: 'finally-yield.js',
      runtime: 'ecmascript',
      expectedOutput: ['정리 시작', '정리 중 false', '정리 끝', '중단 true', 'undefined true'],
    },
    {
      id: 'next-in-finally',
      file: 'next-in-finally.js',
      runtime: 'ecmascript',
      expectedOutput: ['f1 false', 'a = V', 'f2 false', 'x true'],
    },
    {
      id: 'finally-override',
      file: 'finally-override.js',
      runtime: 'ecmascript',
      expectedOutput: ['덮음 true', '잡음: 정리 실패', 'undefined true'],
    },
    {
      id: 'return-again',
      file: 'return-again.js',
      runtime: 'ecmascript',
      expectedOutput: ['f1 false', 'y true', 'undefined true'],
    },
    {
      id: 'break-finally-yield',
      file: 'break-finally-yield.js',
      runtime: 'ecmascript',
      expectedOutput: ['받음 1', '정리 시작', '루프 뒤', '정리 끝', 'undefined true'],
    },
    {
      id: 'destructuring-close',
      file: 'destructuring-close.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '정리 시작',
        '받음 a',
        '정리 끝',
        'undefined true',
        'one 정리',
        '1 undefined',
        'return 불림',
        's = 1',
      ],
    },
    {
      id: 'break-finally-throw',
      file: 'break-finally-throw.js',
      runtime: 'ecmascript',
      expectedOutput: ['바깥 catch: 정리 실패'],
    },
    {
      id: 'break-outside-try',
      file: 'break-outside-try.js',
      runtime: 'ecmascript',
      expectedOutput: ['받음 0', 'undefined true'],
    },
  ],
  simplifications: [
    "실행: Node 24 vm 스크립트이고, 'use strict'를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다.",
    'try...finally 문이 결과를 정하는 규칙(finally가 정상으로 끝나면 앞선 완료, 아니면 finally의 완료)은 try/catch/finally 개념에서 다룹니다. 이 페이지는 제너레이터의 return()에 필요한 만큼만 씁니다. 예제 3은 try...catch로 예외를 잡고 문자열을 던지며, 에러 객체는 에러 객체 개념에서 다룹니다.',
    'yield*로 위임하는 중에 부른 return()·throw()가 안쪽으로 전달되는 동작은 yield* 개념에서 다룹니다.',
    '다루지 않는 것: async 제너레이터의 finally, for...of 본문에서 예외가 나서 이터레이터를 닫을 때의 처리, throw()로 재개된 예외가 finally를 지나가는 일반 경우(비교 표의 한 행만 다룹니다). finally가 break·continue로 끝나거나 제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 있으면 return()의 결과가 달라질 수 있으며(앞선 return 완료가 버려지거나, 바깥 catch가 finally의 예외를 잡거나 바깥 finally가 결과를 다시 정함), 이 규칙은 try/catch/finally 개념에서 다룹니다.',
    '명세 링크는 현재 초안을 가리킵니다. GeneratorResumeAbrupt·GeneratorYield·try 문의 단계는 판마다 서술 방식과 변수 이름이 달라 풀어 썼고, 인용은 ES2026판과 현재 초안에 글자가 같은 문장만 씁니다.',
    '명세는 finally의 yield에서 멈춘 동안의 앞선 return 완료를 try 문 평가 안의 알고리즘 변수로 설명하고, 멈춘 평가를 이어 가는 데 필요한 상태는 실행 컨텍스트의 코드 평가 상태라고만 합니다(엔진이 어떤 형태로 두는지는 정하지 않습니다). 이 페이지는 멈춘 finally 평가가 재개되어 이어진다는 것만 씁니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Generator.prototype.return',
      url: `${SPEC}sec-generator.prototype.return`,
    },
    {
      label: 'ECMAScript 명세 — GeneratorResumeAbrupt',
      url: `${SPEC}sec-generatorresumeabrupt`,
    },
    { label: 'ECMAScript 명세 — GeneratorYield', url: `${SPEC}sec-generatoryield` },
    { label: 'ECMAScript 명세 — GeneratorStart', url: `${SPEC}sec-generatorstart` },
    {
      label: 'ECMAScript 명세 — The try Statement Runtime Semantics: Evaluation',
      url: `${SPEC}sec-try-statement-runtime-semantics-evaluation`,
    },
    { label: 'ECMAScript 명세 — IteratorClose', url: `${SPEC}sec-iteratorclose` },
    {
      label: 'MDN — Generator.prototype.return() (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator/return',
    },
  ],
  reviewedAt: '2026-12-15',
} satisfies ConceptMeta
