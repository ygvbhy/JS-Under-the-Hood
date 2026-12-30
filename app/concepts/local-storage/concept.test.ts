import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { DEFAULT_SETTLE_MS } from '../../../tests/helpers/browser-example'
import { concept } from './meta'
import { documentRows, eventRows, resultRows, valueRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 표의 칸, 확인용 코드를 실제로 실행한다. localStorage와
// storage 이벤트는 호스트 API라 브라우저에서 확인한다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const lineRefs = (text: string) => [...text.matchAll(/(\d+)행/g)].map((m) => Number(m[1]))
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string) => `\`${value}\``

const quizzes = () =>
  [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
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
type Model = {
  id: string
  name: string
  why: string
  pairs: [string, string][]
  output: string
}

const m = (
  id: string,
  name: string,
  why: string,
  output: string,
  ...pairs: [string, string][]
): Model => ({ id, name, why, output, pairs })

const IFRAME_LISTENER = "child.addEventListener('storage', show('iframe'));"
const PARENT_LISTENER = "window.addEventListener('storage', show('parent'));"
const BOTH =
  "for (const w of [window, child]) w.addEventListener('storage', (e) => { show('parent')(e); show('iframe')(e); });"
const LOG_EVENT = '  console.log(JSON.stringify([e.key, e.oldValue, e.newValue]));'
const USER_LOG = "console.log(localStorage.getItem('user'));\nlocalStorage.setItem('user', JSON"

const MODELS: Model[] = [
  m(
    '1A',
    '값을 바꾼 창에도 온다는',
    '값을 바꾼 창에도 온다고',
    'false dark dark / parent theme null dark / iframe theme null dark',
    [IFRAME_LISTENER, BOTH],
  ),
  m(
    '1B',
    '리스너가 `setItem` 안에서 바로 불린다는',
    '리스너가 setItem 안에서 바로 불린다고',
    'iframe theme null dark / false dark dark',
    [IFRAME_LISTENER, ''],
    [
      "mine.setItem('theme', 'dark');",
      "show('iframe')({ key: 'theme', oldValue: null, newValue: 'dark' });\nmine.setItem('theme', 'dark');",
    ],
  ),
  m(
    '1C',
    '같은 탭의 iframe에는 오지 않는다는',
    '같은 탭의 iframe에는 오지 않는다고',
    'false dark dark',
    [IFRAME_LISTENER, ''],
  ),
  m(
    '1D',
    'iframe은 저장소를 따로 가진다는',
    'iframe은 저장소를 따로 가진다고',
    'false dark null',
    [IFRAME_LISTENER, ''],
    ["theirs.getItem('theme')", "child.sessionStorage.getItem('theme')"],
  ),
  m(
    '1E',
    '두 창의 `localStorage`는 같은 객체라는',
    '두 창의 localStorage가 같은 객체라고',
    'true dark dark / iframe theme null dark',
    ['mine === theirs', 'mine === localStorage'],
  ),
  m(
    '2A',
    '코드를 실행한 창에는 오지 않는다는',
    '코드를 실행한 창에는 오지 않는다고',
    'false dark dark / iframe theme null dark',
    ["show('parent')", "show('iframe')"],
  ),
  m(
    '2B',
    '두 창 모두에 온다는',
    '두 창 모두에 온다고',
    'false dark dark / parent theme null dark / iframe theme null dark',
    [PARENT_LISTENER, BOTH],
  ),
  m('2C', '두 창 모두에 오지 않는다는', '두 창 모두에 오지 않는다고', 'false dark dark', [
    PARENT_LISTENER,
    '',
  ]),
  m(
    '2D',
    'iframe의 `localStorage`에 넣은 값은 iframe만 읽는다는',
    'iframe의 localStorage에 넣은 값은 iframe만 읽는다고',
    'false null dark',
    [PARENT_LISTENER, ''],
    ["mine.getItem('theme')", "sessionStorage.getItem('theme')"],
  ),
  m(
    '3A',
    '`setItem`을 부를 때마다 이벤트가 온다는',
    'setItem을 부를 때마다 이벤트가 온다고',
    'end 0 / ["n",null,"1"] / ["n","1","1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null]',
    [
      LOG_EVENT,
      `${LOG_EVENT}\n  if (e.key === 'n' && e.oldValue === null) console.log('["n","1","1"]');`,
    ],
  ),
  m(
    '3B',
    '없는 키를 지워도 이벤트가 온다는',
    '없는 키를 지워도 이벤트가 온다고',
    'end 0 / ["n",null,"1"] / ["n","1","2"] / ["none",null,null] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null]',
    [
      LOG_EVENT,
      `${LOG_EVENT}\n  if (e.newValue === '2' && e.key === 'n') console.log('["none",null,null]');`,
    ],
  ),
  m(
    '3C',
    '`clear`는 지운 키마다 이벤트를 보낸다는',
    'clear가 지운 키마다 이벤트를 보낸다고',
    'end 0 / ["n",null,"1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / ["a","1",null] / ["b","2",null]',
    [
      'localStorage.clear();\nlocalStorage.clear();',
      "localStorage.removeItem('a');\nlocalStorage.removeItem('b');",
    ],
  ),
  m(
    '3D',
    '빈 저장소에 `clear`를 불러도 이벤트가 온다는',
    '빈 저장소에 clear를 불러도 이벤트가 온다고',
    'end 0 / ["n",null,"1"] / ["n","1","2"] / ["n","2",null] / ["a",null,"1"] / ["b",null,"2"] / [null,null,null] / [null,null,null]',
    [LOG_EVENT, `${LOG_EVENT}\n  if (e.key === null) console.log('[null,null,null]');`],
  ),
  m(
    '4A',
    '`newValue`는 이벤트를 받을 때의 값이라는',
    'newValue가 이벤트를 받을 때의 값이라고',
    'end 2 / null 2 2 / 1 2 2',
    ['e.newValue, ', "theirs.getItem('step'), "],
  ),
  m(
    '4B',
    '`getItem`은 그 이벤트를 일으킨 때의 값을 준다는',
    'getItem이 그 이벤트를 일으킨 때의 값을 준다고',
    'end 2 / null 1 1 / 1 2 2',
    ["e.newValue, theirs.getItem('step')", 'e.newValue, e.newValue'],
  ),
  m(
    '4C',
    '연달아 바꾸면 이벤트가 하나로 합쳐진다는',
    '연달아 바꾸면 이벤트가 하나로 합쳐진다고',
    'end 2 / null 2 2',
    ["localStorage.setItem('step', '1');\n", ''],
  ),
  m(
    '5A',
    '넣은 값의 타입이 그대로 남는다는',
    '넣은 값의 타입이 그대로 남는다고',
    'boolean no no / {"name":"kim"} / {"name":"kim"}',
    ["localStorage.getItem('open')", 'false'],
    [USER_LOG, "console.log(JSON.stringify(user));\nlocalStorage.setItem('user', JSON"],
  ),
  m(
    '5B',
    "문자열 `'false'`는 조건에서 거짓이라는",
    "문자열 'false'가 조건에서 거짓이라고",
    'string no no / [object Object] / {"name":"kim"}',
    ["open ? 'yes' : 'no', J", "open !== 'false' ? 'yes' : 'no', J"],
  ),
  m(
    '5C',
    '객체를 넣으면 JSON으로 바뀐다는',
    '객체를 넣으면 JSON으로 바뀐다고',
    'string yes no / {"name":"kim"} / {"name":"kim"}',
    ["localStorage.setItem('user', user);", "localStorage.setItem('user', JSON.stringify(user));"],
  ),
  m(
    '5D',
    '저장한 뒤 객체를 바꾸면 저장한 값도 바뀐다는',
    '저장한 뒤 객체를 바꾸면 저장한 값도 바뀐다고',
    'string yes no / [object Object] / {"name":"lee"}',
    [
      "user.name = 'lee';",
      "user.name = 'lee';\nlocalStorage.setItem('user', JSON.stringify(user));",
    ],
  ),
  m(
    '6A',
    '없는 키는 둘 다 `undefined`라는',
    '없는 키는 둘 다 undefined라고',
    'dark dark / undefined undefined / 2 10 / SyntaxError SyntaxError',
    [
      "localStorage.getItem('none'), localStorage.none);\nlocalStorage.set",
      'localStorage.none, localStorage.none);\nlocalStorage.set',
    ],
    ["parse(localStorage.getItem('none'))", 'parse(localStorage.none)'],
  ),
  m(
    '6B',
    '없는 키는 둘 다 `null`이라는',
    '없는 키는 둘 다 null이라고',
    'dark dark / null null / 2 10 / null null',
    [
      "localStorage.getItem('none'), localStorage.none);\nlocalStorage.set",
      "localStorage.getItem('none'), localStorage.getItem('none'));\nlocalStorage.set",
    ],
    ['parse(localStorage.none)', "parse(localStorage.getItem('none'))"],
  ),
  m(
    '6C',
    '`length` 키를 넣으면 `length`가 그 값이 된다는',
    'length 키를 넣으면 length가 그 값이 된다고',
    'dark dark / null undefined / 10 10 / null SyntaxError',
    ['console.log(localStorage.length,', "console.log(localStorage.getItem('length'),"],
  ),
  m(
    '6D',
    '`length` 키는 저장되지 않는다는',
    'length 키는 저장되지 않는다고',
    'dark dark / null undefined / 1 null / null SyntaxError',
    ["localStorage.setItem('length', '10');", ''],
  ),
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual([
      'local-storage',
      448,
      'browser',
    ])
  })

  it('title·summary·tags에 "객체"가 없고 goals에 백틱이 없으며 summary는 160자 이하다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 8개이고 본문이 그 8개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'event-loop',
      'json',
      'realm',
      'type-coercion',
      'error-handling',
      'dom-exception',
      'document-cookie',
      'indexed-db',
    ])
    const links = [...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])
    expect([...new Set(links)].sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록이 simplifications의 둘째 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(11)
    expect(concept.simplifications[1]).toBe(`${items.join(', ')}은 다루지 않습니다.`)
  })
})

