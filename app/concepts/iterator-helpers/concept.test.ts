import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept } from './meta'
import { methodRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4, 5, 6, 7]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')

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
  it('예제 7개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'lazy-map',
      'pull-order',
      'take-close',
      'no-return',
      'break-close',
      'find-close',
      'which-iterators',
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
  output: string
  matrix: string
  patch: (c: string) => string
}

// 모델이 쓰는 함수 정의(예제 코드 앞에 붙인다).
const EAGER_MAP =
  'function eagerMap(it, f) { var out = []; var r; while (!(r = it.next()).done) out.push(f(r.value)); return out.values(); }\n'
const BATCH_MAP =
  'function batchMap(it, f) { var buf = null; return { next() { if (!buf) { var vals = []; var r; while (!(r = it.next()).done) vals.push(r.value); buf = vals.map(f).values(); } return buf.next(); } }; }\n'
const EAGER_CLOSE_TAKE =
  'function eagerCloseTake(it, k) { var left = k; var h = { next() { if (left === 0) return { value: undefined, done: true }; left--; var r = it.next(); if (left === 0) it.return(); return r; } }; return Object.setPrototypeOf(h, Iterator.prototype); }\n'
const NO_CLOSE_TAKE =
  'function noCloseTake(it, k) { var left = k; var h = { next() { if (left === 0) return { value: undefined, done: true }; left--; return it.next(); } }; return Object.setPrototypeOf(h, Iterator.prototype); }\n'
const NO_RETURN =
  'function noReturn(h) { return { [Symbol.iterator]() { return this; }, next() { return h.next(); } }; }\n'

// 치환 대상은 예제 원문에서 정확히 한 번 나와야 한다(rep).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output:
      'next 1 / map 1 / next 2 / map 2 / next 3 / map 3 / next 4 / map을 부른 뒤 / {"value":10,"done":false} / {"value":20,"done":false}',
    matrix: '×××××××',
    patch: (c) => EAGER_MAP + rep(c, 'counter(3).map(', 'eagerMap(counter(3), ', 1),
  },
  {
    id: '1B',
    example: 1,
    output:
      'map을 부른 뒤 / next 1 / next 2 / next 3 / next 4 / map 1 / map 2 / map 3 / {"value":10,"done":false} / {"value":20,"done":false}',
    matrix: '○○×××××',
    patch: (c) => BATCH_MAP + rep(c, 'counter(3).map(', 'batchMap(counter(3), ', 1),
  },
  {
    id: '2A',
    example: 2,
    output:
      'filter 1 / filter 2 / filter 3 / filter 4 / map 2 / map 4 / [4,16] / --- / filter 1 / filter 2 / filter 3 / filter 4 / map 2 / map 4 / [4,16]',
    matrix: '○○○○○○○○○○×××○○',
    patch: (c) =>
      rep(
        c,
        'nums.values().filter(isEven).map(square).toArray()',
        'nums.values().toArray().filter(isEven).map(square)',
        1,
      ),
  },
  {
    id: '3A',
    example: 3,
    output:
      'next 1 / {"value":1,"done":false} / next 2 / return / {"value":2,"done":false} / 두 값을 받은 뒤 / {"done":true} / {"done":true} / next 1 / next 2 / return / [1,2]',
    matrix: '○○○×××○○○○○○',
    patch: (c) =>
      EAGER_CLOSE_TAKE +
      rep(
        rep(c, 'naturals().take(2);', 'eagerCloseTake(naturals(), 2);', 1),
        'naturals().take(2).toArray()',
        'eagerCloseTake(naturals(), 2).toArray()',
        1,
      ),
  },
  {
    id: '3B',
    example: 3,
    output:
      'next 1 / {"value":1,"done":false} / next 2 / {"value":2,"done":false} / 두 값을 받은 뒤 / {"done":true} / {"done":true} / next 1 / next 2 / [1,2]',
    matrix: '○○○○○×○×××××',
    patch: (c) =>
      NO_CLOSE_TAKE +
      rep(
        rep(c, 'naturals().take(2);', 'noCloseTake(naturals(), 2);', 1),
        'naturals().take(2).toArray()',
        'noCloseTake(naturals(), 2).toArray()',
        1,
      ),
  },
  {
    id: '4A',
    example: 4,
    output: 'undefined / [1,2] / []',
    matrix: '○○×',
    patch: (c) => rep(c, 'it.take(2).toArray()', 'it.toArray().slice(0, 2)', 1),
  },
  {
    id: '4B',
    example: 4,
    output: 'undefined / [1,2] / [4,5]',
    matrix: '○○×',
    patch: (c) => rep(c, 'it.take(2).toArray()', 'it.take(3).toArray().slice(0, 2)', 1),
  },
  {
    id: '5A',
    example: 5,
    output: 'next 1 / 10 / next 2 / 20 / --- / return / {"done":true} / {"done":true}',
    matrix: '○○○○×××○×',
    patch: (c) =>
      NO_RETURN +
      rep(
        c,
        'for (var x of naturals().map((v) => v * 10)) {',
        'for (var x of noReturn(naturals().map((v) => v * 10))) {',
        1,
      ),
  },
  {
    id: '5B',
    example: 5,
    output: 'next 1 / 10 / next 2 / 20 / return / --- / {"done":true} / {"done":true}',
    matrix: '○○○○○○×○×',
    patch: (c) =>
      rep(
        c,
        'console.log(JSON.stringify(unused.return()));',
        'unused = [].values().map((v) => v);\nconsole.log(JSON.stringify(unused.return()));',
        1,
      ),
  },
  {
    id: '6A',
    example: 6,
    output: 'filter를 부른 뒤 / next 1 / next 2 / next 3 / next 4 / next 5 / next 6 / 6',
    matrix: '○○○○○○○××',
    patch: (c) => rep(c, 'lazy.find((x) => x > 4)', 'lazy.filter((x) => x > 4).next().value', 1),
  },
  {
    id: '7A',
    example: 7,
    output: 'function / true function / [1,1] / function true / true true',
    matrix: '××○○×',
    patch: (c) =>
      rep(
        c,
        'var plain = { next() { return { value: 1, done: false }; } };',
        'var plain = Object.setPrototypeOf({ next() { return { value: 1, done: false }; } }, Iterator.prototype);',
        1,
      ),
  },
  {
    id: '7B',
    example: 7,
    output: 'undefined / false function / [1,1] / function false / true false',
    matrix: '○○○×○',
    patch: (c) =>
      rep(
        c,
        'Iterator.from(arrayIt) === arrayIt',
        'Iterator.from({ next() { return arrayIt.next(); } }) === arrayIt',
        1,
      ),
  },
]

