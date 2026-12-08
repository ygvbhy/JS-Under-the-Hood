// 본문 표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// 문자열은 TS 소스이므로 백슬래시 하나는 `\\`로 쓴다(화면에는 백슬래시 하나로 보인다).
// 칸의 값은 하드코딩이고, concept.test.ts가 예제 출력·Function 생성자 탐침 결과와 대조한다.
export type ResultRow = { example: string; output: string }

export const resultRows: ResultRow[] = [
  {
    example: '예제 1: 표기가 달라도 같은 값',
    output: 'true true true true / true false true true / true true',
  },
  {
    example: '예제 2: 레거시 8진수 이스케이프(sloppy mode 전제)',
    output: 'A true true true / true false true',
  },
  {
    example: '예제 3: 따옴표 문자열의 sloppy mode와 strict mode',
    output:
      "'\\101' ok SyntaxError / '\\0' ok ok / '\\00' ok SyntaxError / '\\08' ok SyntaxError / '\\8' ok SyntaxError / '\\q' ok ok",
  },
  {
    example: '예제 4: 지시어보다 앞의 문자열',
    output: 'SyntaxError ok',
  },
  {
    example: '예제 5: 따옴표 문자열에서 항상 SyntaxError인 형태와 태그 없는 템플릿',
    output:
      "'\\x4' SyntaxError SyntaxError / '\\u{110000}' SyntaxError SyntaxError / `\\101` SyntaxError SyntaxError / `\\0` ok ok / `\\q` ok ok",
  },
]

// form은 이스케이프 시퀀스의 소스 글자(백슬래시 포함)이다. 따옴표 문자열과 태그 없는 템플릿에 각각 넣어 본다.
export type SummaryRow = {
  form: string
  note?: string
  sloppy: 'ok' | 'SyntaxError'
  strict: 'ok' | 'SyntaxError'
  template: 'ok' | 'SyntaxError'
}

export const summaryRows: SummaryRow[] = [
  { form: '\\n', sloppy: 'ok', strict: 'ok', template: 'ok' },
  { form: '\\x41', sloppy: 'ok', strict: 'ok', template: 'ok' },
  { form: '\\u0041', sloppy: 'ok', strict: 'ok', template: 'ok' },
  { form: '\\u{41}', sloppy: 'ok', strict: 'ok', template: 'ok' },
  { form: '\\q', sloppy: 'ok', strict: 'ok', template: 'ok' },
  { form: '\\0', note: '뒤에 10진 숫자가 없을 때', sloppy: 'ok', strict: 'ok', template: 'ok' },
  { form: '\\101', sloppy: 'ok', strict: 'SyntaxError', template: 'SyntaxError' },
  { form: '\\00', sloppy: 'ok', strict: 'SyntaxError', template: 'SyntaxError' },
  { form: '\\08', sloppy: 'ok', strict: 'SyntaxError', template: 'SyntaxError' },
  { form: '\\8', sloppy: 'ok', strict: 'SyntaxError', template: 'SyntaxError' },
  { form: '\\x4', sloppy: 'SyntaxError', strict: 'SyntaxError', template: 'SyntaxError' },
  {
    form: '\\u{110000}',
    sloppy: 'SyntaxError',
    strict: 'SyntaxError',
    template: 'SyntaxError',
  },
]
