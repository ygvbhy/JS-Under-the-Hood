import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { listConcepts, sortByOrder } from '~/lib/concepts'
import { OG_IMAGE_HEIGHT, OG_IMAGE_URL, OG_IMAGE_WIDTH } from '~/lib/seo'
import { SITE_NAME, SITE_URL } from '~/lib/site'

// L5: 프리렌더·SEO 빌드 결과. `npm run build` 이후의 build/client를 검사한다.
const clientDir = join(process.cwd(), 'build', 'client')
const read = (path: string) => readFileSync(join(clientDir, path), 'utf8')

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')

const htmlToText = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')

// content.mdx에서 첫 번째 평문 문장(마크다운 기호 제외)을 뽑아 본문 렌더 여부를 확인한다.
function firstProseLine(slug: string): string {
  const mdx = readFileSync(join(process.cwd(), 'app', 'concepts', slug, 'content.mdx'), 'utf8')
  let inFence = false
  for (const raw of mdx.split('\n')) {
    const line = raw.trim()
    if (line.startsWith('```')) inFence = !inFence
    if (inFence || !line || /^(#|import |export |<|```|[-*>|]|\d+\.)/.test(line)) continue
    return line
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/[`*_]/g, '')
      .trim()
  }
  throw new Error(`${slug}/content.mdx에서 본문 문장을 찾지 못했습니다`)
}

const concepts = listConcepts()

// 레지스트리(import.meta.glob)가 옛 파일 목록에 얼어붙으면 새 개념이 조용히 검사에서 빠진다
describe('개념 레지스트리', () => {
  it('개념 수가 app/concepts의 폴더 수와 같다', () => {
    const folders = readdirSync(join(process.cwd(), 'app', 'concepts'), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
    expect(concepts).toHaveLength(folders.length)
  })
})

describe('개념 상세 HTML', () => {
  it.each(concepts.map((c) => [c.slug, c] as const))('%s', (slug, concept) => {
    const html = read(`concepts/${slug}/index.html`)
    const text = htmlToText(html)
    expect(html).toContain(`<title>${escapeHtml(`${concept.title} | ${SITE_NAME}`)}</title>`)
    expect(text).toContain(firstProseLine(slug))
    expect(html).toContain('class="shiki')
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/concepts/${slug}"`)
    expect(html).toContain('property="og:title"')
    expect(html).toContain('lang="ko"')
    for (const heading of ['동작 원리', '예제', '결과와 이유']) {
      expect(text).toContain(heading)
    }
    // ConceptLayout이 메타데이터로 그리는 섹션 (선행 개념은 prerequisites가 있는 개념만)
    const sections = ['학습 목표', '이 글에서 단순화한 부분', '참고 자료']
    if (concept.prerequisites.length > 0) sections.push('선행 개념')
    for (const heading of sections) {
      expect(html).toMatch(new RegExp(`<h2[^>]*>${heading}</h2>`))
    }
    // PredictQuiz를 쓰는 개념은 하이드레이션 전 마크업(JS 없이 정답 열람 가능)이 있어야 한다
    const mdx = readFileSync(join(process.cwd(), 'app', 'concepts', slug, 'content.mdx'), 'utf8')
    if (mdx.includes('<PredictQuiz')) expect(html).toContain('<details')
  })
})

// 첫 개념의 시뮬레이터는 프리렌더 HTML에 단계 0 상태가 정적으로 들어 있어야 하고,
// 본문보다 넓은 블록으로 배치되도록 .concept-body의 직계 자식이어야 한다(app.css의 [data-wide] 규칙).
describe('시뮬레이터 프리렌더 (primitives-and-objects)', () => {
  const html = read('concepts/primitives-and-objects/index.html')
  const text = htmlToText(html)

  it('단계 0 설명과 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('코드를 실행하기 전입니다')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
    expect(text).toContain('(아직 출력 없음)')
  })

  it('시뮬레이터 루트가 data-wide 영역이고 .concept-body의 직계 자식이다', () => {
    const region = html.match(
      /<div[^>]*role="region"[^>]*aria-label="원시 값과 객체 시뮬레이터"[^>]*>/,
    )
    expect(region, '시뮬레이터 region이 없습니다').not.toBeNull()
    expect(region![0]).toContain('data-wide')
    // .concept-body 안에서 div 깊이가 0인 위치(직계 자식)여야 하고, <p>로 감싸이면 안 된다
    const bodyOpen = '<div class="concept-body">'
    const bodyStart = html.indexOf(bodyOpen)
    expect(bodyStart).toBeGreaterThan(-1)
    const between = html.slice(bodyStart + bodyOpen.length, region!.index)
    const opens = between.match(/<div[\s>]/g)?.length ?? 0
    const closes = between.match(/<\/div>/g)?.length ?? 0
    expect(opens - closes, '시뮬레이터가 .concept-body의 직계 자식이 아닙니다').toBe(0)
    expect(between.trimEnd().endsWith('<p>')).toBe(false)
  })

  it('세 시나리오 선택 라디오가 있다', () => {
    for (const label of ['재할당', '변경', '함수에 전달']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })
})

// 두 번째 개념의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
// React가 텍스트 노드 사이에 넣는 주석(<!-- -->)은 htmlToText가 태그와 함께 제거한다.
describe('시뮬레이터 프리렌더 (short-circuit-evaluation)', () => {
  const html = read('concepts/short-circuit-evaluation/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 평가 중인 식이 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="단축 평가 시뮬레이터"/)
    for (const label of ['값을 돌려줌', '오른쪽 건너뛰기', '?? 와 ||', '?. 체인']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// 세 번째 개념(type-coercion)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (type-coercion)', () => {
  const html = read('concepts/type-coercion/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 계산 중인 연산이 없습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="암묵적 타입 변환 시뮬레이터"/)
    for (const label of ['+ 의 순서', '- 와 + 섞기', '> 비교']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// 네 번째 개념(equality-operators)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (equality-operators)', () => {
  const html = read('concepts/equality-operators/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 비교 중인 식이 없습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="동등 비교 시뮬레이터"/)
    for (const label of ['숫자와 문자열', '불리언과 비교', 'null과 undefined']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// 일곱 번째 개념(increment-decrement)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (increment-decrement)', () => {
  const html = read('concepts/increment-decrement/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 평가 중인 식이 없습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="증감 연산자 시뮬레이터"/)
    for (const label of ['후위와 전위', '자기 자신에 대입', '피연산자 평가 순서']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })
})

// 다섯 번째 개념(number-type)은 시뮬레이터 없이 표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (number-type)', () => {
  const html = read('concepts/number-type/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 4개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('0.1이 실제로 저장되는 값이 표에 있다', () => {
    expect(text).toContain('0.1000000000000000055511151231257827021181583404541015625')
  })
})

// 여섯 번째 개념(typeof-operator)은 시뮬레이터 없이 표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (typeof-operator)', () => {
  const html = read('concepts/typeof-operator/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })

  it('함수 표현식 행이 표에 있다', () => {
    expect(text).toContain('function () {}')
  })
})

describe('홈·소개 HTML', () => {
  it('홈에 모든 개념 제목과 링크가 있다', () => {
    const html = read('index.html')
    for (const c of concepts) {
      expect(html).toContain(escapeHtml(c.title))
      expect(html).toContain(`href="/concepts/${c.slug}"`)
    }
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/"`)
  })

  it('소개 페이지에 정확성 정책 앵커가 있다', () => {
    const html = read('about/index.html')
    expect(html).toContain('id="accuracy"')
    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}/about"`)
  })
})

describe('404', () => {
  it('404.html이 있고 noindex다', () => {
    expect(existsSync(join(clientDir, '404.html'))).toBe(true)
    expect(read('404.html')).toContain('noindex')
  })

  it('__spa-fallback.html은 없다', () => {
    expect(existsSync(join(clientDir, '__spa-fallback.html'))).toBe(false)
  })
})

describe('OG 이미지', () => {
  const pages = [
    'index.html',
    'about/index.html',
    '404.html',
    ...concepts.map((c) => `concepts/${c.slug}/index.html`),
  ]

  it.each(pages)('%s에 og:image·twitter:card 메타가 있다', (page) => {
    const html = read(page)
    expect(html).toContain(`<meta property="og:image" content="${OG_IMAGE_URL}"`)
    expect(html).toContain(`<meta property="og:image:width" content="${OG_IMAGE_WIDTH}"`)
    expect(html).toContain(`<meta property="og:image:height" content="${OG_IMAGE_HEIGHT}"`)
    expect(html).toContain('property="og:image:alt"')
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image"')
  })

  it('og-default.png가 1200×630 PNG이고 200KB 미만이다', () => {
    expect(existsSync(join(clientDir, 'og-default.png'))).toBe(true)
    const png = readFileSync(join(clientDir, 'og-default.png'))
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG')
    // IHDR: 바이트 16~23에 너비·높이(big-endian)
    expect(png.readUInt32BE(16)).toBe(OG_IMAGE_WIDTH)
    expect(png.readUInt32BE(20)).toBe(OG_IMAGE_HEIGHT)
    expect(png.length).toBeLessThan(200 * 1024)
  })
})

const LD_JSON_RE = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
const ldJsonBodies = (html: string) => [...html.matchAll(LD_JSON_RE)].map((m) => m[1])

describe('구조화 데이터(JSON-LD)', () => {
  it.each(concepts.map((c) => [c.slug, c] as const))(
    '%s는 TechArticle JSON-LD 1개를 가진다',
    (slug, concept) => {
      const bodies = ldJsonBodies(read(`concepts/${slug}/index.html`))
      expect(bodies).toHaveLength(1)
      const data = JSON.parse(bodies[0])
      expect(data['@type']).toBe('TechArticle')
      expect(data.headline).toBe(concept.title)
      expect(data.url).toBe(`${SITE_URL}/concepts/${slug}`)
      expect(data.inLanguage).toBe('ko')
      if (concept.reviewedAt === null) {
        expect('dateModified' in data).toBe(false)
      } else {
        expect(data.dateModified).toBe(concept.reviewedAt)
      }
    },
  )

  it('홈은 WebSite JSON-LD 1개를 가진다', () => {
    const bodies = ldJsonBodies(read('index.html'))
    expect(bodies).toHaveLength(1)
    const data = JSON.parse(bodies[0])
    expect(data['@type']).toBe('WebSite')
    expect(data.url).toBe(`${SITE_URL}/`)
  })

  it.each(['about/index.html', '404.html'])('%s에는 JSON-LD가 없다', (page) => {
    expect(ldJsonBodies(read(page))).toHaveLength(0)
  })
})

describe('sitemap.xml·robots.txt', () => {
  const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])

  it('홈, 소개, 모든 개념 URL을 포함한다', () => {
    expect(locs).toContain(`${SITE_URL}/`)
    expect(locs).toContain(`${SITE_URL}/about`)
    for (const c of concepts) expect(locs).toContain(`${SITE_URL}/concepts/${c.slug}`)
  })

  it('404는 포함하지 않는다', () => {
    expect(locs.some((u) => u.includes('/404'))).toBe(false)
  })

  it('robots.txt에 Sitemap 줄이 있다', () => {
    const robots = read('robots.txt')
    expect(robots).toContain('User-agent: *')
    expect(robots).toContain(`Sitemap: ${SITE_URL}/sitemap.xml`)
  })

  const sitemap = read('sitemap.xml')
  const urlElement = (loc: string) => {
    const el = sitemap.match(new RegExp(`<url><loc>${loc}</loc>[\\s\\S]*?</url>`))
    expect(el, `${loc} 항목이 sitemap에 없습니다`).not.toBeNull()
    return el![0]
  }

  it.each(concepts.map((c) => [c.slug, c] as const))(
    '%s의 lastmod는 reviewedAt과 같다',
    (slug, concept) => {
      const el = urlElement(`${SITE_URL}/concepts/${slug}`)
      if (concept.reviewedAt === null) expect(el).not.toContain('<lastmod>')
      else expect(el).toContain(`<lastmod>${concept.reviewedAt}</lastmod>`)
    },
  )

  it('홈과 소개 항목에는 lastmod가 없다', () => {
    expect(urlElement(`${SITE_URL}/`)).not.toContain('<lastmod>')
    expect(urlElement(`${SITE_URL}/about`)).not.toContain('<lastmod>')
  })
})

