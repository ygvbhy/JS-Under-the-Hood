import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createContext, runInContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as classAccessors } from '../class-accessors/meta'
import { concept as classBasics } from '../class-basics/meta'
import { concept as staticPrivateInheritance } from '../static-private-inheritance/meta'
import { concept } from './meta'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// console.log( 호출마다 괄호 깊이 0의 쉼표로 나눈 최상위 인수 목록(문자열·템플릿 안은 건너뛴다)
function topLevelArgs(code: string): string[][] {
  const calls: string[][] = []
  let from = 0
  for (;;) {
    const at = code.indexOf('console.log(', from)
    if (at < 0) break
    let i = at + 'console.log('.length
    let depth = 0
    let current = ''
    const args: string[] = []
    for (; i < code.length; i++) {
      const ch = code[i]
      if (ch === "'" || ch === '"' || ch === '`') {
        let j = i + 1
        while (code[j] !== ch) j += code[j] === '\\' ? 2 : 1
        current += code.slice(i, j + 1)
        i = j
        continue
      }
      if (ch === '(' || ch === '[' || ch === '{') depth++
      if (ch === ')' || ch === ']' || ch === '}') {
        if (depth === 0) break
        depth--
      }
      if (ch === ',' && depth === 0) {
        args.push(current)
        current = ''
        continue
      }
      current += ch
    }
    args.push(current)
    calls.push(args.map((a) => a.trim()))
    from = i
  }
  return calls
}

// 예제를 실행하면서 console.log의 최상위 인수 값을 그대로 모은다.
function loggedValues(code: string): unknown[][] {
  const calls: unknown[][] = []
  const ctx = createContext({ console: { log: (...a: unknown[]) => calls.push(a) } })
  runInContext(code, ctx)
  return calls
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'definition-order',
      'static-after-keys',
      'value-per-new',
      'class-name-tdz',
      'object-key-shadow',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('console.log의 최상위 인수 중 -0으로 평가되는 것이 없다', () => {
    // 탐지기 자체 확인
    expect(topLevelArgs('console.log(-0, Object.is(1, -0), [0, 1], "a,b")')).toEqual([
      ['-0', 'Object.is(1, -0)', '[0, 1]', '"a,b"'],
    ])
    expect(loggedValues('var x = -0; console.log(x, 1)')[0].some((v) => Object.is(v, -0))).toBe(
      true,
    )
    for (const e of concept.examples) {
      const calls = loggedValues(readExample(e.file))
      expect(calls.length, e.file).toBeGreaterThan(0)
      for (const args of calls) {
        for (const v of args) expect(Object.is(v, -0), e.file).toBe(false)
      }
      // 글자 수준에서도 -0이 최상위 인수로 직접 오지 않는다.
      for (const args of topLevelArgs(readExample(e.file))) expect(args, e.file).not.toContain('-0')
    }
  })

  it('예제 파일에 for·while·=>·**·.join(이 없다', () => {
    // 예제는 함수 선언을 쓰므로 function은 검사하지 않는다.
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toMatch(/\b(for|while)\b/)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toContain('**')
      expect(code, e.file).not.toContain('.join(')
    }
  })
})

describe('독자용 본문에 eval이 없다', () => {
  // 모델 4A의 간접 eval은 이 테스트 파일 안에서만 쓰인다. meta.references의 URL은 검사하지 않는다.
  it('content.mdx와 simplifications에 eval이 없다', () => {
    expect(mdx).not.toMatch(/\beval\b/i)
    for (const s of concept.simplifications) expect(s).not.toMatch(/\beval\b/i)
  })
})

