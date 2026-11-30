function run(f) {
  try {
    return f();
  } catch (e) {
    return e.name;
  }
}
const args = (function () {
  return arguments;
})();
const rows = [
  ['[]', []],
  ['Object.create(Array.prototype)', Object.create(Array.prototype)],
  ['Array.prototype', Array.prototype],
  ["{ [Symbol.toStringTag]: 'Array' }", { [Symbol.toStringTag]: 'Array' }],
  ['arguments', args],
  ['null', null],
];
for (let i = 0; i < rows.length; i++) {
  const label = rows[i][0];
  const x = rows[i][1];
  console.log(
    JSON.stringify([
      label,
      typeof x,
      run(() => x instanceof Array),
      Array.isArray(x),
      Object.prototype.toString.call(x),
      run(() => x.constructor === Array),
    ]),
  );
}