describe('표', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    expect(mdx).toContain('{resultRows.map((row) => (')
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('<Wide> 표 셋의 열 머리와 칸 순서', () => {
    const tables = mdx
      .split('<Wide>')
      .slice(1)
      .map((part) => part.split('</Wide>')[0])
    const shape = tables.map((table) => ({
      heads: [...table.matchAll(/<th\b[^>]*>\s*(?:\{'([^']+)'\}|([^<{}]+?))\s*<\/th>/g)].map(
        (x) => x[1] ?? x[2],
      ),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(?:event[!?]?\.)?(\w+)\}/g)].map(
        (x) => x[1],
      ),
    }))
    expect(shape).toEqual([
      {
        heads: [
          '문서',
          'localStorage 값',
          'localStorage 변경의 이벤트',
          'sessionStorage 값',
          'sessionStorage 변경의 이벤트',
        ],
        rows: 'documentRows',
        cells: ['document', 'localValue', 'localEvent', 'sessionValue', 'sessionEvent'],
      },
      {
        heads: ['저장된 값', '호출', 'key', 'oldValue', 'newValue'],
        rows: 'eventRows',
        cells: ['stored', 'call', 'key', 'oldValue', 'newValue'],
      },
      {
        heads: ['넣은 값', '읽은 문자열', 'if에서', 'JSON으로 넣고 읽은 값'],
        rows: 'valueRows',
        cells: ['value', 'read', 'condition', 'json'],
      },
    ])
    // 이벤트가 없는 행은 뒤 세 칸을 합친다.
    expect(tables[1]).toMatch(/colSpan=\{3\}[^>]*>\s*이벤트 없음/)
  })

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
    const LINES: [number, string][][] = [
      [
        [13, 'console.log(mine === theirs'],
        [7, 'const mine = localStorage'],
        [8, 'const theirs = child.localStorage'],
        [9, 'console.log(who'],
        [12, "mine.setItem('theme', 'dark')"],
        [11, "child.addEventListener('storage'"],
        [10, "window.addEventListener('storage'"],
        [13, 'console.log(mine === theirs'],
      ],
      [
        [13, 'console.log(mine === theirs'],
        [9, 'console.log(who'],
        [12, "theirs.setItem('theme', 'dark')"],
      ],
      [
        [20, "console.log('end'"],
        [9, 'console.log(JSON.stringify'],
        [11, "setItem('n', '1')"],
        [13, "setItem('n', '2')"],
        [12, "setItem('n', 1)"],
        [15, "removeItem('n')"],
        [14, "removeItem('none')"],
        [16, "setItem('a', '1')"],
        [17, "setItem('b', '2')"],
        [18, 'localStorage.clear()'],
        [19, 'localStorage.clear()'],
      ],
      [
        [13, "console.log('end'"],
        [9, 'console.log(e.oldValue'],
        [11, "setItem('step', '1')"],
        [12, "setItem('step', '2')"],
      ],
      [
        [8, 'console.log(typeof open'],
        [11, "console.log(localStorage.getItem('user'))"],
        [10, "setItem('user', user)"],
        [14, "console.log(localStorage.getItem('user'))"],
        [12, "setItem('user', JSON.stringify(user))"],
        [13, "user.name = 'lee'"],
      ],
      [
        [7, "console.log(localStorage.getItem('theme')"],
        [6, "localStorage.theme = 'dark'"],
        [8, "getItem('none'), localStorage.none"],
        [10, 'console.log(localStorage.length'],
        [9, "setItem('length', '10')"],
        [18, 'console.log(parse('],
      ],
    ]
    // 예제별로 출력 줄 순서대로, 그 줄을 출력한 console.log의 행
    const PRINTED_BY = [
      [13, 9],
      [13, 9],
      [20, 9, 9, 9, 9, 9, 9],
      [13, 9, 9],
      [8, 11, 14],
      [7, 8, 10, 18],
    ]
    for (const n of NUMBERS) {
      const lines = src(n).split('\n')
      for (const [line, code] of LINES[n - 1]) {
        expect(lines[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      expect(lineRefs(sectionOf(n)), `예제 ${n}`).toEqual(LINES[n - 1].map((x) => x[0]))

      const printedBy = PRINTED_BY[n - 1]
      expect(printedBy, `예제 ${n}`).toHaveLength(expectedOf(n).length)
      for (const row of printedBy) expect(lines[row - 1], `예제 ${n}`).toContain('console.log(')
      // "출력 N번째 줄은 M행", "N번째 줄과 K번째 줄은 M행", "N번째 줄부터 K번째 줄까지는 모두 M행"
      const told = [
        ...sectionOf(n).matchAll(
          /출력 (\d)번째 줄(?:(과|부터) (\d)번째 줄(?:까지)?)?[은는](?: 모두)? (\d+)행/g,
        ),
      ].flatMap(([, first, joint, last, row]) => {
        const lineNumbers = [Number(first)]
        if (joint === '과') lineNumbers.push(Number(last))
        if (joint === '부터') {
          for (let k = Number(first) + 1; k <= Number(last); k += 1) lineNumbers.push(k)
        }
        return lineNumbers.map((k) => [k, Number(row)])
      })
      expect(told, `예제 ${n}`).toEqual(printedBy.map((row, i) => [i + 1, row]))
    }
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(lineRefs(outside)).toEqual([])
  })
})

