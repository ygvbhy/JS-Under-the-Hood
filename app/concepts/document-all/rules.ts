// 본문 식별 정리표의 데이터. content.mdx와 concept.test.ts가 함께 쓴다(본문 표와 검증이 어긋나지 않게).
// expr는 식의 소스 문자열이고, 칸의 값은 하드코딩한 값이다(concept.test.ts가 Chromium에서 실제로 평가해 대조한다).
export type Rule = {
  expr: string
  withAll: string
  withUndefined: string
  rule: string
}

export const rules: Rule[] = [
  {
    expr: 'typeof document.all',
    withAll: "'undefined'",
    withUndefined: "'undefined'",
    rule: 'typeof의 슬롯 단계',
  },
  { expr: '!document.all', withAll: 'true', withUndefined: 'true', rule: 'ToBoolean의 슬롯 단계' },
  {
    expr: 'document.all == null',
    withAll: 'true',
    withUndefined: 'true',
    rule: 'IsLooselyEqual의 슬롯 단계',
  },
  {
    expr: 'document.all === undefined',
    withAll: 'false',
    withUndefined: 'true',
    rule: 'IsStrictlyEqual은 슬롯을 보지 않음',
  },
  {
    expr: "document.all == '[object HTMLAllCollection]'",
    withAll: 'true',
    withUndefined: 'false',
    rule: '==의 다른 단계(ToPrimitive)',
  },
  {
    expr: '(document.all ?? 0) === document.all',
    withAll: 'true',
    withUndefined: 'false',
    rule: '??는 값이 undefined나 null인지 비교',
  },
  {
    expr: 'document.all?.length > 0',
    withAll: 'true',
    withUndefined: 'false',
    rule: '?.도 값이 undefined나 null인지 비교',
  },
  {
    expr: "document.all < 'b'",
    withAll: 'true',
    withUndefined: 'false',
    rule: '관계 비교에는 슬롯 단계가 없음(ToPrimitive 뒤 문자열 비교)',
  },
]
