console.log(JSON.stringify(String(-0)), JSON.stringify(`${-0}`), JSON.stringify(-0 + ''));
console.log(Object.is(Number('-0'), -0), Object.is(Number(String(-0)), -0));
