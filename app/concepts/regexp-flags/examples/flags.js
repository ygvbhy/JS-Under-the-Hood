const re = /a/yusmig;
console.log(re.flags, re.source, re.dotAll, /a/.dotAll);
console.log(Object.hasOwn(re, 'dotAll'), typeof Object.getOwnPropertyDescriptor(RegExp.prototype, 'dotAll').get);
const getFlags = Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags').get;
console.log(getFlags.call({ sticky: true, global: true, dotAll: 1 }));
function make(flags) {
  try {
    return new RegExp('a', flags).flags;
  } catch (e) {
    return e.name;
  }
}
console.log(make('sm'), make('gg'), make('x'));
