import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { runExample } from '../../../tests/helpers/run-example'
import { concept } from './meta'
import { resultRows, summaryRows } from './tables'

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

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'partial-assign',
      'iterator-interleave',
      'object-order',
      'target-timing',
      'throw-timing',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('제목 그대로의 코드: TypeError이고 x는 이미 1이다', () => {
    const code = `var x; var name; try { [x, null.z] = [1, 2]; } catch (e) { name = e.name; } console.log(name, x);`
    expect(runExample(code)).toEqual(['TypeError 1'])
    expect(runExample(STRICT + code)).toEqual(['TypeError 1'])
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Sub = [string, string, number]
type Model = { id: string; output: string[]; subs: Sub[] }

const substitute = (n: number, subs: Sub[]) => {
  let code = src(n)
  for (const [from, to, count] of subs) code = rep(code, from, to, count)
  return code
}

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다.
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: '1A',
      output: ['TypeError', 'old x old y'],
      subs: [
        [
          '  [x, null.z, y] = [1, 2, 3];',
          '  var t = [1, 2, 3];\n  null.z = t[1];\n  x = t[0];\n  y = t[2];',
          1,
        ],
      ],
    },
    {
      id: '1B',
      output: ['TypeError', '1 3'],
      subs: [
        ['  [x, null.z, y] = [1, 2, 3];', '  var t;\n  [x, t, y] = [1, 2, 3];\n  null.z = t;', 1],
      ],
    },
  ],
  2: [
    {
      id: '2A',
      output: ['src tgt0 tgt1 next set0=1 next set1=2 return'],
      subs: [
        [
          '[tgt(0).v, tgt(1).v] = src();',
          'var it = src();\nvar t0 = tgt(0);\nvar t1 = tgt(1);\n[t0.v, t1.v] = it;',
          1,
        ],
      ],
    },
    {
      id: '2B',
      output: ['src next next return tgt0 set0=1 tgt1 set1=2'],
      subs: [
        [
          '[tgt(0).v, tgt(1).v] = src();',
          'var t0, t1;\n[t0, t1] = src();\ntgt(0).v = t0;\ntgt(1).v = t1;',
          1,
        ],
      ],
    },
    {
      id: '2C',
      output: ['src next tgt0 set0=1 next tgt1 set1=2 return'],
      subs: [
        [
          '[tgt(0).v, tgt(1).v] = src();',
          'var it = src()[Symbol.iterator]();\nvar v0 = it.next().value;\ntgt(0).v = v0;\nvar v1 = it.next().value;\ntgt(1).v = v1;\nit.return();',
          1,
        ],
      ],
    },
  ],
  3: [
    {
      id: '3A',
      output: ['key:a get:a def get:b tgt0 set0=D tgt1 set1=B'],
      subs: [
        [
          "({ [key('a')]: tgt(0).v = def(), b: tgt(1).v = def() } = source);",
          "var t0, t1;\n({ [key('a')]: t0 = def(), b: t1 = def() } = source);\ntgt(0).v = t0;\ntgt(1).v = t1;",
          1,
        ],
      ],
    },
    {
      id: '3B',
      output: ['key:a get:a def tgt0 set0=D get:b tgt1 set1=B'],
      subs: [
        [
          "({ [key('a')]: tgt(0).v = def(), b: tgt(1).v = def() } = source);",
          "var t0, t1;\n({ [key('a')]: t0 = def() } = source);\ntgt(0).v = t0;\n({ b: t1 = def() } = source);\ntgt(1).v = t1;",
          1,
        ],
      ],
    },
  ],
  4: [
    {
      id: '4A',
      output: ['["X","Y","c"] 2', '["Z","q"] 1'],
      subs: [
        [
          "[arr[i++], arr[i++]] = ['X', 'Y'];",
          "var i0 = i++;\nvar i1 = i++;\n[arr[i0], arr[i1]] = ['X', 'Y'];",
          1,
        ],
        ["[k, list[k]] = [1, 'Z'];", "var k0 = k;\n[k, list[k0]] = [1, 'Z'];", 1],
      ],
    },
  ],
  5: [
    {
      id: '5A',
      output: ['src next return TypeError', '1'],
      subs: [['null[key()]', 'null.q[key()]', 1]],
    },
    {
      id: '5B',
      output: ['src next key return TypeError', '1'],
      subs: [['null[key()]', 'null[key()].q', 1]],
    },
  ],
}

