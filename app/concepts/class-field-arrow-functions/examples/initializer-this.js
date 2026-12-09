class Probe {
  arrow = () => this;
  plain = function () {
    return this;
  };
}
const p = new Probe();
const other = { arrow: p.arrow, plain: p.plain };
console.log(p.arrow() === p, other.arrow() === p);
console.log(p.plain() === p, other.plain() === other);
const plain = p.plain;
console.log(plain() === undefined);
