function tryCompile(body) {
  try {
    new Function(body);
    return 'ok';
  } catch (e) {
    return e.name;
  }
}
console.log(tryCompile("'\\101'; 'use strict';"), tryCompile("0; '\\101'; 'use strict';"));
