const m = /(a)|(b)/.exec('b');
console.log(m.length, m[1] === undefined, m[2], 1 in m);
const q = /(x)?y/.exec('y');
console.log(q.length, q[1] === undefined);
