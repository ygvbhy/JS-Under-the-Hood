let stopped = false;
addEventListener('message', (e) => {
  if (e.data === '중지') {
    stopped = true;
    postMessage('중지 받음');
    return;
  }
  postMessage('시작');
  const end = performance.now() + 200;
  while (performance.now() < end && !stopped) {}
  postMessage(stopped ? '중간에 멈춤' : '끝까지 돎');
});
