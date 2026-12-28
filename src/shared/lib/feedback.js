/**
 * Optional sound and vibration for Search and Save. Off by default; the app turns it on from the hero bar.
 * Browsers only allow sound after a user action, so these are called from click handlers.
 */
let audio = null;

/** A soft, short click made with the Web Audio API. Silent if the browser has no audio support. */
export function playClick() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(440, t + 0.08);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.08, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  } catch {
    /* no audio: stay silent */
  }
}

/** A very short vibration on phones that support it. */
export function buzz() {
  try {
    navigator.vibrate?.(8);
  } catch {
    /* not supported: nothing to do */
  }
}

/** Sound and vibration together. */
export function tap() {
  playClick();
  buzz();
}
