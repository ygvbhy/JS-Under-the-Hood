// 요청의 결과를 프로미스로 바꾼다. 요청하자마자 부른다
function result(request) {
  return new Promise((resolve, reject) => {
    request.addEventListener('success', () => resolve(request.result));
    request.addEventListener('error', () => reject(request.error));
  });
}

// 트랜잭션이 끝난 방식을 준다. 되돌려져도 거부하지 않는다
function done(tx) {
  return new Promise((resolve) => {
    tx.addEventListener('complete', () => resolve('complete'));
    tx.addEventListener('abort', () => resolve('abort'));
  });
}

// 저장소 s가 있는 데이터베이스를 연다
function openDB() {
  const request = indexedDB.open('db', 1);
  request.onupgradeneeded = () => request.result.createObjectStore('s');
  return result(request);
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
