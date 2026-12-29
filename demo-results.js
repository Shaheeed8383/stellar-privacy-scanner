const sdk=require('./sdk');
const {example,flows}=require('./scenarios');
const id='012345abcdef';
const results={};
for(const flow of Object.keys(flows)){
 const data=example(flow,id);
 const before=sdk.checkPrivacy(data,{id});
 const after=sdk.reducedCopy(data,{id});
 results[flow]={flow,records:before.events,flagged:before.flagged,findings:before.findings,
  after:{findings:after.report.findings.length,removedFields:after.dropped},nextSteps:before.nextSteps};
}
module.exports=results;
