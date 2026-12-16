var isEven = (x) => {
  console.log('filter ' + x);
  return x % 2 === 0;
};
var square = (x) => {
  console.log('map ' + x);
  return x * x;
};
var nums = [1, 2, 3, 4];
console.log(JSON.stringify(nums.filter(isEven).map(square)));
console.log('---');
console.log(JSON.stringify(nums.values().filter(isEven).map(square).toArray()));
