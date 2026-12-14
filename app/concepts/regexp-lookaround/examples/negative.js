const neg = /(?!(a)c)\w/.exec('ab');
console.log(neg[0], '[' + neg[1] + ']', neg.length);
const pos = /(?=(a)c)\w/.exec('ac');
console.log(pos[0], '[' + pos[1] + ']', pos.length);
