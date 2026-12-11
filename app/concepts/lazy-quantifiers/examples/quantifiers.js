const s = 'aaaa';
console.log(/a{2}/.exec(s)[0], /a{1,3}/.exec(s)[0], /a{2,}/.exec(s)[0]);
console.log(/a{1,3}?/.exec(s)[0], /a{2,}?/.exec(s)[0], '[' + /a*?/.exec(s)[0] + ']');
