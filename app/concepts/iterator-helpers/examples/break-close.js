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
for (var x of naturals().map((v) => v * 10)) {
  console.log(x);
  if (x === 20) break;
}
console.log('---');
var unused = naturals().map((v) => v * 10);
console.log(JSON.stringify(unused.return()));
console.log(JSON.stringify(unused.next()));
