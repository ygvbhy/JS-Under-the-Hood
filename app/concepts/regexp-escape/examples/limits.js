function tryEscape(value) {
  try {
    return RegExp.escape(value);
  } catch (e) {
    return e.name;
  }
}
console.log(tryEscape('5'), tryEscape(5), tryEscape(null));
const once = tryEscape('.');
const again = tryEscape(once);
console.log(once, again, new RegExp(again).test('.'), new RegExp(again).test('\\.'));
console.log('x'.replace('x', tryEscape('$&')));
