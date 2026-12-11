function G() {}
const d = Reflect.construct(Date, [0], G);
console.log(d instanceof Date, d instanceof G, typeof d.getTime);
console.log(Object.prototype.toString.call(d), Date.prototype.getTime.call(d));
const fake = Reflect.construct(G, [], Date);
console.log(fake instanceof Date, Object.prototype.toString.call(fake));
function H() {}
H.prototype = null;
const h = Reflect.construct(Date, [5], H);
console.log(Object.getPrototypeOf(h) === Date.prototype, h.getTime());
