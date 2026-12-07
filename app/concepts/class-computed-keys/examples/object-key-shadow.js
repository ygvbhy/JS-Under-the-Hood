var count = 0;
var k = { toString: function () { count++; return 'm'; } };
class H {
  m = 'field';
  [k]() { return 'method'; }
}
console.log(count);
var h1 = new H();
var h2 = new H();
console.log(count, typeof H.prototype.m);
console.log(typeof h1.m, h1.hasOwnProperty('m'));
