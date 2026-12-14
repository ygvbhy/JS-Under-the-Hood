class A {}
A.prototype.x = 1;
class B extends A {
  put() {
    super.x = 2;
    console.log(this.x, super.x);
  }
}
const b = new B();
b.put();
console.log(Object.hasOwn(b, 'x'), A.prototype.x);
