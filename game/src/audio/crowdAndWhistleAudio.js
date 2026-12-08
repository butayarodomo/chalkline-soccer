/**
 * Pure Web Audio synthesizer for referee whistles, kicks, woodwork clangs, net swish, and crowd roar.
 */
export function createMatchAudio() {
  let ctx = null;
  let crowdGain = null;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
      const bufSize = ctx.sampleRate * 2;
      const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.25;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 420;
      filter.Q.value = 0.8;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;
      src.connect(filter);
      filter.connect(crowdGain);
      crowdGain.connect(ctx.destination);
      src.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function playNoiseBurst(dur, freq, q, vol) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 3.5);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(now);
  }

  function playTone(freq, endFreq, dur, type, vol) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playWhistle(longBlast) {
    if (!ctx) return;
    const dur = longBlast ? 0.42 : 0.19;
    playTone(2780, 2920, dur, 'triangle', 0.09);
    playTone(2840, 2760, dur, 'sine', 0.06);
  }

  return {
    unlock() {
      ensureContext();
    },
    flushQueue(state) {
      if (state.muted || !ctx) {
        if (crowdGain && ctx) crowdGain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        state.soundQueue.length = 0;
        return;
      }
      const bedLevel = state.phase === 'live' ? 0.03 + state.crowd.anticipation * 0.04 : state.phase === 'goalCelebration' ? 0.14 : 0.01;
      if (crowdGain) crowdGain.gain.setTargetAtTime(bedLevel, ctx.currentTime, 0.08);

      while (state.soundQueue.length > 0) {
        const evt = state.soundQueue.shift();
        if (evt === 'kickPass') playTone(145, 58, 0.09, 'sine', 0.18);
        else if (evt === 'kickShot') {
          playTone(170, 44, 0.16, 'triangle', 0.28);
          playNoiseBurst(0.11, 800, 1.0, 0.14);
        } else if (evt === 'ballBounce') playTone(110, 62, 0.06, 'sine', 0.07);
        else if (evt === 'tackleThud') playNoiseBurst(0.14, 340, 1.1, 0.20);
        else if (evt === 'postClang') playTone(740, 690, 0.36, 'triangle', 0.22);
        else if (evt === 'netSwish') playNoiseBurst(0.26, 2200, 1.4, 0.16);
        else if (evt === 'goalRoar') {
          playWhistle(false);
          playNoiseBurst(1.1, 560, 0.7, 0.26);
        } else if (evt === 'whistleShort') playWhistle(false);
        else if (evt === 'whistleFull') playWhistle(true);
      }
    },
  };
}
