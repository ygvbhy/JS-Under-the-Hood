import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as captureGroupsConcept } from '../regexp-capture-groups/meta'
import { concept as flagsConcept } from '../regexp-flags/meta'
import { concept as lookaroundConcept } from '../regexp-lookaround/meta'
import { concept } from './meta'
import { charRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const readOther = (slug: string, file: string) => readFileSync(join(dir, '..', slug, file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown

function runModel(code: string): string[] {
  const out: string[] = []
  runInNewContext(code, { console: { log: (...a: unknown[]) => out.push(format(...a)) } })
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

const r = String.raw

// 묶음 W, 단어 문자의 집합을 W로 바꾼 \b, 공백이 아닌 글자를 기준으로 한 경계
const W = r`[\p{L}\p{M}\p{N}_]`
const WB = `(?:(?<=${W})(?!${W})|(?<!${W})(?=${W}))`
const SB = r`(?:(?<=\S)(?!\S)|(?<!\S)(?=\S))`

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'ascii-only',
      'mark-boundaries',
      'around-ascii',
      'property-escape',
      'custom-boundary',
      'backspace',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['true false false', 'a,1,_'],
      ['|cat|, |a_1|', '한글|a| 공부', '|한|글|'],
      ['true true false false', 'false true'],
      ['p p,L,한글', 'p{L} false'],
      ['한글 한글날 옛한글 (한글) 한글은 한글2 한글_a', '# 한글날 옛한글 (#) 한글은 한글2 한글_a'],
      ['false true true', 'false false true'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it("제목 그대로의 코드: /\\b한글\\b/는 '한글 공부'에서 매치하지 않는다", () => {
    expect(evalExpr(r`/\b한글\b/.test('한글 공부')`)).toBe(false)
    expect(concept.title).toBe(
      "정규식 단어 경계: /\\b한글\\b/는 왜 '한글 공부'에서 매치하지 않을까",
    )
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; example: number; output: string[]; subs: Sub[] }

const EX5_LINE1 = '한글 한글날 옛한글 (한글) 한글은 한글2 한글_a'

const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: lines('true true true / 한,글,a,1,_,é'),
    subs: [
      [r`/\bcat\b/`, `/${WB}cat${WB}/u`, 1],
      [r`/\b한글\b/.`, `/${WB}한글${WB}/u.`, 1],
      [r`/\b한글\b/u`, `/${WB}한글${WB}/u`, 1],
      [r`/\w/g`, `/${W}/gu`, 1],
    ],
  },
  {
    id: '1B',
    example: 1,
    output: lines('true false true / a,1,_'),
    subs: [[r`/\b한글\b/u`, `/${WB}한글${WB}/u`, 1]],
  },
  {
    id: '2A',
    example: 2,
    output: lines('|cat,| |a_1| / |한글a| |공부| / 한|글'),
    subs: [
      [r`/\b/g`, `/${SB}/g`, 2],
      [r`/\B/g`, r`/(?<=\S)(?=\S)/g`, 1],
    ],
  },
  {
    id: '2B',
    example: 2,
    output: lines('|cat, |a_1 / 한글|a 공부 / |한|글|'),
    subs: [
      [r`/\b/g`, r`/(?<!\w)(?=\w)/g`, 2],
      [r`/\B/g`, r`/(?<=\w)|(?!\w)/g`, 1],
    ],
  },
  {
    id: '2C',
    example: 2,
    output: lines('|cat|, |a_1| / |한글a| |공부| / 한|글'),
    subs: [
      [r`/\b/g`, `/${WB}/gu`, 2],
      [r`/\B/g`, `/(?<=${W})(?=${W})/gu`, 1],
    ],
  },
  {
    id: '3A',
    example: 3,
    output: lines('false false false false / true false'),
    subs: [
      [r`/\bnpm\b/`, `/${SB}npm${SB}/`, 1],
      [r`/\b한글\b/`, `/${SB}한글${SB}/`, 2],
    ],
  },
  {
    id: '3B',
    example: 3,
    output: lines('false true false false / true false'),
    subs: [
      [r`/\bnpm\b/`, `/${WB}npm${WB}/u`, 1],
      [r`/\b한글\b/`, `/${WB}한글${WB}/u`, 2],
    ],
  },
  {
    id: '3C',
    example: 3,
    output: lines('true true false false / true true'),
    subs: [
      [r`/\bnpm\b/`, r`/(?:\b|^)npm(?:\b|$)/`, 1],
      [r`/\b한글\b/`, r`/(?:\b|^)한글(?:\b|$)/`, 2],
    ],
  },
  {
    id: '4A',
    example: 4,
    output: lines('p p,L,한글 / p true'),
    subs: [[r`/\p{L}/`, r`/\p{L}/u`, 2]],
  },
  {
    id: '4B',
    example: 4,
    output: lines('p p,L / p{L} false'),
    subs: [
      [r`/\p{L}+/u`, '/[a-z]+/iu', 1],
      [r`/\p{L}+/gu`, '/[a-z]+/giu', 1],
    ],
  },
  {
    id: '4C',
    example: 4,
    output: lines('p p,L,한글_1 / p{L} false'),
    subs: [[r`\p{L}+`, r`[\p{L}\p{N}_]+`, 2]],
  },
  {
    id: '5A',
    example: 5,
    output: [EX5_LINE1, '# #날 옛# (#) #은 한글2 한글_a'],
    subs: [[W, r`\w`, 2]],
  },
  {
    id: '5B',
    example: 5,
    output: [EX5_LINE1, '# 한글날 옛한글 (#) #은 한글2 한글_a'],
    subs: [[`(?!${W})`, `(?:(?=은)|(?!${W}))`, 1]],
  },
  {
    id: '5C',
    example: 5,
    output: [EX5_LINE1, '# 한글날 옛한글 (#) 한글은 #2 #_a'],
    subs: [[W, r`\p{L}`, 2]],
  },
  {
    id: '6A',
    example: 6,
    output: lines('true true true / false false true'),
    subs: [[r`'\bcat\b'`, r`'\\bcat\\b'`, 1]],
  },
  {
    id: '6B',
    example: 6,
    output: lines('false true true / true true false'),
    subs: [[r`/[\b]/`, r`/\b/`, 3]],
  },
  {
    id: '6C',
    example: 6,
    output: lines('false false true / false true false'),
    subs: [
      [r`'\bcat\b'`, "'bcatb'", 1],
      [r`/[\b]/`, '/[b]/', 3],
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
  it('모델이 정확히 17개이고 예제마다 정한 모델이 있다', () => {
    expect(MODELS.map((m) => m.id)).toEqual(
      '1A 1B 2A 2B 2C 3A 3B 3C 4A 4B 4C 5A 5B 5C 6A 6B 6C'.split(' '),
    )
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([2, 3, 3, 3, 3, 3])
  })

  it('치환한 코드가 모델 출력을 내고(strict 접두에도 같다) 정답과 다른 줄이 있다', () => {
    for (const m of MODELS) {
      const code = substitute(m)
      expect(runModel(code), m.id).toEqual(m.output)
      expect(runModel("'use strict'; " + code), m.id).toEqual(m.output)
      expect(matrixOf(m), m.id).toContain('×')
    }
  })

  it('줄마다 정답과 같은지(○)·다른지(×) 표시가 정한 값이다', () => {
    expect(Object.fromEntries(MODELS.map((m) => [m.id, matrixOf(m)]))).toEqual({
      '1A': '××',
      '1B': '×○',
      '2A': '×××',
      '2B': '××○',
      '2C': '○××',
      '3A': '××',
      '3B': '××',
      '3C': '○×',
      '4A': '○×',
      '4B': '×○',
      '4C': '×○',
      '5A': '○×',
      '5B': '○×',
      '5C': '○×',
      '6A': '×○',
      '6B': '○×',
      '6C': '××',
    })
  })

  it('결과와 이유 절이 모델 문장 단위로 이름·출력·○× 표시를 함께 적는다', () => {
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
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
    expect(modelOutput('3A').split(' ')[0]).toBe('false')
    expect(modelOutput('1B').split(' ')[2]).toBe('true')
    expect(lines(modelOutput('3C'))[1].split(' ')[0]).toBe('true')
    expect(mdx).toContain('모델 3A처럼 `npm은`이 `false`가 됩니다')
    expect(mdx).toContain('모델 1B처럼 셋째 값이 `true`가 됩니다')
    expect(mdx).toContain('모델 3C처럼 `true`가 됩니다')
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
  return { question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·2·1·2·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 2, 0])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes.map((x) => x.choices)).toEqual([
      [o('1A'), answerText(1), o('1B')],
      [answerText(2), o('2A'), o('2B')],
      [o('3A'), o('3B'), answerText(3)],
      [o('4A'), answerText(4), o('4C')],
      [o('5A'), o('5B'), answerText(5)],
      [answerText(6), o('6A'), o('6C')],
    ])
    for (const x of quizzes) {
      expect(x.choices[x.answer]).toBe(answerText(x.example))
      expect(new Set(x.choices).size).toBe(x.choices.length)
    }
  })

  it('explanation 속성에는 큰따옴표와 백틱이 없고 선택지가 된 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('`')
      // 큰따옴표 속성에서는 역슬래시가 그대로 보이므로 두 번 쓰지 않는다
      expect(x.explanation).not.toContain('\\\\')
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
  it('데이터 파일로 그리고(rows.map), 행이 6개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { charRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((row, i) => {
      expect(row.example.startsWith(`예제 ${i + 1}: `), row.example).toBe(true)
      expect(row.output).toBe(answerText(i + 1))
      expect(mdx, row.example).toContain(`### ${row.example}\n`)
      noBacktick(row.example)
      noBacktick(row.output)
    })
  })
})

