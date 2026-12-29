// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 하나씩 대입하기',
    output: 'lang=ko / lang=ko; theme=dark / lang=ko; theme=light',
  },
  { example: '예제 2: 두 쿠키를 한 번에 대입하기', output: 'lang=ko / lang=ko; theme=dark' },
  { example: '예제 3: 속성을 붙인 쿠키 읽기', output: 'lang=ko' },
  {
    example: '예제 4: 지우려는 대입 세 가지',
    output: '[lang=ko; theme=dark] / [lang=ko; theme=] / [lang=ko]',
  },
  {
    example: '예제 5: 이름이 같은 쿠키 두 개',
    output: '[lang=ko; lang=en] / [lang=ko] / [lang=ko] / []',
  },
  { example: '예제 6: 세미콜론이 든 값', output: 'memo=a / memo=a%3Bb%3Dc / a;b=c null' },
]

// 쿠키가 없는 http://example.test/ 문서에서 assign을 한 번 대입하고 읽은 값. ''는 빈 문자열이다.
export type AssignRow = { assign: string; read: string; why: string }

export const assignRows: AssignRow[] = [
  { assign: 'a=1', read: 'a=1', why: '이름은 a, 값은 1이다' },
  { assign: 'a = 1', read: 'a=1', why: '이름과 값 앞뒤의 공백은 뗀다' },
  { assign: 'a=x y', read: 'a=x y', why: '값 안의 공백은 남는다' },
  { assign: 'a=x=y', read: 'a=x=y', why: '첫 =에서만 나눈다' },
  { assign: 'a=사과', read: 'a=사과', why: '영문이 아닌 글자도 저장된다' },
  { assign: 'a=%41', read: 'a=%41', why: '퍼센트 표기를 풀지 않는다' },
  { assign: 'a=', read: 'a=', why: '값이 빈 쿠키다' },
  { assign: 'a', read: 'a', why: '이름이 비고 값이 a인 쿠키다(개정 초안)' },
  { assign: '', read: '', why: '저장할 이름도 값도 없어 무시된다' },
  { assign: 'a=1; b=2', read: 'a=1', why: 'b는 모르는 속성이라 무시된다' },
  { assign: 'a=1, b=2', read: 'a=1, b=2', why: '쉼표는 나누는 글자가 아니다' },
  { assign: 'a=1; Max-Age=60', read: 'a=1', why: '속성은 읽히지 않는다' },
  { assign: 'a=1; Max-Age=0', read: '', why: '만료된 쿠키라 남지 않는다' },
  { assign: 'a=1; Path=/shop', read: '', why: '저장되지만 이 문서의 경로에 맞지 않는다' },
  { assign: 'a=1; HttpOnly', read: '', why: '스크립트로는 만들 수 없어 무시된다' },
  { assign: 'a=1; Secure', read: '', why: '안전하지 않은 연결의 문서라 무시된다(개정 초안)' },
  {
    assign: 'a=1; Domain=other.test',
    read: '',
    why: '이 문서의 호스트에 맞지 않는 도메인이라 무시된다',
  },
  { assign: 'a=1; PATH=/shop', read: '', why: '속성 이름은 대소문자를 구분하지 않는다' },
]
