// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  { example: '예제 1: 워커가 받은 객체를 바꾸면', output: '2 1 / false' },
  { example: '예제 2: 보낸 뒤에 바꾸면', output: '받은 id 1 지금 id 3 / 받은 id 2 지금 id 3' },
  {
    example: '예제 3: 워커의 전역',
    output: 'undefined undefined undefined function / undefined 5',
  },
  {
    example: '예제 4: 긴 반복문이 도는 동안',
    output: '워커가 도는 동안 true / 페이지가 도는 동안 false',
  },
  { example: '예제 5: 도는 중에 보낸 중지', output: '시작 / 끝까지 돎 / 중지 받음' },
  {
    example: '예제 6: 복사와 옮기기',
    output: '복사한 뒤 8 / 옮긴 뒤 0 / 워커가 받은 크기 8 / 워커가 받은 크기 8',
  },
  {
    example: '예제 7: 워커에서 던진 예외',
    output: 'postMessage 끝 / error 이벤트 true true / 답 2',
  },
]

// page와 worker는 그 전역에서 typeof를 적용한 결과다.
export type GlobalRow = { name: string; page: string; worker: string }

export const globalRows: GlobalRow[] = [
  { name: 'self', page: 'object', worker: 'object' },
  { name: 'setTimeout', page: 'function', worker: 'function' },
  { name: 'fetch', page: 'function', worker: 'function' },
  { name: 'postMessage', page: 'function', worker: 'function' },
  { name: 'location', page: 'object', worker: 'object' },
  { name: 'navigator', page: 'object', worker: 'object' },
  { name: 'indexedDB', page: 'object', worker: 'object' },
  { name: 'structuredClone', page: 'function', worker: 'function' },
  { name: 'importScripts', page: 'undefined', worker: 'function' },
  { name: 'window', page: 'object', worker: 'undefined' },
  { name: 'document', page: 'object', worker: 'undefined' },
  { name: 'localStorage', page: 'object', worker: 'undefined' },
  { name: 'alert', page: 'function', worker: 'undefined' },
  { name: 'getComputedStyle', page: 'function', worker: 'undefined' },
  { name: 'HTMLElement', page: 'function', worker: 'undefined' },
  { name: 'DOMParser', page: 'function', worker: 'undefined' },
]
