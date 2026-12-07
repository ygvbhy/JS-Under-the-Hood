var a = {};
var b = Object.create(a);
var c = Object.create(b);
try {
  Object.setPrototypeOf(a, c);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(Reflect.setPrototypeOf(a, c), Reflect.setPrototypeOf(a, a), Object.getPrototypeOf(a) === Object.prototype);
var d = {};
var g = Object.create(d);
try {
  d.__proto__ = g;
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
