import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as toPrimitiveConcept } from '../to-primitive/meta'
import { concept } from './meta'
import { compareRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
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

// 예외 이름이나 'ok'를 돌려준다.
const outcome = (body: string) =>
  evalExpr(`let r; try { ${body}; r = 'ok' } catch (e) { r = e.constructor.name } r`)

const principle = mdx.split('## 동작 원리')[1].split('\n## 예제\n')[0]
const reasons = mdx.split('## 결과와 이유')[1]

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'null-undefined',
      'holes',
      'nested',
      'separator',
      'to-string',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      [',,1 null undefined', '[] [--0-false]'],
      ['2 -1 1,,3', '[aa]'],
      ['1,2,3 1-2,3', '[] [object Object]'],
      ['1,2 1,2', '1null2 12'],
      ['J J J', 'T T T 1,2'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it("제목 그대로의 코드: [null, undefined, 1].join()은 ',,1'이다", () => {
    const code = 'console.log([null, undefined, 1].join());'
    expect(runExample(code)).toEqual([',,1'])
    expect(runExample(STRICT + code)).toEqual([',,1'])
  })

  it('행 번호: 모델이 바꾸는 행이 예제 코드의 해당 행이다', () => {
    const at = (n: number, line: number) => src(n).split('\n')[line - 1]
    expect(at(1, 2)).toBe('console.log(parts.join(), String(null), String(undefined));')
    expect(at(1, 3)).toBe(
      "console.log('[' + [null].toString() + ']', '[' + [undefined, null, 0, false].join('-') + ']');",
    )
    expect(at(2, 2)).toBe("console.log(gap.length, gap.join('-'), [1, , 3].join());")
    expect(at(2, 3)).toBe("console.log('[' + Array(3).join('a') + ']');")
    expect(at(3, 2)).toBe("console.log(nested.join(), nested.join('-'));")
    expect(at(3, 3)).toBe("console.log('[' + [[]].toString() + ']', [{}].join());")
    expect(at(4, 2)).toBe('console.log(pair.join(), pair.join(undefined));')
    expect(at(4, 3)).toBe("console.log(pair.join(null), pair.join(''));")
    expect(at(5, 2)).toBe('list.join = function () {')
    expect(at(5, 5)).toBe('console.log(list.toString(), String(list), `${list}`);')
    expect(at(5, 10)).toBe(
      "console.log(String(other), `${other}`, [other].join('-'), other.join());",
    )
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; example: number; output: string[]; subs: Sub[] }

const S1: [string, string] = ['parts.join()', '[null].toString()']
const S1c = "[undefined, null, 0, false].join('-')"
const S2 = ["gap.join('-')", '[1, , 3].join()', "Array(3).join('a')"]

// 모델은 모두 예제 코드를 같은 줄 안에서 고쳐 실제로 실행한 값이다(멈춤 행 번호가 원본과 같다).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: lines('null,undefined,1 null undefined / [null] [undefined-null-0-false]'),
    subs: [
      [S1[0], 'parts.map(String).join()', 1],
      [S1[1], '[null].map(String).toString()', 1],
      [S1c, "[undefined, null, 0, false].map(String).join('-')", 1],
    ],
  },
  {
    id: '1B',
    example: 1,
    output: lines('1 null undefined / [] [0-false]'),
    subs: [
      [S1[0], 'parts.filter((v) => v != null).join()', 1],
      [S1[1], '[null].filter((v) => v != null).toString()', 1],
      [S1c, "[undefined, null, 0, false].filter((v) => v != null).join('-')", 1],
    ],
  },
  {
    id: '1C',
    example: 1,
    output: lines(',,1 null undefined / [] [---]'),
    subs: [
      [S1[0], "parts.map((v) => (v ? v : '')).join()", 1],
      [S1[1], "[null].map((v) => (v ? v : '')).toString()", 1],
      [S1c, "[undefined, null, 0, false].map((v) => (v ? v : '')).join('-')", 1],
    ],
  },
  {
    id: '2A',
    example: 2,
    output: lines('2 1 1,3 / []'),
    subs: [
      [S2[0], "gap.filter(() => true).join('-')", 1],
      [S2[1], '[1, , 3].filter(() => true).join()', 1],
      [S2[2], "Array(3).filter(() => true).join('a')", 1],
    ],
  },
  {
    id: '2B',
    example: 2,
    output: lines('2 undefined-1 1,undefined,3 / [undefinedaundefinedaundefined]'),
    subs: [
      [S2[0], "Array.from(gap, String).join('-')", 1],
      [S2[1], 'Array.from([1, , 3], String).join()', 1],
      [S2[2], "Array.from(Array(3), String).join('a')", 1],
    ],
  },
  {
    id: '3A',
    example: 3,
    output: lines('1,2,3 1-2-3 / [] [object Object]'),
    subs: [["nested.join('-')", "nested.flat(Infinity).join('-')", 1]],
  },
  {
    id: '3B',
    example: 3,
    output: lines('1,[2,[3]] 1-[2,[3]] / [[]] [object Object]'),
    subs: [
      [
        "nested.join(), nested.join('-')",
        "nested.map((e) => (Array.isArray(e) ? JSON.stringify(e) : e)).join(), nested.map((e) => (Array.isArray(e) ? JSON.stringify(e) : e)).join('-')",
        1,
      ],
      ['[[]].toString()', '[[]].map((e) => JSON.stringify(e)).toString()', 1],
    ],
  },
  {
    id: '4A',
    example: 4,
    output: lines('1,2 12 / 12 12'),
    subs: [
      ['pair.join(undefined)', "pair.join('')", 1],
      ['pair.join(null)', "pair.join('')", 1],
    ],
  },
  {
    id: '4B',
    example: 4,
    output: lines('1,2 1undefined2 / 1null2 12'),
    subs: [['pair.join(undefined)', 'pair.join(String(undefined))', 1]],
  },
  {
    id: '5A',
    example: 5,
    output: lines('1,2 1,2 1,2 / T T T 1,2'),
    subs: [['list.join = function () {', 'list.joined = function () {', 1]],
  },
  {
    id: '5B',
    example: 5,
    output: lines('J J J / 1,2 1,2 1,2 1,2'),
    subs: [
      [
        "console.log(String(other), `${other}`, [other].join('-'), other.join());",
        "console.log(other.join(), `${other.join()}`, [other.join()].join('-'), other.join());",
        1,
      ],
    ],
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
      '1C',
      '2A',
      '2B',
      '3A',
      '3B',
      '4A',
      '4B',
      '5A',
      '5B',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([3, 2, 2, 2, 2])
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
      '1C': '○×',
      '2A': '××',
      '2B': '××',
      '3A': '×○',
      '3B': '××',
      '4A': '××',
      '4B': '×○',
      '5A': '×○',
      '5B': '○×',
    })
  })

  it('결과와 이유 절이 모델 이름·출력·○× 표시를 그대로 적고 확인용 모델 코드는 없다', () => {
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      for (const m of modelsOf(n)) {
        expect(section, m.id).toContain(`모델 ${m.id}(`)
        expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
        expect(section, m.id).toContain(`(${matrixOf(m)})`)
      }
    }
  })

  it('모델 이름이 본문에서 가리키는 모델이 실제로 있다', () => {
    const ids = new Set(MODELS.map((m) => m.id))
    for (const [, id] of mdx.matchAll(/모델 (\d[A-D])/g)) expect(ids.has(id), id).toBe(true)
  })

  it('흔한 오해가 인용한 모델 출력 값이 실제 모델 출력이다', () => {
    expect(MODELS.find((m) => m.id === '1A')!.output[0].split(' ')[0]).toBe('null,undefined,1')
    expect(MODELS.find((m) => m.id === '2A')!.output[0].split(' ')[2]).toBe('1,3')
    expect(MODELS.find((m) => m.id === '3A')!.output[0].split(' ')[1]).toBe('1-2-3')
    expect(MODELS.find((m) => m.id === '4A')!.output[0].split(' ')[1]).toBe('12')
    expect(mdx).toContain('모델 1A처럼 `null,undefined,1`이 됩니다')
    expect(mdx).toContain('모델 2A처럼 `[1, , 3].join()`이 `1,3`이 됩니다')
    expect(mdx).toContain('모델 3A처럼 `1-2-3`이 됩니다')
    expect(mdx).toContain('모델 4A처럼 `12`가 됩니다')
  })

  it('예제 1의 둘째 대괄호가 모델 1C를, 예제 5의 둘째 줄이 모델 5B를 배제한다', () => {
    expect(modelOutput('1C').split(' / ')[0]).toBe(expectedOf(1)[0])
    expect(modelOutput('1C').split(' / ')[1]).not.toBe(expectedOf(1)[1])
    expect(modelOutput('5B').split(' / ')[0]).toBe(expectedOf(5)[0])
    expect(modelOutput('5B').split(' / ')[1]).not.toBe(expectedOf(5)[1])
    expect(mdx).toContain(
      '첫 줄은 정답과 같아서 둘째 대괄호의 `0`과 `false`가 모델 1C를 배제합니다.',
    )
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
  it('퀴즈가 예제마다 하나씩 5개 있고 정답 위치(0부터)가 3·0·1·2·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([3, 0, 1, 2, 0])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o('1A'), o('1B'), o('1C'), answerText(1)])
    expect(quizzes[1].choices).toEqual([answerText(2), o('2A'), o('2B')])
    expect(quizzes[2].choices).toEqual([o('3A'), answerText(3), o('3B')])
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
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
      noBacktick(r.example)
      noBacktick(r.output)
    })
  })
})

