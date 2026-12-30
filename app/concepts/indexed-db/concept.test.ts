import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'
import type { Browser, Page } from '@playwright/test'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { toRunnerInput } from '../../../tests/helpers/browser-example'
import { launchBrowser, runBrowserExample } from '../../../tests/helpers/run-browser-example'
import { concept as localStorageConcept } from '../local-storage/meta'
import { concept as microtaskQueue } from '../microtask-queue/meta'
import { concept } from './meta'
import { endRows, resultRows, waitRows } from './tables'

// IndexedDB는 호스트 동작이라 오답 모델, 표, 확인용 코드를 Chromium에서 실제로 실행한다.

const dir = import.meta.dirname
const read = (...path: string[]) => readFileSync(join(dir, ...path), 'utf8')
const mdx = read('content.mdx')
const exampleOf = (n: number) => concept.examples[n - 1]
const exampleFile = (file: string) => read('examples', file)
const pageSrc = (n: number) => exampleFile(exampleOf(n).file)
const out = (n: number): readonly string[] => exampleOf(n).expectedOutput
const answerText = (n: number) => out(n).join(' | ')
const NUMBERS = [1, 2, 3, 4, 5, 6]

const resultSection = () => mdx.split('## 결과와 이유')[1]
const sectionOf = (n: number) => resultSection().split(`\n### 예제 ${n}\n`)[1].split('\n### ')[0]
const has = (...sentences: string[]) => {
  for (const sentence of sentences) expect(mdx).toContain(sentence)
}
const c = (value: string) => `\`${value}\``
const linksOf = (text: string) => [
  ...new Set([...text.matchAll(/\]\(\/concepts\/([a-z0-9-]+)\)/g)].map((x) => x[1])),
]
const literal = (source: string): unknown =>
  JSON.parse(runInNewContext(`JSON.stringify(${source})`))
// from이 정확히 한 번 있을 때만 바꾼다.
const rep = (source: string, from: string, to: string) => {
  expect(source.split(from), from).toHaveLength(2)
  return source.replace(from, () => to)
}

const quizzes = () =>
  [...mdx.matchAll(/<PredictQuiz\b([\s\S]*?)\n\/>/g)].map((x) => {
    const body = x[1]
    return {
      question: body.match(/question="([^"]+)"/)![1],
      // choices는 JS 배열이므로 원문을 vm으로 평가해 실제 문자열을 얻는다.
      choices: literal(body.match(/choices=\{(\[[\s\S]*?\])\}/)![1]) as string[],
      answer: Number(body.match(/answer=\{(\d+)\}/)![1]),
    }
  })

// premise는 배제 문장의 "~ 생각하면" 앞 구절, subs는 계획 부록의 치환, output은 " | "로 이은 출력.
type Model = { id: string; premise: string; subs: [string, string][]; output: string }

// "결과와 이유"에 나오는 순서다.
const MODELS: Model[] = [
  {
    id: '1A',
    premise: '오류가 나면 앞의 `put`도 되돌린다고',
    subs: [[String.raw`store.put('하나', 'a');`, '']],
    output: 'TransactionInactiveError | undefined undefined',
  },
  {
    id: '1B',
    premise: '`await`하는 동안 트랜잭션이 기다려 준다고',
    subs: [['await wait(0);', '']],
    output: '오류 없음 | 하나 둘',
  },
  {
    id: '1C',
    premise: '늦은 `put`은 오류 없이 버려진다고',
    subs: [[String.raw`store.put('둘', 'b');`, '']],
    output: '오류 없음 | 하나 undefined',
  },
  {
    id: '2A',
    premise: '`await`를 쓰면 그 뒤의 `put`은 저장되지 않는다고',
    subs: [
      [String.raw`store.put('하나', 'a');`, ''],
      [String.raw`store.put(a + ' 둘', 'b');`, ''],
      [String.raw`store.put(b + ' 셋', 'c');`, ''],
    ],
    output: 'complete | []',
  },
  {
    id: '2B',
    premise: '요청의 결과를 `await`한 뒤의 `put`은 저장되지 않는다고',
    subs: [
      [String.raw`store.put(a + ' 둘', 'b');`, ''],
      [String.raw`store.put(b + ' 셋', 'c');`, ''],
    ],
    output: 'complete | ["하나"]',
  },
  {
    id: '2C',
    premise: '마이크로태스크를 여러 번 거친 뒤의 `put`은 저장되지 않는다고',
    subs: [[String.raw`store.put(b + ' 셋', 'c');`, '']],
    output: 'complete | ["하나","하나 둘"]',
  },
  {
    id: '3A',
    premise: '트랜잭션이 끝났기 때문에 오류가 난다고',
    subs: [
      [
        String.raw`repeat();
  await wait(20);`,
        'await wait(20);',
      ],
    ],
    output: 'complete TransactionInactiveError | complete []',
  },
  {
    id: '3B',
    premise: '끝나지 않았으면 언제든 `put`할 수 있다고',
    subs: [
      [
        '  if (!fired) store',
        String.raw`  if (fired) store.put('타이머 안', 'a');
    if (!fired) store`,
      ],
      [
        String.raw`store.put('타이머 안', 'a');
  } catch`,
        '} catch',
      ],
    ],
    output: 'complete ["타이머 안","요청 안"]',
  },
  {
    id: '3C',
    premise: '타이머가 한 번 지나면 요청의 이벤트 안에서도 `put`이 예외를 던진다고',
    // 리스너가 던진 예외는 트랜잭션을 되돌린다. 전역 error 이벤트는 실행기가 실패로 세지 않게 취소한다.
    subs: [
      [
        String.raw`else store.put('요청 안', 'b');`,
        String.raw`else { addEventListener('error', (e) => e.preventDefault()); throw new DOMException('', 'TransactionInactiveError'); }`,
      ],
    ],
    output: '진행 중 TransactionInactiveError | abort []',
  },
  {
    id: '4A',
    premise: '예외가 나면 저절로 되돌린다고',
    subs: [['if (undo) tx', 'tx']],
    output: 'a 다음에 실패 abort | undefined | a 다음에 실패 abort | undefined',
  },
  {
    id: '4B',
    premise: '`success`가 온 `put`은 `abort()`로 되돌릴 수 없다고',
    subs: [['if (undo) tx.abort();', '']],
    output: 'a 다음에 실패 complete | 새 값 | a 다음에 실패 complete | 새 값',
  },
  {
    id: '4C',
    premise: '`abort()`해도 이미 `success`가 온 값은 남는다고',
    subs: [[String.raw`await result(after.get('a'))`, String.raw`'새 값'`]],
    output: 'a 다음에 실패 complete | 새 값 | a 다음에 실패 abort | 새 값',
  },
  {
    id: '5A',
    premise: '`catch`로 잡으면 트랜잭션은 그대로 커밋된다고',
    subs: [['if (prevent) e', 'e']],
    output: 'ConstraintError complete | 처음 | ConstraintError complete | 처음',
  },
  {
    id: '5B',
    premise: '요청이 실패하면 `preventDefault()`와 상관없이 되돌린다고',
    subs: [['if (prevent) e.preventDefault();', '']],
    output: 'ConstraintError abort | undefined | ConstraintError abort | undefined',
  },
  {
    id: '5C',
    premise: '`abort` 이벤트가 와도 실패한 요청만 취소된다고',
    subs: [[String.raw`await result(read.get('a'))`, String.raw`'처음'`]],
    output: 'ConstraintError abort | 처음 | ConstraintError complete | 처음',
  },
  {
    id: '5D',
    premise: '`add`는 같은 키의 값을 바꾼다고',
    subs: [['store.add(', 'store.put(']],
    output: '또 | 또',
  },
  {
    id: '6A',
    premise: '트랜잭션은 처음 쓸 때 시작하므로 미리 만들어도 된다고',
    subs: [[String.raw`early.get('a')`, String.raw`db.transaction('s').objectStore('s').get('a')`]],
    output: 'complete | 하나 | 하나',
  },
  {
    id: '6B',
    premise: '만든 때의 상태를 읽어 `undefined`가 나온다고',
    subs: [[String.raw`await result(early.get('a'))`, 'undefined']],
    output: 'complete | undefined | 하나',
  },
]
const modelsOf = (n: number) => MODELS.filter((x) => x.id.startsWith(String(n)))

