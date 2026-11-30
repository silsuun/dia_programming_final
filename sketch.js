let sendData = [1, 0, 1, 1, 0];
let receiveData = [];

let previousWave = 0;
let crossing = 0;
let sampleCount = 0;

let bitDuration = 180;
let system;
let transmitter;
let receiver;

let data = [1, 0, 1, 1, 0];

let startTime = 0;

let waveSpeed = 0.8;
function setup() {
  createCanvas(800, 500);

  transmitter = createVector(100, height / 2);
  receiver = createVector(700, height / 2);

  system = new ParticleSystem();
}

function draw() {
  background(10);

  system.run();

  fill(255, 150, 80);
  circle(transmitter.x, transmitter.y, 20);

  fill(80, 200, 255);
  circle(receiver.x, receiver.y, 20);
  displayData();
}

function mousePressed() {
  startTime = frameCount;
}

function mouseDragged() {
  receiver.set(mouseX, mouseY);
}
function receive(wave) {

  if (previousWave <= 0 && wave > 0) {
    crossing++;
  }

  previousWave = wave;
  sampleCount++;

  if (sampleCount >= bitDuration) {

    if (crossing >= 3) {
      receiveData.push(1);
    } else {
      receiveData.push(0);
    }

    crossing = 0;
    sampleCount = 0;
  }
}
function displayData() {
  fill(255);
  textSize(18);

  text("TX: " + sendData.join(" "), 20, 30);
  text("RX: " + receiveData.join(" "), 20, 60);
}