describe("실행 결과와 'use strict'; 접두", () => {
  it.each(NUMBERS)('예제 %i: expectedOutput과 같고 접두를 붙여도 같다', (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Sub = [string, string, number]
type Model = { id: string; helper?: string; subs: Sub[]; output: string[] }

const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: 'A 키를 new마다',
      subs: [
        [
          '  [key(1)] = val(1);\n',
          '  constructor() { this[key(1)] = val(1); this[key(4)] = val(4); }\n',
          1,
        ],
        ['  [key(4)] = val(4);\n', '', 1],
      ],
      output: [
        '["key2","key3","val3"]',
        '["key1","val1","key4","val4","key1","val1","key4","val4"]',
        '["k1","k4"] ["constructor","k2"] ["k3"]',
      ],
    },
    {
      id: 'B static은 그 자리에서 값까지',
      subs: [['static [key(3)] = val(3);', "static [(key(3), val(3), 'k3')] = 3;", 1]],
      output: [
        '["key1","key2","key3","val3","key4"]',
        '["val1","val4","val1","val4"]',
        '["k1","k4"] ["constructor","k2"] ["k3"]',
      ],
    },
    {
      id: 'C 메서드 키가 먼저',
      subs: [
        ['  [key(1)] = val(1);\n  [key(2)]() {}\n', '  [key(2)]() {}\n  [key(1)] = val(1);\n', 1],
      ],
      output: [
        '["key2","key1","key3","key4","val3"]',
        '["val1","val4","val1","val4"]',
        '["k1","k4"] ["constructor","k2"] ["k3"]',
      ],
    },
  ],
  2: [
    {
      id: 'A static 요소는 모두 그 자리에서',
      subs: [
        ['static [key(1)] = val(1);', "static [(key(1), val(1), 'k1')] = 1;", 1],
        ["static { log.push('block'); }", "static [(log.push('block'), 'b0')] = 0;", 1],
        ['static [key(2)] = val(2);', "static [(key(2), val(2), 'k2')] = 2;", 1],
      ],
      output: ['["key1","val1","block","key2","val2","key3"]', 'g g 0'],
    },
    {
      id: 'B 접근자 키는 읽을 때마다',
      subs: [['get [key(3)]() {', 'get k3() { key(3);', 1]],
      output: ['["key1","key2","val1","block","val2"]', 'g g 2'],
    },
    {
      id: 'C 블록은 static 필드 뒤',
      subs: [
        ["  static { log.push('block'); }\n", '', 1],
        [
          '  static [key(2)] = val(2);\n',
          "  static [key(2)] = val(2);\n  static { log.push('block'); }\n",
          1,
        ],
      ],
      output: ['["key1","key2","key3","val1","val2","block"]', 'g g 0'],
    },
  ],
  3: [
    {
      id: 'A 키를 new마다',
      subs: [
        [
          "  ['id' + n] = next();\n  b = next();\n",
          "  constructor() { this['id' + n] = next(); this.b = next(); }\n",
          1,
        ],
      ],
      output: ['["id0","b"] ["id2","b"]', '1 2 undefined 4'],
    },
    {
      id: 'B 값도 정의할 때 한 번',
      helper: 'var V1, V2;',
      subs: [
        ["['id' + n] = next();", "['id' + n + (V1 = next(), '')] = V1;", 1],
        ['b = next();', "[(V2 = next(), 'b')] = V2;", 1],
      ],
      output: ['["id0","b"] ["id0","b"]', '1 2 1 2'],
    },
  ],
  4: [
    {
      id: 'A 키에서는 안쪽 이름이 안 보인다',
      subs: [['class Name { [Name]() {} }', "class Name { [(0, eval)('Name')]() {} }", 1]],
      output: ['ok', 'function function'],
    },
    {
      id: 'C 초기화 식도 정의할 때',
      subs: [
        [
          'label = typeof Self; static tag = typeof Self;',
          'label = 1; static tag = 1; [typeof Self] = 2;',
          1,
        ],
      ],
      output: ['ReferenceError', 'ReferenceError'],
    },
  ],
  5: [
    {
      id: 'A 객체 키는 new마다 변환',
      subs: [
        [
          "  [k]() { return 'method'; }\n",
          "  constructor() { String(k); }\n  m() { return 'method'; }\n",
          1,
        ],
      ],
      output: ['0', '2 function', 'string true'],
    },
    {
      id: 'B 나중에 쓴 메서드가 이긴다',
      subs: [["  m = 'field';\n", '', 1]],
      output: ['1', '1 function', 'function false'],
    },
    {
      id: 'C 객체 키는 [object Object]',
      subs: [['[k]()', "['[object Object]']()", 1]],
      output: ['0', '0 undefined', 'string true'],
    },
  ],
}

function runModel(n: number, m: Model): string[] {
  let code = src(n)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count)
  if (m.helper) code = m.helper + ' ' + code
  return runExample(code)
}

