function F(x) {
  this.x = x;
}
const arrow = () => {};
try {
  console.log(typeof Reflect.construct(arrow, []));
} catch (e) {
  console.log(e.constructor.name);
}
try {
  console.log(typeof Reflect.construct(F, [], arrow));
} catch (e) {
  console.log(e.constructor.name);
}
try {
  console.log(typeof Reflect.construct(F));
} catch (e) {
  console.log(e.constructor.name);
}
console.log(Reflect.construct(F, { length: 1, 0: 'a' }).x);
