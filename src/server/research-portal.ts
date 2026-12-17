import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { localStore } from './research-local-store';
import type { ResearchDatabase } from './research-d1-store';
import { PortalError, type PortalService } from '@/lib/research-portal';
import { qwenDatabaseRound, qwenRound } from './research-qwen-round';

async function localRound() {
  return qwenRound(await localStore(process.env.RESEARCH_LOCAL_STORE_DIR,'qwen-v2'));
}

export async function researchPortal():Promise<PortalService> {
  if(process.env.NODE_ENV!=='production' && process.env.ENABLE_OPENNEXT_DEV_PROXY!=='1')return localRound();
  let binding:unknown;
  try {
    const {env}=await getCloudflareContext({async:true});
    binding='RESEARCH_DB' in env?env.RESEARCH_DB:undefined;
  } catch {
    if(process.env.NODE_ENV==='production')throw new PortalError('Contexto Cloudflare indisponível; nenhum parecer foi salvo.',503);
  }
  if(binding && typeof binding==='object' && 'prepare' in binding && typeof binding.prepare==='function'){
    return qwenDatabaseRound(binding as ResearchDatabase);
  }
  if(process.env.NODE_ENV==='production')throw new PortalError('Configure o binding RESEARCH_DB antes de iniciar avaliações.',503);
  return localRound();
}
