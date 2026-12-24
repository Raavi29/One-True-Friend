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
| 4 | **Inclusive Matching** | Scores how much of a job's requirements a worker covers, counting transferable and informal skills, and shows what a filter on formal skills alone would have given |
| 5 | **Employer Readiness / Bias Audit** | Scans job postings for gendered language, age bias and inflated experience requirements, and gives the employer a readiness score |
| 6 | **Compliance** | Checks the pipeline result against data-governance, matching, bias, audit and quality rules |

Design choices worth noting:

- **Human in the loop.** Any agent can set `requiresHumanReview`. If one does, the orchestration ends as `review-needed` instead of `completed`, and a person approves or rejects it with a note. Bias findings are confirmed or dismissed the same way.
- **Consent first.** The agents only work with active workers. A person from a field survey becomes a worker only after giving consent.
- **Graceful degradation.** If one agent fails, the pipeline records the error and keeps going with the remaining agents.
- **Audit trail.** Every agent execution, and every create, update or delete on workers, skills, jobs, applications and employers, writes to `AuditLogs`.
- **Clear AI boundary.** Each agent currently runs deterministic logic (pattern matching and weighted scoring) behind a single documented function with fixed input and output contracts, so it can be swapped for an LLM call (for example SAP AI Core / Generative AI Hub) without touching the orchestrator.

## Apps

Seven apps in `app/`. The Career Orchestrator home page links to the other six.

| App | Address | What you do there |
|-----|---------|-------------------|
| **Career Orchestrator** | `/com.career.orchestrator/index.html` | Run the pipeline and review the result, see an employer's key figures, post a job and get a ranked list of workers |
| **Skills Discovery Agent** | `/skillsdiscoveryagent/index.html` | Find the skills in a worker's background text, with the words that show each one |
| **Learning Pathways** | `/learningpathwayexperience/index.html` | See which course closes whose skill gap, and track progress |
| **Employer Readiness Audit** | `/employerreadinessbiasaudit/index.html` | Check postings for biased wording and decide what happens with each finding |
| **Surveyor Dashboard** | `/surveyordashboard/index.html` | Register households, survey people, and turn a person into a worker |
| **Workforce Intelligence** | `/workforceintelligencedashboard/index.html` | Follow workers, matches, skill gaps and pipeline runs |
| **Workforce Data** | `/workforceintelligencedashboard1/index.html` | Look up and maintain workers, skills, jobs and the audit log |

The Career Orchestrator is written in TypeScript with SAPUI5. The other six are Fiori elements apps that share `app/annotations.cds`.

## Tech stack

SAP CAP (`@sap/cds` 9, Node.js) · CDS data model with OData V4 and draft · SAP Fiori elements and SAPUI5 (TypeScript) · SQLite for local development, SAP HANA Cloud for production · XSUAA authentication

## Project layout

```
db/            CDS data model (schema.cds) and sample CSV data
srv/           Service definition and handlers
srv/agents/    Orchestrator and the six agents
app/           Fiori / UI5 front-end apps
test/          Tests for the agents and the service
test/ui/       Browser tests for the seven apps
```

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:4004 and sign in as `alice` with an empty password. The service is served at `/service/one_True_Friend_Win`. The database is an in-memory SQLite with the made-up sample data from `db/data`, so every restart begins fresh.

The Fiori elements apps load SAPUI5 from SAP's CDN, and the Career Orchestrator downloads it from npm on its first start, so both need an internet connection.

## Tests

```bash
npm test                          # agents and service
npx playwright install chromium   # once, for the browser tests
npm run test:ui                   # opens and uses all seven apps in a browser
```

## Status

The agents are rule-based and run on sample data. The production profile is prepared for SAP HANA Cloud and XSUAA (`xs-security.json`), but the project has not been deployed to SAP BTP.

## Author

Parneet Kaur ([@Raavi29](https://github.com/Raavi29)) · [raavi29.github.io](https://raavi29.github.io)
