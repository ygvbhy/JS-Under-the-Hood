const show = (m) => (m === null ? 'null' : m[0] + ' ' + m[1]);
console.log(show(/(a+)ab/.exec('aaab')));
console.log(show(/(\d+)\d/.exec('12345')));
