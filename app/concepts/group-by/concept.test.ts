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
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const exampleLine = (n: number, line: number) => src(n).split('\n')[line - 1]

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 오류로 멈추는 모델이 있어서 출력과 오류 이름을 따로 모은다.
function runCollect(code: string): { out: string[]; error?: string } {
  const out: string[] = []
  const sandbox = { console: { log: (...args: unknown[]) => out.push(format(...args)) } }
  try {
    runInNewContext(code, sandbox, { timeout: 2000 })
    return { out }
  } catch (e) {
    return { out, error: (e as Error).name }
  }
}

const principle = mdx.split('## 동작 원리')[1].split('\n## 예제\n')[0]
const reasons = mdx.split('## 결과와 이유')[1]

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'null-prototype',
      'group-lookup',
      'keys',
      'key-order',
      'iterable',
      'map-subclass',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

type Model = {
  id: string
  example: number
  // 출력 줄(오류로 멈추는 모델은 멈추기 전까지)
  lines: string[]
  error?: string
  patch: (c: string) => string
}

const PLAIN_GROUP_BY =
  'function plainGroupBy(items, f) { return Object.assign({}, Object.groupBy(items, f)); }\n'
const STRICT_GROUP =
  'function strictGroup(items) { var keys = [], groups = []; for (var x of items) { var i = keys.findIndex((k) => k === x); if (i < 0) { keys.push(x); groups.push([x]); } else groups[i].push(x); } return { size: keys.length, keys() { return keys.values(); }, get(k) { return groups[keys.indexOf(k)]; } }; }\n'
const SVZ_GROUP =
  'function svzGroup(items) { var keys = [], groups = []; var same = (a, b) => a === b || (a !== a && b !== b); for (var x of items) { var i = keys.findIndex((k) => same(k, x)); if (i < 0) { keys.push(x); groups.push([x]); } else groups[i].push(x); } return { size: keys.length, keys() { return keys.values(); }, get(k) { return groups[keys.findIndex((q) => same(q, k))]; } }; }\n'
const IS_GROUP =
  'function isGroup(items) { var keys = [], groups = []; for (var x of items) { var i = keys.findIndex((k) => Object.is(k, x)); if (i < 0) { keys.push(x); groups.push([x]); } else groups[i].push(x); } return { size: keys.length, keys() { return keys.values(); }, get(k) { var i = keys.findIndex((q) => Object.is(q, k)); return groups[i]; } }; }\n'
const RE_GROUP =
  'function reGroup(items) { var m = new Map(); for (var x of items) { var g = m.get(x) || []; m.delete(x); g.push(x); m.set(x, g); } return m; }\n'
const ARRAY_LIKE_GROUP =
  'function arrayLikeGroup(items, f) { var o = Object.create(null); Array.prototype.forEach.call(items, (v, i, a) => { var k = f(v, i, a); (o[k] = o[k] || []).push(v); }); return o; }\n'
const PASS_ITEMS_GROUP =
  'function passItemsGroup(items, f) { return Object.groupBy(items, (v, i) => f(v, i, items)); }\n'

const KEYS_MAP = 'Map.groupBy(items, (x) => x)'

