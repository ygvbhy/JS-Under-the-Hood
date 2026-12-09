var log = [];
function* inner() {
  try {
    yield 'i1';
    yield 'i2';
  } finally {
    log.push('inner fin');
  }
}
function* outer() {
  try {
    yield* inner();
    log.push('after');
  } finally {
    log.push('outer fin');
  }
}
var g = outer();
g.next();
console.log(JSON.stringify(g.return('x')));
console.log(log.join(' | '));
var it = {
  [Symbol.iterator]() {
    return this;
  },
  next() {
    return { value: 'v', done: false };
  },
  return(v) {
    console.log('return(' + v + ')');
    return { value: 'R', done: true };
  },
};
function* outer2() {
  yield* it;
}
var g2 = outer2();
g2.next();
console.log(JSON.stringify(g2.return('x')));
