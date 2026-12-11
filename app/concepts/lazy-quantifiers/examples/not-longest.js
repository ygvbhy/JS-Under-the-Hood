console.log('[' + /a*(ab)?/.exec('aab')[0] + ']');
console.log('[' + /a*(ab)?$/.exec('aab')[0] + ']');
console.log('[' + /a*?(ab)*?b/.exec('aabb')[0] + ']');
