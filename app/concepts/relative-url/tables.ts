// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string; reason: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 기준의 끝에 있는 /',
    output: '/a/c | /a/b/c | /a/c',
    reason: '기준 경로의 마지막 항목을 빼고 붙입니다.',
  },
  {
    example: '예제 2: /, //, 스킴으로 시작하는 입력',
    output: 'http://example.test/c | http://c/d | https://c/d',
    reason: '입력의 시작에 따라 기준에서 가져오는 것이 다릅니다.',
  },
  {
    example: '예제 3: 같은 이름, ?, #, 빈 문자열',
    output: '["/a/b","",""] | ["/a/b","?y=2",""] | ["/a/b","?x=/p/q","#k"] | ["/a/b","?x=/p/q",""]',
    reason: '기준의 해시는 가져오지 않고, 쿼리는 #과 빈 문자열일 때 남습니다.',
  },
  {
    example: '예제 4: ..과 .',
    output: '/a/b/d | /a/d | /a/ | /d',
    reason: '마지막 항목을 먼저 뺀 뒤에 ..이 하나씩 더 뺍니다.',
  },
  {
    example: '예제 5: 기준이 없을 때',
    output:
      'TypeError | TypeError | TypeError | http://example.test/a/example.test/c | localhost:3000/c',
    reason: '스킴이 없는 입력은 기준이 있어야 읽습니다.',
  },
  {
    example: '예제 6: base 요소가 있는 문서',
    output:
      'http://example.test/ http://example.test/x/y | http://example.test/x/c http://example.test/x/y#top | http://example.test/c | http://example.test/x/c',
    reason: 'base 요소는 문서의 기준 주소를 바꿉니다.',
  },
]

// 기준이 http://example.test/a/b?x=1#h(file)와 http://example.test/a/b/?x=1#h(dir)일 때의 href.
// input은 그대로 보이는 JS 문자열 리터럴이다.
export type InputRow = { input: string; file: string; dir: string }

export const inputRows: InputRow[] = [
  { input: "'c'", file: 'http://example.test/a/c', dir: 'http://example.test/a/b/c' },
  { input: "'b'", file: 'http://example.test/a/b', dir: 'http://example.test/a/b/b' },
  { input: "'./c'", file: 'http://example.test/a/c', dir: 'http://example.test/a/b/c' },
  { input: "'../c'", file: 'http://example.test/c', dir: 'http://example.test/a/c' },
  { input: "'../../c'", file: 'http://example.test/c', dir: 'http://example.test/c' },
  { input: "'/c'", file: 'http://example.test/c', dir: 'http://example.test/c' },
  { input: "'//c'", file: 'http://c/', dir: 'http://c/' },
  { input: "'c/'", file: 'http://example.test/a/c/', dir: 'http://example.test/a/b/c/' },
  { input: "'.'", file: 'http://example.test/a/', dir: 'http://example.test/a/b/' },
  { input: "'..'", file: 'http://example.test/', dir: 'http://example.test/a/' },
  { input: "''", file: 'http://example.test/a/b?x=1', dir: 'http://example.test/a/b/?x=1' },
  { input: "'?q=1'", file: 'http://example.test/a/b?q=1', dir: 'http://example.test/a/b/?q=1' },
  { input: "'#k'", file: 'http://example.test/a/b?x=1#k', dir: 'http://example.test/a/b/?x=1#k' },
  {
    input: "'c?q=1#k'",
    file: 'http://example.test/a/c?q=1#k',
    dir: 'http://example.test/a/b/c?q=1#k',
  },
  { input: "'/c/../d'", file: 'http://example.test/d', dir: 'http://example.test/d' },
  { input: "'%2e%2e/c'", file: 'http://example.test/c', dir: 'http://example.test/a/c' },
  { input: "'c//d'", file: 'http://example.test/a/c//d', dir: 'http://example.test/a/b/c//d' },
  { input: "'http:c'", file: 'http://example.test/a/c', dir: 'http://example.test/a/b/c' },
  { input: "'https:c'", file: 'https://c/', dir: 'https://c/' },
  { input: "'c:d'", file: 'c:d', dir: 'c:d' },
  { input: "'\\\\c'", file: 'http://example.test/c', dir: 'http://example.test/c' },
  { input: "'  c  '", file: 'http://example.test/a/c', dir: 'http://example.test/a/b/c' },
]

// 문서의 주소가 http://example.test/이고 <head>에 <base href="/x/y">, <body>에 <a href="c"></a><form action="c"></form>가 있을 때.
export type BaseRow = { code: string; value: string }

export const baseRows: BaseRow[] = [
  { code: "document.querySelector('a').href", value: 'http://example.test/x/c' },
  { code: "document.querySelector('a').getAttribute('href')", value: 'c' },
  { code: "document.querySelector('form').action", value: 'http://example.test/x/c' },
  {
    code: "Object.assign(document.createElement('script'), { src: 'c' }).src",
    value: 'http://example.test/x/c',
  },
  { code: "new Request('c').url", value: 'http://example.test/x/c' },
  { code: "new URL('c', document.baseURI).href", value: 'http://example.test/x/c' },
  { code: "new URL('c', location.href).href", value: 'http://example.test/c' },
  { code: "new URL('c', document.URL).href", value: 'http://example.test/c' },
  { code: "URL.canParse('c')", value: 'false' },
]