// 모델마다 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['○×', '○×'],
  2: ['×', '×', '×'],
  3: ['×', '×'],
  4: ['○×'],
  5: ['×○', '×○'],
}

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델 출력과 정답과의 줄별 일치 행렬', (n) => {
    const matrix = MODELS[n].map((m) => {
      const code = substitute(n, m.subs)
      for (const prefix of ['', STRICT]) expect(runExample(prefix + code), m.id).toEqual(m.output)
      return expectedOf(n)
        .map((line, i) => (m.output[i] === line ? '○' : '×'))
        .join('')
    })
    expect(matrix).toEqual(SAME_AS_ANSWER[n])
  })

  it('모델이 정확히 10개이다', () => {
    expect(NUMBERS.flatMap((n) => MODELS[n].map((m) => m.id))).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '2C',
      '3A',
      '3B',
      '4A',
      '5A',
      '5B',
    ])
  })

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    MODELS[n].forEach((m, i) => {
      expect(section, m.id).toContain(`모델 ${m.id}(`)
      expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
      expect(section, m.id).toContain(`(${SAME_AS_ANSWER[n][i]})`)
    })
  })

  it('예제 4의 1번 줄은 모델 4A에서도 같아 증거가 아니라 사례라고 밝힌다', () => {
    expect(mdx).toContain('1번 줄은 이 모델에서도 같으므로 증거가 아니라 사례이고')
    expect(mdx).toContain('순서의 증거가 아니라 사례입니다')
  })

  it('모델 5B와 정답의 차이는 두 번째 next 하나다', () => {
    const answer = expectedOf(5)[0].split(' ')
    const model = MODELS[5][1].output[0].split(' ')
    const removed = [...answer]
    removed.splice(answer.lastIndexOf('next'), 1)
    expect(removed).toEqual(model)
    expect(mdx).toContain('5B와 실제 출력의 차이는 두 번째 `next` 하나뿐입니다')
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

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 5개 있고 정답 위치(0부터)가 1·2·1·0·2이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 2, 1, 0, 2])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = MODELS[n].length + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].map((m) => m.output.join(' / '))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
  })

  it('예제 2 퀴즈 선택지의 순서가 정한 대로이다(2A, 2C, 정답, 2B)', () => {
    const quiz = quizzes.find((x) => x.example === 2)!
    const byId = (id: string) => MODELS[2].find((m) => m.id === id)!.output[0]
    expect(quiz.choices).toEqual([byId('2A'), byId('2C'), expectedOf(2)[0], byId('2B')])
  })

  it('explanation 속성에는 큰따옴표가 없고 모델 이름을 모두 들며 예제 4의 JSON 출력을 쓰지 않는다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const m of MODELS[x.example]) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
    }
    expect(quizzes[3].explanation).not.toContain('["X"')
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 5개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { resultRows, summaryRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows).toHaveLength(5)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      // 본문 예제 제목과 같은 문구이다
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
    })
  })

  it('표 칸에 백틱이 없고 region·aria-label이 정한 문구이다', () => {
    for (const r of resultRows) expect(r.example + r.output).not.toContain('`')
    for (const r of summaryRows) expect(r.kind + r.order).not.toContain('`')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(mdx).toContain(
      'aria-label="평가 순서 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
  })
})

// --- 확인용 코드(기록 도우미) -----------------------------------------------------------------------