describe('본문', () => {
  // "실행"은 이벤트가 주어인 피동형만 막는다("코드를 실행한 창"은 쓴다).
  it.each([/다른 탭에만/, /영구/, /이벤트가 [^.\n]*실행(되|돼|된|됐|됩|됨)/])(
    '금지 표현 %s',
    (p) => {
      const prose = mdx
        .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
        .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')
        .replaceAll('`', '')
      expect(prose).not.toMatch(p)
    },
  )

  it('표준 인용은 remoteStorages의 첫 문장, 조건 두 항목, 마지막 문단이다', () => {
    const quoted = mdx.split('\n').filter((line) => line.startsWith('>') && line.trim() !== '>')
    expect(quoted.map((line) => line.match(/^> (?:- )?`(.*)`$/)?.[1])).toEqual([
      'Let remoteStorages be all Storage objects excluding storage whose:',
      "type is storage's type",
      "relevant settings object's origin is same origin with storage's relevant settings object's origin",
      "and, if type is \"session\", whose relevant settings object's associated Document's node navigable's traversable navigable is thisDocument's node navigable's traversable navigable.",
    ])
  })
})

const doc = (code: string) =>
  `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n<script>${code}</script>\n</body>\n</html>`

// 확인용 코드가 함께 쓰는 도우미
const HELPERS = `const S=JSON.stringify;
const log=(...a)=>console.log(a.map(String).join(' | '));
const mk=()=>document.body.appendChild(document.createElement('iframe')).contentWindow;
const T=(f)=>{try{return f()}catch(e){return e.name}};
`

