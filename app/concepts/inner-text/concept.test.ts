import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept } from './meta'
import { compareRows, resultRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 비교 표, 확인용 코드를 실제로 실행한다. innerText는 레이아웃에 기대는
// 호스트 동작이라 Node에는 없다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual(['inner-text', 371, 'browser'])
  })

  it('title·summary·tags에 "객체"가 없고 goals에 백틱이 없으며 summary는 160자 이하다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 4개이고 본문 링크는 모두 related 안에 있다', () => {
    expect(concept.related).toEqual([
      'dom-tree-nodes',
      'classlist-style',
      'dom-manipulation',
      'json',
    ])
    const links = [...mdx.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((m) => m[1])
    expect(links.length).toBeGreaterThan(0)
    for (const slug of links) expect([...concept.related, concept.slug]).toContain(slug)
  })
})

const quizzes = [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((m) => {
  const body = m[1]
  // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
  const source = body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]
  return {
    example: Number(body.match(/question="예제 (\d+)/)![1]),
    choices: JSON.parse(runInNewContext(`JSON.stringify(${source})`)) as string[],
    answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
  }
})

describe('퀴즈와 표', () => {
  it('퀴즈가 예제마다 하나씩 있고 정답이 expectedOutput이며 정답 위치가 섞여 있다', () => {
    expect(quizzes.map((q) => q.example)).toEqual(NUMBERS)
    for (const q of quizzes) expect(q.choices[q.answer]).toBe(answerText(q.example))
    expect(new Set(quizzes.map((q) => q.answer)).size).toBeGreaterThan(2)
  })

  it('결과 표의 행이 expectedOutput을 " / "로 이은 것과 같다', () => {
    expect(mdx).toContain('{resultRows.map((row) => (')
    expect(resultRows.map((r) => r.output)).toEqual(NUMBERS.map(answerText))
  })
})

describe('본문', () => {
  const prose = mdx
    .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
    .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')

  it.each([
    /복사/,
    /보이는 글자만/,
    /script를 (제외|빼는) 규칙이 있/,
    /줄의 처음과 끝에 있는 것은 없어집니다/,
    /두 속성/,
  ])('금지 표현 %s', (p) => {
    expect(prose).not.toMatch(p)
  })

  it.each([
    'An element is being rendered if it has any associated CSS layout boxes, SVG layout boxes, or some equivalent in other styling languages.',
    'Just being off-screen does not mean the element is not being rendered.',
    'If node is not being rendered, then return items.',
    "If element is not being rendered or if the user agent is a non-CSS user agent, then return element's descendant text content.",
    "If node's computed value of 'visibility' is not 'visible', then return items.",
    'If node is a p element, then append 2 (a required line break count) at the beginning and end of items.',
    "If node's used value of 'display' is block-level or 'table-caption', then append 1 (a required line break count) at the beginning and end of items.",
    'Replace each remaining run of consecutive required line break count items with a string consisting of as many U+000A LF code points as the maximum of the values in the required line break count items.',
    'Note that descendant nodes of most replaced elements (e.g., textarea, input, and video — but not button) are not rendered by CSS, strictly speaking, and therefore have no CSS boxes for the purposes of this algorithm.',
  ])('표준 인용: %s', (quote) => {
    expect(mdx).toContain(`\`${quote}\``)
  })

  it.each([
    [1, 8, 'box.textContent'],
    [1, 9, 'box.innerText'],
    [1, 10, "style.display = 'inline'"],
    [2, 9, 'box.innerText'],
    [2, 10, 'span.innerText'],
    [2, 11, 'box.remove()'],
    [2, 12, 'box.innerText'],
    [3, 5, 'id="a"'],
    [3, 6, 'id="b"'],
    [3, 7, 'id="c"'],
    [4, 5, 'id="a"'],
    [4, 6, 'id="b"'],
    [4, 7, 'id="c"'],
    [5, 11, 'box.textContent'],
    [5, 12, 'box.innerText'],
    [5, 13, "whiteSpace = 'pre'"],
    [6, 8, 'box.textContent ='],
    [6, 10, 'box.innerText ='],
    [6, 12, 'box.textContent'],
  ])('예제 %i의 %i행은 %s이고 결과와 이유가 그 행을 가리킨다', (n, line, code) => {
    expect(src(n).split('\n')[line - 1]).toContain(code)
    expect(sectionOf(n)).toContain(`${line}행`)
  })
})

function sectionOf(n: number) {
  return mdx.split('## 결과와 이유')[1].split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
}

// 표준의 읽기 단계를 흉내 낸 함수. 옵션은 규칙을 빼거나 바꾼 모델이고, 옵션이 없으면 예제 1~5에서 실제와 같다.
const LIB = String.raw`<script>
const css=(e,p)=>getComputedStyle(e)[p];
function T(root,o={}){
  const block=e=>o.tagBlock?['DIV','P'].includes(e.tagName):css(e,'display')==='block';
  const out=[];
  const walk=n=>{ if(n.nodeType===3){let s=n.data;const p=n.parentElement;
      if(!o.noVis&&css(p,'visibility')==='hidden')return; if(o.opacity&&css(p,'opacity')==='0')return;
      if(o.collapse||!o.noSpace&&css(p,'whiteSpace')!=='pre'){s=s.replace(/\s+/g,' ')}
      if(!o.noCase&&css(p,'textTransform')==='uppercase')s=s.toUpperCase(); out.push(s);return}
    if(n.nodeType!==1)return; if(css(n,'display')==='none'||n.style.display==='none')return;
    if(o.visTree&&css(n,'visibility')==='hidden')return;
    if(n.tagName==='BR'){out.push(o.brReq?1:'\n');return}
    const q=[]; if(!o.noBreak){ if(block(n))q.push(1);
      if(n.tagName==='P'&&!o.pOne&&(!o.pMargin||parseFloat(css(n,'marginTop'))>0))q.push(2)}
    out.push(...q); for(const c of n.childNodes)walk(c); out.push(...q.reverse())};
  if(!o.always&&!root.getClientRects().length)return o.selfEmpty?'':root.textContent;
  for(const c of root.childNodes)walk(c);
  const r=out.filter(x=>x!==''); while(typeof r[0]==='number')r.shift(); while(typeof r.at(-1)==='number')r.pop();
  let s='',run=0; for(const x of r){if(typeof x==='number'){run=o.sum?run+x:o.last?x:o.first?run||x:Math.max(run,x)}else{s+='\n'.repeat(run)+x;run=0}}
  if(o.collapse||!o.noSpace&&css(root,'whiteSpace')!=='pre')s=s.replace(/^ +/,'').replace(/ +$/,'');
  return s}
</script>
`

// 예제의 X.innerText 읽기를 expr($는 X)로 바꾼다.
const reading = (n: number, expr: string) => {
  const read = /(document\.getElementById\(id\)|\bbox|\bspan)\.innerText/g
  expect(src(n), `예제 ${n}`).toMatch(read)
  return src(n)
    .replace(read, (_, x: string) => `(${expr.replaceAll('$', () => x)})`)
    .replace('<script>\n', () => `${LIB}<script>\n`)
}

const swap = (from: string, to: string) => {
  expect(src(6).split(from)).toHaveLength(2)
  return src(6).replace(from, () => to)
}

// 이름, 예제, 본문의 모델 이름, 퀴즈 선택지인지, 출력
type Model = { id: string; n: number; source: () => string; quiz: boolean; output: string[] }

const m = (id: string, n: number, expr: string, output: string[], quiz = true): Model => ({
  id,
  n,
  source: () => reading(n, expr),
  quiz,
  output,
})

const E1 = '"보임숨김abc"'
const E5 = '"\\n  가   나\\n  다\\n"'
const E4B = '"가\\n나\\n다\\n\\n라"'
const E4C = '"가\\n나\\n"'
const E4A = '"가\\n나\\n\\n다\\n\\n라"'

const MODELS: Model[] = [
  m('1A', 1, '$.textContent', [E1, E1, E1]),
  m('1B', 1, 'T($,{noCase:1})', [E1, '"보임abc"', E1]),
  m('2A', 2, 'T($,{selfEmpty:1})', ['"겉"', '""', '""']),
  m('2B', 2, 'T($,{always:1})', ['"겉"', '"속"', '"겉"']),
  m('2C', 2, '$.textContent', ['"겉속더 속"', '"속더 속"', '"겉속더 속"']),
  m('3A', 3, 'T($,{opacity:1})', ['"가다"', '"가다"', '""']),
  m('3B', 3, 'T($,{noVis:1})', ['"가나다"', '"가나다"', '"가"']),
  m('3C', 3, 'T($,{visTree:1})', ['"가나다"', '"가"', '""']),
  m('4A', 4, 'T($,{noBreak:1})', ['"가나다라"', '"가나다라"', E4C]),
  m('4B', 4, 'T($,{sum:1})', [
    '"가\\n\\n나\\n\\n\\n\\n다\\n\\n\\n\\n라"',
    '"가\\n나\\n다\\n\\n\\n라"',
    E4C,
  ]),
  m('4G', 4, 'T($,{last:1})', ['"가\\n나\\n\\n다\\n라"', E4B, E4C]),
  m('4H', 4, 'T($,{first:1})', ['"가\\n나\\n다\\n\\n라"', '"가\\n나\\n다\\n라"', E4C], false),
  m('4C', 4, 'T($,{pOne:1})', ['"가\\n나\\n다\\n라"', '"가\\n나\\n다\\n라"', E4C]),
  m('4D', 4, 'T($,{tagBlock:1})', [E4A, '"가나\\n다\\n\\n라"', E4C], false),
  m('4E', 4, 'T($,{pMargin:1})', [E4A, '"가\\n나\\n다\\n라"', E4C], false),
  m('4F', 4, 'T($,{brReq:1})', [E4A, E4B, '"가\\n나"'], false),
  m('5A', 5, 'T($,{noSpace:1})', [E5, E5, 'true']),
  m('5B', 5, '$.textContent.trim()', [E5, '"가   나\\n  다"', 'false']),
  m('5C', 5, 'T($,{collapse:1})', [E5, '"가 나 다"', 'false']),
  {
    id: '6A',
    n: 6,
    source: () => swap('box.innerText = ', 'box.textContent = '),
    quiz: true,
    output: ['1 "가 나"', '1 0', '"가 나" "가\\n나"'],
  },
  {
    id: '6B',
    n: 6,
    source: () => swap('JSON.stringify(box.textContent)', 'JSON.stringify(box.innerText)'),
    quiz: true,
    output: ['1 "가 나"', '3 1', '"가\\n나" "가\\n나"'],
  },
  {
    id: '6C',
    n: 6,
    source: () =>
      swap('length, JSON.stringify(box.innerText)', 'length, JSON.stringify(box.textContent)'),
    quiz: true,
    output: ['1 "가\\n나"', '3 1', '"가\\n나" "가나"'],
  },
]

describe('Chromium 실행', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  const run = (source: string) =>
    runBrowserExample(browser, { kind: 'html', source, resources: [], settleMs: 0 })

  const runAll = async (sources: string[]) => {
    const results: string[][] = []
    for (let i = 0; i < sources.length; i += 6) {
      results.push(...(await Promise.all(sources.slice(i, i + 6).map(run))))
    }
    return results
  }

  it('모델 함수는 옵션이 없으면 예제 1~5에서 실제와 같고, strict mode 지시어를 붙여도 출력이 같다', async () => {
    const plain = await runAll([1, 2, 3, 4, 5].map((n) => reading(n, 'T($,{})')))
    expect(plain).toEqual([1, 2, 3, 4, 5].map(expectedOf))
    const strict = await runAll(
      NUMBERS.map((n) => {
        expect(src(n), `예제 ${n}`).toContain('<script>\n')
        return src(n).replace('<script>\n', '<script>"use strict";\n')
      }),
    )
    expect(strict).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('오답 모델의 출력이 예상한 값이고, 퀴즈 오답과 결과와 이유의 배제 줄이 그 값이다', async () => {
    const outputs = await runAll(MODELS.map((x) => x.source()))
    expect(Object.fromEntries(MODELS.map((x, i) => [x.id, outputs[i]]))).toEqual(
      Object.fromEntries(MODELS.map((x) => [x.id, x.output])),
    )
    for (const n of NUMBERS) {
      const models = MODELS.filter((x) => x.n === n)
      const quiz = quizzes[n - 1]
      expect([...quiz.choices].sort(), `예제 ${n}`).toEqual(
        [answerText(n), ...models.filter((x) => x.quiz).map((x) => x.output.join(' / '))].sort(),
      )
      // 모델마다 실제와 갈리는 줄 하나를 값과 함께 적는다.
      const section = sectionOf(n)
      const cited = [...section.matchAll(/출력 (\d)번째 줄이 `([^`]*)`이므로 배제/g)]
      expect(cited, `예제 ${n}`).toHaveLength(models.length)
      models.forEach((x, i) => {
        const line = Number(cited[i][1]) - 1
        expect(cited[i][2], x.id).toBe(x.output[line])
        expect(cited[i][2], x.id).not.toBe(expectedOf(n)[line])
      })
    }
  }, 60_000)

  // 빈 <div id="x">의 innerHTML에 inner를 대입한 뒤 식을 평가한다.
  const read = async (inner: string, expression = 'JSON.stringify(x.innerText)', style = '') => {
    const page = await browser.newPage()
    try {
      await page.setContent(`<!doctype html><body><div id="x" style="${style}"></div>`)
      await page.evaluate((html) => {
        document.getElementById('x')!.innerHTML = html
      }, inner)
      return await page.evaluate<unknown>(expression)
    } finally {
      await page.close()
    }
  }

  it.each(compareRows)(
    '비교 표: $inner',
    async ({ inner, textContent, innerText }) => {
      expect(await read(inner, 'JSON.stringify(x.textContent)')).toBe(textContent)
      expect(await read(inner)).toBe(innerText)
    },
    30_000,
  )

  // 확인용 코드는 마크업과 Chromium 결과로 본문 문장을 만들어, 본문의 값이 틀리면 실패하게 한다.
  it.each([
    '가<span style="position: absolute; left: -9999px">나</span>다',
    '가<span style="display: contents">나</span>다',
    '가<script style="display: block">나</script>',
    '가<p style="display: inline">나</p>다',
    '가 <br> 나',
    '<div style="white-space: pre">가<div>나</div></div>',
    '<div style="width: 1px">가 나 다</div>',
  ])(
    '확인용 코드: %s',
    async (inner) => {
      expect(mdx).toContain(`\`${inner}\`는 \`${await read(inner)}\`입니다`)
    },
    30_000,
  )

  it('확인용 코드: 줄바꿈을 요구하지 않는 세 마크업', async () => {
    const inners = [
      '가<div style="visibility: hidden">나</div>다',
      '가<p style="visibility: hidden">나</p>다',
      '가<div style="display: none">나</div>다',
    ]
    const results = await Promise.all(inners.map((inner) => read(inner)))
    expect(new Set(results).size).toBe(1)
    const codes = inners.map((inner) => `\`${inner}\``).join(', ')
    expect(mdx).toContain(`확인용 코드 ${codes}는 모두 \`${results[0]}\`입니다.`)
  }, 30_000)

  it('확인용 코드: visibility: hidden인 x 안의 visible 후손', async () => {
    const inner = '가<b style="visibility: visible">나</b>'
    const result = await read(inner, undefined, 'visibility: hidden')
    expect(mdx).toContain(
      `\`x\` 자신에게 \`visibility: hidden\`을 주고 \`${inner}\`를 넣으면 \`${result}\`입니다`,
    )
  }, 30_000)

  it('확인용 코드: SVG 요소와 텍스트 노드', async () => {
    const inner = '<svg><text>a</text></svg>'
    const types = (await read(
      inner,
      '[typeof x.firstChild.innerText, typeof x.querySelector("text").firstChild.innerText]',
    )) as string[]
    expect(new Set(types).size).toBe(1)
    expect(mdx).toContain(
      `\`${inner}\`를 넣고 \`svg\` 요소와 텍스트 노드 \`a\`의 \`innerText\`를 읽으면 둘 다 \`${types[0]}\`입니다`,
    )
  }, 30_000)

  it('확인용 코드: innerText 대입(HTML로 해석하지 않음, CR·LF, 떼어 낸 요소)', async () => {
    const count = await read('', "x.innerText = '<i>가</i>'; x.children.length")
    expect(mdx).toContain(
      `\`x.innerText = '<i>가</i>'\` 뒤의 \`x.children.length\`는 \`${count}\`입니다`,
    )

    const value = String.raw`'a\r\nb\rc'`
    const nodes = (await read(
      '',
      `x.innerText = ${value}; [...x.childNodes].map((n) => n.textContent || n.nodeName)`,
    )) as string[]
    const list = nodes.map((n) => (n === 'BR' ? '`br`' : `텍스트 \`${n}\``)).join(', ')
    expect(mdx).toContain(`\`${value}\`를 대입하면 자식은 ${list}입니다`)

    const assignment = String.raw`innerText = '가\n나'`
    const [length, text] = (await read(
      '',
      `const d = x; d.remove(); d.${assignment}; [d.childNodes.length, JSON.stringify(d.innerText)]`,
    )) as [number, string]
    expect(mdx).toContain(
      `떼어 낸 \`div\`에 \`${assignment}\`를 대입하면 자식은 ${length}개이고, 다시 \`innerText\`를 읽으면 \`${text}\`입니다`,
    )
  }, 30_000)

  it('조상이 display: none이면 innerText가 textContent와 같다', async () => {
    const hidden = '[x.querySelector("p").innerText, x.querySelector("p").textContent]'
    const inner = '<div style="display: none"><p>가<span style="display: none">나</span></p></div>'
    expect(await read(inner, hidden)).toEqual(['가나', '가나'])
  }, 30_000)

  it('읽는 요소 자신이 display: contents이면 Chromium의 결과가 descendant text content와 다르다(본문에서 제외)', async () => {
    const inner =
      '가<span style="display: none">나</span><b style="text-transform: uppercase">c</b>'
    expect(await read(inner, undefined, 'display: contents')).toBe('"가C"')
  }, 30_000)
})
