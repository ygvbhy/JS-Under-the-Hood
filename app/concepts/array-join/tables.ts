// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 식의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: null과 undefined 요소는 빈 문자열이 된다',
    output: ',,1 null undefined / [] [--0-false]',
  },
  {
    example: '예제 2: 구멍도 빈 문자열이 되고 구분자는 그대로 붙는다',
    output: '2 -1 1,,3 / [aa]',
  },
  {
    example: '예제 3: 요소가 배열이면 바깥 구분자와 상관없이 쉼표로 이은 문자열이 된다',
    output: '1,2,3 1-2,3 / [] [object Object]',
  },
  {
    example: '예제 4: 기본값 쉼표는 구분자가 undefined일 때만 쓰인다',
    output: '1,2 1,2 / 1null2 12',
  },
  {
    example: '예제 5: 배열의 toString은 join을 부르고, 요소가 배열이면 그 배열의 toString을 거친다',
    output: 'J J J / T T T 1,2',
  },
]

// 값마다 String(값), join의 요소일 때, 구분자일 때의 결과를 비교한다. concept.test.ts가 칸마다 대응 식을 실행해 대조한다.
export type CompareRow = { value: string; asString: string; asElement: string; asSeparator: string }

export const compareRows: CompareRow[] = [
  { value: 'null', asString: "'null'", asElement: '빈 문자열', asSeparator: "'null'" },
  {
    value: 'undefined',
    asString: "'undefined'",
    asElement: '빈 문자열',
    asSeparator: '쉼표(기본값)',
  },
  {
    value: '구멍',
    asString: '값 없음',
    asElement: '빈 문자열(프로토타입 체인에 그 인덱스가 없을 때)',
    asSeparator: '해당 없음',
  },
  { value: '-0', asString: "'0'", asElement: "'0'", asSeparator: "'0'" },
  { value: '[2, [3]]', asString: "'2,3'", asElement: "'2,3'", asSeparator: "'2,3'" },
]
