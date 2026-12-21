/* UniMatch's deterministic, browser-local retrieval and decision engine.
 * No LLM API, external requests, or persistence of student messages. */
(function(g){
'use strict';
const norm = v => String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/['’‘]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const T=g.UniMatchSubjects||(typeof require==='function'?(require('./subject-taxonomy.js'),g.UniMatchSubjects):null);
const subjects=[...T.groups,...T.all].map(f=>[f.name,f.pattern,f.pattern]);
const FX=g.UniMatchFX||(typeof require==='function'?(require('./currency.js'),g.UniMatchFX):null);
const currencyCodes=FX.codes;
const G=g.UniMatchGeo||(typeof require==='function'?(require('./geo-engine.js'),g.UniMatchGeo):null);
const K=g.UniMatchKnowledge||(typeof require==='function'?(require('./adviser-knowledge.js'),g.UniMatchKnowledge):null);
const R=g.UniMatchRoadmap||(typeof require==='function'?(require('./roadmap-data.js'),g.UniMatchRoadmap):null);
const defaultProfile=()=>({subject:'',country:'',city:'',level:'',budget:'',currency:'GBP',basis:'annual',duration:'',intake:'',board:'',grade:'',ielts:'',sort:'relevance'});
const subjectMatch=(course,subject)=>T.match(course,subject);
const degreeLevel=r=>r.level||(/\b(phd|doctorate|dphil)\b/i.test(r.course)?'doctoral':/\b(postgraduate|msc|master of|mba|mphil)\b/i.test(r.course)&&!/\b(bachelor|integrated)\b/i.test(r.course)?'postgraduate':'undergraduate');
const money=(n,c)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:c,maximumFractionDigits:0}).format(n);
function tuitionFor(p,basis){if(!p.evidence?.fee||p.fee===null||p.fee===''||!Number.isFinite(Number(p.fee)))return null;if(basis==='total')return p.evidence?.years&&Number(p.years)>0?Number(p.fee)*Number(p.years):null;return Number(p.fee);}
function rank(records,p){
 const raw=records.filter(r=>subjectMatch(r.course,p.subject)&&G.locationMatches(r,p)&&(!p.level||degreeLevel(r)===p.level));
 const budget=String(p.budget).trim()!==''?Number(p.budget):null,duration=Number(p.duration)||null;
 let excludedBudget=0,unknownBudget=0,excludedDuration=0,unknownDuration=0,excludedYear=0,unknownYear=0;
 const eligible=[],uncertain=[];
 for(const r of raw){
   const amount=tuitionFor(r,p.basis), knownYear=p.intake?new RegExp('\\b'+String(p.intake).replace(/[^0-9]/g,'')+'\\b').test(r.year||'')&&!/unconfirmed|not confirmed|not guaranteed|confirm intake|confirm 2027|not checked/i.test(r.year||''):true;
   let missing=[];
   if(duration&&(r.evidence?.years&&Number(r.years)>0)){if(Number(r.years)!==duration){excludedDuration++;continue}}else if(duration){unknownDuration++;missing.push('Duration not verified')}
   if(p.intake&&!knownYear){unknownYear++;missing.push('Fee year not confirmed for '+p.intake)}
   const budgetAmount=amount===null?null:FX.convert(amount,r.currency,p.currency);if((budget!==null||p.sort==='cheapest')&&amount===null){unknownBudget++;missing.push('Tuition or duration not verified')}else if(budget!==null){if(budgetAmount===null){unknownBudget++;missing.push(amount===null?'Tuition or duration not verified':'No usable exchange rate for this currency pair')}else if(budgetAmount>budget){excludedBudget++;continue}}
   const score=(r.live?6:0)+(r.evidence?.fee?5:0)+(r.evidence?.years?2:0)+(r.evidence?.entry?2:0)+(r.evidence?.ielts?1:0);
   const row={...r,amount,budgetAmount,missing,score};
   (missing.length?uncertain:eligible).push(row);
 }
 const sort=(a,b)=>p.sort==='cheapest'?(a.budgetAmount??Infinity)-(b.budgetAmount??Infinity)||Number(b.amount!==null)-Number(a.amount!==null)||(a.currency===b.currency?(a.amount??Infinity)-(b.amount??Infinity):String(a.currency).localeCompare(String(b.currency)))||b.score-a.score:b.score-a.score||String(a.university).localeCompare(String(b.university));
 eligible.sort(sort);uncertain.sort(sort);
 return {eligible,uncertain,raw:raw.length,excludedBudget,unknownBudget,excludedDuration,unknownDuration,excludedYear,unknownYear};
}
function parse(input,previous,countries=[]){
 const locations=[...new Set([...countries,...Object.keys(R.currencyByCountry||{}),...G.places.map(x=>x.country)])];
 const original=String(input||'').trim();
 const slang={'wht':'what','whats':'what is','wats':'what is','wud':'would','shd':'should','uni':'university','unis':'universities','univeristy':'university','univesity':'university','unversity':'university','universtiy':'university','unversities':'universities','universites':'universities','univerisities':'universities','univeristies':'universities','universitie':'universities','colleg':'college','collage':'college','colleges':'colleges','budegt':'budget','budjet':'budget','buget':'budget','budeget':'budget','cheep':'cheap','chep':'cheap','chepest':'cheapest','affordble':'affordable','afforadable':'affordable','fee structure':'tuition fees','scholorship':'scholarship','scholarshp':'scholarship','scholarshps':'scholarships','scholarsip':'scholarship','admisson':'admission','admisions':'admissions','admissons':'admissions','tution':'tuition','tution fees':'tuition fees','requriments':'requirements','requirments':'requirements','reqs':'requirements','eligibilty':'eligibility','ielts':'IELTS','eng':'English','btech':'BTech','comp sci':'computer science','comp sc':'computer science','cs':'computer science','ai':'artificial intelligence','plz':'please','pls':'please','gnna':'going to','gng':'going'};
 const cleaned=original.replace(/\b(?:fee structure|comp sci|comp sc|tution fees|[a-z]+)\b/gi,raw=>slang[raw.toLowerCase()]||raw);
 const repair=G.repair(cleaned,locations,previous);
 const text=repair.text,t=norm(text),p={...previous},changes=[];

 const set=(k,v)=>{if(p[k]!==v){p[k]=v;changes.push(k)}};
 if(/\b(clear|reset) (my )?(profile|filters|preferences)\b/.test(t))return {profile:defaultProfile(),intent:'match',changes:['profile']};
 const geo=G.parse(text,previous,locations);if(repair.changes.length)geo.corrections=repair.changes;if(repair.choices?.length&&!geo.explicit){geo.choices=repair.choices.map(x=>({country:x.country,city:x.city}));geo.issue='spelling';geo.city='';}if(repair.choices?.length&&geo.lookup&&!geo.country){geo.choices=repair.choices.map(x=>({country:x.country,city:x.city}));geo.issue='spelling';}
 if(geo.explicit){set('country',geo.country);set('city',geo.city)}
 if(/\b(any degree|any level|all levels)\b/.test(t))set('level','');else if(/\b(phd|doctoral|doctorate|dphil)\b/.test(t))set('level','doctoral');else if(/\b(master s|masters|master|postgraduate|msc|mba)\b/.test(t)&&!/\bintegrated\b/.test(t))set('level','postgraduate');else if(/\b(undergraduate|bachelor s|bachelors|bachelor|bsc|bs|btech|beng|llb|after 12th|after class 12)\b/.test(t))set('level','undergraduate');
 if(/\b(any subject|all subjects|all courses|any course|no specific subject)\b/.test(t))set('subject','');
 else{const found=T.infer(text.replace(/\bartificial intell?igence\b/ig,'artificial intelligence').replace(/\bcomp(?:uter)? sci(?:ence)?\b/ig,'computer science').replace(/\bcyber security\b/ig,'cybersecurity'));if(found)set('subject',found);else if(/\bcs\b/i.test(text))set('subject','Computer Science')}
 if(/\b(no budget|any budget|remove budget)\b/.test(t))set('budget','');
 const budgetPattern=/(?:\b(?:under|below|less than|up to|max(?:imum)?|budget(?:\s+of)?|afford|within|not more than|no more than|upwards of)\s*[:=]?\s*|(?:£|€|\$|₹)\s*)(?:(GBP|EUR|USD|AUD|CAD|CHF|SGD|HKD|INR|£|€|\$|₹)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k|lakh(?:s)?|lac(?:s)?|million|thousand)?\s*(GBP|EUR|USD|AUD|CAD|CHF|SGD|HKD|INR|pounds?|euros?|dollars?|rupees?)?\b/i;
 const budget=text.match(new RegExp(budgetPattern.source.replaceAll('GBP|EUR|USD|AUD|CAD|CHF|SGD|HKD|INR',currencyCodes.join('|')),'i'));
 const prefixed=text.match(/(£|€|₹|\$)\s*(\d[\d,]*(?:\.\d+)?)\s*(k|lakh(?:s)?|million|thousand)?\b/i);
 let currency=budget?.[1]||budget?.[4]||prefixed?.[1]||'';
 let amount=budget?Number(budget[2].replace(/,/g,'')):prefixed?Number(prefixed[2].replace(/,/g,'')):null;
 const unit=(budget?.[3]||prefixed?.[3]||'').toLowerCase();
 if(amount!==null&&Number.isFinite(amount)&&amount>=0){if(unit==='k'||unit==='thousand')amount*=1000;if(/^la/.test(unit)){amount*=100000;currency='INR'}if(unit==='million')amount*=1000000;const aliases={'£':'GBP','€':'EUR','$':'USD','₹':'INR',pound:'GBP',pounds:'GBP',euro:'EUR',euros:'EUR',dollar:'USD',dollars:'USD',rupee:'INR',rupees:'INR'};set('budget',String(amount));if(currency)set('currency',aliases[currency.toLowerCase()]||currency.toUpperCase());else if(!previous.budget&&p.country&&R.currencyByCountry[p.country])set('currency',R.currencyByCountry[p.country]);if(!changes.includes('budget'))changes.push('budget');if(/\b(total|whole degree|entire course|entire degree|full degree)\b/i.test(text))set('basis','total');else if(/\b(annual|yearly|per year|a year)\b/i.test(text))set('basis','annual')}
 if(/\b(total tuition|total cost|whole degree|entire degree|entire course|full degree)\b/.test(t))set('basis','total');else if(/\b(per year|annual|yearly)\b/.test(t))set('basis','annual');
 if(/\b(any duration|any length|any number of years)\b/.test(t))set('duration','');else{const d=text.match(/\b([1-6])\s*[- ]?years?\b/i);if(d)set('duration',d[1])}
 const year=text.match(/\b(20(?:2[6-9]|3[0-5]))\s*(?:entry|intake|admission|start|\/\d{2})\b|\b(?:entry|intake|start|september|sept|sep)\s*(20(?:2[6-9]|3[0-5]))\b/i);if(year)set('intake',year[1]||year[2]);
 const grade=text.match(/\b(100|\d{1,2}(?:\.\d+)?)\s*%/);if(grade)set('grade',grade[1]);
 const board=text.match(/\b(AP State Board|Andhra Pradesh(?: State)? Board|CBSE|ICSE|ISC|A levels?|IB Diploma|IB)\b/i);if(board)set('board',board[1]);
 const ielts=text.match(/\bIELTS\s*(?:score|band|overall|of|is|target|:)?\s*(\d(?:\.\d)?)/i);if(ielts&&+ielts[1]>=0&&+ielts[1]<=9)set('ielts',ielts[1]);
 if(/\b(cheapest|cheaper|cheap|lowest cost|lowest fee|lowest tuition|lowest fees|low budget|lower budget|budget friendly|affordable|low cost|inexpensive|not expensive|less expensive|low fee|low fees|less fees|low tuition|economical|minimum fee|on a budget|budget universities|budget university|most affordable|least expensive|less costly|lowest price|low tuition fees|not costly|low priced|in my budget)\b/.test(t)){set('sort','cheapest');if(!p.budget&&p.country&&R.currencyByCountry[p.country])set('currency',R.currencyByCountry[p.country])}
 else if(/\b(best match|most relevant|best matches)\b/.test(t))set('sort','relevance');
 let intent=/\b(roadmap|application plan|how to apply|how to join|admission steps|application process|visa|how to get admission)\b/.test(t)?'roadmap':/\b(compare|versus|vs)\b/.test(t)?'compare':/\b(admission|eligibility|qualify|chance|entry requirements|accept|eligible|ielts|grades)\b/.test(t)?'admissions':/\b(scholarships?|bursaries|funding|financial aid)\b/.test(t)?'funding':/\b(source|verify|verified|reference|citation)\b/.test(t)&&!changes.length?'sources':/\b(shortlist|save)\b/.test(t)&&!changes.length?'shortlist':/\b(hi|hello|help|what can you do)\b/.test(t)&&!changes.length?'help':/\b(deadline|last date|applications? close|when to apply)\b/.test(t)?'deadlines':!changes.length&&!/\b(university|universities|college|colleges|courses?|tuition|fees?|cost|study|recommend|find|show|search|suggest|best|rank|option|options|more|next|same|what about|how about|admission|adviser|scholarship|affordable|budget)\b/.test(t)?'clarify':'match';

 const explain=/^(?:what (?:is|are|does|do)|explain|define|meaning of|tell me (?:the )?meaning of)\b/.test(t)&&!(/\b(?:fees? (?:of|in|at|for)|tuition (?:of|in|at|for)|universities|colleges|requirements|ranking of|rank of|admission in|scholarships in)\b/.test(t));
 if(explain&&K?.definition(t)){return {profile:{...previous},intent:'definition',answer:K.definition(t),changes:[],geo:{explicit:false},text}}
 if(/\b(thanks|thank you|thank u|thx)\b/.test(t)&&t.split(' ').length<=5)intent='thanks';
 else if(/\b(living cost|cost of living|living expenses|accommodation|housing|rent|food cost|cost of food|how much is food|total expenses|monthly expenses|hostel|dormitory|dorm)\b/.test(t))intent='living';
 else if(/\b(work permit|part time|work while|post study|stay after|settle|immigration|student visa|study visa|citizenship)\b/.test(t))intent='visa';
 else if(/\b(qs|ranking|rankings|world rank|ranked|top ranked)\b/.test(t))intent='ranking';
 else if(/\b(english taught|taught in english|english medium|without ielts|without sat|without entrance|no entrance|language of instruction|language requirement)\b/.test(t))intent='admissions';
 else if(/\b(how much|price|how expensive|how affordable|how many|what about fees|fee details|tuition details)\b/.test(t))intent='match';
 else if(/\b(chance|qualify|qualif|eligible|will i get|can i get|can i study|am i eligible|accept my|accept state board)\b/.test(t))intent='admissions';
 else if(/\b(application deadline|deadlines|last date|when to apply|when can i apply|when should i apply)\b/.test(t))intent='deadlines';
 else if(/\b(what documents|which documents|documents required|how (?:do|can|should) i apply|how (?:do|can|should) i join|application process)\b/.test(t))intent='roadmap';
 else if(/\b(more|next|other ones|other options|another one|show more)\b/.test(t)&&t.split(' ').length<=5&&!geo.explicit)intent='more';
 return {profile:p,intent,changes,geo,text};

}
g.UniMatchAdviser={norm,subjects,taxonomy:T,currencyCodes,defaultProfile,rank,parse,tuitionFor,money,degreeLevel};
})(typeof window!=='undefined'?window:globalThis);
