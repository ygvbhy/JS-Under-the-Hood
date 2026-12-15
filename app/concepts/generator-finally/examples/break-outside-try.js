function* task() {
  yield 0;
  try {
    yield 1;
  } finally {
    console.log('정리 시작');
    yield '정리 중';
  }
}
var it = task();
for (var v of it) {
  console.log('받음 ' + v);
  break;
}
var r = it.next();
console.log(r.value + ' ' + r.done);
