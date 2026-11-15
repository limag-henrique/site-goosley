import { comparisonCsv, type ComparisonExport } from './research-export';
import { PortalError, type PortalService } from './research-portal';

const headers={'Cache-Control':'no-store, private','Vary':'Cookie','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow, noarchive'};
function failure(error:unknown){if(!(error instanceof PortalError))console.error('[research-portal] Falha na operação',{type:error instanceof Error?error.name:'UnknownError'});return Response.json({error:error instanceof PortalError?error.message:'Não foi possível concluir ou confirmar a operação. Seu texto deve ser mantido; confira os pareceres salvos antes de tentar novamente.'},{status:error instanceof PortalError?error.status:500,headers});}
async function GET(request:Request,researchPortal:()=>Promise<PortalService>){try{const params=new URL(request.url).searchParams;const result=await (await researchPortal()).read(params);if(params.get('mode')==='comparison-export'){const format=params.get('format')||'csv';if(!['csv','json'].includes(format))throw new PortalError('Formato de exportação inválido.');const name=`avaliacoes-comparadas-com-ia-${new Date().toISOString().replace(/[:.]/g,'-')}.${format}`;return new Response(format==='csv'?comparisonCsv(result as unknown as ComparisonExport):JSON.stringify(result,null,2),{headers:{...headers,'Content-Type':format==='csv'?'text/csv; charset=utf-8':'application/json; charset=utf-8','Content-Disposition':`attachment; filename="${name}"`}});}if(params.get('mode')==='review-export'){const reviewer=params.get('reviewer');return new Response(JSON.stringify(result,null,2),{headers:{...headers,'Content-Type':'application/json; charset=utf-8','Content-Disposition':`attachment; filename="pareceres-avaliadora-${reviewer}-${new Date().toISOString().replace(/[:.]/g,'-')}.json"`}});}if(params.get('mode')==='export')return new Response(JSON.stringify(result,null,2),{headers:{...headers,'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="pareceres-e-divergencias.json"'}});return Response.json(result,{headers});}catch(error){return failure(error);}}
async function POST(request:Request,researchPortal:()=>Promise<PortalService>){try{const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)throw new PortalError('Origem da requisição inválida.',403);const text=await readBody(request);let body;try{body=JSON.parse(text);}catch{throw new PortalError('JSON inválido.');}return Response.json(await (await researchPortal()).write(body),{headers});}catch(error){return failure(error);}}

async function readBody(request:Request):Promise<string>{
  if(Number(request.headers.get('content-length'))>50000)throw new PortalError('Parecer excede o limite permitido.',413);
  const reader=request.body?.getReader();if(!reader)return '';
  const decoder=new TextDecoder();let size=0;let text='';
  try{for(;;){const chunk=await reader.read();if(chunk.done)break;size+=chunk.value.byteLength;if(size>50000){await reader.cancel();throw new PortalError('Parecer excede o limite permitido.',413);}text+=decoder.decode(chunk.value,{stream:true});}return text+decoder.decode();}finally{reader.releaseLock();}
}
export function handleResearchRequest(request:Request,portal:()=>Promise<PortalService>):Promise<Response>{
  if(request.method==='GET')return GET(request,portal);
  if(request.method==='POST')return POST(request,portal);
  return Promise.resolve(Response.json({error:'Método não permitido.'},{status:405,headers:{...headers,Allow:'GET, POST'}}));
}
