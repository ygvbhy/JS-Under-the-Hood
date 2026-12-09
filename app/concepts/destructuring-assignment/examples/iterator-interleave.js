var log = [];
function tgt(i) {
  log.push('tgt' + i);
  return {
    set v(value) {
      log.push('set' + i + '=' + value);
    },
  };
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
[tgt(0).v, tgt(1).v] = src();
console.log(log.join(' '));
