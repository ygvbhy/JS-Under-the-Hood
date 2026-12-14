import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { format } from 'node:util'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as classAccessorsConcept } from '../class-accessors/meta'
import { concept as classInheritanceConcept } from '../class-inheritance/meta'
import { concept as objectLiteralProtoConcept } from '../object-literal-proto/meta'
import { concept } from './meta'
import { compareRows, resultRows } from './tables'

const STRICT = "'use strict';\n"
const dir = import.meta.dirname
const readExample = (file: string) => readFileSync(join(dir, 'examples', file), 'utf8')
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const NUMBERS = [1, 2, 3, 4]
const src = (n: number) => readExample(concept.examples[n - 1].file)
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const lines = (s: string) => s.split(' / ')
const evalExpr = (code: string) => runInNewContext(code) as unknown

// 오답 모델이 멈추면 "(N행에서 TypeError로 멈춤)" 한 줄을 출력 끝에 붙인다. N은 예제 코드의 줄 번호(스택의 마지막 사용자 코드 줄)이다.
function runModel(code: string): string[] {
  const out: string[] = []
  try {
    runInNewContext(code, { console: { log: (...a: unknown[]) => out.push(format(...a)) } })
  } catch (e) {
    const err = e as Error
    const frames = [...String(err.stack).matchAll(/evalmachine\.<anonymous>:(\d+)/g)]
    out.push(`(${frames.at(-1)![1]}행에서 ${err.constructor.name}로 멈춤)`)
  }
  return out
}

// from이 정확히 count번 있는지 확인한 뒤 모두 to로 바꾼다($ 패턴 해석을 피하려고 split/join을 쓴다).
function rep(code: string, from: string, to: string, count: number): string {
  const parts = code.split(from)
  expect(parts.length - 1, from).toBe(count)
  return parts.join(to)
}

// 예외 이름이나 'ok'를 돌려준다.
const outcome = (body: string) =>
  evalExpr(`let r; try { ${body}; r = 'ok' } catch (e) { r = e.constructor.name } r`)

// --- 예제 파일 조건 -------------------------------------------------------------------------------

describe('예제 파일 조건', () => {
  it('예제 4개가 ecmascript로 등록되어 있고 expectedOutput이 정한 값이다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'data-parent',
      'counter',
      'skip-own-setter',
      'parent-blocks',
    ])
    for (const e of concept.examples) expect(e.runtime).toBe('ecmascript')
    expect(concept.examples.map((e) => e.expectedOutput)).toEqual([
      ['2 1', 'true 1'],
      ['1 1 0'],
      ['1 false', '1 true 3 1'],
      ['TypeError', 'TypeError', 'false false getter 1'],
    ])
  })

  it.each(NUMBERS)("예제 %i: expectedOutput과 같고 'use strict'; 접두를 붙여도 같다", (n) => {
    expect(runExample(src(n))).toEqual(expectedOf(n))
    expect(runExample(STRICT + src(n))).toEqual(expectedOf(n))
  })

  it('제목 그대로의 코드: super.x = 2는 A.prototype.x를 바꾸지 않고 this에 자기 x를 만든다', () => {
    const code =
      'class A {} A.prototype.x = 1; class B extends A { put() { super.x = 2; } } const b = new B(); b.put(); console.log(Object.hasOwn(b, "x"), b.x, A.prototype.x);'
    expect(runExample(code)).toEqual(['true 2 1'])
    expect(runExample(STRICT + code)).toEqual(['true 2 1'])
  })

  it('행 번호: 모델이 바꾸는 행이 예제 코드의 해당 행이다', () => {
    const at = (n: number, line: number) => src(n).split('\n')[line - 1]
    expect(at(1, 5)).toBe('    super.x = 2;')
    expect(at(1, 6)).toBe('    console.log(this.x, super.x);')
    expect(at(2, 5)).toBe('    super.count += 1;')
    expect(at(3, 12)).toBe('    super.v = 3;')
    expect(at(4, 9)).toBe('    super.g = 1;')
    expect(at(4, 12)).toBe('    super.r = 2;')
  })
})

// --- 오답 모델 -------------------------------------------------------------------------------------

// [원문, 바꿀 문자열, 원문이 나오는 횟수]
type Sub = [string, string, number]
type Model = { id: string; example: number; output: string[]; subs: Sub[] }

const defineOnThis = (key: string, value: number) =>
  `Object.defineProperty(this, '${key}', { value: ${value}, writable: true, enumerable: true, configurable: true });`

// 모델은 모두 예제 코드를 같은 줄 안에서 고쳐 실제로 실행한 값이다(멈춤 행 번호가 원본과 같다).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: lines('2 2 / false 2'),
    subs: [['super.x = 2;', 'Object.getPrototypeOf(B.prototype).x = 2;', 1]],
  },
  {
    id: '1B',
    example: 1,
    output: lines('2 2 / true 1'),
    subs: [['console.log(this.x, super.x);', 'console.log(this.x, this.x);', 1]],
  },
  {
    id: '2A',
    example: 2,
    output: lines('1 2 0'),
    subs: [['super.count += 1;', 'this.count += 1;', 1]],
  },
  {
    id: '2B',
    example: 2,
    output: lines('1 2 2'),
    subs: [['super.count += 1;', 'Object.getPrototypeOf(Clicks.prototype).count += 1;', 1]],
  },
  {
    id: '3A',
    example: 3,
    output: lines('1 false / 2 false undefined 1'),
    subs: [['super.v = 3;', 'this.v = 3;', 1]],
  },
  {
    id: '3B',
    example: 3,
    output: lines('1 false / 1 false undefined 3'),
    subs: [['super.v = 3;', 'Object.getPrototypeOf(B.prototype).v = 3;', 1]],
  },
  {
    id: '4A',
    example: 4,
    output: lines('true true 1 2'),
    subs: [
      ['super.g = 1;', defineOnThis('g', 1), 1],
      ['super.r = 2;', defineOnThis('r', 2), 1],
    ],
  },
  {
    id: '4B',
    example: 4,
    output: lines('false false getter 1'),
    subs: [
      ['super.g = 1;', "Reflect.set(Object.getPrototypeOf(B.prototype), 'g', 1, this);", 1],
      ['super.r = 2;', "Reflect.set(Object.getPrototypeOf(B.prototype), 'r', 2, this);", 1],
    ],
  },
  {
    id: '4C',
    example: 4,
    output: lines('TypeError / false true getter 2'),
    subs: [['super.r = 2;', defineOnThis('r', 2), 1]],
  },
]

