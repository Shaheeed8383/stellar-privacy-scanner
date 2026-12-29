#!/usr/bin/env node
// Local stdio only. Tool arguments are treated as data, never paths or commands.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import sdk from '../sdk.js';
import scenarios from '../scenarios.js';

const server = new McpServer({name:'stellar-leak-check',version:'0.5.0'});
const annotations={readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true};
const dataSchema={
  data:z.string().min(1).max(100000).describe('Synthetic records only. Never provide credentials or personal data.'),
  id:z.string().regex(/^[a-f0-9]{12}$/).optional().describe('Optional synthetic marker run ID')
};
function respond(fn){
 return args=>{
  try{
   const result=fn(args);
   return {content:[{type:'text',text:JSON.stringify(result)}]};
  }catch{
   return {isError:true,content:[{type:'text',text:'Invalid test data. Use the selected format, 1–100 nonempty records and a valid optional run ID.'}]};
  }
 };
}
function review(data,id,compare){
 const rows=data?.log?.entries??data;
 if(Array.isArray(rows)&&rows.length>100)throw Error();
 const before=sdk.checkPrivacy(data,{id});
 const report={nextSteps:before.nextSteps,records:before.events,flagged:before.flagged,total:before.findings.length,
   findings:before.findings.slice(0,25),truncated:before.findings.length>25};
 if(compare){
  const copy=sdk.reducedCopy(data,{id});
  report.after={nextStep:'Change the event builder in your app and check a fresh fictional export. This comparison changed no files.',findings:copy.report.findings.length,removedTopLevelFields:copy.dropped,replacedEventNames:copy.renamed};
 }
 return report;
}
server.registerTool('demo_payment',{
 description:'Run a built-in fictional Stellar event flow and compare a reduced copy. No user data needed.',
 inputSchema:{flow:z.enum(['withdrawal','onboarding','transfer'])},annotations
},respond(({flow})=>review(scenarios.example(flow,'012345abcdef'),'012345abcdef',true)));
server.registerTool('check_events',{
 description:'Inspect supplied synthetic JSON events, outgoing HAR requests, JSON Lines or text. Returns up to 25 value-free findings.',
 inputSchema:{...dataSchema,format:z.enum(['json','jsonl','text']).default('json')},annotations
},respond(({data,format,id})=>review(sdk.parseInput(data,format).data,id,false)));
server.registerTool('compare_events',{
 description:'Compare supplied fictional JSON events with a reduced copy in memory. Returns counts and findings only. Never changes files.',
 inputSchema:dataSchema,annotations
},respond(({data,id})=>review(sdk.parseInput(data,'json').data,id,true)));
await server.connect(new StdioServerTransport());
