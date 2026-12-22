const text = '한글 한글날 옛한글 (한글) 한글은 한글2 한글_a';
console.log(text.replace(/\b한글\b/g, '#'));
console.log(text.replace(/(?<![\p{L}\p{M}\p{N}_])한글(?![\p{L}\p{M}\p{N}_])/gu, '#'));
