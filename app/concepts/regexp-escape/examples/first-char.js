const twice = '(a)\\1';
console.log(new RegExp(twice + '0').test('aa0'));
console.log(new RegExp(twice + RegExp.escape('0')).test('aa0'));
console.log(RegExp.escape('10'), RegExp.escape('ab'), RegExp.escape('_a'), RegExp.escape('한a'));
