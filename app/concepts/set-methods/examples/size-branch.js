var log = [];
function setLike(size) {
  return {
    size: size,
    has(v) { log.push('has ' + v); return v === 2; },
    keys() { log.push('keys'); return [2].values(); },
  };
}
var a = new Set([1, 2, 3]);
console.log(JSON.stringify([...a.difference(setLike(10))]), log.join(' / '));
log = [];
console.log(JSON.stringify([...a.difference(setLike(1))]), log.join(' / '));
