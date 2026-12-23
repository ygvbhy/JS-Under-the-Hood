// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  { example: '예제 1: 등록 전과 뒤의 new', output: 'TypeError / true false / x-card / true false' },
  {
    example: '예제 2: 업그레이드',
    output: 'define / constructor true / defined / true 1 true false / constructor false / true',
  },
  {
    example: '예제 3: 파서가 만드는 요소',
    output: 'constructor 1 / connected 1 / next / constructor 0 / connected 0 / 1',
  },
  {
    example: '예제 4: 어트리뷰트 콜백',
    output: 'constructor / name null 가 / connected / set / name 가 가 / name 가 null / end',
  },
  {
    example: '예제 5: 옮길 때의 콜백',
    output:
      'constructor / div / connected p / p / disconnected true / connected q / q / disconnected false',
  },
  { example: '예제 6: 생성자에서 넣은 자식', output: '1 / 1 / error NotSupportedError / false 0' },
]

// <x-card a="1">글</x-card>이 될 요소의 생성자에서 읽은 값. '-'는 어트리뷰트 a가 없다는 뜻이다.
export type CreationRow = {
  method: string
  children: string
  attribute: string
  isConnected: string
}

export const creationRows: CreationRow[] = [
  { method: 'new Card()', children: '0', attribute: '-', isConnected: 'false' },
  {
    method: "document.createElement('x-card')",
    children: '0',
    attribute: '-',
    isConnected: 'false',
  },
  { method: '페이지의 HTML 파서', children: '0', attribute: '-', isConnected: 'false' },
  { method: '문서에 연결된 div의 innerHTML', children: '1', attribute: '1', isConnected: 'true' },
  { method: '연결되지 않은 div의 innerHTML', children: '1', attribute: '1', isConnected: 'false' },
  {
    method: '지금 문서에 속한 요소의 cloneNode(true)',
    children: '1',
    attribute: '1',
    isConnected: 'false',
  },
  {
    method: 'document.importNode(t.content, true)',
    children: '1',
    attribute: '1',
    isConnected: 'false',
  },
  { method: '등록할 때 문서에 있던 요소', children: '1', attribute: '1', isConnected: 'true' },
  {
    method: '등록 전에 만들어 등록 뒤 문서에 넣은 요소',
    children: '1',
    attribute: '1',
    isConnected: 'true',
  },
  {
    method: 't.content.cloneNode(true)를 문서에 넣기',
    children: '1',
    attribute: '1',
    isConnected: 'true',
  },
]
