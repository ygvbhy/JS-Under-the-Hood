function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var a = null;
var o = { x: { y: 1 } };
console.log(show(function () { return a?.b.c; }), show(function () { return (a?.b).c; }), show(function () { return (a?.b)?.c; }));
console.log(show(function () { return o?.x.y; }), show(function () { return (o?.x).y; }));