// 여덟 번째 개념(switch-break-continue)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (switch-break-continue)', () => {
  const html = read('concepts/switch-break-continue/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 실행 중인 switch나 반복문이 없습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="switch와 break·continue 시뮬레이터"/)
    for (const label of ['break가 없을 때', '반복문의 break와 continue', '반복문 안의 switch']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 아홉 번째 개념(property-keys)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (property-keys)', () => {
  const html = read('concepts/property-keys/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('이 단계에는 프로퍼티 접근이 없습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="프로퍼티 키 시뮬레이터"/)
    for (const label of ['숫자 키와 문자열 키', '점 표기와 대괄호 표기', '추가·갱신·삭제']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 열 번째 개념(function-calls)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (function-calls)', () => {
  const html = read('concepts/function-calls/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('실행 중인 함수 호출이 없습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="함수 호출 시뮬레이터"/)
    for (const label of ['인수 개수가 다를 때', 'return이 없을 때', '인수 평가 순서']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })
})

// 열한 번째 개념(hoisting)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (hoisting)', () => {
  const html = read('concepts/hoisting/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 코드를 실행하지 않았습니다.')
    expect(text).toContain('아직 만들어진 이름이 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="호이스팅 시뮬레이터"/)
    for (const label of ['var 선언 전 참조', '함수 선언과 함수 표현식', '같은 이름의 var와 함수']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// 열두 번째 개념(scope-chain)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (scope-chain)', () => {
  const html = read('concepts/scope-chain/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 코드를 실행하지 않았습니다.')
    expect(text).toContain('아직 만들어진 스코프가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="스코프 체인 시뮬레이터"/)
    for (const label of ['스코프 체인', '렉시컬 스코프', '가려진 이름과 선언 처리']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// 열세 번째 개념(block-scope)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (block-scope)', () => {
  const html = read('concepts/block-scope/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 코드를 실행하지 않았습니다.')
    expect(text).toContain('아직 만들어진 스코프가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="블록 스코프 시뮬레이터"/)
    for (const label of ['블록 안의 var와 let', '함수 안의 블록', '암묵적 전역']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 열네 번째 개념(tdz)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (tdz)', () => {
  const html = read('concepts/tdz/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('아직 코드를 실행하지 않았습니다.')
    expect(text).toContain('아직 만들어진 스코프가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="TDZ 시뮬레이터"/)
    for (const label of ['선언 전에 읽기', '안쪽 블록의 가림', '시점이 정한다']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })
})

// 열다섯 번째 개념(property-attributes)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (property-attributes)', () => {
  const html = read('concepts/property-attributes/index.html')
  const text = htmlToText(html)

  it('단계 0(실행 전) 텍스트와 빈 상태 문구가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('이 단계에서는 프로퍼티를 다루지 않습니다.')
    expect(text).toContain('아직 표시할 변수가 없습니다.')
    expect(text).toContain('아직 이 코드가 만든 객체가 없습니다.')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="프로퍼티 어트리뷰트 시뮬레이터"/)
    for (const label of [
      '쓰기 금지: sloppy mode',
      '쓰기 금지: strict mode',
      'getter는 읽을 때 호출된다',
      'freeze는 얕다',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })

  it('본문의 표가 <table>로 프리렌더된다', () => {
    expect(html).toContain('<table')
  })
})

// 열여섯 번째 개념(new-operator)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (new-operator)', () => {
  const html = read('concepts/new-operator/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="new 연산자 시뮬레이터"/)
    for (const label of [
      '객체 두 개 만들기',
      '객체를 return하면',
      '원시 값을 return하면',
      'new 없이 호출하면',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 열일곱 번째 개념(prototype-chain)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (prototype-chain)', () => {
  const html = read('concepts/prototype-chain/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="프로토타입 체인 시뮬레이터"/)
    for (const label of [
      '프로토타입 체인',
      'prototype 프로퍼티와 [[Prototype]]',
      '대입과 섀도잉',
      'instanceof',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 일곱 번째 개념(primitive-methods)은 시뮬레이터 없이 표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (primitive-methods)', () => {
  const html = read('concepts/primitive-methods/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 9개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(9)
  })

  it('래퍼 객체 표의 행이 있다', () => {
    expect(text).toContain("'hi'.length")
    expect(text).toContain("new Symbol('id')")
  })
})

// 추가 게시글(global-object)은 시뮬레이터 없이 표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (global-object)', () => {
  const html = read('concepts/global-object/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })

  it('표의 행이 있다', () => {
    expect(text).toContain('encodeURIComponent')
    expect(text).toContain('호스트가 더한 것')
  })
})

// 추가 게시글(iife-module-pattern)은 시뮬레이터 없이 표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (iife-module-pattern)', () => {
  const html = read('concepts/iife-module-pattern/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })

  it('표와 본문 용어가 있다', () => {
    expect(text).toContain('네임스페이스 객체')
    expect(text).toContain('모듈 패턴')
    expect(text).toContain('ES 모듈')
  })
})

// 25~37장 로드맵 1번(class-basics)은 시뮬레이터 없이 비교표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (class-basics)', () => {
  const html = read('concepts/class-basics/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 9개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(9)
  })

  it('비교표와 본문 용어가 있다', () => {
    expect(text).toContain('생성자 함수')
    expect(text).toContain('#private 필드')
    expect(text).toContain('prototype 프로퍼티의 writable')
  })
})

// 25~37장 로드맵 2번(class-inheritance)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (class-inheritance)', () => {
  const html = read('concepts/class-inheritance/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="클래스 상속 시뮬레이터"/)
    for (const label of [
      '파생 클래스 객체 만들기',
      'super() 전에 this',
      'super.method() 호출',
      '필드 초기화 순서',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 25~37장 로드맵 3번(arrow-functions)은 시뮬레이터 없이 비교표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (arrow-functions)', () => {
  const html = read('concepts/arrow-functions/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })

  it('비교표와 본문 용어가 있다', () => {
    expect(text).toContain('메서드 축약')
    expect(text).toContain('중복 매개변수(sloppy)')
    expect(text).toContain('자기 arguments')
  })
})

// 25~37장 로드맵 4번(array-index-length)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (array-index-length)', () => {
  const html = read('concepts/array-index-length/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="배열 length 시뮬레이터"/)
    for (const label of ['인덱스와 length', 'length 줄이고 늘리기', '구멍과 undefined']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 여덟 번째 개념(this-binding)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (this-binding)', () => {
  const html = read('concepts/this-binding/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="this 결정 시뮬레이터"/)
    for (const label of [
      '메서드를 꺼내 호출하면',
      '콜백으로 넘기면',
      'bind한 함수를 다시 부르면',
      '괄호와 쉼표',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 아홉 번째 개념(execution-context)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (execution-context)', () => {
  const html = read('concepts/execution-context/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="실행 컨텍스트 시뮬레이터"/)
    for (const label of [
      '호출 스택',
      '이름 찾기와 정의한 곳',
      '블록의 환경 교체와 복원',
      'this 바인딩의 위치',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 열 번째 개념(closure)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (closure)', () => {
  const html = read('concepts/closure/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 4개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="클로저 시뮬레이터"/)
    for (const label of [
      '바깥 함수가 끝난 뒤에도 남는 환경',
      '호출마다 새 환경',
      '같은 호출의 함수들은 환경을 공유',
      '값이 아니라 바인딩',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(4)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 추가 게시글(for-let)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (for-let)', () => {
  const html = read('concepts/for-let/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="for 문의 let 시뮬레이터"/)
    for (const label of [
      'var: 함수들이 같은 i를 가리킴',
      'let: 반복마다 새 레코드',
      '새 바인딩은 본문 뒤, 증가식 앞',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 28번째 개념(default-parameters)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (default-parameters)', () => {
  const html = read('concepts/default-parameters/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
    expect(text).toContain('코드를 실행하기 전입니다')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 2개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="매개변수 기본값 시뮬레이터"/)
    for (const label of ['기본값 안의 함수와 본문 var', '같은 이름의 var']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 25~37장 로드맵 5번(array-method-pitfalls)은 시뮬레이터 없이 반환값 표와 퀴즈로 구성된다. 둘 다 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (array-method-pitfalls)', () => {
  const html = read('concepts/array-method-pitfalls/index.html')
  const text = htmlToText(html)

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })

  it('원본 변경과 반환값 표가 있다', () => {
    expect(html).toContain('aria-label="배열 메서드의 원본 변경과 반환값 표')
    expect(text).toContain('지운 요소들의 새 배열')
  })
})

// 25~37장 로드맵 6번(regexp-lastindex)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (regexp-lastindex)', () => {
  const html = read('concepts/regexp-lastindex/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="lastIndex 시뮬레이터"/)
    for (const label of ['test 결과가 번갈아', 'exec로 모두 찾기', 'filter와 test']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// matchAll(match-all)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (match-all)', () => {
  const html = read('concepts/match-all/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 2개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="matchAll 시뮬레이터"/)
    for (const label of ['다음 매치를 하나씩', 'lastIndex 이어받기와 빈 매치']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 25~37장 로드맵 7번(string-utf16)의 코드 유닛 보기와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (string-utf16)', () => {
  const html = read('concepts/string-utf16/index.html')
  const text = htmlToText(html)

  it('코드 유닛 보기 region과 첫 프리셋의 표가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="코드 유닛 보기"/)
    expect(text).toContain('U+1F600')
    expect(text).toContain('d83d')
  })

  it('문자열 선택 라디오 5개 이상이 있다', () => {
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(5)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 숫자의 함정(number-pitfalls)의 반올림 판정 보기와 정수 표, 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (number-pitfalls)', () => {
  const html = read('concepts/number-pitfalls/index.html')
  const text = htmlToText(html)

  it('반올림 판정 보기 region과 첫 프리셋의 저장 값·결과가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="반올림 판정 보기"/)
    expect(text).toContain('1.00499999999999989')
    expect(text).toContain('결과 1.00')
  })

  it('프리셋 선택 라디오 6개 이상이 있다', () => {
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(6)
  })

  it('정수 표에 9007199254740994 행이 있다', () => {
    expect(text).toContain('9007199254740994')
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(1)
  })
})

// 25~37장 로드맵 8번(symbol)의 비교 표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (string-replace-split)', () => {
  const html = read('concepts/string-replace-split/index.html')

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })

  it('본문의 식·결과 표가 <table>로 프리렌더된다', () => {
    expect(html).toContain('<table')
    expect(html).toMatch(/<th[^>]*>\s*식\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*결과\s*<\/th>/)
  })
})

// 클래스의 getter와 setter 페이지의 정리 표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (class-accessors)', () => {
  const html = read('concepts/class-accessors/index.html')

  it('퀴즈 정답이 <details>로 9개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(9)
  })

  it('정리 표가 <table>로 프리렌더된다', () => {
    expect(html).toContain('<table')
    expect(html).toMatch(/<th[^>]*>\s*상황\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*일어나는 일\s*<\/th>/)
  })
})

// 기초 보강 로드맵 1번(variable-declaration)의 표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (variable-declaration)', () => {
  const html = read('concepts/variable-declaration/index.html')

  it('퀴즈 정답이 <details>로 3개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('본문의 코드·결과·이유 표가 <table>로 프리렌더된다', () => {
    expect(html.match(/<table/g)?.length).toBeGreaterThanOrEqual(2)
    expect(html).toMatch(/<th[^>]*>\s*코드\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*결과\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*이유\s*<\/th>/)
  })
})

// 기초 보강 로드맵 2번(expressions-statements)의 표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (expressions-statements)', () => {
  const html = read('concepts/expressions-statements/index.html')

  it('퀴즈 정답이 <details>로 2개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('본문의 코드·결과·이유 표가 <table>로 프리렌더된다', () => {
    expect(html.match(/<table/g)?.length).toBeGreaterThanOrEqual(2)
    expect(html).toMatch(/<th[^>]*>\s*코드\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*결과\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*이유\s*<\/th>/)
  })
})

// 기초 보강 로드맵 3번(data-types)의 타입 표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (data-types)', () => {
  const html = read('concepts/data-types/index.html')

  it('퀴즈 정답이 <details>로 3개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('본문의 타입 표가 <table>로 프리렌더된다', () => {
    expect(html.match(/<table/g)?.length).toBeGreaterThanOrEqual(2)
    expect(html).toMatch(/<th[^>]*>\s*타입\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*값의 예\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*분류\s*<\/th>/)
  })
})

