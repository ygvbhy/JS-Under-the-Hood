const word = 'abc';
console.log(JSON.stringify(Array.prototype.map.call(word, (c) => c + c)));
console.log(Array.prototype.join.call(word, '-'), Array.prototype.indexOf.call(word, 'bc'), word.indexOf('bc'));
try { Array.prototype.push.call(word, 'd'); } catch (e) { console.log(e.name); }
try { Array.prototype.reverse.call(word); } catch (e) { console.log(e.name); }
console.log(word);
