import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

// Exercise the same moves and answer handlers as the UI with controlled die rolls.
const source = ["questions", "notes", "features", "history", "updates", "game"]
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
assert.equal(lifetime(current()).wins,1);
assert.equal(lifetime(s.players[0]).games,1);
assert.equal(lifetime(s.players[0]).wins,0);

reset();
s.mode=1;
s.quick=true;
s.jokers=true;
s.players[0].level=3;
s.players[1].level=0;
tap("next");
ask(1);
assert.equal(card()[1],3);
tap("half");
assert.equal(s.hidden.length,2);
assert(!s.hidden.includes(0));
tap("answer1");
tap("next");
ask(1);
assert.equal(card()[1],0);
const swapped = lifetime(current()).seen[cardKey(s.question)];
tap("swap");
assert.equal(swapped.views,1);
assert.equal(swapped.answers,0);
assert.equal(s.phase,"choose");
tap("choose2");
assert.equal(card()[0],2);
answer(0);
assert.equal(current().stats.right,1);
assert.equal(current().stats.best,1);
assert.equal(goal(),3);
s.players.forEach(p=>delete p.level);
s.quick=false;
s.jokers=false;
assert.throws(()=>validatePack([[0,1,"", "x",[],[]]]));
assert.equal(validatePack([banks[0][0]]).length,1);
reset();
tap("mode1");
tap("level3");
s.players[1].level=3;
tap("mode0");
assert.equal(s.level,3);
assert.equal(s.players[1].level,3);
assert.equal(levels()[3],"Expert");
s.de=1;assert.equal(levels()[3],"Profi");s.de=0;
delete s.players[1].level;
assert.equal(validatePack([banks[0].find(row=>row[1]===3)]).length,1);
s.germany=true;
tap("next");
for(let c=0;c<6;c++)for(let d=0;d<4;d++){
 const ids=buildDeck(c,d,'test');
 const expected = [...germanCards].filter(i => banks[0][i][0] === c && banks[0][i][1] === d);
 assert.equal(ids.length, expected.length);
 assert.deepEqual(new Set(ids), new Set(expected));
}
s.germany=false;

// Verify Mode 2 (World Tour) and multi-sheet picture rendering.
reset();
tap("mode2");
assert.equal(s.mode, 2);
assert.equal(categories()[0], "Food & Cuisine");
s.de = 1;
assert.equal(categories()[0], "Küche & Essen");
s.de = 0;
tap("next");
for (let c=0;c<6;c++) {
  for (let d=0;d<4;d++) {
    s.level=d;
    ask(c);
    assert.equal(card()[0],c);
    assert.equal(card()[1],d);
    assert(picture().includes("cards3.jpg"));
    assert.equal(illustrations[2][s.question],24+c);
  }
}
reset();
tap("mode0");
tap("next");
const pic0 = banks[0].findIndex((_, i) => illustrations[0][i] === 12);
s.question = pic0;
assert(picture().includes("cards2.jpg"));

// Profiles survive seat changes, language switches and a storage round trip.
reset();
s.players[0].name="Jürgen";
s.players[1].name="Mia";
tap("next");
ask(1);
const old=s.question;
const savedId=current().person;
s=JSON.parse(JSON.stringify(s));
s.de=1;
answer(0);
answer(1);
const first=lifetime(current()).seen[cardKey(old)];
assert.equal(first.views,1);
assert.equal(first.answers,1);
assert.equal(first.hits,1);

// A completely different group can finish a game without changing either profile.
const originals = s.players.map(lifetime);
const originalStats = JSON.stringify(originals);
reset();
s.players[0].name="Ana";
s.players[1].name="Kai";
tap("next");
for (const person of s.players.map(lifetime)) {
  assert.equal(person.games, 0);
  assert.equal(person.wins, 0);
  assert.equal(person.best, 0);
  assert.equal(Object.keys(person.seen).length, 0);
}
s.final = true;
ask(1);
tap("answer0");
tap("next");
assert.equal(s.phase, "won");
const winner = current().person;
tap("next");
s = JSON.parse(JSON.stringify(s));
assert(statsList().includes("Jürgen"));
assert(statsList().includes("Ana"));
s.players[0].name="Mia";
s.players[1].name="  JÜRGEN ";
tap("next");
assert.equal(JSON.stringify(s.players.map(lifetime).reverse()), originalStats);
assert.equal(s.people[winner].wins, 1);
assert.equal(s.people[winner].games, 1);
assert.equal(s.players[1].person,savedId);
assert.notEqual(current().person,savedId);
const fresh=buildDeck(1,s.level,"test").find(i=>i!==old);
assert.equal(draw([fresh,old]),old);
s.turn=1;
assert.equal(draw([fresh,old]),fresh);
assert(statsPage(savedId).includes(escapeText(card(old)[3])));
reset();
s.teams=true;
tap("next");
assert.notEqual(s.players[1].person,savedId);
s.teams=false;
s.de=0;

// Every playable row must appear exactly once per cycle in its own deck.
for (const [mode, bank] of banks.entries()) {
  for (let level = 0; level < 4; level++) {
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
