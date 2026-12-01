let s = '';
const o = { k: 0 };
(s += 'a', o).k = (s += 'b', 1);
console.log(s, o.k);
