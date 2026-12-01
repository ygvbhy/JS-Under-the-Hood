let s = '';
const r = (s += 'a', true) || (s += 'b', false) && (s += 'c', true);
console.log(r, s);
