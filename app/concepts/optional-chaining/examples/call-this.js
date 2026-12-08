function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var q = {
  fn() {
    return this === q;
  },
};
console.log(q.fn?.(), q?.fn(), (q?.fn)(), (0, q.fn)?.());
var g = 5;
var box = { m: undefined };
console.log(show(function () { return g?.(); }), show(function () { return ''?.length; }), show(function () { return box.m?.(); }));
