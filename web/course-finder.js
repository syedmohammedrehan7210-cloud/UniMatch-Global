(function(g){
'use strict';
const norm=s=>String(s??'').normalize('NFKD').toLowerCase().replace(/['’‘]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const T=g.UniMatchSubjects||(typeof require==='function'?(require('./subject-taxonomy.js'),g.UniMatchSubjects):null);
const subjects=T.groups;
const FX=g.UniMatchFX||(typeof require==='function'?(require('./currency.js'),g.UniMatchFX):null);
const G=g.UniMatchGeo||(typeof require==='function'?(require('./geo-engine.js'),g.UniMatchGeo):null);
const feeKnown=p=>Boolean(p.evidence?.fee&&p.fee!==null&&p.fee!==''&&Number.isFinite(Number(p.fee)));
const total=p=>feeKnown(p)&&p.evidence?.years&&Number(p.years)>0?Number(p.fee)*Number(p.years):null;
const category=(p,s)=>T.match(p.course,s);
function filter(rows,f,saved=new Set()){
 const q=norm(f.query).replace(/\bai\b/g,'artificial intelligence').replace(/\bcs\b/g,'computer science').replace(/\buk\b/g,'united kingdom');const tokens=q.split(' ').filter(Boolean);
 let out=rows.filter(p=>category(p,f.subject)&&G.locationMatches(p,f)&&(!f.verified||feeKnown(p))&&(!f.saved||saved.has(p.key))&&(!tokens.length||tokens.every(t=>norm(p.course+' '+p.university+' '+p.country+' '+(p.city||'')+' '+(p.code||'')+' '+(p.aliases||[]).join(' ')).includes(t))));
 if(f.currency&&(!f.convertBudget||f.budget===''||f.budget===undefined))out=out.filter(p=>p.currency===f.currency);
 if(f.duration)out=out.filter(p=>p.evidence?.years&&Number(p.years)===Number(f.duration));
 if(f.budget!==''&&f.budget!==undefined){const cap=Number(f.budget);if(Number.isFinite(cap)&&cap>=0){out=out.filter(p=>{const v=f.basis==='total'?total(p):feeKnown(p)?Number(p.fee):null;const converted=f.convertBudget&&f.currency?FX.convert(v,p.currency,f.currency):v;return converted!==null&&converted<=cap&&(!f.currency||p.currency===f.currency||f.convertBudget)})}}
 if(f.sort==='az')out.sort((a,b)=>a.course.localeCompare(b.course)||a.university.localeCompare(b.university));
 else if(f.sort==='fee')out.sort((a,b)=>String(a.currency).localeCompare(String(b.currency))||(feeKnown(a)?Number(a.fee):Infinity)-(feeKnown(b)?Number(b.fee):Infinity)||a.course.localeCompare(b.course));
 else out.sort((a,b)=>Number(!!b.live)-Number(!!a.live)||Number(feeKnown(b))-Number(feeKnown(a))||a.course.localeCompare(b.course));
 return out;
}
g.CourseFinder={norm,subjects,taxonomy:T,feeKnown,total,category,filter};
})(typeof window!=='undefined'?window:globalThis);
