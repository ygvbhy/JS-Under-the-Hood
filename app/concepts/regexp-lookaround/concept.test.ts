import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as captureGroupsConcept } from '../regexp-capture-groups/meta'
import { concept as lazyConcept } from '../lazy-quantifiers/meta'
import { concept as matchAllConcept } from '../match-all/meta'
import { concept } from './meta'
import { compareRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const readOther = (slug: string, file: string) => readFileSync(join(dir, '..', slug, file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown

// 오답 모델이 멈추면 "(N행에서 TypeError로 멈춤)" 한 줄을 출력 끝에 붙인다. N은 예제 코드의 줄 번호이다.
function runModel(code: string): string[] {
  const out: string[] = []
  try {
    runInNewContext(code, { console: { log: (...a: unknown[]) => out.push(format(...a)) } })
  } catch (e) {
    const err = e as Error
    const frames = [...String(err.stack).matchAll(/evalmachine\.<anonymous>:(\d+)/g)]
    out.push(`(${frames.at(-1)![1]}행에서 ${err.constructor.name}로 멈춤)`)
  }
  return out
}

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

const principle = mdx.split('## 동작 원리')[1].split('\n## 예제\n')[0]
const reasons = mdx.split('## 결과와 이유')[1]

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'zero-width',
      'negative',
      'no-backtrack',
      'lookbehind',
      'right-to-left',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['price #100 price #00', '[] 1'],
      ['a [undefined] 2', 'a [a] 2'],
      ['null 12x1,1 12x12,12'],
      ['1,3 2', 'null null'],
      ['1 053 105 3', 'null b,a'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it("제목 그대로의 코드: '1053'의 그룹은 '1'과 '053'이고 index는 4이다", () => {
    const code =
      "const m = '1053'.match(/(?<=(\\d+)(\\d+))$/); console.log(m[1], m[2], m.index, m.length);"
    expect(runExample(code)).toEqual(['1 053 4 3'])
    expect(runExample(STRICT + code)).toEqual(['1 053 4 3'])
    expect(concept.title).toBe(
      "정규식 전방·후방 탐색: (?<=(\\d+)(\\d+))$는 왜 '1053'에서 그룹이 '1'과 '053'일까",
    )
  })

  it('행 번호: 모델이 바꾸는 행이 예제 코드의 해당 행이다', () => {
    const at = (n: number, line: number) => src(n).split('\n')[line - 1]
    expect(at(1, 2)).toBe("console.log(price.replace(/(?=\\d)/, '#'), price.replace(/\\d/, '#'));")
    expect(at(1, 3)).toBe("const found = 'abc'.match(/(?=b)/);")
    expect(at(2, 1)).toBe("const neg = /(?!(a)c)\\w/.exec('ab');")
    expect(at(3, 1)).toBe("const inLook = /(?=(\\d+))\\d*x\\1/.exec('12x1');")
    expect(at(3, 2)).toBe("const plain = /(\\d+)\\d*x\\1/.exec('12x1');")
    expect(at(3, 3)).toBe("const again = /(?=(\\d+))\\d*x\\1/.exec('12x12');")
    expect(at(4, 2)).toBe(
      'console.log(String(text.match(/(?<=a)\\d/g)), String(text.match(/(?<!a)\\d/g)));',
    )
    expect(at(4, 3)).toBe(
      "console.log(String('xbc'.match(/(?<=a)b/)), String('ab'.match(/(?<!a)b/)));",
    )
    expect(at(5, 1)).toBe("const behind = '1053'.match(/(?<=(\\d+)(\\d+))$/);")
    expect(at(5, 3)).toBe('console.log(behind[1], behind[2], ahead[1], ahead[2]);')
    expect(at(5, 4)).toBe(
      "console.log(String(/(?<=\\1(a))b/.exec('ab')), String(/(?<=\\1(a))b/.exec('aab')));",
    )
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; example: number; output: string[]; subs: Sub[] }

const r = String.raw

const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: lines('price #00 price #00 / [b] 1'),
    subs: [
      [r`/(?=\d)/`, r`/\d/`, 1],
      [r`/(?=b)/`, r`/b/`, 1],
    ],
  },
  {
    id: '1B',
    example: 1,
    output: lines('price 1#00 price #00 / [] 2'),
    subs: [
      [r`/(?=\d)/`, r`/(?<=\d)/`, 1],
      [r`/(?=b)/`, r`/(?<=b)/`, 1],
    ],
  },
  {
    id: '2A',
    example: 2,
    output: lines('a [undefined] 1 / a [undefined] 1'),
    subs: [
      [r`/(?!(a)c)\w/`, r`/(?!(?:a)c)\w/`, 1],
      [r`/(?=(a)c)\w/`, r`/(?=(?:a)c)\w/`, 1],
    ],
  },
  {
    id: '2B',
    example: 2,
    output: lines('a [a] 2 / a [a] 2'),
    subs: [[r`/(?!(a)c)\w/`, r`/(?=(a)?)(?!ac)\w/`, 1]],
  },
  {
    id: '3A',
    example: 3,
    output: lines('12x1,1 12x1,1 12x12,12'),
    subs: [[r`/(?=(\d+))\d*x\1/`, r`/(?=(\d+)\d*x\1)\d*x\1/`, 2]],
  },
  {
    id: '3B',
    example: 3,
    output: lines('null null 12x12,12'),
    subs: [[r`/(\d+)\d*x\1/`, r`/(?=(\d+))\d*x\1/`, 1]],
  },
  {
    id: '3C',
    example: 3,
    output: lines('null 12x1,1 null'),
    subs: [[r`/(?=(\d+))\d*x\1/`, r`/(?=(\d+))\d*x(?!)/`, 2]],
  },
  {
    id: '4A',
    example: 4,
    output: lines('a1,a3 2 / null null'),
    subs: [
      [r`/(?<=a)\d/g`, r`/a\d/g`, 1],
      [r`/(?<=a)b/`, r`/ab/`, 1],
    ],
  },
  {
    id: '4B',
    example: 4,
    output: lines('null 1,2,3 / null b'),
    subs: [
      ['(?<=a)', '(?=a)', 2],
      ['(?<!a)', '(?!a)', 2],
    ],
  },
  {
    id: '5A',
    example: 5,
    output: lines('105 3 105 3 / b,a b,a'),
    subs: [
      [r`/(?<=(\d+)(\d+))$/`, r`/^(?=(\d+)(\d+)$)/`, 1],
      [r`\1(a)`, '(a)', 2],
    ],
  },
  {
    id: '5B',
    example: 5,
    output: lines('5 3 105 3 / null b,a'),
    subs: [[r`/(?<=(\d+)(\d+))$/`, r`/(?<=(\d+?)(\d+?))$/`, 1]],
  },
]

const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const substitute = (m: Model) => {
  let code = src(m.example)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return code
}
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')
const modelOutput = (id: string) => MODELS.find((m) => m.id === id)!.output.join(' / ')

describe('오답 모델', () => {
  it('모델이 정확히 11개이고 예제마다 정한 모델이 있다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '3A',
      '3B',
      '3C',
      '4A',
      '4B',
      '5A',
      '5B',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([2, 2, 3, 2, 2])
  })

  it('치환 횟수: 3A·3C·4B·5A는 2회이다', () => {
    const counts = Object.fromEntries(MODELS.map((m) => [m.id, m.subs.map((s) => s[2])]))
    expect(counts['3A']).toEqual([2])
    expect(counts['3C']).toEqual([2])
    expect(counts['4B']).toEqual([2, 2])
    expect(counts['5A']).toEqual([1, 2])
  })

  it('치환한 코드가 모델 출력을 내고(strict 접두에도 같다) 정답과 다른 줄이 있다', () => {
    for (const m of MODELS) {
      const code = substitute(m)
      expect(runModel(code), m.id).toEqual(m.output)
      // 같은 줄에 붙여 줄 번호를 바꾸지 않는다
      expect(runModel("'use strict'; " + code), m.id).toEqual(m.output)
      expect(matrixOf(m), m.id).toContain('×')
    }
  })

  it('줄마다 정답과 같은지(○)·다른지(×) 표시가 정한 값이다', () => {
    expect(Object.fromEntries(MODELS.map((m) => [m.id, matrixOf(m)]))).toEqual({
      '1A': '××',
      '1B': '××',
      '2A': '××',
      '2B': '×○',
      '3A': '×',
      '3B': '×',
      '3C': '×',
      '4A': '×○',
      '4B': '××',
      '5A': '××',
      '5B': '×○',
    })
  })

  it('결과와 이유 절이 모델 문장 단위로 이름·출력·○× 표시를 함께 적는다', () => {
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      // 모델 이름부터 다음 모델 이름 전까지를 한 문장 덩어리로 자른다.
      const chunks = section.split(/(?=모델 \d[A-C]\()/).filter((c) => c.startsWith('모델 '))
      expect(
        chunks.map((c) => c.slice(0, 5)),
        `예제 ${n}`,
      ).toEqual(modelsOf(n).map((m) => `모델 ${m.id}`))
      for (const [i, m] of modelsOf(n).entries()) {
        expect(chunks[i], m.id).toContain(`\`${m.output.join(' / ')}\`입니다(${matrixOf(m)})`)
      }
    }
  })

  it('모델 이름이 본문에서 가리키는 모델이 실제로 있다', () => {
    const ids = new Set(MODELS.map((m) => m.id))
    for (const [, id] of mdx.matchAll(/모델 (\d[A-D])/g)) expect(ids.has(id), id).toBe(true)
  })

  it('흔한 오해가 인용한 모델 출력 값이 실제 모델 출력이다', () => {
    expect(modelOutput('1A').split(' / ')[0].split(' ')[1]).toBe('#00')
    expect(modelOutput('4A').split(' / ')[0].split(' ')[0]).toBe('a1,a3')
    expect(modelOutput('2B')).toBe('a [a] 2 / a [a] 2')
    expect(modelOutput('3A').split(' ')[0]).toBe('12x1,1')
    expect(modelOutput('3C').split(' ')[2]).toBe('null')
    expect(modelOutput('5A').split(' ').slice(0, 2)).toEqual(['105', '3'])
    expect(mdx).toContain('모델 1A처럼 `price #00`이 되고 모델 4A처럼 `a1,a3`이 됩니다')
    expect(mdx).toContain('모델 2B처럼 `a [a] 2`가 됩니다')
    expect(mdx).toContain('모델 3A처럼 `12x1,1`이 됩니다')
    expect(mdx).toContain('모델 3C처럼 `null`이 됩니다')
    expect(mdx).toContain('모델 5A처럼 `105`와 `3`이 됩니다')
  })

  it('5B 설명이 한계(방향이 반대인 다른 모델도 같은 출력)를 적는다', () => {
    const s = reasons.split('\n### 예제 5\n')[1].split('\n### ')[0]
    expect(s).toContain(
      '이 출력은 가장 가까운 시작 위치부터 왼쪽에서 오른쪽으로 짧게 잡는 모델도 낼 수 있어',
    )
    // 그 대체 모델이 실제로 같은 그룹 값을 낸다: 끝에서 가장 가까운 시작 위치(2)부터 왼쪽에서 오른쪽으로 짧게 잡기
    expect(evalExpr("String('1053'.slice(2).match(/^(\\d+?)(\\d+?)$/).slice(1))")).toBe('5,3')
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 5개 있고 정답 위치(0부터)가 2·0·1·2·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([2, 0, 1, 2, 0])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o('1A'), o('1B'), answerText(1)])
    expect(quizzes[1].choices).toEqual([answerText(2), o('2A'), o('2B')])
    expect(quizzes[2].choices).toEqual([o('3A'), answerText(3), o('3C')])
    expect(quizzes[3].choices).toEqual([o('4A'), o('4B'), answerText(4)])
    expect(quizzes[4].choices).toEqual([answerText(5), o('5A'), o('5B')])
    for (const x of quizzes) {
      expect(x.choices[x.answer]).toBe(answerText(x.example))
      expect(new Set(x.choices).size).toBe(x.choices.length)
    }
  })

  it('explanation 속성에는 큰따옴표·역슬래시가 없고 선택지가 된 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const c of x.choices) {
        const m = MODELS.find((mm) => mm.example === x.example && mm.output.join(' / ') === c)
        if (m) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
      }
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 5개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { compareRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(5)
    resultRows.forEach((row, i) => {
      expect(row.example.startsWith(`예제 ${i + 1}: `), row.example).toBe(true)
      expect(row.output).toBe(answerText(i + 1))
      expect(mdx, row.example).toContain(`### ${row.example}\n`)
      noBacktick(row.example)
      noBacktick(row.output)
    })
  })
})

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글이 정한 값이며 4행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['형태', '확인하는 글자', '매치되는 조건', '안쪽 그룹'])
      expect(mdx).toContain(`{'${h}'}`)
    expect(compareRows).toHaveLength(4)
    for (const row of compareRows) for (const v of Object.values(row)) noBacktick(v)
  })

  it('행의 값이 정한 값이다', () => {
    expect(compareRows).toEqual([
      {
        form: '(?=X)',
        checks: '오른쪽',
        matchesWhen: 'X가 매치되면',
        inner: '안쪽이 잡은 값이 남음',
      },
      { form: '(?!X)', checks: '오른쪽', matchesWhen: 'X가 매치되지 않으면', inner: 'undefined' },
      {
        form: '(?<=X)',
        checks: '왼쪽',
        matchesWhen: 'X가 매치되면',
        inner: '안쪽이 잡은 값이 남음',
      },
      {
        form: '(?<!X)',
        checks: '왼쪽',
        matchesWhen: 'X가 매치되지 않으면',
        inner: 'undefined',
      },
    ])
  })

  it('행마다 대응 식을 실행한 결과가 칸과 같다', () => {
    // (?=X): 오른쪽 글자 b를 확인하고 소비하지 않으며 안쪽 그룹이 남는다
    expect(evalExpr("String('ab'.match(/a(?=(b))/))")).toBe('a,b')
    expect(evalExpr("'ab'.match(/a(?=(b))/)[0]")).toBe('a')
    expect(evalExpr("String('ac'.match(/a(?=(b))/))")).toBe('null')
    // (?!X): 오른쪽이 c가 아니면 매치되고 안쪽 그룹은 undefined
    expect(evalExpr("String(/a(?!(c))/.exec('ab'))")).toBe('a,')
    expect(evalExpr("/a(?!(c))/.exec('ab')[1]")).toBe(undefined)
    expect(evalExpr("String(/a(?!(c))/.exec('ac'))")).toBe('null')
    // (?<=X): 왼쪽 글자 a를 확인하고 안쪽 그룹이 남는다
    expect(evalExpr("String('ab'.match(/(?<=(a))b/))")).toBe('b,a')
    expect(evalExpr("String('cb'.match(/(?<=(a))b/))")).toBe('null')
    // (?<!X): 왼쪽이 a가 아니면 매치되고 문자열 처음도 포함, 안쪽 그룹은 undefined
    expect(evalExpr("'b'.match(/(?<!a)b/).index")).toBe(0)
    expect(evalExpr("String('cb'.match(/(?<!(a))b/))")).toBe('b,')
    expect(evalExpr("'cb'.match(/(?<!(a))b/)[1] === undefined")).toBe(true)
    expect(evalExpr("String('ab'.match(/(?<!a)b/))")).toBe('null')
  })

  it('표 위 문장이 네 형태 모두 소비하지 않고 되돌아가지 않는다고 적는다', () => {
    expect(mdx).toContain('네 형태 모두 글자를 소비하지 않고 안으로 되돌아가지 않습니다.')
    expect(principle.indexOf('{compareRows.map')).toBeGreaterThan(
      principle.indexOf('### 후방 탐색은 왼쪽 글자를 확인한다'),
    )
    expect(principle.indexOf('{compareRows.map')).toBeLessThan(
      principle.indexOf('### 후방 탐색 안은 이어진 부분을 오른쪽부터 매치한다'),
    )
  })
})

