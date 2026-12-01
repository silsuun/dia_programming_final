// 물뿌리개로 물을 뿌리면 오브젝트·repeller·attractor에 닿으며 소리가 남
// - 마우스 누르기: 물 뿌리기 / 점을 누르고 드래그: 옮기기
// - R: repeller 추가 / A: attractor 추가 (마우스 위치에)
// - 마우스 휠: 물의 양

let drops = [];
let fields = [];
let obstacle;
let flow = 3;        // 프레임당 물방울 개수 (물의 양)
let dragging = null; // 드래그 중인 Field

function setup() {
  createCanvas(600, 500);
  obstacle = new Obstacle(width / 2, 380, 80);
}

function draw() {
  background(30);
  noStroke();

  // 물 뿌리기 (드래그 중이 아닐 때)
  if (mouseIsPressed && !dragging) {
    for (let i = 0; i < flow; i++) drops.push(new Drop(mouseX, mouseY));
  }

  obstacle.show();
  for (let f of fields) f.show();

  fill(100, 170, 255);
  for (let i = drops.length - 1; i >= 0; i--) {
    let d = drops[i];
    for (let f of fields) f.affect(d);
    d.update();
    obstacle.collide(d);
    if (d.isOffScreen()) drops.splice(i, 1);
    else d.show();
  }

  fill(255);
  text("누르기: 물 | R / A: repeller / attractor | 드래그: 옮기기 | 휠: 양 " + flow, 10, 20);
}

function mousePressed() {
  startAudio();
  dragging = fields.find((f) => f.contains(mouseX, mouseY)) ?? null;
}

function mouseDragged() {
  if (dragging) dragging.pos.set(mouseX, mouseY);
}

function mouseReleased() {
  dragging = null;
}

function keyPressed() {
  if (key === "r" || key === "R") fields.push(new Field(mouseX, mouseY, -300));
  if (key === "a" || key === "A") fields.push(new Field(mouseX, mouseY, 300));
}

function mouseWheel(e) {
  flow = constrain(flow + (e.delta > 0 ? -1 : 1), 1, 10);
  return false;
}
