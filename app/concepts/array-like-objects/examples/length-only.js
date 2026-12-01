const noLength = { 0: 'a', 1: 'b' };
const textLength = { 0: 'a', 1: 'b', 2: 'c', length: '2' };
const extraKey = { 0: 'a', 1: 'b', 5: 'f', length: 2 };
console.log(JSON.stringify(Array.prototype.slice.call(noLength)));
console.log(JSON.stringify(Array.prototype.slice.call(textLength)));
console.log(JSON.stringify(Array.prototype.slice.call(extraKey)));
