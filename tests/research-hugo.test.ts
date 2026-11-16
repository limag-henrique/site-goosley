import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { researchDataset } from '../src/server/research-dataset';
import { PortalService, REVIEWER_NAMES, type PilotSelection, type PortalEvent, type Participation, type Reviewer, type PortalOptions } from '../src/lib/research-portal';
import { handleResearchRequest } from '../src/lib/research-api';
import { researchPortalOptions } from '../src/server/research-policy';

async function setup(options:PortalOptions={}){
 const previous:PilotSelection=JSON.parse(await readFile('src/data/research-validation-selection.json','utf8'));
 const fingerprint=createHash('sha256').update(JSON.stringify(previous)).digest('hex');
 const common=previous.validation!.recordingIds;
 const hugoRows=previous.recordings.filter(row=>row.reviewer===2&&common.includes(row.recordingId)).map(row=>({...row,reviewer:9}));
 const selection:PilotSelection={...previous,version:'hugo-test',reviewers:[...previous.reviewers!,9],initialAssignedCounts:{...previous.initialAssignedCounts,9:20},previousSelectionFingerprints:[...previous.previousSelectionFingerprints!,fingerprint],preservedReviewerIds:{...previous.preservedReviewerIds,[fingerprint]:previous.reviewers!},validation:{...previous.validation!,preservedSelectionFingerprints:[fingerprint]},recordings:[...previous.recordings,...hugoRows]};
 const events:PortalEvent[]=[];
 const store={read:async()=>structuredClone(events),append:async(event:PortalEvent)=>{events.push(event);},lyric:async()=>'Letra autorizada de teste'};
 return {previous,selection,events,store,portal:new PortalService(researchDataset,store,selection,false,undefined,options)};
}

test('Hugo owns the twenty corrected songs and closure, while saved reviews and both downloads remain available',async()=>{
 const {portal,previous,events,store}=await setup(researchPortalOptions);
 const scores=Object.fromEntries(researchDataset.dimensions.map(d=>[d.code,0]));
 const legacy:PilotSelection=JSON.parse(await readFile('src/data/research-selection-eight.json','utf8'));
 const historicalId=legacy.recordings.find(row=>row.reviewer===2&&!previous.validation!.recordingIds.includes(row.recordingId))!.recordingId;
 await new PortalService(researchDataset,store,legacy).write({action:'save',reviewer:2,evaluator:'Henrique Lima',recordingId:historicalId,status:'scored',scores,justification:'Parecer anterior de Henrique'});
 const earlier=new PortalService(researchDataset,store,previous);
 const body={action:'save',reviewer:2,evaluator:'Henrique Lima',status:'scored',scores,justification:'Parecer feito por Hugo no percurso de Henrique'};
 for(const recordingId of previous.validation!.recordingIds)await earlier.write({...body,recordingId});
 for(let i=0;i<4;i++)await earlier.write({...body,recordingId:previous.validation!.recordingIds[i],justification:'Revisão feita por Hugo'});
 await earlier.write({action:'close',reviewer:2,evaluator:'Henrique Lima'});
 const original=structuredClone(events);
 const snapshot=await portal.snapshot();
 events.push({id:'authorship-correction',action:'reassign',reviewer:9,evaluator:'Hugo',at:new Date().toISOString(),rubricVersion:events[0].rubricVersion,...snapshot,reassignment:{fromReviewer:2,eventIds:events.slice(1).map(event=>event.id),reason:'O responsável confirmou que Hugo utilizou o percurso de Henrique.'}});
 const shared=await portal.read(new URLSearchParams('mode=community'));
 assert.equal((shared.state as {validationBlind:boolean}).validationBlind,false);
 assert.deepEqual((shared.state as {closedReviewers:number[]}).closedReviewers,[9]);
 const ranking=shared.ranking as Participation[];
 assert.equal(ranking.find(row=>row.reviewer===9)?.count,20);
 assert.equal(ranking.find(row=>row.reviewer===2)?.count,1);
 const reviews=shared.reviews as PortalEvent[];
 assert.equal(reviews.length,21);
 assert.ok(reviews.filter(event=>event.reviewer===9).every(event=>event.evaluator==='Hugo'&&event.originalReviewer===2&&event.originalEvaluator==='Henrique Lima'));
 const own=await portal.read(new URLSearchParams('mode=blind&reviewer=9'));
 assert.equal(own.completed,20);
 for(const format of ['json','csv']){
  const response=await handleResearchRequest(new Request(`https://example.test/api/pesquisa-musical?mode=comparison-export&format=${format}`),async()=>portal);
  assert.equal(response.status,200);assert.match(response.headers.get('content-disposition')!,/attachment/);
  if(format==='json'){
   const data=await response.json();
   assert.equal(data.evaluations.filter((row:{review:PortalEvent})=>row.review.reviewer===9).length,20);
   assert.equal(data.history.filter((event:PortalEvent)=>event.reviewer===9).length,24);
   assert.equal(data.authorshipCorrections[0].reassignment.eventIds.length,25);
  }else assert.match(await response.text(),/;"9";"Hugo";/);
 }
 const ownDownload=await handleResearchRequest(new Request('https://example.test/api/pesquisa-musical?mode=review-export&reviewer=9'),async()=>portal);
 assert.equal(ownDownload.status,200);
 assert.equal((await ownDownload.json()).payload.latestReviews.length,20);
 await assert.rejects(()=>portal.write({action:'reassign',reviewer:2,evaluator:'Henrique Lima',reassignment:{fromReviewer:9,eventIds:[events[1].id],reason:'Tentativa pelo portal público'}}),/Ação inválida/);
 assert.deepEqual(events.slice(0,-1),original);
});

