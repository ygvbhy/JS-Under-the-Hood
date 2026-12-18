var log = [];
var b = {
  get size() { log.push('get size'); return 10; },
  get has() { log.push('get has'); return function (v) { log.push('has ' + v); return false; }; },
  get keys() { log.push('get keys'); return function () { log.push('keys'); return [].values(); }; },
};
var a = new Set([1, 2]);
a.union(b);
console.log(log.join(' / '));
log = [];
a.difference(b);
console.log(log.join(' / '));
try {
  a.difference({ size: 10, has() { return false; }, keys: 1 });
} catch (e) {
  console.log(e.name);
}
try {
  a.union({ has() { return false; }, keys() { return [].values(); } });
} catch (e) {
  console.log(e.name);
}
