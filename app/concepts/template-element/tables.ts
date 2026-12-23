// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  { example: '예제 1: 문서 검색과 contents', output: '1 / 0 1 / 0 1' },
  { example: '예제 2: 복제해 넣기와 그대로 넣기', output: '4 2 / 6 0 / 6 0' },
  { example: '예제 3: script가 실행되는 시점', output: 'start / cloned / run / appended / end' },
  {
    example: '예제 4: contents의 노드 문서',
    output: 'false true true / true false / true true / true false',
  },
  { example: '예제 5: 자식과 contents', output: '1 1 1 / <p class="x">가</p> / 1 2 / 0 2' },
  {
    example: '예제 6: tr의 파싱',
    output: '1 / <tr><td>1</td></tr> / <p>가</p>1 / <tr><td>1</td></tr>',
  },
]

// <b class="x">안</b>을 적은 template의 자식에 <b class="x">자</b>를 append한 뒤의 값
export type TargetRow = { expression: string; child: string; contents: string }

export const targetRows: TargetRow[] = [
  { expression: 't.childNodes', child: '자', contents: '-' },
  { expression: 't.content.childNodes', child: '-', contents: '안' },
  { expression: "t.querySelectorAll('.x')", child: '자', contents: '-' },
  { expression: "t.content.querySelectorAll('.x')", child: '-', contents: '안' },
  { expression: "document.querySelectorAll('.x')", child: '자', contents: '-' },
  { expression: 't.innerHTML 읽기', child: '-', contents: '안' },
  { expression: 't.outerHTML 읽기', child: '-', contents: '안' },
  { expression: 't.textContent 읽기', child: '자', contents: '-' },
  { expression: 't.append(새)', child: '자새', contents: '안' },
  { expression: 't.content.append(새)', child: '자', contents: '안새' },
  { expression: "t.innerHTML = '<i>새</i>'", child: '자', contents: '새' },
  { expression: "t.textContent = '새'", child: '새', contents: '안' },
  { expression: "t.insertAdjacentHTML('beforeend', '<i>새</i>')", child: '자새', contents: '안' },
]