test('an authorship correction refuses unknown, repeated or mismatched source events',async()=>{
 const {portal,previous,events}=await setup();
 const scores=Object.fromEntries(researchDataset.dimensions.map(d=>[d.code,0]));
 await portal.write({action:'save',reviewer:2,evaluator:'Henrique Lima',recordingId:previous.validation!.recordingIds[0],status:'scored',scores,justification:'Registro original'});
 const source=events[0];
 for(const reassignment of [
  {fromReviewer:2,eventIds:['inexistente'],reason:'Conferência'},
  {fromReviewer:2,eventIds:[source.id,source.id],reason:'Conferência'},
  {fromReviewer:3,eventIds:[source.id],reason:'Conferência'},
  {fromReviewer:2,eventIds:[],reason:'Conferência'},
 ] as const){
  events.push({...source,id:'correction',action:'reassign',reviewer:9,evaluator:'Hugo',reassignment:{...reassignment,eventIds:[...reassignment.eventIds]}});
  await assert.rejects(()=>portal.read(new URLSearchParams('mode=community')),error=>error instanceof Error&&error.message.includes('autoria'));
  events.pop();
 }
 assert.deepEqual(events,[source]);
});

test('Hugo receives the same twenty songs without a key, and concealed judgments do not enter the public ranking',async()=>{
 const {portal,events}=await setup();
 const list=await portal.read(new URLSearchParams('mode=blind&reviewer=9'));
 assert.equal(list.total,20);
 const id=(list.recordings as {id:string}[])[0].id;
 const scores=Object.fromEntries(researchDataset.dimensions.map(d=>[d.code,0]));
 const body={action:'save',reviewer:9,evaluator:'Hugo',recordingId:id,status:'scored',scores,justification:'Fundamento independente de Hugo'};
 await portal.write(body);await portal.write({...body,justification:'Revisão de Hugo'});
 const shared=await portal.read(new URLSearchParams('mode=community'));
 const ranking=shared.ranking as Participation[];
 assert.equal(ranking.length,9);assert.equal(ranking.find(row=>row.reviewer===9)?.name,'Hugo');
 assert.equal(ranking.find(row=>row.reviewer===9)?.count,0);
 assert.equal((shared.reviews as PortalEvent[]).length,0);assert.equal(JSON.stringify(shared).includes('Revisão de Hugo'),false);
 assert.equal(events[0].ownerKeyHash,undefined);
 await portal.write({...body,status:'abstain',scores:{},justification:'Abstenção sem escore'});
 const next=await portal.read(new URLSearchParams('mode=community'));
 assert.equal((next.ranking as Participation[]).find(row=>row.reviewer===9)?.count,0);
});

