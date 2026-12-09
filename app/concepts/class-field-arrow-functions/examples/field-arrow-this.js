class Counter {
  count = 0;
  self = this;
  inc = () => {
    this.count += 1;
    return this.count;
  };
  peek() {
    return this;
  }
}
const c = new Counter();
const inc = c.inc;
const peek = c.peek;
console.log(inc(), inc(), c.count);
console.log(c.self === c, c.peek() === c, peek() === undefined);
