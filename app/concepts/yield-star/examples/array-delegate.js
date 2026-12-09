var it = [1, 2, 3][Symbol.iterator]();
console.log(typeof it.throw + ' ' + typeof it.return);
function* outer() {
  try {
    yield* [1, 2, 3];
  } catch (e) {
    console.log('caught ' + e.name + ' ' + (e.message === 'boom'));
  }
}
var g = outer();
g.next();
console.log(g.throw(new Error('boom')).done);
var g2 = outer();
g2.next();
console.log(JSON.stringify(g2.return('x')));
