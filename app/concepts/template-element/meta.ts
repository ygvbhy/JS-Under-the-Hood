import type { ConceptMeta } from '~/lib/concepts'

const HTML = 'https://html.spec.whatwg.org/multipage/'
const DOM = 'https://dom.spec.whatwg.org/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/'

export const concept = {
  slug: 'template-element',
  title: 'template 요소: template 안에 적은 요소는 왜 document.querySelector로 찾을 수 없을까',
  summary:
    'template 안에 적은 요소는 자식이 아니라 template contents라는 별도의 프래그먼트에 들어갑니다. 문서 검색에 걸리지 않는 이유, 복제해 넣을 때 script가 실행되는 시점, append와 innerHTML의 차이를 HTML 표준과 Chromium으로 확인합니다.',
  category: 'browser',
  order: 378,
  tags: [
    'template',
    'template contents',
    'content',
    'HTMLTemplateElement',
    'DocumentFragment',
    'cloneNode',
    'importNode',
    'ownerDocument',
    'querySelector',
    'tr',
    '템플릿 요소',
  ],
  goals: [
    'template 안에 적은 요소가 문서 검색에 걸리지 않는 이유를 설명하고 contents에서 찾을 수 있다.',
    'contents를 그대로 넣을 때와 복제해 넣을 때의 결과를 예측할 수 있다.',
    'template 안에 적은 script가 실행되는 시점과 innerHTML로 채웠을 때 실행되지 않는 이유를 설명할 수 있다.',
    'append·innerHTML·textContent가 자식과 contents 중 무엇을 바꾸는지, tr이 남는 조건이 무엇인지 구분할 수 있다.',
  ],
  prerequisites: [{ label: 'DOM 조작', slug: 'dom-manipulation' }],
  related: [
    'dom-manipulation',
    'script-async-defer',
    'dom-tree-nodes',
    'live-html-collection',
    'event-propagation-delegation',
    'event-handler-scope',
    'custom-elements',
  ],
  examples: [
    {
      id: 'contents',
      file: 'contents.html',
      runtime: 'browser',
      expectedOutput: ['1', '0 1', '0 1'],
    },
    {
      id: 'clone',
      file: 'clone.html',
      runtime: 'browser',
      expectedOutput: ['4 2', '6 0', '6 0'],
    },
    {
      id: 'script',
      file: 'script.html',
      runtime: 'browser',
      expectedOutput: ['start', 'cloned', 'run', 'appended', 'end'],
    },
    {
      id: 'owner-document',
      file: 'owner-document.html',
      runtime: 'browser',
      expectedOutput: ['false true true', 'true false', 'true true', 'true false'],
    },
    {
      id: 'children',
      file: 'children.html',
      runtime: 'browser',
      expectedOutput: ['1 1 1', '<p class="x">가</p>', '1 2', '0 2'],
    },
    {
      id: 'table-row',
      file: 'table-row.html',
      runtime: 'browser',
      expectedOutput: ['1', '<tr><td>1</td></tr>', '<p>가</p>1', '<tr><td>1</td></tr>'],
    },
  ],
  simplifications: [
    '예제와 확인용 코드의 결과는 Chromium에서 실행한 값이고, 설명의 근거는 2026-12-23에 받은 WHATWG HTML·DOM 표준입니다. 다른 브라우저는 확인하지 않았습니다.',
    '이 페이지의 "contents"는 표준 용어 template contents를 줄인 말입니다.',
    '선언적 Shadow DOM(shadowrootmode 등), for 어트리뷰트(content patching), XML 문서와 XSLT·XPath, adoptNode, src가 있는 script와 module의 실행 순서, Trusted Types와 새 HTML 삽입 메서드(setHTML, appendHTML 등), 성능은 다루지 않습니다. contents 안의 사용자 정의 요소는 사용자 정의 요소 개념에서 다룹니다.',
    'cloneNode, 프래그먼트 삽입, 문맥에 따른 파싱은 DOM 조작 개념에서, innerHTML로 넣은 script는 script의 async와 defer 개념에서 다룹니다.',
    '파서 규칙은 본문에 적은 입력에 한정합니다. 삽입 모드 전체는 다루지 않습니다.',
    'base, basefont, bgsound, noframes, title이 표준과 다르게 처리되는 것은 2026-12-23에 Chromium 156과 Chrome 159에서 확인한 동작이며, 다른 버전에서는 달라질 수 있습니다.',
    'HTML의 template 요소만 다룹니다. SVG 안의 template은 다루지 않습니다.',
    'addEventListener, click(), onclick은 결과를 보이는 도구로만 쓰며, 이벤트 전파와 위임 개념과 이벤트 핸들러 어트리뷰트의 스코프 개념에서 다룹니다. click()으로 만든 이벤트는 isTrusted가 false입니다.',
    '예제의 console과 이 페이지의 DOM API는 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API입니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — The template element',
      url: `${HTML}scripting.html#the-template-element`,
    },
    { label: 'WHATWG HTML — template contents', url: `${HTML}scripting.html#template-contents` },
    {
      label: 'WHATWG HTML — appropriate template contents owner document',
      url: `${HTML}scripting.html#appropriate-template-contents-owner-document`,
    },
    {
      label: 'WHATWG HTML — prepare the script element',
      url: `${HTML}scripting.html#prepare-the-script-element`,
    },
    {
      label: 'WHATWG HTML — appropriate place for inserting a node',
      url: `${HTML}parsing.html#appropriate-place-for-inserting-a-node`,
    },
    {
      label: 'WHATWG HTML — The "in template" insertion mode',
      url: `${HTML}parsing.html#parsing-main-intemplate`,
    },
    {
      label: 'WHATWG HTML — get the current value of the event handler',
      url: `${HTML}webappapis.html#getting-the-current-value-of-the-event-handler`,
    },
    {
      label: 'WHATWG HTML — update the image data',
      url: `${HTML}images.html#update-the-image-data`,
    },
    {
      label: 'WHATWG HTML — The innerHTML property',
      url: `${HTML}dynamic-markup-insertion.html#the-innerhtml-property`,
    },
    {
      label: 'WHATWG HTML — Serializing HTML fragments',
      url: `${HTML}parsing.html#serialising-html-fragments`,
    },
    { label: 'WHATWG DOM — insert', url: `${DOM}#concept-node-insert` },
    { label: 'WHATWG DOM — clone a node', url: `${DOM}#concept-node-clone` },
    { label: 'WHATWG DOM — importNode()', url: `${DOM}#dom-document-importnode` },
    { label: 'WHATWG DOM — adopt', url: `${DOM}#concept-node-adopt` },
    { label: 'MDN — template 요소', url: `${MDN}HTML/Reference/Elements/template` },
    { label: 'MDN — HTMLTemplateElement', url: `${MDN}API/HTMLTemplateElement` },
    { label: 'MDN — Document.importNode()', url: `${MDN}API/Document/importNode` },
  ],
  reviewedAt: '2026-12-23',
} satisfies ConceptMeta
