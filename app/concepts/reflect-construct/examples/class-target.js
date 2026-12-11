class B {
  x = 'B field';
  constructor() {
    this.n = new.target.name;
  }
}
class D extends B {
  y = 'D field';
}
const d1 = new D();
const d2 = Reflect.construct(B, [], D);
console.log(d1.n, d2.n);
console.log(d1 instanceof B, d2 instanceof B, d2 instanceof D);
console.log(d1.y, d2.y, d2.x);
