import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { composeResearchDataset, type ResearchAdditions } from '../src/lib/research-catalog';
import { PortalService, type PortalDataset, type PortalEvent } from '../src/lib/research-portal';

test('the additions are bound to the exact frozen original bytes and historical campaign fingerprint',async()=>{
 const raw=await readFile('src/data/research-portal.json');
 const base:PortalDataset=JSON.parse(raw.toString('utf8'));
 const additions:ResearchAdditions=JSON.parse(await readFile('src/data/research-additions.json','utf8'));
 assert.equal(createHash('sha256').update(raw).digest('hex'),additions.baseCorpusSha256);
 const original=await new PortalService(base,{read:async()=>[],append:async()=>{throw Error('Read only');}}).snapshot();
 assert.equal(original.campaignFingerprint,additions.historicalCampaignFingerprint);
 const before=JSON.stringify(base);
 const composed=composeResearchDataset(base,additions);
 assert.equal(composed.recordings.length,3503);
 assert.deepEqual(composed.recordings.slice(0,base.recordings.length),base.recordings);
 assert.equal(JSON.stringify(base),before);
 assert.deepEqual(composed.historicalCampaigns,[{fingerprint:original.campaignFingerprint,recordingIds:base.recordings.map(r=>r.id)}]);
 assert.equal(new Set(composed.recordings.map(r=>r.id)).size,composed.recordings.length);
 assert.deepEqual(composed.dimensions,base.dimensions);
 assert.deepEqual(composed.methodology,base.methodology);
});

test('additions cannot replace an original recording or duplicate a new recording ID',async()=>{
 const base:PortalDataset=JSON.parse(await readFile('src/data/research-portal.json','utf8'));
 const additions:ResearchAdditions=JSON.parse(await readFile('src/data/research-additions.json','utf8'));
 assert.throws(()=>composeResearchDataset(base,{...additions,recordings:[base.recordings[0]]}),/substituir|repetid/);
 assert.throws(()=>composeResearchDataset(base,{...additions,recordings:[additions.recordings[0],additions.recordings[0]]}),/repetid/);
});

test('expanded references keep old judgments and keys valid and save new judgments through the lyric store',async()=>{
 const events:PortalEvent[]=[];
 const key='private-key-'.repeat(4);
 const base:PortalDataset={recordings:[{id:'old',title:'Anterior',artist:'Artista',documentId:'old-doc',lyricsHash:'old-hash',market:'BR',markets:['BR'],years:[2021],genre:null,language:'pt',lyrics:'Letra anterior autorizada',ai:{explicitness:0},provenance:{}}],dimensions:[{code:'explicitness',label:'Explicitude',definition:'Rubrica'}],annual:[],sources:[],methodology:{}};
 const store={read:async()=>structuredClone(events),append:async(e:PortalEvent)=>{events.push(e);},lyric:async(documentId:string)=>documentId==='new-doc'?'Nova letra autorizada':'Letra anterior autorizada'};
 const original=new PortalService(base,store,undefined,true);
 const snapshot=await original.snapshot();
 await original.write({action:'save',reviewer:1,evaluator:'Ana',accessKey:key,recordingId:'old',status:'scored',scores:{explicitness:0},justification:'Fundamento original'});
 const oldEvents=JSON.stringify(events);
 const prepared:ResearchAdditions=JSON.parse(await readFile('src/data/research-additions.json','utf8'));
 const additions:ResearchAdditions={...prepared,historicalCampaignFingerprint:snapshot.campaignFingerprint,recordings:[{...base.recordings[0],id:'new',title:'Nova',documentId:'new-doc',lyricsHash:'new-hash',lyrics:null,lyricAvailable:true,ai:{explicitness:3}}]};
 const expanded=new PortalService(composeResearchDataset(base,additions),store,undefined,true);
 const historical=await expanded.read(new URLSearchParams('mode=blind&reviewer=1&id=old'));
 assert.equal((historical.review as PortalEvent).justification,'Fundamento original');
 assert.equal(JSON.stringify(events),oldEvents);
 const detail=await expanded.read(new URLSearchParams('mode=blind&reviewer=1&id=new'));
 assert.equal((detail.recording as {lyrics:string}).lyrics,'Nova letra autorizada');
 await expanded.write({action:'save',reviewer:1,evaluator:'Ana',accessKey:key,recordingId:'new',status:'scored',scores:{explicitness:3},justification:'Novo fundamento'});
 assert.equal(events.length,2);
 assert.equal(events[0].scores?.explicitness,0);
 assert.equal(events[1].scores?.explicitness,3);
 await assert.rejects(()=>expanded.write({action:'access',reviewer:1,evaluator:'Ana',accessKey:'wrong-key-'.repeat(5)}),/Chave privada incorreta/);
});
