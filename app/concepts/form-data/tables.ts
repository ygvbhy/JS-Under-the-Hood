// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 어떤 입력칸이 들어가나',
    output: 'title=제목 memo=메모 news=on / null false on',
  },
  {
    example: '예제 2: 버튼은 둘째 인수로 준 것만 들어간다',
    output: 'q=책 / q=책 act=save / TypeError',
  },
  { example: '예제 3: disabled인 fieldset', output: 'false true / same who / same addr who' },
  { example: '예제 4: 만든 때의 값', output: '처음 바꿈 처음 / 사본 바꿈' },
  { example: '예제 5: 같은 이름의 여러 값과 JSON', output: 'js ["js","css"] / {} {"tag":"css"}' },
  { example: '예제 6: 값은 문자열이거나 File이다', output: '["1","1,2","null"] / true blob 2' },
]

// html은 실행에 쓰는 마크업이다. <form이 없으면 <form id="f">…</form>으로 감싼다. 화면에는 label과 entries만 그린다.
export type ControlRow = { label: string; html: string; entries: string }

export const controlRows: ControlRow[] = [
  { label: '값이 있는 텍스트 입력', html: '<input name="x" value="a">', entries: 'x = a' },
  { label: '값이 빈 텍스트 입력', html: '<input name="x">', entries: 'x = 빈 문자열' },
  { label: 'name이 없는 입력', html: '<input value="a">', entries: '항목 없음' },
  { label: 'name이 빈 문자열인 입력', html: '<input name="" value="a">', entries: '항목 없음' },
  { label: 'disabled인 입력', html: '<input name="x" value="a" disabled>', entries: '항목 없음' },
  { label: 'readonly인 입력', html: '<input name="x" value="a" readonly>', entries: 'x = a' },
  {
    label: 'CSS로 숨긴 입력(display: none)',
    html: '<input name="x" value="a" style="display: none">',
    entries: 'x = a',
  },
  {
    label: 'type="hidden"인 입력',
    html: '<input type="hidden" name="x" value="a">',
    entries: 'x = a',
  },
  {
    label: '체크하지 않은 체크박스',
    html: '<input type="checkbox" name="x" value="a">',
    entries: '항목 없음',
  },
  {
    label: '체크한 체크박스',
    html: '<input type="checkbox" name="x" value="a" checked>',
    entries: 'x = a',
  },
  {
    label: '체크했고 value가 없는 체크박스',
    html: '<input type="checkbox" name="x" checked>',
    entries: 'x = on',
  },
  {
    label: '고르지 않은 라디오 버튼',
    html: '<input type="radio" name="x" value="a">',
    entries: '항목 없음',
  },
  {
    label: '고른 라디오 버튼',
    html: '<input type="radio" name="x" value="a" checked>',
    entries: 'x = a',
  },
  { label: 'textarea', html: '<textarea name="x">a</textarea>', entries: 'x = a' },
  {
    label: '건드리지 않은 select(첫 option이 선택된 상태)',
    html: '<select name="x"><option>a</option><option>b</option></select>',
    entries: 'x = a',
  },
  {
    label: '둘을 고른 multiple select',
    html: '<select name="x" multiple><option selected>a</option><option selected>b</option></select>',
    entries: 'x = a, x = b',
  },
  {
    label: '아무것도 고르지 않은 multiple select',
    html: '<select name="x" multiple><option>a</option></select>',
    entries: '항목 없음',
  },
  {
    label: '고른 option이 disabled인 select',
    html: '<select name="x"><option selected disabled>a</option><option>b</option></select>',
    entries: '항목 없음',
  },
  {
    label: '제출 버튼(둘째 인수를 주지 않음)',
    html: '<button name="x" value="a">보내기</button>',
    entries: '항목 없음',
  },
  {
    label: '파일을 고르지 않은 파일 입력',
    html: '<input type="file" name="x">',
    entries: 'x = 이름이 빈 File',
  },
  {
    label: 'disabled인 fieldset 안의 입력',
    html: '<fieldset disabled><input name="x" value="a"></fieldset>',
    entries: '항목 없음',
  },
  {
    label: '그 fieldset의 첫 legend 안의 입력',
    html: '<fieldset disabled><legend><input name="x" value="a"></legend></fieldset>',
    entries: 'x = a',
  },
  {
    label: 'form 밖에서 form 어트리뷰트로 연결한 입력',
    html: '<input name="x" value="a" form="f"><form id="f"></form>',
    entries: 'x = a',
  },
]
