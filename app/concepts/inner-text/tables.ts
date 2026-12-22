// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 숨긴 후손과 대문자 변환',
    output: '"보임숨김abc" / "보임ABC" / "보임숨김ABC"',
  },
  { example: '예제 2: 읽는 요소가 그려지지 않는 경우', output: '"겉" / "속더 속" / "겉속더 속"' },
  { example: '예제 3: opacity와 visibility', output: '"가나다" / "가다" / ""' },
  {
    example: '예제 4: 블록, p, br의 줄바꿈',
    output: '"가\\n나\\n\\n다\\n\\n라" / "가\\n나\\n다\\n\\n라" / "가\\n나\\n"',
  },
  {
    example: '예제 5: 공백과 white-space',
    output: '"\\n  가   나\\n  다\\n" / "가 나 다" / true',
  },
  {
    example: '예제 6: innerText와 textContent에 대입',
    output: '1 "가 나" / 3 1 / "가\\n나" "가나"',
  },
]

// <div id="x"> 안에 inner를 넣고 읽은 값을 JSON.stringify한 것
export type CompareRow = { inner: string; textContent: string; innerText: string }

export const compareRows: CompareRow[] = [
  { inner: '가<span style="display: none">나</span>', textContent: '"가나"', innerText: '"가"' },
  { inner: '가<script>나</script>', textContent: '"가나"', innerText: '"가"' },
  {
    inner: '가<span style="visibility: hidden">나</span>',
    textContent: '"가나"',
    innerText: '"가"',
  },
  { inner: '가<span style="opacity: 0">나</span>', textContent: '"가나"', innerText: '"가나"' },
  {
    inner: '<span style="text-transform: uppercase">abc</span>',
    textContent: '"abc"',
    innerText: '"ABC"',
  },
  { inner: '<div>가</div><div>나</div>', textContent: '"가나"', innerText: '"가\\n나"' },
  { inner: '<p>가</p><p>나</p>', textContent: '"가나"', innerText: '"가\\n\\n나"' },
  { inner: '가<br>나', textContent: '"가나"', innerText: '"가\\n나"' },
  { inner: '가   나', textContent: '"가   나"', innerText: '"가 나"' },
  {
    inner: '<table><tr><td>가</td><td>나</td></tr></table>',
    textContent: '"가나"',
    innerText: '"가\\t나"',
  },
  { inner: '가<!-- 나 -->', textContent: '"가"', innerText: '"가"' },
  { inner: '가<textarea>나</textarea>', textContent: '"가나"', innerText: '"가"' },
]
