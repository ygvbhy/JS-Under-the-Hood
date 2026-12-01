let s = '';
const v = (s += 'a', s += 'b', 3);
console.log(v, '[' + s + ']');
