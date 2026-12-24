# Workforce Data

Four tabs to look up and maintain the records behind everything else: workers, skills, jobs and the audit log.

An SAP Fiori elements app (OData V4) on WorkerProfiles, Skills, Jobs and AuditLogs. The pages are set in `webapp/manifest.json`. The fields, tables and buttons come from `app/annotations.cds`, which all Fiori elements apps in this project share.

## Run

From the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/workforceintelligencedashboard1/index.html and sign in as `alice` with an empty password. `npm run watch-workforce-intelligence-dashboard-1` starts the server and opens this app directly.
