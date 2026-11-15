import assert from 'node:assert/strict';
import test from 'node:test';
import { portalRequest, pendingScores } from '../src/lib/research-client';

test('HTML server errors become a helpful message rather than a JSON parser error',async()=>{
 const fetcher=async()=>new Response('<!DOCTYPE html><h1>Internal Server Error</h1>',{status:503});
 await assert.rejects(()=>portalRequest('/api',{method:'POST'},fetcher),error=>error instanceof Error&&/confirmar.*envio/i.test(error.message)&&!error.message.includes('Unexpected token'));
});

test('safe reads recover from a transient Worker error, while a save is never retried automatically',async()=>{
 let calls=0;
 const fetcher=async()=>++calls===1?new Response('<!DOCTYPE html>',{status:503}):Response.json({ok:true});
 assert.deepEqual(await portalRequest('/api',{},fetcher),{ok:true});assert.equal(calls,2);
 calls=0;await assert.rejects(()=>portalRequest('/api',{method:'POST'},fetcher));assert.equal(calls,1);
});

test('form completeness preserves zero and names only unanswered or invalid scores',()=>{
 const dimensions=[{code:'a',label:'Tema A',definition:''},{code:'b',label:'Tema B',definition:''}];
 assert.deepEqual(pendingScores(dimensions,{a:'0',b:''}),['Tema B']);
 assert.deepEqual(pendingScores(dimensions,{a:'0',b:'3'}),[]);
 assert.deepEqual(pendingScores(dimensions,{a:'4',b:'1'}),['Tema A']);
});
