import type { ConceptMeta } from '~/lib/concepts'

const IDB = 'https://w3c.github.io/IndexedDB/'
const MDN = 'https://developer.mozilla.org/'
const DB = [{ path: '/db.js', file: 'db.js' }]

export const concept = {
  slug: 'indexed-db',
  title: 'IndexedDB: 트랜잭션 도중 setTimeout을 기다리면 왜 다음 put이 실패할까',
  summary:
    'IndexedDB 트랜잭션은 만든 직후와 자기 요청의 이벤트를 전달하는 동안에만 요청을 받습니다. 무엇을 await하면 이어서 쓸 수 있는지, 예외와 요청 실패와 abort()가 저장한 값에 주는 영향을 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 462,
  tags: [
    'IndexedDB',
    'indexedDB',
    '트랜잭션',
    'transaction',
    'TransactionInactiveError',
    'IDBTransaction',
    'IDBRequest',
    'put',
    'abort',
    '자동 커밋',
    '브라우저 저장소',
  ],
  goals: [
    '무엇을 기다린 뒤에 트랜잭션을 이어 쓸 수 있는지 예측할 수 있다.',
    '오류의 기준이 커밋 여부가 아니라 트랜잭션이 active인지임을 설명할 수 있다.',
    '코드의 예외와 요청의 실패가 앞에서 저장한 값에 주는 영향을 구분할 수 있다.',
    'abort로 되돌리는 코드를 쓰고 되돌릴 수 없는 때를 설명할 수 있다.',
    '기다리는 일이 있을 때 트랜잭션을 만드는 자리를 정할 수 있다.',
  ],
  prerequisites: [
    { label: '이벤트 루프와 태스크 큐', slug: 'event-loop' },
    { label: '마이크로태스크 큐', slug: 'microtask-queue' },
    { label: '프로미스', slug: 'promise' },
    { label: 'async/await', slug: 'async-await' },
  ],
  related: [
    'event-loop',
    'microtask-queue',
    'async-await',
    'promise',
    'error-handling',
    'dom-exception',
    'local-storage',
  ],
  examples: [
    {
      id: 'timer',
      file: 'timer.html',
      runtime: 'browser',
      resources: DB,
      settleMs: 800,
      expectedOutput: ['TransactionInactiveError', '하나 undefined'],
    },
    {
      id: 'awaits',
      file: 'awaits.html',
      runtime: 'browser',
      resources: DB,
      settleMs: 800,
      expectedOutput: ['complete', '["하나","하나 둘","하나 둘 셋"]'],
    },
    {
      id: 'alive',
      file: 'alive.html',
      runtime: 'browser',
      resources: DB,
      settleMs: 800,
      expectedOutput: ['진행 중 TransactionInactiveError', 'complete ["요청 안"]'],
    },
    {
      id: 'undo',
      file: 'undo.html',
      runtime: 'browser',
      resources: DB,
      settleMs: 800,
      expectedOutput: ['a 다음에 실패 complete', '새 값', 'a 다음에 실패 abort', 'undefined'],
    },
    {
      id: 'caught',
      file: 'caught.html',
      runtime: 'browser',
      resources: DB,
      settleMs: 800,
      expectedOutput: ['ConstraintError abort', 'undefined', 'ConstraintError complete', '처음'],
    },
    {
      id: 'early',
      file: 'early.html',
      runtime: 'browser',
      resources: DB,
      settleMs: 800,
      expectedOutput: ['complete', 'TransactionInactiveError', '하나'],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-30에 받은 Indexed Database API 3.0 편집자 초안과 WHATWG HTML 표준입니다. 표의 fetch 행은 Chromium 계열에서만 실행했고 나머지는 macOS의 WebKit에서도 같았습니다. Firefox는 확인하지 않았습니다.',
    '버전 올리기와 versionchange·blocked, 인덱스와 커서와 키 범위, keyPath와 autoIncrement, 저장 용량과 브라우저가 값을 지우는 때, durability 옵션, 워커에서 쓰기, IndexedDB를 감싼 라이브러리는 다루지 않습니다.',
    'IndexedDB 표준의 참고 문장은 트랜잭션이 태스크가 끝날 때 inactive가 된다고 하지만, 본문은 HTML 표준의 마이크로태스크 체크포인트 단계를 따랐습니다.',
    '도우미 파일 db.js는 예제를 짧게 하려고 만든 것이고, 데이터베이스를 여는 요청의 blocked 같은 경우를 처리하지 않습니다. result와 done은 요청하거나 트랜잭션을 만들자마자 불러야 하고, done은 트랜잭션이 되돌려져도 거부하지 않습니다.',
    '예제 3의 20ms는 타이머가 끝날 때까지 요청을 이어 가려고 둔 값이고 시간 자체에는 뜻이 없습니다.',
    '이벤트 루프와 태스크는 이벤트 루프와 태스크 큐 개념, 마이크로태스크는 마이크로태스크 큐 개념, await는 async/await 개념, 프로미스는 프로미스 개념, try...catch는 try/catch/finally 개념, DOMException은 DOMException 개념, localStorage는 localStorage 개념에서 다룹니다.',
    '책 범위 밖의 주제이며, IndexedDB, 타이머, console은 ECMAScript가 아니라 브라우저가 제공하는 API입니다.',
  ],
  references: [
    { label: 'Indexed Database API — Transaction lifecycle', url: `${IDB}#transaction-lifecycle` },
    {
      label: 'Indexed Database API — Cleanup Indexed Database transactions',
      url: `${IDB}#cleanup-indexed-database-transactions`,
    },
    { label: 'Indexed Database API — Firing a success event', url: `${IDB}#fire-a-success-event` },
    { label: 'Indexed Database API — Firing an error event', url: `${IDB}#fire-an-error-event` },
    { label: 'Indexed Database API — Aborting a transaction', url: `${IDB}#abort-a-transaction` },
    {
      label: 'Indexed Database API — Committing a transaction',
      url: `${IDB}#commit-a-transaction`,
    },
    {
      label: 'WHATWG HTML — perform a microtask checkpoint',
      url: 'https://html.spec.whatwg.org/multipage/webappapis.html#perform-a-microtask-checkpoint',
    },
    { label: 'MDN — IndexedDB API', url: `${MDN}ko/docs/Web/API/IndexedDB_API` },
    {
      label: 'MDN — IndexedDB 사용하기',
      url: `${MDN}ko/docs/Web/API/IndexedDB_API/Using_IndexedDB`,
    },
    { label: 'MDN — IDBTransaction(영어)', url: `${MDN}en-US/docs/Web/API/IDBTransaction` },
    {
      label: 'MDN — IDBTransaction: abort()(영어)',
      url: `${MDN}en-US/docs/Web/API/IDBTransaction/abort`,
    },
    {
      label: 'MDN — IDBTransaction: complete 이벤트(영어)',
      url: `${MDN}en-US/docs/Web/API/IDBTransaction/complete_event`,
    },
  ],
  reviewedAt: '2026-12-30',
} satisfies ConceptMeta
