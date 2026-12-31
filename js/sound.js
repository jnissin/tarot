/* Every sound is synthesized with Web Audio, so there are no audio files to load.
   Phones only allow sound after a tap, so unlock() is called from every gesture until it runs. */
window.Sound = (() => {
  let ctx, master, room, noise, hands;
  let on = true;
  const VOLUME = 1.8;
  try { on = localStorage.getItem("tarot-sound") !== "off"; } catch {}

  const rand = (a, b) => a + Math.random() * (b - a);

  /* An iPhone on silent mutes Web Audio unless the page says that it plays sound on purpose.
     That also pauses other music, so it is given back when the sound is turned off. */
  function claim() {
    try { if (navigator.audioSession) navigator.audioSession.type = on ? "playback" : "auto"; } catch {}
  }

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = on ? VOLUME : 0;
    master.connect(ctx.destination);

    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    hands = ctx.createGain(); // the shuffle goes through here, so that it can stop short
    hands.connect(master);

    // A soft room, made from decaying noise.
    const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
    }
    room = ctx.createConvolver();
    room.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    room.connect(wet).connect(master);

    ambience();
    return true;
  }

  function unlock() {
    if (!on) return;
    if (!ctx) { claim(); if (!build()) return; }
    if (ctx.state !== "running" && !document.hidden) ctx.resume().catch(() => {});
  }

  const ready = () => ctx && on && ctx.state === "running";

  /* A shaped burst of filtered noise: the basis of every paper sound. */
  function paper(at, dur, from, to, gain, q = 0.9, out = master) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise;
    f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(from, at);
    f.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f).connect(g).connect(out);
    s.start(at, rand(0, 1.5), dur + 0.05);
  }

  function thud(at, gain = 0.16, out = master) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, at);
    o.frequency.exponentialRampToValueAtTime(55, at + 0.1);
    g.gain.setValueAtTime(gain, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
    o.connect(g).connect(out);
    o.start(at); o.stop(at + 0.16);
  }

  function riffle(ms) {
    if (!ready()) return;
    const t = ctx.currentTime, span = ms / 1000;
    paper(t, span * 0.3, 700, 1500, 0.05, 0.9, hands);
    for (let i = 0; i < 24; i++) {
      paper(t + span * (0.36 + 0.5 * (i / 24)) + rand(0, 0.006), 0.022, rand(2200, 4200), rand(1400, 2200), rand(0.09, 0.2), 1.4, hands);
    }
    thud(t + span * 0.92, 0.09, hands);
  }
  function wash(ms) {
    if (!ready()) return;
    const t = ctx.currentTime, span = ms / 1000;
    for (let i = 0; i < 5; i++) paper(t + span * i / 5.5, span * 0.34, rand(600, 1000), rand(1500, 2600), 0.07, 0.9, hands);
  }
  /* The shuffle breaks off, and the deck is tapped even. */
  function square() {
    if (!ready()) return;
    const t = ctx.currentTime, old = hands;
    old.gain.setTargetAtTime(0, t, 0.04);
    setTimeout(() => old.disconnect(), 2000);
    hands = ctx.createGain();
    hands.connect(master);
    paper(t, 0.42, 1900, 700, 0.09);
    paper(t + 0.78, 0.04, 2600, 1000, 0.13);
    thud(t + 0.78, 0.13);
  }
  /* A card slips back among the others. */
  function tuck() {
    if (!ready()) return;
    const t = ctx.currentTime;
    paper(t, 0.28, 2200, 800, 0.1);
    paper(t + 0.27, 0.035, 3200, 1300, 0.2, 1.2);
    thud(t + 0.28, 0.09);
  }
  function spread(ms) {
    if (!ready()) return;
    const t = ctx.currentTime, n = 34;
    for (let i = 0; i < n; i++) paper(t + (ms / 1000) * i / n, 0.03, rand(1800, 3000), rand(1200, 1800), rand(0.04, 0.1), 1.3);
  }
  function slide() {
    if (!ready()) return;
    const t = ctx.currentTime;
    paper(t, 0.42, 700, 2600, 0.12);
    paper(t + 0.62, 0.05, 2400, 900, 0.14);
    thud(t + 0.63, 0.13);
  }
  function gather() {
    if (!ready()) return;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) paper(t + i * 0.09, 0.4, 2200, 600, 0.09);
    thud(t + 0.55, 0.15);
  }
  function flip() {
    if (!ready()) return;
    const t = ctx.currentTime;
    paper(t, 0.24, 900, 3200, 0.13);
    paper(t + 0.42, 0.045, 3600, 1300, 0.24, 1.2);
    thud(t + 0.43, 0.14);
  }

  /* A bell as the picture appears: higher for each position, darker when reversed. */
  function bell(position, reversed) {
    if (!ready()) return;
    const t = ctx.currentTime, root = [146.83, 174.61, 220][position] * (reversed ? 0.75 : 1);
    [[1, 0.09, 4.5], [2, 0.05, 3.6], [reversed ? 2.4 : 3, 0.025, 2.6], [5.4, 0.008, 1.2]].forEach(([k, gain, dur]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = root * k;
      o.detune.value = rand(-4, 4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); g.connect(room);
      o.start(t); o.stop(t + dur + 0.1);
    });
  }

  /* A hearth: low rumble, a slow chord far away, and now and then a crackle. */
  function ambience() {
    const out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime);
    out.gain.linearRampToValueAtTime(1, ctx.currentTime + 5);
    out.connect(master);

    const rumble = ctx.createBufferSource(), low = ctx.createBiquadFilter(), rg = ctx.createGain();
    rumble.buffer = noise; rumble.loop = true;
    low.type = "lowpass"; low.frequency.value = 170;
    rg.gain.value = 0.07;
    rumble.connect(low).connect(rg).connect(out);
    rumble.start();

    [[73.42, 0.02, 0.05], [110, 0.014, 0.037], [146.83, 0.009, 0.061], [174.61, 0.006, 0.029]].forEach(([hz, gain, rate]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      o.frequency.value = hz; g.gain.value = gain;
      lfo.frequency.value = rate; depth.gain.value = gain * 0.8;
      lfo.connect(depth).connect(g.gain);
      o.connect(g); g.connect(out); g.connect(room);
      o.start(); lfo.start();
    });

    (function crackle() {
      if (ready()) {
        const t = ctx.currentTime, n = Math.random() < 0.2 ? 4 : 1;
        for (let i = 0; i < n; i++) paper(t + rand(0, 0.12), rand(0.006, 0.02), rand(1500, 5000), rand(900, 2000), rand(0.02, 0.07), 2);
      }
      setTimeout(crackle, rand(150, 1300));
    })();
  }

  function toggle() {
    on = !on;
    try { localStorage.setItem("tarot-sound", on ? "on" : "off"); } catch {}
    if (ctx) master.gain.setTargetAtTime(on ? VOLUME : 0, ctx.currentTime, 0.08);
    if (on) { claim(); unlock(); }
    else setTimeout(() => { if (!on) { ctx?.suspend(); claim(); } }, 500); // once it has faded out
    return on;
  }

  /* Rings a bell from Settings. No browser tells a page about the silent switch or the volume,
     so this can only say whether the sound is playing, and what else to look at. */
  async function test() {
    unlock();
    for (let i = 0; i < 20 && !ready(); i++) await new Promise(r => setTimeout(r, 50));
    if (!ready()) return "The browser held it back. Tap again.";
    bell(1, false);
    return matchMedia("(pointer: coarse)").matches ? "Can’t hear it? Turn off silent mode and turn up the volume." : "Can’t hear it? Turn up the volume.";
  }

  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (on) ctx.resume().catch(() => {});
  });

  return { unlock, toggle, test, riffle, wash, square, tuck, spread, slide, gather, flip, bell, get on() { return on; }, get state() { return ctx ? ctx.state : "none"; } };
})();
