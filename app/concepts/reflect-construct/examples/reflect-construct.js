function F() {
  this.by = new.target ? new.target.name : 'none';
  this.early = typeof this.hello;
}
function G() {
  console.log('G body');
}
G.prototype.hello = function () {
  return 'hello';
};
const a = Reflect.construct(F, []);
const b = Reflect.construct(F, [], G);
console.log(a.by, b.by, b.early);
console.log(a instanceof F, b instanceof F, b instanceof G);
console.log(b.hello());
