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
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
// 퀴즈 선택지와 결과 표는 출력 줄을 ' | '로 잇는다(한 줄 안의 로그는 ' / '로 이어져 있어 겹치지 않게)
const answerText = (n: number) => expectedOf(n).join(' | ')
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

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'set-like',
      'set-record',
      'size-branch',
      'result-order',
      'size-shortcut',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it("예제 5개: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", () => {
    for (const n of NUMBERS) {
      expect(runExample(src(n)), `예제 ${n}`).toEqual(expectedOf(n))
      expect(runExample(STRICT + src(n)), `예제 ${n} strict`).toEqual(expectedOf(n))
    }
  })
})

describe('meta', () => {
  it('순서·related·요약 길이가 정한 값이다', () => {
    expect(concept.order).toBe(332)
    expect(concept.related).toEqual([
      'set-map',
      'iterable-for-of',
      'property-attributes',
      'error-handling',
      'json',
      'promise-map-set-subclass',
    ])
    expect(concept.summary.length).toBeLessThanOrEqual(160)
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

const ITER_UNION =
  'function iterUnion(s, o) { var r = new Set(s); for (var v of o) r.add(v); return r; }\n'
const SET_UNION =
  "function setUnion(s, o) { if (!(o instanceof Set)) throw new TypeError('not a Set'); return s.union(o); }\n"
const ADD_UNION =
  'function addUnion(s, o) { var n = Number(o.size); if (Number.isNaN(n)) throw new TypeError(); for (var v of o.keys()) s.add(v); return s; }\n'
const LAZY =
  'function lazyUnion(s, o) { var k = o.keys; var r = new Set(s); for (var v of k.call(o)) r.add(v); return r; }\nfunction lazyDiff(s, o) { var n = Number(o.size); if (Number.isNaN(n)) throw new TypeError(); var r = new Set(s); if (s.size <= n) { var h = o.has; for (var v of s) if (h.call(o, v)) r.delete(v); } else { for (var w of o.keys()) r.delete(w); } return r; }\n'
const HAS_DIFF =
  'function hasDiff(s, o) { var r = new Set(); for (var v of s) if (!o.has(v)) r.add(v); return r; }\n'
const KEYS_DIFF =
  'function keysDiff(s, o) { var r = new Set(s); for (var v of o.keys()) r.delete(v); return r; }\n'
const REV_DIFF =
  'function revDiff(s, o) { var r = new Set(s); if (s.size <= o.size) { for (var v of o.keys()) r.delete(v); } else { for (var w of s) if (o.has(w)) r.delete(w); } return r; }\n'
const COUNT_DIFF =
  'function countDiff(s, o) { var n = [...o.keys()].length; var r = new Set(s); if (s.size <= n) { for (var v of s) if (o.has(v)) r.delete(v); } else { for (var w of o.keys()) r.delete(w); } return r; }\n'
const THIS_INTER =
  'function thisInter(s, o) { var r = new Set(); for (var v of s) if (o.has(v)) r.add(v); return r; }\n'
const OTHER_INTER =
  'function otherInter(s, o) { var r = new Set(); for (var v of o.keys()) if (s.has(v)) r.add(v); return r; }\n'
const ALL_SUB =
  'function allSub(s, o) { for (var v of s) if (!o.has(v)) return false; return true; }\nfunction allSup(s, o) { for (var v of o.keys()) if (!s.has(v)) return false; return true; }\n'

// 치환 대상은 예제 원문에서 정해진 횟수만큼 정확히 나와야 한다(rep).
const MODELS: Model[] = [
  {
    // like는 이터러블이 아니라 11행에서 TypeError로 멈춘다(앞 세 줄만 출력).
    id: '1A',
    example: 1,
    lines: ['[1,2,[3,"x"],[1,"y"]]', '[1,2,5]', '2'],
    error: 'TypeError',
    patch: (c) => ITER_UNION + rep(c, 'a.union(', 'iterUnion(a, ', 3),
  },
  {
    // 3행의 Map에서 바로 TypeError라 출력이 없다.
    id: '1B',
    example: 1,
    lines: [],
    error: 'TypeError',
    patch: (c) => SET_UNION + rep(c, 'a.union(', 'setUnion(a, ', 3),
  },
  {
    id: '1C',
    example: 1,
    lines: ['[1,2,3]', 'TypeError', '3', '[1,2,3,4]'],
    patch: (c) => ADD_UNION + rep(c, 'a.union(', 'addUnion(a, ', 3),
  },
  {
    id: '2A',
    example: 2,
    lines: ['get keys / keys', 'get size / get has / has 1 / has 2'],
    patch: (c) =>
      LAZY + rep(rep(c, 'a.union(', 'lazyUnion(a, ', 2), 'a.difference(', 'lazyDiff(a, ', 2),
  },
  {
    id: '2B',
    example: 2,
    lines: [
      'get size / get has / get keys / keys',
      'get size / get has / get keys / has 1 / has 2',
      'TypeError',
    ],
    patch: (c) => rep(c, '  a.union({ has()', '  a.union({ size: 0, has()', 1),
  },
  {
    id: '3A',
    example: 3,
    lines: ['[1,3] has 1 / has 2 / has 3', '[1,3] has 1 / has 2 / has 3'],
    patch: (c) => HAS_DIFF + rep(c, 'a.difference(', 'hasDiff(a, ', 2),
  },
  {
    id: '3B',
    example: 3,
    lines: ['[1,3] keys', '[1,3] keys'],
    patch: (c) => KEYS_DIFF + rep(c, 'a.difference(', 'keysDiff(a, ', 2),
  },
  {
    id: '3C',
    example: 3,
    lines: ['[1,3] keys', '[1,3] has 1 / has 2 / has 3'],
    patch: (c) => REV_DIFF + rep(c, 'a.difference(', 'revDiff(a, ', 2),
  },
  {
    id: '3D',
    example: 3,
    lines: ['[1,3] keys / keys', '[1,3] keys / keys'],
    patch: (c) => COUNT_DIFF + rep(c, 'a.difference(', 'countDiff(a, ', 2),
  },
  {
    id: '4A',
    example: 4,
    lines: ['[2,3]', '[2,3]', '[1,2] [1,2]', '[3,1,2,0]'],
    patch: (c) => THIS_INTER + rep(c, 'a.intersection(', 'thisInter(a, ', 2),
  },
  {
    id: '4B',
    example: 4,
    lines: ['[3,2]', '[3,2]', '[1,2] [1,2]', '[3,1,2,0]'],
    patch: (c) => OTHER_INTER + rep(c, 'a.intersection(', 'otherInter(a, ', 2),
  },
  {
    id: '4C',
    example: 4,
    lines: ['[3,2]', '[2,3]', '[1,2] [1,2]', '[2,1,0,3]'],
    patch: (c) =>
      rep(
        c,
        'new Set([3, 1]).union(new Set([2, 1, 0]))',
        'new Set([...new Set([2, 1, 0]), ...new Set([3, 1])])',
        1,
      ),
  },
  {
    id: '5A',
    example: 5,
    lines: ['true ["has 1","has 2"]', 'true ["has 1","has 2"]', 'true ["keys"]'],
    patch: (c) =>
      ALL_SUB + rep(rep(c, 'a.isSubsetOf(', 'allSub(a, ', 2), 'a.isSupersetOf(', 'allSup(a, ', 1),
  },
]

const modelById = (id: string) => MODELS.find((m) => m.id === id)!
const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
// 퀴즈 선택지가 되는 출력(1A는 11행에서 멈춘다는 문구를 덧붙인다)
const modelOutput = (m: Model) =>
  m.lines.join(' | ') + (m.id === '1A' ? ' | 그다음 11행에서 TypeError로 멈춤' : '')

describe('오답 모델', () => {
  it('모델이 13개이고 예제마다 정한 개수다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '1C',
      '2A',
      '2B',
      '3A',
      '3B',
      '3C',
      '3D',
      '4A',
      '4B',
      '4C',
      '5A',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([3, 2, 4, 3, 1])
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

  it('결과와 이유 절이 모델마다 이름을 적는다', () => {
    const reasons = mdx.split('## 결과와 이유')[1]
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      for (const m of modelsOf(n)) expect(section, m.id).toContain(`모델 ${m.id}(`)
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

// 퀴즈에 선택지로 나오는 모델(1B·3D는 오해 Callout에서만 쓴다)
const ASSIGNED: Record<number, string[]> = {
  1: ['1C', '1A'],
  2: ['2A', '2B'],
  3: ['3A', '3B', '3C'],
  4: ['4A', '4B', '4C'],
  5: ['5A'],
}

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 5개 있고 정답이 가리키는 선택지가 실제 출력이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    for (const x of quizzes) {
      expect(x.answer).toBe(0)
      expect(x.choices[x.answer]).toBe(answerText(x.example))
    }
  })

  it('선택지는 [실제 출력, 배정된 모델 출력들] 순서와 같다', () => {
    for (const x of quizzes) {
      const expected = [
        answerText(x.example),
        ...ASSIGNED[x.example].map((id) => modelOutput(modelById(id))),
      ]
      expect(x.choices, `예제 ${x.example}`).toEqual(expected)
      expect(new Set(x.choices).size).toBe(x.choices.length)
    }
  })

  it('explanation 속성에는 큰따옴표·역슬래시가 없고 배정된 모델 이름을 모두 든다', () => {
    for (const x of quizzes) {
      expect(x.explanation, `예제 ${x.example}`).toBeDefined()
      expect(x.explanation).not.toContain('"')
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
      for (const id of ASSIGNED[x.example]) expect(x.explanation, id).toContain(`모델 ${id}`)
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고, 행이 5개이며 제목이 본문 h3와 같고 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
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
      expect(row.output).not.toContain('<')
    })
  })
})

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글 5개가 정한 값이며 7행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain(
      'aria-label="일곱 메서드 비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
    for (const h of ['메서드', 'size 10일 때 부른 것', '결과', 'size 1일 때 부른 것'])
      expect(mdx, h).toContain(`{'${h}'}`)
    expect(compareRows.map((r) => r.method)).toEqual([
      'union',
      'intersection',
      'difference',
      'symmetricDifference',
      'isSubsetOf',
      'isSupersetOf',
      'isDisjointFrom',
    ])
    for (const row of compareRows)
      for (const v of Object.values(row)) {
        noBacktick(v)
        expect(v).not.toContain('<')
      }
  })

  it.each(compareRows.map((r) => [r.method, r] as const))(
    '행 %s: b.size 10과 1로 부른 것과 결과가 칸과 같다',
    (_m, row) => {
      const code = `var log = [];
function setLike(size) { return { size: size, has(v) { log.push('has ' + v); return v === 2; }, keys() { log.push('keys'); return [2].values(); } }; }
var a = new Set([1, 2, 3]);
function show(r) { return JSON.stringify(r instanceof Set ? [...r] : r); }
var r1 = a.${row.method}(setLike(10)); var l1 = log.join(', ') || '없음'; log = [];
var r2 = a.${row.method}(setLike(1)); var l2 = log.join(', ') || '없음';
console.log([show(r1), l1, show(r2), l2].join(' | '));`
      const want = [[row.resultLarge, row.callsLarge, row.resultSmall, row.callsSmall].join(' | ')]
      expect(runExample(code)).toEqual(want)
      expect(runExample(STRICT + code)).toEqual(want)
    },
  )
})

// --- 확인용 코드 -----------------------------------------------------------------------------------

// 본문에 코드와 결과를 함께 쓰는 것
const BODY_CHECKS: { name: string; code: string; result: string[] }[] = [
  {
    name: '객체가 아닌 인수는 TypeError',
    code: 'try { new Set([1]).union(5); } catch (e) { console.log(e.name); }',
    result: ['TypeError'],
  },
  {
    name: '읽기 순서 1: size가 undefined면 has는 읽지 않는다',
    code: "var log = []; try { new Set([1]).union({ get size() { log.push('get size'); return undefined; }, get has() { log.push('get has'); return function () {}; }, keys() { return [].values(); } }); } catch (e) { log.push(e.name); } console.log(log.join(' / '))",
    result: ['get size / TypeError'],
  },
  {
    name: '읽기 순서 2: has가 함수가 아니면 keys는 읽지 않는다',
    code: "var log = []; try { new Set([1]).union({ size: 1, get has() { log.push('get has'); return 1; }, get keys() { log.push('get keys'); return function () {}; } }); } catch (e) { log.push(e.name); } console.log(log.join(' / '))",
    result: ['get has / TypeError'],
  },
  {
    name: '같은 크기: 세 메서드 모두 has 쪽',
    code: "var log = []; var a = new Set([1, 2, 3]); var b = { size: 3, has(v) { log.push('has ' + v); return v === 2; }, keys() { log.push('keys'); return [2].values(); } }; console.log(JSON.stringify([...a.difference(b)]), log.join(', ')); log = []; console.log(JSON.stringify([...a.intersection(b)]), log.join(', ')); log = []; console.log(a.isDisjointFrom(b), log.join(', '))",
    result: ['[1,3] has 1, has 2, has 3', '[2] has 1, has 2, has 3', 'false has 1, has 2'],
  },
  {
    name: '진짜 Set 인수도 그 객체의 has를 읽어 부른다',
    code: "var log = []; class S extends Set { has(v) { log.push('S.has ' + v); return super.has(v); } } console.log(JSON.stringify([...new Set([1, 2]).intersection(new S([2, 3, 4]))]), log.join(', '))",
    result: ['[2] S.has 1, S.has 2'],
  },
  {
    name: '음수 size는 RangeError',
    code: 'try { new Set([1]).union({ size: -1, has() {}, keys() {} }); } catch (e) { console.log(e.name); }',
    result: ['RangeError'],
  },
  {
    name: 'size -0.5는 소수점 아래를 버리면 0이라 오류가 없다',
    code: "try { new Set([1]).union({ size: -0.5, has() {}, keys() { return [].values(); } }); console.log('ok'); } catch (e) { console.log(e.name); }",
    result: ['ok'],
  },
  {
    name: 'symmetricDifference는 원래 Set에 있던 값을 지우고 새 값을 끝에 붙인다',
    code: 'console.log(JSON.stringify([...new Set([1, 2, 3]).symmetricDifference(new Set([4, 2, 5]))]))',
    result: ['[1,3,4,5]'],
  },
  {
    name: '반환 타입',
    code: 'console.log(typeof new Set([1]).isSubsetOf(new Set([1])), typeof new Set([1]).isDisjointFrom(new Set([2])))',
    result: ['boolean boolean'],
  },
  {
    name: '새 Set',
    code: 'var a = new Set([1]); var r = a.union(new Set([2])); console.log(r !== a, Object.getPrototypeOf(r) === Set.prototype, a.size)',
    result: ['true true 1'],
  },
]

// 다루지 않는 항목의 근거라 결과만 고정한다(본문에 쓰지 않는다)
const TEST_ONLY_CHECKS: { name: string; code: string; result: string[] }[] = [
  {
    name: 'isSupersetOf는 원래 Set에 없는 값이 나오면 그 자리에서 끝난다',
    code: "var log = []; console.log(new Set([1, 2]).isSupersetOf({ size: 2, has() {}, keys() { var i = 0; return { next() { i++; log.push('next ' + i); return { done: false, value: i === 1 ? 9 : 1 }; } }; } }), log.join(' / '))",
    result: ['false next 1'],
  },
  {
    name: 'size가 문자열 "2"여도 숫자로 바뀐다',
    code: "console.log(JSON.stringify([...new Set([1, 2, 3]).difference({ size: '2', has(v) { return v === 1; }, keys() { return [3].values(); } })]))",
    result: ['[1,2]'],
  },
  {
    name: 'keys가 객체가 아닌 값을 돌려주면 TypeError',
    code: 'try { new Set([1]).union({ size: 1, has() {}, keys() { return 1; } }); } catch (e) { console.log(e.name); }',
    result: ['TypeError'],
  },
  {
    name: 'has의 반환값은 불리언으로 바뀐다',
    code: "console.log(JSON.stringify([...new Set([1, 2]).intersection({ size: 5, has(v) { return v === 1 ? 'yes' : 0; }, keys() { return [].values(); } })]))",
    result: ['[1]'],
  },
  {
    name: 'keys가 낸 -0은 +0으로 바뀐다',
    code: 'console.log(Object.is([...new Set([1]).union({ size: 1, has() {}, keys() { return [-0].values(); } })][1], 0))',
    result: ['true'],
  },
  {
    name: 'Set이 아닌 값에 빌려 부르면 TypeError',
    code: 'try { Set.prototype.union.call([1], new Set()); } catch (e) { console.log(e.name); }',
    result: ['TypeError'],
  },
  {
    name: 'size가 null·true·[]이면 숫자로 바뀌어 받아들여지고, BigInt·Symbol·"abc"는 TypeError(앞 둘은 숫자로 바꾸는 단계, "abc"는 NaN 검사)',
    code: "var r = []; [null, true, [], 1n, Symbol(), Infinity, 'abc'].forEach(function (s) { try { new Set([1]).union({ size: s, has() {}, keys() { return [].values(); } }); r.push('ok'); } catch (e) { r.push(e.name); } }); console.log(r.join(' '))",
    result: ['ok ok ok TypeError TypeError ok TypeError'],
  },
  {
    name: 'size와 실제 값이 어긋나면 집합으로서 틀린 결과(표의 isSupersetOf size 10)',
    code: 'console.log(new Set([1, 2, 3]).isSupersetOf({ size: 10, has(v) { return v === 2; }, keys() { return [2].values(); } }), new Set([1, 2, 3]).isSupersetOf(new Set([2])))',
    result: ['false true'],
  },
]

describe('확인용 코드', () => {
  it.each(BODY_CHECKS.map((c) => [c.name, c] as const))(
    '본문에 쓰는 것 — %s: 결과가 같고 strict도 같으며 본문에 코드와 결과가 있다',
    (_n, c) => {
      expect(runExample(c.code)).toEqual(c.result)
      expect(runExample(STRICT + c.code)).toEqual(c.result)
      expect(mdx).toContain(`\`${c.code}\``)
      // 여러 줄 결과는 본문에 줄 사이를 ' | '로 이어 적는다
      expect(mdx).toContain(`\`${c.result.join(' | ')}\``)
    },
  )

  it.each(TEST_ONLY_CHECKS.map((c) => [c.name, c] as const))('테스트에만 두는 것 — %s', (_n, c) => {
    expect(runExample(c.code)).toEqual(c.result)
    expect(runExample(STRICT + c.code)).toEqual(c.result)
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-16 현재 초안(tc39.es/ecma262)과 ES2025판에서 문자 그대로 같은 문장만 쓴다.
  it('두 판에 글자가 같은 문장 6개를 그대로 인용한다', () => {
    const quotes = [
      'Let rawSize be ? Get(obj, "size").',
      'Let has be ? Get(obj, "has").',
      'Let keys be ? Get(obj, "keys").',
      'If IsCallable(keys) is false, throw a TypeError exception.',
      'If intSize < 0, throw a RangeError exception.',
      'Let result be OrdinaryObjectCreate(%Set.prototype%, « [[SetData]] »).',
    ]
    for (const q of quotes) {
      expect(mdx, q).toContain(`> \`${q}\``)
      expect(q).not.toContain('\u00a0')
    }
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(6)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const body = mdx
    .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
    .replace(/<PredictQuiz[\s\S]*?\/>/g, '')
    .replace(/`/g, '')
  const metaStrings = [concept.title, concept.summary, ...concept.goals, ...concept.simplifications]
  const text = [body, ...metaStrings].join('\n')

  it('금지 표현이 본문(Callout·PredictQuiz 제외, 백틱 제거)과 meta 문자열에 없다', () => {
    for (const s of metaStrings) noBacktick(s)
    for (const re of [
      /복사/,
      /(항상|늘) (작은|더 작은) 쪽/,
      /원소 수를 세/,
      /Set이어야/,
      /이터러블이면 (된다|받는다)/,
      /(쓰는|필요한) (것|메서드)만 읽/,
      /먼저 모두 읽/,
      /(일곱|모든) 메서드[^.]*새 Set/,
    ])
      expect(text, String(re)).not.toMatch(re)
  })

  it('RangeError와 음수를 함께 쓴 문장은 "소수점 아래를 버린"을 든다(size -1 확인용 코드 문장 제외)', () => {
    const sentences = text
      .split(/\.\s|\n/)
      .filter((s) => s.includes('RangeError') && s.includes('음수'))
    expect(sentences.length).toBeGreaterThan(0)
    for (const s of sentences) {
      if (s.includes('size: -1')) continue
      expect(s, s).toContain('소수점 아래를 버린')
    }
  })

  it('동작 원리 h3가 정한 6개 목록이다', () => {
    const principle = mdx.split('## 동작 원리')[1].split('\n## 예제\n')[0]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([
      '인수는 size·has·keys를 가진 객체면 된다',
      'size·has·keys를 차례로 읽으며 하나씩 검사한다',
      'difference는 원래 Set의 원소 수와 인수의 size를 비교한다',
      '결과 순서는 메서드와 분기가 정한다',
      'isSubsetOf와 isSupersetOf는 size만으로 false를 정하기도 한다',
      '일곱 메서드 비교',
      '이 페이지가 다루지 않는 것',
    ])
  })

  it('흔한 오해 Callout이 계획한 제목 4개다', () => {
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)"/g)].map((m) => m[1]),
    ).toEqual([
      'Set 메서드의 인수는 Set이어야 한다(또는 이터러블이면 된다)',
      '메서드는 자기가 쓰는 메서드만 인수에서 읽는다',
      'difference는 인수의 실제 원소 수를 세어 작은 쪽을 돈다',
      'intersection의 결과는 늘 원래 Set의 순서다',
    ])
  })

  it('명세 절 번호를 쓰지 않는다', () => {
    expect(mdx).not.toMatch(/\b\d+\.\d+\.\d+\b/)
  })
})

// --- 링크 ------------------------------------------------------------------------------------------

describe('링크', () => {
  const linked = new Set([...mdx.matchAll(/\(\/concepts\/([a-z-]+)\)/g)].map((m) => m[1]))

  it('본문이 가리키는 개념이 meta.related와 같은 집합이다', () => {
    expect(linked).toEqual(new Set(concept.related))
  })

  it('본문 링크는 모두 등록된 개념 폴더를 가리킨다', () => {
    for (const slug of linked)
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
  })
})

// --- 줄 번호 고정 ----------------------------------------------------------------------------------

describe('본문이 가리키는 예제 줄', () => {
  it('"N행" 지칭이 예제 파일의 해당 줄 내용과 맞는다', () => {
    expect(exampleLine(1, 3)).toContain('a.union(m)')
    expect(exampleLine(1, 5)).toContain('a.union([5])')
    expect(exampleLine(1, 7)).toContain('console.log(e.name)')
    expect(exampleLine(1, 9)).toContain('a.size')
    expect(exampleLine(1, 10)).toContain('var like = {')
    expect(exampleLine(1, 11)).toContain('a.union(like)')
    expect(exampleLine(2, 8)).toContain('a.union(b)')
    expect(exampleLine(2, 9)).toContain('console.log(log.join')
    expect(exampleLine(2, 11)).toContain('a.difference(b)')
    expect(exampleLine(2, 12)).toContain('console.log(log.join')
    expect(exampleLine(2, 14)).toContain('keys: 1')
    expect(exampleLine(2, 19)).toContain('a.union({ has()')
    expect(exampleLine(3, 10)).toContain('a.difference(setLike(10))')
    expect(exampleLine(3, 12)).toContain('a.difference(setLike(1))')
    expect(exampleLine(4, 2)).toContain('a.intersection(new Set([3, 2]))')
    expect(exampleLine(4, 3)).toContain('a.intersection(new Set([3, 2, 9, 8]))')
    expect(exampleLine(4, 4)).toContain('a.difference(new Set([3]))')
    expect(exampleLine(4, 5)).toContain('new Set([3, 1]).union(new Set([2, 1, 0]))')
    expect(exampleLine(5, 10)).toContain('a.isSubsetOf(setLike(1, [1, 2]))')
    expect(exampleLine(5, 12)).toContain('a.isSubsetOf(setLike(2, [1, 2]))')
    expect(exampleLine(5, 14)).toContain('a.isSupersetOf(setLike(3, [1]))')
  })
})
