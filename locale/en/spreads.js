/* The words of each spread, by its id in js/spreads.js. Every list has one entry for each of the three places.
   begin: the words under the deck. look: where to look for the card in one's own life, [in bold, the rest].
   choose, chooseSwipe: before a card is drawn, where the fan fits the screen and where it has to be turned.
   turn: before a card is turned over. first: when a later card is tapped too early. */
window.LOCALE ||= {};
LOCALE.spreads = {
  time: {
    places: ["Past", "Present", "Future"],
    begin: "Tap the deck to shuffle, and tap again when it feels right.",
    look: [
      ["As your Past,", " this could be something behind you that still has a hold on you. Perhaps:"],
      ["As your Present,", " this could be something you are in the middle of. Perhaps:"],
      ["As your Future,", " this could be something on its way, or something you could still steer around. Perhaps:"]
    ],
    choose: ["Choose a card for the Past.", "Choose a card for the Present.", "Choose a card for the Future."],
    chooseSwipe: ["Choose a card for the Past and swipe it up.", "Choose a card for the Present and swipe it up.", "Choose a card for the Future and swipe it up."],
    turn: ["Turn over the Past.", "Turn over the Present.", "Turn over the Future."],
    first: ["The Past comes first.", "The Present comes first.", "The Future comes first."]
  },
  matter: {
    places: ["Situation", "Obstacle", "Advice"],
    begin: "Think of a situation, and tap the deck to shuffle. Tap again when it feels right.",
    look: [
      ["As the Situation,", " this could be the heart of the matter, or a side of it that is easy to overlook. Perhaps:"],
      ["As the Obstacle,", " this could be something in the way, or a good thing that gets in the way. Perhaps:"],
      ["As the Advice,", " this could be something to lean into, or something to watch out for. Perhaps:"]
    ],
    choose: ["Choose a card for the Situation.", "Choose a card for the Obstacle.", "Choose a card for the Advice."],
    chooseSwipe: ["Choose a card for the Situation and swipe it up.", "Choose a card for the Obstacle and swipe it up.", "Choose a card for the Advice and swipe it up."],
    turn: ["Turn over the Situation.", "Turn over the Obstacle.", "Turn over the Advice."],
    first: ["The Situation comes first.", "The Obstacle comes first.", "The Advice comes first."]
  }
};
