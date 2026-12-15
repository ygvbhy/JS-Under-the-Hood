function add(a, b) { return a + b; }
var addOne = add.bind(null, 1);
console.log(Math.max.toString());
Object.defineProperty(Math.max, 'name', { value: 'biggest' });
console.log(Math.max.name);
console.log(Math.max.toString());
console.log(addOne.name);
console.log(addOne.toString());
