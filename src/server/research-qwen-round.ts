import round from '../data/research-qwen-round.json';
import { PortalError, PortalService, type EventStore, type PortalOptions } from '../lib/research-portal';
import { databaseStore, type ResearchDatabase } from './research-d1-store';

const options:PortalOptions = {
  historicalCounts:round.historicalCounts,
  exportRevisions:true,
  releaseDownloads:true,
};

export function qwenRound(store:EventStore):PortalService {
  return new PortalService(round.dataset,store,round.selection,false,undefined,options);
}

export async function qwenDatabaseRound(db:ResearchDatabase):Promise<PortalService> {
  try {
    const {results:[{count}]}=await db.prepare('SELECT COUNT(*) AS count FROM research_qwen_all_lyrics').all<{count:number}>();
    if(count!==round.dataset.recordings.length)throw new Error('Lote incompleto');
    await db.prepare('SELECT id FROM research_qwen_events LIMIT 1').all();
  } catch {
    throw new PortalError('A rodada Qwen aguarda a importação do lote de letras. Nenhum parecer foi salvo.',503);
  }
  return qwenRound(databaseStore(db,'qwen-v2'));
}