const modelsOf = (n: number) => MODELS.filter((m) => m.example === n)
const substitute = (m: Model) => {
  let code = src(m.example)
  for (const [from, to, occurrences] of m.subs) code = rep(code, from, to, occurrences)
  return code
}
const matrixOf = (m: Model) =>
  expectedOf(m.example)
    .map((line, i) => (m.output[i] === line ? '○' : '×'))
    .join('')
const modelOutput = (id: string) => MODELS.find((m) => m.id === id)!.output.join(' / ')

describe('오답 모델', () => {
  it('모델이 정확히 9개이고 예제마다 정한 모델이 있다', () => {
    expect(MODELS.map((m) => m.id)).toEqual(['1A', '1B', '2A', '2B', '3A', '3B', '4A', '4B', '4C'])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([2, 2, 2, 3])
  })

  it('치환한 코드가 모델 출력을 내고(strict 접두에도 같다) 정답과 다른 줄이 있다', () => {
    for (const m of MODELS) {
      const code = substitute(m)
      expect(runModel(code), m.id).toEqual(m.output)
      // 같은 줄에 붙여 줄 번호를 바꾸지 않는다
      expect(runModel("'use strict'; " + code), m.id).toEqual(m.output)
      expect(matrixOf(m), m.id).toContain('×')
    }
  })

  it('줄마다 정답과 같은지(○)·다른지(×) 표시가 정한 값이다', () => {
    expect(Object.fromEntries(MODELS.map((m) => [m.id, matrixOf(m)]))).toEqual({
      '1A': '××',
      '1B': '×○',
      '2A': '×',
      '2B': '×',
      '3A': '○×',
      '3B': '○×',
      '4A': '×××',
      '4B': '×××',
      '4C': '○××',
    })
  })

  it('"대입만 this.x = v와 같다" 모델(this.count = super.count + 1)은 예제 2에서 정답과 같은 출력이라 예제 2가 배제하지 못한다', () => {
    const code = rep(src(2), 'super.count += 1;', 'this.count = super.count + 1;', 1)
    expect(runModel(code)).toEqual(expectedOf(2))
    expect(runModel("'use strict'; " + code)).toEqual(expectedOf(2))
    // 예제 3은 같은 모델(super.v = 3 → this.v = 3)을 배제한다
    expect(modelOutput('3A')).not.toBe(answerText(3))
    // 예제 1·4에서도 이 모델의 출력은 정답과 같아 배제하지 못한다
    const one = rep(src(1), 'super.x = 2;', 'this.x = 2;', 1)
    expect(runModel(one)).toEqual(expectedOf(1))
    const four = rep(
      rep(src(4), 'super.g = 1;', 'this.g = 1;', 1),
      'super.r = 2;',
      'this.r = 2;',
      1,
    )
    expect(runModel(four)).toEqual(expectedOf(4))
    // 본문은 예제 2가 이 구별을 못 한다고 밝히고 근거는 예제 3으로 둔다
    expect(mdx).toContain(
      '예제 2는 `super` 대입이 `this.x = v`와 같은지는 가려내지 못합니다. 그 구별은 예제 3이 합니다.',
    )
  })

  it('결과와 이유 절이 모델 이름·출력·○× 표시를 그대로 적고 확인용 모델 코드는 없다', () => {
    const reasons = mdx.split('## 결과와 이유')[1]
    for (const n of NUMBERS) {
      const section = reasons.split(new RegExp(`\\n### 예제 ${n}\\n`))[1].split('\n### ')[0]
      for (const m of modelsOf(n)) {
        expect(section, m.id).toContain(`모델 ${m.id}(`)
        expect(section, m.id).toContain(`\`${m.output.join(' / ')}\``)
        expect(section, m.id).toContain(`(${matrixOf(m)})`)
      }
    }
    expect(reasons).not.toMatch(/getPrototypeOf|setPrototypeOf|Reflect/)
  })

  it('모델 이름이 동작 원리·퀴즈·흔한 오해에서 가리키는 모델이 실제로 있다', () => {
    const ids = new Set(MODELS.map((m) => m.id))
    for (const [, id] of mdx.matchAll(/모델 (\d[A-D])/g)) expect(ids.has(id), id).toBe(true)
  })

  it('흔한 오해가 인용한 모델 출력 값이 실제 모델 출력이다', () => {
    // 부모 쪽을 바꾼다고 보면 1A·2B·3B의 부모 쪽 값이 각각 2·2·3
    expect(MODELS.find((m) => m.id === '1A')!.output[1].split(' ')[1]).toBe('2')
    expect(MODELS.find((m) => m.id === '2B')!.output[0].split(' ')[2]).toBe('2')
    expect(MODELS.find((m) => m.id === '3B')!.output[1].split(' ')[3]).toBe('3')
    expect(mdx).toContain('모델 1A에서는 2, 모델 2B에서는 2, 모델 3B에서는 3이 됩니다')
    expect(mdx).toContain('모델 3A처럼 같다고 보면 출력 2번째 줄이 `2 false undefined 1`이 됩니다')
    // 4C는 g가 막혀 TypeError이고 r만 this에 정의되어 2
    expect(MODELS.find((m) => m.id === '4C')!.output).toEqual(['TypeError', 'false true getter 2'])
  })
})

// --- 퀴즈 ------------------------------------------------------------------------------------------

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  const question = body.match(/question="([^"]*)"/)![1]
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 4개 있고 정답 위치(0부터)가 2·1·0·3이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([2, 1, 0, 3])
  })

  it('선택지의 순서가 정한 대로이고 정답은 실제 출력, 오답은 모델 출력이다', () => {
    const o = modelOutput
    expect(quizzes[0].choices).toEqual([o('1A'), o('1B'), answerText(1)])
    expect(quizzes[1].choices).toEqual([o('2A'), answerText(2), o('2B')])
    expect(quizzes[2].choices).toEqual([answerText(3), o('3A'), o('3B')])
    expect(quizzes[3].choices).toEqual([o('4A'), o('4B'), o('4C'), answerText(4)])
    for (const x of quizzes) {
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
        const m = MODELS.find((mm) => mm.example === x.example && mm.output.join(' / ') === c)
        if (m) expect(x.explanation, m.id).toContain(`모델 ${m.id}`)
      }
    }
  })
})

