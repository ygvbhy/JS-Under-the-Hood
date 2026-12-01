const sparse = { 1: 'b', length: 3 };
const mapped = Array.prototype.map.call(sparse, (s) => s.toUpperCase());
console.log(JSON.stringify(mapped), 0 in mapped);
const copied = Array.from(sparse);
console.log(JSON.stringify(copied), 0 in copied);
console.log(1 in Array(3), 1 in Array.from({ length: 3 }));
