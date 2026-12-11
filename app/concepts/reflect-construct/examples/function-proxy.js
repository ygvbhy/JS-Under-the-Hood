function add1(x) {
  return x + 1;
}
const p = new Proxy(add1, {
  apply(target, thisArg, args) {
    return Reflect.apply(target, thisArg, args) * 2;
  },
  construct(target, args, newTarget) {
    return { arg: args[0], nt: newTarget };
  },
});
console.log(p(3), p.call(null, 4), typeof p);
const o = new p(1);
console.log(o.arg, o.nt === p, o instanceof add1);
function G() {}
const r = Reflect.construct(p, [7], G);
console.log(r.arg, r.nt === G);
