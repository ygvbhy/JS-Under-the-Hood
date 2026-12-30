import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as globalObject } from '../global-object/meta'
import { concept } from './meta'
import { readRows, resultRows, writeRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 비교 표, 확인용 코드를 실제로 실행한다. URL과
// URLSearchParams는 호스트 API라 브라우저에서 확인한다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]
// 대체 문자. 표와 본문은 'U+FFFD'로 적는다.
const FFFD = String.fromCharCode(0xfffd)

const resultSection = mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection.split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const lineRefs = (text: string) => [...text.matchAll(/(\d+)행/g)].map((m) => Number(m[1]))

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
  const source = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  return {
    example: Number(body.match(/question="예제 (\d+)/)![1]),
    choices: JSON.parse(runInNewContext(`JSON.stringify(${source})`)) as string[],
    answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
    explanation: body.match(/explanation="([^"]*)"/)![1],
  }
})

// 찾을 글자가 정확히 한 번 있어야 바꾼다.
const rep = (source: string, ...pairs: [string, string][]) =>
  pairs.reduce((s, [from, to]) => {
    expect(s.split(from).length, from).toBe(2)
    return s.replace(from, () => to)
  }, source)

// name은 "결과와 이유"의 모델 이름, why는 퀴즈 해설의 "~ 생각할 때" 앞 구절, output은 " / "로 이은 출력.
type Model = { id: string; name: string; why: string; source: () => string; output: string }

const m = (id: string, name: string, why: string, source: () => string, output: string): Model => ({
  id,
  name,
  why,
  source,
  output,
})

// 예제의 스크립트 맨 앞에서 URLSearchParams가 받는 인수를 바꾼다.
const wrapParams = (n: number, argument: string) =>
  rep(src(n), [
    '<script>\n',
    `<script>\n{ const R = URLSearchParams; window.URLSearchParams = class extends R { constructor(s) { super(${argument}); } }; }\n`,
  ])

const APPEND = "url.searchParams.append('r', '1');"
const DELETE_NONE = "other.searchParams.delete('none');"

