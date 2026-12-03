var all = document.all;
console.log((all ?? 'nullish') === all, all?.length);
console.log((all || 'fallback') === all, (all && 'and') === all);
function pick(value = 'default') { return value === all; }
console.log(pick(all));