const HELPERS = `var log = [];
function tgt(i) {
  log.push('tgt' + i);
  return { set v(x) { log.push('set' + i + '=' + x); } };
}
function def() { log.push('def'); return 'D'; }
function key(name) { log.push('key:' + name); return name; }
function src(vals) {
  log.push('src');
  var n = 0;
  return {
    [Symbol.iterator]() {
      return {
        next() {
          log.push('next');
          return n < vals.length ? { value: vals[n++], done: false } : { value: undefined, done: true };
        },
        return() { log.push('return'); return {}; },
      };
    },
  };
}
`

// body를 실행하고 기록을 공백으로 이은 문자열을 돌려준다. 예외가 나면 그 이름을 기록 끝에 더한다.
function trace(body: string, prefix = ''): string {
  const code = `${prefix}${HELPERS}try {\n${body}\n} catch (e) { log.push(e.name); }\nconsole.log(log.join(' '));`
  const out = runExample(code)
  expect(out).toHaveLength(1)
  return out[0]
}

describe('본문의 확인용 코드', () => {
  const cases: [string, string, string][] = [
    ['단순 대입은 대상이 먼저', "tgt(0).v = (log.push('rhs'), 1);", 'tgt0 rhs set0=1'],
    [
      '기본값은 값이 undefined일 때 값을 꺼낸 뒤 평가된다',
      '[tgt(0).v = def()] = src([undefined]);',
      'src tgt0 next def set0=D return',
    ],
    [
      'null이면 기본값을 쓰지 않는다',
      '[tgt(0).v = def()] = src([null]);',
      'src tgt0 next set0=null return',
    ],
    [
      '대상이 패턴이면 값부터 꺼내 안쪽 패턴으로 간다',
      "[{ a: tgt(0).v }] = src([{ get a() { log.push('get:a'); return 1; } }]);",
      'src next tgt0 get:a set0=1 return',
    ],
    [
      '이터레이터가 먼저 끝나면 닫지 않는다',
      '[tgt(0).v, tgt(1).v = def()] = src([1]);',
      'src tgt0 next set0=1 tgt1 next def set1=D',
    ],
    [
      'next가 던지면 닫지 않는다',
      `var calls = 0;
var it = { [Symbol.iterator]() { return {
  next() { log.push('next'); calls += 1; if (calls === 2) throw new RangeError('x'); return { value: 1, done: false }; },
  return() { log.push('return'); return {}; },
}; } };
[tgt(0).v, tgt(1).v] = it;`,
      'tgt0 next set0=1 tgt1 next RangeError',
    ],
    ['GetIterator가 대상보다 먼저', '[tgt(0).v] = 5;', 'TypeError'],
    [
      'return이 던져도 원래 오류(TypeError)가 남는다',
      `var it = { [Symbol.iterator]() { return {
  next() { return { value: 1, done: false }; },
  return() { log.push('return'); throw new RangeError('r'); },
}; } };
[null.z] = it;`,
      'return TypeError',
    ],
    [
      '대상 평가에서 예외가 나도 끝나지 않았으면 닫는다',
      "[(function () { throw new RangeError('t'); })().v] = src([1]);",
      'src return RangeError',
    ],
    [
      '기본값 평가에서 예외가 나도 끝나지 않았으면 닫는다',
      "[tgt(0).v = (function () { throw new RangeError('d'); })()] = src([undefined]);",
      'src tgt0 next return RangeError',
    ],
    [
      '점 표기 null.z도 값을 꺼낸 뒤 대입할 때 오류가 난다',
      '[tgt(0).v, null.z] = src([1, 2]);',
      'src tgt0 next set0=1 next return TypeError',
    ],
    [
      '이터레이터가 먼저 끝나면 뒤 요소는 next를 부르지 않는다',
      '[tgt(0).v, tgt(1).v, tgt(2).v = def()] = src([1]);',
      'src tgt0 next set0=1 tgt1 next set1=undefined tgt2 def set2=D',
    ],
    [
      '이터레이터가 이미 끝난 뒤 대입에서 예외가 나면 닫지 않는다',
      '[tgt(0).v, null.z] = src([1]);',
      'src tgt0 next set0=1 next TypeError',
    ],
    [
      '값을 읽는 null.z는 그 자리에서 TypeError다',
      "var v = null.z; log.push('after');",
      'TypeError',
    ],
  ]

  it.each(cases)('%s', (_name, body, expected) => {
    expect(trace(body)).toBe(expected)
    expect(trace(body, STRICT)).toBe(expected)
  })

  it('본문이 확인용 코드의 기록을 그대로 적는다', () => {
    // 본문이 기록 자체를 적는 확인용 코드들(나머지는 기록의 특징만 말로 적는다)
    for (const expected of [
      'tgt0 rhs set0=1',
      'src tgt0 next def set0=D return',
      'src tgt0 next set0=null return',
      'src next tgt0 get:a set0=1 return',
      'src tgt0 next set0=1 tgt1 next set1=undefined tgt2 def set2=D',
      'src tgt0 next set0=1 next TypeError',
    ]) {
      expect(
        cases.map((c) => c[2]),
        expected,
      ).toContain(expected)
      expect(mdx, expected).toContain(expected)
    }
    expect(mdx).toContain('`[tgt(0).v] = 5`는 `tgt0` 기록 없이 TypeError')
  })
})