// 치환 대상은 예제 원문에서 정확히 한 번(5A·5B는 세 곳) 나와야 한다(rep).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    lines: ['{"odd":[1,3,5],"even":[2,4]}', 'false', 'true function', 'true', '[object Object]'],
    patch: (c) => PLAIN_GROUP_BY + rep(c, 'Object.groupBy(', 'plainGroupBy(', 1),
  },
  {
    id: '1B',
    example: 1,
    lines: ['{}', 'false', 'true function', 'false', '[object Map]'],
    patch: (c) => rep(c, 'Object.groupBy(', 'Map.groupBy(', 1),
  },
  {
    id: '2A',
    example: 2,
    lines: ['true', 'true true', 'function function', 'false false'],
    patch: (c) =>
      rep(
        c,
        "var r = Object.groupBy(['x', 'y', 'x'], (w) => w);",
        "var r = Object.assign({}, Object.groupBy(['x', 'y', 'x'], (w) => w));",
        1,
      ),
  },
  {
    id: '2B',
    example: 2,
    lines: ['true', 'false false', 'undefined function', 'false false'],
    patch: (c) =>
      rep(
        c,
        "'constructor' in r, 'constructor' in plain",
        "Object.hasOwn(r, 'constructor'), Object.hasOwn(plain, 'constructor')",
        1,
      ),
  },
  {
    // m.get(0)이 undefined라 7행에서 TypeError로 멈춘다(앞 세 줄만 출력).
    id: '3A',
    example: 3,
    lines: ['["0","1","NaN"]', '2 2 2', '3 ["string","string","string"]'],
    error: 'TypeError',
    patch: (c) => rep(c, KEYS_MAP, 'Map.groupBy(items, (x) => String(x))', 1),
  },
  {
    id: '3B',
    example: 3,
    lines: [
      '["0","1","NaN"]',
      '2 2 2',
      '5 ["number","number","string","number","number"]',
      'true true',
    ],
    patch: (c) => STRICT_GROUP + rep(c, KEYS_MAP, 'strictGroup(items)', 1),
  },
  {
    id: '3C',
    example: 3,
    lines: ['["0","1","NaN"]', '2 2 2', '4 ["number","number","string","number"]', 'true true'],
    patch: (c) => SVZ_GROUP + rep(c, KEYS_MAP, 'svzGroup(items)', 1),
  },
  {
    id: '3D',
    example: 3,
    lines: [
      '["0","1","NaN"]',
      '2 2 2',
      '5 ["number","number","number","string","number"]',
      'true false',
    ],
    patch: (c) => IS_GROUP + rep(c, KEYS_MAP, 'isGroup(items)', 1),
  },
  {
    id: '4A',
    example: 4,
    lines: ['["b","10","a","2"]', '["b",10,"a",2]', '[10,10] [10,10]'],
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(Object.keys(o))',
        'JSON.stringify([...Map.groupBy(items, (x) => String(x)).keys()])',
        1,
      ),
  },
  {
    id: '4B',
    example: 4,
    lines: ['["2","10","b","a"]', '["b","a",2,10]', '[10,10] [10,10]'],
    patch: (c) => RE_GROUP + rep(c, 'Map.groupBy(items, (x) => x)', 'reGroup(items)', 1),
  },
  {
    id: '5A',
    example: 5,
    lines: ['["1:4"]', '0:1:object 2:3:object', '["number"]', '그룹을 만듦'],
    patch: (c) => ARRAY_LIKE_GROUP + rep(c, 'Object.groupBy(', 'arrayLikeGroup(', 3),
  },
  {
    id: '5B',
    example: 5,
    lines: [
      '["1:2","2:1"]',
      '0:1:object 1:undefined:object 2:3:object',
      '["number","undefined"]',
      'TypeError',
    ],
    patch: (c) => PASS_ITEMS_GROUP + rep(c, 'Object.groupBy(', 'passItemsGroup(', 3),
  },
  {
    id: '6A',
    example: 6,
    lines: ['true', 'true true', 'false', '[["odd",[1,3]],["even",[2]]]'],
    patch: (c) =>
      rep(
        c,
        "TagMap.groupBy([1, 2, 3], (n) => (n % 2 ? 'odd' : 'even'))",
        "new TagMap(Map.groupBy([1, 2, 3], (n) => (n % 2 ? 'odd' : 'even')))",
        1,
      ),
  },
]

const modelById = (id: string) => MODELS.find((m) => m.id === id)!
const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
// 퀴즈 선택지가 되는 출력(오류로 멈추는 3A는 선택지가 아니다)
const modelOutput = (m: Model) => m.lines.join(' / ')

