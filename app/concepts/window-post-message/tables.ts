// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string; reason: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 받는 쪽 출처가 다를 때',
    output: '오류 없음 | 받음 둘',
    reason: '받는 문서의 출처가 둘째 인수의 출처와 다르면 메시지를 버리고 오류로 알리지 않습니다.',
  },
  {
    example: '예제 2: 둘째 인수로 적은 값',
    output: 'example.test SyntaxError | 받음 http://example.test/any/path | 받음 / | 받음 *',
    reason: '둘째 인수에서는 출처만 쓰고, 주소로 읽을 수 없으면 SyntaxError입니다.',
  },
  {
    example: '예제 3: 보낸 쪽 확인하기',
    output: '"null" false | true false',
    reason:
      'allow-same-origin이 없는 sandbox iframe은 출처가 불투명해서 e.origin이 문자열 "null"이고, source는 보낸 창입니다.',
  },
  {
    example: '예제 4: 메시지가 가는 창',
    output: '부모: 나 | 부모: 자식이 받은 가',
    reason: '메시지는 점 앞에 적은 창 하나로 갑니다.',
  },
  {
    example: '예제 5: iframe을 넣자마자 보내기',
    output: '준비됨 | 받음 둘',
    reason:
      '일찍 보낸 메시지는 빈 문서로 가서 나중에 열린 문서가 받지 못하고, 준비 신호 뒤에 보낸 메시지는 받습니다.',
  },
  {
    example: '예제 6: 출처를 비교하는 방법',
    output: 'true true true | false true true | false false true',
    reason: 'startsWith와 includes는 다른 출처도 통과시킵니다.',
  },
]

// 보낸 창과 받는 창이 모두 http://example.test/일 때 window.postMessage(값, target)의 결과.
// target은 둘째 인수로 적은 코드 그대로이고, '(생략)'은 둘째 인수를 주지 않은 것이다.
export type TargetRow = { target: string; result: '전달됨' | '버려짐' | 'SyntaxError' }

export const targetRows: TargetRow[] = [
  { target: "'http://example.test'", result: '전달됨' },
  { target: "'http://example.test/'", result: '전달됨' },
  { target: "'http://example.test/any/path?q=1'", result: '전달됨' },
  { target: "'http://example.test:80'", result: '전달됨' },
  { target: "'HTTP://EXAMPLE.TEST'", result: '전달됨' },
  { target: "'https://example.test'", result: '버려짐' },
  { target: "'http://example.test:8080'", result: '버려짐' },
  { target: "'http://www.example.test'", result: '버려짐' },
  { target: "'/'", result: '전달됨' },
  { target: "'*'", result: '전달됨' },
  { target: '(생략)', result: '전달됨' },
  { target: 'undefined', result: '전달됨' },
  { target: "'example.test'", result: 'SyntaxError' },
  { target: "'//example.test'", result: 'SyntaxError' },
  { target: "'/any/path'", result: 'SyntaxError' },
  { target: "'null'", result: 'SyntaxError' },
  { target: "''", result: 'SyntaxError' },
]

// 부모가 http://example.test/일 때, 부모가 받은 메시지의 e.origin과
// 부모가 '/', 'http://other.test', '*'로 보낸 메시지를 iframe이 받았는지(O, X).
export type FrameRow = {
  frame: string
  origin: string
  slash: 'O' | 'X'
  other: 'O' | 'X'
  star: 'O' | 'X'
}

export const frameRows: FrameRow[] = [
  { frame: 'src="/child"', origin: '"http://example.test"', slash: 'O', other: 'X', star: 'O' },
  { frame: 'srcdoc="…"', origin: '"http://example.test"', slash: 'O', other: 'X', star: 'O' },
  {
    frame: 'sandbox="allow-scripts" src="/child"',
    origin: '"null"',
    slash: 'X',
    other: 'X',
    star: 'O',
  },
  {
    frame: 'sandbox="allow-scripts allow-same-origin" src="/child"',
    origin: '"http://example.test"',
    slash: 'O',
    other: 'X',
    star: 'O',
  },
  {
    frame: 'src="http://other.test/child"',
    origin: '"http://other.test"',
    slash: 'X',
    other: 'O',
    star: 'O',
  },
  {
    frame: 'src="http://other.test:8080/child"',
    origin: '"http://other.test:8080"',
    slash: 'X',
    other: 'X',
    star: 'O',
  },
]
