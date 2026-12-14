class A {
  get g() {
    return 'getter';
  }
}
Object.defineProperty(A.prototype, 'r', { value: 1, writable: false });
class B extends A {
  setG() {
    super.g = 1;
  }
  setR() {
    super.r = 2;
  }
}
const b = new B();
try {
  b.setG();
} catch (e) {
  console.log(e.name);
}
try {
  b.setR();
} catch (e) {
  console.log(e.name);
}
console.log(Object.hasOwn(b, 'g'), Object.hasOwn(b, 'r'), b.g, b.r);
