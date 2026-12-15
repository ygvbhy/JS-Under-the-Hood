var sum = new Function('a', 'b', 'return a + b');
console.log(JSON.stringify(sum.toString()));
console.log(sum.name);
console.log(sum(1, 2));
