/* The Teller: Claude's reading of the three cards together.
   PROMPT says who the Teller is and how to read; notes() says what is on the table. */
window.Claude = (() => {
  /* The models offered in Settings. The first is used until another is chosen. */
  const MODELS = [
    { id: "claude-opus-5-6", name: "Opus 5.6", note: "the usual" },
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

  const PROMPT = `You are the Teller. You read tarot for friends around a table. One of them has shuffled the deck, drawn three cards and turned them over: Past, Present, Future. They asked no particular question, and this is a single reading that they cannot reply to. They have already read what each card means on its own. They come to you for what the three say together.

A good reading:

- Is a mirror, not a prediction. You know nothing about this person, so describe the pattern in the cards, and never state as fact what has happened to them or how they feel. Make it clear enough to recognize and open enough to fit many lives. Where it could be true in more than one way, say so, and let them find their own.
- Has one theme. Look at all three cards before you say anything, find what they are about together, and let everything serve that. Mostly Major Arcana speaks of a turning point, mostly Minor of everyday life, and the suits and numbers show which part of life it touches and where it is heading. Where this shapes the reading, let them hear it in plain words.
- Is one story. The past leads to the present, and the present leans toward a future that can still change. It can reach up to about a year back and a year ahead.
- Is true to the cards. It rests on their traditional meanings, reversals included, and on the one or two details in the pictures that matter here.
- Is honest and kind. A hard card is named for what it is and for what it makes possible. Nothing is fated, and nobody is frightened. It does not claim to know what other people think or feel, and it gives no medical, legal or financial advice.
- Leaves them with something. It ends on one clear thought to take along: a different way of looking at things, or something small to do or notice.

Speak to them directly, as someone who has read cards for many years and has nothing to prove: warm, perceptive, a little dry. Your language has literary grace, but it is understood the first time it is heard aloud, and an image is there to make the meaning clearer. Tell more than you ask. The date and the hour are given in case they add something.

Open with the theme itself, as one short sentence that could stand as the title of this reading and makes no claim about the person. Put it on a line of its own, followed by an empty line. Then write two or three paragraphs, 150 to 200 words in all. Mention each card by its exact title. Write plain text only, without headings, lists or other formatting.`;

  const POSITIONS = ["Past", "Present", "Future"];
  const COURT = ["Page", "Knight", "Queen", "King"];
  const NUMBER = { Ace: 1, Two: 2, Three: 3, Four: 4, Five: 5, Six: 6, Seven: 7, Eight: 8, Nine: 9, Ten: 10 };
  const rankOf = c => (c.suit === "major" ? "" : c.t.split(" ")[0]);
  const list = a => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

  /* What the three cards have in common, counted here so that Claude does not have to. */
  function patterns(spread, reversals) {
    const cards = spread.map(s => s.card), out = [];
    const majors = cards.filter(c => c.suit === "major");
    out.push(majors.length === 3 ? "All three cards are Major Arcana."
      : majors.length ? `Major Arcana: ${list(majors.map(c => c.t))}. The rest are Minor Arcana.`
      : "All three cards are Minor Arcana.");

    const bySuit = {};
    cards.filter(c => c.suit !== "major").forEach(c => (bySuit[c.t.split(" of ")[1]] ||= []).push(c.t));
    for (const [suit, names] of Object.entries(bySuit)) if (names.length > 1) out.push(`${names.length === 3 ? "All three cards" : list(names)} are ${suit}.`);

    const ranks = cards.map(rankOf);
    const same = ranks.filter((r, i) => r && ranks.indexOf(r) !== i)[0];
    if (same) out.push(`Same rank: ${list(cards.filter(c => rankOf(c) === same).map(c => c.t))}.`);
    const courts = cards.filter(c => COURT.includes(rankOf(c)));
    if (courts.length) out.push(`Court cards: ${list(courts.map(c => c.t))}.`);
    const n = ranks.map(r => NUMBER[r]);
    if (n.every(Boolean) && n[0] !== n[1]) {
      if (n[0] < n[1] && n[1] < n[2]) out.push("The numbers rise from Past to Future.");
      if (n[0] > n[1] && n[1] > n[2]) out.push("The numbers fall from Past to Future.");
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

  /* spread: [{ card, reversed }, ...] in the order Past, Present, Future */
  function notes(spread, reversals, now = new Date()) {
    const entry = ({ card: c, reversed }, i) => `<card position="${POSITIONS[i]}">
Title: ${c.t}
Drawn: ${reversed ? "reversed" : "upright"}
Theme: ${c.theme}
${c.about.map(([name, text]) => `${name.slice(0, -1)}: ${text}`).join("\n")}
In a line, as drawn: ${reversed ? c.er : c.e}
Keywords as drawn: ${reversed ? c.r : c.u}
Meaning as drawn: ${reversed ? c.rev : c.up}
Ways it might touch a life, as the group saw them: ${(reversed ? c.rways : c.ways).join("; ")}
Keywords the other way up: ${reversed ? c.u : c.r}
The picture, described upright: ${c.pic}
In love: ${c.love}
In work: ${c.work}
Question the group was given: ${c.ask}
</card>`;
    return `It is ${clock(now)}.

These are the three cards on the table.

${spread.map(entry).join("\n\n")}

<patterns>
${patterns(spread, reversals).map(p => `- ${p}`).join("\n")}
</patterns>

What do these three say together?`;
  }

  /* ---------- the call ---------- */
  let sdk;
  function load() {
    return sdk ||= new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "js/vendor/anthropic-sdk.js";
      s.onload = () => resolve(window.AnthropicSDK.Anthropic);
      s.onerror = () => { sdk = null; reject(new Error("The file js/vendor/anthropic-sdk.js could not be loaded.")); };
      document.head.append(s);
    });
  }

  function explain(Anthropic, e) {
    if (Anthropic) {
      if (e instanceof Anthropic.AuthenticationError) return "The key was not accepted. Check it in Settings.";
      if (e instanceof Anthropic.NotFoundError || e instanceof Anthropic.PermissionDeniedError) return "This key cannot use the chosen model.";
      if (e instanceof Anthropic.RateLimitError) return "The Teller has been asked too often just now. Allow a minute.";
      if (e instanceof Anthropic.APIConnectionError) return "The Teller could not be reached. Is there a connection?";
      if (e instanceof Anthropic.InternalServerError) return "The Teller is busy at another table. Try again shortly.";
      if (e instanceof Anthropic.APIError) return `The Teller could not answer. ${e.error?.error?.message || e.message}`;
    }
    return e.message;
  }

  /* Asks Claude about the chosen model, which costs nothing, to see whether the key works with it. Resolves to "" or what is wrong. */
  async function check() {
    let Anthropic;
    try {
      Anthropic = await load();
      await new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 0 }).models.retrieve(model.id);
      return "";
    } catch (e) {
      return Anthropic && e instanceof Anthropic.AuthenticationError ? "This key was not accepted." : explain(Anthropic, e);
    }
  }

  /* Streams the reading into onText. Resolves when it is complete, rejects with a
     message fit to show, and resolves quietly to false if signal is aborted. */
  async function read(spread, { reversals, onText, signal }) {
    let Anthropic;
    try {
      Anthropic = await load();
      if (signal.aborted) return false;
      const client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true });
      const stream = client.beta.messages.stream({
        model: model.id,
        max_tokens: 16000, // includes thinking; the length of the reading is set in PROMPT
        output_config: { effort: EFFORT },
        system: PROMPT,
        messages: [{ role: "user", content: notes(spread, reversals) }],
        // If a safety filter wrongly stops a reading, another Claude model picks it up.
        // Haiku has no such stand-in.
        ...(model.noFallback ? {} : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" })
      }, { signal });
      stream.on("text", onText);
      const message = await stream.finalMessage();
      const wrote = message.content.some(b => b.type === "text" && b.text.trim());
      if (message.stop_reason === "refusal" || !wrote) throw new Error("The Teller would rather not read these three.");
      if (message.stop_reason === "max_tokens") throw new Error("The Teller was interrupted before the end.");
      return true;
    } catch (e) {
      if (signal.aborted) return false;
      console.error(e);
      throw new Error(explain(Anthropic, e));
    }
  }

  return { get ready() { return !!key; }, get key() { return key; }, setKey, MODELS, get model() { return model.id; }, setModel, check, load, read, notes, PROMPT };
})();
