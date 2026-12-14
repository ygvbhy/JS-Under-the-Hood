// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 식의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 탐색은 위치만 확인하고 글자를 소비하지 않는다',
    output: 'price #100 price #00 / [] 1',
  },
  {
    example: '예제 2: 부정 탐색 안의 그룹은 번호를 받지만 값은 undefined다',
    output: 'a [undefined] 2 / a [a] 2',
  },
  {
    example: '예제 3: 탐색 안으로는 되돌아가지 않지만 안의 그룹은 역참조할 수 있다',
    output: 'null 12x1,1 12x12,12',
  },
  {
    example: '예제 4: 후방 탐색은 왼쪽 글자를 확인한다',
    output: '1,3 2 / null null',
  },
  {
    example: '예제 5: 후방 탐색 안은 이어진 부분을 오른쪽부터 매치한다',
    output: '1 053 105 3 / null b,a',
  },
]

// 네 가지 탐색의 형태를 비교한다. concept.test.ts가 행마다 대응 식을 실행해 대조한다.
export type CompareRow = { form: string; checks: string; matchesWhen: string; inner: string }

export const compareRows: CompareRow[] = [
  {
    form: '(?=X)',
    checks: '오른쪽',
    matchesWhen: 'X가 매치되면',
    inner: '안쪽이 잡은 값이 남음',
  },
  { form: '(?!X)', checks: '오른쪽', matchesWhen: 'X가 매치되지 않으면', inner: 'undefined' },
  {
    form: '(?<=X)',
    checks: '왼쪽',
    matchesWhen: 'X가 매치되면',
    inner: '안쪽이 잡은 값이 남음',
  },
  {
    form: '(?<!X)',
    checks: '왼쪽',
    matchesWhen: 'X가 매치되지 않으면',
    inner: 'undefined',
  },
]
