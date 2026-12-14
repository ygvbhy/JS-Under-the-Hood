const parts = [null, undefined, 1];
console.log(parts.join(), String(null), String(undefined));
console.log('[' + [null].toString() + ']', '[' + [undefined, null, 0, false].join('-') + ']');
