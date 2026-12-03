import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'string-symbol-delegation',
  title: "문자열 메서드의 심벌 위임: 'abc'.startsWith(/a/)는 왜 TypeError일까",
  summary:
    'replace·split·search·match는 인수의 Symbol.replace 같은 메서드에 일을 넘기고, startsWith·includes는 IsRegExp로 정규식을 거부합니다. IsRegExp가 Symbol.match를 먼저 본다는 것과 메서드가 없을 때의 규칙을 봅니다.',
  category: 'objects',
  order: 317,
  tags: [
    '심벌 위임',
    'Symbol.replace',
    'Symbol.split',
    'Symbol.search',
    'Symbol.match',
    'IsRegExp',
    'startsWith',
    'includes',
    'endsWith',
    'replaceAll',
    'well-known 심벌',
    'GetMethod',
    '정규식 판정',
  ],
  goals: [
    'startsWith·endsWith·includes에 정규식을 주면 TypeError인 이유를 IsRegExp로 설명할 수 있다.',
    'IsRegExp가 Symbol.match를 먼저 보고 그 값이 undefined일 때만 정규식 내부 슬롯을 본다는 것으로 Symbol.match를 바꾼 정규식과 일반 값의 결과를 예측할 수 있다.',
    'replace·replaceAll·split·search·match가 인수의 심벌 메서드를 찾아 부르고, 없으면 replace·replaceAll·split은 글자 그대로, search·match는 정규식으로 만들어 찾는다는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '심벌', slug: 'symbol' },
    { label: '문자열 replace와 split', slug: 'string-replace-split' },
    { label: '정규 표현식의 g 플래그', slug: 'regexp-lastindex' },
  ],
  related: [
    'symbol',
    'string-replace-split',
    'regexp-lastindex',
    'match-all',
    'to-primitive',
    'iterable-for-of',
    'error-handling',
    'json',
  ],
  examples: [
    {
      id: 'reject-regexp',
      file: 'reject-regexp.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'TypeError', '1 -1'],
    },
    {
      id: 'is-regexp',
      file: 'is-regexp.js',
      runtime: 'ecmascript',
      expectedOutput: ['false true', 'TypeError', 'true', 'TypeError'],
    },
    {
      id: 'replace-method',
      file: 'replace-method.js',
      runtime: 'ecmascript',
      expectedOutput: ['X:abc:z X:a-a:z', 'azc'],
    },
    {
      id: 'other-methods',
      file: 'other-methods.js',
      runtime: 'ecmascript',
      expectedOutput: ['["split","a-b",2]', '42 match:abc'],
    },
    {
      id: 'regexp-own',
      file: 'regexp-own.js',
      runtime: 'ecmascript',
      expectedOutput: ['function azc', 'own', 'abc azc'],
    },
    {
      id: 'string-pattern',
      file: 'string-pattern.js',
      runtime: 'ecmascript',
      expectedOutput: ['0 1', '["a","c"] a!c', 'SyntaxError'],
    },
    {
      id: 'replaceall-no-g',
      file: 'replaceall-no-g.js',
      runtime: 'ecmascript',
      expectedOutput: ['TypeError', 'ba'],
    },
  ],
  simplifications: [
    '명세의 IsRegExp, GetMethod, Call, RegExpCreate와 String.prototype 메서드의 단계로 설명하며 단계 번호와 매개변수 이름은 쓰지 않습니다.',
    'ES2025판까지는 replace·replaceAll·split·search·match·matchAll이 undefined와 null이 아닌 모든 인수에서 심벌 메서드를 찾았고, ES2026판부터는 인수가 객체일 때만 찾습니다. 이 페이지 예제를 실행한 Node v24.22.3(V8 13.6)은 예전 판처럼 문자열·숫자 인수도 String.prototype·Number.prototype에서 찾고, Chromium 156에서는 ES2026판처럼 객체 인수에서만 찾았습니다. 엔진 버전에 따라 다르지만 예제는 원시 값의 프로토타입에 심벌 메서드를 두지 않아 결과가 같습니다.',
    'RegExp.prototype의 Symbol.replace·Symbol.split이 안에서 lastIndex와 플래그를 다루는 방식은 문자열 replace와 split 개념에서, Symbol.match의 g 플래그 동작은 정규 표현식의 g 플래그 개념에서 다루고, Symbol.search 안의 동작과 메서드 안의 생성자 선택(Symbol.species)은 다루지 않습니다. matchAll이 Symbol.matchAll 메서드에 넘기는 경로는 matchAll 개념에서 다룹니다. IsRegExp를 쓰는 RegExp 생성자의 동작은 다루지 않습니다.',
    'startsWith·endsWith·includes가 정규식을 거부하는 이유는 명세 Note(설명용)가 밝힌 것만 적었습니다. IsRegExp가 보통 정규식에서 Symbol.match 단계와 내부 슬롯 단계 중 어디서 true가 되는지는 명세 단계로 설명한 것이며 두 단계 모두 true라 출력으로는 구별되지 않습니다.',
    '예제의 try…catch는 오류를 보이려는 용도이며 try/catch/finally 개념에서 다룹니다. 위임된 메서드가 받는 첫 인수는 문자열 메서드를 부른 this 값이며 예제에서는 모두 문자열 리터럴입니다. 문자열 메서드를 다른 this로 부르는 경우는 다루지 않습니다.',
    'Symbol.match 값이 false·null이 아닌 다른 거짓 같은 값(0, 빈 문자열 등)이어도 IsRegExp는 false입니다. 예제는 Symbol.match 값으로 false, null, undefined, true만 씁니다.',
    'split의 구분자가 undefined이면 문자열로 바꾸지 않고 원래 문자열 하나만 든 배열을 돌려줍니다. 이 예외는 문자열 replace와 split 개념에서 다루고, 본문과 정리표의 글자 그대로 규칙은 구분자가 undefined가 아닌 경우입니다.',
    'search·match가 심벌 메서드 없이 만드는 정규식은 인수를 문자열로 바꾼 값을 패턴으로 씁니다. 그래서 Symbol.search를 undefined로 덮은 /b/는 패턴 b가 아니라 문자열 /b/가 패턴이 되어 abc에서는 찾지 못하고 a/b/c에서 찾습니다. 인수가 undefined이면 빈 패턴이 되어, 인수 없이 부른 match는 문자열 맨 앞의 빈 문자열과 맞습니다.',
    '예제의 JSON.stringify는 출력 확인용이며 JSON 개념에서 다룹니다.',
    '예제의 console은 ECMAScript 언어가 아니라 호스트가 제공하는 API입니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — IsRegExp', url: `${SPEC}sec-isregexp` },
    { label: 'ECMAScript 명세 — GetMethod', url: `${SPEC}sec-getmethod` },
    { label: 'ECMAScript 명세 — well-known 심벌', url: `${SPEC}sec-well-known-symbols` },
    { label: 'ECMAScript 명세 — RegExpCreate', url: `${SPEC}sec-regexpcreate` },
    {
      label: 'ECMAScript 명세 — RegExp.prototype[Symbol.replace]',
      url: `${SPEC}sec-regexp.prototype-%25symbol.replace%25`,
    },
    {
      label: 'ECMAScript 명세 — RegExp.prototype[Symbol.match]',
      url: `${SPEC}sec-regexp.prototype-%25symbol.match%25`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.startsWith',
      url: `${SPEC}sec-string.prototype.startswith`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.endsWith',
      url: `${SPEC}sec-string.prototype.endswith`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.includes',
      url: `${SPEC}sec-string.prototype.includes`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.replace',
      url: `${SPEC}sec-string.prototype.replace`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.replaceAll',
      url: `${SPEC}sec-string.prototype.replaceall`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.split',
      url: `${SPEC}sec-string.prototype.split`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.search',
      url: `${SPEC}sec-string.prototype.search`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.match',
      url: `${SPEC}sec-string.prototype.match`,
    },
    {
      label: 'ECMAScript 명세 — String.prototype.indexOf',
      url: `${SPEC}sec-string.prototype.indexof`,
    },
    { label: 'MDN — String.prototype.startsWith', url: `${MDN}Global_Objects/String/startsWith` },
    { label: 'MDN — Symbol.replace', url: `${MDN}Global_Objects/Symbol/replace` },
    { label: 'MDN — Symbol.match', url: `${MDN}Global_Objects/Symbol/match` },
    { label: 'MDN — Symbol.split', url: `${MDN}Global_Objects/Symbol/split` },
    { label: 'MDN — Symbol.search', url: `${MDN}Global_Objects/Symbol/search` },
    { label: 'MDN — String.prototype.search', url: `${MDN}Global_Objects/String/search` },
  ],
  reviewedAt: '2026-12-03',
} satisfies ConceptMeta
