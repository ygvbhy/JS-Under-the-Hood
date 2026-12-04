var e = new DOMException('m', 'SyntaxError');
Object.defineProperty(e, 'name', { value: 'X' });
console.log(e.name, String(e), e.code);
class MyError extends DOMException {
  constructor(m) {
    super(m);
    this.name = 'MyError';
  }
}
try {
  new MyError('m');
  console.log('no error');
} catch (x) {
  console.log(x.name);
}
class OkError extends DOMException {
  constructor(m) {
    super(m, 'OkError');
  }
}
var ok = new OkError('m');
console.log(ok.name, ok.code, ok instanceof DOMException, String(ok));
