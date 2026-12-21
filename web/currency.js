/* Currency estimates: rates are fetched in the visitor's browser and cached locally.
   Never replace the university's original published amount. */
(function(g){
'use strict';
const codes='AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BHD BIF BMD BND BOB BRL BSD BTN BWP BYN BZD CAD CDF CHF CLF CLP CNH CNY COP CRC CUP CVE CZK DJF DKK DOP DZD EGP ERN ETB EUR FJD FKP FOK GBP GEL GGP GHS GIP GMD GNF GTQ GYD HKD HNL HTG HUF IDR ILS IMP INR IQD IRR ISK JEP JMD JOD JPY KES KGS KHR KID KMF KPW KRW KWD KYD KZT LAK LBP LKR LRD LSL LYD MAD MDL MGA MKD MMK MNT MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD OMR PAB PEN PGK PHP PKR PLN PYG QAR RON RSD RUB RWF SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN SYP SZL THB TJS TMT TND TOP TRY TTD TVD TWD TZS UAH UGX USD UYU UZS VES VND VUV WST XAF XCD XCG XOF XPF YER ZAR ZMW ZWG'.split(' ').sort();
const names=new Intl.DisplayNames(['en'],{type:'currency'}), overrides={CNH:'Chinese yuan (offshore)',FOK:'Faroese króna',GGP:'Guernsey pound',IMP:'Isle of Man pound',JEP:'Jersey pound',KID:'Kiribati dollar',TVD:'Tuvaluan dollar',XCG:'Caribbean guilder',ZWG:'Zimbabwe Gold'};
const label=c=>c+' — '+(overrides[c]||names.of(c)||c);
const valid=c=>codes.includes(c);
let preferred='',cache=null,pending=null,error='',lastAttempt=0;
try{preferred=localStorage.getItem('unimatch-display-currency')||'';const a=JSON.parse(localStorage.getItem('unimatch-rates-v1')||'null');if(a?.base_code==='USD'&&a?.rates?.USD===1&&Number.isFinite(a.time_last_update_unix))cache=a;lastAttempt=Number(localStorage.getItem('unimatch-rate-attempt')||0)}catch{}
if(!valid(preferred))preferred='';
const listeners=new Set();const notify=()=>{for(const fn of listeners)try{fn()}catch{}};
const format=(n,c,places=0)=>new Intl.NumberFormat('en-GB',{style:'currency',currency:c||'USD',currencyDisplay:'code',maximumFractionDigits:places,minimumFractionDigits:0}).format(n);
const usable=()=>Boolean(cache&&Date.now()/1000-cache.time_last_update_unix<7*86400);
const rateDate=()=>cache?new Date(cache.time_last_update_unix*1000).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'';
function convert(n,from,to,table=usable()?cache.rates:null){if(n===null||n===''||!Number.isFinite(Number(n)))return null;if(from===to)return Number(n);const a=table?.[from],b=table?.[to];return Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0?Number(n)/a*b:null}
function display(n,c){const native=format(n,c);if(!preferred||preferred===c)return native;const v=convert(n,c,preferred);return v===null?native:native+' (≈ '+format(v,preferred)+')'}
function status(){if(pending)return 'Fetching daily exchange rates…';if(usable())return 'Exchange rates dated '+rateDate()+(error?' · refresh unavailable; using saved rates':'')+'. Estimates only.';return error||'No exchange rates loaded. Original tuition amounts remain visible.'}
async function load(force=false){if(pending)return pending;const now=Date.now();if(!force&&cache&&cache.time_next_update_unix*1000>now&&usable())return true;if(now-lastAttempt<3600000){error=usable()?'':'Rates are unavailable. Try again later, or use a manual rate.';notify();return usable()}lastAttempt=now;try{localStorage.setItem('unimatch-rate-attempt',String(now))}catch{};error='';pending=(async()=>{try{const res=await fetch('https://open.er-api.com/v6/latest/USD',{signal:AbortSignal.timeout(10000),cache:'no-store'});if(!res.ok)throw Error('Rate service unavailable');const x=await res.json();if(x.result!=='success'||x.base_code!=='USD'||x.rates?.USD!==1||!Number.isFinite(x.time_last_update_unix))throw Error('Invalid rates');cache=x;try{localStorage.setItem('unimatch-rates-v1',JSON.stringify(x))}catch{};return usable()}catch{error='Live rates could not be loaded. Use original fees or enter a manual conversion rate.';return usable()}finally{pending=null;notify()}})();notify();return pending}
function setPreferred(c){preferred=valid(c)?c:'';try{localStorage.setItem('unimatch-display-currency',preferred)}catch{}notify();if(preferred)load()}
g.UniMatchFX={codes,label,format,convert,display,load,status,usable,rateDate,setPreferred,preferred:()=>preferred,onChange:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},source:'https://www.exchangerate-api.com'};
})(typeof window!=='undefined'?window:globalThis);
