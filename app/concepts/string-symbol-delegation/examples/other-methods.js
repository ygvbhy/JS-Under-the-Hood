var custom = {
  [Symbol.split](str, limit) { return ['split', str, limit]; },
  [Symbol.search](str) { return 42; },
  [Symbol.match](str) { return 'match:' + str; },
};
console.log(JSON.stringify('a-b'.split(custom, 2)));
console.log('abc'.search(custom), 'abc'.match(custom));
