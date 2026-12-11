const q = new Proxy({}, {
  apply() {
    return 1;
  },
});
console.log(typeof q);
try {
  console.log(q());
} catch (e) {
  console.log(e.constructor.name);
}
let called = false;
const r = new Proxy(() => 1, {
  construct() {
    called = true;
    return {};
  },
});
console.log(typeof r, r());
try {
  console.log(typeof new r());
} catch (e) {
  console.log(e.constructor.name, called);
}
const s = new Proxy(function () {}, {
  construct() {
    return 1;
  },
});
try {
  console.log(typeof new s());
} catch (e) {
  console.log(e.constructor.name);
}
