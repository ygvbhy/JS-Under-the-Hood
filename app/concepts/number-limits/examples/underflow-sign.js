var pos = Number.MIN_VALUE / 2;
var neg = Number.MIN_VALUE / -2;
console.log(pos === 0, neg === 0);
console.log(Object.is(pos, 0), Object.is(neg, -0), 1 / neg);
