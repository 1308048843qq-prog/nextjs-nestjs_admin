const fs = require('fs');
const p = 'C:/Users/13080/AppData/Local/Temp/claude/F--Code-Work-nextjs-admin/67b10c06-144b-43e5-9661-458c0e5c5c29/tasks/war5yxsz5.output';
let raw = fs.readFileSync(p, 'utf8');
let wrapper;
try { wrapper = JSON.parse(raw); }
catch(e) {
  const s = raw.indexOf('{'); const en = raw.lastIndexOf('}');
  wrapper = JSON.parse(raw.slice(s, en+1));
}
const data = wrapper.result || wrapper;
const order = {critical:0, high:1, medium:2, low:3};
function row(f, i){
  return `\n[${i}] (${f.severity}/${f.category}) <${f.dimension}>\n  TITLE: ${f.title}\n  @ ${f.file}:${f.line}\n  WHAT: ${(f.description||'').replace(/\s+/g,' ').slice(0,420)}\n  FIX: ${(f.suggestedFix||'').replace(/\s+/g,' ').slice(0,300)}`;
}
const c = (data.confirmed||[]).slice().sort((a,b)=>order[a.severity]-order[b.severity]);
console.log('=== SUMMARY ===');
console.log(JSON.stringify(data.summary));
console.log('\n=== CONFIRMED ('+c.length+') ===');
c.forEach((f,i)=>console.log(row(f,i)));
const ct = data.contested||[];
console.log('\n=== CONTESTED ('+ct.length+') ===');
ct.forEach((f,i)=>console.log(row(f,i)));
const rj = data.rejected||[];
console.log('\n=== REJECTED ('+rj.length+') ===');
rj.forEach((f,i)=>console.log(`\n[${i}] <${f.dimension}> ${f.title} :: ${(f.reason||'').replace(/\s+/g,' ').slice(0,160)}`));
