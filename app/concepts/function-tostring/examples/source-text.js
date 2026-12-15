function add(a /* 첫째 */, b) {
  return a + b; // 합
}
var square = /* 앞 */ function (x) { return x * x; } /* 뒤 */;
console.log(JSON.stringify(add.toString()));
console.log(JSON.stringify(square.toString()));
