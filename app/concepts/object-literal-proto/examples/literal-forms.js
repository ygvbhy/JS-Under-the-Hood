const base = { greet: 'hi' };
const a = { __proto__: base };
const b = { '__proto__': base };
const c = { ['__proto__']: base };
console.log(a.greet, Object.hasOwn(a, '__proto__'), Object.getPrototypeOf(a) === base);
console.log(b.greet, Object.hasOwn(b, '__proto__'), Object.getPrototypeOf(b) === base);
console.log(c.greet, Object.hasOwn(c, '__proto__'), c.__proto__ === base);
