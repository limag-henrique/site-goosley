import assert from 'node:assert/strict';
import test from 'node:test';
import { handleResearchRequest } from '../src/lib/research-api';
import { PortalService, type PortalDataset, type PortalEvent } from '../src/lib/research-portal';

test('the lightweight HTTP handler preserves safe saves, JSON errors, no-store and immutable history',async()=>{
 const events:PortalEvent[]=[];
 const dataset:PortalDataset={recordings:[{id:'song',title:'Música',artist:'Artista',documentId:'doc',lyricsHash:'hash',market:'BR',markets:['BR'],years:[2021],genre:null,language:'pt',lyrics:'Texto autorizado',provenance:{},ai:{theme:0}}],dimensions:[{code:'theme',label:'Tema',definition:''}],annual:[],sources:[],methodology:{}};
 const portal=async()=>new PortalService(dataset,{read:async()=>structuredClone(events),append:async e=>{events.push(e);}},undefined,true);
 const body={action:'save',reviewer:1,evaluator:'Ana',accessKey:'a'.repeat(40),recordingId:'song',status:'scored',scores:{theme:0},justification:'Fundamento'};
 const send=(payload:unknown,origin='https://example.test')=>handleResearchRequest(new Request('https://example.test/api/pesquisa-musical',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(payload)}),portal);
 assert.equal((await send(body,'https://other.test')).status,403);assert.equal(events.length,0);
 const saved=await send(body);assert.equal(saved.status,200);assert.match(saved.headers.get('cache-control')!,/no-store/);assert.equal((await saved.json()).review.scores.theme,0);
 const read=await handleResearchRequest(new Request('https://example.test/api/pesquisa-musical?mode=blind&reviewer=1&id=song'),portal);
 assert.equal((await read.json()).review.justification,'Fundamento');
 assert.equal((await send({...body,accessKey:'b'.repeat(40)})).status,403);assert.equal(events.length,1);
 const malformed=await handleResearchRequest(new Request('https://example.test/api/pesquisa-musical',{method:'POST',body:'{broken'}),portal);assert.equal(malformed.status,400);
 const tooLarge=await handleResearchRequest(new Request('https://example.test/api/pesquisa-musical',{method:'POST',body:' '.repeat(50001)}),portal);assert.equal(tooLarge.status,413);
 assert.equal((await handleResearchRequest(new Request('https://example.test/api/pesquisa-musical',{method:'DELETE'}),portal)).status,405);
 assert.equal(events.length,1);
});
