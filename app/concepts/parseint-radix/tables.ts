// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·실행한 값과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: map은 인덱스를 둘째 인수로 넘긴다',
    output: '1,NaN,NaN / 3,3,3 / 1 NaN NaN',
  },
  {
    example: '예제 2: 기수가 0이면 10진수, 0이 아니고 2~36 밖이면 NaN',
    output: '11 11 3 37 / NaN NaN NaN NaN / 10,NaN,2,3',
  },
  {
    example: '예제 3: 그 기수의 숫자가 아닌 글자에서 멈춘다',
    output: '1 NaN 255 15 / 35 35 NaN / 7,NaN,NaN,NaN,NaN,NaN,NaN,NaN,7',
  },
  {
    example: '예제 4: 기수도 ToInt32로 바뀐다',
    output: '3 17 11 / 3 17',
  },
  {
    example: '예제 5: 0x 접두사는 기수가 0이거나 16일 때만 뗀다',
    output: '16 16 16 0 / 26 NaN 1',
  },
  {
    example: '예제 6: 인수 하나만 쓰는 함수, 기수를 고정하는 화살표 함수',
    output: '1,2,3 1,2,3 / 1.5,2,3 / NaN,0,7 12,NaN,7',
  },
]

// arg는 표에 보이는 글자이자 concept.test.ts가 실행하는 식이다.
export type RadixRow = { arg: string; int32: string; radix: string; value: string }

export const radixRows: RadixRow[] = [
  { arg: 'undefined', int32: '0', radix: '10(0x로 시작하면 16)', value: '11' },
  { arg: '0', int32: '0', radix: '10(0x로 시작하면 16)', value: '11' },
  { arg: 'NaN', int32: '0', radix: '10(0x로 시작하면 16)', value: '11' },
  { arg: '2.9', int32: '2', radix: '2', value: '3' },
  { arg: "'16'", int32: '16', radix: '16(0x 접두사 허용)', value: '17' },
  { arg: '4294967298', int32: '2', radix: '2', value: '3' },
  { arg: '1', int32: '1', radix: '없음(NaN을 돌려줌)', value: 'NaN' },
  { arg: '37', int32: '37', radix: '없음(NaN을 돌려줌)', value: 'NaN' },
  { arg: '-1', int32: '-1', radix: '없음(NaN을 돌려줌)', value: 'NaN' },
]

// callback은 표에 보이는 글자이자 concept.test.ts가 map에 넘겨 실행하는 식이다.
export type CallbackRow = { callback: string; params: string; index: string; result: string }

export const callbackRows: CallbackRow[] = [
  { callback: 'parseInt', params: '문자열, 기수', index: '기수로 쓰인다', result: '1,NaN,NaN' },
  { callback: 'Number', params: '값 하나', index: '쓰지 않는다', result: '1,2,3' },
  { callback: 'parseFloat', params: '문자열 하나', index: '쓰지 않는다', result: '1,2,3' },
  {
    callback: '(s) => parseInt(s, 10)',
    params: 's 하나(parseInt에는 s와 10을 넘긴다)',
    index: '받을 매개변수가 없어 parseInt에 전달되지 않는다',
    result: '1,2,3',
  },
]
