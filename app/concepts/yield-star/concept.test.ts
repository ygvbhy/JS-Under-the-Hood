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
// Prettier가 문장 속 별표를 \*로 이스케이프하므로(렌더링 결과는 같다) 비교할 때는 되돌린다.
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8').replace(/\\\*/g, '*')
const NUMBERS = [1, 2, 3, 4, 5, 6]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 예외로 끝나는 코드의 던져진 값을 돌려준다(끝까지 실행되면 undefined).
function thrown(code: string): unknown {
  try {
    runExample(code)
  } catch (e) {
    return e
  }
  return undefined
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 6개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'forward-next-throw',
      'forward-return',
      'missing-throw',
      'array-delegate',
      'for-of-vs-yield-star',
      'pass-through',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('제목 그대로의 코드: 위임 중 g.throw("E")는 안쪽 catch에서 잡힌다', () => {
    const code = `function* inner() { try { yield 1; } catch (e) { yield 'caught ' + e; } }
function* outer() { yield* inner(); }
var g = outer(); g.next();
console.log(JSON.stringify(g.throw('E')));`
    expect(runExample(code)).toEqual(['{"value":"caught E","done":false}'])
    expect(runExample(STRICT + code)).toEqual(['{"value":"caught E","done":false}'])
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// 모델의 감싸개 도우미(코드 앞에 붙인다)
const HELP = {
  fwdNoArg:
    'function fwdNoArg(it) { return { [Symbol.iterator]() { return this; }, next() { return it.next(); }, throw(e) { return it.throw(e); }, return(v) { return it.return(v); } }; }\n',
  noReturn:
    'function noReturn(it) { return { [Symbol.iterator]() { return this; }, next(v) { return it.next(v); }, throw(e) { return it.throw(e); } }; }\n',
  ignoreResult:
    'function ignoreResult(it) { return { [Symbol.iterator]() { return this; }, next(v) { return it.next(v); }, return(v) { it.return(v); return { value: v, done: true }; } }; }\n',
  copy: 'function copy(it) { return { [Symbol.iterator]() { return this; }, next(v) { var r = it.next(v); return { value: r.value, done: r.done }; } }; }\n',
  withFirst:
    'function withFirst(it, first) { var used = false; return { [Symbol.iterator]() { return this; }, next(v) { if (!used) { used = true; return it.next(first); } return it.next(v); } }; }\n',
}

type Sub = [string, string, number]
// output이 null이면 예외로 멈춰 출력이 없다(던져진 값은 thrownValue).
type Model = {
  id: string
  output: string[]
  subs: Sub[]
  help?: string
  matrix: string
  thrownValue?: string
  choice?: string
}

const substitute = (n: number, m: Model) => {
  let code = src(n)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count)
  return (m.help ?? '') + code
}

// 모델은 모두 예제 코드를 고쳐 실제로 실행한 값이다.
const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: '1A',
      output: [],
      matrix: '××',
      thrownValue: 'E',
      choice: '오류로 멈춘다(출력 없음)',
      subs: [
        ['  var r = yield* inner();', '  var r;\n  for (var v of inner()) {\n    yield v;\n  }', 1],
      ],
    },
    {
      id: '1C',
      output: ['["i1","i2","rec","o","done"]', 'got undefined | caught E | fin | r=ret'],
      matrix: '○×',
      help: HELP.fwdNoArg,
      subs: [['yield* inner();', 'yield* fwdNoArg(inner());', 1]],
    },
  ],
  2: [
    {
      id: '2A',
      output: ['{"value":"x","done":true}', 'outer fin', '{"value":"x","done":true}'],
      matrix: '○×××',
      help: HELP.noReturn,
      subs: [
        ['    yield* inner();', '    yield* noReturn(inner());', 1],
        ['  return(v) {', '  ret(v) {', 1],
      ],
    },
    {
      id: '2B',
      output: [
        '{"value":"x","done":true}',
        'inner fin | outer fin',
        'return(x)',
        '{"value":"x","done":true}',
      ],
      matrix: '○○○×',
      help: HELP.ignoreResult,
      subs: [['  yield* it;', '  yield* ignoreResult(it);', 1]],
    },
  ],
  3: [
    {
      id: '3A',
      output: ['closed | outer caught Error true'],
      matrix: '×',
      subs: [
        ['  return() {', '  throw(e) {\n    this.return();\n    throw e;\n  },\n  return() {', 1],
      ],
    },
    {
      id: '3B',
      output: ['outer caught TypeError false'],
      matrix: '×',
      subs: [['  return() {', '  ret() {', 1]],
    },
  ],
  4: [
    {
      id: '4A',
      output: ['undefined undefined', 'caught Error true', 'true', '{"value":"x","done":true}'],
      matrix: '○×○○',
      subs: [['yield* [1, 2, 3];', 'yield* (function* () { yield 1; yield 2; yield 3; })();', 1]],
    },
  ],
  5: [
    {
      id: '5A',
      output: [
        'yield*: got undefined | fin | outer caught E',
        'for...of: got undefined | fin | outer caught E',
      ],
      matrix: '×○',
      subs: [['    yield* inner();', '    for (var v of inner()) {\n      yield v;\n    }', 1]],
    },
  ],
  6: [
    {
      id: '6A',
      output: ['a=B B C', 'true true'],
      matrix: '×○',
      help: HELP.withFirst,
      subs: [['  yield* it;', '  yield* withFirst(it, a);', 1]],
    },
    {
      id: '6B',
      output: ['a=B undefined C', 'false false'],
      matrix: '○×',
      help: HELP.copy,
      subs: [['  yield* it;', '  yield* copy(it);', 1]],
    },
  ],
}

