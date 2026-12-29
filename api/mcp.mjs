// Stateless hosted demo. Customers' event records belong in the local tools only.
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {z} from 'zod';
import sdk from '../sdk.js';
import scenarios from '../scenarios.js';

const origin='https://stellar-privacy-scanner.vercel.app';
function demoServer(){
 const server=new McpServer({name:'stellar-leak-check-demo',version:'0.5.0'});
 server.registerTool('demo_payment',{
  description:'Compare fixed fictional payment events before and after removing unnecessary analytics fields. Choose only a flow name. Do not send user data.',
  inputSchema:{flow:z.enum(['withdrawal','onboarding','transfer'])},
  annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true}
 },({flow})=>{
  const id='012345abcdef';
  const data=scenarios.example(flow,id);
  const before=sdk.checkPrivacy(data,{id});
  const after=sdk.reducedCopy(data,{id});
  const comparison={flow,records:before.events,flagged:before.flagged,findings:before.findings,
   after:{findings:after.report.findings.length,removedFields:after.dropped},nextSteps:before.nextSteps};
  return {content:[{type:'text',text:JSON.stringify(comparison)}]};
 });
 return server;
}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.headers.origin && req.headers.origin!==origin){
  res.writeHead(403);res.end();return;
 }
 if(req.method!=='POST'){
  res.writeHead(405,{Allow:'POST'});res.end();return;
 }
 if(Number(req.headers['content-length'])>16384){res.writeHead(413);res.end();return}
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'')){res.writeHead(415);res.end();return}
 let body;
 try{
  body=req.body;
  if(body===undefined){
   let raw='';
   for await(const chunk of req){raw+=chunk;if(raw.length>16384){res.writeHead(413);res.end();return}}
   body=JSON.parse(raw);
  }else if(typeof body==='string')body=JSON.parse(body);
 }catch{res.writeHead(400);res.end();return}
 if(body?.method==='tools/call' && Object.keys(body.params?.arguments??{}).some(key=>key!=='flow')){
  res.writeHead(200,{'Content-Type':'application/json'});
  res.end(JSON.stringify({jsonrpc:'2.0',id:body.id??null,error:{code:-32602,message:'Only the flow name is accepted. Use the local server for synthetic records.'}}));return;
 }
 const server=demoServer();
 const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true});
 res.once('close',()=>{void server.close()});
 await server.connect(transport);
 await transport.handleRequest(req,res,body);
}
