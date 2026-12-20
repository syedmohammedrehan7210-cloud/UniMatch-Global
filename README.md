# UniMatch Global

A global university discovery and comparison project. This repository currently contains a review-only research pilot, not a deployed global backend.

## Run locally
Python 3.11+, no external dependencies.

```sh
python -m unittest discover -s tests -v
python research.py --output candidates.json
```

## GitHub Actions
Open Actions → Research pilot → Run workflow. The workflow is manually triggered and produces a candidate JSON artifact. The pilot checks two allowlisted university course pages, respects robots.txt, and fails closed on blocked requests. Review applicable website terms before enabling research. Structured data is not proof of accuracy. No tuition, rankings or admission requirements are inferred or automatically published.

## Database
The UniMatch-Global Supabase project is active in Mumbai, India. The private research schema has been applied and verified. Two institution directory records (UCL and Queen Mary University of London) have been seeded; no course facts have been verified yet. Row-level security is enabled and public/anonymous/authenticated table access has been revoked intentionally. Database ingestion, publication, scheduled updates and website integration are not yet implemented. Never commit secrets or put service-role credentials in frontend code.

The existing UniMatch directory and frontend are not yet deployed from this repository. A separate authorized source is required for ranking data.
