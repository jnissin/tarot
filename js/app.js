/* The table: shuffle, draw three, turn them over, read, begin again.
   Stages (on <body data-stage>): deck -> draw -> read. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const POSITIONS = ["Past", "Present", "Future"];
  const GLOW = { major: "#b98a34", wands: "#b4502a", cups: "#3c7391", swords: "#74899a", pentacles: "#7f8a35" };
  const KEY = "tarot-reading";

  const body = document.body, deckEl = $("#deck"), fan = $("#fan"), wheel = $("#wheel");
  const cue = $("#cue"), next = $("#next"), after = $("#after"), together = $("#together"), reading = $("#reading"), lens = $("#lens");
  const slots = $$(".slot"), places = $$(".place"), names = $$(".name");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sleep = ms => new Promise(r => setTimeout(r, calm.matches ? Math.min(ms, 30) : ms));
  const move = (el, frames, opts) => el.animate(frames, { easing: "cubic-bezier(.22,.8,.24,1)", ...opts, ...(calm.matches ? { duration: 1, delay: 0 } : {}) });

  let order = [];       // the shuffled deck: { id, rev }
  let drawn = [];       // up to three: { id, rev, at, shown }
  let open = null;      // which position is being read, or "all" for Claude's reading
  let told = null;      // Claude's reading: { text, done, error }
  let busy = false;
  let reversals = true;
  try { reversals = localStorage.getItem("tarot-reversals") !== "off"; } catch {}

  /* ---------- keeping the reading through an accidental refresh ---------- */
  const stage = () => body.dataset.stage;
  function save() {
    try {
      if (stage() === "deck") sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, JSON.stringify({ order, drawn, open, told: kept() }));
    } catch {}
  }
  /* What the Teller has said so far. If the page is lost before the end, the beginning is still there. */
  const kept = () => !told?.text ? null : told.done ? told : { ...told, text: told.text.trimEnd(), error: told.error || "The story was cut short." };
  addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => { if (document.hidden) save(); }); // a phone may drop the page after this
  function restore() {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY));
      if (!s || s.order.length !== Deck.cards.length) return false;
      ({ order, drawn, open, told = null } = s);
      if (told) said = told.text.length;
      else if (open === "all") open = 2;
      return true;
    } catch { return false; }
  }

  /* Change the layout, then let everything glide from where it was. */
  function glide(change, ms = 800) {
    const els = $$(".when, .place, .name, .cue");
    const before = els.map(e => e.getBoundingClientRect());
    change();
    els.forEach((el, i) => {
      const a = before[i], b = el.getBoundingClientRect();
      if (!b.width) return;
      if (!a.width) { move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: ms }); return; }
      const k = el.matches(".cue") ? 1 : a.width / b.width;
      const dx = el.matches(".cue") ? a.left + a.width / 2 - b.left - b.width / 2 : a.left - b.left;
      move(el, [
        { transformOrigin: "0 0", transform: `translate(${dx}px, ${a.top - b.top}px) scale(${k})` },
        { transformOrigin: "0 0", transform: "none" }
      ], { duration: ms });
    });
  }

  /* ---------- words ---------- */
  function say(text) {
    if (cue.textContent === text) return;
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
    if (finished) {
      together.setAttribute("aria-pressed", open === "all");
      if (Claude.ready && !told) Claude.load().catch(() => {}); // so that the button answers at once
    }
    if (stage() === "deck") say("Tap the deck to shuffle, and tap again when it feels right.");
    else if (stage() === "draw") {
      const p = POSITIONS[Math.min(at, 2)];
      say(rot.max > 0 ? `Choose a card for the ${p} and swipe it up.` : `Choose a card for the ${p}.`);
    } else if (!finished) say(`Turn over the ${POSITIONS[waiting]}.`);
  }

  /* ---------- the deck ---------- */
  const LEAVES = 14;
  const rest = i => `translate(${-i * 0.35}px, ${-i * 0.7}px)`;
  const leaves = Array.from({ length: LEAVES }, (_, i) => {
    const el = document.createElement("span");
    el.className = "leaf";
    el.innerHTML = '<span class="back"></span>';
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
  const LONGEST = 12000;
  const line = document.createElement("span"); // drains toward the middle as the time runs out
  line.className = "time";
  deckEl.prepend(line);
  let running = false, shuffling = false, pressedAt = 0;
  async function shuffle() {
    running = shuffling = true;
    say("Shuffling. Tap to stop.");
    const started = performance.now();
    const drain = line.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: LONGEST, fill: "forwards" });
    line.classList.add("on");
    let pace = 1, turn = 0;
    do {
      await (turn % 3 === 2 ? wash(1500 / pace) : riffle(820 / pace));
      turn++;
      pace = Math.min(1.5, pace + 0.07);
    } while (shuffling && !document.hidden && performance.now() - started < LONGEST);
    running = shuffling = false;
    drain.pause(); // it fades out where it stopped
    line.classList.remove("on");
    order = Deck.shuffled();
    drawn = []; open = null;
    spreadFan();
  }
  function press() {
    if (stage() !== "deck" || busy) return;
    if (running) { shuffling = false; return; }
    pressedAt = performance.now();
    shuffle();
  }
  function release() {
    if (pressedAt && performance.now() - pressedAt > 450) shuffling = false;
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
  function turnTo(a) {
    rot.now = Math.max(-rot.max, Math.min(rot.max, a));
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
      el.setAttribute("aria-label", `Card ${i + 1} of ${order.length}, face down`);
      el.innerHTML = '<span class="lift"><span class="back"></span></span>';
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

  async function spreadFan() {
    glide(() => { body.dataset.stage = "draw"; });
    buildFan();
    prompt();
    save();
    Sound.spread(900);
    move(fan, [{ transform: atDeck() }, { transform: "none" }], { duration: 1100, easing: "cubic-bezier(.3,.7,.2,1)" });
    picks.forEach((el, i) => move(el, [{ transform: seat(i, 0) }, { transform: seat(i) }], { duration: 1100, easing: "cubic-bezier(.3,.7,.2,1)" }));
    if (rot.max) wheel.animate([{ transform: "rotate(.12rad)" }, { transform: "rotate(0rad)" }], { duration: calm.matches ? 1 : 1500, easing: "cubic-bezier(.2,.7,.2,1)" });
    await sleep(700);
  }

  /* Swiping sideways turns the wheel. Swiping a card up, or a press that hardly moves, chooses it. */
  let grip = null, coast = 0, dragged = false;
  fan.addEventListener("pointerdown", e => {
    if (e.button) return;
    cancelAnimationFrame(coast);
    dragged = false;
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY, from: rot.now, last: e.clientX, lastY: e.clientY, t: e.timeStamp, v: 0, up: 0,
      pick: e.target.closest(".pick"), held: null };
  });
  fan.addEventListener("pointermove", e => {
    if (!grip || e.pointerId !== grip.id) return;
    const dx = e.clientX - grip.x, dy = e.clientY - grip.y;
    if (!dragged) {
      if (Math.hypot(dx, dy) <= 8) return;
      const up = grip.pick && -dy > Math.abs(dx) * 0.8;
      if (!up && (!rot.max || Math.abs(dx) <= 8)) return;
      dragged = true;
      fan.setPointerCapture(e.pointerId);
      if (up) hold(grip.pick); else fan.classList.add("dragging");
    }
    const dt = Math.max(1, e.timeStamp - grip.t);
    grip.v = 0.7 * grip.v + 0.3 * ((e.clientX - grip.last) / dt);
    grip.up = 0.6 * grip.up + 0.4 * ((grip.lastY - e.clientY) / dt);
    grip.last = e.clientX; grip.lastY = e.clientY; grip.t = e.timeStamp;
    if (grip.held) carry(dx, dy); else turnTo(grip.from + dx / rot.R);
  });

  /* A held card follows the finger and straightens as it rises. */
  function hold(pick) {
    const lift = pick.querySelector(".lift");
    grip.held = { pick, lift, tilt: angle(+pick.dataset.at) + rot.now, lean: 0, rise: new DOMMatrix(getComputedStyle(lift).transform).f };
    pick.classList.add("held");
    fan.classList.add("lifting");
  }
  function carry(dx, dy) {
    const { lift, tilt, rise } = grip.held, y = dy > 0 ? dy * 0.2 : dy; // it resists being pushed down
    const straight = Math.min(1, Math.max(0, -y / 160)), sin = Math.sin(tilt), cos = Math.cos(tilt);
    grip.held.lean = tilt * (1 - straight);
    lift.style.transform = `translate(${dx * cos + y * sin}px, ${rise + y * cos - dx * sin}px) rotate(${-tilt * straight}rad)`;
  }
  async function drop({ pick, lift, lean }, chosen) {
    while (chosen && busy && stage() === "draw") await sleep(30); // the card before it is still landing
    if (chosen) draw(pick, lean);
    pick.classList.remove("held");
    lift.style.transform = ""; // if it was not chosen, it slides back
    if (!pick.classList.contains("gone")) {
      pick.style.zIndex = 4;
      await sleep(280);
      pick.style.zIndex = "";
    }
    if (!wheel.querySelector(".held")) fan.classList.remove("lifting");
  }
  const letGo = e => {
    if (!grip || e.pointerId !== grip.id) return;
    const still = e.timeStamp - grip.t > 80, { held, up } = grip, high = grip.y - e.clientY;
    let v = still ? 0 : grip.v, t = performance.now();
    grip = null;
    if (held) {
      const flick = still ? 0 : up;
      drop(held, e.type === "pointerup" && high > 24 && (flick > 0.35 || (high > 70 && flick > -0.2)));
      return;
    }
    fan.classList.remove("dragging");
    if (!dragged || calm.matches) return;
    (function roll(now) {
      const dt = Math.min(40, Math.max(0, now - t)); t = now;
      turnTo(rot.now + v * dt / rot.R);
      v *= Math.exp(-dt / 320);
      if (Math.abs(v) > 0.02) coast = requestAnimationFrame(roll);
    })(t);
  };
  fan.addEventListener("pointerup", letGo);
  fan.addEventListener("pointercancel", letGo);
  fan.addEventListener("wheel", e => {
    if (!rot.max) return;
    e.preventDefault();
    turnTo(rot.now - (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) / rot.R);
  }, { passive: false });
  fan.addEventListener("contextmenu", e => e.preventDefault());
  fan.addEventListener("click", e => {
    const el = e.target.closest(".pick");
    if (el && !(dragged && e.detail)) draw(el);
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
    el.innerHTML = '<span class="turn"><span class="back"></span><span class="front"><img alt="" draggable="false"></span></span>';
    const img = el.querySelector("img");
    img.src = c.img;
    img.classList.toggle("reversed", d.rev);
    el.addEventListener("click", () => turnOver(i));
    places[i].replaceChildren(el);
    label(i);
    return el;
  }
  const nameOf = d => Deck.cards[d.id].t + (d.rev ? ", reversed" : "");
  function label(i) {
    const d = drawn[i], el = places[i].firstChild;
    el.setAttribute("aria-label", d.shown ? `${POSITIONS[i]}: ${nameOf(d)}. Read` : `${POSITIONS[i]}, face down. Turn over`);
    names[i].innerHTML = d.shown ? `${esc(Deck.cards[d.id].t)}${d.rev ? " <span>reversed</span>" : ""}` : ""; // the button already says it to screen readers
  }

  async function draw(pick, lean) {
    if (stage() !== "draw" || busy || drawn.length > 2 || pick.classList.contains("gone")) return;
    busy = true;
    const at = +pick.dataset.at, i = drawn.length;
    const byKey = document.activeElement === pick && pick.matches(":focus-visible");
    const a = pick.querySelector(".lift").getBoundingClientRect(), swiped = lean !== undefined, tilt = lean ?? angle(at) + rot.now, w = pick.offsetWidth;
    drawn.push({ id: order[at].id, rev: reversals && order[at].rev, at, shown: false });
    save();
    const el = lay(i), b = el.getBoundingClientRect();
    pick.classList.add("gone");
    Sound.slide();
    places[i].style.zIndex = 9;
    const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
    const from = { transform: `translate(${dx}px, ${dy}px) rotate(${tilt}rad) scale(${w / b.width})` }, ms = swiped ? 560 : 780;
    if (swiped) move(el, [from, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.2,.75,.25,1)" }); // it already has speed
    else move(el, [
      from,
      { transform: `translate(${dx * 0.45}px, ${dy * 0.35 - 20}px) rotate(${tilt * 0.3 - 0.05}rad) scale(1.08)`, offset: 0.55 },
      { transform: "none" }
    ], { duration: ms, easing: "cubic-bezier(.35,.1,.25,1)" });
    prompt();
    await sleep(ms);
    places[i].style.zIndex = "";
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

  async function turnOver(i) {
    if (stage() !== "read" || busy) return;
    const d = drawn[i], el = places[i].firstChild;
    if (d.shown) {
      if (open === i) look(); else read(i);
      return;
    }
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
    const upright = ["Upright", c.e, c.u, c.up], reversed = ["Reversed", c.er, c.r, capital(c.rev.replace(/^Reversed, /, ""))];
    const [[, essence, words, meaning], [otherName, , otherWords, otherMeaning]] = d.rev ? [reversed, upright] : [upright, reversed];
    reading.innerHTML = `
      <h3>${esc(nameOf(d))}</h3>
      <p class="essence">${esc(essence)}</p>
      <p class="meaning">${esc(meaning)}</p>
      <p class="words">${esc(capital(words))}</p>
      <p class="line">${esc(c.theme)}</p>
      <p><b>In the picture.</b> ${esc(c.pic)}</p>
      <p><b>In love.</b> ${esc(c.love)}</p>
      <p><b>In work.</b> ${esc(c.work)}</p>
      ${c.about.map(([name, text]) => `<p><b>${name}</b> ${esc(text)}</p>`).join("\n      ")}
      <p class="other"><b>${otherName}, it would be:</b> ${esc(otherWords)}. ${esc(otherMeaning)}</p>
      <p class="ask">${esc(c.ask)}</p>
      <button class="closer" type="button">Look closer at the card</button>`;
    reading.querySelector(".closer").addEventListener("click", look);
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

  /* ---------- the Teller (Claude) reads all three ---------- */
  let voice = null;     // aborts the request
  let said = 0;         // how much of told.text has been spoken
  let named = new Set(), breath = 0;

  function ask() {
    const mine = told = { text: "", done: false, error: "" };
    said = 0;
    voice = new AbortController();
    Claude.read(drawn.map(d => ({ card: Deck.cards[d.id], reversed: d.rev })), {
      reversals, signal: voice.signal,
      onText: t => { mine.text += t.replace(/[*#_]/g, ""); }
    }).then(whole => {
      if (!whole || mine !== told) return;
      mine.text = mine.text.trimEnd();
      mine.done = true;
      save();
    }, e => { if (mine === told) mine.error = e.message; });
  }

  function spread() {
    body.style.removeProperty("--glow");
    reading.innerHTML = `
      <h3>The three together</h3>
      <p class="line">As read by the Teller</p>
      <div class="told"></div>
      <p class="aside" role="status"></p>`;
    named = new Set();
    const upTo = said;
    said = 0;
    while (said < upTo && utter(false));
    aside();
  }
  function aside() {
    const el = reading.querySelector(".aside");
    const waiting = !told.error && !said, finished = told.done && said >= told.text.length;
    body.toggleAttribute("data-waiting", waiting);
    const text = told.error || (waiting ? "The Teller is looking at your cards." : finished ? "Tap a card to return to its page." : "");
    if (el.dataset.text === text) return;
    el.dataset.text = text;
    el.textContent = text;
    if (told.error) {
      const again = document.createElement("button");
      again.type = "button"; again.className = "closer"; again.textContent = "Ask again";
      again.addEventListener("click", () => { ask(); read("all"); });
      el.append(" ", again);
    }
    move(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
  }

  /* Puts the next word on the page and returns how long to pause after it, or 0 if there is none yet.
     A card's name counts as one word, so a little text is kept in hand until the end arrives. */
  function utter(alive = true) {
    const gap = told.text.slice(said).match(/^\s*/)[0], rest = told.text.slice(said + gap.length);
    if (!rest || (rest.length < 28 && !told.done && !told.error && alive)) return 0;
    const box = reading.querySelector(".told");
    if (!box.firstChild || gap.includes("\n")) {
      const p = document.createElement("p");
      if (!box.firstChild) p.className = "essence";
      box.append(p);
    } else box.lastChild.append(" ");
    const name = drawn.map(d => Deck.cards[d.id].t).find(t => !named.has(t)
      && (rest.startsWith(t) || rest.startsWith(t.replace(/^The /, "the "))) && !/\w/.test(rest[t.length] || ""));
    const word = name ? rest.slice(0, name.length) + rest.slice(name.length).match(/^\S*/)[0] : rest.match(/^\S+/)[0];
    const el = document.createElement("span");
    const quoted = s => s.replace(/^"/, "“").replace(/"/g, "”").replace(/^'/, "‘").replace(/'/g, "’");
    if (name) {
      named.add(name);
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

  /* ---------- the next reader ---------- */
  async function reset() {
    if (busy || stage() === "deck") return;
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
    if (fromFan) {
      picks.forEach((el, i) => move(el, [{ transform: seat(i) }, { transform: seat(i, -rot.now) }], { duration: 700, fill: "forwards" }));
      move(fan, [{ transform: "none" }, { transform: atDeck() }], { duration: 700, fill: "forwards" });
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
  const sheet = $("#sheet"), soundBtn = $("#sound"), revBtn = $("#reversals"), keyBox = $("#key"), keyState = $("#key-state"), forget = $("#forget"), modelBox = $("#model"), heard = $("#heard");
  modelBox.append(...Claude.MODELS.map(m => new Option(`${m.name}, ${m.note}`, m.id)));
  const showSettings = () => {
    for (const [btn, on] of [[soundBtn, Sound.on], [revBtn, reversals]]) {
      btn.setAttribute("aria-checked", on);
      btn.querySelector(".state").textContent = on ? "on" : "off";
    }
    $("#try").hidden = !Sound.on;
    forget.hidden = $("#model-row").hidden = !Claude.ready;
    modelBox.value = Claude.model;
  };
  $("#settings").addEventListener("click", () => {
    keyBox.value = Claude.key;
    keyState.textContent = heard.textContent = "";
    showSettings();
    sheet.showModal();
  });
  $("#done").addEventListener("click", () => sheet.close());
  sheet.addEventListener("click", e => { if (e.target === sheet) sheet.close(); }); // a tap outside
  sheet.addEventListener("close", prompt);
  soundBtn.addEventListener("click", () => { Sound.toggle(); heard.textContent = ""; showSettings(); });
  $("#test").addEventListener("click", async () => { heard.textContent = ""; heard.textContent = await Sound.test(); });
  revBtn.addEventListener("click", () => {
    reversals = !reversals;
    try { localStorage.setItem("tarot-reversals", reversals ? "on" : "off"); } catch {}
    showSettings();
  });
  let checking;
  function checkKey() {
    clearTimeout(checking);
    keyState.textContent = Claude.ready ? "Checking the key…" : "";
    if (Claude.ready) checking = setTimeout(async () => {
      const asked = Claude.key + Claude.model, wrong = await Claude.check();
      if (asked === Claude.key + Claude.model) keyState.textContent = wrong || "The Teller is ready.";
    }, 500);
  }
  keyBox.addEventListener("input", () => { Claude.setKey(keyBox.value); showSettings(); checkKey(); });
  modelBox.addEventListener("change", () => { Claude.setModel(modelBox.value); checkKey(); });
  keyBox.addEventListener("keydown", e => { if (e.key === "Enter") sheet.close(); });
  forget.addEventListener("click", () => {
    clearTimeout(checking);
    Claude.setKey(keyBox.value = "");
    showSettings();
    keyState.textContent = "The key is gone from this browser.";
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
  if (restore()) {
    body.dataset.stage = drawn.length === 3 ? "read" : "draw";
    drawn.forEach((_, i) => lay(i));
    if (stage() === "draw") buildFan();
    else if (open !== null) { if (open === "all") spread(); else page(open); reading.hidden = false; body.dataset.open = ""; }
  }
  prompt();
})();
