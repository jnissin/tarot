/* Assembles the 78 cards and provides a fair shuffle. */
window.Deck = (() => {
  /* Every Minor card is a number (or a member of the court) meeting a suit: [name, theme, about]. */
  const RANKS = [
    ["Ace", "beginnings", "The Ace is One: the seed of its suit, whole, before anyone has done anything with it."],
    ["Two", "balance", "One has become two, so now there is something to weigh: a partner, a rival, a choice."],
    ["Three", "growth", "Two things have made a third. Threes are about what grows once other people and other forces are involved."],
    ["Four", "stability", "Four corners make a room. Things hold still here, for rest, for safety, or for too long."],
    ["Five", "upheaval", "Five breaks the room that Four had built. Something is lost, fought over or shaken loose, halfway through the suit."],
    ["Six", "recovery", "After the trouble of Five, Six finds its footing. Help is given, a crossing is made, and the way gets easier."],
    ["Seven", "testing", "Seven stops to ask whether it is worth it. It tries a person’s nerve, faith and patience."],
    ["Eight", "momentum", "Eight is effort that has gathered weight. Things move, or they strain against whatever is holding them."],
    ["Nine", "culmination", "Nine is nearly the end, with the suit at its strongest. Every Nine in this deck shows one person, alone with what it has brought."],
    ["Ten", "completion", "Ten is the end of the count. The suit has gone as far as it can, and after it comes another Ace."],
    ["Page", "curiosity", "Pages are the youngest at court. They carry news, ask questions, and try things for the first time."],
    ["Knight", "pursuit", "Knights ride out after what the suit wants, each at his own speed, from a gallop to a standstill."],
    ["Queen", "understanding", "Queens hold the suit from within. They have understood it, and they live by it."],
    ["King", "command", "Kings hold the suit in the open. They direct it and answer for it, and other people depend on them."]
  ];
  const SUITS = [
    ["Wands", window.WANDS, "drive", "Wands belong to fire: drive, passion, work."],
    ["Cups", window.CUPS, "feeling", "Cups belong to water: feeling, love, intuition."],
    ["Swords", window.SWORDS, "thought and truth", "Swords belong to air: thought, truth, conflict."],
    ["Pentacles", window.PENTACLES, "worldly things", "Pentacles belong to earth: body, home, money."]
  ];
  const ELEMENT = { Wands: "fire", Cups: "water", Swords: "air", Pentacles: "earth" };
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  /* The Major Arcana walk in three rows of seven, with The Fool outside them: [name, theme, about]. */
  const ROWS = [
    ["Outside the count", "free to begin", ""],
    ["In the first seven", "life in the world", "The first seven, from The Magician to The Chariot, are about finding a place in the world."],
    ["In the middle seven", "the search within", "The middle seven, from Strength to Temperance, turn inward, to what a person is made of."],
    ["In the last seven", "greater forces", "The last seven, from The Devil to The World, are about forces greater than one person."]
  ];
  const src = name => `resources/cards/${name}.jpg`;

  /* parts: what a card is built from, each [symbol, name, what it adds]. A symbol is the id of an icon in index.html, or a numeral. */
  const cards = window.MAJOR.map((c, i) => {
    const [row, matter, about] = ROWS[Math.ceil(i / 7)];
    return {
      ...c, img: src(c.img), suit: "major",
      theme: `Major Arcana, ${c.n}`,
      parts: [["#major", "Major Arcana", "a larger turn"], [c.n, row, matter]],
      about: [["The arcana.", "The twenty-two Major cards mark the larger turns in a life."], ["The number.", `${about} ${window.STANDS[i]}`.trim()]]
    };
  });
  for (const [suit, list, matter, element] of SUITS) {
    list.forEach((c, i) => cards.push({
      ...c,
      t: `${RANKS[i][0]} of ${suit}`,
      img: src(suit + String(i + 1).padStart(2, "0")),
      suit: suit.toLowerCase(),
      theme: `${RANKS[i][0]} for ${RANKS[i][1]}, ${suit} for ${matter}`,
      parts: [["#minor", "Minor Arcana", "everyday life"], [ROMAN[i] || "#rank", RANKS[i][0], RANKS[i][1]], [`#${ELEMENT[suit]}`, `${suit}, of ${ELEMENT[suit]}`, matter]],
      about: [[i < 10 ? "The number." : "The rank.", RANKS[i][2]], ["The suit.", element]]
    }));
  }
  const all = lists => ["major", ...SUITS.map(s => s[0].toLowerCase())].flatMap(suit => lists[suit]);
  const ways = all(window.WAYS), built = all(window.PARTS);
  cards.forEach((c, id) => {
    c.id = id;
    [c.ways, c.rways] = ways[id];
    const [detail, sum, change, rsum] = built[id];
    c.parts.push(["#picture", "The picture", detail]);
    Object.assign(c, { sum, change, rsum });
  });

  /* Uniform integer in [0, n). Values from the uneven tail of the 32-bit range
     are thrown away, so no result is even slightly more likely than another. */
  function randomInt(n) {
    const limit = Math.floor(2 ** 32 / n) * n;
    const buf = new Uint32Array(1);
    do crypto.getRandomValues(buf); while (buf[0] >= limit);
    return buf[0] % n;
  }

  /* Fisher-Yates over the full deck; each card is independently reversed half the time. */
  function shuffled() {
    const order = cards.map(c => ({ id: c.id, rev: randomInt(2) === 1 }));
    for (let i = order.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  return { cards, shuffled, randomInt };
})();
