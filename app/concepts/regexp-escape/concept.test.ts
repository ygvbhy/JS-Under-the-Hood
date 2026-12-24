import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as matchAllConcept } from '../match-all/meta'
import { concept } from './meta'
import { charRows, resultRows } from './tables'

// RegExp.escape는 Node 24에 있다(22에는 없다).
const STRICT = "'use strict';\n"
const r = String.raw
const dir = import.meta.dirname
const readIn = (...p: string[]) => readFileSync(join(dir, ...p), 'utf8')
const mdx = readIn('content.mdx')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const FILES = [
  'literal.js',
  'first-char.js',
  'punctuation.js',
  'char-class.js',
  'quantifier.js',
  'limits.js',
]
const src = (n: number) => readIn('examples', FILES[n - 1])
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const esc = (s: string) => (RegExp as unknown as { escape(v: string): string }).escape(s)

function runModel(code: string): string[] {
  const out: string[] = []
  runInNewContext(code, { console: { log: (...a: unknown[]) => out.push(format(...a)) } })
  return out
}

// 식을 새 컨텍스트에서 평가한다. 오류면 오류 이름을 돌려준다.
function evalOrName(code: string): unknown {
  try {
    return runInNewContext(code) as unknown
  } catch (e) {
    return (e as Error).name
  }
}

const principle = mdx.split('## 동작 원리')[1].split('\n## 예제\n')[0]
const reasons = mdx.split('## 결과와 이유')[1]
const section = (n: number) =>
  reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]

// --- 예제 ------------------------------------------------------------------------------------------