describe('오답 모델', () => {
  it('모델이 13개이고 예제마다 정한 개수다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '3A',
      '3B',
      '3C',
      '3D',
      '4A',
      '4B',
      '5A',
      '5B',
      '6A',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([2, 2, 4, 2, 2, 1])
  })

  it.each(MODELS.map((m) => [m.id, m] as const))(
    '모델 %s: 치환 출력이 정한 값이고 실제와 다르며 strict 접두에도 같다',
    (_id, m) => {
      const code = m.patch(src(m.example))
      expect(code).not.toBe(src(m.example))
      const sloppy = runCollect(code)
      const strict = runCollect(STRICT + code)
      expect(sloppy.out).toEqual(m.lines)
      expect(sloppy.error).toBe(m.error)
      expect(strict).toEqual(sloppy)
      expect(m.error ? 'error' : sloppy.out).not.toEqual(expectedOf(m.example))
    },
  )

  it('결과와 이유 절이 모델마다 이름과 출력을 적는다', () => {
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      for (const m of modelsOf(n)) {
        expect(section, m.id).toContain(`모델 ${m.id}(`)
        if (!m.error) expect(section, m.id).toContain(modelOutput(m))
      }
    }
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}\s*\n\s*answer=/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답이 가리키는 선택지가 실제 출력이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    for (const x of quizzes) expect(x.choices[x.answer]).toBe(answerText(x.example))
  })

  it("선택지는 [실제 출력, 배정된 모델 출력들]의 줄을 ' / '로 이은 값과 집합이 같다", () => {
    const assigned: Record<number, string[]> = {
      1: ['1A', '1B'],
      2: ['2A', '2B'],
      3: ['3B', '3C', '3D'],
      4: ['4A', '4B'],
      5: ['5A', '5B'],
      6: ['6A'],
    }
    for (const x of quizzes) {
      const expected = new Set([
        answerText(x.example),
        ...assigned[x.example].map((id) => modelOutput(modelById(id))),
      ])
      expect(new Set(x.choices), `예제 ${x.example}`).toEqual(expected)
      expect(new Set(x.choices).size).toBe(x.choices.length)
    }
  })

  it('explanation 속성에는 큰따옴표·역슬래시가 없고 모델 이름(3A 포함)을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const m of modelsOf(x.example)) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고, 행이 6개이며 제목이 본문 h3와 같고 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { compareRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((row, i) => {
      expect(row.example.startsWith(`예제 ${i + 1}: `), row.example).toBe(true)
      expect(row.output).toBe(answerText(i + 1))
      expect(mdx, row.example).toContain(`### ${row.example}\n`)
      noBacktick(row.example)
      noBacktick(row.output)
      expect(row.output).not.toContain('<')
    })
  })
})

// 키 표시: 문자열은 JSON, 심벌은 toString, -0은 -0, 객체·배열은 "객체"·"배열"
const FMT = `function fmt(k) { if (typeof k === 'string') return JSON.stringify(k); if (typeof k === 'symbol') return k.toString(); if (Object.is(k, -0)) return '-0'; if (typeof k === 'object' && k !== null) return Array.isArray(k) ? '배열' : '객체'; return String(k); }
`

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글 5개가 정한 값이며 9행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['상황', '입력', '콜백', 'Object.groupBy 키', 'Map.groupBy 키'])
      expect(mdx, h).toContain(`{'${h}'}`)
    expect(compareRows).toHaveLength(9)
    for (const row of compareRows)
      for (const v of Object.values(row)) {
        noBacktick(v)
        expect(v).not.toContain('<')
      }
    expect(new Set(compareRows.map((r) => r.situation)).size).toBe(9)
  })

  it('표 아래 문단이 칸 표기 규칙을 적는다', () => {
    expect(mdx).toContain('문자열 키는 따옴표로')
    expect(mdx).toContain('객체나 배열이 키인 칸은 "객체"·"배열"로 씁니다')
    expect(mdx).toContain('`Reflect.ownKeys`')
  })

  it.each(compareRows.map((r) => [r.situation, r] as const))(
    '행 %s: 같은 입력·콜백으로 실행한 두 함수의 키가 칸과 같다',
    (_s, row) => {
      const code =
        FMT +
        `var items = ${row.items};\n` +
        `console.log('[' + Reflect.ownKeys(Object.groupBy(items, ${row.callback})).map(fmt).join(', ') + ']');\n` +
        `console.log('[' + [...Map.groupBy(items, ${row.callback}).keys()].map(fmt).join(', ') + ']');`
      expect(runExample(code)).toEqual([row.objectKeys, row.mapKeys])
      expect(runExample(STRICT + code)).toEqual([row.objectKeys, row.mapKeys])
    },
  )
})

// --- 확인용 코드(본문 설명 값) --------------------------------------------------------------------

