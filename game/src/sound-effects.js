// Generated WebAudio blips — no audio files, and nothing starts until
// the player has actually pressed or clicked something.
let audioContext = null;
export function unlockSound() {
  if (!audioContext) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (Ctor) audioContext = new Ctor();
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
}
function tone(freq, seconds, type = 'sine', gainValue = 0.06, slideTo = null) {
  if (!audioContext) return;
  const t = audioContext.currentTime;
  const osc = audioContext.createOscillator(), gain = audioContext.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
  gain.gain.setValueAtTime(gainValue, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  osc.connect(gain).connect(audioContext.destination);
  osc.start(t); osc.stop(t + seconds);
}
export const playStepSound = () => tone(190 + Math.random() * 40, 0.07, 'triangle', 0.025);
export const playBumpSound = () => tone(90, 0.12, 'square', 0.04, 60);
export const playPickupSound = () => { tone(660, 0.1); setTimeout(() => tone(990, 0.14), 70); };
export const playTrapSound = () => tone(420, 0.3, 'sawtooth', 0.06, 110);
export const playPortalSound = () => tone(300, 0.35, 'sine', 0.07, 1200);
export const playBreakSound = () => tone(140, 0.25, 'square', 0.08, 45);
export const playDoorSound = () => { tone(220, 0.2, 'triangle', 0.07); setTimeout(() => tone(330, 0.25, 'triangle', 0.07), 120); };
export const playWinSound = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.07), i * 130));
