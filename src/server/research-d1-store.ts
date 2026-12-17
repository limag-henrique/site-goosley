import { PortalError, type EventStore, type PortalEvent } from '../lib/research-portal';

interface D1Statement { bind(...values:unknown[]):D1Statement; all<T>():Promise<{results:T[]}>; run():Promise<{meta:{changes:number}}> }
export interface ResearchDatabase { prepare(sql:string):D1Statement }

export async function verifiedLyrics(value:string|undefined, hash:string):Promise<string|null> {
  if(value===undefined)return null;
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  const actual=Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('');
  return actual===hash?value:null;
}

export function databaseStore(db:ResearchDatabase, round?:'qwen-v2'):EventStore {
  const events=round?'research_qwen_events':'research_portal_events';
  const lyrics=round?'research_qwen_all_lyrics':'research_portal_lyrics';
  const authorization=round?'':" AND rights_status = 'RESEARCH_AUTHORIZED'";
  return {
    async read(){
      const {results}=await db.prepare(`SELECT payload FROM ${events} ORDER BY sequence`).all<{payload:string}>();
      return results.map(row=>JSON.parse(row.payload) as PortalEvent);
    },
    async lyric(documentId,hash){
      const {results}=await db.prepare(`SELECT text FROM ${lyrics} WHERE document_id = ? AND lyrics_hash = ?${authorization} LIMIT 1`).bind(documentId,hash).all<{text:string}>();
      return verifiedLyrics(results[0]?.text,hash);
    },
    async append(event,expectedCount){
      const result=await db.prepare(`INSERT INTO ${events} (id, payload) SELECT ?, ? WHERE (SELECT COUNT(*) FROM ${events}) = ?`).bind(event.id,JSON.stringify(event),expectedCount).run();
      if(result.meta.changes!==1)throw new PortalError('Outro parecer foi salvo simultaneamente. Atualize e tente novamente.',409);
    },
  };
}
