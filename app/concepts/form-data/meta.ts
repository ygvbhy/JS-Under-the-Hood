import type { ConceptMeta } from '~/lib/concepts'

const FORM = 'https://html.spec.whatwg.org/multipage/form-control-infrastructure.html'
const XHR = 'https://xhr.spec.whatwg.org/'
const MDN = 'https://developer.mozilla.org/ko/docs/Web/'

export const concept = {
  slug: 'form-data',
  title: 'FormData: 화면에 있는 입력칸인데 왜 값이 빠질까',
  summary:
    'new FormData(form)은 disabled이거나 name이 없는 컨트롤과 체크하지 않은 체크박스를 빼고, 화면에 보이는지는 보지 않습니다. 만든 때의 값을 담습니다. JSON.stringify하면 {}이고, Object.fromEntries는 같은 이름의 마지막 값만 남깁니다.',
  category: 'browser',
  order: 373,
  tags: [
    'FormData',
    'form',
    'disabled',
    'name',
    'fieldset',
    'submitter',
    '체크박스',
    'File',
    '폼 데이터',
  ],
  goals: [
    '폼의 컨트롤 가운데 어떤 것이 항목이 되는지 예측할 수 있다.',
    'fieldset이 disabled일 때 빠지는 컨트롤을 구분할 수 있다.',
    '누른 제출 버튼의 이름과 값을 항목에 넣을 수 있다.',
    'FormData를 만든 뒤에 입력칸을 바꿨을 때의 결과를 예측할 수 있다.',
    '같은 이름의 여러 값과 File을 잃지 않고 꺼낼 수 있다.',
  ],
  prerequisites: [
    { label: 'HTML 어트리뷰트와 DOM 프로퍼티', slug: 'html-attribute-dom-property' },
    { label: 'form 컨트롤의 이름 접근', slug: 'form-named-access' },
    { label: '이터러블과 for...of', slug: 'iterable-for-of' },
  ],
  related: [
    'html-attribute-dom-property',
    'form-named-access',
    'iterable-for-of',
    'prevent-default-stop-propagation',
    'json',
    'url-search-params',
    'error-handling',
  ],
  examples: [
    {
      id: 'pick',
      file: 'pick.html',
      runtime: 'browser',
      expectedOutput: ['title=제목 memo=메모 news=on', 'null false on'],
    },
    {
      id: 'submitter',
      file: 'submitter.html',
      runtime: 'browser',
      expectedOutput: ['q=책', 'q=책 act=save', 'TypeError'],
    },
    {
      id: 'fieldset',
      file: 'fieldset.html',
      runtime: 'browser',
      expectedOutput: ['false true', 'same who', 'same addr who'],
    },
    {
      id: 'snapshot',
      file: 'snapshot.html',
      runtime: 'browser',
      expectedOutput: ['처음 바꿈 처음', '사본 바꿈'],
    },
    {
      id: 'same-name',
      file: 'same-name.html',
      runtime: 'browser',
      expectedOutput: ['js ["js","css"]', '{} {"tag":"css"}'],
    },
    {
      id: 'values',
      file: 'values.html',
      runtime: 'browser',
      expectedOutput: ['["1","1,2","null"]', 'true blob 2'],
    },
  ],
  simplifications: [
    '예제와 확인용 코드의 결과는 Chromium 156과 Chrome 159에서 실행한 값이고, 설명의 근거는 2026-12-24에 받은 WHATWG HTML·XHR 표준입니다. 다른 브라우저는 확인하지 않았습니다.',
    'fetch로 보내기와 multipart 형식, form을 실제로 제출하는 과정, formdata 이벤트, image button의 좌표, dirname과 _charset_, form-associated 사용자 정의 요소, 짝 없는 서로게이트와 줄바꿈의 정규화, 순회하면서 항목을 바꾸는 경우, required 같은 제약 검증은 다루지 않습니다.',
    'datalist 안의 입력을 표준은 항목에 넣지 않지만 Chromium 156과 Chrome 159는 넣었습니다. 컨트롤 표에는 이 경우를 두지 않았습니다.',
    '제출을 취소하는 preventDefault는 기본 동작과 전파 막기 개념에서, JSON.stringify의 규칙은 JSON 개념에서, URLSearchParams의 규칙은 URLSearchParams 개념에서, try...catch는 try/catch/finally 개념에서 다룹니다.',
    'FormData, File, Blob, console은 ECMAScript가 아니라 호스트(브라우저)가 제공하는 API이며, 책 범위 밖의 주제입니다.',
  ],
  references: [
    {
      label: 'WHATWG HTML — Constructing the entry list',
      url: `${FORM}#constructing-the-form-data-set`,
    },
    { label: 'WHATWG HTML — disabled인 컨트롤', url: `${FORM}#concept-fe-disabled` },
    { label: 'WHATWG HTML — create an entry', url: `${FORM}#create-an-entry` },
    { label: 'WHATWG XHR — Interface FormData', url: `${XHR}#interface-formdata` },
    { label: 'WHATWG XHR — FormData 생성자', url: `${XHR}#dom-formdata` },
    { label: 'MDN — FormData', url: `${MDN}API/FormData` },
    { label: 'MDN — FormData() 생성자', url: `${MDN}API/FormData/FormData` },
    { label: 'MDN — fieldset 요소', url: `${MDN}HTML/Reference/Elements/fieldset` },
  ],
  reviewedAt: '2026-12-24',
} satisfies ConceptMeta
