// repeller / attractor
// strength > 0 : attractor(끌어당김, 높은 소리)
// strength < 0 : repeller(밀어냄, 낮은 소리)
class Field {
  constructor(x, y, strength) {
    this.pos = createVector(x, y);
    this.strength = strength;
    this.r = 50; // 이 거리 안을 지나가면 소리
  }

  isRepeller() {
    return this.strength < 0;
  }

  // 물방울에 힘을 주고, 가까우면 소리
  affect(drop) {
    let dir = p5.Vector.sub(this.pos, drop.pos);
    let d = max(dir.mag(), 20); // 너무 가까우면 힘이 폭주하지 않게
    drop.applyForce(dir.setMag(this.strength / (d * d)));

    if (d < this.r) {
      if (this.isRepeller()) {
        playTone("repel", map(d, 0, this.r, 120, 250), "triangle", 0.25);
      } else {
        playTone("attract", map(d, 0, this.r, 2000, 1000), "square", 0.08);
      }
    }
  }

  contains(x, y) {
    return dist(x, y, this.pos.x, this.pos.y) < 15;
  }

  show() {
    fill(this.isRepeller() ? "tomato" : "lightgreen");
    circle(this.pos.x, this.pos.y, 20);
  }
}
