const text = 'a\nb';
console.log(/a.b/.test(text), /a.b/s.test(text));
console.log(/a.b/.test('a\rb'), /a.b/.test('a\u2028b'), /a.b/.test('a\u2029b'));
console.log(/a.b/.test('a\u0085b'), /a.b/.test('a\tb'));
