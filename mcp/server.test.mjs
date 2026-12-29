import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileURLToPath } from 'node:url';
import { test,after,before } from 'node:test';
import assert from 'node:assert/strict';
const client=new Client({name:'fixture-client',version:'1.0.0'});
before(()=>client.connect(new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('./server.mjs',import.meta.url))]})));
after(()=>client.close());
async function run(name,args){
 const r=await client.callTool({name,arguments:args});
 assert.ok(!r.isError,r.content[0].text);
 return JSON.parse(r.content[0].text);
}
test('only three read-only tools',async()=>{
 const list=(await client.listTools()).tools;assert.equal(list.length,3);
 assert.ok(list.every(t=>t.annotations.readOnlyHint&&!t.annotations.openWorldHint));
});
test('withdrawal demo catches both values',async()=>{
 const r=await run('demo_payment',{flow:'withdrawal'});
 assert.equal(r.flagged,2);assert.equal(r.after.findings,0);
});
test('report omits original identifiers',async()=>{
 const r=await run('check_events',{data:'{"memo":"DEMO-44"}'});
 assert.equal(r.total,1);assert.ok(!JSON.stringify(r).includes('DEMO-44'));
});
test('compare returns no raw events',async()=>{
 const r=await run('compare_events',{data:'[{"event":"invoice_paid","amount":14}]'});
 assert.equal(r.after.findings,0);assert.equal(r.after.removedTopLevelFields,1);
 assert.ok(!JSON.stringify(r).includes('invoice_paid'));
});
test('reject malformed input and oversized batches',async()=>{
 for(const data of ['{broken',JSON.stringify(Array(101).fill({event:'ok'}))]){
  const r=await client.callTool({name:'check_events',arguments:{data}});
  assert.ok(r.isError);
 }
});
test('assistant receives guidance for flagged and clean data',async()=>{
 const r=await run('demo_payment',{flow:'withdrawal'});
 assert.match(r.nextSteps[0],/record 2/);
 assert.match(r.after.nextStep,/fresh/);
 const clean=await run('check_events',{data:'{"event":"done"}'});
 assert.match(clean.nextSteps[0],/captured/);
});
