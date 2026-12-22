import type { ConceptMeta } from '~/lib/concepts'

const HTML = 'https://html.spec.whatwg.org/multipage/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/API/'

export const concept = {
  slug: 'inner-text',
  title: 'innerText와 textContent: innerText는 왜 display:none인 후손의 글자를 뺄까',
  summary:
    'textContent는 후손의 글자를 그대로 잇고, innerText는 그려지는 모습대로 모읍니다. 숨긴 글자, 대문자 변환, 줄바꿈, 공백이 달라지는 이유와 그려지지 않는 요소에서는 둘이 같은 이유를 HTML 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 371,
  tags: [
    'innerText',
    'textContent',
    'display: none',
    'visibility',
    'opacity',
    'text-transform',
    'white-space',
    'being rendered',
    '줄바꿈',
    'br',
    'HTMLElement',
  ],
  goals: [
    'display: none인 후손이나 text-transform이 걸린 글자가 있을 때 textContent와 innerText의 값이 어떻게 다른지 예측할 수 있다.',
    '읽는 요소 자신이 그려지지 않으면 innerText와 textContent가 같은 값인 이유를 설명할 수 있다.',
    'opacity·visibility·display의 차이를 구분하고, innerText에 들어가는 줄바꿈의 개수와 공백을 예측할 수 있다.',
    '줄바꿈이 든 문자열을 innerText에 넣을 때와 textContent에 넣을 때 생기는 노드가 어떻게 다른지 설명할 수 있다.',
  ],
  prerequisites: [{ label: 'DOM 트리와 노드 종류', slug: 'dom-tree-nodes' }],
  related: ['dom-tree-nodes', 'classlist-style', 'dom-manipulation', 'json'],
  examples: [
    {
      id: 'rendered',
      file: 'rendered.html',
      runtime: 'browser',
      expectedOutput: ['"보임숨김abc"', '"보임ABC"', '"보임숨김ABC"'],
    },
    {
      id: 'not-rendered',
      file: 'not-rendered.html',
      runtime: 'browser',
      expectedOutput: ['"겉"', '"속더 속"', '"겉속더 속"'],
    },
    {
      id: 'invisible',
      file: 'invisible.html',
      runtime: 'browser',
      expectedOutput: ['"가나다"', '"가다"', '""'],
    },
    {
      id: 'line-breaks',
      file: 'line-breaks.html',
      runtime: 'browser',
      expectedOutput: ['"가\\n나\\n\\n다\\n\\n라"', '"가\\n나\\n다\\n\\n라"', '"가\\n나\\n"'],
    },
    {
      id: 'white-space',
      file: 'white-space.html',
      runtime: 'browser',
      expectedOutput: ['"\\n  가   나\\n  다\\n"', '"가 나 다"', 'true'],
    },
    {
      id: 'set-text',
      file: 'set-text.html',
      runtime: 'browser',
      expectedOutput: ['1 "가 나"', '3 1', '"가\\n나" "가나"'],
    },
  ],
  simplifications: [
    '예제와 확인용 코드의 결과는 Chromium에서 실행한 값이고, 설명의 근거는 HTML 표준입니다. Safari(WebKit)는 줄바꿈 수 등에서 다른 결과를 낼 수 있습니다.',
    '이 페이지에서 "그려진다"는 표준의 being rendered(연결된 CSS 레이아웃 박스 등이 있음)를 풀어 쓴 말입니다. 화면에 보인다는 뜻이 아닙니다.',
    'outerText, 읽는 요소 자신이 display: contents인 경우(표준과 Chromium의 결과가 다를 수 있습니다), select와 option의 특례, details와 content-visibility, 표의 행 사이 줄바꿈 규칙의 세부, 그 밖의 줄 끝 공백과 soft hyphen 규칙의 세부, 한자·가나 같은 문자 사이의 줄바꿈 처리, 가상 요소의 content, CSS를 쓰지 않는 사용자 에이전트, Selection의 문자열 변환, 성능은 다루지 않습니다.',
    '예제의 style 대입은 classList와 style 개념에서, remove()는 DOM 조작 개념에서, JSON.stringify는 JSON 개념에서 다룹니다.',
    'textContent의 읽기와 쓰기 단계는 DOM 트리와 노드 종류 개념에서 다룹니다.',
    '예제의 console은 ECMAScript가 아니라 호스트가 제공하는 API입니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — The innerText and outerText properties',
      url: `${HTML}dom.html#the-innertext-idl-attribute`,
    },
    { label: 'WHATWG HTML — get the text steps', url: `${HTML}dom.html#get-the-text-steps` },
    {
      label: 'WHATWG HTML — rendered text collection steps',
      url: `${HTML}dom.html#rendered-text-collection-steps`,
    },
    {
      label: 'WHATWG HTML — rendered text fragment',
      url: `${HTML}dom.html#rendered-text-fragment`,
    },
    { label: 'WHATWG HTML — being rendered', url: `${HTML}rendering.html#being-rendered` },
    { label: 'WHATWG HTML — Hidden elements', url: `${HTML}rendering.html#hidden-elements` },
    {
      label: 'CSS Text Module Level 3 — White Space Processing',
      url: 'https://www.w3.org/TR/css-text-3/#white-space-processing',
    },
    {
      label: 'WHATWG DOM — textContent',
      url: 'https://dom.spec.whatwg.org/#dom-node-textcontent',
    },
    { label: 'MDN — HTMLElement.innerText', url: `${MDN}HTMLElement/innerText` },
    { label: 'MDN — Node.textContent', url: `${MDN}Node/textContent` },
  ],
  reviewedAt: '2026-12-22',
} satisfies ConceptMeta