const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const modelById = (id: string) => MODELS.find((m) => m.id === id)!
const substitute = (m: Model) => m.patch(src(m.example))
// 정답 줄 수 기준으로 같은 순서의 줄끼리 비교한다.
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (lines(m.output)[i] === line ? '○' : '×'))
    .join('')

describe('오답 모델', () => {
  it('모델이 12개이고 예제마다 정한 개수다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '3A',
      '3B',
      '4A',
      '4B',
      '5A',
      '5B',
      '6A',
      '7A',
      '7B',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([2, 1, 2, 2, 2, 1, 2])
  })

  it.each(MODELS.map((m) => [m.id, m] as const))(
    '모델 %s: 치환한 코드가 모델 출력을 내고(strict 접두에도 같다) ○× 표시가 정한 값이며 정답과 다른 줄이 있다',
    (_id, m) => {
      const code = substitute(m)
      expect(runExample(code).join(' / ')).toBe(m.output)
      expect(runExample(STRICT + code).join(' / ')).toBe(m.output)
      expect(matrixOf(m)).toBe(m.matrix)
      expect(m.matrix).toContain('×')
    },
  )

  it('결과와 이유 절이 모델마다 이름·출력·○× 표시를 함께 적는다', () => {
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      // 모델 이름부터 다음 모델 이름 전까지를 한 문장 덩어리로 자른다.
      const chunks = section.split(/(?=모델 \d[A-C]+\()/).filter((c) => c.startsWith('모델 '))
      expect(
        chunks.map((c) => c.slice(0, c.indexOf('('))),
        `예제 ${n}`,
      ).toEqual(modelsOf(n).map((m) => `모델 ${m.id}`))
      for (const [i, m] of modelsOf(n).entries()) {
        expect(chunks[i], m.id).toContain(`값 \`${m.output}\`입니다(${m.matrix})`)
      }
    }
  })

  it('모델 이름이 본문에서 가리키는 모델이 실제로 있다', () => {
    const ids = new Set(MODELS.map((m) => m.id))
    for (const [, id] of mdx.matchAll(/모델 (\d[A-C]+)/g)) expect(ids.has(id), id).toBe(true)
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
  it('퀴즈가 예제마다 하나씩 7개 있고 정답 위치(0부터)가 0·1·1·2·0·1·2이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([0, 1, 1, 2, 0, 1, 2])
  })

  it("선택지는 [실제 출력, 모델 출력들]의 줄을 ' / '로 이은 값이고 순서가 정한 대로이며 정답은 실제 출력이다", () => {
    const o = (id: string) => modelById(id).output
    const a = answerText
    expect(quizzes[0].choices).toEqual([a(1), o('1A'), o('1B')])
    expect(quizzes[1].choices).toEqual([o('2A'), a(2)])
    expect(quizzes[2].choices).toEqual([o('3A'), a(3), o('3B')])
    expect(quizzes[3].choices).toEqual([o('4A'), o('4B'), a(4)])
    expect(quizzes[4].choices).toEqual([a(5), o('5A'), o('5B')])
    expect(quizzes[5].choices).toEqual([o('6A'), a(6)])
    expect(quizzes[6].choices).toEqual([o('7A'), o('7B'), a(7)])
    for (const x of quizzes) {
      const expected = new Set([answerText(x.example), ...modelsOf(x.example).map((m) => m.output)])
      expect(new Set(x.choices), `예제 ${x.example}`).toEqual(expected)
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
        const m = MODELS.find((mm) => mm.example === x.example && mm.output === c)
        if (m) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
      }
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 7개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { methodRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(7)
    resultRows.forEach((row, i) => {
      expect(row.example.startsWith(`예제 ${i + 1}: `), row.example).toBe(true)
      expect(row.output).toBe(answerText(i + 1))
      expect(mdx, row.example).toContain(`### ${row.example}\n`)
      noBacktick(row.example)
      noBacktick(row.output)
    })
  })
})

// 비교 표와 확인용 코드의 원본. 값 1, 2, 3을 내고 next와 return을 log에 기록한다(본문에 같은 글자로 적혀 있다).
const SRC =
  "var log = []; function src() { var n = 0; return Object.setPrototypeOf({ next() { n++; log.push('next ' + n); return n <= 3 ? { value: n, done: false } : { value: undefined, done: true }; }, return() { log.push('return'); return { done: true }; } }, Iterator.prototype); }"

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글 4개가 정한 값이며 11행이다', () => {
    expect(mdx).toContain('{methodRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['호출', '돌려주는 것', '부르는 동안 원본 기록', '결과'])
      expect(mdx, h).toContain(`{'${h}'}`)
    expect(methodRows).toHaveLength(11)
    for (const row of methodRows) for (const v of Object.values(row)) noBacktick(v)
    // React key(call)가 겹치지 않는다
    expect(new Set(methodRows.map((r) => r.call)).size).toBe(11)
  })

  it('표 앞 문장이 원본을 가리키고 표가 동작 원리 절의 닫기 축 끝(Iterator.prototype 축 앞)에 있다', () => {
    const at = principle.indexOf('{methodRows.map')
    expect(at).toBeGreaterThan(principle.indexOf('### 헬퍼 결과를 닫으면 원본도 닫힌다'))
    expect(at).toBeLessThan(principle.indexOf('### 헬퍼는 Iterator.prototype에 있다'))
    expect(mdx).toContain('원본은 위 확인용 코드의 `src()`입니다')
    expect(mdx).toContain(
      '결과 칸은 헬퍼 결과이면 `Object.prototype.toString`의 결과이고, 그 밖에는 `JSON.stringify`한 값입니다.',
    )
  })

  // 결과 칸 표시: 헬퍼(객체)는 Object.prototype.toString, 그 밖에는 JSON.stringify 값
  const SHOW =
    "var show = (r) => (r !== null && typeof r === 'object' && !Array.isArray(r) ? Object.prototype.toString.call(r) : String(JSON.stringify(r)));\n" +
    "var kind = (r) => (r !== null && typeof r === 'object' ? (Array.isArray(r) ? '배열' : '헬퍼 결과') : typeof r === 'boolean' ? '불리언' : r === undefined ? 'undefined' : '값');\n"

  it.each(methodRows.map((r) => [r.call, r] as const))(
    '행 %s: 같은 원본에 호출한 기록·결과·종류가 칸과 같다',
    (_call, row) => {
      const code = `${SRC}\n${SHOW}var r = src().${row.call};\nconsole.log(log.join(' / ') || '없음');\nconsole.log(show(r));\nconsole.log(kind(r));`
      expect(runExample(code)).toEqual([row.log, row.result, row.returns])
      expect(runExample(STRICT + code)).toEqual([row.log, row.result, row.returns])
    },
  )

  it('표 뒤 문장이 헬퍼를 돌려주는 다섯 메서드와 닫는 세 메서드를 적는다', () => {
    expect(mdx).toContain(
      '헬퍼 결과를 돌려주는 다섯 메서드(`map`·`filter`·`take`·`drop`·`flatMap`)',
    )
    expect(mdx).toContain(
      '`some`·`every`·`find`는 원본이 끝나기 전에 결과가 정해지면(`some`은 참, `every`는 거짓, `find`는 찾은 값) `return`을 부르고, 원본을 끝까지 읽은 경우에는 부르지 않습니다.',
    )
    expect(
      methodRows.filter((r) => r.returns === '헬퍼 결과').map((r) => r.call.split('(')[0]),
    ).toEqual(['map', 'filter', 'take', 'drop', 'flatMap'])
    expect(
      methodRows.filter((r) => r.log.includes('return')).map((r) => r.call.split('(')[0]),
    ).toEqual(['some', 'every', 'find'])
  })
})

