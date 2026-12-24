const part = RegExp.escape('ab');
const bare = new RegExp('^' + part + '+$');
const grouped = new RegExp('^(?:' + part + ')+$');
console.log(bare.test('abab'), bare.test('abb'));
console.log(grouped.test('abab'), grouped.test('abb'));
