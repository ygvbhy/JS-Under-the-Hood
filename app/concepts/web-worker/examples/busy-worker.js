postMessage('시작');
const end = performance.now() + 300;
while (performance.now() < end) {}
postMessage('끝');
