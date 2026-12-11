console.log(['1', '2', '3'].map(Number).join(','), ['1', '2', '3'].map((s) => parseInt(s, 10)).join(','));
console.log(['1.5', '2', '3'].map(parseFloat).join(','));
console.log(['12px', '', ' 7'].map(Number).join(','), ['12px', '', ' 7'].map((s) => parseInt(s, 10)).join(','));
