import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'destructuring-assignment',
  title: '할당 디스트럭처링: [x, null.z] = [1, 2]는 TypeError인데 x는 왜 이미 1일까',
  summary:
    '선언 없이 = 로 패턴에 대입하는 할당 디스트럭처링이 항목마다 대상 평가(대상이 패턴이 아닐 때), 값 꺼내기, 값이 undefined일 때의 기본값, 대입을 차례로 한다는 것을 기록 예제로 확인합니다. 중간에 TypeError가 나도 앞 대입이 남는 이유와 오류 시점도 봅니다.',
  category: 'objects',
  order: 325,
  tags: [
    '디스트럭처링',
    '할당 디스트럭처링',
    '구조 분해 할당',
    '평가 순서',
    '이터레이터',
    '기본값',
    'PutValue',
    'IteratorClose',
  ],
  goals: [
    '할당 디스트럭처링은 오른쪽 식을 먼저 평가하고, 배열 패턴에서는 요소마다 대상 평가(대상이 패턴이 아닐 때), 다음 값 꺼내기(이터레이터가 끝나지 않았을 때), 기본값(값이 undefined일 때), 대입이 차례로 일어난다는 것을 예측할 수 있다.',
    '객체 패턴에서는 프로퍼티마다 키, 대상(대상이 패턴이 아닐 때), 값 읽기, 기본값(값이 undefined일 때), 대입이 차례로 일어난다는 것을 설명할 수 있다.',
    '대상이 자기 차례에 평가되므로 앞 요소의 대입 결과가 뒤 대상의 식에 보인다는 것을 예측할 수 있다.',
    '중간에 TypeError가 나면 앞 대입은 남고 뒤 대입은 일어나지 않으며, null.z나 null[k()]처럼 맨 마지막 점·대괄호 바로 앞의 값이 null인 대상은 값을 꺼낸 뒤 대입할 때 오류가 난다는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: '스프레드와 디스트럭처링', slug: 'spread-destructuring' },
    { label: '이터러블과 for...of', slug: 'iterable-for-of' },
  ],
  related: [
    'spread-destructuring',
    'iterable-for-of',
    'operator-precedence',
    'property-attributes',
    'property-keys',
    'error-handling',
  ],
  examples: [
    {
      id: 'partial-assign',
      file: 'partial-assign.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', '1 old y'],
    },
    {
      id: 'iterator-interleave',
      file: 'iterator-interleave.js',
      runtime: 'ecmascript',
      expectedOutput: ['src tgt0 next set0=1 tgt1 next set1=2 return'],
    },
    {
      id: 'object-order',
      file: 'object-order.js',
      runtime: 'ecmascript',
      expectedOutput: ['key:a tgt0 get:a def set0=D tgt1 get:b set1=B'],
    },
    {
      id: 'target-timing',
      file: 'target-timing.js',
      runtime: 'ecmascript',
      expectedOutput: ['["X","Y","c"] 2', '["p","Z"] 1'],
    },
    {
      id: 'throw-timing',
      file: 'throw-timing.js',
      runtime: 'ecmascript',
      expectedOutput: ['src next key next return TypeError', '1'],
    },
  ],
  simplifications: [
    '이 페이지는 선언 없이 = 로 패턴에 대입하는 할당 디스트럭처링만 다룹니다. var·let·const 선언과 매개변수의 디스트럭처링, rest 요소의 순서, 계산된 키를 프로퍼티 키로 바꾸는 시점은 다루지 않습니다.',
    '명세와 엔진의 차이: 명세는 객체 패턴이 받는 값(오른쪽 값, 또는 안쪽 객체 패턴이면 꺼낸 값)이 null이나 undefined인지 먼저 확인해 TypeError를 냅니다. 이 페이지 예제를 실행한 Node 24(V8)는 첫 항목이 rest 요소이거나 계산된 키가 아닌 프로퍼티이고 그 대상이 o.p·o[k()] 같은 프로퍼티 접근식이면, 그 대상 식(o[k()]의 k() 포함)을 먼저 평가한 뒤 TypeError를 냅니다. 둘째 항목부터는 평가하지 않습니다. 예제는 이 경우를 쓰지 않습니다.',
    '이터레이터를 닫는 IteratorClose와 return 메서드는 이터러블과 for...of 개념에서 다룹니다. 이 페이지는 디스트럭처링 도중 예외가 났을 때 닫기가 일어나는 조건만 확인합니다.',
    '기본값이 값이 undefined일 때만 쓰이는 규칙과 null·원시 값 디스트럭처링은 스프레드와 디스트럭처링 개념에서 다룹니다.',
    '예제는 오류를 보이려고 try…catch와 e.name을 쓰고, 배열을 출력하려고 JSON.stringify를 씁니다. 오류 처리는 try/catch/finally 개념에서, 확인용 코드의 RangeError 같은 에러 종류는 에러 객체 개념에서, JSON.stringify는 JSON 개념에서 다룹니다.',
    "예제의 console.log는 값을 출력하는 호스트 API이며 ECMAScript 언어의 일부가 아닙니다. 예제는 Node 24의 vm에서 스크립트로 실행한 결과이고, 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Assignment Operators: Runtime Semantics: Evaluation',
      url: `${SPEC}sec-assignment-operators-runtime-semantics-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — DestructuringAssignmentEvaluation',
      url: `${SPEC}sec-runtime-semantics-destructuringassignmentevaluation`,
    },
    {
      label: 'ECMAScript 명세 — IteratorDestructuringAssignmentEvaluation',
      url: `${SPEC}sec-runtime-semantics-iteratordestructuringassignmentevaluation`,
    },
    {
      label: 'ECMAScript 명세 — KeyedDestructuringAssignmentEvaluation',
      url: `${SPEC}sec-runtime-semantics-keyeddestructuringassignmentevaluation`,
    },
    { label: 'ECMAScript 명세 — PutValue', url: `${SPEC}sec-putvalue` },
    { label: 'ECMAScript 명세 — IteratorClose', url: `${SPEC}sec-iteratorclose` },
    { label: 'MDN — 구조 분해 할당', url: `${MDN}Operators/Destructuring` },
  ],
  reviewedAt: '2026-12-09',
} satisfies ConceptMeta
