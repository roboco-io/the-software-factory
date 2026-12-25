import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {parse} from 'parse5';
const root=resolve('dist');
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
const pages=files(root).filter(f=>f.endsWith('.html')),errors=[];
const documents=new Map();
for(const file of pages){
 const html=readFileSync(file,'utf8'),ids=new Set(),links=[];
 if(/\/Users\/|research\/claims|planning\/reviews|STATUS\.md/.test(html))errors.push(`Internal material leaked: ${file}`);
 const stack=[parse(html)];
 while(stack.length){
  const node=stack.pop();
  for(const attr of node.attrs??[]){
   if(attr.name==='id')ids.add(attr.value);
   if(node.tagName==='a'&&attr.name==='href')links.push(attr.value);
  }
  for(const child of node.childNodes??[])stack.push(child);
 }
 documents.set(file,{ids,links});
}
for(const [file,{links}] of documents){
 for(const href of links){
  if(!href||/^(https?:|mailto:|tel:|javascript:)/.test(href))continue;
  const url=new URL(href,'https://book.test/'+file.slice(root.length+1).replace(/index\.html$/,''));
  const target=join(root,decodeURIComponent(url.pathname),url.pathname.endsWith('/')?'index.html':'');
  if(!existsSync(target)){errors.push(`Missing target ${file}: ${href}`);continue;}
  if(url.hash&&target.endsWith('.html')){
   const id=decodeURIComponent(url.hash.slice(1));
   if(!documents.get(target)?.ids.has(id))errors.push(`Missing anchor ${file}: ${href}`);
  }
 }
}
for(let n=1;n<=20;n++)if(!existsSync(join(root,`book/ch${String(n).padStart(2,'0')}/index.html`)))errors.push(`Missing chapter ${n}`);
for(let n=1;n<=15;n++)if(!existsSync(join(root,`patterns/p${String(n).padStart(2,'0')}/index.html`)))errors.push(`Missing pattern ${n}`);
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`PASS: ${pages.length} public HTML pages; local links and anchors; no internal review paths.`);
