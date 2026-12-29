addEventListener('message', (e) => {
  e.data.items.push('배');
  postMessage(e.data);
});