describe('정리표', () => {
  // 로그 토큰을 정리표의 단계 이름으로 바꾼다.
  const stage = (token: string): string => {
    if (token === 'src' || token === 'rhs') return '오른쪽 식'
    if (token.startsWith('tgt')) return '대상'
    if (token === 'next') return '다음 값'
    if (token.startsWith('get:')) return '값 읽기'
    if (token === 'def') return '기본값'
    if (token.startsWith('key:')) return '키'
    if (token.startsWith('set')) return '대입'
    if (token === 'return') return '닫기'
    throw new Error(token)
  }
  const stages = (log: string, upTo?: string) => {
    const tokens = log.split(' ')
    const end = upTo ? tokens.findIndex((t) => t.startsWith(upTo)) + 1 : tokens.length
    return tokens.slice(0, end).map(stage)
  }
  const STAGE_RE = /오른쪽 식|다음 값|값 읽기|기본값|대상|키|대입|닫기/g
  const cellStages = (order: string) => order.match(STAGE_RE)!

  it('행이 4개이고 형태가 정한 순서이다', () => {
    expect(mdx).toContain('{summaryRows.map((row) => (')
    expect(summaryRows.map((r) => r.kind)).toEqual([
      '단순 대입 대상 = 식',
      '배열 패턴 [대상 = 기본값] = 식',
      '객체 패턴 ({ [키]: 대상 = 기본값 } = 식)',
      '배열 요소의 대상이 패턴 [{ a: 대상 }] = 식',
    ])
  })

  it('행마다 칸의 단계 순서가 실행 기록과 같다', () => {
    const rows = summaryRows.map((r) => cellStages(r.order))
    // 1행: 단순 대입
    expect(rows[0]).toEqual(stages(trace("tgt(0).v = (log.push('rhs'), 1);")))
    // 2행: 배열 패턴, 값이 undefined라 기본값이 쓰이고 이터레이터가 끝나지 않아 닫힌다
    expect(rows[1]).toEqual(stages(trace('[tgt(0).v = def()] = src([undefined]);')))
    // 3행: 객체 패턴 첫 프로퍼티(예제 3의 기록, 오른쪽 식 단계는 기록이 없어 뺀다)
    expect(rows[2].filter((s) => s !== '오른쪽 식')).toEqual(stages(expectedOf(3)[0], 'set0'))
    // 4행: 대상이 패턴
    expect(rows[3]).toEqual(
      stages(trace("[{ a: tgt(0).v }] = src([{ get a() { log.push('get:a'); return 1; } }]);")),
    )
  })

  it('정리표 앞에 예제에 없는 칸은 따로 실행해 확인한 값이라고 밝힌다', () => {
    expect(mdx).toContain('칸의 내용은 예제와, 예제에 없어서 따로 실행해 확인한 값입니다.')
    expect(mdx).toContain("{'평가 순서'}")
  })
})

