// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  { example: '예제 1: 먼저 받아 둔 객체', output: '200px 100px / 200px 200px' },
  {
    example: '예제 2: display: none이면',
    output: '["100px","400px","rgb(255, 0, 0)"] / ["25%","auto","rgb(255, 0, 0)"]',
  },
  { example: '예제 3: 문서에 넣기 전', output: '"" false red / "rgb(255, 0, 0)" true red' },
  { example: '예제 4: 적은 값과 읽은 값', output: '40px 50% rgb(255, 0, 0) / string 40px10 50' },
  {
    example: '예제 5: 읽기 전용',
    output: 'NoModificationAllowedError / rgb(255, 0, 0) / rgb(0, 0, 255)',
  },
  {
    example: '예제 6: 가상 요소의 값',
    output: '"★"|rgb(255, 0, 0) / none|rgb(0, 0, 255) / rgb(0, 0, 255) 상자',
  },
]

// html은 실행에 쓰는 마크업이다. id가 x인 요소의 property를 읽는다. 화면에는 html을 뺀 네 칸만 그린다.
export type ValueRow = {
  label: string
  html: string
  property: string
  value: string
  kind: 'used value' | 'computed value'
}

export const valueRows: ValueRow[] = [
  {
    label: 'width: 25%',
    html: '<div style="width: 400px"><div id="x" style="width: 25%">글자</div></div>',
    property: 'width',
    value: '100px',
    kind: 'used value',
  },
  {
    label: 'width: 25%, 자신이 display: none',
    html: '<div style="width: 400px"><div id="x" style="width: 25%; display: none">글자</div></div>',
    property: 'width',
    value: '25%',
    kind: 'computed value',
  },
  {
    label: 'width: 25%, display: contents',
    html: '<div style="width: 400px"><div id="x" style="width: 25%; display: contents">글자</div></div>',
    property: 'width',
    value: '25%',
    kind: 'computed value',
  },
  {
    label: 'width: 25%인 span(인라인)',
    html: '<div style="width: 400px"><span id="x" style="width: 25%">글자</span></div>',
    property: 'width',
    value: '25%',
    kind: 'computed value',
  },
  {
    label: 'width: 25%인 canvas(인라인)',
    html: '<div style="width: 400px"><canvas id="x" style="width: 25%">글자</canvas></div>',
    property: 'width',
    value: '100px',
    kind: 'used value',
  },
  {
    label: 'width를 적지 않음',
    html: '<div style="width: 400px"><div id="x" style="">글자</div></div>',
    property: 'width',
    value: '400px',
    kind: 'used value',
  },
  {
    label: 'width를 적지 않음, display: none',
    html: '<div style="width: 400px"><div id="x" style="display: none">글자</div></div>',
    property: 'width',
    value: 'auto',
    kind: 'computed value',
  },
  {
    label: 'width: 100px, padding: 10px',
    html: '<div style="width: 400px"><div id="x" style="width: 100px; padding: 10px">글자</div></div>',
    property: 'width',
    value: '100px',
    kind: 'used value',
  },
  {
    label: 'width: 100px, padding: 10px, box-sizing: border-box',
    html: '<div style="width: 400px"><div id="x" style="width: 100px; padding: 10px; box-sizing: border-box">글자</div></div>',
    property: 'width',
    value: '100px',
    kind: 'used value',
  },
  {
    label: 'margin-left: 2em, font-size: 20px',
    html: '<div style="width: 400px"><div id="x" style="margin-left: 2em; font-size: 20px">글자</div></div>',
    property: 'margin-left',
    value: '40px',
    kind: 'used value',
  },
  {
    label: 'padding-left: 10%',
    html: '<div style="width: 400px"><div id="x" style="padding-left: 10%">글자</div></div>',
    property: 'padding-left',
    value: '40px',
    kind: 'used value',
  },
  {
    label: 'padding-left: 10%, display: none',
    html: '<div style="width: 400px"><div id="x" style="padding-left: 10%; display: none">글자</div></div>',
    property: 'padding-left',
    value: '10%',
    kind: 'computed value',
  },
  {
    label: 'left: 10%, position을 적지 않음',
    html: '<div style="width: 400px"><div id="x" style="left: 10%">글자</div></div>',
    property: 'left',
    value: '10%',
    kind: 'computed value',
  },
  {
    label: 'left: 10%, position: relative',
    html: '<div style="width: 400px"><div id="x" style="left: 10%; position: relative">글자</div></div>',
    property: 'left',
    value: '40px',
    kind: 'used value',
  },
  {
    label: 'max-width: 50%',
    html: '<div style="width: 400px"><div id="x" style="max-width: 50%">글자</div></div>',
    property: 'max-width',
    value: '50%',
    kind: 'computed value',
  },
  {
    label: 'text-indent: 10%',
    html: '<div style="width: 400px"><div id="x" style="text-indent: 10%">글자</div></div>',
    property: 'text-indent',
    value: '10%',
    kind: 'computed value',
  },
  {
    label: 'line-height: 1.5, font-size: 20px',
    html: '<div style="width: 400px"><div id="x" style="line-height: 1.5; font-size: 20px">글자</div></div>',
    property: 'line-height',
    value: '30px',
    kind: 'used value',
  },
  {
    label: 'line-height를 적지 않음',
    html: '<div style="width: 400px"><div id="x" style="">글자</div></div>',
    property: 'line-height',
    value: 'normal',
    kind: 'computed value',
  },
  {
    label: 'font-size: 150%, 부모는 20px',
    html: '<div style="width: 400px; font-size: 20px"><div id="x" style="font-size: 150%">글자</div></div>',
    property: 'font-size',
    value: '30px',
    kind: 'computed value',
  },
  {
    label: 'font-weight: bold',
    html: '<div style="width: 400px"><div id="x" style="font-weight: bold">글자</div></div>',
    property: 'font-weight',
    value: '700',
    kind: 'computed value',
  },
  {
    label: 'color: #f00',
    html: '<div style="width: 400px"><div id="x" style="color: #f00">글자</div></div>',
    property: 'color',
    value: 'rgb(255, 0, 0)',
    kind: 'used value',
  },
  {
    label: 'color: red, display: none',
    html: '<div style="width: 400px"><div id="x" style="color: red; display: none">글자</div></div>',
    property: 'color',
    value: 'rgb(255, 0, 0)',
    kind: 'used value',
  },
  {
    label: 'border-top-color: currentcolor, color: red',
    html: '<div style="width: 400px"><div id="x" style="border-top-color: currentcolor; color: red">글자</div></div>',
    property: 'border-top-color',
    value: 'rgb(255, 0, 0)',
    kind: 'used value',
  },
  {
    label: 'color를 적지 않음, 부모는 red',
    html: '<div style="width: 400px; color: red"><div id="x" style="">글자</div></div>',
    property: 'color',
    value: 'rgb(255, 0, 0)',
    kind: 'used value',
  },
]