// --- 표 ----------------------------------------------------------------------------------------------

const noBacktick = (s: string) => expect(s).not.toContain('`')

describe('결과 표', () => {
  it('데이터 파일로 그리고(rows.map), 행이 4개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
    expect(mdx).toContain("import { compareRows, resultRows } from './tables'")
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(mdx).toContain('aria-label="예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    expect(resultRows).toHaveLength(4)
    resultRows.forEach((r, i) => {
      expect(r.example.startsWith(`예제 ${i + 1}: `), r.example).toBe(true)
      expect(r.output).toBe(answerText(i + 1))
      expect(mdx, r.example).toContain(`### ${r.example}\n`)
      noBacktick(r.example)
      noBacktick(r.output)
    })
  })
})

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글이 정한 값이며 5행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['부모 쪽에서 처음 만난 x', 'super.x = v의 결과', '근거'])
      expect(mdx).toContain(`{'${h}'}`)
    expect(compareRows).toHaveLength(5)
    for (const r of compareRows) for (const v of Object.values(r)) noBacktick(v)
  })

  it('행의 값이 정한 값이다', () => {
    expect(compareRows).toEqual([
      {
        found: '없음',
        result: 'this에 자기 x(this에 자기 x가 없을 때)',
        evidence: '확인용 코드 1',
      },
      {
        found: '쓰기 가능한 데이터 프로퍼티',
        result: 'this에 자기 x(this에 자기 x가 없을 때), 부모 쪽 값은 그대로',
        evidence: '예제 1',
      },
      {
        found: 'setter가 있는 접근자',
        result: 'setter를 this로 호출, 자기 x는 생기지 않음',
        evidence: '클래스의 getter와 setter 예제 3',
      },
      {
        found: '쓰기 불가 데이터 프로퍼티',
        result: '대입 실패(strict mode 코드에서는 TypeError)',
        evidence: '예제 4',
      },
      {
        found: 'getter만 있는 접근자',
        result: '대입 실패(strict mode 코드에서는 TypeError)',
        evidence: '예제 4',
      },
    ])
  })

  it('1행(없음): 확인용 코드 1이 그 결과를 보인다', () => {
    expect(
      evalExpr(
        "class A {} class B extends A { put() { super.y = 3; } } const b = new B(); b.put(); [Object.hasOwn(b, 'y'), b.y, 'y' in A.prototype].join(' ')",
      ),
    ).toBe('true 3 false')
    expect(PROBE1_OUT).toBe('undefined 5 true')
  })

  it('2행(쓰기 가능한 데이터 프로퍼티): 예제 1의 출력 2번째 줄', () => {
    expect(expectedOf(1)[1]).toBe('true 1')
  })

  it('3행(setter가 있는 접근자): class-accessors의 예제 3이 setter를 this로 부르고 자기 v가 없다', () => {
    const accessors = readFileSync(join(dir, '..', 'class-accessors', 'meta.ts'), 'utf8')
    expect(accessors).toContain("id: 'super-accessor'")
    const code = readFileSync(
      join(dir, '..', 'class-accessors', 'examples', 'super-accessor.js'),
      'utf8',
    )
    expect(code).toContain('super.v = x + 1')
    expect(code).toContain('this._v = x')
    // 같은 상황을 직접: 자기 v는 생기지 않고 setter가 this로 불린다
    expect(
      evalExpr(
        'class A { set v(x) { this._v = x; } } class B extends A { put() { super.v = 7; } } const b = new B(); b.put(); [b._v, Object.hasOwn(b, "v")].join(" ")',
      ),
    ).toBe('7 false')
    expect(mdx).toContain('[클래스의 getter와 setter](/concepts/class-accessors)의 예제 3')
  })

  it('4·5행(쓰기 불가·getter만): 예제 4의 출력 1·2번째 줄이 TypeError이다', () => {
    expect(mdx).toContain(
      '대입이 실패하는 두 행은 클래스처럼 strict mode 코드일 때 TypeError이고, sloppy mode 코드에서는 오류 없이 무시됩니다(다음 절).',
    )
    expect(expectedOf(4).slice(0, 2)).toEqual(['TypeError', 'TypeError'])
    expect(compareRows[3].result).toBe('대입 실패(strict mode 코드에서는 TypeError)')
    expect(compareRows[4].result).toBe('대입 실패(strict mode 코드에서는 TypeError)')
  })

  it('표 아래 문단이 자기 x가 이미 있는 경우를 축 2 절로 넘긴다', () => {
    expect(mdx).toContain(
      '1~2행에서 `this`에 이미 자기 `x`가 있는 경우는 "부모 쪽의 쓰기 가능한 데이터 프로퍼티는 그대로 두고 값은 this가 받는다" 절을 보세요.',
    )
    expect(mdx).toContain('3~5행은 `this`에 자기 `x`가 있어도 결과가 같습니다.')
    // 3~5행은 this의 자기 x와 상관없다: 쓰기 가능한 자기 r이 있어도 부모 쪽 쓰기 불가 r이면 TypeError이고 r은 그대로
    expect(
      evalExpr(
        "class A {} Object.defineProperty(A.prototype, 'r', { value: 1, writable: false }); class B extends A { r = 0; setR() { super.r = 2; } } const b = new B(); let name = 'none'; try { b.setR(); } catch (e) { name = e.name; } [name, b.r].join(' ')",
      ),
    ).toBe('TypeError 0')
    // 자기 x(필드)가 있어도 부모 쪽 setter만 불리고 자기 x는 그대로
    expect(
      evalExpr(
        'class S { set x(v) { this._s = v; } } class T extends S { x = 0; put() { super.x = 5; } } const t = new T(); t.put(); [t.x, t._s].join(" ")',
      ),
    ).toBe('0 5')
    // getter만 있는 부모 쪽 g: 자기 g가 있어도 TypeError이고 자기 g는 그대로
    expect(
      evalExpr(
        "class G { get g() { return 'G'; } } class H extends G { g = 0; setG() { super.g = 1; } } const h = new H(); let name = 'none'; try { h.setG(); } catch (e) { name = e.name; } [name, h.g].join(' ')",
      ),
    ).toBe('TypeError 0')
  })
})

