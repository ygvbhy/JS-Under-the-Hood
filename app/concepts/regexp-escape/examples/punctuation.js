function check(pattern, flags) {
  try {
    new RegExp(pattern, flags);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(RegExp.escape('[x] - y/z'));
console.log(check('\\-', ''), check('\\-', 'u'), check(RegExp.escape('-'), 'u'));
