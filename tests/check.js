const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
let scripts=0,links=0;
for(const name of [...fs.readdirSync('.'), 'smart-list/index.html']) {
 if(name.endsWith('.js')){new vm.Script(fs.readFileSync(name,'utf8'),{filename:name});scripts++;}
 if(!name.endsWith('.html'))continue;
 const html=fs.readFileSync(name,'utf8');
 for(const match of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
  if(/application\/ld\+json/.test(match[1])){JSON.parse(match[2]);continue;}
  if(!/\bsrc=/.test(match[1])&&match[2].trim()){new vm.Script(match[2],{filename:name});scripts++;}
 }
 for(const match of html.matchAll(/(?:src|href)="([^"#?]+)(?:[?#][^"]*)?"/g)){
  const url=match[1];if(/^(https?:|tel:|data:|mailto:|\$)/.test(url)||url.includes('${'))continue;
  if(!fs.existsSync(path.resolve(url.startsWith('/')?'.':path.dirname(name),url.replace(/^\//,''))))throw new Error(`${name}: missing local asset ${url}`);links++;
 }
}
console.log(`PASS: ${scripts} JavaScript blocks parsed; ${links} local asset/link references exist.`);
