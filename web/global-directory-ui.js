(function(){
'use strict';
const D=window.UniMatchGlobal,G=window.UniMatchGeo;
D.configure(window.UniMatchDirectory,window.UniMatchCountries);
for(const ct of window.UniMatchCountries)if(!Array.from($('country').options).some(x=>x.value===ct))$('country').append(option(ct,ct));
let ticket=0,timer,priorKey='',current=null;
const root=$('global-directory');
const official=(r,term)=>{let domain='';try{domain=new URL(r.website).hostname}catch{}return 'https://www.google.com/search?q='+encodeURIComponent(r.name+' '+term+(domain?' site:'+domain:' '+r.country+' official website'))};
function registryCard(r){
 const c=el('article','card'),h=el('div','cardface'),info=el('div');info.append(el('strong','',r.name),el('div','mini',[r.city,r.country].filter(Boolean).join(' · ')));h.append(el('div','logo','U'),info);c.append(h,el('div','rank',r.hasCourses?'Course profiles available':'Registry listing · tuition not checked'));
 const a=el('div','actions');a.append(button('View profile →',()=>openRegistry(r),'primary small'));if(r.website)a.append(link('Official website',r.website,'small'));if(r.source)a.append(link('Registry source',r.source,'tiny'));c.append(a);return c
}
function openRegistry(r){if(r.id!==null&&r.id!==undefined){openUni(r.id);return}screen('detail',r)}
function renderRegistry(r){const box=$('detail');box.replaceChildren(button('← All universities',()=>screen('home'),'small ghost'));const h=el('div','profilehead'),l=el('div');l.append(el('div','eyebrow','Live registry profile'),el('h1','',r.name),el('p','muted',[r.city,r.country].filter(Boolean).join(' · ')));h.append(l);if(r.website)h.append(link('Official university website ↗',r.website,'primary official'));box.append(h);
 const evidence=el('div','panel');evidence.append(el('h3','','What is confirmed?'),el('p','','The Research Organization Registry lists this active education organization. Accreditation, degree-awarding status, exact programme availability, fees, scholarships and rankings are not verified by UniMatch.'),link('View registry record',r.source));box.append(evidence);
 for(const [title,term] of [['Find programmes','degree programmes course catalogue'],['Tuition fees','international student tuition fees'],['Entry requirements','international admissions entry requirements'],['Scholarships','international scholarships funding']])box.append(generalPanel(title,'Research on the institution’s official website. No value has been invented.',official(r,term),'Find official information ↗'));
 box.append(button('Plan application in '+r.country,()=>window.openRoadmap(r.country),'primary'))
}
function show(q,c,page,token){if(token!==ticket)return;const status=$('global-status'),grid=$('global-cards'),nav=$('global-pager');status.textContent='Searching the international education registry…';grid.replaceChildren();nav.replaceChildren();D.lookup(q,c,page).then(res=>{if(token!==ticket)return;current=res;if(!res.ok){status.textContent=res.error+'. The existing directory above is still available.';nav.append(button('Try again',()=>show(q,c,page,token),'small'));return}const localIds=new Set(search(q,c,false,false).map(x=>x.id)),extra=res.rows.filter(r=>r.id===null||!localIds.has(r.id));status.textContent=extra.length+' additional institution/location match'+(extra.length===1?'':'es')+' on this registry page · '+res.total.toLocaleString()+' registry results before deduplication. Programme and fee information is separate.';for(const r of extra)grid.append(registryCard(r));if(!extra.length)grid.append(el('div','empty','No additional institutions on this page. Try another name or browse the next page.'));if(page>1)nav.append(button('← Previous registry page',()=>show(q,c,page-1,++ticket),'small'));if(res.more)nav.append(button('Next registry page →',()=>show(q,c,page+1,++ticket),'small'));})}
function schedule(){const q=$('q').value.trim(),c=$('country').value,enabled=listMode!=='saved'&&!checked&&(q.length>=2||!!c);root.hidden=!enabled;$('global-jump').hidden=!enabled;const k=enabled?q+'|'+c:'';if(k===priorKey)return;priorKey=k;clearTimeout(timer);const token=++ticket;if(!enabled)return;$('global-cards').replaceChildren();$('global-pager').replaceChildren();$('global-status').textContent='Searching beyond the existing catalogue…';timer=setTimeout(()=>show(q,c,1,token),450)}
function browse(q='',c=''){listMode='all';checked=false;offset=0;$('q').value=q;$('country').value=c;screen('home')}
window.UniMatchGlobalUI={schedule,openRegistry,renderRegistry,registryCard,browse};
$('global-source').href=D.source;$('global-jump').onclick=()=>root.scrollIntoView({behavior:'smooth',block:'start'});
renderHome();
})();
