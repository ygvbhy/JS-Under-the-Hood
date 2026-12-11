// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·실행한 값과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 이미 중단된 signal로 fetch',
    output: 'true AbortError stop / 1 AbortError true true / 2 string true',
  },
  {
    example: '예제 2: fetch 프로미스가 pending일 때의 중단',
    output: 'abort true / rejected AbortError true / microtask',
  },
  {
    example: '예제 3: 이행된 뒤의 중단',
    output: 'fulfilled 200 / json rejected AbortError true / p fulfilled 200',
  },
  {
    example: '예제 4: 리스너의 signal 옵션',
    output: 'count 1 2 / late 0',
  },
  {
    example: '예제 5: 한 번만 일어나는 abort',
    output: 'event first, after / first',
  },
]

// 중단 시점마다 fetch 프로미스와 본문 읽기(json)가 어떻게 되는지. 근거는 예제 번호와 확인용 실행이며 concept.test.ts가 실행으로 대조한다.
export type TimingRow = { moment: string; promise: string; body: string; evidence: string }

export const timingRows: TimingRow[] = [
  {
    moment: 'fetch를 부르기 전(이미 중단된 signal)',
    promise: '요청을 보내는 단계로 가지 않고 그 사유로 거부',
    body: '(Response 없음)',
    evidence: '예제 1',
  },
  {
    moment: 'fetch 프로미스가 pending일 때',
    promise: 'abort() 호출 안에서 그 사유로 거부',
    body: '(Response 없음)',
    evidence: '예제 2',
  },
  {
    moment: '이행된 뒤, 본문을 다 읽기 전',
    promise: '이행된 그대로',
    body: '그 사유로 거부',
    evidence: '예제 3, 확인용 실행',
  },
  {
    moment: '본문을 다 읽은 뒤',
    promise: '이행된 그대로',
    body: '이미 이행된 결과 그대로',
    evidence: '표준의 readable 조건과 프로미스 규칙',
  },
]

// 가짜 서버 조건(숨은 조건). 예제 2만 응답을 늦춘다. 예제 1·4·5는 가짜 서버 경로를 등록하지 않는다.
export type ServerRow = { path: string; status: string; delay: string; body: string; used: string }

export const serverRows: ServerRow[] = [
  {
    path: '/data.json',
    status: '200',
    delay: '0ms',
    body: 'data.json',
    used: '예제 3, 확인용 실행',
  },
  {
    path: '/data.json',
    status: '200',
    delay: '500ms',
    body: 'data.json',
    used: '예제 2',
  },
]
