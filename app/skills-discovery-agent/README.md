# Skills Discovery Agent

Lists the workers. Open one to read their background, edit their skills, and press **Discover Skills** to run the Skills Discovery agent on the background text. Every skill it finds comes with the words it was found in.

An SAP Fiori elements app (OData V4) on WorkerProfiles. The pages are set in `webapp/manifest.json`. The fields, tables and buttons come from `app/annotations.cds`, which all Fiori elements apps in this project share.

## Run

From the project root:

```bash
npm install
npm run dev
```

Then open http://localhost:4004/skillsdiscoveryagent/index.html and sign in as `alice` with an empty password. `npm run watch-skills-discovery-agent` starts the server and opens this app directly.
