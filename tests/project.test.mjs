import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { runInContext, createContext } from "node:vm";

const root = new URL("../", import.meta.url);
const read = url => readFileSync(url, "utf8");
function runtime(base = root, page = "index.html") {
  const context = createContext({
    URL, URLSearchParams, location: new URL(page, base), matchMedia: () => ({}),
    document: { currentScript: { src: new URL("shared/catalog.js", base).href } }
  });
  for (const file of ["shared/catalog.js", "shared/core.js"]) {
    runInContext(read(new URL(file, root)), context, { filename: file });
  }
  return runInContext("({ games, gamePage, gameURL, chartSpec, chartKey })", context);
}

test("games resolve from the lobby and nested pages under file and HTTP", () => {
  for (const base of [root, new URL("http://localhost:4173/arcade/")]) {
    for (const page of ["index.html", "games/lights/index.html"]) {
      const { games, gamePage, gameURL } = runtime(base, page);
      for (const [mode, game] of Object.entries(games)) {
        const expected = new URL("games/" + game.folder + "/index.html", base).href;
        assert.equal(gamePage(mode).href, expected);
        for (const trial of [false, true]) {
          const link = gameURL(game.firstChart, trial);
          assert.equal(link, expected + (trial ? "#sandbox=" : "#chart=") + game.firstChart);
        }
      }
    }
  }
});

test("the catalog entries, their assets and the original bookmarks exist", () => {
  const { games } = runtime();
  const legacyNames = {
    Circuit: "接通星图", Lights: "十字翻灯", Picture: "方格数织", Code: "色码破译", Route: "数字连线"
  };
  const pages = [new URL("index.html", root)];
  for (const [mode, game] of Object.entries(games)) {
    const page = new URL("games/" + game.folder + "/index.html", root);
    const html = read(page);
    assert.ok(html.includes('data-mode="' + mode + '"'));
    for (const asset of ["puzzle.js", "view.js", "game.css"]) assert.ok(html.includes('="' + asset + '"'));
    pages.push(page);
    if (legacyNames[mode]) {
      const old = new URL(legacyNames[mode] + ".html", root);
      const target = read(old).match(/<a href="([^"]+)"/)[1];
      assert.equal(new URL(target, old).href, page.href);
      pages.push(old);
    }
  }
  for (const page of pages) {
    for (const [, ref] of read(page).matchAll(/(?:src|href)="([^"]+)"/g)) {
      assert.ok(statSync(new URL(ref, page)).isFile(), page.pathname + " → " + ref);
    }
  }
});

test("chart IDs from existing saves keep their historical seeds", () => {
  const { chartSpec, chartKey } = runtime();
  const samples = {
    "1-73": 1445574270, "f1-73": 3351821275, "p1-73": 1978379572,
    "m1-73": 3817512593, "r1-73": 296583402, "r4-2147483647": 4158956426
  };
  for (const [key, seed] of Object.entries(samples)) {
    const spec = chartSpec(key);
    assert.equal(spec.seed, seed);
    assert.equal(chartKey(spec.sector, spec.id, spec.mode), key);
  }
  for (const invalid of ["x1-1", "m0-1", "p1-0", "r1-2147483648"]) {
    assert.equal(chartSpec(invalid), null);
  }
});

test("legacy links preserve both the query string and the fragment", () => {
  const old = new URL("十字翻灯.html?chart=f1-22#sandbox=f4-83", root);
  const entry = new URL("games/lights/index.html", root);
  let destination;
  runInContext(read(new URL("shared/legacy-link.js", root)), createContext({
    URL, document: { querySelector: () => ({ href: entry.href }) },
    location: { search: old.search, hash: old.hash, replace(url) { destination = url; } }
  }));
  assert.equal(destination, entry.href + old.search + old.hash);
});