describe('글자 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글이 정한 값이며 7행이다', () => {
    expect(mdx).toContain('{charRows.map((row) => (')
    expect(mdx).toContain('aria-label="글자 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ["'글자'", r`'\\w'`, r`'\\p{L}'`, r`'\\p{M}'`, r`'\\p{N}'`, "'묶음 W'"])
      expect(mdx, h).toContain(`{${h}}`)
    expect(charRows.map((row) => row.codePoint)).toEqual([
      0x61, 0x31, 0x5f, 0xe9, 0xd55c, 0x301, 0x2d,
    ])
    for (const row of charRows) for (const v of [row.label, row.w, row.set]) noBacktick(v)
  })

  it('칸마다 ^…$ 정규식을 실행한 결과가 같다', () => {
    const mark = (pattern: string, flags: string, ch: string) =>
      new RegExp(`^${pattern}$`, flags).test(ch) ? '○' : '×'
    for (const row of charRows) {
      const ch = String.fromCodePoint(row.codePoint)
      expect([row.w, row.letter, row.mark, row.number, row.set], row.label).toEqual([
        mark(r`\w`, '', ch),
        mark(r`\p{L}`, 'u', ch),
        mark(r`\p{M}`, 'u', ch),
        mark(r`\p{N}`, 'u', ch),
        mark(W, 'u', ch),
      ])
    }
  })
})

