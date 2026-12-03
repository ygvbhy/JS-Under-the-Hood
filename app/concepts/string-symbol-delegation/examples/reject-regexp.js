try { console.log('abc'.startsWith(/a/)); } catch (e) { console.log(e.name); }
try { console.log('abc'.includes(/b/)); } catch (e) { console.log(e.name); }
console.log('x/a/'.indexOf(/a/), 'abc'.indexOf(/a/));
