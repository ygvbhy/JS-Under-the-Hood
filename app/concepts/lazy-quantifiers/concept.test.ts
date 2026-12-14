import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as captureGroupsConcept } from '../regexp-capture-groups/meta'
import { concept } from './meta'
import { quantifierRows, resultRows, trialRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown
const json = (code: string) => runInNewContext(`JSON.stringify(${code})`) as string

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'greedy-lazy',
      'give-back',
      'leftmost',
      'quantifiers',
      'captures',
      'not-longest',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['<a><b> <a>', 'a1b2b a1b'],
      ['aaab aa', '12345 1234'],
      ['0 [aaab]', '0 [] 1 [aaa]', '1 [a] 1 [a]'],
      ['aa aaa aaaa', 'a aa []'],
      ['abcabc abcab abc ab', '[aaa][] [a][aa]'],
      ['[aa]', '[aab]', '[aabb]'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it("제목 그대로의 코드: /a+?b/.exec('aaab')의 [0]은 'aaab', index는 0이다", () => {
    const code = "const m = /a+?b/.exec('aaab'); console.log(m[0], m.index);"
    expect(runExample(code)).toEqual(['aaab 0'])
    expect(runExample(STRICT + code)).toEqual(['aaab 0'])
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// 모델의 도우미(코드 앞에 붙인다). 도우미 코드는 본문에 싣지 않고 규칙만 산문으로 쓴다.
const FULL = "const full = new RegExp('^(?:' + re.source + ')$');"
const HELP = {
  '3A': `function shortest(re, s) { ${FULL} let best = null; for (let i = 0; i <= s.length; i++) for (let j = i; j <= s.length; j++) { if (full.test(s.slice(i, j)) && (best === null || j - i < best[0].length)) best = Object.assign([s.slice(i, j)], { index: i }); } return best; }\n`,
  '3B': `function longest(re, s) { ${FULL} let best = null; for (let i = 0; i <= s.length; i++) for (let j = i; j <= s.length; j++) { if (full.test(s.slice(i, j)) && (best === null || j - i > best[0].length)) best = Object.assign([s.slice(i, j)], { index: i }); } return best; }\n`,
  '6A': `function longestAt(re, s) { ${FULL} for (let j = s.length; j >= 0; j--) { if (full.test(s.slice(0, j))) return [s.slice(0, j)]; } return null; }\n`,
  '6C': `function shortestAt(re, s) { ${FULL} for (let j = 0; j <= s.length; j++) { if (full.test(s.slice(0, j))) return [s.slice(0, j)]; } return null; }\n`,
} as const

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
// swaps: 두 패턴을 서로 바꾼다(각 패턴이 정확히 한 번씩 나와야 한다).
type Model = {
  id: string
  output: string[]
  sites: number
  subs: Sub[]
  swaps?: [string, string][]
  help?: string
}

const TOKEN = '@@SWAP@@'
const substitute = (n: number, m: Model) => {
  let code = src(n)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  for (const [a, b] of m.swaps ?? []) {
    code = rep(code, a, TOKEN, 1)
    code = rep(code, b, a, 1)
    code = rep(code, TOKEN, b, 1)
  }
  return (m.help ?? '') + code
}

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다(치환 횟수는 sites와 같아야 한다).
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: '1A',
      sites: 2,
      output: lines('<a><b> <a><b> / a1b2b a1b2b'),
      subs: [
        ['+?', '+', 1],
        ['*?', '*', 1],
      ],
    },
    {
      id: '1B',
      sites: 4,
      output: lines('<a> <a><b> / a1b a1b2b'),
      subs: [],
      swaps: [
        ['/<.+>/', '/<.+?>/'],
        ['/a.*b/', '/a.*?b/'],
      ],
    },
  ],
  2: [
    {
      id: '2A',
      sites: 2,
      output: lines('null / null'),
      subs: [
        ['/(a+)ab/', '/(?=(a+))\\1ab/', 1],
        ['/(\\d+)\\d/', '/(?=(\\d+))\\1\\d/', 1],
      ],
    },
    {
      id: '2B',
      sites: 2,
      output: lines('aaab aaa / 12345 12345'),
      subs: [
        ['/(a+)ab/', '/(?=(a+))a+ab/', 1],
        ['/(\\d+)\\d/', '/(?=(\\d+))\\d+\\d/', 1],
      ],
    },
  ],
  3: [
    {
      id: '3A',
      sites: 1,
      help: HELP['3A'],
      output: lines('2 [ab] / 0 [] 1 [aaa] / 1 [a] 1 [a]'),
      subs: [["/a+?b/.exec('aaab')", "shortest(/a+?b/, 'aaab')", 1]],
    },
    {
      id: '3B',
      sites: 2,
      help: HELP['3B'],
      output: lines('0 [aaab] / 1 [aaa] 1 [aaa] / 1 [a] 1 [a]'),
      subs: [
        ["/a*/.exec('baaa')", "longest(/a*/, 'baaa')", 1],
        ["/a+/.exec('baaa')", "longest(/a+/, 'baaa')", 1],
      ],
    },
    {
      id: '3C',
      sites: 3,
      output: lines('2 [ab] / 0 [] 1 [aaa] / 1 [a] 1 [a]'),
      subs: [
        ['/a+?b/', '/(?=(a))\\1b/', 1],
        ['/a+?/', '/(?=(a))\\1/', 1],
        ['/a??a/', '/a{0}a/', 1],
      ],
    },
  ],
  4: [
    {
      id: '4A',
      sites: 3,
      output: lines('aa aaa aaaa / aaa aaaa [aaaa]'),
      subs: [
        ['}?/', '}/', 2],
        ['*?/', '*/', 1],
      ],
    },
    {
      id: '4B',
      sites: 1,
      output: lines('aa aaa aaaa / a aa [a]'),
      subs: [['/a*?/', '/a+?/', 1]],
    },
  ],
  5: [
    {
      id: '5A',
      sites: 2,
      output: lines('abcabc abcab abcabc abcab / [aaa][] [aaa][]'),
      subs: [
        ['*?)', '*)', 1],
        ['+?)', '+)', 1],
      ],
    },
    {
      id: '5B',
      sites: 4,
      output: lines('abc ab abcabc abcab / [a][aa] [aaa][]'),
      subs: [],
      swaps: [
        ['/(.*)c/', '/(.*?)c/'],
        ['/(a+)(a*)/', '/(a+?)(a*)/'],
      ],
    },
  ],
  6: [
    {
      id: '6A',
      sites: 2,
      help: HELP['6A'],
      output: lines('[aab] / [aab] / [aabb]'),
      subs: [
        ["/a*(ab)?/.exec('aab')", "longestAt(/a*(ab)?/, 'aab')", 1],
        ["/a*(ab)?$/.exec('aab')", "longestAt(/a*(ab)?$/, 'aab')", 1],
      ],
    },
    {
      id: '6B',
      sites: 2,
      output: lines('[aa] / [] / [aabb]'),
      subs: [
        ['/a*(ab)?/', '/(?=(a*))\\1(ab)?/', 1],
        ['/a*(ab)?$/', '/(?=(a*))\\1(ab)?$/', 1],
      ],
    },
    {
      id: '6C',
      sites: 1,
      help: HELP['6C'],
      output: lines('[aa] / [aab] / [aab]'),
      subs: [["/a*?(ab)*?b/.exec('aabb')", "shortestAt(/a*?(ab)*?b/, 'aabb')", 1]],
    },
  ],
}

const matrixOf = (n: number, m: Model) =>
  expectedOf(n)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')

const uniqueOutputs = (n: number) => new Set(MODELS[n].map((m) => m.output.join(' / ')))

describe('오답 모델', () => {
  it('모델이 정확히 14개이고 치환 횟수가 정한 값이다', () => {
    const all = NUMBERS.flatMap((n) => MODELS[n])
    expect(all.map((m) => m.id)).toEqual([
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
      '6A',
      '6B',
      '6C',
    ])
    expect(all.map((m) => m.sites)).toEqual([2, 4, 2, 2, 1, 2, 3, 3, 1, 2, 4, 2, 2, 1])
    for (const m of all) {
      const sites =
        m.subs.reduce((sum, [, , occurrences]) => sum + occurrences, 0) + 2 * (m.swaps?.length ?? 0)
      expect(sites, m.id).toBe(m.sites)
    }
  })

  it.each(NUMBERS)('예제 %i: 치환한 코드가 모델 출력을 내고 정답과 다른 줄이 있다', (n) => {
    for (const m of MODELS[n]) {
      const code = substitute(n, m)
      for (const prefix of ['', STRICT]) {
        expect(runExample(prefix + code), m.id).toEqual(m.output)
      }
      expect(matrixOf(n, m), m.id).toContain('×')
    }
  })

  it('줄마다 정답과 같은지(○)·다른지(×) 표시가 정한 값이다', () => {
    const matrices = Object.fromEntries(
      NUMBERS.flatMap((n) => MODELS[n].map((m) => [m.id, matrixOf(n, m)])),
    )
    expect(matrices).toEqual({
      '1A': '××',
      '1B': '××',
      '2A': '××',
      '2B': '××',
      '3A': '×○○',
      '3B': '○×○',
      '3C': '×○○',
      '4A': '○×',
      '4B': '○×',
      '5A': '××',
      '5B': '××',
      '6A': '×○○',
      '6B': '○×○',
      '6C': '○○×',
    })
  })

  it('모델 3C는 예제 3에서 3A와 같은 출력을 내고, 예제 1에 적용하면 2번 줄에서 TypeError로 멈춘다', () => {
    const [m3a, , m3c] = MODELS[3]
    expect(m3c.output).toEqual(m3a.output)
    const code = rep(rep(src(1), '/<.+?>/', '/<(?=(.))\\1>/', 1), '/a.*?b/', '/a.{0}b/', 1)
    // 1번 줄은 정답과 같다
    expect(runExample(code.split('\n')[0])).toEqual([expectedOf(1)[0]])
    for (const prefix of ['', STRICT]) {
      expect(() => runExample(prefix + code)).toThrow(/null/)
    }
  })

  it('예제 3의 3번 줄은 3A·3B·3C에서 정답과 같고 모델 1A에서만 달라진다', () => {
    for (const m of MODELS[3]) expect(m.output[2], m.id).toBe(expectedOf(3)[2])
    const code = rep(rep(src(3), '+?', '+', 2), '??', '?', 1)
    expect(runExample(code)).toEqual(['0 [aaab]', '0 [] 1 [aaa]', '1 [aaa] 1 [aa]'])
  })

  it('모델 2A·6B의 방식은 모든 탐욕적 수량자의 되돌아가기를 막은 것이다(예제 1·4·5에는 영향 없음)', () => {
    expect(evalExpr("/(?=(a+))\\1ab/.exec('aaab')")).toBeNull()
    expect(evalExpr("/(?=(a*))\\1(ab)?$/.exec('aab')[0]")).toBe('')
  })

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    for (const m of MODELS[n]) {
      expect(section, m.id).toContain(`모델 ${m.id}(`)
      expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
      expect(section, m.id).toContain(`(${matrixOf(n, m)})`)
    }
  })

  it('결과와 이유 절과 본문 어디에도 도우미 함수·전방 탐색 코드가 없다', () => {
    const section = mdx.split('## 결과와 이유')[1]
    expect(section).not.toContain('function ')
    expect(section).not.toMatch(/Object\.assign|slice\(|\.test\(|new RegExp/)
    expect(mdx).not.toContain('(?=')
    expect(mdx).not.toContain('\\1')
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

const modelOutput = (n: number, id: string) =>
  MODELS[n].find((m) => m.id === id)!.output.join(' / ')

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·2·1·2·0이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 2, 0])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    // 모델 3A와 3C는 출력이 같아 오답 선택지 하나로 합쳐진다.
    const size = uniqueOutputs(n).size + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    expect(uniqueOutputs(n)).toEqual(new Set(wrong))
  })

  it('선택지의 순서가 정한 대로이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o(1, '1A'), answerText(1), o(1, '1B')])
    expect(quizzes[1].choices).toEqual([answerText(2), o(2, '2A'), o(2, '2B')])
    expect(quizzes[2].choices).toEqual([o(3, '3A'), o(3, '3B'), answerText(3)])
    expect(quizzes[3].choices).toEqual([o(4, '4A'), answerText(4), o(4, '4B')])
    expect(quizzes[4].choices).toEqual([o(5, '5A'), o(5, '5B'), answerText(5)])
    expect(quizzes[5].choices).toEqual([answerText(6), o(6, '6A'), o(6, '6B'), o(6, '6C')])
  })

  it('explanation 속성에는 큰따옴표·역슬래시가 없고 퀴즈에 든 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const m of MODELS[x.example]) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 6개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { quantifierRows, resultRows, trialRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      // 본문 예제 제목과 같은 문구이다
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
    })
  })
})