describe('예제', () => {
  it('예제 6개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.file)).toEqual(FILES)
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(NUMBERS.map(answerText)).toEqual([
      r`true false / \x61\.b true`,
      r`false / true / \x310 \x61b _a 한a`,
      r`\[x\]\x20\x2d\x20y\/z / ok SyntaxError ok`,
      r`1,+,1,-,9 / \+-9 1,+,1,-,9 / \+\x2d9 +,-,9`,
      'false true / true false',
      r`\x35 TypeError TypeError / \. \\\. false true / \$\x26`,
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Model = {
  id: string
  name: string // 본문 배제 문장의 이름
  why: string // 퀴즈 해설의 "… 생각할 때" 앞부분
  output: string
  prefix?: string // 예제 맨 앞에 붙이는 코드
  subs?: [string, string][] // [찾을 글자, 바꿀 글자], 각각 정확히 한 번 나온다
}

const sub = (json: string) => JSON.parse(json) as [string, string]

const MODELS: Model[] = [
  {
    id: '1A',
    name: '첫 글자가 영문자면 그대로 둔다는',
    why: '첫 글자가 영문자면 그대로 둔다고',
    output: r`true false / a\.b true`,
    prefix: r`{ const R = RegExp.escape; RegExp.escape = (s) => R('_' + s).slice(1); }`,
  },
  {
    id: '1B',
    name: r`바뀐 ${'`'}\x61${'`'}은 ${'`'}a${'`'}와 매치하지 않는다는`,
    why: r`바뀐 \x61이 a와 매치하지 않는다고`,
    output: r`true false / \x61\.b false`,
    subs: [
      sub(
        r`["new RegExp(escaped).test('a.b')","new RegExp(escaped.replace('\\\\x', '\\\\\\\\x')).test('a.b')"]`,
      ),
    ],
  },
  {
    id: '1C',
    name: '문자열로 넘긴 점은 점과만 매치한다는',
    why: '문자열로 넘긴 점이 점과만 매치한다고',
    output: r`false false / \x61\.b true`,
    subs: [sub(r`["new RegExp(word).test('axb')","new RegExp(escaped).test('axb')"]`)],
  },
  {
    id: '2A',
    name: r`이어 붙인 ${'`'}0${'`'}은 앞의 ${'`'}\1${'`'}과 합쳐지지 않는다는`,
    why: r`이어 붙인 0이 앞의 \1과 합쳐지지 않는다고`,
    output: r`true / true / \x310 \x61b _a 한a`,
    subs: [sub(r`["twice + '0'","twice + '(?:)0'"]`)],
  },
  {
    id: '2B',
    name: '영문자와 숫자를 모두 바꾼다는',
    why: '영문자와 숫자를 모두 바꾼다고',
    output: r`false / true / \x31\x30 \x61\x62 _\x61 한\x61`,
    prefix: r`{ const R = RegExp.escape; RegExp.escape = (s) => [...s].map((c) => R(c)).join(''); }`,
  },
  {
    id: '2C',
    name: '첫 글자면 무엇이든 바꾼다는',
    why: '첫 글자면 무엇이든 바꾼다고',
    output: r`false / true / \x310 \x61b \x5fa \ud55ca`,
    prefix: r`{ const R = RegExp.escape; RegExp.escape = (s) => { const c = s.charCodeAt(0).toString(16); return (c.length > 2 ? '\\u' : '\\x') + c + s.slice(1); }; }`,
  },
  {
    id: '2D',
    name: '처음 나오는 영문자나 숫자를 바꾼다는',
    why: '처음 나오는 영문자나 숫자를 바꾼다고',
    output: r`false / true / \x310 \x61b _\x61 한\x61`,
    prefix: r`{ const R = RegExp.escape; RegExp.escape = (s) => s.replace(/[0-9A-Za-z]/, (c) => R(c)); }`,
  },
  {
    id: '3A',
    name: '문법 문자만 바꾼다는',
    why: '문법 문자만 바꾼다고',
    output: r`\[x\] - y/z / ok SyntaxError ok`,
    prefix: r`{ const R = RegExp.escape; RegExp.escape = (s) => s.replace(/[\^$\\.*+?()[\]{}|]/g, '\\$&'); }`,
  },
  {
    id: '3B',
    name: '모두 역슬래시만 붙인다는',
    why: '모두 역슬래시만 붙인다고',
    output: r`\[x\]\ \-\ y\/z / ok SyntaxError SyntaxError`,
    prefix: r`{ const R = RegExp.escape; RegExp.escape = (s) => s.replace(/[\^$\\.*+?()[\]{}|\/\s-]/g, '\\$&'); }`,
  },
  {
    id: '3C',
    name: r`${'`'}u${'`'} 플래그가 있어도 ${'`'}\-${'`'}는 하이픈이라는`,
    why: r`u 플래그가 있어도 \-가 하이픈이라고`,
    output: r`\[x\]\x20\x2d\x20y\/z / ok ok ok`,
    subs: [sub(r`["check('\\\\-', 'u')","check('\\\\-', '')"]`)],
  },
  {
    id: '4A',
    name: r`클래스에 이어 붙인 ${'`'}-${'`'}는 늘 글자라는`,
    why: '클래스에 이어 붙인 -가 늘 글자라고',
    output: r`+,-,9 / \+-9 +,-,9 / \+\x2d9 +,-,9`,
    subs: [sub(r`["  return String(","  inside = RegExp.escape(picked);\n  return String("]`)],
  },
  {
    id: '4B',
    name: r`직접 만든 함수가 ${'`'}-${'`'}에도 역슬래시를 붙인다는`,
    why: '직접 만든 함수가 -에도 역슬래시를 붙인다고',
    output: r`1,+,1,-,9 / \+\-9 +,-,9 / \+\x2d9 +,-,9`,
    subs: [sub(r`["\\]\\\\]/g","\\]\\\\-]/g"]`)],
  },
  {
    id: '4C',
    name: r`${'`'}RegExp.escape${'`'}로 바꿔도 ${'`'}-${'`'}는 범위라는`,
    why: 'RegExp.escape로 바꿔도 -가 범위라고',
    output: r`1,+,1,-,9 / \+-9 1,+,1,-,9 / \+\x2d9 1,+,1,-,9`,
    subs: [sub(r`["find(RegExp.escape(picked))","find(picked)"]`)],
  },
  {
    id: '5A',
    name: '바꾼 결과는 한 덩어리로 반복된다는',
    why: '바꾼 결과가 한 덩어리로 반복된다고',
    output: 'true false / true false',
    subs: [sub(r`["'^' + part + '+$'","'^(?:' + part + ')+$'"]`)],
  },
  {
    id: '5B',
    name: r`뒤에 붙인 ${'`'}+${'`'}도 글자가 된다는`,
    why: '뒤에 붙인 +도 글자가 된다고',
    output: 'false false / false false',
    subs: [sub(r`["'^' + part + '+$'","'^' + part + '\\\\+$'"]`), sub(r`["')+$'","')\\\\+$'"]`)],
  },
  {
    id: '5C',
    name: r`${'`'}(?:…)${'`'}로 묶어도 마지막 글자만 반복된다는`,
    why: '(?:…)로 묶어도 마지막 글자만 반복된다고',
    output: 'false true / false true',
    subs: [sub(r`["'^(?:' + part + ')+$'","'^' + part + '+$'"]`)],
  },
  {
    id: '6A',
    name: '문자열로 바꿔서 처리한다는',
    why: '문자열로 바꿔서 처리한다고',
    output: r`\x35 \x35 \x6eull / \. \\\. false true / \$\x26`,
    subs: [sub(r`["RegExp.escape(value)","RegExp.escape(String(value))"]`)],
  },
  {
    id: '6B',
    name: '두 번 불러도 결과가 같다는',
    why: '두 번 불러도 결과가 같다고',
    output: r`\x35 TypeError TypeError / \. \. true true / \$\x26`,
    subs: [sub(r`["tryEscape(once)","once"]`)],
  },
  {
    id: '6C',
    name: r`${'`'}replace${'`'}의 바꿀 문자열에도 쓸 수 있다는`,
    why: 'replace의 바꿀 문자열에도 쓸 수 있다고',
    output: r`\x35 TypeError TypeError / \. \\\. false true / $&`,
    subs: [sub(r`["'x'.replace('x', tryEscape('$&'))","'x'.replace('x', () => '$&')"]`)],
  },
]

const byId = (id: string) => MODELS.find((m) => m.id === id)!
const modelsOf = (n: number) => MODELS.filter((m) => m.id.startsWith(String(n)))
const exampleOf = (m: Model) => Number(m.id[0])

function apply(m: Model): string {
  let code = src(exampleOf(m))
  for (const [from, to] of m.subs ?? []) {
    const parts = code.split(from)
    expect(parts.length - 1, `${m.id} ${from}`).toBe(1)
    code = parts.join(to) // $ 패턴 해석을 피하려고 split/join을 쓴다
  }
  return m.prefix ? `${m.prefix}\n${code}` : code
}

describe('오답 모델', () => {
  it('모델이 19개이고 예제마다 정한 모델이 있다', () => {
    expect(MODELS.map((m) => m.id).join(' ')).toBe(
      '1A 1B 1C 2A 2B 2C 2D 3A 3B 3C 4A 4B 4C 5A 5B 5C 6A 6B 6C',
    )
  })

  it.each(MODELS.map((m) => m.id))(
    '%s: 치환한 코드가 모델 출력을 내고 strict 접두에도 같다',
    (id) => {
      const code = apply(byId(id))
      expect(runModel(code).join(' / ')).toBe(byId(id).output)
      expect(runModel(STRICT + code).join(' / ')).toBe(byId(id).output)
    },
  )

  it('모델 출력은 실제와 다르고 같은 예제 안에서 겹치지 않는다', () => {
    for (const n of NUMBERS) {
      const outputs = [answerText(n), ...modelsOf(n).map((m) => m.output)]
      expect(new Set(outputs).size, `예제 ${n}`).toBe(outputs.length)
    }
  })

  it('결과와 이유의 배제 문장이 모델 순서대로 실제와 갈리는 첫 줄과 값을 든다', () => {
    for (const n of NUMBERS) {
      const want = modelsOf(n).map((m) => {
        const lines = m.output.split(' / ')
        const i = lines.findIndex((line, k) => line !== expectedOf(n)[k])
        return `- ${m.name} 모델은 출력 ${i + 1}번째 줄이 \`${lines[i]}\`이므로 배제됩니다.`
      })
      expect(
        section(n)
          .split('\n')
          .filter((l) => l.includes('배제됩니다')),
        `예제 ${n}`,
      ).toEqual(want)
    }
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  return {
    choices: JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[],
    answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
    example: Number(body.match(/question="[^"]*?예제 (\d+)/)![1]),
    explanation: body.match(/explanation="([^"]*)"\s*$/)?.[1],
  }
})

// 선택지 순서. null은 정답 자리다.
const ORDER: (string | null)[][] = [
  ['1A', '1C', null, '1B'],
  ['2A', null, '2B', '2C', '2D'],
  ['3A', '3B', '3C', null],
  [null, '4A', '4B', '4C'],
  ['5A', '5B', null, '5C'],
  ['6A', null, '6B', '6C'],
]

describe('퀴즈', () => {
  it('예제마다 하나씩이고 선택지 순서와 정답 위치가 정한 대로다', () => {
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    for (const q of quizzes) {
      const order = ORDER[q.example - 1]
      expect(q.choices, `예제 ${q.example}`).toEqual(
        order.map((id) => (id ? byId(id).output : answerText(q.example))),
      )
      expect(q.answer).toBe(order.indexOf(null))
    }
  })

  it('해설에 오답 선택지마다 순번과 그 모델의 생각을 적는다', () => {
    const ORDINAL = ['첫', '두', '세', '네', '다섯']
    for (const q of quizzes) {
      expect(q.explanation, `예제 ${q.example}`).toBeDefined()
      expect(q.explanation).not.toContain('`')
      ORDER[q.example - 1].forEach((id, i) => {
        if (!id) return
        const at = `${ORDINAL[i]} 번째`
        const why = `${byId(id).why} 생각할 때`
        expect(
          [`${at}는 ${why}`, `${at} 선택지는 ${why}`].some((s) => q.explanation!.includes(s)),
          `${id}: ${at} … ${why}`,
        ).toBe(true)
      })
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const tableOf = (label: string) => {
  const from = mdx.indexOf(`aria-label="${label}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
  expect(from, label).toBeGreaterThan(-1)
  return mdx.slice(from, mdx.indexOf('</table>', from))
}
const headsOf = (table: string) =>
  [...table.matchAll(/<th\b[^>]*>\s*(?:\{'([^']*)'\}|([^<{]*?))\s*<\/th>/g)].map(
    (m) => m[1] ?? m[2],
  )
const cellsOf = (table: string) => [...table.matchAll(/\{row\.(\w+)\}\s*<\//g)].map((m) => m[1])

describe('결과 표', () => {
  it('열 머리와 칸 순서, 6행이 예제 제목과 expectedOutput이다', () => {
    const table = tableOf('예제 결과 표')
    expect(headsOf(table)).toEqual(['예제', '결과'])
    expect(cellsOf(table)).toEqual(['example', 'output'])
    expect(table).toContain('{resultRows.map((row) => (')
    expect(resultRows).toHaveLength(6)
    const titles = mdx.split('\n## 예제\n')[1].split('\n## 결과와 이유\n')[0]
    expect(titles.match(/^### .*$/gm)).toEqual(resultRows.map((row) => `### ${row.example}`))
    resultRows.forEach((row, i) => {
      expect(row.example.startsWith(`예제 ${i + 1}: `), row.example).toBe(true)
      expect(row.output).toBe(answerText(i + 1))
    })
  })
})

// [보이는 이름, 코드 포인트, 종류]
const CHARS: [string, number, string][] = [
  ['a', 0x61, '영문자'],
  ['7', 0x37, '숫자'],
  ['_', 0x5f, '그대로'],
  ['한', 0xd55c, '그대로'],
  ['😀', 0x1f600, '그대로'],
  ['.', 0x2e, '문법 문자'],
  ['/', 0x2f, '문법 문자와 같은 표기'],
  ['\\', 0x5c, '문법 문자'],
  ['-', 0x2d, '문장 부호'],
  ['공백 (U+0020)', 0x20, '공백'],
  ['탭 (U+0009)', 0x9, '제어 이스케이프'],
  ['줄바꿈 (U+000A)', 0xa, '제어 이스케이프'],
  ['NBSP (U+00A0)', 0xa0, '공백'],
  ['줄 구분자 (U+2028)', 0x2028, '줄 끝 문자'],
  ['U+D83D', 0xd83d, '짝 없는 서로게이트'],
]

describe('글자 표', () => {
  it('15행의 모든 칸이 vm에서 RegExp.escape를 실행한 결과와 같다', () => {
    const run = runInNewContext('(s) => RegExp.escape(s)') as (s: string) => string
    expect(charRows).toEqual(
      CHARS.map(([label, codePoint, kind]) => {
        const ch = String.fromCodePoint(codePoint)
        const later = run('_' + ch)
        expect(later.startsWith('_'), label).toBe(true)
        return { label, codePoint, first: run(ch), later: later.slice(1), kind }
      }),
    )
  })

  it('동작 원리에 있고 열 머리와 칸 순서가 정한 대로다', () => {
    expect(principle).toContain('aria-label="글자마다 바뀌는 표기 표')
    const table = tableOf('글자마다 바뀌는 표기 표')
    expect(headsOf(table)).toEqual(['글자', '맨 앞에 있을 때', '밑줄 뒤에 있을 때', '종류'])
    expect(cellsOf(table)).toEqual(['label', 'first', 'later', 'kind'])
    expect(table).toContain('{charRows.map((row) => (')
  })
})

// --- ASCII 분류 -------------------------------------------------------------------------------------

describe('ASCII 128자를 밑줄 뒤에 두었을 때', () => {
  const groups = { backslash: '', control: '', hex: '', same: '' }
  for (let i = 0; i < 128; i++) {
    const ch = String.fromCharCode(i)
    const out = esc('_' + ch).slice(1)
    if (out === ch) groups.same += ch
    else if (out === `\\x${i.toString(16).padStart(2, '0')}`) groups.hex += ch
    else if (out === `\\${ch}`) groups.backslash += ch
    else if (/^\\[tnvfr]$/.test(out)) groups.control += ch
  }

  it('역슬래시 15자, 제어 이스케이프 5자, \\x 17자, 그대로 91자다', () => {
    expect(groups.backslash).toBe(r`$()*+./?[\]^{|}`)
    expect(groups.control).toBe('\t\n\v\f\r')
    // 공백과 문장 부호 16자
    expect(groups.hex).toBe(' !"#%&\',-:;<=>@`~')
    expect(groups.same).toHaveLength(91)
    expect(groups.same.replace(/[0-9A-Za-z_]/g, '')).toHaveLength(28)
    expect(Object.values(groups).join('')).toHaveLength(128)
  })
})

// --- 확인용 코드 -----------------------------------------------------------------------------------

// [식, 결과]. 오류면 이름이다.
const PROBES: [string, unknown][] = [
  [r`RegExp.escape('C++')`, r`\x43\+\+`],
  [r`RegExp.escape('')`, ''],
  [r`RegExp.escape('$&')`, r`\$\x26`],
  [r`RegExp.escape.length`, 1],
  [r`new RegExp('a(b')`, 'SyntaxError'],
  [r`new RegExp(RegExp.escape('a(b')).test('a(b')`, true],
  [r`new RegExp(RegExp.escape('a'), 'i').test('A')`, true],
  [r`new RegExp('\\0' + '1').test('\x01')`, true],
  [r`new RegExp('\\0' + RegExp.escape('1')).test('\x001')`, true],
  [r`new RegExp('\\c' + 'A').test('\x01')`, true],
  [r`new RegExp('\\c' + RegExp.escape('A')).test('\\cA')`, true],
  [r`new RegExp('(a)\\1' + '0', 'u')`, 'SyntaxError'],
  [r`new RegExp('(a)\\1' + '0').test('a\x08')`, true],
  [r`new RegExp('^\\x310$').test('10')`, true],
  [r`new RegExp('\\-', 'v')`, 'SyntaxError'],
  [r`new RegExp('[\\-]', 'u').test('-')`, true],
  [r`new RegExp('[\\-]', 'v').test('-')`, true],
  [r`new RegExp('[\\,]', 'u')`, 'SyntaxError'],
  [r`new RegExp('(a)\\1' + 'b').test('aab')`, true],
  [r`new RegExp('\\c' + RegExp.escape('A')).test('A')`, false],
  [r`new RegExp(RegExp.escape('a.b'), 'i').test('A.B')`, true],
  [r`RegExp.escape(RegExp.escape('한글'))`, '한글'],
  [r`new RegExp(RegExp.escape(RegExp.escape('ab'))).test('ab')`, false],
  [r`'x'.replace(/(x)/, RegExp.escape('$1'))`, r`\x`],
  [r`new RegExp('[a-' + RegExp.escape('z') + ']').test('m')`, true],
  [r`new RegExp('[' + RegExp.escape('a-z') + ']').test('m')`, false],
  [r`new RegExp('\\' + RegExp.escape('a')).test('a')`, false],
  [r`new RegExp('\\ ', 'u')`, 'SyntaxError'],
  [r`new RegExp('\\,', 'u')`, 'SyntaxError'],
  [r`new RegExp('[&&]', 'v')`, 'SyntaxError'],
  [r`new RegExp('[' + RegExp.escape('&&') + ']', 'v').test('&')`, true],
  [r`new RegExp('^' + RegExp.escape('😀') + '{2}$').test('😀😀')`, false],
  [r`new RegExp('^' + RegExp.escape('😀') + '{2}$', 'u').test('😀😀')`, true],
  [r`new RegExp('\\b' + RegExp.escape('C++') + '\\b').test('C++ 언어')`, false],
  [r`RegExp.escape()`, 'TypeError'],
  [r`RegExp.escape(new String('a'))`, 'TypeError'],
  [r`RegExp.escape(Symbol())`, 'TypeError'],
  [r`'가격 $1.50'.replace(new RegExp(RegExp.escape('$1.50')), () => '$&')`, '가격 $&'],
  [r`new RegExp('(a)\\1' + '0'.replace(/[.*+?^${'$'}{}()|[\]\\]/g, '\\$&')).test('aa0')`, false],
]

describe('확인용 코드', () => {
  it.each(PROBES)('%s', (code, value) => {
    expect(evalOrName(code)).toEqual(value)
  })
})

// --- 본문 설명 값 -----------------------------------------------------------------------------------

describe('본문 설명 값', () => {
  const val = (code: string) => evalOrName(code)
  const str = (code: string) => String(val(code))
  const has = (...sentences: string[]) => {
    for (const sentence of sentences) expect(mdx).toContain(sentence)
  }
  const code = (s: string) => `\`${s}\``

  it('실행 결과를 넣어 조립한 문장이 본문에 있다', () => {
    const axb = r`new RegExp('a.b').test('axb')`
    const paren = r`new RegExp(RegExp.escape('a(b')).test('a(b')`
    const backslash = r`new RegExp('\\' + RegExp.escape('a')).test('a')`
    const range = r`new RegExp('[a-' + RegExp.escape('z') + ']').test('m')`
    const whole = r`new RegExp('[' + RegExp.escape('a-z') + ']').test('m')`
    const emoji = r`new RegExp('^' + RegExp.escape('😀') + '{2}$').test('😀😀')`
    const word = r`new RegExp('\\b' + RegExp.escape('C++') + '\\b').test('C++ 언어')`
    const price = r`'가격 $1.50'.replace(new RegExp(RegExp.escape('$1.50')), () => '$&')`
    const dollar = r`'x'.replace(/(x)/, RegExp.escape('$1'))`
    has(
      `${code(axb)}는 ${code(str(axb))}입니다`,
      `${code("RegExp.escape('a.b')")}의 결과는 ${code(str("RegExp.escape('a.b')"))}입니다`,
      `${code("RegExp.escape('C++')")}의 결과는 ${code(str("RegExp.escape('C++')"))}입니다`,
      `짝이 없는 ${code("new RegExp('a(b')")}는 ${str("new RegExp('a(b')")}입니다`,
      `${code(paren)}는 ${code(str(paren))}입니다`,
      `${code(backslash)}는 ${code(str(backslash))}입니다`,
      `${code(range)}은 ${code(str(range))}입니다`,
      `${code(whole)}은 ${code(str(whole))}입니다`,
      `${code(emoji)}는 ${code(str(emoji))}이고, 같은 식에 ${code("'u'")}를 넘기면 ${code(
        str(emoji.replace("{2}$')", () => "{2}$', 'u')")),
      )}입니다`,
      `${code(word)}는 ${code(str(word))}입니다`,
      `${code("RegExp.escape('$1')")}은 ${code(str("RegExp.escape('$1')"))}이라 ${code(dollar)}의 결과는 ${code(str(dollar))}입니다`,
      `${code(price)}의 결과는 ${code(str(price))}입니다`,
      `${code("RegExp.escape('10')")}의 결과 ${code(str("RegExp.escape('10')"))}은`,
      `${code("RegExp.escape('A')")}인 ${code(str("RegExp.escape('A')"))}을 붙이면`,
    )
  })

  it('매치한다고 적은 문장의 식이 실제로 매치한다', () => {
    const cases: [string, string][] = [
      [r`new RegExp(RegExp.escape('a.b'), 'i').test('A.B')`, r`${'`'}'A.B'${'`'}에도 매치합니다`],
      [r`new RegExp('[\\-]', 'u').test('-')`, r`${'`'}[\-]${'`'}가 ${'`'}-${'`'}에 매치합니다`],
      [r`new RegExp('\\c' + 'A').test('\x01')`, '제어 문자 U+0001에 매치합니다'],
      [r`new RegExp('\\c' + RegExp.escape('A')).test('\\cA')`, r`글자 ${'`'}\cA${'`'}(역슬래시`],
      [
        r`new RegExp('(a)\\1' + 'b').test('aab')`,
        r`${'`'}(a)\1b${'`'}는 ${'`'}'aab'${'`'}에 매치합니다`,
      ],
      [r`new RegExp('^\\x310$').test('10')`, r`${'`'}10${'`'}에 매치합니다`],
      [
        r`new RegExp('\\0' + RegExp.escape('1')).test('\x001')`,
        r`U+0000 뒤에 글자 ${'`'}1${'`'}이 오는`,
      ],
    ]
    for (const [probe, sentence] of cases) {
      expect(val(probe), probe).toBe(true)
      has(sentence)
    }
  })

  it('오류와 두 번 부르기의 설명이 실행과 같다', () => {
    for (const arg of ['5', 'null', "new String('a')", 'Symbol()', ''])
      expect(val(`RegExp.escape(${arg})`), arg).toBe('TypeError')
    has(
      'TypeError를 던집니다',
      r`${'`'}5${'`'}, ${'`'}null${'`'}, ${'`'}new String('a')${'`'}, 심벌, 인수를 생략한 호출`,
    )
    for (const s of ['한글', '_a', '']) expect(esc(esc(s)), s).toBe(esc(s))
    has(r`(${'`'}'한글'${'`'}, ${'`'}'_a'${'`'}, ${'`'}''${'`'})은 두 번 불러도 결과가 같습니다`)
    has(`${code("'+-9'")}를`, 'U+002B', 'U+0039')
    expect(['+', '9'].map((c) => c.charCodeAt(0))).toEqual([0x2b, 0x39])
  })

  it('"글자마다 정해진 표기로 바꾼다"의 글자 목록이 ASCII 분류와 같다', () => {
    const bullets = principle.split('\n').filter((l) => l.startsWith('- '))
    const spans = (line: string) =>
      [...line.matchAll(/`` (`) ``|`([^`]+)`/g)].map((m) => m[1] ?? m[2])
    const ascii = Array.from({ length: 128 }, (_, i) => String.fromCharCode(i))
    const outputs = ascii.map((c) => esc('_' + c).slice(1))
    const where = (keep: (c: string, out: string) => boolean) =>
      ascii.filter((c, i) => keep(c, outputs[i])).sort()
    // 문법 문자와 /
    expect(spans(bullets[0]).sort()).toEqual(where((c, o) => o === `\\${c}`))
    // 제어 이스케이프
    expect(spans(bullets[1])).toEqual(
      ['\t', '\n', '\v', '\f', '\r'].map((c) => esc('_' + c).slice(1)),
    )
    // 문장 부호(공백은 따로 적는다)
    expect(
      spans(bullets[2])
        .filter((s) => s.length === 1)
        .sort(),
    ).toEqual(where((c, o) => c !== ' ' && o.startsWith('\\x')))
  })

  it('문자열로 적은 \\1은 패턴에서 1번 그룹의 역참조다', () => {
    const made = r`new RegExp('(a)' + '\\1')`
    expect(val(`${made}.test('aa')`)).toBe(true)
    expect(val(`${made}.test('ab')`)).toBe(false)
    has(`${code(made)}의 ${code(r`\1`)}은 1번 그룹의 역참조입니다`)
  })

  it('u·v에서 클래스 밖 역슬래시를 붙일 수 있는 ASCII 문장 부호는 문법 문자와 /뿐이다', () => {
    const punctuation = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).filter(
      (c) => !/[0-9A-Za-z]/.test(c),
    )
    const syntax = punctuation.filter((c) => esc('_' + c) === `_\\${c}`)
    expect(syntax).toHaveLength(15)
    for (const flags of ['u', 'v']) {
      const allowed = punctuation.filter((c) => {
        try {
          new RegExp(`\\${c}`, flags)
          return true
        } catch {
          return false
        }
      })
      expect(allowed, flags).toEqual(syntax)
    }
    has('문장 부호는 문법 문자와 `/`뿐이기 때문입니다')
    expect(val(r`new RegExp(RegExp.escape('-'), 'u').test('-')`)).toBe(true)
    has(`${code(str("RegExp.escape('-')"))}는 ${code('u')}가 있어도 패턴을 만들 수 있습니다`)
  })

  it('앞의 역슬래시와 짝이 되는 것은 결과가 역슬래시로 시작할 때다', () => {
    expect(esc('a').startsWith('\\')).toBe(true)
    expect(val(r`new RegExp('\\' + RegExp.escape('a')).test('a')`)).toBe(false)
    // 두 역슬래시는 글자 \ 하나로 읽히고 뒤의 x61은 그대로 글자다
    expect(val(r`new RegExp('\\' + RegExp.escape('a')).test('\\x61')`)).toBe(true)
    expect(esc('_a').startsWith('\\')).toBe(false)
    expect(val(r`new RegExp('\\' + RegExp.escape('_a')).test('_a')`)).toBe(true)
    has('결과도 역슬래시로 시작하면, 두 역슬래시가 짝이 되어 글자 `\\`로 읽힙니다')
  })

  it('replace: 바뀐 글자가 있으면 역슬래시가 남고 $1은 그 그룹이 있을 때 해석되며 $&는 해석되지 않는다', () => {
    expect(val(r`'x'.replace('x', RegExp.escape('_'))`)).toBe('_')
    for (const s of ['.', '$1', '$&', 'a'])
      expect(str(`'x'.replace(/(x)/, RegExp.escape('${s}'))`), s).toContain('\\')
    expect(val(r`'x'.replace(/(x)/, RegExp.escape('$1'))`)).toBe(r`\x`)
    // 그 번호의 캡처 그룹이 없으면 해석되지 않는다.
    expect(val(r`'x'.replace(/x/, RegExp.escape('$1'))`)).toBe(esc('$1'))
    expect(val(r`'x'.replace('x', RegExp.escape('$&'))`)).toBe(esc('$&'))
    has(
      `바뀐 글자가 있으면 ${code('replace')}가 돌려주는 문자열에 역슬래시가 남습니다`,
      `찾는 정규식에 캡처 그룹이 있으면 ${code('$1')}처럼 그 번호를 쓴 표기는 여전히 해석됩니다`,
    )
  })

  it('(a)\\1 뒤에 그냥 붙인 0은 U+0008이 되어 aa0에 매치하지 않는다', () => {
    const joined = r`new RegExp('(a)\\1' + '0')`
    expect(val(`${joined}.test('aa0')`)).toBe(false)
    expect(val(`${joined}.test('a\\x08')`)).toBe(true)
    has(
      `${code(r`\10`)}이 U+0008 글자를 뜻하는 8진수 이스케이프로 읽혀 ${code("'aa0'")}에 매치하지 않습니다`,
    )
  })

  it('번호 표기는 U+00FF 이하면 \\x 두 자리, 넘으면 \\u 네 자리다', () => {
    expect(esc('_\u00a0').slice(1)).toBe(r`\xa0`)
    expect(esc('_\u1680').slice(1)).toBe(r`\u1680`)
    expect(esc('_\u00ff').slice(1)).toBe('\u00ff')
    has(r`U+00FF 이하면 ${'`'}\x${'`'}와 16진수 두 자리, 넘으면 ${'`'}\u${'`'}와 네 자리입니다`)
  })

  it('직접 만든 함수로 바꾼 0을 (a)\\1 뒤에 붙이면 매치하지 않는다', () => {
    const line = src(4).split('\n')[1]
    const byHand = val(`${line}\nescapeByHand('0')`)
    expect(byHand).toBe('0')
    const pattern = `${line}\nnew RegExp('(a)\\\\1' + escapeByHand('0')).test('aa0')`
    expect(val(pattern)).toBe(false)
    has(
      `${code(r`(a)\1`)} 뒤에 이 함수로 바꾼 ${code(`'${String(byHand)}'`)}을 붙이면 여전히 ${code(r`\10`)}이 되어 ${code("'aa0'")}에 매치하지 않습니다`,
    )
  })

  it('예제 5의 설명에 적은 패턴이 bare·grouped의 source다', () => {
    const [bare, grouped] = (
      runInNewContext(`${src(5)}\n;[bare.source, grouped.source]`, {
        console: { log: () => {} },
      }) as string[]
    ).map((source) => source.replace(/^\^/, '').replace(/\$$/, ''))
    has(
      `${code('bare')}는 ${code(bare)}이므로`,
      `${code('grouped')}는 ${code(grouped)}라`,
      `${code("RegExp.escape('ab')")}의 결과 ${code(str("RegExp.escape('ab')"))} 뒤에`,
    )
  })

  it('예제 4의 설명에 적은 찾은 글자가 출력과 같다', () => {
    const picked = src(4).match(/const picked = '([^']*)'/)![1]
    const target = src(4).match(/String\('([^']*)'\.match/)![1]
    const found = (line: number) => expectedOf(4)[line].split(' ').at(-1)!.split(',')
    expect(found(0)).toEqual([...target])
    has(`${code(picked)}가 범위라 ${code(target)}의 모든 글자를 찾습니다`)

    const chars = [...picked]
    expect(found(2)).toEqual([...target].filter((c) => chars.includes(c)))
    const missing = [...new Set(target)].filter((c) => !found(2).includes(c))
    expect(missing).toEqual(['1'])
    has(
      `${code(esc(picked))}는 ${chars.map(code).join(', ')}만 찾으므로 ${code(missing[0])}이 빠집니다`,
    )
  })

  it('영문자와 숫자는 맨 앞 한 글자일 때만 바뀐다', () => {
    const alnum = Array.from({ length: 128 }, (_, i) => String.fromCharCode(i)).filter((c) =>
      /[0-9A-Za-z]/.test(c),
    )
    expect(alnum).toHaveLength(62)
    for (const c of alnum) {
      expect(esc(c), c).not.toBe(c)
      expect(esc(`_${c}`), c).toBe(`_${c}`)
    }
    expect(quizzes[1].explanation).toContain('영문자와 숫자는 맨 앞 한 글자일 때만 바뀝니다')
  })

  it('\\01, \\c\\x41, (a)\\10은 플래그가 없을 때만 만들어지고 u·v에서는 SyntaxError다', () => {
    const zeroOne = r`'\\0' + '1'`
    const control = r`'\\c' + RegExp.escape('A')`
    const ten = r`'(a)\\1' + '0'`
    for (const pattern of [zeroOne, control, ten]) {
      expect(val(`new RegExp(${pattern})`), pattern).not.toBe('SyntaxError')
      for (const flags of ['u', 'v'])
        expect(val(`new RegExp(${pattern}, '${flags}')`), `${pattern} ${flags}`).toBe('SyntaxError')
    }
    expect(val(`new RegExp(${zeroOne}).test('\\x01')`)).toBe(true)
    expect(val(`new RegExp(${control}).test('\\\\cA')`)).toBe(true)
    expect(val(`new RegExp(${control}).test('A')`)).toBe(false)
    for (const flags of ['', 'u', 'v'])
      expect(
        val(`new RegExp('\\\\0' + RegExp.escape('1'), '${flags}').test('\\x001')`),
        flags,
      ).toBe(true)
    has(
      `${code('u')}나 ${code('v')} 플래그가 있으면 SyntaxError입니다. ${code(r`\0`)} 뒤에`,
      `${code(r`\01`)}도 부록 B 문법에 기대는 표기입니다. ${code('u')}나 ${code('v')} 플래그가 없으면 U+0001 글자 하나가 되고, 있으면 SyntaxError입니다`,
      `${code(`\\c${str("RegExp.escape('A')")}`)}도 부록 B 문법에 기댑니다`,
      `글자 ${code(r`\cA`)}(역슬래시, ${code('c')}, ${code('A')})에 매치합니다. ${code('u')}나 ${code('v')} 플래그가 있으면 SyntaxError입니다`,
    )
  })

  it('빈 문자열은 수량자 앞에서는 묶어야 하고 클래스에 넣으면 아무것에도 매치하지 않는다', () => {
    const bare = r`new RegExp('^' + RegExp.escape('') + '+$')`
    const grouped = r`new RegExp('^(?:' + RegExp.escape('') + ')+$')`
    expect(esc('')).toBe('')
    expect(val(bare)).toBe('SyntaxError')
    expect(val(grouped)).not.toBe('SyntaxError')
    // 앞에 항목이 있으면 오류 없이 그 항목에 붙고, 묶으면 붙지 않는다.
    const joined = r`new RegExp('^ab' + RegExp.escape('') + '+$').test('abb')`
    expect(val(joined)).toBe(true)
    expect(val(joined.replace("RegExp.escape('')", "'(?:' + RegExp.escape('') + ')'"))).toBe(false)
    has(
      `${code(joined)}는 ${code('+')}가 앞 패턴의 ${code('b')}에 붙어 ${code(str(joined))}입니다`,
      `${code('^')}처럼 수량자를 받지 못하는 것이면 ${code(bare)}처럼 ${str(bare)}입니다`,
      `묶으면 수량자가 앞 항목에 붙지 않고, ${code(grouped)}도 만들 수 있습니다`,
    )

    for (const flags of ['', 'u', 'v'])
      for (const input of ["''", "'a'", r`'\n'`, "'😀'"])
        expect(
          val(`new RegExp('[' + RegExp.escape('') + ']', '${flags}').test(${input})`),
          `${flags} ${input}`,
        ).toBe(false)
    has(`빈 문자열이면 ${code('[]')}가 되어 어떤 글자에도 매치하지 않습니다`)
  })

  it('클래스에 넣은 이모지는 u·v가 없으면 앞쪽 코드 유닛이 같은 다른 이모지에 매치한다', () => {
    const made = r`new RegExp('[' + RegExp.escape('😀') + ']').test('😂')`
    const unicode = made.replace("']')", "']', 'u')")
    expect(unicode).not.toBe(made)
    const units = ['😀', '😂'].map((c) => c.charCodeAt(0).toString(16).toUpperCase())
    expect(units[0]).toBe(units[1])
    has(
      `${code(made)}는 두 글자의 앞쪽 코드 유닛이 U+${units[0]}로 같아서 ${code(str(made))}이고, 같은 식에 ${code("'u'")}를 넘기면 ${code(str(unicode))}입니다`,
    )
  })

  it('v의 [a&&b]는 교집합이고 바꾼 결과를 넣으면 세 글자에 매치한다', () => {
    const literal = r`new RegExp('[a&&b]', 'v').test('a')`
    expect(val(literal)).toBe(false)
    const result = str("RegExp.escape('a&&b')")
    const inClass = (ch: string) =>
      val(`new RegExp('[' + RegExp.escape('a&&b') + ']', 'v').test('${ch}')`)
    expect(['a', '&', 'b', 'c'].map(inClass)).toEqual([true, true, true, false])
    has(
      `${code('[a&&b]')}의 ${code('&&')}는 교집합이라 ${code("'a'")}에 매치하지 않습니다`,
      `${code("RegExp.escape('a&&b')")}의 결과 ${code(result)}를`,
      `${code('v')} 플래그가 있어도 ${code('a')}, ${code('&')}, ${code('b')}에 매치합니다`,
    )
  })

  it('요약이 \\x로 바꾼다고 한 것은 스페이스(U+0020)와 하이픈이다', () => {
    expect(concept.summary).toContain('스페이스와 하이픈도 \\x로 바꿉니다')
    expect(esc('_ ').slice(1)).toBe(r`\x20`)
    expect(esc('_-').slice(1)).toBe(r`\x2d`)
    // 다른 공백은 \x가 아닐 수 있다
    expect(esc('_\u3000').slice(1)).toBe(r`\u3000`)
    expect(esc('_\t').slice(1)).toBe(r`\t`)
  })

  it('인용 아래에서 string이 넘긴 문자열의 매개변수 이름이라고 푼다', () => {
    expect(mdx.match(/^> .*$/m)![0]).toContain('still match string rather than')
    has(
      `인용의 ${code('string')}은 ${code('RegExp.escape')}에 넘긴 문자열을 가리키는 매개변수 이름입니다`,
    )
  })

  it('"N행의 함수"가 가리키는 행에 그 함수가 있다', () => {
    expect([...mdx.matchAll(/(\d+)행의 함수/g)].map((m) => m[1])).toEqual(['2'])
    expect(src(4).split('\n')[1]).toMatch(/^const escapeByHand = \(text\) => text\.replace\(/)
    expect(section(4)).toContain('2행의 함수 `escapeByHand`')
  })
})

// --- 줄 번호 ----------------------------------------------------------------------------------------

describe('줄 번호', () => {
  it('"출력 N번째 줄은 M행"의 M행이 그 줄을 찍은 console.log 행이다', () => {
    for (const n of NUMBERS) {
      // 예제마다 console.log 한 번이 출력 한 줄이다
      const logRows = src(n)
        .split('\n')
        .flatMap((line, i) => (line.startsWith('console.log(') ? [i + 1] : []))
      expect(logRows, `예제 ${n}`).toHaveLength(expectedOf(n).length)
      const said = [...section(n).matchAll(/출력 (\d+)번째 줄은 (\d+)행/g)]
      expect(said.length, `예제 ${n}`).toBeGreaterThan(0)
      for (const [text, line, row] of said) {
        expect(Number(row), `예제 ${n}: ${text}`).toBe(logRows[Number(line) - 1])
      }
    }
  })

  it('"N행" 표기는 결과와 이유의 예제별 절에만 있고 예제 안의 행을 가리킨다', () => {
    let outside = mdx
    for (const n of NUMBERS) {
      for (const [, row] of section(n).matchAll(/(\d+)행/g))
        expect(Number(row), `예제 ${n}`).toBeLessThanOrEqual(src(n).trimEnd().split('\n').length)
      outside = outside.replace(section(n), '')
    }
    expect(outside.replace(/"N행"/g, '')).not.toMatch(/\d+행/)
  })
})

// --- 문구·인용 --------------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('Callout과 퀴즈 밖에 정한 금지 표현이 없다', () => {
    const body = mdx
      .replace(/<Callout\b[\s\S]*?<\/Callout>/g, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
    for (const t of [body, concept.title, concept.summary, ...concept.simplifications])
      for (const bad of [/어디에 붙여도/, /그 글자만 찾/, /흔히/]) expect(t).not.toMatch(bad)
  })

  it('명세 인용이 NOTE의 첫 문장 하나다', () => {
    expect(mdx.match(/^> .*$/gm)).toEqual([
      r`> ${'`'}Escaping a leading digit ensures that output corresponds with pattern text which may be used after a \0 character escape or a DecimalEscape such as \1 and still match string rather than be interpreted as an extension of the preceding escape sequence.${'`'}`,
    ])
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타와 연결', () => {
  it('slug·order·category·summary 길이가 정한 값이고 제목·요약·태그에 "객체"가 없다', () => {
    expect(concept.slug).toBe('regexp-escape')
    expect(concept.order).toBe(298)
    expect(concept.category).toBe('objects')
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    for (const s of concept.goals) expect(s).not.toContain('`')
  })

  it('related 7개가 정한 값이고 본문 링크와 같다', () => {
    expect(concept.related).toEqual([
      'regexp-capture-groups',
      'regexp-flags',
      'regexp-word-boundary',
      'string-escapes',
      'string-replace-split',
      'match-all',
      'error-handling',
    ])
    const linked = [...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1])
    expect([...new Set(linked)].sort()).toEqual([...concept.related].sort())
  })

  it('match-all의 본문과 related가 이 페이지를 가리킨다', () => {
    expect(readIn('..', 'match-all', 'content.mdx')).toContain('](/concepts/regexp-escape)')
    expect(matchAllConcept.related).toContain('regexp-escape')
  })
})
