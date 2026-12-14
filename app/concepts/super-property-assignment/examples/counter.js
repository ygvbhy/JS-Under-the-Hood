class Counter {}
Counter.prototype.count = 0;
class Clicks extends Counter {
  click() {
    super.count += 1;
    return this.count;
  }
}
const c = new Clicks();
console.log(c.click(), c.click(), Counter.prototype.count);