// 행 순서대로, 횟수를 고정한 sticky 패턴으로 각 행의 성공·실패를 대조한다. 순서 자체는 명세가 정한 것이라 실행으로 보이지 못한다.
type TrialCheck = {
  text: string
  start: number // 수량자가 반복을 시작한 위치
  count: number // 수량자가 반복한 글자 수
  fail?: RegExp[] // 모두 실패해야 한다
  ok?: { re: RegExp; match: string } // 성공하고 매치가 match여야 한다
}
const TRIAL_CHECKS: TrialCheck[] = [
  { text: '<a><b>', start: 1, count: 5, fail: [/<.{6}/y, /<.{5}>/y] },
  { text: '<a><b>', start: 1, count: 4, ok: { re: /<.{4}>/y, match: '<a><b>' } },
  { text: '<a><b>', start: 1, count: 1, ok: { re: /<.{1}>/y, match: '<a>' } },
  { text: 'aaab', start: 0, count: 1, fail: [/a{1}b/y] },
  { text: 'aaab', start: 0, count: 2, fail: [/a{2}b/y] },
  { text: 'aaab', start: 0, count: 3, ok: { re: /a{3}b/y, match: 'aaab' } },
]

describe('시도 순서 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 6개이다', () => {
    expect(mdx).toContain('{trialRows.map((row) => (')
    expect(mdx).toContain('aria-label="시도 순서 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(trialRows).toHaveLength(6)
    expect(trialRows.map((r) => r.pattern)).toEqual([
      '/<.+>/',
      '/<.+>/',
      '/<.+?>/',
      '/a+?b/',
      '/a+?b/',
      '/a+?b/',
    ])
  })

  it.each(trialRows.map((r, i) => [i + 1, r] as const))(
    '%i행: 반복한 글자·이어서 시도한 위치와 성공·실패가 실행과 같다',
    (i, row) => {
      const check = TRIAL_CHECKS[i - 1]
      // 반복한 글자 수와 글자
      const taken = row.taken.split(' ')[0]
      expect(taken.length).toBe(check.count)
      expect(check.text.slice(check.start, check.start + check.count)).toBe(taken)
      // 이어서 시도한 위치(마지막 'N번 위치')
      const positions = [...row.next.matchAll(/(\d+)번 위치/g)].map((m) => Number(m[1]))
      expect(positions.at(-1)).toBe(check.start + check.count)
      // 성공·실패
      if (check.ok) {
        expect(row.result).toBe(`성공: ${check.ok.match}`)
        check.ok.re.lastIndex = 0
        const m = check.ok.re.exec(check.text)
        expect(m).not.toBeNull()
        expect(m![0]).toBe(check.ok.match)
        // 명세 순서로 도달하는 결과가 exec의 실제 결과와 같다
        expect(evalExpr(`${row.pattern}.exec(${JSON.stringify(check.text)})[0]`)).toBe(
          check.ok.match,
        )
      } else {
        expect(row.result.startsWith('실패')).toBe(true)
        for (const re of check.fail!) {
          re.lastIndex = 0
          expect(re.exec(check.text), String(re)).toBeNull()
        }
      }
    },
  )

  it('첫 행의 6번째 반복 시도는 실패한다', () => {
    expect(evalExpr("/<.{6}/y.test('<a><b>')")).toBe(false)
    expect(trialRows[0].next).toContain('6번째 반복')
  })

  it('시도 순서 표 표시: 탐욕적 두 행은 한 번 덜, 게으른 두 행은 한 번 더 반복한다고 적었다', () => {
    expect(trialRows[0].result).toBe('실패, 한 번 덜 반복')
    expect(trialRows[3].result).toBe('실패, 한 번 더 반복')
    expect(trialRows[4].result).toBe('실패, 한 번 더 반복')
  })
})

