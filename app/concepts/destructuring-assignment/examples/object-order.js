var log = [];
function key(name) {
  log.push('key:' + name);
  return name;
}
function tgt(i) {
  log.push('tgt' + i);
  return {
    set v(value) {
      log.push('set' + i + '=' + value);
    },
  };
}
function def() {
  log.push('def');
  return 'D';
}
var source = {
  get a() {
    log.push('get:a');
    return undefined;
  },
  get b() {
    log.push('get:b');
    return 'B';
  },
};
({ [key('a')]: tgt(0).v = def(), b: tgt(1).v = def() } = source);
console.log(log.join(' '));