const modelChoice = (m: Model) => m.choice ?? m.output.join(' / ')

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델 출력과 정답과의 줄별 일치 행렬', (n) => {
    for (const m of MODELS[n]) {
      const code = substitute(n, m)
      for (const prefix of ['', STRICT]) {
        if (m.thrownValue !== undefined) {
          expect(thrown(prefix + code), m.id).toBe(m.thrownValue)
        } else {
          expect(runExample(prefix + code), m.id).toEqual(m.output)
        }
      }
      const matrix = expectedOf(n)
        .map((line, i) => (m.output[i] === line ? '○' : '×'))
        .join('')
      expect(matrix, m.id).toBe(m.matrix)
    }
  })

  it('모델이 정확히 10개이다', () => {
    expect(NUMBERS.flatMap((n) => MODELS[n].map((m) => m.id))).toEqual([
      '1A',
      '1C',
      '2A',
      '2B',
      '3A',
      '3B',
      '4A',
      '5A',
      '6A',
      '6B',
    ])
  })

  it.each(NUMBERS)('예제 %i: 결과와 이유 절이 모델 출력과 ○× 표시를 그대로 적는다', (n) => {
    const section = mdx
      .split('## 결과와 이유')[1]
      .split(new RegExp(`\\n### 예제 ${n}\\n`))[1]
      .split('\n### ')[0]
    for (const m of MODELS[n]) {
      expect(section, m.id).toContain(`모델 ${m.id}(`)
      if (m.output.length > 0) expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
      else expect(section, m.id).toContain('출력 없이 멈춥니다')
      expect(section, m.id).toContain(`(${m.matrix})`)
    }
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
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·2·1·0·2이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 1, 0, 2])
  })

  it.each(NUMBERS)('예제 %i 퀴즈: 정답은 실제 출력, 오답은 모델 출력과 집합으로 같다', (n) => {
    const quiz = quizzes.find((x) => x.example === n)!
    const size = MODELS[n].length + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    expect(new Set(MODELS[n].map(modelChoice))).toEqual(new Set(wrong))
  })

  it('선택지의 순서가 정한 대로이다', () => {
    const byId = (n: number, id: string) => modelChoice(MODELS[n].find((m) => m.id === id)!)
    expect(quizzes[0].choices).toEqual([byId(1, '1A'), answerText(1), byId(1, '1C')])
    expect(quizzes[1].choices).toEqual([answerText(2), byId(2, '2A'), byId(2, '2B')])
    expect(quizzes[2].choices).toEqual([byId(3, '3A'), byId(3, '3B'), answerText(3)])
    expect(quizzes[3].choices).toEqual([byId(4, '4A'), answerText(4)])
    expect(quizzes[4].choices).toEqual([answerText(5), byId(5, '5A')])
    expect(quizzes[5].choices).toEqual([byId(6, '6A'), byId(6, '6B'), answerText(6)])
  })

  it('explanation 속성에는 큰따옴표가 없고 모델 이름을 모두 든다', () => {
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
    expect(mdx).toContain("import { resultRows, summaryRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows).toHaveLength(6)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      // 본문 예제 제목과 같은 문구이다
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
    })
  })

  it('표 칸에 백틱과 <가 없고 region·aria-label이 정한 문구이다', () => {
    for (const r of resultRows) expect(r.example + r.output).not.toMatch(/[`<]/)
    for (const r of summaryRows) expect(r.call + r.present + r.absent).not.toMatch(/[`<]/)
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(mdx).toContain(
      'aria-label="전달 규칙 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"',
    )
  })
})

