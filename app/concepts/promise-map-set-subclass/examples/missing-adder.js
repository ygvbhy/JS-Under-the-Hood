class NoAdd extends Set {}
NoAdd.prototype.add = undefined;
try {
  new NoAdd([1]);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
console.log(new NoAdd().size, new NoAdd(null).size);
try {
  new NoAdd([]);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