// --- 확인용 코드(본문 설명 값) --------------------------------------------------------------------

describe('확인용 코드', () => {
  // 축 3: 원본이 한도 전에 끝나면 take는 닫지 않는다. 원본은 본문에 처음 적힌 SRC다.
  it('take(5).toArray()는 next 네 번, return 없음, [1,2,3]이고 본문이 원본과 코드를 적는다', () => {
    const code = `${SRC}\nvar a = src().take(5).toArray();\nconsole.log(log.join(' / '));\nconsole.log(JSON.stringify(a));`
    expect(runExample(code)).toEqual(['next 1 / next 2 / next 3 / next 4', '[1,2,3]'])
    expect(runExample(STRICT + code)).toEqual(['next 1 / next 2 / next 3 / next 4', '[1,2,3]'])
    expect(mdx).toContain(`\`${SRC}\``)
    expect(mdx).toContain('`src().take(5).toArray()`')
    expect(mdx).toContain(
      '`log`는 `next 1 / next 2 / next 3 / next 4`이고 `return`은 없으며 결과는 `[1,2,3]`입니다',
    )
    // 원본이 처음 정의되는 곳은 take 축이다
    expect(principle.indexOf(SRC)).toBeGreaterThan(principle.indexOf('### take는 한도를'))
    expect(principle.indexOf(SRC)).toBeLessThan(
      principle.indexOf('### return이 없는 원본은 닫아도'),
    )
  })

  // 축 5: 끝까지 못 찾으면 find는 닫지 않는다.
  it('find((x) => x > 5)는 next 네 번, return 없음, undefined이고 본문이 코드를 적는다', () => {
    const code = `${SRC}\nvar b = src().find((x) => x > 5);\nconsole.log(log.join(' / '));\nconsole.log(String(b));`
    expect(runExample(code)).toEqual(['next 1 / next 2 / next 3 / next 4', 'undefined'])
    expect(runExample(STRICT + code)).toEqual(['next 1 / next 2 / next 3 / next 4', 'undefined'])
    expect(mdx).toContain('`src().find((x) => x > 5)`')
    expect(mdx).toContain(
      '`log`는 `next 1 / next 2 / next 3 / next 4`이고 `return`은 없으며 결과는 `undefined`입니다',
    )
  })

  // 본문 인수 검사 항목: 검사에 실패하면 예외 전에 원본을 닫는다(값은 꺼내지 않는다)
  it('src().take(-1)은 RangeError 전에 return만 부르고 next는 없다', () => {
    const code = `${SRC}\ntry { src().take(-1); } catch (e) { console.log(e.name); }\nconsole.log(log.join(' / '));`
    expect(runExample(code)).toEqual(['RangeError', 'return'])
    expect(runExample(STRICT + code)).toEqual(['RangeError', 'return'])
    expect(mdx).toContain('`src().take(-1)`을 부르면 `RangeError` 전에 `return`이 불립니다')
  })

  // 본문 "닫는다" 정의 문장: return이 객체가 아닌 값을 돌려주면 TypeError, 닫는 이유가 예외면 그 예외가 그대로 나간다
  it('return이 undefined를 돌려주는 원본은 닫기에서 TypeError, 예외로 닫을 때는 그 예외가 나간다', () => {
    const bad = rep(
      SRC,
      'return { done: true }; } }, Iterator',
      'return undefined; } }, Iterator',
      1,
    )
    const a = `${bad}\ntry { src().take(1).toArray(); } catch (e) { console.log(e.name); }\nconsole.log(log.join(' / '));`
    expect(runExample(a)).toEqual(['TypeError', 'next 1 / return'])
    const b = `${bad}\ntry { src().map(() => { throw new RangeError('x'); }).toArray(); } catch (e) { console.log(e.name); }\nconsole.log(log.join(' / '));`
    expect(runExample(b)).toEqual(['RangeError', 'next 1 / return'])
    expect(mdx).toContain('부른 `return`이 객체가 아닌 값을 돌려주면 TypeError가 납니다')
    expect(mdx).toContain('닫는 이유가 예외일 때는 그 예외가 그대로 나갑니다')
  })

  // 비교 표 아래 문장: 원본을 끝까지 읽으면 some·every는 닫지 않는다
  it('src().some((x) => x === 9)와 every((x) => x < 9)는 next 네 번, return 없음', () => {
    const code = `${SRC}\nconsole.log(src().some((x) => x === 9));\nconsole.log(log.join(' / '));\nlog = [];\nconsole.log(src().every((x) => x < 9));\nconsole.log(log.join(' / '));`
    const want = [
      'false',
      'next 1 / next 2 / next 3 / next 4',
      'true',
      'next 1 / next 2 / next 3 / next 4',
    ]
    expect(runExample(code)).toEqual(want)
    expect(runExample(STRICT + code)).toEqual(want)
    expect(mdx).toContain(
      '`src().some((x) => x === 9)`를 부르면 `next 1`~`next 4`만 남고 `return`은 없습니다',
    )
  })

  it('헬퍼 결과의 프로토타입 체인에 Iterator.prototype이 있고 toString 태그가 Iterator Helper다', () => {
    const code =
      'var h = [1, 2].values().map((x) => x);\nconsole.log(Object.prototype.toString.call(h));\nconsole.log(Object.getPrototypeOf(Object.getPrototypeOf(h)) === Iterator.prototype);\nconsole.log(h instanceof Iterator);'
    expect(runExample(code)).toEqual(['[object Iterator Helper]', 'true', 'true'])
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-16 현재 초안(tc39.es/ecma262)과 ES2025판에서 문자 그대로 같은 문장만 쓴다.
  it('두 판에 글자가 같은 문장 3개를 그대로 인용한다', () => {
    for (const q of [
      'Let value be ? IteratorStepValue(iterated).',
      'Return ? IteratorClose(iterated, ReturnCompletion(undefined)).',
      'If ToBoolean(result) is true, return ? IteratorClose(iterated, NormalCompletion(value)).',
    ])
      expect(mdx, q).toContain(`> \`${q}\``)
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(3)
  })

  it('판마다 다른 내부 칸 이름을 쓰지 않는다', () => {
    expect(mdx).not.toMatch(/UnderlyingIterator/)
    expect(concept.simplifications.join(' ')).not.toMatch(/UnderlyingIterator/)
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

  it('동작 원리 h3가 정한 7개 목록이다', () => {
    expect([...principle.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([
      'map·filter·take는 부를 때 원본에서 값을 꺼내지 않는다',
      '값은 하나씩 체인을 지나간다',
      'take는 한도를 채운 뒤 다음 next에서 원본을 닫는다',
      'return이 없는 원본은 닫아도 그대로다',
      '헬퍼 결과를 닫으면 원본도 닫힌다',
      '헬퍼는 Iterator.prototype에 있다',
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
  // - '저장', '기억', '보관': 엔진이 값을 어떤 형태로 두는지 구현을 서술하는 말이다(명세는 정하지 않음).
  // - '항상': 이 페이지의 결과는 조건부(return이 있을 때 등)다.
  // - '지연 평가': 명세 용어가 아니다(본문은 "next가 불릴 때 한 단계씩"으로 푼다. 태그에만 둔다).
  it('본문과 meta 문자열에 금지 표현이 없다', () => {
    for (const bad of ['저장', '기억', '보관', '항상']) {
      expect(mdx, bad).not.toContain(bad)
      for (const s of metaStrings) expect(s, bad).not.toContain(bad)
    }
    expect(mdx).not.toContain('지연 평가')
    // GetIteratorDirect가 원본의 next를 꺼내므로 "부를 때 아무것도 하지 않는다"는 틀리다
    // ("닫는다" 정의 문장의 "없으면 아무것도 하지 않습니다"는 걸리지 않게 문맥으로 한정한다)
    const forbidden = /(부를 때|부르는 순간|부르는 동안|불러도)[^.]{0,20}아무것도/
    expect(mdx).not.toMatch(forbidden)
    for (const s of metaStrings) expect(s).not.toMatch(forbidden)
    // "take는 원본을 끝낸다/닫는다"로 일반화하지 않고, 원본에 return이 있으면 부른다고 한정한다
    expect(mdx).not.toMatch(/take(\(\d+\))?[는은] 원본을 (끝|닫)/)
    expect(mdx).toContain(
      'IteratorClose는 원본에 `return` 메서드가 있으면 부르고, 없으면 아무것도 하지 않습니다',
    )
    // 헬퍼 결과를 제너레이터 객체라 부르지 않는다(명세는 next를 제너레이터 객체의 next와 같은 연산으로 정의할 뿐)
    expect(mdx).not.toMatch(/헬퍼 결과[는은이가]? 제너레이터 객체/)
    for (const s of metaStrings) expect(s).not.toContain('제너레이터 객체')
    // 감싼 이터레이터의 return 동작과 예제 7의 [1,1]을 엮지 않는다
    expect(mdx).toContain('감싼 이터레이터의 `return` 동작')
    // 자기 자신을 돌려주는 것과 체인에 Iterator.prototype이 있는 것은 별개 조건이다(둘 다 있는 배열 이터레이터만 그대로)
    expect(mdx).toContain(
      '`Symbol.iterator`가 자기 자신을 돌려주고, 체인에 `Iterator.prototype`도 있어',
    )
    expect(mdx).not.toContain('`Symbol.iterator`가 자기 자신을 돌려주는 이터레이터는')
  })

  it("title·summary·tags에 '객체'가 없고 summary는 160자 이하이다", () => {
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect([...concept.summary].length).toBeLessThanOrEqual(160)
  })

  it('예제 절 첫머리에 줄 번호 규칙과 JSON.stringify 안내를 적는다', () => {
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).toContain('결과 객체와 배열은 `JSON.stringify`로 찍습니다.')
  })

  it('본문 내부 링크가 정한 7개 개념만 가리키고 모두 related에 있다', () => {
    const slugs = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1]))
    expect([...slugs].sort()).toEqual(
      [
        'array-higher-order-functions',
        'generator',
        'iterable-for-of',
        'json',
        'match-all',
        'prototype-chain',
        'set-prototype-of',
        'type-checking',
      ].sort(),
    )
    for (const slug of slugs) expect(concept.related, slug).toContain(slug)
  })

  it('simplifications가 개념 이름으로 가리키는 페이지가 related에 있다', () => {
    const text = concept.simplifications.join('\n')
    for (const [name, slug] of [
      ['제너레이터', 'generator'],
      ['이터러블과 for...of', 'iterable-for-of'],
      ['JSON', 'json'],
      ['matchAll', 'match-all'],
    ]) {
      expect(text, name).toContain(name)
      expect(concept.related, slug).toContain(slug)
    }
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'iterable-for-of',
      'array-higher-order-functions',
      'set-prototype-of',
    ])
  })
})
