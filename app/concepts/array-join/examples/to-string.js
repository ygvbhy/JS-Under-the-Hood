const list = [1, 2];
list.join = function () {
  return 'J';
};
console.log(list.toString(), String(list), `${list}`);
const other = [1, 2];
other.toString = function () {
  return 'T';
};
console.log(String(other), `${other}`, [other].join('-'), other.join());
