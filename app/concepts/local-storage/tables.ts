// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 값을 바꾼 창과 그 안의 iframe',
    output: 'false dark dark / iframe theme null dark',
  },
  {
    example: '예제 2: iframe의 localStorage로 바꾸기',
    output: 'false dark dark / parent theme null dark',
  },
  {
    example: '예제 3: 이벤트가 오지 않는 호출',
    output:
      'end 0 / ["n",null,"1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null]',
  },
  { example: '예제 4: 두 번 연달아 바꾸기', output: 'end 2 / null 1 2 / 1 2 2' },
  {
    example: '예제 5: 넣은 값은 문자열이 된다',
    output: 'string yes no / [object Object] / {"name":"kim"}',
  },
  {
    example: '예제 6: getItem과 점으로 읽기',
    output: 'dark dark / null undefined / 2 10 / null SyntaxError',
  },
]

// 앞 창(http://example.test/)이 자기 localStorage와 sessionStorage로 값을 바꿨을 때, 문서마다 읽히는 것과 오는 이벤트.
export type DocumentRow = {
  document: string
  localValue: string
  localEvent: string
  sessionValue: string
  sessionEvent: string
}

const none = {
  localValue: '읽히지 않는다',
  localEvent: '오지 않는다',
  sessionValue: '읽히지 않는다',
  sessionEvent: '오지 않는다',
}

export const documentRows: DocumentRow[] = [
  {
    document: '값을 바꾼 창',
    localValue: '읽힌다',
    localEvent: '오지 않는다',
    sessionValue: '읽힌다',
    sessionEvent: '오지 않는다',
  },
  {
    document: '그 창 안의 같은 출처 iframe',
    localValue: '읽힌다',
    localEvent: '온다',
    sessionValue: '읽힌다',
    sessionEvent: '온다',
  },
  {
    document: '주소로 직접 연 같은 출처의 다른 탭',
    localValue: '읽힌다',
    localEvent: '온다',
    sessionValue: '읽히지 않는다',
    sessionEvent: '오지 않는다',
  },
  { document: '포트가 다른 탭(http://example.test:8080)', ...none },
  { document: '스킴이 다른 탭(https://example.test)', ...none },
  { document: '호스트가 다른 탭(http://sub.example.test)', ...none },
]

// 저장된 값(항목 배열)에서 호출 하나를 실행했을 때 오는 storage 이벤트. event가 null이면 이벤트가 없다.
export type EventRow = {
  stored: string
  call: string
  event: { key: string; oldValue: string; newValue: string } | null
}

export const eventRows: EventRow[] = [
  {
    stored: '[]',
    call: "setItem('n','1')",
    event: { key: '"n"', oldValue: 'null', newValue: '"1"' },
  },
  { stored: '[["n","1"]]', call: "setItem('n','1')", event: null },
  {
    stored: '[["n","1"]]',
    call: "setItem('n','2')",
    event: { key: '"n"', oldValue: '"1"', newValue: '"2"' },
  },
  {
    stored: '[["n","1"]]',
    call: "localStorage.n='2'",
    event: { key: '"n"', oldValue: '"1"', newValue: '"2"' },
  },
  {
    stored: '[["n","1"]]',
    call: "removeItem('n')",
    event: { key: '"n"', oldValue: '"1"', newValue: 'null' },
  },
  {
    stored: '[["n","1"]]',
    call: 'delete localStorage.n',
    event: { key: '"n"', oldValue: '"1"', newValue: 'null' },
  },
  { stored: '[]', call: "removeItem('n')", event: null },
  {
    stored: '[["n","1"],["m","2"]]',
    call: 'clear()',
    event: { key: 'null', oldValue: 'null', newValue: 'null' },
  },
  { stored: '[]', call: 'clear()', event: null },
]

// setItem에 넣은 값, getItem이 돌려준 문자열, 그 문자열의 if 판정, JSON으로 넣고 읽은 값. 오류는 이름만 적는다.
export type ValueRow = { value: string; read: string; condition: string; json: string }

export const valueRows: ValueRow[] = [
  { value: 'false', read: '"false"', condition: 'true', json: 'false' },
  { value: '0', read: '"0"', condition: 'true', json: '0' },
  { value: 'NaN', read: '"NaN"', condition: 'true', json: 'null' },
  { value: '""', read: '""', condition: 'false', json: '""' },
  { value: 'null', read: '"null"', condition: 'true', json: 'null' },
  { value: 'undefined', read: '"undefined"', condition: 'true', json: 'SyntaxError' },
  { value: '10n', read: '"10"', condition: 'true', json: 'TypeError' },
  { value: '[1,2]', read: '"1,2"', condition: 'true', json: '[1,2]' },
  { value: '{"a":1}', read: '"[object Object]"', condition: 'true', json: '{"a":1}' },
]
