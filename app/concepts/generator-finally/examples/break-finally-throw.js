function* task() {
  try {
    yield 1;
  } finally {
    throw '정리 실패';
  }
}
try {
  for (var v of task()) {
    try {
      break;
    } catch (e) {
      console.log('안쪽 catch: ' + e);
    }
  }
} catch (e) {
  console.log('바깥 catch: ' + e);
}
