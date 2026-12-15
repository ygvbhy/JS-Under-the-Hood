function* task() {
  try {
    yield 'a';
    yield 'b';
  } finally {
    console.log('정리 시작');
    yield 'z';
    console.log('정리 끝');
  }
}
var it = task();
var [first] = it;
console.log('받음 ' + first);
var r = it.next();
console.log(r.value + ' ' + r.done);
function* one() {
  try {
    yield 1;
  } finally {
    console.log('one 정리');
  }
}
function watch(g) {
  g.return = function () {
    console.log('return 불림');
    return {};
  };
  return g;
}
var [p, q] = watch(one());
console.log(p + ' ' + q);
var [s] = watch(one());
console.log('s = ' + s);
