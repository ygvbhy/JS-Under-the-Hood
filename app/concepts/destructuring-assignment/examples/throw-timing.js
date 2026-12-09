var log = [];
function key() {
  log.push('key');
  return 'z';
}
function src() {
  log.push('src');
  var n = 0;
  return {
    [Symbol.iterator]() {
      return {
        next() {
          n += 1;
          log.push('next');
          return { value: n, done: n > 2 };
        },
        return() {
          log.push('return');
          return {};
        },
      };
    },
  };
}
var x = 'old';
try {
  [x, null[key()]] = src();
} catch (e) {
  log.push(e.name);
}
console.log(log.join(' '));
console.log(x);
