console.log(/<.+>/.exec('<a><b>')[0], /<.+?>/.exec('<a><b>')[0]);
console.log(/a.*b/.exec('a1b2b3')[0], /a.*?b/.exec('a1b2b3')[0]);
