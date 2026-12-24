const word = 'a.b';
const escaped = RegExp.escape(word);
console.log(new RegExp(word).test('axb'), new RegExp(escaped).test('axb'));
console.log(escaped, new RegExp(escaped).test('a.b'));
