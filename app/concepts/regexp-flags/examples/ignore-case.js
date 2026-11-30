console.log(/abc/.test('ABC'), /abc/i.test('ABC'), /ABC/i.test('abc'), /\u00E9/i.test('\u00C9'));
console.log(/k/i.test('\u212A'), /k/iu.test('\u212A'), '\u212A'.toLowerCase(), '\u212A'.toUpperCase() === '\u212A');
console.log(/s/i.test('\u017F'), /s/iu.test('\u017F'), '\u017F'.toUpperCase());
console.log(/ß/i.test('SS'), /ß/iu.test('SS'), 'ß'.toUpperCase());
