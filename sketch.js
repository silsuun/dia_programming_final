// 물줄기를 오브젝트(원)에 부으면 소리가 나는 가장 단순한 예제
// - 마우스를 누르고 있으면 마우스 x 위치에서 물이 떨어짐
// - 마우스 휠 / 위·아래 방향키: 물의 양 조절
// - 맞은 위치(왼쪽~오른쪽) → 음높이, 물의 양 → 소리 크기

let drops = [];        // 떨어지는 물방울들
let flow = 3;          // 프레임당 물방울 개수 (물의 양)
let obj;               // 물을 맞는 오브젝트 (원)

let audioCtx;          // Web Audio
let lastSoundTime = -1;// 소리가 너무 많이 겹치지 않게

function setup() {
  createCanvas(600, 500);
  obj = { x: width / 2, y: 350, r: 90 };
}

function draw() {
  background(30);

  // 1. 물 붓기
  if (mouseIsPressed) {
    for (let i = 0; i < flow; i++) {
      // 물뿌리개: 마우스 위치(주둥이)에서 비스듬히 퍼지며 뿌려짐
      let angle = radians(random(20, 60));  // 오른쪽 아래 방향, 퍼지는 각도
      let speed = random(3, 5);
      drops.push({
        x: mouseX, y: mouseY,
        vx: cos(angle) * speed,
        vy: sin(angle) * speed,
      });
    }
  }

  // 2. 오브젝트 그리기
  noStroke();
  fill(220, 210, 190);
  circle(obj.x, obj.y, obj.r * 2);

  // 3. 물방울 이동 + 충돌 판정
  fill(100, 170, 255);
  for (let i = drops.length - 1; i >= 0; i--) {
    let d = drops[i];
    d.vy += 0.3;   // 중력
    d.x += d.vx;
    d.y += d.vy;

    // 오브젝트에 닿으면: 표면 위로 밀어내고, 표면을 따라 흘러내리게
    let dx = d.x - obj.x;
    let dy = d.y - obj.y;
    let dd = sqrt(dx * dx + dy * dy);
    if (dd < obj.r) {
      let nx = dx / dd;  // 표면의 바깥 방향
      let ny = dy / dd;
      d.x = obj.x + nx * obj.r;  // 표면으로 위치 보정
      d.y = obj.y + ny * obj.r;
      let vn = d.vx * nx + d.vy * ny;  // 표면 쪽으로 향하는 속도
      if (vn < 0) {
        d.vx -= 1.2 * vn * nx;   // 그 성분을 없애고 살짝 튕김
        d.vy -= 1.2 * vn * ny;
      }
      playHit(d.x);  // 닿아 있는 동안 계속 소리
    }

    if (d.y > height) {
      drops.splice(i, 1);    // 바닥(화면 밖)에 떨어지면 삭제
    } else {
      circle(d.x, d.y, 4);
    }
  }

  // 4. 안내
  fill(255);
  text("마우스를 누르고 물 붓기 | 휠 / ↑↓ : 물의 양 = " + flow, 10, 20);
}

// 부딪힌 위치와 물의 양에 따라 소리 내기
function playHit(x) {
  if (!audioCtx) return;
  let now = audioCtx.currentTime;
  if (now - lastSoundTime < 0.03) return; // 30ms에 한 번만
  lastSoundTime = now;

  // 위치 → 음높이 (왼쪽 낮음, 오른쪽 높음)
  let freq = map(x, obj.x - obj.r, obj.x + obj.r, 400, 1600, true);
  // 양 → 볼륨
  let vol = map(flow, 1, 10, 0.05, 0.4, true);

  let osc = audioCtx.createOscillator();
  let gain = audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3); // 짧게 '팅'
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.3);
}

// 브라우저 정책상 클릭이 있어야 소리를 켤 수 있음
function mousePressed() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

function mouseWheel(e) {
  flow = constrain(flow + (e.delta > 0 ? -1 : 1), 1, 10);
  return false;
}

function keyPressed() {
  if (keyCode === UP_ARROW) flow = min(flow + 1, 10);
  if (keyCode === DOWN_ARROW) flow = max(flow - 1, 1);
}
