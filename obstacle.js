// 물이 닿으면 소리 나는 오브젝트 (원)
class Obstacle {
  constructor(x, y, r) {
    this.pos = createVector(x, y);
    this.r = r;
  }

  // 물방울이 닿으면 표면 위로 밀어내고 흘러내리게 + 소리
  collide(drop) {
    let n = p5.Vector.sub(drop.pos, this.pos);
    if (n.mag() >= this.r) return;

    n.normalize();                                    // 표면의 바깥 방향
    drop.pos = p5.Vector.add(this.pos, p5.Vector.mult(n, this.r));
    let vn = drop.vel.dot(n);                         // 표면 쪽으로 향하는 속도
    if (vn < 0) drop.vel.sub(p5.Vector.mult(n, 1.2 * vn)); // 없애고 살짝 튕김

    // 위치 → 음높이 (왼쪽 낮음, 오른쪽 높음)
    let freq = map(drop.pos.x, this.pos.x - this.r, this.pos.x + this.r, 400, 1600, true);
    playTone("object", freq, "sine", 0.3);
  }

  show() {
    fill(220, 210, 190);
    circle(this.pos.x, this.pos.y, this.r * 2);
  }
}
