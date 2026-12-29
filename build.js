const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
fs.writeFileSync('index.html',read('template.html').replace('/*ENGINE*/',()=>read('scan.js')).replace('/*DEMO*/',read('demo.json')).replace('/*CLEAN*/',read('clean.json')));