// --- V8과 명세가 다른 객체 패턴의 null 확인 순서(simplifications 2의 근거) --------------------------

describe('V8 탐침: 객체 패턴 오른쪽이 null·undefined일 때', () => {
  const rows: [string, string, string][] = [
    [
      '({ a: tgt(0).v } = null);',
      'tgt0 TypeError',
      '첫 항목의 대상이 o.p 같은 식이면 대상을 먼저 평가',
    ],
    ['({ a: tgt(0).v } = undefined);', 'tgt0 TypeError', 'undefined도 같다'],
    ['({ ...tgt(0).v } = null);', 'tgt0 TypeError', 'rest만 있어도 같다'],
    ['({ a: tgt(0).v, b: tgt(1).v } = null);', 'tgt0 TypeError', '첫 대상만 평가'],
    ["({ [key('a')]: tgt(0).v } = null);", 'TypeError', '계산된 키면 TypeError만'],
    ['({ a: { b: tgt(0).v } } = null);', 'TypeError', '대상이 패턴이면 TypeError만'],
    ['({} = null);', 'TypeError', '빈 패턴도 TypeError만'],
    ['[{ a: tgt(0).v }] = src([null]);', 'src next tgt0 return TypeError', '안쪽 객체 패턴도 같다'],
    ["var o = {}; ({ a: o[key('p')] } = null);", 'key:p TypeError', '대괄호 대상은 키 식까지 평가'],
    ['({ a: tgt(0).v, ...tgt(1).v } = null);', 'tgt0 TypeError', '둘째 항목(rest)은 평가하지 않음'],
  ]

  it.each(rows)('%s → %s (%s)', (body, expected) => {
    expect(trace(body)).toBe(expected)
    expect(trace(body, STRICT)).toBe(expected)
  })

  it('simplifications 2가 이 조건을 밝히고 예제는 이 경우를 쓰지 않는다', () => {
    const s = concept.simplifications[1]
    expect(s).toContain('명세와 엔진의 차이:')
    expect(s).toContain(
      '첫 항목이 rest 요소이거나 계산된 키가 아닌 프로퍼티이고 그 대상이 o.p·o[k()] 같은 프로퍼티 접근식이면',
    )
    expect(s).toContain('둘째 항목부터는 평가하지 않습니다')
    expect(s).toContain('예제는 이 경우를 쓰지 않습니다')
    for (const n of NUMBERS) {
      expect(src(n)).not.toMatch(/=\s*(null|undefined)\s*\)/)
    }
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const FORBIDDEN = [
    /롤백/,
    /트랜잭션/,
    /원자적/,
    /복사/,
    /테스트/,
    /\beval\b/,
    /null\.z(를|는|가) 평가(하|할|되)/,
    /항상 닫/,
  ]
  // 흔한 오해 3의 제목은 잘못된 주장을 인용한 것이라 Callout title 속성은 지우고 검사한다.
  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')

  it('mdx·simplifications·goals에 금지 표현이 없다', () => {
    for (const bad of FORBIDDEN) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
    }
  })

  it('명세 절 번호 표기와 sec- 앵커 이름이 본문에 없다', () => {
    expect(mdx).not.toMatch(/\b\d{1,2}\.\d{1,2}\.\d{1,2}(\.\d{1,2})?\b/)
    expect(mdx).not.toContain('sec-')
  })

  it('Callout이 3개이고 제목이 정한 문구이다', () => {
    const titles = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)"/g)].map((m) => m[1])
    expect(titles).toEqual([
      '할당 디스트럭처링은 패턴의 대상을 모두 평가한 뒤 값을 대입한다',
      '오류가 나면 디스트럭처링 전체가 없던 일이 된다',
      'null.z는 평가하는 순간 TypeError다',
    ])
  })

  it('필수 h2와 h3 구성이 정한 순서이다', () => {
    const h2 = [...mdx.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    expect(h2).toEqual(['동작 원리', '예제', '결과와 이유'])
    const principle = mdx.split('## 예제')[0].split('## 동작 원리')[1]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([
      '오른쪽 식이 먼저이고, 그다음 항목마다 차례로 처리된다',
      '객체 패턴은 프로퍼티마다 키, 대상, 값 읽기, 기본값, 대입 순서다',
      '대상은 자기 차례에 평가된다',
      '중간에 예외가 나면',
      '대상이 패턴이면',
      '정리표',
    ])
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·order·category가 확정값이다', () => {
    expect(concept.title).toBe(
      '할당 디스트럭처링: [x, null.z] = [1, 2]는 TypeError인데 x는 왜 이미 1일까',
    )
    expect(concept.order).toBe(325)
    expect(concept.category).toBe('objects')
    expect(concept.reviewedAt).toBe('2026-12-09')
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain(
      'destructuring-assignment',
    )
  })

  it('summary와 goals가 대상이 패턴이 아닐 때·값이 undefined일 때 조건을 밝힌다', () => {
    expect(concept.summary).toContain('대상 평가(대상이 패턴이 아닐 때)')
    expect(concept.summary).toContain('값이 undefined일 때의 기본값')
    expect(concept.goals[0]).toContain('대상이 패턴이 아닐 때')
    expect(concept.goals[0]).toContain('값이 undefined일 때')
    expect(concept.goals[0]).toContain('이터레이터가 끝나지 않았을 때')
    expect(concept.goals[1]).toContain('대상이 패턴이 아닐 때')
    expect(concept.goals[1]).toContain('값이 undefined일 때')
  })

  it('goals와 simplifications에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
    for (const s of concept.simplifications) expect(s).not.toContain('`')
  })

  it('simplifications가 범위, V8 차이, 이터레이터 닫기, 기본값 규칙, 뒷장 문법, 호스트를 밝힌다', () => {
    expect(concept.simplifications).toHaveLength(6)
    const all = concept.simplifications.join('\n')
    expect(all).toContain('var·let·const 선언과 매개변수의 디스트럭처링, rest 요소의 순서')
    expect(all).toContain('Node 24(V8)')
    expect(all).toContain('디스트럭처링 도중 예외가 났을 때 닫기가 일어나는 조건만 확인합니다')
    expect(all).toContain('RangeError 같은 에러 종류는 에러 객체 개념에서')
    expect(all).toContain('안쪽 객체 패턴이면 꺼낸 값')
    expect(all).toContain('null·원시 값 디스트럭처링은 스프레드와 디스트럭처링 개념에서 다룹니다')
    expect(all).toContain('오류 처리는 try/catch/finally 개념에서, 확인용 코드의 RangeError')
    expect(all).toContain("파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다")
  })

  it('선행 개념 label이 각 페이지 title의 콜론 앞부분과 같고 order가 앞선다', () => {
    const all = listConcepts()
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'spread-destructuring',
      'iterable-for-of',
    ])
    for (const p of concept.prerequisites) {
      const target = all.find((c) => c.slug === p.slug)!
      expect(p.label).toBe(target.title.split(':')[0])
      expect(target.order).toBeLessThan(concept.order)
    }
  })

  it('related가 정한 6개이고 본문 링크의 slug가 모두 related에 있다', () => {
    expect(concept.related).toEqual([
      'spread-destructuring',
      'iterable-for-of',
      'operator-precedence',
      'property-attributes',
      'property-keys',
      'error-handling',
    ])
    const linked = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z-]+)\)/g)].map((m) => m[1]))
    for (const slug of linked) expect(concept.related, slug).toContain(slug)
  })
})
