import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept } from './meta'
import { compareRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5]
// 오답 모델과 퀴즈는 예제 1~5에만 있고, 예제 6~8은 해설만 있다.
const ALL = [1, 2, 3, 4, 5, 6, 7, 8]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')

// 오답 모델이 멈추면 "(N행에서 오류로 멈춤)" 한 줄을 출력 끝에 붙인다. N은 예제 코드의 줄 번호이다.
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
  it('예제 8개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'finally-yield',
      'next-in-finally',
      'finally-override',
      'return-again',
      'break-finally-yield',
      'destructuring-close',
      'break-finally-throw',
      'break-outside-try',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['정리 시작', '정리 중 false', '정리 끝', '중단 true', 'undefined true'],
      ['f1 false', 'a = V', 'f2 false', 'x true'],
      ['덮음 true', '잡음: 정리 실패', 'undefined true'],
      ['f1 false', 'y true', 'undefined true'],
      ['받음 1', '정리 시작', '루프 뒤', '정리 끝', 'undefined true'],
      [
        '정리 시작',
        '받음 a',
        '정리 끝',
        'undefined true',
        'one 정리',
        '1 undefined',
        'return 불림',
        's = 1',
      ],
      ['바깥 catch: 정리 실패'],
      ['받음 0', 'undefined true'],
    ])
  })

  it.each(ALL)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('행 번호: 모델이 바꾸는 행이 예제 코드의 해당 행이다', () => {
    const at = (n: number, line: number) => src(n).split('\n')[line - 1].trim()
    expect(at(1, 5)).toBe("console.log('정리 시작');")
    expect(at(1, 6)).toBe("yield '정리 중';")
    expect(at(1, 7)).toBe("console.log('정리 끝');")
    expect(at(1, 12)).toBe("var r1 = it.return('중단');")
    expect(at(2, 5)).toBe("var a = yield 'f1';")
    expect(at(2, 7)).toBe("yield 'f2';")
    expect(at(3, 5)).toBe("return '덮음';")
    expect(at(3, 16)).toBe("throw '정리 실패';")
    expect(at(4, 6)).toBe("console.log('f1 뒤');")
    expect(at(4, 7)).toBe("yield 'f2';")
    expect(at(4, 14)).toBe("var r2 = it.return('y');")
    expect(at(5, 7)).toBe("yield '정리 중';")
    expect(at(5, 14)).toBe('break;')
    expect(at(5, 17)).toBe('var r = it.next();')
    // 예제 6~8 해설이 가리키는 행
    expect(at(6, 6)).toBe("console.log('정리 시작');")
    expect(at(6, 12)).toBe('var [first] = it;')
    expect(at(6, 20)).toBe("console.log('one 정리');")
    expect(at(6, 23)).toBe('function watch(g) {')
    expect(at(6, 25)).toBe("console.log('return 불림');")
    expect(at(6, 26)).toBe('return {};')
    expect(at(6, 30)).toBe('var [p, q] = watch(one());')
    expect(at(6, 31)).toBe("console.log(p + ' ' + q);")
    expect(at(6, 32)).toBe('var [s] = watch(one());')
    expect(at(6, 33)).toBe("console.log('s = ' + s);")
    expect(at(7, 5)).toBe("throw '정리 실패';")
    expect(at(7, 11)).toBe('break;')
    expect(at(7, 13)).toBe("console.log('안쪽 catch: ' + e);")
    expect(at(7, 17)).toBe("console.log('바깥 catch: ' + e);")
    expect(at(8, 2)).toBe('yield 0;')
    expect(at(8, 6)).toBe("console.log('정리 시작');")
    expect(at(8, 13)).toBe('break;')
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; example: number; output: string[]; subs: Sub[] }

const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: lines('정리 시작 / 정리 끝 / 중단 true / undefined true / undefined true'),
    subs: [["yield '정리 중';", "void '정리 중';", 1]],
  },
  {
    id: '1B',
    example: 1,
    output: lines('정리 시작 / 정리 중 true / undefined true / undefined true'),
    subs: [["yield '정리 중';", "return '정리 중';", 1]],
  },
  {
    id: '1C',
    example: 1,
    output: lines('정리 시작 / 정리 중 false / 정리 끝 / undefined true / undefined true'),
    subs: [["it.return('중단')", 'it.return()', 1]],
  },
  {
    id: '2A',
    example: 2,
    output: lines('f1 false / a = V / f2 false / W true'),
    subs: [["yield 'f2';", "return yield 'f2';", 1]],
  },
  {
    id: '2B',
    example: 2,
    output: lines('f1 true / undefined true / undefined true'),
    subs: [["var a = yield 'f1';", "return 'f1';", 1]],
  },
  {
    id: '3A',
    example: 3,
    output: lines('x true / 잡음: 정리 실패 / undefined true'),
    subs: [["return '덮음';", "'덮음';", 1]],
  },
  {
    id: '3B',
    example: 3,
    output: lines('덮음 true / 돌아옴 / undefined true'),
    subs: [["throw '정리 실패';", "'정리 실패';", 1]],
  },
  {
    id: '3AB',
    example: 3,
    output: lines('x true / 돌아옴 / undefined true'),
    subs: [
      ["return '덮음';", "'덮음';", 1],
      ["throw '정리 실패';", "'정리 실패';", 1],
    ],
  },
  {
    id: '4A',
    example: 4,
    output: lines('f1 false / x true / undefined true'),
    subs: [["it.return('y')", "it.return('x')", 1]],
  },
  {
    id: '4B',
    example: 4,
    output: lines('f1 false / f1 뒤 / f2 false / x true'),
    subs: [["it.return('y')", 'it.next()', 1]],
  },
  {
    id: '4C',
    example: 4,
    output: lines('f1 false / f1 뒤 / y true / undefined true'),
    subs: [
      ["it.return('y')", 'it.next()', 1],
      ["yield 'f2';", "return 'y';", 1],
    ],
  },
  {
    id: '5A',
    example: 5,
    output: lines('받음 1 / 정리 시작 / 정리 끝 / 루프 뒤 / undefined true'),
    subs: [["yield '정리 중';", "void '정리 중';", 1]],
  },
  {
    id: '5B',
    example: 5,
    output: lines('받음 1 / 정리 시작 / 루프 뒤 / undefined true'),
    // 새 제너레이터의 시작 전 return()으로 "break 뒤 completed라면"의 출력을 흉내 낸다
    subs: [['var r = it.next();', 'var r = task().return();', 1]],
  },
]

