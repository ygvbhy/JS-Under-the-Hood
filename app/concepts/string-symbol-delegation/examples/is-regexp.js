var re = /a/;
re[Symbol.match] = false;
console.log('abc'.startsWith(re), '/a/'.startsWith(re));
var noMatch = /a/;
noMatch[Symbol.match] = undefined;
try { console.log('abc'.startsWith(noMatch)); } catch (e) { console.log(e.name); }
var nul = /a/;
nul[Symbol.match] = null;
try { console.log('/a/'.startsWith(nul)); } catch (e) { console.log(e.name); }
var fake = { [Symbol.match]: true, toString() { return 'a'; } };
try { console.log('abc'.startsWith(fake)); } catch (e) { console.log(e.name); }
