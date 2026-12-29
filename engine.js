'use strict';
const {explain,plan}=require('./guidance');
const rules = [
 ['Account or contract','Remove wallet and contract identifiers from analytics.',/\b(?:[GC][A-Z2-7]{55}|M[A-Z2-7]{68})\b/, /^(wallet(address)?|account(id)?|publickey|muxedaccount)$/],
 ['Possible secret','Stop collection. If real, follow your key incident procedure.',/\bS[A-Z2-7]{55}\b/,/^(secret(seed)?|privatekey|seedphrase)$/],
 ['Possible transaction hash','Use a random event ID unrelated to the ledger.',/\b[a-f\d]{64}\b/i,/^(tx(hash|id)|transaction(hash|id))$/],
 ['Payment memo','Drop memo fields before sending the event.',null,/^(payment)?memo(text|id|hash)?$/],
 ['Payment amount','Report an aggregate count instead of exact amounts.',null,/^(payment|send|source|destination)?amount$/],
 ['Customer identifier','Omit direct identifiers and email addresses.',/[^\s@]{1,64}@[^\s@]{1,255}\.[a-z]{2,}/i,/^(email|userid|customerid|phone)$/],
 ['Sensitive URL parameter','Strip queries and fragments before tracking page views.',/[?&#](?:token|key|session|memo|wallet|access_token|customer_id|amount|email|address|tx_hash)=./i,null]
];
const {StrKey}=require('@stellar/stellar-sdk/base');
const {variants,destination}=require('./markers');
const checks={G:'isValidEd25519PublicKey',C:'isValidContract',M:'isValidMed25519PublicKey',S:'isValidEd25519SecretSeed'};
const labels={G:'Account',C:'Contract',M:'Muxed account',S:'Secret seed'};
const fields=new Set('given_name first_name last_name family_name bank_account_number bank_number bank_account_type bank_branch_number mobile_number email_address id_number tax_id photo_id_front photo_id_back birth_date'.split(' '));
const pathNames=new Set([...fields,...'line request url headers params queryString value postData text body payload event properties details data memo wallet address amount'.split(' ')]);
function scan(input,{id,own}={}){
 const needles=id?variants(id):[];
 const har=input?.log && Object.hasOwn(input.log,'entries');
 if(har&&!Array.isArray(input.log.entries))throw Error();
 const events=har?input.log.entries:Array.isArray(input)?input:[input];
 if(events.length>5000||!events.length)throw Error();
 const findings=[];
 events.forEach((event,i)=>{
  if(!event||typeof event!=='object'||Array.isArray(event)||!Object.keys(event).length)throw Error();
  const root=har?event.request:event;
  if(har&&(!root?.url||typeof root.url!=='string'))throw Error();
  const dest=destination(root.url,own);
  const seen=new Map();
  function add(name,fix,path,kind='Pattern',encoding=''){
   if(!seen.has(name))seen.set(name,{event:i+1,name,fix,path,kind,encoding,destination:dest});
  }
  function inspect(key,s,path){
   const norm=key.toLowerCase().replace(/[-_. ]/g,'');
   for(const [name,fix,re,field] of rules){
    if(field?.test(norm)||re?.test(s))add(name,fix,path);
   }
   if(fields.has(key.toLowerCase()))add('SEP customer field','Exclude customer records from diagnostics.',path);
   for(const match of s.matchAll(/\b(?:[GCS][A-Z2-7]{55}|M[A-Z2-7]{68})\b/g)){
    const code=match[0][0];
    if(StrKey[checks[code]](match[0])){
     const item=seen.get(code==='S'?'Possible secret':'Account or contract');
     item.kind=labels[code]+' · valid checksum';item.path=path;
    }
   }
  }
  function visit(v,k,path,depth){
   if(depth>60)throw Error();
   if(v==null||v==='')return;
   if(typeof v==='object'){
    inspect(k,'',path);
    if(typeof v.name==='string'&&typeof v.value==='string'&&v.value)inspect(v.name,v.value,path+'.value');
    Object.entries(v).forEach(([key,x],n)=>{
     const part=Array.isArray(v)?'['+n+']':pathNames.has(key)?'.'+key:'.field['+(n+1)+']';
     visit(x,key,path+part,depth+1);
    });
    return;
   }
   const raw=String(v);
   let s=raw;
   try{s=decodeURIComponent(raw)}catch{}
   for(const [field,enc,needle] of needles){
    if(raw.includes(needle)||s.includes(needle))
      add('Test value · '+field,'Remove this test field from the outgoing record.',path,'Exact match',raw.includes(needle)?enc:'URL + '+enc);
   }
   inspect(k,s,path);
   if(k==='line'){
    for(const hit of s.matchAll(/(?:^|[\s,;])([a-zA-Z_][a-zA-Z_0-9.-]{0,60})\s*[:=]\s*([^,;\s]+)/g))inspect(hit[1],hit[2],path);
   }
   if(/^\s*[\[{]/.test(s)){
    let obj;try{obj=JSON.parse(raw)}catch{try{obj=JSON.parse(s)}catch{return}}
    visit(obj,'',path+'.json',depth+1);
   }else if(raw.includes('=')){
    for(const [key,val] of new URLSearchParams(raw.split('?').pop()))if(val)inspect(key,val,path+'.param');
   }
  }
  visit(root,'',har?'$.request':'$',0);
  for(const f of seen.values())findings.push({...f,guidance:explain(f)});
 });
 return {events:events.length,flagged:new Set(findings.map(f=>f.event)).size,findings,nextSteps:plan(findings)};
}
module.exports=scan;
