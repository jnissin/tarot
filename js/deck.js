/* Assembles the 78 cards and provides a fair shuffle. The words are in locale/. */
window.Deck = (() => {
  const words = LOCALE.deck;
  const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
  /* The pictures of the Major Arcana, 0 to XXI. A Minor card's is its suit and its place in it, such as Wands01. */
  const MAJOR_FILES = ["00-TheFool", "01-TheMagician", "02-TheHighPriestess", "03-TheEmpress", "04-TheEmperor", "05-TheHierophant", "06-TheLovers", "07-TheChariot",
    "08-Strength", "09-TheHermit", "10-WheelOfFortune", "11-Justice", "12-TheHangedMan", "13-Death", "14-Temperance",
    "15-TheDevil", "16-TheTower", "17-TheStar", "18-TheMoon", "19-TheSun", "20-Judgement", "21-TheWorld"];
  /* [id, copy, file, symbol] */
  const SUITS = [
    ["wands", window.WANDS, "Wands", "#fire"],
    ["cups", window.CUPS, "Cups", "#water"],
    ["swords", window.SWORDS, "Swords", "#air"],
    ["pentacles", window.PENTACLES, "Pentacles", "#earth"]
  ];
  const src = name => `assets/cards/${name}.jpg`;

  /* rank: 1 to 14 in a suit (11 to 14 are the court), null for a Major card.
     parts: what a card is built from, each [symbol, name, what it adds]. A symbol is the id of an icon in index.html, or a numeral.
     about: paragraphs, each { kind, text }, where kind is a key of headings in locale/.../deck.js. */
  const cards = window.MAJOR.map((c, i) => {
    const row = words.rows[Math.ceil(i / 7)], { major } = words.arcana; // three rows of seven, with The Fool outside them
    return {
      ...c, suit: "major", rank: null, img: src(MAJOR_FILES[i]),
      theme: Lang.format(words.themeMajor, { n: ROMAN[i] }),
      parts: [["#major", major.name, major.adds], [ROMAN[i], row.name, row.adds]],
      about: [{ kind: "arcana", text: major.about }, { kind: "number", text: `${row.about} ${words.stands[i]}`.trim() }]
    };
  });
  for (const [id, copy, file, symbol] of SUITS) {
    const suit = words.suits[id], { minor } = words.arcana;
    copy.forEach((c, i) => {
      const rank = words.ranks[i], pip = i < 10;
      cards.push({
        ...c, suit: id, rank: i + 1, img: src(file + String(i + 1).padStart(2, "0")),
        theme: Lang.format(words.themeMinor, { rank: rank.name, rankAdds: rank.adds, suit: suit.name, suitAdds: suit.adds }),
        parts: [["#minor", minor.name, minor.adds], [pip ? ROMAN[i + 1] : "#rank", rank.name, rank.adds], [symbol, suit.part, suit.adds]],
        about: [{ kind: pip ? "number" : "rank", text: rank.about }, { kind: "suit", text: suit.about }]
      });
    });
  }
  const all = lists => ["major", ...SUITS.map(([id]) => id)].flatMap(suit => lists[suit]);
  const titles = all(words.titles), ways = all(window.WAYS), built = all(window.PARTS);
  cards.forEach((c, id) => {
    c.id = id;
    c.t = titles[id];
    c.aliases = words.aliases[c.t] || [];
    [c.ways, c.rways] = ways[id];
    const [detail, sum, change, rsum] = built[id];
    c.parts.push(["#picture", words.picture, detail]);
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