const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const substitute = (m: Model) => {
  let code = src(m.example)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return code
}
// 정답 줄 수 기준으로 비교한다(짧은 모델은 빠진 줄이 ×, 긴 모델의 남는 줄은 비교하지 않는다).
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')
const modelOutput = (id: string) => MODELS.find((m) => m.id === id)!.output.join(' / ')
const modelComma = (id: string) => MODELS.find((m) => m.id === id)!.output.join(', ')

describe('오답 모델', () => {
  it('모델이 정확히 13개이고 예제마다 정한 모델이 있다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '1C',
      '2A',
      '2B',
      '3A',
      '3B',
      '3AB',
      '4A',
      '4B',
      '4C',
      '5A',
      '5B',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([3, 2, 3, 3, 2])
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
      '1A': '○×××○',
      '1B': '○××××',
      '1C': '○○○×○',
      '2A': '○○○×',
      '2B': '××××',
      '3A': '×○○',
      '3B': '○×○',
      '3AB': '××○',
      '4A': '○×○',
      '4B': '○××',
      '4C': '○××',
      '5A': '○○××○',
      '5B': '○○○××',
    })
  })

  it('결과와 이유 절이 모델 문장 단위로 이름·출력·○× 표시를 함께 적는다', () => {
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      // 모델 이름부터 다음 모델 이름 전까지를 한 문장 덩어리로 자른다.
      const chunks = section.split(/(?=모델 \d[A-C]+\()/).filter((c) => c.startsWith('모델 '))
      expect(
        chunks.map((c) => c.slice(0, c.indexOf('('))),
        `예제 ${n}`,
      ).toEqual(modelsOf(n).map((m) => `모델 ${m.id}`))
      for (const [i, m] of modelsOf(n).entries()) {
        expect(chunks[i], m.id).toContain(`\`${m.output.join(' / ')}\`입니다(${matrixOf(m)})`)
      }
    }
  })

  it('5B 문장이 새 제너레이터의 시작 전 return()으로 completed라면의 출력을 흉내 낸 것이라고 밝힌다', () => {
    const s = reasons.split('\n### 예제 5\n')[1].split('\n### ')[0]
    expect(s).toContain('새 제너레이터의 시작 전 `return()`')
    expect(s).toContain('completed라면 나올 출력을 흉내 낸 것')
  })

  it('모델 이름이 본문에서 가리키는 모델이 실제로 있다', () => {
    const ids = new Set(MODELS.map((m) => m.id))
    for (const [, id] of mdx.matchAll(/모델 (\d[A-C]+)/g)) expect(ids.has(id), id).toBe(true)
  })

  it('흔한 오해가 인용한 모델 출력 값이 실제 모델 출력이다', () => {
    expect(modelOutput('1A').split(' / ')).not.toContain('정리 중 false')
    expect(modelOutput('1A')).toContain('중단 true')
    expect(modelOutput('1B').split(' / ')[1]).toBe('정리 중 true')
    expect(modelOutput('4B').split(' / ')[1]).toBe('f1 뒤')
    expect(lines(modelOutput('5A')).indexOf('정리 끝')).toBeLessThan(
      lines(modelOutput('5A')).indexOf('루프 뒤'),
    )
    expect(lines(modelOutput('5B'))).not.toContain('정리 끝')
    expect(mdx).toContain('모델 1A처럼 `정리 중` 줄 없이 `중단 true`가 나옵니다')
    expect(mdx).toContain('모델 1B처럼 `정리 중 true`가 됩니다')
    expect(mdx).toContain(
      '모델 4B처럼 `f1 뒤`가 찍히고 모델 5A처럼 `정리 끝`이 `루프 뒤`보다 앞에 찍힙니다',
    )
    expect(mdx).toContain('모델 5B처럼 `정리 끝`이 찍히지 않습니다')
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
  it('퀴즈가 예제마다 하나씩 5개 있고 정답 위치(0부터)가 1·0·2·3·1이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 3, 1])
  })

  it("선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력을 ', '로 이은 값이다", () => {
    const o = modelComma
    const a = (n: number) => expectedOf(n).join(', ')
    expect(quizzes[0].choices).toEqual([o('1A'), a(1), o('1B'), o('1C')])
    expect(quizzes[1].choices).toEqual([a(2), o('2A'), o('2B')])
    expect(quizzes[2].choices).toEqual([o('3A'), o('3B'), a(3), o('3AB')])
    expect(quizzes[3].choices).toEqual([o('4A'), o('4B'), o('4C'), a(4)])
    expect(quizzes[4].choices).toEqual([o('5A'), a(5), o('5B')])
    for (const x of quizzes) {
      expect(x.choices[x.answer]).toBe(expectedOf(x.example).join(', '))
      expect(new Set(x.choices).size).toBe(x.choices.length)
    }
  })

  it('explanation 속성에는 큰따옴표·역슬래시가 없고 선택지가 된 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const c of x.choices) {
        const m = MODELS.find((mm) => mm.example === x.example && mm.output.join(', ') === c)
        if (m) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
      }
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 8개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { compareRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(8)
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
  it('데이터 파일로 그리고 region 이름·머리글 4개가 정한 값이며 6행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('<tr key={row.finallyBlock + row.call}>')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['finally 블록', '부른 호출', '결과', '그다음 next()의 결과'])
      expect(mdx, h).toContain(`{'${h}'}`)
    expect(mdx).not.toContain('{"return(\'x\')의 결과"}')
    expect(compareRows).toHaveLength(6)
    for (const row of compareRows) for (const v of Object.values(row)) noBacktick(v)
    // React key(finallyBlock + call)가 겹치지 않는다
    expect(new Set(compareRows.map((r) => r.finallyBlock + r.call)).size).toBe(6)
  })

  it('비교 표가 동작 원리 절의 마지막 축 4 끝(축 5 앞)에 있다', () => {
    const at = principle.indexOf('{compareRows.map')
    expect(at).toBeGreaterThan(principle.indexOf('### finally에서 멈춘 동안 다시 부른'))
    expect(at).toBeLessThan(principle.indexOf('### break가 부른 return()이'))
  })

  it('행의 값이 정한 값이다', () => {
    expect(compareRows).toEqual([
      {
        finallyBlock: '비어 있음(정상으로 끝남)',
        call: "return('x')",
        result: 'x true',
        nextResult: 'undefined true',
      },
      {
        finallyBlock: "yield 'f'가 있음",
        call: "return('x')",
        result: 'f false',
        nextResult: 'x true',
      },
      {
        finallyBlock: "return 'o'로 끝남",
        call: "return('x')",
        result: 'o true',
        nextResult: 'undefined true',
      },
      {
        finallyBlock: "throw 'e'로 끝남",
        call: "return('x')",
        result: 'e를 던짐',
        nextResult: 'undefined true',
      },
      {
        finallyBlock: "yield 'f'가 있음",
        call: "return('x') 뒤 return('y')",
        result: 'y true',
        nextResult: 'undefined true',
      },
      {
        finallyBlock: "yield 'f'가 있음",
        call: "return('x') 뒤 throw('T')",
        result: 'T를 던짐',
        nextResult: 'undefined true',
      },
    ])
  })

  it('행마다 대응 코드를 실행한 결과가 칸과 같다', () => {
    const show = "function show(r) { return r.value + ' ' + r.done; }\n"
    const gen = (fin: string) => `function* g() { try { yield 1; } finally { ${fin} } }\n`
    // 던지는 호출은 던진 값을 '던짐 값'으로 출력한다(칸은 '값을 던짐')
    const call = (expr: string) =>
      `try { console.log(show(${expr})); } catch (e) { console.log('던짐 ' + e); }\n`
    const run = (fin: string, steps: string) =>
      runExample(show + gen(fin) + 'var it = g();\nit.next();\n' + steps)
    const thrown = (cell: string) => `던짐 ${cell.replace('를 던짐', '')}`
    const cell = (i: number) => compareRows[i]
    // 행 1~4: return('x') 한 번 뒤 next()
    const first = (fin: string) => run(fin, call("it.return('x')") + call('it.next()'))
    expect(first('')).toEqual([cell(0).result, cell(0).nextResult])
    expect(first("yield 'f';")).toEqual([cell(1).result, cell(1).nextResult])
    expect(first("return 'o';")).toEqual([cell(2).result, cell(2).nextResult])
    expect(first("throw 'e';")).toEqual([thrown(cell(3).result), cell(3).nextResult])
    // 행 5: return('x')가 f false를 돌려준 뒤 return('y')
    expect(
      run("yield 'f';", call("it.return('x')") + call("it.return('y')") + call('it.next()')),
    ).toEqual(['f false', cell(4).result, cell(4).nextResult])
    // 행 6: return('x')가 f false를 돌려준 뒤 throw('T')
    expect(
      run("yield 'f';", call("it.return('x')") + call("it.throw('T')") + call('it.next()')),
    ).toEqual(['f false', thrown(cell(5).result), cell(5).nextResult])
    // 5·6행의 첫 호출은 2행과 같은 return('x')의 결과 f false이다
    expect(cell(1).result).toBe('f false')
    expect(cell(4).call.startsWith(cell(1).call)).toBe(true)
    expect(cell(5).call.startsWith(cell(1).call)).toBe(true)
  })

  it('표 앞뒤 문장이 새 열 구조와 5·6행, 바깥 try 전제를 적는다', () => {
    expect(mdx).toContain(
      '아래 표는 finally 블록의 모양별로 부른 호출의 결과와 그다음 `next()`의 결과를 비교합니다.',
    )
    expect(mdx).toContain(
      "5·6행은 첫 `return('x')`가 `f false`를 돌려준 뒤 부른 두 번째 호출이고, 모든 행은 제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없는 경우입니다.",
    )
  })
})

