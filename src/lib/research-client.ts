import type { Dimension, Reviewer, ReviewStatus } from './research-portal';

const unavailable='O serviço está temporariamente indisponível. Tente novamente em instantes. Seus pareceres salvos continuam preservados.';
const unconfirmed='Não foi possível confirmar o envio. Confira os pareceres salvos antes de tentar novamente. Seu texto continua no formulário.';

export async function portalRequest<T>(url:string,init:RequestInit={},fetcher:typeof fetch=fetch):Promise<T>{
  const readOnly=!init.method||init.method.toUpperCase()==='GET';
  for(let attempt=0;;attempt++){
    const controller=new AbortController();
    const abort=()=>controller.abort();
    init.signal?.throwIfAborted();
    init.signal?.addEventListener('abort',abort,{once:true});
    const timeout=setTimeout(()=>controller.abort(),20000);
    try{
      const response=await fetcher(url,{...init,cache:'no-store',signal:controller.signal});
      const text=await response.text();
      let value;
      try{value=JSON.parse(text);}catch{
        if(readOnly&&attempt<1)continue;
        throw new Error(readOnly?unavailable:unconfirmed);
      }
      if(!response.ok){
        if(readOnly&&[408,429,500,502,503,504].includes(response.status)&&attempt<1)continue;
        throw new Error(typeof value?.error==='string'?value.error:readOnly?unavailable:unconfirmed);
      }
      if(!value||typeof value!=='object')throw new Error(readOnly?unavailable:unconfirmed);
      return value as T;
    }catch(error){
      if(init.signal?.aborted)throw error;
      if(error instanceof TypeError||(error instanceof Error&&error.name==='AbortError')){
        if(readOnly&&attempt<1)continue;
        throw new Error(readOnly?unavailable:unconfirmed);
      }
      throw error;
    }finally{
      clearTimeout(timeout);init.signal?.removeEventListener('abort',abort);
    }
  }
}

export function pendingScores(dimensions:Dimension[],scores:Record<string,string>):string[]{
  return dimensions.filter(d=>!['0','1','2','3'].includes(scores[d.code])).map(d=>d.label);
}

export interface ReviewDraft {
  baseReviewId:string|null;status:ReviewStatus;scores:Record<string,string>;justification:string;
  recordedLanguage:string;identityVerdict:string;reflection:string;reviewDirty:boolean;reflectionDirty:boolean;
}
export function parseReviewDraft(text:string|null):ReviewDraft|null{
  if(!text)return null;
  try{
    const d=JSON.parse(text);
    if(!d||!['scored','missing-lyrics','doubt','abstain','identity-error'].includes(d.status)||!(d.baseReviewId===null||typeof d.baseReviewId==='string')||!d.scores||typeof d.scores!=='object'||Array.isArray(d.scores)||Object.values(d.scores).some(v=>typeof v!=='string')||['justification','recordedLanguage','identityVerdict','reflection'].some(k=>typeof d[k]!=='string')||typeof d.reviewDirty!=='boolean'||typeof d.reflectionDirty!=='boolean')return null;
    return d;
  }catch{return null;}
}
export const draftKey=(reviewer:Reviewer,recordingId:string)=>`research-draft-${reviewer}-${recordingId}`;
