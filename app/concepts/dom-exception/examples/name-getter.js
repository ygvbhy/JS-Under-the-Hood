var e;
try {
  document.querySelector('<');
} catch (x) {
  e = x;
}
var desc = Object.getOwnPropertyDescriptor(DOMException.prototype, 'name');
console.log(Object.hasOwn(e, 'name'), typeof desc.get, typeof desc.set);
e.name = 'TypeError';
console.log(e.name);
var s = new SyntaxError('x');
s.name = 'TypeError';
console.log(s.name, Object.hasOwn(s, 'name'));
