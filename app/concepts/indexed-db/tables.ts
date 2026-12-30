// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string; reason: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 기다린 뒤에 put하기',
    output: 'TransactionInactiveError | 하나 undefined',
    reason:
      '타이머가 끝난 뒤에 이어지는 코드에서는 트랜잭션이 active가 아니라 둘째 put이 예외를 던지고, 앞의 put은 남습니다.',
  },
  {
    example: '예제 2: await해도 이어지는 경우',
    output: 'complete | ["하나","하나 둘","하나 둘 셋"]',
    reason: 'put을 부르는 때마다 트랜잭션이 active라서 세 값을 모두 저장합니다.',
  },
  {
    example: '예제 3: 아직 끝나지 않은 트랜잭션',
    output: '진행 중 TransactionInactiveError | complete ["요청 안"]',
    reason:
      '트랜잭션이 끝나지 않았어도 타이머가 끝난 뒤에 이어지는 코드에서는 요청을 받지 않고, 요청의 이벤트 안에서는 받습니다.',
  },
  {
    example: '예제 4: 예외가 났을 때 앞의 put',
    output: 'a 다음에 실패 complete | 새 값 | a 다음에 실패 abort | undefined',
    reason: 'await로 이어 쓴 코드의 예외는 되돌리지 않고, abort()는 success가 온 값도 되돌립니다.',
  },
  {
    example: '예제 5: catch로 잡은 요청의 오류',
    output: 'ConstraintError abort | undefined | ConstraintError complete | 처음',
    reason:
      '요청의 실패는 error 이벤트에서 preventDefault()를 부르지 않으면 트랜잭션 전체를 되돌립니다.',
  },
  {
    example: '예제 6: 미리 만들어 둔 트랜잭션',
    output: 'complete | TransactionInactiveError | 하나',
    reason:
      '한 번도 요청하지 않은 트랜잭션도 다른 트랜잭션이 끝나기를 기다리는 동안 active가 아니게 됩니다.',
  },
]

// 쓰기 트랜잭션에서 put을 부르고 code를 실행한 뒤 put을 한 번 더 부른 결과. kind는 다음 줄을 이어 준 것이다.
export type WaitRow = { code: string; kind: string; result: '성공' | 'TransactionInactiveError' }

export const waitRows: WaitRow[] = [
  { code: '(기다리지 않음)', kind: '없음', result: '성공' },
  { code: 'await null', kind: '마이크로태스크', result: '성공' },
  { code: 'for (let i = 0; i < 100; i++) await null', kind: '마이크로태스크', result: '성공' },
  { code: 'await new Promise((r) => queueMicrotask(r))', kind: '마이크로태스크', result: '성공' },
  { code: "await result(store.get('a'))", kind: '이 트랜잭션의 요청', result: '성공' },
  {
    code: "await Promise.all([result(store.get('a')), result(store.get('x'))])",
    kind: '이 트랜잭션의 요청',
    result: '성공',
  },
  {
    code: "await result(store.get('a')).then(() => wait(0))",
    kind: '요청 뒤의 타이머',
    result: 'TransactionInactiveError',
  },
  { code: 'await wait(0)', kind: '타이머', result: 'TransactionInactiveError' },
  { code: "await fetch('/data.json')", kind: '네트워크 응답', result: 'TransactionInactiveError' },
  { code: "await new Blob(['x']).text()", kind: 'Blob 읽기', result: 'TransactionInactiveError' },
  {
    code: "await result(db.transaction('s').objectStore('s').get('a'))",
    kind: '다른 트랜잭션의 요청',
    result: 'TransactionInactiveError',
  },
]

// 쓰기 트랜잭션에서 code를 실행했을 때 트랜잭션에 온 이벤트, tx.error(값 null은 'null'),
// 남은 키(없으면 '없음').
export type EndRow = { code: string; event: 'complete' | 'abort'; error: string; keys: string }

export const endRows: EndRow[] = [
  { code: '(요청 없음)', event: 'complete', error: 'null', keys: '없음' },
  { code: "store.put(1, 'a')", event: 'complete', error: 'null', keys: 'a' },
  { code: "store.put(1, 'a'); tx.commit()", event: 'complete', error: 'null', keys: 'a' },
  { code: "store.put(1, 'a'); throw new Error('x')", event: 'complete', error: 'null', keys: 'a' },
  {
    code: "store.put(1, 'a'); store.put(() => 1, 'b')",
    event: 'complete',
    error: 'null',
    keys: 'a',
  },
  {
    code: "store.put(1, 'a').onsuccess = () => { throw new Error('x') }",
    event: 'abort',
    error: 'AbortError',
    keys: '없음',
  },
  {
    code: "store.put(1, 'a').onsuccess = async () => { throw new Error('x') }",
    event: 'complete',
    error: 'null',
    keys: 'a',
  },
  { code: "store.put(1, 'a'); tx.abort()", event: 'abort', error: 'null', keys: '없음' },
  {
    code: "await result(store.put(1, 'a')); tx.abort()",
    event: 'abort',
    error: 'null',
    keys: '없음',
  },
  {
    code: "store.put(1, 'a'); store.add(2, 'a')",
    event: 'abort',
    error: 'ConstraintError',
    keys: '없음',
  },
  {
    code: "store.put(1, 'a'); store.add(2, 'a').onerror = (e) => e.preventDefault()",
    event: 'complete',
    error: 'null',
    keys: 'a',
  },
]
