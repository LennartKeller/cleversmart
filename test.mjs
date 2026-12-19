import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

// Exercise the same moves and answer handlers as the UI with controlled die rolls.
const source = ["questions", "game"]
  .map((file) => readFileSync("public/" + file + ".js", "utf8"))
  .join("\n");
runInNewContext(
  source +
    `
render = () => {};
const tap = action => main.onclick({target:{closest:()=>({dataset:{action}})}});
tap("next");
assert.equal(spaces.filter(v=>v.station).length,6);
function land(roll, dest, answer=0){
  s.roll=roll;
  tap("move"+dest);tap("confirm");
  assert.equal(s.phase,"question");
  tap("answer"+answer);
  tap("next");
}
assert.equal(current().at,hub);
assert.equal(spaces.length,73);
for(let start=0;start<spaces.length;start++){
 current().at=start;
 for(s.roll=1;s.roll<=6;s.roll++){
 const options=moves();assert(options.size>0);
 for(const path of options.values()){assert.equal(path.length,s.roll+1);assert.equal(new Set(path).size,path.length)}
 }
}
current().at=46;s.roll=2;assert(moves().has(51));
s.roll=1;move(hub);assert.equal(s.phase,"choose");assert(!s.final);
tap("choose3");tap("answer0");tap("next");
s.roll=6;
assert.equal(moves().size,6);
assert(!moves().has(1));
land(5,42);
assert.equal(current().stars.length,0);
land(1,0,1);
assert.equal(s.turn,1);
land(6,0);
land(1,1);
land(1,0);
assert.equal(current().stars.length,1);
s.roll=2;move(2);
assert.equal(s.phase,"board");
assert.equal(s.turn,1);
land(5,7);
for(const space of [14,21,28,35]){land(1,current().at+1);land(6,space)}
assert.equal(s.phase,"board");
s.roll=6;move(hub);
assert.equal(s.phase,"choose");
tap("choose2");tap("answer0");tap("next");
assert.equal(s.phase,"won");
assert.equal(new Set(current().stars).size,6);

// Every playable row must appear exactly once per cycle in its own deck.
for (const [mode, bank] of banks.entries()) {
  for (let level = 0; level < 3; level++) {
    reset();
    s.mode = mode;
    s.level = level;
    tap("next");
    for (let category = 0; category < 6; category++) {
      const unseen = new Set(bank.flatMap(([c,d], index) =>
        c === category && d === level ? [index] : []));
      const size = unseen.size;
      for (let n = 0; n < size; n++) {
        ask(category);
        assert(unseen.delete(s.question));
        assert.equal(s.order.slice().sort().join(""), "0123");
      }
      const previous = s.question;
      ask(category);
      if (size > 1) assert.notEqual(s.question, previous);
    }
  }
}
`,
  {
    assert,
    localStorage: { getItem: () => null, setItem() {} },
    document: {
      querySelector: () => ({ querySelectorAll: () => [] }),
      documentElement: {},
    },
    lang: { children: [] },
    help: {},
    navigator: {},
  },
);
