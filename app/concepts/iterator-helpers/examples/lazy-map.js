function counter(limit) {
  var n = 0;
  return Object.setPrototypeOf({
    next() {
      n++;
      console.log('next ' + n);
      return n <= limit ? { value: n, done: false } : { value: undefined, done: true };
    },
  }, Iterator.prototype);
}
var tens = counter(3).map((x) => {
  console.log('map ' + x);
  return x * 10;
});
console.log('map을 부른 뒤');
console.log(JSON.stringify(tens.next()));
console.log(JSON.stringify(tens.next()));
