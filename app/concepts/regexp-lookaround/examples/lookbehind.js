const text = 'a1 b2 a3';
console.log(String(text.match(/(?<=a)\d/g)), String(text.match(/(?<!a)\d/g)));
console.log(String('xbc'.match(/(?<=a)b/)), String('ab'.match(/(?<!a)b/)));
