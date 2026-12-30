import { expect, test } from '@playwright/test'
import {
  ARRAY_LIKE_OBJECTS_PATH,
  REALM_PATH,
  TEMPLATE_ELEMENT_PATH,
  CUSTOM_ELEMENTS_PATH,
  URL_SEARCH_PARAMS_PATH,
  LOCAL_STORAGE_PATH,
  DOCUMENT_COOKIE_PATH,
  SHADOW_DOM_PATH,
  EVENT_HANDLER_SCOPE_PATH,
  NUMBER_STRING_CONVERSION_PATH,
  STRING_SYMBOL_DELEGATION_PATH,
  DOCUMENT_ALL_PATH,
  FORM_NAMED_ACCESS_PATH,
  FORM_DATA_PATH,
  GET_COMPUTED_STYLE_PATH,
  WEB_WORKER_PATH,
  RELATIVE_URL_PATH,
  BTOA_TEXT_ENCODER_PATH,
  WINDOW_POST_MESSAGE_PATH,
  INDEXED_DB_PATH,
  DOM_EXCEPTION_PATH,
  NUMBER_LIMITS_PATH,
  REGEXP_CAPTURE_GROUPS_PATH,
  LAZY_QUANTIFIERS_PATH,
  ARRAY_SUBCLASS_PATH,
  ERROR_OBJECTS_PATH,
  PROXY_REFLECT_PATH,
  REFLECT_CONSTRUCT_PATH,
  ABORT_CONTROLLER_PATH,
  CLASS_EXTENDS_NULL_PATH,
  SUPER_PROPERTY_ASSIGNMENT_PATH,
  ARRAY_JOIN_PATH,
  REGEXP_LOOKAROUND_PATH,
  REGEXP_WORD_BOUNDARY_PATH,
  REGEXP_ESCAPE_PATH,
  SET_PROTOTYPE_OF_PATH,
  STATIC_PRIVATE_INHERITANCE_PATH,
  CLASS_COMPUTED_KEYS_PATH,
  TYPE_CHECKING_PATH,
  OBJECT_LITERAL_PROTO_PATH,
  BITWISE_OPERATORS_PATH,
  OPERATOR_PRECEDENCE_PATH,
  AUTOMATIC_SEMICOLON_INSERTION_PATH,
  MATH_PATH,
  RELATIONAL_COMPARISON_PATH,
  SWITCH_LET_PATH,
  MUTATION_OBSERVER_PATH,
  PROMISE_MAP_SET_SUBCLASS_PATH,
  OPTIONAL_CHAINING_PATH,
  STRING_ESCAPES_PATH,
  CLASS_FIELD_ARROW_FUNCTIONS_PATH,
  DESTRUCTURING_ASSIGNMENT_PATH,
  YIELD_STAR_PATH,
  GENERATOR_FINALLY_PATH,
  UNCAUGHT_EXCEPTIONS_PATH,
  CONCEPT_PATH,
  DATA_TYPES_PATH,
  EXPRESSIONS_STATEMENTS_PATH,
  FUNCTION_DEFINITIONS_PATH,
  FUNCTION_NAME_PATH,
  FUNCTION_TOSTRING_PATH,
  GROUP_BY_PATH,
  SET_METHODS_PATH,
  INNER_TEXT_PATH,
  TO_PRIMITIVE_PATH,
  VARIABLE_DECLARATION_PATH,
  collectConsoleErrors,
  waitForHydration,
} from './helpers'

