class N extends null {}
console.log('defined', typeof N);
try {
  new N();
} catch (e) {
  console.log(e.name);
}
console.log(Object.getPrototypeOf(N) === Function.prototype, Object.getPrototypeOf(N.prototype));
