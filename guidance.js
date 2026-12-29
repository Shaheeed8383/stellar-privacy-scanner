'use strict';
// Keep advice independent of submitted values, field names and hostnames.
const advice={
 'Possible secret':[
  'A credential could give someone access to an account.',
  'Stop sending this field. If it was a real credential, restrict access to stored copies and contact your security owner immediately. Follow the issuer’s recovery or rotation procedure.',
  'Use only a dummy value when retesting. A clean scan cannot revoke an exposed key.'],
 'Account or contract':[
  'A public address can link customer activity across sessions.',
  'Keep required addresses in the transaction. Omit them from analytics and use a separate random event ID if correlation is needed.',
  'Confirm the payment still works and the analytics export contains no address.'],
 'Possible transaction hash':[
  'A ledger reference can connect an analytics session to a public payment.',
  'Use a separate event ID for analytics. Keep transaction references in the payment system.',
  'Check both the event body and page URL for ledger references.'],
 'Payment amount':[
  'Exact amounts can identify a particular payment.',
  'Track completion status or an aggregate count instead of sending the amount to analytics.',
  'Run two different test amounts. Confirm both produce the same analytics fields.'],
 'Sensitive URL parameter':[
  'Page trackers may capture query strings and fragments.',
  'Send a fixed route name to analytics. Exclude query strings, fragments and customer-specific path segments.',
  'Repeat the test with a fictional parameter and inspect the recorded page view.'],
 'Payment memo':[
  'A memo can contain an invoice number or customer reference.',
  'Keep any required routing memo on the payment. Exclude it from event properties and diagnostic logs.',
  'Retry with a synthetic memo. Confirm the payment receives it and analytics does not.'],
 'Customer identifier':[
  'A name, email or ID can identify the person behind a payment.',
  'Send only a completion event. Exclude contact fields and customer profiles from analytics and logs.',
  'Repeat with a different fictional customer and check the event does not identify them.'],
 'SEP customer field':[
  'Customer verification data may have been copied into diagnostics.',
  'Keep required fields in the authorized customer flow. Log the step and outcome instead of the request body.',
  'Complete a mock verification and review both success and error logs.'],
 'Bank details':[
  'A bank identifier can link an account to a withdrawal.',
  'Keep bank details in the required payment request. Build analytics from the event name and status only.',
  'Run another mock withdrawal and check both analytics and logs for the bank marker.']
};
const planted={bank_account_number:'Bank details',memo:'Payment memo',email_address:'Customer identifier',given_name:'Customer identifier'};
function explain(f){
 const key=planted[f.name.split(' · ')[1]]||f.name;
 const [why,change,verify]=advice[key]||['Review the destination.',f.fix,'Repeat the same test.'];
 return {why,change,verify};
}
function plan(findings){
 if(!findings.length)return [
  'Confirm the expected events were captured. Check custom fields manually.',
  'Test a failure or cancellation as well as the successful flow.',
  'Keep a synthetic example in automated tests so you catch future changes.'
 ];
 const secret=findings.find(f=>f.name==='Possible secret');
 if(secret)return [
  'Review record '+secret.event+' first. Stop logging potential credentials.',
  'If real, restrict access and start your incident response immediately. Never share the value.',
  'Verify recovery separately, then repeat the flow with fake credentials.'
 ];
 const first=findings.find(f=>f.kind==='Exact match')||findings.find(f=>['SEP customer field','Customer identifier'].includes(f.name))||findings[0];
 return [
  'Start with record '+first.event+'. Confirm which service actually needs this field.',
  first.guidance.change,
  'Repeat the same test and scan a fresh export. Check that the expected events still arrive.'
 ];
}
module.exports={explain,plan};
