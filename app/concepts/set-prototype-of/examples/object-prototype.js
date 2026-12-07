var bare = Object.create(null);
try {
  Object.setPrototypeOf(Object.prototype, bare);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(Object.setPrototypeOf(Object.prototype, null) === Object.prototype, Reflect.setPrototypeOf(Object.prototype, bare));
console.log(Object.getPrototypeOf(Object.prototype) === null, Object.isExtensible(Object.prototype));
