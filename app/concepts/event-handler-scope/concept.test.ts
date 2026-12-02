import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { exampleFilesByNumber } from '../../../tests/helpers/result-tables'
import { concept } from './meta'

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')

// 이 테스트는 Node에서 브라우저 예제를 실행하지 않는다. 결과의 근거는 Chromium 실행 출력(expectedOutput)이고, 실행 대조는 tests/examples.test.ts가 한다.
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

  it('예제 번호가 1~6이고 파일이 meta.examples와 같은 순서다', () => {
    expect([...files.keys()]).toEqual(numbers)
    expect(quizzes.map((q) => q.example)).toEqual(numbers)
    expect(numbers.map((n) => files.get(n))).toEqual(concept.examples.map((e) => e.file))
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

  it('order는 385이고 category는 browser다', () => {
    expect(concept.order).toBe(385)
    expect(concept.category).toBe('browser')
  })

  it('goals에 백틱이 없고 summary는 160자 이하다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('예제는 모두 browser 런타임이고 id·file 6개가 순서대로 있다', () => {
    expect(concept.examples.every((e) => e.runtime === 'browser')).toBe(true)
    expect(concept.examples.map((e) => [e.id, e.file])).toEqual([
      ['scope-chain', 'scope-chain.html'],
      ['event-parameter', 'event-parameter.html'],
      ['scope-boundary', 'scope-boundary.html'],
      ['live-element', 'live-element.html'],
      ['body-onload', 'body-onload.html'],
      ['unscopables', 'unscopables.html'],
    ])
  })
})

describe('예제 파일', () => {
  const sources = concept.examples.map((e) => ({
    file: e.file,
    source: readFileSync(join(dir, 'examples', e.file), 'utf8'),
  }))

  it.each(sources.map((s) => [s.file, s.source]))(
    '%s: eval·Function 생성자·try가 없다',
    (_file, source) => {
      expect(source).not.toMatch(/\beval\b/)
      expect(source).not.toMatch(/\bFunction\(/)
      expect(source).not.toMatch(/new Function/)
      expect(source).not.toMatch(/\btry\b/)
    },
  )

  it.each(sources.map((s) => [s.file, s.source]))(
    '%s: ASCII만 쓰고 끝 줄바꿈이 하나다',
    (_file, source) => {
      expect([...source].every((c) => c.charCodeAt(0) < 128)).toBe(true)
      expect(source.endsWith('\n')).toBe(true)
      expect(source.endsWith('\n\n')).toBe(false)
    },
  )

  it('body-onload.html은 document.body.onload를 읽지 않는다(Chromium과 표준이 다른 경로)', () => {
    const source = sources.find((s) => s.file === 'body-onload.html')!.source
    expect(source).not.toContain('document.body.onload')
  })

  it('event-parameter.html은 함수의 name을 쓰지 않는다(표준대로면 자기 name이 없는데 Chromium은 onclick을 가진다)', () => {
    const source = sources.find((s) => s.file === 'event-parameter.html')!.source
    expect(source).not.toContain('.name')
  })
})
