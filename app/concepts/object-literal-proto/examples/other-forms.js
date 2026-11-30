const base = { greet: 'hi' };
const n = { __proto__: 5 };
console.log(Object.getPrototypeOf(n) === Object.prototype, Object.hasOwn(n, '__proto__'));
const __proto__ = base;
const s = { __proto__ };
console.log(s.greet, Object.hasOwn(s, '__proto__'), s.__proto__ === base);
const m = { __proto__() { return 'method'; } };
console.log(typeof m.__proto__, Object.hasOwn(m, '__proto__'), Object.getPrototypeOf(m) === Object.prototype);
