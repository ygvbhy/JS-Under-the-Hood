var made = 0;
class MyP extends Promise {
  constructor(executor) {
    made = made + 1;
    super(executor);
  }
}
var p = MyP.resolve(1);
var q = p.then(function (x) { return x; });
console.log(made, p instanceof MyP, q instanceof MyP);
class PlainThen extends Promise {
  static get [Symbol.species]() {
    return Promise;
  }
}
var r = PlainThen.resolve(1);
console.log(r instanceof PlainThen, r.then(function () {}) instanceof PlainThen, r.catch(function () {}) instanceof PlainThen);
