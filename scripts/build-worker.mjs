import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

// Windows can silently skip directory copies when Node uses the unfiltered cpSync path.
// An explicit filter selects the working traversal and preserves caller-supplied filters.
if(process.platform==='win32'){
  const copy=fs.cpSync;
  fs.cpSync=(source,destination,options)=>copy(source,destination,
    options?.recursive&&!options.filter?{...options,filter:()=>true}:options);
  syncBuiltinESMExports();
}

process.argv.splice(2,0,'build');
await import('../node_modules/@opennextjs/cloudflare/dist/cli/index.js');