// 값의 모양을 칸 표기로 바꾼다: 빈 문자열은 '빈 문자열', 그 밖에는 홑따옴표로 감싼다.
const cellOf = (s: string) => (s === '' ? '빈 문자열' : `'${s}'`)

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글이 정한 값이며 5행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['값', 'String(값)', 'join의 요소일 때', '구분자일 때'])
      expect(mdx).toContain(`{'${h}'}`)
    expect(compareRows).toHaveLength(5)
    for (const r of compareRows) for (const v of Object.values(r)) noBacktick(v)
  })

  it('행의 값이 정한 값이다', () => {
    expect(compareRows).toEqual([
      { value: 'null', asString: "'null'", asElement: '빈 문자열', asSeparator: "'null'" },
      {
        value: 'undefined',
        asString: "'undefined'",
        asElement: '빈 문자열',
        asSeparator: '쉼표(기본값)',
      },
      {
        value: '구멍',
        asString: '값 없음',
        asElement: '빈 문자열(프로토타입 체인에 그 인덱스가 없을 때)',
        asSeparator: '해당 없음',
      },
      { value: '-0', asString: "'0'", asElement: "'0'", asSeparator: "'0'" },
      { value: '[2, [3]]', asString: "'2,3'", asElement: "'2,3'", asSeparator: "'2,3'" },
    ])
  })

  // 값 칸의 식(null, undefined, -0, [2, [3]])마다 대응 식을 실행해 칸을 대조한다.
  const valueRows = compareRows.filter((r) => r.value !== '구멍')

  it.each(valueRows.map((r) => [r.value, r] as const))(
    '%s 행: String(값)·join의 요소·구분자 칸이 대응 식의 실행 결과와 같다',
    (_name, r) => {
      expect(cellOf(evalExpr(`String(${r.value})`) as string)).toBe(r.asString)
      expect(cellOf(evalExpr(`[${r.value}].join()`) as string)).toBe(r.asElement)
      // 구분자 칸은 [1, 2].join(값)의 가운데 조각. 쉼표는 기본값 표기를 쓴다.
      const mid = (evalExpr(`[1, 2].join(${r.value})`) as string).slice(1, -1)
      expect(mid === ',' ? '쉼표(기본값)' : cellOf(mid)).toBe(r.asSeparator)
    },
  )

  it('구멍 행: [, ].join()은 빈 문자열이고 칸은 그 조건과 해당 없음·값 없음을 적는다', () => {
    const hole = compareRows.find((r) => r.value === '구멍')!
    expect(evalExpr('[, ].length')).toBe(1)
    expect(evalExpr('[, ].join()')).toBe('')
    expect(hole.asElement).toBe('빈 문자열(프로토타입 체인에 그 인덱스가 없을 때)')
    expect(hole.asString).toBe('값 없음')
    expect(hole.asSeparator).toBe('해당 없음')
    // 인덱스가 체인에 있으면 구멍이 빈 문자열이 되지 않는다(조건의 반례)
    expect(evalExpr('Array.prototype[0] = "P"; [, ].join()')).toBe('P')
  })

  it('표 아래 문장이 구멍 행의 기준과 거짓 같은 값을 밝힌다', () => {
    expect(mdx).toContain('구멍 행은 프로토타입 체인에 그 인덱스가 없을 때를 기준으로 한 값입니다.')
    expect(mdx).toContain('`0`과 `false`처럼 거짓 같은 값은 빈 문자열이 되지 않고')
  })
})

