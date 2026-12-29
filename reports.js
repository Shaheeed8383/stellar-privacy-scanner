'use strict';
function priority(f) {
 if(f.name==='Possible secret')return 'Critical';
 if(f.kind==='Exact match'||f.name==='SEP customer field'||f.name==='Customer identifier')return 'High';
 return 'Review';
}
function sarif(report){
 const results=report.findings.map(f=>({
  ruleId:'stellar/'+f.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),
  level:priority(f)==='Review'?'warning':'error',
  message:{text:[f.name,'Record '+f.event,f.path,f.destination,f.encoding,f.guidance?.change||f.fix,f.guidance?.verify].filter(Boolean).join(' | ')},
  locations:[{logicalLocations:[{name:'Record '+f.event,fullyQualifiedName:'record['+f.event+']'+f.path}]}]
 }));
 return {version:'2.1.0',runs:[{tool:{driver:{name:'Stellar Leak Check',version:'0.5.0'}},results}]};
}
// Reconstruct a minimal event instead of guessing which arbitrary keys are safe.
const allowed=new Set(['withdraw_started','withdraw_finished','login_completed','profile_saved',
 'transfer_started','transfer_completed','checkout_opened','invoice_paid','wallet_connected','payment_completed']);
function minimal(events){
 if(!Array.isArray(events))events=[events];
 return events.map(row=>({event:allowed.has(row.event)?row.event:'activity'}));
}
module.exports={priority,sarif,minimal};