const MODELS: Model[] = [
  m(
    '1A',
    '`+`를 그대로 둔다는',
    'URLSearchParams가 +를 그대로 둔다고',
    () => wrapParams(1, "s.replaceAll('+', '%2B')"),
    'a+b / a b / a+b / a+b',
  ),
  m(
    '1B',
    '퍼센트 표기를 먼저 풀고 `+`를 공백으로 바꾼다는',
    '퍼센트 표기를 먼저 풀고 +를 공백으로 바꾼다고',
    () => wrapParams(1, "s.replaceAll('%2B', '+')"),
    'a b / a b / a b / a+b',
  ),
  m(
    '1C',
    '`decodeURIComponent`도 `+`를 공백으로 바꾼다는',
    'decodeURIComponent도 +를 공백으로 바꾼다고',
    () =>
      rep(src(1), ["decodeURIComponent('a+b')", "decodeURIComponent('a+b'.replaceAll('+', ' '))"]),
    'a b / a b / a+b / a b',
  ),
  m(
    '2A',
    '이름과 값으로 준 값의 `+`와 퍼센트 표기도 푼다는',
    '이름과 값으로 준 값의 +와 퍼센트 표기도 푼다고',
    () => rep(src(2), ['{ q: word }', "'q=' + word.replaceAll('&', '%26')"]),
    'C___ / C++_&_D / C___&_D / q=C+++%26+D',
  ),
  m(
    '2B',
    '`toString()`이 `encodeURIComponent`와 같은 표기로 쓴다는',
    'toString()이 encodeURIComponent와 같은 표기로 쓴다고',
    () =>
      rep(src(2), [
        'console.log(p.toString())',
        "console.log('q=' + encodeURIComponent(p.get('q')))",
      ]),
    'C___ / C++_&_D / C++_&_D / q=C%2B%2B%20%26%20D',
  ),
  m(
    '2C',
    '문자열을 읽을 때 `+`를 그대로 둔다는',
    '문자열을 읽을 때 +를 그대로 둔다고',
    () => wrapParams(2, "typeof s === 'string' ? s.replaceAll('+', '%2B') : s"),
    'C++_ / C++_&_D / C++_&_D / q=C%2B%2B+%26+D',
  ),
  m(
    '3A',
    '새 항목만 쿼리 끝에 붙인다는',
    '새 항목만 쿼리 끝에 붙인다고',
    () => rep(src(3), [APPEND, "url.search += '&r=1';"], [DELETE_NONE, '']),
    '?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a%20b&x=~&r=1 / ?q=a%20b',
  ),
  m(
    '3B',
    'URL을 만들 때 이미 `+`로 바꾼다는',
    'URL을 만들 때 이미 +로 바꾼다고',
    () => rep(src(3), ["&x=~');", "&x=~');\nurl.searchParams.delete('none');"]),
    '?q=a+b&x=%7E / a b ?q=a+b&x=%7E / ?q=a+b&x=%7E&r=1 / ?q=a+b',
  ),
  m(
    '3C',
    '실제로 바뀐 것이 있을 때만 다시 쓴다는',
    '실제로 바뀐 것이 있을 때만 다시 쓴다고',
    () => rep(src(3), [DELETE_NONE, '']),
    '?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a+b&x=%7E&r=1 / ?q=a%20b',
  ),
  m(
    '3D',
    '`searchParams`를 바꿔도 URL은 그대로라는',
    'searchParams를 바꿔도 URL은 그대로라고',
    () => rep(src(3), [APPEND, ''], [DELETE_NONE, '']),
    '?q=a%20b&x=~ / a b ?q=a%20b&x=~ / ?q=a%20b&x=~ / ?q=a%20b',
  ),
  m(
    '4A',
    '이름마다 마지막 값 하나만 남는다는',
    '이름마다 마지막 값 하나만 남는다고',
    () =>
      rep(
        src(4),
        ["new URLSearchParams('t=a&u=c&t=b')", "new URLSearchParams({ t: 'b', u: 'c' })"],
        ["p.append('t', 'd')", "p.set('t', 'd')"],
        ["p.append('t', 'y')", "p.set('t', 'y')"],
      ),
    'b ["b"] 2 / t=d&u=c / t=x&u=c / null u=c',
  ),
  m(
    '4B',
    '`set`은 첫 항목만 바꾸고 나머지를 둔다는',
    'set이 첫 항목만 바꾸고 나머지를 둔다고',
    () =>
      rep(src(4), [
        "p.set('t', 'x');",
        "p.delete('t');\np.delete('u');\nfor (const [k, v] of [['t', 'x'], ['u', 'c'], ['t', 'b'], ['t', 'd']]) p.append(k, v);",
      ]),
    'a ["a","b"] 3 / t=a&u=c&t=b&t=d / t=x&u=c&t=b&t=d / null u=c',
  ),
  m(
    '4C',
    '`set`은 지우고 끝에 다시 넣는다는',
    'set이 지우고 끝에 다시 넣는다고',
    () => rep(src(4), ["p.set('t', 'x');", "p.delete('t');\np.append('t', 'x');"]),
    'a ["a","b"] 3 / t=a&u=c&t=b&t=d / u=c&t=x / null u=c',
  ),
  m(
    '4D',
    '`delete`는 첫 항목만 지운다는',
    'delete가 첫 항목만 지운다고',
    () => rep(src(4), ["p.delete('t');", "p.delete('t', 'x');"]),
    'a ["a","b"] 3 / t=a&u=c&t=b&t=d / t=x&u=c / y u=c&t=y',
  ),
  m(
    '5A',
    'UTF-8로 풀 수 없으면 원문을 남긴다는',
    'UTF-8로 풀 수 없으면 원문을 남긴다고',
    () => rep(src(5), ['s=a%FFb', 's=a%25FFb']),
    '100% %zz / 5 25 / q=100%25&r=%25zz&s=a%25FFb / URIError URIError',
  ),
  m(
    '5B',
    '잘못된 `%`를 지운다는',
    '잘못된 %를 지운다고',
    () => rep(src(5), ['q=100%&r=%zz', 'q=100&r=zz']),
    '100 zz / 3 fffd / q=100&r=zz&s=a%EF%BF%BDb / URIError URIError',
  ),
  m(
    '5C',
    '`toString()`은 받은 문자열을 그대로 준다는',
    'toString()이 받은 문자열을 그대로 준다고',
    () => rep(src(5), ['p.toString()', "'q=100%&r=%zz&s=a%FFb'"]),
    '100% %zz / 3 fffd / q=100%&r=%zz&s=a%FFb / URIError URIError',
  ),
  m(
    '5D',
    '`decodeURIComponent`도 오류 없이 읽는다는',
    'decodeURIComponent도 오류 없이 읽는다고',
    () =>
      rep(src(5), [
        'return decodeURIComponent(text)',
        "return new URLSearchParams('x=' + text).get('x')",
      ]),
    `100% %zz / 3 fffd / q=100%25&r=%25zz&s=a%EF%BF%BDb / 100% a${FFFD}b`,
  ),
  m(
    '6A',
    '주소 전체에서 쿼리를 찾아 읽는다는',
    '주소 전체에서 쿼리를 찾아 읽는다고',
    () => rep(src(6), ['url.href', 'url.search']),
    '1 1 / ?page=1 page=2 / 3 2 / ?page=2 true',
  ),
  m(
    '6B',
    '따로 만든 것도 URL과 이어져 있다는',
    '따로 만든 것도 URL과 이어져 있다고',
    () =>
      rep(src(6), [
        'const copy = new URLSearchParams(url.search)',
        'const copy = url.searchParams',
      ]),
    'null 1 / ?page=2 page=2 / 3 3 / ?page=3 true',
  ),
  m(
    '6C',
    '`search`에 대입해도 `searchParams`는 옛 값이라는',
    'search에 대입해도 searchParams는 옛 값이라고',
    () => rep(src(6), ["url.search = '?page=3';", '']),
    'null 1 / ?page=1 page=2 / 1 2 / ?page=2 true',
  ),
  m(
    '6D',
    '`search`에 대입하면 `searchParams`가 새로 만들어진다는',
    'search에 대입하면 searchParams가 새로 만들어진다고',
    () =>
      rep(src(6), [
        'const live = url.searchParams',
        'const live = new URLSearchParams(url.search)',
      ]),
    'null 1 / ?page=1 page=2 / 1 2 / ?page=2 false',
  ),
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'url-search-params',
      447,
      'browser',
    ])
  })

  it('title·summary·tags에 "객체"가 없고 goals에 백틱이 없으며 summary는 160자 이하다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 6개이고 본문이 그 6개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'global-object',
      'iterable-for-of',
      'fetch',
      'error-handling',
      'form-data',
      'relative-url',
    ])
    const links = [...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])
    expect([...new Set(links)].sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록이 simplifications와 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(concept.simplifications).toContain(`${items.join(', ')}은 다루지 않습니다.`)
  })

  it('전역 객체 페이지가 이 페이지를 링크한다', () => {
    const body = readFileSync(join(dir, '..', 'global-object', 'content.mdx'), 'utf8')
    expect(globalObject.related).toContain(concept.slug)
    expect(body).toContain(
      '쿼리 문자열을 읽고 쓰는 `URLSearchParams`는 `decodeURIComponent`와 달리 `+`를 공백으로 읽고, 잘못된 퍼센트 표기에 오류를 던지지 않습니다. [URLSearchParams](/concepts/url-search-params)에서 다룹니다.',
    )
  })
})

