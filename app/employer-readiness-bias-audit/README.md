# Employer Readiness Audit

Lists the employers with their readiness score, lowest first. Open one to see the biased wording found in its job postings, confirm or dismiss each finding with a note, or press **Run Bias Audit** to scan the postings again.

An SAP Fiori elements app (OData V4) on Employers. The pages are set in `webapp/manifest.json`. The fields, tables and buttons come from `app/annotations.cds`, which all Fiori elements apps in this project share.

## Run

From the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/employerreadinessbiasaudit/index.html and sign in as `alice` with an empty password. `npm run watch-employer-readiness-bias-audit` starts the server and opens this app directly.
