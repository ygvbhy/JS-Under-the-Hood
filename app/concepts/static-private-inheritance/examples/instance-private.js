class Base {
  #id = 7;
  getId() {
    return this.#id;
  }
}
class Child extends Base {}
const c = new Child();
const fake = Object.create(Child.prototype);
const heir = Object.create(c);
function tryGet(o) {
  try {
    return o.getId();
  } catch (e) {
    return e.name;
  }
}
console.log(c.getId(), fake instanceof Child);
console.log(tryGet(fake), tryGet(heir));
