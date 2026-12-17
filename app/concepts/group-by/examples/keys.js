var items = [-0, 0, 1, '1', NaN, NaN];
var o = Object.groupBy(items, (x) => x);
console.log(JSON.stringify(Object.keys(o)));
console.log(o['0'].length, o['1'].length, o.NaN.length);
var m = Map.groupBy(items, (x) => x);
console.log(m.size, JSON.stringify([...m.keys()].map((k) => typeof k)));
console.log(Object.is([...m.keys()][0], -0), Object.is(m.get(0)[0], -0));
