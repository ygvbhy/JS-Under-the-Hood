var e;
try {
  document.querySelector('<');
} catch (x) {
  e = x;
}
var fake = Object.create(DOMException.prototype);
console.log(Error.isError(e), e instanceof DOMException);
console.log(Error.isError(fake), fake instanceof DOMException);
console.log(Error.isError(new SyntaxError('<')), Error.isError({ name: 'SyntaxError', message: '<' }));
