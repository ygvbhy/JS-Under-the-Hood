function tryCompile(body) {
  try {
    new Function('a', body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(tryCompile('a?.b = 1;'), tryCompile('a?.b++;'), tryCompile('[a?.b] = [1];'));
console.log(tryCompile('new a?.b();'), tryCompile('a?.b`x`;'), tryCompile('delete a?.b;'));
console.log(tryCompile('new (a?.b)();'), tryCompile('(a?.b)`x`;'), tryCompile('(a?.b) = 1;'));
