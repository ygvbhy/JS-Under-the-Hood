const picked = '+-9';
const escapeByHand = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function find(inside) {
  return String('1+1-9'.match(new RegExp('[' + inside + ']', 'g')));
}
console.log(find(picked));
console.log(escapeByHand(picked), find(escapeByHand(picked)));
console.log(RegExp.escape(picked), find(RegExp.escape(picked)));
