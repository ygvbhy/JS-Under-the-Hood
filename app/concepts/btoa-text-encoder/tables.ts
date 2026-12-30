// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓰고, concept.test.ts가 Chromium 실행 결과와 대조한다.
export type ResultRow = { example: string; output: string; reason: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: btoa가 받는 글자',
    output: 'QQ== | 6Q== | InvalidCharacterError | InvalidCharacterError',
    reason: 'btoa는 글자 하나를 바이트 하나로 봅니다.',
  },
  {
    example: '예제 2: 한글을 UTF-8 바이트로',
    output: '2 6 | 237 149 156 234 184 128 | 6 7ZWc6riA',
    reason: 'TextEncoder는 글자를 UTF-8 바이트로 바꿉니다.',
  },
  {
    example: '예제 3: atob로 되돌리기',
    output: '6 false | 6 true',
    reason: 'atob의 결과는 글자 하나가 바이트 하나인 문자열입니다.',
  },
  {
    example: '예제 4: atob가 받는 입력',
    output: 'aa | a | InvalidCharacterError | a | InvalidCharacterError',
    reason: '공백을 지운 길이가 4의 배수일 때만 끝의 =을 뗍니다.',
  },
  {
    example: '예제 5: 나뉜 바이트',
    output: '["�","��","��"] | ["","한","글"]',
    reason: 'stream: true면 끝나지 않은 바이트를 같은 디코더의 다음 호출로 넘깁니다.',
  },
  {
    example: '예제 6: 글자가 아닌 바이트',
    output: '72 105 239 191 189 | 72 105 255 | TypeError',
    reason: 'UTF-8로 읽을 수 없는 바이트는 U+FFFD가 되어 원래 값으로 돌아오지 않습니다.',
  },
]

// btoa(글자)의 결과(오류면 오류의 이름)와, 글자의 UTF-8 바이트를 base64로 적은 것.
// char는 그대로 보이는 JS 문자열 리터럴이다.
export type CharRow = { char: string; point: string; btoa: string; utf8: string }

export const charRows: CharRow[] = [
  { char: "'A'", point: 'U+0041', btoa: 'QQ==', utf8: 'QQ==' },
  { char: "'~'", point: 'U+007E', btoa: 'fg==', utf8: 'fg==' },
  { char: "'\\u0080'", point: 'U+0080', btoa: 'gA==', utf8: 'woA=' },
  { char: "'é'", point: 'U+00E9', btoa: '6Q==', utf8: 'w6k=' },
  { char: "'ÿ'", point: 'U+00FF', btoa: '/w==', utf8: 'w78=' },
  { char: "'Ā'", point: 'U+0100', btoa: 'InvalidCharacterError', utf8: 'xIA=' },
  { char: "'€'", point: 'U+20AC', btoa: 'InvalidCharacterError', utf8: '4oKs' },
  { char: "'한'", point: 'U+D55C', btoa: 'InvalidCharacterError', utf8: '7ZWc' },
  { char: "'😀'", point: 'U+1F600', btoa: 'InvalidCharacterError', utf8: '8J+YgA==' },
  { char: "'e\\u0301'", point: 'U+0065 U+0301', btoa: 'InvalidCharacterError', utf8: 'ZcyB' },
]

// atob(입력)의 결과를 JSON.stringify로 적은 것과, Uint8Array.fromBase64(입력)의 바이트. 오류면 오류의 이름.
export type AtobRow = { input: string; atob: string; bytes: string }

export const atobRows: AtobRow[] = [
  { input: "'YQ=='", atob: '"a"', bytes: '[97]' },
  { input: "'YWE='", atob: '"aa"', bytes: '[97,97]' },
  { input: "'YQ'", atob: '"a"', bytes: '[97]' },
  { input: "'YQ='", atob: 'InvalidCharacterError', bytes: 'SyntaxError' },
  { input: "'YR=='", atob: '"a"', bytes: '[97]' },
  { input: "' Y\\nQ '", atob: '"a"', bytes: '[97]' },
  { input: "'Y\\u00a0Q'", atob: 'InvalidCharacterError', bytes: 'SyntaxError' },
  { input: "'Y'", atob: 'InvalidCharacterError', bytes: 'SyntaxError' },
  { input: "'YWJj'", atob: '"abc"', bytes: '[97,98,99]' },
  { input: "'YWJjZA'", atob: '"abcd"', bytes: '[97,98,99,100]' },
  { input: "'YWJj='", atob: 'InvalidCharacterError', bytes: 'SyntaxError' },
  { input: "'YQ==YQ=='", atob: 'InvalidCharacterError', bytes: 'SyntaxError' },
  { input: "'YWE/'", atob: '"aa?"', bytes: '[97,97,63]' },
  { input: "'YWE_'", atob: 'InvalidCharacterError', bytes: 'SyntaxError' },
  { input: "''", atob: '""', bytes: '[]' },
]

// UTF-8로 디코드한 결과를 JSON.stringify로 적은 것. fatal은 { fatal: true }로 만든 디코더의 결과(오류면 오류의 이름).
export type ByteRow = { bytes: string; text: string; fatal: string }

export const byteRows: ByteRow[] = [
  { bytes: '41', text: '"A"', fatal: '"A"' },
  { bytes: 'ed 95 9c', text: '"한"', fatal: '"한"' },
  { bytes: 'ed 95', text: '"�"', fatal: 'TypeError' },
  { bytes: 'ed 95 41', text: '"�A"', fatal: 'TypeError' },
  { bytes: '95 9c', text: '"��"', fatal: 'TypeError' },
  { bytes: 'ff', text: '"�"', fatal: 'TypeError' },
  { bytes: 'c0 80', text: '"��"', fatal: 'TypeError' },
  { bytes: 'ed a0 bd', text: '"���"', fatal: 'TypeError' },
  { bytes: 'f0 9f 98 80', text: '"😀"', fatal: '"😀"' },
  { bytes: 'f0 9f 98', text: '"�"', fatal: 'TypeError' },
]
