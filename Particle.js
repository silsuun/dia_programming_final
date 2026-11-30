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
    let size = map(a, 0, 1, 1, 7);

    noStroke();
    if (signal && a > 0) {
      // 송신자 색으로 물들임 (TX: 주황, RX: 파랑)
      let c = signal.color;
      fill(
        lerp(15, red(c), a),
        lerp(15, green(c), a),
        lerp(15, blue(c), a)
      );
    } else {
      fill(15);
    }
    circle(this.position.x, this.position.y, size);
  }
}
