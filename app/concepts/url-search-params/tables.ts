// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  { example: '예제 1: +와 %2B를 읽기', output: 'a b / a b / a+b / a+b' },
  { example: '예제 2: 값에 +와 &가 있을 때', output: 'C___ / C++_&_D / C++_&_D / q=C%2B%2B+%26+D' },
  {
    example: '예제 3: searchParams로 바꾸기',
    output: '?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a+b&x=%7E&r=1 / ?q=a+b',
  },
  {
    example: '예제 4: 같은 이름의 여러 값',
    output: 'a ["a","b"] 3 / t=a&u=c&t=b&t=d / t=x&u=c / null u=c',
  },
  {
    example: '예제 5: 잘못된 퍼센트 표기',
    output: '100% %zz / 3 fffd / q=100%25&r=%25zz&s=a%EF%BF%BDb / URIError URIError',
  },
  { example: '예제 6: 주소와 이어진 것', output: 'null 1 / ?page=1 page=2 / 3 2 / ?page=2 true' },
]

// q= 뒤에 붙인 값을 URLSearchParams의 get('q')와 decodeURIComponent로 읽은 결과.
export type ReadRow = { input: string; get: string; decode: string }

export const readRows: ReadRow[] = [
  { input: 'a+b', get: 'a b', decode: 'a+b' },
  { input: 'a%20b', get: 'a b', decode: 'a b' },
  { input: 'a%2Bb', get: 'a+b', decode: 'a+b' },
  { input: 'a%252Bb', get: 'a%2Bb', decode: 'a%2Bb' },
  { input: '100%', get: '100%', decode: 'URIError' },
  { input: '%zz', get: '%zz', decode: 'URIError' },
  { input: '%FF', get: 'U+FFFD', decode: 'URIError' },
  { input: '%ED%95%9C', get: '한', decode: '한' },
]

// 글자 하나를 세 가지 방법으로 쓴 결과. '공백'은 U+0020 한 글자다.
export type WriteRow = { char: string; params: string; component: string; search: string }

export const writeRows: WriteRow[] = [
  { char: '공백', params: '+', component: '%20', search: '%20' },
  { char: '+', params: '%2B', component: '%2B', search: '+' },
  { char: '&', params: '%26', component: '%26', search: '&' },
  { char: '=', params: '%3D', component: '%3D', search: '=' },
  { char: '#', params: '%23', component: '%23', search: '%23' },
  { char: '%', params: '%25', component: '%25', search: '%' },
  { char: '~', params: '%7E', component: '~', search: '~' },
  { char: "'", params: '%27', component: "'", search: '%27' },
  { char: '!', params: '%21', component: '!', search: '!' },
  { char: '(', params: '%28', component: '(', search: '(' },
  { char: '*', params: '*', component: '*', search: '*' },
  { char: '-', params: '-', component: '-', search: '-' },
  { char: '한', params: '%ED%95%9C', component: '%ED%95%9C', search: '%ED%95%9C' },
]
