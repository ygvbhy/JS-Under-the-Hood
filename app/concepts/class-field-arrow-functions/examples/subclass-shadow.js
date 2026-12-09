class Base {
  greet = () => 'base field';
  hello() {
    return 'base method';
  }
}
class Child extends Base {
  greet() {
    return 'child method';
  }
  hello() {
    return 'child+' + super.hello();
  }
  check() {
    return typeof super.greet;
  }
}
const k = new Child();
console.log(k.greet(), k.hello(), k.check());
console.log(Object.hasOwn(k, 'greet'), Child.prototype.greet.call(k));
class Child2 extends Base {
  greet = () => 'child field';
}
console.log(new Child2().greet());