// --- 확인용 코드와 본문 설명 값 --------------------------------------------------------------------

const PROBE1_CODE = 'const o = { put() { super.z = 5; return super.z; } }'
const PROBE1_LOG = "console.log(o.put(), o.z, Object.hasOwn(o, 'z'))"
const PROBE2_CODE =
  'const p = { put() { super.constructor = 5; return super.constructor === Object; } }'
const PROBE2_LOG =
  "console.log(p.put(), p.constructor, Object.hasOwn(p, 'constructor'), Object.prototype.constructor === Object)"
const PROBE1_OUT = runExample(`${PROBE1_CODE}; ${PROBE1_LOG}`)[0]

describe('확인용 코드(객체 리터럴)', () => {
  it('본문의 "확인용 코드 N:" 표시가 2곳이고 인라인 코드가 이 테스트의 코드와 1:1이다', () => {
    const segments = mdx.split(/확인용 코드 \d:/).slice(1)
    expect(segments).toHaveLength(2)
    expect(
      segments[0]
        .trimStart()
        .startsWith(
          `\`${PROBE1_CODE}\`에서 \`${PROBE1_LOG}\`는 \`undefined 5 true\`를 출력합니다.`,
        ),
    ).toBe(true)
    expect(
      segments[1]
        .trimStart()
        .startsWith(
          `\`${PROBE2_CODE}\`에서 \`${PROBE2_LOG}\`는 \`true 5 true true\`를 출력합니다.`,
        ),
    ).toBe(true)
    expect(mdx).toContain('확인용 코드 1:')
    expect(mdx).toContain('확인용 코드 2:')
  })

  it('실행한 값이 본문과 같다(sloppy·strict 모두)', () => {
    for (const prefix of ['', STRICT]) {
      expect(runExample(`${prefix}${PROBE1_CODE}; ${PROBE1_LOG}`)).toEqual(['undefined 5 true'])
      expect(runExample(`${prefix}${PROBE2_CODE}; ${PROBE2_LOG}`)).toEqual(['true 5 true true'])
    }
  })

  it('확인용 코드 1: Object.prototype에 z가 없고, 확인용 코드 2: constructor는 쓰기 가능한 데이터 프로퍼티이다', () => {
    expect(evalExpr("'z' in Object.prototype")).toBe(false)
    expect(
      evalExpr(
        "JSON.stringify(Object.getOwnPropertyDescriptor(Object.prototype, 'constructor').writable)",
      ),
    ).toBe('true')
  })

  it('객체 리터럴 메서드의 [[HomeObject]]의 [[Prototype]]이 Object.prototype이다(본문 설명)', () => {
    expect(
      evalExpr('const o = { m() { return super.toString === Object.prototype.toString; } }; o.m()'),
    ).toBe(true)
  })

  it('sloppy mode의 객체 리터럴 메서드에서는 실패한 super 대입이 무시되고 strict mode에서는 TypeError이다', () => {
    const base =
      "Object.defineProperty(Object.prototype, 'k', { value: 1, writable: false }); const o = { put() { super.k = 2; } };"
    const body = 'o.put(); [Object.prototype.k, Object.hasOwn(o, "k")].join(" ")'
    expect(evalExpr(`${base} ${body}`)).toBe('1 false')
    expect(
      evalExpr(
        `'use strict'; ${base} let r; try { o.put(); r = 'no' } catch (e) { r = e.constructor.name } r`,
      ),
    ).toBe('TypeError')
    expect(mdx).toContain(
      '객체 리터럴 메서드는 클래스와 달리 strict mode가 아닐 수 있고, sloppy mode에서는 실패한 `super` 대입이 오류 없이 무시되며 strict mode에서만 TypeError입니다',
    )
  })

  it('확인용 코드 문장 바로 다음 문단이 "이때·이렇게·그래서·이는·이 "로 시작하지 않는다', () => {
    for (const seg of mdx.split(/확인용 코드 \d:/).slice(1)) {
      const rest = seg.split('\n\n')[1] ?? ''
      expect(/^(이때|이렇게|그래서|이는|이 )/.test(rest.trimStart()), rest.slice(0, 20)).toBe(false)
    }
  })

  it('확인용 코드 앞에 화살표 함수와 메서드 축약 링크와 "뒤 순서" 문장이 있다', () => {
    const link = '[화살표 함수와 메서드 축약](/concepts/arrow-functions)'
    const i = mdx.indexOf(link)
    expect(i).toBeGreaterThan(-1)
    expect(i).toBeLessThan(mdx.indexOf('확인용 코드 1:'))
    expect(mdx).toContain('이 페이지보다 뒤 순서 개념입니다')
    expect(mdx).toContain('"메서드 축약과 super"')
  })
})

