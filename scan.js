'use strict';
const scan=require('./engine');
const {markers,records}=require('./markers');
module.exports=scan;
if(require.main===module){
 try{
  const [file,id,own]=process.argv.slice(2);
  if(file==='--generate'){
   const run=id??require('node:crypto').randomBytes(6).toString('hex');
   console.log(JSON.stringify({run,fields:markers(run)},null,2));
  }else{
   const data=records(require('node:fs').readFileSync(file,'utf8'),/\.(log|txt)$/i.test(file)?'text':'json');
   const result=scan(data,{id,own});
   console.log(JSON.stringify(result,null,2));process.exitCode=result.flagged?1:0;
  }
 }catch{console.error('Expected JSON, HAR or .log/.txt and optional 12-digit lowercase hex run ID.');process.exitCode=2}
}
