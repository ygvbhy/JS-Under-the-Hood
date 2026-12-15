// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 코드의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: finally 안의 yield는 return()의 결과가 되고 제너레이터를 다시 멈춘다',
    output: '정리 시작 / 정리 중 false / 정리 끝 / 중단 true / undefined true',
  },
  {
    example: '예제 2: finally의 yield에 넘긴 next 인수는 앞선 return 완료를 바꾸지 않는다',
    output: 'f1 false / a = V / f2 false / x true',
  },
  {
    example: '예제 3: finally의 return과 throw는 return()의 인수를 대신한다',
    output: '덮음 true / 잡음: 정리 실패 / undefined true',
  },
  {
    example: '예제 4: finally의 yield에서 멈춘 동안 return()을 다시 부르면 새 return이 일어난다',
    output: 'f1 false / y true / undefined true',
  },
  {
    example: '예제 5: break가 부른 return()이 finally의 yield에서 멈추면 값은 버려진다',
    output: '받음 1 / 정리 시작 / 루프 뒤 / 정리 끝 / undefined true',
  },
  {
    example: '예제 6: 이터레이터가 남은 채 디스트럭처링이 끝나면 같은 닫기를 거친다',
    output:
      '정리 시작 / 받음 a / 정리 끝 / undefined true / one 정리 / 1 undefined / return 불림 / s = 1',
  },
  {
    example: '예제 7: break가 부른 return()에서 finally가 던진 예외는 for...of 문에서 나온다',
    output: '바깥 catch: 정리 실패',
  },
  {
    example: '예제 8: 멈춘 yield가 try 밖이면 break 뒤 제너레이터는 끝난다',
    output: '받음 0 / undefined true',
  },
]

// finally 블록의 모양별로 부른 호출의 결과와 그다음 next()의 결과를 비교한다. concept.test.ts가 행마다 대응 코드를 실행해 대조한다.
export type CompareRow = { finallyBlock: string; call: string; result: string; nextResult: string }

export const compareRows: CompareRow[] = [
  {
    finallyBlock: '비어 있음(정상으로 끝남)',
    call: "return('x')",
    result: 'x true',
    nextResult: 'undefined true',
  },
  {
    finallyBlock: "yield 'f'가 있음",
    call: "return('x')",
    result: 'f false',
    nextResult: 'x true',
  },
  {
    finallyBlock: "return 'o'로 끝남",
    call: "return('x')",
    result: 'o true',
    nextResult: 'undefined true',
  },
  {
    finallyBlock: "throw 'e'로 끝남",
    call: "return('x')",
    result: 'e를 던짐',
    nextResult: 'undefined true',
  },
  {
    finallyBlock: "yield 'f'가 있음",
    call: "return('x') 뒤 return('y')",
    result: 'y true',
    nextResult: 'undefined true',
  },
  {
    finallyBlock: "yield 'f'가 있음",
    call: "return('x') 뒤 throw('T')",
    result: 'T를 던짐',
    nextResult: 'undefined true',
  },
]