test('the ranking counts the displayed judgments per evaluator, without hidden songs or duplicate revisions',async()=>{
 const {portal,selection,events}=await setup();
 const common=selection.validation!.recordingIds;
 const historical=(reviewer:number)=>selection.recordings.filter(row=>row.reviewer===reviewer&&!common.includes(row.recordingId));
 const geovana=historical(5).slice(0,2),rafael=historical(7).slice(0,1);
 assert.equal(geovana.length,2);assert.equal(rafael.length,1);
 const scores=Object.fromEntries(researchDataset.dimensions.map(d=>[d.code,0]));
 for(const row of [...geovana,...rafael])await portal.write({action:'save',reviewer:row.reviewer,evaluator:REVIEWER_NAMES[row.reviewer as Reviewer],recordingId:row.recordingId,status:'scored',scores,justification:'Parecer histórico exibido'});
 await portal.write({action:'save',reviewer:5,evaluator:'Geovana',recordingId:geovana[0].recordingId,status:'scored',scores,justification:'Revisão do mesmo parecer'});
 await portal.write({action:'save',reviewer:2,evaluator:'Henrique Lima',recordingId:common[0],status:'scored',scores,justification:'Parecer oculto da rodada'});
 const before=structuredClone(events);
 const shared=await portal.read(new URLSearchParams('mode=community'));
 assert.equal((shared.reviews as PortalEvent[]).length,3);
 const ranking=shared.ranking as Participation[];
 assert.deepEqual(ranking.slice(0,2).map(row=>[row.name,row.count,row.position]),[['Geovana',2,1],['Rafael Medeiros',1,2]]);
 assert.ok(ranking.slice(2).every(row=>row.count===0&&row.position===3));
 const filtered=await portal.read(new URLSearchParams({mode:'community',id:geovana[0].recordingId}));
 assert.equal((filtered.reviews as PortalEvent[]).length,1);
 assert.deepEqual(filtered.ranking,ranking);
 assert.deepEqual(events,before);
});

test('adding Hugo preserves a completed participant and every stored event in the same validation round',async()=>{
 const {previous,selection,store,events}=await setup();
 const old=new PortalService(researchDataset,store,previous);
 for(const row of previous.recordings.filter(r=>r.reviewer===2))await old.write({action:'save',reviewer:2,evaluator:'Henrique Lima',recordingId:row.recordingId,status:'abstain',justification:'Abstenção registrada'});
 await old.write({action:'close',reviewer:2,evaluator:'Henrique Lima'});
 const before=JSON.stringify(events);
 const restored=await new PortalService(researchDataset,store,selection).read(new URLSearchParams('mode=blind&reviewer=2'));
 assert.ok((restored.state as {closedReviewers:number[]}).closedReviewers.includes(2));
 assert.equal(JSON.stringify(events),before);
});

test('the published nine-person manifest preserves every existing assignment and the exact previous-round transition',async()=>{
 const previous:PilotSelection=JSON.parse(await readFile('src/data/research-validation-selection.json','utf8'));
 const next:PilotSelection=JSON.parse(await readFile('src/data/research-validation-nine.json','utf8'));
 const fingerprint=createHash('sha256').update(JSON.stringify(previous)).digest('hex');
 assert.deepEqual(next.reviewers,[...previous.reviewers!,9]);
 assert.deepEqual(next.validation?.recordingIds,previous.validation?.recordingIds);
 assert.deepEqual(next.recordings.filter(row=>row.reviewer!==9),previous.recordings);
 for(const reviewer of previous.reviewers!)assert.equal(next.initialAssignedCounts?.[reviewer],previous.initialAssignedCounts?.[reviewer]);
 assert.deepEqual(next.preservedReviewerIds?.[fingerprint],previous.reviewers);
 assert.ok(next.validation?.preservedSelectionFingerprints?.includes(fingerprint));
 const list=await new PortalService(researchDataset,{read:async()=>[],append:async()=>{throw Error('Read only');}},next).read(new URLSearchParams('mode=blind&reviewer=9'));
 assert.deepEqual((list.recordings as {id:string}[]).map(row=>row.id).sort(),[...previous.validation!.recordingIds].sort());
});
