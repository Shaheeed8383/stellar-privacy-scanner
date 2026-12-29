const fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const js=require('esbuild').buildSync({
 stdin:{contents:read('browser.js')+'\n'+read('ui.js'),resolveDir:__dirname},
 platform:'browser',bundle:true,minify:true,write:false,legalComments:'inline'
}).outputFiles[0].text;
fs.writeFileSync('index.html',read('template.html').replace('/*ENGINE*/',()=>js.replace(/<\/script/gi,'<\\/script')));
// The remote demo serves only these fictional results. It needs no Stellar SDK at runtime.
fs.writeFileSync('mcp/demo-results.mjs','export default '+JSON.stringify(require('./demo-results'),null,2)+';\n');
