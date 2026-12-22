const text = 'cat 한글 공부';
console.log(/\bcat\b/.test(text), /\b한글\b/.test(text), /\b한글\b/u.test(text));
console.log(String('한글 a1_-é'.match(/\w/g)));
