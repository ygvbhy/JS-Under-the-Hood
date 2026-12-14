const nested = [1, [2, [3]]];
console.log(nested.join(), nested.join('-'));
console.log('[' + [[]].toString() + ']', [{}].join());
