const behind = '1053'.match(/(?<=(\d+)(\d+))$/);
const ahead = '1053'.match(/(\d+)(\d+)$/);
console.log(behind[1], behind[2], ahead[1], ahead[2]);
console.log(String(/(?<=\1(a))b/.exec('ab')), String(/(?<=\1(a))b/.exec('aab')));
