import { readFileSync, cpSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";
const banks = runInNewContext(
  readFileSync("public/questions.js", "utf8") + ";banks",
);
for (const bank of banks) {
  for (const [c, d, ...row] of bank) {
    assert(
      row.length === 4 &&
        row.flat().every((x) => typeof x === "string" && x.trim()),
    );
    for (const a of row.slice(2))
      assert(a.length === 4 && new Set(a).size === 4);
  }
  for (let i = 2; i <= 3; i++)
    assert.equal(new Set(bank.map((q) => q[i])).size, bank.length);
  for (let c = 0; c < 6; c++)
    for (let d = 0; d < 3; d++)
      assert(bank.some((q) => q[0] === c && q[1] === d));
}
cpSync("public", "dist", { recursive: true });
const files = readdirSync("public");
const hash = createHash("sha256");
for (const f of files) hash.update(f).update(readFileSync("public/" + f));
writeFileSync(
  "dist/sw.js",
  `
const prefix='cleversmart-',cache=prefix+'${hash.digest("hex")}'
self.oninstall=e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(['./',...${JSON.stringify(files)}])))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))
 e.respondWith(caches.open(cache).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))
}
`,
);