// strict-mode의 변화 표와 퀴즈, 이스케이프 지시어 설명도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (strict-mode)', () => {
  const html = read('concepts/strict-mode/index.html')

  it('퀴즈 정답이 <details>로 3개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('본문의 변화 표가 <table>로 프리렌더되고 자세히 칸 링크가 표 안에 있다', () => {
    expect(html.match(/<table/g)?.length).toBeGreaterThanOrEqual(2)
    expect(html).toMatch(/<th[^>]*>\s*바뀌는 것\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*sloppy mode 결과\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*strict mode 결과\s*<\/th>/)
    expect(html).toMatch(/<td[^>]*>\s*<a[^>]*href="\/concepts\/block-scope"/)
  })

  it('이스케이프 지시어 인라인 코드의 백슬래시가 HTML에 그대로 있다', () => {
    expect(html).toContain('use\\u0020strict')
  })
})

describe('프리렌더 (symbol)', () => {
  const html = read('concepts/symbol/index.html')
  const text = htmlToText(html)

  it('연산별 키 비교 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="연산마다 문자열 키와 심벌 키가 결과에 나오는지 비교한 표')
    expect(text).toContain('Object.getOwnPropertySymbols')
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 25~37장 로드맵 9번(iterable-for-of)의 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (iterable-for-of)', () => {
  const html = read('concepts/iterable-for-of/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 2개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="이터레이터 시뮬레이터"/)
    for (const label of ['배열을 for...of로', '직접 만든 이터러블과 break']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('퀴즈 정답이 <details>로 9개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(9)
  })
})

// 25~37장 로드맵 10번(spread-destructuring)의 기본값 비교 표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (spread-destructuring)', () => {
  const html = read('concepts/spread-destructuring/index.html')
  const text = htmlToText(html)

  it('입력값별 기본값 비교 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="입력값마다 디스트럭처링 기본값과 ??·||의 결과를 비교한 표')
    expect(text).toContain('값 ?? ')
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 25~37장 로드맵 11번(set-map)의 같음 비교표와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('프리렌더 (set-map)', () => {
  const html = read('concepts/set-map/index.html')
  const text = htmlToText(html)

  it('값 쌍별 같음 비교 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="값 쌍마다 ===, Object.is, Set·Map, 일반 객체 키가')
    expect(text).toContain('SameValueZero')
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 38~42장 로드맵 1번(script-async-defer): 첫 브라우저 예제 개념의 모드 비교표·퀴즈·html 코드 블록이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (script-async-defer)', () => {
  const html = read('concepts/script-async-defer/index.html')
  const text = htmlToText(html)

  it('모드 비교 표 region이 HTML에 있다', () => {
    expect(html).toContain(
      'aria-label="script를 넣는 방식마다 파서가 기다리는지, 실행 시점, 순서, DOMContentLoaded가 기다리는지 비교한 표',
    )
    expect(text).toContain('DOMContentLoaded')
  })

  it('퀴즈 정답이 <details>로 9개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(9)
  })

  it('html 코드 블록이 하이라이트되고 태그가 이스케이프된다', () => {
    // Shiki는 '<'와 'script'를 다른 토큰(span)으로 나누므로 사이의 태그를 건너뛰고 찾는다
    expect(html).toMatch(
      /<pre class="shiki[^>]*>(?:(?!<\/pre>)[\s\S])*(?:&lt;|&#x3C;)(?:<[^>]+>)*script/,
    )
    expect(html).not.toContain('<script src="/head.js">')
  })
})

