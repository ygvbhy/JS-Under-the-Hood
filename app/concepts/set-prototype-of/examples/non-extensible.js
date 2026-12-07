var proto = {};
var obj = Object.preventExtensions({});
try {
  Object.setPrototypeOf(obj, proto);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(Reflect.setPrototypeOf(obj, Object.prototype), Reflect.setPrototypeOf(obj, proto), Object.getPrototypeOf(obj) === Object.prototype);
try {
  obj.__proto__ = proto;
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
