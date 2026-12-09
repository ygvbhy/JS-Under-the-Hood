var log;
function* inner() {
  try {
    var a = yield 'i1';
    log.push('got ' + a);
    yield 'i2';
  } catch (e) {
    log.push('caught ' + e);
  } finally {
    log.push('fin');
  }
}
function* viaStar() {
  try {
    yield* inner();
  } catch (e) {
    log.push('outer caught ' + e);
  }
}
function* viaFor() {
  try {
    for (var v of inner()) {
      yield v;
    }
  } catch (e) {
    log.push('outer caught ' + e);
  }
}
function run(label, outer) {
  log = [];
  var g = outer();
  g.next();
  g.next('X');
  g.throw('E');
  console.log(label + ': ' + log.join(' | '));
}
run('yield*', viaStar);
run('for...of', viaFor);
