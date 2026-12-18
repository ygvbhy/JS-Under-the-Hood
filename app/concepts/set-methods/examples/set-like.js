var a = new Set([1, 2]);
var m = new Map([[3, 'x'], [1, 'y']]);
console.log(JSON.stringify([...a.union(m)]));
try {
  console.log(JSON.stringify([...a.union([5])]));
} catch (e) {
  console.log(e.name);
}
console.log(a.size);
var like = { size: 1, has(v) { return v === 4; }, keys() { return [4].values(); } };
console.log(JSON.stringify([...a.union(like)]));
