'use strict';

/* All room audio is synthesized here. Nothing is fetched. */
(function () {
  const LEVELS = {
    daktilo: 0.92,
    master: 0.85,
    rain: 0.22,
    forest: 0.1,
    ocean: 0,
    fire: 0,
    cafe: 0,
    white: 0,
    pink: 0,
    brown: 0,
  };

  let ctx = null;
  let ready = false;
  let whiteBuf = null;
  let pinkBuf = null;
  let brownBuf = null;

  const gain = {};

  function clamp01(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.min(1, Math.max(0, n));
  }

  function curve(v) {
    return Math.pow(clamp01(v), 1.12);
  }

  function ramp(node, value) {
    const param = node && node.gain ? node.gain : node;
    if (!param || typeof param.cancelScheduledValues !== 'function') return;
    const t = ctx.currentTime;
    const current = Number(param.value);
    param.cancelScheduledValues(t);
    param.setValueAtTime(Number.isFinite(current) ? current : 0, t);
    param.linearRampToValueAtTime(Math.max(0, value), t + 0.12);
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

  function brownBuffer(seconds) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, n, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.4;
    }
    return buffer;
  }

  function impulse(seconds, decay) {
    const n = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
      }
    }
    return buffer;
  }

  function loopSource(buffer) {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.start();
    return src;
  }

  function filteredLoop(buffer, type, freq, q) {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    if (q) filter.Q.value = q;
    loopSource(buffer).connect(filter);
    return filter;
  }

  function apply(name) {
    if (!ready) return;
    const t = curve(LEVELS[name] || 0);
    if (name === 'forest') {
      ramp(gain.wind, t * 0.22);
      ramp(gain.birds, t * 0.7);
      return;
    }
    const scale = {
      daktilo: 1,
      master: 1,
      rain: 1,
      ocean: 0.7,
      fire: 0.6,
      cafe: 0.5,
      white: 0.14,
      pink: 0.16,
      brown: 0.2,
    }[name];
    if (gain[name] && scale != null) ramp(gain[name], t * scale);
  }

  function burst(dest, peak, attack, release, when) {
    const t = when == null ? ctx.currentTime : when;
    const node = ctx.createGain();
    const p = Math.max(0.0002, peak);
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(p, t + Math.max(0.001, attack));
    node.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.004, attack + release));
    node.connect(dest);
    return { node: node, t: t };
  }

  function hash(ch) {
    if (!ch) return 7;
    let h = 0;
    for (let i = 0; i < ch.length; i++) h = (h + ch.charCodeAt(i) * 17) % 97;
    return h;
  }

  function hit(kind, ch) {
    if (!ready) return;
    const dest = gain.daktilo;
    const h = hash(ch || kind || '');
    const now = ctx.currentTime;

    const click = ctx.createBufferSource();
    click.buffer = whiteBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = kind === 'space' ? 380 : 900 + (h % 12) * 90;
    const clickEnv = burst(dest, kind === 'backspace' ? 0.24 : kind === 'space' ? 0.3 : 0.46, 0.001, kind === 'return' ? 0.05 : 0.026, now);
    click.connect(hp);
    hp.connect(clickEnv.node);
    click.start(now, Math.random() * 0.8, 0.045);

    if (kind === 'key' || kind === 'space') {
      const body = ctx.createOscillator();
      body.type = 'triangle';
      const f = kind === 'space' ? 86 : 128 + (h % 9) * 14;
      body.frequency.setValueAtTime(f, now);
      body.frequency.exponentialRampToValueAtTime(46, now + 0.07);
      const bodyEnv = burst(dest, kind === 'space' ? 0.38 : 0.3, 0.002, 0.08, now);
      body.connect(bodyEnv.node);
      body.start(now);
      body.stop(now + 0.09);

      if (kind === 'key') {
        const metal = ctx.createOscillator();
        metal.type = 'square';
        metal.frequency.value = 1700 + (h % 8) * 70;
        const metalFilter = ctx.createBiquadFilter();
        metalFilter.type = 'highpass';
        metalFilter.frequency.value = 1400;
        const metalEnv = burst(dest, 0.055, 0.001, 0.02, now);
        metal.connect(metalFilter);
        metalFilter.connect(metalEnv.node);
        metal.start(now);
        metal.stop(now + 0.03);
      }
    }

    if (kind === 'return') {
      const slide = ctx.createBufferSource();
      slide.buffer = whiteBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 0.7;
      bp.frequency.setValueAtTime(980, now);
      bp.frequency.exponentialRampToValueAtTime(180, now + 0.18);
      const slideEnv = burst(dest, 0.32, 0.012, 0.2, now);
      slide.connect(bp);
      bp.connect(slideEnv.node);
      slide.start(now, 0.1, 0.22);

      const clack = ctx.createOscillator();
      clack.type = 'triangle';
      clack.frequency.setValueAtTime(170, now + 0.15);
      clack.frequency.exponentialRampToValueAtTime(48, now + 0.24);
      const clackEnv = burst(dest, 0.4, 0.002, 0.09, now + 0.15);
      clack.connect(clackEnv.node);
      clack.start(now + 0.15);
      clack.stop(now + 0.26);
    }
  }

  function bell() {
    if (!ready) return;
    const t = ctx.currentTime;
    [2093, 2637].forEach(function (freq, i) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const node = ctx.createGain();
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(i === 0 ? 0.14 : 0.06, t + 0.008);
      node.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(node);
      node.connect(gain.daktilo);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  function chirp() {
    const night = document.documentElement.dataset.time === 'gece';
    const t = ctx.currentTime + 0.02;
    if (night) {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = 3700 + Math.random() * 500;
      const node = ctx.createGain();
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(0.04, t + 0.01);
      node.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(node);
      node.connect(gain.birds);
      osc.start(t);
      osc.stop(t + 0.18);
      return;
    }
    const base = 1700 + Math.random() * 1800;
    const notes = Math.random() < 0.45 ? 2 : 3;
    for (let i = 0; i < notes; i++) {
      const when = t + i * 0.11;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const f = base * (0.92 + Math.random() * 0.2);
      osc.frequency.setValueAtTime(f, when);
      osc.frequency.exponentialRampToValueAtTime(Math.max(200, f * (0.8 + Math.random() * 0.35)), when + 0.09);
      const node = ctx.createGain();
      node.gain.setValueAtTime(0.0001, when);
      node.gain.exponentialRampToValueAtTime(0.07, when + 0.015);
      node.gain.exponentialRampToValueAtTime(0.0001, when + 0.12);
      osc.connect(node);
      node.connect(gain.birds);
      osc.start(when);
      osc.stop(when + 0.14);
    }
  }

  function crackle() {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = whiteBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700 + Math.random() * 2600;
    bp.Q.value = 0.55;
    const env = burst(gain.fire, 0.18 + Math.random() * 0.4, 0.004, 0.03 + Math.random() * 0.07, t);
    src.connect(bp);
    bp.connect(env.node);
    src.start(t, Math.random(), 0.12);
  }

  function clink() {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 1300 + Math.random() * 1700;
    const env = burst(gain.cafe, 0.05, 0.002, 0.1, t);
    osc.connect(env.node);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  function rainDrop() {
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = whiteBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400 + Math.random() * 3200;
    const env = burst(gain.rain, 0.12 + Math.random() * 0.28, 0.002, 0.018 + Math.random() * 0.03, t);
    src.connect(hp);
    hp.connect(env.node);
    src.start(t, Math.random(), 0.05);
  }

  function later(ms, fn) {
    function tick() {
      if (!ready) {
        setTimeout(tick, 250);
        return;
      }
      if (!document.hidden) {
        try { fn(); } catch (err) { /* keep the room alive if one voice fails */ }
      }
      setTimeout(tick, ms());
    }
    setTimeout(tick, ms());
  }

  function build() {
    whiteBuf = noiseBuffer(2);
    pinkBuf = pinkBuffer(2);
    brownBuf = brownBuffer(2);

    const master = ctx.createGain();
    master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.knee.value = 10;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    master.connect(comp);
    comp.connect(ctx.destination);

    const verb = ctx.createConvolver();
    verb.buffer = impulse(0.45, 2.6);
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    verb.connect(wet);
    wet.connect(master);

    gain.daktilo = ctx.createGain();
    gain.daktilo.connect(master);
    gain.daktilo.connect(verb);

    gain.master = ctx.createGain();
    gain.master.connect(master);

    const outside = ctx.createBiquadFilter();
    outside.type = 'lowpass';
    outside.frequency.value = 4800;
    outside.connect(gain.master);

    function userGain(name, parent) {
      const node = ctx.createGain();
      node.gain.value = 0;
      node.connect(parent);
      gain[name] = node;
      return node;
    }

    const rainBus = userGain('rain', outside);
    const rainBed = ctx.createGain();
    rainBed.gain.value = 0.42;
    filteredLoop(whiteBuf, 'bandpass', 1700, 0.55).connect(rainBed);
    rainBed.connect(rainBus);

    gain.wind = ctx.createGain();
    gain.birds = ctx.createGain();
    gain.wind.connect(outside);
    gain.birds.connect(outside);
    const windBed = ctx.createGain();
    windBed.gain.value = 1;
    filteredLoop(pinkBuf, 'lowpass', 520, 0.7).connect(windBed);
    windBed.connect(gain.wind);

    const oceanBus = userGain('ocean', outside);
    const oceanBed = ctx.createGain();
    oceanBed.gain.value = 0.85;
    filteredLoop(brownBuf, 'lowpass', 420, 0.6).connect(oceanBed);
    oceanBed.connect(oceanBus);
    const tide = ctx.createOscillator();
    tide.frequency.value = 0.07;
    const tideDepth = ctx.createGain();
    tideDepth.gain.value = 0.35;
    tide.connect(tideDepth);
    tideDepth.connect(oceanBed.gain);
    oceanBed.gain.value = 0.55;
    tide.start();

    const fireBus = userGain('fire', gain.master);
    const rumble = ctx.createGain();
    rumble.gain.value = 0.35;
    filteredLoop(brownBuf, 'lowpass', 180, 0.5).connect(rumble);
    rumble.connect(fireBus);

    const cafeBus = userGain('cafe', outside);
    const murmur = ctx.createGain();
    murmur.gain.value = 0.55;
    filteredLoop(pinkBuf, 'bandpass', 900, 0.45).connect(murmur);
    murmur.connect(cafeBus);

    userGain('white', gain.master);
    loopSource(whiteBuf).connect(gain.white);
    const whiteTrim = 0.35;
    gain.white.gain.value = 0;
    gain._whiteTrim = whiteTrim;

    userGain('pink', gain.master);
    loopSource(pinkBuf).connect(gain.pink);
    userGain('brown', gain.master);
    loopSource(brownBuf).connect(gain.brown);

    ['daktilo', 'master', 'rain', 'forest', 'ocean', 'fire', 'cafe', 'white', 'pink', 'brown'].forEach(apply);

    later(function () {
      return LEVELS.forest > 0.02 ? 600 + Math.random() * 2400 : 1400;
    }, function () {
      if (LEVELS.forest > 0.02) chirp();
    });
    later(function () {
      return LEVELS.fire > 0.02 ? 50 + Math.random() * 140 : 500;
    }, function () {
      if (LEVELS.fire > 0.02) crackle();
    });
    later(function () {
      return LEVELS.cafe > 0.02 ? 900 + Math.random() * 2200 : 1600;
    }, function () {
      if (LEVELS.cafe > 0.02) clink();
    });
    later(function () {
      return LEVELS.rain > 0.02 ? 30 + Math.random() * 70 : 600;
    }, function () {
      if (LEVELS.rain > 0.02) rainDrop();
    });
  }

  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (ready) ctx.resume();
  });

  window.DaktiloAudio = {
    levels: LEVELS,
    start: function () {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) {
        ctx = new AC();
        build();
        ready = true;
        ['daktilo', 'master', 'rain', 'forest', 'ocean', 'fire', 'cafe', 'white', 'pink', 'brown'].forEach(apply);
      }
      if (ctx.state === 'suspended') ctx.resume();
    },
    set: function (name, value) {
      if (!(name in LEVELS)) return;
      LEVELS[name] = clamp01(value);
      apply(name);
    },
    hit: hit,
    bell: bell,
  };
})();
