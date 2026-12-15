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
Create a Supabase project, then apply schema.sql in the SQL editor. Row-level security is enabled and no public policies are installed. Database ingestion, publication, scheduled updates and website integration are not yet implemented. Never commit secrets or put service-role credentials in frontend code.

The existing UniMatch directory and frontend are not yet deployed from this repository. A separate authorized source is required for ranking data.
