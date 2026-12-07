import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { filterConcepts, listConcepts } from '~/lib/concepts'
import { tableBody } from '../../../tests/helpers/expression-tables'
import { runExample } from '../../../tests/helpers/run-example'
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

// 식을 setup 뒤에서 실행해 값(String) 또는 오류 이름을 돌려준다.
function probe(setup: string, expr: string): string {
  const out = runExample(
    `${setup}\ntry { console.log(String(${expr})); } catch (e) { console.log(e.name); }`,
  )
  expect(out).toHaveLength(1)
  return out[0]
}

// sloppy mode와 strict mode 모두에서 같은 결과여야 하는 확인용 코드
function probeBoth(setup: string, expr: string): string {
  const sloppy = probe(setup, expr)
  expect(probe(STRICT + setup, expr), `strict: ${expr}`).toBe(sloppy)
  return sloppy
}

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 5개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'integer-conversion',
      'float-bigint',
      'out-of-range',
      'shared-buffer',
      'not-an-array',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
  })

  it('예제에 =>, for·while, JSON, ..., 배열 리터럴을 넘기는 생성자가 없다', () => {
    for (const e of concept.examples) {
      const code = readExample(e.file)
      expect(code, e.file).not.toContain('=>')
      expect(code, e.file).not.toMatch(/\b(for|while)\b/)
      expect(code, e.file).not.toContain('JSON')
      expect(code, e.file).not.toMatch(/\.\.\./)
      expect(code, e.file).not.toMatch(/Array\(\[/)
    }
  })

  it('예제 4는 Uint8Array 외의 TypedArray 생성자를 쓰지 않는다(바이트 순서와 무관)', () => {
    const code = src(4)
    expect(code).toMatch(/new Uint8Array\(/)
    for (const m of code.matchAll(/new (\w*Array)\(/g)) expect(m[1]).toBe('Uint8Array')
    expect(code).not.toMatch(/Int8Array|Uint16Array|Uint32Array|Float(32|64)Array|BigInt64Array/)
  })
})

describe('독자용 본문 문구', () => {
  it('content.mdx와 simplifications에 eval과 테스트라는 말이 없다', () => {
    expect(mdx).not.toMatch(/\beval\b/i)
    expect(mdx).not.toContain('테스트')
    for (const s of concept.simplifications) {
      expect(s).not.toMatch(/\beval\b/i)
      expect(s).not.toContain('테스트')
    }
  })

  it('한정 없는 "길이 고정"·"길이가 고정"이 없다', () => {
    expect(mdx).not.toMatch(/길이가?\s*고정/)
    for (const s of concept.simplifications) expect(s).not.toMatch(/길이가?\s*고정/)
  })

  it('절 번호와 가장 짧은 표기 단정, 옛 판에 없는 "TypedArray exotic object" 구가 없다', () => {
    expect(mdx).not.toMatch(/§|\b\d+\.\d+(\.\d+)*절/)
    expect(mdx).not.toContain('가장 짧은')
    expect(mdx).not.toContain('TypedArray exotic object')
    for (const s of concept.simplifications) expect(s).not.toContain('TypedArray exotic object')
    for (const r of concept.references) expect(r.label).not.toMatch(/\d+\.\d+/)
  })

  it('"나머지"를 쓴 문단은 0~255로 감싼다는 것과 JS % 연산자와 다르다는 것을 함께 쓴다', () => {
    const paragraphs = mdx.split(/\n\s*\n/).filter((p) => p.includes('나머지'))
    expect(paragraphs.length).toBeGreaterThan(0)
    for (const p of paragraphs) {
      expect(p, p.slice(0, 40)).toContain('0~255로 감싸')
      expect(p, p.slice(0, 40)).toContain('`%`')
    }
    for (const s of [concept.summary, ...concept.goals]) expect(s).not.toContain('나머지')
  })

  it('첫 본문 줄에 [...](...) 모양, _, *가 없다', () => {
    const first = mdx
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l && !/^(#|import |export |<|```|[-*>|]|\d+\.)/.test(l))!
    expect(first).not.toContain('_')
    expect(first).not.toContain('*')
    expect(first).not.toMatch(/\]\(/)
    expect(first).not.toContain('`')
  })

  it('본문에 정한 문장(범위 한정, strict 한정, 순서 비주장, species 한정, 링크 문안)이 있다', () => {
    expect(mdx).toContain('값 변환이 오류 없이 끝나면')
    expect(mdx).toContain('범위 밖이어도 값 변환은 일어난다는 것만 보입니다')
    expect(mdx).toContain('이 출력이 순서를 가르는 것은 아닙니다')
    expect(mdx).toContain('`constructor`와 `Symbol.species`를 바꾸지 않았다면')
    expect(mdx).toContain(
      '결과를 만들 생성자를 `constructor`와 `Symbol.species`로 고르는 방식은 배열의 경우를 [내장 생성자 상속](/concepts/array-subclass)에서 보았습니다. TypedArray의 `map`은 같은 요소 타입을 기본값으로 하는 별도 연산(TypedArraySpeciesCreate)을 씁니다.',
    )
    expect(mdx).toContain("문자열 키 `'-0'`과 숫자 `-0`은 다른 경로입니다")
    for (const slug of [
      'number-type',
      'number-pitfalls',
      'bigint',
      'math',
      'number-limits',
      'array-index-length',
      'array-like-objects',
      'array-subclass',
      'error-handling',
    ]) {
      expect(mdx, slug).toContain(`](/concepts/${slug})`)
    }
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
type Model = { id: string; subs: Sub[]; output: string[] }

const MODELS: Record<number, Model[]> = {
  1: [
    {
      id: 'A 배열처럼 그대로 저장',
      subs: [
        ['new Uint8Array(4)', 'new Array(4)', 1],
        ['new Uint8ClampedArray(4)', 'new Array(4)', 1],
        ['new Int8Array(2)', 'new Array(2)', 1],
      ],
      output: ['256,-1,1.9,7', '256,-1,1.5,2.5', '200,128'],
    },
    {
      id: 'B 정수 타입은 모두 끝값으로 자름',
      subs: [
        ['u8[0] = 256;', 'u8[0] = 255;', 1],
        ['u8[1] = -1;', 'u8[1] = 0;', 1],
        ['i8[0] = 200;', 'i8[0] = 127;', 1],
        ['i8[1] = 128;', 'i8[1] = 127;', 1],
      ],
      output: ['255,0,1,7', '255,0,2,2', '127,127'],
    },
    {
      id: 'C Clamped는 Math.round처럼 반올림',
      subs: [
        ['c8[2] = 1.5;', 'c8[2] = Math.round(1.5);', 1],
        ['c8[3] = 2.5;', 'c8[3] = Math.round(2.5);', 1],
      ],
      output: ['0,255,1,7', '255,0,2,3', '-56,-128'],
    },
    {
      id: 'D Clamped도 소수 부분을 버림',
      subs: [
        ['c8[2] = 1.5;', 'c8[2] = Math.trunc(1.5);', 1],
        ['c8[3] = 2.5;', 'c8[3] = Math.trunc(2.5);', 1],
      ],
      output: ['0,255,1,7', '255,0,1,2', '-56,-128'],
    },
  ],
  2: [
    {
      id: 'A Float32Array도 Number 그대로',
      subs: [['new Float32Array(1)', 'new Float64Array(1)', 1]],
      output: ['0.1 true', 'true', 'TypeError', '-9223372036854775808'],
    },
    {
      id: 'B BigInt64Array는 숫자를 BigInt로 바꿔 저장',
      subs: [['big[0] = 1;', 'big[0] = BigInt(1);', 1]],
      output: ['0.10000000149011612 false', 'true', 'ok', '-9223372036854775808'],
    },
    {
      id: 'C 큰 BigInt도 그대로',
      subs: [['String(big[0])', 'String(2n ** 63n)', 1]],
      output: ['0.10000000149011612 false', 'true', 'TypeError', '9223372036854775808'],
    },
  ],
  3: [
    {
      id: 'A 값을 바꾸지 않고 배열처럼 저장',
      subs: [['var u = new Uint8Array(2);', 'var u = [0, 0];', 1]],
      output: ['9 9 6 0,1,5,-1', '9 9 6 0,1,5,-1', '0 8'],
    },
    {
      id: 'B 범위 밖이면 값을 바꾸지도 않고 무시',
      subs: [['calls++; ', '', 1]],
      output: ['undefined undefined 2 0,1', '9 9 6 0,1,5,-1', '0 2'],
    },
  ],
  4: [
    {
      id: 'A 뷰마다 버퍼를 복사',
      subs: [
        ['var b = new Uint8Array(buf, 2);', 'var b = new Uint8Array(buf.slice(2));', 1],
        ['var sub = a.subarray(1, 3);', 'var sub = a.slice(1, 3);', 1],
      ],
      output: ['0 2 false', '0 0 false false'],
    },
    {
      id: 'B subarray도 복사',
      subs: [['var sub = a.subarray(1, 3);', 'var sub = a.slice(1, 3);', 1]],
      output: ['7 2 true', '0 0 false false'],
    },
    {
      id: 'C slice도 공유',
      subs: [['var copy = a.slice(1, 3);', 'var copy = a.subarray(1, 3);', 1]],
      output: ['7 2 true', '5 5 true true'],
    },
    {
      id: 'D 둘째 인수는 길이',
      subs: [['var b = new Uint8Array(buf, 2);', 'var b = new Uint8Array(buf, 0, 2);', 1]],
      output: ['0 2 true', '5 0 true false'],
    },
  ],
  5: [
    {
      id: 'A Uint8Array가 보통 배열',
      subs: [['var v = new Uint8Array(2);', 'var v = [0, 0];', 1]],
      output: ['true function 2', '0,51000 false', '0,51000 true'],
    },
    {
      id: 'B map은 보통 배열을 돌려줌',
      subs: [['var doubled = v.map(', 'var doubled = Array.prototype.map.call(v, ', 1]],
      output: ['false undefined 2', '0,51000 false', '0,51000 true'],
    },
    {
      id: 'C Array.prototype.map.call도 같은 타입',
      subs: [['var plain = Array.prototype.map.call(v, ', 'var plain = v.map(', 1]],
      output: ['false undefined 2', '0,56 true', '0,56 false'],
    },
  ],
}

function runModel(n: number, m: Model): string[] {
  let code = src(n)
  for (const [from, to, count] of m.subs) code = rep(code, from, to, count)
  return runExample(code)
}

// 모델마다 출력 줄별로 정답 줄과 같으면 ○, 다르면 ×
const SAME_AS_ANSWER: Record<number, string[]> = {
  1: ['×××', '×○×', '○×○', '○×○'],
  2: ['×○○○', '○○×○', '○○○×'],
  3: ['×○×', '○○×'],
  4: ['××', '○×', '○×', '×○'],
  5: ['××○', '○×○', '○○×'],
}
const MODEL_COUNT: Record<number, number> = { 1: 4, 2: 3, 3: 2, 4: 4, 5: 3 }

describe('오답 모델', () => {
  it.each(NUMBERS)('예제 %i: 모델의 출력과 정답과의 줄별 일치 행렬', (n) => {
    expect(MODELS[n]).toHaveLength(MODEL_COUNT[n])
    const matrix = MODELS[n].map((m) => {
      const out = runModel(n, m)
      expect(out, m.id).toEqual(m.output)
      return out.map((line, i) => (line === expectedOf(n)[i] ? '○' : '×')).join('')
    })
    expect(matrix).toEqual(SAME_AS_ANSWER[n])
  })

  it('본문의 모델 설명 줄 기호(○×)가 행렬과 같다', () => {
    for (const n of NUMBERS) {
      for (const marks of SAME_AS_ANSWER[n]) expect(mdx, `${n} ${marks}`).toContain(`(${marks})`)
    }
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
    const size = MODEL_COUNT[n] + 1
    expect(quiz.choices).toHaveLength(size)
    expect(new Set(quiz.choices).size).toBe(size)
    expect(quiz.choices[quiz.answer]).toBe(answerText(n))
    const wrong = quiz.choices.filter((_, i) => i !== quiz.answer)
    const fromModels = MODELS[n].map((m) => m.output.join(' / '))
    expect(new Set(fromModels)).toEqual(new Set(wrong))
  })

  it('정답 위치가 퀴즈 1~5에서 3·1·2·4·2번째(1부터)이다', () => {
    expect(quizzes.map((x) => x.answer + 1)).toEqual([3, 1, 2, 4, 2])
  })

  it('explanation 속성에는 큰따옴표와 백슬래시가 없다', () => {
    for (const x of quizzes) {
      expect(x.block, `예제 ${x.example}`).toMatch(/explanation="[^"\\]*"\s*$/)
    }
  })
})

// --- 변환 정리표 -----------------------------------------------------------------------------------

const VALUES = ['256', '-1', '1.5', '2.5', '0.1', 'NaN', 'Infinity']
const CONVERSIONS: Record<string, string> = {
  Uint8Array: 'ToUint8',
  Uint8ClampedArray: 'ToUint8Clamp',
  Int8Array: 'ToInt8',
  Uint16Array: 'ToUint16',
  Float32Array: 'binary32 반올림',
}

describe('변환 정리표', () => {
  const rows = tableBody(mdx, ['요소 타입', '변환', ...VALUES])

  it('행이 5개이고 첫 칸은 생성자 이름만, 둘째 칸은 변환 이름이다', () => {
    expect(rows).toHaveLength(5)
    expect(rows.map((r) => r[0])).toEqual(Object.keys(CONVERSIONS))
    expect(rows.map((r) => r[1])).toEqual(Object.values(CONVERSIONS))
    for (const r of rows) expect(r).toHaveLength(2 + VALUES.length)
  })

  it('표 칸에 < 가 없다', () => {
    for (const r of rows) for (const c of r) expect(c).not.toContain('<')
  })

  it.each(Object.keys(CONVERSIONS))(
    '%s 행: 칸마다 t[0] = 값 뒤 t[0]을 실행한 결과와 같다',
    (ctor) => {
      const row = rows.find((r) => r[0] === ctor)!
      VALUES.forEach((v, i) => {
        const actual = probeBoth(`var t = new ${ctor}(1); t[0] = ${v};`, 't[0]')
        expect(row[2 + i], `${ctor} ${v}`).toBe(actual)
      })
    },
  )

  it('BigInt64Array는 7개 값(Number) 모두 TypeError이고 본문이 그렇게 쓴다', () => {
    for (const v of VALUES) {
      expect(probeBoth('var t = new BigInt64Array(1);', `(t[0] = ${v})`), v).toBe('TypeError')
    }
    expect(mdx).toContain('이 7개 값(Number) 모두 TypeError')
  })
})

// --- 본문의 확인용 코드 ----------------------------------------------------------------------------

describe('본문의 확인용 코드', () => {
  it('Float32Array는 binary32 최댓값 근처는 최댓값으로, 경계를 넘으면 무한대로 저장한다', () => {
    const f = (v: string) => probeBoth(`var t = new Float32Array(1); t[0] = ${v};`, 't[0]')
    expect(f('3.4028235e38')).toBe('3.4028234663852886e+38')
    expect(f('3.4028235677973366e38')).toBe('Infinity')
    expect(f('3.4028235677973362e38')).toBe('3.4028234663852886e+38')
    expect(f('1e39')).toBe('Infinity')
    expect(f('-1e39')).toBe('-Infinity')
  })

  it('TypedArray는 전역 바인딩이 없고 공통 부모는 생성자 함수 자신의 [[Prototype]]이다', () => {
    expect(probeBoth('', 'typeof TypedArray')).toBe('undefined')
    expect(
      probeBoth('', 'Object.getPrototypeOf(Uint8Array) === Object.getPrototypeOf(Float32Array)'),
    ).toBe('true')
    expect(probeBoth('', 'Object.getPrototypeOf(Uint8Array).name')).toBe('TypedArray')
    expect(probeBoth('', 'Object.getPrototypeOf(Uint8Array) === Uint8Array.prototype')).toBe(
      'false',
    )
  })

  it('요소 크기와 new Uint16Array(3)의 버퍼 바이트 수', () => {
    expect(probeBoth('', 'new Uint16Array(3).buffer.byteLength')).toBe('6')
    expect(probeBoth('', 'new Uint8Array(3).buffer.byteLength')).toBe('3')
    const sizes: Record<string, string> = {
      Int8Array: '1',
      Uint8Array: '1',
      Uint8ClampedArray: '1',
      Uint16Array: '2',
      Float32Array: '4',
      Float64Array: '8',
      BigInt64Array: '8',
    }
    for (const [name, size] of Object.entries(sizes)) {
      expect(probe('', `${name}.BYTES_PER_ELEMENT`), name).toBe(size)
    }
    expect(mdx).toContain('`new Uint16Array(3).buffer.byteLength`를 실행하면 `6`입니다')
  })

  it('new Uint8Array(n)은 0으로 채운 버퍼를 만든다', () => {
    expect(probeBoth('', 'new Uint8Array(3).join(",")')).toBe('0,0,0')
  })

  it("문자열 '0x1F'는 ToNumber를 거쳐 31이 저장된다", () => {
    expect(probeBoth('var x = new Uint8Array(2); x[1] = "0x1F";', 'x[1]')).toBe('31')
    expect(mdx).toContain("`'0x1F'`를 대입하면 31이 저장됩니다")
  })

  it('JS %는 -1 % 256이 -1이지만 Uint8Array는 255를 저장한다', () => {
    expect(probeBoth('', '-1 % 256')).toBe('-1')
    expect(probeBoth('var t = new Uint8Array(1); t[0] = -1;', 't[0]')).toBe('255')
    expect(mdx).toContain('`-1 % 256`을 실행하면 `-1`이지만')
  })

  it('Math.round(2.5)는 3이다', () => {
    expect(probe('', 'Math.round(2.5)')).toBe('3')
  })

  it('나누어떨어지지 않는 버퍼로 여러 바이트 요소 뷰를 만들면 RangeError이다', () => {
    expect(probe('', 'new Uint16Array(new ArrayBuffer(3))')).toBe('RangeError')
    expect(mdx).toContain('나누어떨어지지 않으면 RangeError입니다')
  })

  it('길이 1인 BigInt64Array의 big[5] = 1은 범위 밖인데도 TypeError이다(sloppy·strict 모두)', () => {
    expect(probeBoth('var big = new BigInt64Array(1);', '(big[5] = 1)')).toBe('TypeError')
    expect(mdx).toContain('`big[5] = 1`을 실행하면 범위 밖인데도 TypeError')
  })

  it("정규형이 아닌 키 '01'은 보통 프로퍼티가 된다", () => {
    expect(probeBoth("var u = new Uint8Array(2); u['01'] = 9;", 'Object.keys(u).join(",")')).toBe(
      '0,1,01',
    )
    expect(probeBoth("var u = new Uint8Array(2); u['01'] = 9;", "u['01']")).toBe('9')
  })

  it("u[1.5]·u['-0']·u.NaN은 저장되지 않고 키 목록도 그대로이다", () => {
    for (const assign of ['u[1.5] = 9;', "u['-0'] = 9;", 'u.NaN = 1;']) {
      const setup = `var u = new Uint8Array(2); ${assign}`
      expect(probeBoth(setup, 'Object.keys(u).join(",")'), assign).toBe('0,1')
    }
    expect(probeBoth('var u = new Uint8Array(2); u[1.5] = 9;', 'u[1.5]')).toBe('undefined')
    expect(probeBoth("var u = new Uint8Array(2); u['-0'] = 9;", "u['-0']")).toBe('undefined')
    expect(probeBoth('var u = new Uint8Array(2); u.NaN = 1;', 'u.NaN')).toBe('undefined')
  })

  it('u[-0] = 9는 키가 문자열 0이 되어 u[0]이 9이다', () => {
    expect(probeBoth('var u = new Uint8Array(2); u[-0] = 9;', 'u[0]')).toBe('9')
    expect(probeBoth('var u = new Uint8Array(2); u[-0] = 9;', 'Object.keys(u).join(",")')).toBe(
      '0,1',
    )
  })

  it('TypedArray 프로토타입에는 길이를 바꾸는 배열 메서드가 없고, 내용만 바꾸는 메서드는 있다', () => {
    for (const name of ['push', 'pop', 'shift', 'unshift', 'splice', 'concat']) {
      expect(probe('', `typeof Uint8Array.prototype.${name}`), name).toBe('undefined')
      expect(mdx).toContain(`\`${name}\``)
    }
    for (const name of ['set', 'fill', 'copyWithin', 'reverse', 'sort']) {
      expect(probe('', `typeof Uint8Array.prototype.${name}`), name).toBe('function')
      expect(mdx).toContain(`\`${name}\``)
    }
  })

  it('species를 바꾸지 않은 map은 같은 타입, Array.prototype.map.call은 일반 배열', () => {
    expect(
      probe(
        'var v = new Uint8Array(2);',
        'v.map(function (x) { return x; }) instanceof Uint8Array',
      ),
    ).toBe('true')
    expect(
      probe(
        'var v = new Uint8Array(2);',
        'Array.isArray(Array.prototype.map.call(v, function (x) { return x; }))',
      ),
    ).toBe('true')
    expect(probe('', '255 * 200')).toBe('51000')
  })
})

// --- 결과 표 ---------------------------------------------------------------------------------------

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

// --- 메타 ------------------------------------------------------------------------------------------

describe('메타', () => {
  it('title·summary·tags에 "객체"가 없고 summary는 160자 이하이다', () => {
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).not.toContain('객체')
    expect(concept.title).not.toContain('객체')
    for (const t of concept.tags) expect(t).not.toContain('객체')
    expect(filterConcepts([concept], '객체')).toEqual([])
    expect(filterConcepts(listConcepts(), '객체').map((c) => c.slug)).not.toContain('typed-array')
  })

  it('goals에 백틱이 없다', () => {
    for (const g of concept.goals) expect(g).not.toContain('`')
  })

  it('related에 연관 개념 9개가 있다', () => {
    for (const slug of [
      'number-type',
      'number-pitfalls',
      'bigint',
      'math',
      'number-limits',
      'array-index-length',
      'array-like-objects',
      'array-subclass',
      'error-handling',
    ]) {
      expect(concept.related).toContain(slug)
    }
  })

  it('references 라벨에 절 번호가 없고 URL이 명세 앵커 형식이다', () => {
    for (const r of concept.references) {
      expect(r.label).not.toMatch(/\d+\.\d+/)
      expect(r.url.startsWith('https://')).toBe(true)
    }
    const urls = concept.references.map((r) => r.url)
    expect(urls).toContain('https://tc39.es/ecma262/#typedarray-species-create')
    expect(urls).toContain('https://tc39.es/ecma262/#table-the-typedarray-constructors')
  })
})
