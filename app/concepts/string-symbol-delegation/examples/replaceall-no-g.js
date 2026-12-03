var re = /a/;
try { console.log('aa'.replaceAll(re, 'b')); } catch (e) { console.log(e.name); }
re[Symbol.match] = false;
console.log('aa'.replaceAll(re, 'b'));
