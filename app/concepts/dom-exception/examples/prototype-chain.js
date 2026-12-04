var e;
try {
  document.querySelector('<');
} catch (x) {
  e = x;
}
console.log(Object.getPrototypeOf(e) === DOMException.prototype);
console.log(Object.getPrototypeOf(DOMException.prototype) === Error.prototype);
console.log(Object.getPrototypeOf(DOMException) === Error, Object.getPrototypeOf(SyntaxError) === Error);
console.log(Object.prototype.toString.call(e), DOMException.prototype.toString === Error.prototype.toString);
