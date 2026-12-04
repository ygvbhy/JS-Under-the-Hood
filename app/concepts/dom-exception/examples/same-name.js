var a;
try {
  document.querySelector('<');
} catch (e) {
  a = e;
}
var b;
try {
  JSON.parse('<');
} catch (e) {
  b = e;
}
console.log(a.name, b.name);
console.log(a instanceof SyntaxError, b instanceof SyntaxError);
console.log(a instanceof DOMException, b instanceof DOMException);
console.log(a instanceof Error, b instanceof Error);
