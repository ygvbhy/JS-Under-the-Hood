// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 코드의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱과 부등호를 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 인수는 size·has·keys를 가진 객체면 된다',
    output: '[1,2,3] | TypeError | 2 | [1,2,4]',
  },
  {
    example: '예제 2: size·has·keys를 차례로 읽으며 하나씩 검사한다',
    output:
      'get size / get has / get keys / keys | get size / get has / get keys / has 1 / has 2 | TypeError | TypeError',
  },
  {
    example: '예제 3: difference는 원래 Set의 원소 수와 인수의 size를 비교한다',
    output: '[1,3] has 1 / has 2 / has 3 | [1,3] keys',
  },
  {
    example: '예제 4: 결과 순서는 메서드와 분기가 정한다',
    output: '[3,2] | [2,3] | [1,2] [1,2] | [3,1,2,0]',
  },
  {
    example: '예제 5: isSubsetOf와 isSupersetOf는 size만으로 false를 정하기도 한다',
    output: 'false [] | true ["has 1","has 2"] | false []',
  },
]

// a = new Set([1, 2, 3]), b = { size, has(v) { return v === 2 }, keys() { return [2].values() } }일 때
// 일곱 메서드가 b.size 10과 1에서 부른 것과 결과. 부른 것이 없으면 '없음'. concept.test.ts가 행마다 대응 코드를 실행해 대조한다.
export type CompareRow = {
  method: string
  callsLarge: string
  resultLarge: string
  callsSmall: string
  resultSmall: string
}

export const compareRows: CompareRow[] = [
  {
    method: 'union',
    callsLarge: 'keys',
    resultLarge: '[1,2,3]',
    callsSmall: 'keys',
    resultSmall: '[1,2,3]',
  },
  {
    method: 'intersection',
    callsLarge: 'has 1, has 2, has 3',
    resultLarge: '[2]',
    callsSmall: 'keys',
    resultSmall: '[2]',
  },
  {
    method: 'difference',
    callsLarge: 'has 1, has 2, has 3',
    resultLarge: '[1,3]',
    callsSmall: 'keys',
    resultSmall: '[1,3]',
  },
  {
    method: 'symmetricDifference',
    callsLarge: 'keys',
    resultLarge: '[1,3]',
    callsSmall: 'keys',
    resultSmall: '[1,3]',
  },
  {
    method: 'isSubsetOf',
    callsLarge: 'has 1',
    resultLarge: 'false',
    callsSmall: '없음',
    resultSmall: 'false',
  },
  {
    method: 'isSupersetOf',
    callsLarge: '없음',
    resultLarge: 'false',
    callsSmall: 'keys',
    resultSmall: 'true',
  },
  {
    method: 'isDisjointFrom',
    callsLarge: 'has 1, has 2',
    resultLarge: 'false',
    callsSmall: 'keys',
    resultSmall: 'false',
  },
]
