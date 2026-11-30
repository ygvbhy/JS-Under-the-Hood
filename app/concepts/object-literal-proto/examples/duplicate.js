function tryCompile(code) {
  try {
    new Function(code);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(tryCompile('return { __proto__: null, __proto__: null };'));
console.log(tryCompile('return { __proto__: null, "__proto__": null };'));
console.log(tryCompile('return { __proto__: null, ["__proto__"]: null };'));
console.log(tryCompile('var __proto__ = null; return { __proto__: null, __proto__ };'));
const twice = JSON.parse('{"__proto__": 1, "__proto__": 2}');
console.log(JSON.stringify(Object.keys(twice)), twice.__proto__);
