const c = new AbortController();
fetch('/data.json', { signal: c.signal }).then(
  (r) => console.log('fulfilled', r.status),
  (e) => console.log('rejected', e.name, e === c.signal.reason),
);
setTimeout(() => {
  c.abort();
  queueMicrotask(() => console.log('microtask'));
  console.log('abort', c.signal.aborted);
}, 100);
