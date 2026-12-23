# 추가 게시글 로드맵 14 (정규식 단어 경계, template, 사용자 정의 요소, URLSearchParams, localStorage)

- 상태: 승인
- 작성일: 2026-12-22
- 기준: `main` @ `f266f1c`

## 배경

- 추가 게시글 로드맵 13은 2026-12-22 완료했습니다(함수의 toString `c15b74e`, 이터레이터 헬퍼 `12d5800`, groupBy `9f63fcc`, Set 집합 메서드 `f34d50c`, innerText `f266f1c`).
- 사용자 요청으로 다음 후보를 추천했습니다(2026-12-22). 추천 방법은 다음과 같습니다.
  - 이전 로드맵(1~13)의 보류·제외 기록을 먼저 대조했습니다.
  - 모든 `meta.ts`의 "다루지 않습니다" 문장을 모으고, 후보마다 `app/concepts` 전체의 본문·예제·`meta.ts`를 검색했습니다. 걸린 페이지는 해당 절을 읽어 남은 범위를 판정했습니다.
  - 핵심 동작은 Node 24.23(1번)과 Playwright Chromium 156.0.8078.4(2~5번)에서 실행해 확인했습니다.
- 진행 방식은 이전 로드맵과 같습니다. 개념 하나씩 `계획 → 구현 → 리뷰 → 커밋`으로 진행하고, 다음에 쓸 개념은 매번 사용자에게 확인합니다.
- 번호는 order(학습 순서) 순입니다.

| # | 후보 | 이미 있는 서술 | 남은 범위 |
| - | - | - | - |
| 1 | 정규식 단어 경계 | `regexp-lookaround` meta가 "`\b`·`\B` 같은 다른 위치 조건의 상세"를 미뤘다. `\p{…}`는 어디에도 없다. `regexp-capture-groups`는 `\w`·`\d`를 예제에만 쓴다 | `\b`가 보는 단어 문자의 집합(영문자·숫자·밑줄), 한글 옆에서 경계가 생기지 않는 이유, `u` 플래그만으로는 달라지지 않는 것, `\p{…}`와 전방·후방 탐색으로 직접 경계를 쓰는 방법 |
| 2 | template 요소 | `dom-manipulation` meta가 "template에서는 innerHTML 대입이 template contents를 바꾼다"만 밝히고 미뤘다 | 파서가 자식을 content에 넣는 것, content의 노드 문서가 다른 것, 스크립트가 복제해 넣을 때 실행되는 것, `append`는 content가 아니라 자식에 넣는 것, `<tr>` 파싱 |
| 3 | 사용자 정의 요소 | 없음 | 등록 전 `new`의 TypeError, 업그레이드, 생성자·connectedCallback·attributeChangedCallback의 시점, 파서가 만들 때 자식이 아직 없는 것 |
| 4 | URLSearchParams | `global-object`의 예제 9가 `encodeURI`·`encodeURIComponent`만 다룬다 | application/x-www-form-urlencoded 파싱과 직렬화의 `+`, `%20`이 `+`로 바뀌는 것, 같은 이름의 여러 값, 잘못된 퍼센트 인코딩의 처리 |
| 5 | localStorage | 없음 | 값이 문자열로 바뀌는 것, storage 이벤트가 값을 바꾼 창의 Storage 객체에는 오지 않는 것, 같은 값을 다시 넣을 때, 프로퍼티 접근과 `getItem`의 차이 |

## 개념 목록 (안)