// 확인용 코드(async 함수의 본문). 계획 부록의 코드와 같다.
const CONFIRM_CODE = {
  order: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const l=[];tx.addEventListener('complete',()=>l.push('complete'));store.put(1,'a').onsuccess=()=>l.push('success');l.push('다음 줄');await Promise.resolve().then(()=>l.push('마이크로태스크'));await done(tx);return l.join(', ')`,
  reversed: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const q1=store.put(1,'a'),q2=store.put(2,'b');await result(q2);return await Promise.race([result(q1),wait(200).then(()=>'오지 않음')])`,
  bothFirst: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const p1=result(store.put(1,'a')),p2=result(store.put(2,'b'));await p2;return await Promise.race([p1,wait(200).then(()=>'오지 않음')])`,
  lateDone: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');tx.objectStore('s').put(1,'a');await wait(100);return await Promise.race([done(tx),wait(100).then(()=>'오지 않음')])`,
  aliveObjectStore: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');let stop=false;const keep=()=>{if(!stop)store.get('x').onsuccess=keep};keep();await wait(50);let o;try{tx.objectStore('s');o='성공'}catch(e){o=e.name}stop=true;await done(tx);let p;try{tx.objectStore('s');p='성공'}catch(e){p=e.name}let q;try{store.put(1,'b');q='성공'}catch(e){q=e.name}let a;try{tx.abort();a='성공'}catch(e){a=e.name}return [o,p,q,a].join(' ')`,
  sameTask: String.raw`const db=await openDB();const l=[];let tx;const t=(n)=>{try{tx.objectStore('s').put(1,n);l.push(n+' 성공')}catch(e){l.push(n+' '+e.name)}};const c=new MessageChannel();c.port1.addEventListener('message',()=>{tx=db.transaction('s','readwrite');t('첫째');Promise.resolve().then(()=>t('마이크로태스크'))});c.port1.addEventListener('message',()=>t('둘째'));c.port1.start();c.port2.postMessage(1);await wait(100);return l.join(', ')`,
  listeners: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const l=[];const q=store.put(1,'a');const t=(n)=>{try{store.put(1,n);l.push(n+' 성공')}catch(e){l.push(n+' '+e.name)}};q.addEventListener('success',()=>{t('첫째');Promise.resolve().then(()=>t('마이크로태스크'))});q.addEventListener('success',()=>t('둘째'));q.addEventListener('success',()=>setTimeout(()=>t('타이머')));await wait(150);return l.join(', ')`,
  staleOwn: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const p=result(store.put(1,'a'));await wait(100);await p;return t(()=>store.put(1,'b'))`,
  two: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);store.put(1,'a');await end;const l=[t(()=>store.put(1,'b')),t(()=>tx.abort())];return l.join(' ')+' '+JSON.stringify(await result(db.transaction('s').objectStore('s').getAllKeys()))`,
  aliveAbort: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);store.put(1,'b');const again=()=>{store.get('a').onsuccess=again};again();await wait(20);const l=[t(()=>store.put(1,'a')),t(()=>tx.abort())];return [...l,await end,JSON.stringify(await result(db.transaction('s').objectStore('s').getAllKeys()))].join(' ')`,
  abortPending: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const l=[];const q1=store.put(1,'a'),q2=store.put(2,'b');for(const q of [q1,q2])q.addEventListener('error',(e)=>e.preventDefault());const p=[result(q1),result(q2)];tx.abort();for(const x of p)await x.catch((e)=>l.push(e.name));return [...l,await end].join(' ')`,
  failOthers: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const l=[];const p=[store.put(1,'a'),store.add(2,'a'),store.put(3,'c')].map(result);for(const x of p)await x.then((v)=>l.push(v),(e)=>l.push(e.name));return [...l,await end].join(' ')`,
  commitThrow: String.raw`addEventListener('error',e=>e.preventDefault());const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);store.put(1,'a').onsuccess=()=>{throw new Error('x')};tx.commit();return await end`,
  commitPrevent: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);store.put(1,'a');store.add(2,'a').onerror=(e)=>e.preventDefault();tx.commit();return await end`,
  earlySameTask: String.raw`const db=await openDB();const w=db.transaction('s','readwrite');const early=db.transaction('s').objectStore('s');w.objectStore('s').put('하나','a');return await result(early.get('a'))`,
  earlyState: String.raw`const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const db=await openDB();const w=db.transaction('s','readwrite');const etx=db.transaction('s');const early=etx.objectStore('s');w.objectStore('s').put('하나','a');let how='끝나지 않음';done(etx).then((x)=>how=x);await done(w);const a=t(()=>early.get('a'));await wait(100);return [a,how,t(()=>etx.objectStore('s'))].join(' ')`,
  fixWait: String.raw`const db=await openDB();await wait(0);const tx=db.transaction('s','readwrite');const s=tx.objectStore('s');s.put('하나','a');s.put('둘','b');return await done(tx)+' '+JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))`,
  lost: String.raw`const db=await openDB();await result(db.transaction('s','readwrite').objectStore('s').put(0,'n'));const add=async()=>{const v=await result(db.transaction('s').objectStore('s').get('n'));await wait(0);const tx=db.transaction('s','readwrite');tx.objectStore('s').put(v+1,'n');await done(tx)};await Promise.all([add(),add()]);const bad=await result(db.transaction('s').objectStore('s').get('n'));const good=async()=>{await wait(0);const tx=db.transaction('s','readwrite');const s=tx.objectStore('s');s.put(await result(s.get('n'))+1,'n');await done(tx)};await Promise.all([good(),good()]);return bad+' '+(await result(db.transaction('s').objectStore('s').get('n'))-bad)`,
  recheck: String.raw`const db=await openDB();const one=()=>db.transaction('s').objectStore('s');await result(db.transaction('s','readwrite').objectStore('s').put('원본','n'));const v=await result(one().get('n'));await wait(0);await result(db.transaction('s','readwrite').objectStore('s').put('다른 코드','n'));const tx=db.transaction('s','readwrite');const s=tx.objectStore('s');if(await result(s.get('n'))===v)s.put(v+' 수정','n');await done(tx);return await result(one().get('n'))`,
  recheckObj: String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');store.put({n:1},'a');await done(tx);const get=()=>result(db.transaction('s').objectStore('s').get('a'));const a=await get(),b=await get();return (a===b)+' '+(a.n===b.n)`,
  queue: String.raw`const db=await openDB();const l=[];const A=db.transaction('s','readwrite'),B=db.transaction('s','readwrite');A.oncomplete=()=>l.push('A complete');B.objectStore('s').put('B','k').onsuccess=()=>l.push('B put');B.oncomplete=()=>l.push('B complete');const a=A.objectStore('s');a.put('A','k').onsuccess=()=>{l.push('A put');a.get('k').onsuccess=()=>l.push('A get')};await done(B);return l.join(', ')`,
  snap: String.raw`const db=await openDB();const o={n:1};const tx=db.transaction('s','readwrite');tx.objectStore('s').put(o,'a');o.n=2;await done(tx);const v=await result(db.transaction('s').objectStore('s').get('a'));return v.n+' '+(v===o)`,
}

// 이름: [부록의 결과, 그 결과(를 나눈 조각)로 만든 본문 문장]
type ConfirmName = keyof typeof CONFIRM_CODE
const words = (r: string) => r.split(' ').map(c)
// commit()을 직접 부른 뒤의 결과는 본문에 값이 나오지 않는다.
const AFTER_COMMIT =
  '`commit()`을 직접 부른 뒤에는 예외와 `preventDefault()`의 규칙이 달라지며, 이 페이지에서는 다루지 않습니다.'
