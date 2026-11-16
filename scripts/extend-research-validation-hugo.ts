import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import type { PilotSelection } from '../src/lib/research-portal';

async function main(){
  const previous:PilotSelection=JSON.parse(await readFile('src/data/research-validation-selection.json','utf8'));
  const validation=previous.validation;
  if(!validation||previous.reviewers?.length!==8||validation.recordingIds.length!==20)throw Error('A rodada anterior deve conter oito participantes e vinte músicas comuns.');
  const fingerprint=createHash('sha256').update(JSON.stringify(previous)).digest('hex');
  const version='research-shared-top10-validation-nine-v1';
  const rows=previous.recordings.filter(row=>row.reviewer===2&&validation.recordingIds.includes(row.recordingId));
  if(rows.length!==20||new Set(rows.map(row=>row.recordingId)).size!==20)throw Error('As vinte músicas de referência precisam permanecer completas.');
  const order=(id:string)=>createHash('sha256').update(`${version}:9:${id}`).digest('hex');
  const hugo=rows.map(row=>({...row,reviewer:9,validationPhase:version})).sort((a,b)=>order(a.recordingId).localeCompare(order(b.recordingId)));
  const manifest={
    ...previous,version,reviewers:[...previous.reviewers,9],
    initialAssignedCounts:{...previous.initialAssignedCounts,9:20},
    previousSelectionFingerprints:[...new Set([...previous.previousSelectionFingerprints??[],fingerprint])],
    preservedSelectionFingerprints:[...new Set([...previous.preservedSelectionFingerprints??[],fingerprint])],
    preservedReviewerIds:{...previous.preservedReviewerIds,[fingerprint]:previous.reviewers},
    validation:{...validation,preservedSelectionFingerprints:[fingerprint],protectedOriginalCounts:{...validation.protectedOriginalCounts as Record<string,number>,9:0}},
    recordings:[...previous.recordings,...hugo],
  };
  await writeFile('src/data/research-validation-nine.json',JSON.stringify(manifest,null,2)+'\n');
  console.log('Hugo incluído com vinte músicas; oito percursos e suas transições preservados.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
