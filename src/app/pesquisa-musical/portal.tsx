'use client';

import { useEffect, useState } from 'react';
import { comparisonCsv, type ComparisonExport } from '@/lib/research-export';
import { portalRequest, pendingScores, parseReviewDraft, draftKey } from '@/lib/research-client';
import { REVIEWERS, REVIEWER_NAMES, IDENTITY_LABELS, type Participation, type Reviewer, type Dimension, type PortalEvent, type ReviewStatus } from '@/lib/research-portal';
import { AiComparison, SharedReviews, reviewStatuses, type Comparison, type SharedReview } from './review-results';
import './portal.css';

type Track = { id:string; title:string; artist:string; displayMarket?:string; market:string; years?:number[]; lyrics?:string|null; recordingUrl?:string; reviewStatus?:string; selectionEvidence?:{year:number;annualChartRank:number;streams:number;chartDays:number} };
type Reply = {
  state:{ closedReviewers:number[]; assigned:number; available:number; canLoadMore:boolean; validationBlind?:boolean };
  ranking?:Participation[]; total?:number;
  dimensions:Dimension[]; completed?:number; recordings?:Track[]; recording?:Track;
  comparisonBlocked?:boolean; review?:PortalEvent|null; reflection?:PortalEvent|null; comparison?:Comparison; reviews?:SharedReview[];
};
type Mode = 'blind'|'community';
type Action = 'save'|'close'|'reveal'|'preview'|'reflect'|'export'|'extend';
const api = '/api/pesquisa-musical';
const marketNames:Record<string,string> = { DO:'República Dominicana', PA:'Panamá', CL:'Chile', BR:'Brasil', ID:'Indonésia', JP:'Japão', TW:'Taiwan' };

async function request(params:URLSearchParams, signal?:AbortSignal):Promise<Reply> {
  return portalRequest<Reply>(`${api}?${params}`,{signal});
}
function downloadBlob(blob:Blob, filename:string) {
  const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function download(value:unknown, filename:string) { downloadBlob(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}),filename); }


