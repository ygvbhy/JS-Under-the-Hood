// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·실행한 값과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 본문은 F, new.target과 프로토타입은 G',
    output: 'F G function / true false true / hello',
  },
  {
    example: '예제 2: 클래스 상속과 같은 경로',
    output: 'D D / true true true / D field undefined B field',
  },
  {
    example: '예제 3: 생성자 확인과 인수 목록',
    output: 'TypeError / TypeError / TypeError / a',
  },
  {
    example: '예제 4: 슬롯은 target, 프로토타입은 newTarget',
    output: 'false true undefined / [object Date] 0 / true [object Object] / true 5',
  },
  {
    example: '예제 5: apply 트랩과 construct 트랩',
    output: '8 10 function / 1 true false / 7 true',
  },
  {
    example: '예제 6: 호출과 new 가능 여부는 대상이 정한다',
    output: 'object / TypeError / function 1 / TypeError false / TypeError',
  },
]

// 정하는 쪽은 Reflect.construct(target, 인수 목록, newTarget)의 두 인수 이름이다. 근거는 예제 출력 줄이나 확인용 코드이며 concept.test.ts가 실행으로 대조한다.
export type RoleRow = { item: string; decider: string; evidence: string }

export const roleRows: RoleRow[] = [
  {
    item: '실행되는 본문과 필드 초기화',
    decider: 'target',
    evidence:
      '예제 1에서 G body가 출력되지 않는다. 예제 2의 출력 3번째 줄에서 d2.y가 undefined이다.',
  },
  {
    item: 'new.target',
    decider: 'newTarget',
    evidence: '예제 1의 출력 1번째 줄 중 두 번째 값 G, 예제 2의 출력 1번째 줄 D D.',
  },
  {
    item: '새 객체의 프로토타입(기반 생성자, 또는 newTarget으로 객체를 만드는 내장 생성자가 새 객체를 만들 때)',
    decider: 'newTarget의 prototype. 객체가 아니면 target 종류에 따른 기본 프로토타입.',
    evidence: '예제 1의 b.hello()와 b.early, 예제 4의 출력 4번째 줄.',
  },
  {
    item: '내부 슬롯',
    decider: 'target',
    evidence: '예제 4의 출력 2번째 줄 [object Date] 0과 출력 3번째 줄 [object Object].',
  },
  {
    item: '결과 값',
    decider:
      'target의 [[Construct]]. 본문이 객체를 돌려주면 그 객체, 프록시이면 construct 트랩의 결과.',
    evidence: '예제 5의 o.arg와 o.nt, 본문의 확인용 코드(본문이 돌려준 객체).',
  },
]

// 프록시가 이 내부 메서드를 갖는 조건은 대상이 정한다(ProxyCreate). 예제 5·6과 확인용 코드를 concept.test.ts가 실행해 대조한다.
export type TrapRow = {
  operation: string
  internal: string
  trap: string
  reflectFn: string
  condition: string
}

export const trapRows: TrapRow[] = [
  {
    operation: 'p(…), p.call(…)',
    internal: '[[Call]]',
    trap: 'apply(target, thisArg, 인수 배열)',
    reflectFn: 'Reflect.apply',
    condition: '대상이 [[Call]]을 가진 값일 때',
  },
  {
    operation: 'new p(…), Reflect.construct(p, …)',
    internal: '[[Construct]]',
    trap: 'construct(target, 인수 배열, newTarget)',
    reflectFn: 'Reflect.construct',
    condition: '대상이 생성자([[Construct]]를 가진 값)일 때',
  },
]
