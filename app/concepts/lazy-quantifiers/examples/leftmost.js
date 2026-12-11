const show = (m) => m.index + ' [' + m[0] + ']';
console.log(show(/a+?b/.exec('aaab')));
console.log(show(/a*/.exec('baaa')), show(/a+/.exec('baaa')));
console.log(show(/a+?/.exec('xaaay')), show(/a??a/.exec('xaaay')));
