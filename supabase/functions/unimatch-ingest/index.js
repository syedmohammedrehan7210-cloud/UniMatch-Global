// GitHub Actions OIDC authenticated ingestion. No long-lived GitHub secret.
const issuer = "https://token.actions.githubusercontent.com";
const audience = "unimatch-global:fyywbamqwochauobcmuk";
const repo = "syedmohammedrehan7210-cloud/unimatch-global";
const workflow = repo + "/.github/workflows/research.yml@refs/heads/main";
const dec = new TextDecoder();
function bytes(s) {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) throw Error("Invalid token");
  return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")), c=>c.charCodeAt(0));
}
async function authorize(req) {
  const token = (req.headers.get("authorization") || "").match(/^Bearer ([A-Za-z0-9_.-]+)$/i)?.[1];
  if (!token || token.length>15000) throw Error("Missing token");
  const parts=token.split(".");
  if(parts.length!==3) throw Error("Malformed token");
  const [h,p,s] = parts;
  const header=JSON.parse(dec.decode(bytes(h)));
  const claims=JSON.parse(dec.decode(bytes(p)));
  const now = Math.floor(Date.now()/1000);
  // Reject all non-pilot workflows, branches, repositories and events.
  if(header.alg!=="RS256" || typeof header.kid!=="string" ||
    claims.iss!==issuer || claims.aud!==audience ||
    String(claims.repository_id)!=="1498252832" ||
    String(claims.repository_owner_id)!=="325774906" ||
    String(claims.repository).toLowerCase()!==repo ||
    claims.ref!=="refs/heads/main" ||
    String(claims.workflow_ref || claims.job_workflow_ref).toLowerCase()!==workflow ||
    !["push","workflow_dispatch","schedule"].includes(claims.event_name) ||
    typeof claims.exp!=="number" || claims.exp<=now ||
    typeof claims.nbf!=="number" || claims.nbf>now+30 ||
    typeof claims.iat!=="number" || claims.iat>now+30 || now-claims.iat>900 ||
    !/^\d+$/.test(String(claims.run_id)) || !/^\d+$/.test(String(claims.run_attempt))) throw Error("Untrusted claims");
  const keysRes=await fetch(issuer+"/.well-known/jwks",{redirect:"error",signal:AbortSignal.timeout(8000)});
  if(!keysRes.ok) throw Error("OIDC unavailable");
  const jwks=await keysRes.json();
  const jwk=jwks.keys.find(k=>k.kid===header.kid && k.kty==="RSA" && (!k.alg||k.alg==="RS256"));
  if(!jwk) throw Error("Unknown key");
  const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
  if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,bytes(s),new TextEncoder().encode(h+"."+p))) throw Error("Invalid signature");
  return String(claims.run_id)+":"+String(claims.run_attempt);
}
function reply(data,status=200){return Response.json(data,{status,headers:{"Cache-Control":"no-store"}})}
async function parseBody(req) {
  const reader=req.body?.getReader();
  if(!reader) throw Error("No body");
  const chunks=[];let total=0;
  while(true){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>524288){await reader.cancel();throw Error("Body too large")}chunks.push(value)}
  const arr=new Uint8Array(total);let offset=0;for(const chunk of chunks){arr.set(chunk,offset);offset+=chunk.length}
  return JSON.parse(dec.decode(arr));
}
Deno.serve(async req=>{
  if(req.method!=="POST") return reply({error:"POST required"},405);
  let runId;
  try{runId=await authorize(req)}catch{return reply({error:"Unauthorized workflow"},401)}
  let results;
  try{results=await parseBody(req);if(!Array.isArray(results)||results.length<1||results.length>2)throw Error("Invalid batch")}catch{return reply({error:"Invalid batch"},400)}
  const url=Deno.env.get("SUPABASE_URL");
  const legacy=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  let key=legacy;
  if(!key){try{key=JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")||"{}").default}catch{}}
  if(!url||!key)return reply({error:"Database connection unavailable"},503);
  const headers={"Content-Type":"application/json","apikey":key};
  if(!key.startsWith("sb_secret_"))headers.Authorization="Bearer "+key;
  const res=await fetch(url+"/rest/v1/rpc/ingest_research_results",{method:"POST",headers,body:JSON.stringify({results,run_id:runId}),signal:AbortSignal.timeout(15000)});
  if(!res.ok){console.error("DB RPC failed",res.status);return reply({error:"Database rejected batch"},422)}
  return reply(await res.json());
});
