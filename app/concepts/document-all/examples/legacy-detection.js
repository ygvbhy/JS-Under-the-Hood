if (document.all) {
  console.log('old browser branch');
} else {
  console.log('standard branch');
}
var tags = [];
for (var i = 0; i < document.all.length; i++) tags.push(document.all[i].tagName);
console.log(tags.join(' '));
