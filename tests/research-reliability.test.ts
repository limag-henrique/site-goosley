import assert from 'node:assert/strict';
import test from 'node:test';
import { PortalError, PortalService, type PortalDataset, type PortalEvent } from '../src/lib/research-portal';

const dataset:PortalDataset={recordings:[{id:'song',title:'Música',artist:'Artista',documentId:'doc',lyricsHash:'hash',market:'BR',markets:['BR'],years:[2021],genre:null,language:'pt',lyrics:'Texto autorizado',provenance:{},ai:{theme:0}}],dimensions:[{code:'theme',label:'Tema',definition:'Rubrica'}],annual:[],sources:[],methodology:{}};
const key='a'.repeat(40);
const save=(reviewer=1)=>({action:'save',reviewer,evaluator:reviewer===1?'Ana':'Bea',accessKey:key,recordingId:'song',status:'scored',scores:{theme:0},justification:'Ausência do tema'});

test('prepared build fingerprints preserve the exact historical corpus contract',async()=>{
 const {createHash}=await import('node:crypto');
 const {readFile}=await import('node:fs/promises');
 const corpus=JSON.parse(await readFile('src/data/research-portal.json','utf8'));
 const selection=JSON.parse(await readFile('src/data/research-selection.json','utf8'));
 const store={read:async()=>[],append:async()=>{throw Error('Read only');}};
 const source=new PortalService(corpus,store,selection,true);
 const snapshot=await source.snapshot();
 const content={rubric:corpus.methodology.rubricVersion,dimensions:corpus.dimensions,methodology:corpus.methodology,assignments:corpus.recordings.map((r:PortalDataset['recordings'][number])=>({id:r.id,documentId:r.documentId,lyricsHash:r.lyricsHash,ai:r.ai,provenance:r.provenance}))};
 assert.equal(snapshot.campaignFingerprint,createHash('sha256').update(JSON.stringify(content)).digest('hex'));
 assert.equal(snapshot.assignmentFingerprint,createHash('sha256').update(JSON.stringify(selection)).digest('hex'));
 const prepared=new PortalService(corpus,store,selection,true,snapshot);
 assert.deepEqual(await prepared.read(new URLSearchParams('mode=blind&reviewer=4')),await source.read(new URLSearchParams('mode=blind&reviewer=4')));
});

test('an editing key can be checked on a second device without adding or changing any event',async()=>{
 const events:PortalEvent[]=[];
 const portal=new PortalService(dataset,{read:async()=>structuredClone(events),append:async e=>{events.push(e);}},undefined,true);
 await portal.write(save());
 const original=JSON.stringify(events);
 assert.deepEqual(await portal.write({action:'access',reviewer:1,evaluator:'Ana',accessKey:key}),{ok:true});
 await assert.rejects(()=>portal.write({action:'access',reviewer:1,evaluator:'Ana',accessKey:'b'.repeat(40)}),/chave.*outro dispositivo/i);
 assert.equal(JSON.stringify(events),original);
});

test('a stale form cannot replace a judgment saved on another device',async()=>{
 const events:PortalEvent[]=[];
 const portal=new PortalService(dataset,{read:async()=>structuredClone(events),append:async e=>{events.push(e);}},undefined,true);
 await portal.write({...save(),expectedReviewId:null});
 await assert.rejects(()=>portal.write({...save(),justification:'Formulário antigo',expectedReviewId:null}),/outro dispositivo/);
 assert.equal(events.length,1);
 await portal.write({...save(),expectedReviewId:events[0].id,justification:'Revisão atualizada'});
 assert.equal(events.length,2);assert.equal(events[0].justification,'Ausência do tema');
});

test('simultaneous saves from different reviewers both persist, without overwriting either history',async()=>{
 const events:PortalEvent[]=[];
 let readers=0;let release!:()=>void;
 const ready=new Promise<void>(resolve=>{release=resolve;});
 const store={read:async()=>{const snapshot=structuredClone(events);if(++readers<=2){if(readers===2)release();await ready;}return snapshot;},append:async(e:PortalEvent,count:number)=>{if(count!==events.length)throw new PortalError('Outro parecer foi salvo simultaneamente.',409);events.push(e);}};
 const portal=new PortalService(dataset,store,undefined,true);
 await Promise.all([portal.write(save(1)),portal.write(save(2))]);
 assert.equal(events.length,2);
 const shared=await portal.read(new URLSearchParams('mode=community'));
 assert.equal((shared.reviews as PortalEvent[]).length,2);
});
