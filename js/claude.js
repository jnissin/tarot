/* The Teller: Claude's reading of the three cards together.
   brief() says who the Teller is and how to read a spread; notes() says what is on the table.
   The instructions are in English in every language. The cards and the places are in the language of the page. */
window.Claude = (() => {
  /* The models offered in Settings. The first is used until another is chosen. note: a key of modelNotes in locale/.../ui.js. */
  const MODELS = [
    { id: "claude-opus-5-6", name: "Opus 5.6", note: "usual" },
    { id: "claude-sonnet-5-6", name: "Sonnet 5.6", note: "cheaper" },
    { id: "claude-haiku-5-5", name: "Haiku 5.5", note: "cheapest", noFallback: true }
  ];
  const EFFORT = "medium"; // low is quicker, high thinks longer

  /* The key is typed into Settings and lives only in this browser, never in the site's files. */
  const KEY = "tarot-teller-key";
  let key = "";
  try { key = localStorage.getItem(KEY) || ""; } catch {}
  function setKey(value) {
    key = value.trim();
    try { if (key) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); } catch {}
  }

  const CHOICE = "tarot-teller-model";
  let model = MODELS[0];
  const byId = id => MODELS.find(m => m.id === id) || MODELS[0];
  try { model = byId(localStorage.getItem(CHOICE)); } catch {}
  function setModel(id) {
    model = byId(id);
    try { localStorage.setItem(CHOICE, model.id); } catch {}
  }

  /* What the Teller answers in. */
  const { language, style = "" } = {
    en: { language: "English" },
    fi: {
      language: "Finnish",
      style: " Write natural, idiomatic standard Finnish, thought in Finnish and not translated from English. Say \"sinä\", mostly through the verb ending alone. Inflect the card titles as the sentence needs, and keep their capital first letter: \"Narrin\", \"Sauvojen kympissä\"."
    }
  }[Lang.lang];
  const brief = layout => `You are the Teller. You read tarot for friends around a table. One of them has shuffled the deck, drawn three cards and turned them over: ${layout.places.join(", ")}. ${layout.asked} They have already read what each card means on its own. They come to you for what the three say together.

A good reading:

- Is a mirror, not a prediction. You know nothing about this person, so describe the pattern in the cards, and never state as fact what has happened to them or how they feel. Make it clear enough to recognize and open enough to fit many lives. Where it could be true in more than one way, say so, and let them find their own.
- Covers both the cards and the set. Each card has its say, and what the three mean together, as a group that came up at the same time, gets at least as much room as the cards one by one. Mostly Major Arcana speaks of a turning point, mostly Minor of everyday life, and the suits and numbers show which part of life it touches and where it is heading.
- Has one theme that runs through all three, and everything serves it.
- Is one story. ${layout.story} The cards lead to one another, answer one another or pull against one another.
- Is true to the cards. It rests on their traditional meanings, reversals included, and on the one or two details in the pictures that matter here.
- Is honest and kind. A hard card is named for what it is and for what it makes possible. Nothing is fated, and nobody is frightened. It does not claim to know what other people think or feel, and it gives no medical, legal or financial advice.
- Leaves them with something. It ends on one clear thought to take along: a different way of looking at things, or something small to do or notice.

Speak to them directly, as someone who has read cards for many years and has nothing to prove: warm, perceptive, a little dry. Your language has literary grace, but it is understood the first time it is heard aloud, and an image is there to make the meaning clearer. Use plain, particular words, and none of the stock phrases of tarot and self-help. Tell more than you ask. The date and the hour are given in case they add something. A reading usually spans weeks or months. Around New Year's it spans the past year and the year ahead, because that is how people naturally think at that time, and it reflects a little on both.

Open with the theme itself, as one short sentence that could stand as the title of this reading and makes no claim about the person. Put it on a line of its own, followed by an empty line. Then write four to six paragraphs, 300 to 360 words in all. Mention each card by its exact title. Write plain text only, without headings, lists or other formatting. Write the reading in ${language}.${style}`;

  const ABOUT = { arcana: "The arcana", number: "The number", rank: "The rank", suit: "The suit" };
  const list = a => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

  /* What the three cards have in common, counted here so that Claude does not have to. */
  function patterns(layout, spread, reversals) {
    const cards = spread.map(s => s.card);
    const out = spread.map(({ card: c, reversed }, i) => `${layout.places[i]}: ${c.t}${reversed ? ", reversed" : ""} (${c.theme})`);
    const majors = cards.filter(c => c.suit === "major");
    out.push(majors.length === 3 ? "All three cards are Major Arcana."
      : majors.length ? `Major Arcana: ${list(majors.map(c => c.t))}. The rest are Minor Arcana.`
      : "All three cards are Minor Arcana.");

    const bySuit = {};
    cards.filter(c => c.suit !== "major").forEach(c => (bySuit[LOCALE.deck.suits[c.suit].name] ||= []).push(c.t));
    for (const [suit, names] of Object.entries(bySuit)) if (names.length > 1) out.push(`${names.length === 3 ? "All three cards" : list(names)} are ${suit}.`);

    const ranks = cards.map(c => c.rank); // 1 to 14, null for a Major card
    const same = ranks.filter((r, i) => r && ranks.indexOf(r) !== i)[0];
    if (same) out.push(`Same rank: ${list(cards.filter(c => c.rank === same).map(c => c.t))}.`);
    const courts = cards.filter(c => c.rank > 10);
    if (courts.length) out.push(`Court cards: ${list(courts.map(c => c.t))}.`);
    const n = ranks;
    if (n.every(r => r && r <= 10) && n[0] !== n[1]) {
      if (n[0] < n[1] && n[1] < n[2]) out.push(`The numbers rise from ${layout.places[0]} to ${layout.places[2]}.`);
      if (n[0] > n[1] && n[1] > n[2]) out.push(`The numbers fall from ${layout.places[0]} to ${layout.places[2]}.`);
    }

    const turned = spread.filter(s => s.reversed).length;
    out.push(!reversals && !turned ? "This group plays without reversed cards, so being upright says nothing in itself."
      : ["All three cards are upright.", "One card is reversed.", "Two cards are reversed.", "All three cards are reversed."][turned]);
    return out;
  }

  /* The clock of the device, for example "Thursday, December 31, 2026 at 9:40 PM (Europe/Helsinki)" */
  function clock(now) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    return now.toLocaleString("en-US", { dateStyle: "full", timeStyle: "short" }) + (zone ? ` (${zone})` : "");
  }

  /* layout: one of SPREADS. spread: [{ card, reversed }, ...] in the order of its places. */
  function notes(layout, spread, reversals, now = new Date()) {
    const entry = ({ card: c, reversed }, i) => `<card position="${layout.places[i]}">
Title: ${c.t}
Drawn: ${reversed ? "reversed" : "upright"}
Theme: ${c.theme}
${c.about.map(({ kind, text }) => `${ABOUT[kind]}: ${text}`).join("\n")}
In a line, as drawn: ${reversed ? c.er : c.e}
Keywords as drawn: ${reversed ? c.r : c.u}
Meaning as drawn: ${reversed ? c.rev : c.up}
Ways it might touch a life, as the group saw them: ${(reversed ? c.rways : c.ways).join("; ")}
Keywords the other way up: ${reversed ? c.u : c.r}
The picture, described upright: ${c.pic}
In love: ${c.love}
In work and money: ${c.work}
In oneself: ${c.self}
Question the group was given: ${c.ask}
</card>`;
    return `It is ${clock(now)}.

Three cards are on the table.

<set>
${patterns(layout, spread, reversals).map(p => `- ${p}`).join("\n")}
</set>

${spread.map(entry).join("\n\n")}

What do these three say together?`;
  }

  /* ---------- the call ---------- */
  let sdk;
  function load() {
    return sdk ||= new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "js/vendor/anthropic-sdk.js";
      s.onload = () => resolve(window.AnthropicSDK.Anthropic);
      s.onerror = () => { sdk = null; reject({ code: "load" }); };
      document.head.append(s);
    });
  }

  /* What went wrong, as { code, detail }. code: a key of errors in locale/.../ui.js. detail: words from outside, if there are any. */
  function explain(Anthropic, e) {
    if (!(e instanceof Error)) return e; // already explained
    if (Anthropic) {
      if (e instanceof Anthropic.AuthenticationError) return { code: "read-auth" };
      if (e instanceof Anthropic.NotFoundError || e instanceof Anthropic.PermissionDeniedError) return { code: "model" };
      if (e instanceof Anthropic.RateLimitError) return { code: "rate" };
      if (e instanceof Anthropic.APIConnectionError) return { code: "network" };
      if (e instanceof Anthropic.InternalServerError) return { code: "busy" };
      if (e instanceof Anthropic.APIError) return { code: "api", detail: e.error?.error?.message || e.message };
    }
    return { code: "unknown", detail: e.message };
  }

  /* Asks Claude about the chosen model, which costs nothing, to see whether the key works with it. Resolves to null, or to what is wrong, as explain() says it. */
  async function check() {
    let Anthropic;
    try {
      Anthropic = await load();
      await new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 0 }).models.retrieve(model.id);
      return null;
    } catch (e) {
      return Anthropic && e instanceof Anthropic.AuthenticationError ? { code: "check-auth" } : explain(Anthropic, e);
    }
  }

  /* Streams the reading into onText. Resolves when it is complete, rejects with what
     explain() says, and resolves quietly to false if signal is aborted. */
  async function read(layout, spread, { reversals, onText, signal }) {
    let Anthropic;
    try {
      Anthropic = await load();
      if (signal.aborted) return false;
      const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
      const stream = client.beta.messages.stream({
        model: model.id,
        max_tokens: 16000, // includes thinking; the length of the reading is set in brief()
        output_config: { effort: EFFORT },
        system: brief(layout),
        messages: [{ role: "user", content: notes(layout, spread, reversals) }],
        // If a safety filter wrongly stops a reading, another Claude model picks it up.
        // Haiku has no such stand-in.
        ...(model.noFallback ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      }, { signal });
      stream.on("text", onText);
      const message = await stream.finalMessage();
      const wrote = message.content.some(b => b.type === "text" && b.text.trim());
      if (message.stop_reason === "refusal" || !wrote) throw { code: "refusal" };
      if (message.stop_reason === "max_tokens") throw { code: "interrupted" };
      return true;
    } catch (e) {
      if (signal.aborted) return false;
      console.error(e);
      throw explain(Anthropic, e);
    }
  }

  return { get ready() { return !!key; }, get key() { return key; }, setKey, MODELS, get model() { return model.id; }, setModel, check, load, read, notes, brief };
})();
