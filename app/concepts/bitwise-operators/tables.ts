// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·실행한 값과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: x | 0과 ~~x는 0 쪽으로 버린다',
    output: '3 -3 / 3 -3 / -4 -3',
  },
  {
    example: '예제 2: 2의 32제곱으로 나눈 나머지를 부호 있는 32비트 범위로',
    output: '2147483647 -2147483648 / 0 5 2147483647 / 1410065408 0',
  },
  {
    example: '예제 3: 숫자가 아닌 피연산자는 먼저 숫자로',
    output: '0 0 0 / 0 0 1 / 12 0 16 7',
  },
  {
    example: '예제 4: 비트별 연산과 비트 부정',
    output: '1 7 6 / -6 5 0 / 255 2',
  },
  {
    example: '예제 5: 시프트 횟수는 32로 나눈 나머지',
    output: '1073741824 -2147483648 1 2 / -4 -3 15 / -1 4294967295 -2147483648',
  },
  {
    example: '예제 6: &·^·|는 ===보다, 시프트는 +보다 늦게 묶인다',
    output: '0 true / 6 1 / true 3 1',
  },
]

export type BitRow = { expr: string; bits: string; value: string; note?: string }

export const bitRows: BitRow[] = [
  { expr: '5', bits: '00000000 00000000 00000000 00000101', value: '5' },
  { expr: '3', bits: '00000000 00000000 00000000 00000011', value: '3' },
  { expr: '5 & 3', bits: '00000000 00000000 00000000 00000001', value: '1' },
  { expr: '5 | 3', bits: '00000000 00000000 00000000 00000111', value: '7' },
  { expr: '5 ^ 3', bits: '00000000 00000000 00000000 00000110', value: '6' },
  { expr: '~5', bits: '11111111 11111111 11111111 11111010', value: '-6' },
  { expr: '-6', bits: '11111111 11111111 11111111 11111010', value: '-6' },
  { expr: '7', bits: '00000000 00000000 00000000 00000111', value: '7' },
  { expr: '-6 & 7', bits: '00000000 00000000 00000000 00000010', value: '2' },
  { expr: '-8', bits: '11111111 11111111 11111111 11111000', value: '-8' },
  { expr: '-8 >> 1', bits: '11111111 11111111 11111111 11111100', value: '-4' },
  { expr: '-8 >>> 28', bits: '00000000 00000000 00000000 00001111', value: '15' },
  { expr: '-1', bits: '11111111 11111111 11111111 11111111', value: '-1' },
  {
    expr: '-1 >>> 0',
    bits: '11111111 11111111 11111111 11111111',
    value: '4294967295',
    note: '부호 없는 비트열로 읽음',
  },
]

export type SummaryRow = { op: string; convert: string; result: string }

export const summaryRows: SummaryRow[] = [
  {
    op: '&, |, ^',
    convert: '두 피연산자 모두 ToInt32',
    result: '32비트 2의 보수 비트열로 비트마다 계산한 값(부호 있는 32비트 정수)',
  },
  {
    op: '~',
    convert: 'ToInt32',
    result: '모든 비트를 뒤집은 값. -ToInt32(x) - 1과 같다',
  },
  {
    op: '<<',
    convert: '왼쪽 ToInt32, 횟수 n은 ToUint32 뒤 32로 나눈 0 이상의 나머지',
    result:
      '왼쪽으로 n비트 민 32비트 2의 보수 비트열이 나타내는 값. 밀려난 비트는 버려지고 맨 앞 비트가 1이면 음수다(1 << 31은 -2147483648)',
  },
  {
    op: '>>',
    convert: '왼쪽 ToInt32, 횟수 n은 위와 같음',
    result:
      '맨 앞 비트를 채운 결과. ToInt32를 거친 왼쪽 값을 2의 n제곱으로 나누고 내림한 값과 같다',
  },
  {
    op: '>>>',
    convert: '왼쪽 ToUint32, 횟수 n은 위와 같음',
    result: '0을 채운 값(0 이상 2의 32제곱 미만)',
  },
]
