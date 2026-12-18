import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'set-methods',
  title: 'Set 집합 메서드: a.difference(b)는 왜 b가 작으면 has 대신 keys를 부를까',
  summary:
    'ES2025판 Set의 집합 메서드는 인수의 size·has·keys를 차례로 검사하고, difference 등은 size를 비교해 has를 부를지 keys를 돌지 정합니다. Map 같은 set-like 객체는 받고 배열은 TypeError인 이유와 결과 순서를 실행으로 확인합니다.',
  category: 'objects',
  order: 332,
  tags: [
    'Set',
    'union',
    'intersection',
    'difference',
    'symmetricDifference',
    'isSubsetOf',
    'isSupersetOf',
    'isDisjointFrom',
    'set-like',
    'GetSetRecord',
    '집합',
  ],
  goals: [
    '집합 메서드의 인수는 size·has·keys를 가진 객체면 되므로 Map은 받고 배열은 TypeError이며, union 같은 메서드는 원래 Set을 바꾸지 않고 새 Set을 돌려준다는 것을 예측할 수 있다.',
    '집합 메서드가 인수에서 size·has·keys를 차례로 읽으며 하나씩 검사해서, 그 메서드가 쓰지 않을 것까지 읽고 잘못되어 있으면 오류(TypeError, 소수점 아래를 버린 size가 음수이면 RangeError)를 던진다는 것을 호출 기록으로 설명할 수 있다.',
    'difference·intersection·isDisjointFrom이 원래 Set의 원소 수와 인수의 size 값을 비교해 has를 부를지 keys를 돌지 정하고, intersection의 결과 순서가 그 분기에 따라 달라진다는 것을 예측할 수 있다.',
    'union·symmetricDifference는 늘 keys를 돌고 isSubsetOf·isSupersetOf는 size만으로 false를 정하기도 한다는 것을 일곱 메서드의 비교로 설명할 수 있다.',
  ],
  prerequisites: [
    { label: 'Set과 Map', slug: 'set-map' },
    { label: '이터러블과 for...of', slug: 'iterable-for-of' },
    { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
  ],
  related: [
    'set-map',
    'iterable-for-of',
    'property-attributes',
    'error-handling',
    'json',
    'promise-map-set-subclass',
  ],
  examples: [
    {
      id: 'set-like',
      file: 'set-like.js',
      runtime: 'ecmascript',
      expectedOutput: ['[1,2,3]', 'TypeError', '2', '[1,2,4]'],
    },
    {
      id: 'set-record',
      file: 'set-record.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'get size / get has / get keys / keys',
        'get size / get has / get keys / has 1 / has 2',
        'TypeError',
        'TypeError',
      ],
    },
    {
      id: 'size-branch',
      file: 'size-branch.js',
      runtime: 'ecmascript',
      expectedOutput: ['[1,3] has 1 / has 2 / has 3', '[1,3] keys'],
    },
    {
      id: 'result-order',
      file: 'result-order.js',
      runtime: 'ecmascript',
      expectedOutput: ['[3,2]', '[2,3]', '[1,2] [1,2]', '[3,1,2,0]'],
    },
    {
      id: 'size-shortcut',
      file: 'size-shortcut.js',
      runtime: 'ecmascript',
      expectedOutput: ['false []', 'true ["has 1","has 2"]', 'false []'],
    },
  ],
  simplifications: [
    "Set의 집합 메서드는 ES2025판에 추가되어 책 범위 밖입니다. 예제는 Node 24의 vm에서 스크립트로 실행했고 'use strict'를 붙여도 출력이 같습니다. 예제의 console은 호스트가 제공하는 API입니다.",
    '명세는 인수에서 읽은 size·has·keys를 Set Record로 묶습니다. 이 페이지는 그런 인수를 MDN처럼 set-like 객체라고 부르고, size·has·keys를 가진 객체라는 뜻으로만 씁니다.',
    'has가 원래 Set을 바꾸는 경우, keys가 같은 값을 여러 번 내는 경우, 결과를 정한 뒤 keys 이터레이터를 닫는 단계, has의 반환값을 불리언으로 바꾸는 단계, keys가 객체가 아닌 값을 돌려줄 때의 TypeError, keys가 낸 -0을 +0으로 바꾸는 단계, 숫자가 아닌 size를 숫자로 바꾸는 규칙과 size가 Infinity인 경우, 메서드를 Set이 아닌 값에 빌려 부를 때의 TypeError는 다루지 않습니다. size는 소수점 아래를 버린 값이 음수이면 RangeError라는 것까지만 씁니다.',
    '결과 Set의 프로토타입이 하위 클래스가 아니라 Set.prototype이라는 것은 Promise와 Map·Set의 상속 개념에서 다룹니다. Set이 값을 SameValueZero로 구분하고 삽입 순서로 도는 것은 Set과 Map 개념에서, keys가 돌려주는 이터레이터는 이터러블과 for...of 개념에서, 예제의 getter는 프로퍼티 어트리뷰트와 접근자 개념에서 다룹니다.',
    '예제는 오류를 try…catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다. 출력에 Set의 값을 보이려고 JSON.stringify를 씁니다(JSON 개념).',
    '성능처럼 명세가 적지 않은 설계 의도는 다루지 않습니다.',
    '명세 링크는 현재 초안입니다. ES2025판과 초안은 단계가 같고 변수 이름과 일부 문구만 다릅니다. 인용은 두 판에 글자가 같은 문장만 씁니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — GetSetRecord',
      url: `${SPEC}sec-getsetrecord`,
    },
    {
      label: 'ECMAScript 명세 — Set.prototype.difference',
      url: `${SPEC}sec-set.prototype.difference`,
    },
    {
      label: 'ECMAScript 명세 — Set.prototype.intersection',
      url: `${SPEC}sec-set.prototype.intersection`,
    },
    {
      label: 'ECMAScript 명세 — Set.prototype.union',
      url: `${SPEC}sec-set.prototype.union`,
    },
    {
      label: 'ECMAScript 명세 — Set.prototype.isSubsetOf',
      url: `${SPEC}sec-set.prototype.issubsetof`,
    },
    {
      label: 'MDN — Set (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set',
    },
    {
      label: 'MDN — Set.prototype.difference (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Set/difference',
    },
  ],
  reviewedAt: '2026-12-18',
} satisfies ConceptMeta
