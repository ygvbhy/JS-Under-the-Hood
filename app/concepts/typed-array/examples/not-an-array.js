var v = new Uint8Array(2);
v[1] = 255;
console.log(Array.isArray(v), typeof v.push, v.length);
var doubled = v.map(function (x) { return x * 200; });
console.log(doubled.join(','), doubled instanceof Uint8Array);
var plain = Array.prototype.map.call(v, function (x) { return x * 200; });
console.log(plain.join(','), Array.isArray(plain));
