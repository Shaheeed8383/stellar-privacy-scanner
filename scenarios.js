const {markers}=require('./markers');
const flows={
 withdrawal:['withdraw_started','withdraw_finished','bank_account_number','memo'],
 onboarding:['login_completed','profile_saved','email_address','given_name'],
 transfer:['transfer_started','transfer_completed','memo','bank_account_number']
};
function example(flow,id){
 const [start,finish,first,last]=flows[flow];
 const values=markers(id);
 return [
  {event:'checkout_opened'},
  {event:start,url:'https://analytics.example.org/track',properties:{details:values[first]}},
  {event:finish,url:'https://checkout.example.org/log',payload:btoa(values[last])}
 ];
}
module.exports={example,flows};
