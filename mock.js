// Offline illustration only. No real anchor or protocol calls.
const {markers}=require('./markers');
const id='012345abcdef';
const customer=markers(id);
const output=[{event:'withdraw_started'}, {event:'withdraw_finished'}];
if(process.argv[2]==='leaky'){
 output[0].properties={details:customer.bank_account_number};
 output[1].payload=btoa(customer.memo);
}
console.log(JSON.stringify(output));