// --- 본문 설명 값(탐침) ----------------------------------------------------------------------------

describe('본문 설명 값(탐침)', () => {
  it('축 1: 탐색은 소비하지 않고 탐색 안 그룹은 번호를 받는다', () => {
    expect(evalExpr("'price 100'.replace(/(?=\\d)/, '#')")).toBe('price #100')
    expect(evalExpr("'price 100'.replace(/\\d/, '#')")).toBe('price #00')
    expect(evalExpr("const f = 'abc'.match(/(?=b)/); [f[0], f.index].join('|')")).toBe('|1')
    expect(evalExpr("/(?=(a))(b)?/.exec('ab').length")).toBe(3)
    expect(evalExpr("String(/(?=(a))(b)?/.exec('ab'))")).toBe(',a,')
    expect(evalExpr("String(/(?=(a)|b)\\w/.exec('b'))")).toBe('b,')
  })

  it('축 2: 부정 탐색 안 그룹은 undefined이고 번호는 받는다', () => {
    expect(evalExpr("String(/(?!(\\d))\\w/.exec('a1'))")).toBe('a,')
    expect(evalExpr("/(?!(\\d))\\w/.exec('a1')[1]")).toBe(undefined)
    expect(evalExpr("/(?!(a)c)\\w/.exec('ab').length")).toBe(2)
    expect(evalExpr("/(?=(a)c)\\w/.exec('ac')[1]")).toBe('a')
  })

  it('축 3: 탐색 안으로는 되돌아가지 않고 안의 그룹은 역참조된다(후방 탐색 포함)', () => {
    expect(evalExpr("String(/(?=(\\d+))/.exec('123'))")).toBe(',123')
    expect(evalExpr("String(/(?=(\\d+?))/.exec('123'))")).toBe(',1')
    expect(evalExpr("String(/(?<=(\\d+))x\\1/.exec('12x2'))")).toBe('null')
    expect(evalExpr("String(/(?<=(\\d+?))x\\1/.exec('12x2'))")).toBe('x2,2')
    expect(evalExpr("String(/(?<!a?)b/.exec('b'))")).toBe('null')
    expect(evalExpr("String(/(?=(\\d+))\\d*x\\1/.exec('12x12'))")).toBe('12x12,12')
  })

  it('축 4: 후방 탐색은 왼쪽 글자를 보고 문자열 처음의 부정 후방 탐색은 성공한다', () => {
    expect(evalExpr("String('2026-12-14'.match(/(?<=-)\\d+/g))")).toBe('12,14')
    expect(evalExpr("'b'.match(/(?<!a)b/).index")).toBe(0)
    expect(evalExpr("String('ab'.match(/(?<=a)b/))")).toBe('b')
    expect(evalExpr("'ab'.match(/(?<=a)b/).index")).toBe(1)
  })

  it('축 5: 후방 탐색 안은 오른쪽 부분부터이고 역참조·갈래·전방 탐색의 규칙이 정한 값이다', () => {
    expect(evalExpr("'1053'.match(/(?<=(\\d+)(\\d+))$/).index")).toBe(4)
    expect(evalExpr("String('1053'.match(/(\\d+)(\\d+)$/))")).toBe('1053,105,3')
    // \1을 그룹 오른쪽에 두면 그룹이 아직 undefined라 빈 매치로 늘 성공한다
    expect(evalExpr("String(/(?<=(a)\\1)b/.exec('ab'))")).toBe('b,a')
    expect(evalExpr("String(/(?<=(a)\\1)b/.exec('aab'))")).toBe('b,a')
    // 갈래 순서는 방향과 상관없이 왼쪽 갈래부터
    expect(evalExpr("String(/(?<=(b|ab))c/.exec('abc'))")).toBe('c,b')
    expect(evalExpr("String(/(?<=(ab|b))c/.exec('abc'))")).toBe('c,ab')
    // 후방 탐색 안의 전방 탐색은 여전히 오른쪽 글자를 확인한다
    expect(evalExpr("String(/(?<=(?=a)\\w)b/.exec('ab'))")).toBe('b')
  })

  it('본문이 위 탐침과 같은 문장을 적는다', () => {
    expect(principle).toContain('`/(?=\\d)/`는 숫자 바로 왼쪽의 빈 문자열과 매치합니다')
    expect(principle).toContain('`length`는 3입니다')
    expect(principle).toContain(
      '탐색 자체의 괄호는 캡처 번호를 받지 않고, 그 안의 캡처 그룹은 번호를 받습니다.',
    )
    expect(principle).toContain('번호는 받으므로 결과 배열의 `length`는 2입니다')
    expect(principle).toContain(
      '바깥 패턴은 탐색보다 왼쪽에 있는 선택지나 다른 시작 위치에서 다시 시도하고, 그때 탐색은 처음부터 새로 실행됩니다.',
    )
    expect(evalExpr("String(/(?=(\\d+)2)/.exec('12'))")).toBe(',1')
    expect(evalExpr("String(/^(\\d*?)(?=(\\d+))\\d*x\\2$/.exec('12x2'))")).toBe('12x2,1,2')
    // 예제 3 첫 값: 시작 위치마다 탐색 안 그룹과 \d*x까지의 결과(index 2·4는 탐색부터, 3은 x부터 실패)
    expect(
      evalExpr(
        "[0, 1, 2, 3, 4].map((i) => { const l = /(?=(\\d+))/y; l.lastIndex = i; const x = /(?=(\\d+))\\d*x/y; x.lastIndex = i; return String(l.exec('12x1')) + '|' + String(x.exec('12x1')) }).join(' ')",
      ),
    ).toBe(',12|12x,12 ,2|2x,2 null|null ,1|null null|null')
    expect(principle).toContain(
      "index 1에서는 그룹 `'2'`가 `'1'`과 맞지 않고, 그 뒤 위치에서는 탐색이나 `x`부터 실패해 `null`입니다.",
    )
    expect(principle).toContain('그래도 탐색이 끝나면 탐색을 시작한 위치로 돌아가므로')
    expect(principle).toContain('후방 탐색도 같은 단계라 안으로 되돌아가지 않습니다.')
    expect(principle).toContain(
      "가장 짧게 잡는 `/(?<=(\\d+?))x\\1/`은 그룹이 `'2'`로 정해져 `'x2'`와 매치합니다.",
    )
    expect(principle).toContain('`(?<!a)`처럼 안쪽이 글자를 하나 이상 요구하면')
    expect(principle).toContain("`/(?<!a?)b/.exec('b')`는 `null`")
    expect(principle).toContain("`'b'.match(/(?<!a)b/).index`는 0입니다")
    expect(principle).toContain(
      "그때 그룹 1은 아직 `undefined`라 `\\1`은 늘 빈 문자열과 매치되어 성공합니다(그래서 `'ab'`에서도 `b,a`입니다).",
    )
    expect(principle).toContain('이어진 부분의 순서와 글자를 읽는 방향에 대한 규칙입니다.')
    expect(principle).toContain('`|` 갈래를 시도하는 순서는 방향과 상관없이 왼쪽 갈래부터이고')
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-14 현재 초안(tc39.es/ecma262)과 ES2026판에서 문자 그대로 같은 NOTE 문장만 쓴다.
  it('두 판 공통 NOTE 문장 2개만 인용한다', () => {
    expect(mdx).toContain(
      '> `If Disjunction can match at the current position in several ways, only the first one is tried.`',
    )
    expect(mdx).toContain(
      '> `When direction is backward, the evaluation order of Alternative and Term are reversed.`',
    )
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(2)
  })

  it('규범 단계를 풀어 쓰고 변수 이름을 인용하지 않는다', () => {
    expect(principle).toContain('받은 상태를 그대로 돌려주는')
    expect(principle).toContain('CharacterSetMatcher')
    expect(principle).toContain('MatchSequence')
    expect(principle).toContain('BackreferenceMatcher')
    expect(mdx).not.toMatch(/regexpRecord|matchState|\brer\b/)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적는다', () => {
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).toContain(
      '`null`·`undefined`·빈 문자열이 섞인 결과는 `String(...)`이나 대괄호로 감싸 출력했습니다',
    )
    expect(mdx).not.toMatch(/\d+번 줄/)
    expect(mdx).not.toMatch(/(?<!출력 |\d|~)\d+(~\d+)?번째 줄/)
  })

  // 흔한 오해의 제목은 틀린 주장을 인용한 것이라 Callout title 속성은 지우고 검사한다.
  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')

  it('본문·simplifications·goals·summary에 "테스트"·eval·"N번 줄"이 없다', () => {
    for (const bad of [/테스트/, /\beval\b/, /\d+번 줄/]) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
      expect(concept.summary, String(bad)).not.toMatch(bad)
    }
  })

  it('금지 표현: 방향 단어·일반화·"탐색은 되돌아가지 않는다"가 동작 원리 절·summary·goals에 없다', () => {
    const texts = [principle, concept.summary, ...concept.goals]
    for (const t of texts) {
      expect(t).not.toMatch(/탐색(은|도) (백트래킹(하)?|되돌아가)지 않/)
      expect(t).not.toMatch(/앞 글자|뒤 글자|앞을 본다|뒤를 본다/)
      expect(t).not.toMatch(/오른쪽에서 왼쪽으로 매치/)
    }
    for (const t of [mdxBody, ...concept.simplifications])
      expect(t).not.toMatch(/앞 글자|뒤 글자|앞을 본다|뒤를 본다|오른쪽에서 왼쪽으로 매치/)
  })

  it('결과와 이유 절 산문과 예제 파일에 앞 순서에 없는 문법 표기가 없다', () => {
    const FN = /\[\^|\(\?!\)|matchAll|JSON\.|getPrototypeOf|Reflect\./
    for (const e of concept.examples) expect(readExample(e.file)).not.toMatch(FN)
    // 결과 표의 rows.map(JSX)은 모델 코드가 아니므로 표 밖의 산문만 검사한다
    expect(reasons.replace(/<div\b[\s\S]*?<\/div>/g, '')).not.toMatch(FN)
  })

  it('필수 링크가 본문에 있고 라벨이 개념 제목 앞부분이다', () => {
    for (const [slug, name] of [
      ['regexp-capture-groups', '정규식 캡처 그룹'],
      ['lazy-quantifiers', '게으른 수량자'],
      ['regexp-flags', '정규식 플래그'],
      ['string-replace-split', '문자열 replace와 split'],
      ['array-join', '배열의 문자열 변환'],
    ]) {
      expect(mdx, slug).toContain(`[${name}](/concepts/${slug})`)
    }
  })

  it('첫 문단이 정한 문장으로 시작하고 `*`·`_`가 없다(test:build의 firstProseLine과 같은 조건)', () => {
    let inFence = false
    let first = ''
    for (const raw of mdx.split('\n')) {
      const line = raw.trim()
      if (line.startsWith('```')) inFence = !inFence
      if (inFence || !line || /^(#|import |export |<|```|[-*>|]|\d+\.)/.test(line)) continue
      first = line
      break
    }
    expect(
      first.startsWith("`'1053'.match(/(?<=(\\d+)(\\d+))$/)`의 그룹은 `'1'`과 `'053'`입니다."),
    ).toBe(true)
    const withoutLinks = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    expect(withoutLinks.replace(/[`*_]/g, '').trim()).toBe(withoutLinks.replace(/`/g, '').trim())
    expect(first).not.toMatch(/[*_]/)
    expect(mdx).not.toContain('**')
  })

  it('goals·simplifications에 백틱이 없다', () => {
    for (const s of [...concept.goals, ...concept.simplifications]) expect(s).not.toContain('`')
  })

  it('산문(코드 블록·인라인 코드·JSX 밖)에 맨 중괄호와 <가 없고 제목에도 중괄호가 없다', () => {
    const prose = mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^import .*$/gm, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<div\b[\s\S]*?<\/div>/g, '')
      .replace(/<\/?Callout\b[^>]*>/g, '')
      .replace(/`[^`\n]*`/g, '')
    expect(prose).not.toMatch(/[{}<]/)
    for (const h of mdx.match(/^#{2,3} .*$/gm)!) expect(h, h).not.toMatch(/[{}]/)
  })

  it('JSX 문자열 머리글은 홑따옴표 문자열이고 안에 홑따옴표가 없다', () => {
    for (const m of mdx.matchAll(/<th scope="col"[^>]*>\s*\{(['"])([\s\S]*?)\1\}\s*<\/th>/g)) {
      if (m[1] === "'") expect(m[2]).not.toContain("'")
    }
  })

  it('h2가 정한 3개이고 h3가 설명 축 5개·예제 5개·결과 절 7개 순서이다', () => {
    expect(mdx.match(/^## .*$/gm)).toEqual(['## 동작 원리', '## 예제', '## 결과와 이유'])
    expect(principle.match(/^### .*$/gm)).toEqual([
      '### 탐색은 위치만 확인하고 글자를 소비하지 않는다',
      '### 부정 탐색 안의 그룹은 undefined다',
      '### 탐색 안으로는 되돌아가지 않는다',
      '### 후방 탐색은 왼쪽 글자를 확인한다',
      '### 후방 탐색 안은 이어진 부분을 오른쪽부터 매치한다',
    ])
    const examples = mdx.split('\n## 예제\n')[1].split('\n## 결과와 이유\n')[0]
    expect(examples.match(/^### .*$/gm)).toEqual(resultRows.map((row) => `### ${row.example}`))
    expect(reasons.match(/^### .*$/gm)).toEqual([
      '### 결과 표',
      '### 예제 1',
      '### 예제 2',
      '### 예제 3',
      '### 예제 4',
      '### 예제 5',
      '### 흔한 오해',
    ])
  })

  it('흔한 오해 Callout이 4개이고 제목이 정한 값이다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)">/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      '탐색도 그 글자와 매치한다(소비한다)',
      '부정 탐색 안에서 잡았던 그룹 값이 남는다',
      '바깥이 실패하면 전방 탐색 안으로 되돌아가 다시 시도된다',
      '후방 탐색도 왼쪽에서 오른쪽으로 매치한다',
    ])
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug·summary 길이가 확정값이고 제목·요약·태그에 "객체"가 없다', () => {
    expect(concept.slug).toBe('regexp-lookaround')
    expect(concept.order).toBe(296)
    expect(concept.category).toBe('objects')
    expect([...concept.summary]).toHaveLength(157)
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect(concept.tags).toEqual([
      '전방 탐색',
      '후방 탐색',
      'lookahead',
      'lookbehind',
      '정규식',
      '캡처 그룹',
      '역참조',
      '폭이 0인 매치',
    ])
  })

  it('reviewedAt은 검토 전이면 null이고 값이 있으면 날짜 형식이다', () => {
    const v = concept.reviewedAt as string | null
    if (v !== null) expect(v).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
      { label: '게으른 수량자', slug: 'lazy-quantifiers' },
      { label: '정규식 플래그', slug: 'regexp-flags' },
    ])
    expect(concept.related).toEqual([
      'regexp-capture-groups',
      'lazy-quantifiers',
      'regexp-flags',
      'string-replace-split',
      'match-all',
      'array-join',
      'regexp-word-boundary',
    ])
  })

  it('goals가 5개이고 단순화 목록이 정한 5개 주제를 다룬다', () => {
    expect(concept.goals).toHaveLength(5)
    expect(concept.simplifications).toHaveLength(5)
    const s = concept.simplifications
    expect(s[0]).toContain("'use strict';")
    expect(s[0]).toContain('대괄호로 감싸')
    expect(s[1]).toContain('부록 B')
    expect(s[2]).toContain('| 갈래를 시도하는 순서는 방향과 상관없이 왼쪽 갈래부터')
    expect(s[2]).toContain('전방 탐색은 여전히 오른쪽 글자를 확인합니다')
    expect(s[3]).toContain('d 플래그의 indices')
    expect(s[4]).toContain('현재 초안')
    expect(s[4]).toContain('풀어 썼습니다')
  })

  it('단순화가 이름으로 가리키는 개념이 모두 related에 있다', () => {
    const s = concept.simplifications.join('\n')
    const byName: [string, string][] = [
      ['배열의 문자열 변환 개념에서 다룹니다', 'array-join'],
      ['문자열 replace와 split 개념에서 다룹니다', 'string-replace-split'],
      ['게으른 수량자 개념에서', 'lazy-quantifiers'],
      ['정규식 캡처 그룹 개념에서 다룹니다', 'regexp-capture-groups'],
      ['정규식 단어 경계 개념에서 다룹니다', 'regexp-word-boundary'],
    ]
    for (const [name, slug] of byName) {
      expect(s, name).toContain(name)
      expect(concept.related, slug).toContain(slug)
    }
  })

  it('참고 자료의 명세 앵커 이름이 정한 값이고 MDN은 앵커 없는 페이지 URL이다', () => {
    const urls = concept.references.map((x) => x.url)
    for (const a of [
      'sec-compileassertion',
      'sec-compilesubpattern',
      'sec-matchsequence',
      'sec-runtime-semantics-charactersetmatcher-abstract-operation',
      'sec-backreference-matcher',
      'sec-compileassertion-annexb',
    ]) {
      expect(urls, a).toContain(`https://tc39.es/ecma262/#${a}`)
    }
    const mdn =
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/'
    expect(urls).toContain(`${mdn}Lookahead_assertion`)
    expect(urls).toContain(`${mdn}Lookbehind_assertion`)
  })

  it('related slug가 모두 실제 개념 폴더이다', () => {
    for (const slug of [...concept.related, ...concept.prerequisites.map((p) => p.slug)]) {
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
    }
  })
})

