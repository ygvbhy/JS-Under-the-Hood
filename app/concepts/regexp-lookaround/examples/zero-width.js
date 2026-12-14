const price = 'price 100';
console.log(price.replace(/(?=\d)/, '#'), price.replace(/\d/, '#'));
const found = 'abc'.match(/(?=b)/);
console.log('[' + found[0] + ']', found.index);
