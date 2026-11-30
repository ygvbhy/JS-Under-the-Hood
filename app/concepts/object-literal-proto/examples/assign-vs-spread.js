const parsed = JSON.parse('{"__proto__": {"shared": 1}, "id": 7}');
const assigned = Object.assign({}, parsed);
const spread = { ...parsed };
console.log(assigned.shared, Object.hasOwn(assigned, '__proto__'), assigned.id);
console.log(spread.shared, Object.hasOwn(spread, '__proto__'), spread.id);
console.log(Object.getPrototypeOf(assigned) === parsed.__proto__, ({}).shared);
