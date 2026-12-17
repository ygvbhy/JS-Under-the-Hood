class TagMap extends Map {}
var m = TagMap.groupBy([1, 2, 3], (n) => (n % 2 ? 'odd' : 'even'));
console.log(TagMap.groupBy === Map.groupBy);
console.log(m instanceof TagMap, m instanceof Map);
console.log(Object.getPrototypeOf(m) === Map.prototype);
console.log(JSON.stringify([...m]));
