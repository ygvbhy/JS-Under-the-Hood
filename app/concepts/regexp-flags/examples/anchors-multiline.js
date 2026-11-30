const text = 'a\nb';
console.log(/^b/.test(text), /^b/m.test(text), /a$/.test(text), /a$/m.test(text));
console.log(/a.b/m.test(text), /a$/.test('a\n'), /^b/m.test('a\u2028b'));
console.log(JSON.stringify('a\nb\nc'.match(/^./gm)));
