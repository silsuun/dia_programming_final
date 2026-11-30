// ===== 설정 =====
let bitDuration = 120;   // 비트 하나를 보내는 프레임 수
let waveSpeed = 2;       // 파동 전파 속도 (px / frame)
let bitCount = 6;        // 세션마다 주고받는 비트 수
let freq1 = 0.6;         // 비트 1의 주파수 (rad / frame)
let freq0 = 0.3;         // 비트 0의 주파수 (rad / frame)
let phaseGap = 40;       // TX→RX 끝나고 RX→TX 시작 전 대기 프레임

let system;
let transmitter;
let receiver;
let draggingReceiver = false;

// ===== 세션 상태 =====
// state: "idle" → "tx2rx" (TX가 송신, RX가 수신) → "rx2tx" (RX가 송신, TX가 수신) → "done"
let state = "idle";
let session = 0;

let txData = [];        // TX가 보낼 데이터 (세션마다 랜덤)
let rxData = [];        // RX가 보낼 데이터 (세션마다 랜덤)

// 현재 하늘을 날고 있는 신호
let signal = null;      // { origin, startTime, bits, color }

let rxDecoder;          // RX가 TX의 신호를 복조
let txDecoder;          // TX가 RX의 신호를 복조

function setup() {
  createCanvas(800, 500);

  transmitter = createVector(150, height / 2);
  receiver = createVector(650, height / 2);

  system = new ParticleSystem();
  rxDecoder = new Decoder();
  txDecoder = new Decoder();
}

function draw() {
  background(10);

  updateSession();
  system.run();

  drawNodes();
  displayData();
}

// ===== 신호 / 파동 =====
function randomBits(n) {
  let bits = [];
  for (let i = 0; i < n; i++) bits.push(random() < 0.5 ? 0 : 1);
  return bits;
}

// 위치 pos에서 현재 신호가 만드는 파동 값과, 그 위치에서의 시간 t를 반환
function signalAt(pos) {
  if (!signal) return { wave: 0, t: -1, index: -1 };

  let d = p5.Vector.dist(pos, signal.origin);
  let t = frameCount - signal.startTime - d / waveSpeed;
  let index = floor(t / bitDuration);

  if (t < 0 || index >= signal.bits.length) {
    return { wave: 0, t: t, index: index };
  }

  // 이전 비트들에서 누적된 위상 (FSK 위상 연속)
  let phase = 0;
  for (let i = 0; i < index; i++) {
    phase += (signal.bits[i] == 1 ? freq1 : freq0) * bitDuration;
  }
  let frequency = signal.bits[index] == 1 ? freq1 : freq0;
  phase += (t % bitDuration) * frequency;

  return { wave: sin(phase), t: t, index: index };
}

// ===== 복조기: 비트 구간마다 영점 교차 횟수를 세서 0/1 판정 =====
class Decoder {
  constructor() {
    this.reset(0);
  }

  reset(expected) {
    this.expected = expected;
    this.bits = [];
    this.lastIndex = -1;
    this.crossing = 0;
    this.previousWave = 0;
  }

  // 한 비트 구간 동안 예상되는 교차 횟수의 중간값을 임계값으로 사용
  threshold() {
    let c1 = (freq1 * bitDuration) / TWO_PI;
    let c0 = (freq0 * bitDuration) / TWO_PI;
    return (c1 + c0) / 2;
  }

  receive(sample) {
    if (this.done() || sample.t < 0) return;

    // 새 비트 구간으로 넘어가면 이전 구간 판정
    if (sample.index != this.lastIndex) {
      if (this.lastIndex >= 0) {
        this.bits.push(this.crossing >= this.threshold() ? 1 : 0);
      }
      this.lastIndex = sample.index;
      this.crossing = 0;
    }

    if (this.previousWave <= 0 && sample.wave > 0) {
      this.crossing++;
    }
    this.previousWave = sample.wave;
  }

  done() {
    return this.bits.length >= this.expected;
  }

  // 지금 받고 있는 비트 번호 (-1이면 아직 신호 도착 전)
  current() {
    return this.done() ? -1 : this.lastIndex;
  }
}

// ===== 세션 진행 =====
function startSession() {
  session++;
  txData = randomBits(bitCount);
  rxData = randomBits(bitCount);
  rxDecoder.reset(txData.length);
  txDecoder.reset(rxData.length);

  state = "tx2rx";
  signal = {
    origin: transmitter.copy(),
    startTime: frameCount,
    bits: txData,
    color: color(255, 150, 80),
  };
}

function updateSession() {
  if (state == "tx2rx") {
    rxDecoder.receive(signalAt(receiver));
    if (rxDecoder.done()) {
      // RX가 다 받았으면 이제 RX가 자기 데이터를 TX에게 보냄
      state = "rx2tx";
      signal = {
        origin: receiver.copy(),
        startTime: frameCount + phaseGap,
        bits: rxData,
        color: color(80, 200, 255),
      };
    }
  } else if (state == "rx2tx") {
    txDecoder.receive(signalAt(transmitter));
    if (txDecoder.done()) {
      state = "done";
      signal = null;
    }
  }
}

// 현재 송신 중인 비트 번호
function sendingIndex() {
  if (!signal) return -1;
  let t = frameCount - signal.startTime;
  let index = floor(t / bitDuration);
  return t >= 0 && index < signal.bits.length ? index : -1;
}

// ===== 입력 =====
function mousePressed() {
  if (dist(mouseX, mouseY, receiver.x, receiver.y) < 20) {
    draggingReceiver = true;
  } else {
    startSession();
  }
}

