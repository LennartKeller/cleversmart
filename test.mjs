import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import assert from "node:assert/strict";

// Exercise the same moves and answer handlers as the UI with controlled die rolls.
const source = ["questions", "game"].map(file=>readFileSync("public/"+file+".js","utf8")).join("\n");
runInNewContext(source+`
render = () => {};
const tap = action => main.onclick({target:{closest:()=>({dataset:{action}})}});
tap("next");
assert.equal(spaces.filter(v=>v.station).length,6);
function land(roll, dest, answer=0){
  s.roll=roll;
  tap("move"+dest);
  assert.equal(s.phase,"question");
  tap("answer"+answer);
  tap("next");
}
land(1,2);
assert.equal(current().stars.length,0);
assert.equal(s.turn,0);
land(1,3,1);
assert.equal(s.turn,1);
assert.equal(s.players[0].stars.length,0);
land(1,3);
land(1,4);
land(1,3);
assert.equal(current().stars.length,1);
for(const space of [6,9,12,15,0])land(3,space);
assert.equal(s.phase,"won");
assert.equal(new Set(current().stars).size,6);
`, {
  assert,
  localStorage:{getItem:()=>null,setItem(){}},
  document:{querySelector:()=>({querySelectorAll:()=>[]}),documentElement:{}},
  lang:{children:[]},help:{},navigator:{}
});
