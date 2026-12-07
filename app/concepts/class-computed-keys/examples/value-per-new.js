var n = 0;
function next() { n++; return n; }
class P {
  ['id' + n] = next();
  b = next();
}
var p1 = new P();
var p2 = new P();
console.log(JSON.stringify(Object.keys(p1)), JSON.stringify(Object.keys(p2)));
console.log(p1.id0, p1.b, p2.id0, p2.b);
