/* The words of each spread, in Finnish. The same keys as in locale/en/spreads.js, where they are explained. */
window.LOCALE ||= {};
LOCALE.spreads = {
  time: {
    places: ["Menneisyys", "Nykyhetki", "Tulevaisuus"],
    begin: "Sekoita pakka napauttamalla. Napauta uudelleen, kun tuntuu hyvältä.",
    look: [
      ["Menneisyydessäsi", " tämä voi olla jotain, mikä vaikuttaa sinuun yhä. Ehkä:"],
      ["Nykyhetkessäsi", " tämä voi olla jotain, minkä keskellä elät juuri nyt. Ehkä:"],
      ["Tulevaisuudessasi", " tämä voi olla jotain, mikä on tulossa tai minkä voit vielä välttää. Ehkä:"]
    ],
    choose: ["Valitse kortti menneisyydelle.", "Valitse kortti nykyhetkelle.", "Valitse kortti tulevaisuudelle."],
    chooseSwipe: ["Valitse kortti menneisyydelle ja pyyhkäise se ylös.", "Valitse kortti nykyhetkelle ja pyyhkäise se ylös.", "Valitse kortti tulevaisuudelle ja pyyhkäise se ylös."],
    turn: ["Käännä menneisyyden kortti.", "Käännä nykyhetken kortti.", "Käännä tulevaisuuden kortti."],
    first: ["Ensin on menneisyyden vuoro.", "Ensin on nykyhetken vuoro.", "Ensin on tulevaisuuden vuoro."]
  },
  matter: {
    places: ["Tilanne", "Este", "Neuvo"],
    begin: "Ajattele jotakin tilannetta ja sekoita pakka napauttamalla. Napauta uudelleen, kun tuntuu hyvältä.",
    look: [
      ["Tilanteesta", " tämä voi kertoa, mistä oikeastaan on kyse tai mikä jää helposti huomaamatta. Ehkä:"],
      ["Esteestä", " tämä voi kertoa, mikä on tiellä. Joskus se on jotain hyvääkin. Ehkä:"],
      ["Neuvona", " tämä voi kertoa, mihin kannattaa tarttua tai mitä varoa. Ehkä:"]
    ],
    choose: ["Valitse kortti tilanteelle.", "Valitse kortti esteelle.", "Valitse kortti neuvolle."],
    chooseSwipe: ["Valitse kortti tilanteelle ja pyyhkäise se ylös.", "Valitse kortti esteelle ja pyyhkäise se ylös.", "Valitse kortti neuvolle ja pyyhkäise se ylös."],
    turn: ["Käännä tilanteen kortti.", "Käännä esteen kortti.", "Käännä neuvon kortti."],
    first: ["Ensin on tilanteen vuoro.", "Ensin on esteen vuoro.", "Ensin on neuvon vuoro."]
  }
};
