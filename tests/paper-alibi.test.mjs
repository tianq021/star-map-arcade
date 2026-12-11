import test from "node:test";
import assert from "node:assert/strict";
import archive from "../games/paper-alibi/puzzle.js";
import catalog from "../shared/catalog.js";

test("paper overlays preserve the same physical match in either stacking order",()=>{
  const run=archive.freshPaper();
  for(const [id,group] of archive.paperPairs.entries()){
    run.tray=[...group.docs].reverse();
    assert.equal(archive.selectedPaperPair(run.tray),id);
    run.offset=group.target+4;archive.inspectPaper(run);
    assert.ok(!run.findings.includes(id));
    run.offset=group.target;archive.inspectPaper(run);archive.inspectPaper(run);
    assert.equal(run.findings.filter(n=>n===id).length,1);
  }
  assert.equal(run.moves,3);
  run.tray=[0,1];assert.equal(archive.selectedPaperPair(run.tray),-1);
});

test("paper case saves retain partial timelines and reject unsupported case closures",()=>{
  const run=archive.freshPaper();
  const profile={version:4,current:"j1-1",roam:"1-1",sessions:{"j1-1":run},records:{}};
  assert.ok(catalog.checkProfile(profile));
  run.page=1;assert.ok(!catalog.checkProfile(profile));
  run.findings=[2,0,1];run.events=[0,-1,5,1,-1,5];assert.ok(catalog.checkProfile(profile));
  run.page=2;assert.ok(!catalog.checkProfile(profile));
  run.events=[0,3,5,1,2,5];assert.ok(catalog.checkProfile(profile));
  run.tray=[0,0];assert.ok(!catalog.checkProfile(profile));
});
