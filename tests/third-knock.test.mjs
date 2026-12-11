import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,statSync} from "node:fs";
import {runInNewContext} from "node:vm";
import catalog from "../shared/catalog.js";

const root = new URL("../games/third-knock/", import.meta.url);
const {inquiries,newDossier,checkDossier,clockCorrection,tapeTime} = runInNewContext(
  readFileSync(new URL("puzzle.js",root),"utf8")+"\n;({inquiries,newDossier,checkDossier,clockCorrection,tapeTime})");

test("each investigation requires aligned clocks, both evidence clips and the supported verdict",()=>{
  for(const chapter of inquiries){
    const state={...newDossier(),sync:[...chapter.sync],cuts:[...chapter.cuts],verdict:chapter.verdict};
    assert.equal(checkDossier(chapter,state),"verified");
    for(let lane=0;lane<2;lane++){
      const track=chapter.tracks[lane];
      assert.ok(statSync(new URL("audio/"+track.file+".mp3",root)).size>0);
      assert.equal(track.clips.length,4);
      assert.ok(track.clips.every(([a,b,title,text])=>a>=0&&b>a&&title&&text));
      for(const field of ["sync","cuts"]){
        const pair=[...state[field]];
        pair[lane]=(pair[lane]+1)%4;
        assert.notEqual(checkDossier(chapter,{...state,[field]:pair}),"verified");
      }
    }
    assert.equal(checkDossier(chapter,{...state,verdict:(state.verdict+1)%3}),"verdict");
    const [start]=chapter.tracks[0].clips[state.cuts[0]];
    assert.equal(checkDossier(chapter,{...state,trims:[[start,start+.1],null]}),"trim");
  }
  const last=inquiries.at(-1), offset=clockCorrection(last,last.sync);
  assert.equal(tapeTime(last.tracks[1],last.cuts[1])+offset-tapeTime(last.tracks[0],last.cuts[0]),60);
  assert.ok(statSync(new URL("audio/final.mp3",root)).size>0);
});
test("case progress and ending round-trip through the shared save validator",()=>{
  const state=newDossier(),key=catalog.games.Knock.firstChart;
  const profile={version:4,current:key,roam:"1-1",last:{Knock:key},favorites:["Knock"],sessions:{[key]:state},records:{}};
  for(let stage=0;stage<=4;stage++){state.stage=stage;assert.ok(catalog.checkProfile(JSON.parse(JSON.stringify(profile))));}
  state.sync[0]=4;assert.equal(catalog.checkProfile(profile),false);
  assert.equal(catalog.chartSpec("k1-2"),null);
});
