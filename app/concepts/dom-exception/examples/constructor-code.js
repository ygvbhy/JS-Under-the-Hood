var a = new DOMException('m', 'SyntaxError');
var b = new DOMException('m');
var c = new DOMException('m', 'NotAllowedError');
var d = new DOMException('m', 'NoSuchName');
console.log(a.name, a.code, a.code === DOMException.SYNTAX_ERR);
console.log(b.name, b.code);
console.log(c.name, c.code, d.name, d.code);
console.log(a instanceof SyntaxError, a instanceof DOMException, String(a));
