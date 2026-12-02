# One True Friend

**A multi-agent workforce intelligence platform that helps people with non-traditional backgrounds get seen for the skills they actually have.**

Built on SAP Cloud Application Programming Model (CAP) and SAP Fiori for the SAP HackFest 2026 Grand Finale.

Many capable workers (caregivers, informal-sector workers, career switchers) never get past a keyword filter because their experience doesn't look like a CV. One True Friend takes a free-text description of someone's background, turns it into structured skills, matches them to jobs with scoring that counts transferable skills, audits the employer's job posting for bias, and checks the whole result against compliance rules before anyone acts on it.

## How it works

A single action, `runOrchestration(workerID, jobID)`, runs six agents in sequence. Each agent's output is passed forward and every run is stored as an `AgentRuns` record with its input, output, confidence and flags.

| # | Agent | What it does |
|---|-------|--------------|
| 1 | **Skills Discovery** | Reads a worker's background narrative and extracts formal, transferable and informal skills against a skill taxonomy |
| 2 | **Market Intelligence** | Scores open jobs against the worker's skills to find where they fit |
| 3 | **Learning Pathway** | Finds skill gaps for the target job and recommends learning pathways to close them |
| 4 | **Inclusive Matching** | Scores worker to job fit with weighting that values transferable and informal skills, not just formal ones |
| 5 | **Employer Readiness / Bias Audit** | Scans job postings for gendered language, age bias and inflated experience requirements, and gives the employer a readiness score |
| 6 | **Compliance** | Checks the pipeline result against data-governance, matching, bias, audit and quality rules |

Design choices worth noting:

- **Human in the loop.** Any agent can set `requiresHumanReview`. If one does, the orchestration ends as `review-needed` instead of `completed`.
- **Graceful degradation.** If one agent fails, the pipeline records the error and keeps going with the remaining agents.
- **Audit trail.** Every agent execution, and every create, update or delete on workers, skills, jobs, applications and employers, writes to `AuditLogs`.
- **Clear AI boundary.** Each agent currently runs deterministic logic (pattern matching and weighted scoring) behind a single documented function with fixed input and output contracts, so it can be swapped for an LLM call (for example SAP AI Core / Generative AI Hub) without touching the orchestrator.

## Apps

Fiori apps in `app/`:

- **Career Orchestrator** (`com.career.orchestrator`, UI5 + TypeScript): runs the pipeline, plus employer dashboard and opportunity creation views
- **Skills Discovery Agent**
- **Learning Pathways**
- **Employer Readiness Audit**
- **Surveyor Dashboard**
- **Workforce Intelligence** dashboard

## Tech stack

SAP CAP (`@sap/cds` 9, Node.js) · CDS data model with OData V4 and draft · SAP Fiori elements and SAPUI5 (TypeScript) · SQLite for local development, SAP HANA Cloud for production · XSUAA authentication

## Project layout

```
db/            CDS data model (schema.cds) and sample CSV data
srv/           Service definition and handlers
srv/agents/    Orchestrator and the six agents
app/           Fiori / UI5 front-end apps
test/          Test scaffolding and test data
```

## Run locally

Requires Node.js and the CAP CLI (`npm i -g @sap/cds-dk`).

```bash
npm install
cds watch
```

Then open http://localhost:4004. The service is served at `/service/one_True_Friend_Win` and loads sample data from `db/data`. To open a specific app directly, use the matching script, for example:

```bash
npm run watch-skills-discovery-agent
```

## Author

Parneet Kaur ([@Raavi29](https://github.com/Raavi29)) · [raavi29.github.io](https://raavi29.github.io)
