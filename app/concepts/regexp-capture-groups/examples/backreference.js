const twice = /(\w)\1/;
console.log(twice.test('aa'), twice.test('ab'), twice.exec('xyzzy')[0]);
const m = /(a)?b\1c/.exec('bc');
console.log(m[0], m[1] === undefined);
