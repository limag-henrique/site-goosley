import assert from 'node:assert/strict';

const origin=process.argv[2]??'https://goosley.com.br';
const cycles=Number(process.argv[3]??2);
let requests=0;
async function read(params){
  const response=await fetch(`${origin}/api/pesquisa-musical?${new URLSearchParams(params)}`,{signal:AbortSignal.timeout(20000)});
  assert.equal(response.status,200,`HTTP ${response.status} em ${params.mode}, avaliador ${params.reviewer??'todos'}`);
  assert.match(response.headers.get('content-type')??'',/application\/json/,'A API precisa devolver JSON');
  const value=await response.json();requests++;return value;
}
for(let cycle=0;cycle<cycles;cycle++){
  const community=await read({mode:'community'});
  assert.ok(Array.isArray(community.reviews),'Pareceres salvos precisam continuar disponíveis');
  assert.ok(Array.isArray(community.state.reviewers)&&community.state.reviewers.length>0,'A lista de avaliadores precisa estar disponível');
  for(const reviewer of community.state.reviewers){
    const list=await read({mode:'blind',reviewer:String(reviewer),pageSize:'100'});
    assert.ok(list.recordings.length>0,'O percurso precisa carregar músicas');
    const detail=await read({mode:'blind',reviewer:String(reviewer),id:list.recordings[0].id});
    assert.ok(detail.recording,'O detalhe precisa carregar a gravação');
    assert.equal('ai' in detail.recording,false,'A leitura cega não expõe escores da IA');
  }
}
console.log(JSON.stringify({origin,cycles,requests,passed:true,writes:0}));
