import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { runExample } from '../../../tests/helpers/run-example'
import { concept as functionName } from '../function-name/meta'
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
  it('예제 6개가 ecmascript로 등록되어 있다', () => {
    expect(concept.examples.map((e) => e.id)).toEqual([
      'source-text',
      'name-vs-source',
      'class-source',
      'native-code',
      'new-function',
      'string-conversion',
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

// 1A가 쓰는 정리 함수: 주석을 지우고 공백을 하나로 줄이고 쉼표와 닫는 소괄호 앞 공백을 없앤다.
const NORM =
  "function norm(s){return s.replace(/\\/\\*[\\s\\S]*?\\*\\/|\\/\\/.*$/gm,'').replace(/\\s+/g,' ').replace(/ ([,)])/g,'$1')}\n"
const CK_BY_NAME = 'JSON.stringify(obj.ck.toString().replace(/^\\[[^\\]]*\\]/, obj.ck.name))'

// 치환 대상은 예제 원문에서 정확히 한 번 나와야 한다(rep).
const MODELS: Model[] = [
  {
    id: '1A',
    example: 1,
    output: '"function add(a, b) { return a + b; }" / "function (x) { return x * x; }"',
    matrix: '×○',
    patch: (c) =>
      NORM +
      rep(
        rep(c, 'JSON.stringify(add.toString())', 'JSON.stringify(norm(add.toString()))', 1),
        'JSON.stringify(square.toString())',
        'JSON.stringify(norm(square.toString()))',
        1,
      ),
  },
  {
    id: '1B',
    example: 1,
    output:
      '"function add(a /* 첫째 */, b) {\\n  return a + b; // 합\\n}" / "var square = /* 앞 */ function (x) { return x * x; } /* 뒤 */;"',
    matrix: '○×',
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(square.toString())',
        `JSON.stringify(${JSON.stringify(c.split('\n')[3])})`,
        1,
      ),
  },
  {
    id: '2A',
    example: 2,
    output:
      'greet / "function greet() { return \'hi\'; }" / ck / "ck() { return 1; }" / get size / "get size() { return 2; }"',
    matrix: '○×○×○○',
    patch: (c) =>
      rep(
        rep(
          c,
          'JSON.stringify(greet.toString())',
          "JSON.stringify(greet.toString().replace('function ', 'function ' + greet.name))",
          1,
        ),
        'JSON.stringify(obj.ck.toString())',
        CK_BY_NAME,
        1,
      ),
  },
  {
    id: '2B',
    example: 2,
    output:
      'greet / "function () { return \'hi\'; }" / ck / "ck() { return 1; }" / get size / "get size() { return 2; }"',
    matrix: '○○○×○○',
    patch: (c) => rep(c, 'JSON.stringify(obj.ck.toString())', CK_BY_NAME, 1),
  },
  {
    id: '2C',
    example: 2,
    output:
      'greet / "function () { return \'hi\'; }" / ck / "[key + \'k\']() { return 1; }" / get size / "size() { return 2; }"',
    matrix: '○○○○○×',
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(sizeGetter.toString())',
        "JSON.stringify(sizeGetter.toString().replace('get ', ''))",
        1,
      ),
  },
  {
    id: '3A',
    example: 3,
    output:
      '"constructor(x) { this.x = x; }" / "origin() { return new Point(0); }" / "norm() { return Math.abs(this.x); }"',
    matrix: '×○○',
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(Point.toString())',
        'JSON.stringify(Point.toString().split("\\n")[1].trim())',
        1,
      ),
  },
  {
    id: '3B',
    example: 3,
    output:
      '"class Point {\\n  constructor(x) { this.x = x; }\\n  static origin() { return new Point(0); }\\n  norm() { return Math.abs(this.x); }\\n}" / "static origin() { return new Point(0); }" / "norm() { return Math.abs(this.x); }"',
    matrix: '○×○',
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(Point.origin.toString())',
        "JSON.stringify('static ' + Point.origin.toString())",
        1,
      ),
  },
  {
    id: '4A',
    example: 4,
    output:
      'function max() { [native code] } / biggest / function max() { [native code] } / bound add / function add(a, b) { return a + b; }',
    matrix: '○○○○×',
    patch: (c) => rep(c, 'console.log(addOne.toString());', 'console.log(add.toString());', 1),
  },
  {
    id: '4B',
    example: 4,
    output:
      'function max() { [native code] } / biggest / function max() { [native code] } / bound add / function bound add() { [native code] }',
    matrix: '○○○○×',
    patch: (c) =>
      rep(
        c,
        'console.log(addOne.toString());',
        "console.log('function ' + addOne.name + '() { [native code] }');",
        1,
      ),
  },
  {
    id: '4C',
    example: 4,
    output:
      'function max() { [native code] } / biggest / function biggest() { [native code] } / bound add / function () { [native code] }',
    matrix: '○○×○○',
    patch: (c) =>
      rep(
        c,
        'console.log(Math.max.toString());\nconsole.log(addOne.name);',
        "console.log('function ' + Math.max.name + '() { [native code] }');\nconsole.log(addOne.name);",
        1,
      ),
  },
  {
    id: '5A',
    example: 5,
    output: '"function anonymous(a, b) { return a + b }" / anonymous / 3',
    matrix: '×○○',
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(sum.toString())',
        "JSON.stringify('function anonymous(' + ['a', 'b'].join(', ') + ') { ' + 'return a + b' + ' }')",
        1,
      ),
  },
  {
    id: '5B',
    example: 5,
    output: '"return a + b" / anonymous / 3',
    matrix: '×○○',
    patch: (c) => rep(c, 'JSON.stringify(sum.toString())', "JSON.stringify('return a + b')", 1),
  },
  {
    id: '6A',
    example: 6,
    output:
      'true / function add(a, b) { return a + b; } / function add(a, b) { return a + b; } / "function add(a, b) { return a + b; }" / TypeError',
    matrix: '○××○○',
    patch: (c) =>
      rep(
        rep(
          c,
          'console.log(String(add));',
          'console.log(Function.prototype.toString.call(add));',
          1,
        ),
        "console.log(add + '');",
        "console.log(Function.prototype.toString.call(add) + '');",
        1,
      ),
  },
  {
    id: '6B',
    example: 6,
    output: 'true / 숨김 / 숨김 / "숨김" / TypeError',
    matrix: '○○○×○',
    patch: (c) =>
      rep(
        c,
        'JSON.stringify(Function.prototype.toString.call(add))',
        'JSON.stringify(add.toString())',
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
  it('모델이 14개이고 예제마다 정한 개수다', () => {
    expect(MODELS.map((m) => m.id)).toEqual([
      '1A',
      '1B',
      '2A',
      '2B',
      '2C',
      '3A',
      '3B',
      '4A',
      '4B',
      '4C',
      '5A',
      '5B',
      '6A',
      '6B',
    ])
    expect(NUMBERS.map((n) => modelsOf(n).length)).toEqual([2, 3, 2, 3, 2, 2])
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
  const choicesSource = body.match(/choices=\{(\[[\s\S]*?\n {2}\])\}/)![1]
  const choices = JSON.parse(runInNewContext(`JSON.stringify(${choicesSource})`)) as string[]
  const answer = Number(body.match(/answer=\{(\d+)\}/)![1])
  const example = Number(question.match(/예제 (\d+)/)![1])
  const explanation = body.match(/explanation="([^"]*)"\s*$/)?.[1]
  return { block: body, question, choices, answer, example, explanation }
})

describe('퀴즈', () => {
  it('퀴즈가 예제마다 하나씩 6개 있고 정답 위치(0부터)가 1·0·2·2·2·1이다', () => {
    expect(quizzes.map((x) => x.example)).toEqual(NUMBERS)
    expect(quizzes.map((x) => x.answer)).toEqual([1, 0, 2, 2, 2, 1])
  })

  it("선택지는 [실제 출력, 모델 출력들]의 줄을 ' / '로 이은 값이고 순서가 정한 대로이며 정답은 실제 출력이다", () => {
    const o = (id: string) => modelById(id).output
    const a = answerText
    expect(quizzes[0].choices).toEqual([o('1A'), a(1), o('1B')])
    expect(quizzes[1].choices).toEqual([a(2), o('2A'), o('2B'), o('2C')])
    expect(quizzes[2].choices).toEqual([o('3A'), o('3B'), a(3)])
    expect(quizzes[3].choices).toEqual([o('4A'), o('4C'), a(4), o('4B')])
    expect(quizzes[4].choices).toEqual([o('5B'), o('5A'), a(5)])
    expect(quizzes[5].choices).toEqual([o('6A'), a(6), o('6B')])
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
  it('데이터 파일로 그리고(rows.map), 행이 6개이며 결과 칸이 expectedOutput을 ` / `로 이은 것과 같다', () => {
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
    })
  })
})

// 행마다 새 컨텍스트에서 코드를 실행하고 fn의 name과 toString을 찍는다.
// 코드 칸이 식(f.bind(null) 등)이거나 함수가 코드 안에 따로 있는 행은 fn을 얻는 방법을 여기서 정한다.
const FN_F = 'function f(a) { return a; }\n'
const PROGRAMS: Record<string, (code: string) => string> = {
  '함수 선언': (c) => `${c}\nvar fn = f;`,
  '변수에 담은 익명 함수 식': (c) => `${c}\nvar fn = g;`,
  '화살표 함수': (c) => `${c}\nvar fn = h;`,
  '계산된 키 메서드': (c) => `${c}\nvar fn = o.ab;`,
  getter: (c) => `${c}\nvar fn = Object.getOwnPropertyDescriptor(o, 'v').get;`,
  클래스: (c) => `${c}\nvar fn = K;`,
  'static 메서드': (c) => `${c}\nvar fn = K.s;`,
  'bind 함수': (c) => `${FN_F}var fn = ${c};`,
  '내장 함수': (c) => `var fn = ${c};`,
  'Function 생성자': (c) => `var fn = ${c};`,
}

describe('비교 표', () => {
  it('데이터 파일로 그리고 region 이름·머리글 4개가 정한 값이며 10행이다', () => {
    expect(mdx).toContain('{compareRows.map((row) => (')
    expect(mdx).toContain('aria-label="비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)"')
    for (const h of ['만든 방법', '코드', 'name', 'toString 결과(JSON.stringify한 값)'])
      expect(mdx, h).toContain(`{'${h}'}`)
    expect(compareRows).toHaveLength(10)
    for (const row of compareRows) for (const v of Object.values(row)) noBacktick(v)
    // React key(method)가 겹치지 않는다
    expect(new Set(compareRows.map((r) => r.method)).size).toBe(10)
    expect(Object.keys(PROGRAMS)).toEqual(compareRows.map((r) => r.method))
  })

  it('비교 표가 동작 원리 절의 "소스 텍스트가 없는 함수" 축 끝(Function 생성자 축 앞)에 있다', () => {
    const at = principle.indexOf('{compareRows.map')
    expect(at).toBeGreaterThan(principle.indexOf('### 소스 텍스트가 없는 함수: native code'))
    expect(at).toBeLessThan(principle.indexOf('### Function 생성자는 소스 텍스트를 새로 만든다'))
  })

  it.each(compareRows.map((r) => [r.method, r] as const))(
    '행 %s: 대응 코드를 실행한 name과 toString(JSON.stringify)이 칸과 같다',
    (_method, row) => {
      const program = PROGRAMS[row.method](row.code)
      expect(program, row.method).toContain(row.code)
      const out = runExample(
        `${program}\nconsole.log(fn.name);\nconsole.log(JSON.stringify(fn.toString()));`,
      )
      expect(out).toEqual([row.name, row.source])
    },
  )

  it('표 뒤 문장이 fn 얻는 방법과 V8 값 한정을 적는다', () => {
    expect(mdx).toContain(
      '계산된 키 메서드 행의 함수는 `o.ab`, getter 행은 getter 함수, static 메서드 행은 `K.s`이고',
    )
    expect(mdx).toContain('bind 함수와 내장 함수 행의 `[native code]` 문자열은 V8의 값입니다.')
  })
})

// --- 확인용 코드(본문 설명 값) --------------------------------------------------------------------

describe('확인용 코드', () => {
  // 축 4: 기본 생성자는 명세가 내장 함수로 만들지만 소스 텍스트가 있어 클래스 소스를 돌려준다.
  it('기본 생성자만 있는 클래스의 toString은 클래스 소스이고 본문이 그 점을 적는다', () => {
    expect(runExample('class K {}\nconsole.log(K.toString());')).toEqual(['class K {}'])
    expect(mdx).toContain('기본 생성자는 명세가 내장 함수로 만들지만')
  })

  // 축 6: f + ''는 valueOf를 먼저 시도하지만 함수의 valueOf가 함수 자신을 돌려줘 toString으로 넘어간다.
  it("f + ''는 valueOf를 먼저 시도하고, String(f)는 toString을 부른다", () => {
    const code =
      "function add(){}\nadd.valueOf = function () { return 'v'; };\nconsole.log(add + '');\nconsole.log(String(add) === add.toString());"
    expect(runExample(code)).toEqual(['v', 'true'])
    expect(runExample(STRICT + code)).toEqual(['v', 'true'])
    expect(mdx).toContain('`valueOf`를 먼저 시도하지만')
  })

  it('이름을 바꾼 내장 함수의 toString은 처음 이름이다(예제 4의 근거를 본문이 적는다)', () => {
    expect(mdx).toContain('`Object.defineProperty`로 `biggest`로 바꿔도')
    expect(mdx).toContain('`toString`은 여전히 `max`입니다')
  })
})

// --- 명세 인용 -------------------------------------------------------------------------------------

describe('명세 인용', () => {
  // 2026-12-15 현재 초안(tc39.es/ecma262)과 ES2026판에서 문자 그대로 같은 문장만 쓴다.
  it('두 판에 글자가 같은 문장 4개를 그대로 인용한다', () => {
    for (const q of [
      'Let sourceText be the source text matched by FunctionDeclaration.',
      'The representation must have the syntax of a NativeFunction.',
      'Let bodyParseString be the string-concatenation of 0x000A (LINE FEED), bodyString, and 0x000A (LINE FEED).',
      'Throw a TypeError exception.',
    ])
      expect(mdx, q).toContain(`> \`${q}\``)
    expect([...mdx.matchAll(/^> .*$/gm)]).toHaveLength(4)
  })

  it('판마다 다른 단계의 변수 이름을 인용하지 않는다', () => {
    expect(mdx).not.toMatch(/ctorFunc|joinedParamsString/)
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
      'toString은 함수를 만들 때 정한 소스 텍스트를 돌려준다',
      '이름과 소스 텍스트는 따로 정해진다',
      '클래스와 메서드의 소스 텍스트',
      '소스 텍스트가 없는 함수: native code',
      'Function 생성자는 소스 텍스트를 새로 만든다',
      'toString을 부르는 자리',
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

  it('native code 문자열의 모양을 V8의 값으로 한정하고 내장 함수 일반화를 하지 않는다', () => {
    expect(mdx).toContain('V8의 값')
    expect(mdx).toContain('소스 텍스트가 없는 내장 함수')
    expect(mdx).toContain('Function.prototype.toString을 직접')
    // "내장 함수는 native code"로 일반화하지 않는다(기본 생성자가 반례)
    expect(mdx).not.toMatch(/내장 함수는 (\[|`)?native code/)
    // summary도 본문과 같이 '소스 텍스트가 없는 내장 함수'로 한정한다(기본 생성자 반례)
    expect(concept.summary).toContain('소스 텍스트가 없는 내장 함수와 bind 함수는')
    // 리뷰 지적: 모델 배제 근거와 결과 원인을 실제 출력 방향대로 쓴다
    expect(mdx).toContain(
      '실제 출력에는 익명 함수 식의 이름이 없고 계산하기 전의 키 식이 그대로 있으므로',
    )
    expect(mdx).toContain('소스 텍스트 안에 지울 주석도 겹친 공백도 없어서 같습니다')
    expect(mdx).toContain('이름 부분은 `name` 프로퍼티가 아니라 처음 이름(`[[InitialName]]`)이라')
    expect(concept.simplifications.join(' ')).toContain(
      '심벌(별도 개념)을 키로 가진 내장 메서드의 이름 부분',
    )
    expect(mdx).not.toMatch(/내장 함수는 (`)?\[native code\]/)
    // 외부 검토: 1A 설명은 NORM이 하는 세 단계를 모두 말한다
    expect(mdx).toContain('공백을 하나로 줄인 뒤 쉼표와 닫는 소괄호 `)` 앞 공백을 없애도록')
    // 외부 검토: 이름 부분에는 get/set 접두가 올 수 있다(공백 자체는 4B의 배제 이유가 아니다)
    expect(mdx).toContain('앞에 `get`이나 `set`이 붙을 수 있으며')
    expect(mdx).not.toContain('이름 자리에 공백')
    const getter = Object.getOwnPropertyDescriptor(Map.prototype, 'size')!.get!
    expect(Function.prototype.toString.call(getter)).toBe('function get size() { [native code] }')
  })

  // 금지 표현과 이유
  // - '저장', '기억', '보관': 엔진이 소스를 어떤 형태로 두는지 구현을 서술하는 말이다(명세는 정하지 않음).
  // - '항상': 이 페이지의 결과는 조건부(소스 텍스트가 있을 때 등)다.
  it('본문과 meta 문자열에 금지 표현이 없다', () => {
    for (const bad of ['저장', '기억', '보관', '항상']) {
      expect(mdx, bad).not.toContain(bad)
      for (const s of metaStrings) expect(s, bad).not.toContain(bad)
    }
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
    expect(mdx).toContain(
      '`JSON.stringify`로 감싼 문자열이라 따옴표가 붙고 줄바꿈이 `\\n`으로 보입니다.',
    )
  })

  it('본문 내부 링크가 정한 7개 개념만 가리키고 모두 related에 있다', () => {
    const slugs = new Set([...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1]))
    expect([...slugs].sort()).toEqual(
      [
        'class-basics',
        'class-inheritance',
        'function-definitions',
        'function-name',
        'property-attributes',
        'this-binding',
        'to-primitive',
      ].sort(),
    )
    for (const slug of slugs) expect(concept.related, slug).toContain(slug)
  })

  it('simplifications가 개념 이름으로 가리키는 페이지가 related에 있다', () => {
    const text = concept.simplifications.join('\n')
    for (const [name, slug] of [
      ['객체를 원시 값으로', 'to-primitive'],
      ['try/catch/finally', 'error-handling'],
      ['JSON', 'json'],
      ['Math', 'math'],
    ]) {
      expect(text, name).toContain(name)
      expect(concept.related, slug).toContain(slug)
    }
    expect(concept.prerequisites.map((p) => p.slug)).toEqual([
      'function-definitions',
      'function-name',
    ])
  })
})

// --- function-name 연결 ----------------------------------------------------------------------------

describe('function-name 연결', () => {
  it('function-name이 [[InitialName]]을 이 개념으로 넘기고 related에 가리킨다', () => {
    expect(functionName.simplifications.join('\n')).toContain(
      '[[InitialName]]은 함수의 toString 개념에서 다룹니다',
    )
    expect(functionName.related).toContain('function-tostring')
  })
})
