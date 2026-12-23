/**
 * Service handler for one_True_Friend_WinSrv
 *
 * Wires CDS actions to the agent orchestration engine and
 * provides automatic audit logging for entity changes.
 */
const cds = require('@sap/cds');
const orchestrator = require('./agents/orchestrator');
const skillsDiscovery = require('./agents/skills-discovery');
const { auditJobs, auditJobPostingForBias } = require('./agents/employer-readiness');
const { computeInclusiveScore } = require('./agents/inclusive-matching');
const { loadWorkerSkills } = require('./agents/worker-skills');

const APPLICATION_STATUSES = ['matched', 'interview', 'hired', 'rejected'];

// Entities with a readable business ID next to their UUID
const BUSINESS_IDS = {
  Users: 'user', Roles: 'role', WorkerProfiles: 'profile', Skills: 'skill', SkillCategories: 'cat',
  SkillEvidence: 'evidence', Jobs: 'job', Employers: 'emp', Applications: 'app', SkillGaps: 'gap',
  LearningPathways: 'lp', Households: 'household'
};

const shortID = prefix => `${prefix}-${cds.utils.uuid().substring(0, 8)}`;

module.exports = class CareerOrchestratorService extends cds.ApplicationService {

  async init() {
    const db = await cds.connect.to('db');
    const {
      AuditLogs, WorkerProfiles, Users, Jobs, Employers, Applications,
      BiasFlags, PersonSurveys, OrchestrationRuns
    } = db.entities('One_True_Friend_Win');

    /** Read one row by ID, or reject the request with 400 / 404. */
    const mustFind = async (req, entity, ID, label) => {
      if (!ID) return req.reject(400, `${label} ID is required`);
      const row = await SELECT.one.from(entity).where({ ID });
      return row || req.reject(404, `${label} ${ID} not found`);
    };

    const audit = (action, user_ID = null) => INSERT.into(AuditLogs).entries({
      ID: cds.utils.uuid(),
      auditLogsID: shortID('audit'),
      action,
      timestamp: new Date().toISOString(),
      user_ID
    });

    // ─── Orchestration ────────────────────────────────────────────────
    this.on('runOrchestration', async (req) => {
      const { workerID, jobID } = req.data;
      await mustFind(req, WorkerProfiles, workerID, 'Worker');
      if (jobID) await mustFind(req, Jobs, jobID, 'Job');
      return orchestrator.runPipeline({ workerID, jobID: jobID || null, db });
    });

    this.on('runSingleAgent', async (req) => {
      const { orchestrationID, agentName } = req.data;
      await mustFind(req, OrchestrationRuns, orchestrationID, 'Orchestration');
      if (!orchestrator.AGENT_PIPELINE.some(a => a.name === agentName)) {
        return req.reject(400, `agentName must be one of: ${orchestrator.AGENT_PIPELINE.map(a => a.name).join(', ')}`);
      }
      return orchestrator.runSingleAgent({ orchestrationID, agentName, db });
    });

    this.on('getOrchestrationStatus', async (req) => {
      await mustFind(req, OrchestrationRuns, req.data.orchestrationID, 'Orchestration');
      return orchestrator.loadOrchestration(req.data.orchestrationID, db);
    });

    this.on('completeReview', async (req) => {
      const { orchestrationID, decision, note } = req.data;
      const run = await mustFind(req, OrchestrationRuns, orchestrationID, 'Orchestration');
      if (!['approved', 'rejected'].includes(decision)) return req.reject(400, 'decision must be approved or rejected');
      if (decision === 'rejected' && !note?.trim()) return req.reject(400, 'A rejection needs a note');
      if (run.status !== 'review-needed') return req.reject(409, `This run is ${run.status}, so there is nothing to review`);

      await UPDATE(OrchestrationRuns).set({
        status: decision === 'approved' ? 'completed' : 'rejected',
        reviewDecision: decision,
        reviewNote: note || null,
        reviewedBy: req.user.id,
        reviewedAt: new Date().toISOString()
      }).where({ ID: orchestrationID });
      await audit(`Review ${decision}: ${orchestrationID}`);
      return orchestrator.loadOrchestration(orchestrationID, db);
    });

    this.on('discoverSkills', 'WorkerProfiles', async (req) => {
      const { ID } = req.params.at(-1);
      await mustFind(req, WorkerProfiles, ID, 'Worker');
      const result = await skillsDiscovery.execute({ workerID: ID, db });
      await audit(`Agent SkillsDiscovery executed: ${result.status}`);
      req.notify(result.resultSummary);
      return SELECT.one.from(req.subject);
    });

    // ─── Bias audit ───────────────────────────────────────────────────
    this.on('runBiasAudit', 'Employers', async (req) => {
      const { ID } = req.params.at(-1);
      await mustFind(req, Employers, ID, 'Employer');
      const jobs = await SELECT.from(Jobs).where({ employer_ID: ID, status: 'open' });
      const audits = await auditJobs(jobs, db);
      const found = audits.reduce((sum, a) => sum + a.biasIndicators.length, 0);
      req.notify(`${jobs.length} open postings checked, ${found} findings`);
      return SELECT.one.from(req.subject);
    });

    const decideFlag = status => async (req) => {
      const { ID } = req.params.at(-1);
      await mustFind(req, BiasFlags, ID, 'Bias flag');
      if (status === 'dismissed' && !req.data.note?.trim()) return req.reject(400, 'Say why the finding is dismissed');
      await UPDATE(BiasFlags).set({
        status,
        reviewNote: req.data.note || null,
        reviewedBy: req.user.id,
        reviewedAt: new Date().toISOString()
      }).where({ ID });
      await audit(`Bias flag ${status}: ${ID}`);
      return SELECT.one.from(req.subject);
    };
    this.on('confirmFlag', 'BiasFlags', decideFlag('confirmed'));
    this.on('dismissFlag', 'BiasFlags', decideFlag('dismissed'));

    // A posting is audited as soon as it is saved
    this.after(['CREATE', 'UPDATE'], 'Jobs', async (_, req) => {
      const job = await SELECT.one.from(Jobs).where({ ID: keyOf(req) });
      if (job?.status === 'open') await auditJobs([job], db);
    });

    // ─── Employer side ────────────────────────────────────────────────
    this.on('createOpportunity', async (req) => {
      const { employerID, opportunity } = req.data;
      await mustFind(req, Employers, employerID, 'Employer');
      if (!opportunity?.title?.trim()) return req.reject(400, 'title is required');

      const ID = cds.utils.uuid();
      // Through the service, so that validation, auditing and logging apply
      await this.run(INSERT.into(this.entities.Jobs).entries({
        ...opportunity, ID, employer_ID: employerID, status: 'open'
      }));
      return SELECT.one.from(Jobs).where({ ID });
    });

    this.on('findTalent', async (req) => {
      const job = await mustFind(req, Jobs, req.data.jobID, 'Job');
      const { biasIndicators, readinessScore } = await auditJobPostingForBias(job);

      const workers = await SELECT.from(WorkerProfiles)
        .columns(w => { w.ID, w.workerProfilesID, w.user(u => { u.name }) })
        .where({ status: 'active' });

      const candidates = [];
      for (const worker of workers) {
        const match = await computeInclusiveScore(await loadWorkerSkills(worker.ID, db), job);
        if (match.score === 0) continue;
        candidates.push({
          workerID: worker.ID,
          profileID: worker.workerProfilesID,
          name: worker.user?.name || worker.workerProfilesID,
          score: match.score,
          formalOnlyScore: match.traditionalScore,
          matchedSkills: match.matchedDetails.map(m => m.meets),
          missingSkills: match.missing,
          rationale: match.rationale
        });
      }
      candidates.sort((a, b) => b.score - a.score);

      return {
        jobID: job.ID,
        jobTitle: job.title,
        readinessScore,
        biasFindings: biasIndicators,
        candidates
      };
    });

    this.on('getEmployerDashboard', async (req) => {
      const employer = await mustFind(req, Employers, req.data.employerID, 'Employer');
      const jobs = await SELECT.from(Jobs).where({ employer_ID: employer.ID });
      const open = jobs.filter(j => j.status === 'open');
      const jobIDs = jobs.map(j => j.ID);
      const applications = jobIDs.length ? await SELECT.from(Applications).where({ job_ID: { in: jobIDs } }) : [];
      const reviews = jobIDs.length
        ? await SELECT.from(OrchestrationRuns).columns('ID').where({ job_ID: { in: jobIDs }, status: 'review-needed' })
        : [];
      const flags = await SELECT.from(BiasFlags).columns('ID').where({ employer_ID: employer.ID, status: 'open' });

      const openings = open.reduce((sum, j) => sum + (j.openings || 1), 0);
      const openIDs = new Set(open.map(j => j.ID));
      const hired = applications.filter(a => a.status === 'hired' && openIDs.has(a.job_ID)).length;

      return {
        employerID: employer.ID,
        name: employer.name,
        industry: employer.industry,
        activeOpportunities: open.length,
        openPositions: Math.max(0, openings - hired),
        recommendedMatches: applications.filter(a => a.status === 'matched').length,
        fulfilmentPercent: openings ? Math.min(100, Math.round(hired / openings * 100)) : 0,
        readinessScore: employer.readinessScore,
        openBiasFlags: flags.length,
        runsAwaitingReview: reviews.length
      };
    });

    this.on('setApplicationStatus', async (req) => {
      const { applicationID, status } = req.data;
      await mustFind(req, Applications, applicationID, 'Application');
      if (!APPLICATION_STATUSES.includes(status)) {
        return req.reject(400, `status must be one of: ${APPLICATION_STATUSES.join(', ')}`);
      }
      await UPDATE(Applications).set({ status }).where({ ID: applicationID });
      await audit(`Application ${status}: ${applicationID}`);
      return SELECT.one.from(Applications).where({ ID: applicationID });
    });

    // ─── Field surveys ────────────────────────────────────────────────
    this.on('registerWorker', 'PersonSurveys', async (req) => {
      const { ID } = req.params.at(-1);
      const survey = await mustFind(req, PersonSurveys, ID, 'Survey');
      if (!survey.consentGiven) return req.reject(400, `${survey.personName} has not given consent`);
      if (survey.workerProfile_ID) return req.reject(409, `${survey.personName} is already registered`);

      const userID = cds.utils.uuid();
      const workerID = cds.utils.uuid();
      await INSERT.into(Users).entries({
        ID: userID, usersID: shortID('user'), name: survey.personName, role: 'Job Seeker'
      });
      await INSERT.into(WorkerProfiles).entries({
        ID: workerID, workerProfilesID: shortID('profile'), user_ID: userID,
        status: 'active', backgroundNarrative: survey.capabilities
      });
      await UPDATE(PersonSurveys).set({ workerProfile_ID: workerID }).where({ ID });
      await audit(`Registered worker from survey: ${workerID}`, userID);
      req.notify(`${survey.personName} is now a worker profile. Run the agents from the Career Orchestrator.`);
      return SELECT.one.from(req.subject);
    });

    // ─── Business IDs ─────────────────────────────────────────────────
    for (const [entityName, prefix] of Object.entries(BUSINESS_IDS)) {
      const entity = this.entities[entityName];
      const field = Object.keys(entity.elements).find(name => name.toLowerCase() === `${entityName.toLowerCase()}id`);
      const fill = req => { req.data[field] ??= shortID(prefix); };
      this.before('CREATE', entity, fill);
      this.before('NEW', entity.drafts, fill);
    }

    // ─── Automatic audit logging for key entities ─────────────────────
    for (const entityName of ['WorkerProfiles', 'Skills', 'Jobs', 'Applications', 'Employers', 'Households']) {
      this.after('CREATE', entityName, (_, req) => audit(`Created ${entityName}: ${keyOf(req)}`));
      this.after('UPDATE', entityName, (_, req) => audit(`Updated ${entityName}: ${keyOf(req)}`));
      this.after('DELETE', entityName, (_, req) => audit(`Deleted ${entityName}: ${keyOf(req)}`));
    }

    return super.init();
  }
};

/** The ID of the row a CREATE, UPDATE or DELETE request is about. */
function keyOf(req) {
  const param = req.params?.at(-1);
  return req.data?.ID ?? param?.ID ?? param;
}
