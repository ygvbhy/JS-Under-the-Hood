// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·확인용 탐침 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 떼어 낸 화살표 필드와 메서드',
    output: '1 2 2 / true true true',
  },
  {
    example: '예제 2: 인스턴스마다 새 함수인 자기 프로퍼티',
    output: 'true false false true / false true / 2 1 ["count","inc"]',
  },
  {
    example: '예제 3: 필드에 둔 화살표 함수와 일반 함수',
    output: 'true true / true true / true',
  },
  {
    example: '예제 4: 하위 클래스의 같은 이름 메서드와 필드',
    output: 'base field child+base method undefined / true child method / child field',
  },
]

export type SummaryRow = {
  kind: string
  where: string
  perInstance: string
  detached: string
  override: string
  superLookup: string
}

export const summaryRows: SummaryRow[] = [
  {
    kind: '메서드 m() {}',
    where: 'prototype(열거되지 않음)',
    perInstance: '아니오',
    detached: 'undefined',
    override: '하위 클래스 메서드가 쓰인다',
    superLookup: '부모 메서드를 찾는다',
  },
  {
    kind: '화살표 함수 필드 f = () => {}',
    where: '인스턴스의 자기 프로퍼티(열거됨)',
    perInstance: '예',
    detached: '그 인스턴스',
    override: '필드에 가려진다',
    superLookup: '찾지 못한다',
  },
  {
    kind: '일반 함수 필드 g = function () {}',
    where: '인스턴스의 자기 프로퍼티(열거됨)',
    perInstance: '예',
    detached: 'undefined',
    override: '필드에 가려진다',
    superLookup: '찾지 못한다',
  },
]
