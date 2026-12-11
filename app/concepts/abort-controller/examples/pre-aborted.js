const c1 = new AbortController();
c1.abort();
const c2 = new AbortController();
c2.abort('stop');
console.log(c1.signal.aborted, c1.signal.reason.name, c2.signal.reason);
fetch('/data.json', { signal: c1.signal }).catch((e) => {
  console.log('1', e.name, e instanceof DOMException, e === c1.signal.reason);
});
fetch('/data.json', { signal: c2.signal }).catch((e) => {
  console.log('2', typeof e, e === c2.signal.reason);
});