describe('본문 설명 값(탐침)', () => {
  const PUT = 'class A {} class B extends A { put() { super.y = 3; } }'

  it('축 1: 체인 어디에도 없으면 this에 자기 y가 생기고 A.prototype에는 없다', () => {
    expect(
      evalExpr(
        `${PUT} const b = new B(); b.put(); [Object.hasOwn(b, 'y'), b.y, 'y' in A.prototype].join(' ')`,
      ),
    ).toBe('true 3 false')
  })

  it('축 1: 할아버지 쪽 setter를 this로 부른다(체인을 따라 올라간다)', () => {
    expect(
      evalExpr(
        'class G0 { set g(v) { this._g = v; } } class G1 extends G0 {} class G2 extends G1 { put() { super.g = 7; } } const o = new G2(); o.put(); [o._g, Object.hasOwn(o, "g"), Object.hasOwn(G1.prototype, "g")].join(" ")',
      ),
    ).toBe('7 false false')
    expect(mdx).toContain(
      '`G1`이 `G0`을 상속하고 `G2`가 `G1`을 상속하며 `G0.prototype`에만 `g`의 setter가 있을 때 `G2`의 메서드 안 `super.g = 7`은 `G1.prototype`을 지나 `G0.prototype`의 setter를 만나 그 setter를 `this`로 부릅니다.',
    )
  })

  it('축 1: [[Base]]는 B.prototype에 정의된 메서드의 A.prototype이다', () => {
    expect(
      evalExpr(
        'class A { m() { return "A"; } } class B extends A { who() { return super.m === A.prototype.m; } } new B().who()',
      ),
    ).toBe(true)
  })

  it('축 2: this에 이미 쓰기 가능한 자기 데이터 프로퍼티(열거 불가)가 있으면 값만 바뀐다', () => {
    expect(
      evalExpr(
        "class A {} A.prototype.x = 1; class B extends A { put() { super.x = 5; } } const b = new B(); Object.defineProperty(b, 'x', { value: 0, writable: true, enumerable: false, configurable: true }); b.put(); [b.x, Object.keys(b).length, A.prototype.x].join(' ')",
      ),
    ).toBe('5 0 1')
  })

  it('축 2: this의 자기 x가 쓰기 불가이면 TypeError이다', () => {
    expect(
      outcome(
        "class A {} A.prototype.x = 1; class B extends A { put() { super.x = 5; } } const b = new B(); Object.defineProperty(b, 'x', { value: 0, writable: false }); b.put()",
      ),
    ).toBe('TypeError')
  })

  it('축 2: this의 자기 x가 setter 있는 접근자이면 TypeError이고 그 setter는 불리지 않는다', () => {
    expect(
      evalExpr(
        "class A {} A.prototype.x = 1; class B extends A { put() { super.x = 5; } } const b = new B(); let calls = 0; Object.defineProperty(b, 'x', { set(v) { calls += 1; }, configurable: true }); let r; try { b.put(); r = 'no' } catch (e) { r = e.constructor.name } r + ' ' + calls",
      ),
    ).toBe('TypeError 0')
  })

  it('축 2: 확장 불가한 this에 없는 이름을 super로 대입하면 TypeError이다', () => {
    expect(outcome(`${PUT} const b = new B(); Object.preventExtensions(b); b.put()`)).toBe(
      'TypeError',
    )
    // 확장 불가여도 쓰기 가능한 자기 x가 있으면 값이 바뀐다
    expect(
      evalExpr(
        'class A {} A.prototype.x = 1; class B extends A { put() { super.x = 2; } } const b = new B(); b.x = 0; Object.preventExtensions(b); b.put(); b.x',
      ),
    ).toBe(2)
    expect(mdx).toContain('예: `Object.preventExtensions`한 객체')
    expect(mdx).not.toContain('Object.freeze')
  })

  it('축 1: super가 들어 있는 메서드 기준이다(메서드 안 화살표 함수의 super도 감싼 메서드의 [[HomeObject]]를 쓴다, 단순화 목록 4)', () => {
    expect(mdx).toContain('`super`가 들어 있는 메서드의 `[[HomeObject]]`')
    expect(mdx).not.toContain('지금 실행 중인 메서드')
    expect(
      evalExpr(
        'class P {} P.prototype.x = 1; class Q extends P { put() { const f = () => { super.x = 2; }; f(); return [this.x, P.prototype.x, Object.hasOwn(this, "x")].join(" "); } } new Q().put()',
      ),
    ).toBe('2 1 true')
    expect(concept.simplifications[3]).toContain(
      '메서드 안 화살표 함수의 super는 화살표 함수와 메서드 축약 개념에서 다룹니다.',
    )
  })

  it('축 3: 복합 대입은 super.count 참조를 한 번 만들어 같은 참조로 읽고 쓴다', () => {
    expect(mdx).toContain(
      '`super.count += 1`은 `super.count` 참조를 한 번 만들고, 그 참조로 값을 읽은 뒤 1을 더해 같은 참조에 대입합니다.',
    )
  })

  it('축 2: 클래스 필드로 만든 자기 x는 값만 바뀐다', () => {
    expect(
      evalExpr(
        'class A {} A.prototype.x = 1; class B extends A { x = 0; put() { super.x = 2; } } const b = new B(); b.put(); [b.x, A.prototype.x, Object.hasOwn(b, "x")].join(" ")',
      ),
    ).toBe('2 1 true')
  })

  it('축 4: 예제 3의 b는 super.v = 3 전에도 v in b가 true이지만 자기 v가 없어 자기 v(3)가 생긴다', () => {
    expect(mdx).toContain(
      "예제 3의 `b`는 `super.v = 3` 전에도 체인에서 `v`가 읽히지만(`'v' in b`가 `true`) 자기 `v`가 없으므로 자기 `v`가 생깁니다.",
    )
    // 서브클래스 setter가 없어도 v in b는 true다(A.prototype.v): in의 원인을 setter로 돌리지 않는다
    expect(evalExpr("class A {} A.prototype.v = 1; class B extends A {} 'v' in new B()")).toBe(true)
    expect(mdx).not.toContain('서브클래스에 setter가 있어')
    expect(
      evalExpr(
        "class A {} A.prototype.v = 1; class B extends A { set v(x) {} put() { super.v = 3; } } const d = new B(); const before = ['v' in d, Object.hasOwn(d, 'v')]; d.put(); [...before, Object.hasOwn(d, 'v'), d.v].join(' ')",
      ),
    ).toBe('true false true 3')
  })

  it('빌린 메서드는 본문에 쓰지 않는다: call(A.prototype)이면 부모 쪽이 바뀌고 call(5)이면 TypeError이다', () => {
    expect(
      evalExpr(
        "class A {} class B extends A { put() { super.x = 2; } } B.prototype.put.call(A.prototype); [A.prototype.x, Object.hasOwn(A.prototype, 'x')].join(' ')",
      ),
    ).toBe('2 true')
    expect(
      outcome('class A {} class B extends A { put() { super.x = 2; } } B.prototype.put.call(5)'),
    ).toBe('TypeError')
    expect(mdx).not.toMatch(/\.call\(|빌린|this가 무엇이든/)
  })

  it('Node 24 탐침(단순화 목록 3): 오른쪽 값을 평가하는 도중 바꾼 [[Prototype]]을 대입에 쓴다', () => {
    // 명세대로(오른쪽 값 평가 전에 정한 A.prototype)라면 첫 식은 'ok'여야 한다.
    expect(
      outcome(
        "class A {} class Other {} Object.defineProperty(Other.prototype, 'x', { value: 1, writable: false }); class B extends A { put() { super.x = (Object.setPrototypeOf(B.prototype, Other.prototype), 2); } } new B().put()",
      ),
    ).toBe('TypeError')
    expect(
      evalExpr(
        "const log = []; class A { get x() { log.push('A get'); return 'A'; } set x(v) { log.push('A set ' + v); } } class Other { get x() { log.push('O get'); return 'O'; } set x(v) { log.push('O set ' + v); } } class B extends A { put() { super.x += (Object.setPrototypeOf(B.prototype, Other.prototype), '!'); } } new B().put(); log.join(',')",
      ),
    ).toBe('A get,O set A!')
    // 본문은 기준 객체를 정하는 시점을 단정하지 않는다
    expect(mdx).not.toMatch(/평가하기 전에|평가한 뒤에|평가하는 도중|setPrototypeOf/)
    expect(concept.simplifications[2]).toContain('Node 24에서는')
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-13 현재 초안(tc39.es/ecma262)과 ES2026판에서 문자 그대로 같은 문장만 쓴다.
  it('두 판 공통 문장 3개만 인용한다', () => {
    expect(mdx).toContain('> `Return ! home.[[GetPrototypeOf]]().`')
    expect(mdx).toContain('> `If ownDesc.[[Writable]] is false, return false.`')
    expect(mdx).toContain('> `If setter is undefined, return false.`')
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(3)
    // 판마다 변수 이름이 다른 단계는 풀어 쓴다
    expect(mdx).not.toMatch(
      /envRecord|refRecord|existingDesc|propertyKey|\[\[Setter\]\]|\[\[Set\]\]\(/,
    )
  })

  it('인용문은 명세 문장 그대로이다(strict 단계 분기 문장은 인용하지 않는다)', () => {
    expect(mdx).not.toMatch(/IsStrictReference|throw a TypeError exception/)
  })
})

// --- 독자용 본문 문구 ------------------------------------------------------------------------------

describe('독자용 본문 문구', () => {
  it('줄 번호는 "출력 N번째 줄"과 "N행"으로 구분하고 규칙을 예제 절 첫머리에 한 번 적는다', () => {
    expect(mdx).toContain(
      '이 페이지에서 "출력 N번째 줄"은 예제를 실행했을 때 N번째로 출력된 줄이고, "N행"은 예제 코드의 N번째 행입니다.',
    )
    expect(mdx).not.toMatch(/\d+번 줄/)
    expect(mdx).not.toMatch(/(?<!출력 |\d|~)\d+(~\d+)?번째 줄/)
  })

  const FORBIDDEN = [/테스트/, /\beval\b/, /\d+번 줄/]
  const TERMS = [
    /부모 프로토타입/,
    /부모의 프로토타입/,
    /클래스의 프로토타입/,
    /this에 x가 없/,
    /부모의 x/,
    /부모 값/,
  ]
  // 흔한 오해의 제목은 틀린 주장을 인용한 것이라 Callout title 속성은 지우고 FORBIDDEN만 검사한다(TERMS는 제목 포함).
  const mdxBody = mdx.replace(/(<Callout\b[^>]*?)\stitle="[^"]*"/g, '$1')

  it('mdx·simplifications·goals·summary에 금지 표현이 없다', () => {
    for (const bad of FORBIDDEN) {
      expect(mdxBody, String(bad)).not.toMatch(bad)
      for (const s of concept.simplifications) expect(s, String(bad)).not.toMatch(bad)
      for (const g of concept.goals) expect(g, String(bad)).not.toMatch(bad)
      expect(concept.summary, String(bad)).not.toMatch(bad)
    }
  })

  it('용어: 프로토타입 두 뜻·자기 프로퍼티 조건·부모 쪽 값 표현의 금지 패턴이 0건이다(Callout 제목·goals·summary 포함)', () => {
    const texts = [
      mdx,
      ...concept.simplifications,
      ...concept.goals,
      concept.summary,
      concept.title,
    ]
    for (const re of TERMS) for (const t of texts) expect(t, String(re)).not.toMatch(re)
  })

  it('"this에 자기 프로퍼티가 생긴다"는 조건과 함께만 쓴다', () => {
    // 만드는 쪽 문장은 모두 "자기" x를 말하고, "this에 x"로 쓰지 않는다
    expect(mdx).not.toMatch(/this에 x(가|를|는|\b)/)
    expect(mdx).not.toMatch(/`this`에 `x`가 없/)
    expect(mdx).toContain('`this`에 자기 `x`가 없을 때는 새로 생깁니다')
  })

  it('장 순서: 본문·예제에 배열 메서드·JSON·Reflect·프로토타입 접근 함수를 쓰지 않는다', () => {
    expect(mdx).not.toMatch(/\.push\(|\.join\(|JSON\.|Reflect\.|getPrototypeOf|setPrototypeOf/)
    for (const e of concept.examples)
      expect(readExample(e.file)).not.toMatch(
        /getPrototypeOf|setPrototypeOf|Reflect\.|\.push\(|\.join\(|JSON\./,
      )
  })

  it('오류 이름은 e.name만 출력하고 예제에서 메시지를 출력하지 않는다', () => {
    for (const e of concept.examples) expect(readExample(e.file)).not.toMatch(/\.message/)
  })

  it('필수 링크가 본문에 있다', () => {
    for (const [slug, name] of [
      ['class-inheritance', '클래스 상속과 super'],
      ['class-accessors', '클래스의 getter와 setter'],
      ['prototype-chain', '프로토타입 체인'],
      ['arrow-functions', '화살표 함수와 메서드 축약'],
      ['strict-mode', 'strict mode'],
      ['error-handling', 'try/catch/finally'],
    ]) {
      expect(mdx, slug).toContain(`[${name}](/concepts/${slug})`)
    }
  })

  it('첫 문단이 정한 문장으로 시작하고 `*`·`_`가 없다(test:build의 firstProseLine과 같은 조건)', () => {
    let inFence = false
    let first = ''
    for (const raw of mdx.split('\n')) {
      const line = raw.trim()
      if (line.startsWith('```')) inFence = !inFence
      if (inFence || !line || /^(#|import |export |<|```|[-*>|]|\d+\.)/.test(line)) continue
      first = line
      break
    }
    expect(first.startsWith('`super.x = 2`를 실행하면 부모 클래스 쪽의 `x`가 2가 될까요?')).toBe(
      true,
    )
    const withoutLinks = first.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    expect(withoutLinks.replace(/[`*_]/g, '').trim()).toBe(withoutLinks.replace(/`/g, '').trim())
    expect(first).not.toMatch(/[*_]/)
    expect(mdx).not.toContain('**')
  })

  it('goals·simplifications에 백틱이 없다', () => {
    for (const s of [...concept.goals, ...concept.simplifications]) expect(s).not.toContain('`')
  })

  it('산문(코드 블록·인라인 코드·JSX 밖)에 맨 중괄호와 <가 없고 제목에도 중괄호가 없다', () => {
    const prose = mdx
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^import .*$/gm, '')
      .replace(/<PredictQuiz\b[\s\S]*?\n\/>/g, '')
      .replace(/<div\b[\s\S]*?<\/div>/g, '')
      .replace(/<\/?Callout\b[^>]*>/g, '')
      .replace(/`[^`\n]*`/g, '')
    expect(prose).not.toMatch(/[{}<]/)
    for (const h of mdx.match(/^#{2,3} .*$/gm)!) expect(h, h).not.toMatch(/[{}]/)
  })

  it('JSX 문자열 머리글은 홑따옴표 문자열이고 안에 홑따옴표가 없다', () => {
    for (const m of mdx.matchAll(/<th scope="col"[^>]*>\s*\{(['"])([\s\S]*?)\1\}\s*<\/th>/g)) {
      if (m[1] === "'") expect(m[2]).not.toContain("'")
    }
  })

  it('h2가 정한 3개이고 h3가 설명 축 6개·예제 4개·결과 절 6개 순서이다', () => {
    expect(mdx.match(/^## .*$/gm)).toEqual(['## 동작 원리', '## 예제', '## 결과와 이유'])
    const principle = mdx.split('## 동작 원리')[1].split('## 예제')[0]
    expect(principle.match(/^### .*$/gm)).toEqual([
      '### super.x = v는 찾기 시작하는 곳만 바꾼다',
      '### 부모 쪽의 쓰기 가능한 데이터 프로퍼티는 그대로 두고 값은 this가 받는다',
      '### 읽기와 쓰기가 다른 곳에 닿는다',
      '### this.x = v와는 찾기 시작하는 곳이 다르다',
      '### 부모 쪽이 막으면 TypeError다',
      '### 객체 리터럴 메서드에서도 같다',
    ])
    // 비교 표는 축 5 끝(축 6 앞)
    expect(principle.indexOf('{compareRows.map')).toBeGreaterThan(
      principle.indexOf('### 부모 쪽이 막으면 TypeError다'),
    )
    expect(principle.indexOf('{compareRows.map')).toBeLessThan(
      principle.indexOf('### 객체 리터럴 메서드에서도 같다'),
    )
    const examples = mdx.split('\n## 예제\n')[1].split('\n## 결과와 이유\n')[0]
    expect(examples.match(/^### .*$/gm)).toEqual(resultRows.map((r) => `### ${r.example}`))
    const reasons = mdx.split('## 결과와 이유')[1]
    expect(reasons.match(/^### .*$/gm)).toEqual([
      '### 결과 표',
      '### 예제 1',
      '### 예제 2',
      '### 예제 3',
      '### 예제 4',
      '### 흔한 오해',
    ])
  })

  it('흔한 오해 Callout이 3개이고 제목이 정한 값이다', () => {
    const titles = [...mdx.matchAll(/<Callout type="misconception" title="([^"]*)">/g)].map(
      (m) => m[1],
    )
    expect(titles).toEqual([
      'super.x = v는 부모 클래스 쪽의 x를 바꾼다',
      'super.x = v는 this.x = v와 같다',
      'super로 대입하면 부모 쪽 프로퍼티의 속성과 상관없이 this에 쓴다',
    ])
  })

  it('"this.x = v와 같다"는 오해의 근거는 예제 3뿐이고 예제 2를 근거로 쓰지 않는다', () => {
    const callouts = [...mdx.matchAll(/<Callout\b[^>]*title="([^"]*)">([\s\S]*?)<\/Callout>/g)]
    const same = callouts.find((c) => c[1] === 'super.x = v는 this.x = v와 같다')!
    expect(same[2]).toContain('예제 3')
    expect(same[2]).not.toMatch(/예제 [24]/)
    expect(same[2]).toContain('이 오해를 가려내는 예제는 예제 3뿐입니다.')
  })

  it('예제 절 설명(동작 원리)은 예제 2를 읽기 쪽 근거로만 쓴다', () => {
    const principle = mdx.split('## 동작 원리')[1].split('## 예제')[0]
    const axis3 = principle.split('### 읽기와 쓰기가 다른 곳에 닿는다')[1].split('\n### ')[0]
    expect(axis3).not.toMatch(/this\.x = v/)
  })
})

// --- 메타와 연결 -----------------------------------------------------------------------------------

describe('메타', () => {
  it('order·category·slug·title·summary가 확정값이고 제목·요약·태그에 "객체"가 없다', () => {
    expect(concept.slug).toBe('super-property-assignment')
    expect(concept.order).toBe(246)
    expect(concept.category).toBe('objects')
    expect(concept.title).toBe(
      'super 프로퍼티 대입: super.x = 2는 왜 부모가 아니라 this에 x를 만들까',
    )
    expect(concept.summary).toBe(
      'super.x = v는 메서드의 [[HomeObject]]가 가진 [[Prototype]]부터 x를 찾지만 값은 this가 받습니다. 처음 만난 x가 쓰기 가능한 데이터 프로퍼티면 그 값은 그대로이고 this에 자기 x가 없을 때 생기며, 다시 읽은 super.x는 부모 쪽 값입니다.',
    )
    expect([...concept.summary]).toHaveLength(159)
    for (const s of [concept.title, concept.summary, ...concept.tags])
      expect(s).not.toContain('객체')
    expect(concept.tags).toEqual([
      'super',
      'super 대입',
      '[[HomeObject]]',
      '[[Set]]',
      'receiver',
      '섀도잉',
      'setter',
      '데이터 프로퍼티',
      'TypeError',
    ])
  })

  it('reviewedAt은 검토 전이면 null이고 값이 있으면 날짜 형식이다', () => {
    const v = concept.reviewedAt as string | null
    if (v !== null) expect(v).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('prerequisites·related가 정한 값이다', () => {
    expect(concept.prerequisites).toEqual([
      { label: '클래스 상속과 super', slug: 'class-inheritance' },
      { label: '클래스의 getter와 setter', slug: 'class-accessors' },
      { label: '프로토타입 체인', slug: 'prototype-chain' },
      { label: '프로퍼티 어트리뷰트와 접근자', slug: 'property-attributes' },
    ])
    expect(concept.related).toEqual([
      'class-inheritance',
      'class-accessors',
      'prototype-chain',
      'property-attributes',
      'strict-mode',
      'arrow-functions',
      'error-handling',
    ])
  })

  it('goals가 5개이고 단순화 목록이 정한 5개 주제를 다룬다', () => {
    expect(concept.goals).toHaveLength(5)
    expect(concept.simplifications).toHaveLength(5)
    const s = concept.simplifications
    expect(s[0]).toContain("'use strict';")
    expect(s[0]).toContain('try/catch/finally 개념에서 다룹니다')
    expect(s[1]).toContain('화살표 함수와 메서드 축약 개념에서 다룹니다')
    expect(s[1]).toContain('sloppy mode')
    expect(s[2]).toContain('Node 24에서는')
    expect(s[3]).toContain('static 메서드')
    expect(s[3]).toContain('Proxy')
    expect(s[4]).toContain('현재 초안')
  })

  it('단순화가 이름으로 가리키는 개념이 모두 related에 있다', () => {
    const s = concept.simplifications.join('\n')
    const byName: [string, string][] = [
      ['try/catch/finally', 'error-handling'],
      ['화살표 함수와 메서드 축약', 'arrow-functions'],
      ['strict mode', 'strict-mode'],
    ]
    for (const [name, slug] of byName) {
      expect(s, name).toContain(name)
      expect(concept.related, slug).toContain(slug)
    }
  })

  it('참고 자료의 명세 앵커 이름이 정한 값이고 MDN은 앵커 없는 페이지 URL이다', () => {
    const urls = concept.references.map((r) => r.url)
    for (const a of [
      'sec-super-keyword-runtime-semantics-evaluation',
      'sec-makesuperpropertyreference',
      'sec-getsuperbase',
      'sec-putvalue',
      'sec-ordinarysetwithowndescriptor',
    ]) {
      expect(urls, a).toContain(`https://tc39.es/ecma262/#${a}`)
    }
    expect(urls).toContain(
      'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/super',
    )
  })

  it('related slug가 모두 실제 개념 폴더이다', () => {
    for (const slug of [...concept.related, ...concept.prerequisites.map((p) => p.slug)]) {
      expect(() => readFileSync(join(dir, '..', slug, 'meta.ts'), 'utf8'), slug).not.toThrow()
    }
  })
})

// 이 단언들은 다른 개념 파일의 연결 문장이 계획 4절대로 바뀐 뒤에만 통과한다.
describe('다른 개념과의 연결', () => {
  const readFile = (slug: string, file: string) => readFileSync(join(dir, '..', slug, file), 'utf8')
  const LINK = '[super 프로퍼티 대입](/concepts/super-property-assignment)'

  it('class-accessors가 새 페이지로 링크하고 simplifications가 개념 이름으로 가리킨다', () => {
    expect(readFile('class-accessors', 'content.mdx')).toContain(
      `이 페이지는 \`super.v = x\`에서 부모 쪽에서 setter가 있는 접근자를 찾는 경우만 다루고, 그런 접근자를 찾지 못할 때는 ${LINK}에서 다룹니다.`,
    )
    expect(classAccessorsConcept.simplifications.join('\n')).toContain(
      '부모 쪽에서 그런 접근자를 찾지 못할 때는 super 프로퍼티 대입 개념에서 다룹니다.',
    )
    expect(classAccessorsConcept.related).toContain('super-property-assignment')
  })

  it('class-inheritance가 simplifications에서 개념 이름으로 가리킨다', () => {
    const s = classInheritanceConcept.simplifications.join('\n')
    expect(s).toContain(
      '접근자 오버라이드와 부모의 setter를 부르는 `super.x = 1`은 클래스의 getter와 setter 개념에서, 부모 쪽에서 setter가 있는 접근자를 찾지 못할 때의 `super.x = 1` 같은 프로퍼티 대입은 super 프로퍼티 대입 개념에서 다룹니다.',
    )
    expect(s).not.toContain(
      '객체 리터럴 메서드의 `super`(`__proto__`와 함께 쓰는 경우), 부모 쪽에서 setter가 있는 접근자를 찾지 못할 때의',
    )
    expect(classInheritanceConcept.related).toContain('super-property-assignment')
  })

  it('object-literal-proto가 새 페이지로 링크하고 simplifications가 개념 이름으로 가리킨다', () => {
    expect(readFile('object-literal-proto', 'content.mdx')).toContain(
      `다만 객체 리터럴 메서드의 \`super\`로 하는 대입은 ${LINK}에서 다룹니다.`,
    )
    expect(objectLiteralProtoConcept.simplifications.join('\n')).toContain(
      '다만 객체 리터럴 메서드의 super로 하는 대입은 super 프로퍼티 대입 개념에서 다룹니다.',
    )
    expect(objectLiteralProtoConcept.related).toContain('super-property-assignment')
  })

  it('새 페이지의 related가 연결 대상 개념을 가리킨다', () => {
    expect(concept.related).toContain('class-accessors')
    expect(concept.related).toContain('class-inheritance')
  })
})
