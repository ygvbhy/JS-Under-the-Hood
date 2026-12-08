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
check("'\\x4'");
check("'\\u{110000}'");
check('`\\101`');
check('`\\0`');
check('`\\q`');
