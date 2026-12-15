var greet = function () { return 'hi'; };
var key = 'c';
var obj = {
  [key + 'k']() { return 1; },
  get size() { return 2; },
};
var sizeGetter = Object.getOwnPropertyDescriptor(obj, 'size').get;
console.log(greet.name);
console.log(JSON.stringify(greet.toString()));
console.log(obj.ck.name);
console.log(JSON.stringify(obj.ck.toString()));
console.log(sizeGetter.name);
console.log(JSON.stringify(sizeGetter.toString()));
