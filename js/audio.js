'use strict';

/* The typewriter is synthesized here. Nothing is fetched. */
(function () {
  const LEVELS = { daktilo: 0.92 };
  const NAMES = Object.keys(LEVELS);

  let ctx = null;
  let ready = false;
  let whiteBuf = null;
  let pinkBuf = null;
  const gain = {};

  function clamp01(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.min(1, Math.max(0, n));
  }

  function curve(v) {
    return Math.pow(clamp01(v), 1.25);
  }

  function glide(param, value, immediate) {
    if (!param || !ctx) return;
    const target = Math.max(0, value);
    const t = ctx.currentTime;
    try { param.cancelScheduledValues(t); } catch (err) { /* a fresh param has nothing queued */ }
    try {
      if (immediate || target === 0) param.setValueAtTime(target, t);
      else param.setTargetAtTime(target, t, 0.045);
    } catch (err) {
      try { param.setValueAtTime(target, t + 0.03); } catch (e) { param.value = target; }
    }
  }

  function apply(name, immediate) {
    if (!ready || !gain[name]) return;
    glide(gain[name].gain, curve(LEVELS[name] || 0), immediate);
  }

  function noiseBuffer(seconds) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function pinkBuffer(seconds) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
      b6 = white * 0.115926;
    }
    return buffer;
  }

  function impulse(seconds, decay) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
    }
    return buffer;
  }

  function burst(dest, peak, attack, release, when) {
    const t = when == null ? ctx.currentTime : when;
    const node = ctx.createGain();
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + Math.max(0.001, attack));
    node.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.004, attack + release));
    node.connect(dest);
    return node;
  }

  function hash(ch) {
    if (!ch) return 7;
    let h = 0;
    for (let i = 0; i < ch.length; i++) h = (h + ch.charCodeAt(i) * 17) % 97;
    return h;
  }

  function noiseTick(dest, when, freq, q, peak, release, dur) {
    const src = ctx.createBufferSource();
    src.buffer = whiteBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = q ? 'bandpass' : 'highpass';
    filter.frequency.value = freq;
    if (q) filter.Q.value = q;
    src.connect(filter);
    filter.connect(burst(dest, peak, 0.001, release, when));
    src.start(when, Math.random() * 1.5, dur || 0.05);
  }

  function tone(dest, when, freq, endFreq, peak, release, type) {
    const osc = ctx.createOscillator();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(Math.max(40, freq), when);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), when + release);
    osc.connect(burst(dest, peak, 0.002, release, when));
    osc.start(when);
    osc.stop(when + release + 0.02);
  }

  function ensureRunning(retry) {
    if (ctx.state !== 'suspended') return false;
    ctx.resume().then(() => {
      if (ctx.state === 'running') retry();
    }).catch(() => {});
    return true;
  }

  function hit(kind, ch) {
    if (!ready || LEVELS.daktilo < 0.008) return;
    if (ensureRunning(() => hit(kind, ch))) return;
    const dest = gain.daktilo;
    const h = hash(ch || kind || '');
    const now = ctx.currentTime;
    if (kind === 'return') {
      const src = ctx.createBufferSource();
      src.buffer = pinkBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.8;
      bp.frequency.setValueAtTime(1400, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 0.16);
      src.connect(bp);
      bp.connect(burst(dest, 0.34, 0.01, 0.16, now));
      src.start(now, 0.2, 0.2);
      tone(dest, now + 0.14, 150, 55, 0.42, 0.08, 'triangle');
      return;
    }
    if (kind === 'backspace') {
      noiseTick(dest, now, 2200 + (h % 5) * 180, 0, 0.22, 0.018, 0.03);
      tone(dest, now, 210, 90, 0.12, 0.04, 'triangle');
      return;
    }
    if (kind === 'space') {
      noiseTick(dest, now, 700, 0.7, 0.26, 0.03, 0.04);
      tone(dest, now, 78, 46, 0.36, 0.09, 'triangle');
      return;
    }
    noiseTick(dest, now, 1500 + (h % 10) * 140, 0, 0.3, 0.02, 0.03);
    tone(dest, now, 150 + (h % 7) * 16, 70, 0.22, 0.055, 'triangle');
  }

  function bell() {
    if (!ready || LEVELS.daktilo < 0.008) return;
    if (ensureRunning(bell)) return;
    const t = ctx.currentTime;
    const dest = gain.daktilo;
    noiseTick(dest, t, 3200, 1.2, 0.08, 0.02, 0.03);
    [1760, 2217].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const node = ctx.createGain();
      const peak = i === 0 ? 0.15 : 0.06;
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(peak, t + 0.005);
      node.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(node);
      node.connect(dest);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  }

  function build() {
    whiteBuf = noiseBuffer(2);
    pinkBuf = pinkBuffer(2);

    const out = ctx.createGain();
    out.gain.value = 0.92;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 4;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.08;
    out.connect(limiter);
    limiter.connect(ctx.destination);

    gain.daktilo = ctx.createGain();
    gain.daktilo.gain.value = 0;
    gain.daktilo.connect(out);
    const verb = ctx.createConvolver();
    verb.buffer = impulse(0.26, 3.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.14;
    gain.daktilo.connect(verb);
    verb.connect(wet);
    wet.connect(out);
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (ready) ctx.resume();
  });

  window.DaktiloAudio = {
    levels: LEVELS,
    start: function () {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (!ready) {
        build();
        ready = true;
        NAMES.forEach((name) => apply(name, true));
      }
      if (ctx.state === 'suspended') ctx.resume();
    },
    set: function (name, value) {
      if (!(name in LEVELS)) return;
      LEVELS[name] = clamp01(value);
      if (ctx && ctx.state === 'suspended') ctx.resume();
      apply(name, false);
    },
    hit: hit,
    bell: bell,
  };
})();