// --- 확인용 탐침 ---------------------------------------------------------------------------------------

describe('본문의 확인용 코드(탐침)', () => {
  // [이름, 코드, 기대 출력 줄들, 본문에 그대로 적힌 문자열(없으면 null)]
  const probes: [string, string, string[], string | null][] = [
    [
      '제목 그대로: 안쪽 catch가 잡는다',
      `function* inner() { try { yield 1; } catch (e) { yield 'caught ' + e; } }
function* outer() { yield* inner(); }
var g = outer(); g.next(); console.log(JSON.stringify(g.throw('E')));`,
      ['{"value":"caught E","done":false}'],
      '{"value":"caught E","done":false}',
    ],
    [
      'throw 결과가 끝난 결과이면 yield* 식의 값이 된다',
      `function* inner() { try { yield 1; } catch (e) { return 'r2'; } }
function* outer() { var r = yield* inner(); yield 'r=' + r; }
var g = outer(); g.next(); console.log(JSON.stringify(g.throw('E')));`,
      ['{"value":"r=r2","done":false}'],
      '{"value":"r=r2","done":false}',
    ],
    [
      '안쪽 throw가 던지면 바깥 yield* 자리에서 잡힌다',
      `function* inner() { yield 1; }
function* outer() { try { yield* inner(); } catch (e) { return 'outer caught ' + e; } }
var g = outer(); g.next(); console.log(JSON.stringify(g.throw('E')));`,
      ['{"value":"outer caught E","done":true}'],
      '{"value":"outer caught E","done":true}',
    ],
    [
      '안쪽 return이 끝나지 않은 결과를 돌려주면 위임이 계속된다',
      `var it = { [Symbol.iterator]() { return this; }, next() { return { value: 'v', done: false }; }, return() { return { value: 'cleanup', done: false }; } };
function* outer() { yield* it; }
var g = outer(); g.next();
console.log(JSON.stringify(g.return('x')));
console.log(JSON.stringify(g.next()));`,
      ['{"value":"cleanup","done":false}', '{"value":"v","done":false}'],
      '{"value":"cleanup","done":false}',
    ],
    [
      '닫을 때 안쪽 return이 받은 인수 개수는 0이다',
      `var seen;
var it = { [Symbol.iterator]() { return this; }, next() { return { value: 1, done: false }; }, return() { seen = arguments.length; return {}; } };
function* outer() { yield* it; }
var g = outer(); g.next();
try { g.throw(new Error('boom')); } catch (e) { console.log(seen + ' ' + e.name); }`,
      ['0 TypeError'],
      null,
    ],
    [
      '바깥 finally의 yield가 끼어든다(배열)',
      `function* o() { try { yield* [1, 2, 3]; } finally { yield 'f'; } }
var g = o(); g.next();
console.log(JSON.stringify(g.return('x')));
console.log(JSON.stringify(g.next()));`,
      ['{"value":"f","done":false}', '{"value":"x","done":true}'],
      '{"value":"f","done":false}',
    ],
    [
      '바깥 finally의 yield가 끼어든다(제너레이터)',
      `function* inner() { yield 1; }
function* o() { try { yield* inner(); } finally { yield 'f'; } }
var g = o(); g.next();
console.log(JSON.stringify(g.return('x')));
console.log(JSON.stringify(g.next()));`,
      ['{"value":"f","done":false}', '{"value":"x","done":true}'],
      null,
    ],
    [
      '루프 본문의 catch가 잡으면 for...of는 안쪽을 닫지 않는다',
      `var log = [];
function* inner() {
  try {
    var a = yield 'i1';
    log.push('got ' + a);
    yield 'i2';
  } catch (e) {
    log.push('caught ' + e);
  } finally {
    log.push('fin');
  }
}
function* o() { for (var v of inner()) { try { yield v; } catch (e) { log.push('outer caught ' + e); } } }
var g = o(); g.next(); g.next('X');
console.log(JSON.stringify(g.throw('E')) + ' ' + log.join(' | '));`,
      ['{"done":true} got undefined | outer caught E | fin'],
      '`got undefined | outer caught E | fin`',
    ],
    [
      'for...of로 다시 내보내는 코드에 return(v)를 부르면',
      `var log = [];
function* inner() { try { yield 'i1'; } finally { log.push('inner fin'); } }
function* o() { for (var v of inner()) { yield v; } }
var g = o(); g.next();
console.log(JSON.stringify(g.return('x')) + ' ' + log.join(' | '));`,
      ['{"value":"x","done":true} inner fin'],
      '{"value":"x","done":true}',
    ],
    [
      'for...of의 닫기는 안쪽 return에 인수를 넘기지 않고 결과를 쓰지 않는다',
      `var seen = 'none';
var it = { [Symbol.iterator]() { return this; }, next() { return { value: 1, done: false }; }, return() { seen = arguments.length; return { value: 'R', done: true }; } };
function* o() { for (var v of it) { yield v; } }
var g = o(); g.next();
console.log(JSON.stringify(g.return('x')) + ' ' + seen);`,
      ['{"value":"x","done":true} 0'],
      '안쪽 `return`이 받은 인수 개수는 0입니다',
    ],
    [
      'next는 위임을 시작할 때 읽어 둔 것을 쓴다',
      `var calls = [];
var it = { [Symbol.iterator]() { return this; }, next() { calls.push('next1'); return { value: 1, done: false }; } };
function* o() { yield* it; }
var g = o(); g.next();
it.next = function () { calls.push('next2'); return { value: 2, done: false }; };
g.next();
console.log(calls.join(','));`,
      ['next1,next1'],
      null,
    ],
    [
      'yield*는 안쪽 next에 인수 하나를 넘기고 for...of는 인수 없이 부른다',
      `var n1 = [];
var it1 = { [Symbol.iterator]() { return this; }, next() { n1.push(arguments.length); return { value: 1, done: false }; } };
function* o1() { yield* it1; }
var g1 = o1(); g1.next(); g1.next('C');
var n2 = [];
var it2 = { [Symbol.iterator]() { return this; }, next() { n2.push(arguments.length); return { value: 1, done: false }; } };
function* o2() { for (var v of it2) { yield v; } }
var g2 = o2(); g2.next(); g2.next('C');
console.log(n1.join(',') + ' ' + n2.join(','));`,
      ['1,1 0,0'],
      '기록은 `1,1`이고',
    ],
  ]

  it.each(probes)('%s', (_name, code, expected, shown) => {
    expect(runExample(code)).toEqual(expected)
    expect(runExample(STRICT + code)).toEqual(expected)
    if (shown !== null) expect(mdx, shown).toContain(shown)
  })

  it('닫을 때 return의 인수 개수 0을 본문이 적는다', () => {
    expect(mdx).toContain('닫을 때 안쪽 `return`이 받은 인수 개수는 0입니다')
  })

  it('본문의 명세 인용문은 ES2026판과 현재 초안에 똑같이 있는 문장뿐이다', () => {
    const allowed = [
      'Let received be NormalCompletion(undefined).',
      'Else, set received to Completion(GeneratorYield(innerResult)).',
      'NOTE: The next step throws a TypeError to indicate that there was a yield* protocol violation: iterator does not have a throw method.',
    ]
    const quotes = [...mdx.matchAll(/^> (.+)$/gm)].map((m) => m[1])
    expect(quotes).toEqual([allowed[0], allowed[2]])
    for (const q of quotes) expect(allowed).toContain(q)
  })
})

