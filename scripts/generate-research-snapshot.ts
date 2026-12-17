import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { PortalService, type PortalDataset, type PilotSelection } from '../src/lib/research-portal';
import additions from '../src/data/research-additions.json';
import { researchDataset } from '../src/server/research-dataset';

// Compute the historical contract at build time, never from mutable review events.
async function main(){
const original=await readFile('src/data/research-portal.json');
if(createHash('sha256').update(original).digest('hex')!==additions.baseCorpusSha256)throw Error('O corpus original mudou. A expansão não pode invalidar avaliações anteriores.');
const corpus:PortalDataset=JSON.parse(original.toString('utf8'));
const readOnly={read:async()=>[],append:async()=>{throw Error('Somente leitura');}};
const historical=await new PortalService(corpus,readOnly).snapshot();
if(historical.campaignFingerprint!==additions.historicalCampaignFingerprint)throw Error('Fingerprint histórico incompatível com a expansão.');
const selection:PilotSelection=JSON.parse(await readFile('src/data/research-validation-nine.json','utf8'));
const service=new PortalService(researchDataset,readOnly,selection,true);
const target='src/data/research-snapshot.json';
const content=JSON.stringify(await service.snapshot(),null,2)+'\n';
const previous=await readFile(target,'utf8').catch((error:NodeJS.ErrnoException)=>{
  if(error.code==='ENOENT')return '';
  throw error;
});
if(previous.replaceAll('\r\n','\n')!==content)await writeFile(target,content);
console.log('Assinaturas do catálogo musical verificadas e geradas.');

}
main().catch(error=>{console.error(error);process.exitCode=1;});
