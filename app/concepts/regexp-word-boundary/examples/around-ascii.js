const npm = /\bnpm\b/;
console.log(npm.test('npm은'), npm.test('npm-cli'), npm.test('npm_cli'), npm.test('npms'));
console.log(/\b한글\b/.test('한글'), /\b한글\b/.test('A한글B'));
