function* task() {
  try {
    yield 1;
  } finally {
    yield 'f1';
    console.log('f1 뒤');
    yield 'f2';
  }
}
var it = task();
it.next();
var r1 = it.return('x');
console.log(r1.value + ' ' + r1.done);
var r2 = it.return('y');
console.log(r2.value + ' ' + r2.done);
var r3 = it.next();
console.log(r3.value + ' ' + r3.done);
