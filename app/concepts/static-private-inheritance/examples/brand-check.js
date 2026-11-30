class Point {
  #x = 0;
  static isPoint(o) {
    return #x in o;
  }
}
class Point3 extends Point {}
const fake = Object.create(Point.prototype);
const heir = Object.create(new Point());
console.log(Point.isPoint(new Point()), Point.isPoint(new Point3()));
console.log(fake instanceof Point, Point.isPoint(fake), Point.isPoint(heir), Point.isPoint({}));
try {
  console.log(Point.isPoint(1));
} catch (e) {
  console.log(e.name);
}
