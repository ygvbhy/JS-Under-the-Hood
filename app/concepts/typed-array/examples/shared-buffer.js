var buf = new ArrayBuffer(4);
var a = new Uint8Array(buf);
var b = new Uint8Array(buf, 2);
a[2] = 7;
console.log(b[0], b.length, a.buffer === b.buffer);
var sub = a.subarray(1, 3);
var copy = a.slice(1, 3);
a[1] = 5;
console.log(sub[0], copy[0], sub.buffer === buf, copy.buffer === buf);
