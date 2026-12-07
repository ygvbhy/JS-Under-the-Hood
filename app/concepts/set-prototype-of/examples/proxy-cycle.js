var a = {};
var b = Object.create(a);
var px = new Proxy(b, {});
console.log(Reflect.setPrototypeOf(a, px));
console.log(Object.getPrototypeOf(a) === px, Object.getPrototypeOf(px) === a);
var p2 = new Proxy({}, {});
var m = Object.create(p2);
var n = Object.create(m);
console.log(Reflect.setPrototypeOf(m, n));
