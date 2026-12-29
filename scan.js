'use strict';
const rules = [
 ['Account or contract','Remove wallet and contract identifiers from analytics.',/\b(?:[GC][A-Z2-7]{55}|M[A-Z2-7]{68})\b/, /^(wallet(address)?|account(id)?|publickey|muxedaccount)$/],
 ['Possible secret','Stop collection. If real, follow your key incident procedure.',/\bS[A-Z2-7]{55}\b/,/^(secret(seed)?|privatekey|seedphrase)$/],
 ['Possible transaction hash','Use a random event ID unrelated to the ledger.',/\b[a-f\d]{64}\b/i,/^(tx(hash|id)|transaction(hash|id))$/],
 ['Payment memo','Drop memo fields before sending the event.',null,/^(payment)?memo(text|id|hash)?$/],
 ['Payment amount','Report an aggregate count instead of exact amounts.',null,/^(payment|send|source|destination)?amount$/],
 ['Customer identifier','Omit direct identifiers and email addresses.',/[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}/i,/^(email|userid|customerid|phone)$/],
 ['Sensitive URL parameter','Strip queries and fragments before tracking page views.',/[?&#](?:token|key|session|memo|wallet|access_token|customer_id|amount|email|address|tx_hash)=./i,null]
];
function scan(input){
 const har=input?.log && Object.hasOwn(input.log,'entries');
 if(har&&!Array.isArray(input.log.entries))throw Error();
 let events=har?input.log.entries:input;
 if(!Array.isArray(events)) events=[events];
 if(events.length>5000||!events.length||events.some(e=>!e||typeof e!=='object'||Array.isArray(e)||!Object.keys(e).length)) throw Error();
 const findings=[];
 events.forEach((event,i)=>{
   const seen=new Set();
   function visit(v,k='',depth=0){
     if(depth>60) throw Error();
     if(v==null||v==='')return;
     const key=k.toLowerCase().replace(/[-_. ]/g,'');
     const raw=typeof v==='string'?v:'';
     let s=raw;
     try{s=decodeURIComponent(raw)}catch{}
     rules.forEach(([name,fix,re,field])=>{
       if(field?.test(key)||re?.test(s))seen.add(name);
     });
     if(typeof v==='object'){
       if(typeof v.name==='string' && typeof v.value==='string')visit(v.value,v.name,depth+1);
       for(const [key,x] of Object.entries(v))visit(x,key,depth+1);
     }else if(/^\s*[\[{]/.test(s)){
       let obj;try{obj=JSON.parse(s)}catch{return}visit(obj,'',depth+1);
     }else if(s.includes('=')){
       for(const [key,val] of new URLSearchParams(raw.split('?').pop())) {
         for(const [name,,re,field] of rules)if(val&&(field?.test(key.toLowerCase().replace(/[-_. ]/g,''))||re?.test(val)))seen.add(name);
       }
     }
   }
   if(har&&!event.request?.url)throw Error();
   visit(har?event.request:event);
   for(const [name,fix] of rules)if(seen.has(name))findings.push({event:i+1,name,fix});
 });
 return {events:events.length,flagged:new Set(findings.map(f=>f.event)).size,findings};
}
if(typeof module!=='undefined'){
 module.exports=scan;
 if(require.main===module){
  try{
   const result=scan(JSON.parse(require('node:fs').readFileSync(process.argv[2],'utf8')));
   console.log(JSON.stringify(result,null,2));process.exitCode=result.flagged?1:0;
  }catch{console.error('Supply valid event JSON or HAR with 1–5000 records.');process.exitCode=2}
 }
}
