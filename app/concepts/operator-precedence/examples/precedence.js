let s = '';
const r = (s += 'a', 1) + (s += 'b', 2) * (s += 'c', 3);
console.log(r, s);
