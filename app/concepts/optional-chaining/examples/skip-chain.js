function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var calls = 0;
function key() {
  calls = calls + 1;
  return 'x';
}
var a = null;
var o = { x: { y: 1 } };
console.log(show(function () { return a?.[key()]; }), show(function () { return a?.b.c(key()); }), show(function () { return a?.b[key()].d; }), calls);
calls = 0;
console.log(show(function () { return a?.b + key(); }), calls);
calls = 0;
console.log(show(function () { return o?.[key()].y; }), calls);
