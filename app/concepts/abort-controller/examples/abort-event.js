const c = new AbortController();
const log = [];
c.signal.addEventListener('abort', () => log.push('event ' + c.signal.reason));
c.abort('first');
log.push('after');
c.abort('second');
console.log(log.join(', '));
console.log(c.signal.reason);
