function* task() {
  try {
    yield 1;
  } finally {
    console.log('정리 시작');
    yield '정리 중';
    console.log('정리 끝');
  }
}
var it = task();
it.next();
var r1 = it.return('중단');
console.log(r1.value + ' ' + r1.done);
var r2 = it.next();
console.log(r2.value + ' ' + r2.done);
var r3 = it.next();
console.log(r3.value + ' ' + r3.done);