export default function ResearchPortal() {
  const [mode,setMode] = useState<Mode>('blind');
  const [initialized,setInitialized] = useState(false);
  const [reviewer,setReviewer] = useState<Reviewer>(2);
  const evaluator = REVIEWER_NAMES[reviewer];
  const [data,setData] = useState<Reply|null>(null);
  const [detail,setDetail] = useState<Reply|null>(null);
  const [selected,setSelected] = useState('');
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState<Action|null>(null);
  const [revision,setRevision] = useState(0);
  const [detailRevision,setDetailRevision] = useState(0);
  const [failedAction,setFailedAction] = useState<Exclude<Action,'export'>|null>(null);
  const [draftOwner,setDraftOwner] = useState('');
  const [staleDraft,setStaleDraft] = useState(false);
  const [draftWarning,setDraftWarning] = useState('');
  const [status,setStatus] = useState<ReviewStatus>('scored');
  const [scores,setScores] = useState<Record<string,string>>({});
  const [justification,setJustification] = useState('');
  const [recordedLanguage,setRecordedLanguage] = useState('');
  const [identityVerdict,setIdentityVerdict] = useState('');
  const [reviewDirty,setReviewDirty] = useState(false);
  const [reflection,setReflection] = useState('');
  const [reflectionDirty,setReflectionDirty] = useState(false);
  const [confirmClose,setConfirmClose] = useState(false);
  const dirty = reviewDirty || reflectionDirty;
  const closed = data?.state.closedReviewers.includes(reviewer) ?? false;
  const dimensions = data?.dimensions ?? [];
  const track = detail?.recording;
  const review = detail?.review;

  const missingScores=status==='scored'?pendingScores(dimensions,scores):[];

  function leave() { return !busy && (!dirty || window.confirm('Há alterações não salvas. Deseja sair desta música?')); }
  function clearSelection() {
    setSelected(''); setDetail(null); setReviewDirty(false); setReflectionDirty(false);setDraftOwner('');setStaleDraft(false);setFailedAction(null);
    setError(''); setMessage(''); setConfirmClose(false);setDetailRevision(0);
  }
  function changeMode(next:Mode) { if(next===mode)return; if(leave()) { clearSelection(); setData(null); setMode(next); } }

  useEffect(()=>{
    try {
      const stored=localStorage.getItem('research-reviewer');
      if(stored&&REVIEWERS.some(id=>String(id)===stored)) setReviewer(Number(stored) as Reviewer);
    } catch {}
    setInitialized(true);
  },[]);
  useEffect(()=>{
    if(!initialized)return;
    const controller=new AbortController(); setLoading(true); setError('');
    request(new URLSearchParams({mode,reviewer:String(reviewer),pageSize:'100'}),controller.signal)
      .then(async first=>{
        if(mode!=='blind'||!first.total||first.total<=100)return first;
        const pages=await Promise.all(Array.from({length:Math.ceil(first.total/100)-1},(_,i)=>request(new URLSearchParams({mode,reviewer:String(reviewer),pageSize:'100',page:String(i+2)}),controller.signal)));
        return {...first,recordings:[...(first.recordings??[]),...pages.flatMap(page=>page.recordings??[])]};
      }).then(value=>{if(!controller.signal.aborted)setData(value);}).catch(e=>{if(e.name!=='AbortError')setError(e.message);})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[mode,reviewer,revision,initialized]);
  useEffect(()=>{
    if(!selected)return;
    const controller=new AbortController();setDetail(null);setDraftOwner('');setError('');
    request(new URLSearchParams({mode:'blind',reviewer:String(reviewer),id:selected}),controller.signal)
      .then(value=>{
        if(controller.signal.aborted)return;
        setDetail(value); const saved=value.review;
        setStatus(saved?.status??'scored');
        setScores(Object.fromEntries(Object.entries(saved?.scores??{}).map(([key,value])=>[key,value===null?'':String(value)])));
        setJustification(saved?.justification??''); setRecordedLanguage(saved?.recordedLanguage??'');
        setIdentityVerdict(saved?.identityVerdict??''); setReflection(value.reflection?.reflection??'');
        setReviewDirty(false); setReflectionDirty(false);setStaleDraft(false);setDraftOwner(`${reviewer}:${selected}`);
        try{
          const draft=parseReviewDraft(localStorage.getItem(draftKey(reviewer,selected)));
          if(draft&&(draft.reviewDirty||draft.reflectionDirty)){
            if(draft.baseReviewId===(saved?.id??null)){
              setStatus(draft.status);setScores(draft.scores);setJustification(draft.justification);setRecordedLanguage(draft.recordedLanguage);setIdentityVerdict(draft.identityVerdict);setReflection(draft.reflection);setReviewDirty(draft.reviewDirty);setReflectionDirty(draft.reflectionDirty);
              setMessage('Rascunho recuperado deste navegador. Confira os campos e salve para enviar ao servidor.');
            }else{localStorage.setItem(`${draftKey(reviewer,selected)}-previous`,JSON.stringify(draft));localStorage.removeItem(draftKey(reviewer,selected));setStaleDraft(true);setMessage('Há um rascunho de uma versão anterior neste navegador. Baixe a cópia antes de revisar o parecer atual.');}
          }
        }catch{setDraftWarning('O navegador não permite guardar rascunhos. Mantenha esta página aberta até confirmar o salvamento.');}
      }).catch(e=>{if(e.name!=='AbortError')setError(e.message);});
    return ()=>controller.abort();
  },[selected,reviewer,detailRevision]);
  useEffect(()=>{
    if(!selected||draftOwner!==`${reviewer}:${selected}`||(!reviewDirty&&!reflectionDirty))return;
    try{localStorage.setItem(draftKey(reviewer,selected),JSON.stringify({baseReviewId:review?.id??null,status,scores,justification,recordedLanguage,identityVerdict,reflection,reviewDirty,reflectionDirty}));}
    // Report failure of the external storage operation without discarding the form.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    catch{setDraftWarning('Não foi possível guardar o rascunho neste navegador. Baixe uma cópia antes de sair.');}
  },[selected,reviewer,draftOwner,review?.id,status,scores,justification,recordedLanguage,identityVerdict,reflection,reviewDirty,reflectionDirty]);
  useEffect(()=>{
    function unload(event:BeforeUnloadEvent) { if(dirty){event.preventDefault();event.returnValue='';} }
    window.addEventListener('beforeunload',unload); return ()=>window.removeEventListener('beforeunload',unload);
  },[dirty]);
  useEffect(()=>{
    if(mode!=='community')return;
    const timer=setInterval(()=>{if(document.visibilityState==='visible')setRevision(v=>v+1);},60000);
    return ()=>clearInterval(timer);
  },[mode]);

  async function act(action:Exclude<Action,'export'>) {
    if(busy)return;
    if((action==='reveal'&&dirty)||(action==='reflect'&&reviewDirty)||(action==='save'&&reflectionDirty))return;
    if(action==='save'&&(missingScores.length||!justification.trim())){setError(missingScores.length?`Selecione a intensidade em: ${missingScores.join(', ')}.`:'Preencha seu fundamento antes de salvar.');return;}
    setBusy(action); setFailedAction(null);setError(''); setMessage('');
    try {
      const body:Record<string,unknown>={action,reviewer,evaluator,recordingId:selected};
      if(action==='save') Object.assign(body,{expectedReviewId:review?.id??null,status,scores:status==='scored'?Object.fromEntries(Object.entries(scores).map(([key,value])=>[key,value===''?null:Number(value)])):{},justification,recordedLanguage,identityVerdict:identityVerdict||null});
      if(action==='extend') Object.assign(body,{assignedCount:data?.state.assigned});
      if(action==='reflect') Object.assign(body,{reviewId:review?.id,reflection});
      const result=await portalRequest<Reply&{review:PortalEvent;reflection:PortalEvent;comparison?:Comparison}>(api,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      if(action==='reveal'||action==='preview')setDetail(current=>current?{...current,comparison:result as unknown as Comparison}:current);
      if(action==='reflect') {
        setDetail(current=>current?{...current,reflection:result.reflection}:current);
        setReflectionDirty(false);try{localStorage.removeItem(draftKey(reviewer,selected));}catch{} setMessage('Ponderação salva e disponível em Pareceres salvos.');
      }
      if(action==='extend'){setRevision(v=>v+1);setMessage('Novo lote carregado. As músicas anteriores continuam na sua lista.');}
      if(action==='save'||action==='close') {
        if(action==='save'){setDetail(current=>current?{...current,review:result.review,comparison:result.comparison,reflection:null}:current);setReflection('');try{localStorage.removeItem(draftKey(reviewer,selected));}catch{}}
        setReviewDirty(false);setStaleDraft(false); setConfirmClose(false); setRevision(v=>v+1);
        setMessage(action==='save'?(detail?.comparisonBlocked?'Parecer salvo no servidor. A comparação com a IA será liberada quando todos encerrarem a rodada.':'Parecer salvo no servidor.'):'Sua etapa foi encerrada. Aguarde os demais participantes para a liberação da comparação desta rodada.');
      }
    } catch(e) { setFailedAction(action);setError(e instanceof Error?e.message:'Falha ao salvar. Seu texto continua no formulário.'); }
    finally { setBusy(null); }
  }
  async function exportReviews() {
    if(busy||dirty)return; setBusy('export'); setError('');
    try {
      const result=await portalRequest(`${api}?mode=review-export&reviewer=${reviewer}`);
      download(result,`pareceres-avaliadora-${reviewer}.json`);
    } catch(e) { setError(e instanceof Error?e.message:'Falha ao baixar os pareceres.'); }
    finally {setBusy(null);}
  }

  async function exportComparison(format:'csv'|'json', own=false) {
    if(busy||dirty)return;setBusy('export');setError('');setMessage('');
    try {
      const params=new URLSearchParams({mode:'comparison-export',format:'json'});if(own)params.set('reviewer',String(reviewer));
      const result=await portalRequest<ComparisonExport>(`${api}?${params}`);
      const content=format==='csv'?comparisonCsv(result):JSON.stringify(result,null,2);
      downloadBlob(new Blob([content],{type:format==='csv'?'text/csv; charset=utf-8':'application/json'}),`avaliacoes-${own?`avaliadora-${reviewer}-`:''}comparadas-com-ia-${new Date().toISOString().replace(/[:.]/g,'-')}.${format}`);
      setMessage('Download preparado com os pareceres salvos e a comparação com a IA.');
    }catch(e){setError(e instanceof Error?e.message:'Falha ao baixar a comparação.');}
    finally{setBusy(null);}
  }

  return <main className="research">
    <header><div><p className="eyebrow">Goosley · Pesquisa musical · Rodada Qwen</p><h1>Avalie as músicas.</h1><p className="muted">Avalie as letras de forma independente. {data?.state.validationBlind?'A comparação com a IA será liberada ao final da rodada.':'Salve seu parecer para consultar a comparação com a IA.'}</p></div></header>
    <nav aria-label="Avaliação musical">{([['blind','Avaliar músicas'],['community','Pareceres salvos']] as const).map(([id,label])=><button key={id} disabled={!!busy} aria-current={mode===id?'page':undefined} onClick={()=>changeMode(id)}>{label}</button>)}</nav>
    {error&&<div className="notice error" role="alert">{error} <button disabled={!!busy} onClick={()=>{if(failedAction)act(failedAction);else if(!dirty){setRevision(v=>v+1);setDetailRevision(v=>v+1);}else setError('Seu rascunho está preservado. Use Salvar meu parecer para tentar enviar novamente.');}}>Tentar novamente</button></div>}
    {draftWarning&&<p className="notice" role="status">{draftWarning}</p>}
    {message&&<p className="notice" role="status">{message}</p>}
    {loading&&<p role="status">Carregando músicas e pareceres…</p>}

    {mode==='blind'&&<>
      <section className="panel" aria-label="Sua identificação">
        <div className="row"><h2>Sua avaliação</h2><span className="badge">{data?.completed??0} de {data?.state.assigned??'…'} músicas avaliadas</span></div>
        <div className="identity-fields">
          <label>Avaliador<select aria-label="Avaliador" value={reviewer} disabled={!!busy} onChange={e=>{if(leave()){clearSelection();setData(null);setReviewer(Number(e.target.value) as Reviewer);try{localStorage.setItem('research-reviewer',e.target.value);}catch{}}}}>{REVIEWERS.map(id=><option key={id} value={id}>{REVIEWER_NAMES[id]}</option>)}</select></label>
        </div>
        <p className="muted">Esta rodada inclui as mesmas 20 músicas para todos, em ordens diferentes, além das músicas anteriores preservadas. Selecione apenas seu nome, sem senha ou chave, e registre sua interpretação sem consultar respostas de outros participantes.</p>
        <details><summary>Cópias dos pareceres e encerramento</summary>
          <p>O acesso é livre. Selecione seu nome para avaliar. Os pareceres são enviados ao servidor; rascunhos ainda não enviados ficam apenas neste navegador.</p>
          <div className="actions"><button disabled={!!busy||dirty||data?.state.validationBlind} onClick={exportReviews}>Baixar pareceres e ponderações</button><button disabled={!!busy||dirty||data?.state.validationBlind||!data?.completed} onClick={()=>exportComparison('csv',true)}>Baixar minha comparação com IA (CSV)</button></div>

        </details>
        {data&&data.completed===data.state.assigned&&<section aria-label="Encerramento da rodada"><h3>Concluir minha participação</h3><p>Todos os seus pareceres estão salvos. Confirme o encerramento para concluir sua participação. {data.state.validationBlind?'Seus escores e fundamentos ficam preservados; a comparação com a IA será liberada quando todos terminarem.':'Seus escores, fundamentos e downloads continuam disponíveis após o encerramento.'}</p><label className="confirmation"><input type="checkbox" checked={confirmClose} disabled={!!busy} onChange={e=>setConfirmClose(e.target.checked)}/> Concluí minha avaliação de todas as músicas carregadas.</label><button disabled={!confirmClose||!!busy||closed||dirty||!evaluator.trim()||data?.completed!==data?.state.assigned} onClick={()=>act('close')}>Encerrar avaliação</button></section>}
        {data?.state.validationBlind&&<p className="muted">Os novos pareceres e os arquivos da rodada serão liberados após o encerramento de todos os participantes. Os pareceres anteriores continuam disponíveis em Pareceres salvos.</p>}
      </section>
      <div className="split">
        <section className="panel"><h2>Músicas para avaliar</h2>
          {data?.recordings?.map(item=><button className="track" key={item.id} disabled={loading||!!busy} aria-pressed={selected===item.id} onClick={()=>{if(selected===item.id)return;if(leave()){clearSelection();setSelected(item.id);}}}><strong>{item.title}</strong><small>{item.artist}</small><small>{marketNames[item.displayMarket??item.market]??item.market}{item.reviewStatus?' · Parecer salvo':''}</small>{item.selectionEvidence&&<small>{item.selectionEvidence.year===2022?'2022 (até 13/03)':item.selectionEvidence.year} · #{item.selectionEvidence.annualChartRank} por streams no país/ano · {new Intl.NumberFormat('pt-BR').format(item.selectionEvidence.streams)} streams observados</small>}</button>)}
          {data&&<div className="more-tracks"><p className="muted">{data.recordings?.length??0} músicas carregadas de {data.state.available} disponíveis neste percurso.</p>{data.state.canLoadMore?<><button className="primary" disabled={loading||!!busy||dirty||closed||!evaluator.trim()} onClick={()=>act('extend')}>{busy==='extend'?'Carregando mais músicas…':`Carregar mais músicas (+${Math.min(20,data.state.available-data.state.assigned)})`}</button>{!evaluator.trim()&&<p className="muted">Preencha seu nome para carregar outro lote.</p>}{dirty&&<p className="muted">Salve seu parecer antes de carregar outro lote.</p>}</>:<p className="muted">{closed?'Sua etapa foi encerrada.':'Todas as músicas disponíveis para este percurso já foram carregadas.'}</p>}</div>}
          {!loading&&!error&&!data?.recordings?.length&&<p>Nenhuma música disponível para avaliação.</p>}
        </section>
        <section className="panel" aria-label="Música e avaliação">
          {!track?<><h2>{selected?'Carregando música…':'Escolha uma música'}</h2><p className="muted">Leia a letra e salve seu parecer. A comparação com a IA será liberada ao final da rodada.</p></>:<>
            <h2>{track.title}</h2><p className="muted">{track.artist}</p>
            <p><a href={track.recordingUrl??`https://open.spotify.com/search/${encodeURIComponent(`${track.title} ${track.artist}`)}`} target="_blank" rel="noreferrer">{track.recordingUrl?'Abrir gravação no Spotify':'Buscar título e artista no Spotify'}</a>{!track.recordingUrl&&track.years?.length? ` · Ano(s) no ranking: ${track.years.join(', ')}`:''}</p>
            {track.lyrics?<details open><summary>Letra da música</summary><div className="lyrics" tabIndex={0} aria-label="Letra da música">{track.lyrics}</div></details>:<p className="notice">A letra autorizada está indisponível. Registre ausência de letra ou abstenção; não atribua zero para representar essa ausência.</p>}

            {detail?.comparison&&<AiComparison comparison={detail.comparison} dimensions={dimensions} hasReview={!!review}/>}
            {reviewDirty&&review&&detail?.comparison&&<p className="muted">Os escores humanos na comparação são os últimos salvos. Salve seu parecer para atualizar as diferenças.</p>}
            {review&&<section className="saved-basis"><h3>Seu fundamento salvo</h3><p className="review-text">{review.justification}</p><small>{closed?'Avaliação encerrada. Os escores e este fundamento estão preservados.':'Seu fundamento original fica preservado ao registrar a ponderação sobre a IA.'}</small></section>}
            <details key={review?.id??selected} open className="review-editor"><summary>{review?'Ver escores e revisar seu parecer':'Seu parecer'}</summary>
              <form noValidate onSubmit={e=>{e.preventDefault();act('save');if(!e.currentTarget.checkValidity())e.currentTarget.querySelector<HTMLElement>(':invalid')?.focus();}}>
                <p className="muted">Escala: 0 ausente · 1 incidental · 2 substancial · 3 central. Considere o contexto da letra e diferencie representação de endosso.</p>
                <label>Situação<select aria-label="Situação" value={status} disabled={closed||!!busy||reflectionDirty} onChange={e=>{setStatus(e.target.value as ReviewStatus);setReviewDirty(true);}}>{Object.entries(reviewStatuses).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
                {status==='scored'&&<div className="rubric">{dimensions.map(d=><label key={d.code}>{d.label}<small>{d.definition}</small><select required value={scores[d.code]??''} disabled={closed||!!busy||reflectionDirty} onChange={e=>{setScores(v=>({...v,[d.code]:e.target.value}));setReviewDirty(true);}}><option value="">Selecionar intensidade</option>{['Ausente','Incidental','Substancial','Central'].map((label,i)=><option key={i} value={i}>{i} · {label}</option>)}</select></label>)}</div>}
                {status==='scored'&&<p className="muted" role="status">{dimensions.length-missingScores.length} de {dimensions.length} intensidades preenchidas.{missingScores.length>0?` Falta preencher: ${missingScores.join(', ')}.`:' Todos os escores foram preenchidos.'}</p>}
                <label>Seu fundamento<textarea required maxLength={6000} disabled={closed||!!busy||reflectionDirty} value={justification} onChange={e=>{setJustification(e.target.value);setReviewDirty(true);}} placeholder="Explique sua interpretação e as evidências da letra que sustentam os escores."/></label>
                <section aria-label="Idioma e identificação da letra"><h3>Idioma e identificação da letra</h3><p className="muted">Confira se a letra corresponde à gravação indicada. Se não puder conferir, mantenha a correspondência como não verificada.</p><div className="identity-fields"><label>Idioma observado<input maxLength={100} value={recordedLanguage} disabled={closed||!!busy||reflectionDirty} onChange={e=>{setRecordedLanguage(e.target.value);setReviewDirty(true);}}/></label><label>Correspondência da letra<select aria-label="Correspondência da letra" value={identityVerdict} disabled={closed||!!busy||reflectionDirty} onChange={e=>{setIdentityVerdict(e.target.value);setReviewDirty(true);}}><option value="">Não verificada</option>{Object.entries(IDENTITY_LABELS).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label></div></section>
                {staleDraft&&<button type="button" onClick={()=>{try{download({reviewer,recordingId:selected,rascunho:parseReviewDraft(localStorage.getItem(`${draftKey(reviewer,selected)}-previous`))},`rascunho-anterior-${reviewer}-${selected}.json`);}catch{setError('Não foi possível baixar o rascunho anterior.');}}}>Baixar rascunho anterior</button>}
                {dirty&&<button type="button" onClick={()=>download({reviewer,recordingId:selected,rascunho:{status,scores,justification,recordedLanguage,identityVerdict,reflection}},`rascunho-${reviewer}-${selected}.json`)}>Baixar cópia do rascunho</button>}
                <div className="actions"><button className="primary" disabled={!!busy||closed||reflectionDirty||!evaluator.trim()} type="submit">{busy==='save'?'Salvando…':closed?'Avaliação encerrada':'Salvar meu parecer'}</button><small>{reviewDirty?'Há alterações não salvas.':review?'Parecer salvo no servidor.':data?.state.validationBlind?'A comparação com a IA será liberada ao final da rodada.':'Salve seu parecer para consultar a comparação com a IA.'}</small></div>
              </form>
            </details>
            {review&&detail?.comparisonBlocked&&<p className="notice">Seu parecer está salvo. Para preservar a avaliação independente, a análise da IA e os novos pareceres compartilhados serão liberados quando todos encerrarem a rodada.</p>}
            {review&&!detail?.comparison&&!detail?.comparisonBlocked&&<div className="actions"><button disabled={!!busy||dirty} onClick={()=>act('reveal')}>{busy==='reveal'?'Consultando…':'Ver parecer da IA'}</button><small>Consulta opcional após salvar seu parecer.</small></div>}
            {detail?.comparison&&review&&!reviewDirty&&<>
              <form className="reflection-form" onSubmit={e=>{e.preventDefault();act('reflect');}}>
                <h3>Sua ponderação sobre as diferenças</h3>
                <label>Como seu fundamento se compara à análise da IA?<textarea required maxLength={6000} value={reflection} disabled={!!busy} onChange={e=>{setReflection(e.target.value);setReflectionDirty(true);}} placeholder="Explique onde concorda ou discorda, o contexto que sustenta sua leitura e o que pode explicar as diferenças de escores."/></label>
                <p className="muted">A ponderação é salva separadamente do seu parecer e também fica visível em Pareceres salvos.</p>
                <div className="actions"><button className="primary" disabled={!!busy||!reflection.trim()||!evaluator.trim()} type="submit">{busy==='reflect'?'Salvando…':'Salvar ponderação'}</button><small>{reflectionDirty?'Ponderação ainda não salva.':detail.reflection?'Ponderação salva no servidor.':'Você pode ponderar mesmo quando os escores coincidem.'}</small></div>
              </form>
            </>}
          </>}
        </section>
      </div>
    </>}
    {mode==='community'&&data&&<SharedReviews ranking={data.ranking??[]} reviews={data.reviews??[]} recordings={data.recordings??[]} dimensions={dimensions} onExport={exportComparison} exporting={!!busy} validationBlind={data.state.validationBlind}/>}
    <footer>Pesquisa musical · O país de cada música indica circulação nas paradas, não a nacionalidade do artista. Pareceres e ponderações salvos ficam no servidor; o acesso é livre e a identificação é declarada pelo participante.</footer>
  </main>;
}
