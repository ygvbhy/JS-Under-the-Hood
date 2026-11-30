const base = { greet: 'hi' };
delete Object.prototype.__proto__;
const literal = { __proto__: base };
const assigned = {};
assigned.__proto__ = base;
console.log('__proto__' in {});
console.log(literal.greet, Object.hasOwn(literal, '__proto__'));
console.log(assigned.greet, Object.hasOwn(assigned, '__proto__'));
