/* Which language the page speaks, and its fixed words. English, unless another was chosen in Settings or with ?lang=.
   The words are in locale/. The browser's own language is never asked. */
window.Lang = (() => {
  const LOCALES = ["en"], KEY = "tarot-lang"; // the folders in locale/; the first is the default
  const url = new URL(location.href), asked = url.searchParams.get("lang");
  let lang = LOCALES[0];
  try { if (LOCALES.includes(localStorage.getItem(KEY))) lang = localStorage.getItem(KEY); } catch {}
  if (LOCALES.includes(asked)) {
    lang = asked;
    try { localStorage.setItem(KEY, lang); } catch {}
  }
  if (asked !== null && (asked !== lang || lang === LOCALES[0])) { // unknown, or the default, which needs no mark
    url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }
  document.documentElement.lang = lang;

  /* Fills the gaps in a line: format("{place}, face down", { place: "Past" }) */
  const format = (line, values) => line.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? "");

  /* The fixed words of index.html: [selector, key in LOCALE.ui]. A list goes to the matching elements from top to bottom. */
  const TEXT = [
    ["h1", "heading"],
    ["#together", "askTeller"],
    ["#next", "nextReader"],
    [".colophon", "colophon"],
    ["#explained-title", "explainedTitle"],
    ["#explained > p", "explained"],
    ["#explained .explain p", "explainedParts"],
    ["#chronicle-title", "chronicleTitle"],
    ["#chronicle > h3, #chronicle > p", "chronicle"],
    ["#chronicle .sources li", "sources"],
    ["#sheet-title", "settings"],
    ["#sound span:first-child", "sound"],
    ["#test", "testSound"],
    ["#reversals span:first-child", "reversals"],
    ["label[for=key]", "teller"],
    ["#key-help", "keyHelp"],
    ["label[for=model]", "model"],
    ["#forget", "forget"]
  ];
  /* [selector, attribute, key in LOCALE.ui] */
  const ATTRIBUTES = [
    ["meta[name=description]", "content", "description"],
    ["#restart", "aria-label", "restart"], ["#restart", "title", "restart"],
    ["#share", "aria-label", "share"], ["#share", "title", "share"],
    ["#history", "aria-label", "history"], ["#history", "title", "historyTip"],
    ["#settings", "aria-label", "settings"], ["#settings", "title", "settings"],
    [".spread", "aria-label", "cards"],
    [".felt", "aria-label", "deck"],
    ["#deck", "aria-label", "shuffle"],
    ["#lens", "aria-label", "enlarged"], ["#lens button", "aria-label", "close"],
    [".leave", "aria-label", "close"], [".leave", "title", "close"],
    ["#key", "placeholder", "pasteKey"]
  ];

  /* The pieces of text in an element, without the numbers of its footnotes. */
  function pieces(el) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), found = [];
    while (walk.nextNode()) {
      const node = walk.currentNode;
      if (node.data.trim() && !node.parentElement.closest(".src")) found.push(node);
    }
    return found;
  }
  /* Only the text changes, so links, footnotes, bold and italics stay. app.js calls this first. */
  function fill() {
    for (const [selector, key] of TEXT) {
      const els = [...document.querySelectorAll(selector)], rows = [LOCALE.ui[key]].flat();
      if (els.length !== rows.length) console.error(`locale/${lang}/ui.js: "${key}" has ${rows.length} entries for ${els.length} places`);
      els.forEach((el, i) => {
        const nodes = pieces(el), row = [rows[i]].flat();
        if (nodes.length !== row.length) console.error(`locale/${lang}/ui.js: "${key}" entry ${i + 1} has ${row.length} pieces for ${nodes.length} places`);
        nodes.forEach((node, j) => { if (row[j] !== undefined) node.data = row[j]; });
      });
    }
    for (const [selector, attribute, key] of ATTRIBUTES) {
      document.querySelectorAll(selector).forEach(el => el.setAttribute(attribute, LOCALE.ui[key]));
    }
  }

  return { lang, format, fill };
})();
