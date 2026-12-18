import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'promise-map-set-subclass',
  title: 'Promise와 Map·Set의 상속: Set 생성자는 왜 덮어쓴 add를 부를까',
  summary:
    'Set·Map 생성자는 항목마다 새 인스턴스의 add·set을 불러, 재정의한 add·set이 super() 안에서 불립니다. then은 species로 하위 클래스 프로미스를 만들고, Promise.resolve는 constructor가 같은 프로미스만 그대로 돌려줍니다.',
  category: 'objects',
  order: 443,
  tags: [
    '서브클래싱',
    'extends Set',
    'extends Map',
    'extends Promise',
    'Symbol.species',
    'SpeciesConstructor',
    'PromiseResolve',
    'Promise.resolve',
    'then',
    '생성자',
  ],
  goals: [
    'Set·Map 생성자가 인수가 undefined·null이 아니면 새 인스턴스의 add·set을 이터레이터를 얻기 전에 한 번 찾아(함수가 아니면 TypeError) 항목마다 부른다는 것을 명세 단계로 설명하고, 하위 클래스가 다시 정의한 메서드의 호출 횟수와 TypeError 여부를 예측할 수 있다.',
    '그 호출이 super() 안에서 일어나 하위 클래스 생성자의 나머지 본문보다 먼저이고, 클래스 필드로 둔 add는 Set 생성자 안에서는 쓰이지 않는다는 것을 예측할 수 있다.',
    'then이 SpeciesConstructor로 결과 프로미스의 생성자를 정해 하위 클래스 인스턴스를 만들고, catch·finally는 this의 then을 불러 그 결과를 돌려준다는 것과, Symbol.species를 Promise로 바꾸면 then의 결과가 Promise가 된다는 것을 설명할 수 있다.',
    'Promise.resolve가 인수가 프로미스이고 그 constructor 프로퍼티가 호출한 생성자와 같을 때만 인수를 그대로 돌려준다는 것을 instanceof와 구별해 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '클래스 상속과 super', slug: 'class-inheritance' },
    { label: '내장 생성자 상속', slug: 'array-subclass' },
    { label: 'Set과 Map', slug: 'set-map' },
    { label: '프로미스', slug: 'promise' },
  ],
  related: [
    'class-inheritance',
    'class-basics',
    'array-subclass',
    'symbol',
    'set-map',
    'promise',
    'promise-static-methods',
    'async-await',
    'error-handling',
    'reflect-construct',
    'group-by',
    'set-methods',
  ],
  examples: [
    {
      id: 'set-adder',
      file: 'set-adder.js',
      runtime: 'ecmascript',
      expectedOutput: ['3:add 1,add 2,add 2', '2 true', '2:set a,set b 2'],
    },
    {
      id: 'missing-adder',
      file: 'missing-adder.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', '0 0', 'TypeError'],
    },
    {
      id: 'adder-timing',
      file: 'adder-timing.js',
      runtime: 'ecmascript',
      expectedOutput: ['2 0 2', '3 1 3', '0 1'],
    },
    {
      id: 'promise-species',
      file: 'promise-species.js',
      runtime: 'ecmascript',
      expectedOutput: ['2 true true', 'true false false'],
    },
    {
      id: 'promise-resolve',
      file: 'promise-resolve.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true', 'true false true'],
    },
  ],
  simplifications: [
    "예제 2는 오류를 try와 catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다. console.log는 값을 출력하는 호스트 API이고 ECMAScript 언어의 일부가 아닙니다. 예제는 Node의 vm에서 스크립트로 실행한 결과이고, 5개 모두 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다.",
    '하위 클래스 프로미스를 await하는 경로는 async/await 개념에서 다룹니다.',
    '정적 메서드는 결과가 하위 클래스 프로미스라는 것만 보입니다. GetPromiseResolve가 this의 resolve를 읽는 것과 resolve를 바꾼 경우는 다루지 않습니다.',
    'WeakMap·WeakSet은 다루지 않습니다. ES2025판의 Set.prototype.union 등은 species를 읽지 않는다는 것만 쓰고, 이 메서드들이 인수를 읽는 방식은 Set 집합 메서드 개념에서, Map.groupBy가 하위 클래스에서 불려도 Map을 돌려준다는 것은 Object.groupBy와 Map.groupBy 개념에서 다룹니다.',
    'RegExp 상속, species가 Promise와 하위 클래스가 아닌 생성자를 돌려주는 경우는 다루지 않습니다. Reflect.construct는 Reflect.construct와 함수 프록시 개념에서 다룹니다.',
    'Map·Set의 메서드가 species를 읽지 않는다는 판정은 ES2026판 명세의 텍스트를 기준으로 합니다.',
    'SpeciesConstructor의 TypeError 분기(constructor가 객체가 아닌 값일 때, species가 생성자가 아닌 값일 때)는 예제로 보이지 않고 확인용 코드로만 확인했습니다.',
    '정리표의 칸은 예제와, 예제에 없어서 따로 실행한 확인용 코드로 확인한 값입니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — Set ( [ iterable ] )', url: `${SPEC}sec-set-iterable` },
    { label: 'ECMAScript 명세 — Map ( [ iterable ] )', url: `${SPEC}sec-map-iterable` },
    {
      label: 'ECMAScript 명세 — AddEntriesFromIterable',
      url: `${SPEC}sec-add-entries-from-iterable`,
    },
    {
      label: 'ECMAScript 명세 — Promise.prototype.then',
      url: `${SPEC}sec-promise.prototype.then`,
    },
    {
      label: 'ECMAScript 명세 — Promise.prototype.catch',
      url: `${SPEC}sec-promise.prototype.catch`,
    },
    {
      label: 'ECMAScript 명세 — Promise.prototype.finally',
      url: `${SPEC}sec-promise.prototype.finally`,
    },
    { label: 'ECMAScript 명세 — SpeciesConstructor', url: `${SPEC}sec-speciesconstructor` },
    { label: 'ECMAScript 명세 — Promise.resolve', url: `${SPEC}sec-promise.resolve` },
    { label: 'ECMAScript 명세 — PromiseResolve', url: `${SPEC}sec-promise-resolve` },
    {
      label: 'ECMAScript 명세 — get Map [ %Symbol.species% ]',
      url: `${SPEC}sec-get-map-%25symbol.species%25`,
    },
    {
      label: 'ECMAScript 명세 — get Set [ %Symbol.species% ]',
      url: `${SPEC}sec-get-set-%25symbol.species%25`,
    },
    { label: 'MDN — Symbol.species', url: `${MDN}Global_Objects/Symbol/species` },
    { label: 'MDN — Promise', url: `${MDN}Global_Objects/Promise` },
  ],
  reviewedAt: '2026-12-07',
} satisfies ConceptMeta
