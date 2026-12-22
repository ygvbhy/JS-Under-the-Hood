const typed = new RegExp('\bcat\b');
const escaped = new RegExp('\\bcat\\b');
console.log(typed.test('a cat'), typed.test('\x08cat\x08'), escaped.test('a cat'));
console.log(/[\b]/.test('a cat'), /[\b]/.test('b'), /[\b]/.test('\x08'));
