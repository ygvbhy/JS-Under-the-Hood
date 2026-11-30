const tag = (value) => Object.prototype.toString.call(value);
console.log(tag(null), tag(undefined), tag(1), tag('a'));
(function () {
  console.log(tag(arguments), tag(function () {}), tag(new Error('x')));
})();
console.log(tag(Array.prototype), tag(Number.prototype), tag(Date.prototype));
const pretender = { [Symbol.toStringTag]: 'Array' };
const list = [];
list[Symbol.toStringTag] = 'List';
console.log(tag(pretender), Array.isArray(pretender), tag(list), Array.isArray(list));
