import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const HTML = 'https://html.spec.whatwg.org/multipage/'
const MDN = 'https://developer.mozilla.org/'

export const concept = {
  slug: 'document-all',
  title: "document.all: 요소 컬렉션인데 typeof는 왜 'undefined'일까",
  summary:
    "document.all은 모든 요소를 담은 HTMLAllCollection인데 typeof가 'undefined', ToBoolean이 false, == null이 true입니다. [[IsHTMLDDA]] 슬롯이 만드는 세 예외와 ===·??·?.처럼 예외가 없는 곳을 봅니다.",
  category: 'browser',
  order: 365,
  tags: [
    'document.all',
    'HTMLAllCollection',
    'IsHTMLDDA',
    'typeof',
    'ToBoolean',
    '느슨한 동등 비교',
    '===',
    '??',
    '?.',
    '매개변수 기본값',
    '레거시 호환',
    '브라우저 판별',
    'Normative Optional',
  ],
  goals: [
    'document.all의 typeof·ToBoolean·undefined·null과의 == 결과를 [[IsHTMLDDA]] 슬롯의 세 예외로 설명할 수 있다.',
    '===, 다른 값과의 ==, 관계 비교, ??·?.·매개변수 기본값에서는 예외가 적용되지 않아 document.all이 컬렉션으로 다뤄진다는 것을 예측할 수 있다.',
    '명세가 정한 슬롯 동작과 HTML 표준이 document.all에 슬롯을 주는 것을 구분하고, 이런 예외가 레거시 호환 때문에 있다는 것을 설명할 수 있다.',
  ],
  prerequisites: [
    { label: 'typeof 연산자', slug: 'typeof-operator' },
    { label: '동등 비교', slug: 'equality-operators' },
    { label: '단축 평가', slug: 'short-circuit-evaluation' },
    { label: 'HTMLCollection은 살아 있다', slug: 'live-html-collection' },
  ],
  related: [
    'typeof-operator',
    'equality-operators',
    'short-circuit-evaluation',
    'type-coercion',
    'relational-comparison',
    'to-primitive',
    'default-parameters',
    'type-checking',
    'live-html-collection',
  ],
  examples: [
    {
      id: 'three-exceptions',
      file: 'three-exceptions.js',
      runtime: 'browser',
      expectedOutput: ['undefined', 'true true', 'true false'],
    },
    {
      id: 'real-collection',
      file: 'real-collection.js',
      runtime: 'browser',
      expectedOutput: ['false false', '[object HTMLAllCollection]', '5 HTML'],
    },
    {
      id: 'nullish-vs-falsy',
      file: 'nullish-vs-falsy.js',
      runtime: 'browser',
      expectedOutput: ['true 5', 'false true', 'true'],
    },
    {
      id: 'other-comparisons',
      file: 'other-comparisons.js',
      runtime: 'browser',
      expectedOutput: ['true false', 'false false', 'true false'],
    },
    {
      id: 'callable',
      file: 'callable.js',
      runtime: 'browser',
      expectedOutput: ['undefined function', 'HTML SCRIPT'],
    },
    {
      id: 'legacy-detection',
      file: 'legacy-detection.js',
      runtime: 'browser',
      expectedOutput: ['standard branch', 'HTML HEAD META BODY SCRIPT'],
    },
  ],
  simplifications: [
    'document.all은 책 범위 밖의 레거시 호환 주제입니다. 이 페이지는 예외가 어떻게 정해지는지를 설명할 뿐 새 코드에서 document.all을 쓰라고 권하지 않습니다.',
    'ECMAScript 명세는 [[IsHTMLDDA]] 슬롯을 부록 B에서 정의하고, 이 슬롯이 바꾸는 단계를 ToBoolean, IsLooselyEqual, typeof 평가에 "Normative Optional"로 표시해 넣어 호스트가 웹 브라우저이거나 이 슬롯을 지원할 때만 적용합니다. 절 번호와 단계 번호는 쓰지 않습니다.',
    'Node에는 document.all이 없어 예제는 Chromium에서 실행한 결과입니다. 예제는 브라우저 예제 실행기의 최소 문서에서 실행되며 그 문서의 요소는 html, head, meta, body, script 다섯 개입니다.',
    'HTMLAllCollection이 id와 name으로 요소를 찾는 규칙(같은 이름이 여럿이면 HTMLCollection을 돌려주는 것 포함)과 item·namedItem 메서드, 호출할 때 인수를 바꾸는 규칙은 다루지 않습니다. 예제 5의 호출은 typeof가 슬롯을 먼저 본다는 것을 보이려는 용도입니다.',
    "document.all을 문자열 '[object HTMLAllCollection]'로 바꾸는 ToPrimitive의 과정(valueOf가 객체를 돌려줘 toString을 쓰는 것)은 객체를 원시 값으로 개념에서, 두 문자열의 관계 비교는 관계 비교 개념에서, Object.prototype.toString의 태그는 타입 확인 방법 개념에서 다룹니다.",
    'document.all이 [[Call]]을 가져서 생기는 다른 차이는 다루지 않습니다.',
    '예제의 console은 ECMAScript 언어가 아니라 호스트가 제공하는 API입니다.',
  ],
  references: [
    { label: 'ECMAScript 명세 — ToBoolean', url: `${SPEC}sec-toboolean` },
    { label: 'ECMAScript 명세 — IsLooselyEqual', url: `${SPEC}sec-islooselyequal` },
    { label: 'ECMAScript 명세 — IsStrictlyEqual', url: `${SPEC}sec-isstrictlyequal` },
    {
      label: 'ECMAScript 명세 — typeof 연산자 평가',
      url: `${SPEC}sec-typeof-operator-runtime-semantics-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — The [[IsHTMLDDA]] Internal Slot',
      url: `${SPEC}sec-IsHTMLDDA-internal-slot`,
    },
    {
      label: 'ECMAScript 명세 — 이항 논리 연산자 평가(??, ||, &&)',
      url: `${SPEC}sec-binary-logical-operators-runtime-semantics-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — 옵셔널 체이닝 평가',
      url: `${SPEC}sec-optional-chaining-evaluation`,
    },
    {
      label: 'WHATWG HTML — The HTMLAllCollection interface',
      url: `${HTML}common-dom-interfaces.html#the-htmlallcollection-interface`,
    },
    {
      label: 'WHATWG HTML — document.all (obsolete features)',
      url: `${HTML}obsolete.html#dom-document-all`,
    },
    { label: 'MDN — Document.all', url: `${MDN}ko/docs/Web/API/Document/all` },
    { label: 'MDN — HTMLAllCollection', url: `${MDN}en-US/docs/Web/API/HTMLAllCollection` },
  ],
  reviewedAt: '2026-12-03',
} satisfies ConceptMeta
