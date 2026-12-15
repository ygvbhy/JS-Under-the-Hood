class Point {
  constructor(x) { this.x = x; }
  static origin() { return new Point(0); }
  norm() { return Math.abs(this.x); }
}
console.log(JSON.stringify(Point.toString()));
console.log(JSON.stringify(Point.origin.toString()));
console.log(JSON.stringify(Point.prototype.norm.toString()));