// 모델마다 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['××○', '×○○', '×○○'],
  2: ['×○', '××', '×○'],
  3: ['××', '○×'],
  4: ['×○', '○×'],
  5: ['××○', '○○×', '××○'],
}

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델의 출력과 정답과의 줄별 일치 행렬', (n) => {
    expect(MODELS[n]).toHaveLength(n === 3 || n === 4 ? 2 : 3)
    const matrix = MODELS[n].map((m) => {
      const out = runModel(n, m)
      expect(out, m.id).toEqual(m.output)
      return out.map((line, i) => (line === expectedOf(n)[i] ? '○' : '×')).join('')
    })
    expect(matrix).toEqual(SAME_AS_ANSWER[n])
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
  const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  return { block: body, choices, answer, example }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 5개 있다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = n === 3 || n === 4 ? 3 : 4
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].map((m) => m.output.join(' / '))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('정리표', () => {
  it('행이 5개이고 첫 칸이 요소 순서와 같다', () => {
    const rows = tableBody(mdx, ['요소', '키를 평가하는 때', '값·본문을 실행하는 때', '생기는 곳'])
    expect(rows.map((r) => r[0])).toEqual([
      '인스턴스 필드',
      '메서드',
      '접근자(get)',
      'static 필드',
      'static 블록',
    ])
  })
})

describe('결과 표', () => {
  it('행이 5개이고 결과 칸이 expectedOutput과 같다', () => {
    const rows = tableBody(mdx, ['예제', '결과'])
    expect(rows).toHaveLength(5)
    rows.forEach((r, i) => {
      expect(r[0].startsWith(`예제 ${i + 1}`), r[0]).toBe(true)
      expect(r[1]).toBe(answerText(i + 1))
    })
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'class-computed-keys',
    )
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('related에 연관 개념 11개가 있다', () => {
    for (const slug of [
      'class-basics',
      'class-inheritance',
      'class-accessors',
      'static-private-inheritance',
      'property-keys',
      'tdz',
      'to-primitive',
      'symbol',
      'error-handling',
      'default-parameters',
      'class-field-arrow-functions',
    ]) {
      expect(concept.related).toContain(slug)
    }
  })
})

describe('연결', () => {
  it('class-basics: simplifications에 문장이 있고 related에 slug가 있다', () => {
    expect(
      classBasics.simplifications.some((s) =>
        s.includes(
          '기반 클래스 필드의 초기화 시점과 계산된 메서드 이름은 클래스의 계산된 키 개념에서, 파생 클래스 필드의 초기화 순서는 클래스 상속과 super 개념에서 다룹니다.',
        ),
      ),
    ).toBe(true)
    expect(classBasics.related).toContain('class-computed-keys')
  })

  it('class-accessors: simplifications에 문장이 있고 related에 slug가 있다', () => {
    expect(
      classAccessors.simplifications.some((s) =>
        s.includes('계산된 이름의 접근자(`get [key]()`)는 클래스의 계산된 키 개념에서 다룹니다.'),
      ),
    ).toBe(true)
    expect(classAccessors.related).toContain('class-computed-keys')
  })

  it('static-private-inheritance: simplifications에 문장이 있고 related에 slug가 있다', () => {
    expect(
      staticPrivateInheritance.simplifications.some((s) =>
        s.includes('계산된 이름은 클래스의 계산된 키 개념에서 다루고'),
      ),
    ).toBe(true)
    expect(staticPrivateInheritance.related).toContain('class-computed-keys')
  })
})
