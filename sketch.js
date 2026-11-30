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

// 현재 전파 중인 신호
let signal = null;      // { origin, startTime, bits }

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
  background(0);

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

// ===== 그리기 (흰색 / 검정 + TX·RX 점만 색) =====
function drawNodes() {
  noStroke();
  textSize(14);
  textAlign(CENTER, TOP);

  fill(255, 150, 80);   // TX: 주황
  circle(transmitter.x, transmitter.y, 20);
  text("TX", transmitter.x, transmitter.y + 18);

  fill(80, 200, 255);   // RX: 파랑
  circle(receiver.x, receiver.y, 20);
  text("RX", receiver.x, receiver.y + 18);

  textAlign(LEFT, BASELINE);
}

function displayData() {
  fill(255);
  noStroke();
  textSize(16);

  text("TX 보냄: " + txData.join(" "), 20, 30);
  text("RX 받음: " + rxDecoder.bits.join(" "), 20, 55);
  text("RX 보냄: " + rxData.join(" "), 20, 90);
  text("TX 받음: " + txDecoder.bits.join(" "), 20, 115);

  let msg;
  if (state == "idle") {
    msg = "클릭: 세션 시작 / RX 드래그: 이동";
  } else if (state == "tx2rx") {
    msg = "세션 " + session + "  TX → RX";
  } else if (state == "rx2tx") {
    msg = "세션 " + session + "  RX → TX";
  } else {
    msg = "세션 " + session + " 완료";
  }
  text(msg, 20, height - 20);
}