describe('표와 퀴즈', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    expect(mdx).toContain('{resultRows.map((row) => (')
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('비교 표 둘의 열 머리와 칸 순서', () => {
    const tables = mdx
      .split('<Wide>')
      .slice(1)
      .map((part) => part.split('</Wide>')[0])
    const shape = tables.map((table) => ({
      heads: [...table.matchAll(/\{'([^']+)'\}/g)].map((x) => x[1]),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)![1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(\w+)\}/g)].map((x) => x[1]),
    }))
    expect(shape).toEqual([
      {
        heads: ['쿼리의 값', 'URLSearchParams의 get', 'decodeURIComponent'],
        rows: 'readRows',
        cells: ['input', 'get', 'decode'],
      },
      {
        heads: ['글자', 'URLSearchParams의 toString()', 'encodeURIComponent', 'url.search에 대입'],
        rows: 'writeRows',
        cells: ['char', 'params', 'component', 'search'],
      },
    ])
  })

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
    const LINES: [number, string][][] = [
      [
        [6, "get('q')"],
        [7, 'q=a%20b'],
        [8, 'q=a%2Bb'],
        [9, "decodeURIComponent('a+b')"],
      ],
      [
        [8, "'q=' + word"],
        [9, 'encodeURIComponent(word)'],
        [10, '{ q: word }'],
        [11, "show(p.get('q'))"],
        [12, 'p.toString()'],
      ],
      [
        [7, 'console.log(url.search)'],
        [6, "new URL('http://example.test/?q=a%20b&x=~')"],
        [8, "url.searchParams.get('q'), url.search"],
        [10, 'console.log(url.search)'],
        [9, APPEND],
        [13, 'console.log(other.search)'],
        [12, DELETE_NONE],
      ],
      [
        [7, "p.getAll('t')"],
        [9, 'p.toString()'],
        [8, "p.append('t', 'd')"],
        [11, 'p.toString()'],
        [10, "p.set('t', 'x')"],
        [14, "p.get('t'), p.toString()"],
        [12, "p.append('t', 'y')"],
        [13, "p.delete('t')"],
      ],
      [
        [7, "p.get('q'), p.get('r')"],
        [8, 'charCodeAt(1)'],
        [9, 'p.toString()'],
        [17, "decode('100%'), decode('a%FFb')"],
      ],
      [
        [7, 'new URLSearchParams(url.href)'],
        [10, 'copy.toString()'],
        [9, "copy.set('page', '2')"],
        [8, 'const copy = new URLSearchParams(url.search)'],
        [13, "live.get('page'), copy.get('page')"],
        [11, 'const live = url.searchParams'],
        [12, "url.search = '?page=3'"],
        [15, 'live === url.searchParams'],
        [14, 'url.search = copy'],
      ],
    ]
    for (const n of NUMBERS) {
      const lines = src(n).split('\n')
      for (const [line, code] of LINES[n - 1]) {
        expect(lines[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      expect(lineRefs(sectionOf(n)), `예제 ${n}`).toEqual(LINES[n - 1].map((x) => x[0]))

      // "출력 N번째 줄은 M행"의 M(둘이면 뒤의 것)은 N번째 console.log 행이다.
      const logLines = lines.flatMap((line, i) => (line.includes('console.log(') ? [i + 1] : []))
      const told = [...sectionOf(n).matchAll(/출력 (\d)번째 줄은 (?:\d+행과 )?(\d+)행/g)].map(
        (x) => [Number(x[1]), Number(x[2])],
      )
      expect(told, `예제 ${n}`).toEqual(logLines.map((line, i) => [i + 1, line]))
    }
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(lineRefs(outside)).toEqual([])
  })

  it('예제 출력의 값을 적은 본문 문장이 expectedOutput과 맞는다', () => {
    const c = (value: string) => `\`${value}\``
    const [first, , , decoded] = expectedOf(1)
    const [size3A, size3B, size3C] = expectedOf(4)[0].split(' ')
    const [wrong, right] = expectedOf(6)[0].split(' ')
    const [live, copy] = expectedOf(6)[2].split(' ')
    for (const sentence of [
      `${c("new URLSearchParams('q=a+b').get('q')")}는 ${c(first)}이고, ${c("decodeURIComponent('a+b')")}는 ${c(decoded)}입니다(예제 1)`,
      `${c('%2B')}는 4번 단계에서 ${c(expectedOf(1)[2].slice(1, 2))}가 되고`,
      `${c('get')}은 첫 값 ${c(size3A)}, ${c('getAll')}은 ${c(size3B)}, ${c('size')}는 ${c(size3C)}입니다`,
      `13행의 ${c('delete')}가 모두 지워 ${c("get('t')")}는 ${c(expectedOf(4)[3].split(' ')[0])}입니다`,
      `${c('get')}으로 읽은 값은 ${c(expectedOf(3)[1].slice(0, 3))}이고`,
      `${c('page')}라는 이름이 없어 ${c(wrong)}이고, ${c('url.search')}를 넘긴 쪽은 ${c(right)}입니다`,
      `12행의 대입 뒤 ${c(live)}을 읽고, ${c('copy')}는 ${c(copy)} 그대로입니다`,
    ]) {
      expect(mdx).toContain(sentence)
    }
    // 예제 3은 %20이 +로, ~가 %7E로 바뀌고, 예제 5의 s는 세 글자다.
    expect(expectedOf(3)[0]).toContain('a%20b&x=~')
    expect(expectedOf(3)[2]).toContain('a+b&x=%7E')
    expect(mdx).toContain(`${c('%20')}이 ${c('+')}로, ${c('~')}가 ${c('%7E')}로 바뀝니다`)
    expect(expectedOf(5)[1]).toBe('3 fffd')
    expect(mdx).toContain(`${c('a')}, U+FFFD, ${c('b')} 세 글자입니다`)
  })
})

describe('본문', () => {
  const prose = mdx
    .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
    .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')
    .replaceAll('`', '')

  it.each([/URL에서 \+는 (언제나 )?공백/, /쿼리 끝에 글자를 붙/, /공백만 %20/])(
    '금지 표현 %s',
    (p) => {
      expect(prose).not.toMatch(p)
    },
  )

  it('표준 인용이 정한 1개와 정확히 같다', () => {
    expect([...mdx.matchAll(/^> `(.*)`$/gm)].map((x) => x[1])).toEqual([
      'Replace any 0x2B (+) in name and value with 0x20 (SP).',
    ])
  })
})

const doc = (code: string) =>
  `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n<script>${code}</script>\n</body>\n</html>`
const LOG = "const log=(...a)=>console.log(a.map(String).join(' | '));"

// 확인용 코드: 이름 -> [코드, 출력]. 계획 부록의 코드이고, keep부터는 본문 규칙을 확인하려고 더했다.
const CONFIRM = {
  empties: [
    `const p=new URLSearchParams('a&b=&=c&&d=1=2');log(JSON.stringify([...p]),p.size,JSON.stringify(p.get('a')),p.get('zz'))`,
    ['[["a",""],["b",""],["","c"],["d","1=2"]] | 4 | "" | null'],
  ],
  mark: [
    `log(new URLSearchParams('?q=1').get('q'),new URLSearchParams('??q=1').get('?q'),new URLSearchParams('q=1#h').get('q'),new URLSearchParams('Q=1').get('q'),new URLSearchParams('http://example.test/list?page=1').get('http://example.test/list?page'))`,
    ['1 | 1 | 1#h | null | 1'],
  ],
  values: [
    `const p=new URLSearchParams({n:5,u:undefined,a:[1,2]});log(p.toString(),typeof p.get('n'),p.get('u')==='undefined');log(new URLSearchParams([['t','a'],['t','b']]).toString())`,
    ['n=5&u=undefined&a=1%2C2 | string | true', 't=a&t=b'],
  ],
  props: [
    `const p=new URLSearchParams('t=a&t=b');log(p.t,JSON.stringify(p),JSON.stringify(Object.fromEntries(p)),JSON.stringify([...p]))`,
    ['undefined | {} | {"t":"b"} | [["t","a"],["t","b"]]'],
  ],
  back: [
    `const p=new URLSearchParams({q:'C++ & D'});log(decodeURIComponent(p.toString()));log(p.toString().replaceAll('+','%20'));log(decodeURIComponent(p.toString().replaceAll('+','%20')));log(JSON.stringify(new URLSearchParams('q='+encodeURI('C++ & D')).get('q')));log(new URLSearchParams(p.toString()).get('q'))`,
    ['q=C+++&+D', 'q=C%2B%2B%20%26%20D', 'q=C++ & D', '"C   "', 'C++ & D'],
  ],
  sameSet: [
    `const u=new URL('http://example.test/?q=a%20b');u.searchParams.set('q',u.searchParams.get('q'));log(u.search);const v=new URL('http://example.test/?q=1');v.searchParams.delete('q');log(JSON.stringify(v.search),v.href)`,
    ['?q=a+b', '"" | http://example.test/'],
  ],
  make: [
    `log(new URL('http://example.test/?q=a b+c~').search);log(new URL('http://example.test/?q="<>한').search)`,
    ['?q=a%20b+c~', '?q=%22%3C%3E%ED%95%9C'],
  ],
  urlObject: [
    `const u=new URL('http://example.test/list?page=1');log(new URLSearchParams(u).size,new URLSearchParams(u.search).size);log(JSON.stringify([...new URLSearchParams('http://example.test/a=b?page=1')]))`,
    ['0 | 1', '[["http://example.test/a","b?page=1"]]'],
  ],
  plusEq: [
    `const u=new URL('http://example.test/?q=a%20b&x=~');u.search+='&r=1';log(u.search);const v=new URL('http://example.test/?q=abc');v.searchParams.append('r','1');log(v.search)`,
    ['?q=a%20b&x=~&r=1', '?q=abc&r=1'],
  ],
  newline: [`log(new URLSearchParams({q:'a\\nb'}).toString())`, ['q=a%0Ab']],
  concat: [
    `const w='C++ & D';const u=new URL('http://example.test/');u.search='?q='+w;log(u.search,JSON.stringify(u.searchParams.get('q')),u.searchParams.size,JSON.stringify([...u.searchParams]));const v=new URL('http://example.test/');v.searchParams.set('q',w);log(v.search,v.searchParams.get('q'))`,
    ['?q=C++%20&%20D | "C   " | 2 | [["q","C   "],[" D",""]]', '?q=C%2B%2B+%26+D | C++ & D'],
  ],
  // ASCII의 보이는 글자와 공백 가운데 그대로 남는 것, 그 밖의 것이 모두 퍼센트 표기인지
  keep: [
    `const all=Array.from({length:95},(_,i)=>String.fromCharCode(32+i));const out=(c)=>new URLSearchParams({q:c}).toString().slice(2);log(all.filter(c=>out(c)===c).join(''));log(out(' '),all.filter(c=>c!==' '&&out(c)!==c).every(c=>/^%[0-9A-F]{2}$/.test(out(c))))`,
    ['*-.0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz', '+ | true'],
  ],
  // 앞뒤 공백과 탭·줄바꿈, url.search에 대입한 값에서 깨지는 것(+, &, %)과 남는 것(=), 빈 쿼리
  tail: [
    `log(new URL('http://example.test/?q=a ').search,new URL('  http://example.test/?q=a').href);log(new URL('http://example.test/?q=a\\tb\\nc').search);const u=new URL('http://example.test/');u.search='?q=a\\tb';log(u.search)`,
    ['?q=a | http://example.test/?q=a', '?q=abc', '?q=ab'],
  ],
  // UTF-8로 읽을 수 없는 바이트마다 들어가는 U+FFFD의 수
  broken: [
    `log(...['%FF','%ED%95','%ED%A0%80'].map((s)=>[...new URLSearchParams('q='+s).get('q')].map((ch)=>ch.codePointAt(0).toString(16)).join()))`,
    ['fffd | fffd | fffd,fffd,fffd'],
  ],
  // 생성자가 TypeError를 던지는 입력과, 이터러블이라 쌍 목록으로 읽는 Map
  wrong: [
    `const t=(x)=>{try{return new URLSearchParams(x).toString()}catch(e){return e.name}};log(t([['a']]),t([['a','b','c']]),t(['ab']),t(new Map([['a','1']])))`,
    ['TypeError | TypeError | TypeError | a=1'],
  ],
  // 심벌: 쌍 목록·append·set의 이름과 값, 객체의 값과 열거 가능한 키, 열거 불가능한 키
  symbols: [
    `const t=(f)=>{try{return String(f())}catch(e){return e.name}};const S=Symbol('s');const P=()=>new URLSearchParams();const hidden=Object.defineProperty({a:'1'},S,{value:'1',enumerable:false});log([()=>new URLSearchParams([['a',S]]),()=>new URLSearchParams([[S,'a']]),()=>P().append('a',S),()=>P().append(S,'a'),()=>P().set('a',S),()=>P().set(S,'a'),()=>new URLSearchParams({a:S}),()=>new URLSearchParams({[S]:'1'})].map(t).every((name)=>name==='TypeError'),t(()=>new URLSearchParams(hidden)))`,
    ['true | a=1'],
  ],
  urlOwn: [
    `const own=(k)=>typeof Object.getOwnPropertyDescriptor(URL.prototype,k).get;const u=new URL('http://example.test/?page=1');log(Reflect.ownKeys(u).length,Symbol.iterator in u,own('href'),own('search'))`,
    ['0 | false | function | function'],
  ],
  guard: [
    `const read=(w)=>{const u=new URL('http://example.test/');u.search='?q='+w;return u.searchParams.get('q')};log(read('a+b'),read('a&b'),read('%41'),read('a=b'))`,
    ['a b | a | A | a=b'],
  ],
  empty: [
    `log(JSON.stringify([new URL('http://example.test/').search,new URL('http://example.test/?').search]))`,
    ['["",""]'],
  ],
  setNew: [`const p=new URLSearchParams('a=1');p.set('b','2');log(p.toString())`, ['a=1&b=2']],
} satisfies Record<string, [string, string[]]>
type ConfirmName = keyof typeof CONFIRM

describe('Chromium 실행', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  const runAll = async (sources: string[]) => {
    const results: string[][] = []
    for (let i = 0; i < sources.length; i += 4) {
      results.push(
        ...(await Promise.all(
          sources
            .slice(i, i + 4)
            .map((source) =>
              runBrowserExample(browser, { kind: 'html', source, resources: [], settleMs: 0 }),
            ),
        )),
      )
    }
    return results
  }

  it('모든 <script>에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await runAll(
      NUMBERS.map((n) => rep(src(n), ['<script>\n', '<script>"use strict";\n'])),
    )
    expect(outputs).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('오답 모델의 출력이 예상한 값이고, 퀴즈 선택지와 해설, 배제 문장이 그 값이다', async () => {
    const run = await runAll(MODELS.map((x) => x.source()))
    expect(MODELS).toHaveLength(22)
    const outputs = Object.fromEntries(MODELS.map((x, i) => [x.id, run[i].join(' / ')]))
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))

    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(2)
    const ORDINALS = ['첫', '두', '세', '네', '다섯']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )

      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델을 정한다.
      const { choices, answer, explanation } = quizzes[n - 1]
      const told = [
        ...explanation.matchAll(/(첫|두|세|네|다섯) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
      ].map((x) => ({ index: ORDINALS.indexOf(x[1]), why: x[2] }))
      const indexes = choices.map((_, i) => i)
      expect(
        told.map((x) => x.index),
        `예제 ${n}`,
      ).toEqual(indexes.filter((i) => i !== answer))
      expect(told.map((x) => x.why).sort(), `예제 ${n}`).toEqual(models.map((x) => x.why).sort())
      const expected = indexes.map((i) => {
        if (i === answer) return answerText(n)
        const why = told.find((x) => x.index === i)!.why
        return outputs[models.find((x) => x.why === why)!.id]
      })
      expect(choices, `예제 ${n}`).toEqual(expected)

      // 모델마다 실제와 갈리는 줄 하나를 값과 함께 적는다.
      const cited = [
        ...sectionOf(n).matchAll(/^- (.*) 모델은 출력 (\d)번째 줄이 `(.*)`이므로 배제됩니다\.$/gm),
      ]
      expect(
        cited.map((x) => x[1]),
        `예제 ${n}`,
      ).toEqual(models.map((x) => x.name))
      models.forEach((x, i) => {
        const line = Number(cited[i][2]) - 1
        expect(cited[i][3], x.id).toBe(outputs[x.id].split(' / ')[line])
        expect(cited[i][3], x.id).not.toBe(expectedOf(n)[line])
      })
    }
  }, 30_000)

  it('읽기 표의 모든 칸이 Chromium 결과와 같다', async () => {
    expect(readRows.map((row) => row.input)).toEqual([
      'a+b',
      'a%20b',
      'a%2Bb',
      'a%252Bb',
      '100%',
      '%zz',
      '%FF',
      '%ED%95%9C',
    ])
    // 첫 인수의 %는 실행기가 서식 지정자로 볼 수 있어 '@' 뒤에 둔다.
    const code = `console.log('@',JSON.stringify(${JSON.stringify(readRows.map((row) => row.input))}.map((input)=>{let decode;try{decode=decodeURIComponent(input)}catch(e){decode=e.name}return{input,get:new URLSearchParams('q='+input).get('q'),decode}})))`
    const [[line]] = await runAll([doc(code)])
    const shown = (value: string) => (value === FFFD ? 'U+FFFD' : value)
    const rows = (JSON.parse(line.slice(2)) as typeof readRows).map((row) => ({
      input: row.input,
      get: shown(row.get),
      decode: shown(row.decode),
    }))
    expect(rows).toEqual(readRows)
  }, 30_000)

  it('쓰기 표의 모든 칸이 Chromium 결과와 같다', async () => {
    const chars = writeRows.map((row) => (row.char === '공백' ? ' ' : row.char))
    expect(chars).toEqual([...` +&=#%~'!(*-한`])
    const code = `console.log('@',JSON.stringify(${JSON.stringify(chars)}.map((c)=>{const u=new URL('http://example.test/');u.search='?q='+c;return{char:c,params:new URLSearchParams({q:c}).toString().slice(2),component:encodeURIComponent(c),search:u.search.slice(3)}})))`
    const [[line]] = await runAll([doc(code)])
    const rows = (JSON.parse(line.slice(2)) as typeof writeRows).map((row) => ({
      ...row,
      char: row.char === ' ' ? '공백' : row.char,
    }))
    expect(rows).toEqual(writeRows)
  }, 30_000)

  it('확인용 코드의 결과가 같고, 본문 문장이 그 결과와 맞는다', async () => {
    const names = Object.keys(CONFIRM) as ConfirmName[]
    const run = await runAll(names.map((name) => doc(LOG + CONFIRM[name][0])))
    const out = Object.fromEntries(names.map((name, i) => [name, run[i]])) as Record<
      ConfirmName,
      string[]
    >
    expect(out).toEqual(Object.fromEntries(names.map((name) => [name, CONFIRM[name][1]])))

    const has = (...sentences: string[]) => {
      for (const sentence of sentences) expect(mdx).toContain(sentence)
    }
    const c = (value: string) => `\`${value}\``
    const cols = (name: ConfirmName, line = 0) => out[name][line].split(' | ')
    const str = (json: string) => JSON.parse(json) as string
    const COUNT: Record<string, string> = { '2': '두', '4': '네' }

    const [pairs, size, emptyValue, missing] = cols('empties')
    has(
      `항목은 ${COUNT[size]} 개입니다. 이름과 값의 쌍으로 적으면 ${c(pairs)}입니다`,
      `없으면 ${c(missing)}입니다`,
    )
    expect(str(emptyValue)).toBe('')
    has(`${c('get')}은 ${c('null')}이 아니라 빈 문자열입니다`)

    const [one, question, hash, upper, whole] = cols('mark')
    has(
      `${c("new URLSearchParams('?q=1').get('q')")}는 ${c(one)}이고`,
      `${c("get('?q')")}가 ${c(question)}입니다`,
      `${c("new URLSearchParams('q=1#h').get('q')")}는 ${c(hash)}입니다`,
      `${c("new URLSearchParams('Q=1').get('q')")}는 ${c(upper)}입니다`,
    )
    // 주소 전체를 이름에 넣은 get이 값을 찾으므로 그것이 첫 이름이다.
    expect(whole).toBe('1')
    has(
      `첫 이름은 ${c('http://example.test/list?page')}이고, ${c("get('page')")}는 ${c(expectedOf(6)[0].split(' ')[0])}입니다`,
    )

    const [query, type, isUndefined] = cols('values')
    expect([type, isUndefined]).toEqual(['string', 'true'])
    has(`문자열로 만들면 ${c(query)}이고`, `는 ${c(out.values[1])}입니다`)

    const [prop, json, last, all] = cols('props')
    has(
      `${c('p.t')}는 ${c(prop)}이고 ${c('JSON.stringify(p)')}는 ${c(json)}입니다. ${c('Object.fromEntries(p)')}는 ${c(last)}로 마지막 값만 남습니다. ${c('[...p]')}는 ${c(all)}로 두 항목이 모두 남습니다`,
    )

    const [decoded, replaced, redecoded] = out.back
    has(
      `문자열로 만든 ${c(expectedOf(2)[3])}를 ${c('decodeURIComponent')}에 주면 ${c(decoded)}입니다`,
      `${c("replaceAll('+', '%20')")}의 결과는 ${c(replaced)}이고, 이것을 ${c('decodeURIComponent')}로 읽으면 ${c(redecoded)}입니다`,
    )

    const [empty, href] = cols('sameSet', 1)
    has(`${c('url.search')}는 ${c(out.sameSet[0])}가 됩니다`)
    expect(str(empty)).toBe('')
    has(`${c('url.search')}는 빈 문자열이고 ${c('url.href')}는 ${c(href)}입니다`)

    has(
      `${c("new URL('http://example.test/?q=a b+c~').search")}는 ${c(out.make[0])}입니다`,
      `${c(`new URL('http://example.test/?q="<>한').search`)}는 ${c(out.make[1])}입니다`,
    )

    const [fromUrl, fromSearch] = cols('urlObject')
    has(
      `${c('new URLSearchParams(u).size')}는 ${c(fromUrl)}이고 ${c('new URLSearchParams(u.search).size')}는 ${c(fromSearch)}입니다`,
    )

    has(`${c("url.search += '&r=1'")}을 실행하면 ${c(out.plusEq[0])}입니다`)
    has(`${c("new URLSearchParams({ q: 'a\\nb' }).toString()")}은 ${c(out.newline[0])}입니다`)

    const [search, value, count, items] = cols('concat')
    const [[, first], [secondName, secondValue]] = JSON.parse(items) as [string, string][]
    expect([str(value), first]).toEqual([`C${' '.repeat(3)}`, `C${' '.repeat(3)}`])
    expect([secondName, secondValue]).toEqual([' D', ''])
    has(
      `${c('url.search')}는 ${c(search)}이고, 항목은 ${COUNT[count]} 개가 됩니다. ${c('q')}의 값은 ${c('C')} 뒤에 공백 세 칸이고, 둘째 항목은 이름이 공백 한 칸과 ${c('D')}, 값이 빈 문자열입니다`,
    )
    const [encoded, read] = cols('concat', 1)
    has(
      `새로 만든 URL에서 ${c("url.searchParams.set('q', w)")}를 실행하면 ${c('url.search')}는 ${c(encoded)}이고, ${c("get('q')")}는 ${c(read)}입니다`,
    )

    has(
      `그대로 남는 글자는 ASCII 영문자와 숫자, ${c('*')}, ${c('-')}, ${c('.')}, ${c('_')}뿐입니다. 공백은 ${c(cols('keep', 1)[0])}가 되고, 그 밖의 글자는 퍼센트 표기가 됩니다`,
    )
    has('그 이름이 없으면 끝에 더합니다')
    has(
      `${c("new URL('http://example.test/?q=a ').search")}는 ${c(out.tail[0].split(' | ')[0])}이고`,
    )
    has(
      '`&`, `+`, `%`를 그대로 두고 탭과 줄바꿈을 지우므로 값을 지켜 주지 않습니다',
      `${c("url.search = '?q=%41'")}을 실행하면 ${c("get('q')")}는 ${c(cols('guard')[2])}이고, ${c("url.search = '?q=a\\tb'")}를 실행하면 ${c('url.search')}는 ${c(out.tail[2])}입니다`,
      `${c("new URL('http://example.test/?q=a\\tb\\nc').search")}는 ${c(out.tail[1])}입니다`,
      '`%FF`와 `%ED%95`는 한 개, `%ED%A0%80`은 세 개입니다',
      "`[['a']]`와 `[['a', 'b', 'c']]`는 개수가 맞지 않아서, `['ab']`는 원소가 객체가 아니라 문자열이라서 `TypeError`입니다",
      '어느 방법으로 주든 이름이나 값이 심벌이면 `TypeError`입니다. 이터러블이 아닌 객체의 열거 가능한 심벌 키도 건너뛰지 않고 `TypeError`입니다',
      '자기 자신의 프로퍼티가 없기 때문입니다. `href`와 `search`는 `URL.prototype`의 접근자 프로퍼티입니다',
    )
    has('쿼리가 비어 있으면 빈 문자열입니다')
  }, 30_000)
})
