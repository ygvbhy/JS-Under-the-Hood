var log = [];
function key(n) { log.push('key' + n); return 'k' + n; }
function val(n) { log.push('val' + n); return n; }
class C {
  static [key(1)] = val(1);
  static { log.push('block'); }
  static [key(2)] = val(2);
  get [key(3)]() { return 'g'; }
}
console.log(JSON.stringify(log));
log = [];
var c = new C();
console.log(c.k3, c.k3, log.length);