// 38~42장 로드맵 2번(dom-tree-nodes): 실제 DOM 출력으로 그린 노드 트리와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (dom-tree-nodes)', () => {
  const html = read('concepts/dom-tree-nodes/index.html')

  it('DOM 노드 트리 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="DOM 노드 트리')
  })

  it('노드 트리 region에 노드 23개(<li>)가 프리렌더된다', () => {
    // region 시작부터 다음 제목 태그 전까지를 잘라 <li 개수를 센다
    const start = html.indexOf('aria-label="DOM 노드 트리')
    expect(start).toBeGreaterThan(-1)
    const rest = html.slice(start)
    const end = rest.search(/<h[1-6][\s>]/)
    const region = end === -1 ? rest : rest.slice(0, end)
    expect(region.match(/<li/g)?.length).toBe(23)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 38~42장 로드맵 3번(live-html-collection): 시뮬레이터와 퀴즈도 프리렌더 HTML에 정적으로 들어 있어야 한다.
describe('시뮬레이터 프리렌더 (live-html-collection)', () => {
  const html = read('concepts/live-html-collection/index.html')
  const text = htmlToText(html)

  it('시뮬레이터 region이 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="컬렉션 시뮬레이터"/)
  })

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1')
    expect(text).toContain('실행 전')
  })

  it('할 일 네 개의 텍스트가 HTML에 있다', () => {
    for (const task of ['청소', '빨래', '설거지', '장보기']) {
      expect(text).toContain(task)
    }
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 38~42장 로드맵 4번(html-attribute-dom-property): 어트리뷰트·프로퍼티 대응 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (html-attribute-dom-property)', () => {
  const html = read('concepts/html-attribute-dom-property/index.html')
  const text = htmlToText(html)

  it('어트리뷰트·프로퍼티 대응 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="어트리뷰트마다 대응하는 DOM 프로퍼티')
    expect(text).toContain('defaultValue')
    expect(text).toContain('htmlFor')
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 38~42장 로드맵 5번(event-propagation-delegation): 전파 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (event-propagation-delegation)', () => {
  const html = read('concepts/event-propagation-delegation/index.html')
  const text = htmlToText(html)

  it('이벤트 전파 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="이벤트 전파 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 전')
  })

  it('첫 단계에 등록된 리스너가 정적으로 보인다', () => {
    expect(text).toContain('card 캡처')
    expect(text).toContain('save 버블')
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 38~42장 로드맵 6번(prevent-default-stop-propagation): 호출별 비교표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (prevent-default-stop-propagation)', () => {
  const html = read('concepts/prevent-default-stop-propagation/index.html')
  const text = htmlToText(html)

  it('호출별 비교표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="호출마다 기본 동작과 전파가 어떻게 되는지"')
    expect(text).toContain('stopImmediatePropagation')
    expect(text).toContain('불리지 않음')
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 38~42장 로드맵 7번(timers): 상황별 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (timers)', () => {
  const html = read('concepts/timers/index.html')
  const text = htmlToText(html)

  it('상황별 결과 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="타이머 상황별 결과와 근거 규칙"')
    expect(text).toContain('clearInterval')
    expect(text).toContain('2 ** 31')
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// 38~42장 로드맵 8번(event-loop): 이벤트 루프 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (event-loop)', () => {
  const html = read('concepts/event-loop/index.html')
  const text = htmlToText(html)

  it('이벤트 루프 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="이벤트 루프 시뮬레이터"/)
    expect(text).toContain('단계 1: 스크립트 태스크 시작')
  })

  it('첫 단계의 콜 스택 항목이 정적으로 보인다', () => {
    expect(text).toContain('전역 코드')
  })

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })
})

// web-worker: 페이지와 워커의 전역 표·예제 결과 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (web-worker)', () => {
  const html = read('concepts/web-worker/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['페이지와 워커에 있는 것 표', '예제 결과 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 7개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(7)
  })
})

// relative-url: 표 region 3개와 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (relative-url)', () => {
  const html = read('concepts/relative-url/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of [
      '입력과 두 기준의 주소 표',
      'base 요소가 있을 때의 코드와 값 표',
      '예제 결과 표',
    ]) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// btoa-text-encoder: 표 region 4개와 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (btoa-text-encoder)', () => {
  const html = read('concepts/btoa-text-encoder/index.html')

  it('표 region 4개가 HTML에 있다', () => {
    for (const name of [
      '글자와 두 가지 base64 표',
      '입력과 되돌린 결과 표',
      '바이트와 디코드한 글자 표',
      '예제 결과 표',
    ]) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// window-post-message: 표 region 3개와 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (window-post-message)', () => {
  const html = read('concepts/window-post-message/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['둘째 인수와 결과 표', 'iframe과 출처 표', '예제 결과 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// 43~48장 로드맵 1번(json): 값마다 JSON 결과를 보인 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (json)', () => {
  const html = read('concepts/json/index.html')
  const text = htmlToText(html)

  it('값별 JSON.stringify 결과 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="값마다 객체 프로퍼티, 배열 요소, 최상위 값으로')
    expect(text).toContain('SerializeJSONProperty')
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 추가 게시글(structured-clone): 값별 비교표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (structured-clone)', () => {
  const html = read('concepts/structured-clone/index.html')

  it('값별 비교표가 <table>로 프리렌더되고 region과 aria-label이 있다', () => {
    expect(html).toContain('<table')
    expect(html).toMatch(/<th[^>]*>\s*확인 식\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*structuredClone\(x\)[^<]*<\/th>/)
    expect(html).toMatch(/role="region"[^>]*aria-label="|aria-label="[^"]*"[^>]*role="region"/)
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 추가 게시글(fetch): 상황별 결과표, 가짜 서버 경로 표, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (fetch)', () => {
  const html = read('concepts/fetch/index.html')
  const text = htmlToText(html)

  it('상황별 결과표와 가짜 서버 경로 표 region이 HTML에 있다', () => {
    expect(html).toContain('aria-label="fetch 상황별 프로미스 상태, response.ok, 본문 읽기 결과와')
    expect(html).toContain('aria-label="가짜 서버 경로마다 응답 상태와 본문을 정리한 표')
    expect(text).toContain('consume body는 unusable이면 TypeError로 거부')
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 43~48장 로드맵 2번(promise): 프로미스 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (promise)', () => {
  const html = read('concepts/promise/index.html')
  const text = htmlToText(html)

  it('프로미스 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="프로미스 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 시작')
  })

  it('첫 단계의 실행 중 코드 표시가 정적으로 보인다', () => {
    expect(text).toContain('동기 코드')
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 43~48장 로드맵 3번(microtask-queue): 마이크로태스크 큐 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (microtask-queue)', () => {
  const html = read('concepts/microtask-queue/index.html')
  const text = htmlToText(html)

  it('마이크로태스크 큐 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="마이크로태스크 큐 시뮬레이터"/)
    expect(text).toContain('단계 1: 스크립트 태스크 시작')
  })

  it('첫 단계의 콜 스택 항목이 정적으로 보인다', () => {
    expect(text).toContain('전역 코드')
  })

  it('퀴즈 정답이 <details>로 14개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(14)
  })
})

// 추가 게시글(bigint): 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (bigint)', () => {
  const html = read('concepts/bigint/index.html')

  it('퀴즈 정답이 <details>로 10개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(10)
  })

  it('식과 결과 표가 HTML에 있다', () => {
    expect(html).toContain('<table')
    expect(html).toMatch(/<th[^>]*>\s*식\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*결과\s*<\/th>/)
  })
})

// function-definitions: 형태·예제 비교 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (function-definitions)', () => {
  const html = read('concepts/function-definitions/index.html')

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })

  it('형태와 예제 비교 표가 HTML에 있다', () => {
    expect(html).toContain('<table')
    expect(html).toMatch(/<th[^>]*>\s*형태\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*예제\s*<\/th>/)
  })
})

