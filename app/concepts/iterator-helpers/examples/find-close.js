function naturals() {
  var n = 0;
  return Object.setPrototypeOf({
    next() {
      n++;
      console.log('next ' + n);
      return { value: n, done: false };
    },
    return() {
      console.log('return');
      return { done: true };
    },
  }, Iterator.prototype);
}
var lazy = naturals().filter((x) => x % 3 === 0);
console.log('filter를 부른 뒤');
console.log(lazy.find((x) => x > 4));