// 이 단언은 다른 개념의 연결 문장(계획 5절)이 바뀐 뒤에만 통과한다.
describe('다른 개념과의 연결', () => {
  it('regexp-capture-groups가 본문·simplifications에서 이 페이지를 가리키고 related에 있다', () => {
    const body = readOther('regexp-capture-groups', 'content.mdx')
    expect(body).toContain(
      '전방·후방 탐색은 [정규식 전방·후방 탐색](/concepts/regexp-lookaround)에서 다룹니다.',
    )
    expect(body).not.toContain('전방·후방 탐색, 패턴 수정자')
    const s = captureGroupsConcept.simplifications.join('\n')
    expect(s).toContain('전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다.')
    expect(s).toContain(
      '탐색과 패턴 수정자 자체의 괄호는 캡처 번호를 받지 않습니다(그 안의 캡처 그룹은 받습니다).',
    )
    expect(captureGroupsConcept.related).toContain('regexp-lookaround')
  })

  it('lazy-quantifiers가 simplifications에서 이 페이지를 가리키고 related에 있다', () => {
    expect(lazyConcept.simplifications.join('\n')).toContain(
      '패턴 수정자, u·v 플래그는 다루지 않고, 전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다.',
    )
    expect(lazyConcept.related).toContain('regexp-lookaround')
  })

  it('match-all이 본문·simplifications에서 이 페이지를 가리키고 related에 있다', () => {
    expect(readOther('match-all', 'content.mdx')).toContain(
      '이런 전방 탐색은 [정규식 전방·후방 탐색](/concepts/regexp-lookaround)에서 다룹니다.',
    )
    expect(matchAllConcept.simplifications.join('\n')).toContain(
      '예제의 [0-9]는 다루지 않고, (?=[0-9])는 정규식 전방·후방 탐색 개념에서 다룹니다.',
    )
    expect(matchAllConcept.related).toContain('regexp-lookaround')
  })
})
