class Box {
  #secret() {
    return 'hidden';
  }
  reveal() {
    try {
      return this.#secret();
    } catch (e) {
      return e.name;
    }
  }
  overwrite() {
    try {
      this.#secret = function () {
        return 'changed';
      };
    } catch (e) {
      return e.name;
    }
  }
}
const b = new Box();
console.log(b.reveal(), Object.create(Box.prototype).reveal());
console.log(b.overwrite(), b.reveal());