// function-name: 이름 비교 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (function-name)', () => {
  const html = read('concepts/function-name/index.html')

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })

  it('코드·name·이유·예제 비교 표가 HTML에 있다', () => {
    expect(html).toContain('<table')
    for (const header of ['코드', 'name', '이유', '예제']) {
      expect(html).toMatch(new RegExp(`<th[^>]*>\\s*${header}\\s*</th>`))
    }
  })
})

// tagged-templates: 분해 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (tagged-templates)', () => {
  const html = read('concepts/tagged-templates/index.html')
  const text = htmlToText(html)

  it('분해 표 region이 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="태그드 템플릿 분해 표/)
  })

  it('분해 표 칸이 렌더된 표기로 보인다', () => {
    // 렌더된 텍스트: t`a\tb`, ["a\\tb"](백슬래시 2개), [undefined]
    expect(text).toContain('t`a\\tb`')
    expect(text).toContain('["a\\\\tb"]')
    expect(text).toContain('[undefined]')
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 예제 3의 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    expect(text).toContain('true true / false / false true')
  })
})

// automatic-semicolon-insertion: 규칙 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (automatic-semicolon-insertion)', () => {
  const html = read('concepts/automatic-semicolon-insertion/index.html')
  const text = htmlToText(html)

  it('규칙 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="세미콜론 자동 삽입 규칙 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('규칙 표 칸이 렌더된 표기로 보인다', () => {
    expect(text).toContain("['size']")
    expect(text).toContain("var copy = box['size'];")
    expect(text).toContain('return; a + b;')
  })

  it('퀴즈 정답이 <details>로 4개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(4)
    for (const answer of ['undefined 3', 'number 7', '1 1 2', '[00][10]']) {
      expect(text).toContain(answer)
    }
  })
})

