'use strict';
const scan=require('./engine');
const {markers,parseInput}=require('./sdk');
module.exports=scan;
if(require.main===module){
 try{
  const args=process.argv.slice(2);
  const asSarif=args[0]==='--sarif';
  if(asSarif)args.shift();
  const [file,id,own]=args;
  if(file==='--generate'){
   const run=id??require('node:crypto').randomBytes(6).toString('hex');
   console.log(JSON.stringify({run,fields:markers(run)},null,2));
  }else{
   const {data}=parseInput(require('node:fs').readFileSync(file,'utf8'),/\.(log|txt)$/i.test(file)?'text':/\.(jsonl|ndjson)$/i.test(file)?'jsonl':'json');
   const result=scan(data,{id,own});
   console.log(JSON.stringify(asSarif?require('./reports').sarif(result):result,null,2));process.exitCode=result.flagged?1:0;
  }
 }catch{console.error('Expected JSON, HAR or .log/.txt and optional 12-digit lowercase hex run ID.');process.exitCode=2}
}
