var plain = { next() { return { value: 1, done: false }; } };
console.log(typeof plain.map);
var wrapped = Iterator.from(plain);
console.log(wrapped === plain, typeof wrapped.map);
console.log(JSON.stringify(wrapped.take(2).toArray()));
var arrayIt = [1, 2].values();
console.log(typeof arrayIt.map, Iterator.from(arrayIt) === arrayIt);
console.log(arrayIt instanceof Iterator, plain instanceof Iterator);