| # | 개념 (가제) | 책 범위 | 핵심 오해 포인트 (실행으로 확인한 결과) | 런타임 | order (안) | 상태 |
| - | - | - | - | - | - | - |
| 1 | 정규식 단어 경계: `/\b한글\b/`는 왜 '한글 공부'에서 매치되지 않을까 | 31장 RegExp(+ 책 범위 밖 유니코드 프로퍼티) | `/\bcat\b/.test('cat food')`는 true, `/\b한글\b/.test('한글 공부')`는 `u`를 붙여도 false, `/\B한글\B/.test('한글')`은 true, `'한글a'.search(/\b/)`는 2 | ecmascript | 297 (`regexp-lookaround` 296과 `symbol` 300 사이) | 완료 (제목은 "매치하지 않을까") |
| 2 | template 요소: template 안의 요소는 왜 querySelector로 찾을 수 없을까 | 39장 DOM(+ 책 범위 밖) | `document.querySelectorAll('.x').length` 0, `t.childNodes.length` 0, `t.content`에서는 1. 복제해 넣으면 스크립트 실행 | browser | 378 (`dom-manipulation` 377과 `realm` 379 사이) | 완료 (제목은 "template 안에 적은 요소는 왜 document.querySelector로") |
| 3 | 사용자 정의 요소: HTMLElement를 상속한 클래스는 왜 new하면 TypeError일까 | 책 범위 밖(25장 클래스, 39장 DOM 전제) | 등록 전 `new P()`는 TypeError, 등록하면 이미 있는 요소가 업그레이드되고 같은 객체로 남음. 파서가 만들 때 connectedCallback의 textContent는 `""` | browser | 395 (`prevent-default-stop-propagation` 390과 `timers` 400 사이) | 완료 (제목은 "왜 등록하기 전에 new하면") |
| 4 | URLSearchParams: `q=a+b`를 읽으면 왜 '+'가 공백이 될까 | 책 범위 밖(21장 URI 함수, 43장 Ajax 전제) | `get('q')`는 `'a b'`, `decodeURIComponent('a+b')`는 `'a+b'`. `?q=a%20b`에 append하면 `?q=a+b&r=1` | browser | 447 (`abort-controller` 446과 `generator` 450 사이) | 완료 |
| 5 | localStorage: 값을 바꾼 창에는 왜 storage 이벤트가 오지 않을까 | 책 범위 밖 | 바꾼 창 0회, 같은 출처 iframe에는 도착. `setItem('n', false)` 뒤 `typeof getItem('n')`은 string이고 조건문에서 참. 같은 값을 다시 넣으면 이벤트 없음 | browser | 448 (4번 뒤) | 완료 |

## 결정 (2026-12-22, 사용자 확정)

- 목록 5개와 순서를 추천대로 확정했다.
- 책 범위를 넘는 내용은 로드맵 13과 같이 `meta.simplifications`나 본문에 밝힌다.
- 세부 범위는 개념별 계획 때 정한다.

## 보류·제외

- 코드로 `input.value`를 바꾸면 input·change 이벤트가 일어나지 않음(0회 확인): `prevent-default-stop-propagation`이 `click()`의 input·change를 다뤄 남은 내용이 적다. 예비 후보(교체 1순위).
- `using` 선언: ES2026판에 없고 현재 초안에만 있다. Node 22.23에서 SyntaxError, 24.23에서 실행된다. 판에 들어가면 다시 판정.
- `querySelector`의 선택자가 문서 전체 기준인 것: `live-html-collection` 예제 9가 다룬다. 제외.
- 매개변수 기본값에서 난 오류(async 함수·제너레이터): `async-await` 예제 4, `generator` 예제 10이 다룬다. 제외.
- with 문, `Symbol.toStringTag`, `Promise.withResolvers`·`Promise.try`: 예비 후보.
- WeakRef, Shadow DOM, Trusted Types, Intl, 논리 대입, eval, delete의 실패, 숫자 비트 배치·DataView, 꼬리 호출 등: 이전 로드맵과 같은 이유로 보류·제외.

## 진행 기록

- 2026-12-22: 로드맵 14 확정. 다음은 1번 정규식 단어 경계의 계획.
- 2026-12-22: 1번 정규식 단어 경계 완료(계획: `regexp-word-boundary.md`). 백스페이스 함정(`[\b]`, 문자열의 `'\b'`)을 범위에 더했다. 다음은 2번 template 요소(시작 전 사용자 확인).
- 2026-12-23: 2번 template 요소 완료(계획: `template-element.md`). `innerHTML`로 채운 script, img·`onclick`·클릭 리스너의 조건 차이, `cloneNode`와 `importNode`의 차이를 범위에 더했다. 다음은 3번 사용자 정의 요소(시작 전 사용자 확인).
- 2026-12-23: 3번 사용자 정의 요소 완료(계획: `custom-elements.md`). 요소를 옮길 때의 콜백, 생성자에서 자식을 넣을 때의 결과 검사, template 안의 사용자 정의 요소를 범위에 더했다. 다음은 4번 URLSearchParams(시작 전 사용자 확인).
- 2026-12-23: 4번 URLSearchParams 완료(계획: `url-search-params.md`). 문자열로 이어 붙일 때 값이 깨지는 것, 주소 전체나 `URL` 객체를 넘기는 경우, URL과 이어진 것과 따로 만든 것의 차이를 범위에 더했다. 다음은 5번 localStorage(시작 전 사용자 확인).
- 2026-12-23: 5번 localStorage 완료(계획: `local-storage.md`). iframe의 `localStorage`로 바꾸는 경우, 이벤트를 받는 시점과 이벤트 루프, 저장 실패, `sessionStorage`와의 차이, `storageArea`와 `key(i)`를 범위에 더했다. 로드맵 14를 모두 마쳤다. 다음 범위는 사용자에게 확인한다.
