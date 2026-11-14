const { it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('videoexpress-manager.user.js','utf8');
function load(records = {}) {
 const state = { history: {records}, gen: {run:null} };
 const calls=[];
 const s = {state, config:{libraryId:4}, normalizeStatus:v=>String(v||'').toLowerCase(),
  saveHistory(){}, saveProjectTransfer(){}, saveGenRun(){},
  api:{async moveItem(id,dest){calls.push([id,dest]);return {success:true};}}};
 vm.createContext(s);
 for (const name of ['makeRecordKey','getCompletedBatches','moveProjectEntry']) {
  const match=src.match(new RegExp('(?:async )?function '+name+'\\([^\\n]*\\) \\{[\\s\\S]*?\\n  \\}'));
  assert.ok(match, name+' exists'); vm.runInContext(match[0],s);
 }
 return {s,state,calls};
}
const rec=(extra={})=>({folderId:'1',folderTitle:'Old',imageId:'i1',videoId:'v1',status:'completed',prompt:'keep me',downloadedAt:'yesterday',...extra});
it('groups older queue history by folder and newer history by run, excluding unfinished items',()=>{
 const {s}=load({a:rec(),b:rec({imageId:'i2',generatorRunId:'run1'}),c:rec({imageId:'i3',generatorRunId:'run1',downloadedAt:null}),d:rec({status:'running'})});
 const batches=s.getCompletedBatches();
 assert.equal(batches.length,2);
 assert.equal(batches.find(b=>b.records.length===2).remaining,1);
});
it('moves both assets and rekeys history while retaining prompts and downloaded state',async()=>{
 const {s,state,calls}=load(); const r=rec(); const key=s.makeRecordKey('1','i1');state.history.records[key]=r;
 const entry={sourceKey:key,record:r,order:7};
 await s.moveProjectEntry(entry,{id:'2',title:'Archive'});
 assert.deepEqual(calls,[['v1','2'],['i1','2']]);
 assert.equal(state.history.records[key],undefined);
 const moved=state.history.records[s.makeRecordKey('2','i1')];
 assert.equal(moved.prompt,'keep me');assert.equal(moved.downloadedAt,'yesterday');assert.equal(moved.projectOrder,7);assert.equal(entry.done,true);
});
it('failed image move leaves history intact and retry skips the successful video move',async()=>{
 const {s,state,calls}=load(); const r=rec();const key=s.makeRecordKey('1','i1');state.history.records[key]=r;
 const entry={sourceKey:key,record:r}; const move=s.api.moveItem;
 s.api.moveItem=async(id,d)=>{if(id==='i1')throw new Error('offline');return move(id,d)};
 await assert.rejects(s.moveProjectEntry(entry,{id:'2',title:'Archive'}),/offline/);
 assert.equal(state.history.records[key],r);assert.equal(entry.videoMoved,true);
 s.api.moveItem=move;await s.moveProjectEntry(entry,{id:'2',title:'Archive'});
 assert.deepEqual(calls,[['v1','2'],['i1','2']]);
});
it('destination history conflicts block all remote moves',async()=>{
 const {s,state,calls}=load();const r=rec();const key=s.makeRecordKey('1','i1');state.history.records[key]=r;
 state.history.records[s.makeRecordKey('2','i1')]=rec({videoId:'another'});
 await assert.rejects(s.moveProjectEntry({sourceKey:key,record:r},{id:'2'}),/already has history/);
 assert.equal(calls.length,0);
});
it('API rejection is not marked moved and missing video IDs do not move source images',async()=>{
 const {s,calls}=load();s.api.moveItem=async()=>({success:false,message:'denied'});
 const entry={record:rec()};await assert.rejects(s.moveProjectEntry(entry,{id:'2'}),/denied/);assert.ok(!entry.videoMoved);
 await assert.rejects(s.moveProjectEntry({record:rec({videoId:null})},{id:'2'}),/video ID/);assert.equal(calls.length,0);
});
it('saved run follow-up points at the destination without moving unrelated items',async()=>{
 const {s,state}=load(); const r=rec({generatorRunId:'run1'}); const key=s.makeRecordKey('1','i1');state.history.records[key]=r;
 state.gen.run={id:'run1',folderId:'1',items:[{image:{mediaId:'i1'},video:{}},{image:{mediaId:'other'},video:{}}]};
 await s.moveProjectEntry({sourceKey:key,record:r},{id:'2',title:'Archive'});
 assert.equal(state.gen.run.items[0].projectFolderId,'2');assert.equal(state.gen.run.items[0].video.moved,true);
 assert.equal(state.gen.run.items[1].projectFolderId,undefined);
});
it('merging the same video never loses a prior download timestamp or prompt',async()=>{
 const {s,state}=load();const r=rec();const key=s.makeRecordKey('1','i1');state.history.records[key]=r;
 state.history.records[s.makeRecordKey('2','i1')]=rec({folderId:'2',downloadedAt:null,prompt:''});
 await s.moveProjectEntry({sourceKey:key,record:r},{id:'2',title:'Archive'});
 const moved=state.history.records[s.makeRecordKey('2','i1')];
 assert.equal(moved.downloadedAt,'yesterday');assert.equal(moved.prompt,'keep me');
});
it('replanning a partial transfer retains completed items and uses their current history keys',()=>{
 const {s,state}=load();
 const match=src.match(/function replanProjectEntries\(job\) \{[\s\S]*?\n  \}/);assert.ok(match,'replanning exists');vm.runInContext(match[0],s);
 const key=s.makeRecordKey('2','i1');state.history.records[key]=rec({folderId:'2'});
 const entries=s.replanProjectEntries({destination:{id:'2'},entries:[{sourceKey:s.makeRecordKey('1','i1'),record:rec(),done:true,order:1},{sourceKey:s.makeRecordKey('1','i2'),record:rec({imageId:'i2'}),videoMoved:true,order:2}]});
 assert.equal(entries[0].sourceKey,key);assert.equal(entries[0].record.folderId,'2');assert.equal(entries[1].record.imageId,'i2');assert.ok(!entries[1].videoMoved);assert.equal(entries.length,2);
});
it('pending transfers suppress only involved generator items',async()=>{
 const {s,state}=load();
 const match=src.match(/async function pollGenRunCore\(\) \{[\s\S]*?\n  \}/);assert.ok(match);vm.runInContext(match[0],s);
 state.projectTransfer={complete:false,entries:[{record:rec({generatorRunId:'old'})}]};
 state.gen.run={id:'unrelated',mode:'image2video',folderId:'3',settings:{},items:[{image:{mediaId:'new'},video:{uuid:'newuuid',status:'running'}}]};
 s.getRecord=()=>({uuid:'newuuid',status:'completed'});s.updateGenItem=(item,part,patch)=>Object.assign(item[part],patch);s.padIndex=()=> '001';s.logLine=()=>{};
 await s.pollGenRunCore();assert.equal(state.gen.run.items[0].video.status,'completed');
});
it('pending archived items do not keep unrelated generation running forever',()=>{
 const {s,state}=load();const match=src.match(/function genNeedsFollowUp\(run\) \{[\s\S]*?\n  \}/);assert.ok(match);vm.runInContext(match[0],s);
 state.projectTransfer={complete:false,entries:[{record:rec({generatorRunId:'same'})}]};
 const run={id:'same',settings:{renameOutputs:true},items:[{image:{mediaId:'i1'},video:{status:'completed',mediaId:'v1',nameVerified:false}}]};
 assert.equal(s.genNeedsFollowUp(run),false);
});