test.describe('내비게이션', () => {
  test('홈 → 검색 → 카드 클릭 → 개념 페이지', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/')
    await waitForHydration(page)

    const cards = page.getByRole('article')
    await expect(cards.first()).toBeVisible()

    const search = page.getByRole('searchbox', { name: '개념 검색' })
    await search.fill('객체')
    await expect(page).toHaveURL(/\?q=/)
    expect(new URL(page.url()).searchParams.get('q')).toBe('객체')
    await expect(cards).toHaveCount(29)
    await expect(cards.first()).toContainText('원시 값과 객체')

    await cards.first().getByRole('link').click()
    await expect(page).toHaveURL(new RegExp(`${CONCEPT_PATH}$`))
    await expect(page.getByRole('heading', { level: 1 })).toContainText('원시 값과 객체')
    expect(errors.messages).toEqual([])
  })

  test('/?q=객체 직접 진입 시 입력값과 결과가 유지되고 콘솔 에러가 없다', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/?q=' + encodeURIComponent('객체'))
    await waitForHydration(page)

    await expect(page.getByRole('searchbox', { name: '개념 검색' })).toHaveValue('객체')
    await expect(page.getByRole('article')).toHaveCount(29)
    expect(errors.messages).toEqual([])
  })

  test('/?q=zzz 는 결과 없음 문구를 보여 준다', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/?q=zzz')
    await waitForHydration(page)

    await expect(page.getByText('‘zzz’에 맞는 개념이 없습니다.')).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(0)
    expect(errors.messages).toEqual([])
  })

  test('없는 주소는 404 상태와 404 페이지를 보여 주고 홈으로 돌아갈 수 있다', async ({ page }) => {
    const errors = collectConsoleErrors(page, { ignore404Resource: true })
    const response = await page.goto('/does-not-exist')
    expect(response?.status()).toBe(404)
    await waitForHydration(page)

    await expect(
      page.getByRole('heading', { level: 1, name: '페이지를 찾을 수 없습니다' }),
    ).toBeVisible()
    await page.getByRole('link', { name: '홈으로 돌아가기' }).click()
    await expect(page).toHaveURL(/\/$/)
    await expect(page.getByRole('heading', { level: 1, name: 'JS Under the Hood' })).toBeVisible()
    expect(errors.messages).toEqual([])
  })

  test('홈: 학습 순서 보기로 전환하면 URL과 카드 순서가 바뀌고 검색·뒤로 가기와 함께 유지된다', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/')
    await waitForHydration(page)

    const group = page.getByRole('group', { name: '보기 방식' })
    await expect(group.getByRole('button', { name: '분류별' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await group.getByRole('button', { name: '학습 순서' }).click()
    await expect(page).toHaveURL(/\?view=order$/)
    await expect(page.getByRole('heading', { level: 3, name: '학습 순서' })).toBeVisible()

    const cards = page.getByRole('article')
    await expect(cards).toHaveCount(138)
    // 순위(span)와 제목(링크)은 별개 요소이므로 따로 확인한다
    const firstHeading = cards.first().getByRole('heading', { level: 4 })
    await expect(firstHeading).toContainText('1번째')
    await expect(firstHeading.getByRole('link')).toHaveText(
      '변수 선언과 할당: 선언만 한 변수는 왜 undefined일까',
    )
    const lastHeading = cards.last().getByRole('heading', { level: 4 })
    await expect(lastHeading).toContainText('138번째')
    await expect(lastHeading.getByRole('link')).toHaveText(
      'ES 모듈: import한 변수는 왜 저절로 바뀔까',
    )

    // 검색과 병행: 걸러져도 전체 학습 순서의 순위가 유지된다
    await page.getByRole('searchbox', { name: '개념 검색' }).fill('객체')
    await expect(cards).toHaveCount(29)
    const url = new URL(page.url())
    expect(url.searchParams.get('view')).toBe('order')
    expect(url.searchParams.get('q')).toBe('객체')
    const ranks = await cards
      .getByRole('heading', { level: 4 })
      .evaluateAll((els) => els.map((el) => /^(\d+)번째/.exec(el.textContent ?? '')?.[1]))
    expect(ranks).toEqual([
      '4',
      '17',
      '27',
      '28',
      '29',
      '30',
      '33',
      '34',
      '37',
      '39',
      '41',
      '42',
      '46',
      '53',
      '58',
      '77',
      '78',
      '79',
      '81',
      '85',
      '87',
      '88',
      '89',
      '99',
      '110',
      '114',
      '115',
      '128',
      '134',
    ])

    // 카드 → 개념 페이지 → 뒤로 가기: 보기와 검색어가 유지된다
    await cards.first().getByRole('link').click()
    await expect(page).toHaveURL(new RegExp(`${CONCEPT_PATH}$`))
    await page.goBack()
    await waitForHydration(page)
    await expect(page.getByRole('searchbox', { name: '개념 검색' })).toHaveValue('객체')
    await expect(
      page.getByRole('group', { name: '보기 방식' }).getByRole('button', { name: '학습 순서' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(cards).toHaveCount(29)
    expect(errors.messages).toEqual([])
  })

  test('/?view=order 직접 진입 시 학습 순서 보기이고 콘솔 에러가 없다', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/?view=order')
    await waitForHydration(page)

    await expect(
      page.getByRole('group', { name: '보기 방식' }).getByRole('button', { name: '학습 순서' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('heading', { level: 3, name: '학습 순서' })).toBeVisible()
    await expect(page.getByRole('article')).toHaveCount(138)
    expect(errors.messages).toEqual([])
  })

  test('학습 순서 보기에서 결과가 없으면 학습 순서 목록을 그리지 않는다', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/?view=order&q=zzz')
    await waitForHydration(page)

    await expect(
      page.getByRole('group', { name: '보기 방식' }).getByRole('button', { name: '학습 순서' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('‘zzz’에 맞는 개념이 없습니다.')).toBeVisible()
    await expect(page.getByRole('heading', { level: 3, name: '학습 순서' })).toHaveCount(0)
    await expect(page.getByRole('main').locator('ol')).toHaveCount(0)
    expect(errors.messages).toEqual([])
  })

  test('개념 페이지 하단: 처음·마지막 개념은 한쪽 링크만 있고 중간 개념은 다음으로 이동한다', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page)

    await page.goto(VARIABLE_DECLARATION_PATH)
    await waitForHydration(page)
    let pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 1 / 138')
    await expect(pager.getByRole('link')).toHaveCount(1)
    await expect(pager.getByRole('link')).toHaveAttribute('href', EXPRESSIONS_STATEMENTS_PATH)

    await page.goto(CONCEPT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 4 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      DATA_TYPES_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/short-circuit-evaluation',
    )

    await page.goto(RELATIONAL_COMPARISON_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 8 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/equality-operators',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/number-type',
    )

    await page.goto(NUMBER_LIMITS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 10 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/number-type',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      NUMBER_STRING_CONVERSION_PATH,
    )

    await page.goto(NUMBER_STRING_CONVERSION_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 11 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/number-limits',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/typeof-operator',
    )

    await page.goto(OPERATOR_PRECEDENCE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 14 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/increment-decrement',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/bitwise-operators',
    )

    await page.goto(BITWISE_OPERATORS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 15 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/operator-precedence',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/switch-break-continue',
    )

    await page.goto(STRING_ESCAPES_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 32 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/strict-mode',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/primitive-methods',
    )

    await page.goto(OPTIONAL_CHAINING_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 35 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/this-binding',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/execution-context',
    )

    await page.goto('/concepts/closure')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 38 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/global-object',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/iife-module-pattern',
    )

    await page.goto('/concepts/for-let')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 40 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/iife-module-pattern',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-basics',
    )

    await page.goto('/concepts/class-basics')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 41 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/for-let',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-inheritance',
    )

    await page.goto('/concepts/class-inheritance')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 42 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-basics',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-extends-null',
    )

    await page.goto(CLASS_EXTENDS_NULL_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 43 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-inheritance',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-accessors',
    )

    await page.goto('/concepts/class-accessors')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 44 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-extends-null',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/super-property-assignment',
    )

    await page.goto(SUPER_PROPERTY_ASSIGNMENT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 45 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-accessors',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/static-private-inheritance',
    )

    await page.goto(STATIC_PRIVATE_INHERITANCE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 46 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/super-property-assignment',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-computed-keys',
    )

    await page.goto(CLASS_COMPUTED_KEYS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 47 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/static-private-inheritance',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/arrow-functions',
    )

    await page.goto('/concepts/arrow-functions')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 48 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-computed-keys',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-field-arrow-functions',
    )

    await page.goto(CLASS_FIELD_ARROW_FUNCTIONS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 49 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/arrow-functions',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/default-parameters',
    )

    await page.goto('/concepts/default-parameters')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 50 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/class-field-arrow-functions',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/function-name',
    )

    await page.goto(FUNCTION_NAME_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 51 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/default-parameters',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      FUNCTION_TOSTRING_PATH,
    )

    await page.goto(FUNCTION_TOSTRING_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 52 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/function-name',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/array-index-length',
    )

    await page.goto('/concepts/array-index-length')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 53 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      FUNCTION_TOSTRING_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/array-method-pitfalls',
    )

    await page.goto('/concepts/array-method-pitfalls')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 54 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/array-index-length',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      ARRAY_JOIN_PATH,
    )

    await page.goto(ARRAY_JOIN_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 55 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/array-method-pitfalls',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/array-higher-order-functions',
    )

    await page.goto('/concepts/array-higher-order-functions')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 56 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      ARRAY_JOIN_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      ARRAY_SUBCLASS_PATH,
    )

    await page.goto(ARRAY_SUBCLASS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 57 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/array-higher-order-functions',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      ARRAY_LIKE_OBJECTS_PATH,
    )

    await page.goto(ARRAY_LIKE_OBJECTS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 58 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      ARRAY_SUBCLASS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/number-pitfalls',
    )

    await page.goto('/concepts/number-pitfalls')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 59 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      ARRAY_LIKE_OBJECTS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/bigint',
    )

    await page.goto('/concepts/bigint')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 60 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/number-pitfalls',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/date',
    )

    await page.goto('/concepts/date')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 61 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/bigint',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/math',
    )

    await page.goto(MATH_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 62 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/date',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/typed-array',
    )

    await page.goto('/concepts/typed-array')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 63 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/math',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/regexp-lastindex',
    )

    await page.goto('/concepts/regexp-lastindex')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 64 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/typed-array',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/parseint-radix',
    )

    await page.goto('/concepts/parseint-radix')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 65 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/regexp-lastindex',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/string-utf16',
    )

    await page.goto('/concepts/string-utf16')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 66 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/parseint-radix',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/regexp-flags',
    )

    await page.goto('/concepts/regexp-flags')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 67 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/string-utf16',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/tagged-templates',
    )

    await page.goto('/concepts/tagged-templates')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 68 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/regexp-flags',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      REGEXP_CAPTURE_GROUPS_PATH,
    )

    await page.goto(REGEXP_CAPTURE_GROUPS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 69 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/tagged-templates',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      LAZY_QUANTIFIERS_PATH,
    )

    await page.goto(LAZY_QUANTIFIERS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 70 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      REGEXP_CAPTURE_GROUPS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/string-replace-split',
    )

    await page.goto('/concepts/string-replace-split')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 71 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      LAZY_QUANTIFIERS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      REGEXP_LOOKAROUND_PATH,
    )

    await page.goto(REGEXP_LOOKAROUND_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 72 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/string-replace-split',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      REGEXP_WORD_BOUNDARY_PATH,
    )

    await page.goto(REGEXP_WORD_BOUNDARY_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 73 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      REGEXP_LOOKAROUND_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      REGEXP_ESCAPE_PATH,
    )

    await page.goto(REGEXP_ESCAPE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 74 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      REGEXP_WORD_BOUNDARY_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/symbol',
    )

    await page.goto('/concepts/symbol')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 75 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      REGEXP_ESCAPE_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      TYPE_CHECKING_PATH,
    )

    await page.goto(TYPE_CHECKING_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 76 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/symbol',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/to-primitive',
    )

    await page.goto(TO_PRIMITIVE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 77 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      TYPE_CHECKING_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      PROXY_REFLECT_PATH,
    )

    await page.goto(PROXY_REFLECT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 78 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/to-primitive',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      REFLECT_CONSTRUCT_PATH,
    )

    await page.goto(REFLECT_CONSTRUCT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 79 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      PROXY_REFLECT_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      SET_PROTOTYPE_OF_PATH,
    )

    await page.goto(SET_PROTOTYPE_OF_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 80 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      REFLECT_CONSTRUCT_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/iterable-for-of',
    )

    await page.goto('/concepts/iterable-for-of')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 81 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      SET_PROTOTYPE_OF_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/iterator-helpers',
    )

    await page.goto('/concepts/iterator-helpers')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 82 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/iterable-for-of',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/match-all',
    )

    await page.goto('/concepts/match-all')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 83 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/iterator-helpers',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      STRING_SYMBOL_DELEGATION_PATH,
    )

    await page.goto(STRING_SYMBOL_DELEGATION_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 84 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/match-all',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/spread-destructuring',
    )

    await page.goto('/concepts/spread-destructuring')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 85 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      STRING_SYMBOL_DELEGATION_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      DESTRUCTURING_ASSIGNMENT_PATH,
    )

    await page.goto(DESTRUCTURING_ASSIGNMENT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 86 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/spread-destructuring',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/set-map',
    )

    await page.goto('/concepts/set-map')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 87 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      DESTRUCTURING_ASSIGNMENT_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      GROUP_BY_PATH,
    )

    await page.goto(GROUP_BY_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 88 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/set-map',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      SET_METHODS_PATH,
    )

    await page.goto(SET_METHODS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 89 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      GROUP_BY_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/script-async-defer',
    )

    await page.goto('/concepts/script-async-defer')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 90 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      SET_METHODS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/dom-tree-nodes',
    )

    await page.goto('/concepts/dom-tree-nodes')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 91 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/script-async-defer',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/live-html-collection',
    )

    await page.goto('/concepts/live-html-collection')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 92 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/dom-tree-nodes',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      DOCUMENT_ALL_PATH,
    )

    await page.goto(DOCUMENT_ALL_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 93 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/live-html-collection',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/html-attribute-dom-property',
    )

    await page.goto('/concepts/html-attribute-dom-property')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 94 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      DOCUMENT_ALL_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      INNER_TEXT_PATH,
    )

    await page.goto(INNER_TEXT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 95 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/html-attribute-dom-property',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      FORM_NAMED_ACCESS_PATH,
    )

    await page.goto(FORM_NAMED_ACCESS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 96 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      INNER_TEXT_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      FORM_DATA_PATH,
    )

    await page.goto(FORM_DATA_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 97 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      FORM_NAMED_ACCESS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/classlist-style',
    )

    await page.goto('/concepts/classlist-style')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 98 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      FORM_DATA_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      GET_COMPUTED_STYLE_PATH,
    )

    await page.goto(GET_COMPUTED_STYLE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 99 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/classlist-style',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/dom-manipulation',
    )

    await page.goto('/concepts/dom-manipulation')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 100 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      GET_COMPUTED_STYLE_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      TEMPLATE_ELEMENT_PATH,
    )

    await page.goto(TEMPLATE_ELEMENT_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 101 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/dom-manipulation',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute('href', REALM_PATH)

    await page.goto(REALM_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 102 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      TEMPLATE_ELEMENT_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/event-propagation-delegation',
    )

    await page.goto('/concepts/event-propagation-delegation')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 103 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute('href', REALM_PATH)
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      EVENT_HANDLER_SCOPE_PATH,
    )

    await page.goto(EVENT_HANDLER_SCOPE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 104 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/event-propagation-delegation',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/prevent-default-stop-propagation',
    )

    await page.goto('/concepts/prevent-default-stop-propagation')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 105 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      EVENT_HANDLER_SCOPE_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      CUSTOM_ELEMENTS_PATH,
    )

    await page.goto(CUSTOM_ELEMENTS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 106 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/prevent-default-stop-propagation',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      SHADOW_DOM_PATH,
    )

    await page.goto(SHADOW_DOM_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 107 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      CUSTOM_ELEMENTS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/timers',
    )

    await page.goto('/concepts/timers')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 108 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      SHADOW_DOM_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/event-loop',
    )

    await page.goto('/concepts/event-loop')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 109 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/timers',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      WEB_WORKER_PATH,
    )

    await page.goto(WEB_WORKER_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 110 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/event-loop',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      RELATIVE_URL_PATH,
    )

    await page.goto(RELATIVE_URL_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 111 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      WEB_WORKER_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      BTOA_TEXT_ENCODER_PATH,
    )

    await page.goto(BTOA_TEXT_ENCODER_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 112 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      RELATIVE_URL_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      WINDOW_POST_MESSAGE_PATH,
    )

    await page.goto(WINDOW_POST_MESSAGE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 113 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      BTOA_TEXT_ENCODER_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/json',
    )

    await page.goto('/concepts/json')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 114 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      WINDOW_POST_MESSAGE_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/object-literal-proto',
    )

    await page.goto(OBJECT_LITERAL_PROTO_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 115 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/json',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/structured-clone',
    )

    await page.goto('/concepts/structured-clone')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 116 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/object-literal-proto',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/promise',
    )

    await page.goto('/concepts/promise')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 117 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/structured-clone',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/microtask-queue',
    )

    await page.goto('/concepts/microtask-queue')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 118 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/promise',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/request-animation-frame',
    )

    await page.goto('/concepts/request-animation-frame')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 119 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/microtask-queue',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/promise-static-methods',
    )

    await page.goto('/concepts/promise-static-methods')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 120 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/request-animation-frame',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      PROMISE_MAP_SET_SUBCLASS_PATH,
    )

    await page.goto(PROMISE_MAP_SET_SUBCLASS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 121 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/promise-static-methods',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/mutation-observer',
    )

    await page.goto(MUTATION_OBSERVER_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 122 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      PROMISE_MAP_SET_SUBCLASS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/fetch',
    )

    await page.goto('/concepts/fetch')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 123 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/mutation-observer',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      ABORT_CONTROLLER_PATH,
    )

    await page.goto(ABORT_CONTROLLER_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 124 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/fetch',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      URL_SEARCH_PARAMS_PATH,
    )

    await page.goto(URL_SEARCH_PARAMS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 125 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      ABORT_CONTROLLER_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      LOCAL_STORAGE_PATH,
    )

    await page.goto(LOCAL_STORAGE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 126 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      URL_SEARCH_PARAMS_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      DOCUMENT_COOKIE_PATH,
    )

    await page.goto(DOCUMENT_COOKIE_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 127 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      LOCAL_STORAGE_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/generator',
    )

    await page.goto('/concepts/generator')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 128 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      DOCUMENT_COOKIE_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      GENERATOR_FINALLY_PATH,
    )

    await page.goto(GENERATOR_FINALLY_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 129 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/generator',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      YIELD_STAR_PATH,
    )

    await page.goto(YIELD_STAR_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 130 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      GENERATOR_FINALLY_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/async-await',
    )

    await page.goto('/concepts/async-await')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 131 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      YIELD_STAR_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      INDEXED_DB_PATH,
    )

    await page.goto(INDEXED_DB_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 132 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/async-await',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/error-handling',
    )

    await page.goto('/concepts/error-handling')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 133 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      INDEXED_DB_PATH,
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/error-objects',
    )

    await page.goto(ERROR_OBJECTS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 134 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/error-handling',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/uncaught-exceptions',
    )

    await page.goto(UNCAUGHT_EXCEPTIONS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 135 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/error-objects',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/dom-exception',
    )

    await page.goto(DOM_EXCEPTION_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 136 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/uncaught-exceptions',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/async-generator',
    )

    await page.goto('/concepts/async-generator')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 137 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/dom-exception',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/es-modules',
    )

    await page.goto('/concepts/es-modules')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 138 / 138')
    await expect(pager.getByRole('link')).toHaveCount(1)
    await expect(pager.getByRole('link')).toHaveAttribute('href', '/concepts/async-generator')

    await page.goto(FUNCTION_DEFINITIONS_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 18 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/property-keys',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/function-calls',
    )

    await page.goto(AUTOMATIC_SEMICOLON_INSERTION_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 20 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/function-calls',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/hoisting',
    )

    await page.goto(SWITCH_LET_PATH)
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager).toContainText('학습 순서 25 / 138')
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/tdz',
    )
    await expect(pager.getByRole('link', { name: /다음 개념/ })).toHaveAttribute(
      'href',
      '/concepts/property-attributes',
    )

    await page.goto('/concepts/hoisting')
    await waitForHydration(page)
    pager = page.getByRole('navigation', { name: '학습 순서' })
    await expect(pager.getByRole('link')).toHaveCount(2)
    await expect(pager.getByRole('link', { name: /이전 개념/ })).toHaveAttribute(
      'href',
      '/concepts/automatic-semicolon-insertion',
    )
    await pager.getByRole('link', { name: /다음 개념/ }).click()
    await expect(page).toHaveURL(/\/concepts\/scope-chain$/)
    expect(errors.messages).toEqual([])
  })
})
