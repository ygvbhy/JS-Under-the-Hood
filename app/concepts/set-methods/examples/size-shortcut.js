var log = [];
function setLike(size, values) {
  return {
    size: size,
    has(v) { log.push('has ' + v); return values.includes(v); },
    keys() { log.push('keys'); return values.values(); },
  };
}
var a = new Set([1, 2]);
console.log(a.isSubsetOf(setLike(1, [1, 2])), JSON.stringify(log));
log = [];
console.log(a.isSubsetOf(setLike(2, [1, 2])), JSON.stringify(log));
log = [];
console.log(a.isSupersetOf(setLike(3, [1])), JSON.stringify(log));
