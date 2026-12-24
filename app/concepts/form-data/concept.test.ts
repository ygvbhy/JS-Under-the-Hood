import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { filterConcepts } from '~/lib/concepts'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as urlSearchParams } from '../url-search-params/meta'
import { concept } from './meta'
import { controlRows, resultRows } from './tables'

// 이 테스트는 Chromium에서 오답 모델, 컨트롤 표의 칸, 확인용 코드를 실제로 실행한다. FormData는
// 호스트 API라 브라우저에서 확인한다. 출력은 모두 동기라 settleMs는 0이다.

const dir = import.meta.dirname
const mdx = readFileSync(join(dir, 'content.mdx'), 'utf8')
const src = (n: number) => readFileSync(join(dir, 'examples', concept.examples[n - 1].file), 'utf8')
const expectedOf = (n: number) => concept.examples[n - 1].expectedOutput
const answerText = (n: number) => expectedOf(n).join(' / ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const lineRefs = (text: string) => [...text.matchAll(/(\d+)행/g)].map((x) => Number(x[1]))
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string) => `\`${value}\``
const linksOf = (text: string) => [
  ...new Set([...text.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])),
]

const quizzes = () =>
  [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((x) => {
    const body = x[1]
    // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
    const source = body.match(/choices=\{(\[[\s\S]*?\n\s*\])\}/)![1]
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
  output: string
  pairs: [string, string][]
}

const m = (
  id: string,
  name: string,
  why: string,
  output: string,
  ...pairs: [string, string][]
): Model => ({ id, name, why, output, pairs })

const ALL_BUTTONS = 'q=책 act=find act=save act=etc'

const MODELS: Model[] = [
  m(
    '1A',
    '`disabled`인 입력칸도 들어간다는',
    'disabled인 입력칸도 들어간다고',
    'title=제목 code=A1 memo=메모 news=on / A1 false on',
    [' disabled>', '>'],
  ),
  m(
    '1B',
    '`readonly`인 입력칸도 빠진다는',
    'readonly인 입력칸도 빠진다고',
    'title=제목 news=on / null false on',
    [' readonly>', ' disabled>'],
  ),
  m(
    '1C',
    '`name`이 없으면 `id`를 이름으로 쓴다는',
    'name이 없으면 id를 이름으로 쓴다고',
    'title=제목 memo=메모 nick=kim news=on / null false on',
    ['<input id="nick"', '<input name="nick"'],
  ),
  m(
    '1D',
    '체크하지 않은 체크박스는 빈 문자열로 들어간다는',
    '체크하지 않은 체크박스가 빈 문자열로 들어간다고',
    'title=제목 memo=메모 agree= news=on / null true on',
    ['<input type="checkbox" name="agree">', '<input name="agree">'],
  ),
  m(
    '2A',
    '둘째 인수와 관계없이 버튼도 모두 들어간다는',
    '둘째 인수와 관계없이 버튼도 모두 들어간다고',
    `${ALL_BUTTONS} / ${ALL_BUTTONS} / ${ALL_BUTTONS}`,
    [
      "[...new FormData(form, submitter)].map(([name, value]) => name + '=' + value)",
      "[...form.elements].map((el) => el.name + '=' + el.value)",
    ],
  ),
  m(
    '2B',
    '둘째 인수가 없으면 첫 제출 버튼이 들어간다는',
    '둘째 인수가 없으면 첫 제출 버튼이 들어간다고',
    'q=책 act=find / q=책 act=save / TypeError',
    ['new FormData(form, submitter)', 'new FormData(form, submitter ?? find)'],
  ),
  m(
    '2C',
    '둘째 인수를 줘도 버튼은 들어가지 않는다는',
    '둘째 인수를 줘도 버튼이 들어가지 않는다고',
    'q=책 / q=책 / q=책',
    ['new FormData(form, submitter)', 'new FormData(form)'],
  ),
  m(
    '2D',
    '제출 버튼이 아니어도 둘째 인수로 줄 수 있다는',
    '제출 버튼이 아니어도 둘째 인수로 줄 수 있다고',
    'q=책 / q=책 act=save / q=책 act=etc',
    ['<button type="button"', '<button'],
  ),
  m(
    '3A',
    '`fieldset`의 `disabled`는 안의 입력칸과 관계없다는',
    'fieldset의 disabled가 안의 입력칸과 관계없다고',
    'false false / same addr who / same addr who',
    ['<fieldset disabled>', '<fieldset>'],
  ),
  m(
    '3B',
    '첫 `legend` 안의 입력칸도 빠진다는',
    '첫 legend 안의 입력칸도 빠진다고',
    'false true / who / same addr who',
    [
      'const names = () => [...new FormData(form).keys()]',
      "const names = () => [...new FormData(form).keys()].filter((n) => n !== 'same' || !document.querySelector('fieldset').disabled)",
    ],
  ),
  m(
    '3C',
    '`fieldset`이 `disabled`면 안의 입력칸의 `disabled` 프로퍼티도 `true`라는',
    'fieldset이 disabled면 안의 입력칸의 disabled 프로퍼티도 true라고',
    'true true / same who / same addr who',
    ['console.log(addr.disabled,', "console.log(addr.matches(':disabled'),"],
  ),
  m(
    '4A',
    '`FormData`는 입력칸의 지금 값을 보여 준다는',
    'FormData가 입력칸의 지금 값을 보여 준다고',
    '바꿈 바꿈 처음 / 사본 바꿈',
    ["console.log(before.get('nick'), new", 'console.log(nick.value, new'],
  ),
  m(
    '4B',
    '`FormData`는 텍스트 입력의 `value` 어트리뷰트를 읽는다는',
    'FormData가 텍스트 입력의 value 어트리뷰트를 읽는다고',
    '처음 처음 처음 / 사본 바꿈',
    ["new FormData(form).get('nick'), nick.g", "nick.getAttribute('value'), nick.g"],
  ),
  m(
    '4C',
    '`FormData`의 값을 바꾸면 입력칸도 바뀐다는',
    'FormData의 값을 바꾸면 입력칸도 바뀐다고',
    '처음 바꿈 처음 / 사본 사본',
    ["before.set('nick', '사본');", "before.set('nick', '사본');\nnick.value = '사본';"],
  ),
  m(
    '5A',
    '`get`은 값이 여럿이면 배열을 준다는',
    'get이 값이 여럿이면 배열을 준다고',
    '["js","css"] ["js","css"] / {} {"tag":"css"}',
    ["console.log(data.get('tag'),", "console.log(JSON.stringify(data.getAll('tag')),"],
  ),
  m(
    '5B',
    '`JSON.stringify`는 항목을 보여 준다는',
    'JSON.stringify가 항목을 보여 준다고',
    'js ["js","css"] / {"tag":["js","css"]} {"tag":"css"}',
    [
      'console.log(JSON.stringify(data),',
      "console.log(JSON.stringify({ tag: data.getAll('tag') }),",
    ],
  ),
  m(
    '5C',
    '`Object.fromEntries`는 같은 이름을 배열로 묶는다는',
    'Object.fromEntries가 같은 이름을 배열로 묶는다고',
    'js ["js","css"] / {} {"tag":["js","css"]}',
    ['JSON.stringify(Object.fromEntries(data))', "JSON.stringify({ tag: data.getAll('tag') })"],
  ),
  m(
    '5D',
    '`Object.fromEntries`는 첫 값을 남긴다는',
    'Object.fromEntries가 첫 값을 남긴다고',
    'js ["js","css"] / {} {"tag":"js"}',
    ['JSON.stringify(Object.fromEntries(data))', "JSON.stringify({ tag: data.get('tag') })"],
  ),
  m(
    '6A',
    '넣은 값의 타입이 그대로 남는다는',
    '넣은 값의 타입이 그대로 남는다고',
    '[1,[1,2],null] / false undefined 2',
    ["[data.get('count'), data.get('list'), data.get('none')]", '[1, [1, 2], null]'],
    ["const file = data.get('file');", "const file = new Blob(['hi']);"],
  ),
  m(
    '6B',
    '`null`을 넣으면 `null`로 읽힌다는',
    'null을 넣으면 null로 읽힌다고',
    '["1","1,2",null] / true blob 2',
    ["data.append('none', null);", ''],
  ),
  m(
    '6C',
    '`Blob`은 넣은 그대로 나온다는',
    'Blob이 넣은 그대로 나온다고',
    '["1","1,2","null"] / false undefined 2',
    ["const file = data.get('file');", "const file = new Blob(['hi']);"],
  ),
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))
// 퀴즈 선택지 순서. 'ok'는 정답이다.
const CHOICES = [
  ['1A', '1B', 'ok', '1C', '1D'],
  ['2A', '2B', '2C', 'ok', '2D'],
  ['ok', '3A', '3B', '3C'],
  ['4A', 'ok', '4B', '4C'],
  ['5A', '5B', '5C', '5D', 'ok'],
  ['6A', '6B', 'ok', '6C'],
]

const doc = (code: string) =>
  `<!doctype html>\n<html lang="ko">\n<head><meta charset="utf-8"></head>\n<body>\n<script>${code}</script>\n</body>\n</html>`

// 확인용 코드가 함께 쓰는 도우미
const HELPERS = `const mk=(h)=>{const f=document.body.appendChild(document.createElement('form'));f.innerHTML=h;return f};
const en=(d)=>[...d].map(([n,v])=>n+'='+(v instanceof File?'File':v)).join(' ');
const T=(f)=>{try{return f()}catch(e){return e.name}};
`

// 확인용 코드: 이름 -> [함수 본문, 결과]. 계획 부록의 코드와 결과다.
const CONFIRM = {
  submitterEvent: [
    "const f=mk('<input name=q value=a><button name=act value=save>s</button>');let out;f.addEventListener('submit',(e)=>{e.preventDefault();out=en(new FormData(f,e.submitter))});f.querySelector('button').click();return out",
    'q=a act=save',
  ],
  noSubmitter: [
    "const f=mk('<input name=q value=a><button name=act value=save>s</button>');let out;f.addEventListener('submit',(e)=>{e.preventDefault();out=String(e.submitter)});f.requestSubmit();return out",
    'null',
  ],
  otherForm: [
    "const f=mk('<input name=q value=a>');const g=document.body.appendChild(document.createElement('form'));g.innerHTML='<button>x</button>';return T(()=>new FormData(f,g.querySelector('button')))",
    'NotFoundError',
  ],
  notForm: [
    "return [T(()=>new FormData(null)),T(()=>new FormData(document.body)),en(new FormData())].join('|')",
    'TypeError|TypeError|',
  ],
  nullSubmitter: [
    "const f=mk('<input name=q value=a><button name=act value=save>s</button>');return en(new FormData(f,null))",
    'q=a',
  ],
  methods: [
    "const d=new FormData();d.append('a','1');d.append('b','2');d.append('a','3');const r=[en(d),d.get('a'),String(d.get('zz')),JSON.stringify(d.getAll('a')),JSON.stringify(d.getAll('zz')),d.has('a'),d.has('zz')];d.set('a','9');r.push(en(d));d.set('c','5');r.push(en(d));d.append('a','7');r.push(en(d));d.delete('a');r.push(en(d));return r.join('|')",
    'a=1 b=2 a=3|1|null|["1","3"]|[]|true|false|a=9 b=2|a=9 b=2 c=5|a=9 b=2 c=5 a=7|b=2 c=5',
  ],
  own: [
    "const f=mk('<input name=a value=1>');const d=new FormData(f);return [String(d.a),Reflect.ownKeys(d).length].join('|')",
    'undefined|0',
  ],
  fileRow: [
    "const f=mk('<input type=file name=x>');const v=new FormData(f).get('x');return [v instanceof File,JSON.stringify(v.name),v.size].join('|')",
    'true|""|0',
  ],
  usp: [
    'const f=mk(\'<input name=q value="a b+c"><input type=file name=z>\');return new URLSearchParams(new FormData(f)).toString()',
    'q=a+b%2Bc&z=%5Bobject+File%5D',
  ],
  appendTypes: [
    "const d=new FormData();d.append('u',undefined);d.append('o',{a:1});return [typeof d.get('u'),d.get('u'),d.get('o'),T(()=>d.append('s',Symbol())),T(()=>d.append('t','x','n.txt'))].join('|')",
    'string|undefined|[object Object]|TypeError|TypeError',
  ],
  fileNamed: [
    "const d=new FormData();const file=new File(['hi'],'a.txt');d.append('f',file);d.append('g',new Blob(['hi']),'b.txt');d.append('h',new Blob(['hi']));return [d.get('f')===file,d.get('g').name,d.get('f').name,d.get('h').name].join('|')",
    'true|b.txt|a.txt|blob',
  ],
  fileEntries: [
    "const d=new FormData();d.append('f',new File(['hi'],'a.txt'));return JSON.stringify(Object.fromEntries(d))",
    '{"f":{}}',
  ],
  valueAttribute: [
    // 어트리뷰트로 바꾼 것 | 프로퍼티로 바꾼 것과 그때의 어트리뷰트
    "const g=(change)=>{const f=mk('<input type=checkbox name=c value=1 checked><input type=radio name=r value=1 checked><input type=hidden name=h value=1>');const all=[...f.querySelectorAll('input')];all.forEach(change);return [en(new FormData(f)),all.map((i)=>i.getAttribute('value')).join('')]};return [...g((i)=>i.setAttribute('value','9')),...g((i)=>{i.value='9'})].join('|')",
    'c=9 r=9 h=9|999|c=9 r=9 h=9|999',
  ],
  untouchedText: [
    // 손대지 않은 텍스트 입력과 체크박스 | 값을 바꾼 적이 있는 텍스트 입력
    "const f=mk('<input name=t value=a><input type=checkbox name=c value=1>');const [t,c]=f.querySelectorAll('input');t.setAttribute('value','b');c.setAttribute('checked','');const x=en(new FormData(f));t.value='z';t.setAttribute('value','y');return [x,en(new FormData(f))].join('|')",
    't=b c=1|t=z c=1',
  ],
  commandButton: [
    "const g=(attrs)=>{const f=mk('<button name=x value=a '+attrs+'>s</button>');return T(()=>en(new FormData(f,f.querySelector('button'))))};return [g(''),g('command=show-popover'),g('commandfor=p'),g('type=submit command=show-popover commandfor=p')].join('|')",
    'x=a|TypeError|TypeError|x=a',
  ],
  selectDefault: [
    "const g=(h)=>en(new FormData(mk(h)))||'(없음)';return [g('<select name=x><option>a</option><option>b</option></select>'),g('<select name=x><option disabled>a</option><option>b</option></select>'),g('<select name=x size=2><option>a</option><option>b</option></select>')].join('|')",
    'x=a|x=b|(없음)',
  ],
  checkedProp: [
    "const f=mk('<input type=checkbox name=c value=1 checked><input name=t value=a>');const c=f.querySelector('input');c.checked=false;const t=f.querySelectorAll('input')[1];t.value='b';return [en(new FormData(f)),c.getAttribute('checked')===''].join('|')",
    't=b|true',
  ],
  numberType: [
    "const f=mk('<input type=number name=n value=3>');return typeof new FormData(f).get('n')",
    'string',
  ],
  // 표준은 datalist 안의 입력을 건너뛰지만 이 결과는 Chromium 실측이다.
  datalist: ["return en(new FormData(mk('<datalist><input name=x value=a></datalist>')))", 'x=a'],
  disabledSubmitter: [
    "const f=mk('<input name=q value=a><button name=act value=save disabled>s</button><button>t</button>');const [a,b]=f.querySelectorAll('button');return [en(new FormData(f,a)),en(new FormData(f,b))].join('|')",
    'q=a|q=a',
  ],
  disabledInListener: [
    "const f=mk('<input name=q value=a><button name=act value=save>s</button>');let out;f.addEventListener('submit',(e)=>{e.preventDefault();e.submitter.disabled=true;out=en(new FormData(f,e.submitter))});f.querySelector('button').click();return out",
    'q=a',
  ],
  legends: [
    "const g=(h)=>en(new FormData(mk(h)))||'(없음)';return [g('<fieldset disabled><legend>t</legend><legend><input name=x value=a></legend></fieldset>'),g('<fieldset disabled><fieldset disabled><legend><input name=x value=a></legend></fieldset></fieldset>')].join('|')",
    '(없음)|(없음)',
  ],
  hiddenKinds: [
    "const g=(h)=>en(new FormData(mk(h)))||'(없음)';return [g('<input name=x value=a hidden>'),g('<details><input name=x value=a></details>'),g('<input type=checkbox name=x style=\"display:none\">')].join('|')",
    'x=a|x=a|(없음)',
  ],
  distinctNames: [
    "const d=new FormData();d.append('a','1');d.append('b','2');return [JSON.stringify(d),JSON.stringify(Object.fromEntries(d))].join('|')",
    '{}|{"a":"1","b":"2"}',
  ],
} satisfies Record<string, [string, string]>
type ConfirmName = keyof typeof CONFIRM
const CONFIRM_NAMES = Object.keys(CONFIRM) as ConfirmName[]

describe('메타 조건', () => {
  it('slug·order·category', () => {
    expect([concept.slug, concept.order, concept.category]).toEqual(['form-data', 373, 'browser'])
  })

  it('title·summary·tags에 "객체"가 없고 goals에 백틱이 없으며 summary는 160자 이하다', () => {
    expect(filterConcepts([concept], '객체')).toEqual([])
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
  })

  it('related가 정한 7개이고 본문이 그 7개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'html-attribute-dom-property',
      'form-named-access',
      'iterable-for-of',
      'prevent-default-stop-propagation',
      'json',
      'url-search-params',
      'error-handling',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 9개가 simplifications의 한 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(9)
    expect(concept.simplifications).toContain(`${items.join(', ')}은 다루지 않습니다.`)
  })

  it('URLSearchParams 페이지의 본문과 related가 이 페이지를 가리킨다', () => {
    const body = readFileSync(join(dir, '..', 'url-search-params', 'content.mdx'), 'utf8')
    expect(linksOf(body)).toContain(concept.slug)
    expect(urlSearchParams.related).toContain(concept.slug)
  })
})

