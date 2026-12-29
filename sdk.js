'use strict';
const scan=require('./engine');
const {markers,records}=require('./markers');
const {minimal,sarif}=require('./reports');

function parseInput(raw,format='auto'){
 const text=raw.trim();
 if(!text)throw Error('Paste an event or choose a file first.');
 if(raw.length>2000000)throw Error('Split this input into files under 2 MB.');
 if(format==='auto')format=/^[{\[]/.test(text)?'json':'text';
 if(format==='text')return {data:records(text,'text'),type:'Text log'};
 if(format==='json'){
  try{
   const data=JSON.parse(text);
   return {data,type:data?.log?.entries?'HAR':'JSON'};
  }catch{
   if(!text.includes('\n'))throw Error('Invalid JSON. Check quotes, commas and closing brackets.');
  }
 }
 const lines=text.split(/\r?\n/).filter(x=>x.trim());
 const data=lines.map((line,i)=>{
  try{return JSON.parse(line)}catch{throw Error('Check JSON near record '+(i+1)+'. Use one complete object per line for JSONL.')}
 });
 return {data,type:'JSONL'};
}
function checkPrivacy(input,options={}){
 return scan(typeof input==='string'?parseInput(input,options.format).data:input,options);
}
function assertPrivate(input,options){
 const result=checkPrivacy(input,options);
 if(result.flagged){
  const error=Error(result.findings.length+' privacy findings in '+result.flagged+' records');
  error.report=result;
  throw error;
 }
 return result;
}
function reducedCopy(input,options={}){
 if(input?.log?.entries)throw Error('Only JSON events can be reduced.');
 const rows=Array.isArray(input)?input:[input];
 const data=minimal(rows);
 const keep={currency:['USD','USDC','XLM','EUR','INR'],network:['stellar','testnet','mainnet'],status:['pending','completed','success','failed','confirmed','cancelled']};
 let renamed=0,dropped=0;
 rows.forEach((row,i)=>{
  if(row.event!==data[i].event)renamed++;
  for(const [name,choices] of Object.entries(keep)){
   if(choices.includes(row[name]))data[i][name]=row[name];
  }
  dropped+=Object.keys(row).filter(key=>!Object.hasOwn(data[i],key)).length;
 });
 return {data,renamed,dropped,report:scan(data,options)};
}
module.exports={checkPrivacy,assertPrivate,parseInput,reducedCopy,markers,sarif};
