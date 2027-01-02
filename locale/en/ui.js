/* The words of the page. {name} is a gap that Lang.format() fills.
   A list inside a list is one paragraph in pieces: the pieces go around the bold, italic and footnote marks in index.html. */
window.LOCALE ||= {};
LOCALE.ui = {
  /* ---------- the page itself: keep index.html the same as these ---------- */
  description: "A three-card tarot reading to share with friends.",
  heading: "A three-card tarot reading",
  restart: "Start over",
  share: "Share the reading",
  history: "A short history of tarot",
  historyTip: "A short history",
  settings: "Settings",
  close: "Close",
  cards: "The three cards",
  deck: "The deck",
  shuffle: "Shuffle the deck",
  enlarged: "Card, enlarged",
  askTeller: "Ask the Teller",
  nextReader: "Next person",
  colophon: "Drawn by Pamela Colman Smith, 1909. Card scans prepared by Luciella Elisabeth Scarlett.",

  explainedTitle: "The parts of a card",
  explained: [
    "Each part adds something of its own. The meaning is what they say together.",
    ["Across your three cards,", " look for what repeats. Two of a suit point to the same part of life, and several Major cards to something larger."],
    "These are customs, not rules. Readers differ, and you’re free to as well. The cards don’t predict. They give you something to think with."
  ],
  explainedParts: [
    ["Arcana.", " How big the matter is. Major cards mark the larger turns in a life, Minor cards the days in between."],
    ["Number.", " How far along things are, from the Ace that begins to the Ten that completes. On a Major card, its place among the twenty-two."],
    ["Rank.", " Who is acting, and how: a curious Page, a Knight in pursuit, a Queen who understands, a King in command."],
    ["Suit.", " Which part of life. Wands are fire and drive, Cups water and feeling, Swords air, thought and truth, Pentacles earth and practical life."],
    ["Picture.", " What sets this card apart. Begin with whatever you notice first."],
    ["Reversed.", " The same card with something changed: held back, overdone, turned inward, or beginning to ease."]
  ],

  chronicleTitle: "A short history",
  chronicle: [ // headings and paragraphs, from top to bottom
    "Tarot began as a card game. The reading offered here is a later use of the same seventy-eight cards: a few of them laid out, each with a place, so that a person can look at a life.",
    "A game, first",
    ["By the 1440s, in the courts of northern Italy, makers were adding twenty-one painted triumphs, and a Fool, to a pack of four suits. The new cards could take a trick. People sat down with them to win a game. The early decks did not all match, though some of their subjects are still in the deck, among them Death, The Star and Wheel of Fortune.", " For a long time the game was enough. It traveled, and the deck remained a pack for play."],
    "When the cards began to speak",
    ["The change began in Paris, around 1780.", " Antoine Court de Gébelin announced that the cards were a holy book of ancient Egypt. Historians have found no such book.", " Around the same years a fortune-teller named Etteilla began to give cards meanings. Later writers tied the pictures to Kabbalah and to magic. The images were centuries old. The meanings laid upon them were new."],
    "In 1909 Pamela Colman Smith painted a scene on every card, even the numbered ones, for a deck published by Arthur Edward Waite. This site uses those pictures. A reader can begin from whatever they notice first.",
    "Three cards",
    ["A reading of three cards belongs to this later life of the deck. In 1889 the French writer Papus, as one part of a larger layout, used three trump cards to stand for past, present, and future.", " The plain row used here, each card with a named place, became a common way to ask a small question and hear a story in return. Past, Present, Future is one way of naming the places. Situation, Obstacle, Advice is another. The names tell you what to ask of each card."],
    "A means of reflection",
    "The later life of the deck has another side. Many people now use the cards as a means of self-reflection: a way to look at a situation, a feeling, or a choice, and to notice what the pictures stir.",
    ["Mary K. Greer wrote for readers who wished to sit with the cards themselves, and to treat them as a tool for self-knowledge.", " A reading of three cards belongs to that use. The three places give you somewhere to start, and what comes to mind is yours to keep or leave."],
    "Sources"
  ],
  sources: [
    "Tim Husband, “Before Fortune-Telling: The History and Structure of Tarot Cards,” The Metropolitan Museum of Art, 2016",
    "The Morgan Library & Museum, “Visconti-Sforza Tarot Cards”",
    "David Parlett, “Tarot,” Encyclopaedia Britannica",
    "Victoria and Albert Museum, “A history of tarot cards”",
    ["Papus, ", "The Tarot of the Bohemians", ", “Rapid Process,” 1889; English edition 1892"],
    ["Mary K. Greer, ", "Tarot for Your Self: A Workbook for Personal Transformation", ", 1984"],
    "The Morgan Library & Museum, “Tarot! Renaissance Symbols, Modern Visions”"
  ],

  sound: "Sound",
  testSound: "Test the sound",
  reversals: "Reversed cards",
  language: "Language",
  teller: "The Teller",
  keyHelp: "The Teller is Claude, an AI. With a Claude API key, it can read your three cards together. The key is kept in this browser and sent only to Claude.",
  pasteKey: "Paste a key",
  model: "Model",
  forget: "Forget the key",

  /* ---------- the table ---------- */
  otherSpread: "Or {places}",
  shuffling: "Shuffling. Tap to stop.",
  faceDown: "Card {n} of {total}, face down",
  reversedName: "{title}, reversed",
  reversedWord: "reversed",
  shown: "{place}: {name}. Read",
  hidden: "{place}, face down. Turn over",

  /* ---------- the page of a card ---------- */
  upright: "Upright",
  reversed: "Reversed",
  built: "How the card is built",
  whatAreThese: "What are these?",
  picture: "The picture.",
  otherWay: "{way}, it would be:",
  inLife: "In life",
  inLifeReversed: "In life, either way up",
  love: "Love.",
  work: "Work and money.",
  self: "Yourself.",
  inReading: "In your reading",
  noneOfThese: "If none of these fits, trust what came to mind first.",
  lookCloser: "Look closer at the card",

  /* ---------- the Teller ---------- */
  together: "The three together",
  asRead: "As read by the Teller",
  looking: "The Teller is looking at your cards.",
  tapToReturn: "Tap a card to return to its page.",
  askAgain: "Ask again",
  quotes: ["“", "”", "‘", "’"], // opening and closing, double and single
  errors: { // by the codes in js/claude.js
    load: "The file js/vendor/anthropic-sdk.js could not be loaded.",
    "check-auth": "This key was not accepted.",
    "read-auth": "The key was not accepted. Check it in Settings.",
    model: "This key cannot use the chosen model.",
    rate: "The Teller has been asked too often just now. Allow a minute.",
    network: "The Teller could not be reached. Is there a connection?",
    busy: "The Teller is busy at another table. Try again shortly.",
    api: "The Teller could not answer. {detail}",
    refusal: "The Teller couldn’t answer this time. That says nothing about your cards.",
    interrupted: "The Teller was interrupted before the end.",
    "cut-short": "The story was cut short.",
    unknown: "{detail}"
  },

  /* ---------- sharing ---------- */
  dateLocale: "en-GB", // how the date and the time are written
  shareLead: "A tarot reading, {date}, {time}",
  shareTeller: "The three together, as read by the Teller (Claude, an AI)",
  copied: "The reading is copied, ready to paste.",
  shareFailed: "This browser would not share or copy the reading.",

  /* ---------- settings ---------- */
  on: "on",
  off: "off",
  checking: "Checking the key…",
  ready: "The Teller is ready.",
  keyGone: "The key is gone from this browser.",
  modelNotes: { usual: "the usual", cheaper: "cheaper", cheapest: "cheapest" },
  soundTest: {
    blocked: "The browser held it back. Tap again.",
    touch: "Can’t hear it? Turn off silent mode and turn up the volume.",
    pointer: "Can’t hear it? Turn up the volume."
  }
};
