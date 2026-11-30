class Particle {
  constructor(x, y) {
    this.position = createVector(x, y);
    this.wave = 0;
  }

  update() {
    let d = p5.Vector.dist(
      this.position, transmitter
    );

    let delay = d / waveSpeed;
    let t = frameCount - startTime - delay;

    let index = floor(t / bitDuration);

    if (index >= 0 && index < data.length) {

      let frequency;

      if (data[index] == 1) {
        frequency = 0.6;
      } else {
        frequency = 0.3;
      }

      let phase = 0;

      for (let i = 0; i < index; i++) {
        if (data[i] == 1) {
          phase += 0.6 * bitDuration;
        } else {
          phase += 0.3 * bitDuration;
        }
      }

      phase += (t % bitDuration) * frequency;

      this.wave = sin(phase);

    } else {
      this.wave = 0;
    }
  }

  display() {
    let brightness = map(
      abs(this.wave), 0, 1, 15, 255
    );

    let size = map(
      abs(this.wave), 0, 1, 1, 7
    );

    noStroke();
    fill(brightness);
    circle(this.position.x, this.position.y, size);
  }
}