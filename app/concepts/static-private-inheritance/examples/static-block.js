let log = '';
function mark(name) {
  log = log === '' ? name : log + ',' + name;
  return name;
}
class Config {
  static a = mark('a');
  static {
    mark('block ' + (this === Config));
  }
  static b = mark('b');
}
mark('after');
class Sub extends Config {}
console.log(log);
console.log(Config.a, Config.b, Object.hasOwn(Sub, 'a'), Sub.a);
