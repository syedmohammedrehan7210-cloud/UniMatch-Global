/* Live international discovery, independent of the researched course catalogue.
 * ROR describes research organizations, not national accreditation or degree awards.
 */
(function(g){
'use strict';
const G=g.UniMatchGeo,N=s=>G.norm(String(s??'').replace(/['’‘]/g,'')),cache=new Map();
let local=[],countries=[],names=new Map();
const safeURL=value=>{try{const u=new URL(value);return /^https?:$/.test(u.protocol)?u.href:''}catch{return ''}};
const key=(name,country)=>N(name)+'|'+(G.iso(country)||N(country));
function configure(records,cs){local=records;countries=cs;names=new Map();for(const r of records)for(const n of [r.name,r.alt,...(r.aliases||[])].filter(Boolean)){const k=key(n,r.country),rs=names.get(k)||[];rs.push(r);names.set(k,rs)}}
function aliases(r){return [r.name,r.alt,...(r.aliases||[])].filter(Boolean).map(N)}
function matchLocal(q,country=''){const s=N(q);if(!s)return [];return local.filter(r=>(!country||key('',country)===key('',r.country))&&aliases(r).some(n=>n===s||n.startsWith(s+' ')||n.endsWith(' '+s)||n.includes(' '+s+' '))).sort((a,b)=>Number(aliases(b).includes(s))-Number(aliases(a).includes(s))||a.name.length-b.name.length)}
function queryURL(q,country,page=1){const cc=G.iso(country);if(country&&!cc)throw Error('Unsupported country code');const params=new URLSearchParams({filter:'types:education'+(cc?',locations.geonames_details.country_code:'+cc:''),page:String(page)});if(q.trim())params.set('query',q.trim().slice(0,160));else if(cc)params.set('query.advanced','locations.geonames_details.country_code:'+cc);else throw Error('Specify a name or country');return 'https://api.ror.org/v2/organizations?'+params}
function mapItems(items,country=''){
 const out=[];for(const item of items||[]){
  if(item.status!=='active'||!item.types?.includes('education')||!/^https:\/\/ror\.org\/[a-z0-9]+$/.test(item.id||''))continue;
  const display=item.names?.find(x=>x.types?.includes('ror_display'))?.value||item.names?.find(x=>x.types?.includes('label'))?.value||item.names?.[0]?.value;
  if(!display)continue;const as=(item.names||[]).filter(n=>!n.types?.includes('acronym')).map(n=>n.value).filter(Boolean);
  const website=safeURL(item.links?.find(x=>x.type==='website')?.value);
  for(const l of item.locations||[]){const z=l.geonames_details||{},cc=z.country_code;if(!cc)continue;if(country&&G.iso(country)!==cc)continue;
   const ct=G.countryName(cc,z.country_name,countries);const found=[...new Map(as.flatMap(n=>names.get(key(n,ct))||[]).map(r=>[r.id,r])).values()];
   // Never merge institutions solely because they share a website/parent organization.
   const m=found.length===1?found[0]:found.find(x=>N(x.name)===N(display));
   out.push({id:m?.id??null,name:m?.name||display,aliases:(item.names||[]).map(n=>n.value).filter(Boolean),country:ct,city:z.name||'',website:website||m?.website||'',source:item.id,rorId:item.id,registry:true,hasCourses:!!m?.hasCourses});
  }
 }
 return out.filter((r,i,a)=>i===a.findIndex(x=>x.rorId===r.rorId&&x.country===r.country&&x.city===r.city))
}
async function lookup(q='',country='',page=1,fetcher=g.fetch){
 q=String(q).trim();const k=N(q)+'|'+country+'|'+page;
 if(cache.has(k))return cache.get(k);
 const promise=(async()=>{try{const res=await fetcher(queryURL(q,country,page),{signal:AbortSignal.timeout(9000)});if(!res.ok)return {ok:false,rows:[],total:0,page,error:res.status===429?'Registry rate limit reached':'Registry unavailable'};const j=await res.json();if(!Array.isArray(j.items))throw Error('Invalid registry results');return {ok:true,rows:mapItems(j.items,country),total:Number(j.number_of_results)||0,page,more:page<Math.min(500,Math.ceil((Number(j.number_of_results)||0)/20))}}catch{return {ok:false,rows:[],total:0,page,error:'Registry unavailable'}}})();
 cache.set(k,promise);const result=await promise;if(!result.ok)cache.delete(k);if(cache.size>80)cache.delete(cache.keys().next().value);return result
}
// Conservative extraction: plural requests are geographic/subject requests, not names.
function institutionQuery(input){
 let t=String(input||'').trim().replace(/[?!]+$/,'');if(!t||t.length>250)return '';
 const exact=local.find(r=>aliases(r).some(n=>n===N(t)));if(exact)return t;
 // Exact mention in sentence, including non-English university names.
 const normalized=' '+N(t)+' ';let best='';for(const r of local){for(const a of aliases(r)){if(a.length>=11&&a.split(' ').length>=2&&!/^(?:university|college|institute|school|polytechnic)(?: of)?$/.test(a)&&normalized.includes(' '+a+' ')&&a.length>best.length)best=a}}if(best)return best;
 t=t.replace(/^(?:hey[, ]+|please\s+|show me\s+|find me\s+|find\s+|tell me about\s+|what about\s+|how about\s+|information (?:about|on)\s+|details (?:of|about|on)\s+|is there\s+|does\s+|where is\s+|what is\s+)+/i,'');
 t=t.replace(/^(?:what (?:is|are) (?:the )?)?(?:tuition fees?|fees?|tuition|admission requirements?|scholarships?|ranking|courses?|cost|entry requirements?) (?:at|of|for|in)\s+/i,'');
 t=t.replace(/\s+(?:fees?|tuition|ranking|scholarships?|admissions?|courses?|requirements?|deadline|offers?\b.*|accepts?\b.*|have\b.*|costs?\b.*|located\b.*|for (?:computer|engineering|medicine|law|bachelors?|masters?).*)$/i,'').trim();
 if(/\b(?:universities|colleges|institutions|schools|cheap|cheapest|affordable|low budget|best|top|all|any)\b/i.test(t)||/^(?:university|college|institute|school|polytechnic)(?:\s+(?:in|near|around|at)\b|$)/i.test(t))return '';
 if(/\b(?:university|college|institute|polytechnic|universität|université|universidad|universidade|università|universitet|universiti|hochschule)\b/i.test(t)&&t.split(/\s+/).length>=2&&t.split(/\s+/).length<=14)return t;
 return '';
}
g.UniMatchGlobal={configure,lookup,queryURL,mapItems,matchLocal,institutionQuery,source:'https://ror.org/'};
})(typeof window!=='undefined'?window:globalThis);
