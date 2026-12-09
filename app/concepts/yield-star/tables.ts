// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·확인용 탐침 결과와 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: next와 throw는 안쪽에 같은 메서드가 있으면 안쪽으로 넘어간다',
    output: '["i1","i2","rec","o","done"] / got X | caught E | fin | r=ret',
  },
  {
    example: '예제 2: return은 안쪽 return을 부르고 yield* 자리에서 진행된다',
    output:
      '{"value":"x","done":true} / inner fin | outer fin / return(x) / {"value":"R","done":true}',
  },
  {
    example: '예제 3: 안쪽에 throw가 없으면 닫고 TypeError',
    output: 'closed | outer caught TypeError false',
  },
  {
    example: '예제 4: 배열에 위임하면',
    output: 'undefined undefined / caught TypeError false / true / {"value":"x","done":true}',
  },
  {
    example: '예제 5: yield*와 for...of로 다시 내보내기의 차이',
    output: 'yield*: got X | caught E | fin / for...of: got undefined | fin | outer caught E',
  },
  {
    example: '예제 6: 안쪽 next의 인수와 결과',
    output: 'a=B undefined C / true true',
  },
]

export type SummaryRow = { call: string; present: string; absent: string }

export const summaryRows: SummaryRow[] = [
  {
    call: 'next(x)',
    present:
      '안쪽 next(x)를 부른다(위임이 시작될 때 첫 호출은 undefined). 끝나지 않은 결과는 그대로 바깥 결과, 끝난 결과의 value는 yield* 식의 값',
    absent: '다루지 않음',
  },
  {
    call: 'throw(e)',
    present:
      '안쪽 throw(e)를 부르고 결과를 next와 같이 처리한다. 안쪽이 던지면 바깥의 yield* 자리에서 그 예외가 난다',
    absent: '안쪽을 닫고(return이 있으면 부른다) TypeError. 원래 예외는 전달되지 않는다',
  },
  {
    call: 'return(v)',
    present:
      '안쪽 return(v)를 부른다. 끝난 결과면 yield* 자리에서 그 value로 return이 진행되고(바깥 finally는 실행된다), 끝나지 않은 결과면 그 결과를 바깥 결과로 내보내고 위임을 계속한다',
    absent: '안쪽을 부르지 않고 yield* 자리에서 v로 return이 진행된다',
  },
]
