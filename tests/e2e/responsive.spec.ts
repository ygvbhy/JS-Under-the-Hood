import { expect, test } from '@playwright/test'
import {
  CONCEPT_PATH,
  EQUALITY_PATH,
  EQUALITY_SIMULATOR_NAME,
  INCREMENT_PATH,
  INCREMENT_SIMULATOR_NAME,
  NUMBER_TYPE_PATH,
  SHORT_CIRCUIT_PATH,
  SHORT_CIRCUIT_SIMULATOR_NAME,
  FUNCTION_CALLS_PATH,
  FUNCTION_CALLS_SIMULATOR_NAME,
  HOISTING_PATH,
  HOISTING_SIMULATOR_NAME,
  PROPERTY_KEYS_PATH,
  PROPERTY_KEYS_SIMULATOR_NAME,
  SCOPE_CHAIN_PATH,
  SCOPE_CHAIN_SIMULATOR_NAME,
  BLOCK_SCOPE_PATH,
  BLOCK_SCOPE_SIMULATOR_NAME,
  TDZ_PATH,
  TDZ_SIMULATOR_NAME,
  PROPERTY_ATTRIBUTES_PATH,
  PROPERTY_ATTRIBUTES_SIMULATOR_NAME,
  NEW_OPERATOR_PATH,
  NEW_OPERATOR_SIMULATOR_NAME,
  PROTOTYPE_CHAIN_PATH,
  PROTOTYPE_CHAIN_SIMULATOR_NAME,
  PRIMITIVE_METHODS_PATH,
  THIS_BINDING_PATH,
  THIS_BINDING_SIMULATOR_NAME,
  EXECUTION_CONTEXT_PATH,
  EXECUTION_CONTEXT_SIMULATOR_NAME,
  CLOSURE_PATH,
  CLOSURE_SIMULATOR_NAME,
  FOR_LET_PATH,
  FOR_LET_SIMULATOR_NAME,
  DEFAULT_PARAMETERS_PATH,
  DEFAULT_PARAMETERS_SIMULATOR_NAME,
  ARGUMENTS_OBJECT_PATH,
  ARGUMENTS_OBJECT_SIMULATOR_NAME,
  CLASSLIST_STYLE_PATH,
  CLASSLIST_STYLE_SIMULATOR_NAME,
  DOM_MANIPULATION_PATH,
  DOM_MANIPULATION_SIMULATOR_NAME,
  TEMPLATE_ELEMENT_PATH,
  CUSTOM_ELEMENTS_PATH,
  URL_SEARCH_PARAMS_PATH,
  LOCAL_STORAGE_PATH,
  DOCUMENT_COOKIE_PATH,
  SHADOW_DOM_PATH,
  GLOBAL_OBJECT_PATH,
  IIFE_MODULE_PATTERN_PATH,
  CLASS_BASICS_PATH,
  CLASS_INHERITANCE_PATH,
  CLASS_INHERITANCE_SIMULATOR_NAME,
  CLASS_ACCESSORS_PATH,
  ARROW_FUNCTIONS_PATH,
  ARRAY_INDEX_LENGTH_PATH,
  ARRAY_INDEX_LENGTH_SIMULATOR_NAME,
  PROPERTY_ORDER_PATH,
  PROPERTY_ORDER_SIMULATOR_NAME,
  ARRAY_METHOD_PITFALLS_PATH,
  REGEXP_LASTINDEX_PATH,
  REGEXP_LASTINDEX_SIMULATOR_NAME,
  STRING_UTF16_PATH,
  STRING_UTF16_VIEW_NAME,
  NUMBER_PITFALLS_PATH,
  BIGINT_PATH,
  FUNCTION_DEFINITIONS_PATH,
  FUNCTION_NAME_PATH,
  FUNCTION_TOSTRING_PATH,
  ITERATOR_HELPERS_PATH,
  GROUP_BY_PATH,
  SET_METHODS_PATH,
  INNER_TEXT_PATH,
  TAGGED_TEMPLATES_PATH,
  AUTOMATIC_SEMICOLON_INSERTION_PATH,
  MUTATION_OBSERVER_PATH,
  MATH_PATH,
  RELATIONAL_COMPARISON_PATH,
  SWITCH_LET_PATH,
  ARRAY_SUBCLASS_PATH,
  ERROR_OBJECTS_PATH,
  PROXY_REFLECT_PATH,
  STATIC_PRIVATE_INHERITANCE_PATH,
  REGEXP_FLAGS_PATH,
  TYPE_CHECKING_PATH,
  OBJECT_LITERAL_PROTO_PATH,
  OPERATOR_PRECEDENCE_PATH,
  BITWISE_OPERATORS_PATH,
  PARSEINT_RADIX_PATH,
  LAZY_QUANTIFIERS_PATH,
  REFLECT_CONSTRUCT_PATH,
  ARRAY_LIKE_OBJECTS_PATH,
  REGEXP_CAPTURE_GROUPS_PATH,
  REALM_PATH,
  EVENT_HANDLER_SCOPE_PATH,
  NUMBER_STRING_CONVERSION_PATH,
  STRING_SYMBOL_DELEGATION_PATH,
  DOCUMENT_ALL_PATH,
  FORM_NAMED_ACCESS_PATH,
  FORM_DATA_PATH,
  GET_COMPUTED_STYLE_PATH,
  DOM_EXCEPTION_PATH,
  NUMBER_LIMITS_PATH,
  CLASS_COMPUTED_KEYS_PATH,
  SET_PROTOTYPE_OF_PATH,
  TYPED_ARRAY_PATH,
  PROMISE_MAP_SET_SUBCLASS_PATH,
  OPTIONAL_CHAINING_PATH,
  STRING_ESCAPES_PATH,
  CLASS_FIELD_ARROW_FUNCTIONS_PATH,
  DESTRUCTURING_ASSIGNMENT_PATH,
  YIELD_STAR_PATH,
  UNCAUGHT_EXCEPTIONS_PATH,
  NUMBER_PITFALLS_VIEW_NAME,
  ITERABLE_FOR_OF_PATH,
  ITERABLE_FOR_OF_SIMULATOR_NAME,
  MATCH_ALL_PATH,
  MATCH_ALL_SIMULATOR_NAME,
  DOM_TREE_NODES_PATH,
  LIVE_HTML_COLLECTION_PATH,
  LIVE_HTML_COLLECTION_SIMULATOR_NAME,
  HTML_ATTRIBUTE_DOM_PROPERTY_PATH,
  EVENT_PROPAGATION_DELEGATION_PATH,
  EVENT_PROPAGATION_DELEGATION_SIMULATOR_NAME,
  PREVENT_DEFAULT_STOP_PROPAGATION_PATH,
  TIMERS_PATH,
  EVENT_LOOP_PATH,
  EVENT_LOOP_SIMULATOR_NAME,
  WEB_WORKER_PATH,
  RELATIVE_URL_PATH,
  BTOA_TEXT_ENCODER_PATH,
  WINDOW_POST_MESSAGE_PATH,
  JSON_PATH,
  STRUCTURED_CLONE_PATH,
  FETCH_PATH,
  ABORT_CONTROLLER_PATH,
  CLASS_EXTENDS_NULL_PATH,
  SUPER_PROPERTY_ASSIGNMENT_PATH,
  ARRAY_JOIN_PATH,
  REGEXP_LOOKAROUND_PATH,
  REGEXP_WORD_BOUNDARY_PATH,
  REGEXP_ESCAPE_PATH,
  GENERATOR_FINALLY_PATH,
  MICROTASK_QUEUE_PATH,
  PROMISE_STATIC_METHODS_PATH,
  PROMISE_STATIC_METHODS_SIMULATOR_NAME,
  MICROTASK_QUEUE_SIMULATOR_NAME,
  REQUEST_ANIMATION_FRAME_PATH,
  REQUEST_ANIMATION_FRAME_SIMULATOR_NAME,
  GENERATOR_PATH,
  GENERATOR_SIMULATOR_NAME,
  ASYNC_AWAIT_PATH,
  ASYNC_AWAIT_SIMULATOR_NAME,
  INDEXED_DB_PATH,
  ERROR_HANDLING_PATH,
  ERROR_HANDLING_SIMULATOR_NAME,
  ASYNC_GENERATOR_PATH,
  ASYNC_GENERATOR_SIMULATOR_NAME,
  DATE_PATH,
  DATE_SIMULATOR_NAME,
  ES_MODULES_PATH,
  ES_MODULES_SIMULATOR_NAME,
  TO_PRIMITIVE_PATH,
  TO_PRIMITIVE_SIMULATOR_NAME,
  TO_PRIMITIVE_SCENARIO_ORDER,
  TO_PRIMITIVE_SCENARIO_OBJECT,
  TO_PRIMITIVE_SCENARIO_TYPE_ERROR,
  ARRAY_HOF_PATH,
  ARRAY_HOF_SIMULATOR_NAME,
  ARRAY_HOF_SCENARIO_PUSH,
  ARRAY_HOF_SCENARIO_POP_SHIFT,
  ARRAY_HOF_SCENARIO_FIND_HOLE,
  PROMISE_PATH,
  PROMISE_SIMULATOR_NAME,
  SCRIPT_ASYNC_DEFER_PATH,
  SET_MAP_PATH,
  SPREAD_DESTRUCTURING_PATH,
  STRING_REPLACE_SPLIT_PATH,
  SYMBOL_PATH,
  SWITCH_PATH,
  SWITCH_SIMULATOR_NAME,
  TYPE_COERCION_PATH,
  TYPE_COERCION_SIMULATOR_NAME,
  TYPEOF_PATH,
  VARIABLE_DECLARATION_PATH,
  DATA_TYPES_PATH,
  STRICT_MODE_PATH,
  EXPRESSIONS_STATEMENTS_PATH,
  waitForHydration,
} from './helpers'

