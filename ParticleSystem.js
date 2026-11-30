class ParticleSystem {
  constructor() {
    this.particles = [];

    for (let x = 0; x < width; x += 10) {
      for (let y = 0; y < height; y += 10) {
        this.particles.push(new Particle(x, y));
      }
    }
  }

  run() {
    for (let p of this.particles) {
      p.update();
      p.display();
    }
  }
}