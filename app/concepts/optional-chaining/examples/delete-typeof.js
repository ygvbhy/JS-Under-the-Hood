function show(f) {
  try {
    return String(f());
  } catch (e) {
    return e.name;
  }
}
var a = null;
var p = { k: 1 };
console.log(delete a?.b, delete p?.k, 'k' in p);
console.log(show(function () { return notDeclared?.x; }), show(function () { return typeof notDeclared?.x; }), typeof notDeclared);
