class Even {
  static [Symbol.hasInstance](value) {
    return value % 2 === 0;
  }
}
console.log(2 instanceof Even, 3 instanceof Even, new Even() instanceof Even);
class Truthy {
  static [Symbol.hasInstance]() {
    return 'yes';
  }
}
console.log({} instanceof Truthy, null instanceof Truthy);
const one = { [Symbol.hasInstance]: (value) => value === 1 };
console.log(1 instanceof one, 2 instanceof one, typeof one);