const CONFIRM: Record<ConfirmName, [string, (r: string) => string[]]> = {
  order: ['다음 줄, 마이크로태스크, success, complete', (r) => [`순서는 ${c(r)}였습니다.`]],
  reversed: [
    '오지 않음',
    (r) => [`첫째에 \`result\`를 불러 200ms 동안 기다리니 ${c(r)}이었습니다.`],
  ],
  bothFirst: ['a', (r) => [`같은 순서로 기다리면 첫째의 결과인 키 ${c(r)}를 받았습니다.`]],
  lateDone: ['오지 않음', (r) => [`\`done(tx)\`를 불러 100ms 동안 기다리니 ${c(r)}이었습니다.`]],
  aliveObjectStore: [
    '성공 InvalidStateError TransactionInactiveError InvalidStateError',
    (r) => {
      const [alive, store, put, abort] = words(r)
      return [
        `\`tx.objectStore('s')\`를 부르니 ${alive}이었습니다. 트랜잭션이 끝난 뒤에는 \`tx.objectStore('s')\`, 미리 꺼내 둔 저장소의 \`put\`, \`tx.abort()\`가 차례로 ${store}, ${put}, ${abort}였습니다.`,
      ]
    },
  ],
  sameTask: [
    '첫째 성공, 마이크로태스크 성공, 둘째 TransactionInactiveError',
    (r) => [`결과는 ${c(r)}였습니다. 두 리스너는 같은 태스크에서 실행되지만`],
  ],
  listeners: [
    '첫째 성공, 마이크로태스크 성공, 둘째 성공, 타이머 TransactionInactiveError',
    (r) => [`셋째는 \`setTimeout\` 콜백에서 \`put\`을 불렀습니다. 결과는 ${c(r)}였습니다.`],
  ],
  staleOwn: [
    'TransactionInactiveError',
    (r) => [`그 프로미스를 \`await\`하고 \`put\`을 부르니 ${c(r)}였습니다.`],
  ],
  two: [
    'TransactionInactiveError InvalidStateError ["a"]',
    (r) => {
      const [put, abort, keys] = words(r)
      return [`결과는 차례로 ${put}, ${abort}였고 남은 키는 ${keys}였습니다.`]
    },
  ],
  // 넷째 값(남은 키)은 본문에 나오지 않는다.
  aliveAbort: [
    'TransactionInactiveError 성공 abort []',
    (r) => {
      const [put, abort, how] = words(r)
      return [
        `\`put\`과 \`abort()\`를 부르니 차례로 ${put}, ${abort}이었고 트랜잭션은 ${how}로 끝났습니다.`,
      ]
    },
  ],
  abortPending: [
    'AbortError AbortError abort',
    (r) => {
      const [first, second, how] = words(r)
      return [`두 프로미스는 ${first}, ${second}로 거부됐고 트랜잭션은 ${how}로 끝났습니다.`]
    },
  ],
  // 넷째 값(끝난 방식)은 본문에 나오지 않는다.
  failOthers: [
    'a ConstraintError AbortError abort',
    (r) => [`세 요청의 결과는 차례로 ${words(r).slice(0, 3).join(', ')}였습니다.`],
  ],
  commitThrow: ['complete', () => [AFTER_COMMIT]],
  commitPrevent: ['abort', () => [AFTER_COMMIT]],
  earlySameTask: [
    '하나',
    (r) => [`기다리기 전에 \`early.get('a')\`를 부르니 ${c(r)}를 읽었습니다.`],
  ],
  earlyState: [
    'TransactionInactiveError complete InvalidStateError',
    (r) => {
      const [get, how, store] = words(r)
      return [
        `\`write\`를 기다리고 \`early.get('a')\`를 부르니 ${get}였습니다. 그 뒤 \`wait(100)\`을 기다려 보니 \`early\`의 트랜잭션은 ${how}로 끝나 있었고, 그 \`objectStore('s')\`는 ${store}였습니다.`,
      ]
    },
  ],
  fixWait: ['complete ["하나","둘"]', (r) => [`\`put\`을 두 번 부르니 ${c(r)}이었습니다.`]],
  lost: [
    '1 2',
    (r) => {
      const [apart, together] = words(r)
      return [
        `새 트랜잭션에서 읽은 값에 1을 더해 쓰면 결과는 ${apart}이었습니다.`,
        `함께 실행하니 값이 ${together}만큼 늘었습니다.`,
      ]
    },
  ],
  recheck: ['다른 코드', (r) => [`같을 때만 쓰니, 남은 값은 ${c(r)}였습니다.`]],
  recheckObj: [
    'false true',
    (r) => {
      const [same, field] = words(r)
      return [`\`a === b\`가 ${same}, \`a.n === b.n\`이 ${field}였습니다.`]
    },
  ],
  queue: ['A put, A get, A complete, B put, B complete', (r) => [`기록은 ${c(r)}였습니다.`]],
  // 둘째 값(v === o)은 본문에 나오지 않는다.
  snap: ['1 false', (r) => [`나중에 읽은 값의 \`n\`은 ${words(r)[0]}이었습니다.`]],
}

