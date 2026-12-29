let received = 0;
addEventListener('message', (e) => {
  received++;
  if (e.data.length === 0) throw new Error('빈 목록');
  postMessage(received);
});
