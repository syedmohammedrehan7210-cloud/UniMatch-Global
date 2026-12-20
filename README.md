# UniMatch Global

Global university discovery and comparison. This repository contains the research and database ingestion backend. The website frontend is hosted separately using ChatGPT Sites.

## Current scope
- Website: 21,759 bundled university directory records and 80 bundled course profiles; not all are verified or synchronized.
- Live pilot: two reviewed 2027/28 course tuition records (UCL and Queen Mary University of London).
- First research workflow run succeeded and saved two source checks in Supabase.

## Run locally
Python 3.11+, no external dependencies.

```sh
python -m unittest discover -s tests -v
python research.py --output candidates.json
```

## GitHub Actions
Open Actions → Research pilot → Run workflow to check the two allowlisted official sources. The workflow also runs each Tuesday at 02:17 UTC (07:47 IST) subject to GitHub scheduling and runner availability. It tests the extractor, checks robots.txt, fetches the allowed sources, saves candidate JSON, and uses a short-lived GitHub OIDC identity to submit results to the deployed Supabase Edge Function. It does not publish unreviewed changes. Before expanding the allowlist, check applicable website terms and source suitability.

## Database
The UniMatch-Global Supabase project is active in Mumbai, India. Its `live_course_profiles` table exposes curated public-read-only course records to the frontend. `research_checks` and raw candidate data are private; candidate tuition values must be reviewed before replacing the curated data. RLS, explicit grants, scoped ingestion, and GitHub OIDC verification restrict writes to the intended workflow. See `sql/live-research.sql` and `supabase/functions/unimatch-ingest/index.js`. Never commit service-role credentials or expose them in frontend code.

## Limitations
The live pilot is not a comprehensive global database. Existing directory and course snapshots remain bundled in the frontend. Official course URLs, fees, and requirements can change; automated candidates are not proof of accuracy. A separate authorized source is required for ranking data. Review and expansion are the next stage.
