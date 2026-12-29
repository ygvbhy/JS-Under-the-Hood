// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 서로 다른 트리의 p 규칙',
    output: '밖 rgb(255, 0, 0) rgba(0, 0, 0, 0) / 안 rgb(0, 0, 0) rgb(255, 255, 0)',
  },
  { example: '예제 2: 호스트에 준 색과 테두리', output: 'rgb(0, 128, 0) 0px' },
  { example: '예제 3: 바깥에서 안쪽 요소 찾기', output: '0 0 / false true / true' },
  {
    example: '예제 4: slot에 들어간 자식',
    output:
      '안 rgb(0, 0, 255) rgb(255, 255, 0) / 이름 rgb(255, 0, 0) rgba(0, 0, 0, 0) / true true false',
  },
  {
    example: '예제 5: 안쪽 버튼을 누르면',
    output: '안 save save / 호스트 host save / 문서 host save',
  },
  {
    example: '예제 6: 직접 만든 이벤트 세 가지',
    output: 'b 문서 캡처 / b 호스트 / b 문서 / c 문서 캡처 / c 호스트 / 끝',
  },
]

// 문서의 <style>에 rule 하나만 있고 <div id="host">의 shadow 안에 <p id="inner">안</p>이 있을 때 안쪽 p의 color와 border-top-width.
export type StyleRow = { rule: string; color: string; border: string }

export const styleRows: StyleRow[] = [
  { rule: 'p { color: red; }', color: 'rgb(0, 0, 0)', border: '0px' },
  { rule: 'p { color: red !important; }', color: 'rgb(0, 0, 0)', border: '0px' },
  { rule: '#host p { color: red; }', color: 'rgb(0, 0, 0)', border: '0px' },
  { rule: '#host { color: red; }', color: 'rgb(255, 0, 0)', border: '0px' },
  { rule: 'body { color: red; }', color: 'rgb(255, 0, 0)', border: '0px' },
  { rule: '* { color: red; }', color: 'rgb(255, 0, 0)', border: '0px' },
  { rule: '#host { border: 1px solid; }', color: 'rgb(0, 0, 0)', border: '0px' },
  { rule: '* { border: 1px solid; }', color: 'rgb(0, 0, 0)', border: '0px' },
]

// 같은 구조에서 root, inner를 만든 뒤 code를 계산한 값.
export type FindRow = { code: string; value: string }

export const findRows: FindRow[] = [
  { code: "document.querySelector('p')", value: 'null' },
  { code: "document.getElementById('inner')", value: 'null' },
  { code: "host.querySelector('p')", value: 'null' },
  { code: 'host.children.length', value: '0' },
  { code: 'host.contains(inner)', value: 'false' },
  { code: "inner.closest('#host')", value: 'null' },
  { code: "root.querySelector('p') === inner", value: 'true' },
  { code: "root.getElementById('inner') === inner", value: 'true' },
  { code: 'root.host === host', value: 'true' },
  { code: 'root.parentNode', value: 'null' },
  { code: 'inner.getRootNode() === root', value: 'true' },
  { code: 'inner.getRootNode({ composed: true }) === document', value: 'true' },
  { code: 'inner.isConnected', value: 'true' },
  { code: 'host.shadowRoot === root', value: 'true' },
]
