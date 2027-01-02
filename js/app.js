/* The table: shuffle, draw three, turn them over, read, begin again.
   Stages (on <body data-stage>): deck -> draw -> read. */
(() => {
  Lang.fill();
  const ui = LOCALE.ui, { format } = Lang;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const GLOW = { major: "#b98a34", wands: "#b4502a", cups: "#3c7391", swords: "#74899a", pentacles: "#7f8a35" };
  const KEY = "tarot-reading";

  const body = document.body, deckEl = $("#deck"), fan = $("#fan"), wheel = $("#wheel");
  const cue = $("#cue"), next = $("#next"), after = $("#after"), together = $("#together"), reading = $("#reading"), lens = $("#lens"), explained = $("#explained"), chronicle = $("#chronicle");
  const slots = $$(".slot"), places = $$(".place"), names = $$(".name"), whens = $$(".when"), other = $("#other");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sleep = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 30) : ms));
  const move = (el, frames, opts) => el.animate(frames, { easing: "cubic-bezier(.22,.8,.24,1)", ...opts, ...(calm.matches ? { duration: 1, delay: 0 } : {}) });

  let order = [];       // the shuffled deck: { id, rev }
  let drawn = [];       // up to three: { id, rev, at, shown }
  let open = null;      // which position is being read, or "all" for Claude's reading
  let told = null;      // Claude's reading: { text, done, error: null or { code, detail } }
  let began = 0;        // when the deck was shuffled
  let busy = false;
  let reversals = true;
  try { reversals = localStorage.getItem("tarot-reversals") !== "off"; } catch {}

  /* ---------- the spread: what the three places stand for ---------- */
  const SPREAD = "tarot-spread";
  const byId = id => SPREADS.find(s => s.id === id) || SPREADS[0];
  let layout = SPREADS[0]; // stays through "Start over", and is remembered for the next visit
  try { layout = byId(localStorage.getItem(SPREAD)); } catch {}
  const titled = l => l.places.join(", ");
  const following = () => SPREADS[(SPREADS.indexOf(layout) + 1) % SPREADS.length];
  function showLayout() {
    whens.forEach((el, i) => { el.textContent = layout.places[i]; });
    other.textContent = format(ui.otherSpread, { places: titled(following()) });
    document.title = titled(layout);
  }
  function swap() {
    layout = following();
    try { localStorage.setItem(SPREAD, layout.id); } catch {}
    showLayout();
    whens.forEach((el, i) => move(el, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 600, delay: i * 90, fill: "backwards" }));
    move(other, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 270, fill: "backwards" });
    prompt();
  }
  other.addEventListener("click", swap);

  /* ---------- keeping the reading through an accidental refresh ---------- */
  const stage = () => body.dataset.stage;
  function save() {
    try {
      if (stage() === "deck") sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, JSON.stringify({ lang: Lang.lang, spread: layout.id, order, drawn, open, began, told: kept() }));
    } catch {}
  }
  /* What the Teller has said so far. If the page is lost before the end, the beginning is still there. */
  const kept = () => !told?.text ? null : told.done ? told : { ...told, text: told.text.trimEnd(), error: told.error || { code: "cut-short" } };
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); }); // a phone may drop the page after this
  function restore() {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY));
      if (!s || s.order.length !== Deck.cards.length) return false;
      ({ order, drawn, open, began = Date.now(), told = null } = s);
      layout = byId(s.spread);
      if ((s.lang || "en") !== Lang.lang) told = null; // the cards change language, a story cannot
      if (told) said = told.text.length;
      else if (open === "all") open = 2;
      return true;
    } catch { return false; }
  }

  /* Change the layout, then let everything glide from where it was. */
  function glide(change, ms = 800, how = {}, late = 0) { // late: how much of the time passes before new things appear
    const els = $$(".when, .place, .name, .cue");
    const before = els.map(e => e.getBoundingClientRect());
    change();
    els.forEach((el, i) => {
      const a = before[i], b = el.getBoundingClientRect();
      if (!b.width) return;
      if (!a.width) { move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms * (1 - late), delay: ms * late, fill: "backwards" }); return; }
      const k = el.matches(".cue") ? 1 : a.width / b.width;
      const dx = el.matches(".cue") ? a.left + a.width / 2 - b.left - b.width / 2 : a.left - b.left;
      move(el, [
        { transformOrigin: "0 0", transform: `translate(${dx}px, ${a.top - b.top}px) scale(${k})` },
        { transformOrigin: "0 0", transform: "none" }
      ], { duration: ms, ...how });
    });
  }

  /* ---------- words ---------- */
  function say(text) {
    if (cue.textContent === text) return;
    cue.getAnimations().forEach(a => a.cancel());
    cue.textContent = text;
    move(cue, [{ opacity: 0 }, { opacity: 1 }], { duration: 600 });
  }
  function prompt() {
    const waiting = drawn.findIndex(d => !d.shown);
    const at = stage() === "draw" ? drawn.length : stage() === "read" ? waiting : -1;
    slots.forEach((s, i) => {
      s.classList.toggle("now", i === at);
      s.classList.toggle("open", stage() === "read" && (i === open || open === "all"));
    });
    const finished = stage() === "read" && waiting < 0;
    after.hidden = !finished;
    cue.hidden = finished;
    together.hidden = !Claude.ready && !told;
    offer();
    if (finished) {
      together.setAttribute("aria-pressed", open === "all");
      if (Claude.ready && !told) Claude.load().catch(() => {}); // so that the button answers at once
    }
    if (stage() === "deck") say(layout.begin);
    else if (stage() === "draw") {
      say((rot.max > 0 ? layout.chooseSwipe : layout.choose)[Math.min(at, 2)]); // the third card is still in the air when at is 3
    } else if (!finished) say(layout.turn[waiting]);
  }

  /* ---------- the backs ---------- */
  /* Worn in six ways, in no visible order, and never the same within three cards. The wear belongs to the place in the fan
     and not to the card, so that no card can be known by its back. It is the same every time, also after a refresh. */
  const wear = [];
  for (let n = 7; wear.length < Deck.cards.length;) {
    n = (n * 1103515245 + 12345) % 2147483648;
    const w = 1 + (n >> 16) % 6;
    if (!wear.slice(-2).includes(w)) wear.push(w);
  }
  /* The three on the table never share one: once a card is drawn, the others worn like it take the next wear. */
  function wornAs(at) {
    const i = drawn.findIndex(d => d.at === at), before = (i < 0 ? drawn : drawn.slice(0, i)).map(d => wornAs(d.at));
    let w = wear[at];
    while (before.includes(w)) w = w % 6 + 1;
    return w;
  }
  const back = at => `<span class="back w${wornAs(+at)}"></span>`;

  /* ---------- the deck ---------- */
  const LEAVES = 14;
  const rest = i => `translate(${-i * 0.35}px, ${-i * 0.7}px)`;
  const leaves = Array.from({ length: LEAVES }, (_, i) => {
    const el = document.createElement("span");
    el.className = "leaf";
    el.innerHTML = back(i);
    el.style.transform = rest(i);
    deckEl.append(el);
    return el;
  });

  async function riffle(ms) {
    Sound.riffle(ms);
    leaves.forEach((el, i) => {
      const side = i % 2 ? 1 : -1, fall = 0.52 + 0.36 * (i / LEAVES);
      move(el, [
        { transform: rest(i), easing: "cubic-bezier(.4,0,.2,1)" },
        { transform: `translate(${side * 60}%, ${-i * 0.7}px) rotate(${side * 7}deg)`, offset: 0.34 },
        { transform: `translate(${side * 56}%, ${-i * 0.7 - 6}px) rotate(${side * 4}deg)`, offset: fall - 0.12, easing: "cubic-bezier(.5,0,.3,1)" },
        { transform: rest(i), offset: Math.min(1, fall + 0.12) },
        { transform: rest(i) }
      ], { duration: ms, easing: "linear" });
    });
    await sleep(ms);
  }
  async function wash(ms) {
    Sound.wash(ms);
    leaves.forEach((el, i) => {
      const a = (i / LEAVES) * Math.PI * 2;
      const at = turn => `translate(${Math.cos(a + turn) * 92}%, ${Math.sin(a + turn) * 20}%) rotate(${(turn * 40 + i * 13) % 50 - 25}deg)`;
      move(el, [
        { transform: rest(i), easing: "ease-out" },
        { transform: at(0), offset: 0.25 }, { transform: at(1.3), offset: 0.42 },
        { transform: at(2.6), offset: 0.6 }, { transform: at(3.9), offset: 0.77, easing: "ease-in-out" },
        { transform: rest(i) }
      ], { duration: ms, easing: "linear" });
    });
    await sleep(ms);
  }

  /* A tap starts the shuffle and the next tap ends it; holding and letting go works too.
     Left alone, it ends by itself. */
  const LONGEST = 12000, SHORTEST = 900; // a double tap still gets a proper shuffle
  const line = document.createElement("span"); // drains toward the middle as the time runs out
  line.className = "time";
  deckEl.prepend(line);
  let finish = null, startedAt = 0, pressedAt = 0; // finish: ends the shuffle that is going on
  async function shuffle() {
    let over = false;
    const ended = new Promise(r => { finish = () => { over = true; r(); }; });
    const last = setTimeout(finish, LONGEST);
    startedAt = performance.now();
    other.disabled = true; // the places are settled before the cards are
    say(ui.shuffling);
    const drain = line.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: LONGEST, fill: "forwards" });
    line.classList.add("on");
    let pace = 1, turn = 0;
    do {
      await Promise.race([ended, turn % 3 === 2 ? wash(1500 / pace) : riffle(820 / pace)]);
      turn++;
      pace = Math.min(1.5, pace + 0.07);
    } while (!over && !document.hidden);
    clearTimeout(last);
    finish = null;
    busy = true; // until the cards lie ready, a tap too many does nothing
    drain.pause(); // it fades out where it stopped
    line.classList.remove("on");
    order = Deck.shuffled();
    began = Date.now();
    drawn = []; open = null;
    await square();
    await spreadFan();
    busy = false;
  }
  const enough = () => setTimeout(finish, Math.max(0, SHORTEST - (performance.now() - startedAt)));
  /* From wherever they are, the cards come together, and the deck is tapped even on the table. */
  async function square() {
    Sound.square();
    move(cue, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
    const from = leaves.map(el => getComputedStyle(el).transform);
    leaves.forEach((el, i) => {
      el.getAnimations().forEach(a => a.cancel());
      move(el, [{ transform: from[i] }, { transform: rest(i) }], { duration: 440, delay: i * 8, fill: "backwards", easing: "cubic-bezier(.35,.1,.2,1)" });
    });
    await sleep(540);
    move(deckEl, [{ transform: "none" }, { transform: "translateY(-7px)", offset: 0.45 }, { transform: "none" }], { duration: 280, easing: "ease-in-out" });
    await sleep(340);
  }
  function press() {
    if (stage() !== "deck" || busy) return;
    if (finish) { enough(); return; }
    pressedAt = performance.now();
    shuffle();
  }
  function release() {
    if (finish && pressedAt && performance.now() - pressedAt > 450) enough();
    pressedAt = 0;
  }
  deckEl.addEventListener("pointerdown", e => { if (!e.button) press(); });
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  deckEl.addEventListener("click", e => { if (e.detail === 0) press(); }); // keyboard and screen readers
  deckEl.addEventListener("contextmenu", e => e.preventDefault());

  /* ---------- the fan: cards sit on the rim of a large wheel ---------- */
  const rot = { now: 0, max: 0, R: 1000, step: 0 };
  let picks = [];
  const angle = i => (i - (order.length - 1) / 2) * rot.step;

  function measureFan() {
    const W = fan.clientWidth, fw = picks[0].offsetWidth;
    const coarse = matchMedia("(pointer: coarse)").matches;
    const gap = Math.max(coarse ? 19 : 11, Math.min(W - 80 - fw, 1500) / (order.length - 1));
    rot.R = Math.max(620, W * 1.1);
    rot.step = gap / rot.R;
    const half = rot.step * (order.length - 1) / 2, seen = (W / 2 - fw / 2 - 14) / rot.R;
    rot.max = Math.max(0, half - seen);
    if (rot.max < 0.01) rot.max = 0;
    wheel.style.top = `${rot.R + 56}px`;
    fan.classList.toggle("turnable", rot.max > 0);
    turnTo(rot.now);
  }
  function turnTo(a, past = 0) { // past: how much of a pull beyond the last card is let through
    const edge = Math.max(-rot.max, Math.min(rot.max, a));
    rot.now = edge + (a - edge) * past;
    wheel.style.transform = `rotate(${rot.now}rad)`;
  }
  const seat = (i, a = angle(i)) => `rotate(${a}rad) translateY(${-rot.R}px)`;

  function buildFan() {
    wheel.innerHTML = "";
    const taken = new Set(drawn.map(d => d.at));
    picks = order.map((_, i) => {
      const el = document.createElement("button");
      el.type = "button";
      el.className = "pick" + (taken.has(i) ? " gone" : "");
      el.dataset.at = i;
      el.tabIndex = -1;
      el.setAttribute("aria-label", format(ui.faceDown, { n: i + 1, total: order.length }));
      el.innerHTML = `<span class="lift">${back(i)}</span>`;
      wheel.append(el);
      return el;
    });
    rot.now = 0;
    measureFan();
    picks.forEach((el, i) => { el.style.transform = seat(i); });
    const middle = picks[Math.floor(picks.length / 2)];
    (middle.classList.contains("gone") ? picks.find(p => !p.classList.contains("gone")) : middle).tabIndex = 0;
  }

  /* The fan starts from where the deck lies, a little higher up. */
  const atDeck = () => `translateY(${deckEl.offsetTop - fan.offsetTop - 56}px)`;

  /* The deck itself sinks into the middle of the fan while the cards slide out from under it on both sides. */
  const inMiddle = () => `translateY(${fan.offsetTop + 56 - deckEl.offsetTop}px) scale(${picks[0].offsetWidth / deckEl.offsetWidth})`;
  const painted = () => new Promise(r => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 200); }); // no frames come while the page is hidden
  async function spreadFan() {
    const OPEN = 1250, together = { duration: OPEN, easing: "cubic-bezier(.5,.05,.2,1)" };
    fan.style.transform = atDeck();
    buildFan();
    picks.forEach((el, i) => { el.style.transform = seat(i, 0); });
    body.classList.add("dealing"); // all 78 lie under the deck, and only then does anything move
    await painted();
    glide(() => { body.dataset.stage = "draw"; }, OPEN, together, 0.35);
    prompt();
    $(".cue").getAnimations().forEach(a => a.cancel()); // the new line does not travel, it appears in its place
    cue.getAnimations().forEach(a => a.cancel());
    move(cue, [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: OPEN * 0.45, fill: "backwards" });
    move($("#restart"), [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    save();
    fan.style.transform = "";
    picks.forEach((el, i) => { el.style.transform = seat(i); });
    Sound.spread(900);
    const sink = [
      move(deckEl, [{ transform: "none" }, { transform: inMiddle() }], { ...together, fill: "forwards" }),
      move(deckEl, [{ opacity: 1 }, { opacity: 0 }], { duration: OPEN * 0.4, delay: OPEN * 0.5, fill: "forwards", easing: "ease-in-out" })
    ];
    move(fan, [{ transform: atDeck() }, { transform: "none" }], together);
    picks.forEach((el, i) => move(el, [{ transform: seat(i, 0) }, { transform: seat(i) }], together));
    if (rot.max) move(wheel, [{ transform: "rotate(0rad)" }, { transform: "rotate(.07rad)", offset: 0.5 }, { transform: "rotate(0rad)" }], { duration: OPEN, easing: "linear" }); // a hint that it turns
    await new Promise(r => setTimeout(r, calm.matches ? 700 : OPEN)); // also without motion, so that a second tap is not a choice
    body.classList.remove("dealing");
    sink.forEach(a => a.cancel());
  }

  /* Swiping sideways turns the wheel. Swiping a card up, or a press that hardly moves, chooses it. */
  let grip = null, coast = 0, dragged = false, touched = false;
  fan.addEventListener("pointerdown", e => {
    if (e.button || grip?.held || grip?.back) return;
    cancelAnimationFrame(coast);
    dragged = false; touched = true;
    const edge = Math.max(-rot.max, Math.min(rot.max, rot.now));
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY, top: e.clientY, from: edge + (rot.now - edge) / 0.3, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }], pick: e.target.closest(".pick"), held: null, back: null };
  });
  fan.addEventListener("pointermove", e => {
    if (!grip || e.pointerId !== grip.id) return;
    if (grip.back) return pullAgain(e);
    let dx = e.clientX - grip.x, dy = e.clientY - grip.y;
    grip.trail.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (!dragged) {
      const far = Math.hypot(dx, dy);
      if (far <= 8) return;
      const up = grip.pick && drawn.length < 3 && -dy > Math.abs(dx) * 0.8;
      if (!up && (!rot.max || Math.abs(dx) <= 8)) return;
      dragged = true;
      grip.x += dx * 8 / far; grip.y += dy * 8 / far; // it starts from here, without a jump
      dx *= 1 - 8 / far; dy *= 1 - 8 / far;
      fan.setPointerCapture(e.pointerId);
      if (up) hold(grip.pick); else fan.classList.add("dragging");
    }
    if (!grip.held) return turnTo(grip.from + dx / rot.R, 0.3);
    carry(dx, dy, speed(e.timeStamp).x);
    const { held } = grip, high = grip.top - e.clientY;
    held.peak = Math.max(held.peak, high);
    if (high < held.line && held.peak > held.line + 24) snapBack(e);
  });
  /* Brought back down to the line, the card is taken by the deck while the finger is still on it.
     From there only a new pull upward takes it out again. */
  function snapBack(e) {
    const card = grip.held, v = speed(e.timeStamp);
    card.free = true;
    grip.held = null;
    grip.back = card.pick;
    grip.low = e.clientY;
    fan.classList.add("dragging"); // the pressed card stays level with the others
    putBack(card, v);
  }
  function pullAgain(e) {
    grip.low = Math.max(grip.low, e.clientY);
    if (grip.low - e.clientY < 16) return;
    const pick = grip.back;
    Object.assign(grip, { back: null, x: e.clientX, y: e.clientY, top: grip.low, trail: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] });
    fan.classList.remove("dragging");
    hold(pick);
  }
  /* How fast the finger has moved during the last moment, in pixels per millisecond. */
  function speed(now) {
    const trail = grip.trail = grip.trail.filter(p => now - p.t < 80), a = trail[0], b = trail.at(-1);
    if (trail.length < 2 || b.t - a.t < 4) return { x: 0, y: 0 };
    return { x: (b.x - a.x) / (b.t - a.t), y: (b.y - a.y) / (b.t - a.t) };
  }
  const letGo = e => {
    if (!grip || e.pointerId !== grip.id) return;
    const v = speed(e.timeStamp), { held, back, top } = grip;
    grip = null;
    if (held) {
      const high = top - e.clientY;
      held.free = true;
      if (e.type === "pointerup" && high > 24 && (v.y < -0.35 || (high > held.line && v.y < 0.2))) draw(held.pick, held, v);
      else putBack(held, v);
      return;
    }
    fan.classList.remove("dragging");
    if (back) return;
    if (dragged || Math.abs(rot.now) > rot.max) roll(dragged ? v.x / rot.R : 0);
  };
  /* The wheel rolls on and slows down. Past the last card it is drawn back. */
  function roll(v) {
    if (calm.matches) return turnTo(rot.now);
    let t = performance.now();
    (function step(now) {
      const dt = Math.min(40, Math.max(0, now - t)); t = now;
      const over = rot.now - Math.max(-rot.max, Math.min(rot.max, rot.now));
      if (over) {
        const pull = v + 0.014 * over, fade = Math.exp(-0.014 * dt), left = (over + pull * dt) * fade;
        v = (v - 0.014 * pull * dt) * fade;
        turnTo(Math.abs(left * rot.R) < 0.4 || left * over < 0 ? rot.now - over : rot.now - over + left, 1);
      } else {
        turnTo(rot.now + v * dt, 1);
        v *= Math.exp(-dt / 320);
      }
      if (Math.abs(v * rot.R) > 0.02 || Math.abs(rot.now) > rot.max) coast = requestAnimationFrame(step);
    })(t);
  }
  fan.addEventListener("pointerup", letGo);
  fan.addEventListener("pointercancel", letGo);
  fan.addEventListener("lostpointercapture", e => { if (e.target === fan) letGo(e); }); // a card also reports it, when the fan takes over the touch

  /* ---------- a card in the air: one light layer above the table, from the fan to its place ---------- */
  const pose = p => `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) rotate(${p.turn}rad) scale(${p.size})`;
  const seen = (el, turn, size) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, turn, size }; };
  const inFan = (pick, el) => seen(el, angle(+pick.dataset.at) + rot.now, pick.offsetWidth / places[0].offsetWidth);

  const returning = new Map(); // cards on their way back into the fan, and the light copy of each
  function raise(pick) {
    const el = document.createElement("span"), lift = pick.querySelector(".lift"), now = inFan(pick, lift);
    lift.getAnimations({ subtree: true }).forEach(a => a.cancel()); // it may have been on its way back
    returning.get(pick)?.remove();
    returning.delete(pick);
    pick.classList.remove("tucked");
    el.className = "air";
    el.innerHTML = back(pick.dataset.at);
    el.style.transform = pose(now);
    body.append(el);
    pick.classList.add("gone");
    return { el, pick, now, from: { ...now }, sway: 0, peak: 0, line: Math.max(56, pick.offsetHeight * 0.45) };
  }
  /* In the hand it stays under the finger, straightens as it rises, and leans a little into the movement. */
  function hold(pick) {
    const card = grip.held = raise(pick), { now, from } = card;
    let t = performance.now();
    (function follow(time) {
      if (card.free) return;
      const dt = Math.max(0, time - t), k = 1 - Math.exp(-dt / 70); t = time;
      const risen = Math.min(1, Math.max(0, (from.y - now.y) / 160));
      card.sway *= Math.exp(-dt / 120);
      now.turn += (from.turn * (1 - risen) + card.sway - now.turn) * k;
      now.size += (from.size * 1.06 - now.size) * k;
      card.el.style.transform = pose(now);
      requestAnimationFrame(follow);
    })(t);
  }
  function carry(dx, dy, vx) {
    const { now, from } = grip.held;
    now.x = from.x + dx;
    now.y = from.y + (dy > 0 ? dy * 0.2 : dy); // it resists being pushed down
    grip.held.sway = Math.max(-0.12, Math.min(0.12, vx * 0.1));
  }
  /* A spring that keeps the speed of the hand and comes to rest without overshooting.
     The path is worked out beforehand, so that nothing else on the page can make it stutter. */
  async function fly(card, to, v) {
    const STEP = 1000 / 60, from = card.now, dx = to.x - from.x, dy = to.y - from.y, far = Math.hypot(dx, dy) || 1;
    const toward = (v.x * dx + v.y * dy) / far / far, w = Math.min(0.022, Math.max(0.013, toward)), k = Math.min(1, w / Math.max(toward, 1e-6));
    const speeds = { x: v.x * k, y: v.y * k, turn: 0, size: 0 }, frames = [];
    for (let t = 0; t < 1100; t += STEP) {
      const p = {};
      for (const a in speeds) p[a] = to[a] + (from[a] - to[a] + (speeds[a] + w * (from[a] - to[a])) * t) * Math.exp(-w * t);
      frames.push({ transform: pose(p) });
      if (t > 100 && Math.hypot(p.x - to.x, p.y - to.y) < 0.5 && Math.abs(p.turn - to.turn) < 0.003) break;
    }
    frames.push({ transform: pose(to) });
    const duration = (frames.length - 1) * STEP;
    card.el.style.transform = pose(to);
    move(card.el, frames, { duration, easing: "linear" }).startTime = document.timeline.currentTime; // at once, not a frame or two later
    await sleep(duration);
  }
  /* Put back, it snaps into its own gap: a little too deep, then level, and dim like the rest. Two copies make the way together.
     The one in the air starts at once and melts into the one in the fan, which slides in between its neighbors. */
  async function putBack({ el, pick, now }, v = { x: 0, y: 0 }) {
    const home = inFan(pick, pick), lift = pick.querySelector(".lift"), cos = Math.cos(home.turn), sin = Math.sin(home.turn);
    const from = [now.x - home.x, now.y - home.y], far = Math.hypot(...from), hand = Math.min(1, 1.2 / (Math.hypot(v.x, v.y) || 1)), start = [v.x * hand, v.y * hand];
    const deep = -Math.log(Math.min(0.12, 9 / (far || 1))), damp = deep / Math.hypot(Math.PI, deep), W = 0.0105, w = W * Math.sqrt(1 - damp * damp);
    const STEP = 1000 / 60, above = [], among = [];
    const add = (x, y, k) => {
      const turn = (now.turn - home.turn) * k, size = 1 + (now.size / home.size - 1) * k;
      above.push({ transform: pose({ x: home.x + x, y: home.y + y, turn: home.turn + turn, size: home.size * size }) });
      among.push({ transform: `translate(${x * cos + y * sin}px, ${y * cos - x * sin}px) rotate(${turn}rad) scale(${size})` });
    };
    for (let t = 0; t < 800; t += STEP) {
      const fade = Math.exp(-damp * W * t);
      add(...from.map((a, i) => fade * (a * Math.cos(w * t) + (start[i] + damp * W * a) / w * Math.sin(w * t))), Math.exp(-0.016 * t) * (1 + 0.016 * t));
      if (t > 300 && fade * far < 0.4) break;
    }
    add(0, 0, 0);
    const duration = (among.length - 1) * STEP, t0 = document.timeline.currentTime;
    returning.set(pick, el);
    Sound.tuck();
    move(el, above, { duration, easing: "linear" }).startTime = t0;
    move(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 170, delay: 130, fill: "both", easing: "ease-in-out" });
    requestAnimationFrame(() => requestAnimationFrame(() => { // two frames later, so that preparing it does not hold up the other
      if (returning.get(pick) !== el) return;
      pick.classList.add("tucked");
      pick.classList.remove("gone");
      move(lift, among, { duration, easing: "linear" }).startTime = t0;
      move(lift.firstChild, [{ opacity: 0 }, { opacity: 1 }], { pseudoElement: "::after", duration: 300, delay: 200, fill: "backwards", easing: "ease-in" });
    }));
    await sleep(duration + 60);
    if (returning.get(pick) !== el) return; // taken out again
    returning.delete(pick);
    el.remove();
    pick.classList.remove("tucked", "gone");
  }
  fan.addEventListener("wheel", e => {
    if (!rot.max) return;
    e.preventDefault();
    turnTo(rot.now - (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / rot.R);
  }, { passive: false });
  fan.addEventListener("contextmenu", e => e.preventDefault());
  fan.addEventListener("click", e => {
    const el = e.target.closest(".pick");
    if (e.detail && (dragged || !touched)) return; // a swipe, or a press that began before the cards lay ready
    touched = false;
    if (el) draw(el);
  });
  fan.addEventListener("keydown", e => {
    const dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const from = picks.indexOf(document.activeElement);
    if (!dir || from < 0) return;
    e.preventDefault();
    let i = from + dir;
    while (picks[i]?.classList.contains("gone")) i += dir;
    if (picks[i]) focusPick(i);
  });
  function focusPick(i) {
    picks.forEach((p, j) => { p.tabIndex = j === i ? 0 : -1; });
    turnTo(-angle(i));
    picks[i].focus({ preventScroll: true });
  }

  /* ---------- cards on the table ---------- */
  function lay(i) {
    const d = drawn[i], c = Deck.cards[d.id];
    const el = document.createElement("button");
    el.type = "button";
    el.className = "card" + (d.shown ? " shown" : "");
    el.innerHTML = `<span class="turn">${back(d.at)}<span class="front"><img alt="" draggable="false" decoding="async"></span></span>`;
    const img = el.querySelector("img");
    img.src = c.img;
    img.classList.toggle("reversed", d.rev);
    el.addEventListener("click", () => turnOver(i));
    places[i].replaceChildren(el);
    label(i);
    return el;
  }
  const nameOf = d => (d.rev ? format(ui.reversedName, { title: Deck.cards[d.id].t }) : Deck.cards[d.id].t);
  function label(i) {
    const d = drawn[i], el = places[i].firstChild;
    el.setAttribute("aria-label", format(d.shown ? ui.shown : ui.hidden, { place: layout.places[i], name: nameOf(d) }));
    names[i].innerHTML = d.shown ? `${esc(Deck.cards[d.id].t)}${d.rev ? ` <span>${esc(ui.reversedWord)}</span>` : ""}` : ""; // the button already says it to screen readers
  }

  let flying = 0;
  async function draw(pick, held, v) {
    if (stage() !== "draw" || drawn.length > 2 || (!held && (busy || pick.classList.contains("gone")))) return held && putBack(held);
    busy = true; flying++;
    const at = +pick.dataset.at, i = drawn.length;
    const byKey = document.activeElement === pick && pick.matches(":focus-visible");
    const card = held ?? raise(pick), { now } = card, to = seen(places[i], 0, 1);
    drawn.push({ id: order[at].id, rev: reversals && order[at].rev, at, shown: false });
    picks.forEach((el, j) => { if (!el.classList.contains("gone")) el.querySelector(".back").className = `back w${wornAs(j)}`; });
    const landing = held && fly(card, to, v);
    save();
    Sound.slide();
    prompt();
    if (held) await landing;
    else {
      const dx = now.x - to.x, dy = now.y - to.y;
      card.el.style.transform = pose(to);
      move(card.el, [
        { transform: pose(now) },
        { transform: pose({ x: to.x + dx * 0.45, y: to.y + dy * 0.35 - 20, turn: now.turn * 0.3 - 0.05, size: 1.08 }), offset: 0.55 },
        { transform: pose(to) }
      ], { duration: 780, easing: "cubic-bezier(.35,.1,.25,1)" });
      await sleep(780);
    }
    lay(i);
    setTimeout(() => card.el.remove(), 60); // once the card below has been painted
    if (--flying) return; // the last one to land goes on
    if (drawn.length === 3) {
      await sleep(250);
      glide(() => { body.dataset.stage = "read"; prompt(); });
      save();
      if (byKey) places[0].firstChild.focus();
      await sleep(500);
    } else if (byKey) {
      const n = picks.findIndex((p, j) => j > at && !p.classList.contains("gone"));
      focusPick(n < 0 ? picks.findIndex(p => !p.classList.contains("gone")) : n);
    }
    busy = false;
  }

  /* The cards are turned in order. One tapped too early gives a little and stays closed, and the one before it lifts instead. */
  function notYet(i, first) {
    move(places[i].firstChild, [{ transform: "none" }, { transform: "scale(.97)", offset: 0.4 }, { transform: "none" }], { duration: 320, easing: "ease-out" });
    move(places[first].firstChild, [{ transform: "none" }, { transform: "translateY(-3px) scale(1.025)", offset: 0.4 }, { transform: "none" }], { duration: 850, delay: 120, easing: "ease-in-out", composite: "add" }); // on top of its breathing
    say(layout.first[first]);
  }
  async function turnOver(i) {
    if (stage() !== "read" || busy) return;
    const d = drawn[i], el = places[i].firstChild;
    if (d.shown) {
      if (open === i) look(); else read(i);
      return;
    }
    const first = drawn.findIndex(d => !d.shown);
    if (i !== first) return notYet(i, first);
    busy = true;
    await Promise.race([el.querySelector("img").decode().catch(() => {}), sleep(1500)]);
    d.shown = true;
    Sound.flip();
    el.classList.add("shown");
    move(el, [{ transform: "none" }, { transform: "translateY(-14px) scale(1.06)", offset: 0.45 }, { transform: "none" }], { duration: 900, easing: "ease-in-out" });
    label(i);
    move(names[i], [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 480, fill: "backwards" });
    await sleep(480);
    Sound.bell(i, d.rev);
    read(i);
    await sleep(450);
    busy = false;
  }

  /* ---------- the reading ---------- */
  const esc = s => s.replace(/[&<>]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m])).replace(/'/g, "’");
  const capital = s => s[0].toUpperCase() + s.slice(1);
  function page(i) {
    const d = drawn[i], c = Deck.cards[d.id];
    const upright = [ui.upright, c.e, c.u, c.up], reversed = [ui.reversed, c.er, c.r, c.rev];
    const [[, essence, words, meaning], [otherName, , otherWords, otherMeaning]] = d.rev ? [reversed, upright] : [upright, reversed];
    const part = ([mark, name, adds]) => `<div><i aria-hidden="true">${mark[0] === "#" ? `<svg><use href="${mark}"/></svg>` : mark}</i><dt>${esc(name)}</dt><dd>${esc(adds)}</dd></div>`;
    reading.innerHTML = `
      <h3>${esc(nameOf(d))}</h3>
      <p class="essence">${esc(essence)}</p>
      <p class="meaning">${esc(meaning)}</p>
      <p class="words">${esc(capital(words))}</p>
      <section class="group">
        <h4>${esc(ui.inReading)}</h4>
        <p><b>${esc(layout.look[i][0])}</b>${esc(layout.look[i][1])}</p>
        <ul class="ways">${(d.rev ? c.rways : c.ways).map(w => `<li>${esc(capital(w))}.</li>`).join("")}</ul>
        <p class="other">${esc(ui.noneOfThese)}</p>
        <p class="ask">${esc(c.ask)}</p>
      </section>
      <section class="group">
        <div class="head"><h4>${esc(ui.built)}</h4> <button class="closer" data-explain type="button" aria-haspopup="dialog">${esc(ui.whatAreThese)}</button></div>
        <dl class="parts">${c.parts.map(part).join("")}${d.rev ? part(["#turned", ui.reversed, c.change]).replace("<div>", '<div class="turned">') : ""}</dl>
        <p class="sum">${esc(d.rev ? c.rsum : c.sum)}</p>
        ${c.about.map(({ kind, text }) => `<p><b>${esc(LOCALE.deck.headings[kind])}</b> ${esc(text)}</p>`).join("\n        ")}
        <p><b>${esc(ui.picture)}</b> ${esc(c.pic)}</p>
        <p class="other"><b>${esc(format(ui.otherWay, { way: otherName }))}</b> ${esc(otherWords)}. ${esc(otherMeaning)}</p>
      </section>
      <section class="group">
        <h4>${esc(d.rev ? ui.inLifeReversed : ui.inLife)}</h4>
        <p><b>${esc(ui.love)}</b> ${esc(c.love)}</p>
        <p><b>${esc(ui.work)}</b> ${esc(c.work)}</p>
        <p><b>${esc(ui.self)}</b> ${esc(c.self)}</p>
      </section>
      <button class="closer" data-look type="button">${esc(ui.lookCloser)}</button>`;
    reading.querySelector("[data-look]").addEventListener("click", look);
    reading.querySelector("[data-explain]").addEventListener("click", () => { explained.showModal(); explained.scrollTop = 0; });
    body.style.setProperty("--glow", GLOW[c.suit]);
  }
  function read(i) {
    const first = open === null;
    open = i;
    hush();
    const change = () => { if (i === "all") spread(); else page(i); reading.hidden = false; body.dataset.open = ""; prompt(); };
    if (first) glide(change); else change();
    if (scrollY > 0) scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    [...reading.children].forEach((el, n) => move(el, [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }],
      { duration: 800, delay: (first ? 250 : 0) + n * 70, fill: "backwards" }));
    if (i === "all") speak();
    save();
  }
  function look() {
    const d = drawn[open], img = lens.querySelector("img");
    img.src = Deck.cards[d.id].img;
    img.alt = nameOf(d);
    img.classList.toggle("reversed", d.rev);
    lens.showModal();
  }
  lens.addEventListener("click", () => lens.close());
  for (const box of $$(".sheet")) box.addEventListener("click", e => { if (e.target === box || e.target.closest(".leave")) box.close(); }); // the cross, or a tap outside

  /* ---------- the Teller (Claude) reads all three ---------- */
  let voice = null;     // aborts the request
  let said = 0;         // how much of told.text has been spoken
  let named = new Set(), breath = 0;

  function ask() {
    const mine = told = { text: "", done: false, error: null };
    said = 0;
    voice = new AbortController();
    Claude.read(layout, drawn.map(d => ({ card: Deck.cards[d.id], reversed: d.rev })), {
      reversals, signal: voice.signal,
      onText: t => { mine.text += t.replace(/[*#_]/g, ""); }
    }).then(whole => {
      if (!whole || mine !== told) return;
      mine.text = mine.text.trimEnd();
      mine.done = true;
      offer();
      save();
    }, e => { if (mine === told) { mine.error = e; offer(); } });
    offer();
  }

  function spread() {
    body.style.removeProperty("--glow");
    reading.innerHTML = `
      <h3>${esc(ui.together)}</h3>
      <p class="line">${esc(ui.asRead)}</p>
      <div class="told"></div>
      <p class="aside" role="status"></p>`;
    named = new Set();
    const upTo = said;
    said = 0;
    while (said < upTo && utter(false));
    aside();
  }
  const wrong = e => (typeof e === "string" ? e : format(ui.errors[e.code], e)); // a tab left open since before the codes may still hold a sentence
  function aside() {
    const el = reading.querySelector(".aside");
    const waiting = !told.error && !said, finished = told.done && said >= told.text.length;
    body.toggleAttribute("data-waiting", waiting);
    const text = told.error ? wrong(told.error) : waiting ? ui.looking : finished ? ui.tapToReturn : "";
    if (el.dataset.text === text) return;
    el.dataset.text = text;
    el.textContent = text;
    if (told.error) {
      const again = document.createElement("button");
      again.type = "button"; again.className = "closer"; again.textContent = ui.askAgain;
      again.addEventListener("click", () => { ask(); read("all"); });
      el.append(" ", again);
    }
    move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
  }

  /* Puts the next word on the page and returns how long to pause after it, or 0 if there is none yet.
     A card's name counts as one word, so a little text is kept in hand until the end arrives. */
  const quoted = s => s.replace(/^"/, ui.quotes[0]).replace(/"/g, ui.quotes[1]).replace(/^'/, ui.quotes[2]).replace(/'/g, ui.quotes[3]); // one word
  function utter(alive = true) {
    const gap = told.text.slice(said).match(/^\s*/)[0], rest = told.text.slice(said + gap.length);
    if (!rest || (rest.length < 28 && !told.done && !told.error && alive)) return 0;
    const box = reading.querySelector(".told");
    if (!box.firstChild || gap.includes("\n")) {
      const p = document.createElement("p");
      if (!box.firstChild) p.className = "essence";
      box.append(p);
    } else box.lastChild.append(" ");
    const spoken = c => [c.t, ...c.aliases].find(t => rest.startsWith(t) && !/[\p{L}\p{N}]/u.test(rest[t.length] || ""));
    const card = drawn.map(d => Deck.cards[d.id]).find(c => !named.has(c.id) && spoken(c)), name = card && spoken(card);
    const word = name ? rest.slice(0, name.length) + rest.slice(name.length).match(/^\S*/)[0] : rest.match(/^\S+/)[0];
    const el = document.createElement("span");
    if (name) {
      named.add(card.id);
      const b = document.createElement("b");
      b.textContent = word.slice(0, name.length);
      el.append(b, quoted(word.slice(name.length)));
    } else el.textContent = quoted(word);
    box.lastChild.append(el);
    if (alive) move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
    said += gap.length + word.length;
    if (/^\s*\n/.test(told.text.slice(said))) return 620;
    return /[.!?]["”’']?$/.test(word) ? 260 : /[,;:]$/.test(word) ? 120 : 46;
  }
  function speak() {
    const before = said, pause = utter();
    if (!before && said) Sound.bell(0, false);
    aside();
    if ((told.done || told.error) && said >= told.text.trimEnd().length) return;
    breath = setTimeout(speak, pause ? (calm.matches ? 12 : pause) : 90);
  }
  function hush() {
    clearTimeout(breath);
    body.removeAttribute("data-waiting");
  }
  together.addEventListener("click", () => {
    if (busy || open === "all") return;
    if (!told || (told.error && !told.text)) ask(); // once begun, a story is told anew only through "Ask again"
    read("all");
  });

  /* ---------- sharing: a phone opens its own share menu, a computer copies the text ---------- */
  const shareBtn = $("#share"), note = $("#note");
  function offer() { // once all three are turned, and not while the Teller is in the middle of a story
    const ready = stage() === "read" && drawn.every(d => d.shown) && (!told || told.done || !!told.error);
    if (ready && shareBtn.hidden) move(shareBtn, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    shareBtn.hidden = !ready;
  }
  /* The whole reading as plain text: each card with its meaning and its question, then the Teller's story if there is one. */
  function written() {
    const date = new Date(began), part = opts => date.toLocaleString(ui.dateLocale, opts);
    const story = told?.done && told.text.trim().split(/\s*\n\s*/).map(p => p.split(/ +/).map(quoted).join(" ")).join("\n\n");
    const cards = drawn.map((d, i) => {
      const c = Deck.cards[d.id];
      const [essence, meaning] = d.rev ? [c.er, c.rev] : [c.e, c.up];
      return [`${layout.places[i]}: ${nameOf(d)}`, essence, meaning, c.ask].join("\n").replace(/'/g, "’");
    });
    return [
      `${titled(layout)}\n${format(ui.shareLead, { date: part({ day: "numeric", month: "long", year: "numeric" }), time: part({ hour: "2-digit", minute: "2-digit" }) })}`,
      ...cards,
      ...(story ? [`${ui.shareTeller}\n\n${story}`] : []),
      Lang.link()
    ].join("\n\n");
  }
  let sharing = false, fading;
  async function share() {
    if (sharing) return;
    sharing = true;
    const text = written();
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        try { await navigator.share({ text }); return; }
        catch (e) { if (e.name === "AbortError") return; } // closed without choosing anyone
      }
      await navigator.clipboard.writeText(text);
      tell(ui.copied);
    } catch { tell(ui.shareFailed); }
    finally { sharing = false; }
  }
  function tell(text) {
    clearTimeout(fading);
    note.textContent = text;
    note.classList.add("on");
    fading = setTimeout(() => note.classList.remove("on"), 3200);
  }
  shareBtn.addEventListener("click", share);

  /* ---------- the next reader ---------- */
  async function reset() {
    if (busy || grip?.held || stage() === "deck") return;
    busy = true;
    const fromFan = stage() === "draw", middle = deckEl.offsetParent.offsetTop + deckEl.offsetTop + deckEl.offsetHeight / 2;
    cancelAnimationFrame(coast);
    voice?.abort();
    hush();
    scrollTo({ top: 0 });
    Sound.gather();
    move(reading, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" });
    drawn.forEach((_, i) => {
      const el = places[i].firstChild, r = el.getBoundingClientRect();
      el.classList.remove("shown");
      move(el, [{ transform: "none", opacity: 1 }, { transform: "none", opacity: 1, offset: 0.35 },
        { transform: `translate(${innerWidth / 2 - r.left - r.width / 2}px, ${middle - r.top - r.height / 2}px) rotate(${(i - 1) * 8}deg) scale(.6)`, opacity: 0 }],
        { duration: 800, delay: i * 60, fill: "forwards", easing: "ease-in-out" });
    });
    names.forEach(n => move(n, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: "forwards" }));
    if (fromFan) { // the way it came
      const back = { duration: 800, fill: "forwards", easing: "cubic-bezier(.5,.05,.2,1)" };
      body.classList.add("dealing");
      move(deckEl, [{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: "ease-in-out" });
      move(deckEl, [{ transform: inMiddle() }, { transform: "none" }], back);
      picks.forEach((el, i) => move(el, [{ transform: seat(i) }, { transform: seat(i, -rot.now) }], back));
      move(fan, [{ transform: "none" }, { transform: atDeck() }], back);
    }
    await sleep(900);
    glide(() => {
      order = []; drawn = []; open = null; told = null; said = 0;
      places.forEach(p => p.replaceChildren());
      names.forEach(n => { n.replaceChildren(); n.getAnimations().forEach(a => a.cancel()); });
      reading.hidden = true;
      reading.innerHTML = "";
      reading.getAnimations().forEach(a => a.cancel());
      wheel.innerHTML = ""; picks = [];
      fan.getAnimations().forEach(a => a.cancel());
      delete body.dataset.open;
      body.style.removeProperty("--glow");
      body.dataset.stage = "deck";
      other.disabled = false;
      body.classList.remove("dealing");
      deckEl.getAnimations().forEach(a => a.cancel());
      prompt();
    });
    save();
    if (!fromFan) move(deckEl, [{ opacity: 0, transform: "translateY(30px)" }, { opacity: 1, transform: "none" }], { duration: 700 });
    deckEl.focus({ preventScroll: true });
    busy = false;
  }
  $("#restart").addEventListener("click", reset);
  next.addEventListener("click", reset);

  /* ---------- settings ---------- */
  const sheet = $("#sheet"), soundBtn = $("#sound"), revBtn = $("#reversals"), keyBox = $("#key"), keyState = $("#key-state"), forget = $("#forget"), modelBox = $("#model"), heard = $("#heard"), langBox = $("#language");
  langBox.append(...Object.entries(Lang.LOCALES).map(([id, name]) => new Option(name, id)));
  langBox.value = Lang.lang;
  langBox.addEventListener("change", () => Lang.set(langBox.value));
  modelBox.append(...Claude.MODELS.map(m => new Option(`${m.name}, ${ui.modelNotes[m.note]}`, m.id)));
  const showSettings = () => {
    for (const [btn, on] of [[soundBtn, Sound.on], [revBtn, reversals]]) {
      btn.setAttribute("aria-checked", on);
      btn.querySelector(".state").textContent = on ? ui.on : ui.off;
    }
    $("#try").hidden = !Sound.on;
    forget.hidden = $("#model-row").hidden = !Claude.ready;
    modelBox.value = Claude.model;
  };
  $("#history").addEventListener("click", () => {
    chronicle.showModal();
    chronicle.scrollTop = 0;
  });
  chronicle.addEventListener("click", e => {
    const note = e.target.closest(".src a");
    if (!note) return;
    e.preventDefault();
    chronicle.querySelector(note.getAttribute("href"))?.scrollIntoView({ block: "nearest" });
  });
  $("#settings").addEventListener("click", () => {
    keyBox.value = Claude.key;
    keyState.textContent = heard.textContent = "";
    showSettings();
    sheet.showModal();
    sheet.scrollTop = 0;
  });
  sheet.addEventListener("close", prompt);
  soundBtn.addEventListener("click", () => { Sound.toggle(); heard.textContent = ""; showSettings(); });
  $("#test").addEventListener("click", async () => { heard.textContent = ""; heard.textContent = ui.soundTest[await Sound.test()]; });
  revBtn.addEventListener("click", () => {
    reversals = !reversals;
    try { localStorage.setItem("tarot-reversals", reversals ? "on" : "off"); } catch {}
    showSettings();
  });
  let checking;
  function checkKey() {
    clearTimeout(checking);
    keyState.textContent = Claude.ready ? ui.checking : "";
    if (Claude.ready) checking = setTimeout(async () => {
      const asked = Claude.key + Claude.model, fault = await Claude.check();
      if (asked === Claude.key + Claude.model) keyState.textContent = fault ? wrong(fault) : ui.ready;
    }, 500);
  }
  keyBox.addEventListener("input", () => { Claude.setKey(keyBox.value); showSettings(); checkKey(); });
  modelBox.addEventListener("change", () => { Claude.setModel(modelBox.value); checkKey(); });
  keyBox.addEventListener("keydown", e => { if (e.key === "Enter") sheet.close(); });
  forget.addEventListener("click", () => {
    clearTimeout(checking);
    Claude.setKey(keyBox.value = "");
    showSettings();
    keyState.textContent = ui.keyGone;
    keyBox.focus();
  });
  for (const type of ["pointerdown", "pointerup", "touchend", "keydown"]) addEventListener(type, () => Sound.unlock(), { capture: true, passive: true });

  let resizing;
  addEventListener("resize", () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      if (stage() !== "draw" || !picks.length) return;
      measureFan();
      picks.forEach((el, i) => { el.style.transform = seat(i); });
      prompt();
    }, 120);
  });

  /* ---------- begin ---------- */
  showSettings();
  const resumed = restore();
  showLayout();
  if (resumed) {
    body.dataset.stage = drawn.length === 3 ? "read" : "draw";
    drawn.forEach((_, i) => lay(i));
    if (stage() === "draw") buildFan();
    else if (open !== null) { if (open === "all") spread(); else page(open); reading.hidden = false; body.dataset.open = ""; }
  }
  prompt();
})();
