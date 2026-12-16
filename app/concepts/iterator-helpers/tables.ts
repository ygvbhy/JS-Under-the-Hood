// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대응 코드의 실행 결과로 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: map은 next가 불릴 때 값을 하나씩 꺼낸다',
    output:
      'map을 부른 뒤 / next 1 / map 1 / {"value":10,"done":false} / next 2 / map 2 / {"value":20,"done":false}',
  },
  {
    example: '예제 2: filter와 map 체인: 배열과 이터레이터',
    output:
      'filter 1 / filter 2 / filter 3 / filter 4 / map 2 / map 4 / [4,16] / --- / filter 1 / filter 2 / map 2 / filter 3 / filter 4 / map 4 / [4,16]',
  },
  {
    example: '예제 3: take는 다음 next에서 원본을 닫는다',
    output:
      'next 1 / {"value":1,"done":false} / next 2 / {"value":2,"done":false} / 두 값을 받은 뒤 / return / {"done":true} / {"done":true} / next 1 / next 2 / return / [1,2]',
  },
  {
    example: '예제 4: return이 없는 원본은 닫아도 그대로다',
    output: 'undefined / [1,2] / [3,4,5]',
  },
  {
    example: '예제 5: break와 return()은 원본까지 닫는다',
    output: 'next 1 / 10 / next 2 / 20 / return / --- / return / {"done":true} / {"done":true}',
  },
  {
    example: '예제 6: find는 부르는 동안 값을 꺼내고 찾으면 닫는다',
    output: 'filter를 부른 뒤 / next 1 / next 2 / next 3 / next 4 / next 5 / next 6 / return / 6',
  },
  {
    example: '예제 7: 헬퍼가 있는 이터레이터와 Iterator.from',
    output: 'undefined / false function / [1,1] / function true / true false',
  },
]

// 이터레이터 헬퍼를 부르는 순간 무엇을 하나. 원본은 값 1, 2, 3을 내고 next와 return을 기록한다.
// log는 부르는 동안 원본에 남은 기록(없으면 '없음'), result는 헬퍼면 Object.prototype.toString 결과, 그 밖에는 JSON.stringify 값이다.
// concept.test.ts가 행마다 같은 원본으로 호출을 실행해 대조한다.
export type MethodRow = { call: string; returns: string; log: string; result: string }

export const methodRows: MethodRow[] = [
  {
    call: 'map((x) => x * 10)',
    returns: '헬퍼 결과',
    log: '없음',
    result: '[object Iterator Helper]',
  },
  {
    call: 'filter((x) => x > 1)',
    returns: '헬퍼 결과',
    log: '없음',
    result: '[object Iterator Helper]',
  },
  { call: 'take(1)', returns: '헬퍼 결과', log: '없음', result: '[object Iterator Helper]' },
  { call: 'drop(1)', returns: '헬퍼 결과', log: '없음', result: '[object Iterator Helper]' },
  {
    call: 'flatMap((x) => [x, x])',
    returns: '헬퍼 결과',
    log: '없음',
    result: '[object Iterator Helper]',
  },
  {
    call: 'toArray()',
    returns: '배열',
    log: 'next 1 / next 2 / next 3 / next 4',
    result: '[1,2,3]',
  },
  {
    call: 'forEach((x) => {})',
    returns: 'undefined',
    log: 'next 1 / next 2 / next 3 / next 4',
    result: 'undefined',
  },
  {
    call: 'reduce((a, b) => a + b)',
    returns: '값',
    log: 'next 1 / next 2 / next 3 / next 4',
    result: '6',
  },
  {
    call: 'some((x) => x === 2)',
    returns: '불리언',
    log: 'next 1 / next 2 / return',
    result: 'true',
  },
  {
    call: 'every((x) => x < 2)',
    returns: '불리언',
    log: 'next 1 / next 2 / return',
    result: 'false',
  },
  { call: 'find((x) => x === 2)', returns: '값', log: 'next 1 / next 2 / return', result: '2' },
]
