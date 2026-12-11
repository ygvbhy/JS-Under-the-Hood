class A extends null {
  constructor() {}
}
try {
  console.log(typeof new A());
} catch (e) {
  console.log(e.name);
}
class M extends null {
  constructor() {
    return Object.create(M.prototype);
  }
  hello() {
    return 'hi';
  }
}
const m = new M();
console.log(m instanceof M, m.hello(), typeof m.toString);
