import { handleResearchRequest } from '@/lib/research-api';

export const dynamic='force-dynamic';
export async function GET(request:Request){
  // Production is served by custom-worker.ts, without a second copy of the catalog in Next.
  if(process.env.NODE_ENV==='development'){
    const {researchPortal}=await import('@/server/research-portal');
    return handleResearchRequest(request,researchPortal);
  }
  return Response.json({error:'O serviço da pesquisa está temporariamente indisponível. Tente novamente em instantes.'},{status:503,headers:{'Cache-Control':'no-store, private'}});
}
export const POST=GET;
