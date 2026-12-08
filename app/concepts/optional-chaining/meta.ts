import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/'

export const concept = {
  slug: 'optional-chaining',
  title:
    '옵셔널 체이닝: a가 null이면 a?.[k()]의 k()는 왜 호출되지 않고 (a?.b).c는 왜 TypeError일까',
  summary:
    'a가 null·undefined이면 ?. 뒤에 이어지는 프로퍼티 접근·호출(키 식과 인수 포함)을 평가하지 않습니다. 괄호는 그 체인을 끊어 (a?.b).c가 TypeError이고, 옵셔널 체인은 대입·증감 대상이 될 수 없습니다.',
  category: 'fundamentals',
  order: 195,
  tags: [
    '옵셔널 체이닝',
    '?.',
    '?.[]',
    '?.()',
    'OptionalChain',
    '단락',
    'this',
    'delete',
    'typeof',
    'SyntaxError',
  ],
  goals: [
    'a가 null·undefined일 때 ?. 뒤에 이어지는 .·[]·() 체인이 평가되지 않아 키 식과 인수도 평가되지 않지만, 체인 바깥의 연산자 피연산자는 평가된다는 것을 예측할 수 있다.',
    '괄호가 옵셔널 체인을 끊어 a가 null·undefined일 때 (a?.b).c가 TypeError가 되는 것과, ?.()가 메서드 호출의 this를 유지하고 ?.가 보는 것은 null·undefined뿐이라는 것을 설명할 수 있다.',
    '옵셔널 체인을 대입·증감 대상으로 쓰거나 new와 인수 목록 사이의 생성자 식이나 태그드 템플릿의 태그로 괄호 없이 쓰면 소스를 읽는 단계에서 SyntaxError이고, 괄호로 감싸면 new와 태그드 템플릿은 문법상 허용되지만 대입은 여전히 안 된다는 것을 구별할 수 있다.',
    '건너뛴 delete가 true인 이유와, 선언되지 않은 이름에는 ?.를 써도(typeof를 붙여도) ReferenceError라는 것을 예측할 수 있다.',
  ],
  prerequisites: [
    { label: '단축 평가', slug: 'short-circuit-evaluation' },
    { label: '함수 호출', slug: 'function-calls' },
    { label: 'this', slug: 'this-binding' },
  ],
  related: [
    'short-circuit-evaluation',
    'operator-precedence',
    'typeof-operator',
    'property-keys',
    'function-definitions',
    'function-calls',
    'automatic-semicolon-insertion',
    'strict-mode',
    'primitive-methods',
    'this-binding',
    'tagged-templates',
    'spread-destructuring',
    'error-handling',
  ],
  examples: [
    {
      id: 'skip-chain',
      file: 'skip-chain.js',
      runtime: 'ecmascript',
      expectedOutput: ['undefined undefined undefined 0', 'undefinedx 1', '1 1'],
    },
    {
      id: 'parentheses',
      file: 'parentheses.js',
      runtime: 'ecmascript',
      expectedOutput: ['undefined TypeError undefined', '1 1'],
    },
    {
      id: 'call-this',
      file: 'call-this.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true true false', 'TypeError 0 undefined'],
    },
    {
      id: 'syntax-errors',
      file: 'syntax-errors.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'SyntaxError SyntaxError SyntaxError',
        'SyntaxError SyntaxError ok',
        'ok ok SyntaxError',
      ],
    },
    {
      id: 'delete-typeof',
      file: 'delete-typeof.js',
      runtime: 'ecmascript',
      expectedOutput: ['true true false', 'ReferenceError ReferenceError undefined'],
    },
  ],
  simplifications: [
    "예제는 오류를 try와 catch로 잡아 이름을 출력합니다. 이 문법은 try/catch/finally 개념에서 다룹니다. console.log는 값을 출력하는 호스트 API이고 ECMAScript 언어의 일부가 아닙니다. 예제는 Node의 vm에서 스크립트로 실행한 결과이고, 5개 모두 파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다. 예제 4의 결과는 strict mode와 무관해서, Function 생성자에 넘기는 본문 첫 줄에 'use strict';를 넣어 컴파일해도 같습니다.",
    '이 페이지의 SyntaxError는 소스를 읽는(컴파일하는) 단계에서 정해지는 오류(문법에 맞지 않거나 early error에 걸리는 경우)입니다. 이 페이지는 Function 생성자로 문자열을 컴파일해 그 결과를 보입니다.',
    '예제 4의 [a?.b] = [1]은 디스트럭처링 할당입니다. 디스트럭처링 할당 자체는 스프레드와 디스트럭처링 개념에서 다룹니다.',
    '??와 ?.를 함께 쓰는 경우는 단축 평가 개념에서 다룹니다.',
    '클래스의 private 이름(a?.#x)은 뒤 순서 개념이라 다루지 않습니다. 꼬리 호출 위치도 다루지 않습니다.',
    '태그드 템플릿 자체는 태그드 템플릿 개념에서 다룹니다. 이 페이지는 옵셔널 체인을 태그로 쓸 때의 SyntaxError만 봅니다.',
    '정리표의 칸은 예제와, 예제에 없어서 따로 실행한 확인용 코드로 확인한 값입니다.',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Left-Hand-Side Expressions 문법',
      url: `${SPEC}sec-left-hand-side-expressions`,
    },
    { label: 'ECMAScript 명세 — Optional Chains', url: `${SPEC}sec-optional-chains` },
    {
      label: 'ECMAScript 명세 — OptionalExpression의 Evaluation',
      url: `${SPEC}sec-optional-chaining-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — ChainEvaluation',
      url: `${SPEC}sec-optional-chaining-chain-evaluation`,
    },
    { label: 'ECMAScript 명세 — EvaluateCall', url: `${SPEC}sec-evaluatecall` },
    {
      label: 'ECMAScript 명세 — Grouping Operator의 Evaluation',
      url: `${SPEC}sec-grouping-operator-runtime-semantics-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — AssignmentTargetType',
      url: `${SPEC}sec-static-semantics-assignmenttargettype`,
    },
    {
      label: 'ECMAScript 명세 — 대입 연산자의 Early Errors',
      url: `${SPEC}sec-assignment-operators-static-semantics-early-errors`,
    },
    {
      label: 'ECMAScript 명세 — 증감 연산자의 Early Errors',
      url: `${SPEC}sec-update-expressions-static-semantics-early-errors`,
    },
    {
      label: 'ECMAScript 명세 — 디스트럭처링 할당의 Early Errors',
      url: `${SPEC}sec-destructuring-assignment-static-semantics-early-errors`,
    },
    {
      label: 'ECMAScript 명세 — 태그드 템플릿과 옵셔널 체인의 Early Errors',
      url: `${SPEC}sec-left-hand-side-expressions-static-semantics-early-errors`,
    },
    {
      label: 'ECMAScript 명세 — delete 연산자의 Evaluation',
      url: `${SPEC}sec-delete-operator-runtime-semantics-evaluation`,
    },
    {
      label: 'ECMAScript 명세 — typeof 연산자의 Evaluation',
      url: `${SPEC}sec-typeof-operator-runtime-semantics-evaluation`,
    },
    { label: 'MDN — 옵셔널 체이닝(?.)', url: `${MDN}Operators/Optional_chaining` },
  ],
  reviewedAt: '2026-12-08',
} satisfies ConceptMeta
