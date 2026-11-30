class Counter {
  static #count = 0;
  static inc() {
    return ++this.#count;
  }
  static self() {
    return this;
  }
}
class Sub extends Counter {}
console.log(Counter.inc(), Object.getPrototypeOf(Sub) === Counter, Sub.self() === Sub);
try {
  console.log(Sub.inc());
} catch (e) {
  console.log(e.name);
}
console.log(Counter.inc());
