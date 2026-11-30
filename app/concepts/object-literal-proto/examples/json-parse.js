const parsed = JSON.parse('{"__proto__": {"shared": 1}}');
const literal = {"__proto__": {"shared": 1}};
console.log(parsed.shared, Object.hasOwn(parsed, '__proto__'), Object.getPrototypeOf(parsed) === Object.prototype);
console.log(literal.shared, Object.hasOwn(literal, '__proto__'));
console.log(JSON.stringify(parsed), JSON.stringify(literal));