// --- 정리표 ----------------------------------------------------------------------------------------

describe('정리표', () => {
  it('행이 3개이고 바깥에 부른 것이 정한 순서이다', () => {
    expect(mdx).toContain('{summaryRows.map((row) => (')
    expect(summaryRows.map((r) => r.call)).toEqual(['next(x)', 'throw(e)', 'return(v)'])
  })

  it('없을 때 분기가 칸에 적혀 있고 예제 출력과 어긋나지 않는다', () => {
    const [, throwRow, returnRow] = summaryRows
    expect(throwRow.absent).toContain('안쪽을 닫고(return이 있으면 부른다) TypeError')
    expect(throwRow.absent).toContain('원래 예외는 전달되지 않는다')
    expect(returnRow.absent).toContain('안쪽을 부르지 않고')
    expect(returnRow.absent).toContain('yield* 자리에서 v로 return이 진행된다')
    expect(returnRow.present).toContain('바깥 finally는 실행된다')
    // 예제 3(닫고 TypeError)과 예제 4(배열: return 인수 x로 진행)가 그 분기의 증거이다
    expect(expectedOf(3)[0]).toBe('closed | outer caught TypeError false')
    expect(expectedOf(4)[3]).toBe('{"value":"x","done":true}')
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  const FORBIDDEN = [
    /테스트/,
    /\beval\b/,
    /복사/,
    /항상 전달/,
    /그대로 전달/,
    /바깥도 끝/,
    /is not a function|not an object/,
  ]
  // 흔한 오해의 제목은 잘못된 주장을 인용한 것이라 Callout title 속성은 지우고 검사한다.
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
      'yield*는 for...of로 값을 하나씩 다시 내보내는 것과 같다',
      '바깥에 부른 throw는 안쪽에 throw가 없어도 원래 예외 그대로 전달된다',
      'g.return(v)는 위임 중에도 언제나 {value: v, done: true}를 돌려준다',
    ])
  })

  it('필수 h2와 h3 구성이 정한 순서이다', () => {
    const h2 = [...mdx.matchAll(/^## (.+)$/gm)].map((m) => m[1])
    expect(h2).toEqual(['동작 원리', '예제', '결과와 이유'])
    const principle = mdx.split('## 예제')[0].split('## 동작 원리')[1]
    expect([...principle.matchAll(/^### (.+)$/gm)].map((m) => m[1])).toEqual([
      '위임하는 동안 바깥은 받은 것을 안쪽으로 넘긴다',
      '바깥 next의 인수와 안쪽 결과는 어떻게 오갈까',
      'return은 안쪽 return을 부르고 `yield*` 자리에서 진행된다',
      '안쪽에 throw가 없으면 닫고 TypeError가 난다',
      '배열에 위임하면',
      'for...of로 다시 내보내는 코드와의 차이',
      '정리표',
    ])
  })

  it('return 분기는 yield* 자리에서 return이 진행된다고 쓰고 안쪽 첫 next는 undefined라고 쓴다', () => {
    expect(mdx).toContain('`yield*` 자리에서 return이 진행된다')
    expect(mdx).toContain('안쪽 첫 `next`가 `undefined`를 받는 것')
    expect(mdx).toContain('안쪽에 그 메서드가 있으면')
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('title·order·category·reviewedAt이 확정값이다', () => {
    expect(concept.title).toBe('yield*: g.throw()는 왜 안쪽 제너레이터의 catch에서 잡힐까')
    expect(concept.order).toBe(455)
    expect(concept.category).toBe('execution')
    expect(concept.reviewedAt).toBe('2026-12-09')
  })

  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain('yield-star')
  })

  it('goals와 simplifications에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
    for (const s of concept.simplifications) expect(s).not.toContain('`')
  })

  it('simplifications가 범위, 분기, 제너레이터 기본, 문법, 호스트를 밝힌다', () => {
    expect(concept.simplifications).toHaveLength(5)
    const all = concept.simplifications.join('\n')
    expect(all).toContain('async 제너레이터 안의 yield*는 단계가 달라 다루지 않습니다')
    expect(all).toContain('null은 없는 것으로 봅니다')
    expect(all).toContain('yield* 식의 값이 안쪽 return 값이 되는 것은 제너레이터 개념에서')
    expect(all).toContain('오류 처리는 try/catch/finally 개념에서, 에러 객체는 에러 객체 개념에서')
    expect(all).toContain("파일 첫 줄에 'use strict';를 붙여도 출력이 같습니다")
  })

  it('선행 개념 label이 각 페이지 title의 콜론 앞부분과 같고 order가 앞선다', () => {
    const all = listConcepts()
    expect(concept.prerequisites.map((p) => p.slug)).toEqual(['generator', 'iterable-for-of'])
    for (const p of concept.prerequisites) {
      const target = all.find((c) => c.slug === p.slug)!
      expect(p.label).toBe(target.title.split(':')[0])
      expect(target.order).toBeLessThan(concept.order)
    }
  })

  it('related가 정한 5개이고 본문 링크의 slug가 모두 related에 있다', () => {
    expect(concept.related).toEqual([
      'generator',
      'iterable-for-of',
      'async-generator',
      'error-handling',
      'error-objects',
    ])
    const linked = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z-]+)\)/g)].map((m) => m[1]))
    for (const slug of linked) expect(concept.related, slug).toContain(slug)
  })
})
