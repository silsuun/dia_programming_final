// 짧은 소리 하나 내기 (Web Audio)
let audioCtx;
let lastSound = {}; // 소리 종류별 마지막 재생 시간

// 브라우저 정책상 클릭이 있어야 소리를 켤 수 있음
function startAudio() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

// name: 소리 종류 (종류별로 30ms에 한 번만), 볼륨은 물의 양(flow)에 따라
function playTone(name, freq, type, maxVol) {
  if (!audioCtx) return;
  let now = audioCtx.currentTime;
  if (now - (lastSound[name] ?? -1) < 0.03) return;
  lastSound[name] = now;

  let vol = map(flow, 1, 10, 0.15, 1, true) * maxVol;

  let osc = audioCtx.createOscillator();
  let gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.3);
}
