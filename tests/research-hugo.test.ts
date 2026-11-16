import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { researchDataset } from '../src/server/research-dataset';
import { PortalService, type PilotSelection, type PortalEvent, type Participation } from '../src/lib/research-portal';

async function setup(){
 const previous:PilotSelection=JSON.parse(await readFile('src/data/research-validation-selection.json','utf8'));
 const fingerprint=createHash('sha256').update(JSON.stringify(previous)).digest('hex');
 const common=previous.validation!.recordingIds;
 const hugoRows=previous.recordings.filter(row=>row.reviewer===2&&common.includes(row.recordingId)).map(row=>({...row,reviewer:9}));
 const selection:PilotSelection={...previous,version:'hugo-test',reviewers:[...previous.reviewers!,9],initialAssignedCounts:{...previous.initialAssignedCounts,9:20},previousSelectionFingerprints:[...previous.previousSelectionFingerprints!,fingerprint],preservedReviewerIds:{...previous.preservedReviewerIds,[fingerprint]:previous.reviewers!},validation:{...previous.validation!,preservedSelectionFingerprints:[fingerprint]},recordings:[...previous.recordings,...hugoRows]};
 const events:PortalEvent[]=[];
 const store={read:async()=>structuredClone(events),append:async(event:PortalEvent)=>{events.push(event);},lyric:async()=>'Letra autorizada de teste'};
 return {previous,selection,events,store,portal:new PortalService(researchDataset,store,selection)};
}

test('Hugo receives the same twenty songs without a key, and the live ranking counts unique complete judgments without revealing them',async()=>{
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
 assert.equal(ranking.find(row=>row.reviewer===9)?.count,1);assert.equal(ranking.find(row=>row.reviewer===9)?.position,1);
 assert.equal((shared.reviews as PortalEvent[]).length,0);assert.equal(JSON.stringify(shared).includes('Revisão de Hugo'),false);
 assert.equal(events[0].ownerKeyHash,undefined);
 await portal.write({...body,status:'abstain',scores:{},justification:'Abstenção sem escore'});
 const next=await portal.read(new URLSearchParams('mode=community'));
 assert.equal((next.ranking as Participation[]).find(row=>row.reviewer===9)?.count,0);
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
