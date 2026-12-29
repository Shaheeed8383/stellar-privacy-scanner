'use strict';
// Synthetic labels only. No credentials, network requests or wallet generation.
function markers(id){
 if(!/^[a-f0-9]{12}$/.test(id))throw Error('Expected a 12-character lowercase hex run ID');
 return {given_name:'Demo-'+id,email_address:'test+'+id+'@example.invalid',
  bank_account_number:'TESTBANK-'+id,memo:'memo-'+id};
}
function variants(id){
 return Object.entries(markers(id)).flatMap(([field,s])=>[
  [field,'plain',s],[field,'base64',btoa(s)],[field,'hex',Array.from(s,c=>c.charCodeAt(0).toString(16)).join('')]
 ]);
}
function destination(url,own){
 if(!url)return 'Unspecified';
 try{
  const host=new URL(url).hostname;
  if(!host)return 'Unspecified';
  if(own && host===own.trim().toLowerCase())return 'Own host';
  if(['horizon.stellar.org','horizon-testnet.stellar.org','soroban-testnet.stellar.org'].includes(host))return 'Stellar endpoint';
  return own?'Other host':'Unclassified host';
 }catch{return 'Unspecified'}
}
function records(raw,format='json'){
 if(!raw.trim()||raw.length>2000000)throw Error();
 if(format==='text')return raw.split(/\r?\n/).filter(x=>x.trim()).map(line=>({line}));
 if(format!=='json')throw Error();
 return JSON.parse(raw);
}
module.exports={markers,variants,destination,records};
