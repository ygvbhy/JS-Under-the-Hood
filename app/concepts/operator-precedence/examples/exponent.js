let s = '';
const r = (s += 'a', 2) ** (s += 'b', 3) ** (s += 'c', 2);
console.log(r, s);
console.log((2 ** 3) ** 2, 10 - 4 - 3, 10 - (4 - 3));
