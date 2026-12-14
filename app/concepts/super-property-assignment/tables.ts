// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 부모 쪽 데이터 프로퍼티는 그대로, this에 자기 x가 생긴다',
    output: '2 1 / true 1',
  },
  {
    example: '예제 2: super.count += 1은 부모 쪽 값을 읽고 this에 쓴다',
    output: '1 1 0',
  },
  {
    example: '예제 3: super.v = 3은 서브클래스의 setter를 건너뛴다',
    output: '1 false / 1 true 3 1',
  },
  {
    example: '예제 4: 부모 쪽이 막으면 TypeError이고 this에도 만들지 않는다',
    output: 'TypeError / TypeError / false false getter 1',
  },
]

// 부모 쪽에서 처음 만난 x마다 super.x = v의 결과를 비교한다. 근거는 예제 번호 등이고 concept.test.ts가 대조한다.
export type CompareRow = { found: string; result: string; evidence: string }

export const compareRows: CompareRow[] = [
  {
    found: '없음',
    result: 'this에 자기 x(this에 자기 x가 없을 때)',
    evidence: '확인용 코드 1',
  },
  {
    found: '쓰기 가능한 데이터 프로퍼티',
    result: 'this에 자기 x(this에 자기 x가 없을 때), 부모 쪽 값은 그대로',
    evidence: '예제 1',
  },
  {
    found: 'setter가 있는 접근자',
    result: 'setter를 this로 호출, 자기 x는 생기지 않음',
    evidence: '클래스의 getter와 setter 예제 3',
  },
  {
    found: '쓰기 불가 데이터 프로퍼티',
    result: '대입 실패(strict mode 코드에서는 TypeError)',
    evidence: '예제 4',
  },
  {
    found: 'getter만 있는 접근자',
    result: '대입 실패(strict mode 코드에서는 TypeError)',
    evidence: '예제 4',
  },
]
