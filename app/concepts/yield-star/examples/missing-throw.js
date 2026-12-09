var log = [];
var it = {
  [Symbol.iterator]() {
    return this;
  },
  next() {
    return { value: 'v', done: false };
  },
  return() {
    log.push('closed');
    return { done: true };
  },
};
function* outer() {
  try {
    yield* it;
  } catch (e) {
    log.push('outer caught ' + e.name + ' ' + (e.message === 'boom'));
  }
}
var g = outer();
g.next();
g.throw(new Error('boom'));
console.log(log.join(' | '));