describe('확인용 코드', () => {
  const KEY_OF =
    "var log = []; function keyOf(n) { return { toString() { log.push('toString ' + n); return n; } }; } Object.groupBy(['a', 'b'], (x) => { log.push('callback ' + x); return keyOf(x); }); log.join(' / ')"
  const evalIn = (code: string) => runInNewContext(code)

  it('키 변환은 원소마다 콜백 직후에 일어난다', () => {
    expect(evalIn(KEY_OF)).toBe('callback a / toString a / callback b / toString b')
    expect(evalIn(STRICT + KEY_OF)).toBe('callback a / toString a / callback b / toString b')
    expect(mdx).toContain(`\`${KEY_OF}\``)
    expect(mdx).toContain('`callback a / toString a / callback b / toString b`')
  })

  it('items가 null이거나 콜백이 함수가 아니면 TypeError다', () => {
    const name = (code: string) => evalIn(`try { ${code}; 'none'; } catch (e) { e.name; }`)
    expect(name('Object.groupBy(null, (x) => x)')).toBe('TypeError')
    expect(name("Object.groupBy([1], 'x')")).toBe('TypeError')
  })

  it('배열에 담긴 값은 원래 값과 같은 값이다', () => {
    const code = "var u = [{ t: 'w' }]; Object.groupBy(u, (x) => x.t).w[0] === u[0]"
    expect(evalIn(code)).toBe(true)
    expect(evalIn(STRICT + code)).toBe(true)
    expect(mdx).toContain(`\`${code}\``)
    expect(mdx).toContain('배열에 담기는 값은 콜백에 넘어간 값 그대로입니다')
  })

  it('콜백에서 배열에 값을 붙이면 붙인 값도 돈다', () => {
    const code =
      "var a = [1, 2]; JSON.stringify(Object.groupBy(a, (x) => { if (x === 1) a.push(3); return 'k'; }).k)"
    expect(evalIn(code)).toBe('[1,2,3]')
    expect(evalIn(STRICT + code)).toBe('[1,2,3]')
    expect(mdx).toContain(
      "`var a = [1, 2]; Object.groupBy(a, (x) => { if (x === 1) a.push(3); return 'k'; }).k`는 `[1,2,3]`입니다",
    )
    expect(mdx).toContain('[이터러블과 for...of](/concepts/iterable-for-of)의 예제 7')
  })

  it('Map은 -0 키를 +0으로 저장하고, Array.from은 이터레이터가 있으면 그것으로 돈다', () => {
    expect(evalIn('Object.is([...new Map([[-0, 1]]).keys()][0], 0)')).toBe(true)
    expect(evalIn("Array.from('a😀a').length")).toBe(3)
    expect(evalIn("Array.from({ length: 1, 0: 'a' })[0]")).toBe('a')
    expect(mdx).toContain('Map에 `-0`을 키로 넣으면 `+0`으로 바뀌어 저장되므로')
    expect(mdx).toContain(
      '`Array.from`은 `Symbol.iterator` 메서드가 없으면 `length`와 인덱스로 읽고',
    )
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-16 현재 초안(tc39.es/ecma262)과 ES2025판에서 문자 그대로 같은 문장만 쓴다(사본의 NBSP는 일반 공백으로 쓴다).
  it('두 판에 글자가 같은 문장 3개를 그대로 인용한다', () => {
    for (const q of [
      'Let obj be OrdinaryObjectCreate(null).',
      'Let map be ! Construct(%Map%).',
      'Let key be Completion(Call(callback, undefined, « value, 𝔽(k) »)).',
    ]) {
      expect(mdx, q).toContain(`> \`${q}\``)
      expect(q).not.toContain('\u00a0')
    }
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(3)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('금지 표현이 본문(Callout·PredictQuiz 제외, 백틱 제거)과 meta 문자열에 없다', () => {
    const body = mdx
      .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
      .replace(/<PredictQuiz[\s\S]*?\/>/g, '')
      .replace(/`/g, '')
    const metaStrings = [
      concept.title,
      concept.summary,
      ...concept.goals,
      ...concept.simplifications,
    ]
    const text = [body, ...metaStrings].join('\n')
    for (const s of metaStrings) noBacktick(s)
    for (const re of [
      /(?<!프로퍼티 )키를 (바꾸지 않|그대로 쓰)/,
      /복사/,
      /안전하게 묶/,
      /숫자 모양 키/,
      /this는 undefined/,
      /구멍은 (항상|늘) undefined/,
      /배열 메서드처럼/,
      /옮겨 담/,
      /(결과도|r도|새) 일반 객체/,
      /일반 객체에 넣/,
    ])
      expect(text, String(re)).not.toMatch(re)
  })

  it('동작 원리 h3가 정한 8개 목록이다', () => {
    expect([...principle.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([
      'Object.groupBy는 프로토타입이 null인 객체에 그룹을 담는다',
      'Object.groupBy는 키를 프로퍼티 키로 바꾼다',
      'Map.groupBy는 키를 프로퍼티 키로 바꾸지 않고 -0만 +0으로 바꾼다',
      '그룹은 키가 처음 나온 순서로 생긴다',
      'groupBy는 이터러블을 이터레이터로 돈다',
      'Map.groupBy는 하위 클래스에서 불러도 Map을 돌려준다',
      'Object.groupBy와 Map.groupBy 비교',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('첫 prose 줄은 질문으로 시작하고 별표가 없다', () => {
    const first = mdx.split('\n').find((l) => l.trim() !== '' && !l.startsWith('import '))!
    expect(first.startsWith('`Object.groupBy(...)`의 결과에서')).toBe(true)
    expect(first).toContain('?')
    expect(first).not.toContain('*')
  })

  it('흔한 오해 Callout이 계획한 제목 4개다', () => {
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map((m) => m[1]),
    ).toEqual([
      'Object.groupBy의 결과도 Object.prototype을 물려받아 hasOwnProperty를 쓸 수 있다',
      'Object.groupBy는 콜백이 돌려준 값을 그대로 키로 쓴다',
      'groupBy는 forEach처럼 구멍을 건너뛰고 콜백에 (값, 인덱스, 배열)을 넘긴다',
      'Map을 상속한 클래스에서 groupBy를 부르면 그 클래스의 인스턴스가 나온다',
    ])
  })

  it('명세 절 번호를 쓰지 않는다', () => {
    expect(mdx).not.toMatch(/\b\d+\.\d+\.\d+\b/)
  })
})

// --- 링크 ------------------------------------------------------------------------------------------

describe('링크', () => {
  const linked = new Set([...mdx.matchAll(/\(\/concepts\/([a-z-]+)\)/g)].map((m) => m[1]))

  it('본문이 가리키는 개념 13개가 모두 있고 proxy-reflect를 뺀 나머지는 meta.related에 있다', () => {
    const want = [
      'prototype-chain',
      'to-primitive',
      'set-map',
      'property-order',
      'property-keys',
      'iterable-for-of',
      'array-higher-order-functions',
      'array-like-objects',
      'static-private-inheritance',
      'proxy-reflect',
      'error-handling',
      'json',
      'promise-map-set-subclass',
    ]
    for (const slug of want) expect(linked.has(slug), slug).toBe(true)
    for (const slug of want.filter((s) => s !== 'proxy-reflect'))
      expect(concept.related, slug).toContain(slug)
  })

  it('본문 링크는 모두 등록된 개념 폴더를 가리킨다', () => {
    for (const slug of linked)
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
  })
})

// --- 줄 번호 고정 ----------------------------------------------------------------------------------

describe('본문이 가리키는 예제 줄', () => {
  it('핵심 "N행" 지칭이 예제 파일의 해당 줄 내용과 맞는다', () => {
    expect(exampleLine(1, 3)).toContain('Object.getPrototypeOf(r) === null')
    expect(exampleLine(1, 4)).toContain("'hasOwnProperty' in r")
    expect(exampleLine(1, 5)).toContain("Object.hasOwn(r, 'odd')")
    expect(exampleLine(1, 7)).toContain('String(r)')
    expect(exampleLine(1, 9)).toContain('e.name')
    expect(exampleLine(2, 2)).toContain('Object.assign({}, r)')
    expect(exampleLine(3, 3)).toContain('Object.keys(o)')
    expect(exampleLine(3, 6)).toContain('typeof k')
    expect(exampleLine(3, 7)).toContain('Object.is')
    expect(exampleLine(4, 3)).toContain('Object.keys(o)')
    expect(exampleLine(4, 5)).toContain('[...m.keys()]')
    expect(exampleLine(5, 1)).toContain("'a😀a'")
    expect(exampleLine(5, 4)).toContain('[1, , 3]')
    expect(exampleLine(5, 8)).toContain("seen.join(' ')")
    expect(exampleLine(5, 9)).toContain('Object.keys(r)')
    expect(exampleLine(5, 11)).toContain("{ length: 1, 0: 'a' }")
    expect(exampleLine(5, 14)).toContain('e.name')
    expect(exampleLine(6, 1)).toContain('class TagMap extends Map')
    expect(exampleLine(6, 2)).toContain('TagMap.groupBy(')
    expect(exampleLine(6, 3)).toContain('TagMap.groupBy === Map.groupBy')
    expect(exampleLine(6, 5)).toContain('Object.getPrototypeOf(m) === Map.prototype')
    expect(exampleLine(6, 6)).toContain('[...m]')
  })
})
