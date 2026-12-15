// Offline parser + Smart Review replay of development-only diagnostics.
// The source OCR text, line bounds and token aggregates come from the auditor.
// This is not a new scan, exact per-character evidence, or a performance benchmark.
// Usage: node scripts/replay-benchmark-dev.cjs <repo> <diag-dev-completo.json> <result.json>
const fs=require('fs'),path=require('path');
const root=process.argv[2],input=process.argv[3],out=process.argv[4];
const harness=fs.readFileSync(path.join(root,'tests/regression.cjs'),'utf8').split('function suite(a,check)')[0];
const extra=['evidence.js','review.js'].map(n=>fs.readFileSync(path.join(root,'vendor/ppocr',n),'utf8')).join('\n');
const instrumented=harness.replace('+scripts[1]+"\\nreturn {','+scripts[1]+"\\n"+extra+"\\nreturn {review:BillocateReview,evidence:BillocateEvidence,');
const api=()=>new Function('require','__dirname','extra',instrumented+'\nreturn api;')(require,path.join(root,'tests'),extra);
const report=JSON.parse(fs.readFileSync(input));
if(!Array.isArray(report.results)||report.results.length!==60||new Set(report.results.map(r=>r.id)).size!==60||report.results.some(r=>!/^DEV-\d{3}$/.test(r.id)))throw Error('Expected the frozen 60 development-only records');
report.source_commit=report.commit;delete report.commit;report.mode='cached OCR replay; approximate token aggregates, not new scan';
const find=(n,arr)=>{if(n?.attrs?.id?.startsWith('smart-')&&n.attrs['data-state'])arr.push({id:n.attrs.id,state:n.attrs['data-state'],label:n.children[0].textContent,value:n.children[1].textContent});for(const c of n?.children||[])if(typeof c==='object')find(c,arr)};
for (const row of report.results){
 const a=api(),raw=row.raw,map=Array.from(raw,()=>null); 
 // Replay from original line and token aggregates; not raw character-level maps.
 function apply(r){if(!r?.box||r.minConf==null)return;const [x0,y0,x1,y1]=r.box;for(let i=r.start;i<r.end;i++)if(!/\s/.test(raw[i]))map[i]={photoIndex:r.photo??0,x0,y0,x1,y1,conf:r.meanConf,minConf:r.minConf}}
 for(const l of row.ocr_lines||row.lines||[])apply(l);
 const walk=x=>{if(!x||typeof x!=='object')return;if(Array.isArray(x))x.forEach(walk);else{if(x.token)apply(x.token);if(x.tokens)x.tokens.forEach(apply);Object.values(x).forEach(walk)}};
 walk(row.parser);
 a.evidence.save({text:raw,map,photos:[]});a.review.markScan();a.$('raw').value=raw;
 row.parsed=a.parseReceipt(raw);a.importText();
 row.smart=[];find(a.$('smartReview'),row.smart);
 row.pending=a.review.pendingCount();row.app={items:a.state.items,fees:a.state.fees};
 row.source_seconds=row.seconds;delete row.seconds;delete row.commit;
 a.state.items.forEach(it=>it.assigned=[a.state.people[0].id]);a.$('reviewed').checked=true;a.render();
 row.exportable_without_individual_confirmations=!a.$('copy').disabled;
}
fs.writeFileSync(out,JSON.stringify(report));
