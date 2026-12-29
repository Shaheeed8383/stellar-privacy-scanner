'use strict';
// Regression fixtures, not a prevalence or real-world accuracy estimate.
const id='010203040506';
const values={given_name:'Demo-010203040506',bank_account_number:'TESTBANK-010203040506',
 email_address:'test+010203040506@example.invalid',memo:'memo-010203040506'};
const cases=[];
const wrappers=[
 x=>({payload:x}),x=>({properties:{details:[x]}}),
 x=>({log:{entries:[{request:{url:'https://metrics.example.org/',postData:{text:x}}}]}}),
 x=>({data:JSON.stringify({note:x})})
];
for(const [field,value] of Object.entries(values)){
 const forms=[value,Buffer.from(value).toString('base64'),Buffer.from(value).toString('hex'),
 Array.from(Buffer.from(value),b=>'%'+b.toString(16)).join('')];
 for(const form of forms)for(const wrap of wrappers)cases.push({field,input:wrap(form)});
}
for(const wrap of wrappers)for(const safe of ['complete','cancelled','USD','TESTBANK-aaaaaaaaaaaa',
 'memo-000000000000','Demo-999999999999','Y2xlYW4=','ABC123','120.00'])cases.push({input:wrap(safe)});
function measure(scan){
 let hits=0,exact=0,falseAlerts=0;
 for(const {input,field} of cases){
  const r=scan(input,{id});
  if(field){
   if(r.flagged)hits++;
   if(r.findings.some(f=>f.name==='Test value · '+field))exact++;
  }else if(r.flagged)falseAlerts++;
 }
 return {hits,exact,falseAlerts};
}
if(require.main===module)console.log(measure(require(process.argv[2]||'./scan')));
module.exports={cases,measure};
