var a = new Set([1, 2, 3]);
console.log(JSON.stringify([...a.intersection(new Set([3, 2]))]));
console.log(JSON.stringify([...a.intersection(new Set([3, 2, 9, 8]))]));
console.log(JSON.stringify([...a.difference(new Set([3]))]), JSON.stringify([...a.difference(new Set([3, 9, 8, 7]))]));
console.log(JSON.stringify([...new Set([3, 1]).union(new Set([2, 1, 0]))]));
