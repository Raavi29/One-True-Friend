# Surveyor Dashboard

For surveyors in the field. Register a household, add a survey for each person in it, and press **Register as Worker** to turn a person who gave consent into a worker the agents can match with jobs.

An SAP Fiori elements app (OData V4) on Households. The pages are set in `webapp/manifest.json`. The fields, tables and buttons come from `app/annotations.cds`, which all Fiori elements apps in this project share.

## Run

From the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/surveyordashboard/index.html and sign in as `alice` with an empty password. `npm run watch-surveyor-dashboard` starts the server and opens this app directly.
