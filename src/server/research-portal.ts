import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { researchDataset as data } from './research-dataset';
import pilot from '@/data/research-validation-nine.json';
import snapshot from '@/data/research-snapshot.json';
import { localStore } from './research-local-store';
import { databaseStore, type ResearchDatabase } from './research-d1-store';
import { PortalError, PortalService, type PortalDataset } from '@/lib/research-portal';
import { researchPortalOptions } from './research-policy';


export async function researchPortal():Promise<PortalService>{
  if(process.env.NODE_ENV!=='production'&&process.env.ENABLE_OPENNEXT_DEV_PROXY!=='1')return new PortalService(data as unknown as PortalDataset,await localStore(process.env.RESEARCH_LOCAL_STORE_DIR),pilot,false,undefined,researchPortalOptions);
  let binding:unknown;
  try{const {env}=await getCloudflareContext({async:true});binding='RESEARCH_DB' in env?env.RESEARCH_DB:undefined;}catch{if(process.env.NODE_ENV==='production')throw new PortalError('Contexto Cloudflare indisponível; nenhum parecer foi salvo.',503);}
  const db=binding&&typeof binding==='object'&&'prepare' in binding&&typeof binding.prepare==='function'?binding as ResearchDatabase:undefined;
  if(db)return new PortalService(data as unknown as PortalDataset,databaseStore(db),pilot,false,snapshot,researchPortalOptions);
  if(process.env.NODE_ENV==='production')throw new PortalError('Configure o binding RESEARCH_DB antes de iniciar avaliações.',503);
  return new PortalService(data as unknown as PortalDataset,await localStore(),pilot,false,undefined,researchPortalOptions);
}
