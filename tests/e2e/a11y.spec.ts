import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import {
  CONCEPT_PATH,
  EQUALITY_PATH,
  EQUALITY_SIMULATOR_NAME,
  INCREMENT_PATH,
  INCREMENT_SIMULATOR_NAME,
  NUMBER_TYPE_PATH,
  SHORT_CIRCUIT_PATH,
  SHORT_CIRCUIT_SIMULATOR_NAME,
  SIMULATOR_NAME,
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
  ARRAY_HOF_PATH,
  ARRAY_HOF_SIMULATOR_NAME,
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

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

// critical·serious 위반만 실패로 본다. 위반 내용은 실패 메시지에 요약해 보여 준다.
async function expectNoSeriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
  const summary = serious.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => ({
      target: n.target,
      summary: n.failureSummary,
    })),
  }))
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([])
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`axe (${colorScheme})`, () => {
    test.use({ colorScheme })

    test('홈', async ({ page }) => {
      await page.goto('/')
      await waitForHydration(page)
      await expectNoSeriousViolations(page)
    })

    test('홈: 검색 결과 / 결과 없음', async ({ page }) => {
      await page.goto('/?q=' + encodeURIComponent('객체'))
      await waitForHydration(page)
      await expectNoSeriousViolations(page)
      await page.goto('/?q=zzz')
      await waitForHydration(page)
      await expectNoSeriousViolations(page)
    })

    test('홈: 학습 순서 보기', async ({ page }) => {
      await page.goto('/?view=order')
      await waitForHydration(page)
      await expect(page.getByRole('heading', { level: 3, name: '학습 순서' })).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지', async ({ page }) => {
      await page.goto(CONCEPT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(CONCEPT_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: SIMULATOR_NAME })
      for (const scenario of ['재할당', '변경', '함수에 전달']) {
        await region.getByRole('radio', { name: scenario }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 변경됨 배지, 접근할 수 없는 객체 등 단계마다 달라지는 표시를 모두 검사한다
        for (let i = 0; i < 8 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
      }
    })

    test('개념 페이지: 단축 평가', async ({ page }) => {
      await page.goto(SHORT_CIRCUIT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 단축 평가 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌리므로 기본 30초에 가깝다
      await page.goto(SHORT_CIRCUIT_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: SHORT_CIRCUIT_SIMULATOR_NAME })
      for (const scenario of ['값을 돌려줌', '오른쪽 건너뛰기', '?? 와 ||', '?. 체인']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 평가 안 함·결과·새로 생김 표시는 홀수 단계에 몰려 있지 않으므로(시나리오마다 짝수 단계에도 있다)
        // 마지막 단계까지 모든 단계를 검사한다. 시나리오의 단계 수는 모두 12 이하다.
        for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 암묵적 타입 변환', async ({ page }) => {
      await page.goto(TYPE_COERCION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 암묵적 타입 변환 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌리므로 기본 30초에 가깝다
      await page.goto(TYPE_COERCION_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: TYPE_COERCION_SIMULATOR_NAME })
      for (const scenario of ['+ 의 순서', '- 와 + 섞기', '> 비교']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 10 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 동등 비교', async ({ page }) => {
      await page.goto(EQUALITY_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 숫자 타입', async ({ page }) => {
      await page.goto(NUMBER_TYPE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: typeof 연산자', async ({ page }) => {
      await page.goto(TYPEOF_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 증감 연산자', async ({ page }) => {
      await page.goto(INCREMENT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 증감 연산자 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌리므로 기본 30초에 가깝다
      await page.goto(INCREMENT_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: INCREMENT_SIMULATOR_NAME })
      for (const scenario of ['후위와 전위', '자기 자신에 대입', '피연산자 평가 순서']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 10 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: switch와 break·continue', async ({ page }) => {
      await page.goto(SWITCH_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: switch와 break·continue 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오(9/17/21단계)의 모든 단계에서 axe를 돌린다
      await page.goto(SWITCH_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: SWITCH_SIMULATOR_NAME })
      for (const scenario of [
        'break가 없을 때',
        '반복문의 break와 continue',
        '반복문 안의 switch',
      ]) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 21 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 25 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 프로퍼티 키', async ({ page }) => {
      await page.goto(PROPERTY_KEYS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 프로퍼티 키 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오(9/7/10단계)의 모든 단계에서 axe를 돌린다
      await page.goto(PROPERTY_KEYS_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: PROPERTY_KEYS_SIMULATOR_NAME })
      for (const scenario of ['숫자 키와 문자열 키', '점 표기와 대괄호 표기', '추가·갱신·삭제']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 10 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 함수 호출', async ({ page }) => {
      await page.goto(FUNCTION_CALLS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 함수 호출 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오(10/15/12단계)의 모든 단계에서 axe를 돌린다
      await page.goto(FUNCTION_CALLS_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: FUNCTION_CALLS_SIMULATOR_NAME })
      for (const scenario of ['인수 개수가 다를 때', 'return이 없을 때', '인수 평가 순서']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 15 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 18 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 호이스팅', async ({ page }) => {
      await page.goto(HOISTING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 호이스팅 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오(5/8/6단계)의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 8 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 10 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 스코프 체인', async ({ page }) => {
      await page.goto(SCOPE_CHAIN_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 스코프 체인 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오(15/11/10단계)의 모든 단계에서 axe를 돌린다
      await page.goto(SCOPE_CHAIN_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: SCOPE_CHAIN_SIMULATOR_NAME })
      for (const scenario of ['스코프 체인', '렉시컬 스코프', '가려진 이름과 선언 처리']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 15 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 블록 스코프', async ({ page }) => {
      await page.goto(BLOCK_SCOPE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 블록 스코프 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오(10/10/8단계)의 모든 단계에서 axe를 돌린다
      await page.goto(BLOCK_SCOPE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: BLOCK_SCOPE_SIMULATOR_NAME })
      for (const scenario of ['블록 안의 var와 let', '함수 안의 블록', '암묵적 전역']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 10 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: TDZ', async ({ page }) => {
      await page.goto(TDZ_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: TDZ 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(TDZ_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: TDZ_SIMULATOR_NAME })
      for (const scenario of ['선언 전에 읽기', '안쪽 블록의 가림', '시점이 정한다']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: TDZ 시뮬레이터 3단계에서 초기화 전 이름 찾기 결과를 보인다', async ({
      page,
    }) => {
      await page.goto(TDZ_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: TDZ_SIMULATOR_NAME })
      await region.getByRole('radio', { name: '선언 전에 읽기', exact: true }).check()
      const next = region.getByRole('button', { name: '다음' })
      await next.click()
      await next.click()
      await expect(region.getByText('단계 3: 2번 줄: score 읽기', { exact: true })).toBeVisible()
      await expect(
        region.getByText('전역 스코프에서 찾음 — 초기화 전이라 ReferenceError'),
      ).toBeVisible()
    })

    test('개념 페이지: 프로퍼티 어트리뷰트', async ({ page }) => {
      await page.goto(PROPERTY_ATTRIBUTES_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 프로퍼티 어트리뷰트 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 프로퍼티 어트리뷰트 시뮬레이터 4단계에서 대입 결과를 보인다', async ({
      page,
    }) => {
      await page.goto(PROPERTY_ATTRIBUTES_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: PROPERTY_ATTRIBUTES_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '쓰기 금지: sloppy mode', exact: true }).check()
      for (let i = 0; i < 3; i++) await next.click()
      await expect(
        region.getByText('단계 4: 3번 줄: item.code에 대입', { exact: true }),
      ).toBeVisible()
      await expect(
        region.getByText('writable이 false라 대입이 무시됨 — strict mode가 아니라 오류 없음', {
          exact: true,
        }),
      ).toBeVisible()

      await region.getByRole('radio', { name: '쓰기 금지: strict mode', exact: true }).check()
      for (let i = 0; i < 3; i++) await next.click()
      await expect(
        region.getByText('단계 4: 5번 줄: item.code에 대입', { exact: true }),
      ).toBeVisible()
      await expect(region.getByText('TypeError 발생', { exact: true })).toBeVisible()
    })

    test('개념 페이지: new 연산자', async ({ page }) => {
      await page.goto(NEW_OPERATOR_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: new 연산자 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: new 연산자 시뮬레이터 7단계에서 return한 객체가 결과가 된다', async ({
      page,
    }) => {
      await page.goto(NEW_OPERATOR_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: NEW_OPERATOR_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '객체를 return하면', exact: true }).check()
      for (let i = 0; i < 6; i++) await next.click()
      await expect(
        region.getByText('단계 7: 결과 결정: return한 객체 B가 결과', { exact: true }),
      ).toBeVisible()
      await expect(region.getByText('결과로 쓰이지 않음', { exact: true })).toBeVisible()
    })

    test('개념 페이지: 프로토타입 체인', async ({ page }) => {
      await page.goto(PROTOTYPE_CHAIN_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 프로토타입 체인 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 원시 값의 메서드 호출', async ({ page }) => {
      await page.goto(PRIMITIVE_METHODS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 전역 객체', async ({ page }) => {
      await page.goto(GLOBAL_OBJECT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 즉시 실행 함수와 모듈 패턴', async ({ page }) => {
      await page.goto(IIFE_MODULE_PATTERN_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클래스는 함수다', async ({ page }) => {
      await page.goto(CLASS_BASICS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클래스 상속과 super', async ({ page }) => {
      await page.goto(CLASS_INHERITANCE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클래스 상속 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 클래스 상속 시뮬레이터 4단계에서 this가 초기화 전이고 7단계에서 초기화된다', async ({
      page,
    }) => {
      await page.goto(CLASS_INHERITANCE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: CLASS_INHERITANCE_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '파생 클래스 객체 만들기', exact: true }).check()
      for (let i = 0; i < 3; i++) await next.click()
      await expect(
        region.getByText("단계 4: new Dog('Rex'): Dog 생성자 호출, this는 초기화 전", {
          exact: true,
        }),
      ).toBeVisible()
      await expect(region.getByText('초기화 전').first()).toBeVisible()

      for (let i = 0; i < 3; i++) await next.click()
      await expect(
        region.getByText('단계 7: Animal 반환: Dog의 this가 객체 A로 초기화', { exact: true }),
      ).toBeVisible()
    })

    test('개념 페이지: 화살표 함수와 메서드 축약', async ({ page }) => {
      await page.goto(ARROW_FUNCTIONS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 배열은 객체다', async ({ page }) => {
      await page.goto(ARRAY_INDEX_LENGTH_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 배열 length 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(ARRAY_INDEX_LENGTH_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ARRAY_INDEX_LENGTH_SIMULATOR_NAME })
      for (const scenario of ['인덱스와 length', 'length 줄이고 늘리기', '구멍과 undefined']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 프로퍼티 순서', async ({ page }) => {
      await page.goto(PROPERTY_ORDER_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 키 순서 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(PROPERTY_ORDER_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: PROPERTY_ORDER_SIMULATOR_NAME })
      for (const scenario of [
        '키를 하나씩 추가',
        '다시 대입과 delete',
        '배열 인덱스가 아닌 숫자 키',
      ]) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 배열 메서드의 함정', async ({ page }) => {
      await page.goto(ARRAY_METHOD_PITFALLS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 정규 표현식의 g 플래그', async ({ page }) => {
      await page.goto(REGEXP_LASTINDEX_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: lastIndex 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(REGEXP_LASTINDEX_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: REGEXP_LASTINDEX_SIMULATOR_NAME })
      for (const scenario of ['test 결과가 번갈아', 'exec로 모두 찾기', 'filter와 test']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: lastIndex 시뮬레이터 4단계에서 1에서 시작한 검색이 실패한다', async ({
      page,
    }) => {
      await page.goto(REGEXP_LASTINDEX_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: REGEXP_LASTINDEX_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: 'test 결과가 번갈아', exact: true }).check()
      for (let i = 0; i < 3; i++) await next.click()
      await expect(
        region.getByText("단계 4: re.test('a'): 1에서 시작해 실패, lastIndex는 0", {
          exact: true,
        }),
      ).toBeVisible()
      await expect(region.getByText('결과: false').first()).toBeVisible()
      await expect(region.getByText('(매치 없음)').first()).toBeVisible()
    })

    test('개념 페이지: 문자열 길이와 UTF-16', async ({ page }) => {
      await page.goto(STRING_UTF16_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 코드 유닛 보기의 모든 문자열', async ({ page }) => {
      await page.goto(STRING_UTF16_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: STRING_UTF16_VIEW_NAME })
      for (const label of [
        'a😀b',
        '가나',
        'é (한 코드 포인트)',
        'é (e + 결합 부호)',
        '가족 이모지',
      ]) {
        await region.getByRole('radio', { name: label, exact: true }).check()
        await expectNoSeriousViolations(page)
      }
    })

    test('개념 페이지: 코드 유닛 보기에서 가족 이모지를 고르면 length 8', async ({ page }) => {
      await page.goto(STRING_UTF16_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: STRING_UTF16_VIEW_NAME })
      await region.getByRole('radio', { name: '가족 이모지', exact: true }).check()
      await expect(region.getByText('length 8 · 코드 포인트 5개')).toBeVisible()
      await expect(region.getByText('ZWJ(폭 없는 결합자)').first()).toBeVisible()
    })

    test('개념 페이지: 숫자의 함정', async ({ page }) => {
      await page.goto(NUMBER_PITFALLS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 숫자의 함정 판정 보기의 모든 프리셋', async ({ page }) => {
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
        await expectNoSeriousViolations(page)
      }
    })

    test('개념 페이지: 숫자의 함정 판정 보기에서 2.5를 고르면 정확히 가운데', async ({ page }) => {
      await page.goto(NUMBER_PITFALLS_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: NUMBER_PITFALLS_VIEW_NAME })
      await region.getByRole('radio', { name: '(2.5).toFixed(0)', exact: true }).check()
      await expect(region.getByText('정확히 가운데').first()).toBeVisible()
      await expect(region.getByText('결과 3')).toBeVisible()
    })

    test('개념 페이지: 문자열 replace와 split', async ({ page }) => {
      await page.goto(STRING_REPLACE_SPLIT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클래스의 getter와 setter', async ({ page }) => {
      await page.goto(CLASS_ACCESSORS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: BigInt와 Number', async ({ page }) => {
      await page.goto(BIGINT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 함수를 정의하는 방법', async ({ page }) => {
      await page.goto(FUNCTION_DEFINITIONS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 함수의 toString', async ({ page }) => {
      await page.goto(FUNCTION_TOSTRING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이터레이터 헬퍼', async ({ page }) => {
      await page.goto(ITERATOR_HELPERS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Object.groupBy와 Map.groupBy', async ({ page }) => {
      await page.goto(GROUP_BY_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Set 집합 메서드', async ({ page }) => {
      await page.goto(SET_METHODS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: innerText와 textContent', async ({ page }) => {
      await page.goto(INNER_TEXT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 함수의 name', async ({ page }) => {
      await page.goto(FUNCTION_NAME_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 태그드 템플릿', async ({ page }) => {
      await page.goto(TAGGED_TEMPLATES_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 세미콜론 자동 삽입', async ({ page }) => {
      await page.goto(AUTOMATIC_SEMICOLON_INSERTION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 잡히지 않은 예외', async ({ page }) => {
      await page.goto(UNCAUGHT_EXCEPTIONS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: MutationObserver', async ({ page }) => {
      await page.goto(MUTATION_OBSERVER_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Math', async ({ page }) => {
      await page.goto(MATH_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 관계 비교', async ({ page }) => {
      await page.goto(RELATIONAL_COMPARISON_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: switch와 let', async ({ page }) => {
      await page.goto(SWITCH_LET_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 내장 생성자 상속', async ({ page }) => {
      await page.goto(ARRAY_SUBCLASS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 에러 객체', async ({ page }) => {
      await page.goto(ERROR_OBJECTS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Proxy와 Reflect', async ({ page }) => {
      await page.goto(PROXY_REFLECT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: static과 private의 상속', async ({ page }) => {
      await page.goto(STATIC_PRIVATE_INHERITANCE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 정규식 플래그', async ({ page }) => {
      await page.goto(REGEXP_FLAGS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 타입 확인 방법', async ({ page }) => {
      await page.goto(TYPE_CHECKING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 객체 리터럴의 __proto__ 키', async ({ page }) => {
      await page.goto(OBJECT_LITERAL_PROTO_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 연산자 우선순위와 평가 순서', async ({ page }) => {
      await page.goto(OPERATOR_PRECEDENCE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 비트 연산자', async ({ page }) => {
      await page.goto(BITWISE_OPERATORS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: parseInt의 기수', async ({ page }) => {
      await page.goto(PARSEINT_RADIX_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 게으른 수량자', async ({ page }) => {
      await page.goto(LAZY_QUANTIFIERS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Reflect.construct와 함수 프록시', async ({ page }) => {
      await page.goto(REFLECT_CONSTRUCT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 유사 배열 객체', async ({ page }) => {
      await page.goto(ARRAY_LIKE_OBJECTS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 정규식 캡처 그룹', async ({ page }) => {
      await page.goto(REGEXP_CAPTURE_GROUPS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: realm', async ({ page }) => {
      await page.goto(REALM_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: event-handler-scope', async ({ page }) => {
      await page.goto(EVENT_HANDLER_SCOPE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 숫자와 문자열의 변환 규칙', async ({ page }) => {
      await page.goto(NUMBER_STRING_CONVERSION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 문자열 메서드의 심벌 위임', async ({ page }) => {
      await page.goto(STRING_SYMBOL_DELEGATION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: document.all', async ({ page }) => {
      await page.goto(DOCUMENT_ALL_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: form 컨트롤의 이름 접근', async ({ page }) => {
      await page.goto(FORM_NAMED_ACCESS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: FormData', async ({ page }) => {
      await page.goto(FORM_DATA_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: getComputedStyle', async ({ page }) => {
      await page.goto(GET_COMPUTED_STYLE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: DOMException', async ({ page }) => {
      await page.goto(DOM_EXCEPTION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 숫자의 한계값', async ({ page }) => {
      await page.goto(NUMBER_LIMITS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클래스의 계산된 키', async ({ page }) => {
      await page.goto(CLASS_COMPUTED_KEYS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 프로토타입 바꾸기', async ({ page }) => {
      await page.goto(SET_PROTOTYPE_OF_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: TypedArray', async ({ page }) => {
      await page.goto(TYPED_ARRAY_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Promise와 Map·Set의 상속', async ({ page }) => {
      await page.goto(PROMISE_MAP_SET_SUBCLASS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 옵셔널 체이닝', async ({ page }) => {
      await page.goto(OPTIONAL_CHAINING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 문자열 이스케이프', async ({ page }) => {
      await page.goto(STRING_ESCAPES_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클래스 필드의 화살표 함수', async ({ page }) => {
      await page.goto(CLASS_FIELD_ARROW_FUNCTIONS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 할당 디스트럭처링', async ({ page }) => {
      await page.goto(DESTRUCTURING_ASSIGNMENT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: yield*', async ({ page }) => {
      await page.goto(YIELD_STAR_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 변수 선언과 할당', async ({ page }) => {
      await page.goto(VARIABLE_DECLARATION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 표현식과 문', async ({ page }) => {
      await page.goto(EXPRESSIONS_STATEMENTS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 데이터 타입', async ({ page }) => {
      await page.goto(DATA_TYPES_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: strict mode', async ({ page }) => {
      await page.goto(STRICT_MODE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: matchAll', async ({ page }) => {
      await page.goto(MATCH_ALL_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: matchAll 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 2개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(MATCH_ALL_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: MATCH_ALL_SIMULATOR_NAME })
      for (const scenario of ['다음 매치를 하나씩', 'lastIndex 이어받기와 빈 매치']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 심벌', async ({ page }) => {
      await page.goto(SYMBOL_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이터러블과 for...of', async ({ page }) => {
      await page.goto(ITERABLE_FOR_OF_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이터레이터 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 2개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(ITERABLE_FOR_OF_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ITERABLE_FOR_OF_SIMULATOR_NAME })
      for (const scenario of ['배열을 for...of로', '직접 만든 이터러블과 break']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 이터레이터 시뮬레이터에서 break 뒤 return이 불린다', async ({ page }) => {
      await page.goto(ITERABLE_FOR_OF_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ITERABLE_FOR_OF_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '직접 만든 이터러블과 break', exact: true }).check()
      // 12번 누르면 13단계: return 메서드가 결과를 돌려준 단계에 return() 호출이 기록된다.
      for (let i = 0; i < 12; i++) await next.click()
      await expect(
        region.getByText('단계 13: return 메서드 안: { done: true }를 돌려주고 루프 끝', {
          exact: true,
        }),
      ).toBeVisible()
      await expect(region.getByRole('list', { name: '이번 단계의 호출' })).toHaveText('return()')
      await expect(next).toBeDisabled()
    })

    test('개념 페이지: 스프레드와 디스트럭처링', async ({ page }) => {
      await page.goto(SPREAD_DESTRUCTURING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Set과 Map', async ({ page }) => {
      await page.goto(SET_MAP_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: script의 async와 defer', async ({ page }) => {
      await page.goto(SCRIPT_ASYNC_DEFER_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: DOM 트리와 노드 종류', async ({ page }) => {
      await page.goto(DOM_TREE_NODES_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: HTMLCollection은 살아 있다', async ({ page }) => {
      await page.goto(LIVE_HTML_COLLECTION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 컬렉션 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(LIVE_HTML_COLLECTION_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: LIVE_HTML_COLLECTION_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 6; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 7 \/ 12$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: HTML 어트리뷰트와 DOM 프로퍼티', async ({ page }) => {
      await page.goto(HTML_ATTRIBUTE_DOM_PROPERTY_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이벤트 전파와 위임', async ({ page }) => {
      await page.goto(EVENT_PROPAGATION_DELEGATION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이벤트 전파 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(EVENT_PROPAGATION_DELEGATION_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: EVENT_PROPAGATION_DELEGATION_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 6; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 7 \/ 16$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 기본 동작과 전파 막기', async ({ page }) => {
      await page.goto(PREVENT_DEFAULT_STOP_PROPAGATION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 타이머', async ({ page }) => {
      await page.goto(TIMERS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이벤트 루프와 태스크 큐', async ({ page }) => {
      await page.goto(EVENT_LOOP_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 이벤트 루프 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(EVENT_LOOP_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: EVENT_LOOP_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 5; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 6 \/ 12$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Web Worker', async ({ page }) => {
      await page.goto(WEB_WORKER_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 상대 주소', async ({ page }) => {
      await page.goto(RELATIVE_URL_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: btoa와 TextEncoder', async ({ page }) => {
      await page.goto(BTOA_TEXT_ENCODER_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: window.postMessage', async ({ page }) => {
      await page.goto(WINDOW_POST_MESSAGE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: JSON', async ({ page }) => {
      await page.goto(JSON_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: structuredClone', async ({ page }) => {
      await page.goto(STRUCTURED_CLONE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: fetch', async ({ page }) => {
      await page.goto(FETCH_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: AbortController', async ({ page }) => {
      await page.goto(ABORT_CONTROLLER_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: class extends null', async ({ page }) => {
      await page.goto(CLASS_EXTENDS_NULL_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: super 프로퍼티 대입', async ({ page }) => {
      await page.goto(SUPER_PROPERTY_ASSIGNMENT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 배열의 문자열 변환', async ({ page }) => {
      await page.goto(ARRAY_JOIN_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 정규식 전방·후방 탐색', async ({ page }) => {
      await page.goto(REGEXP_LOOKAROUND_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: RegExp.escape', async ({ page }) => {
      await page.goto(REGEXP_ESCAPE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 정규식 단어 경계', async ({ page }) => {
      await page.goto(REGEXP_WORD_BOUNDARY_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 제너레이터의 finally', async ({ page }) => {
      await page.goto(GENERATOR_FINALLY_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 프로미스', async ({ page }) => {
      await page.goto(PROMISE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 프로미스 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(PROMISE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: PROMISE_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 5; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 6 \/ 11$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Promise 정적 메서드', async ({ page }) => {
      await page.goto(PROMISE_STATIC_METHODS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Promise 정적 메서드 시뮬레이터를 진행한 뒤(두 시나리오)', async ({
      page,
    }) => {
      await page.goto(PROMISE_STATIC_METHODS_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: PROMISE_STATIC_METHODS_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region.getByText(/^단계 8 \/ 18$/)).toBeVisible()
      await expectNoSeriousViolations(page)

      await region.getByRole('radio', { name: '하나가 거부될 때', exact: true }).check()
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region.getByText(/^단계 8 \/ 15$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 마이크로태스크 큐', async ({ page }) => {
      await page.goto(MICROTASK_QUEUE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 마이크로태스크 큐 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(MICROTASK_QUEUE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: MICROTASK_QUEUE_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 8 \/ 16$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: requestAnimationFrame', async ({ page }) => {
      await page.goto(REQUEST_ANIMATION_FRAME_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: requestAnimationFrame 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(REQUEST_ANIMATION_FRAME_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: REQUEST_ANIMATION_FRAME_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 3; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 4 \/ 18$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 제너레이터', async ({ page }) => {
      await page.goto(GENERATOR_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 제너레이터 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(GENERATOR_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: GENERATOR_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 8 \/ 17$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: async/await', async ({ page }) => {
      await page.goto(ASYNC_AWAIT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: async/await 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(ASYNC_AWAIT_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ASYNC_AWAIT_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 8 \/ 14$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: IndexedDB', async ({ page }) => {
      await page.goto(INDEXED_DB_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: try/catch/finally', async ({ page }) => {
      await page.goto(ERROR_HANDLING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: try/catch/finally 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(ERROR_HANDLING_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ERROR_HANDLING_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 5; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 6 \/ 8$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: async 제너레이터', async ({ page }) => {
      await page.goto(ASYNC_GENERATOR_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: async 제너레이터 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(ASYNC_GENERATOR_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ASYNC_GENERATOR_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 10; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 11 \/ 20$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Date', async ({ page }) => {
      await page.goto(DATE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Date 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(DATE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: DATE_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 8 \/ 8$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 객체를 원시 값으로', async ({ page }) => {
      await page.goto(TO_PRIMITIVE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 객체를 원시 값으로 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(TO_PRIMITIVE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: TO_PRIMITIVE_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 3; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 4 \/ \d+$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 배열 고차 함수', async ({ page }) => {
      await page.goto(ARRAY_HOF_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 배열 고차 함수 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(ARRAY_HOF_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ARRAY_HOF_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 3; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 4 \/ \d+$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: ES 모듈', async ({ page }) => {
      await page.goto(ES_MODULES_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: ES 모듈 시뮬레이터를 진행한 뒤', async ({ page }) => {
      await page.goto(ES_MODULES_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ES_MODULES_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })
      for (let i = 0; i < 5; i++) await next.click()
      await expect(region).toBeVisible()
      await expect(region.getByText(/^단계 6 \/ 8$/)).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 배열 length 시뮬레이터 5단계에서 length가 5이고 구멍이 보인다', async ({
      page,
    }) => {
      await page.goto(ARRAY_INDEX_LENGTH_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ARRAY_INDEX_LENGTH_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '인덱스와 length', exact: true }).check()
      for (let i = 0; i < 4; i++) await next.click()
      await expect(
        region.getByText('단계 5: fruits[4]에 대입: length가 5로', { exact: true }),
      ).toBeVisible()
      await expect(region.getByText('구멍').first()).toBeVisible()
    })

    test('개념 페이지: 프로토타입 체인 시뮬레이터 10단계에서 체인 끝을 보인다', async ({
      page,
    }) => {
      await page.goto(PROTOTYPE_CHAIN_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: PROTOTYPE_CHAIN_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '프로토타입 체인', exact: true }).check()
      for (let i = 0; i < 9; i++) await next.click()
      await expect(region.getByText('단계 10: item.price 읽기', { exact: true })).toBeVisible()
      await expect(region.getByText('null — 체인 끝').first()).toBeVisible()
    })

    test('개념 페이지: this', async ({ page }) => {
      await page.goto(THIS_BINDING_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: this 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: this 시뮬레이터 whoAmI() 단계에서 전역 객체를 보인다', async ({ page }) => {
      await page.goto(THIS_BINDING_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: THIS_BINDING_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '메서드를 꺼내 호출하면', exact: true }).check()
      for (let i = 0; i < 4; i++) await next.click()
      await expect(
        region.getByText('단계 5: whoAmI(): this는 전역 객체', { exact: true }),
      ).toBeVisible()
      await expect(
        region.getByRole('region', { name: 'this 결정' }).getByText('전역 객체').first(),
      ).toBeVisible()
    })

    test('개념 페이지: 실행 컨텍스트', async ({ page }) => {
      await page.goto(EXECUTION_CONTEXT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 실행 컨텍스트 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 실행 컨텍스트 시뮬레이터 label 이름 찾기 단계에서 찾은 곳을 보인다', async ({
      page,
    }) => {
      await page.goto(EXECUTION_CONTEXT_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: EXECUTION_CONTEXT_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: '이름 찾기와 정의한 곳', exact: true }).check()
      for (let i = 0; i < 6; i++) await next.click()
      await expect(region.getByText('단계 7: label 이름 찾기', { exact: true })).toBeVisible()
      const lookup = region.getByRole('region', { name: '찾기' })
      await expect(lookup.getByText(/^결과:\s*'global'$/)).toBeVisible()
      await expect(lookup.getByText('찾음', { exact: true })).toBeVisible()
    })

    test('개념 페이지: 클로저', async ({ page }) => {
      await page.goto(CLOSURE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 클로저 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 4개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 20 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 20 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 클로저 시뮬레이터 makeCounter 반환 단계에서 남아 있음을 보인다', async ({
      page,
    }) => {
      await page.goto(CLOSURE_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: CLOSURE_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region
        .getByRole('radio', { name: '바깥 함수가 끝난 뒤에도 남는 환경', exact: true })
        .check()
      for (let i = 0; i < 4; i++) await next.click()
      await expect(
        region.getByText('단계 5: makeCounter 반환: 컨텍스트 빠짐, next 초기화', {
          exact: true,
        }),
      ).toBeVisible()
      await expect(region.getByText('남아 있음', { exact: true }).first()).toBeVisible()
    })

    test('개념 페이지: 매개변수 기본값', async ({ page }) => {
      await page.goto(DEFAULT_PARAMETERS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 매개변수 기본값 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 2개 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(DEFAULT_PARAMETERS_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: DEFAULT_PARAMETERS_SIMULATOR_NAME })
      for (const scenario of ['기본값 안의 함수와 본문 var', '같은 이름의 var']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 11~12이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 14 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: arguments 객체', async ({ page }) => {
      await page.goto(ARGUMENTS_OBJECT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: arguments 객체 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(ARGUMENTS_OBJECT_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: ARGUMENTS_OBJECT_SIMULATOR_NAME })
      for (const scenario of ['예제 1: 양방향', '예제 3: 연결이 끊기는 조작']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        while (await next.isEnabled()) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: classList와 style', async ({ page }) => {
      await page.goto(CLASSLIST_STYLE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: classList와 style 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 시나리오의 모든 단계에서 axe를 돌린다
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
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: DOM 조작', async ({ page }) => {
      await page.goto(DOM_MANIPULATION_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: DOM 조작 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 시나리오의 모든 단계에서 axe를 돌린다
      await page.goto(DOM_MANIPULATION_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: DOM_MANIPULATION_SIMULATOR_NAME })
      for (const scenario of ['예제 1: innerHTML +=', '예제 3: 이미 있는 노드 넣기']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        while (await next.isEnabled()) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: localStorage', async ({ page }) => {
      await page.goto(LOCAL_STORAGE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: document.cookie', async ({ page }) => {
      await page.goto(DOCUMENT_COOKIE_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: Shadow DOM', async ({ page }) => {
      await page.goto(SHADOW_DOM_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: URLSearchParams', async ({ page }) => {
      await page.goto(URL_SEARCH_PARAMS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: 사용자 정의 요소', async ({ page }) => {
      await page.goto(CUSTOM_ELEMENTS_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: template 요소', async ({ page }) => {
      await page.goto(TEMPLATE_ELEMENT_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: for 문의 let', async ({ page }) => {
      await page.goto(FOR_LET_PATH)
      await waitForHydration(page)
      await expect(page.getByRole('button', { name: '정답 확인' }).first()).toBeVisible()
      await expectNoSeriousViolations(page)
    })

    test('개념 페이지: for 문의 let 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌린다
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
        // 시나리오의 단계 수는 모두 19 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 22 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: for 문의 let 시뮬레이터 새 반복 레코드 단계에서 이전 레코드가 남아 있음을 보인다', async ({
      page,
    }) => {
      await page.goto(FOR_LET_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: FOR_LET_SIMULATOR_NAME })
      const next = region.getByRole('button', { name: '다음' })

      await region.getByRole('radio', { name: 'let: 반복마다 새 레코드', exact: true }).check()
      for (let i = 0; i < 7; i++) await next.click()
      await expect(region.getByText('단계 8: 새 반복 레코드', { exact: true })).toBeVisible()
      await expect(region.getByText('남아 있음', { exact: true }).first()).toBeVisible()
    })

    test('개념 페이지: 동등 비교 시뮬레이터를 진행한 뒤', async ({ page }) => {
      test.slow() // 3개 시나리오의 모든 단계에서 axe를 돌리므로 기본 30초에 가깝다
      await page.goto(EQUALITY_PATH)
      await waitForHydration(page)
      const region = page.getByRole('region', { name: EQUALITY_SIMULATOR_NAME })
      for (const scenario of ['숫자와 문자열', '불리언과 비교', 'null과 undefined']) {
        await region.getByRole('radio', { name: scenario, exact: true }).check()
        const next = region.getByRole('button', { name: '다음' })
        // 시나리오의 단계 수는 모두 10 이하이므로 마지막 단계까지 모든 단계를 검사한다.
        for (let i = 0; i < 12 && (await next.isEnabled()); i++) {
          await next.click()
          await expectNoSeriousViolations(page)
        }
        await expect(next).toBeDisabled()
      }
    })

    test('개념 페이지: 퀴즈 정답을 공개한 뒤', async ({ page }) => {
      await page.goto(CONCEPT_PATH)
      await waitForHydration(page)
      const quiz = page.getByRole('group', { name: /예제 1의 출력은 무엇일까요/ })
      await quiz.getByRole('radio').nth(1).check() // 오답 표시(✗)까지 검사
      await quiz.locator('..').getByRole('button', { name: '정답 확인' }).click()
      await expect(page.getByText('오답입니다. 정답은 1번입니다.')).toBeVisible()
      await expectNoSeriousViolations(page)
    })
  })
}

test.describe('홈: 보기 방식 키보드 조작', () => {
  for (const key of ['Space', 'Enter']) {
    test(`Tab으로 버튼에 도달해 ${key} 키로 전환한다`, async ({ page }) => {
      await page.goto('/')
      await waitForHydration(page)
      const group = page.getByRole('group', { name: '보기 방식' })
      const category = group.getByRole('button', { name: '분류별' })
      const order = group.getByRole('button', { name: '학습 순서' })

      await page.getByRole('searchbox', { name: '개념 검색' }).focus()
      await page.keyboard.press('Tab')
      await expect(category).toBeFocused()
      await page.keyboard.press('Tab')
      await expect(order).toBeFocused()
      await expect(order).toHaveAttribute('aria-pressed', 'false')

      await page.keyboard.press(key)
      await expect(order).toHaveAttribute('aria-pressed', 'true')
      await expect(category).toHaveAttribute('aria-pressed', 'false')
      await expect(page).toHaveURL(/\?view=order$/)

      await page.keyboard.press('Shift+Tab')
      await expect(category).toBeFocused()
      await page.keyboard.press(key)
      await expect(category).toHaveAttribute('aria-pressed', 'true')
      await expect(order).toHaveAttribute('aria-pressed', 'false')
      expect(new URL(page.url()).searchParams.has('view')).toBe(false)
    })
  }
})

test.describe('axe (기본 색상 모드)', () => {
  test('소개', async ({ page }) => {
    await page.goto('/about')
    await waitForHydration(page)
    await expectNoSeriousViolations(page)
  })

  test('404', async ({ page }) => {
    await page.goto('/does-not-exist')
    await waitForHydration(page)
    await expectNoSeriousViolations(page)
  })
})
