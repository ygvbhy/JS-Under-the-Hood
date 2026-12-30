addEventListener('message', (e) => parent.postMessage('받음 ' + e.data, '*'));
parent.postMessage('준비됨', '*');
