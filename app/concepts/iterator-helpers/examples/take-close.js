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
var firstTwo = naturals().take(2);
console.log(JSON.stringify(firstTwo.next()));
console.log(JSON.stringify(firstTwo.next()));
console.log('두 값을 받은 뒤');
console.log(JSON.stringify(firstTwo.next()));
console.log(JSON.stringify(firstTwo.next()));
console.log(JSON.stringify(naturals().take(2).toArray()));
