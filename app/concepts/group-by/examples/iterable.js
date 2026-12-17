var s = Object.groupBy('a😀a', (c) => c.length);
console.log(JSON.stringify(Object.keys(s).map((k) => k + ':' + s[k].length)));
var seen = [];
var r = Object.groupBy([1, , 3], (v, i, arr) => {
  seen.push(i + ':' + v + ':' + typeof arr);
  return typeof v;
});
console.log(seen.join(' '));
console.log(JSON.stringify(Object.keys(r)));
try {
  Object.groupBy({ length: 1, 0: 'a' }, (x) => x);
  console.log('그룹을 만듦');
} catch (e) {
  console.log(e.name);
}
