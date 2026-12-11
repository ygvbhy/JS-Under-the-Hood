function F() {}
F.prototype = null;
class C extends F {}
console.log(Object.getPrototypeOf(C.prototype) === null, Object.getPrototypeOf(C) === F);
const c = new C();
console.log(c instanceof C, typeof c.toString);
