class A {}
A.prototype.v = 1;
let calls = 0;
class B extends A {
  set v(x) {
    calls += 1;
  }
  viaThis() {
    this.v = 2;
  }
  viaSuper() {
    super.v = 3;
  }
}
const b = new B();
b.viaThis();
console.log(calls, Object.hasOwn(b, 'v'));
b.viaSuper();
console.log(calls, Object.hasOwn(b, 'v'), b.v, A.prototype.v);