// 확인용 코드: 이름 -> [코드, 출력]. 계획 부록의 코드와 결과이고, areas, builtin, loopNames는 본문 문장을 위해 더했다.
const CONFIRM = {
  eventTable: [
    "const w=mk();w.localStorage;let got=[],done;w.addEventListener('storage',e=>e.key==='end'?e.newValue!==null&&done():got.push(S([e.key,e.oldValue,e.newValue])));const flush=()=>new Promise(r=>{done=()=>{done=()=>{};r()};localStorage.setItem('end',String(Math.random()))});(async()=>{for(const [pre,label,f] of [[[],\"setItem('n','1')\",()=>localStorage.setItem('n','1')],[[['n','1']],\"setItem('n','1')\",()=>localStorage.setItem('n','1')],[[['n','1']],\"setItem('n','2')\",()=>localStorage.setItem('n','2')],[[['n','1']],\"localStorage.n='2'\",()=>{localStorage.n='2'}],[[['n','1']],\"removeItem('n')\",()=>localStorage.removeItem('n')],[[['n','1']],'delete localStorage.n',()=>{delete localStorage.n}],[[],\"removeItem('n')\",()=>localStorage.removeItem('n')],[[['n','1'],['m','2']],'clear()',()=>localStorage.clear()],[[],'clear()',()=>localStorage.clear()]]){localStorage.clear();for(const [k,v] of pre)localStorage.setItem(k,v);await flush();localStorage.removeItem('end');await new Promise(r=>setTimeout(r,0));got=[];f();const after=S(Object.entries(localStorage).sort());await flush();log(S(pre),label,got.join(' ')||'-',after)}})()",
    [
      '[] | setItem(\'n\',\'1\') | ["n",null,"1"] | [["n","1"]]',
      '[["n","1"]] | setItem(\'n\',\'1\') | - | [["n","1"]]',
      '[["n","1"]] | setItem(\'n\',\'2\') | ["n","1","2"] | [["n","2"]]',
      '[["n","1"]] | localStorage.n=\'2\' | ["n","1","2"] | [["n","2"]]',
      '[["n","1"]] | removeItem(\'n\') | ["n","1",null] | []',
      '[["n","1"]] | delete localStorage.n | ["n","1",null] | []',
      "[] | removeItem('n') | - | []",
      '[["n","1"],["m","2"]] | clear() | [null,null,null] | []',
      '[] | clear() | - | []',
    ],
  ],
  stringTable: [
    "const sh=v=>typeof v==='bigint'?v+'n':v===undefined?'undefined':Object.is(v,NaN)?'NaN':S(v);for(const v of [false,0,NaN,'',null,undefined,10n,[1,2],{a:1}]){localStorage.setItem('v',v);const g=localStorage.getItem('v');const j=T(()=>{localStorage.setItem('v',S(v));return sh(JSON.parse(localStorage.getItem('v')))});log(sh(v),S(g),!!g,j)}",
    [
      'false | "false" | true | false',
      '0 | "0" | true | 0',
      'NaN | "NaN" | true | null',
      '"" | "" | false | ""',
      'null | "null" | true | null',
      'undefined | "undefined" | true | SyntaxError',
      '10n | "10" | true | TypeError',
      '[1,2] | "1,2" | true | [1,2]',
      '{"a":1} | "[object Object]" | true | {"a":1}',
    ],
  ],
  quota: [
    "localStorage.setItem('a','old');let e0;try{localStorage.setItem('a','x'.repeat(6*1024*1024))}catch(e){e0=e}log(e0.name,e0 instanceof DOMException,localStorage.getItem('a'))",
    ['QuotaExceededError | true | old'],
  ],
  // localStorage를 값으로 읽을 때와 typeof에 줄 때를 따로 잡는다.
  sandbox: [
    "const f=document.createElement('iframe');f.sandbox='allow-scripts';f.srcdoc=`<script>const t=(f)=>{try{f();return 'ok'}catch(e){return e.name+' '+(e instanceof DOMException)}};parent.postMessage([t(()=>{const s=localStorage}),t(()=>typeof localStorage)],'*')</`+`script>`;addEventListener('message',e=>log(...e.data));document.body.append(f)",
    ['SecurityError true | SecurityError true'],
  ],
  // 두 저장소 사이의 도착 순서는 정해져 있지 않으므로 둘 다 받은 뒤 정렬한다. 뒤의 세 칸은 storageArea를
  // iframe 창의 localStorage, 바깥 창에서 만든 함수 안의 localStorage, iframe 창의 코드 안의 localStorage와 비교한 것이다.
  areas: [
    "const w=mk();w.localStorage;const got=[];w.eval('addEventListener(\"storage\",(e)=>{e.own=e.storageArea===localStorage})');w.addEventListener('storage',e=>{got.push([e.type,e.key,e.storageArea===w.localStorage,e.storageArea===localStorage,e.own].join(' | '));if(got.length===2)got.sort().forEach((line)=>console.log(line))});localStorage.setItem('theme','dark');sessionStorage.setItem('theme','dark')",
    ['storage | theme | false | false | false', 'storage | theme | true | false | true'],
  ],
  assign: [
    "localStorage.length='L';log(localStorage.length,localStorage.getItem('length'));localStorage.getItem='G';log(typeof localStorage.getItem,Storage.prototype.getItem.call(localStorage,'getItem'),T(()=>localStorage.getItem('x')))",
    ['0 | null', 'string | null | TypeError'],
  ],
  assignStrict: [
    "(()=>{'use strict';log(T(()=>{localStorage.length='L';return 'ok'}),localStorage.getItem('length'))})()",
    ['TypeError | null'],
  ],
  symbol: [
    "log(T(()=>localStorage.setItem('v',Symbol('s'))),T(()=>localStorage.setItem('v')),localStorage.length)",
    ['TypeError | TypeError | 0'],
  ],
  loop: [
    "localStorage.setItem('n','1');let a=[];for(const k in localStorage)a.push(k);log(S(Object.keys(localStorage)),a.includes('getItem'),a.includes('n'),a.includes('length'));localStorage.setItem('length','x');log(localStorage.length,S(Object.keys(localStorage)))",
    ['["n"] | true | true | true', '2 | ["n"]'],
  ],
  builtin: [
    "log(typeof localStorage.toString,localStorage.getItem('toString'))",
    ['function | null'],
  ],
  // 키의 순서는 구현이 정하므로 정렬한다. 왼쪽은 Object.keys, 오른쪽은 key(i)로 모은 것이다.
  loopNames: [
    "for(const k of ['length','getItem','toString','n'])localStorage.setItem(k,'x');log(S(Object.keys(localStorage).sort()),S(Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).sort()))",
    ['["getItem","n","toString"] | ["getItem","length","n","toString"]'],
  ],
  objects: [
    "for(const v of [{name:'kim'},[1,2],/a+/,{toString(){return 'kept'}}]){localStorage.setItem('v',v);log(localStorage.getItem('v'))}",
    ['[object Object]', '1,2', '/a+/', 'kept'],
  ],
  noTouch: [
    "const w=mk();w.addEventListener('storage',e=>log('iframe',e.key));localStorage.setItem('a','1')",
    ['iframe | a'],
  ],
} satisfies Record<string, [string, string[]]>
type ConfirmName = keyof typeof CONFIRM

