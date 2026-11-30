function Book() {}
const Bound = Book.bind(null);
console.log(typeof Bound.prototype, Object.hasOwn(Bound, 'prototype'));
const b = new Book();
console.log(b instanceof Bound, new Bound() instanceof Book);
Book.prototype = {};
console.log(b instanceof Bound, b instanceof Book);
