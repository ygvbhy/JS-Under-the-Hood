function* withReturn() {
  try {
    yield 1;
  } finally {
    return '덮음';
  }
}
var a = withReturn();
a.next();
var r1 = a.return('x');
console.log(r1.value + ' ' + r1.done);
function* withThrow() {
  try {
    yield 1;
  } finally {
    throw '정리 실패';
  }
}
var b = withThrow();
b.next();
try {
  b.return('x');
  console.log('돌아옴');
} catch (e) {
  console.log('잡음: ' + e);
}
var r2 = b.next();
console.log(r2.value + ' ' + r2.done);