// --- 확인용 코드(본문 설명 값) --------------------------------------------------------------------

describe('확인용 코드', () => {
  // 인라인 확인용 코드 3개는 예제 6~8로 옮겼다. 본문에 그 코드가 다시 인라인으로 남지 않는다.
  it('축 5: 예제로 옮긴 확인용 코드가 본문에 인라인으로 남아 있지 않고 예제를 가리킨다', () => {
    expect(mdx).not.toContain('예제 5와 다른 코드')
    expect(mdx).not.toContain('function* h()')
    expect(mdx).not.toContain('function* m()')
    expect(mdx).not.toContain('function* G()')
    expect(mdx).toContain(
      '배열 디스트럭처링도 이터레이터가 아직 끝나지 않은 채 패턴이 다 채워지면 같은 닫기를 거칩니다(예제 6).',
    )
    expect(mdx).toContain('for...of 바깥의 catch가 잡습니다(예제 7)')
    expect(mdx).toContain('이 페이지의 예제 8)')
  })

  it('축 5: next()를 부르지 않으면 finally의 나머지는 실행되지 않고, 변수에 두지 않으면 부를 방법도 없다고만 쓴다', () => {
    expect(mdx).toContain(
      '아무도 `next()`를 부르지 않으면 finally의 나머지는 실행되지 않고, `for (var v of task())`처럼 제너레이터를 변수에 두지 않으면 `next()`를 부를 방법도 없습니다.',
    )
    // 대신 재개해 준다거나 명세에 그런 단계가 없다고 단정하지 않는다
    expect(mdx).not.toMatch(/대신 재개|알아서 재개|명세에 .*단계가 없/)
    // 실행으로: next()를 부르지 않으면 '정리 끝'이 찍히지 않는다(예제 5에서 마지막 next()를 뺀 코드)
    const code = src(5).replace("var r = it.next();\nconsole.log(r.value + ' ' + r.done);", '')
    expect(code).not.toContain('it.next()')
    expect(runExample(code)).toEqual(['받음 1', '정리 시작', '루프 뒤'])
    // 예제 5 해설이 같은 점을 적는다
    expect(reasons).toContain('17행의 `next()`를 아무도 부르지 않았다면 8행은 실행되지 않습니다.')
  })

  it('예제 6~8 해설: 행·출력 줄 번호가 실제 출력과 맞고 오답 모델은 없다', () => {
    const sec = (n: number) => reasons.split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
    for (const n of [6, 7, 8]) expect(sec(n)).not.toMatch(/모델 \d/)
    // 예제 6: 정리 시작이 받음 a보다 먼저이고 정리 끝은 next()에서, 뒷부분은 본문의 정상 종료로 finally 실행.
    // 뒷부분은 끝난 제너레이터의 return()이 본문을 실행하지 않아 finally 출력으로는 호출 여부가 안 보이므로, 자기 프로퍼티 return으로 호출을 출력에 드러낸다.
    expect(sec(6)).toContain(
      '명세의 배열 디스트럭처링은 이터레이터가 아직 끝나지 않았을 때만 IteratorClose를 부르기 때문입니다.',
    )
    expect(sec(6)).toContain('30행에서는 이 줄이 찍히지 않았습니다.')
    expect(sec(6)).toContain('7번째 줄 `return 불림`')
    expect(sec(6)).toContain('8번째 줄 `s = 1`')
    expect(sec(6)).toContain('`one 정리`는 다시 찍히지 않습니다')
    // 대조: watch 없이 [p, q]는 출력이 같다(덮어쓰기가 없으면 호출 여부가 출력에 드러나지 않는다)
    expect(
      runExample(src(6).replace('var [p, q] = watch(one());', 'var [p, q] = one();')).slice(4, 6),
    ).toEqual(['one 정리', '1 undefined'])
    // return()의 결과가 객체가 아니면 IteratorClose가 TypeError를 던진다(26행이 {}를 돌려주는 이유)
    const bad = src(6)
      .replace('return {};', 'return 1;')
      .replace(
        'var [s] = watch(one());',
        'try { var [s] = watch(one()); } catch (e) { console.log(e.constructor.name); }',
      )
    expect(runExample(bad).slice(6)).toEqual(['return 불림', 'TypeError', 's = 1'])
    expect(runExample(src(6)).slice(0, 3)).toEqual(['정리 시작', '받음 a', '정리 끝'])
    expect(sec(6)).toContain('그래서 13행이 찍는 2번째 줄 `받음 a`보다 먼저 나옵니다.')
    expect(sec(6)).toContain('5번째 줄 `one 정리`')
    expect(sec(6)).toContain('6번째 줄 `1 undefined`')
    // 예제 7: 안쪽 catch가 아니라 바깥 catch
    expect(runExample(src(7))).toEqual(['바깥 catch: 정리 실패'])
    expect(sec(7)).toContain('13행의 `안쪽 catch`는 찍히지 않고')
    // 예제 8: 멈춘 yield가 try 밖이라 정리 시작도 찍히지 않는다
    expect(runExample(src(8))).toEqual(['받음 0', 'undefined true'])
    expect(sec(8)).toContain('6행의 `정리 시작`은 찍히지 않습니다')
  })

  // 경계 문장이 "감싼 finally가 모두 yield 없이 정상으로 끝나면"으로 한정하는 근거:
  // finally에 yield가 없어도 finally가 continue로 끝나면 루프가 계속되어 break 뒤에도 제너레이터가 completed가 아니다.
  it('경계 문장의 한정 근거: finally가 continue로 끝나면 break 뒤에도 next가 3 false이다', () => {
    expect(mdx).toContain(
      '감싼 finally가 모두 yield 없이 정상으로 끝나면 break 뒤 제너레이터는 completed입니다',
    )
    const code =
      "function* w() { var n = 0; while (n < 3) { n++; try { yield n; } finally { continue; } } }\nvar g = w(); for (var x of g) { break; }\nvar r = g.next(); console.log(r.value + ' ' + r.done);"
    expect(runExample(code)).toEqual(['3 false'])
  })

  it('축 4: finally 안에 그 yield를 감싼 try...finally가 또 있으면 그 finally가 먼저 실행된다', () => {
    expect(mdx).toContain(
      '이것은 예제 4처럼 finally 안에서 그 yield를 감싼 다른 try 문이 없는 경우의 결과입니다.',
    )
    const code =
      "function* C() { try { yield 1; } finally { try { yield 'f1'; } finally { yield 'f1b'; } yield 'f2'; } }\nfunction show(r) { return r.value + ' ' + r.done; }\nvar c = C(); c.next(); c.return('x');\nconsole.log(show(c.return('y')));\nconsole.log(show(c.next()));"
    expect(runExample(code)).toEqual(['f1b false', 'y true'])
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-15 현재 초안(tc39.es/ecma262)과 ES2026판에서 문자 그대로 같은 문장만 쓴다.
  it('IteratorClose의 두 판 공통 문장 하나만 인용한다', () => {
    expect(mdx).toContain(
      '> `If innerResult.[[Value]] is not an Object, throw a TypeError exception.`',
    )
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(1)
  })

  it('판마다 다른 규범 단계는 풀어 쓰고 변수 이름을 인용하지 않는다', () => {
    expect(principle).toContain('GeneratorResumeAbrupt')
    expect(principle).toContain('GeneratorYield')
    expect(principle).toContain('GeneratorStart')
    expect(principle).toContain('IteratorClose')
    expect(mdx).not.toMatch(
      /finallyResult|blockResult|innerResult\.\[\[Type\]\]|RunSuspendedContext/,
    )
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const metaStrings = [
    concept.title,
    concept.summary,
    ...concept.tags,
    ...concept.goals,
    ...concept.simplifications,
  ]

  it('동작 원리 h3가 정한 6개 목록이다', () => {
    expect([...principle.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([
      'return()은 멈춘 yield 자리에서 return으로 재개한다',
      'finally 안의 yield는 return()의 결과가 된다',
      'finally가 return이나 throw로 끝나면 인수를 대신한다',
      'finally에서 멈춘 동안 다시 부른 return()과 throw()',
      'break가 부른 return()이 finally에서 멈추면',
      '이 페이지가 다루지 않는 것',
    ])
    // 제목에 MDX 표현식 문자가 있으면 소실되므로 쓰지 않는다
    for (const [, h] of principle.matchAll(/^### (.+)$/gm)) expect(h).not.toMatch(/[{}]/)
  })

  it('첫 prose 줄은 질문으로 시작하고 별표가 없다', () => {
    const first = mdx.split('\n').find((l) => l.trim() !== '' && !l.startsWith('import '))!
    expect(first).not.toContain('*')
    expect(first).toMatch(/\?/)
    expect(first.indexOf('?')).toBeLessThan(first.indexOf('. '))
  })

  // 금지 표현과 이유
  // - '기억', '저장': 엔진이 앞선 완료를 어딘가에 두는 구현을 서술하는 말이다(명세는 정하지 않음, 단순화 6).
  // - 'break 자리에서': finally의 예외는 break 문이 아니라 for...of 문 전체에서 나간다.
  // - '항상': 이 페이지의 결과는 모두 조건부(바깥 try 없음, break·continue로 끝나지 않음 등)다.
  it('본문과 meta 문자열에 금지 표현이 없다', () => {
    for (const bad of ['기억', '저장', 'break 자리에서', '항상']) {
      expect(mdx, bad).not.toContain(bad)
      for (const s of metaStrings) expect(s, bad).not.toContain(bad)
    }
  })

  it("title·summary·tags에 '객체'가 없고 summary는 160자 이하이다", () => {
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
  })

  it('본문에 "테스트"·eval·"N번 줄"이 없고 줄 번호 규칙을 예제 절 첫머리에 적는다', () => {
    const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')
    for (const bad of [/테스트/, /\beval\b/, /\d+번 줄/]) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of metaStrings) expect(s, String(bad)).not.toMatch(bad)
    }
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).toContain("결과 객체는 `value + ' ' + done` 형식으로 출력해")
  })

  it('goals·흔한 오해에 "본문 안에서 그 try 문을 감싼 다른 try 문이 없고" 전제가 붙고, 축 3이 경계를 밝힌다', () => {
    expect(concept.goals[2]).toContain(
      '제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없을 때',
    )
    expect(mdx).toContain(
      '제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없고 finally가 break·continue로 끝나지 않을 때',
    )
    expect(principle).toContain('이 전제를 벗어나면 결과가 달라질 수 있습니다.')
  })

  it('본문 내부 링크가 정한 5개 개념만 가리킨다', () => {
    const slugs = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1]))
    expect([...slugs].sort()).toEqual(
      [
        'error-handling',
        'expressions-statements',
        'generator',
        'iterable-for-of',
        'yield-star',
      ].sort(),
    )
    expect(mdx).toContain('[제너레이터](/concepts/generator)')
    expect(mdx).toContain('[이터러블과 for...of](/concepts/iterable-for-of)')
    expect(mdx).toContain('[표현식과 문](/concepts/expressions-statements)')
    expect(mdx).toContain('[try/catch/finally](/concepts/error-handling)')
    expect(mdx).toContain('[yield*](/concepts/yield-star)')
  })

  it('simplifications가 개념 이름으로 가리키는 페이지가 related에 있다', () => {
    const text = concept.simplifications.join('\n')
    for (const [name, slug] of [
      ['try/catch/finally', 'error-handling'],
      ['에러 객체', 'error-objects'],
      ['yield*', 'yield-star'],
    ]) {
      expect(text, name).toContain(name)
      expect(concept.related, slug).toContain(slug)
    }
    expect(concept.related).toEqual(
      expect.arrayContaining(['generator', 'iterable-for-of', 'expressions-statements']),
    )
    expect(concept.prerequisites.map((p) => p.slug)).toEqual(['generator', 'iterable-for-of'])
  })
  it('모델 3AB는 둘을 가정한다는 문장이 결과와 이유 도입에 있다', () => {
    expect(reasons).toContain('각 모델은 실제와 다른 규칙을 하나(모델 3AB는 둘) 가정합니다.')
    expect(modelsOf(3).find((m) => m.id === '3AB')!.subs).toHaveLength(2)
    for (const m of MODELS.filter((mm) => mm.id !== '3AB'))
      expect(m.subs.length).toBeLessThanOrEqual(2)
  })

  it('명세 판 표기: ES2026판과 현재 초안을 명시하고 "두 판"이라고만 쓰지 않는다', () => {
    expect(mdx).toContain('인용은 ES2026판과 현재 초안에 글자가 같은 문장 하나뿐입니다.')
    expect(concept.simplifications.join('\n')).toContain(
      '인용은 ES2026판과 현재 초안에 글자가 같은 문장만 씁니다.',
    )
    expect(mdx).not.toContain('두 판')
    for (const s of concept.simplifications) expect(s).not.toContain('두 판')
  })

  it('다루지 않는 것에 실행 중인 자신에게 return()을 부르는 경우가 TypeError라고 적고, 실제로 TypeError다', () => {
    expect(principle).toContain(
      '- finally 안에서 실행 중인 제너레이터 자신에게 `return()`을 부르는 경우. 실행 중이라 TypeError이며 [제너레이터](/concepts/generator)에서 다룹니다.',
    )
    const code =
      "function* g() { try { yield 1; } finally { try { self.return('z'); } catch (e) { console.log(e.constructor.name); } } }\nvar self = g(); self.next(); var r = self.return('x'); console.log(r.value + ' ' + r.done);"
    expect(runExample(code)).toEqual(['TypeError', 'x true'])
    expect(runExample(STRICT + code)).toEqual(['TypeError', 'x true'])
  })

  it('summary와 goals 2에 감싼 try 전제가 붙고, 감싼 try가 있는 경우의 반례가 실제로 다르다', () => {
    expect(concept.summary).toBe(
      'return()으로 try 블록의 yield에서 재개하면 finally가 실행되고, 거기서 yield하면 그 값이 결과가 됩니다. 그 try 문을 감싼 다른 try 문이 없으면 인수는 finally가 정상으로 끝나야 나오고 finally의 return·throw가 인수를 대신합니다.',
    )
    expect([...concept.summary].length).toBe(158)
    expect(concept.goals[1]).toContain(
      '제너레이터 본문 안에서 그 try 문을 감싼 다른 try 문이 없을 때, finally가 정상으로 끝나면',
    )
    // 바깥 finally가 return으로 끝나면 안쪽 finally가 정상이어도 그 값이 인수를 대신한다
    const code =
      "function* o() { try { try { yield 1; } finally { } } finally { return 'o'; } }\nvar a = o(); a.next(); var s = a.return('x'); console.log(s.value + ' ' + s.done);"
    expect(runExample(code)).toEqual(['o true'])
  })
})
