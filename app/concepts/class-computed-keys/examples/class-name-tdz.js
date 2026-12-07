var Name = 'outer';
try {
  var X = class Name { [Name]() {} };
  console.log('ok');
} catch (e) {
  console.log(e.name);
}
try {
  var Y = class Self { label = typeof Self; static tag = typeof Self; };
  console.log(new Y().label, Y.tag);
} catch (e) {
  console.log(e.name);
}
