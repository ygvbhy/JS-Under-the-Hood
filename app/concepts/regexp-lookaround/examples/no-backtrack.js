const inLook = /(?=(\d+))\d*x\1/.exec('12x1');
const plain = /(\d+)\d*x\1/.exec('12x1');
const again = /(?=(\d+))\d*x\1/.exec('12x12');
console.log(String(inLook), String(plain), String(again));