// --- 본문 설명 값(탐침) ----------------------------------------------------------------------------

describe('본문 설명 값(탐침)', () => {
  it('축 1: join은 length만큼 읽고 구분자는 length - 1개이며 빈 배열은 빈 문자열이다', () => {
    expect(evalExpr("[1, 2, 3].join('x')")).toBe('1x2x3')
    expect(evalExpr("[].join('x')")).toBe('')
    expect(evalExpr("[, ].join('x')")).toBe('')
  })

  it('축 2: null·undefined는 빈 문자열이고 0·false는 문자열이며 -0은 0이다', () => {
    expect(evalExpr("[0, false, '', null, -0].join('-')")).toBe('0-false---0')
    expect(evalExpr('[null, undefined, 1].join()')).toBe(',,1')
    expect(evalExpr('[0, -0].join()')).toBe('0,0')
    expect(evalExpr('[-0].join()')).toBe('0')
  })

  it('축 3: 구멍은 구분자를 남기고, 체인에 그 인덱스가 있으면 그 값이 읽힌다', () => {
    expect(evalExpr("[, 1].join('-')")).toBe('-1')
    expect(evalExpr("Array(3).join('a')")).toBe('aa')
    expect(evalExpr("Array.prototype[1] = 'P'; [0, , 2].join()")).toBe('0,P,2')
    expect(evalExpr("Object.prototype[1] = 'O'; [0, , 2].join()")).toBe('0,O,2')
    // 체인에서 읽은 값도 다른 요소와 같은 규칙: null이면 빈 문자열
    expect(evalExpr('Array.prototype[1] = null; [0, , 2].join()')).toBe('0,,2')
    // 구분자는 요소와 상관없이 length − 1개: 인덱스 0의 null·구멍 앞에는 구분자가 없다
    expect(
      evalExpr(
        "[[null, 1].join('-'), [1, null].join('-'), [, ].join('-'), [null].join('-')].join('|')",
      ),
    ).toBe('-1|1-||')
    expect(evalExpr('Object.hasOwn(Array(3), 0)')).toBe(false)
  })

  it('축 4: 요소가 배열이면 그 배열을 구분자 없이 부른 join의 결과이다', () => {
    expect(evalExpr('[[2, [3]]].join()')).toBe('2,3')
    expect(evalExpr("[1, [2, [3]]].join('-')")).toBe('1-2,3')
    expect(evalExpr('[[]].join()')).toBe('')
    expect(evalExpr('[{}].join()')).toBe('[object Object]')
  })

  it('축 5: 구분자가 undefined일 때만 쉼표이고 null은 글자이며 쉼표 문자열도 쉼표이다', () => {
    expect(evalExpr('[1, 2].join()')).toBe('1,2')
    expect(evalExpr('[1, 2].join(undefined)')).toBe('1,2')
    expect(evalExpr("[1, 2].join(',')")).toBe('1,2')
    expect(evalExpr('[1, 2].join(null)')).toBe('1null2')
    expect(evalExpr("[1, 2].join('')")).toBe('12')
    expect(evalExpr('[1, 2].join(-0)')).toBe('102')
    expect(evalExpr('[1, 2].join([2, [3]])')).toBe('12,32')
    expect(evalExpr("[1, 2].join(['', ''])")).toBe('1,2')
  })

  it('축 6: toString은 join을 부르고, join이 함수가 아니면 [object Array]이다(단순화 3)', () => {
    expect(evalExpr('const b = [1, 2]; b.join = () => "J"; b.toString()')).toBe('J')
    expect(evalExpr('const b = [1, 2]; b.join = 1; b.toString()')).toBe('[object Array]')
  })

  it('단순화 3: 심벌 요소·구분자는 TypeError이다', () => {
    expect(outcome('[Symbol()].join()')).toBe('TypeError')
    expect(outcome('[1, 2].join(Symbol())')).toBe('TypeError')
  })

  it('+ 는 toString보다 valueOf를 먼저 찾는 다른 경로이다(본문이 + 를 다루지 않는 이유)', () => {
    expect(
      evalExpr("const a = [1, 2]; a.valueOf = () => 'V'; [String(a), `${a}`, a + ''].join(' ')"),
    ).toBe('1,2 1,2 V')
    expect(mdx).toContain(
      '배열에 문자열을 `+`로 더하는 경우는 `toString`보다 `valueOf`를 먼저 찾는 다른 경로여서 이 페이지에서는 다루지 않습니다.',
    )
  })

  it('축 3 본문: 길이 기준 설명이고 요소 개수로 쓰지 않는다', () => {
    expect(principle).toContain('구분자는 `length - 1`번 붙고')
    expect(principle).not.toMatch(/요소가? ?n개|요소 \d+개/)
    expect(principle).toContain('프로토타입 체인에 그 인덱스가 없으면')
  })

  it('"기본값 쉼표는 구분자가 undefined일 때만"이라고 쓰고 "구분자는 undefined일 때만 쉼표"는 쓰지 않는다', () => {
    expect(mdx).toContain('### 기본값 쉼표는 구분자가 undefined일 때만 쓰인다')
    expect(mdx).not.toMatch(/구분자는 `?undefined`?일 때만 쉼표/)
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-14 현재 초안(tc39.es/ecma262)과 ES2026판에서 문자 그대로 같은 문장만 쓴다.
  it('두 판 공통 문장 2개만 인용한다', () => {
    expect(mdx).toContain('> `If element is neither undefined nor null, then`')
    expect(mdx).toContain('> `Let func be ? Get(array, "join").`')
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(2)
    // 판마다 변수 이름이 다른 단계는 풀어 쓴다
    expect(mdx).not.toMatch(/separatorString|elementString|JoinIndexedProperties/)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적는다', () => {
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).toContain(
      '결과가 빈 문자열인 곳은 출력이 빈 칸으로 보이지 않게 대괄호로 감싸 출력했습니다',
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

  it('동작 원리 절·summary·goals·simplifications·표 칸에 "무시·건너뛴·평탄화"가 없다', () => {
    const bad = /무시|건너뛴|평탄화/
    const texts = [
      principle,
      concept.summary,
      ...concept.goals,
      ...concept.simplifications,
      ...compareRows.flatMap((r) => Object.values(r)),
      ...resultRows.flatMap((r) => Object.values(r)),
    ]
    for (const t of texts) expect(t).not.toMatch(bad)
  })

  it('동작 원리 절·summary·goals에서 ToPrimitive 과정(valueOf·hint·힌트)을 설명하지 않는다', () => {
    // valueOf는 + 가 다른 경로라 다루지 않는다고 밝히는 한 문장에서만 쓴다(사용자 검토 반영)
    const PLUS =
      '배열에 문자열을 `+`로 더하는 경우는 `toString`보다 `valueOf`를 먼저 찾는 다른 경로여서 이 페이지에서는 다루지 않습니다.'
    expect(principle).toContain(PLUS)
    for (const t of [principle.replace(PLUS, ''), concept.summary, ...concept.goals])
      expect(t).not.toMatch(/valueOf|hint|힌트/)
  })

  it('"배열 요소"를 "요소가 배열"의 뜻으로 쓰지 않는다(비교 표 열은 join의 요소)', () => {
    for (const t of [mdx, concept.summary, ...concept.goals, ...resultRows.map((r) => r.example)])
      expect(t).not.toContain('배열 요소')
  })

  it('구멍 문장은 "프로토타입 체인에 그 인덱스가 없" 조건과 함께 쓴다(summary·goals·비교 표·축 3)', () => {
    const COND = '프로토타입 체인에 그 인덱스가 없'
    expect(concept.summary).toContain(COND)
    expect(concept.goals.filter((g) => g.includes('구멍'))).toHaveLength(1)
    expect(concept.goals.find((g) => g.includes('구멍'))).toContain(COND)
    expect(compareRows.find((r) => r.value === '구멍')!.asElement).toContain(COND)
    const axis3 = principle.split('### 구멍도 빈 문자열이 된다')[1].split('\n### ')[0]
    expect(axis3).toContain(COND)
  })

  it('예제 파일과 결과와 이유 절에 모델 코드의 함수 이름이 없고 예제에 + 빈 문자열이 없다', () => {
    const FN =
      /getPrototypeOf|setPrototypeOf|Reflect\.|JSON\.|\.map\(|\.filter\(|\.flat\(|Array\.from|join\.call/
    for (const e of concept.examples) {
      expect(readExample(e.file)).not.toMatch(FN)
      expect(readExample(e.file)).not.toMatch(/\+ ''/)
    }
    // 결과 표의 rows.map(JSX)은 모델 코드가 아니므로 표 밖의 산문만 검사한다
    expect(reasons.replace(/<div\b[\s\S]*?<\/div>/g, '')).not.toMatch(FN)
  })

  it('필수 링크가 본문에 있다', () => {
    for (const [slug, name] of [
      ['array-index-length', '배열은 객체다'],
      ['type-coercion', '암묵적 타입 변환'],
      ['number-string-conversion', '숫자와 문자열의 변환 규칙'],
      ['to-primitive', '객체를 원시 값으로'],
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
    expect(first.startsWith("`[null, undefined, 1].join()`은 `'null,undefined,1'`일까요")).toBe(
      true,
    )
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

  it('h2가 정한 3개이고 h3가 설명 축 6개·예제 5개·결과 절 7개 순서이다', () => {
    expect(mdx.match(/^## .*$/gm)).toEqual(['## 동작 원리', '## 예제', '## 결과와 이유'])
    expect(principle.match(/^### .*$/gm)).toEqual([
      '### join은 요소를 하나씩 읽어 구분자로 잇는다',
      '### null과 undefined는 빈 문자열이 된다',
      '### 구멍도 빈 문자열이 된다',
      '### 요소가 배열이면 쉼표로 이은 문자열이 된다',
      '### 기본값 쉼표는 구분자가 undefined일 때만 쓰인다',
      '### 배열의 toString은 join을 부른다',
    ])
    // 비교 표는 축 5 끝(축 6 앞)
    expect(principle.indexOf('{compareRows.map')).toBeGreaterThan(
      principle.indexOf('### 기본값 쉼표는 구분자가 undefined일 때만 쓰인다'),
    )
    expect(principle.indexOf('{compareRows.map')).toBeLessThan(
      principle.indexOf('### 배열의 toString은 join을 부른다'),
    )
    const examples = mdx.split('\n## 예제\n')[1].split('\n## 결과와 이유\n')[0]
    expect(examples.match(/^### .*$/gm)).toEqual(resultRows.map((r) => `### ${r.example}`))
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
      'join은 요소마다 String()을 부른다',
      '구멍은 건너뛴다',
      '중첩 배열은 바깥 구분자로 끝까지 펼쳐진다',
      '구분자도 요소처럼 null·undefined면 빈 문자열이 된다',
    ])
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug·title·summary가 확정값이고 제목·요약·태그에 "객체"가 없다', () => {
    expect(concept.slug).toBe('array-join')
    expect(concept.order).toBe(271)
    expect(concept.category).toBe('objects')
    expect(concept.title).toBe("배열의 문자열 변환: [null, undefined, 1].join()은 왜 ',,1'일까")
    expect(concept.summary).toBe(
      'join은 인덱스마다 요소를 읽어 구분자로 잇고 null·undefined는 빈 문자열, 나머지 값은 ToString으로 바꿉니다. 구멍은 프로토타입 체인에 그 인덱스가 없으면 undefined로 읽혀 빈 문자열이고, 요소가 배열이면 그 배열의 toString 결과가 됩니다.',
    )
    expect([...concept.summary]).toHaveLength(154)
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect(concept.tags).toEqual([
      'join',
      'toString',
      'Array.prototype.join',
      'ToString',
      '구분자',
      '구멍',
      '중첩 배열',
      'null',
      'undefined',
    ])
  })

  it('reviewedAt은 검토 전이면 null이고 값이 있으면 날짜 형식이다', () => {
    const v = concept.reviewedAt as string | null
    if (v !== null) expect(v).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: '배열은 객체다', slug: 'array-index-length' },
      { label: '암묵적 타입 변환', slug: 'type-coercion' },
      { label: '숫자와 문자열의 변환 규칙', slug: 'number-string-conversion' },
    ])
    expect(concept.related).toEqual([
      'array-index-length',
      'type-coercion',
      'number-string-conversion',
      'to-primitive',
      'array-like-objects',
      'symbol',
      'type-checking',
      'array-method-pitfalls',
    ])
  })

  it('goals가 5개이고 단순화 목록이 정한 5개 주제를 다룬다', () => {
    expect(concept.goals).toHaveLength(5)
    expect(concept.simplifications).toHaveLength(5)
    const s = concept.simplifications
    expect(s[0]).toContain("'use strict';")
    expect(s[0]).toContain('대괄호로 감싸')
    expect(s[1]).toContain('객체를 원시 값으로 개념에서 다룹니다')
    expect(s[2]).toContain('심벌 개념에서 다룹니다')
    expect(s[2]).toContain('타입 확인 방법 개념에서 다룹니다')
    expect(s[3]).toContain('유사 배열 객체 개념에서 다룹니다')
    expect(s[3]).toContain('자기 자신을 요소로 담은 경우')
    expect(s[3]).toContain(
      "Node 24에서는 다시 만난 배열 자리가 빈 문자열이 되어 [1]에 자기 자신을 넣은 배열의 join()이 '1,'입니다",
    )
    expect(evalExpr("const a = [1]; a.push(a); [a.join(), String(a)].join('|')")).toBe('1,|1,')
    expect(s[2]).toContain('%Object.prototype.toString%')
    expect(
      evalExpr(
        "const b = [1, 2]; b.join = 1; Object.prototype.toString = function () { return 'X'; }; b.toString()",
      ),
    ).toBe('[object Array]')
    expect(s[2]).toContain('Symbol.toPrimitive 메서드를 먼저 찾습니다')
    expect(
      evalExpr(
        "const a = [1, 2]; a[Symbol.toPrimitive] = () => 'P'; [String(a), `${a}`, [a].join('-'), a + '', a.toString()].join(' ')",
      ),
    ).toBe('P P P P 1,2')
    expect(s[1]).toContain('toString보다 valueOf를 먼저 찾습니다')
    expect(s[4]).toContain('현재 초안')
    expect(s[4]).toContain('JoinIndexedProperties')
  })

  it('단순화가 이름으로 가리키는 개념이 모두 related에 있다', () => {
    const s = concept.simplifications.join('\n')
    const byName: [string, string][] = [
      ['객체를 원시 값으로', 'to-primitive'],
      ['심벌', 'symbol'],
      ['타입 확인 방법', 'type-checking'],
      ['유사 배열 객체', 'array-like-objects'],
    ]
    for (const [name, slug] of byName) {
      expect(s, name).toContain(name)
      expect(concept.related, slug).toContain(slug)
    }
  })

  it('참고 자료의 명세 앵커 이름이 정한 값이고 MDN은 앵커 없는 페이지 URL이다', () => {
    const urls = concept.references.map((r) => r.url)
    for (const a of [
      'sec-array.prototype.join',
      'sec-joinindexedproperties',
      'sec-array.prototype.tostring',
      'sec-tostring',
    ]) {
      expect(urls, a).toContain(`https://tc39.es/ecma262/#${a}`)
    }
    expect(urls).toContain(
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array/join',
    )
  })

  it('related slug가 모두 실제 개념 폴더이다', () => {
    for (const slug of [...concept.related, ...concept.prerequisites.map((p) => p.slug)]) {
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
    }
  })
})

// 이 단언은 to-primitive의 연결 문장이 계획 5절대로 바뀐 뒤에만 통과한다.
describe('다른 개념과의 연결', () => {
  it('to-primitive가 simplifications에서 개념 이름으로 가리키고 related에 이 페이지가 있다', () => {
    expect(toPrimitiveConcept.simplifications.join('\n')).toContain(
      'Array.prototype.toString은 join을 부르며, join의 세부(null·undefined 요소, 중첩 배열)는 배열의 문자열 변환 개념에서 다룹니다.',
    )
    expect(toPrimitiveConcept.related).toContain('array-join')
  })

  it('새 페이지의 related가 연결 대상 개념을 가리킨다', () => {
    expect(concept.related).toContain('to-primitive')
  })
})