const URLS = {
  self: 'http://example.test/',
  tab: 'http://example.test/other',
  port: 'http://example.test:8080/',
  scheme: 'https://example.test/',
  host: 'http://sub.example.test/',
}
type UrlName = keyof typeof URLS

const emptyContext = async (browser: Browser) => {
  const context = await browser.newContext()
  await context.route('**/*', (route) =>
    route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><body></body>',
    }),
  )
  return context
}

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
          sources.slice(i, i + 4).map((source) =>
            runBrowserExample(browser, {
              kind: 'html',
              source,
              resources: [],
              settleMs: DEFAULT_SETTLE_MS,
            }),
          ),
        )),
      )
    }
    return results
  }

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string[]>> | undefined
  const modelOutputs = () =>
    (modelRun ??= runAll(MODELS.map((x) => rep(src(Number(x.id[0])), ...x.pairs))).then((run) =>
      Object.fromEntries(MODELS.map((x, i) => [x.id, run[i]])),
    ))

  let confirmRun: Promise<Record<ConfirmName, string[]>> | undefined
  const confirmOutputs = () => {
    const names = Object.keys(CONFIRM) as ConfirmName[]
    return (confirmRun ??= runAll(names.map((name) => doc(HELPERS + CONFIRM[name][0]))).then(
      (run) =>
        Object.fromEntries(names.map((name, i) => [name, run[i]])) as Record<ConfirmName, string[]>,
    ))
  }

  it('모든 <script>에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await runAll(
      NUMBERS.map((n) => rep(src(n), ['<script>\n', '<script>"use strict";\n'])),
    )
    expect(outputs).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('오답 모델 24개의 출력이 예상한 값이고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const run = await modelOutputs()
    expect(MODELS).toHaveLength(24)
    const outputs = Object.fromEntries(MODELS.map((x) => [x.id, run[x.id].join(' / ')]))
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈 선택지와 해설, 배제 문장이 모델의 출력과 맞는다', async () => {
    const run = await modelOutputs()
    const all = quizzes()
    expect(all.map((q) => q.example)).toEqual(NUMBERS)
    expect(new Set(all.map((q) => q.answer)).size).toBeGreaterThan(2)
    const ORDINALS = ['첫', '두', '세', '네', '다섯', '여섯']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델을 정한다.
      const { choices, answer, explanation } = all[n - 1]
      const told = [
        ...explanation.matchAll(/(첫|두|세|네|다섯|여섯) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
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
        return run[models.find((x) => x.why === why)!.id].join(' / ')
      })
      expect(choices, `예제 ${n}`).toEqual(expected)

      // 모델마다 실제와 갈리는 첫 줄을 든다. 모델에 그 줄이 없으면 "없으므로"로 적는다.
      const cited = sectionOf(n).match(/^- .* 모델은 출력 .*배제됩니다\.$/gm)
      expect(cited, `예제 ${n}`).toEqual(
        models.map((x) => {
          const actual = expectedOf(n)
          const output = run[x.id]
          let line = 0
          while (line < output.length && output[line] === actual[line]) line += 1
          const tail = line < output.length ? `\`${output[line]}\`이므로` : '없으므로'
          return `- ${x.name} 모델은 출력 ${line + 1}번째 줄이 ${tail} 배제됩니다.`
        }),
      )
    }
  }, 30_000)

  it('확인용 코드의 결과가 부록과 같고, 본문 문장이 그 결과와 맞는다', async () => {
    const out = await confirmOutputs()
    expect(out).toEqual(
      Object.fromEntries(Object.entries(CONFIRM).map(([name, [, output]]) => [name, output])),
    )
    const cols = (name: ConfirmName, line = 0) => out[name][line].split(' | ')

    const [asValue, asTypeof] = cols('sandbox')
    const [securityName, isDomException] = asValue.split(' ')
    expect(isDomException).toBe('true')
    expect(asTypeof).toBe(asValue)
    has(
      `${c('localStorage')} 프로퍼티에 접근하는 것만으로 이름이 ${c(securityName)}인 [DOMException](/concepts/dom-exception)이 던져집니다`,
      `확인용 코드에서 ${c('typeof localStorage')}도 같은 오류를 던졌습니다`,
    )

    const [sessionArea, localArea] = out.areas.map((line) => line.split(' | '))
    expect([localArea[0], localArea[1]]).toEqual([sessionArea[0], sessionArea[1]])
    // iframe 창의 객체나 그 창의 코드로 비교하면 가려지고, 바깥 창에서 만든 함수의 localStorage로는 늘 false다.
    expect(sessionArea.slice(2)).toEqual(['false', 'false', 'false'])
    expect([localArea[2], localArea[4]]).toEqual(['true', 'true'])
    has(
      `두 저장소의 변경은 같은 ${c(localArea[0])} 이벤트로 옵니다`,
      `${c('key')}만으로는 가릴 수 없으므로, 이벤트 ${c('e')}의 ${c('e.storageArea')}가 이벤트를 받는 창의 ${c('localStorage')}와 같은 객체인지 봅니다. 리스너 함수가 그 창의 코드라면 ${c('e.storageArea === localStorage')}입니다`,
      `함수 안의 ${c('localStorage')}는 바깥 창의 객체라서 ${c('localStorage')}를 바꾼 이벤트에도 이 비교가 ${c(localArea[3])}입니다. 이때는 ${c('e.storageArea === child.localStorage')}로 비교합니다`,
    )

    const [quotaName, quotaIsDom, kept] = cols('quota')
    expect(quotaIsDom).toBe('true')
    has(
      `값을 저장할 수 없으면 ${c(quotaName)}를 던집니다`,
      `${c(`'${kept}'`)}가 저장된 키에 ${c('6 * 1024 * 1024')}글자 문자열을 넣으면 ${c(quotaName)}가 났고, 그 키의 값은 ${c(`'${kept}'`)} 그대로였습니다`,
      `${c(quotaName)}는 ${c('DOMException')}을 잇는 파생 인터페이스입니다`,
    )

    const [length, lengthItem] = cols('assign')
    const [methodType, , callError] = cols('assign', 1)
    expect(methodType).toBe('string')
    has(
      `${c("localStorage.length = 'L'")}을 실행하면 ${c('length')}는 ${c(length)}이고 ${c("getItem('length')")}는 ${c(lengthItem)}이었습니다`,
      `메서드를 가려서, 그 뒤의 ${c("localStorage.getItem('x')")}가 ${c(callError)}였습니다`,
      `strict mode에서는 이 대입이 ${c(cols('assignStrict')[0])}였습니다`,
      `값이 심벌이면 문자열로 바꿀 수 없어 ${c(cols('symbol')[0])}입니다`,
    )

    const [keys, ...included] = cols('loop')
    const [sizeAfter, keysAfter] = cols('loop', 1)
    expect(included).toEqual(['true', 'true', 'true'])
    expect(keysAfter).toBe(keys)
    has(
      `저장한 키뿐 아니라 ${c('getItem')}, ${c('length')} 같은 이름도 나옵니다`,
      `${c('n')} 하나를 저장했을 때 ${c('Object.keys(localStorage)')}는 ${c(keys)}이었습니다`,
      `${c('length')}는 ${c(sizeAfter)}인데 ${c('Object.keys')}는 여전히 ${c(keysAfter)}입니다`,
    )

    const [builtinType, builtinItem] = cols('builtin')
    has(
      `빈 저장소에서도 ${c('typeof localStorage.toString')}은 ${c(builtinType)}이고 ${c("getItem('toString')")}은 ${c(builtinItem)}이었습니다`,
    )

    const [listed, byKey] = cols('loopNames').map((json) => JSON.parse(json) as string[])
    const clashing = ['length', 'getItem', 'toString']
    const hidden = clashing.filter((name) => !listed.includes(name))
    const shown = clashing.filter((name) => listed.includes(name))
    expect([hidden.length, shown.length]).toEqual([1, 2])
    has(
      `${c(hidden[0])}라는 키는 빠졌지만, ${c(`setItem('${shown[0]}', 'x')`)}와 ${c(`setItem('${shown[1]}', 'x')`)}로 저장한 키는 ${c('Object.keys')}에 나왔습니다`,
    )
    const stored = ['length', 'getItem', 'toString', 'n']
    expect(byKey).toEqual([...stored].sort())
    has(
      `${c('i')}를 ${c('0')}부터 ${c('length - 1')}까지 늘리며 ${c('key(i)')}를 부릅니다. 확인용 코드에서 ${stored.map(c).join(', ')}을 저장하면 네 키가 모두 나왔습니다`,
    )

    const [plain, array, regexp, custom] = out.objects
    has(
      `${c("{ name: 'kim' }")}은 ${c(plain)}가 되어 내용이 남지 않습니다`,
      `배열 ${c('[1, 2]')}는 ${c(array)}, 정규식 ${c('/a+/')}는 ${c(regexp)}, ${c('toString')}이 ${c(`'${custom}'`)}를 돌려주는 객체는 ${c(custom)}가 되었습니다`,
    )

    expect(cols('noTouch')).toEqual(['iframe', 'a'])
    expect(concept.simplifications[3]).toContain(
      'Chromium은 storage 리스너만 등록한 창에도 이벤트를 보냈습니다',
    )

    const [missingItem, missingProperty] = expectedOf(6)[1].split(' ')
    has(
      `${c('getItem')}은 ${c(missingItem)}을 돌려줍니다`,
      `프로토타입 체인에도 없을 때 ${c(missingProperty)}입니다`,
    )

    const [parsedNull, parsedUndefined] = expectedOf(6)[3].split(' ')
    has(
      `${c('JSON.parse(null)')}은 ${c(parsedNull)}이고, ${c('JSON.parse(undefined)')}는 ${c(parsedUndefined)}입니다(예제 6)`,
    )

    const value = (name: string) => valueRows.find((row) => row.value === name)!
    has(
      `${c('false')}를 넣으면 읽은 값은 문자열 ${c(value('false').read)}입니다`,
      `${c('NaN')}은 ${c(value('NaN').json)}이 되고, ${c('undefined')}는 읽을 때 ${c(value('undefined').json)}가 나며, BigInt는 넣을 때 ${c('JSON.stringify')}가 ${c(value('10n').json)}를 던집니다`,
    )
  }, 30_000)

  it('호출 표의 모든 칸이 Chromium 결과와 같다', async () => {
    const { eventTable } = await confirmOutputs()
    const rows = eventTable.map((line) => {
      const [stored, call, got] = line.split(' | ')
      if (got === '-') return { stored, call, event: null }
      const [key, oldValue, newValue] = (JSON.parse(got) as unknown[]).map((v) => JSON.stringify(v))
      return { stored, call, event: { key, oldValue, newValue } }
    })
    expect(rows).toEqual(eventRows)
  }, 30_000)

  it('값 표의 모든 칸이 Chromium 결과와 같다', async () => {
    const { stringTable } = await confirmOutputs()
    const rows = stringTable.map((line) => {
      const [value, read, condition, json] = line.split(' | ')
      return { value, read, condition, json }
    })
    expect(rows).toEqual(valueRows)
  }, 30_000)

  it('문서 표의 모든 칸이 탭 다섯 개의 실행 결과와 같다', async () => {
    const context = await emptyContext(browser)
    try {
      // 값을 바꾸는 창에만 iframe을 만든다. 각 창은 받은 이벤트를 "영역:키"로 모은다.
      const setup = `(withFrame) => {
        window.frame = withFrame && document.body.appendChild(document.createElement('iframe')).contentWindow
        for (const w of [window, window.frame].filter(Boolean)) {
          w.got = []
          void [w.localStorage, w.sessionStorage]
          w.addEventListener('storage', (e) =>
            w.got.push((e.storageArea === w.localStorage ? 'local:' : 'session:') + e.key))
        }
      }`
      const open = async (name: UrlName) => {
        const page = await context.newPage()
        await page.goto(URLS[name])
        await page.evaluate(`(${setup})(${name === 'self'})`)
        return page
      }
      const pages = {
        self: await open('self'),
        tab: await open('tab'),
        port: await open('port'),
        scheme: await open('scheme'),
        host: await open('host'),
      }
      await pages.self.evaluate("localStorage.setItem('k', 'v'); sessionStorage.setItem('k', 'v')")
      await pages.self.waitForFunction('window.frame.got.length === 2')
      await pages.tab.waitForFunction("window.got.includes('local:k')")
      // 값을 바꾼 창에는 반드시 오는 뒤따르는 변경(iframe이 바꾼다)을 기다린 뒤, 앞의 이벤트가 없는지 본다.
      await pages.self.evaluate(
        "window.frame.localStorage.setItem('after', 'v'); window.frame.sessionStorage.setItem('after', 'v')",
      )
      await pages.self.waitForFunction(
        "window.got.includes('local:after') && window.got.includes('session:after')",
      )
      await pages.tab.waitForFunction("window.got.includes('local:after')")
      // 출처가 다른 탭에는 뒤따르는 변경이 없으므로 고정 시간을 기다린다.
      await pages.self.waitForTimeout(300)

      const read = (w: string) =>
        `[${w}.localStorage.getItem('k'), ${w}.got.includes('local:k'), ${w}.sessionStorage.getItem('k'), ${w}.got.includes('session:k')]`
      type Cells = [string | null, boolean, string | null, boolean]
      const cells: Cells[] = [
        await pages.self.evaluate<Cells>(read('window')),
        await pages.self.evaluate<Cells>(read('window.frame')),
      ]
      for (const name of ['tab', 'port', 'scheme', 'host'] as const) {
        cells.push(await pages[name].evaluate<Cells>(read('window')))
      }
      const value = (v: string | null) => (v === 'v' ? '읽힌다' : '읽히지 않는다')
      const event = (came: boolean) => (came ? '온다' : '오지 않는다')
      expect(
        cells.map(([local, localCame, session, sessionCame], i) => ({
          document: documentRows[i].document,
          localValue: value(local),
          localEvent: event(localCame),
          sessionValue: value(session),
          sessionEvent: event(sessionCame),
        })),
      ).toEqual(documentRows)
      expect(documentRows).toHaveLength(6)
      for (const [i, name] of [
        [3, 'port'],
        [4, 'scheme'],
        [5, 'host'],
      ] as const) {
        expect(documentRows[i].document).toContain(new URL(URLS[name]).origin)
      }

      // 새로고침해도 두 저장소의 값이 남는다.
      await pages.self.reload()
      expect(
        await pages.self.evaluate("[localStorage.getItem('k'), sessionStorage.getItem('k')]"),
      ).toEqual(['v', 'v'])
      has(`페이지를 새로고침해도 ${c('localStorage')}와 ${c('sessionStorage')}의 값은 남습니다`)
    } finally {
      await context.close()
    }
  }, 30_000)

  it('예제 1을 새로고침하면 이벤트 없이 한 줄만 출력하고, 본문 문장이 그 결과와 맞는다', async () => {
    const context = await browser.newContext()
    try {
      await context.route('**/*', (route) =>
        route.fulfill({ contentType: 'text/html; charset=utf-8', body: src(1) }),
      )
      const page = await context.newPage()
      let logs: string[] = []
      page.on('console', (message) => logs.push(message.text()))
      await page.goto(URLS.self)
      await expect.poll(() => logs).toEqual(expectedOf(1))

      logs = []
      await page.reload()
      // iframe에 반드시 오는 뒤따르는 변경을 기다린 뒤, 그 앞에 이벤트가 없었는지 본다.
      await page.evaluate("localStorage.setItem('barrier', 'v')")
      await expect.poll(() => logs).toContain('iframe barrier null v')
      expect(logs).toEqual(['false dark dark', 'iframe barrier null v'])
      const [line] = logs
      has(
        `예제 1을 새로고침하면 이미 ${c(line.split(' ')[1])}가 저장되어 있어 이벤트가 오지 않고, 출력은 ${c(line)} 한 줄입니다`,
      )
    } finally {
      await context.close()
    }
  }, 30_000)

  // 결과의 칸은 newValue, 그때의 getItem, 바꾼 코드가 끝난 뒤에 받았는지
  const timing = async (how: 'goto' | 'open' | 'noopener') => {
    const context = await emptyContext(browser)
    try {
      const self = await context.newPage()
      await self.goto(URLS.self)
      await self.evaluate("sessionStorage.setItem('s', 'v')")
      let tab
      if (how === 'goto') {
        tab = await context.newPage()
        await tab.goto(URLS.tab)
      } else {
        const features = how === 'noopener' ? ", '_blank', 'noopener'" : ''
        ;[tab] = await Promise.all([
          context.waitForEvent('page'),
          self.evaluate(`void window.open('/other'${features})`),
        ])
        await tab.waitForLoadState()
      }
      const copied = await tab.evaluate("sessionStorage.getItem('s')")
      const listen = `(w) => {
        w.got = []
        void w.localStorage
        w.addEventListener('storage', (e) =>
          w.got.push([e.newValue, w.localStorage.getItem('step'), Date.now()]))
      }`
      await tab.evaluate(`(${listen})(window)`)
      await self.evaluate(
        `window.frame = document.body.appendChild(document.createElement('iframe')).contentWindow; (${listen})(window.frame)`,
      )
      const end = await self.evaluate<number>(`(() => {
        const busy = (ms) => { const t = Date.now(); while (Date.now() - t < ms); }
        localStorage.setItem('step', '1')
        busy(300)
        localStorage.setItem('step', '2')
        busy(300)
        return Date.now()
      })()`)
      await tab.waitForFunction('window.got.length === 2')
      await self.waitForFunction('window.frame.got.length === 2')
      const read = async (page: typeof self, w: string) =>
        (await page.evaluate<[string, string, number][]>(`${w}.got`)).map(
          ([n, v, t]): [string, string, boolean] => [n, v, t >= end],
        )
      return { copied, tab: await read(tab, 'window'), iframe: await read(self, 'window.frame') }
    } finally {
      await context.close()
    }
  }

  const afterCode = [
    ['1', '2', true],
    ['2', '2', true],
  ]

  // 본문 문장에 넣을 말은 실행 결과에서 고른다.
  const when = (after: boolean) => (after ? '끝난 뒤에' : '끝나기 전에')
  const nth = (value: string) => (value === '1' ? '첫째' : '둘째')
  const beforeCode = [
    ['1', '1', false],
    ['2', '2', false],
  ]

  it('주소로 직접 연 탭은 바꾼 코드가 끝나기 전에 받고, 같은 탭의 iframe은 끝난 뒤에 받는다', async () => {
    const result = await timing('goto')
    expect(result).toEqual({
      copied: null,
      tab: beforeCode,
      iframe: afterCode,
    })
    const [, tabValue, tabAfter] = result.tab[0]
    const [, frameValue, frameAfter] = result.iframe[0]
    has(
      `주소로 직접 연 다른 탭은 코드가 ${when(tabAfter)} 두 이벤트를 받았고, 첫 이벤트를 받을 때 ${c('getItem')}은 ${nth(tabValue)} 값이었습니다`,
      `이 iframe은 그 코드를 실행한 태스크가 ${when(frameAfter)} 이벤트를 받습니다`,
      `첫 이벤트를 받을 때 ${c('getItem')}은 이미 ${nth(frameValue)} 값을 돌려줍니다`,
    )
  }, 30_000)

  it('window.open으로 연 탭은 sessionStorage 복사본을 가지고, 바꾼 코드가 끝난 뒤에 받는다', async () => {
    const result = await timing('open')
    expect(result).toEqual({ copied: 'v', tab: afterCode, iframe: afterCode })
    has(
      `${c('noopener')} 없이 ${c('window.open')}으로 연 탭은 연 창의 ${c('sessionStorage')}를 복사한 값을 가지고 시작했고`,
      `같은 확인에서 ${c('noopener')} 없이 ${c('window.open')}으로 연 탭은 코드가 ${when(result.tab[0][2])} 받았고`,
    )
  }, 30_000)

  it('noopener로 연 탭은 sessionStorage 복사본이 없고, 바꾼 코드가 끝나기 전에 받는다', async () => {
    const result = await timing('noopener')
    expect(result).toEqual({ copied: null, tab: beforeCode, iframe: afterCode })
    has(
      `${c('noopener')}를 준 탭에는 그 값이 없었습니다`,
      `${c('noopener')}를 준 탭은 ${when(result.tab[0][2])} 받았습니다`,
    )
  }, 30_000)
})
