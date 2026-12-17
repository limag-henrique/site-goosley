import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, rmdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const [action,scope='--remote',...extra]=process.argv.slice(2);
if(!['import','check'].includes(action)||!['--local','--remote'].includes(scope)||extra.length){
  throw new Error('Uso: node scripts/research-qwen-d1.mjs import|check [--local|--remote]');
}

const round=JSON.parse(await readFile(join(root,'src/data/research-qwen-round.json'),'utf8'));
const expected=new Map(round.dataset.recordings.map(row=>[row.documentId,row.lyricsHash]));
const original=new Set(round.dataset.recordings.slice(0,round.originalRecordingCount).map(row=>row.documentId));
const sha256=text=>createHash('sha256').update(text,'utf8').digest('hex');
const quote=text=>`'${text.replaceAll("'","''")}'`;

function execute(args,{privateFile=false}={}){
  const child=spawnSync(process.execPath,[
    join(root,'node_modules/wrangler/bin/wrangler.js'),'d1','execute','RESEARCH_DB',scope,'--json',...args,
  ],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
  if(child.error)throw child.error;
  if(child.status!==0){
    if(!privateFile&&child.stderr)process.stderr.write(child.stderr);
    throw new Error(privateFile?'O D1 recusou o arquivo privado de letras.':'A consulta ao D1 falhou.');
  }
  return args[0]==='--file'?undefined:JSON.parse(child.stdout);
}

async function importLyrics(){
  const lyrics=JSON.parse(await readFile(join(root,'.research-portal-local/qwen-v2/lyrics.json'),'utf8'));
  const statements=[];
  for(const [document,hash] of expected){
    const text=lyrics[document];
    if(typeof text!=='string'||sha256(text)!==hash)throw new Error('O lote privado diverge do SHA-256 esperado.');
    const table=original.has(document)?'research_qwen_lyrics':'research_qwen_extra_lyrics';
    statements.push(`INSERT INTO ${table} (document_id, lyrics_hash, text) VALUES (${quote(document)},${quote(hash)},${quote(text)}) ON CONFLICT (document_id, lyrics_hash) DO UPDATE SET text=excluded.text;`);
  }

  execute(['--file',join(root,'scripts/research-qwen-schema.sql')]);
  const folder=await mkdtemp(join(tmpdir(),'qwen-d1-'));
  const sql=join(folder,'lyrics.sql');
  try {
    await writeFile(sql,statements.join('\n'),{mode:0o600});
    execute(['--file',sql],{privateFile:true});
  } finally {
    await rm(sql,{force:true});
    await rmdir(folder);
  }
}

function verifyLyrics(){
  const counts=execute(['--command','SELECT COUNT(*) AS count FROM research_qwen_all_lyrics; SELECT COUNT(*) AS count FROM research_qwen_events;']);
  if(counts[0]?.results?.[0]?.count!==expected.size||!counts[1]?.success){
    throw new Error(`O D1 aguarda ${expected.size} letras da rodada Qwen. Execute npm run qwen:import para carregar o lote.`);
  }
  const verified=new Set();
  for(let offset=0;offset<expected.size;offset+=40){
    const [batch]=execute(['--command',`SELECT document_id, lyrics_hash, text FROM research_qwen_all_lyrics ORDER BY document_id, lyrics_hash LIMIT 40 OFFSET ${offset}`]);
    for(const {document_id,lyrics_hash,text} of batch.results){
      if(verified.has(document_id)||expected.get(document_id)!==lyrics_hash||sha256(text)!==lyrics_hash){
        throw new Error('Uma letra do D1 não corresponde ao manifesto e ao SHA-256 da rodada.');
      }
      verified.add(document_id);
    }
  }
  if(verified.size!==expected.size)throw new Error('A conferência do lote ficou incompleta.');
  console.log(`Rodada Qwen pronta no D1 ${scope==='--local'?'local':'remoto'}: ${verified.size} letras verificadas por SHA-256.`);
}

if(action==='import')await importLyrics();
verifyLyrics();
