// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- This import is absent before the first OpenNext build.
// @ts-ignore OpenNext generates this entry point during the build.
import nextWorker from './.open-next/worker.js';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Generated exports must also work before the first build.
// @ts-ignore OpenNext generates these optional Durable Object exports.
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from './.open-next/worker.js';
import { researchDataset as data } from './src/server/research-dataset';
import selection from './src/data/research-validation-nine.json';
import snapshot from './src/data/research-snapshot.json';
import { PortalError, PortalService, type PortalDataset } from './src/lib/research-portal';
import { handleResearchRequest } from './src/lib/research-api';
import { databaseStore } from './src/server/research-d1-store';
import { researchPortalOptions } from './src/server/research-policy';

const worker={
  async fetch(request:Request,env:ResearchPortalEnv,ctx:unknown):Promise<Response>{
    if(new URL(request.url).pathname.replace(/\/+$/,'')==='/api/pesquisa-musical'){
      return handleResearchRequest(request,async()=>{
        if(!env.RESEARCH_DB)throw new PortalError('O banco da pesquisa está indisponível. Tente novamente em instantes.',503);
        return new PortalService(data as unknown as PortalDataset,databaseStore(env.RESEARCH_DB),selection,false,snapshot,researchPortalOptions);
      });
    }
    return nextWorker.fetch(request,env,ctx);
  },
};
export default worker;
