import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { composeResearchDataset, type ResearchAdditions } from '../src/lib/research-catalog';
import { PortalService, type PilotSelection, type PortalDataset, type PortalEvent } from '../src/lib/research-portal';

async function fixtures(){
 const original=JSON.parse(await readFile('src/data/research-selection.json','utf8'));
 const validation=JSON.parse(await readFile('src/data/research-validation-selection.json','utf8'));
 const additions:ResearchAdditions=JSON.parse(await readFile('src/data/research-additions.json','utf8'));
 const base:PortalDataset=JSON.parse(await readFile('src/data/research-portal.json','utf8'));
 return {original,validation,additions,catalog:composeResearchDataset(base,additions)};
}

test('each reviewer receives the same twenty new top-ten recordings with ten maximum and ten mild historical references',async()=>{
 const {original,validation,additions,catalog}=await fixtures();
 const common:string[]=validation.validation.recordingIds;
 assert.equal(common.length,20);assert.equal(new Set(common).size,20);
 const references=catalog.recordings.filter(row=>common.includes(row.id));
 assert.equal(references.filter(row=>row.ai.explicitness===3).length,10);
 assert.equal(references.filter(row=>[0,1].includes(Number(row.ai.explicitness))).length,10);
 for(const reviewer of original.reviewers){
  const rows=validation.recordings.filter((row:PilotSelection['recordings'][number])=>row.reviewer===reviewer&&common.includes(row.recordingId));
  assert.deepEqual(rows.map((row:{recordingId:string})=>row.recordingId).sort(),[...common].sort());
  for(const row of rows){
   assert.ok(row.annualChartRank>=1&&row.annualChartRank<=10);
   const candidate=additions.candidates.find(candidate=>candidate.recordingId===row.recordingId);
   assert.ok(candidate?.top10Evidence.some(e=>e.country_code===row.market&&e.year===row.year&&e.annualChartRank===row.annualChartRank&&e.streams===row.streams));
  }
 }
 assert.equal(common.some(id=>additions.protectedRecordingIds.includes(id)),false);
 assert.equal(validation.validation.blindUntilClosed,true);
 assert.equal(validation.validation.historicalExposure.length,0);
});

test('all globally reviewed original assignments, author IDs and transition fingerprints remain intact',async()=>{
 const {original,validation,additions}=await fixtures();
 assert.deepEqual(validation.reviewers,original.reviewers);
 const previous=createHash('sha256').update(JSON.stringify(original)).digest('hex');
 assert.ok(validation.previousSelectionFingerprints.includes(previous));
 assert.ok(validation.preservedSelectionFingerprints.includes(previous));
 assert.deepEqual(validation.preservedReviewerIds[previous],original.reviewers);
 let preserved=0;
 for(const reviewer of original.reviewers){
  const expected=original.recordings.filter((row:PilotSelection['recordings'][number])=>row.reviewer===reviewer&&additions.protectedRecordingIds.includes(row.recordingId));
  const actual=validation.recordings.filter((row:PilotSelection['recordings'][number])=>row.reviewer===reviewer);
  assert.deepEqual(actual.slice(0,expected.length),expected);
  assert.equal(actual.length,expected.length+20);
  assert.equal(validation.initialAssignedCounts[String(reviewer)],actual.length);
  assert.equal(validation.validation.protectedOriginalCounts[String(reviewer)],expected.length);
  preserved+=expected.length;
 }
 assert.equal(preserved,22);
 assert.equal(await readFile('src/data/research-selection-eight.json','utf8'),await readFile('src/data/research-selection.json','utf8'));
});

test('paired controls keep country constant, maximize year matches and avoid ordering by the hidden score',async()=>{
 const {validation,catalog}=await fixtures();
 const pairs=validation.validation.pairs;
 assert.equal(pairs.length,10);
 assert.equal(pairs.filter((pair:{sameCountry:boolean})=>pair.sameCountry).length,10);
 assert.equal(pairs.filter((pair:{sameYear:boolean})=>pair.sameYear).length,8);
 const pairIds=pairs.flatMap((pair:{maximumRecordingId:string;mildRecordingId:string})=>[pair.maximumRecordingId,pair.mildRecordingId]);
 assert.equal(new Set(pairIds).size,20);
 for(const pair of pairs){
  assert.equal(catalog.recordings.find(row=>row.id===pair.maximumRecordingId)?.ai.explicitness,3);
  assert.ok([0,1].includes(Number(catalog.recordings.find(row=>row.id===pair.mildRecordingId)?.ai.explicitness)));
 }
 const orders=validation.reviewers.map((reviewer:number)=>validation.recordings.filter((row:{reviewer:number;validationPhase?:string})=>row.reviewer===reviewer&&row.validationPhase===validation.version).map((row:{recordingId:string})=>row.recordingId).join(','));
 assert.equal(new Set(orders).size,8);
});

test('the twenty-recording phase cannot change silently after a participant saves a judgment',async()=>{
 const {validation,catalog}=await fixtures();
 const events:PortalEvent[]=[];
 const store={read:async()=>structuredClone(events),append:async(event:PortalEvent)=>{events.push(event);}};
 const portal=new PortalService(catalog,store,validation,false);
 await portal.write({action:'save',reviewer:2,evaluator:'Henrique Lima',recordingId:validation.validation.recordingIds[0],status:'abstain',justification:'Registro técnico isolado para verificar congelamento da fase'});
 const before=JSON.stringify(events);
 const changed=structuredClone(validation);
 changed.validation.recordingIds[0]='changed-common-recording';
 const other=new PortalService(catalog,store,changed,false);
 await assert.rejects(()=>other.read(new URLSearchParams('mode=blind&reviewer=2')),/seleção piloto mudou/);
 assert.equal(JSON.stringify(events),before);
});
