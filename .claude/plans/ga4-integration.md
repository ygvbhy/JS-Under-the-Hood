# GA4 연동 구현 계획

- 상태: 완료
- 작성일: 2026-12-08
- 기준: `main` @ `fd8568e`

## 0. 요약

- 목적: Production 배포에서만 GA4를 불러오고, SPA 이동 시 페이지 조회를 중복이나 누락 없이 수집한다
- 범위: `app/lib/site.ts`(측정 ID 상수), `app/root.tsx`(공식 스니펫 + 경로 변경 시 page_view), `app/routes/about.tsx`(방문 통계 안내), README·AGENTS.md 배포 설명 / 개념 페이지·시뮬레이터·라우트 구조는 바꾸지 않는다
- 위험: GA 관리 화면의 "브라우저 기록 이벤트 기반 페이지 변경"을 끄지 않으면 이동마다 page_view가 2건 집계된다
- 복잡도: 중간 · Consensus: 생략 (추가 로직이 effect 1개·약 10줄이고, 수집 요청을 차단한 실측으로 동작을 확인한다)
- 미확정: 2건

## 1. 요구사항

- 요구사항
  - 현재 스택(Vite + React Router 8 프리렌더)에 맞는 공식 GA4 스니펫으로 연동한다.
  - 측정 ID는 환경변수 `VITE_GA_ID`로만 받는다. 하드코딩하지 않는다. (사용자 결정 2026-12-08: Vercel 변수 이름을 `NEXT_PUBLIC_GA_ID`에서 `VITE_GA_ID`로 바꾼다)
  - 환경변수가 있는 Production 빌드에서만 활성화한다. 없으면 스크립트를 아예 넣지 않는다.
  - SPA 이동 시 페이지 조회가 빠지거나 두 번 전송되지 않게 한다.
  - 렌더링 성능 영향을 줄인다(비동기 로드, 번들에 라이브러리를 추가하지 않는다).
  - 나중에 커스텀 이벤트를 붙일 수 있게 전역 `gtag`를 정의해 둔다. 이번에는 커스텀 이벤트를 구현하지 않는다.
  - 개인정보 안내: `/about`에 "방문 통계" 절을 추가한다. 동의 배너는 넣지 않는다. (사용자 결정 2026-12-08)
- 유지해야 하는 기존 동작
  - 환경변수가 없는 빌드(로컬, Preview, 테스트, e2e)의 HTML은 지금과 같다.
  - 프리렌더 HTML과 첫 클라이언트 렌더가 같다(AGENTS.md 하이드레이션 규칙).
  - JS 없이도 본문을 읽을 수 있다.
- 제외 범위
  - 커스텀 이벤트, 동의 배너, Consent Mode, 이벤트 헬퍼·래퍼 추상화.
  - 쿼리(`?q=`·`?view=`)나 해시만 바뀌는 경우의 page_view(같은 페이지 안의 상태 변경으로 본다).

## 2. 사실과 추정

### 사실 (코드·문서에서 확인)

