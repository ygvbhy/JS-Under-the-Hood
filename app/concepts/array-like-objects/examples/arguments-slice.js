function list() {
  const args = Array.prototype.slice.call(arguments);
  return JSON.stringify(args) + ' ' + Array.isArray(args) + ' ' + Array.isArray(arguments);
}
console.log(list('a', 'b'));
