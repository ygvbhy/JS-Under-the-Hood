var log = [];
function* inner() {
  try {
    var a = yield 'i1';
    log.push('got ' + a);
    yield 'i2';
  } catch (e) {
    log.push('caught ' + e);
    yield 'rec';
  } finally {
    log.push('fin');
  }
  return 'ret';
}
function* outer() {
  var r = yield* inner();
  log.push('r=' + r);
  yield 'o';
}
var g = outer();
var results = [g.next('ignored'), g.next('X'), g.throw('E'), g.next(), g.next()];
console.log(JSON.stringify(results.map(function (res) {
  return res.done ? 'done' : res.value;
})));
console.log(log.join(' | '));
