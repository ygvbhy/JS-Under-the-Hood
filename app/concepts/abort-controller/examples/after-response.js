const c = new AbortController();
const p = fetch('/data.json', { signal: c.signal });
p.then((r) => {
  console.log('fulfilled', r.status);
  const body = r.json();
  c.abort();
  return body.then(
    (v) => console.log('json', JSON.stringify(v)),
    (e) => console.log('json rejected', e.name, e === c.signal.reason),
  );
})
  .then(() => p)
  .then((r) => console.log('p fulfilled', r.status));
