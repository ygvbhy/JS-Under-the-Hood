var items = ['b', 10, 'a', 2, 10];
var o = Object.groupBy(items, (x) => x);
console.log(JSON.stringify(Object.keys(o)));
var m = Map.groupBy(items, (x) => x);
console.log(JSON.stringify([...m.keys()]));
console.log(JSON.stringify(o['10']), JSON.stringify(m.get(10)));
