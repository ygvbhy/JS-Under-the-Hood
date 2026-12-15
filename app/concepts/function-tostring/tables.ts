// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 코드의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: toString은 함수의 소스 텍스트를 안쪽 주석까지 돌려주고 바깥 주석은 뺀다',
    output:
      '"function add(a /* 첫째 */, b) {\\n  return a + b; // 합\\n}" / "function (x) { return x * x; }"',
  },
  {
    example: '예제 2: name이 있어도 toString에는 소스에 쓴 글자만 나온다',
    output:
      'greet / "function () { return \'hi\'; }" / ck / "[key + \'k\']() { return 1; }" / get size / "get size() { return 2; }"',
  },
  {
    example:
      '예제 3: 클래스의 toString은 클래스 전체이고 static 메서드의 toString에는 static이 없다',
    output:
      '"class Point {\\n  constructor(x) { this.x = x; }\\n  static origin() { return new Point(0); }\\n  norm() { return Math.abs(this.x); }\\n}" / "origin() { return new Point(0); }" / "norm() { return Math.abs(this.x); }"',
  },
  {
    example:
      '예제 4: 소스 텍스트가 없는 함수는 native code 문자열을 돌려주고 내장 함수의 이름은 처음 이름이다',
    output:
      'function max() { [native code] } / biggest / function max() { [native code] } / bound add / function () { [native code] }',
  },
  {
    example: '예제 5: Function 생성자는 넘긴 문자열로 소스 텍스트를 새로 만든다',
    output: '"function anonymous(a,b\\n) {\\nreturn a + b\\n}" / anonymous / 3',
  },
  {
    example:
      '예제 6: String(f)는 덮어쓴 toString을 따르지만 Function.prototype.toString은 따르지 않는다',
    output: 'true / 숨김 / 숨김 / "function add(a, b) { return a + b; }" / TypeError',
  },
]

// 함수를 만든 방법별 name과 toString 결과(JSON.stringify한 값)를 비교한다. concept.test.ts가 행마다 대응 코드를 실행해 대조한다.
export type CompareRow = { method: string; code: string; name: string; source: string }

export const compareRows: CompareRow[] = [
  {
    method: '함수 선언',
    code: 'function f(a) { return a; }',
    name: 'f',
    source: '"function f(a) { return a; }"',
  },
  {
    method: '변수에 담은 익명 함수 식',
    code: 'var g = function () {};',
    name: 'g',
    source: '"function () {}"',
  },
  { method: '화살표 함수', code: 'var h = (x) => x;', name: 'h', source: '"(x) => x"' },
  {
    method: '계산된 키 메서드',
    code: "var o = { ['a' + 'b']() {} };",
    name: 'ab',
    source: "\"['a' + 'b']() {}\"",
  },
  {
    method: 'getter',
    code: 'var o = { get v() { return 1; } };',
    name: 'get v',
    source: '"get v() { return 1; }"',
  },
  {
    method: '클래스',
    code: 'class K { static s() {} m() {} }',
    name: 'K',
    source: '"class K { static s() {} m() {} }"',
  },
  {
    method: 'static 메서드',
    code: 'class K { static s() {} m() {} }',
    name: 's',
    source: '"s() {}"',
  },
  {
    method: 'bind 함수',
    code: 'f.bind(null)',
    name: 'bound f',
    source: '"function () { [native code] }"',
  },
  {
    method: '내장 함수',
    code: 'Math.max',
    name: 'max',
    source: '"function max() { [native code] }"',
  },
  {
    method: 'Function 생성자',
    code: "new Function('a', 'return a')",
    name: 'anonymous',
    source: '"function anonymous(a\\n) {\\nreturn a\\n}"',
  },
]
