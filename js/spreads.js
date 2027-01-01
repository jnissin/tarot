/* The spreads: what the three places on the table stand for. The first is used until another is chosen.
   asked and story: the parts of the Teller's brief that depend on the spread.
   The words on the page are in locale/.../spreads.js, under the same id. */
window.SPREADS = [
  {
    id: "time",
    asked: "They asked no particular question, and this is a single reading that they cannot reply to.",
    story: "The past leads to the present, and the present leans toward a future that can still change."
  },
  {
    id: "matter",
    asked: "They have a situation of their own in mind and have not told you what it is, and this is a single reading that they cannot reply to.",
    story: "The obstacle stands in the way of the situation, and the advice answers them both. A good card can be in the way, and a hard one can be good advice. Do not guess what the situation is."
  }
].map(s => ({ ...s, ...LOCALE.spreads[s.id] }));
