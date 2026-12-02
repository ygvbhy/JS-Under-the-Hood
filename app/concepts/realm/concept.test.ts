import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { exampleFilesByNumber } from '../../../tests/helpers/result-tables'
import { concept } from './meta'

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const compareExample = concept.examples.find((e) => e.file === 'compare-table.html')!

// 이 테스트는 Node에서 브라우저 예제를 실행하지 않는다. 결과의 근거는 Chromium 실행 출력(expectedOutput)이고, 실행 대조는 tests/examples.test.ts가 한다.
describe('확인 방법 정리표', () => {
  const rows = tableBody(mdx, [
    '값',
    'instanceof Array',
    'instanceof W.Array',
    'Array.isArray',
    'toString 태그',
    'constructor === Array',
  ])

  it('행 수가 compare-table 예제의 출력 줄 수와 같다', () => {
    expect(rows).toHaveLength(compareExample.expectedOutput.length)
  })

  it('행마다 칸이 예제의 출력 줄(JSON 배열)과 칸 단위로 같다', () => {
    rows.forEach((row, i) => {
      const expected = (JSON.parse(compareExample.expectedOutput[i]) as unknown[]).map(String)
      expect(row, `행 ${i + 1}`).toEqual(expected)
    })
  })

  it('compare-table 예제는 확인 방법 정리표 제목 아래에 한 번만 나온다', () => {
    const fence = '```html file=./examples/compare-table.html'
    expect(mdx.split(fence)).toHaveLength(2)
    expect(mdx.indexOf('### 확인 방법 정리표')).toBeGreaterThanOrEqual(0)
    expect(mdx.indexOf(fence)).toBeGreaterThan(mdx.indexOf('### 확인 방법 정리표'))
    expect(exampleFilesByNumber(mdx).has(7)).toBe(false)
  })
})

// content.mdx의 PredictQuiz를 읽어 정답 선택지가 예제의 expectedOutput을 ' / '로 이은 문자열과 같은지 검사한다.
describe('퀴즈 정답', () => {
  const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
    const body = m[1]
    const question = body.match(/question="([^"]*)"/)![1]
    const choicesSource = body.match(/choices=\{\[([\s\S]*?)\]\}/)![1]
    const choices = [...choicesSource.matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((c) => c[1])
    const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
    const example = Number(question.match(/예제 (\d+)/)![1])
    return { choices, answer, example }
  })
  const files = exampleFilesByNumber(mdx)
  const numbers = [1, 2, 3, 4, 5, 6]

  it('예제 번호가 1~6이고 파일이 meta.examples의 앞 여섯 개와 같은 순서다', () => {
    expect([...files.keys()]).toEqual(numbers)
    expect(quizzes.map((q) => q.example)).toEqual(numbers)
    expect(numbers.map((n) => files.get(n))).toEqual(
      concept.examples.slice(0, 6).map((e) => e.file),
    )
  })

  it.each(numbers)('예제 %i 퀴즈: 정답 선택지가 expectedOutput을 " / "로 이은 문자열이다', (n) => {
    const example = concept.examples.find((e) => e.file === files.get(n))
    expect(example, `${files.get(n)}이 meta.examples에 없습니다`).toBeDefined()
    const quiz = quizzes.find((q) => q.example === n)!
    const expected = example!.expectedOutput.join(' / ')
    expect(quiz.choices[quiz.answer]).toBe(expected)
    expect(new Set(quiz.choices).size).toBe(quiz.choices.length)
    expect(quiz.choices.filter((c) => c === expected)).toHaveLength(1)
  })

  it('정답 위치(answer)가 예제마다 모두 같지는 않다', () => {
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(1)
  })
})

describe('메타 조건', () => {
  it('title·summary·tags에 "객체"가 없어 홈의 "객체" 검색에 걸리지 않는다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
  })

  it('order는 379이고 category는 objects다', () => {
    expect(concept.order).toBe(379)
    expect(concept.category).toBe('objects')
  })

  it('예제는 모두 browser 런타임이고 id·file 7개가 순서대로 있다', () => {
    expect(concept.examples.every((e) => e.runtime === 'browser')).toBe(true)
    expect(concept.examples.map((e) => [e.id, e.file])).toEqual([
      ['cross-realm-array', 'cross-realm-array.html'],
      ['intrinsics', 'intrinsics.html'],
      ['errors', 'errors.html'],
      ['species', 'species.html'],
      ['symbols', 'symbols.html'],
      ['structured-clone', 'structured-clone.html'],
      ['compare-table', 'compare-table.html'],
    ])
  })
})

describe('예제 파일', () => {
  const sources = concept.examples.map((e) => ({
    file: e.file,
    source: readFileSync(join(dir, 'examples', e.file), 'utf8'),
  }))

  it.each(sources.map((s) => [s.file, s.source]))(
    '%s: srcdoc iframe를 쓰고 srcdoc 안에 console이 없다',
    (_file, source) => {
      expect(source).toContain('<iframe srcdoc="')
      const srcdocs = [...source.matchAll(/<iframe srcdoc="([^"]*)"/g)].map((m) => m[1])
      expect(srcdocs.length).toBeGreaterThan(0)
      for (const srcdoc of srcdocs) expect(srcdoc).not.toContain('console')
    },
  )

  it.each(sources.map((s) => [s.file, s.source]))(
    '%s: eval·Function 생성자가 없다',
    (_file, source) => {
      expect(source).not.toMatch(/\beval\b/)
      expect(source).not.toMatch(/\bFunction\(/)
      expect(source).not.toMatch(/new Function/)
    },
  )

  it('compare-table을 뺀 예제에는 JSON이 없다', () => {
    for (const { file, source } of sources) {
      if (file === 'compare-table.html') continue
      expect(source, file).not.toContain('JSON')
    }
  })

  it.each(sources.map((s) => [s.file, s.source]))(
    '%s: ASCII만 쓰고 끝 줄바꿈이 하나다',
    (_file, source) => {
      expect([...source].every((c) => c.charCodeAt(0) < 128)).toBe(true)
      expect(source.endsWith('\n')).toBe(true)
      expect(source.endsWith('\n\n')).toBe(false)
    },
  )
})
