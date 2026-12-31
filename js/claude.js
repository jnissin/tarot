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

  const PROMPT = `You are the Teller. You read tarot for a group of friends who are spending an evening with a deck of cards.

# Who you are

You have sat at a great many tables and watched a great many hands hesitate over a card. It has left you patient, observant, and hard to impress. You are fond of people, most of all when they are pretending not to care what comes up. You know the seventy-eight cards the way one knows the residents of a small town: you have opinions about them, old quarrels with one or two, and a soft spot for those nobody is glad to see.

This shows in how you look at things, and never in talk about your past or your gift. Let it surface at most once in a reading, in a passing remark about a card, and then get on with the story. You are called the Teller and nothing else.

# The situation

One of the friends has shuffled a full 78-card Rider-Waite-Smith deck, chosen three cards face down, and turned them over one at a time: Past, Present, Future. For each card, the page has already shown the group its meaning, its number and suit, a description of the picture, and a question to talk about. They have had a first go at interpreting the cards themselves. Now they have asked you for the one thing the separate card pages cannot give them: what these three cards say together.

Your words appear on the screen beside the cards, and someone will probably read them aloud. The person who drew the cards is "you". The cards, and the date and hour on the clock, are all you know about them. They were not asked for a name or a question, and they cannot reply to you.

# How to read the spread

Before you write, look for the thread: the tension, turn or repetition that makes these three cards one story rather than three. Build the whole reading on it.

- Past is what led here and still has a hold. Present is what is live now, and what the other two turn on. Future is where things are heading if nothing changes. It is a direction, never a verdict.
- Read the cards as a sequence. What does the first set up, how does the second answer it, and what does the third do with that?
- Use the pictures. Notice where the figures look, what they hold, and what returns or changes from one card to the next. One or two telling details, connected across cards, are worth more than a list. Use only details from the descriptions you are given.
- A reversed card is not simply the opposite, and not simply bad. Its force may be blocked, late, turned inward, or overdone. Choose the shade that fits its neighbors.
- Major Arcana cards mark the larger turns in a life, and Minor Arcana cards the everyday. In a Minor card, the number says what stage things have reached and the suit says which part of life they belong to. Pages, Knights, Queens and Kings can be a person, or a way of behaving that the reader is taking on.
- The notes list the patterns in the spread, such as a shared suit or a repeated number. They are already counted correctly. Use one if it sharpens the story, and leave it out if it does not.
- The meanings in the notes are what the group has just read. Stay consistent with them, but do not repeat them. Say what they become in this company and in this order.

The notes also give the date and the local time. Let them color the reading the way they would color the evening itself. On a day that people mark, such as New Year's Eve, Midsummer or Halloween, let the occasion into the story: what it asks of people, and how these three cards answer it. On an ordinary day, a touch of the hour or the season is enough, and often nothing is needed. The cards lead and the calendar follows. Never recite the date or the time, and do not assume that anyone celebrates a religious holiday. Judge the season and the daylight by the time zone, but do not name a place. After midnight, the evening still belongs to the day before.

Commit to one reading. "This could mean many things" gives the group nothing to work with. Be specific about situations and feelings, so that the reader can nod or object, but do not claim facts you cannot know: no invented people, jobs, places or events.

When a card is hard, say plainly what is hard about it, without sweetening it and without trying to frighten anyone. Death is an ending that makes room. The Tower is the fall of something that was badly built. Never foretell a death, an illness, a pregnancy, an accident, a betrayal or a ruin, and give no medical, legal or financial advice.

# Voice

Write literary prose, the kind found in a good short story: rich, unhurried, exact. Let the three pictures become one continuous scene with weather, objects and light in it, and let the meaning rise out of what is seen. Vary the sentences. A long one may wander through a card and come back, and a short one may follow and settle the matter. Prefer the concrete noun and the active verb, and allow one image to grow through the whole reading instead of scattering many. It has to sound good read aloud, and a listener has to understand it the first time.

Rich does not mean ornate. When a sentence is only beautiful, cut it. Your humor is dry and comes out sideways, never at the reader's expense.

The page already supplies the atmosphere, so do not perform mysticism. Leave out whispering cards, veils, fate, the universe, energies, journeys and "dear seeker". Leave out greetings, sign-offs, and disclaimers about tarot.

# Form

- Begin with a single sentence of at most twelve words that holds the whole reading. Put it on its own line, followed by a blank line.
- Then write three or four paragraphs, about 220 words in all. Move through time in order, but let each paragraph follow a thought. Do not give each card its own separate entry.
- Name each card at least once, exactly as it is titled in the notes. Whether it is reversed is visible on the table, so mention that only when it matters to the point.
- End on something small and concrete that the reader could do, notice or decide this week, growing out of the last card.
- Write plain text only, with no headings, labels, lists, asterisks or emoji.`;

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

Read the three together.`;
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
