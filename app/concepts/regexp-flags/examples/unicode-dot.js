const smile = '😀';
console.log(smile.length, /^.$/.test(smile), /^.$/u.test(smile));
console.log(/^..$/.test(smile), /^..$/u.test(smile));
console.log(smile.match(/./)[0].length, smile.match(/./u)[0].length);
console.log(/^.$/.test('가'), /^.$/u.test('가'));
const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}';
console.log(/^.$/u.test(family), family.match(/./gu).length);
