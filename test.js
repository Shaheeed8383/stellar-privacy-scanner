const test=require('node:test'),assert=require('node:assert/strict'),scan=require('./scan');
const {spawnSync}=require('node:child_process');
for(const [key,value,label] of [
 ['x','G'+'A'.repeat(55),'Account or contract'],
 ['x','M'+'A'.repeat(68),'Account or contract'],
 ['x','C'+'A'.repeat(55),'Account or contract'],
 ['x','S'+'A'.repeat(55),'Possible secret'],
 ['x','a'.repeat(64),'Possible transaction hash'],
 ['memo_text','invoice-11','Payment memo'],
 ['destinationAmount',0,'Payment amount'],
 ['x','alice%40example.org','Customer identifier'],
 ['url','https://example.org/?token=demo','Sensitive URL parameter']
])test(key+' detects '+label,()=>assert.equal(scan({nested:{[key]:value}}).findings[0].name,label));
test('demo omits values and groups findings',()=>{
 const r=scan(require('./demo.json'));
 assert.deepEqual([r.events,r.flagged,r.findings.length],[3,2,3]);
 assert.doesNotMatch(JSON.stringify(r),/AAAA|demo-42|12\.50/);
});
test('HAR checks outgoing data and ignores responses',()=>{
 const record={request:{url:'https://example.org',postData:{text:'{"memo":"demo"}'},queryString:[{name:'amount',value:'14'}]},response:{secret:'demo'}};
 assert.deepEqual(scan({log:{entries:[record]}}).findings.map(f=>f.name),['Payment memo','Payment amount']);
});
test('duplicate memo counted once',()=>assert.equal(scan({memo:'a',details:{memo:'b'}}).findings.length,1));
test('malformed inputs rejected',()=>{for(const x of [null,{},[],[true],{log:{entries:null}},{log:{entries:[{}]}}])assert.throws(()=>scan(x))});
for(const [file,status] of [['clean.json',0],['demo.json',1],['scan.js',2]])test('CLI '+file,()=>assert.equal(spawnSync(process.execPath,['scan.js',file]).status,status));
