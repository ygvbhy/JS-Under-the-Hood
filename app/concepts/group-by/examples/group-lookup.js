var r = Object.groupBy(['x', 'y', 'x'], (w) => w);
var plain = Object.assign({}, r);
console.log(JSON.stringify(r) === JSON.stringify(plain));
console.log('constructor' in r, 'constructor' in plain);
console.log(typeof r.constructor, typeof plain.constructor);
console.log(Object.hasOwn(r, 'constructor'), Object.hasOwn(plain, 'constructor'));
