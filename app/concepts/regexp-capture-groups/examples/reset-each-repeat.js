const m = /(?:(a)|(b))+/.exec('ab');
console.log(m[0], m[1] === undefined, m[2]);
const n = /(?:(a)|b)+/.exec('ab');
console.log(n[0], n[1] === undefined);
