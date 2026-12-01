let s = '';
const r1 = ((s += 'a', 1) + (s += 'b', 2)) * (s += 'c', 3);
let t = '';
const r2 = (t += 'a', 2) * ((t += 'b', 3) + (t += 'c', 4));
console.log(r1, s, r2, t);