describe('표', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1])
    expect(headings).toHaveLength(6)
    expect(resultRows).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
  })

  it('표 둘의 열 머리와 칸 순서', () => {
    const shape = [...mdx.matchAll(/<table\b[\s\S]*?<\/table>/g)].map(([table]) => ({
      heads: [...table.matchAll(/<th\b[^>]*>\s*(?:\{'([^']+)'\}|([^<{}]+?))\s*<\/th>/g)].map(
        (x) => x[1] ?? x[2],
      ),
      rows: table.match(/\{(\w+)\.map\(\(row\)/)?.[1],
      cells: [...table.matchAll(/<t[hd]\b[^>]*>\s*\{row\.(\w+)\}/g)].map((x) => x[1]),
    }))
    expect(shape).toEqual([
      { heads: ['컨트롤', '항목'], rows: 'controlRows', cells: ['label', 'entries'] },
      { heads: ['예제', '결과'], rows: 'resultRows', cells: ['example', 'output'] },
    ])
  })
})

// html에서 찾는 표시. 행마다 아래에 적은 것만, 적은 횟수만큼 있어야 한다.
const MARKERS = [
  'name="x"',
  'name=""',
  'value=',
  'type="hidden"',
  'type="checkbox"',
  'type="radio"',
  'type="file"',
  'readonly',
  'display: none',
  'disabled',
  'checked',
  'multiple',
  'selected',
  '<textarea',
  '<select',
  '<button',
  '<fieldset',
  '<legend><input',
  'form="f"',
  '<form id="f"></form>',
]
const ROW_MARKERS: [string, string[]][] = [
  ['값이 있는 텍스트 입력', ['name="x"', 'value=']],
  ['값이 빈 텍스트 입력', ['name="x"']],
  ['name이 없는 입력', ['value=']],
  ['name이 빈 문자열인 입력', ['name=""', 'value=']],
  ['disabled인 입력', ['name="x"', 'value=', 'disabled']],
  ['readonly인 입력', ['name="x"', 'value=', 'readonly']],
  ['CSS로 숨긴 입력(display: none)', ['name="x"', 'value=', 'display: none']],
  ['type="hidden"인 입력', ['name="x"', 'value=', 'type="hidden"']],
  ['체크하지 않은 체크박스', ['name="x"', 'value=', 'type="checkbox"']],
  ['체크한 체크박스', ['name="x"', 'value=', 'type="checkbox"', 'checked']],
  ['체크했고 value가 없는 체크박스', ['name="x"', 'type="checkbox"', 'checked']],
  ['고르지 않은 라디오 버튼', ['name="x"', 'value=', 'type="radio"']],
  ['고른 라디오 버튼', ['name="x"', 'value=', 'type="radio"', 'checked']],
  ['textarea', ['name="x"', '<textarea']],
  ['건드리지 않은 select(첫 option이 선택된 상태)', ['name="x"', '<select']],
  ['둘을 고른 multiple select', ['name="x"', '<select', 'multiple', 'selected', 'selected']],
  ['아무것도 고르지 않은 multiple select', ['name="x"', '<select', 'multiple']],
  ['고른 option이 disabled인 select', ['name="x"', '<select', 'selected', 'disabled']],
  ['제출 버튼(둘째 인수를 주지 않음)', ['name="x"', 'value=', '<button']],
  ['파일을 고르지 않은 파일 입력', ['name="x"', 'type="file"']],
  ['disabled인 fieldset 안의 입력', ['name="x"', 'value=', '<fieldset', 'disabled']],
  [
    '그 fieldset의 첫 legend 안의 입력',
    ['name="x"', 'value=', '<fieldset', 'disabled', '<legend><input'],
  ],
  [
    'form 밖에서 form 어트리뷰트로 연결한 입력',
    ['name="x"', 'value=', 'form="f"', '<form id="f"></form>'],
  ],
]

describe('컨트롤 표의 마크업', () => {
  it('행의 html이 label의 표시를 갖고 다른 표시는 갖지 않는다', () => {
    const found = controlRows.map(({ label, html }) => [
      label,
      MARKERS.flatMap((mark) => Array<string>(html.split(mark).length - 1).fill(mark)).sort(),
    ])
    expect(found).toEqual(ROW_MARKERS.map(([label, marks]) => [label, [...marks].sort()]))
  })
})

describe('행 번호', () => {
  it('"출력 N번째 줄은 M행"의 M이 그 줄을 출력한 console.log의 행이다', () => {
    // 예제별로 출력 줄 순서대로, 그 줄을 출력한 console.log의 행
    const printedBy = NUMBERS.map((n) =>
      src(n)
        .split('\n')
        .flatMap((line, i) => (line.startsWith('console.log(') ? [i + 1] : [])),
    )
    for (const n of NUMBERS) {
      const rows = printedBy[n - 1]
      expect(rows, `예제 ${n}`).toHaveLength(expectedOf(n).length)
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
      expect(told, `예제 ${n}`).toEqual(rows.map((row, i) => [i + 1, row]))
    }
  })

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각]
    const LINES: [number, string][][] = [
      [
        [15, 'console.log([...data]'],
        [6, 'name="title"'],
        [7, 'name="code" value="A1" disabled'],
        [8, 'name="memo" value="메모" readonly'],
        [9, '<input id="nick"'],
        [10, 'name="agree"'],
        [11, 'name="news" checked'],
        [16, "console.log(data.get('code')"],
      ],
      [
        [21, 'console.log(show())'],
        [22, 'console.log(show(save))'],
        [8, '>저장</button>'],
        [23, 'console.log(show(etc))'],
        [9, 'type="button" name="act" value="etc">기타'],
        [16, 'new FormData(form, submitter)'],
        [18, 'return e.name'],
      ],
      [
        [16, 'console.log(addr.disabled'],
        [6, '<fieldset disabled>'],
        [8, 'name="addr"'],
        [17, 'console.log(names())'],
        [7, '<legend><input name="same"'],
        [19, 'console.log(names())'],
        [18, 'disabled = false'],
      ],
      [
        [11, "console.log(before.get('nick'), new FormData"],
        [9, 'const before = new FormData(form)'],
        [10, "nick.value = '바꿈'"],
        [11, "console.log(before.get('nick'), new FormData"],
        [13, "console.log(before.get('nick'), nick.value)"],
        [12, "before.set('nick', '사본')"],
      ],
      [
        [11, "console.log(data.get('tag')"],
        [6, 'value="js" checked'],
        [7, 'value="css" checked'],
        [12, 'console.log(JSON.stringify(data)'],
      ],
      [
        [11, 'console.log(JSON.stringify(['],
        [7, "data.append('count', 1)"],
        [9, "data.append('none', null)"],
        [13, 'console.log(file instanceof File'],
        [10, "data.append('file', new Blob"],
      ],
    ]
    for (const n of NUMBERS) {
      const lines = src(n).split('\n')
      for (const [line, code] of LINES[n - 1]) {
        expect(lines[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      expect(lineRefs(sectionOf(n)), `예제 ${n}`).toEqual(LINES[n - 1].map((x) => x[0]))
    }
  })

  it('"N행"은 결과와 이유의 예제별 절에만 쓴다', () => {
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(lineRefs(outside)).toEqual([])
  })
})

describe('본문', () => {
  it.each([/제출하면 보내/, /문자열만 담/])('금지 표현 %s', (p) => {
    const prose = mdx
      .replace(/<Callout[\s\S]*?<\/Callout>/g, '')
      .replace(/<PredictQuiz[\s\S]*?\n\/>/g, '')
      .replaceAll('`', '')
    expect(prose).not.toMatch(p)
  })

  it('표준 인용은 건너뛰는 조건 일곱 조각이다', () => {
    const quoted = mdx.split('\n').filter((line) => line.startsWith('>') && line.trim() !== '>')
    expect(quoted.map((line) => line.match(/^> (?:- )?`(.*)`$/)?.[1])).toEqual([
      'If any of the following are true:',
      'field has a datalist element ancestor;',
      'field is disabled;',
      'field is a button but it is not submitter;',
      'field is an input element whose type attribute is in the Checkbox state and whose checkedness is false; or',
      'field is an input element whose type attribute is in the Radio Button state and whose checkedness is false,',
      'then continue.',
    ])
  })
})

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

  // 모델 실행은 출력 대조와 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string[]>> | undefined
  const modelOutputs = () =>
    (modelRun ??= runAll(MODELS.map((x) => rep(src(Number(x.id[0])), ...x.pairs))).then((run) =>
      Object.fromEntries(MODELS.map((x, i) => [x.id, run[i]])),
    ))

  let confirmRun: Promise<Record<ConfirmName, string>> | undefined
  const confirmOutputs = () =>
    (confirmRun ??= runAll(
      CONFIRM_NAMES.map((name) => doc(`${HELPERS}console.log((()=>{${CONFIRM[name][0]}})())`)),
    ).then(
      (run) =>
        Object.fromEntries(CONFIRM_NAMES.map((name, i) => [name, run[i].join('\n')])) as Record<
          ConfirmName,
          string
        >,
    ))

  it('모든 <script>에 strict mode 지시어를 붙여도 출력이 같다', async () => {
    const outputs = await runAll(
      NUMBERS.map((n) => rep(src(n), ['<script>\n', "<script>\n'use strict';\n"])),
    )
    expect(outputs).toEqual(NUMBERS.map(expectedOf))
  }, 30_000)

  it('컨트롤 표 23행의 모든 칸이 Chromium 결과와 같다', async () => {
    expect(controlRows).toHaveLength(23)
    const markups = controlRows.map(({ html }) =>
      html.includes('<form') ? html : `<form id="f">${html}</form>`,
    )
    const code = `for (const html of ${JSON.stringify(markups).replaceAll('</', '<\\/')}) {
  document.body.innerHTML = html
  const items = [...new FormData(document.querySelector('form'))].map(([name, value]) => {
    if (value instanceof File) return name + ' = ' + (value.name === '' ? '이름이 빈 File' : value.name)
    return name + ' = ' + (value === '' ? '빈 문자열' : value)
  })
  console.log(items.join(', ') || '항목 없음')
}`
    const [entries] = await runAll([doc(code)])
    expect(controlRows.map((row, i) => ({ label: row.label, entries: entries[i] }))).toEqual(
      controlRows.map(({ label, entries: cell }) => ({ label, entries: cell })),
    )
  }, 30_000)

  it('오답 모델 21개의 출력이 예상한 값이고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const run = await modelOutputs()
    expect(MODELS).toHaveLength(21)
    const outputs = Object.fromEntries(MODELS.map((x) => [x.id, run[x.id].join(' / ')]))
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈 선택지의 순서와 해설, 배제 문장이 모델의 출력과 맞는다', async () => {
    const run = await modelOutputs()
    const all = quizzes()
    expect(all.map((q) => q.example)).toEqual(NUMBERS)
    const ORDINALS = ['첫', '두', '세', '네', '다섯', '여섯']
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      const order = CHOICES[n - 1]
      const { choices, answer, explanation } = all[n - 1]
      expect(answer, `예제 ${n}`).toBe(order.indexOf('ok'))
      expect(choices, `예제 ${n}`).toEqual(
        order.map((id) => (id === 'ok' ? answerText(n) : run[id].join(' / '))),
      )
      // 해설의 "N 번째는 ~ 생각할 때"가 그 자리 선택지의 모델과 같아야 한다.
      const told = [
        ...explanation.matchAll(/(첫|두|세|네|다섯|여섯) 번째(?: 선택지)?는 (.*?) 생각할 때/g),
      ].map((x) => [ORDINALS.indexOf(x[1]), x[2]])
      expect(told, `예제 ${n}`).toEqual(
        order.flatMap((id, i) => (id === 'ok' ? [] : [[i, models.find((x) => x.id === id)!.why]])),
      )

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
    expect(out).toEqual(Object.fromEntries(CONFIRM_NAMES.map((name) => [name, CONFIRM[name][1]])))

    const parts = (name: ConfirmName) => out[name].split('|')
    const [notFormNull, notFormElement, noArgument] = parts('notForm')
    expect(notFormElement).toBe(notFormNull)
    // 확인용 form의 구성은 코드의 마크업에서 읽는다.
    const [, inputName, inputValue, buttonName, buttonValue] = CONFIRM.submitterEvent[0].match(
      /<input name=(\w+) value=(\w+)><button name=(\w+) value=(\w+)>/,
    )!
    const [eventName, eventButton] = out.submitterEvent.split(' ')
    expect([eventName, eventButton]).toEqual([
      `${inputName}=${inputValue}`,
      `${buttonName}=${buttonValue}`,
    ])
    // 버튼이 빠진 결과는 입력의 항목만 남는다.
    for (const result of [
      out.nullSubmitter,
      ...parts('disabledSubmitter'),
      out.disabledInListener,
    ]) {
      expect(result).toBe(eventName)
    }
    const [checkedResult, attributeLeft] = parts('checkedProp')
    expect(attributeLeft).toBe('true')
    const checkedValue = checkedResult.split('=')[1]
    const [ownA, ownCount] = parts('own')
    expect(ownCount).toBe('0')
    const [emptyJson, entriesJson] = parts('distinctNames')
    expect(Object.keys(JSON.parse(entriesJson))).toHaveLength(2)
    const fromUsp = new URLSearchParams(out.usp).get('z')!
    const [undefinedType, fromUndefined, fromObject, fromSymbol, fromName] = parts('appendTypes')
    const [isFile, fileName, fileSize] = parts('fileRow')
    expect(isFile).toBe('true')
    const onValue = controlRows
      .find((row) => row.label === '체크했고 value가 없는 체크박스')!
      .entries.split(' = ')[1]

    const [sameFile, givenName, keptName, blobName] = parts('fileNamed')
    expect([sameFile, givenName, keptName]).toEqual(['true', 'b.txt', 'a.txt'])
    const fileAsJson = JSON.stringify(JSON.parse(out.fileEntries).f)
    const [byAttribute, attributeA, byProperty, attributeB] = parts('valueAttribute')
    expect([byProperty, attributeB]).toEqual([byAttribute, attributeA])
    expect(parts('untouchedText')).toEqual(['t=b c=1', 't=z c=1'])
    const [plainButton, withCommand, withCommandfor, withSubmit] = parts('commandButton')
    expect(withCommandfor).toBe(withCommand)
    expect(withSubmit).toBe(plainButton)
    const [firstOption, afterDisabled, sized] = parts('selectDefault')
    expect([firstOption, afterDisabled, sized]).toEqual(['x=a', 'x=b', '(없음)'])
    const [secondLegend, outerFieldset] = parts('legends')
    expect([secondLegend, outerFieldset]).toEqual(['(없음)', '(없음)'])
    const [hiddenAttribute, closedDetails, hiddenUnchecked] = parts('hiddenKinds')
    expect([hiddenAttribute, closedDetails, hiddenUnchecked]).toEqual(['x=a', 'x=a', '(없음)'])
    expect(out.datalist).toBe('x=a')

    // 메서드: 결과가 본문 설명과 맞는지 보고, 그 설명 줄을 대조한다.
    const [
      list,
      got,
      gotMissing,
      all,
      allMissing,
      hasA,
      hasMissing,
      set,
      setNew,
      appended,
      removed,
    ] = parts('methods')
    const values = JSON.parse(all) as string[]
    expect(list).toBe('a=1 b=2 a=3')
    expect(values).toEqual(['1', '3'])
    expect(got).toBe(values[0])
    expect(JSON.parse(allMissing)).toEqual([])
    expect([hasA, hasMissing]).toEqual(['true', 'false'])
    expect(set).toBe('a=9 b=2') // 첫 항목의 자리에 새 값이 들어가고 뒤의 a는 사라진다.
    expect(setNew).toBe(`${set} c=5`) // 없는 이름은 끝에 더한다.
    expect(appended).toBe(`${setNew} a=7`)
    expect(removed).toBe('b=2 c=5')
    const method = (name: string) => c(`${name}(이름)`)

    has(
      `- ${method('get')}은 그 이름의 첫 항목의 값이고, 없으면 ${c(gotMissing)}입니다.`,
      `- ${method('getAll')}은 그 이름의 모든 값을 순서대로 담은 배열이며, 없으면 빈 배열입니다.`,
      `- ${method('has')}은 그 이름의 항목이 있는지 알려 줍니다.`,
      `- ${c('append(이름, 값)')}은 목록 끝에 항목을 더합니다.`,
      `- ${c('set(이름, 값)')}은 그 이름의 첫 항목을 바꾸고 나머지를 지웁니다. 그 이름이 없으면 끝에 더합니다.`,
      `- ${method('delete')}은 그 이름의 항목을 모두 지웁니다.`,
      `인수 없이 ${c('new FormData()')}를 부르면 ${noArgument === '' ? '빈 목록' : noArgument}으로 시작합니다`,
      `${c('form')} 자리에 ${c('null')}이나 ${c('form')}이 아닌 요소를 주면 ${c(notFormNull)}였습니다`,
      `${c('datalist')} 안의 입력을 항목에 넣었습니다`,
      `${c('hidden')} 어트리뷰트를 준 입력과 닫힌 ${c('details')} 안의 입력도 들어갔습니다`,
      `${c('display: none')}으로 숨긴 체크박스도 체크하지 않았으면 빠지는데, 원인은 숨김이 아니라 체크 상태입니다`,
      `${c('multiple')}도 ${c('size')}도 없는 ${c('select')}는 선택해 둔 ${c('option')}이 없으면 ${c('disabled')}가 아닌 첫 ${c('option')}이 선택된 상태가 됩니다. 그래서 사용자가 건드리지 않아도 항목이 생깁니다`,
      `어트리뷰트가 없으면 ${c(`"${onValue}"`)}을 씁니다`,
      `값은 이름이 ${fileName === '""' ? '빈 문자열' : c(fileName)}이고 크기가 ${fileSize}인 ${c('File')}입니다`,
      `둘째 ${c('legend')}에는 이 예외가 없어 안의 컨트롤이 빠집니다`,
      `바깥에 ${c('disabled')}인 ${c('fieldset')}이 하나 더 있으면 첫 ${c('legend')} 안의 컨트롤도 빠집니다. 둘 다 확인용 코드의 결과입니다`,
      `${c('name')}이 ${c(out.otherForm)}인 ${c('DOMException')}이 던져집니다`,
      `둘째 인수에 ${c('null')}을 주면 주지 않은 것과 같습니다`,
      `${c('name')}이 없거나 ${c('disabled')}인 제출 버튼을 주면 오류 없이 그 버튼만 빠집니다`,
      `인수 없이 ${c('form.requestSubmit()')}을 부른 경우처럼 버튼 없이 제출이 시작되면 ${c(out.noSubmitter)}입니다`,
      `확인용 코드의 ${c('form')}에는 값이 ${c(inputValue)}인 입력 ${c(inputName)}와 ${c('name')}이 ${c(buttonName)}, ${c('value')}가 ${c(buttonValue)}인 버튼이 있습니다`,
      `항목은 ${c(eventName)}와 ${c(eventButton)}였습니다`,
      `뒤에 만들면 버튼의 항목이 빠졌습니다`,
      `텍스트 입력의 값은 ${c(checkedValue)}였습니다`,
      `${c('checked')} 어트리뷰트는 그대로 남아 있었습니다`,
      `사용자나 코드가 바꾼 적이 없으면 이 상태는 어트리뷰트를 따라갑니다`,
      `손대지 않은 텍스트 입력의 ${c('value')} 어트리뷰트를 바꾼 뒤에 만들면 바뀐 값이 들어갔습니다`,
      `체크박스와 라디오 버튼의 값, ${c('type="hidden"')}인 입력의 값은 ${c('value')} 어트리뷰트에서 옵니다. 이 컨트롤에서는 ${c('value')} 프로퍼티에 대입해도 어트리뷰트가 바뀝니다`,
      `${c('command')}나 ${c('commandfor')} 어트리뷰트가 있으면 ${c('type="submit"')}을 적어야 제출 버튼이고, 확인용 코드에서 ${c('type')} 없이 둘째 인수로 주면 ${c(withCommand)}였습니다`,
      `${c('d.a')}는 ${c(ownA)}였고, ${c('Reflect.ownKeys(d)')}는 비어 있었습니다`,
      `이름이 ${c('a')}, ${c('b')}인 항목을 담아도 ${c(emptyJson)}였습니다`,
      `문자열로 만들면 ${c(out.usp)}였습니다`,
      `${c('File')}은 내용 대신 ${c(fromUsp)}이라는 글자가 됩니다`,
      `${c('undefined')}는 ${c(fromUndefined)}라는 ${undefinedType === 'string' ? '문자열' : undefinedType}, ${c('{ a: 1 }')}은 ${c(fromObject)}가 되었고, 심벌은 ${c(fromSymbol)}였습니다`,
      `셋째 인수로 파일 이름을 줘도 ${c(fromName)}였습니다`,
      `파일 이름을 주지 않으면 이름은 ${c(blobName)}이고`,
      `${c('get')}은 그 객체를 그대로 돌려주었습니다`,
      `${c('Object.fromEntries')}로 먼저 바꾸면 항목이 나오지만 같은 이름은 마지막 값만 남고(예제 5), ${c('File')}인 값은 ${c(fileAsJson)}가 됩니다`,
      `${c('type="number"')}인 입력의 값도 ${out.numberType === 'string' ? '문자열' : out.numberType}입니다`,
    )
  }, 30_000)
})
