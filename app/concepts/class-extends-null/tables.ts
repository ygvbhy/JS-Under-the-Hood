// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·실행한 값과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 정의는 성공하고 new가 TypeError',
    output: 'defined function / TypeError / true null',
  },
  {
    example: '예제 2: super()의 인수는 생성자 검사보다 먼저 평가된다',
    output: 'start > arg > TypeError',
  },
  {
    example: '예제 3: super() 없이 끝나면 ReferenceError, 객체를 return하면 그 객체',
    output: 'ReferenceError / true hi undefined',
  },
  {
    example: '예제 4: prototype 프로퍼티가 null인 생성자 함수는 상속할 수 있다',
    output: 'true true / true undefined',
  },
]

// 만드는 방법마다 결과를 비교한다. 근거는 예제 번호이고 concept.test.ts가 예제 출력과 대조한다.
export type CompareRow = {
  how: string
  result: string
  chain: string
  toString: string
  evidence: string
}

export const compareRows: CompareRow[] = [
  {
    how: 'new N() (extends null, 기본 생성자)',
    result: 'TypeError',
    chain: '-',
    toString: '-',
    evidence: '예제 1',
  },
  {
    how: '생성자에서 return Object.create(M.prototype) (extends null)',
    result: 'M의 인스턴스',
    chain: 'M.prototype 다음 null',
    toString: '없음',
    evidence: '예제 3',
  },
  {
    how: 'new C() (prototype 프로퍼티가 null인 생성자 함수 F를 extends)',
    result: 'C의 인스턴스',
    chain: 'C.prototype 다음 null',
    toString: '없음',
    evidence: '예제 4',
  },
]
