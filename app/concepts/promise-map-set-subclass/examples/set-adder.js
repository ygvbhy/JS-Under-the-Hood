var calls = [];
class LogSet extends Set {
  add(v) {
    calls.push('add ' + v);
    return super.add(v);
  }
}
var s = new LogSet([1, 2, 2]);
console.log(calls.length + ':' + calls.join(','));
console.log(s.size, s instanceof LogSet);
calls = [];
class LogMap extends Map {
  set(k, v) {
    calls.push('set ' + k);
    return super.set(k, v);
  }
}
var m = new LogMap([['a', 1], ['b', 2]]);
console.log(calls.length + ':' + calls.join(','), m.size);
