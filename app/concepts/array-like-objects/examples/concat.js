const al = { 0: 'a', 1: 'b', length: 2 };
const joined = ['x'].concat(al, ['y']);
console.log(joined.length, joined[1] === al, joined[2]);
const self = Array.prototype.concat.call(al, ['y']);
console.log(self.length, self[0] === al);
