var re = /b/;
console.log(typeof RegExp.prototype[Symbol.replace], 'abc'.replace(re, 'z'));
re[Symbol.replace] = function (str, rep) { return 'own'; };
console.log('abc'.replace(re, 'z'));
re[Symbol.replace] = undefined;
console.log('abc'.replace(re, 'z'), 'a/b/c'.replace(re, 'z'));
