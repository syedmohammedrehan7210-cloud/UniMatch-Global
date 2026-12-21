/* Location parsing and strict geography. No silent expansion to other countries.
   Registry records supply institution locations, not admission or tuition evidence. */
(function(g){
'use strict';
const norm=s=>String(s??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const esc=s=>s.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
const phrase=(text,s)=>!!s&&(' '+norm(text)+' ').includes(' '+norm(s)+' ');
const alias={uk:'United Kingdom','u k':'United Kingdom'}; // aliases are extended below
Object.assign(alias,{'u.k.':'United Kingdom',britain:'United Kingdom','great britain':'United Kingdom',england:'United Kingdom',scotland:'United Kingdom',wales:'United Kingdom','northern ireland':'United Kingdom',usa:'United States','u.s.a.':'United States','u.s.':'United States',us:'United States',america:'United States','united states of america':'United States',uae:'United Arab Emirates','u.a.e.':'United Arab Emirates',holland:'Netherlands','the netherlands':'Netherlands','south korea':'South Korea','republic of korea':'South Korea','north korea':'North Korea','czech republic':'Czechia',turkey:'Türkiye','turkiye':'Türkiye','viet nam':'Vietnam','russian federation':'Russia','united republic of tanzania':'Tanzania','ivory coast':"Côte d'Ivoire",'cote d ivoire':"Côte d'Ivoire",'brunei darussalam':'Brunei','lao pdr':'Laos','lao people s democratic republic':'Laos','cape verde':'Cape Verde','cabo verde':'Cape Verde','macau':'Macao','congo kinshasa':'Democratic Republic of the Congo','dr congo':'Democratic Republic of the Congo','congo brazzaville':'Republic of the Congo','syrian arab republic':'Syria','iran islamic republic of':'Iran','bolivia plurinational state of':'Bolivia','venezuela bolivarian republic of':'Venezuela','moldova republic of':'Moldova','eswatini':'Eswatini','swaziland':'Eswatini','east timor':'Timor-Leste','new zealand':'New Zealand','nz':'New Zealand','aus':'Australia','sri lanka':'Sri Lanka','hong kong sar china':'Hong Kong','macao sar china':'Macao','hongkong':'Hong Kong'});
// Normalize the ISO names returned by the location registry.
const intl=new Intl.DisplayNames(['en'],{type:'region'});const isoByName=new Map(),byIso={};
for(let a=65;a<=90;a++)for(let b=65;b<=90;b++){const code=String.fromCharCode(a,b);try{let n=intl.of(code);if(n&&n!==code&&!/unknown region/i.test(n)){isoByName.set(norm(n),code);byIso[code]=n}}catch{}}
const isoOverrides={'United Kingdom':'GB','United States':'US','Türkiye':'TR','Czechia':'CZ','South Korea':'KR','North Korea':'KP','Russia':'RU','Cape Verde':'CV','Hong Kong':'HK','Macao':'MO','Taiwan':'TW','Palestine':'PS','Democratic Republic of the Congo':'CD','Republic of the Congo':'CG','Vatican City':'VA','Holy See (Vatican City State)':'VA','Federated States of Micronesia':'FM','Virgin Islands, British':'VG','Kosovo':'XK','Eswatini':'SZ','Côte d\'Ivoire':'CI','Laos':'LA','Brunei':'BN','Vietnam':'VN','Tanzania':'TZ','Syria':'SY','Moldova':'MD','Bolivia':'BO','Venezuela':'VE','Iran':'IR'};
const iso=c=>isoOverrides[c]||isoByName.get(norm(c))||'';
const countryName=(code,raw,countries=[])=>countries.find(c=>iso(c)===code)||alias[norm(raw)]||raw||byIso[code]||code;
const cityAliases={'den haag':'The Hague','hague':'The Hague','muenchen':'Munich','munchen':'Munich','zuerich':'Zurich','bangalore':'Bengaluru','bengaluru':'Bengaluru','bombay':'Mumbai','madras':'Chennai','calcutta':'Kolkata','pune city':'Pune','new delhi':'New Delhi','nyc':'New York City','new york':'New York City','la':'Los Angeles','washington dc':'Washington, DC','washington d c':'Washington, DC','st petersburg':'Saint Petersburg','saint petersburg':'Saint Petersburg','kiev':'Kyiv','beijing':'Beijing','peking':'Beijing','tokyo':'Tokyo','seoul':'Seoul','roma':'Rome','milano':'Milan','firenze':'Florence','lisboa':'Lisbon','wien':'Vienna','koeln':'Cologne','koln':'Cologne','praha':'Prague','bruxelles':'Brussels','brussel':'Brussels','geneve':'Geneva','goteborg':'Gothenburg','warszawa':'Warsaw','krakow':'Kraków','athina':'Athens','istambul':'Istanbul','izmir':'Izmir','sao paulo':'São Paulo','rio':'Rio de Janeiro','calicut':'Kozhikode','cochin':'Kochi','vizag':'Visakhapatnam','vishakhapatnam':'Visakhapatnam','mangalore':'Mangaluru','mysore':'Mysuru','tiruchy':'Tiruchirappalli','trichy':'Tiruchirappalli','capetown':'Cape Town','joburg':'Johannesburg','saigon':'Ho Chi Minh City','hcmc':'Ho Chi Minh City','ho chi minh':'Ho Chi Minh City','kuala lumpur':'Kuala Lumpur','kl':'Kuala Lumpur','dhaka':'Dhaka','sharjah city':'Sharjah','abu dhabi city':'Abu Dhabi'};
const canonicalCity=s=>cityAliases[norm(s)]||String(s||'').trim().replace(/\b\w/g,m=>m.toUpperCase());
const equivalent=(a,b)=>norm(canonicalCity(a))===norm(canonicalCity(b));
// Common place vocabulary covers every region; unrestricted registry lookup also accepts any typed town.
const placeGroups={
'United Kingdom':'London|Manchester|Birmingham|Edinburgh|Glasgow|Leeds|Liverpool|Bristol|Oxford|Cambridge|Coventry|Nottingham|Sheffield|Southampton|Portsmouth|Brighton|Cardiff|Belfast|Leicester|Reading|Hatfield|Egham|Uxbridge|Loughborough|York|Bath|Newcastle upon Tyne|Newcastle|Durham|Exeter|Aberdeen|Dundee|Swansea|Lancaster|Guildford|Bournemouth|Plymouth|Norwich|Canterbury|St Andrews|Stirling|Derby|Huddersfield|Bradford|Salford|Preston',
'United States':'New York City|Boston|Cambridge|Los Angeles|San Francisco|Berkeley|Stanford|Palo Alto|Chicago|Houston|Austin|Dallas|Seattle|Portland|Philadelphia|Pittsburgh|Atlanta|Miami|Orlando|Daytona Beach|Prescott|Phoenix|Tucson|San Diego|Baltimore|Washington, DC|New Haven|Princeton|Ithaca|Madison|Ann Arbor|Champaign|Bloomington|Boulder|Denver|Salt Lake City|Minneapolis|Cleveland|Columbus|Detroit|Rochester|Buffalo|Nashville|Chapel Hill|Durham|Raleigh|College Station|Arlington|Santa Barbara|Davis|Irvine|San Jose|St Louis|Kansas City|New Orleans|Lincoln|Des Moines|Indianapolis|Richmond|Charlottesville|Syracuse|Amherst|Hanover|Providence|Tempe|Honolulu',
'Canada':'Toronto|Vancouver|Montreal|Montréal|Ottawa|Calgary|Edmonton|Waterloo|London|Hamilton|Kingston|Winnipeg|Halifax|Quebec City|Victoria|Kelowna|Saskatoon|Regina|Fredericton|St John’s|Sherbrooke|Guelph|Windsor',
'Australia':'Sydney|Melbourne|Brisbane|Perth|Adelaide|Canberra|Gold Coast|Hobart|Darwin|Newcastle|Wollongong|Geelong|Clayton|Parkville|Kensington',
'Germany':'Berlin|Munich|Hamburg|Frankfurt|Frankfurt am Main|Cologne|Bonn|Bremen|Dresden|Leipzig|Stuttgart|Heidelberg|Freiburg|Aachen|Karlsruhe|Darmstadt|Mannheim|Dortmund|Essen|Dusseldorf|Düsseldorf|Potsdam|Hannover|Kiel|Göttingen|Münster|Tübingen|Regensburg|Nuremberg|Erlangen|Ulm|Jena|Magdeburg|Passau|Rostock|Marburg|Würzburg',
'Netherlands':'Amsterdam|Rotterdam|The Hague|Delft|Eindhoven|Utrecht|Leiden|Groningen|Maastricht|Enschede|Wageningen|Tilburg|Nijmegen|Breda|Arnhem',
'France':'Paris|Lyon|Marseille|Toulouse|Bordeaux|Lille|Nice|Grenoble|Strasbourg|Nantes|Rennes|Montpellier|Nancy|Aix-en-Provence|Rouen|Tours|Clermont-Ferrand',
'Italy':'Rome|Milan|Turin|Bologna|Florence|Venice|Padua|Pisa|Naples|Genoa|Trento|Trieste|Palermo|Siena|Perugia|Bari|Verona',
'Spain':'Madrid|Barcelona|Valencia|Seville|Granada|Malaga|Bilbao|Zaragoza|Salamanca|Alicante|Valladolid|Santiago de Compostela|Pamplona|Getafe',
'Ireland':'Dublin|Cork|Galway|Limerick|Maynooth|Waterford',
'Finland':'Helsinki|Espoo|Tampere|Turku|Oulu|Jyväskylä|Kuopio|Lappeenranta|Vaasa|Rovaniemi',
'Sweden':'Stockholm|Gothenburg|Uppsala|Lund|Malmö|Linköping|Umeå|Örebro|Växjö|Karlstad',
'Norway':'Oslo|Bergen|Trondheim|Tromsø|Stavanger|Kristiansand',
'Denmark':'Copenhagen|Aarhus|Odense|Aalborg|Roskilde',
'Switzerland':'Zurich|Geneva|Lausanne|Basel|Bern|Lugano|Fribourg|St Gallen',
'Austria':'Vienna|Graz|Linz|Innsbruck|Salzburg|Klagenfurt',
'Belgium':'Brussels|Leuven|Ghent|Antwerp|Liège|Namur|Mons|Louvain-la-Neuve',
'Portugal':'Lisbon|Porto|Coimbra|Braga|Aveiro|Faro',
'Poland':'Warsaw|Kraków|Wrocław|Gdańsk|Poznań|Łódź|Lublin|Katowice',
'Czechia':'Prague|Brno|Ostrava|Olomouc|Plzeň',
'Hungary':'Budapest|Debrecen|Szeged|Pécs|Miskolc',
'Romania':'Bucharest|Cluj-Napoca|Iași|Timișoara|Brașov',
'Greece':'Athens|Thessaloniki|Patras|Heraklion',
'Lithuania':'Vilnius|Kaunas|Klaipėda','Latvia':'Riga|Daugavpils','Estonia':'Tallinn|Tartu',
'Russia':'Moscow|Saint Petersburg|Kazan|Novosibirsk|Yekaterinburg|Tomsk|Vladivostok|Samara|Sochi',
'Ukraine':'Kyiv|Lviv|Kharkiv|Odesa|Dnipro',
'Türkiye':'Istanbul|Ankara|Izmir|Antalya|Bursa|Konya|Eskişehir',
'India':'New Delhi|Delhi|Mumbai|Bengaluru|Hyderabad|Chennai|Kolkata|Pune|Ahmedabad|Surat|Vadodara|Jaipur|Lucknow|Kanpur|Varanasi|Patna|Bhopal|Indore|Nagpur|Chandigarh|Mohali|Amritsar|Dehradun|Roorkee|Rishikesh|Guwahati|Shillong|Bhubaneswar|Cuttack|Visakhapatnam|Vijayawada|Guntur|Tirupati|Kadapa|Kurnool|Nellore|Warangal|Coimbatore|Madurai|Tiruchirappalli|Vellore|Kochi|Thiruvananthapuram|Kozhikode|Mysuru|Mangaluru|Manipal|Pilani|Jodhpur|Ranchi|Dhanbad|Jamshedpur|Raipur|Rourkela|Gandhinagar|Kharagpur|Dharwad|Palakkad|Goa',
'Pakistan':'Karachi|Lahore|Islamabad|Rawalpindi|Peshawar|Faisalabad|Multan|Quetta',
'Bangladesh':'Dhaka|Chittagong|Chattogram|Rajshahi|Sylhet|Khulna',
'Nepal':'Kathmandu|Pokhara|Lalitpur','Sri Lanka':'Colombo|Kandy|Jaffna|Peradeniya',
'China':'Beijing|Shanghai|Shenzhen|Guangzhou|Hangzhou|Nanjing|Wuhan|Chengdu|Xi’an|Tianjin|Chongqing|Suzhou|Hefei|Harbin|Dalian|Qingdao|Xiamen|Changsha|Kunming',
'Japan':'Tokyo|Kyoto|Osaka|Yokohama|Nagoya|Fukuoka|Sapporo|Sendai|Kobe|Tsukuba|Hiroshima|Nara',
'South Korea':'Seoul|Busan|Daejeon|Incheon|Daegu|Gwangju|Suwon|Pohang',
'Taiwan':'Taipei|Taichung|Tainan|Kaohsiung|Hsinchu|Taoyuan','Hong Kong':'Hong Kong|Clear Water Bay|Kowloon|Pok Fu Lam','Singapore':'Singapore',
'Malaysia':'Kuala Lumpur|Petaling Jaya|Subang Jaya|Shah Alam|Johor Bahru|Penang|George Town|Kota Kinabalu|Kuching|Cyberjaya',
'Indonesia':'Jakarta|Bandung|Yogyakarta|Surabaya|Semarang|Depok|Malang|Bogor|Medan|Makassar|Denpasar',
'Thailand':'Bangkok|Chiang Mai|Khon Kaen|Phuket|Pathum Thani',
'Vietnam':'Hanoi|Ho Chi Minh City|Da Nang|Hue|Can Tho',
'Philippines':'Manila|Quezon City|Makati|Cebu City|Davao|Iloilo|Baguio',
'New Zealand':'Auckland|Wellington|Christchurch|Dunedin|Hamilton|Palmerston North',
'United Arab Emirates':'Dubai|Abu Dhabi|Sharjah|Ajman|Al Ain|Ras Al Khaimah',
'Saudi Arabia':'Riyadh|Jeddah|Dhahran|Dammam|Mecca|Medina|Thuwal',
'Qatar':'Doha|Education City','Oman':'Muscat|Salalah','Kuwait':'Kuwait City','Bahrain':'Manama',
'Jordan':'Amman|Irbid','Lebanon':'Beirut|Tripoli','Israel':'Jerusalem|Tel Aviv|Haifa|Beersheba',
'Egypt':'Cairo|Alexandria|Giza|New Cairo|Mansoura','Morocco':'Rabat|Casablanca|Marrakesh|Fez|Tangier','Tunisia':'Tunis|Sfax|Sousse','Algeria':'Algiers|Oran|Constantine',
'South Africa':'Cape Town|Johannesburg|Pretoria|Durban|Stellenbosch|Bloemfontein|Gqeberha|Makhanda|Potchefstroom',
'Kenya':'Nairobi|Mombasa|Kisumu|Eldoret|Nakuru','Nigeria':'Lagos|Abuja|Ibadan|Ife|Benin City|Port Harcourt|Kano','Ghana':'Accra|Kumasi|Cape Coast','Ethiopia':'Addis Ababa|Dire Dawa|Jimma','Uganda':'Kampala|Mbarara','Tanzania':'Dar es Salaam|Dodoma|Arusha','Rwanda':'Kigali|Huye','Zimbabwe':'Harare|Bulawayo','Zambia':'Lusaka|Kitwe','Senegal':'Dakar|Saint-Louis',
'Brazil':'São Paulo|Rio de Janeiro|Brasília|Belo Horizonte|Campinas|Curitiba|Porto Alegre|Salvador|Recife|Fortaleza|Florianópolis',
'Argentina':'Buenos Aires|Córdoba|Rosario|La Plata|Mendoza','Chile':'Santiago|Valparaíso|Concepción','Colombia':'Bogotá|Medellín|Cali|Barranquilla','Peru':'Lima|Arequipa|Cusco','Mexico':'Mexico City|Monterrey|Guadalajara|Puebla|Querétaro|Mérida','Ecuador':'Quito|Guayaquil|Cuenca','Uruguay':'Montevideo','Costa Rica':'San José','Panama':'Panama City','Cuba':'Havana','Jamaica':'Kingston','Dominican Republic':'Santo Domingo',
'Kazakhstan':'Almaty|Astana','Uzbekistan':'Tashkent|Samarkand','Georgia':'Tbilisi|Batumi','Armenia':'Yerevan','Azerbaijan':'Baku','Kyrgyzstan':'Bishkek','Mongolia':'Ulaanbaatar','Iran':'Tehran|Shiraz|Isfahan|Mashhad','Iraq':'Baghdad|Erbil|Basra','Iceland':'Reykjavik','Serbia':'Belgrade|Novi Sad','Croatia':'Zagreb|Split|Rijeka','Slovenia':'Ljubljana|Maribor','Slovakia':'Bratislava|Košice','Bulgaria':'Sofia|Plovdiv|Varna','Cyprus':'Nicosia|Limassol','Malta':'Msida|Valletta','Luxembourg':'Luxembourg','Fiji':'Suva','Mauritius':'Port Louis|Réduit','Myanmar':'Yangon|Mandalay','Cambodia':'Phnom Penh|Siem Reap','Laos':'Vientiane'};
const placesByName=new Map();for(const [c,v] of Object.entries(placeGroups))for(const city of v.split('|')){const k=norm(canonicalCity(city));const ar=placesByName.get(k)||[];ar.push({city:canonicalCity(city),country:c});placesByName.set(k,ar)}
for(const [k,v] of Object.entries(cityAliases))if(placesByName.has(norm(v)))placesByName.set(k,placesByName.get(norm(v)));
let countries=[],records=[],byId=new Map(),lookupCache=new Map(),observed=new Map(),domainIndex=new Map(),nameIndex=new Map();
function configure(rows,cs){records=rows;countries=cs;byId=new Map(rows.map(x=>[x.id,x]));domainIndex=new Map();nameIndex=new Map();for(const r of rows){const h=host(r.website);if(h){const list=domainIndex.get(h)||[];list.push(r);domainIndex.set(h,list)}for(const n of [r.name,r.alt].filter(Boolean)){const k=norm(n),list=nameIndex.get(k)||[];list.push(r);nameIndex.set(k,list)}}}
function host(v){try{return new URL(v).hostname.replace(/^www\./,'').toLowerCase()}catch{return ''}}

// A conservative, destination-aware Damerau-Levenshtein matcher. Exact names
// always win; tied suggestions require the user to choose, never a silent country switch.
function distance(a,b){const d=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
const demonyms={'italian':'Italy','german':'Germany','british':'United Kingdom','american':'United States','canadian':'Canada','australian':'Australia','french':'France','spanish':'Spain','portuguese':'Portugal','dutch':'Netherlands','irish':'Ireland','swiss':'Switzerland','austrian':'Austria','swedish':'Sweden','norwegian':'Norway','finnish':'Finland','danish':'Denmark','belgian':'Belgium','polish':'Poland','greek':'Greece','indian':'India','japanese':'Japan','chinese':'China','korean':'South Korea','malaysian':'Malaysia','singaporean':'Singapore','indonesian':'Indonesia','thai':'Thailand','vietnamese':'Vietnam','mexican':'Mexico','brazilian':'Brazil','argentine':'Argentina','kenyan':'Kenya','nigerian':'Nigeria','egyptian':'Egypt','south african':'South Africa','turkish':'Türkiye','russian':'Russia','new zealander':'New Zealand','moroccan':'Morocco','pakistani':'Pakistan','bangladeshi':'Bangladesh','nepali':'Nepal','israeli':'Israel','saudi':'Saudi Arabia','emirati':'United Arab Emirates','qatari':'Qatar','filipino':'Philippines','estonian':'Estonia','latvian':'Latvia','lithuanian':'Lithuania','romanian':'Romania','hungarian':'Hungary','czech':'Czechia','slovak':'Slovakia','croatian':'Croatia','serbian':'Serbia','ukrainian':'Ukraine','colombian':'Colombia','peruvian':'Peru','chilean':'Chile','ghanaian':'Ghana','ethiopian':'Ethiopia','tanzanian':'Tanzania','ugandan':'Uganda','rwandan':'Rwanda'};
const stop=new Set(('what which where when why would could should this that there these those their other about around give shows show search find need want study student students university universities college colleges course courses tuition fees fee budget cheap cheapest cheaper low lower cost costs under above below affordable expensive degree degrees school schools apply entry admission admissions direct test tests english language funding scholarship scholarships ranking rankings world country countries town city year years total annual yearly per bachelor bachelors master masters help please tell good best great more most less least money marks score grades eligibility visa living rent public private business science data technology engineering computer medicine nursing law math mathematics physics chemistry architecture economics international national state board ielts after before compare comparison option options work job jobs only full part time hello thanks thank okay yes no from with anywhere worldwide foreign abroad home same further need offer offers really like list higher college university health medical media art arts music history education').split(' '));
function repair(input,cs,previous={}){
 let cleaned=String(input),changes=[],choices=null;
 let exact=countryCandidates(cleaned,cs)[0]?.[1]||'';
 // National adjectives are destination aliases only next to institution/study words, not language or citizenship.
 cleaned=cleaned.replace(/\b(?:south african|new zealander|[a-z]+)\b/gi,(raw,off,all)=>{const k=norm(raw);const c=demonyms[k];if(!c||!cs.includes(c))return raw;const after=all.slice(off+raw.length),before=all.slice(0,off);if(/^\s+(?:universit|colleg|institut|higher education)/i.test(after)||/\b(?:study|universities|colleges)\s+in\s*$/i.test(before)){changes.push([raw,c]);return c}return raw});
 exact=countryCandidates(cleaned,cs)[0]?.[1]||exact;
 const countryNames=[...cs.map(x=>[norm(x),x]),...Object.entries(alias).map(([k,v])=>[norm(k),v])].filter(([k,v])=>k.length>=4&&cs.includes(v));
 const cityNames=[...placesByName.entries()].filter(([k,v])=>k.length>=4&&(!exact||v.some(x=>x.country===exact)));
 const exactWords=new Set([...countryNames.map(x=>x[0]),...placesByName.keys()]);
 const tokens=[...cleaned.matchAll(/[\p{L}]+/gu)];
 // More than one-word place names remain intact; correct a misspelled word (or two-word country) conservatively.
 let fixes=[];
 for(let i=0;i<tokens.length;i++){
  const m=tokens[i],w=norm(m[0]);if(w.length<4||stop.has(w)||exactWords.has(w))continue;
  const before=cleaned.slice(0,m.index),after=cleaned.slice(m.index+m[0].length);
  const nearLocation=/\b(?:in|to|near|around|from|within|about|at|city of|town of|country of)\s*$/i.test(before)||/^\s*(?:universit|colleg|school|city|town|country|course|fees|tuition|budget)/i.test(after)||tokens.length<=2||/\b(?:universit|colleg|budget|study|tuition|fee|scholarship|admission|recommend)\w*\b/i.test(cleaned);
  if(!nearLocation)continue;
  const max=w.length>=8?2:1,candidates=[];
  if(!exact)for(const [k,c] of countryNames){if(Math.abs(k.length-w.length)>max||k.includes(' '))continue;const d=distance(w,k);if(d<=max)candidates.push({name:c,d,type:'country',country:c,city:''})}
  for(const [k,locs] of cityNames){if(Math.abs(k.length-w.length)>max||k.includes(' '))continue;const d=distance(w,k);if(d<=max)for(const l of locs.filter(x=>!exact||x.country===exact))candidates.push({name:l.city,d,type:'city',country:l.country,city:l.city})}
  if(!candidates.length)continue;
  candidates.sort((a,b)=>a.d-b.d||Number(b.type==='country')-Number(a.type==='country'));
  const best=candidates[0],top=candidates.filter(x=>x.d===best.d);const unique=[...new Map(top.map(x=>[norm(x.name)+'|'+x.type,x])).values()];
  // One-edit country in a country-like phrase gets priority over unrelated cities;
  // if equally plausible countries exist, request a choice.
  const countryTop=unique.filter(x=>x.type==='country');const isCountryLike=!exact&&(/\b(?:country|countries)\b/i.test(cleaned)||!(/\b(?:city|town|near|around)\b/i.test(cleaned))&&countryTop.length===1);
  const pool=isCountryLike&&countryTop.length?countryTop:unique;
  if(pool.length!==1){if(tokens.length===1||/\b(?:in|to|near|around|about)\s*$/i.test(before))choices=pool.slice(0,5);continue}
  if(best.d>1&&(!/\b(?:in|to|near|around|about)\s*$/i.test(before)&&!/^\s*(?:universit|colleg|city|town|country)/i.test(after)&&tokens.length>1))continue;
  const a=pool[0];fixes.push({start:m.index,end:m.index+m[0].length,name:a.name,old:m[0]});if(a.type==='country')exact=a.country;
 }
 for(const x of fixes.reverse()){cleaned=cleaned.slice(0,x.start)+x.name+cleaned.slice(x.end);changes.push([x.old,x.name])}
 return {text:cleaned,changes,choices};
}
function countryCandidates(text,cs){const t=norm(text),choices=[...cs.map(c=>[norm(c),c]),...Object.entries(alias).map(([k,c])=>[norm(k),c])].filter(([k,c])=>k&&cs.includes(c));
 const score=k=>{const p=esc(k);let v=0;if(new RegExp('(?:^| )(?:in|to|within|near|around|study in|study at|move to|apply to) (?:the )?'+p+'(?: |$)').test(t))v+=100;if(new RegExp('(?:^| )(?:from|citizen of|national of|resident of|living in|based in|i am in|i live in) (?:the )?'+p+'(?: |$)').test(t))v-=140;if(new RegExp('(?:^| )(?:not|except|exclude|excluding) (?:the )?'+p+'(?: |$)').test(t))v-=200;if(t===k)v+=100;return v};
 const found=choices.filter(([k,c])=>phrase(t,k)&&(!['us','uk','nz','aus'].includes(k)||new RegExp('(?:^| )'+k+'(?: |$)','i').test(t)&&(/\b(?:in|to|from|the|for|of) (?:us|uk|nz|aus)\b/i.test(text)||new RegExp('\\b'+k.toUpperCase()+'\\b').test(text)||t===k))).sort((a,b)=>score(b[0])-score(a[0])||b[0].length-a[0].length);
 const results=[];for(const [k,c] of found){if(score(k)<0&&found.some(x=>score(x[0])>=0))continue;if(!results.some(a=>a[1]===c||phrase(a[0],k)))results.push([k,c])}return results}
function explicitCity(text,knownCountry=''){const t=norm(text),tail=t.replace(/^(?:what about|how about|and|now|try|instead|only|specifically|what if|show me|in) (?:in )?/,'').trim(),matches=[];for(const [k,locs] of placesByName){if(!phrase(t,k)||k.length<=2&&!new RegExp('\\b(?:in|near|around) '+k+'\\b','i').test(t))continue;const prep=new RegExp('(?:^| )(?:in|near|around|at|within|to|from) (?:the )?'+esc(k)+'(?: |$)','i').test(t);
 if(prep||t===k||tail===k||(tail.startsWith(k+' ')&&knownCountry&&phrase(t,knownCountry))||/\b(?:universities|university|colleges|college|courses|study|budget|cheap|affordable|fees)\b/.test(t)&&new RegExp('(?:^| )'+esc(k)+' (?:universit|colleg|cours|city|town)','i').test(t)||knownCountry&&locs.some(x=>x.country===knownCountry)&&t.includes(k+' '+norm(knownCountry)))matches.push({k,locs,prep})}
 matches.sort((a,b)=>Number(b.prep)-Number(a.prep)||b.k.length-a.k.length);return matches[0]||null}
function extractUnknownCity(text,countryMatches){const t=norm(text);let m=t.match(/\b(?:in|near|around|within|city of|town of)\s+([\p{L}][\p{L} .'-]{1,70}?)(?=\s+(?:under|below|less than|up to|with|for|where|that|which|around|within|per|and|but|at|less|budget|low|cheap|affordable|universities|university|colleges|college|courses|course|only|fees|cost|year|years|degree|bachelors|masters|international|students|can|should|will|what|how|show|find|after|without)\b|\s*\d|$)/u);
 let s=m?.[1]?.trim()||'';
 if(!s){const follow=t.match(/^(?:what about|how about|and|now|try|instead|only|specifically) (?:in )?([\p{L}][\p{L} .'-]{1,55})$/u);s=follow?.[1]?.trim()||'';
  if(!s&&countryMatches.length&&t.split(' ').length<6&&!/\b(universit|college|course|study|fee|budget|degree|cheap|afford|scholarship|student|admission)\w*\b/.test(t))s=t;
 }
 for(const [k] of countryMatches){if(s===k)return '';s=s.replace(new RegExp(' '+esc(k)+'$'),'').trim()}
 if(!s||s.length>45||/^(?:this|that|any|all|the|my|your|a|another|same|different|which|english|german|french|italian|spanish|computer science|artificial intelligence|australian dollars|total|annual|a year|with|without|for|me|my|here|there|some|the|admitted|need|person|september|january|february|march|april|may|june|july|august|october|november|december|ielts|state board|uk pounds|the world|the country|the city|the catalogue|the database|mit|ucl|qmul|brunel|nus|tum|ubc|ielts|more|cheaper|cheapest|cheap|affordable|low cost|no budget)$/.test(s)||/\b(?:degree|science|engineering|management|technology|budget|marks|scholarship|admission|english|tuition|medicine|ielts|university|college|countries|world|year|fees|cheaper|cheapest|cheapest|test|duration|more|less|course|research|requirements|grade|apply|intake|funding|cost|work|visa|job|rent|housing|accommodation|ranking|language|english|deadline|documents|salary|placement|internship)\w*\b/.test(s))return '';
 return canonicalCity(s)}
function parse(text,previous={},cs=countries){const t=norm(text);if(/\b(?:anywhere|worldwide|globally|all countries|any country|around the world|whole world|internationally)\b/.test(t))return {country:'',city:'',explicit:true};
 if(/\b(?:any city|all cities|any town|remove city|whole country|anywhere in the country)\b/.test(t))return {country:countryCandidates(text,cs)[0]?.[1]||previous.country||'',city:'',explicit:true};
 const matches=countryCandidates(text,cs);let c=matches[0]?.[1]||'',multiple=matches.map(x=>x[1]);const seen=explicitCity(text,c);
 // When user explicitly requests two countries, don't arbitrarily choose one.
 if(multiple.length>1&&/\b(?:or|and|vs|versus|compare|between)\b/.test(t))return {country:'',city:'',explicit:true,choices:multiple.map(country=>({country,city:''})),issue:'multiple-countries'};
 if(seen){const city=canonicalCity(seen.locs[0].city);if(c)return {country:c,city,explicit:true};const options=[...new Map(seen.locs.map(x=>[x.country,x])).values()];if(previous.country&&options.some(x=>x.country===previous.country))return {country:previous.country,city,explicit:true};if(options.length===1)return {country:options[0].country,city,explicit:true};if(city==='London')return {country:'United Kingdom',city,explicit:true,assumed:true};return {country:'',city,explicit:true,choices:options,issue:'ambiguous-city'}}
 if(c){const loose=extractUnknownCity(text,matches);return {country:c,city:loose||'',explicit:true,lookup:!!loose}}
 const unknown=extractUnknownCity(text,matches);if(unknown)return {country:previous.country||'',city:unknown,explicit:true,lookup:true};
 // Handle one-word locations on follow-up; don't guess non-place words.
 return {country:previous.country||'',city:previous.city||'',explicit:false}
}
function baseLocation(id){const v=g.UniMatchGeoData?.[id];const r=byId.get(id);if(!v||!r)return null;return {city:v[0],cities:[v[0],...v.slice(2)],country:r.country,source:v[1],verified:true}}
function localMatches(city,country){if(!city)return [];return records.filter(r=>(!country||r.country===country)&&baseLocation(r.id)?.cities.some(c=>equivalent(c,city))).map(r=>({...r,...baseLocation(r.id),city:canonicalCity(city),registry:false}))}
function locationFor(id,city,country,live=[]){const l=baseLocation(id);if(l&&(!city||l.cities.some(x=>equivalent(x,city))))return l;const r=live.find(x=>x.id===id&&(!country||x.country===country)&&(!city||equivalent(x.city,city)));return r?{city:r.city,cities:[r.city],country:r.country,source:r.source,verified:false}:l}
function matchDirectory(item,ct){const web=item.links?.find(x=>x.type==='website')?.value||'',h=host(web);const names=(item.names||[]).map(n=>n.value);const found=[...(domainIndex.get(h)||[]),...names.flatMap(n=>nameIndex.get(norm(n))||[])].filter(r=>r.country===ct);if(!found.length)return null;const uniq=[...new Map(found.map(r=>[r.id,r])).values()];return uniq.sort((a,b)=>Number(b.hasCourses)-Number(a.hasCourses)||a.id-b.id)[0]}
function registryRows(items,city,country){const mapped=[];for(const item of items||[]){if(item.status&&item.status!=='active'||!item.types?.includes('education'))continue;for(const loc of item.locations||[]){const z=loc.geonames_details||{};const ct=countryName(z.country_code,z.country_name,countries);if(country&&norm(ct)!==norm(country)&&!(iso(country)&&iso(ct)===iso(country)))continue;if(!equivalent(z.name,city))continue;const m=matchDirectory(item,ct),name=item.names?.find(n=>n.types?.includes('ror_display'))?.value||item.names?.[0]?.value;if(!name)continue;const nn=norm(name);if(/\b(association|society|federation|council|ministry|hospital|union|committee|consortium|network)\b/.test(nn)&&!m?.hasCourses)continue;const website=item.links?.find(x=>x.type==='website')?.value||'';mapped.push({id:m?.id??null,name:m?.name||name,website:m?.website||website,country:ct,city:z.name,source:item.id,registry:true,hasCourses:!!m?.hasCourses,rorId:item.id})}}
 return mapped.filter((r,i,a)=>i===a.findIndex(x=>x.rorId===r.rorId&&x.country===r.country&&equivalent(x.city,r.city)))}
function registryQuery(city,country,page=1){const text=String(city||'').replace(/[^\p{L}\p{N} .,'’\-]/gu,'').slice(0,60);const q='locations.geonames_details.name:"'+text.replace(/"/g,'')+'"';const filter='types:education'+(country&&iso(country)?',locations.geonames_details.country_code:'+iso(country):'');return 'https://api.ror.org/v2/organizations?'+new URLSearchParams({'query.advanced':q,filter,page:String(page)}).toString()}
async function lookup(city,country=''){if(!city||city.length>60)return {rows:[],local:[],ok:false,total:0};const key=norm(city)+'|'+country,local=localMatches(city,country);if(lookupCache.has(key))return lookupCache.get(key);const pending=(async()=>{try{
 const first=await fetch(registryQuery(city,country),{signal:AbortSignal.timeout(9000)});if(!first.ok)throw Error('Location registry unavailable');const a=await first.json();const max=Math.min(4,Math.ceil((a.number_of_results||0)/20));let items=a.items||[];if(max>1){const pages=await Promise.allSettled(Array.from({length:max-1},(_,i)=>fetch(registryQuery(city,country,i+2),{signal:AbortSignal.timeout(8000)}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()})));for(const p of pages)if(p.status==='fulfilled')items.push(...(p.value.items||[]))}
 const found=registryRows(items,city,country);for(const r of found)if(r.id!==null){const prev=observed.get(r.id)||[];if(!prev.some(x=>equivalent(x.city,r.city)))observed.set(r.id,[...prev,r])}const combined=[...local,...found.filter(r=>!local.some(x=>x.id===r.id&&r.id!==null))];return {rows:combined,local,ok:true,total:a.number_of_results||0,truncated:(a.number_of_results||0)>80}
 }catch{return {rows:local,local,ok:false,total:local.length}}})();lookupCache.set(key,pending);const v=await pending;if(!v.ok)lookupCache.delete(key);return v}
function observedLocation(id){const r=observed.get(id)?.[0];return r?{city:r.city,cities:observed.get(id).map(x=>x.city),country:r.country,source:r.source,verified:false}:null}
function locationMatches(r,p){return (!p.country||norm(r.country)===norm(p.country))&&(!p.city||(r.cities||[r.city]).some(c=>equivalent(c,p.city)))}
g.UniMatchGeo={norm,iso,repair,distance,countryName,canonicalCity,equivalent,parse,configure,baseLocation,observedLocation,localMatches,locationFor,locationMatches,lookup,registryRows,registryQuery,places:[...placesByName.values()].flat().filter((r,i,a)=>i===a.findIndex(x=>x.city===r.city&&x.country===r.country)),source:'https://ror.org/'};
})(typeof window!=='undefined'?window:globalThis);
