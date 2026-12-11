import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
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
  return runInContext("({ games, gamePage, gameURL, chartSpec, chartKey, routeParam, sandbox })", context);
}

test("games resolve from the lobby and game pages under file and HTTP", () => {
  for (const base of [root, new URL("http://localhost:4173/arcade/")]) {
    for (const page of ["index.html", "pages/十字翻灯.html"]) {
      const { games, gamePage, gameURL } = runtime(base, page);
      for (const [mode, game] of Object.entries(games)) {
        const expected = new URL(game.page, base).href;
        assert.equal(gamePage(mode).href, expected);
        for (const trial of [false, true]) {
          const link = gameURL(game.firstChart, trial);
          assert.equal(link, expected + (trial ? "#sandbox=" : "#chart=") + game.firstChart);
        }
      }
    }
  }
});

test("game pages live in pages/ and load their own module assets", () => {
  const { games } = runtime();
  const legacyNames = {
    Circuit: "接通星图", Lights: "十字翻灯", Picture: "方格数织", Code: "色码破译", Route: "数字连线"
  };
  const gamePaths = Object.values(games).map(game => game.page);
  assert.deepEqual(readdirSync(root).filter(name => name.endsWith(".html")).sort(), ["index.html", "后台.html"]);
  assert.deepEqual(readdirSync(new URL("pages/", root)).filter(name => name.endsWith(".html"))
    .map(name => "pages/" + name).sort(), gamePaths.slice().sort());
  for (const [mode, game] of Object.entries(games)) {
    const page = new URL(game.page, root);
    const html = read(page);
    assert.ok(html.includes('data-mode="' + mode + '"'));
    for (const asset of ["puzzle.js", "view.js", "game.css"]) {
      assert.ok(html.includes('="../games/' + game.folder + '/' + asset + '"'));
    }
    if (legacyNames[mode]) assert.equal(game.page, "pages/" + legacyNames[mode] + ".html");
  }
  for (const name of ["index.html", "后台.html", ...gamePaths]) {
    const page = new URL(name, root);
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

test("Chinese bookmarks open their original chart or sandbox", () => {
  const { routeParam, sandbox } = runtime(root, "pages/十字翻灯.html?chart=f1-22#sandbox=f4-83");
  assert.equal(routeParam("chart"), "f1-22");
  assert.equal(routeParam("sandbox"), "f4-83");
  assert.equal(sandbox, true);
});
