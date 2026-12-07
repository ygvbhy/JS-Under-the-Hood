var adds = 0;
class Count extends Set {
  constructor(items) {
    super(items);
    this.count = 0;
  }
  add(v) {
    adds = adds + 1;
    this.count = this.count + 1;
    return super.add(v);
  }
}
var c = new Count([1, 2]);
console.log(adds, c.count, c.size);
c.add(3);
console.log(adds, c.count, c.size);
var fieldCalls = 0;
class FieldAdd extends Set {
  add = function (v) {
    fieldCalls = fieldCalls + 1;
    return Set.prototype.add.call(this, v);
  };
}
var f = new FieldAdd([1]);
console.log(fieldCalls, f.size);