// --- 본문 설명 값(탐침) ----------------------------------------------------------------------------

const cp = (n: number) => String.fromCodePoint(n)
const positions = (re: RegExp, s: string) => [...s.matchAll(re)].map((m) => m.index).join()

describe('본문 설명 값(탐침)', () => {
  // [식, 값]
  const PROBES: [string, unknown][] = [
    [r`/\bcat\b/.test('cat food')`, true],
    [r`/\b한글\b/.test('한글 공부')`, false],
    [r`/\w/.test('é')`, false],
    [r`/\bs\b/i.test('s\u017F')`, true],
    [r`/\bs\b/iu.test('s\u017F')`, false],
    [r`/\b/.test('한글 공부')`, false],
    [r`''.search(/\b/)`, -1],
    [r`/\bnpm\b/.test('npm은')`, true],
    [r`/\bnpm\b/.test('npm-cli')`, true],
    [r`/\bnpm\b/.test('npm_cli')`, false],
    [r`/\b한글\b/.test('한글')`, false],
    [r`/\b한글\b/.test('A한글B')`, true],
    [r`/\b한글/.test('a한글')`, true],
    [r`/\bcaf\b/.test('café')`, true],
    [r`/\p{L}/.test('p{L}')`, true],
    [r`/\p{N}/u.test('²') && /\p{N}/u.test('Ⅷ')`, true],
    [r`/\w/.test('²') || /\w/.test('Ⅷ')`, false],
    [r`/\bcafe\b/.test('cafe\u0301')`, true],
    [r`/(?<![\p{L}\p{N}_])cafe(?![\p{L}\p{N}_])/u.test('cafe\u0301')`, true],
    [r`/(?<![\p{L}\p{M}\p{N}_])cafe(?![\p{L}\p{M}\p{N}_])/u.test('cafe\u0301')`, false],
    [r`/(?<![\p{L}\p{M}\p{N}_])한글(?![\p{L}\p{M}\p{N}_])/u.test('한글은')`, false],
    [r`/\bC\+\+\b/.test('C++ 언어')`, false],
    [r`/(?<!\w)C\+\+(?!\w)/.test('C++ 언어')`, true],
    [r`/[\b]/.test('b')`, false],
    [r`/[\b]/.test('\x08')`, true],
    [r`'\b'.charCodeAt(0)`, 8],
    [r`/(?<=\w)(?!\w)|(?<!\w)(?=\w)cat/.test('dog ')`, true],
    [r`/(?:(?<=\w)(?!\w)|(?<!\w)(?=\w))cat/.test('dog ')`, false],
    [r`/[\p{L}\p{M}\p{N}_]/u.test('\uFF3F')`, false],
    [r`/[\p{Alphabetic}\p{M}\p{Nd}\p{Pc}\p{Join_Control}]/u.test('\uFF3F')`, true],
    [r`/[\B]/.test('B') && !/[\B]/.test('b')`, true],
    [r`/(?i:\b)s(?i:\b)/u.test('s\u017F')`, false],
    [r`/(?-i:\b)s(?-i:\b)/iu.test('s\u017F')`, true],
    [r`String('é'.normalize('NFD').match(/\w/g))`, 'e'],
    [r`/한글/.test('한글'.normalize('NFD'))`, false],
  ]

  it.each(PROBES)('%s', (code, value) => {
    expect(evalExpr(code)).toEqual(value)
  })

  it('본문이 탐침과 같은 코드를 적는다', () => {
    for (const code of [
      r`/\bcat\b/.test('cat food')`,
      r`/\b한글\b/.test('한글 공부')`,
      r`/\w/.test('é')`,
      r`/\bs\b/i.test('s\u017F')`,
      r`/\bs\b/iu.test('s\u017F')`,
      r`/\b/.test('한글 공부')`,
      r`''.search(/\b/)`,
      r`/\b한글/.test('a한글')`,
      r`/\bcaf\b/.test('café')`,
      r`/\bcafe\b/.test('cafe\u0301')`,
      r`/(?<![\p{L}\p{N}_])cafe(?![\p{L}\p{N}_])/u`,
      r`/(?<![\p{L}\p{M}\p{N}_])cafe(?![\p{L}\p{M}\p{N}_])/u`,
      r`/\bC\+\+\b/.test('C++ 언어')`,
      r`/(?<!\w)C\+\+(?!\w)/.test('C++ 언어')`,
    ])
      expect(mdx, code).toContain(`\`${code}\``)
  })

  it('u·v와 i를 함께 쓸 때 \\w에 더해지는 글자는 U+017F와 U+212A뿐이다', () => {
    for (const flags of ['iu', 'iv']) {
      const extra: number[] = []
      const plain = /\w/
      const folded = new RegExp(r`\w`, flags)
      for (let i = 0; i <= 0x10ffff; i++) {
        if (!plain.test(cp(i)) && folded.test(cp(i))) extra.push(i)
      }
      expect(extra, flags).toEqual([0x17f, 0x212a])
    }
    for (const n of [0x17f, 0x212a]) {
      expect(/\w/u.test(cp(n))).toBe(false)
      expect(/\w/i.test(cp(n))).toBe(false)
    }
  })

  it('[\\B]는 u나 v가 있으면 SyntaxError이다', () => {
    for (const flags of ['u', 'v']) expect(() => new RegExp(r`[\B]`, flags)).toThrow(SyntaxError)
  })

  it('\\p{L}은 \\p{General_Category=Letter}와 같은 글자를 고른다', () => {
    const short = /\p{L}/u
    const long = /\p{General_Category=Letter}/u
    let diff = 0
    for (let i = 0; i <= 0x10ffff; i++) if (short.test(cp(i)) !== long.test(cp(i))) diff++
    expect(diff).toBe(0)
  })

  it('\\p는 v 플래그에서도 유니코드 속성 이스케이프이다', () => {
    expect(new RegExp(r`^\p{L}$`, 'v').test('한')).toBe(true)
  })

  it('\\b와 탐색으로 풀어 쓴 식의 매치 위치가 짧은 문자열 전체에서 같다', () => {
    const chars = ['', 'a', '1', '_', '-', '한', ' ', cp(0x17f)]
    for (const flags of ['g', 'gi', 'gu', 'giu', 'gv', 'giv']) {
      for (const a of chars)
        for (const b of chars)
          for (const c of chars) {
            const s = a + b + c
            expect(positions(new RegExp(r`\b`, flags), s), `${flags} ${s}`).toBe(
              positions(new RegExp(r`(?<=\w)(?!\w)|(?<!\w)(?=\w)`, flags), s),
            )
          }
    }
  })

  it('첫 글자와 끝 글자가 묶음 안인 말은 W 기준의 \\b와 부정 탐색의 결과가 같다', () => {
    const around = ['', 'a', '1', '_', '-', ' ', '한', cp(0x301)]
    for (const word of ['a', 'a1', 'a-1', '_', '한글', 'é'])
      for (const x of around)
        for (const y of around) {
          const s = x + word + y
          expect(positions(new RegExp(`${WB}${word}${WB}`, 'gu'), s), s).toBe(
            positions(new RegExp(`(?<!${W})${word}(?!${W})`, 'gu'), s),
          )
        }
  })

  it("끝 글자가 묶음 밖인 'C++'는 두 방법의 결과가 다르다", () => {
    const word = r`C\+\+`
    expect(new RegExp(`${WB}${word}${WB}`, 'u').test('C++ 언어')).toBe(false)
    expect(new RegExp(`(?<!${W})${word}(?!${W})`, 'u').test('C++ 언어')).toBe(true)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적는다', () => {
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).not.toMatch(/\d+번 줄/)
    expect(mdx).not.toMatch(/(?<!출력 |\d|~)\d+(~\d+)?번째 줄/)
  })

  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')
  const texts = [
    mdxBody,
    concept.title,
    concept.summary,
    ...concept.goals,
    ...concept.simplifications,
  ]

  it('"테스트"·eval·"N번 줄"과 정한 금지 표현이 없다', () => {
    for (const t of texts)
      for (const bad of [
        /테스트/,
        /\beval\b/,
        /\d+번 줄/,
        /한글을 지원하지/,
        /모든 언어의 글자/,
        /source\.length/,
        /뒤쪽 탐색/,
      ])
        expect(t, String(bad)).not.toMatch(bad)
  })

  it('필수 링크가 본문에 있고 라벨이 개념 제목 앞부분이다', () => {
    for (const [slug, name] of [
      ['regexp-lookaround', '정규식 전방·후방 탐색'],
      ['regexp-capture-groups', '정규식 캡처 그룹'],
      ['regexp-flags', '정규식 플래그'],
      ['string-escapes', '문자열 이스케이프'],
      ['string-utf16', '문자열 길이와 UTF-16'],
      ['array-join', '배열의 문자열 변환'],
    ]) {
      expect(mdx, slug).toContain(`[${name}](/concepts/${slug})`)
    }
  })

  it('첫 문단이 정한 코드로 시작하고 `*`·`_`가 없다(test:build의 firstProseLine과 같은 조건)', () => {
    let inFence = false
    let first = ''
    for (const raw of mdx.split('\n')) {
      const line = raw.trim()
      if (line.startsWith('```')) inFence = !inFence
      if (inFence || !line || /^(#|import |export |<|```|[-*>|]|\d+\.)/.test(line)) continue
      first = line
      break
    }
    expect(first.startsWith("`/\\bcat\\b/.test('cat food')`는 `true`인데")).toBe(true)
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

  it('h2가 정한 3개이고 h3가 설명 축 6개·예제 6개·결과 절 8개 순서이다', () => {
    expect(mdx.match(/^## .*$/gm)).toEqual(['## 동작 원리', '## 예제', '## 결과와 이유'])
    expect(principle.match(/^### .*$/gm)).toEqual([
      '### 단어 문자는 영문자·숫자·밑줄뿐이다',
      '### 경계는 양옆 중 하나만 단어 문자인 위치다',
      '### 글자가 붙어 있어도 경계가 될 수 있다',
      '### \\p는 유니코드 속성으로 글자를 고른다',
      '### 경계를 직접 쓴다',
      '### 문자 클래스와 문자열 안의 \\b는 백스페이스다',
    ])
    const examples = mdx.split('\n## 예제\n')[1].split('\n## 결과와 이유\n')[0]
    expect(examples.match(/^### .*$/gm)).toEqual(resultRows.map((row) => `### ${row.example}`))
    expect(reasons.match(/^### .*$/gm)).toEqual([
      '### 결과 표',
      ...NUMBERS.map((n) => `### 예제 ${n}`),
      '### 흔한 오해',
    ])
  })

  it('흔한 오해 Callout이 4개이고 제목이 정한 값이다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)">/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      '\\b는 띄어쓰기 위치다',
      'u를 붙이면 한글에도 \\b가 통한다',
      '문자열의 처음과 끝은 늘 경계다',
      "문자열로 만든 패턴에서도 '\\b'라고 쓰면 된다",
    ])
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug·summary 길이·태그가 확정값이고 제목·요약·태그에 "객체"가 없다', () => {
    expect(concept.slug).toBe('regexp-word-boundary')
    expect(concept.order).toBe(297)
    expect(concept.category).toBe('objects')
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect(concept.tags).toEqual([
      '단어 경계',
      'word boundary',
      '\\b',
      '\\w',
      '유니코드 속성',
      '\\p{L}',
      '정규식',
      '백스페이스',
    ])
  })

  it('reviewedAt은 검토 전이면 null이고 값이 있으면 날짜 형식이다', () => {
    const v = concept.reviewedAt as string | null
    if (v !== null) expect(v).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: '정규식 전방·후방 탐색', slug: 'regexp-lookaround' },
      { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
      { label: '정규식 플래그', slug: 'regexp-flags' },
    ])
    expect(concept.related).toEqual([
      'regexp-lookaround',
      'regexp-capture-groups',
      'regexp-flags',
      'string-escapes',
      'string-utf16',
      'array-join',
    ])
  })

  it('goals가 5개이고 단순화 목록이 정한 7개 주제를 다룬다', () => {
    expect(concept.goals).toHaveLength(5)
    const s = concept.simplifications
    expect(s).toHaveLength(7)
    expect(s[0]).toContain("'use strict';")
    expect(s[0]).toContain('배열의 문자열 변환 개념에서 다룹니다')
    expect(s[1]).toContain('부록 B')
    expect(s[1]).toContain('그 밖에서는 선택')
    expect(s[1]).toContain('예제 4의 둘째 줄과 본문에서 u·v 없이 쓴 \\p와 [\\B]뿐')
    expect(s[2]).toContain('패턴 수정자')
    expect(s[3]).toContain('v 플래그의 집합 문법')
    expect(s[4]).toContain('NFD')
    expect(s[5]).toContain('Intl.Segmenter')
    expect(s[6]).toContain('ES2026판')
  })

  it('참고 자료의 앵커와 MDN 페이지가 정한 값이다', () => {
    const urls = concept.references.map((x) => x.url)
    const spec = 'https://tc39.es/ecma262/#'
    const mdn =
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Regular_expressions/'
    expect(urls).toEqual([
      ...[
        'sec-compileassertion',
        'sec-runtime-semantics-iswordchar-abstract-operation',
        'sec-wordcharacters',
        'sec-compiletocharset',
        'sec-patterns-static-semantics-character-value',
        'sec-regular-expressions-patterns',
      ].map((a) => spec + a),
      'https://www.unicode.org/reports/tr18/#Compatibility_Properties',
      ...[
        'Word_boundary_assertion',
        'Unicode_character_class_escape',
        'Character_class_escape',
      ].map((p) => mdn + p),
    ])
  })

  it('related slug가 모두 실제 개념 폴더이다', () => {
    for (const slug of concept.related) {
      expect(() => readOther(slug, 'meta.ts'), slug).not.toThrow()
    }
  })
})

// 이 단언은 다른 개념의 연결 문장(계획 3단계)이 바뀐 뒤에만 통과한다.
describe('다른 개념과의 연결', () => {
  it('regexp-lookaround가 simplifications에서 이 페이지를 가리키고 related에 있다', () => {
    const s = lookaroundConcept.simplifications.join('\n')
    expect(s).toContain('^·$ 같은 다른 위치 조건의 상세')
    expect(s).toContain('\\b·\\B는 정규식 단어 경계 개념에서 다룹니다.')
    expect(lookaroundConcept.related).toContain('regexp-word-boundary')
  })

  it('regexp-capture-groups가 본문·simplifications에서 이 페이지를 가리키고 related에 있다', () => {
    expect(readOther('regexp-capture-groups', 'content.mdx')).toContain(
      '`\\w`에 드는 글자와 단어 경계 `\\b`는 [정규식 단어 경계](/concepts/regexp-word-boundary)에서 다룹니다.',
    )
    expect(captureGroupsConcept.simplifications.join('\n')).toContain(
      '\\w는 i와 u(또는 v) 플래그를 함께 쓰면 범위가 달라지며, 정규식 단어 경계 개념에서 다룹니다.',
    )
    expect(captureGroupsConcept.related).toContain('regexp-word-boundary')
  })

  it('regexp-flags가 simplifications에서 이 페이지를 가리키고 related에 있다', () => {
    expect(
      flagsConcept.simplifications.some((s) =>
        s.endsWith(
          '유니코드 속성 이스케이프 중 \\p{L}·\\p{M}·\\p{N}은 정규식 단어 경계 개념에서 다룹니다.',
        ),
      ),
    ).toBe(true)
    expect(flagsConcept.related).toContain('regexp-word-boundary')
  })
})
