// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 RegExp.escape의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 사용자가 준 글자를 패턴에 넣기',
    output: 'true false / \\x61\\.b true',
  },
  {
    example: '예제 2: 첫 글자를 바꾸는 이유',
    output: 'false / true / \\x310 \\x61b _a 한a',
  },
  {
    example: '예제 3: 공백과 문장 부호',
    output: '\\[x\\]\\x20\\x2d\\x20y\\/z / ok SyntaxError ok',
  },
  {
    example: '예제 4: 문자 클래스 안에 넣기',
    output: '1,+,1,-,9 / \\+-9 1,+,1,-,9 / \\+\\x2d9 +,-,9',
  },
  {
    example: '예제 5: 뒤에 수량자 붙이기',
    output: 'false true / true false',
  },
  {
    example: '예제 6: 문자열이 아닌 값, 두 번, 바꿀 문자열',
    output: '\\x35 TypeError TypeError / \\. \\\\\\. false true / \\$\\x26',
  },
]

// 글자마다 RegExp.escape가 어떤 표기로 바꾸는지 보인다. 글자는 보이지 않는 것도 있어 코드 포인트로 둔다.
// first는 글자가 맨 앞에 있을 때의 결과, later는 밑줄 뒤에 있을 때의 결과에서 맨 앞의 밑줄을 뺀 것이다.
export type CharRow = {
  label: string
  codePoint: number
  first: string
  later: string
  kind: string
}

export const charRows: CharRow[] = [
  { label: 'a', codePoint: 0x61, first: '\\x61', later: 'a', kind: '영문자' },
  { label: '7', codePoint: 0x37, first: '\\x37', later: '7', kind: '숫자' },
  { label: '_', codePoint: 0x5f, first: '_', later: '_', kind: '그대로' },
  { label: '한', codePoint: 0xd55c, first: '한', later: '한', kind: '그대로' },
  { label: '😀', codePoint: 0x1f600, first: '😀', later: '😀', kind: '그대로' },
  { label: '.', codePoint: 0x2e, first: '\\.', later: '\\.', kind: '문법 문자' },
  { label: '/', codePoint: 0x2f, first: '\\/', later: '\\/', kind: '문법 문자와 같은 표기' },
  { label: '\\', codePoint: 0x5c, first: '\\\\', later: '\\\\', kind: '문법 문자' },
  { label: '-', codePoint: 0x2d, first: '\\x2d', later: '\\x2d', kind: '문장 부호' },
  { label: '공백 (U+0020)', codePoint: 0x20, first: '\\x20', later: '\\x20', kind: '공백' },
  { label: '탭 (U+0009)', codePoint: 0x9, first: '\\t', later: '\\t', kind: '제어 이스케이프' },
  { label: '줄바꿈 (U+000A)', codePoint: 0xa, first: '\\n', later: '\\n', kind: '제어 이스케이프' },
  { label: 'NBSP (U+00A0)', codePoint: 0xa0, first: '\\xa0', later: '\\xa0', kind: '공백' },
  {
    label: '줄 구분자 (U+2028)',
    codePoint: 0x2028,
    first: '\\u2028',
    later: '\\u2028',
    kind: '줄 끝 문자',
  },
  {
    label: 'U+D83D',
    codePoint: 0xd83d,
    first: '\\ud83d',
    later: '\\ud83d',
    kind: '짝 없는 서로게이트',
  },
]
