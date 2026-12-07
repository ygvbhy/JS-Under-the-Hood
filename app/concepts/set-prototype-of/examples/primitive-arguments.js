console.log(Object.setPrototypeOf(1, null) === 1, typeof Object.setPrototypeOf('s', {}));
try {
  Object.setPrototypeOf(1, 2);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
try {
  Object.setPrototypeOf(null, {});
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
try {
  Reflect.setPrototypeOf(1, null);
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