describe('수량자 정리표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 8개이며 결과 칸이 exec의 m[0]이다', () => {
    expect(mdx).toContain('{quantifierRows.map((row) => (')
    expect(mdx).toContain('aria-label="수량자 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(quantifierRows.map((r) => r.q)).toEqual([
      '*',
      '+',
      '?',
      '{n}',
      '{n,}',
      '{n,m}',
      '+?, ??, {n,}?, {n,m}?',
      '*?',
    ])
    for (const r of quantifierRows) {
      expect(`[${evalExpr(`${r.example}[0]`) as string}]`, r.example).toBe(r.value)
    }
  })

  it('{n}?도 {n}과 같은 횟수이다', () => {
    expect(evalExpr("/a{2}?/.exec('aaab')[0]")).toBe('aa')
    expect(evalExpr("/a??/.exec('aaab')[0]")).toBe('')
    expect(evalExpr("/a{2,}?/.exec('aaab')[0]")).toBe('aa')
    expect(evalExpr("/a{1,2}?/.exec('aaab')[0]")).toBe('a')
  })
})

describe('표 데이터', () => {
  it('세 표의 칸에 백틱이 없다', () => {
    for (const r of resultRows) expect(r.example + r.output).not.toContain('`')
    for (const r of trialRows) expect(r.pattern + r.taken + r.next + r.result).not.toContain('`')
    for (const r of quantifierRows) {
      expect(r.q + r.range + r.first + r.example + r.value).not.toContain('`')
    }
  })
})

