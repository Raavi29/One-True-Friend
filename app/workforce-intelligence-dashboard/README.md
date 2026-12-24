# Workforce Intelligence

Four tabs: workers, job matches, skill gaps and pipeline runs. A run shows what each of the six agents found and what a person decided about it.

An SAP Fiori elements app (OData V4) on WorkerProfiles, Applications, SkillGaps and OrchestrationRuns. The pages are set in `webapp/manifest.json`. The fields, tables and buttons come from `app/annotations.cds`, which all Fiori elements apps in this project share.

## Run

From the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/workforceintelligencedashboard/index.html and sign in as `alice` with an empty password. `npm run watch-workforce-intelligence-dashboard` starts the server and opens this app directly.
