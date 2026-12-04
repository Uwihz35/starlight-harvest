// Starlight Harvest — audio.js
// One job: every sound the game makes, synthesized live with WebAudio —
// no audio files, nothing fetched. Silent until the player first interacts.

export function createAudio() {
  return { ctx: null, muted: false, thrustOsc: null, thrustGain: null };
}

/** Create the context on first user gesture; safe to call repeatedly. */
export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audio.ctx = new Ctx();
  } catch {
    audio.ctx = null;
  }
}

/** A short blip: frequency, duration, shape, volume. */
export function blip(audio, freq, seconds = 0.12, type = 'sine', volume = 0.12) {
  if (!audio.ctx || audio.muted) return;
  try {
    const t = audio.ctx.currentTime;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(audio.ctx.destination);
    osc.start(t);
    osc.stop(t + seconds);
  } catch { /* sound is decoration, never fatal */ }
}

/** Two-note discovery chime. */
export function chime(audio) {
  blip(audio, 660, 0.14, 'sine', 0.14);
  setTimeout(() => blip(audio, 990, 0.22, 'sine', 0.14), 110);
}

/** Low alarm for flares and hull damage. */
export function alarm(audio) {
  blip(audio, 220, 0.25, 'square', 0.07);
  setTimeout(() => blip(audio, 175, 0.3, 'square', 0.07), 200);
}

/** Continuous thrust hum while the ship burns fuel. */
export function setThrustHum(audio, on) {
  if (!audio.ctx || audio.muted) on = false;
  try {
    if (on && !audio.thrustOsc) {
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(52, audio.ctx.currentTime);
      gain.gain.setValueAtTime(0.035, audio.ctx.currentTime);
      osc.connect(gain).connect(audio.ctx.destination);
      osc.start();
      audio.thrustOsc = osc;
      audio.thrustGain = gain;
    } else if (!on && audio.thrustOsc) {
      audio.thrustOsc.stop();
      audio.thrustOsc = null;
      audio.thrustGain = null;
    }
  } catch { /* ignore */ }
}
