const smile = '😀';
console.log(/^[😀]$/.test(smile), /^[😀]$/u.test(smile));
console.log(/^[😀]+$/.test(smile), /^[😀]+$/.test('\uDE00\uD83D'));
console.log(/^[😀]+$/u.test('\uDE00\uD83D'), /[😀]/.test('\uD83D'), /[😀]/u.test('\uD83D'));
