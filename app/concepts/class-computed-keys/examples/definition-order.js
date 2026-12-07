var log = [];
function key(n) { log.push('key' + n); return 'k' + n; }
function val(n) { log.push('val' + n); return n; }
class C {
  [key(1)] = val(1);
  [key(2)]() {}
  static [key(3)] = val(3);
  [key(4)] = val(4);
}
console.log(JSON.stringify(log));
log = [];
var a = new C();
var b = new C();
console.log(JSON.stringify(log));
console.log(JSON.stringify(Object.keys(a)), JSON.stringify(Object.getOwnPropertyNames(C.prototype)), JSON.stringify(Object.keys(C)));
