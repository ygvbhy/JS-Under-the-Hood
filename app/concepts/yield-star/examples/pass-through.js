var args = [];
var res = { value: 'v', done: false };
var it = {
  [Symbol.iterator]() {
    return this;
  },
  next(x) {
    args.push(String(x));
    return res;
  },
};
function* outer() {
  var a = yield 'o1';
  args.push('a=' + a);
  yield* it;
}
var g = outer();
g.next('A');
var r1 = g.next('B');
var r2 = g.next('C');
console.log(args.join(' '));
console.log((r1 === res) + ' ' + (r2 === res));
