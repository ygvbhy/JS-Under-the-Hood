var f32 = new Float32Array(1);
f32[0] = 0.1;
console.log(f32[0], f32[0] === 0.1);
var f64 = new Float64Array(1);
f64[0] = 0.1;
console.log(f64[0] === 0.1);
var big = new BigInt64Array(1);
try {
  big[0] = 1;
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
big[0] = 2n ** 63n;
console.log(String(big[0]));
