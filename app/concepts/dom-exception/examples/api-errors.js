function info(f) {
  try {
    f();
  } catch (e) {
    return e.name + ' ' + e.code + ' ' + (e instanceof DOMException);
  }
}
console.log(info(function () { document.querySelector('<'); }));
console.log(info(function () { document.createElement('1a'); }));
console.log(info(function () { document.body.append(document.documentElement); }));
console.log(info(function () { document.querySelector(); }));
console.log(info(function () { document.querySelectorAll('<'); }), info(function () { document.body.matches('<'); }));
new Response('<').json().catch(function (x) { console.log(x.name, x instanceof SyntaxError, x instanceof DOMException); });
