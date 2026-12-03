var replacer = {
  [Symbol.replace](str, rep) {
    return 'X:' + str + ':' + rep;
  },
};
console.log('abc'.replace(replacer, 'z'), 'a-a'.replaceAll(replacer, 'z'));
console.log('abc'.replace({ toString() { return 'b'; } }, 'z'));