// uncaught-exceptions: 비교표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (uncaught-exceptions)', () => {
  const html = read('concepts/uncaught-exceptions/index.html')
  const text = htmlToText(html)

  it('비교표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="잡히지 않은 예외 비교표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('비교표 칸의 핵심 문구가 렌더된다', () => {
    expect(text).toContain('파서가 실행하는 스크립트')
    expect(text).toContain('앞 스크립트가 선언한 let을 다시 선언')
    expect(text).toContain('같은 체크포인트의 다음 마이크로태스크')
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      '1 시작 / error 이벤트 TypeError / then / 2 실행',
      'error 이벤트 SyntaxError / 2 실행 undefined',
      'onerror 5 TypeError / 취소됨 true / onerror false 반환 / 취소됨 false',
      '끝 / then 1 / then 2 / unhandledrejection TypeError',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// mutation-observer: 비교표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (mutation-observer)', () => {
  const html = read('concepts/mutation-observer/index.html')
  const text = htmlToText(html)

  it('비교표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="MutationObserver 콜백 비교표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('비교표 칸의 핵심 문구가 렌더된다', () => {
    expect(text).toContain('동기 코드에서 세 번 추가')
    expect(text).toContain('알림 때까지 쌓인 2개(then 등록 뒤 변경 포함)')
    expect(text).toContain('그때 들어간 새 알림 마이크로태스크에서(이미 큐에 있던 then 다음)')
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
    for (const answer of [
      '동기 코드 끝 4 / 콜백 1 레코드 3',
      '스크립트 1 끝 / 콜백 레코드 2 / then 1 / 스크립트 2 끝 / then 2 / 콜백 레코드 2',
      '동기 코드 끝 / A 콜백 1 / error 이벤트 TypeError / B 콜백 1 / then',
      '콜백 1 레코드 1 / then / 콜백 2 레코드 1 / 콜백이 넣은 then',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// math: 정수 함수 표, 규칙 표, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (math)', () => {
  const html = read('concepts/math/index.html')
  const text = htmlToText(html)

  it('정수 함수 표와 규칙 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="정수 함수 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toMatch(
      /role="region"[^>]*aria-label="Math\.max·Math\.min 규칙 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('표 칸의 핵심 문구가 렌더된다', () => {
    expect(text).toContain('Math.round')
    expect(text).toContain('그 예외가 그대로 나가고 뒤 인수는 변환되지 않습니다')
    expect(text).toContain('0의 부호가 바뀌지 않고 그대로 남습니다')
  })

  it('퀴즈 정답이 <details>로 4개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(4)
    for (const answer of [
      '-Infinity Infinity / -Infinity Infinity / true',
      '0 NaN 10 number / NaN a,b,c',
      '0 0 / -0 -0 / -0 -0 0 0',
      '-0.5 -1 -0 -0 -0',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// relational-comparison: 값 쌍 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다(표 머리의 `a < b`는 HTML에서 이스케이프된다).
describe('프리렌더 (relational-comparison)', () => {
  const html = read('concepts/relational-comparison/index.html')
  const text = htmlToText(html)

  it('값 쌍 표 region과 머리·행이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="값 쌍 비교 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toContain('a &lt; b')
    expect(text).toContain('a <= b')
    expect(html.match(/<tr\b/g)?.length).toBeGreaterThanOrEqual(9)
    expect(text).toContain('undefined')
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
    for (const answer of [
      'false false true / true true false',
      'false false false false / false false false false',
      'true false true / false false true',
      'true false true true / true false true false',
      'false abAB / true abAB',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// switch-let: 결과 표·선언 종류 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (switch-let)', () => {
  const html = read('concepts/switch-let/index.html')
  const text = htmlToText(html)

  it('결과 표와 선언 종류 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toMatch(
      /role="region"[^>]*aria-label="선언 종류 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(text).toContain('SyntaxError / ok / ok / SyntaxError')
    expect(text).toContain('함수 선언(sloppy, 웹 호환 규칙)')
    expect(html.match(/<tr\b/g)?.length).toBeGreaterThanOrEqual(15)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
    for (const answer of [
      'SyntaxError / ok / ok / SyntaxError',
      'low / ReferenceError / none',
      'A / ReferenceError',
      'zero / one / one / outer',
      'var-var, function',
      'function / true / false',
      'v / ReferenceError',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// array-subclass: 결과 표·생성 경로 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (array-subclass)', () => {
  const html = read('concepts/array-subclass/index.html')
  const text = htmlToText(html)

  it('결과 표와 생성 경로 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toMatch(
      /role="region"[^>]*aria-label="생성 경로 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(text).toContain('MyArr를 부르지 않음')
    expect(text).toContain('a.constructor[Symbol.species]')
    expect(html.match(/<tr\b/g)?.length).toBeGreaterThanOrEqual(19)
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      'true / true / MyArr / true / true',
      'true / false / true / false true',
      'true / false / false / true / true',
      'old true false 2 / class true true 6',
      'work / 3 / 0 / ["a","c"] 2 / 2',
      'true / false / false / true',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// error-objects: 결과 표·name 지정 방법 표·toString 규칙 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (error-objects)', () => {
  const html = read('concepts/error-objects/index.html')
  const text = htmlToText(html)

  it('결과 표와 name 지정 방법 표, toString 규칙 표 region이 HTML에 있다', () => {
    for (const name of ['예제 결과 표', 'name 지정 방법 표', 'toString 규칙 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
    for (const answer of [
      'Error ValidationError',
      '{"name":"Assigned"} {}',
      'bad {}',
      'false "" / true',
      'Error: m / null: m',
      'true undefined / 3 true',
      '1 / invalid age false / 1',
      'true true Error: x / RangeError: r / TypeError',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// proxy-reflect: 결과 표·연산과 트랩 대응 표·실패 알림 비교 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (proxy-reflect)', () => {
  const html = read('concepts/proxy-reflect/index.html')
  const text = htmlToText(html)

  it('결과 표와 연산과 트랩 대응 표, 실패 알림 비교 표 region이 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '연산과 트랩 대응 표', '실패 알림 비교 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 9개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(9)
    for (const answer of [
      '1 2 / true a,b / false',
      '1000 -1 undefined / false',
      'true true / TypeError / 0 / TypeError / 0',
      'TypeError / increment / 1 2',
      'a base',
      '1 undefined / false / TypeError / false / TypeError',
      'TypeError / 2 / 1 / 2 2',
      'false name,_token / true name {"name":"kim"} / abc abc true',
      '1 / true false object / TypeError / TypeError / undefined',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// static-private-inheritance: 결과 표·private 요소 위치 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (static-private-inheritance)', () => {
  const html = read('concepts/static-private-inheritance/index.html')
  const text = htmlToText(html)

  it('결과 표와 private 요소 위치 표 region이 HTML에 있다', () => {
    for (const name of ['예제 결과 표', 'private 요소 위치 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      '1 true true / TypeError / 2',
      '1 2 3',
      '7 true / TypeError TypeError',
      'hidden TypeError / TypeError hidden',
      'true true / true false false false / TypeError',
      'a,block true,b,after / a b false a',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// regexp-flags: 결과 표·플래그 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (regexp-flags)', () => {
  const html = read('concepts/regexp-flags/index.html')
  const text = htmlToText(html)

  it('결과 표와 플래그 표 region이 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '플래그 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      'false true / false false false / true true',
      'false true false true / false false true / ["a","b","c"]',
      'false true true true / false true k true / false true S / false false SS',
      '2 false true / true false / 1 2 / true true / false 5',
      'false true / true true / false true false',
      'gimsuy a true false / false function / gsy / ms SyntaxError SyntaxError',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// type-checking: 결과 표·확인 방법 비교표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (type-checking)', () => {
  const html = read('concepts/type-checking/index.html')
  const text = htmlToText(html)

  it('결과 표와 확인 방법 비교표 region이 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '확인 방법 비교표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      'true false false / true true / true false object',
      'false false / false false function / true true',
      'false true false / TypeError TypeError / TypeError false false',
      'undefined false / true true / false false',
      'true true false / true false true / true true false / false true',
      '[object Null] [object Undefined] [object Number] [object String] / [object Arguments] [object Function] [object Error] / [object Array] [object Number] [object Object] / [object Array] false [object List] true',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// object-literal-proto: 형태별 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (object-literal-proto)', () => {
  const html = read('concepts/object-literal-proto/index.html')
  const text = htmlToText(html)

  it('형태별 정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['쓰는 방식별 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
    for (const answer of [
      'hi false true / hi false true / undefined true true',
      'true false / undefined true true / function true true',
      'false / hi false / undefined true',
      'undefined true true / 1 false / {"__proto__":{"shared":1}} {}',
      '1 false 7 / undefined true 7 / true undefined',
      'base false / true false / undefined true true',
      'SyntaxError / SyntaxError / ok / ok / ["__proto__"] 2',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// operator-precedence: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (operator-precedence)', () => {
  const html = read('concepts/operator-precedence/index.html')
  const text = htmlToText(html)

  it('묶음과 평가 순서 정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['묶음과 평가 순서 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
    for (const answer of [
      '3 [ab]',
      '7 abc',
      '9 abc 14 abc',
      '512 abc / 64 3 9',
      'ab 1',
      '11 20',
      'true a',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// array-like-objects: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (array-like-objects)', () => {
  const html = read('concepts/array-like-objects/index.html')
  const text = htmlToText(html)

  it('빌려 쓴 배열 메서드 정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['빌려 쓴 배열 메서드 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
    for (const answer of [
      'undefined false / ["A","B"] true / ["a","b"] true',
      '[] / ["a","b"] / ["a","b"]',
      '1 {"0":"x","length":1} / {"0":"a","3":"b","length":4} / b {"0":"a","length":1} / {"length":0}',
      '[null,"B",null] false / [null,"b",null] true / false true',
      '[0,2,4] / [null,null,null] / ["undefined","undefined"]',
      '["aa","bb","cc"] / a-b-c -1 1 / TypeError / TypeError / abc',
      '["a","b"] true false',
      '3 true y / 2 true',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// regexp-capture-groups: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (regexp-capture-groups)', () => {
  const html = read('concepts/regexp-capture-groups/index.html')
  const text = htmlToText(html)

  it('캡처 그룹 정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['캡처 그룹 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
    for (const answer of [
      '["12-345","12-345","12","345"] 4',
      '["abab"] / ["abab","ab"] / ["ab","b"]',
      '["abc","c"] / ["1-2-3-","3"]',
      '3 true b true / 2 true',
      'ab true b / ab true',
      'true false zz / bc true',
      '{"y":"2024","mo":"11"} 2024 true / zz z true undefined',
    ]) {
      expect(text).toContain(answer)
    }
  })

  it('정리표의 백슬래시가 화면 텍스트에 그대로 보인다', () => {
    const start = html.indexOf('aria-label="캡처 그룹 정리표')
    const table = html.slice(start, html.indexOf('</table>', start))
    expect(start).toBeGreaterThan(-1)
    for (const pattern of ['/(\\w)+/', '/(\\w)\\1/', '/(a)?b\\1/']) {
      expect(table).toContain(`<code>${pattern}</code>`)
    }
  })
})

// template-element: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (template-element)', () => {
  const html = read('concepts/template-element/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '자식과 contents 비교 표']) {
      expect(html).toMatch(
        new RegExp(`aria-label="[^"]*${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// custom-elements: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (custom-elements)', () => {
  const html = read('concepts/custom-elements/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '만드는 방법 비교 표']) {
      expect(html).toMatch(
        new RegExp(`aria-label="[^"]*${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// url-search-params: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (url-search-params)', () => {
  const html = read('concepts/url-search-params/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '읽는 방법 비교 표', '글자를 쓰는 방법 비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// local-storage: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (local-storage)', () => {
  const html = read('concepts/local-storage/index.html')

  it('표 region 4개가 HTML에 있다', () => {
    for (const name of [
      '예제 결과 표',
      '이벤트를 받는 문서 표',
      '이벤트를 보내는 호출 표',
      '넣은 값과 읽은 값 표',
    ]) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// document-cookie: 대입한 문자열과 읽은 값 표·예제 결과 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (document-cookie)', () => {
  const html = read('concepts/document-cookie/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['대입한 문자열과 읽은 값 표', '예제 결과 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// shadow-dom: 표 region 3개와 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (shadow-dom)', () => {
  const html = read('concepts/shadow-dom/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of [
      '문서의 규칙과 안쪽 요소의 값 표',
      '안쪽 요소를 찾는 코드와 값 표',
      '예제 결과 표',
    ]) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// realm: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (realm)', () => {
  const html = read('concepts/realm/index.html')
  const text = htmlToText(html)

  it('확인 방법 정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['확인 방법 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      'false true true / false object',
      'true false false / false false false / false true',
      'false true RangeError / false [object Error] boom',
      'true false / true true / true',
      'true app.k / false true / 3',
      'true false / false true / true',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// event-handler-scope: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (event-handler-scope)', () => {
  const html = read('concepts/event-handler-scope/index.html')
  const text = htmlToText(html)

  it('핸들러별 스코프 정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['핸들러별 스코프 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    for (const answer of [
      'T hi u / true false P / undefined DOC string',
      'function 1 / function onclick(event) { / go x',
      'undefined true / undefined submit true / object button / undefined undefined c',
      'undefined / changed false / string',
      'B true / function true / undefined true false',
      'string function undefined undefined function / true true',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// number-string-conversion: 정리표 2개·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (number-string-conversion)', () => {
  const html = read('concepts/number-string-conversion/index.html')
  const text = htmlToText(html)

  it('정리표 2개와 결과 표 region이 HTML에 있다', () => {
    for (const name of [
      '문자열을 숫자로 읽는 규칙 정리표',
      '숫자를 문자열로 쓰는 규칙 정리표',
      '예제 결과 표',
    ]) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더되고 각 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
    for (const answer of [
      '16 3 15 / NaN NaN -16',
      '-12.5 0.5 5 / 1000 NaN NaN NaN',
      '1000 NaN / Infinity -Infinity NaN',
      '8 10 8 8',
      '"100000000000000000000" "1e+21" "1.2e+21" / "0.00000123" "1e-7" "1.23e-7"',
      '"0.1" true / "9223372036854776000" 808 true',
      '"0" "0" "0" / true false',
    ]) {
      expect(text).toContain(answer)
    }
  })
})

// string-symbol-delegation: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (string-symbol-delegation)', () => {
  const html = read('concepts/string-symbol-delegation/index.html')
  const text = htmlToText(html)

  it('정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['메서드별 규칙 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더되고 예제 1의 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
    expect(text).toContain('TypeError / TypeError / 1 -1')
  })
})

// document-all: 정리표·결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (document-all)', () => {
  const html = read('concepts/document-all/index.html')
  const text = htmlToText(html)

  it('정리표와 결과 표 region이 HTML에 있다', () => {
    for (const name of ['식별 정리표', '예제 결과 표']) {
      expect(html).toMatch(
        new RegExp(
          `role="region"[^>]*aria-label="${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`,
        ),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더되고 예제 1의 정답이 있다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
    expect(text).toContain('undefined / true true / true false')
  })
})

// form-named-access: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (form-named-access)', () => {
  const html = read('concepts/form-named-access/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })
})

// dom-exception: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (dom-exception)', () => {
  const html = read('concepts/dom-exception/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// number-limits: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (number-limits)', () => {
  const html = read('concepts/number-limits/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// class-computed-keys: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (class-computed-keys)', () => {
  const html = read('concepts/class-computed-keys/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// set-prototype-of: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (set-prototype-of)', () => {
  const html = read('concepts/set-prototype-of/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// typed-array: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (typed-array)', () => {
  const html = read('concepts/typed-array/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// promise-map-set-subclass: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (promise-map-set-subclass)', () => {
  const html = read('concepts/promise-map-set-subclass/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// optional-chaining: 결과 표와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (optional-chaining)', () => {
  const html = read('concepts/optional-chaining/index.html')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// string-escapes: 결과 표 칸의 백슬래시·따옴표가 프리렌더 HTML 텍스트에 글자 그대로 있어야 한다.
describe('프리렌더 (string-escapes)', () => {
  const html = read('concepts/string-escapes/index.html')
  // 칸 사이에 공백을 두어 행을 한 줄로 읽는다.
  const rowText = htmlToText(html.replace(/<\/t[dh]>/g, ' ')).replace(/\s+/g, ' ')

  it('결과 표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('표 칸의 이스케이프 글자가 그대로 렌더링된다', () => {
    expect(rowText).toContain("'\\u{110000}' SyntaxError SyntaxError")
    expect(rowText).toContain('`\\101` SyntaxError SyntaxError')
    expect(rowText).toContain("'\\101' ok SyntaxError")
  })

  it('퀴즈 정답이 <details>로 5개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// class-field-arrow-functions: 결과 표·정리표 region과 퀴즈 정답이 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (class-field-arrow-functions)', () => {
  const html = read('concepts/class-field-arrow-functions/index.html')
  // 칸 사이에 공백을 두어 행을 한 줄로 읽는다.
  const rowText = htmlToText(html.replace(/<\/t[dh]>/g, ' ')).replace(/\s+/g, ' ')

  it('결과 표·정리표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toMatch(
      /role="region"[^>]*aria-label="클래스 필드와 메서드 정리표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('결과 표 칸의 예제 출력이 렌더링된다', () => {
    expect(rowText).toContain('1 2 2 / true true true')
  })

  it('퀴즈 정답이 <details>로 4개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(4)
  })
})

// destructuring-assignment: 결과 표·정리표 region과 퀴즈 정답이 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (destructuring-assignment)', () => {
  const html = read('concepts/destructuring-assignment/index.html')

  it('결과 표·정리표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toMatch(
      /role="region"[^>]*aria-label="평가 순서 정리표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 5개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(5)
  })
})

// yield-star: 결과 표·정리표 region과 퀴즈 정답이 프리렌더 HTML에 있어야 한다.
describe('프리렌더 (yield-star)', () => {
  const html = read('concepts/yield-star/index.html')

  it('결과 표·정리표 region이 HTML에 있다', () => {
    expect(html).toMatch(
      /role="region"[^>]*aria-label="예제 결과 표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
    expect(html).toMatch(
      /role="region"[^>]*aria-label="전달 규칙 정리표\(좁은 화면에서는 가로로 스크롤할 수 있습니다\)"/,
    )
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// 추가 게시글(request-animation-frame): 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (request-animation-frame)', () => {
  const html = read('concepts/request-animation-frame/index.html')
  const text = htmlToText(html)

  it('requestAnimationFrame 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="requestAnimationFrame 시뮬레이터"/)
    expect(text).toMatch(/단계 1 \/ \d+/)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// 추가 게시글(promise-static-methods): 장부 시뮬레이터의 첫 단계, 비교 표 region, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (promise-static-methods)', () => {
  const html = read('concepts/promise-static-methods/index.html')
  const text = htmlToText(html)

  it('Promise.all 장부 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="Promise\.all 장부 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 시작')
  })

  it('비교 표 region이 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="Promise\.all, allSettled, any, race의 장부/)
  })

  it('퀴즈 정답이 <details>로 8개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(8)
  })
})

// 43~48장 로드맵 4번(generator): 제너레이터 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (generator)', () => {
  const html = read('concepts/generator/index.html')
  const text = htmlToText(html)

  it('제너레이터 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="제너레이터 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 시작')
  })

  it('첫 단계의 실행 컨텍스트 스택 항목이 정적으로 보인다', () => {
    expect(text).toContain('전역 코드')
  })

  it('퀴즈 정답이 <details>로 16개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(16)
  })
})

// 43~48장 로드맵 5번(async-await): async/await 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (async-await)', () => {
  const html = read('concepts/async-await/index.html')
  const text = htmlToText(html)

  it('async/await 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="async\/await 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 시작')
  })

  it('첫 단계의 실행 컨텍스트 스택 항목이 정적으로 보인다', () => {
    expect(text).toContain('전역 코드')
  })

  it('퀴즈 정답이 <details>로 18개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(18)
  })
})

// indexed-db: 표 region 3개와 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (indexed-db)', () => {
  const html = read('concepts/indexed-db/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '기다린 것과 다음 put 표', '트랜잭션이 끝나는 방식 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// 43~48장 로드맵 6번(error-handling): try/catch/finally 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (error-handling)', () => {
  const html = read('concepts/error-handling/index.html')
  const text = htmlToText(html)

  it('try/catch/finally 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="try\/catch\/finally 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 시작')
  })

  it('첫 단계의 실행 컨텍스트 스택 항목이 정적으로 보인다', () => {
    expect(text).toContain('전역 코드')
  })

  it('퀴즈 정답이 <details>로 21개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(21)
  })
})

// 추가 게시글(async-generator): async 제너레이터 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (async-generator)', () => {
  const html = read('concepts/async-generator/index.html')
  const text = htmlToText(html)

  it('async 제너레이터 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="async 제너레이터 시뮬레이터"/)
    expect(text).toContain('단계 1: var it = gen()')
  })

  it('첫 단계의 상태와 요청 큐가 정적으로 보인다', () => {
    expect(text).toContain('상태: suspended-start')
    expect(text).toContain('요청 큐')
  })

  it('퀴즈 정답이 <details>로 20개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(20)
  })
})

// 추가 게시글(date): Date 필드 계산 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (date)', () => {
  const html = read('concepts/date/index.html')
  const text = htmlToText(html)

  it('Date 필드 계산 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="Date 필드 계산 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시나리오 선택 라디오 2개 이상과 라벨이 있다', () => {
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
    for (const label of ['1월 31일에 setMonth(1)', '생성자 인수 넘침']) {
      expect(text).toContain(label)
    }
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(12)
  })
})

// to-primitive: 객체를 원시 값으로 시뮬레이터의 첫 단계, 비교표, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (to-primitive)', () => {
  const html = read('concepts/to-primitive/index.html')
  const text = htmlToText(html)

  it('객체를 원시 값으로 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="객체를 원시 값으로 시뮬레이터"/)
    expect(text).toMatch(/단계 1: /)
  })

  it('시나리오 선택 라디오 3개와 라벨이 있다', () => {
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
    for (const label of [
      '힌트에 따라 순서가 바뀐다',
      '객체를 돌려주면 다음 메서드',
      '둘 다 실패하면 TypeError',
    ]) {
      expect(text).toContain(label)
    }
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })

  it('연산·ToPrimitive 힌트·먼저 부르는 메서드·결과·예제 비교 표가 HTML에 있다', () => {
    expect(html).toContain('<table')
    for (const header of ['연산', 'ToPrimitive 힌트', '먼저 부르는 메서드', '결과', '예제']) {
      expect(html).toMatch(new RegExp(`<th[^>]*>\\s*${header}\\s*</th>`))
    }
  })
})

// array-higher-order-functions: 배열 고차 함수 시뮬레이터의 첫 단계, 비교표, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (array-higher-order-functions)', () => {
  const html = read('concepts/array-higher-order-functions/index.html')
  const text = htmlToText(html)

  it('배열 고차 함수 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="배열 고차 함수 시뮬레이터"/)
    expect(text).toMatch(/단계 1: /)
  })

  it('시나리오 선택 라디오 3개와 라벨이 있다', () => {
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
    for (const label of [
      'push한 요소는 방문하지 않는다',
      'pop·shift 뒤의 인덱스',
      'find는 프로퍼티가 없는 인덱스도 읽는다',
    ]) {
      expect(text).toContain(label)
    }
  })

  it('퀴즈 정답 7개가 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })

  it('메서드·프로퍼티 없는 인덱스·멈추는 때·돌려주는 값·예제 비교 표가 HTML에 있다', () => {
    expect(html).toContain('<table')
    for (const header of ['메서드', '프로퍼티 없는 인덱스', '멈추는 때', '돌려주는 값', '예제']) {
      expect(html).toMatch(new RegExp(`<th[^>]*>\\s*${header}\\s*</th>`))
    }
  })
})

// 43~48장 로드맵 7번(es-modules): ES 모듈 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (es-modules)', () => {
  const html = read('concepts/es-modules/index.html')
  const text = htmlToText(html)

  it('ES 모듈 시뮬레이터 region과 첫 단계가 HTML에 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="ES 모듈 시뮬레이터"/)
    expect(text).toContain('단계 1: 실행 시작')
  })

  it('첫 단계의 모듈 카드가 정적으로 보인다', () => {
    expect(text).toContain('main(인라인)')
  })

  it('퀴즈 정답이 <details>로 18개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(18)
  })
})

// 추가 게시글 property-order: 키 순서 시뮬레이터의 첫 단계와 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (property-order)', () => {
  const html = read('concepts/property-order/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오 3개 이상이 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="키 순서 시뮬레이터"/)
    for (const label of ['키를 하나씩 추가', '다시 대입과 delete', '배열 인덱스가 아닌 숫자 키']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(3)
  })

  it('퀴즈 정답이 <details>로 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(5)
  })
})

// arguments-object: 시뮬레이터의 첫 단계, 조건 표, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (arguments-object)', () => {
  const html = read('concepts/arguments-object/index.html')
  const text = htmlToText(html)

  it('단계 1(실행 전) 텍스트가 HTML에 있다', () => {
    expect(text).toContain('단계 1: 실행 전')
  })

  it('시뮬레이터 region과 시나리오 선택 라디오가 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="arguments 객체 시뮬레이터"/)
    for (const label of ['예제 1: 양방향', '예제 3: 연결이 끊기는 조작']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('조건 표 머리 칸이 <table>로 프리렌더된다', () => {
    expect(html).toMatch(/<th[^>]*>\s*매개변수 목록\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*코드\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*매개변수를 바꾼 뒤 arguments\[0\]\s*<\/th>/)
    expect(html).toMatch(/<th[^>]*>\s*arguments\[0\]을 바꾼 뒤 매개변수\s*<\/th>/)
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })
})

// classlist-style: 시뮬레이터 영역과 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (classlist-style)', () => {
  const html = read('concepts/classlist-style/index.html')
  const text = htmlToText(html)

  it('시뮬레이터 region과 시나리오 선택 라디오가 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="classList와 style 시뮬레이터"/)
    for (const label of [
      '예제 2: style과 style 어트리뷰트',
      '예제 5: classList와 class 어트리뷰트',
    ]) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('결과 표가 <table>로 프리렌더된다', () => {
    expect(html.match(/<table/g)?.length).toBeGreaterThanOrEqual(1)
  })

  it('퀴즈 정답이 <details>로 6개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(6)
  })
})

// dom-manipulation: 시뮬레이터 영역, 메서드 비교 표, 퀴즈가 프리렌더 HTML에 정적으로 있어야 한다.
describe('시뮬레이터 프리렌더 (dom-manipulation)', () => {
  const html = read('concepts/dom-manipulation/index.html')
  const text = htmlToText(html)

  it('시뮬레이터 region과 시나리오 선택 라디오가 있다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="DOM 조작 시뮬레이터"/)
    for (const label of ['예제 1: innerHTML +=', '예제 3: 이미 있는 노드 넣기']) {
      expect(text).toContain(label)
    }
    expect(html.match(/type="radio"/g)?.length).toBeGreaterThanOrEqual(2)
  })

  it('메서드 비교 표가 <table>로 프리렌더된다', () => {
    expect(html).toMatch(/role="region"[^>]*aria-label="DOM 조작 API 비교 표"/)
    expect(html.match(/<table/g)?.length).toBeGreaterThanOrEqual(1)
  })

  it('퀴즈 정답이 <details>로 7개 이상 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBeGreaterThanOrEqual(7)
  })
})

// bitwise-operators: 결과 표·비트열 표·정리표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (bitwise-operators)', () => {
  const html = read('concepts/bitwise-operators/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비트열 표', '비트 연산자 정리표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// parseint-radix: 예제 결과 표·기수 변환표·콜백 비교표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (parseint-radix)', () => {
  const html = read('concepts/parseint-radix/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '기수 변환표', '콜백 비교표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// lazy-quantifiers: 예제 결과 표·시도 순서 표·수량자 정리표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (lazy-quantifiers)', () => {
  const html = read('concepts/lazy-quantifiers/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '시도 순서 표', '수량자 정리표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// reflect-construct: 예제 결과 표·역할 표·트랩 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (reflect-construct)', () => {
  const html = read('concepts/reflect-construct/index.html')

  it('표 region 3개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '역할 표', '트랩 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// abort-controller: 예제 결과 표·중단 시점 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (abort-controller)', () => {
  const html = read('concepts/abort-controller/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '중단 시점 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 5개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(5)
  })
})

// class-extends-null: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (class-extends-null)', () => {
  const html = read('concepts/class-extends-null/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 4개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(4)
  })
})

// super-property-assignment: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (super-property-assignment)', () => {
  const html = read('concepts/super-property-assignment/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 4개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(4)
  })
})

// array-join: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (array-join)', () => {
  const html = read('concepts/array-join/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 5개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(5)
  })
})

// regexp-lookaround: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (regexp-lookaround)', () => {
  const html = read('concepts/regexp-lookaround/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 5개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(5)
  })
})

// regexp-word-boundary: 예제 결과 표·글자 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (regexp-word-boundary)', () => {
  const html = read('concepts/regexp-word-boundary/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '글자 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// regexp-escape: 예제 결과 표·글자 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (regexp-escape)', () => {
  const html = read('concepts/regexp-escape/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['글자마다 바뀌는 표기 표', '예제 결과 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// generator-finally: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (generator-finally)', () => {
  const html = read('concepts/generator-finally/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 5개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(5)
  })
})

// function-tostring: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (function-tostring)', () => {
  const html = read('concepts/function-tostring/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// iterator-helpers: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (iterator-helpers)', () => {
  const html = read('concepts/iterator-helpers/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 7개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(7)
  })
})