- 프레임워크: React Router 8.5.0 Framework mode, Vite 8.3.4, React 19.3.1 — `package.json`. `ssr: false` + 모든 경로 프리렌더 — `react-router.config.ts:4-5`.
- 모든 페이지가 공유하는 HTML 셸은 `Layout` — `app/root.tsx:12-38`. `<head>`에 charset·viewport meta, `<Meta />`, `<Links />`가 있다.
- Vite는 `VITE_` 접두사 변수만 `import.meta.env`로 노출한다. 지금 쓰는 패턴: `import.meta.env.VITE_SITE_URL` — `app/lib/site.ts:7-9`. `tsconfig.json:17`의 `vite/client` 타입에 인덱스 시그니처가 있어 새 `VITE_` 변수도 타입 선언 없이 쓴다(`VITE_SITE_URL`도 별도 선언이 없다).
- 커밋된 `.env`에는 `VITE_SITE_URL`만 있다 — `.env:3`. GA 변수는 넣지 않는다(Production에서만 켜기 위해).
- `vercel.json`에 CSP 헤더가 없다 — 외부 스크립트 도메인 허용 설정은 필요 없다. `Referrer-Policy: strict-origin-when-cross-origin`은 그대로 둔다.
- 앱 코드에 `pushState`/`replaceState`를 직접 부르는 곳이 없다(`app/concepts/dom-manipulation/scenarios.ts`는 예제 문자열). 주소 변경은 React Router가 한다. 단 홈은 검색 입력·보기 전환 때 `setParams(..., { replace: true })`로 `?q=`·`?view=`를 바꾼다 — `app/routes/home.tsx:45-56`, `:59-69`.
- 커스텀 `entry.client`가 없어 React Router 기본 엔트리를 쓴다. 루트 `App`은 모든 라우트(`/404` 포함)의 부모로 렌더된다 — `app/root.tsx` `App`.
- 실측(2026-12-08, 수집 요청 전부 차단): 기록 이벤트가 켜진 컨테이너에서는 링크 이동·뒤로 가기 1회당 page_view 1건, URL이 같은 replaceState 0건, 2초 간격으로 친 검색어는 글자마다 1건(`?q=a`·`?q=ab`·`?q=abc`), 보기 전환도 추가 집계. 가짜 ID(`G-TEST123`) 컨테이너는 향상된 측정 설정이 없어 첫 로드 page_view만 보낸다(관리 화면에서 기록 이벤트를 끈 상태와 같다).
- 구글 공식 문서(2026-12-08 원문 직접 확인)
  - tag-platform/gtagjs/install: 현재 기본 스니펫은 `<script async src="https://www.googletagmanager.com/gtm.js?id=TAG_ID">` + `window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());`. "The gtag('config') command is deprecated"이며 설정은 Google Tag Manager UI나 `gtag('set')`으로 한다. 스니펫은 `<head>` 바로 뒤에 둔다.
  - ga4/single-page-applications: History API를 쓰는 SPA는 향상된 측정의 "Page changes based on browser history events"를 켜는 방법을 "recommended"로 둔다.
  - 향상된 측정(support 9216061): 이 옵션은 pushState, popState, replaceState를 감지한다.

### 추정

- 새 스니펫(`gtm.js`, config 없음)에서도 `gtag('event', 'page_view', {...})`가 태그의 대상으로 전송된다. — 근거: 스니펫이 같은 `dataLayer` 명령 큐를 쓴다. 작업 순서 6에서 `G-TEST123` 빌드로 수집 요청을 세어 확인한다.
- effect 시점의 `document.title`은 이동한 페이지 제목이다. — 근거: `<Meta />`의 `<title>`은 커밋 때 바뀌고 `useEffect`는 커밋 뒤에 실행된다. 작업 순서 6에서 요청의 `dt`로 확인한다.

## 3. 구현 전략

- 공식 스니펫 두 줄을 `Layout`의 `<head>` 맨 앞(charset·viewport 다음)에 조건부로 그린다. 측정 ID는 프리렌더 시점에 정해지는 빌드 상수라서 프리렌더 HTML과 첫 클라이언트 렌더가 같다(하이드레이션 규칙 충족, `useHydrated` 불필요).
- 활성 조건: `import.meta.env.PROD && import.meta.env.VITE_GA_ID`. 변수가 Vercel Production에만 있으므로 Production 배포에서만 켜진다. `PROD` 조건은 `npm run dev`에서 누군가 변수를 넣어도 켜지지 않게 한다.
- 측정 ID는 `src` URL에만 들어가고 `encodeURIComponent`로 감싼다. 인라인 스크립트에는 ID가 들어가지 않으므로 문자열 삽입 위험이 없다.
- 첫 로드의 page_view는 GA4 태그가 보낸다. 그 뒤로는 루트 `App`에서 `useLocation().pathname`이 바뀔 때만 `gtag('event', 'page_view', { page_location: location.href, page_title: document.title })`를 보낸다. 첫 effect 실행은 건너뛴다(첫 로드와 중복 방지). 쿼리·해시만 바뀌면 pathname이 같아 보내지 않는다.
- GA 관리 화면의 "브라우저 기록 이벤트 기반 페이지 변경"은 끈다(사용자). 켜 두면 경로 이동마다 2건, 검색 입력마다 추가 집계된다.
- 처음에는 기록 이벤트에 맡기는 방식(구글 SPA 문서 권장)을 골랐으나, 리뷰 실측에서 홈 검색의 `?q=` 갱신이 page_view로 집계돼 요구사항(중복 수집 방지)을 못 지켜 바꿨다(사용자 결정 2026-12-08).
- 커스텀 이벤트 확장: 스니펫이 전역 `gtag`를 정의하므로 나중에 `window.gtag('event', ...)`로 붙일 수 있다. 래퍼는 지금 만들지 않는다.
- 버린 대안
  - `react-ga4` 등 라이브러리: 스니펫 두 줄을 위해 의존성을 추가할 이유가 없다(AGENTS.md 의존성 규칙).
  - 기록 이벤트에 맡기기: 쿼리 갱신까지 page_view로 집계된다(위 실측). 관리 화면에 쿼리 변경만 제외하는 옵션은 없다.
  - 홈 검색이 URL을 갱신하지 않게 바꾸기: 검색어 공유·뒤로 가기 복원 같은 기존 동작이 바뀐다.
  - 기존 `gtag/js` + `gtag('config')`: 사용자가 현재 공식 스니펫을 골랐다.
  - `envPrefix`에 `NEXT_PUBLIC_` 추가: 사용자가 변수 이름 변경을 골랐다.

