import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('output check resolves encoded anchors and rejects broken links and private paths',t=>{
 const cwd=mkdtempSync(join(tmpdir(),'book-output-'));
 t.after(()=>rmSync(cwd,{recursive:true,force:true}));
 const script=fileURLToPath(new URL('../scripts/check-output.mjs',import.meta.url));
 const check=()=>spawnSync(process.execPath,[script],{cwd,encoding:'utf8'});
 for(const [prefix,count] of [['book/ch',20],['patterns/p',15]]){
  for(let n=1;n<=count;n++){
   const dir=join(cwd,'dist',prefix+String(n).padStart(2,'0'));
   mkdirSync(dir,{recursive:true});
   writeFileSync(join(dir,'index.html'),'<section id="책&amp;글"></section>');
  }
 }
 const home=join(cwd,'dist/index.html');
 writeFileSync(home,'<a href="/book/ch01/#%EC%B1%85&amp;글">읽기</a>');
 const valid=check();
 assert.equal(valid.status,0,valid.stderr);
 writeFileSync(home,'<a href="/book/ch01/#absent">1</a><a href="/missing/">2</a>STATUS.md');
 const invalid=check();
 assert.equal(invalid.status,1);
 assert.match(invalid.stderr,/Missing anchor .*#absent/);
 assert.match(invalid.stderr,/Missing target .*missing/);
 assert.match(invalid.stderr,/Internal material leaked/);
});
