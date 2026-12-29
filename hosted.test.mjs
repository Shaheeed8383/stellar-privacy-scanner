import {test,after,before} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import handler from './api/mcp.mjs';
const http=createServer(handler);
const client=new Client({name:'demo-check',version:'1.0.0'});
let endpoint;
before(async()=>{
 await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve));
 endpoint=new URL(process.env.TEST_MCP_ENDPOINT||('http://127.0.0.1:'+http.address().port+'/api/mcp'));
 await client.connect(new StreamableHTTPClientTransport(endpoint));
});
after(async()=>{await client.close();http.close()});
test('only the demo is available remotely',async()=>{
 assert.deepEqual((await client.listTools()).tools.map(t=>t.name),['demo_payment']);
});
for(const flow of ['withdrawal','transfer','onboarding'])test(flow+' returns fictional results',async()=>{
 const response=await client.callTool({name:'demo_payment',arguments:{flow}});
 const r=JSON.parse(response.content[0].text);
 assert.equal(r.flagged,2);assert.equal(r.after.findings,0);assert.equal(r.nextSteps.length,3);
});
test('extra fields are rejected',async()=>{
 await assert.rejects(client.callTool({name:'demo_payment',arguments:{flow:'withdrawal',data:'fictional'}}),/Only the flow/);
});
test('reject requests from other sites',async()=>{
 const response=await fetch(endpoint,{method:'POST',headers:{origin:'https://example.org'}});
 assert.equal(response.status,403);
});
test('published fixtures match the scanner',async()=>{
 const {default:generated}=await import('./mcp/demo-results.mjs');
 const {default:actual}=await import('./demo-results.js');
 assert.deepEqual(generated,actual);
});
