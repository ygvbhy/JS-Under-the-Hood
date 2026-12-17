var r = Object.groupBy([1, 2, 3, 4, 5], (n) => (n % 2 ? 'odd' : 'even'));
console.log(JSON.stringify(r));
console.log(Object.getPrototypeOf(r) === null);
console.log('hasOwnProperty' in r, typeof r.toString);
console.log(Object.hasOwn(r, 'odd'));
try {
  console.log(String(r));
} catch (e) {
  console.log(e.name);
}
