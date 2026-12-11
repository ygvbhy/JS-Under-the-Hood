console.log(parseInt('11', 0), parseInt('11', undefined), parseInt('11', 2), parseInt('11', 36));
console.log(parseInt('11', 1), parseInt('0', 1), parseInt('11', 37), parseInt('11', -1));
console.log(['10', '10', '10', '10'].map(parseInt).join(','));
