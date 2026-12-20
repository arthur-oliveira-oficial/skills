import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const contracts = [
 ['engineering-gauntlet','verification-and-evidence',/committed actor/,/immutable content/,/forbidden effect/],
 ['frontend-engineering','browser-verification',/hidden controls/,/newer first/,/final input event/,/known violating/,/nested scroll region/],
 ['mobile-engineering','verification',/local write in flight/,/retry payload/,/transfer authorship/]
];
for (const [skill,ref,...checks] of contracts) test(skill+' routes to evidence checks',()=>{
 const read = path=>readFileSync(new URL('../'+skill+'/'+path,import.meta.url),'utf8');
 assert.ok(read('SKILL.md').includes('references/'+ref+'.md'));
 for(const pattern of checks) assert.match(read('references/'+ref+'.md'),pattern);
});

import {mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
test('the shipped gate rejects missing evidence and nested violations', t=>{
 const dir=mkdtempSync(join(tmpdir(),'gate-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'output.json');
 const cli=fileURLToPath(new URL('../frontend-engineering/scripts/check-a11y.mjs',import.meta.url));
 const sample={success:true,data:{axeVersion:'4.12.1',counts:{passes:2,incomplete:0,violations:0},incomplete:[],violations:[]}};
 function check(data,status,exit='0'){
  writeFileSync(file,typeof data==='string'?data:JSON.stringify(data));
  const result=spawnSync(process.execPath,[cli,file,exit],{encoding:'utf8'});
  assert.equal(result.status,status,result.stderr);
  assert.equal(result.stdout.trim(),['PASS','FAIL','NOT VERIFIED'][status]);
 }
 check(sample,0);
 check(sample,2,'1');
 for(const bad of ['{',{}, {...sample,success:false},{success:true,violations:[]}]) check(bad,2);
 sample.data.counts.violations=1;
 check(sample,2);
 const row={id:'focus',nodes:[{}],nodeCount:1,impact:'serious'};
 sample.data.violations.push(row);
 check(sample,1);
 row.impact='critical'; check(sample,1);
 row.impact='unexpected'; check(sample,2);
});

test('accessibility command propagates empty, incomplete and malformed evidence', t=>{
 const dir=mkdtempSync(join(tmpdir(),'aggregate-'));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 const file=join(dir,'report.json');
 const cli=fileURLToPath(new URL('../frontend-engineering/scripts/check-a11y.mjs',import.meta.url));
 const call=(passes,violations=[],incomplete=[],exit=0)=>{
  const counts={passes,violations:violations.length,incomplete:incomplete.length};
  writeFileSync(file,JSON.stringify({success:true,data:{axeVersion:'4.12.1',counts,violations,incomplete}}));
  const result=spawnSync(process.execPath,[cli,file,String(exit)],{encoding:'utf8'});
  assert.equal(result.stdout.trim(),['PASS','FAIL','NOT VERIFIED'][result.status]);
  return result.status;
 };
 const minor={id:'example',nodes:[{}],nodeCount:1,impact:'minor'};
 assert.equal(call(1),0);
 assert.equal(call(0),2);
 assert.equal(call(1,[],[minor]),2);
 assert.equal(call(1,[],[],1),2);
 assert.equal(call(1,[minor]),0);
 for(const impact of ['serious','critical'])assert.equal(call(1,[minor,{...minor,id:'other',impact}]),1);
 for(const bad of [null,42,[],false])assert.equal(call(1,[{...minor,nodes:[bad]}]),2);
});

for(const [skill,ref,ids,requirements] of [
 ['engineering-gauntlet','verification-and-evidence',['G7','G8'],['recursively inspect history','changing just the prefix, then just the suffix','Reject missing, substituted or duplicate reports']],
 ['frontend-engineering','browser-verification',['F9','F10','X2'],['Exercise list and detail independently','clear closed dialogs','terminate the entire browser process immediately','text bounds against clipping ancestors']],
 ['mobile-engineering','verification',['M7'],['terminate the whole app or browser','Reload alone cannot prove crash recovery','retaining the previous recoverable copy']]
])test(skill+' routes post-audit risks into the behavioral suite',()=>{
 const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
 const guide=read(skill+'/references/'+ref+'.md');
 for(const rule of requirements)assert.ok(guide.includes(rule),rule);
 const impact=JSON.parse(read('tests/skill-impact.json'));
 const routes=Object.values(impact[skill]).flatMap(section=>Object.entries(section)).filter(([key])=>key.split(' ').includes(ref));
 for(const id of ids){
  assert.ok(routes.some(([,cases])=>cases.split(' ').includes(id)),ref+' '+id);
  assert.ok(read('tests/skill-variations.md').includes('- '+id+'. '));
  assert.ok(read('tests/skill-expectations.md').includes('| '+id+' |'));
 }
});
