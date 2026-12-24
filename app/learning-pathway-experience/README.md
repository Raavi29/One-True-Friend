# Learning Pathways

Lists the courses the Learning Pathway agent recommends, with the worker and the skill gap each one closes. Edit a pathway to update its progress.

An SAP Fiori elements app (OData V4) on LearningPathways. The pages are set in `webapp/manifest.json`. The fields, tables and buttons come from `app/annotations.cds`, which all Fiori elements apps in this project share.

## Run

From the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/learningpathwayexperience/index.html and sign in as `alice` with an empty password. `npm run watch-learning-pathway-experience` starts the server and opens this app directly.
