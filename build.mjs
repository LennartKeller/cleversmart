import { readFileSync, cpSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
const banks = runInNewContext(
  readFileSync("public/questions.js", "utf8") + ";banks",
);
const { notes, illustrations, germanCards } = runInNewContext(
  readFileSync("public/notes.js", "utf8") +
    ";({notes,illustrations,germanCards})",
);
const normalize = (text) =>
  text.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
assert.equal(banks.length, 3);
for (const [mode, bank] of banks.entries()) {
  const prompts = [new Set(), new Set()];
  const counts = Array.from({ length: 6 }, () => [0, 0, 0, 0]);
  for (const [index, row] of bank.entries()) {
    const where = "Bank " + mode + ", row " + index;
    assert.equal(row.length, 6, where);
    const [category, difficulty] = row;
    assert(Number.isInteger(category) && category >= 0 && category < 6, where);
    assert(
      Number.isInteger(difficulty) &&
        difficulty >= -1 &&
        difficulty < counts[category].length,
      where,
    );
    if (difficulty >= 0) {
      const fact = notes[mode][index];
      assert(
        fact?.length === 2 &&
          fact.every((x) => typeof x === "string" && x.trim()),
        where + " needs two explanations",
      );
    }
    if (difficulty >= 0) counts[category][difficulty]++;
    for (const language of [0, 1]) {
      const question = row[2 + language],
        choices = row[4 + language];
      assert(Array.isArray(choices) && choices.length === 4, where);
      for (const text of [question, ...choices]) {
        assert(typeof text === "string" && text.trim(), where);
      }
      const key = normalize(question);
      assert(!prompts[language].has(key), where + " repeats " + question);
      prompts[language].add(key);
      assert.equal(
        new Set(choices.map(normalize)).size,
        4,
        where + " repeats an answer",
      );
    }
  }
  assert(
    counts.flat().every((n) => n > 0),
    "Missing deck in bank " + mode,
  );
  console.log(
    "Bank",
    mode,
    "playable questions:",
    counts.flat().reduce((a, b) => a + b, 0),
  );
}
for (const [mode, bank] of banks.entries()) {
  for (let c = 0; c < 6; c++)
    for (let d = 0; d < 4; d++) {
      const matches = bank.flatMap(([cat, level], i) =>
        cat === c && level === d ? [i] : [],
      );
      if (mode < 2) {
        assert(matches.some((i) => illustrations[mode][i] === mode * 6 + c));
        assert(
          matches.some((i) => illustrations[mode][i] === 12 + mode * 6 + c),
        );
      } else {
        assert(matches.some((i) => illustrations[mode][i] === 24 + c));
      }
      if (!mode) assert(matches.some((i) => germanCards.has(i)));
    }
}
for (const sheet of ["cards.png", "cards2.jpg", "cards3.jpg"]) {
  assert(
    readFileSync("public/" + sheet).length > 0,
    "Empty image sheet: " + sheet,
  );
}
cpSync("public", "dist", { recursive: true });
const files = readdirSync("public");
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("public/" + f));
hash.update(readFileSync(new URL(import.meta.url)));
const version = hash.digest("hex").slice(0, 10);
writeFileSync(
  "dist/index.html",
  readFileSync("public/index.html", "utf8").replace("__VERSION__", version),
);
writeFileSync(
  "dist/sw.js",
  `
const prefix='cleversmart-',cache=prefix+'${version}'
self.onmessage=e=>{
 if(e.data==='activate-update')e.waitUntil(self.skipWaiting())
}
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./',...${JSON.stringify(files)}].map(path=>new Request(path,{cache:"reload"})))))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(cache).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))
}
`,
);
