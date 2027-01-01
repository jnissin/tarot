/* The spreads: what the three places on the table stand for. The first is used until another is chosen.
   begin: the words under the deck. look: where to look for the card in one's own life, by its place.
   asked and story: the parts of the Teller's brief that depend on the spread. */
window.SPREADS = [
  {
    id: "time",
    places: ["Past", "Present", "Future"],
    begin: "Tap the deck to shuffle, and tap again when it feels right.",
    look: [
      "As your Past, this could be something behind you that still has a hold on you. Perhaps:",
      "As your Present, this could be something you are in the middle of. Perhaps:",
      "As your Future, this could be something on its way, or something you could still steer around. Perhaps:"
    ],
    asked: "They asked no particular question, and this is a single reading that they cannot reply to.",
    story: "The past leads to the present, and the present leans toward a future that can still change. It can reach up to about a year back and a year ahead."
  },
  {
    id: "matter",
    places: ["Situation", "Obstacle", "Advice"],
    begin: "Think of a situation, and tap the deck to shuffle. Tap again when it feels right.",
    look: [
      "As the Situation, this could be the heart of the matter, or a side of it that is easy to overlook. Perhaps:",
      "As the Obstacle, this could be something in the way, or a good thing that gets in the way. Perhaps:",
      "As the Advice, this could be something to lean into, or something to watch out for. Perhaps:"
    ],
    asked: "They have a situation of their own in mind and have not told you what it is, and this is a single reading that they cannot reply to.",
    story: "The obstacle stands in the way of the situation, and the advice answers them both. A good card can be in the way, and a hard one can be good advice. Do not guess what the situation is."
  }
];
