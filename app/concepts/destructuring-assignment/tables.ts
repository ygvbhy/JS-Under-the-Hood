// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·확인용 탐침 결과와 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 중간에 TypeError가 나도 남는 앞 대입',
    output: 'TypeError / 1 old y',
  },
  {
    example: '예제 2: 배열 패턴의 대상 평가와 값 꺼내기',
    output: 'src tgt0 next set0=1 tgt1 next set1=2 return',
  },
  {
    example: '예제 3: 객체 패턴의 키, 대상, 값 읽기, 기본값',
    output: 'key:a tgt0 get:a def set0=D tgt1 get:b set1=B',
  },
  {
    example: '예제 4: 자기 차례에 평가되는 대상',
    output: '["X","Y","c"] 2 / ["p","Z"] 1',
  },
  {
    example: '예제 5: null[key()] 대상의 오류 시점',
    output: 'src next key next return TypeError / 1',
  },
]

export type SummaryRow = { kind: string; order: string }

export const summaryRows: SummaryRow[] = [
  {
    kind: '단순 대입 대상 = 식',
    order: '대상 → 오른쪽 식 → 대입',
  },
  {
    kind: '배열 패턴 [대상 = 기본값] = 식',
    order:
      '오른쪽 식 → 이터레이터 얻기(이터러블이 아니면 TypeError) → 요소마다(대상 → 끝나지 않았으면 다음 값 → 값이 undefined면 기본값 → 대입) → 끝나지 않았으면 닫기',
  },
  {
    kind: '객체 패턴 ({ [키]: 대상 = 기본값 } = 식)',
    order:
      '오른쪽 식 → null·undefined 확인(명세, 표 위 문장 참고) → 프로퍼티마다(키 → 대상 → 값 읽기 → 값이 undefined면 기본값 → 대입)',
  },
  {
    kind: '배열 요소의 대상이 패턴 [{ a: 대상 }] = 식',
    order:
      '오른쪽 식 → 이터레이터 얻기 → 다음 값 → 안쪽 패턴(그 패턴의 행을 따른다. 이 예는 객체 패턴이라 꺼낸 값의 null·undefined 확인 → 대상 → 값 읽기 → 대입) → 끝나지 않았으면 닫기',
  },
]
