import type { ConceptMeta } from '~/lib/concepts'

const CSSOM = 'https://drafts.csswg.org/cssom/'
const CASCADE = 'https://drafts.csswg.org/css-cascade-5/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/'

export const concept = {
  slug: 'get-computed-style',
  title: 'getComputedStyle: 먼저 받아 둔 객체의 width는 왜 나중에 바뀔까',
  summary:
    'getComputedStyle이 돌려준 객체는 사본이 아니라서 뒤의 변경도 읽힙니다. 배치된 블록의 width: 25%는 px로 읽히지만 display: none이면 25%로 읽히고, 문서에 연결되지 않은 요소는 빈 문자열입니다. 읽기 전용이며 ::before의 값도 읽습니다.',
  category: 'browser',
  order: 376,
  tags: [
    'getComputedStyle',
    'CSS',
    'computed value',
    'used value',
    'resolved value',
    'display: none',
    '가상 요소',
    '스타일 읽기',
  ],
  goals: [
    '받아 둔 객체와 꺼내 둔 값의 차이를 설명할 수 있다.',
    'width가 px, %, auto로 읽히는 경우를 구분할 수 있다.',
    '문서에 넣지 않은 요소를 읽은 결과를 예측할 수 있다.',
    '적은 값과 읽은 값의 형식 차이를 예측할 수 있다.',
    '읽기 전용인 객체 대신 무엇을 바꿀지 고를 수 있다.',
  ],
  prerequisites: [
    { label: 'classList와 style', slug: 'classlist-style' },
    { label: 'HTMLCollection은 살아 있다', slug: 'live-html-collection' },
  ],
  related: [
    'classlist-style',
    'live-html-collection',
    'error-handling',
    'dom-exception',
    'shadow-dom',
  ],
  examples: [
    {
      id: 'live',
      file: 'live.html',
      runtime: 'browser',
      expectedOutput: ['200px 100px', '200px 200px'],
    },
    {
      id: 'display-none',
      file: 'display-none.html',
      runtime: 'browser',
      expectedOutput: ['["100px","400px","rgb(255, 0, 0)"]', '["25%","auto","rgb(255, 0, 0)"]'],
    },
    {
      id: 'detached',
      file: 'detached.html',
      runtime: 'browser',
      expectedOutput: ['"" false red', '"rgb(255, 0, 0)" true red'],
    },
    {
      id: 'format',
      file: 'format.html',
      runtime: 'browser',
      expectedOutput: ['40px 50% rgb(255, 0, 0)', 'string 40px10 50'],
    },
    {
      id: 'read-only',
      file: 'read-only.html',
      runtime: 'browser',
      expectedOutput: ['NoModificationAllowedError', 'rgb(255, 0, 0)', 'rgb(0, 0, 255)'],
    },
    {
      id: 'pseudo',
      file: 'pseudo.html',
      runtime: 'browser',
      expectedOutput: ['"★"|rgb(255, 0, 0)', 'none|rgb(0, 0, 255)', 'rgb(0, 0, 255) 상자'],
    },
  ],
  simplifications: [
    '예제, 표, 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-24에 받은 CSSOM, CSS Cascade 5, CSS Color 4, CSS Sizing 3, CSS Box 4 초안입니다. 다른 브라우저는 확인하지 않았습니다.',
    'getBoundingClientRect와 offsetWidth로 크기를 재는 방법, 전환과 애니메이션이 도는 동안의 값, :visited인 링크의 색, 사용자 정의 속성(--x), 축약 속성을 읽는 규칙, iframe 안의 요소, left와 right가 충돌할 때의 값, 값을 읽을 때 배치를 다시 계산하는 비용, 소수 px의 자릿수는 다루지 않습니다.',
    '표준 문장과 다르거나 표준이 분명하지 않은 Chromium 결과 가운데 세 가지를 본문에서 밝힙니다. 부모가 display: none인 요소의 width, 인라인 span에 %로 적은 여백, 콜론 없이 적은 가상 요소 이름입니다. 표 칸(td)에 %로 적은 margin처럼 이 밖에도 다른 곳이 있습니다.',
    'transform과 grid-template-columns처럼 다른 명세가 따로 정한 속성은 이름만 듭니다.',
    'CSSOM 초안은 돌려주는 객체의 타입을 CSSStyleProperties로 적지만, Chromium에서 Object.prototype.toString으로 확인한 이름은 CSSStyleDeclaration입니다.',
    'try...catch는 try/catch/finally 개념에서, DOMException은 DOMException 개념에서 다룹니다.',
    'shadow tree 안의 요소에서 읽은 값은 Shadow DOM 개념에서 다룹니다.',
    'getComputedStyle과 console은 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API이고, 예제는 <!doctype html>로 시작하는 문서에서 실행합니다.',
  ],
  references: [
    { label: 'CSSOM — getComputedStyle()', url: `${CSSOM}#dom-window-getcomputedstyle` },
    { label: 'CSSOM — Resolved Values', url: `${CSSOM}#resolved-values` },
    { label: 'CSSOM — setProperty()', url: `${CSSOM}#dom-cssstyledeclaration-setproperty` },
    { label: 'CSS Cascade 5 — Computed Values', url: `${CASCADE}#computed` },
    { label: 'CSS Cascade 5 — Used Values', url: `${CASCADE}#used` },
    { label: 'CSS Box 4 — margin-*', url: 'https://drafts.csswg.org/css-box-4/#margin-physical' },
    {
      label: 'CSS Sizing 3 — width, height',
      url: 'https://drafts.csswg.org/css-sizing-3/#preferred-size-properties',
    },
    {
      label: 'CSS Sizing 3 — box-sizing',
      url: 'https://drafts.csswg.org/css-sizing-3/#box-sizing',
    },
    {
      label: 'CSS Color 4 — sRGB 색의 값',
      url: 'https://drafts.csswg.org/css-color-4/#resolving-sRGB-values',
    },
    { label: 'MDN — Window: getComputedStyle()', url: `${MDN}API/Window/getComputedStyle` },
    {
      label: 'MDN — CSS 속성 값 처리',
      url: `${MDN}CSS/Guides/Cascade/Property_value_processing`,
    },
  ],
  reviewedAt: '2026-12-24',
} satisfies ConceptMeta
