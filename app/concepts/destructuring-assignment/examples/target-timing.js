var arr = ['a', 'b', 'c'];
var i = 0;
[arr[i++], arr[i++]] = ['X', 'Y'];
console.log(JSON.stringify(arr), i);
var list = ['p', 'q'];
var k = 0;
[k, list[k]] = [1, 'Z'];
console.log(JSON.stringify(list), k);
