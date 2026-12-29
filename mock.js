// Offline event examples. No real anchor or protocol calls.
const {example}=require('./scenarios');
const {minimal}=require('./reports');
const [, ,mode='leaky',flow='withdrawal']=process.argv;
if(!['leaky','clean'].includes(mode))process.exit(2);
const events=example(flow,'012345abcdef');
console.log(JSON.stringify(mode==='clean'?minimal(events):events,null,2));
