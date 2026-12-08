function tryCompile(body) {
  try {
    new Function(body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
function check(src) {
  console.log(src, tryCompile('return ' + src + ';'), tryCompile("'use strict'; return " + src + ';'));
}
check("'\\101'");
check("'\\0'");
check("'\\00'");
check("'\\08'");
check("'\\8'");
check("'\\q'");
