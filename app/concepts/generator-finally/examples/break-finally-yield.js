function* task() {
  try {
    yield 1;
    yield 2;
  } finally {
    console.log('정리 시작');
    yield '정리 중';
    console.log('정리 끝');
  }
}
var it = task();
for (var v of it) {
  console.log('받음 ' + v);
  break;
}
console.log('루프 뒤');
var r = it.next();
console.log(r.value + ' ' + r.done);
