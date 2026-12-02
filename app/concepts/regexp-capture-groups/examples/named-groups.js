const m = /(?<y>\d+)-(?<mo>\d+)/.exec('2024-11');
console.log(JSON.stringify(m.groups), m[1], m.groups.y === m[1]);
const same = /(?<ch>\w)\k<ch>/.exec('xyzzy');
console.log(same[0], same.groups.ch, Object.getPrototypeOf(m.groups) === null, typeof /(\d+)/.exec('7').groups);
