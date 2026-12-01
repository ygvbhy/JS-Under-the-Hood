const al = { 0: 'a', 1: 'b', length: 2 };
console.log(typeof al.map, Array.isArray(al));
const upper = Array.prototype.map.call(al, (s) => s.toUpperCase());
console.log(JSON.stringify(upper), Array.isArray(upper));
const copy = Array.from(al);
console.log(JSON.stringify(copy), Array.isArray(copy));
