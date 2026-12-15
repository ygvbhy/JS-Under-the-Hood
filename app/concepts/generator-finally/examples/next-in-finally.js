function* task() {
  try {
    yield 1;
  } finally {
    var a = yield 'f1';
    console.log('a = ' + a);
    yield 'f2';
  }
}
var it = task();
it.next();
var r1 = it.return('x');
console.log(r1.value + ' ' + r1.done);
var r2 = it.next('V');
console.log(r2.value + ' ' + r2.done);
var r3 = it.next('W');
console.log(r3.value + ' ' + r3.done);
