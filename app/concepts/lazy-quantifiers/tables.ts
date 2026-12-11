// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·실행한 값과 대조한다. 칸은 그대로 그려지므로 백틱을 쓰지 않는다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 탐욕적 수량자와 게으른 수량자',
    output: '<a><b> <a> / a1b2b a1b',
  },
  {
    example: '예제 2: 뒤 패턴이 실패하면 한 번 덜 반복한다',
    output: 'aaab aa / 12345 1234',
  },
  {
    example: '예제 3: 시작 위치가 먼저다',
    output: '0 [aaab] / 0 [] 1 [aaa] / 1 [a] 1 [a]',
  },
  {
    example: '예제 4: 수량자의 모양',
    output: 'aa aaa aaaa / a aa []',
  },
  {
    example: '예제 5: 캡처 그룹이 나눠 가지는 글자',
    output: 'abcabc abcab abc ab / [aaa][] [a][aa]',
  },
  {
    example: '예제 6: 전체 매치가 항상 가장 길거나 짧아지지는 않는다',
    output: '[aa] / [aab] / [aabb]',
  },
]

// 시작 위치는 모두 0이다(문자열은 <a><b>와 aaab). 각 행의 성공·실패는 concept.test.ts가 횟수를 고정한 패턴으로 실행해 대조한다.
export type TrialRow = { pattern: string; taken: string; next: string; result: string }

export const trialRows: TrialRow[] = [
  {
    pattern: '/<.+>/',
    taken: 'a><b> (5글자)',
    next: '6번째 반복(문자열 끝이라 불가), 그다음 6번 위치의 >',
    result: '실패, 한 번 덜 반복',
  },
  {
    pattern: '/<.+>/',
    taken: 'a><b (4글자)',
    next: '5번 위치의 >',
    result: '성공: <a><b>',
  },
  {
    pattern: '/<.+?>/',
    taken: 'a (1글자, 최소)',
    next: '2번 위치의 >',
    result: '성공: <a>',
  },
  {
    pattern: '/a+?b/',
    taken: 'a (1글자, 최소)',
    next: '1번 위치의 b',
    result: '실패, 한 번 더 반복',
  },
  {
    pattern: '/a+?b/',
    taken: 'aa',
    next: '2번 위치의 b',
    result: '실패, 한 번 더 반복',
  },
  {
    pattern: '/a+?b/',
    taken: 'aaa',
    next: '3번 위치의 b',
    result: '성공: aaab',
  },
]

// example은 표에 보이는 글자이자 concept.test.ts가 실행하는 식이고, value는 그 결과의 m[0]을 [ ]로 감싼 값이다.
export type QuantifierRow = {
  q: string
  range: string
  first: string
  example: string
  value: string
}

export const quantifierRows: QuantifierRow[] = [
  {
    q: '*',
    range: '0번 이상',
    first: '한 번 더 반복',
    example: "/a*/.exec('aaab')",
    value: '[aaa]',
  },
  {
    q: '+',
    range: '1번 이상',
    first: '한 번 더 반복(1번은 반드시)',
    example: "/a+/.exec('aaab')",
    value: '[aaa]',
  },
  {
    q: '?',
    range: '0번 또는 1번',
    first: '한 번 반복',
    example: "/a?/.exec('aaab')",
    value: '[a]',
  },
  {
    q: '{n}',
    range: '정확히 n번({n}?도 같다)',
    first: '(선택 없음)',
    example: "/a{2}/.exec('aaab')",
    value: '[aa]',
  },
  {
    q: '{n,}',
    range: 'n번 이상',
    first: '한 번 더 반복(n번은 반드시)',
    example: "/a{2,}/.exec('aaab')",
    value: '[aaa]',
  },
  {
    q: '{n,m}',
    range: 'n번 이상 m번 이하',
    first: '한 번 더 반복(m번까지)',
    example: "/a{1,2}/.exec('aaab')",
    value: '[aa]',
  },
  {
    q: '+?, ??, {n,}?, {n,m}?',
    range: '뒤에 ?가 없는 모양과 같은 범위',
    first: '이어지는 패턴(최소 횟수를 채운 뒤)',
    example: "/a+?/.exec('aaab')",
    value: '[a]',
  },
  {
    q: '*?',
    range: '0번 이상',
    first: '이어지는 패턴',
    example: "/a*?/.exec('aaab')",
    value: '[]',
  },
]
