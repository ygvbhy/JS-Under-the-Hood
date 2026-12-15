import type { ConceptMeta } from '~/lib/concepts'

const SPEC = 'https://tc39.es/ecma262/#'

export const concept = {
  slug: 'function-tostring',
  title: '함수의 toString: f.toString()은 왜 주석까지 그대로 돌려줄까',
  summary:
    '함수의 toString은 만들 때 정해진 소스 텍스트를 주석과 공백까지 그대로 돌려줍니다. name과는 따로 정해지고, 클래스는 클래스 전체를, 소스 텍스트가 없는 내장 함수와 bind 함수는 [native code] 형식을 돌려주며, Function 생성자는 소스를 새로 조립합니다.',
  category: 'fundamentals',
  order: 258,
  tags: [
    'toString',
    'Function.prototype.toString',
    '소스 텍스트',
    '[[SourceText]]',
    'NativeFunction',
    'native code',
    'bind',
    'Function 생성자',
    '클래스',
  ],
  goals: [
    'toString이 함수를 만들 때 문법 규칙이 가리킨 범위의 소스 텍스트를 돌려주므로 안쪽 주석·공백은 남고 바깥 주석은 빠진다는 것을 설명할 수 있다.',
    'name은 함수를 만들 때 따로 정해지므로 변수에 담은 익명 함수 식과 계산된 키 메서드의 toString에는 name이 보이지 않는다는 것을 예측할 수 있다.',
    '클래스의 toString은 constructor 메서드가 아니라 클래스 전체이고 static 메서드의 toString에는 static이 없다는 것을 예측할 수 있다.',
    '소스 텍스트가 없는 내장 함수와 bind 함수는 NativeFunction 문법의 문자열을 돌려주며, 명세가 정한 것은 그 문법과 내장 함수의 이름 부분(처음 이름이라 name을 바꿔도 그대로)뿐이라는 것을 설명할 수 있다.',
    "Function 생성자가 인수 문자열로 소스 텍스트를 새로 만든다는 것과, String(f)와 f + ''는 결국 f의 toString 프로퍼티를 부르지만 Function.prototype.toString을 직접 부르면 덮어쓴 toString과 상관없다는 것을 설명할 수 있다.",
  ],
  prerequisites: [
    { label: '함수를 정의하는 방법', slug: 'function-definitions' },
    { label: '함수의 name', slug: 'function-name' },
  ],
  related: [
    'function-definitions',
    'function-name',
    'class-basics',
    'class-inheritance',
    'this-binding',
    'property-attributes',
    'to-primitive',
    'json',
    'math',
    'error-handling',
  ],
  examples: [
    {
      id: 'source-text',
      file: 'source-text.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '"function add(a /* 첫째 */, b) {\\n  return a + b; // 합\\n}"',
        '"function (x) { return x * x; }"',
      ],
    },
    {
      id: 'name-vs-source',
      file: 'name-vs-source.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'greet',
        '"function () { return \'hi\'; }"',
        'ck',
        '"[key + \'k\']() { return 1; }"',
        'get size',
        '"get size() { return 2; }"',
      ],
    },
    {
      id: 'class-source',
      file: 'class-source.js',
      runtime: 'ecmascript',
      expectedOutput: [
        '"class Point {\\n  constructor(x) { this.x = x; }\\n  static origin() { return new Point(0); }\\n  norm() { return Math.abs(this.x); }\\n}"',
        '"origin() { return new Point(0); }"',
        '"norm() { return Math.abs(this.x); }"',
      ],
    },
    {
      id: 'native-code',
      file: 'native-code.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'function max() { [native code] }',
        'biggest',
        'function max() { [native code] }',
        'bound add',
        'function () { [native code] }',
      ],
    },
    {
      id: 'new-function',
      file: 'new-function.js',
      runtime: 'ecmascript',
      expectedOutput: ['"function anonymous(a,b\\n) {\\nreturn a + b\\n}"', 'anonymous', '3'],
    },
    {
      id: 'string-conversion',
      file: 'string-conversion.js',
      runtime: 'ecmascript',
      expectedOutput: [
        'true',
        '숨김',
        '숨김',
        '"function add(a, b) { return a + b; }"',
        'TypeError',
      ],
    },
  ],
  simplifications: [
    "실행: Node 24 vm 스크립트이고, 'use strict'를 붙여도 출력이 같습니다. console은 ECMAScript가 아니라 호스트가 제공하는 API입니다.",
    'native code 문자열의 정확한 모양(공백, bind 함수에 이름을 넣을지)은 구현이 정합니다. 페이지의 값은 V8의 값(Node 24와 Chromium에서 같음)이고, 명세가 정한 것은 NativeFunction 문법과 내장 함수의 이름 부분입니다.',
    '명세는 호스트가 함수의 소스 텍스트를 내주지 않게 할 수 있는 자리(HostHasSourceTextAvailable)를 두며 기본은 내줍니다. 예제를 실행한 Node는 내줬습니다.',
    '제너레이터 함수·async 함수도 같은 규칙으로 소스 텍스트를 돌려주지만 뒤 순서 개념이라 예제로 보이지 않습니다. 클래스 필드 초기화식, eval, Proxy로 감싼 함수, 심벌(별도 개념)을 키로 가진 내장 메서드의 이름 부분은 다루지 않습니다.',
    "String(f)와 f + ''가 toString을 찾아 부르는 단계는 객체를 원시 값으로 개념에서 다룹니다. f + ''는 toString보다 valueOf를 먼저 시도하지만 함수가 물려받은 valueOf가 함수 자신(원시 값이 아님)을 돌려주어 toString으로 넘어갑니다.",
    '예제의 try...catch는 오류 이름을 보이려는 용도이며 try/catch/finally 개념에서 다룹니다.',
    '명세 링크는 현재 초안을 가리킵니다. 클래스의 소스 텍스트를 정하는 단계와 Function 생성자가 소스 문자열을 만드는 단계는 판마다 변수 이름과 단계 표현이 달라 풀어 썼고, 인용은 두 판에 글자가 같은 문장만 씁니다. 명세는 소스 텍스트를 함수의 내부 칸([[SourceText]])으로 설명할 뿐 엔진이 그것을 어떤 형태로 두는지는 정하지 않습니다.',
    '출력에 공백과 줄바꿈을 보이려고 JSON.stringify(JSON 개념)를 쓰고, 예제의 Math.max·Math.abs는 내장 함수의 예로만 씁니다(Math 개념).',
  ],
  references: [
    {
      label: 'ECMAScript 명세 — Function.prototype.toString',
      url: `${SPEC}sec-function.prototype.tostring`,
    },
    {
      label: 'ECMAScript 명세 — HostHasSourceTextAvailable',
      url: `${SPEC}sec-hosthassourcetextavailable`,
    },
    {
      label: 'ECMAScript 명세 — CreateDynamicFunction',
      url: `${SPEC}sec-createdynamicfunction`,
    },
    {
      label: 'ECMAScript 명세 — ClassDefinitionEvaluation',
      url: `${SPEC}sec-runtime-semantics-classdefinitionevaluation`,
    },
    {
      label: 'ECMAScript 명세 — InstantiateOrdinaryFunctionDeclaration',
      url: `${SPEC}sec-runtime-semantics-instantiateordinaryfunctionobject`,
    },
    {
      label: 'MDN — Function.prototype.toString() (영문)',
      url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/toString',
    },
  ],
  reviewedAt: '2026-12-15',
} satisfies ConceptMeta