## 4. 변경 파일

- 수정 `app/lib/site.ts`: `GA_ID` 상수 추가(사이트 설정 상수가 모인 곳, `SITE_URL`과 같은 패턴).
- 수정 `app/root.tsx`: `<head>`에 조건부 스니펫, `App`에 경로 변경 page_view effect, 전역 `Window.gtag` 타입 선언.
- 수정 `app/routes/about.tsx`: "방문 통계" 절 추가.
- 수정 `README.md`(배포 환경변수 안내 55행 근처), `AGENTS.md`(배포 절): `VITE_GA_ID` 설명 한 줄씩.
- 변경하지 않음: `.env`(GA 변수를 넣으면 모든 빌드에서 켜진다), `vite.config.ts`, `vercel.json`, 개념 폴더, 테스트 파일(변수가 없는 빌드의 결과는 그대로라 기존 테스트가 회귀를 잡는다).

## 5. 위험 요소

- 하이드레이션: React 19는 `async` + `src` 스크립트를 리소스로 다루고, 인라인 스크립트는 일반 요소로 하이드레이션한다. 불일치가 나면 콘솔에 오류가 뜬다 → 작업 순서 4에서 실제 ID 빌드로 콘솔 확인.
- 스크립트 중복: 모든 페이지가 `Layout` 하나를 쓰므로 한 번만 그려진다. 클라이언트 이동은 `<head>`를 다시 만들지 않는다 → 작업 순서 3·4에서 HTML과 DOM의 스크립트 개수 확인.
- 페이지 조회 중복·누락: GA 관리 화면의 향상된 측정 설정에 달려 있다 → 미확정 1, 작업 순서 4에서 이동마다 `page_view` 수 확인.
- 로컬 검증 데이터가 실제 GA 속성에 섞인다 → 검증은 짧게 하고, 필요하면 사용자가 GA에서 내부 트래픽 필터로 거른다.
- 소개 페이지 문구가 사실과 다를 수 있다 → 작업 순서 2에서 Google 공식 문서로 확인한 내용만 쓴다. 법률 자문이 아니므로 "법적 요건을 충족한다"고 쓰지 않는다.
- Preview·로컬에서 GA가 켜지는 경우: 변수가 Vercel Production에만 있을 때만 막힌다 → 미확정 2.

## 6. 검증 방법

