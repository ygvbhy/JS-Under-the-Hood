console.log('a' instanceof String, Object('a') instanceof String, 1 instanceof Number);
function check(f) {
  try {
    return f();
  } catch (e) {
    return e.name;
  }
}
console.log(check(() => ({}) instanceof 1), check(() => ({}) instanceof {}));
console.log(check(() => ({}) instanceof (() => {})), check(() => ({}) instanceof function () {}), check(() => 1 instanceof (() => {})));
