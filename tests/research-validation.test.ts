import assert from 'node:assert/strict';
import test from 'node:test';
import { handleResearchRequest } from '../src/lib/research-api';
import { PortalService, type Participation, type PortalDataset, type PortalEvent, type PilotSelection } from '../src/lib/research-portal';

test('a new independent round withholds AI, shared judgments and exports until every participant closes',async()=>{
 const recordings=Array.from({length:20},(_,i)=>({id:`song-${i}`,title:`Música ${i}`,artist:'Artista',documentId:`doc-${i}`,lyricsHash:`hash-${i}`,market:'BR',markets:['BR'],years:[2021],genre:null,language:'pt',lyrics:'Texto autorizado',provenance:{},ai:{explicitness:3}}));
 const data:PortalDataset={recordings,dimensions:[{code:'explicitness',label:'Explicitude',definition:''}],annual:[],sources:[],methodology:{}};
 const selection:PilotSelection={version:'validation-test',ranking:'Ranking',selection:'Rodada independente',reviewers:[1,2,3,4,5],initialBatchSize:20,validation:{version:'test',recordingIds:recordings.map(r=>r.id),blindUntilClosed:true},recordings:[1,2,3,4,5].flatMap(reviewer=>recordings.map(r=>({recordingId:r.id,market:'BR',rank:1,reviewer})))};
 const events:PortalEvent[]=[];const service=new PortalService(data,{read:async()=>structuredClone(events),append:async e=>{events.push(e);}},selection);
 for(const reviewer of [1,2,3,4,5]){
  for(const r of recordings)await service.write({action:'save',reviewer,evaluator:`Pessoa ${reviewer}`,recordingId:r.id,status:'scored',scores:{explicitness:0},justification:'Fundamento independente'});
  if(reviewer===1){
   const own=await service.read(new URLSearchParams('mode=blind&reviewer=1&id=song-0'));assert.equal((own.review as PortalEvent).justification,'Fundamento independente');assert.equal('comparison' in own,false);
   const shared=await service.read(new URLSearchParams('mode=community'));assert.equal((shared.reviews as PortalEvent[]).length,0);
   assert.ok((shared.ranking as Participation[]).every(row=>row.count===0));
   await assert.rejects(()=>service.write({action:'reveal',reviewer:1,evaluator:'Pessoa 1',recordingId:'song-0'}),/rodada/);
   for(const mode of ['comparison-export','review-export'])await assert.rejects(()=>service.read(new URLSearchParams(`mode=${mode}&reviewer=1`)),/rodada/);
   const downloads=new PortalService(data,service.store,selection,false,undefined,{releaseDownloads:true});
   const community=await downloads.read(new URLSearchParams('mode=community'));
   assert.equal((community.state as {downloadsBlocked:boolean}).downloadsBlocked,false);
   assert.deepEqual(community.reviews,[]);
   for(const format of ['json','csv']){
    const response=await handleResearchRequest(new Request(`https://example.test/api/pesquisa-musical?mode=comparison-export&format=${format}`),async()=>downloads);
    assert.equal(response.status,200);
    assert.match(response.headers.get('content-disposition')??'',new RegExp(`[.]${format}"$`));
    if(format==='json'){
     const payload=await response.json();
     assert.equal(payload.evaluations.length,20);
     assert.equal(payload.evaluations[0].comparison.metrics[0].delta,-3);
    }else assert.match(await response.text(),/Fundamento independente/);
   }
  }
  await service.write({action:'close',reviewer,evaluator:`Pessoa ${reviewer}`});
 }
 const shared=await service.read(new URLSearchParams('mode=community'));assert.equal((shared.reviews as PortalEvent[]).length,100);
 assert.ok((shared.ranking as Participation[]).every(row=>row.count===20&&row.position===1));
 const result=await service.write({action:'reveal',reviewer:1,evaluator:'Pessoa 1',recordingId:'song-0'});assert.deepEqual(result.ai,{explicitness:3});
});

test('public access continues a keyed historical review without requiring or rewriting its key',async()=>{
 const data:PortalDataset={recordings:[{id:'song',title:'Música',artist:'Artista',documentId:'doc',lyricsHash:'hash',market:'BR',markets:['BR'],years:[2021],genre:null,language:'pt',lyrics:'Texto',provenance:{},ai:{explicitness:0}}],dimensions:[{code:'explicitness',label:'Explicitude',definition:''}],annual:[],sources:[],methodology:{}};
 const events:PortalEvent[]=[];const store={read:async()=>structuredClone(events),append:async(e:PortalEvent)=>{events.push(e);}};
 const body={action:'save',reviewer:1,evaluator:'Ana',recordingId:'song',status:'scored',scores:{explicitness:0},justification:'Original'};
 await new PortalService(data,store,undefined,true).write({...body,accessKey:'a'.repeat(40)});
 const original=JSON.stringify(events[0]);
 await new PortalService(data,store).write({...body,justification:'Revisão sem chave',expectedReviewId:events[0].id});
 assert.equal(JSON.stringify(events[0]),original);assert.equal(events[1].ownerKeyHash,undefined);assert.equal(events[1].justification,'Revisão sem chave');
});
