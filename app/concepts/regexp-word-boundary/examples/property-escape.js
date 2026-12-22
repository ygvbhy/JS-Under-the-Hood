const text = 'p{L} 한글_1';
console.log(String(text.match(/\p{L}+/u)), String(text.match(/\p{L}+/gu)));
console.log(String(text.match(/\p{L}/)), /\p{L}/.test('한글'));
