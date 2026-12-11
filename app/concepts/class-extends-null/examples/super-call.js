let steps = 'start';
class N extends null {
  constructor() {
    super((steps += ' > arg'));
    steps += ' > after super';
  }
}
try {
  new N();
} catch (e) {
  steps += ' > ' + e.name;
}
console.log(steps);