// 두 프로젝트(desktop 1280px, mobile 375px)에서 모두 가로 스크롤이 생기지 않아야 한다.
for (const path of ['/', '/about', CONCEPT_PATH, '/404']) {
  test(`${path}: 가로 스크롤이 없다`, async ({ page }) => {
    await page.goto(path)
    await waitForHydration(page)
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
  })
}

test('개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(CONCEPT_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: '원시 값과 객체 시뮬레이터' })
  for (const scenario of ['재할당', '변경', '함수에 전달']) {
    await region.getByRole('radio', { name: scenario }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${SHORT_CIRCUIT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SHORT_CIRCUIT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('단축 평가 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(SHORT_CIRCUIT_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: SHORT_CIRCUIT_SIMULATOR_NAME })
  for (const scenario of ['값을 돌려줌', '오른쪽 건너뛰기', '?? 와 ||', '?. 체인']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${TYPE_COERCION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TYPE_COERCION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('암묵적 타입 변환 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(TYPE_COERCION_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: TYPE_COERCION_SIMULATOR_NAME })
  for (const scenario of ['+ 의 순서', '- 와 + 섞기', '> 비교']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${EQUALITY_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(EQUALITY_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${NUMBER_TYPE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(NUMBER_TYPE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${TYPEOF_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TYPEOF_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('동등 비교 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(EQUALITY_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: EQUALITY_SIMULATOR_NAME })
  for (const scenario of ['숫자와 문자열', '불리언과 비교', 'null과 undefined']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${INCREMENT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(INCREMENT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('증감 연산자 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(INCREMENT_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: INCREMENT_SIMULATOR_NAME })
  for (const scenario of ['후위와 전위', '자기 자신에 대입', '피연산자 평가 순서']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${SWITCH_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SWITCH_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('switch와 break·continue 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(SWITCH_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: SWITCH_SIMULATOR_NAME })
  for (const scenario of ['break가 없을 때', '반복문의 break와 continue', '반복문 안의 switch']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${PROPERTY_KEYS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROPERTY_KEYS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('프로퍼티 키 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(PROPERTY_KEYS_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: PROPERTY_KEYS_SIMULATOR_NAME })
  for (const scenario of ['숫자 키와 문자열 키', '점 표기와 대괄호 표기', '추가·갱신·삭제']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${FUNCTION_CALLS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FUNCTION_CALLS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('함수 호출 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(FUNCTION_CALLS_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: FUNCTION_CALLS_SIMULATOR_NAME })
  for (const scenario of ['인수 개수가 다를 때', 'return이 없을 때', '인수 평가 순서']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${HOISTING_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(HOISTING_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('호이스팅 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(HOISTING_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: HOISTING_SIMULATOR_NAME })
  for (const scenario of [
    'var 선언 전 참조',
    '함수 선언과 함수 표현식',
    '같은 이름의 var와 함수',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${SCOPE_CHAIN_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SCOPE_CHAIN_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('스코프 체인 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(SCOPE_CHAIN_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: SCOPE_CHAIN_SIMULATOR_NAME })
  for (const scenario of ['스코프 체인', '렉시컬 스코프', '가려진 이름과 선언 처리']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${BLOCK_SCOPE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(BLOCK_SCOPE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('블록 스코프 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(BLOCK_SCOPE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: BLOCK_SCOPE_SIMULATOR_NAME })
  for (const scenario of ['블록 안의 var와 let', '함수 안의 블록', '암묵적 전역']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${TDZ_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TDZ_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('TDZ 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(TDZ_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: TDZ_SIMULATOR_NAME })
  for (const scenario of ['선언 전에 읽기', '안쪽 블록의 가림', '시점이 정한다']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${PROPERTY_ATTRIBUTES_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROPERTY_ATTRIBUTES_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('프로퍼티 어트리뷰트 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(PROPERTY_ATTRIBUTES_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: PROPERTY_ATTRIBUTES_SIMULATOR_NAME })
  for (const scenario of [
    '쓰기 금지: sloppy mode',
    '쓰기 금지: strict mode',
    'getter는 읽을 때 호출된다',
    'freeze는 얕다',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${NEW_OPERATOR_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(NEW_OPERATOR_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('new 연산자 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(NEW_OPERATOR_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: NEW_OPERATOR_SIMULATOR_NAME })
  for (const scenario of [
    '객체 두 개 만들기',
    '객체를 return하면',
    '원시 값을 return하면',
    'new 없이 호출하면',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${PROTOTYPE_CHAIN_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROTOTYPE_CHAIN_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('프로토타입 체인 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(PROTOTYPE_CHAIN_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: PROTOTYPE_CHAIN_SIMULATOR_NAME })
  for (const scenario of [
    '프로토타입 체인',
    'prototype 프로퍼티와 [[Prototype]]',
    '대입과 섀도잉',
    'instanceof',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${THIS_BINDING_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(THIS_BINDING_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('this 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(THIS_BINDING_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: THIS_BINDING_SIMULATOR_NAME })
  for (const scenario of [
    '메서드를 꺼내 호출하면',
    '콜백으로 넘기면',
    'bind한 함수를 다시 부르면',
    '괄호와 쉼표',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${EXECUTION_CONTEXT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(EXECUTION_CONTEXT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('실행 컨텍스트 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(EXECUTION_CONTEXT_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: EXECUTION_CONTEXT_SIMULATOR_NAME })
  for (const scenario of [
    '호출 스택',
    '이름 찾기와 정의한 곳',
    '블록의 환경 교체와 복원',
    'this 바인딩의 위치',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${CLOSURE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLOSURE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('클로저 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(CLOSURE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: CLOSURE_SIMULATOR_NAME })
  for (const scenario of [
    '바깥 함수가 끝난 뒤에도 남는 환경',
    '호출마다 새 환경',
    '같은 호출의 함수들은 환경을 공유',
    '값이 아니라 바인딩',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${FOR_LET_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FOR_LET_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('for 문의 let 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(FOR_LET_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: FOR_LET_SIMULATOR_NAME })
  for (const scenario of [
    'var: 함수들이 같은 i를 가리킴',
    'let: 반복마다 새 레코드',
    '새 바인딩은 본문 뒤, 증가식 앞',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${DEFAULT_PARAMETERS_PATH}: 매개변수 기본값 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DEFAULT_PARAMETERS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('매개변수 기본값 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(DEFAULT_PARAMETERS_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: DEFAULT_PARAMETERS_SIMULATOR_NAME })
  for (const scenario of ['기본값 안의 함수와 본문 var', '같은 이름의 var']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${ARGUMENTS_OBJECT_PATH}: arguments 객체 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARGUMENTS_OBJECT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('arguments 객체 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ARGUMENTS_OBJECT_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ARGUMENTS_OBJECT_SIMULATOR_NAME })
  for (const scenario of ['예제 1: 양방향', '예제 3: 연결이 끊기는 조작']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${CLASSLIST_STYLE_PATH}: classList와 style 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLASSLIST_STYLE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('classList와 style 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(CLASSLIST_STYLE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: CLASSLIST_STYLE_SIMULATOR_NAME })
  for (const scenario of [
    '예제 2: style과 style 어트리뷰트',
    '예제 5: classList와 class 어트리뷰트',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${DOM_MANIPULATION_PATH}: DOM 조작 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DOM_MANIPULATION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('DOM 조작 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(DOM_MANIPULATION_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: DOM_MANIPULATION_SIMULATOR_NAME })
  for (const scenario of ['예제 1: innerHTML +=', '예제 3: 이미 있는 노드 넣기']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${TEMPLATE_ELEMENT_PATH}: template 요소 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TEMPLATE_ELEMENT_PATH)
  await waitForHydration(page)
  await expect(page.getByRole('region', { name: /예제 결과 표/ }).first()).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${URL_SEARCH_PARAMS_PATH}: URLSearchParams 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(URL_SEARCH_PARAMS_PATH)
  await waitForHydration(page)
  await expect(page.getByRole('region', { name: /예제 결과 표/ }).first()).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${LOCAL_STORAGE_PATH}: localStorage 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(LOCAL_STORAGE_PATH)
  await waitForHydration(page)
  await expect(page.getByRole('region', { name: /예제 결과 표/ }).first()).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DOCUMENT_COOKIE_PATH}: document.cookie 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DOCUMENT_COOKIE_PATH)
  await waitForHydration(page)
  for (const name of ['대입한 문자열과 읽은 값 표', '예제 결과 표']) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SHADOW_DOM_PATH}: Shadow DOM 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SHADOW_DOM_PATH)
  await waitForHydration(page)
  for (const name of [
    '문서의 규칙과 안쪽 요소의 값 표',
    '안쪽 요소를 찾는 코드와 값 표',
    '예제 결과 표',
  ]) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CUSTOM_ELEMENTS_PATH}: 사용자 정의 요소 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CUSTOM_ELEMENTS_PATH)
  await waitForHydration(page)
  await expect(page.getByRole('region', { name: /예제 결과 표/ }).first()).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${PRIMITIVE_METHODS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PRIMITIVE_METHODS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${GLOBAL_OBJECT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(GLOBAL_OBJECT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${IIFE_MODULE_PATTERN_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(IIFE_MODULE_PATTERN_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CLASS_BASICS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLASS_BASICS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CLASS_INHERITANCE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLASS_INHERITANCE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('클래스 상속과 super 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(CLASS_INHERITANCE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: CLASS_INHERITANCE_SIMULATOR_NAME })
  for (const scenario of [
    '파생 클래스 객체 만들기',
    'super() 전에 this',
    'super.method() 호출',
    '필드 초기화 순서',
  ]) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

// 문서 전체(scrollWidth)를 보므로 개념 페이지 하단의 학습 순서 이전/다음 영역도 함께 검사된다.
// 제목이 긴 개념(closure, hoisting)에서 하단 내비게이션이 보이는 상태로 확인한다.
for (const path of [CLOSURE_PATH, HOISTING_PATH]) {
  test(`${path}: 하단 학습 순서 내비게이션이 있어도 가로 스크롤이 없다`, async ({ page }) => {
    await page.goto(path)
    await waitForHydration(page)
    const pager = page.getByRole('navigation', { name: '학습 순서' })
    await pager.scrollIntoViewIfNeeded()
    await expect(pager).toBeVisible()
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
  })
}

test(`${ARROW_FUNCTIONS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARROW_FUNCTIONS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ARRAY_INDEX_LENGTH_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARRAY_INDEX_LENGTH_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('배열은 객체다 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ARRAY_INDEX_LENGTH_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ARRAY_INDEX_LENGTH_SIMULATOR_NAME })
  for (const scenario of ['인덱스와 length', 'length 줄이고 늘리기', '구멍과 undefined']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${PROPERTY_ORDER_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROPERTY_ORDER_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('프로퍼티 순서 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(PROPERTY_ORDER_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: PROPERTY_ORDER_SIMULATOR_NAME })
  for (const scenario of ['키를 하나씩 추가', '다시 대입과 delete', '배열 인덱스가 아닌 숫자 키']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${ARRAY_METHOD_PITFALLS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARRAY_METHOD_PITFALLS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REGEXP_LASTINDEX_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REGEXP_LASTINDEX_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('정규 표현식의 g 플래그 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(REGEXP_LASTINDEX_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: REGEXP_LASTINDEX_SIMULATOR_NAME })
  for (const scenario of ['test 결과가 번갈아', 'exec로 모두 찾기', 'filter와 test']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${STRING_UTF16_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STRING_UTF16_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('문자열 길이와 UTF-16 개념 페이지: 코드 유닛 보기의 문자열을 바꿔도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(STRING_UTF16_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: STRING_UTF16_VIEW_NAME })
  for (const label of ['a😀b', '가나', 'é (한 코드 포인트)', 'é (e + 결합 부호)', '가족 이모지']) {
    await region.getByRole('radio', { name: label, exact: true }).check()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  }
})

test(`${NUMBER_PITFALLS_PATH}: 숫자의 함정 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(NUMBER_PITFALLS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('숫자의 함정 개념 페이지: 반올림 판정 보기의 프리셋을 바꿔도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(NUMBER_PITFALLS_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: NUMBER_PITFALLS_VIEW_NAME })
  for (const label of [
    '(1.005).toFixed(2)',
    '(1.015).toFixed(2)',
    '(8.345).toFixed(2)',
    '(2.5).toFixed(0)',
    '(0.125).toFixed(2)',
    '(-2.5).toFixed(0)',
  ]) {
    await region.getByRole('radio', { name: label, exact: true }).check()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  }
})

test(`${STRING_REPLACE_SPLIT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STRING_REPLACE_SPLIT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${STRUCTURED_CLONE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STRUCTURED_CLONE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CLASS_ACCESSORS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLASS_ACCESSORS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${VARIABLE_DECLARATION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(VARIABLE_DECLARATION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${EXPRESSIONS_STATEMENTS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(EXPRESSIONS_STATEMENTS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DATA_TYPES_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DATA_TYPES_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${STRICT_MODE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STRICT_MODE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${MATCH_ALL_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(MATCH_ALL_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('matchAll 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(MATCH_ALL_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: MATCH_ALL_SIMULATOR_NAME })
  for (const scenario of ['다음 매치를 하나씩', 'lastIndex 이어받기와 빈 매치']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${SYMBOL_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SYMBOL_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ITERABLE_FOR_OF_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ITERABLE_FOR_OF_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('이터러블과 for...of 개념 페이지: 시뮬레이터를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ITERABLE_FOR_OF_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ITERABLE_FOR_OF_SIMULATOR_NAME })
  for (const scenario of ['배열을 for...of로', '직접 만든 이터러블과 break']) {
    await region.getByRole('radio', { name: scenario, exact: true }).check()
    const next = region.getByRole('button', { name: '다음' })
    while (await next.isEnabled()) {
      await next.click()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      )
      expect(overflow).toBeLessThanOrEqual(0)
    }
  }
})

test(`${SPREAD_DESTRUCTURING_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SPREAD_DESTRUCTURING_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SET_MAP_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SET_MAP_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SCRIPT_ASYNC_DEFER_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SCRIPT_ASYNC_DEFER_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DOM_TREE_NODES_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DOM_TREE_NODES_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${LIVE_HTML_COLLECTION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(LIVE_HTML_COLLECTION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('HTMLCollection은 살아 있다 개념 페이지: 정적인 NodeList 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(LIVE_HTML_COLLECTION_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: LIVE_HTML_COLLECTION_SIMULATOR_NAME })
  await region.getByRole('radio', { name: '정적인 NodeList', exact: true }).check()
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 17; i++) await next.click()
  await expect(region.getByText(/^단계 18 \/ 18$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${HTML_ATTRIBUTE_DOM_PROPERTY_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(HTML_ATTRIBUTE_DOM_PROPERTY_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${EVENT_PROPAGATION_DELEGATION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(EVENT_PROPAGATION_DELEGATION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${PREVENT_DEFAULT_STOP_PROPAGATION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PREVENT_DEFAULT_STOP_PROPAGATION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('이벤트 전파와 위임 개념 페이지: 아이콘을 클릭 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(EVENT_PROPAGATION_DELEGATION_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: EVENT_PROPAGATION_DELEGATION_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 15; i++) await next.click()
  await expect(region.getByText(/^단계 16 \/ 16$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${TIMERS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TIMERS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${EVENT_LOOP_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(EVENT_LOOP_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('이벤트 루프 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(EVENT_LOOP_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: EVENT_LOOP_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 11; i++) await next.click()
  await expect(region.getByText(/^단계 12 \/ 12$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${WEB_WORKER_PATH}: Web Worker 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(WEB_WORKER_PATH)
  await waitForHydration(page)
  for (const name of ['페이지와 워커에 있는 것 표', '예제 결과 표']) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${RELATIVE_URL_PATH}: 상대 주소 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(RELATIVE_URL_PATH)
  await waitForHydration(page)
  for (const name of [
    '입력과 두 기준의 주소 표',
    'base 요소가 있을 때의 코드와 값 표',
    '예제 결과 표',
  ]) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${BTOA_TEXT_ENCODER_PATH}: btoa와 TextEncoder 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(BTOA_TEXT_ENCODER_PATH)
  await waitForHydration(page)
  for (const name of [
    '글자와 두 가지 base64 표',
    '입력과 되돌린 결과 표',
    '바이트와 디코드한 글자 표',
    '예제 결과 표',
  ]) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${WINDOW_POST_MESSAGE_PATH}: window.postMessage 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(WINDOW_POST_MESSAGE_PATH)
  await waitForHydration(page)
  for (const name of ['둘째 인수와 결과 표', 'iframe과 출처 표', '예제 결과 표']) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${JSON_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(JSON_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${FETCH_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FETCH_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ABORT_CONTROLLER_PATH}: AbortController 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ABORT_CONTROLLER_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CLASS_EXTENDS_NULL_PATH}: class extends null 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLASS_EXTENDS_NULL_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SUPER_PROPERTY_ASSIGNMENT_PATH}: super 프로퍼티 대입 가로 스크롤이 없다`, async ({
  page,
}) => {
  await page.goto(SUPER_PROPERTY_ASSIGNMENT_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ARRAY_JOIN_PATH}: 배열의 문자열 변환 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARRAY_JOIN_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REGEXP_LOOKAROUND_PATH}: 정규식 전방·후방 탐색 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REGEXP_LOOKAROUND_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REGEXP_WORD_BOUNDARY_PATH}: 정규식 단어 경계 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REGEXP_WORD_BOUNDARY_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REGEXP_ESCAPE_PATH}: RegExp.escape 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REGEXP_ESCAPE_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${GENERATOR_FINALLY_PATH}: 제너레이터의 finally 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(GENERATOR_FINALLY_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${PROMISE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROMISE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('프로미스 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(PROMISE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: PROMISE_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 10; i++) await next.click()
  await expect(region.getByText(/^단계 11 \/ 11$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${MICROTASK_QUEUE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(MICROTASK_QUEUE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('마이크로태스크 큐 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(MICROTASK_QUEUE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: MICROTASK_QUEUE_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 15; i++) await next.click()
  await expect(region.getByText(/^단계 16 \/ 16$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REQUEST_ANIMATION_FRAME_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REQUEST_ANIMATION_FRAME_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('requestAnimationFrame 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(REQUEST_ANIMATION_FRAME_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: REQUEST_ANIMATION_FRAME_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 17; i++) await next.click()
  await expect(region.getByText(/^단계 18 \/ 18$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${BIGINT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(BIGINT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${FUNCTION_DEFINITIONS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FUNCTION_DEFINITIONS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${FUNCTION_TOSTRING_PATH}: 함수의 toString 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FUNCTION_TOSTRING_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ITERATOR_HELPERS_PATH}: 이터레이터 헬퍼 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ITERATOR_HELPERS_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${GROUP_BY_PATH}: Object.groupBy와 Map.groupBy 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(GROUP_BY_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SET_METHODS_PATH}: Set 집합 메서드 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SET_METHODS_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${INNER_TEXT_PATH}: innerText와 textContent 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(INNER_TEXT_PATH)
  await waitForHydration(page)
  await expect(page.getByRole('region', { name: /예제 결과 표/ }).first()).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${FUNCTION_NAME_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FUNCTION_NAME_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${TAGGED_TEMPLATES_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TAGGED_TEMPLATES_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${AUTOMATIC_SEMICOLON_INSERTION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(AUTOMATIC_SEMICOLON_INSERTION_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${UNCAUGHT_EXCEPTIONS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(UNCAUGHT_EXCEPTIONS_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${MUTATION_OBSERVER_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(MUTATION_OBSERVER_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${MATH_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(MATH_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${RELATIONAL_COMPARISON_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(RELATIONAL_COMPARISON_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SWITCH_LET_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SWITCH_LET_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ARRAY_SUBCLASS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARRAY_SUBCLASS_PATH)
  await waitForHydration(page)
  for (const name of [
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '생성 경로 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ERROR_OBJECTS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ERROR_OBJECTS_PATH)
  await waitForHydration(page)
  for (const name of [
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    'name 지정 방법 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    'toString 규칙 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${PROXY_REFLECT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROXY_REFLECT_PATH)
  await waitForHydration(page)
  for (const name of [
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '연산과 트랩 대응 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '실패 알림 비교 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${STATIC_PRIVATE_INHERITANCE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STATIC_PRIVATE_INHERITANCE_PATH)
  await waitForHydration(page)
  for (const name of [
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    'private 요소 위치 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REGEXP_FLAGS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REGEXP_FLAGS_PATH)
  await waitForHydration(page)
  for (const name of [
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '플래그 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${TYPE_CHECKING_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TYPE_CHECKING_PATH)
  await waitForHydration(page)
  for (const name of [
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '확인 방법 비교표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${GENERATOR_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(GENERATOR_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('제너레이터 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(GENERATOR_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: GENERATOR_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 16; i++) await next.click()
  await expect(region.getByText(/^단계 17 \/ 17$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ASYNC_AWAIT_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ASYNC_AWAIT_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('async/await 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ASYNC_AWAIT_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ASYNC_AWAIT_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 13; i++) await next.click()
  await expect(region.getByText(/^단계 14 \/ 14$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${INDEXED_DB_PATH}: IndexedDB 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(INDEXED_DB_PATH)
  await waitForHydration(page)
  for (const name of ['예제 결과 표', '기다린 것과 다음 put 표', '트랜잭션이 끝나는 방식 표']) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ERROR_HANDLING_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ERROR_HANDLING_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('try/catch/finally 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ERROR_HANDLING_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ERROR_HANDLING_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 7; i++) await next.click()
  await expect(region.getByText(/^단계 8 \/ 8$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ASYNC_GENERATOR_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ASYNC_GENERATOR_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('async 제너레이터 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ASYNC_GENERATOR_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ASYNC_GENERATOR_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 19; i++) await next.click()
  await expect(region.getByText(/^단계 20 \/ 20$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('async 제너레이터 개념 페이지: 두 번째 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ASYNC_GENERATOR_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ASYNC_GENERATOR_SIMULATOR_NAME })
  await region.getByRole('radio', { name: 'for await의 break' }).click()
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 14; i++) await next.click()
  await expect(region.getByText(/^단계 15 \/ 15$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DATE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DATE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('Date 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(DATE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: DATE_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 7; i++) await next.click()
  await expect(region.getByText(/^단계 8 \/ 8$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('Date 개념 페이지: 두 번째 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(DATE_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: DATE_SIMULATOR_NAME })
  await region.getByRole('radio', { name: '생성자 인수 넘침' }).click()
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 9; i++) await next.click()
  await expect(region.getByText(/^단계 10 \/ 10$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${TO_PRIMITIVE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TO_PRIMITIVE_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

for (const scenario of [
  TO_PRIMITIVE_SCENARIO_ORDER,
  TO_PRIMITIVE_SCENARIO_OBJECT,
  TO_PRIMITIVE_SCENARIO_TYPE_ERROR,
]) {
  test(`객체를 원시 값으로 개념 페이지: '${scenario}' 시나리오를 끝까지 진행해도 가로 스크롤이 없다`, async ({
    page,
  }) => {
    await page.goto(TO_PRIMITIVE_PATH)
    await waitForHydration(page)
    const region = page.getByRole('region', { name: TO_PRIMITIVE_SIMULATOR_NAME })
    await region.getByRole('radio', { name: scenario }).click()
    const next = region.getByRole('button', { name: '다음' })
    // 시나리오별 단계 수를 고정하지 않고 '다음'이 비활성화될 때(마지막 단계)까지 진행한다.
    while (await next.isEnabled()) await next.click()
    await expect(next).toBeDisabled()
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
  })
}

test(`${ARRAY_HOF_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARRAY_HOF_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

for (const scenario of [
  ARRAY_HOF_SCENARIO_PUSH,
  ARRAY_HOF_SCENARIO_POP_SHIFT,
  ARRAY_HOF_SCENARIO_FIND_HOLE,
]) {
  test(`배열 고차 함수 개념 페이지: '${scenario}' 시나리오를 끝까지 진행해도 가로 스크롤이 없다`, async ({
    page,
  }) => {
    await page.goto(ARRAY_HOF_PATH)
    await waitForHydration(page)
    const region = page.getByRole('region', { name: ARRAY_HOF_SIMULATOR_NAME })
    await region.getByRole('radio', { name: scenario }).click()
    const next = region.getByRole('button', { name: '다음' })
    // 시나리오별 단계 수를 고정하지 않고 '다음'이 비활성화될 때(마지막 단계)까지 진행한다.
    while (await next.isEnabled()) await next.click()
    await expect(next).toBeDisabled()
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
  })
}

test(`${ES_MODULES_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ES_MODULES_PATH)
  await waitForHydration(page)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('ES 모듈 개념 페이지: 첫 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({ page }) => {
  await page.goto(ES_MODULES_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ES_MODULES_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 7; i++) await next.click()
  await expect(region.getByText(/^단계 8 \/ 8$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('ES 모듈 개념 페이지: 순환 import 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(ES_MODULES_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: ES_MODULES_SIMULATOR_NAME })
  await region.getByRole('radio', { name: '순환 import와 초기화 전', exact: true }).check()
  const next = region.getByRole('button', { name: '다음' })
  for (let i = 0; i < 11; i++) await next.click()
  await expect(region.getByText(/^단계 12 \/ 12$/)).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('Promise 정적 메서드 개념 페이지: 두 시나리오를 끝까지 진행해도 가로 스크롤이 없다', async ({
  page,
}) => {
  await page.goto(PROMISE_STATIC_METHODS_PATH)
  await waitForHydration(page)
  const region = page.getByRole('region', { name: PROMISE_STATIC_METHODS_SIMULATOR_NAME })
  const next = region.getByRole('button', { name: '다음' })
  const noOverflow = async () => {
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
  }
  for (let i = 0; i < 17; i++) await next.click()
  await expect(region.getByText(/^단계 18 \/ 18$/)).toBeVisible()
  await noOverflow()
  await region.getByRole('radio', { name: '하나가 거부될 때', exact: true }).check()
  for (let i = 0; i < 14; i++) await next.click()
  await expect(region.getByText(/^단계 15 \/ 15$/)).toBeVisible()
  await noOverflow()
})

test(`${OBJECT_LITERAL_PROTO_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(OBJECT_LITERAL_PROTO_PATH)
  await waitForHydration(page)
  for (const name of [
    '쓰는 방식별 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${OPERATOR_PRECEDENCE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(OPERATOR_PRECEDENCE_PATH)
  await waitForHydration(page)
  for (const name of [
    '묶음과 평가 순서 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${BITWISE_OPERATORS_PATH}: 비트 연산자 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(BITWISE_OPERATORS_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${PARSEINT_RADIX_PATH}: parseInt의 기수 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PARSEINT_RADIX_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${LAZY_QUANTIFIERS_PATH}: 게으른 수량자 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(LAZY_QUANTIFIERS_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REFLECT_CONSTRUCT_PATH}: Reflect.construct와 함수 프록시 가로 스크롤이 없다`, async ({
  page,
}) => {
  await page.goto(REFLECT_CONSTRUCT_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${ARRAY_LIKE_OBJECTS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(ARRAY_LIKE_OBJECTS_PATH)
  await waitForHydration(page)
  for (const name of [
    '빌려 쓴 배열 메서드 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REGEXP_CAPTURE_GROUPS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REGEXP_CAPTURE_GROUPS_PATH)
  await waitForHydration(page)
  for (const name of [
    '캡처 그룹 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${REALM_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(REALM_PATH)
  await waitForHydration(page)
  for (const name of [
    '확인 방법 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${EVENT_HANDLER_SCOPE_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(EVENT_HANDLER_SCOPE_PATH)
  await waitForHydration(page)
  for (const name of [
    '핸들러별 스코프 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${NUMBER_STRING_CONVERSION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(NUMBER_STRING_CONVERSION_PATH)
  await waitForHydration(page)
  for (const name of [
    '문자열을 숫자로 읽는 규칙 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '숫자를 문자열로 쓰는 규칙 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${STRING_SYMBOL_DELEGATION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STRING_SYMBOL_DELEGATION_PATH)
  await waitForHydration(page)
  for (const name of [
    '메서드별 규칙 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DOCUMENT_ALL_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DOCUMENT_ALL_PATH)
  await waitForHydration(page)
  for (const name of [
    '식별 정리표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
  ]) {
    await expect(page.getByRole('region', { name })).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${FORM_NAMED_ACCESS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FORM_NAMED_ACCESS_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${FORM_DATA_PATH}: FormData 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(FORM_DATA_PATH)
  await waitForHydration(page)
  for (const name of ['항목이 되는 컨트롤 표', '예제 결과 표']) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${GET_COMPUTED_STYLE_PATH}: getComputedStyle 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(GET_COMPUTED_STYLE_PATH)
  await waitForHydration(page)
  for (const name of ['적은 값과 읽은 값 표', '예제 결과 표']) {
    await expect(
      page.getByRole('region', { name: `${name}(좁은 화면에서는 가로로 스크롤할 수 있습니다)` }),
    ).toBeVisible()
  }
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DOM_EXCEPTION_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DOM_EXCEPTION_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${NUMBER_LIMITS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(NUMBER_LIMITS_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CLASS_COMPUTED_KEYS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(CLASS_COMPUTED_KEYS_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${SET_PROTOTYPE_OF_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(SET_PROTOTYPE_OF_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${TYPED_ARRAY_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(TYPED_ARRAY_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${PROMISE_MAP_SET_SUBCLASS_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(PROMISE_MAP_SET_SUBCLASS_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${OPTIONAL_CHAINING_PATH}: 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(OPTIONAL_CHAINING_PATH)
  await waitForHydration(page)
  await expect(
    page.getByRole('region', {
      name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
    }),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${STRING_ESCAPES_PATH}: 문자열 이스케이프 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(STRING_ESCAPES_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${CLASS_FIELD_ARROW_FUNCTIONS_PATH}: 클래스 필드의 화살표 함수 가로 스크롤이 없다`, async ({
  page,
}) => {
  await page.goto(CLASS_FIELD_ARROW_FUNCTIONS_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${DESTRUCTURING_ASSIGNMENT_PATH}: 할당 디스트럭처링 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(DESTRUCTURING_ASSIGNMENT_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test(`${YIELD_STAR_PATH}: yield* 가로 스크롤이 없다`, async ({ page }) => {
  await page.goto(YIELD_STAR_PATH)
  await waitForHydration(page)
  await expect(
    page
      .getByRole('region', {
        name: '예제 결과 표(좁은 화면에서는 가로로 스크롤할 수 있습니다)',
      })
      .first(),
  ).toBeVisible()
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})

test('홈 학습 순서 보기: 가로 스크롤이 없다', async ({ page }) => {
  await page.goto('/?view=order')
  await waitForHydration(page)
  await expect(page.getByRole('article')).toHaveCount(138)
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth)
})
