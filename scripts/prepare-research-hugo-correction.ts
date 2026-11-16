import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { PortalService, type Participation, type PilotSelection, type PortalEvent } from '../src/lib/research-portal';
import { comparisonCsv, type ComparisonExport } from '../src/lib/research-export';
import { researchDataset } from '../src/server/research-dataset';
import { researchPortalOptions } from '../src/server/research-policy';
import selection from '../src/data/research-validation-nine.json';

// Prepare and verify an append-only correction. This script never writes to D1.
async function main(){
 const source=process.argv[2]??'.research-portal-backups/authorship-source-events.json';
 const rows: {sequence:number;payload:string}[]=JSON.parse((await readFile(source,'utf8')).replace(/^\uFEFF/,''));
 const events:PortalEvent[]=rows.map(row=>JSON.parse(row.payload));
 const batch=rows.filter(row=>row.sequence>=57&&row.sequence<=81).map(row=>JSON.parse(row.payload) as PortalEvent);
 assert.equal(batch.length,25);
 assert.equal(batch[0].id,'e60bdb81-7ec8-4b70-8ea5-5b1b3243034f');
 assert.equal(batch.at(-1)!.id,'aa012024-1d4f-4224-84ee-3e5ae0070696');
 assert.ok(batch.every(event=>event.reviewer===2&&event.evaluator==='Henrique Lima'&&event.assignmentFingerprint==='79c0ea795a2a220cb1475b72f130f457a0ba3943cc56f89418e1e7e90cecd11c'&&['save','close'].includes(event.action)));
 const saves=batch.filter(event=>event.action==='save');
 assert.equal(saves.length,24);
 assert.equal(new Set(saves.map(event=>event.recordingId)).size,20);
 assert.ok(saves.every(event=>selection.validation.recordingIds.includes(event.recordingId!)));
 const store={read:async()=>structuredClone(events),append:async()=>{throw Error('Somente leitura');}};
 const portal=new PortalService(researchDataset,store,selection as PilotSelection,false,undefined,researchPortalOptions);
 const correction:PortalEvent={id:'authorship-hugo-2026-11-16',action:'reassign',reviewer:9,evaluator:'Hugo',at:new Date().toISOString(),rubricVersion:batch[0].rubricVersion,...await portal.snapshot(),reassignment:{fromReviewer:2,eventIds:batch.map(event=>event.id),reason:'Henrique Lima confirmou que Hugo realizou as vinte avaliações da rodada usando o percurso de Henrique. Correção inclui quatro revisões e o encerramento; os registros originais permanecem intactos.'}};
 assert.ok(!events.some(event=>event.id===correction.id),'A correção já consta no banco.');
 events.push(correction);
 const shared=await portal.read(new URLSearchParams('mode=community'));
 const ranking=shared.ranking as Participation[];
 assert.equal(ranking.find(row=>row.reviewer===9)?.count,20);
 assert.equal(ranking.find(row=>row.reviewer===2)?.count,8);
 assert.deepEqual((shared.state as {closedReviewers:number[]}).closedReviewers,[9]);
 assert.equal((shared.reviews as PortalEvent[]).length,47);
 const data=await portal.read(new URLSearchParams('mode=comparison-export')) as unknown as ComparisonExport;
 assert.equal(data.evaluations.filter(row=>row.review.reviewer===9).length,20);
 assert.equal(data.history.filter(event=>event.reviewer===9).length,24);
 const quote=(value:string)=>"'"+value.replaceAll("'","''")+"'";
 const ids=batch.map(event=>quote(event.id)).join(',');
 const sql=`INSERT INTO research_portal_events (id,payload) SELECT ${quote(correction.id)},${quote(JSON.stringify(correction))} WHERE (SELECT COUNT(*) FROM research_portal_events)=${rows.length} AND (SELECT COUNT(*) FROM research_portal_events WHERE id IN (${ids}))=25 AND NOT EXISTS (SELECT 1 FROM research_portal_events WHERE id=${quote(correction.id)});\n`;
 await writeFile('.research-portal-backups/hugo-authorship-correction.sql',sql);
 await writeFile('.research-portal-backups/pesquisa-musical-corrigida.json',JSON.stringify(data,null,2)+'\n');
 await writeFile('.research-portal-backups/pesquisa-musical-corrigida.csv',comparisonCsv(data));
 console.log(JSON.stringify({sourceEvents:rows.length,correctedEvents:batch.length,uniqueSongs:20,preservedHenriqueSongs:8,visibleReviews:47,correctionId:correction.id,sql:'.research-portal-backups/hugo-authorship-correction.sql',downloads:['.research-portal-backups/pesquisa-musical-corrigida.json','.research-portal-backups/pesquisa-musical-corrigida.csv']},null,2));
}

main().catch(error=>{console.error(error instanceof Error?error.message:'Falha ao preparar correção.');process.exitCode=1;});
