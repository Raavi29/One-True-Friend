/**
 * The OData service end to end: real HTTP requests against the CAP server
 * with the sample data in an in-memory SQLite database.
 */
process.env.CDS_PLUGIN_UI5_ACTIVE = 'false'; // the UI apps are not needed here

const { describe, it, before, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const cds = require('@sap/cds');
const skillsDiscovery = require('../srv/agents/skills-discovery');

const { GET, POST, PATCH, DELETE, axios, data } = cds.test(__dirname + '/..');
axios.defaults.auth = { username: 'alice', password: '' };
axios.defaults.validateStatus = () => true;

const SRV = '/service/one_True_Friend_Win';
const id = (block, n) => block.replace(/(.)/, '$1$1$1$1$1$1$1$1-$1$1$1$1-$1$1$1$1-$1$1$1$1-') + String(n).padStart(12, '0');
const worker = n => id('6', n), job = n => id('9', n), employer = n => id('5', n), survey = n => id('f', n);

const action = async (name, body = {}) => {
  const res = await POST(`${SRV}/${name}`, body);
  assert.ok(res.status < 300, `${name}: ${res.status} ${res.data?.error?.message}`);
  return res.data;
};
const run = (workerNo, jobNo) =>
  action('runOrchestration', { workerID: worker(workerNo), ...(jobNo && { jobID: job(jobNo) }) });
const agentRun = (orchestration, name) => orchestration.agentRuns.find(r => r.agentName === name);
const list = async path => (await GET(`${SRV}/${path}`)).data.value;

describe('One True Friend service', () => {
  before(() => data.autoReset?.(false));
  beforeEach(() => data.reset());

  describe('Sample data', () => {
    it('loads, and every reference points at a real row', async () => {
      const db = await cds.connect.to('db');
      const broken = [];
      for (const [name, entity] of Object.entries(db.entities('One_True_Friend_Win'))) {
        for (const el of Object.values(entity.elements || {})) {
          if (!el.isAssociation || !el.keys) continue;
          const fk = `${el.name}_ID`;
          const rows = await SELECT.from(entity).columns(fk).where(`${fk} is not null`);
          for (const row of rows) {
            if (!await SELECT.one.from(el.target).where({ ID: row[fk] })) broken.push(`${name}.${fk} = ${row[fk]}`);
          }
        }
      }
      assert.deepEqual(broken, []);
      assert.equal((await list('WorkerProfiles')).length, 5);
    });

    it('stores the same readiness scores and bias flags the audit gives', async () => {
      const flagsBefore = await list('BiasFlags?$orderby=ID');
      for (const e of await list('Employers')) {
        const res = await action(`Employers(ID=${e.ID},IsActiveEntity=true)/one_True_Friend_WinSrv.runBiasAudit`);
        assert.equal(res.readinessScore, e.readinessScore, e.name);
      }
      assert.deepEqual(await list('BiasFlags?$orderby=ID'), flagsBefore);
    });
  });

  it('rejects anonymous requests', async () => {
    const res = await GET(`${SRV}/WorkerProfiles`, { auth: false });
    assert.equal(res.status, 401);
  });

  describe('Orchestration', () => {
    it('runs all six agents in order and completes a clean match', async () => {
      const result = await run(2, 1); // self-taught developer, Software Developer job
      assert.deepEqual(result.agentRuns.map(r => r.agentName),
        ['SkillsDiscovery', 'MarketIntelligence', 'LearningPathway', 'InclusiveMatching', 'EmployerReadiness', 'Compliance']);
      assert.ok(result.agentRuns.every(r => r.status === 'completed'));
      assert.equal(result.status, 'completed');

      const { matches: [match] } = JSON.parse(agentRun(result, 'InclusiveMatching').outputData);
      assert.ok(match.score >= 80, `score was ${match.score}`);
    });

    it('stores the discovered skills, gaps, pathways and application', async () => {
      await run(1); // ran a family restaurant
      const skills = await list(`WorkerSkills?$filter=worker_ID eq ${worker(1)}&$expand=skill`);
      const culinary = skills.find(s => s.skill.name === 'Culinary Skills');
      assert.equal(culinary.source, 'agent-discovered');
      assert.match(culinary.evidenceText, /restaurant/);

      const applications = await list(`Applications?$filter=worker_ID eq ${worker(1)} and status eq 'matched'`);
      assert.ok(applications.some(a => a.job_ID === job(7)), 'matched to the kitchen coordinator job');

      const pathways = await list(`LearningPathways?$expand=skillGap&$filter=skillGap/worker_ID eq ${worker(1)}`);
      assert.ok(pathways.length > 0);
      assert.ok(pathways.every(p => p.url.startsWith('https://')));
    });

    it('gives the same answer when it runs twice, without duplicates', async () => {
      const first = await run(1, 5), second = await run(1, 5);
      for (const name of ['MarketIntelligence', 'InclusiveMatching', 'Compliance']) {
        assert.equal(agentRun(second, name).resultSummary, agentRun(first, name).resultSummary);
      }
      const skills = await list(`WorkerSkills?$filter=worker_ID eq ${worker(1)}`);
      assert.equal(new Set(skills.map(s => s.skill_ID)).size, skills.length);
    });

    it('asks for a review when a worker has not given consent, and creates nothing for them', async () => {
      const before = (await list(`Applications?$filter=worker_ID eq ${worker(4)}`)).length;
      const result = await run(4, 4); // inactive profile
      assert.equal(result.status, 'review-needed');
      assert.match(agentRun(result, 'Compliance').humanReviewNote, /DATA-001/);
      assert.equal((await list(`Applications?$filter=worker_ID eq ${worker(4)}`)).length, before);
    });

    it('updates the score of an application without undoing an interview', async () => {
      const app001 = async () => (await list(`Applications?$filter=applicationsID eq 'app-001'`))[0];
      const { ID, matchScore } = await app001(); // Bob Smith for Software Developer
      await action('setApplicationStatus', { applicationID: ID, status: 'interview' });
      await run(2, 1);
      const after = await app001();
      assert.equal(after.status, 'interview');
      assert.ok(after.matchScore > matchScore);
    });

    it('updates the score of an application even when the match is no longer good', async () => {
      const app001 = async () => (await list(`Applications?$filter=applicationsID eq 'app-001'`))[0];
      const { Jobs } = (await cds.connect.to('db')).entities('One_True_Friend_Win');
      await run(2, 1);
      assert.ok((await app001()).matchScore > 40);
      await UPDATE(Jobs).set({ requiredSkills: 'Culinary Skills' }).where({ ID: job(1) });
      await run(2, 1); // Bob Smith is a developer
      assert.equal((await app001()).matchScore, 0);
    });

    it('keeps going when an agent breaks, reports the failure, and recovers on a re-run', async t => {
      const broken = t.mock.method(skillsDiscovery, 'execute', async () => { throw new Error('model offline'); });
      const result = await run(2, 1);
      assert.equal(result.status, 'failed');
      assert.equal(agentRun(result, 'SkillsDiscovery').errorMessage, 'model offline');
      assert.equal(agentRun(result, 'InclusiveMatching').status, 'completed');
      assert.match(JSON.stringify(JSON.parse(agentRun(result, 'Compliance').outputData).warnings), /AUDIT-001/);

      broken.mock.restore();
      const rerun = await action('runSingleAgent', { orchestrationID: result.ID, agentName: 'SkillsDiscovery' });
      assert.equal(rerun.status, 'completed');
      const { data: after } = await GET(`${SRV}/getOrchestrationStatus(orchestrationID=${result.ID})`);
      assert.equal(after.status, 'completed');
      assert.equal(after.agentRuns.length, 7);
    });

    it('writes an audit log entry per agent for the right person', async () => {
      await run(2, 1);
      const logs = await list(`AuditLogs?$filter=startswith(action,'Agent')&$expand=user`);
      assert.equal(logs.length, 6);
      assert.ok(logs.every(l => l.user.name === 'Bob Smith'));
    });

    it('answers 400 and 404 for bad input', async () => {
      const status = async (name, body) => (await POST(`${SRV}/${name}`, body)).status;
      assert.equal(await status('runOrchestration', {}), 400);
      assert.equal(await status('runOrchestration', { workerID: worker(99) }), 404);
      assert.equal(await status('runOrchestration', { workerID: worker(1), jobID: job(99) }), 404);
      assert.equal(await status('runSingleAgent', { orchestrationID: worker(1), agentName: 'Compliance' }), 404);
      const { ID } = await run(2, 1);
      assert.equal(await status('runSingleAgent', { orchestrationID: ID, agentName: 'Nobody' }), 400);
    });
  });

  describe('Human review', () => {
    it('approves or rejects a run once, with a note for a rejection', async () => {
      const { ID } = await run(4, 4);
      const review = body => POST(`${SRV}/completeReview`, { orchestrationID: ID, ...body });
      assert.equal((await review({ decision: 'maybe' })).status, 400);
      assert.equal((await review({ decision: 'rejected' })).status, 400);

      const { data: done } = await review({ decision: 'rejected', note: 'No consent on file' });
      assert.equal(done.status, 'rejected');
      assert.equal(done.reviewedBy, 'alice');
      assert.equal((await review({ decision: 'approved' })).status, 409);
    });

    it('lets a person settle bias flags, which clears the compliance violation', async () => {
      const compliance = async () => agentRun(await run(1, 6), 'Compliance').outputData;
      assert.match(await compliance(), /BIAS-001/);

      const flags = await list(`BiasFlags?$filter=job_ID eq ${job(6)}`);
      assert.equal(flags.length, 5);
      const decide = (flag, name, note) =>
        POST(`${SRV}/BiasFlags(${flag.ID})/one_True_Friend_WinSrv.${name}`, { note });
      assert.equal((await decide(flags[0], 'dismissFlag')).status, 400);
      for (const flag of flags) {
        const res = await decide(flag, 'confirmFlag', 'Will be reworded');
        assert.equal(res.data.status, 'confirmed');
      }

      assert.doesNotMatch(await compliance(), /BIAS-001/);
      assert.equal((await list(`BiasFlags?$filter=job_ID eq ${job(6)}`)).length, 5, 'decided flags stay, none are raised again');
    });
  });

  describe('Employers', () => {
    const opportunity = {
      title: 'Bakery Assistant', description: 'Join our young team.', requiredSkills: 'Culinary Skills,Customer Service', openings: 2
    };

    it('posts an opportunity, audits it and ranks workers for it', async () => {
      await run(1);
      const created = await action('createOpportunity', { employerID: employer(1), opportunity });
      assert.equal(created.status, 'open');
      assert.match(created.jobsID, /^job-/);

      const { data: talent } = await GET(`${SRV}/findTalent(jobID=${created.ID})`);
      assert.deepEqual(talent.biasFindings.map(b => b.type), ['age-bias']);
      assert.equal(talent.candidates[0].name, 'Alice Johnson');
      assert.equal(talent.candidates[0].formalOnlyScore, 0);
      assert.ok(talent.candidates.every(c => c.workerID !== worker(4)), 'inactive workers are not offered');

      const [flag] = await list(`BiasFlags?$filter=job_ID eq ${created.ID}`);
      assert.equal(flag.matchedText, 'young');
      const [log] = await list(`AuditLogs?$filter=action eq 'Created Jobs: ${created.ID}'`);
      assert.ok(log);
    });

    it('needs a title and a real employer', async () => {
      const post = body => POST(`${SRV}/createOpportunity`, body);
      assert.equal((await post({ employerID: employer(1), opportunity: { title: ' ' } })).status, 400);
      assert.equal((await post({ employerID: employer(99), opportunity })).status, 404);
    });

    it('counts hires on the dashboard', async () => {
      const dashboard = async () => (await GET(`${SRV}/getEmployerDashboard(employerID=${employer(5)})`)).data;
      await run(3, 5);
      await run(1, 5);
      const start = await dashboard();
      assert.equal(start.activeOpportunities, 1);
      assert.equal(start.openPositions, 2);
      assert.equal(start.recommendedMatches, 1);
      assert.equal(start.fulfilmentPercent, 0);

      const [match] = await list(`Applications?$filter=job_ID eq ${job(5)} and status eq 'matched'`);
      assert.equal((await POST(`${SRV}/setApplicationStatus`, { applicationID: match.ID, status: 'promoted' })).status, 400);
      await action('setApplicationStatus', { applicationID: match.ID, status: 'hired' });
      const end = await dashboard();
      assert.equal(end.openPositions, 1);
      assert.equal(end.fulfilmentPercent, 50);
    });
  });

  describe('Surveys', () => {
    const register = n => POST(`${SRV}/PersonSurveys(ID=${survey(n)},IsActiveEntity=true)/one_True_Friend_WinSrv.registerWorker`, {});

    it('turns a consenting person into a worker the agents can use', async () => {
      const { data: done } = await register(1); // tailoring from home
      assert.ok(done.workerProfile_ID);
      const result = await action('runOrchestration', { workerID: done.workerProfile_ID });
      const { discoveredSkills } = JSON.parse(agentRun(result, 'SkillsDiscovery').outputData);
      assert.ok(discoveredSkills.some(s => s.name === 'Craftsmanship'));
      assert.equal((await register(1)).status, 409);
    });

    it('refuses without consent', async () => {
      const res = await register(2);
      assert.equal(res.status, 400);
      assert.match(res.data.error.message, /consent/);
    });
  });

  describe('Drafts and audit log', () => {
    const entity = (name, ID, active) => `${SRV}/${name}(ID=${ID},IsActiveEntity=${active})`;

    it('creates, edits and deletes a worker profile, and logs each step', async () => {
      const { data: draft } = await POST(`${SRV}/WorkerProfiles`, { backgroundNarrative: 'Drove a bus.' });
      assert.match(draft.workerProfilesID, /^profile-/, 'the readable ID is generated');
      const activate = () => POST(`${entity('WorkerProfiles', draft.ID, false)}/one_True_Friend_WinSrv.draftActivate`, {});
      assert.equal((await activate()).status, 201);

      await POST(`${entity('WorkerProfiles', draft.ID, true)}/one_True_Friend_WinSrv.draftEdit`, { PreserveChanges: true });
      await PATCH(entity('WorkerProfiles', draft.ID, false), { status: 'inactive' });
      assert.equal((await activate()).data.status, 'inactive');
      assert.equal((await DELETE(entity('WorkerProfiles', draft.ID, true))).status, 204);

      const logs = await list(`AuditLogs?$filter=contains(action,'${draft.ID}')`);
      assert.deepEqual(logs.map(l => l.action.split(' ')[0]).sort(), ['Created', 'Deleted', 'Updated']);
    });

    it('does not activate a job without a title', async () => {
      const { data: draft } = await POST(`${SRV}/Jobs`, { description: 'No title' });
      const res = await POST(`${entity('Jobs', draft.ID, false)}/one_True_Friend_WinSrv.draftActivate`, {});
      assert.equal(res.status, 400);
    });

    it('keeps the audit trail and agent results read-only', async () => {
      for (const name of ['AuditLogs', 'AgentRuns', 'OrchestrationRuns', 'BiasFlags']) {
        assert.equal((await POST(`${SRV}/${name}`, {})).status, 405, name);
      }
    });
  });

  describe('Allowed values', () => {
    it('offers every allowed value in the dropdowns, and nothing else', async () => {
      const { WorkerProfiles, Skills, WorkerSkills, Jobs, Applications, SkillGaps } = cds.entities('One_True_Friend_Win');
      const fields = {
        'worker-status': WorkerProfiles.elements.status, 'skill-type': Skills.elements.skillType,
        'skill-source': WorkerSkills.elements.source, 'job-status': Jobs.elements.status,
        'application-status': Applications.elements.status, 'severity': SkillGaps.elements.severity
      };
      const codes = await list('Codes');
      for (const [name, element] of Object.entries(fields)) {
        const allowed = Object.entries(element.enum).map(([key, value]) => value.val ?? key).sort();
        assert.deepEqual(codes.filter(c => c.list === name).map(c => c.code).sort(), allowed, name);
      }
      assert.deepEqual([...new Set(codes.map(c => c.list))].sort(), Object.keys(fields).sort());
    });

    const at = (name, ID, active) => `${SRV}/${name}(ID=${ID},IsActiveEntity=${active})`;
    const activate = (name, ID) => POST(`${at(name, ID, false)}/one_True_Friend_WinSrv.draftActivate`, {});

    it('rejects a status that does not exist', async () => {
      const { data: draft } = await POST(`${SRV}/Jobs`, { title: 'Baker', status: 'maybe' });
      assert.equal((await activate('Jobs', draft.ID)).status, 400);
      await PATCH(at('Jobs', draft.ID, false), { status: 'closed' });
      assert.equal((await activate('Jobs', draft.ID)).status, 201);
    });

    it('keeps learning progress between 0 and 100', async () => {
      const [{ ID }] = await list('LearningPathways');
      await POST(`${at('LearningPathways', ID, true)}/one_True_Friend_WinSrv.draftEdit`, { PreserveChanges: true });
      await PATCH(at('LearningPathways', ID, false), { progress: 101 });
      assert.equal((await activate('LearningPathways', ID)).status, 400);
      await PATCH(at('LearningPathways', ID, false), { progress: 100 });
      const res = await activate('LearningPathways', ID);
      assert.equal(res.status, 200);
      assert.equal(res.data.progressCriticality, 3);
    });
  });
});
