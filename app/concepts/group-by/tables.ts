// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 코드의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱과 부등호를 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: Object.groupBy의 결과는 프로토타입이 null이다',
    output: '{"odd":[1,3,5],"even":[2,4]} / true / false undefined / true / TypeError',
  },
  {
    example: '예제 2: Object.assign으로 새 객체에 넣으면 constructor가 읽힌다',
    output: 'true / false true / undefined function / false false',
  },
  {
    example: '예제 3: Object.groupBy와 Map.groupBy의 키',
    output: '["0","1","NaN"] / 2 2 2 / 4 ["number","number","string","number"] / false true',
  },
  {
    example: '예제 4: 그룹이 생기는 순서와 키 목록',
    output: '["2","10","b","a"] / ["b",10,"a",2] / [10,10] [10,10]',
  },
  {
    example: '예제 5: groupBy는 이터러블을 이터레이터로 돈다',
    output:
      '["1:2","2:1"] / 0:1:undefined 1:undefined:undefined 2:3:undefined / ["number","undefined"] / TypeError',
  },
  {
    example: '예제 6: 하위 클래스에서 불러도 Map이다',
    output: 'true / false true / true / [["odd",[1,3]],["even",[2]]]',
  },
]

// 같은 입력을 두 함수에 넣었을 때 결과의 키. 문자열은 따옴표, 심벌은 toString 결과, -0은 -0, 객체·배열 키는 "객체"·"배열"로 쓴다.
// Object 쪽은 Reflect.ownKeys 순서다. concept.test.ts가 행마다 대응 코드를 실행해 대조한다.
export type CompareRow = {
  situation: string
  items: string
  callback: string
  objectKeys: string
  mapKeys: string
}

export const compareRows: CompareRow[] = [
  {
    situation: '숫자와 같은 글자의 문자열',
    items: '[1, "1"]',
    callback: '(x) => x',
    objectKeys: '["1"]',
    mapKeys: '[1, "1"]',
  },
  {
    situation: '-0과 0',
    items: '[-0, 0]',
    callback: '(x) => x',
    objectKeys: '["0"]',
    mapKeys: '[0]',
  },
  {
    situation: 'NaN 두 번',
    items: '[NaN, NaN]',
    callback: '(x) => x',
    objectKeys: '["NaN"]',
    mapKeys: '[NaN]',
  },
  {
    situation: '불리언과 문자열',
    items: '[true, "true"]',
    callback: '(x) => x',
    objectKeys: '["true"]',
    mapKeys: '[true, "true"]',
  },
  {
    situation: 'undefined·null',
    items: '[undefined, "undefined", null]',
    callback: '(x) => x',
    objectKeys: '["undefined", "null"]',
    mapKeys: '[undefined, "undefined", null]',
  },
  {
    situation: '서로 다른 객체',
    items: '[{}, {}]',
    callback: '(x) => x',
    objectKeys: '["[object Object]"]',
    mapKeys: '[객체, 객체]',
  },
  {
    situation: '매번 새 배열',
    items: '["a", "b", "a"]',
    callback: '(x) => [x]',
    objectKeys: '["a", "b"]',
    mapKeys: '[배열, 배열, 배열]',
  },
  {
    situation: '심벌',
    items: '[Symbol.iterator]',
    callback: '(x) => x',
    objectKeys: '[Symbol(Symbol.iterator)]',
    mapKeys: '[Symbol(Symbol.iterator)]',
  },
  {
    situation: '순서',
    items: '["b", 10, "a", 2]',
    callback: '(x) => x',
    objectKeys: '["2", "10", "b", "a"]',
    mapKeys: '["b", 10, "a", 2]',
  },
]
