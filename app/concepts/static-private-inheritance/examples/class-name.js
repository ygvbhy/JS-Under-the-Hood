class Counter {
  static #count = 0;
  static inc() {
    return ++Counter.#count;
  }
}
class Sub extends Counter {}
console.log(Counter.inc(), Sub.inc(), Counter.inc());