// --- 확인용 탐침 ---------------------------------------------------------------------------------------

describe('본문의 확인용 코드(탐침)', () => {
  it("/^<.>/.test('<a><b>')는 true(1번 반복해도 성공), /^<.{6}/.test는 false이다", () => {
    expect(evalExpr("/^<.>/.test('<a><b>')")).toBe(true)
    expect(evalExpr("/^<.{6}/.test('<a><b>')")).toBe(false)
    expect(evalExpr("/<.{6}/.test('<a><b>')")).toBe(false)
    expect(evalExpr("/<.+>/.exec('<a><b>')[0]")).toBe('<a><b>')
  })

  it('명세 탐침: 시작 위치와 반복 순서', () => {
    expect(evalExpr("/a??(ab)??b/.exec('abb')[0]")).toBe('abb')
    expect(json("/a+?/.exec('xaaay')")).toBe('["a"]')
    expect(evalExpr("/a+?/.exec('xaaay').index")).toBe(1)
    expect(json("/a??/.exec('xaaay')")).toBe('[""]')
    expect(evalExpr("/a??/.exec('xaaay').index")).toBe(0)
    expect(json("/(a*?)(a+)/.exec('aaa')")).toBe('["aaa","","aaa"]')
    expect(evalExpr("/a|ab/.exec('ab')[0]")).toBe('a')
    expect(json("/(a?)+/.exec('b')")).toBe('["",""]')
    expect(json("/(a*)*/.exec('b')")).toBe('["",null]')
    expect(evalExpr("/a{,3}/.exec('a{,3}')[0]")).toBe('a{,3}')
  })

  it('본문 설명의 반복 횟수 주장: a*?가 0번인 갈래는 모두 실패하고 1번에서 성공하며 2번이면 더 짧은 aab가 나온다', () => {
    expect(evalExpr("/^(?:(ab)*?b)/.test('aabb')")).toBe(false)
    expect(evalExpr("/^a(?:(ab)*?b)/.exec('aabb')[0]")).toBe('aabb')
    expect(evalExpr("/^aa(?:(ab)*?b)/.exec('aabb')[0]")).toBe('aab')
    expect(evalExpr("/^a*(ab)?$/.test('aab')")).toBe(true)
    expect(evalExpr("/a*(ab)?/.exec('aab')[0]")).toBe('aa')
  })

  it("두 패턴의 전체 매치가 같아도 그룹은 다르다: /(a+)(a*)/와 /(a+?)(a*)/는 'aaa'에서 모두 aaa이다", () => {
    expect(evalExpr("/(a+)(a*)/.exec('aaa')[0]")).toBe('aaa')
    expect(evalExpr("/(a+?)(a*)/.exec('aaa')[0]")).toBe('aaa')
  })

  // 본문의 "확인용 코드:" 문장마다 대응 탐침(위 테스트)이 있고, 문장이 본문에 그대로 있다.
  const SHOWN = ["`/^<.>/.test('<a><b>')`는 true입니다", "`/^<.{6}/.test('<a><b>')`는 false입니다"]

  it('본문의 확인용 코드 값이 탐침과 같은 문장으로 적혀 있다', () => {
    for (const s of SHOWN) expect(mdx, s).toContain(s)
  })

  it('"확인용 코드:" 표시가 2곳이고 각각 위 SHOWN 문장 하나에 대응한다', () => {
    const segments = mdx.split('확인용 코드:').slice(1)
    expect(segments).toHaveLength(2)
    segments.forEach((seg, i) => {
      expect(seg.trimStart().startsWith(SHOWN[i]), SHOWN[i]).toBe(true)
    })
  })

  it('본문의 큰따옴표 영문 인용은 ES2026판과 현재 초안에 똑같이 있는 비규범 NOTE의 구절뿐이다', () => {
    // 두 판의 NOTE 1에 이 구절이 그대로 있다(2026-12-11 tc39.es HTML 대조).
    const allowed = [
      'repeated as few times as possible while still matching the sequel',
      'while still matching the sequel',
    ]
    // 영문 소문자 단어가 공백으로 이어진 인용만 잡는다(className 같은 JSX 속성 값은 하이픈·숫자가 있어 걸리지 않는다).
    const quotes = [...mdx.matchAll(/"([a-z]+(?: [a-z,]+)+)"/g)].map((m) => m[1])
    expect(quotes).toEqual(allowed)
    // 인용을 NOTE(비규범)라고 밝히고 규범인 RepeatMatcher의 시도 순서와 함께 쓴다
    const para = mdx.split('\n\n').find((p) => p.includes(allowed[0]))!
    expect(para).toContain('비규범 NOTE')
    expect(para).toContain('RepeatMatcher')
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const FORBIDDEN = [
    /테스트/,
    /\beval\b/,
    /메모리|스택|재앙/,
    /matchState|continuation|capability/,
    /\(a\?\)\+/,
    /그보다 먼저 정해지는 것이 매치의 시작 위치/,
  ]
  // 흔한 오해의 제목은 틀린 주장을 인용한 것이라 Callout title 속성은 지우고 검사한다.
  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')

  it('mdx·simplifications·goals에 금지 표현이 없다', () => {
    for (const bad of FORBIDDEN) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
    }
  })

  it('본문에 엔진·성능·시간 복잡도 이야기와 명세 절 번호가 없다', () => {
    expect(mdx).not.toMatch(/엔진|성능|시간 복잡도/)
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d+(?:\.\d+)+/)
    expect(mdx).not.toMatch(/\bmatchState\b|\bcontinue\b|\bcap\b/)
  })

  it('"가장 짧은/긴 매치"는 모델 이름이 있는 문장(또는 Callout 제목)에서만 쓴다', () => {
    const sentences = mdxBody.split(/(?<=[.!?])\s+|\n/)
    for (const s of sentences) {
      if (/가장 (짧은|긴) 매치/.test(s)) expect(s, s).toContain('모델')
    }
    expect(concept.summary).not.toMatch(/가장 (짧은|긴) 매치/)
    for (const g of concept.goals) expect(g).not.toMatch(/가장 (짧은|긴) 매치/)
  })

  it('"이어지는 패턴을 먼저"는 같은 문단에서 "최소 횟수를 채운"과 함께 나온다', () => {
    for (const p of mdx.split('\n\n')) {
      if (p.includes('이어지는 패턴을 먼저'))
        expect(p, p.slice(0, 40)).toContain('최소 횟수를 채운')
    }
    for (const s of [concept.summary, ...concept.goals, ...concept.simplifications]) {
      if (s.includes('이어지는 패턴을 먼저')) expect(s).toContain('최소 횟수를 채운')
    }
  })

  it('제목 결과를 시작 위치와 그 위치에서 반복을 늘리는 두 원인으로 설명한다', () => {
    const intro = mdx.split('\n\n')[1]
    expect(intro).toContain('시작 위치 0을 먼저 시도하고')
    expect(intro).toContain('반복을 한 번씩 늘리기 때문')
    expect(concept.summary).toContain('시작 위치 0을 먼저 시도하고 그 위치에서 반복을 늘려 가므로')
    const sec = mdx.split('### 시작 위치가 먼저다')[1].split('\n### ')[0]
    expect(sec).toContain('두 가지가 함께 만든 결과')
    expect(sec).toContain('모델 3C')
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
      first.startsWith(
        "`/a+?b/`를 `'aaab'`에 적용하면 매치는 `'ab'`가 아니라 `'aaab'` 전체입니다.",
      ),
    ).toBe(true)
    const withoutLinks = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    expect(withoutLinks.replace(/[`*_]/g, '').trim()).toBe(withoutLinks.replace(/`/g, '').trim())
    expect(first).not.toMatch(/[*_]/)
    expect(mdx).not.toContain('**')
  })

  it('goals·simplifications에 백틱이 없다', () => {
    for (const s of [...concept.goals, ...concept.simplifications]) expect(s).not.toContain('`')
  })

  it('필수 링크가 본문에 있다', () => {
    for (const [slug, name] of [
      ['regexp-capture-groups', '정규식 캡처 그룹'],
      ['regexp-flags', '정규식 플래그'],
      ['regexp-lastindex', '정규 표현식의 g 플래그'],
    ]) {
      expect(mdx, slug).toContain(`[${name}](/concepts/${slug})`)
    }
  })

  it('| 범위: 왼쪽 갈래 먼저는 정규식 캡처 그룹이 다루고, 갈래와 수량자 혼합은 다루지 않는다고 같게 적는다', () => {
    expect(mdx).toContain(
      '`|`가 왼쪽 갈래를 먼저 시도하는 것은 정규식 캡처 그룹에서 다루고, 갈래와 수량자가 섞였을 때의 시도 순서는 이 페이지에서 다루지 않습니다.',
    )
    const sim = concept.simplifications.join('\n')
    expect(sim).toContain('|가 왼쪽 갈래를 먼저 시도하는 것은 정규식 캡처 그룹 개념에서 다루고')
    expect(sim).toContain('갈래와 수량자가 섞였을 때의 시도 순서는 다루지 않습니다')
  })

  it('빈 반복 규칙은 simplifications에만 쓴다', () => {
    expect(concept.simplifications.join('\n')).toContain('빈 반복 규칙')
    expect(mdx).not.toContain('빈 반복')
  })

  it('산문(코드 블록·인라인 코드·JSX·import 줄 밖)에 맨 <가 없다', () => {
    const prose = mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^import .*$/gm, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<\/?(div|table|thead|tbody|tr|th|td|Callout)\b[^>]*>/g, '')
      .replace(/`[^`\n]*`/g, '')
    expect(prose).not.toContain('<')
  })

  it('JSX 문자열 머리글은 홑따옴표 문자열이고 안에 홑따옴표가 없다', () => {
    for (const m of mdx.matchAll(/<th scope="col"[^>]*>\s*\{(['"])([\s\S]*?)\1\}\s*<\/th>/g)) {
      if (m[1] === "'") expect(m[2]).not.toContain("'")
    }
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug가 확정값이다', () => {
    expect(concept.slug).toBe('lazy-quantifiers')
    expect(concept.order).toBe(294)
    expect(concept.category).toBe('fundamentals')
    expect(concept.title).toBe(
      "게으른 수량자: /a+?b/는 왜 'aaab'에서 'ab'가 아니라 'aaab' 전체와 매치될까",
    )
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'lazy-quantifiers',
    )
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: '정규식 캡처 그룹', slug: 'regexp-capture-groups' },
      { label: '정규식 플래그', slug: 'regexp-flags' },
      { label: '정규 표현식의 g 플래그', slug: 'regexp-lastindex' },
    ])
    expect(concept.related).toEqual([
      'regexp-capture-groups',
      'regexp-flags',
      'regexp-lastindex',
      'string-replace-split',
      'match-all',
      'regexp-lookaround',
    ])
  })

  it('단순화 목록이 정한 6개 주제를 다룬다', () => {
    expect(concept.simplifications).toHaveLength(6)
    expect(concept.simplifications[0]).toContain(
      '패턴 수정자, u·v 플래그는 다루지 않고, 전방·후방 탐색은 정규식 전방·후방 탐색 개념에서 다룹니다',
    )
    expect(concept.simplifications[1]).toContain(
      '엔진이 내부에서 이 순서대로 일한다는 뜻은 아닙니다',
    )
    expect(concept.simplifications[1]).toContain('실행 시간은 다루지 않습니다')
    expect(concept.simplifications[2]).toContain('마지막 반복 안의 다른 선택지를 먼저 시도')
    expect(concept.simplifications[3]).toContain('빈 반복 규칙')
    expect(concept.simplifications[4]).toContain('정규 표현식의 g 플래그 개념에서 다룹니다')
    expect(concept.simplifications[5]).toContain("'use strict';")
  })

  it('항목 안에 선택지가 있으면 횟수를 줄이기 전에 마지막 반복 안을 먼저 시도한다(단순화 목록의 예)', () => {
    expect(evalExpr("JSON.stringify(/(a+)+ab/.exec('aaab'))")).toBe('["aaab","aa"]')
    // 0번 위치의 b에서 한 번 더 반복하는 시도가 실패하고 0번 반복이 허용된다(예제 3의 2번 줄 설명)
    expect(evalExpr("/^a/.test('baaa')")).toBe(false)
  })

  it('참고 자료의 명세 앵커 이름이 정한 값이다', () => {
    const urls = concept.references.map((r) => r.url)
    expect(urls).toContain(
      'https://tc39.es/ecma262/#sec-runtime-semantics-repeatmatcher-abstract-operation',
    )
    expect(urls).toContain('https://tc39.es/ecma262/#sec-compilequantifier')
    expect(urls).toContain('https://tc39.es/ecma262/#sec-regexpbuiltinexec')
  })
})

describe('다른 개념과의 연결', () => {
  const readFile = (slug: string, file: string) => readFileSync(join(dir, '..', slug, file), 'utf8')

  it('regexp-capture-groups: 본문 문장 두 곳·meta 문장·related', () => {
    const content = readFile('regexp-capture-groups', 'content.mdx')
    expect(content).toContain(
      '적게 반복하는 쪽을 먼저 시도하는 `+?`·`??`는 [게으른 수량자](/concepts/lazy-quantifiers)에서 다룹니다(확인용 코드: `/(\\w)+?/.exec(\'abc\')`는 `["a","a"]`입니다).',
    )
    expect(content).toContain(
      '`*`·`{n,m}` 수량자와 `+?`·`??`, 수량자가 반복 횟수를 시도하는 순서(백트래킹)는 [게으른 수량자](/concepts/lazy-quantifiers)에서 다룹니다.',
    )
    const sim = captureGroupsConcept.simplifications.join('\n')
    expect(sim).toContain('*·{n,m} 수량자와 +?·??는 게으른 수량자 개념에서 다룹니다.')
    expect(sim).toContain('(수량자가 반복 횟수를 시도하는 순서는 게으른 수량자 개념에서 다룹니다)')
    expect(sim).toContain('다루지 않는 것은 갈래와 수량자가 섞였을 때의 시도 순서와,')
    expect(captureGroupsConcept.related).toContain('lazy-quantifiers')
  })
})
