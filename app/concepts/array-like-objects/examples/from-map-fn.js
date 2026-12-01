console.log(JSON.stringify(Array.from({ length: 3 }, (v, i) => i * 2)));
console.log(JSON.stringify(Array(3).map((v, i) => i * 2)));
console.log(JSON.stringify(Array.from({ length: 2 }, (v) => typeof v)));
