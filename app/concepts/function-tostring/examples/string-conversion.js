function add(a, b) { return a + b; }
console.log(String(add) === add.toString());
add.toString = function () { return '숨김'; };
console.log(String(add));
console.log(add + '');
console.log(JSON.stringify(Function.prototype.toString.call(add)));
try {
  Function.prototype.toString.call({});
} catch (e) {
  console.log(e.name);
}