// 본문이 결과 값 없이 규칙으로만 적은 것: [규칙, 확인하는 코드, 결과]
const RULES: [string, string, string][] = [
  [
    'error 이벤트를 전달하는 동안 active다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=(e)=>{e.preventDefault();l.push(t(()=>store.put(3,'c')))};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    '성공 complete [1,3]',
  ],
  [
    'error 리스너가 바로 던진 예외는 취소했어도 되돌린다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=(e)=>{e.preventDefault();throw new Error('x')};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'abort []',
  ],
  [
    'async error 리스너라도 취소하지 않으면 되돌린다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=async()=>{throw new Error('x')};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'abort []',
  ],
  [
    '취소한 뒤 async 리스너가 던진 예외는 되돌리지 않는다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');store.add(2,'a').onerror=async(e)=>{e.preventDefault();throw new Error('x')};const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'complete [1]',
  ],
  [
    'success 리스너에서 abort()를 부르면 커밋하지 않는다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a').onsuccess=()=>tx.abort();const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'abort []',
  ],
  [
    'committing이면 abort()가 InvalidStateError다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');tx.commit();l.push(t(()=>tx.abort()));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'InvalidStateError complete [1]',
  ],
  [
    'abort()는 앞서 커밋한 값을 되돌리지 않는다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put('전','a');await end;const tx2=db.transaction('s','readwrite');const end2=done(tx2);tx2.objectStore('s').put('후','a');tx2.abort();l.push(await end2);const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'abort complete ["전"]',
  ],
  [
    '복제할 수 없는 값은 요청 없이 DataCloneError다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');l.push(t(()=>store.put(()=>1,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'DataCloneError complete [1]',
  ],
  [
    'complete여도 예외를 던진 put은 저장되지 않는다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');await wait(0);l.push(t(()=>store.put(2,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'TransactionInactiveError complete [1]',
  ],
  [
    'Promise.all에서 타이머가 마지막이면 실패한다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a');const q=result(store.get('a'));await Promise.all([q,q.then(()=>wait(0))]);l.push(t(()=>store.put(2,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    'TransactionInactiveError complete [1]',
  ],
  [
    'Promise.all에서 요청이 마지막이면 성공한다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];let fired=false;const last=new Promise((r)=>{const again=()=>{if(fired)r();else store.get('a').onsuccess=again};again()});await Promise.all([last,wait(20).then(()=>{fired=true})]);l.push(t(()=>store.put(2,'b')));const how=await end;return [...l,how,JSON.stringify(await result(db.transaction('s').objectStore('s').getAll()))].join(' ')`,
    '성공 complete [2]',
  ],
  [
    '되돌려진 뒤에 오는 error 이벤트에서는 active가 아니다',
    String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const t=(g)=>{try{g();return '성공'}catch(e){return e.name}};const end=done(tx);for(const x of ['error','unhandledrejection'])addEventListener(x,(e)=>e.preventDefault());const l=[];store.put(1,'a').onerror=()=>l.push(t(()=>store.put(2,'b')));tx.abort();await wait(50);const how=await end;return [...l,how].join(' ')`,
    'TransactionInactiveError abort',
  ],
  [
    '되돌려져 거부된 프로미스를 잡지 않으면 처리되지 않은 거부가 된다',
    String.raw`const l=[];addEventListener('unhandledrejection',(e)=>{e.preventDefault();l.push(e.reason.name)});const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);result(store.put(1,'a'));tx.abort();await end;await wait(50);return l.join(' ')`,
    'AbortError',
  ],
  [
    'upgradeneeded는 데이터베이스가 없거나 버전이 더 높을 때 일어난다',
    String.raw`const l=[];const o=(v)=>{const q=indexedDB.open('u',v);q.onupgradeneeded=(e)=>l.push(e.oldVersion+'→'+e.newVersion);return result(q).then((d)=>d.close())};await o(1);await o(1);l.push('같은 버전');await o(2);return l.join(' ')`,
    '0→1 같은 버전 1→2',
  ],
]

// 표의 code를 끼워 넣는 실행기. "(…)"는 아무 코드도 없다는 뜻이다.
const statement = (code: string) => (code.startsWith('(') ? '' : `${code};`)
const waitCode = (code: string) =>
  String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);const L=[];store.put('하나','a');` +
  statement(code) +
  String.raw`try{store.put('둘','b');L.push('성공')}catch(e){L.push(e.name)}await end;return L[0]`
const endCode = (code: string) =>
  String.raw`const db=await openDB();const tx=db.transaction('s','readwrite');const store=tx.objectStore('s');const end=done(tx);for(const t of ['error','unhandledrejection'])addEventListener(t,e=>e.preventDefault());try{` +
  statement(code) +
  String.raw`}catch(e){}const how=await end;return [how,tx.error===null?'null':tx.error.name,(await result(db.transaction('s').objectStore('s').getAllKeys())).join(',')||'없음'].join(' ')`

describe('메타 조건', () => {
  it('slug·title·order·category·prerequisites', () => {
    expect([concept.slug, concept.title, concept.order, concept.category]).toEqual([
      'indexed-db',
      'IndexedDB: 트랜잭션 도중 setTimeout을 기다리면 왜 다음 put이 실패할까',
      462,
      'browser',
    ])
    expect(concept.prerequisites.map((x) => x.slug)).toEqual([
      'event-loop',
      'microtask-queue',
      'promise',
      'async-await',
    ])
  })

  it('summary는 160자 이하이고 goals에 백틱이, 제목·요약·태그에 "객체"가 없다', () => {
    for (const goal of concept.goals) expect(goal).not.toContain('`')
    expect(concept.summary.length).toBeLessThanOrEqual(160)
    expect(concept.summary).toBe(
      'IndexedDB 트랜잭션은 만든 직후와 자기 요청의 이벤트를 전달하는 동안에만 요청을 받습니다. 무엇을 await하면 이어서 쓸 수 있는지, 예외와 요청 실패와 abort()가 저장한 값에 주는 영향을 표준과 Chromium으로 확인합니다.',
    )
    expect([concept.title, concept.summary, ...concept.tags].join(' ')).not.toContain('객체')
  })

  it('related가 정한 7개이고 본문이 그 7개를 모두, 그것만 링크한다', () => {
    expect(concept.related).toEqual([
      'event-loop',
      'microtask-queue',
      'async-await',
      'promise',
      'error-handling',
      'dom-exception',
      'local-storage',
    ])
    expect(linksOf(mdx).sort()).toEqual([...concept.related].sort())
  })

  it('"다루지 않는 것" 목록 7개가 simplifications의 둘째 항목과 같다', () => {
    const list = mdx.split('### 이 페이지가 다루지 않는 것')[1].split('\n## ')[0]
    const items = [...list.matchAll(/^- (.*)\.$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(items).toHaveLength(7)
    expect(concept.simplifications[1]).toBe(`${items.join(', ')}는 다루지 않습니다.`)
  })

  it('simplifications의 표준과의 차이, 도우미, 예제 3의 20ms', () => {
    expect(concept.simplifications.slice(2, 5)).toEqual([
      'IndexedDB 표준의 참고 문장은 트랜잭션이 태스크가 끝날 때 inactive가 된다고 하지만, 본문은 HTML 표준의 마이크로태스크 체크포인트 단계를 따랐습니다.',
      '도우미 파일 db.js는 예제를 짧게 하려고 만든 것이고, 데이터베이스를 여는 요청의 blocked 같은 경우를 처리하지 않습니다. result와 done은 요청하거나 트랜잭션을 만들자마자 불러야 하고, done은 트랜잭션이 되돌려져도 거부하지 않습니다.',
      '예제 3의 20ms는 타이머가 끝날 때까지 요청을 이어 가려고 둔 값이고 시간 자체에는 뜻이 없습니다.',
    ])
  })

  it('microtask-queue·local-storage 페이지가 이 페이지를 가리킨다', () => {
    for (const other of [microtaskQueue, localStorageConcept]) {
      expect(other.related, other.slug).toContain(concept.slug)
    }
    expect(read('..', 'microtask-queue', 'content.mdx')).toContain(
      '마이크로태스크를 모두 실행한 뒤 IndexedDB 트랜잭션을 정리하는 단계는 [IndexedDB](/concepts/indexed-db)에서 다룹니다.',
    )
    expect(microtaskQueue.simplifications.join('\n')).toContain(
      'IndexedDB 트랜잭션을 정리하는 단계는 IndexedDB 개념에서 다룹니다.',
    )
    expect(read('..', 'local-storage', 'content.mdx')).toContain(
      'IndexedDB의 트랜잭션은 [IndexedDB](/concepts/indexed-db)에서 다룹니다.',
    )
    expect(localStorageConcept.simplifications.join('\n')).toContain(
      'IndexedDB의 트랜잭션은 IndexedDB 개념에서 다룹니다.',
    )
  })
})

describe('표와 본문', () => {
  it('결과 표의 6행이 예제 순서, 제목, expectedOutput과 같고 이유가 고정이다', () => {
    const headings = [...mdx.matchAll(/^### (예제 \d: .+)$/gm)].map((x) => x[1].replaceAll('`', ''))
    expect(headings).toHaveLength(6)
    expect(resultRows.map(({ example, output }) => ({ example, output }))).toEqual(
      NUMBERS.map((n) => ({ example: headings[n - 1], output: answerText(n) })),
    )
    expect(resultRows.map((x) => x.reason)).toEqual([
      '타이머가 끝난 뒤에 이어지는 코드에서는 트랜잭션이 active가 아니라 둘째 put이 예외를 던지고, 앞의 put은 남습니다.',
      'put을 부르는 때마다 트랜잭션이 active라서 세 값을 모두 저장합니다.',
      '트랜잭션이 끝나지 않았어도 타이머가 끝난 뒤에 이어지는 코드에서는 요청을 받지 않고, 요청의 이벤트 안에서는 받습니다.',
      'await로 이어 쓴 코드의 예외는 되돌리지 않고, abort()는 success가 온 값도 되돌립니다.',
      '요청의 실패는 error 이벤트에서 preventDefault()를 부르지 않으면 트랜잭션 전체를 되돌립니다.',
      '한 번도 요청하지 않은 트랜잭션도 다른 트랜잭션이 끝나기를 기다리는 동안 active가 아니게 됩니다.',
    ])
  })

  it('h3 제목, 퀴즈 6개, 흔한 오해 4개의 제목', () => {
    expect([...mdx.matchAll(/^### (.+)$/gm)].map((x) => x[1])).toEqual([
      '요청의 결과는 이벤트로 온다',
      '트랜잭션은 active일 때만 요청을 받는다',
      '만든 뒤 마이크로태스크가 모두 끝나면 inactive가 된다',
      '요청의 이벤트를 전달하는 동안 다시 active가 된다',
      '남은 요청이 없으면 저절로 커밋한다',
      '코드의 예외는 되돌리지 않고, 처리하지 않은 요청의 실패는 되돌린다',
      '기다릴 일을 먼저 끝내고 트랜잭션을 만든다',
      '이 페이지가 다루지 않는 것',
      '예제 1: 기다린 뒤에 put하기',
      '예제 2: await해도 이어지는 경우',
      '예제 3: 아직 끝나지 않은 트랜잭션',
      '예제 4: 예외가 났을 때 앞의 put',
      '예제 5: catch로 잡은 요청의 오류',
      '예제 6: 미리 만들어 둔 트랜잭션',
      '결과 표',
      '예제 1',
      '예제 2',
      '예제 3',
      '예제 4',
      '예제 5',
      '예제 6',
      '흔한 오해',
    ])
    expect(quizzes()).toHaveLength(6)
    expect(
      [...mdx.matchAll(/<Callout type="misconception" title="([^"]+)">/g)].map((x) => x[1]),
    ).toEqual([
      '트랜잭션 안에서는 await를 쓸 수 없다',
      '트랜잭션이 이미 커밋됐기 때문에 오류가 난다',
      '트랜잭션 안에서 예외가 나면 앞의 변경은 저절로 취소된다',
      'catch로 잡았으니 트랜잭션은 계속된다',
    ])
  })

  it('퀴즈 해설 6개', () => {
    const list = [...mdx.matchAll(/explanation=\{\s*'([^']*)'\s*\}/g)].map((x) => x[1])
    expect(list).toEqual([
      '둘째 put은 TransactionInactiveError를 던져 저장하지 못합니다. 이 예외는 앞의 put을 되돌리지 않습니다.',
      'put을 부를 때마다 트랜잭션이 active입니다. 만든 직후의 마이크로태스크이거나 요청의 이벤트를 전달하는 동안이기 때문입니다.',
      '트랜잭션은 끝나지 않았지만, 타이머가 끝난 뒤에 이어지는 코드에서는 active가 아닙니다.',
      '던진 예외만으로는 되돌리지 않아 첫 값은 남습니다. abort()를 부르면 success가 온 put도 되돌립니다.',
      'catch로 잡아도 error 이벤트는 취소되지 않아 첫 트랜잭션은 되돌려집니다. preventDefault()를 부른 둘째는 커밋합니다.',
      'early의 트랜잭션은 기다리는 동안 active가 아니게 됩니다. 요청을 한 번도 하지 않았어도 마찬가지입니다.',
    ])
  })

  it('표준 인용은 원문 한 문장이다', () => {
    expect(mdx.split('\n').filter((line) => line.startsWith('> '))).toEqual([
      '> `No requests can be made against the transaction when it is in this state.`',
    ])
  })

  it('틀리기 쉬운 표현이 없다', () => {
    expect(mdx.split('커밋됐기 때문에')).toHaveLength(2)
    expect(mdx).toContain('title="트랜잭션이 이미 커밋됐기 때문에 오류가 난다"')
    for (const banned of ['태스크가 끝나면 `inactive`', '테스트', '모델']) {
      expect(mdx).not.toContain(banned)
    }
  })

  it('도입부 세 문단', () => {
    const intro = mdx.split('## 동작 원리')[0].trim().split('\n\n').slice(1)
    expect(intro).toEqual([
      "쓰기 트랜잭션(`'readwrite'`로 만든 트랜잭션)에서 `put`으로 `'하나'`를 저장하고 `setTimeout`을 한 번 기다린 뒤 `'둘'`을 저장하면, 둘째 `put`은 `TransactionInactiveError`를 던집니다. 그 뒤에 읽어 보면 키 `a`에는 `하나`가 남아 있고 키 `b`의 값은 `undefined`입니다(예제 1). 저장소(object store)는 키와 값을 담는 곳이고, 트랜잭션은 저장소에 대한 여러 읽기와 쓰기를 묶은 단위입니다. `put`은 저장을 바로 끝내지 않고 요청, 곧 결과를 나중에 알려 주는 값을 돌려줍니다.",
      '트랜잭션은 만든 직후와 자기 요청의 이벤트를 전달하는 동안에만 요청을 받는데, 타이머가 끝난 뒤에 이어지는 코드는 둘 다 아닙니다. 그래서 둘째 `put`만 실패하고, 먼저 저장한 값은 트랜잭션이 커밋(바꾼 내용을 데이터베이스에 확정하는 일)되면서 남습니다.',
      'IndexedDB는 브라우저에 값을 저장해 두는 데이터베이스입니다. IndexedDB, `setTimeout`, `console.log`는 ECMAScript 언어가 아니라 브라우저가 제공하는 것입니다.',
    ])
  })

  it('동작 원리의 규칙 문장과 db.js 함수 풀이', () => {
    has(
      '`put` 요청의 결과는 저장한 값이 아니라 키입니다.',
      '트랜잭션을 만든 뒤 마이크로태스크를 아직 모두 실행하지 않은 때라 트랜잭션이 `active`입니다. 17행과 20행의 `put`은 각각 16행과 18행이 기다린 요청의 이벤트를 전달하는 동안 실행됩니다.',
      '타이머 뒤의 `put`은 트랜잭션이 진행 중인데도 `TransactionInactiveError`이고, 타이머가 지난 뒤에 온 요청의 이벤트 안에서 부른 `put`은 됩니다.',
      '`add(false)`에서는 `error` 이벤트가 취소되지 않아 트랜잭션이 되돌려지므로',
      '18행의 `put`이 예외를 던졌다면 리스너의 예외라서 트랜잭션이 되돌려졌을 것입니다.',
      '오류는 부른 메서드와 트랜잭션의 상태에 따라 다릅니다. `put`은 `active`가 아니면 언제나 `TransactionInactiveError`를 던집니다. `InvalidStateError`는 `objectStore()`라면 `finished`일 때, `abort()`라면 `committing`이나 `finished`일 때 납니다.',
      '트랜잭션이 되돌려지면 아직 끝나지 않은 요청에는 `error`가 `AbortError`인 `error` 이벤트가 옵니다. `result`로 받아 둔 프로미스는 거부되므로, 잡지 않으면 처리되지 않은 거부가 됩니다. 이때는 트랜잭션이 이미 끝나서 `active`가 되지 않고, 이벤트를 `preventDefault()`로 취소해도 되돌리기를 막지 못합니다. 확인용 코드에서 `put` 요청 두 개를 보내 `error` 이벤트를 취소하는 리스너를 달고 각각 `result`를 부른 뒤 바로 `abort()`를 불렀습니다. 두 프로미스는 `AbortError`, `AbortError`로 거부됐고 트랜잭션은 `abort`로 끝났습니다. 다른 요청의 실패로 되돌려질 때도 같습니다. 확인용 코드에서 `put`, 이미 있는 키의 `add`, `put`을 차례로 보내고 아무것도 취소하지 않으니, 세 요청의 결과는 차례로 `a`, `ConstraintError`, `AbortError`였습니다.',
      '이때는 트랜잭션을 만든 뒤의 체크포인트가 이미 끝났고 요청의 이벤트를 전달하는 중도 아니어서 트랜잭션이 `active`가 아니고',
      '- `active`: 요청을 받는 상태입니다. 만든 직후와 자기 요청의 이벤트를 전달하는 동안이 그렇습니다.',
      '- `inactive`: 만든 뒤 마이크로태스크까지 모두 실행했고(다음 절), 자기 요청의 이벤트를 전달하고 있지 않은 상태입니다.',
      '- `committing`: 커밋을 진행하는 상태입니다.',
      '- `finished`: 커밋했거나 되돌려서 끝난 상태입니다.',
      '- `result(request)`는 요청의 `success`와 `error`를 프로미스의 이행과 거부로 바꿉니다. 이벤트가 온 뒤에 리스너를 달지 않도록 요청하자마자 부릅니다.',
      "- `done(tx)`는 트랜잭션이 `complete`와 `abort`(되돌리기, 트랜잭션이 바꾼 내용을 없던 일로 하는 것) 가운데 어느 쪽으로 끝났는지 알려 줍니다. 트랜잭션을 만들자마자 부릅니다. 되돌려져도 거부하지 않으므로, 커밋됐는지는 값이 `'complete'`인지로 확인합니다. 예외를 던진 `put`이나 실패한 요청까지 저장됐다는 뜻은 아닙니다.",
      '- `openDB()`는 이름이 `db`인 데이터베이스를 버전 1로 엽니다. 저장소는 데이터베이스가 없거나 요청한 버전이 지금 버전보다 높을 때 일어나는 `upgradeneeded` 이벤트에서 만듭니다.',
      '- `wait(ms)`는 `setTimeout`이 끝나면 이행하는 프로미스를 줍니다.',
      '이 상태의 트랜잭션에는 어떤 요청도 할 수 없다는 뜻입니다. `active`가 아닐 때 `put`을 부르면 `TransactionInactiveError`입니다. 예제 1의 `await wait(0)` 뒤에 이어지는 코드가 이 경우입니다.',
      'HTML 표준의 마이크로태스크 체크포인트는 [마이크로태스크 큐](/concepts/microtask-queue)의 작업을 비우는 단계입니다. 이 단계는 마이크로태스크를 모두 실행한 뒤에 새로 만든 트랜잭션을 `inactive`로 바꿉니다. 그래서 트랜잭션을 만든 뒤 `await null`을 거쳐도 `put`을 부를 수 있습니다. `await wait(0)` 뒤의 코드도 마이크로태스크에서 실행되지만, 타이머 콜백이 프로미스를 이행한 뒤의 마이크로태스크입니다. 그때는 트랜잭션을 만든 뒤의 체크포인트가 이미 끝났고 요청의 이벤트를 전달하는 중도 아니라서 `put`을 부를 수 없습니다. 태스크와 체크포인트의 순서는 [이벤트 루프와 태스크 큐](/concepts/event-loop)에서 다룹니다.',
      '`inactive`가 되는 때는 태스크가 끝나는 때보다 이를 수 있습니다. 확인용 코드에서 `MessageChannel`의 포트에 `message` 리스너 두 개를 달았습니다. 첫째 리스너가 트랜잭션을 만들어 `put`을 부르고 프로미스의 `then`에 `put`을 하나 더 걸었고, 둘째 리스너는 그 트랜잭션에 `put`을 불렀습니다. 결과는 `첫째 성공, 마이크로태스크 성공, 둘째 TransactionInactiveError`였습니다. 두 리스너는 같은 태스크에서 실행되지만, 그 사이에 체크포인트가 있습니다.',
      '요청의 `success` 이벤트를 전달할 때, 리스너가 예외를 던지거나 `abort()`를 부르지 않으면 표준의 순서는 다음과 같습니다.',
      '1. 트랜잭션이 `inactive`면 `active`로 바꿉니다.',
      '2. 이벤트를 전달해 리스너를 실행합니다.',
      '3. 트랜잭션을 다시 `inactive`로 바꿉니다.',
      '4. 남은 요청이 없으면 커밋합니다.',
      '요청이 실패해서 온 `error` 이벤트도 전달하는 동안 `active`가 됩니다. 다만 이벤트를 취소하지 않으면 커밋하지 않고 되돌립니다. 이 경우와, 리스너가 예외를 던지거나 `abort()`를 부른 경우는 뒤의 절에서 다룹니다.',
      '리스너가 끝나 호출 스택이 비면 마이크로태스크 체크포인트가 일어납니다. 그래서 `success` 리스너에서 이행한 프로미스를 기다리던 코드는 이벤트를 전달하는 도중에 이어집니다. 요청하자마자 `await result(요청)`을 하면 그다음 줄에서 `put`을 부를 수 있는 이유입니다(예제 2).',
      '결과를 가르는 것은 `await`를 썼는지가 아니라 코드가 이어지는 때에 트랜잭션이 `active`인지입니다. 그 트랜잭션의 요청이라도, 타이머를 거친 뒤에 이미 끝난 것을 기다리면 실패합니다. 확인용 코드에서 `put` 요청에 `result`를 불러 프로미스를 담아 두고, `wait(100)`을 기다린 다음 그 프로미스를 `await`하고 `put`을 부르니 `TransactionInactiveError`였습니다.',
      '`Promise.all`로 여러 개를 기다리면 마지막에 끝난 것이 다음 줄을 이어 줍니다. 그래서 요청과 타이머를 함께 넣으면 어느 쪽이 나중에 끝나는지에 결과가 달려 있습니다.',
      '트랜잭션은 걸어 둔 요청이 모두 끝나고 새 요청이 없으면 `commit()`을 부르지 않아도 커밋합니다. 커밋이 끝나면 트랜잭션에 `complete` 이벤트가 옵니다. 요청의 `success`는 커밋이 끝났다는 뜻이 아닙니다. 첫 절에서 순서를 기록한 확인용 코드에서도 `success`가 `complete`보다 먼저였습니다. 커밋이 끝났는지 확인하려면 `complete`를 기다립니다.',
      '`complete`는 한 번만 오므로 `done(tx)`는 트랜잭션을 만들자마자 불러 둡니다. 확인용 코드에서 `put`을 부르고 `wait(100)`을 기다린 뒤에 `done(tx)`를 불러 100ms 동안 기다리니 `오지 않음`이었습니다.',
      '`await`로 이어 쓴 코드에서 예외를 던지는 것만으로는 트랜잭션이 되돌려지지 않습니다. 앞에서 저장한 값을 없애려면 `abort()`를 부릅니다. `abort()`는 `success`가 이미 온 변경까지 되돌립니다(예제 4). 앞서 다른 트랜잭션이 커밋한 것은 되돌리지 않습니다.',
      '요청이 실패하면 규칙이 다릅니다. `error` 이벤트를 `preventDefault()`로 취소하지 않으면 트랜잭션 전체가 되돌려집니다. 프로미스의 거부를 `catch`로 잡는 것은 이벤트를 취소하는 일이 아닙니다(예제 5). 예제 5의 `add`는 같은 키가 이미 있으면 덮어쓰지 않고 요청이 실패합니다. `try`와 `catch`의 동작은 [try/catch/finally](/concepts/error-handling)에서 다룹니다.',
      '`success`나 `error` 리스너가 바로 던진 예외도 트랜잭션을 되돌립니다. 리스너가 `async` 함수이면 예외가 그 함수가 돌려준 프로미스의 거부가 되므로, 그 예외 때문에 되돌리지는 않습니다. `async` 함수로 쓴 `error` 리스너라도 이벤트를 취소하지 않으면 요청의 실패 때문에 되돌립니다. 아래 표는 쓰기 트랜잭션에서 첫 열의 일을 한 결과입니다. 전역 `error`와 `unhandledrejection` 이벤트는 취소하고, 첫 열의 코드는 `try...catch`로 감싸 실행했습니다. `tx.error` 칸의 `null`은 값 `null`이고, 남은 키의 `없음`은 저장소가 비었다는 뜻입니다. 표에서 함수를 저장하려는 `put`은 값을 복제할 수 없어, 요청을 만들지 않고 바로 `DataCloneError`를 던집니다. 요청의 실패가 아니라 코드의 예외라서 되돌리지 않습니다.',
      '`commit()`을 직접 부른 뒤에는 예외와 `preventDefault()`의 규칙이 달라지며, 이 페이지에서는 다루지 않습니다.',
      '`abort()`는 언제나 되는 것이 아닙니다. 상태가 `committing`이나 `finished`면 `InvalidStateError`입니다. 확인용 코드에서 키 `a`에 저장하고 `complete`를 기다린 뒤 `put`과 `abort()`를 부르니 결과는 차례로 `TransactionInactiveError`, `InvalidStateError`였고 남은 키는 `["a"]`였습니다. 남은 요청이 있어 `inactive`인 동안에는 타이머 뒤에서도 `abort()`를 부를 수 있습니다. 확인용 코드에서 요청을 이어 가 트랜잭션을 살려 둔 채 `wait(20)`을 기다린 뒤 `put`과 `abort()`를 부르니 차례로 `TransactionInactiveError`, `성공`이었고 트랜잭션은 `abort`로 끝났습니다. 하지만 남은 요청이 없으면 타이머를 기다린 뒤의 `catch`에서는 커밋이 이미 시작됐을 수 있으므로 그 자리의 `abort()`에 되돌리기를 맡기지 않습니다. 예제 4의 `catch`는 요청의 이벤트를 전달하는 동안 이어지므로 `abort()`를 부를 수 있습니다.',
      "트랜잭션을 미리 만들어 두고 타이머나 다른 트랜잭션이 끝나기를 기다리면, 한 번도 쓰지 않았어도 쓸 수 없게 됩니다(예제 6). 요청이 없는 트랜잭션은 저절로 끝납니다. 확인용 코드에서 예제 6처럼 만든 뒤 `write`를 기다리고 `early.get('a')`를 부르니 `TransactionInactiveError`였습니다. 그 뒤 `wait(100)`을 기다려 보니 `early`의 트랜잭션은 `complete`로 끝나 있었고, 그 `objectStore('s')`는 `InvalidStateError`였습니다. 먼저 만든 쓰기 트랜잭션과 저장소가 겹쳐서 쓸 수 없게 된 것은 아닙니다. 확인용 코드에서 두 트랜잭션을 똑같이 만들고 기다리기 전에 `early.get('a')`를 부르니 `하나`를 읽었습니다.",
      '그러므로 타이머나 네트워크처럼 기다릴 일을 먼저 끝내고, 쓰기 직전에 트랜잭션을 만듭니다. 확인용 코드에서 `wait(0)`을 먼저 기다린 뒤 트랜잭션을 만들어 `put`을 두 번 부르니 `complete ["하나","둘"]`이었습니다.',
      '읽은 값을 고쳐 쓰는데 중간에 기다려야 하면, 읽기와 쓰기가 다른 트랜잭션이 되고 그 사이에 다른 코드가 값을 바꿀 수 있습니다. 확인용 코드에서 숫자 `0`에 1을 더하는 일 두 개를 함께 실행했습니다. 읽고, `wait(0)`을 기다리고, 새 트랜잭션에서 읽은 값에 1을 더해 쓰면 결과는 `1`이었습니다. 이어서 먼저 기다리고, 트랜잭션 하나에서 읽고 1을 더해 쓰는 일 두 개를 함께 실행하니 값이 `2`만큼 늘었습니다.',
      '처음 읽은 값과 같을 때만 쓰는 방법도 있습니다. 확인용 코드에서 `원본`을 읽고 `wait(0)`을 기다린 뒤, 다른 트랜잭션으로 `다른 코드`를 저장했습니다. 쓰는 트랜잭션에서 다시 읽어 처음 값과 `===`로 비교하고 같을 때만 쓰니, 남은 값은 `다른 코드`였습니다. 저장한 값이 객체면 읽을 때마다 새 객체라 `===`가 언제나 `false`입니다. 확인용 코드에서 `{ n: 1 }`을 저장하고 두 번 읽은 `a`, `b`는 `a === b`가 `false`, `a.n === b.n`이 `true`였습니다. 객체를 저장했다면 버전 번호 같은 원시 값을 비교합니다.',
      '저장소가 겹치는 `readwrite` 트랜잭션은 먼저 만든 것이 끝난 뒤에 시작합니다. 그래서 `readwrite` 트랜잭션 하나에서 읽고 쓰면 그 사이에 다른 쓰기가 끼어들지 않습니다. 확인용 코드에서 `A`, `B` 순서로 `readwrite` 트랜잭션을 만들고 `B`의 `put`을 `A`의 `put`보다 먼저 불렀습니다. `A`는 `put`의 `success`에서 `get`을 하나 더 불렀습니다. 기록은 `A put, A get, A complete, B put, B complete`였습니다.',
    )
  })

  it('흔한 오해 본문', () => {
    const bodies = [...mdx.matchAll(/<Callout type="misconception"[^>]*>([\s\S]*?)<\/Callout>/g)]
    expect(bodies.map((x) => x[1].trim())).toEqual([
      '`await` 뒤의 코드가 트랜잭션이 `active`인 동안 이어지면 계속 쓸 수 있습니다. 그 트랜잭션에 요청하자마자 결과를 기다리는 경우가 그렇습니다. 타이머나 네트워크 응답을 기다려 이어진 자리에서는 쓸 수 없습니다(예제 1, 예제 2).',
      '아직 끝나지 않은 트랜잭션도 `active`가 아니면 같은 오류가 납니다(예제 3). 이미 커밋한 트랜잭션은 `active`가 아닌 경우의 하나일 뿐입니다.',
      '`await`로 이어 쓴 코드에서 던진 예외만으로는 되돌리지 않으므로 `abort()`를 불러야 합니다. 요청의 리스너가 바로 던진 예외는 다르며 트랜잭션을 되돌립니다(예제 4, "코드의 예외는 되돌리지 않고, 처리하지 않은 요청의 실패는 되돌린다" 절의 표).',
      '요청의 실패는 `error` 이벤트에서 `preventDefault()`를 부르지 않으면 트랜잭션을 되돌립니다(예제 5).',
    ])
  })

  it('"결과와 이유"의 풀이가 expectedOutput과 같다', () => {
    const says = (n: number, ...sentences: string[]) => {
      for (const sentence of sentences) expect(sectionOf(n), `예제 ${n}`).toContain(sentence)
    }

    const [name, values] = out(1)
    const [a, b] = values.split(' ')
    says(
      1,
      `16행의 \`put\`이 ${c(name)}를 던집니다.`,
      `\`a\`는 ${c(a)}이고, 저장하지 못한 \`b\`는 ${c(b)}입니다.`,
    )
    says(2, `21행이 찍은 ${c(out(2)[0])}이고, 2번째 줄은 23행이 읽은 값 셋입니다.`)
    const [state, error] = [out(3)[0].slice(0, 4), out(3)[0].slice(5)]
    expect(out(3)[1]).toBe('complete ["요청 안"]')
    says(
      3,
      `\`state\`는 ${c(state)}이지만`,
      `23행의 \`put\`은 ${c(error)}입니다.`,
      '저장된 값은 18행의 것 하나입니다.',
    )
    says(
      4,
      `출력 1번째 줄이 ${c(out(4)[0])}이고 2번째 줄이 ${c(out(4)[1])}입니다.`,
      `출력 3번째 줄이 ${c(out(4)[2])}이고`,
      `4번째 줄이 ${c(out(4)[3])}입니다.`,
    )
    says(
      5,
      `출력 1번째 줄이 ${c(out(5)[0])}이고, 2번째 줄은 15행의 \`put\`까지 사라져 ${c(out(5)[1])}입니다.`,
      `3번째 줄이 ${c(out(5)[2])}이고 4번째 줄이 ${c(out(5)[3])}입니다.`,
    )
    says(
      6,
      `쓰기 트랜잭션이 ${c(out(6)[0])}로 끝났습니다.`,
      `16행의 \`get\`이 ${c(out(6)[1])}를 던지고`,
      `${c(out(6)[2])}를 읽습니다.`,
    )
  })

  // 예제별로 본문에 나오는 순서대로 [행, 그 행의 코드 조각].
  const LINES: [number, string][][] = [
    [
      [19, 'console.log(e.name)'],
      [14, 'await wait(0)'],
      [16, "store.put('둘', 'b')"],
      [22, "console.log(await result(read.get('a'))"],
      [13, "store.put('하나', 'a')"],
    ],
    [
      [15, "store.put('하나', 'a')"],
      [14, 'await null'],
      [17, "store.put(a + ' 둘', 'b')"],
      [20, "store.put(b + ' 셋', 'c')"],
      [16, "await result(store.get('a'))"],
      [18, "await result(store.get('b'))"],
      [19, 'i < 100; i++) await null'],
      [21, 'console.log(await end)'],
      [23, 'console.log(JSON.stringify(await result(read.getAll())))'],
    ],
    [
      [25, 'console.log(state, e.name)'],
      [20, 'repeat()'],
      [21, 'await wait(20)'],
      [23, "store.put('타이머 안', 'a')"],
      [27, 'fired = true'],
      [18, "store.put('요청 안', 'b')"],
      [30, 'console.log(state, JSON.stringify'],
      [18, "store.put('요청 안', 'b')"],
      [18, "store.put('요청 안', 'b')"],
    ],
    [
      [16, 'throw new Error'],
      [17, 'catch (e)'],
      [23, 'after.clear()'],
      [18, 'tx.abort()'],
    ],
    [
      [16, "store.add('또', 'a')"],
      [15, "store.put('처음', 'a')"],
      [15, "store.put('처음', 'a')"],
      [18, 'e.preventDefault()'],
    ],
    [
      [14, 'console.log(await done(write))'],
      [12, 'const early ='],
      [14, 'await done(write)'],
      [16, "early.get('a')"],
      [18, 'console.log(e.name)'],
      [21, "late.get('a')"],
      [20, 'const late ='],
    ],
  ]

  it('"결과와 이유"가 가리키는 행에 그 코드가 있고, 본문의 행 번호가 목록과 순서까지 같다', () => {
    for (const n of NUMBERS) {
      for (const [line, code] of LINES[n - 1]) {
        expect(pageSrc(n).split('\n')[line - 1], `예제 ${n} ${line}행`).toContain(code)
      }
      const told = [...sectionOf(n).matchAll(/(\d+)행/g)].map((x) => Number(x[1]))
      expect(told, `예제 ${n}`).toEqual(LINES[n - 1].map(([line]) => line))
    }
    const outside = NUMBERS.reduce((text, n) => text.replace(sectionOf(n), ''), mdx)
    expect(outside).not.toMatch(/\d행/)
  })
})

describe.concurrent('Chromium 실행', () => {
  let browser: Browser

  beforeAll(async () => {
    browser = await launchBrowser()
  }, 30_000)

  afterAll(async () => {
    await browser?.close()
  })

  // 파일 전체에서 동시에 여는 페이지를 8개까지로 한다.
  let active = 0
  const waiting: (() => void)[] = []
  const limit = async <T>(task: () => Promise<T>) => {
    if (active >= 8) await new Promise<void>((resolve) => waiting.push(resolve))
    else active += 1
    try {
      return await task()
    } finally {
      const next = waiting.shift()
      if (next) next()
      else active -= 1
    }
  }
  // 예제 n의 명세(resources, settleMs)로 고친 소스를 실행한다.
  const run = (n: number, edit: (source: string) => string) =>
    limit(() => {
      const example = exampleOf(n)
      if (example.runtime !== 'browser') throw new Error('browser 예제가 아닙니다')
      const input = toRunnerInput(example, exampleFile)
      return runBrowserExample(browser, { ...input, source: edit(input.source) })
    })
  // db.js를 불러온 빈 문서를 새 컨텍스트에 열어(데이터베이스가 섞이지 않는다) async 함수의 본문을 실행한다.
  const evaluate = (body: string) =>
    limit(async () => {
      const context = await browser.newContext()
      try {
        const files: Record<string, [string, string]> = {
          'http://example.test/': [
            'text/html; charset=utf-8',
            '<!doctype html><html lang="ko"><head><meta charset="utf-8"><script src="/db.js"></script></head><body></body></html>',
          ],
          'http://example.test/db.js': ['text/javascript; charset=utf-8', exampleFile('db.js')],
          'http://example.test/data.json': ['application/json', '{}'],
        }
        await context.route('**/*', (route) => {
          const file = files[route.request().url()]
          return file === undefined
            ? route.abort()
            : route.fulfill({ contentType: file[0], body: file[1] })
        })
        const page: Page = await context.newPage()
        await page.goto('http://example.test/')
        return (await page.evaluate(`(async()=>{${body}})()`)) as string
      } finally {
        await context.close()
      }
    })

  it("모든 인라인 <script> 첫 줄에 'use strict';를 붙여도 출력이 같다", async () => {
    const strict = (source: string) => rep(source, '<script>\n', "<script>\n'use strict';\n")
    const outputs = await Promise.all(NUMBERS.map((n) => run(n, strict)))
    expect(outputs).toEqual(NUMBERS.map(out))
  }, 30_000)

  // 모델 실행은 출력, 퀴즈, 본문 대조가 함께 쓰므로 한 번만 한다.
  let modelRun: Promise<Record<string, string>> | undefined
  const modelOutputs = () =>
    (modelRun ??= Promise.all(
      MODELS.map(async (x) => {
        const edit = (source: string) => x.subs.reduce((s, sub) => rep(s, ...sub), source)
        return [x.id, (await run(Number(x.id[0]), edit)).join(' | ')]
      }),
    ).then(Object.fromEntries))

  it('오답 모델 18개의 출력이 부록과 같고, 실제와 다르며 서로 겹치지 않는다', async () => {
    const outputs = await modelOutputs()
    expect(MODELS).toHaveLength(18)
    expect(outputs).toEqual(Object.fromEntries(MODELS.map((x) => [x.id, x.output])))
    for (const n of NUMBERS) {
      const models = modelsOf(n)
      expect(new Set([answerText(n), ...models.map((x) => outputs[x.id])]).size, `예제 ${n}`).toBe(
        models.length + 1,
      )
    }
  }, 30_000)

  it('퀴즈의 질문·선택지·정답이 부록과 같고 정답이 실제 출력과 맞는다', async () => {
    const outputs = await modelOutputs()
    const list = quizzes()
    expect(list).toEqual([
      {
        question: '예제 1에서 a와 b를 읽은 마지막 줄의 출력은 무엇일까요?',
        choices: ['undefined undefined', '하나 undefined', '하나 둘', 'undefined 둘'],
        answer: 1,
      },
      {
        question: '예제 2에서 마지막에 남은 값은 무엇일까요?',
        choices: ['[]', '["하나"]', '["하나","하나 둘"]', '["하나","하나 둘","하나 둘 셋"]'],
        answer: 3,
      },
      {
        question: '예제 3에서 타이머가 끝난 직후의 첫 줄은 무엇일까요?',
        choices: [
          '진행 중 TransactionInactiveError',
          'complete TransactionInactiveError',
          '오류가 없어 이 줄이 찍히지 않는다',
          'abort TransactionInactiveError',
        ],
        answer: 0,
      },
      {
        question: '예제 4에서 예외가 난 뒤 a에 남은 값은 차례로 무엇일까요?',
        choices: ['undefined, undefined', '새 값, 새 값', '새 값, undefined', 'undefined, 새 값'],
        answer: 2,
      },
      {
        question: '예제 5에서 트랜잭션이 끝난 방식은 차례로 무엇일까요?',
        choices: ['complete, complete', 'abort, complete', 'abort, abort', 'complete, abort'],
        answer: 1,
      },
      {
        question: '예제 6에서 미리 만들어 둔 트랜잭션으로 읽은 결과는 무엇일까요?',
        choices: ['하나', 'undefined', 'TransactionInactiveError', '읽기가 끝나지 않는다'],
        answer: 2,
      },
    ])
    const correct = list.map((q) => q.choices[q.answer])
    const lastWord = (line: string) => line.split(' ').at(-1)
    expect(correct).toEqual([
      out(1)[1],
      out(2)[1],
      out(3)[0],
      `${out(4)[1]}, ${out(4)[3]}`,
      `${lastWord(out(5)[0])}, ${lastWord(out(5)[2])}`,
      out(6)[1],
    ])
    // 모델의 출력에서 만들 수 있는 오답 선택지.
    const line = (id: string, i: number) => outputs[id].split(' | ')[i]
    const pair = (id: string) => `${line(id, 1)}, ${line(id, 3)}`
    const ends = (id: string) => `${lastWord(line(id, 0))}, ${lastWord(line(id, 2))}`
    const wrong = [
      [line('1A', 1), line('1B', 1)],
      [line('2A', 1), line('2B', 1), line('2C', 1)],
      [line('3A', 0)],
      [pair('4A'), pair('4B')],
      [ends('5A'), ends('5B')],
      [line('6A', 1), line('6B', 1)],
    ]
    wrong.forEach((choices, i) => {
      for (const choice of choices) expect(list[i].choices, `예제 ${i + 1}`).toContain(choice)
    })
  }, 30_000)

  it('배제 문장 18줄이 모델의 출력과, 처음 달라지는 줄의 번호와 실제 값을 든다', async () => {
    const outputs = await modelOutputs()
    for (const n of NUMBERS) {
      const bullets = sectionOf(n)
        .split('\n')
        .filter((line) => line.startsWith('- '))
      expect(bullets, `예제 ${n}`).toEqual(
        modelsOf(n).map((x) => {
          const lines = outputs[x.id].split(' | ')
          const i = out(n).findIndex((line, at) => line !== lines[at])
          return `- ${x.premise} 생각하면 출력이 ${c(outputs[x.id])}이어야 합니다. 실제 ${i + 1}번째 줄은 ${c(out(n)[i])}입니다.`
        }),
      )
    }
  }, 30_000)

  it('기다린 것 표 11행이 실행 결과와 같다', async () => {
    expect(waitRows.map(({ code, kind }) => [code, kind])).toEqual([
      ['(기다리지 않음)', '없음'],
      ['await null', '마이크로태스크'],
      ['for (let i = 0; i < 100; i++) await null', '마이크로태스크'],
      ['await new Promise((r) => queueMicrotask(r))', '마이크로태스크'],
      ["await result(store.get('a'))", '이 트랜잭션의 요청'],
      ["await Promise.all([result(store.get('a')), result(store.get('x'))])", '이 트랜잭션의 요청'],
      ["await result(store.get('a')).then(() => wait(0))", '요청 뒤의 타이머'],
      ['await wait(0)', '타이머'],
      ["await fetch('/data.json')", '네트워크 응답'],
      ["await new Blob(['x']).text()", 'Blob 읽기'],
      ["await result(db.transaction('s').objectStore('s').get('a'))", '다른 트랜잭션의 요청'],
    ])
    const results = await Promise.all(waitRows.map((x) => evaluate(waitCode(x.code))))
    expect(results).toEqual(waitRows.map((x) => x.result))
  }, 30_000)

  it('트랜잭션이 끝나는 방식 표 11행이 실행 결과와 같다', async () => {
    expect(endRows.map((x) => x.code)).toEqual([
      '(요청 없음)',
      "store.put(1, 'a')",
      "store.put(1, 'a'); tx.commit()",
      "store.put(1, 'a'); throw new Error('x')",
      "store.put(1, 'a'); store.put(() => 1, 'b')",
      "store.put(1, 'a').onsuccess = () => { throw new Error('x') }",
      "store.put(1, 'a').onsuccess = async () => { throw new Error('x') }",
      "store.put(1, 'a'); tx.abort()",
      "await result(store.put(1, 'a')); tx.abort()",
      "store.put(1, 'a'); store.add(2, 'a')",
      "store.put(1, 'a'); store.add(2, 'a').onerror = (e) => e.preventDefault()",
    ])
    const results = await Promise.all(endRows.map((x) => evaluate(endCode(x.code))))
    expect(results).toEqual(endRows.map((x) => `${x.event} ${x.error} ${x.keys}`))
  }, 30_000)

  it('확인용 코드 22개의 결과가 부록과 같고, 그 결과를 적은 문장이 본문에 있다', async () => {
    const names = Object.keys(CONFIRM_CODE) as ConfirmName[]
    expect(names).toHaveLength(22)
    const results = await Promise.all(
      names.map(async (name) => [name, await evaluate(CONFIRM_CODE[name])] as const),
    )
    expect(Object.fromEntries(results)).toEqual(
      Object.fromEntries(names.map((name) => [name, CONFIRM[name][0]])),
    )
    for (const [name, result] of results) {
      for (const sentence of CONFIRM[name][1](result)) expect(mdx, name).toContain(sentence)
    }
  }, 30_000)

  it('본문의 규칙 14개가 실행 결과와 같다', async () => {
    expect(RULES).toHaveLength(14)
    const results = await Promise.all(
      RULES.map(async ([rule, code]) => [rule, await evaluate(code)]),
    )
    expect(results).toEqual(RULES.map(([rule, , result]) => [rule, result]))
  }, 30_000)
})
