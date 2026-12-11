const m1 = /(.*)c/.exec('abcabc');
const m2 = /(.*?)c/.exec('abcabc');
console.log(m1[0], m1[1], m2[0], m2[1]);
const m3 = /(a+)(a*)/.exec('aaa');
const m4 = /(a+?)(a*)/.exec('aaa');
console.log('[' + m3[1] + '][' + m3[2] + ']', '[' + m4[1] + '][' + m4[2] + ']');
