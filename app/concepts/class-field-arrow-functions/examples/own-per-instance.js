class Counter {
  count = 0;
  inc = () => ++this.count;
  dec() {
    return --this.count;
  }
}
const a = new Counter();
const b = new Counter();
console.log(Object.hasOwn(a, 'inc'), Object.hasOwn(Counter.prototype, 'inc'), Object.hasOwn(a, 'dec'), Object.hasOwn(Counter.prototype, 'dec'));
console.log(a.inc === b.inc, a.dec === b.dec);
a.inc();
a.inc();
b.inc();
console.log(a.count, b.count, JSON.stringify(Object.keys(a)));