- 정적: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build && npm run e2e`(공통 코드 변경이라 전체 e2e).
- 변수 없음: 기본 `npm run build` 뒤 `grep -rl "googletagmanager" build/client`가 아무것도 찾지 않는다.
- 변수 있음(가짜 ID): `VITE_GA_ID=G-TEST123 npm run build` 뒤 `build/client/index.html`, `about/index.html`, 개념 페이지 하나, `404.html`에서 `gtm.js?id=G-TEST123`와 `gtag('js'`가 각각 정확히 1번 나온다. 검증 후 기본 빌드로 되돌린다.
- 브라우저(실제 ID, 사용자가 측정 ID를 알려 줄 때): `VITE_GA_ID=<ID> npm run build && npm run start` 후 내장 브라우저에서
  1. 홈 첫 로드 → `read_console_messages`에 하이드레이션 오류 없음, `document.querySelectorAll('script[src*="googletagmanager"]').length === 1`, `typeof window.gtag === 'function'`.
  2. 네트워크에서 `/g/collect` 요청 중 `en=page_view`가 1건.
  3. 개념 페이지로 링크 이동 → `page_view` 1건 추가(누적 2), 스크립트 개수 여전히 1, 요청의 `dl`이 새 주소.
  4. 뒤로 가기 → `page_view` 1건 추가(누적 3).
  5. 각 요청의 `dt`(제목)가 이동한 페이지 제목인지 기록한다(추정 3).

## 7. 미확정 사항

- [미확정] GA 관리 화면 → 데이터 스트림 → 향상된 측정 → 페이지 조회 → 고급 설정에서 "브라우저 기록 이벤트 기반 페이지 변경"을 끄는 작업(사용자). 켜져 있으면 이동마다 2건 집계된다. 배포 후 GA 실시간 보고서나 DebugView로 이동 1회당 page_view 1건인지 확인한다.
- [미확정] Vercel에서 변수 이름을 `VITE_GA_ID`로 바꾸고 Production에만 두는 작업(사용자). 이름을 바꾼 뒤 재배포해야 빌드에 들어간다. 실제 측정 ID 브라우저 검증을 할지(측정 ID는 공개되는 값이지만 로컬 트래픽이 집계된다)는 작업 순서 4에서 사용자에게 묻는다.

## 8. 작업 순서

### 1. 측정 ID 상수와 스니펫

- 대상: `app/lib/site.ts`, `app/root.tsx`
- 현재: `site.ts`는 `SITE_NAME`·`SITE_DESCRIPTION`·`SITE_URL`만 내보낸다. `Layout`의 `<head>`에 외부 스크립트가 없다.
- 변경:
  - `site.ts`: `export const GA_ID = import.meta.env.PROD ? import.meta.env.VITE_GA_ID : undefined` 와 한 줄 주석(Vercel Production 환경변수에만 있어 그 빌드에서만 켜진다).
  - `root.tsx`: `<meta name="viewport" …/>` 바로 다음에
    ```tsx
    {GA_ID && (
      <>
        <script async src={`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GA_ID)}`} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());",
          }}
        />
      </>
    )}
    ```
- 이유: 공식 스니펫 그대로, 빌드 상수로만 켜고 끈다.
- 주의사항: 빈 문자열(`VITE_GA_ID=`)은 falsy라 꺼진다. 인라인 스크립트 문자열은 공식 스니펫과 같은 동작이어야 한다(`gtag`는 전역 함수 선언). `Layout`의 다른 마크업은 건드리지 않는다.
- 완료 조건: `npm run typecheck`, `npm run lint` 통과. 기본 `npm run build` 뒤 `grep -rl googletagmanager build/client` 결과 없음. `VITE_GA_ID=G-TEST123 npm run build` 뒤 `grep -c "gtm.js?id=G-TEST123" build/client/index.html build/client/about/index.html build/client/404.html`이 각각 1, 개념 페이지 1개도 1.

### 2. 소개 페이지 "방문 통계" 절

- 대상: `app/routes/about.tsx`
- 현재: 프로젝트 소개, 사용 방법, 정확성과 단순화 정책 세 절.
- 변경: 마지막에 `<section aria-labelledby="about-analytics">` + `<h2 id="about-analytics">방문 통계</h2>`(기존 절과 같은 클래스). 내용은 3~4문장:
  - 사이트 개선을 위해 Google Analytics 4로 방문 통계(방문한 페이지, 유입 경로, 기기·브라우저 종류 등)를 수집하며 이 과정에서 Google이 쿠키를 사용한다.
  - 이 사이트는 이름·이메일 같은 정보를 직접 받지 않는다.
  - 거부 방법: 브라우저에서 쿠키를 차단하거나 Google 애널리틱스 차단 부가기능을 쓴다(공식 링크).
  - Google의 데이터 처리 방식은 Google 정책 페이지 링크로 안내한다.
- 이유: 쿠키로 정보를 수집한다는 사실과 거부 방법을 이용자에게 알린다(사용자 결정).
- 주의사항: 수집 항목·링크 URL은 작성 전에 Google 공식 페이지(애널리틱스 차단 부가기능 페이지, "Google이 Google 서비스를 사용하는 사이트나 앱의 정보를 사용하는 방법" 정책 페이지, GA4 데이터 수집 안내)에서 확인한 것만 쓴다. IP 처리 같은 세부 사항은 확인하지 못하면 쓰지 않는다. 외부 링크는 기존 사이트 링크 스타일(`text-accent underline underline-offset-4`)을 따른다.
- 완료 조건: `npm run dev`로 `/about`에 새 절이 보이고 링크가 열린다. 전체 e2e의 `/about` a11y·responsive 케이스 통과(작업 순서 5).

### 3. 배포 문서

- 대상: `README.md` 배포 환경변수 단계, `AGENTS.md` 배포 절
- 변경: "`VITE_GA_ID`(GA4 측정 ID)를 Production 환경변수에만 설정하면 그 빌드에서만 GA4 스니펫이 들어간다. `.env`에는 넣지 않는다." 한 줄씩.
- 완료 조건: `npm run format:check` 통과.

### 4. 실제 측정 ID 브라우저 검증

- 대상: 빌드 결과(코드 변경 없음)
- 변경: 사용자에게 측정 ID와 진행 여부를 묻고, 동의하면 6절 "브라우저" 시나리오를 실행한다. 거절하면 가짜 ID로 1번(스크립트 개수·`gtag` 정의·콘솔 오류)만 확인하고, page_view 확인은 배포 후 GA DebugView로 하도록 보고에 남긴다.
- 완료 조건: 6절 1~4단계의 수치가 기대값과 같다. 5단계 결과를 계획의 "구현 진행"에 기록한다. 끝나면 기본 `npm run build`로 되돌린다.

### 5. 전체 검증

- 완료 조건: `npm run lint && npm run format:check && npm run typecheck && npm test && npm run test:build && npm run e2e` 모두 통과.

### 6. 경로 변경 page_view (리뷰 High 수정)

- 대상: `app/root.tsx`(`App`), `README.md`·`AGENTS.md`의 GA4 줄
- 현재: `App`은 `<Outlet />`만 그린다. 문서는 "기록 이벤트 옵션을 켜 둔다"고 적혀 있다.
- 변경:
  - `App`:
    ```tsx
    export default function App() {
      const { pathname } = useLocation()
      const isFirstPath = useRef(true)
      useEffect(() => {
        // 첫 로드의 page_view는 GA4 태그가 보낸다. 이후 경로가 바뀔 때만 보낸다(?q=·?view= 같은 쿼리 변경은 같은 페이지로 본다).
        if (isFirstPath.current) {
          isFirstPath.current = false
          return
        }
        window.gtag?.('event', 'page_view', { page_location: location.href, page_title: document.title })
      }, [pathname])
      return <Outlet />
    }
    ```
  - 같은 파일에 `declare global { interface Window { gtag?: (...args: unknown[]) => void } }`.
  - README·AGENTS.md: "기록 이벤트 옵션을 켜 둔다"를 "끈다(켜 두면 이동마다 2건)"로, AGENTS.md의 "라우트 감지 코드를 두지 않는다"를 "`App`이 pathname 변경 때만 page_view를 보낸다"로 고친다.
- 이유: 쿼리 변경을 page_view에서 빼면서 경로 이동은 1건씩 집계한다.
- 주의사항: GA가 없는 빌드에서는 `window.gtag`가 없어 아무것도 하지 않는다(옵셔널 호출). StrictMode는 dev에서만 effect를 두 번 실행하고 dev에서는 GA가 꺼져 있다. 새 커스텀 훅·래퍼를 만들지 않는다.
- 완료 조건:
  - typecheck·lint 통과.
  - `VITE_GA_ID=G-TEST123` 빌드(기록 이벤트 없는 컨테이너 = 관리 화면에서 끈 상태)를 수집 요청 차단 상태로 Playwright 실행: 홈 로드 1 → 개념 링크 +1 → 뒤로 +1 → 검색 "abc"를 2초 간격 입력 +0 → 보기 전환 +0 → /about 링크 +1 → 이탈 후 총 page_view 4건. 각 요청의 `dl`·`dt`가 이동한 페이지의 주소·제목. 콘솔 오류 0.
  - 기본 빌드로 되돌린 뒤 `grep -rl googletagmanager build/client` 0개.

## 변경 이력

- 2026-12-08 (리뷰 지적, 사용자 결정): page_view 수집을 향상된 측정 기록 이벤트에서 `App`의 pathname 변경 시 수동 전송으로 바꿨다. 관리 화면 기록 이벤트는 끈다 — 영향 단계 3(문서 문구), 6(신규)
- 2026-12-08 (완료 조건 보정): 6단계 실측 조건 "이탈 후 총 page_view 4건"을 "헤더 홈 링크 이동을 추가해 `dataLayer` 호출 4건·전송 5건"으로 바꿨다. 근거: GA가 이벤트를 묶어 보내고, 수집 요청을 차단한 환경에서는 about:blank 이탈 때 마지막 묶음이 잡히지 않았다(`dataLayer`에는 /about 호출이 있음) — 영향 단계 6

## 구현 진행

- baseline (2026-12-08, `fd8568e`): lint·format:check·typecheck 통과 / `npm test` 218 파일·8669 테스트 통과 / `test:build` 804 통과(빌드 경고는 기존 chunk size 안내뿐) / e2e 1033 통과·3 skipped
- 소개 페이지 문구 근거(2026-12-08 원문 확인): GA4 기본 수집 항목·`_ga` 1st-party 쿠키 — support.google.com/analytics/answer/11593727 / 페이지 URL·IP가 Google에 전송 — policies.google.com/technologies/partner-sites?hl=ko / 차단 부가 기능(Chrome·Safari·Firefox·Microsoft Edge) — tools.google.com/dlpage/gaoptout?hl=ko. 쿠키 차단이 수집을 막는지는 확인하지 못해 거부 방법은 차단 부가 기능만 쓴다(계획 2단계의 "쿠키 차단" 문구 제외).
- [x] 1. 측정 ID 상수와 스니펫 — typecheck·lint 통과. 기본 빌드 `grep -rl googletagmanager build/client` 0개. `VITE_GA_ID=G-TEST123` 빌드: HTML 108개 모두 `gtm.js?id=G-TEST123` 1회·`gtag('js'` 1회(index·about·404·concepts/optional-chaining 개별 확인). React 19가 `<head>`를 재배치해 `async` 스크립트는 viewport 다음, 인라인 스크립트는 modulepreload 링크 뒤에 그려진다. 스니펫이 `dataLayer || []`라 실행 순서와 무관하다.
- [x] 2. 소개 페이지 "방문 통계" 절 — `app/routes/about.tsx` 마지막 절, 위 근거 문구만 사용
- [x] 3. 배포 문서 — README 배포 3단계, AGENTS.md 배포 절에 `VITE_GA_ID` 한 줄씩. prettier 통과
- [~] 4. 브라우저 검증 — 가짜 ID 빌드를 Playwright Chromium으로 확인(홈 → 개념 링크 이동 → 뒤로 → /about): 콘솔 오류·하이드레이션 경고 0, `googletagmanager` 스크립트 1개·인라인 1개 유지, `typeof gtag === 'function'`, 첫 로드 `/g/collect` `en=page_view` 1건(`dt`=홈 제목). 이동 뒤 page_view 0건 — 가짜 ID의 gtm.js에는 향상된 측정 설정이 없어(설정 키 `vtp_trackingId` 등 기본값뿐) 예상된 결과. 실제 ID의 이동 수집·중복 여부와 `dt` 시점(추정 2·3)은 사용자가 배포 후 확인(사용자 결정 2026-12-08).
- [x] 5. 전체 검증 — lint·format:check·typecheck 통과, test 8669·test:build 804·e2e 1033 통과(3 skipped), baseline과 같음
- 리뷰 1차: High 1 (사용자 결정 대기)
  - High: 홈 검색 입력·보기 전환이 `replaceState`로 `?q=`·`?view=`를 바꿀 때마다(`app/routes/home.tsx:59-69`, `:45-56`) 향상된 측정 기록 이벤트가 page_view를 추가로 보낸다. 실측(2026-12-08): 기록 이벤트가 켜진 공개 GA4 컨테이너(gtm.js)로 빌드하고 수집 요청은 전부 차단(route.abort, 외부 전송 없음). 링크 이동·뒤로 가기는 1회당 page_view 1건(중복 없음), URL이 같은 replaceState는 0건, 빠른 타이핑("scope" 5타)은 1건으로 합쳐졌으나 2초 간격 타이핑 "abc"는 `?q=a`·`?q=ab`·`?q=abc` 3건, 보기 전환도 추가 집계. 계획의 "코드가 page_view를 보내지 않으므로 중복이 없다" 판단이 URL 쿼리 갱신을 고려하지 못했다.
- [x] 6. 경로 변경 page_view — `app/root.tsx` `App` effect + `Window.gtag` 타입, README·AGENTS.md 문구 수정. typecheck·lint·prettier 통과. `G-TEST123` 빌드(기록 이벤트 없는 컨테이너)·수집 요청 차단 실측: 홈 로드 → 개념 링크 → 뒤로 → 검색 "abc" 2초 간격 → 보기 전환 → /about → 헤더 홈 링크. `dataLayer`의 page_view 호출은 경로 변경 4번에 4건(검색·보기 전환 0건), 전송된 page_view는 첫 로드 포함 5건이며 `dl`·`dt`가 각 페이지와 일치. 콘솔 오류는 차단한 수집 요청의 ERR_FAILED뿐. GA는 이벤트를 묶어 보내므로 /about 조회는 다음 전송 때 함께 나갔다(완료 조건의 "이탈 후 4건"은 about:blank 이탈 때 차단 환경에서 마지막 묶음이 잡히지 않아, 다음 이동을 추가해 확인하는 것으로 바꿨다).
- 전체 검증(6단계 후): lint·format:check·typecheck 통과, test 8669·test:build 804·e2e 1033 통과(3 skipped), 기본 빌드 GA 스크립트 0개
- 재리뷰(6단계 수정 범위): Critical/High 없음 → 리뷰 1차 High 해소
  - Low: `app/root.tsx` `App` — 라우트 오류로 루트 ErrorBoundary가 `App`을 대신 그렸다가 돌아오면 `App`이 다시 마운트되어 그 이동의 page_view를 첫 실행으로 보고 건너뛴다. 정적 사이트라 라우트 오류가 드물고 404는 일반 라우트라 해당하지 않는다.
  - 확인 필요: 실제 측정 ID로 이동 1회당 page_view 1건인지 배포 후 GA 실시간·DebugView에서 확인(관리 화면 기록 이벤트를 끈 뒤).

## 구현 결과

### 계획 대비 실제 구현

- 1~3단계는 계획대로 했다. 다만 소개 페이지의 거부 방법에서 "쿠키 차단"을 뺐다. 쿠키를 막으면 수집이 멈추는지 공식 문서로 확인하지 못했기 때문이다.
- 리뷰에서 홈 검색의 `?q=` 갱신이 page_view로 집계되는 것이 실측으로 확인됐다. 그래서 page_view 수집을 향상된 측정 기록 이벤트에서 `App`의 pathname 변경 시 수동 전송(6단계)으로 바꿨다(사용자 결정, 재승인).
- 6단계 실측 완료 조건을 보정했다(변경 이력 참고).
- React 19가 `<head>` 요소를 재배치해 인라인 스크립트가 modulepreload 뒤에 그려진다. 스니펫이 `dataLayer || []`라 그대로 두었다.

### 코드 리뷰

- High 1(검색 입력·보기 전환 때 page_view 추가 집계)은 6단계로 수정했고, 재리뷰에서 Critical/High는 없었다.
- Low 1(라우트 오류 화면을 거쳐 돌아올 때 page_view 1건 누락)은 보고만 하고 남겼다.

### 후속 작업

- [ ] (사용자) GA 관리 화면에서 향상된 측정 "브라우저 기록 이벤트 기반 페이지 변경" 끄기
- [ ] (사용자) 배포 후 Production 소스에 스니펫이 1회 있는지, Preview에는 없는지 확인
- [ ] (사용자) GA 실시간 보고서·DebugView로 이동 1회당 page_view 1건, 검색 입력·보기 전환은 0건인지 확인
- [ ] (선택) EU 방문자 대상 동의(Consent Mode) 필요 여부 검토

### 이해 확인

#### 설명할 수 있어야 하는 기술적 판단

- [Claude 판단] 리뷰 실측 방법 — 기록 이벤트가 켜진 다른 사이트의 공개 컨테이너(`gtm.js`)로 빌드하고, Playwright `route.abort()`로 수집 요청을 모두 막은 채 요청 URL만 셌다. 실제 측정 ID 없이도 GA 라이브러리의 동작을 볼 수 있고, 외부 속성에는 아무 데이터도 가지 않는다. 대안으로 사용자 측정 ID로 실제 전송하는 방법이 있었으나, 배포 후 확인하기로 한 사용자 결정에 맞춰 쓰지 않았다.
- [Claude 판단] 소개 페이지 문구 — 구글 공식 페이지에서 확인한 사실만 썼다: 기본 수집 항목(11593727), `_ga` 1st-party 쿠키, 페이지 URL 전송(partner-sites), 차단 부가 기능. 확인하지 못한 "쿠키 차단으로 거부"와 IP 처리 세부는 뺐다.
- [Claude 판단] 6단계 완료 조건 보정 — GA가 이벤트를 묶어 보내서, 차단 환경에서는 about:blank로 떠날 때 마지막 묶음이 잡히지 않았다. 그래서 다음 이동을 하나 더 넣고 `dataLayer` 호출 수와 전송 수를 따로 셌다.
- [무검토 승인] 활성 조건 `import.meta.env.PROD && VITE_GA_ID` — 변수가 Vercel Production에만 있는 것이 "Production에서만"을 보장한다. `PROD`는 dev 서버에서 켜지지 않게 하는 보조 조건이다. `vite build`는 Preview에서도 `PROD`가 true라 Preview 차단은 변수 유무가 맡는다.
- [무검토 승인] `App` effect가 첫 실행을 ref로 건너뛴다 — 첫 로드 page_view는 GA4 태그가 자동으로 보내기 때문이다. 건너뛰지 않으면 첫 페이지가 2건 집계된다.
- 쿼리 변경 제외 — 사용자 결정. 의존성을 `[pathname]`으로 두어 `?q=`·`?view=`·해시 변경은 page_view가 아니다.
- 현재 공식 스니펫(`gtm.js`, `gtag('config')` 없음)과 변수 이름 `VITE_GA_ID` — 사용자 결정.

#### 배경지식

- Vite는 `VITE_` 접두사 환경변수만 `import.meta.env`에 노출하고, 빌드할 때 값을 코드에 박아 넣는다. 프리렌더(서버 빌드)와 클라이언트 번들이 같은 값을 보므로 하이드레이션이 맞는다.
- GA 향상된 측정의 기록 이벤트 옵션은 pushState·popState·replaceState를 감지해 URL이 바뀌면 page_view를 보낸다. React Router의 `setSearchParams(..., { replace: true })`는 replaceState로 쿼리만 바꾸는데, 이것도 URL 변경이다.
- 실측 결과 GA는 짧은 간격의 replaceState를 한 건으로 합쳤지만, 간격이 벌어지면 각각 page_view로 보냈다. 또 이벤트를 묶어 늦게 보낸다.
- React 19는 `<head>` 안의 `title`·`meta`·`link`·`async` 스크립트를 리소스로 다뤄 앞쪽에 배치하고, 일반 인라인 스크립트는 뒤에 그린다.
- `useEffect`는 커밋 뒤에 실행되므로 그 시점의 `document.title`은 이동한 페이지 제목이다(실측 `dt`로 확인).

#### 확인 질문

1. 구글 SPA 문서가 권장하는 기록 이벤트 방식 대신 pathname 수동 전송을 쓴 이유는? 관리 화면 옵션을 켜 두면 무엇이 일어나는가?
   <details><summary>답</summary>홈 검색 입력과 보기 전환이 replaceState로 `?q=`·`?view=`를 바꾸고, 기록 이벤트는 이것도 page_view로 집계한다(실측: 2초 간격 "abc"가 3건). 관리 화면에 쿼리만 제외하는 옵션이 없다. 옵션을 켜 두면 기록 이벤트와 `App` effect가 둘 다 보내서, 이동마다 2건에 검색 입력분까지 더해진다. 근거는 계획 3절·구현 진행 리뷰 1차, `app/root.tsx` `App`.</details>
2. `App` effect에서 첫 실행을 건너뛰지 않으면 어떻게 되는가? 라우트 오류 화면을 거치면 왜 1건이 빠지는가?
   <details><summary>답</summary>첫 로드 page_view는 GA4 태그가 자동으로 보내므로, 건너뛰지 않으면 첫 페이지가 2건 집계된다. 루트 ErrorBoundary가 `App` 대신 그려졌다가 돌아오면 `App`이 다시 마운트되어 ref가 초기화된다. 그러면 그 이동이 "첫 실행"으로 취급되어 건너뛰어진다(남긴 Low). 근거는 `app/root.tsx` `App`, 구현 진행 재리뷰.</details>
3. Preview 배포에 GA가 들어가지 않는 것은 어느 조건 덕분인가? 무엇을 바꾸면 Preview에서도 켜지는가?
   <details><summary>답</summary>`VITE_GA_ID`가 Vercel Production 환경에만 있기 때문이다. `import.meta.env.PROD`는 `vite build`면 Preview에서도 true라 막아 주지 않는다. Preview 환경에 변수를 추가하거나 `.env`에 넣으면 켜진다. 근거는 `app/lib/site.ts` `GA_ID`, AGENTS.md 배포 절.</details>
4. 빌드 HTML에서 인라인 `gtag` 스크립트가 `gtm.js` 스크립트보다 한참 뒤에 있는데 괜찮은 이유는?
   <details><summary>답</summary>`async` 스크립트는 다운로드가 끝난 뒤 실행되고, 스니펫은 `window.dataLayer = window.dataLayer || []`로 기존 큐를 보존한다. 그래서 어느 쪽이 먼저 실행돼도 명령이 사라지지 않는다. 재배치는 React 19의 `<head>` 리소스 처리 때문이다. 근거는 구현 진행 1단계.</details>
5. 소개 페이지에 "쿠키를 차단하면 수집되지 않는다"를 쓰지 않은 이유는?
   <details><summary>답</summary>공식 문서에서 쿠키 차단이 수집 자체를 멈춘다는 근거를 찾지 못했다. 공식 거부 수단으로 확인된 것은 차단 부가 기능(Chrome·Safari·Firefox·Microsoft Edge)뿐이다. 근거는 구현 진행의 "소개 페이지 문구 근거".</details>
