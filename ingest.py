"""Send a research batch with GitHub's short-lived OIDC token. Never log the token."""
import json, os, urllib.parse, urllib.request
from pathlib import Path
AUDIENCE = "unimatch-global:fyywbamqwochauobcmuk"
ENDPOINT = "https://fyywbamqwochauobcmuk.supabase.co/functions/v1/unimatch-ingest"
def main():
    token_url=os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"]
    sep="&" if "?" in token_url else "?"
    req=urllib.request.Request(token_url+sep+urllib.parse.urlencode({"audience":AUDIENCE}),headers={"Authorization":"Bearer "+os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})
    with urllib.request.urlopen(req,timeout=15) as res:
        token=json.load(res)["value"]
    batch=Path("candidates.json").read_bytes()
    if len(batch)>524288: raise ValueError("Research batch exceeds pilot size")
    req=urllib.request.Request(ENDPOINT,data=batch,headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"},method="POST")
    with urllib.request.urlopen(req,timeout=30) as res:
        result=json.load(res)
    print("Supabase ingestion:", result)
if __name__ == "__main__": main()
