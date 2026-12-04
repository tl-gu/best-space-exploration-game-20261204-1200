// Sound, synthesized live with WebAudio: no audio files, no network, nothing to ship.
// A tiny synth with named one-shots (scan ping, discovery chime, crash thud, alarm) and a
// low thrust hum that follows the engine.

/**
 * Create the sound engine. It starts muted until the first user gesture (browsers require
 * one), and every method is a no-op until then.
 */
export function createAudio() {
  let context = null;
  let master = null;
  let thrustGain = null;
  let thrustOsc = null;
  let muted = false;
  let started = false;

  /** Build the context on the first gesture; safe to call more than once. */
  function ensure() {
    if (started) return;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      // The thrust hum: a low sawtooth through a low-pass, gain driven by flight.
      thrustOsc = context.createOscillator();
      thrustOsc.type = 'sawtooth';
      thrustOsc.frequency.value = 55;
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      thrustGain = context.createGain();
      thrustGain.gain.value = 0;
      thrustOsc.connect(filter);
      filter.connect(thrustGain);
      thrustGain.connect(master);
      thrustOsc.start();
      started = true;
    } catch {
      // No audio on this machine: the game plays silent, never crashes.
    }
  }

  /** A short tone with an envelope: frequency, seconds, shape and volume. */
  function tone(freq, seconds, type, volume, when) {
    if (!started || muted || !context) return;
    const start = context.currentTime + (when ?? 0);
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  /** A tone that slides from one frequency to another. */
  function slide(from, to, seconds, type, volume) {
    if (!started || muted || !context) return;
    const start = context.currentTime;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + seconds);
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  return {
    ensure,
    /** Toggle mute; returns the new muted state. */
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Drive the thrust hum: 0 when coasting, up to 1 at full burn. */
    setThrust(level) {
      if (!started || !thrustGain || !context) return;
      const target = muted ? 0 : level * 0.12;
      thrustGain.gain.setTargetAtTime(target, context.currentTime, 0.08);
      if (thrustOsc) thrustOsc.frequency.setTargetAtTime(55 + level * 40, context.currentTime, 0.1);
    },
    click() { tone(880, 0.06, 'square', 0.08); },
    scanStart() { tone(660, 0.12, 'sine', 0.12); tone(990, 0.18, 'sine', 0.1, 0.1); },
    scanDone() { tone(523, 0.15, 'sine', 0.14); tone(784, 0.2, 'sine', 0.14, 0.12); tone(1046, 0.3, 'sine', 0.12, 0.24); },
    relic() {
      tone(392, 0.18, 'triangle', 0.16);
      tone(523, 0.18, 'triangle', 0.16, 0.14);
      tone(659, 0.22, 'triangle', 0.16, 0.28);
      tone(784, 0.4, 'triangle', 0.14, 0.42);
    },
    slingshot() { slide(220, 880, 0.5, 'sine', 0.14); },
    crash() { slide(180, 40, 0.35, 'square', 0.2); tone(90, 0.3, 'sawtooth', 0.14); },
    alarm() { tone(440, 0.16, 'square', 0.1); tone(440, 0.16, 'square', 0.1, 0.22); },
    anomaly() { slide(1200, 300, 0.6, 'sine', 0.1); },
    win() {
      [523, 659, 784, 1046, 1318].forEach((freq, i) => tone(freq, 0.35, 'triangle', 0.14, i * 0.16));
    },
    lose() { slide(392, 98, 1.1, 'triangle', 0.16); },
    /** A soft blip when a harvest or a purchase lands. */
    harvest() { tone(330, 0.1, 'sine', 0.12); tone(495, 0.14, 'sine', 0.1, 0.09); },
    /** A two-note dock chime. */
    dock() { tone(587, 0.2, 'sine', 0.13); tone(880, 0.3, 'sine', 0.11, 0.16); },
  };
}
