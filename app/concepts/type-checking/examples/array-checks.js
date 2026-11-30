const real = [];
const fake = Object.create(Array.prototype);
const proto = Array.prototype;
console.log(real instanceof Array, fake instanceof Array, proto instanceof Array);
console.log(Array.isArray(real), Array.isArray(fake), Array.isArray(proto));
console.log(real.constructor === Array, fake.constructor === Array, Object.hasOwn(fake, 'constructor'));
real.constructor = Object;
console.log(real.constructor === Array, Array.isArray(real));
