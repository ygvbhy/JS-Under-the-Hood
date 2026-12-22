// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 칸별 정규식의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 단어 문자는 영문자·숫자·밑줄뿐이다',
    output: 'true false false / a,1,_',
  },
  {
    example: '예제 2: 경계는 단어 문자와 아닌 것이 만나는 위치다',
    output: '|cat|, |a_1| / 한글|a| 공부 / |한|글|',
  },
  {
    example: '예제 3: 한글이나 하이픈이 붙어도 경계가 될 수 있다',
    output: 'true true false false / false true',
  },
  {
    example: '예제 4: \\p는 u나 v 플래그가 있어야 유니코드 속성 이스케이프다',
    output: 'p p,L,한글 / p{L} false',
  },
  {
    example: '예제 5: 탐색과 \\p로 경계를 직접 쓴다',
    output:
      '한글 한글날 옛한글 (한글) 한글은 한글2 한글_a / # 한글날 옛한글 (#) 한글은 한글2 한글_a',
  },
  {
    example: '예제 6: 문자 클래스와 문자열 안의 \\b는 백스페이스다',
    output: 'false true true / false false true',
  },
]

// 글자마다 어느 집합에 드는지 보인다. 글자는 보이지 않는 것도 있어 코드 포인트로 둔다.
export type CharRow = {
  label: string
  codePoint: number
  w: string
  letter: string
  mark: string
  number: string
  set: string
}

export const charRows: CharRow[] = [
  { label: 'a', codePoint: 0x61, w: '○', letter: '○', mark: '×', number: '×', set: '○' },
  { label: '1', codePoint: 0x31, w: '○', letter: '×', mark: '×', number: '○', set: '○' },
  { label: '_', codePoint: 0x5f, w: '○', letter: '×', mark: '×', number: '×', set: '○' },
  { label: 'é (U+00E9)', codePoint: 0xe9, w: '×', letter: '○', mark: '×', number: '×', set: '○' },
  { label: '한', codePoint: 0xd55c, w: '×', letter: '○', mark: '×', number: '×', set: '○' },
  {
    label: '결합 양음 부호 (U+0301)',
    codePoint: 0x301,
    w: '×',
    letter: '×',
    mark: '○',
    number: '×',
    set: '○',
  },
  { label: '-', codePoint: 0x2d, w: '×', letter: '×', mark: '×', number: '×', set: '×' },
]
