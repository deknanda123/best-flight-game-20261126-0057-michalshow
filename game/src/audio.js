// Skylark Ring Run — WebAudio synthesis only. No audio files: a low
// engine hum that follows the throttle, a bright chime for a ring and a
// low thud for a hit. Everything starts on a user gesture.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineOsc2 = null;
  let engineGain = null;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc2 = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOsc.type = 'sawtooth';
      engineOsc2.type = 'square';
      engineOsc.frequency.value = 62;
      engineOsc2.frequency.value = 93;
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = 420;
      engineOsc.connect(filter); engineOsc2.connect(filter);
      filter.connect(engineGain); engineGain.connect(ctx.destination);
      engineOsc.start(); engineOsc2.start();
    } catch { ctx = null; }
  }
  function setEngine(throttle, speedKnots) {
    if (!ctx || !engineOsc) return;
    const t = ctx.currentTime;
    engineOsc.frequency.setTargetAtTime(52 + throttle * 55, t, 0.1);
    engineOsc2.frequency.setTargetAtTime(78 + throttle * 82, t, 0.1);
    engineGain.gain.setTargetAtTime(0.018 + throttle * 0.03 + speedKnots * 0.00004, t, 0.1);
  }
  function blip(freq, when, dur, vol, type) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, ctx.currentTime + when);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + when + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + when + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(ctx.currentTime + when); osc.stop(ctx.currentTime + when + dur + 0.05);
  }
  return {
    ensure,
    setEngine,
    ring() { blip(880, 0, 0.35, 0.16); blip(1318, 0.09, 0.45, 0.14); },
    hit() { blip(110, 0, 0.4, 0.22, 'sawtooth'); blip(55, 0.05, 0.5, 0.2, 'square'); },
    click() { blip(660, 0, 0.08, 0.08); },
    stopEngine() { if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.1); },
  };
}
