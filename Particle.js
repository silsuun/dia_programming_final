class Particle {
  constructor(x, y) {
    this.position = createVector(x, y);
    this.wave = 0;
  }

  update() {
    // 현재 송신 중인 쪽(TX 또는 RX)에서 퍼져 나오는 파동
    this.wave = signalAt(this.position).wave;
  }

  display() {
    let a = abs(this.wave);

    noStroke();
    fill(map(a, 0, 1, 0, 255));
    circle(this.position.x, this.position.y, map(a, 0, 1, 1, 7));
  }
}
