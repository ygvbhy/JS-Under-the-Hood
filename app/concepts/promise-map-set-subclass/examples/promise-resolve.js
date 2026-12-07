class MyP extends Promise {}
var mp = MyP.resolve(1);
var pp = Promise.resolve(1);
console.log(Promise.resolve(mp) === mp, MyP.resolve(mp) === mp);
console.log(Promise.resolve(pp) === pp, MyP.resolve(pp) === pp, MyP.resolve(pp) instanceof MyP);