function mouseDragged() {
  if (draggingReceiver) receiver.set(mouseX, mouseY);
}

function mouseReleased() {
  draggingReceiver = false;
}

// ===== 그리기 =====
function drawNodes() {
  let txSending = state == "tx2rx" && sendingIndex() >= 0;
  let rxSending = state == "rx2tx" && sendingIndex() >= 0;
  let txListening = state == "rx2tx" && txDecoder.current() >= 0;
  let rxListening = state == "tx2rx" && rxDecoder.current() >= 0;

  drawNode(transmitter, color(255, 150, 80), "TX", txSending, txListening);
  drawNode(receiver, color(80, 200, 255), "RX", rxSending, rxListening);

  // 진행 방향 화살표
  if (state == "tx2rx" || state == "rx2tx") {
    let from = state == "tx2rx" ? transmitter : receiver;
    let to = state == "tx2rx" ? receiver : transmitter;
    let c = signal.color;
    drawArrow(from, to, c);
  }
}

function drawNode(pos, c, label, sending, listening) {
  // 송신 중: 바깥으로 퍼지는 링
  if (sending) {
    noFill();
    stroke(red(c), green(c), blue(c), 180);
    strokeWeight(2);
    let r = 20 + (frameCount % 30) * 1.5;
    circle(pos.x, pos.y, r);
  }
  // 수신 중: 안쪽으로 모이는 링
  if (listening) {
    noFill();
    stroke(255, 255, 255, 200);
    strokeWeight(2);
    let r = 65 - (frameCount % 30) * 1.5;
    circle(pos.x, pos.y, r);
  }

  noStroke();
  fill(c);
  circle(pos.x, pos.y, 20);

  fill(255);
  textAlign(CENTER, TOP);
  textSize(14);
  let status = sending ? "송신 중" : listening ? "수신 중" : "";
  text(label + (status ? " · " + status : ""), pos.x, pos.y + 18);
  textAlign(LEFT, BASELINE);
}

function drawArrow(from, to, c) {
  let dir = p5.Vector.sub(to, from);
  if (dir.mag() < 60) return;
  dir.setMag(1);
  let a = p5.Vector.add(from, p5.Vector.mult(dir, 30));
  let b = p5.Vector.sub(to, p5.Vector.mult(dir, 30));

  stroke(red(c), green(c), blue(c), 90);
  strokeWeight(1);
  drawingContext.setLineDash([6, 6]);
  line(a.x, a.y, b.x, b.y);
  drawingContext.setLineDash([]);

  push();
  translate(b.x, b.y);
  rotate(dir.heading());
  noStroke();
  fill(red(c), green(c), blue(c), 160);
  triangle(0, 0, -10, -5, -10, 5);
  pop();
}

// bits를 칸으로 그림. highlight: 강조할 칸, compare: 비교할 원본(맞으면 초록, 틀리면 빨강)
function drawBits(label, bits, total, x, y, highlight, compare) {
  fill(200);
  noStroke();
  textSize(14);
  text(label, x, y + 14);

  for (let i = 0; i < total; i++) {
    let bx = x + 95 + i * 26;
    stroke(80);
    strokeWeight(1);
    if (i == highlight) {
      fill(255, 230, 120, 120);
    } else {
      fill(25);
    }
    rect(bx, y, 22, 20, 4);

    if (i < bits.length) {
      noStroke();
      if (compare) {
        fill(bits[i] == compare[i] ? color(120, 230, 140) : color(255, 90, 90));
      } else {
        fill(255);
      }
      textAlign(CENTER, CENTER);
      text(bits[i], bx + 11, y + 10);
      textAlign(LEFT, BASELINE);
    }
  }
}

function displayData() {
  let sending = sendingIndex();

  // TX 패널 (왼쪽 위)
  fill(255, 150, 80);
  noStroke();
  textSize(16);
  text("TX", 20, 28);
  drawBits("보낸 데이터", txData, bitCount, 20, 40,
    state == "tx2rx" ? sending : -1, null);
  drawBits("받은 데이터", txDecoder.bits, bitCount, 20, 66,
    state == "rx2tx" ? txDecoder.current() : -1, rxData);

  // RX 패널 (오른쪽 위)
  let px = width - 280;
  fill(80, 200, 255);
  noStroke();
  textSize(16);
  text("RX", px, 28);
  drawBits("받은 데이터", rxDecoder.bits, bitCount, px, 40,
    state == "tx2rx" ? rxDecoder.current() : -1, txData);
  drawBits("보낸 데이터", rxData, bitCount, px, 66,
    state == "rx2tx" ? sending : -1, null);

  // 상태 표시 (아래)
  fill(255);
  noStroke();
  textSize(15);
  let msg;
  if (state == "idle") {
    msg = "빈 곳을 클릭하면 새 세션 시작 · RX(파란 점)는 드래그로 이동";
  } else if (state == "tx2rx") {
    msg = "세션 " + session + " · TX → RX 송신 중";
  } else if (state == "rx2tx") {
    msg = "세션 " + session + " · RX → TX 응답 송신 중";
  } else {
    let ok1 = rxDecoder.bits.join("") == txData.join("");
    let ok2 = txDecoder.bits.join("") == rxData.join("");
    msg = "세션 " + session + " 완료 · TX→RX " + (ok1 ? "성공" : "오류") +
      ", RX→TX " + (ok2 ? "성공" : "오류") + " · 클릭하면 다음 세션";
  }
  text(msg, 20, height - 20);
}