// group-by: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (group-by)', () => {
  const html = read('concepts/group-by/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// set-methods: 예제 결과 표·메서드 비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (set-methods)', () => {
  const html = read('concepts/set-methods/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '일곱 메서드 비교 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 5개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(5)
  })
})

// inner-text: 예제 결과 표·비교 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (inner-text)', () => {
  const html = read('concepts/inner-text/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['예제 결과 표', '비교 표']) {
      expect(html).toMatch(
        new RegExp(`aria-label="[^"]*${name}\\(좁은 화면에서는 가로로 스크롤할 수 있습니다\\)"`),
      )
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// form-data: 컨트롤 표·예제 결과 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (form-data)', () => {
  const html = read('concepts/form-data/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['항목이 되는 컨트롤 표', '예제 결과 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// get-computed-style: 값 표·예제 결과 표 region과 퀴즈 정답이 프리렌더 HTML에 정적으로 있어야 한다.
describe('프리렌더 (get-computed-style)', () => {
  const html = read('concepts/get-computed-style/index.html')

  it('표 region 2개가 HTML에 있다', () => {
    for (const name of ['적은 값과 읽은 값 표', '예제 결과 표']) {
      expect(html).toContain(`aria-label="${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)"`)
    }
  })

  it('퀴즈 정답이 <details>로 6개 프리렌더된다', () => {
    expect(html.match(/<details/g)?.length).toBe(6)
  })
})

// 학습 순서 이전/다음: 관련 개념 링크와 섞이지 않도록 nav 영역만 잘라 검사한다.
describe('학습 순서 pager', () => {
  const ordered = sortByOrder(concepts)
  const navHtml = (slug: string) => {
    const html = read(`concepts/${slug}/index.html`)
    const start = html.indexOf('<nav aria-label="학습 순서"')
    expect(start).toBeGreaterThanOrEqual(0)
    return html.slice(start, html.indexOf('</nav>', start))
  }
  const hrefs = (nav: string) => [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1])

  it.each(ordered.map((c, i) => [c.slug, i] as const))('%s', (slug, i) => {
    const nav = navHtml(slug)
    expect(nav).toContain(`학습 순서 <!-- -->${i + 1}<!-- --> / <!-- -->${ordered.length}`)
    const expected = [ordered[i - 1], ordered[i + 1]]
      .filter((c) => c !== undefined)
      .map((c) => `/concepts/${c.slug}`)
    expect(hrefs(nav)).toEqual(expected)
  })
})
