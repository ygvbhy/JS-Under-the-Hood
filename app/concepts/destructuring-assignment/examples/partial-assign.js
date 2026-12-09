var x = 'old x';
var y = 'old y';
try {
  [x, null.z, y] = [1, 2, 3];
} catch (e) {
  console.log(e.name);
}
console.log(x, y);
