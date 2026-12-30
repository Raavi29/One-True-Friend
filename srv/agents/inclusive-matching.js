/**
 * Inclusive Matching Agent
 * 
 * Matches workers to opportunities using skill overlap, transferable skills,
 * and bias-aware scoring that values non-traditional experience.
 * 
 * AI Integration Boundary:
 *   - The `computeInclusiveScore` function is the LLM integration point.
 *   - Currently scores how well the worker covers the job's requirements.
 *   - To connect an LLM: replace with a prompt that evaluates holistic fit
 *     considering transferable skills, potential, and diversity factors.
 *   - Input contract:  { worker: WorkerProfile, job: Job, skills: Skill[] }
 *   - Output contract: { score: number, rationale: string, biasFlags: string[] }
 */
const cds = require('@sap/cds');
const { matchRequirements } = require('./skill-taxonomy');
const { loadWorkerSkills } = require('./worker-skills');

// What a met requirement is worth, by the kind of skill that meets it.
// Transferable skills count almost as much as formal ones, and informal
// experience is recognised, not dismissed.
const TYPE_WEIGHT = { formal: 1, transferable: 0.95, informal: 0.85 };

/**
 * AI Integration Point — computeInclusiveScore
 *
 * Each requirement the worker covers, with any kind of skill, is worth up to 90
 * points plus up to 10 for proficiency. The score is the average over all
 * requirements, each met by the skill that is worth most. Both parts matter: they
 * are why one more skill can raise the score but never lower it.
 * `traditionalScore` is what the same worker gets when only formal skills
 * count, which is what a keyword filter on a CV would see.
 */
async function computeInclusiveScore(workerSkills, job) {
  const requirements = matchRequirements(workerSkills, job, pointsFor);
  const met = requirements.filter(r => r.skill);
  const score = scoreOf(requirements);
  const traditionalScore = scoreOf(matchRequirements(workerSkills.filter(s => s.type === 'formal'), job, pointsFor));

  const matchedDetails = met.map(r => ({
    name: r.skill.name,
    type: r.skill.type,
    proficiency: r.skill.proficiency || 3,
    meets: r.requirement
  }));
  const missing = requirements.filter(r => !r.skill).map(r => r.requirement);

  // Bias flags: detect if formal-only screening would have excluded this worker
  const biasFlags = [];
  if (score - traditionalScore > 15) {
    biasFlags.push('inclusive-uplift: transferable/informal skills significantly improved match');
  }
  if (met.length > 0 && !workerSkills.some(s => s.type === 'formal')) {
    biasFlags.push('non-traditional-candidate: no formal credentials but relevant experience');
  }
  if (traditionalScore < 30 && score >= 50) {
    biasFlags.push('traditional-screening-risk: would be filtered out by keyword-only matching');
  }

  const rationale = [
    `Meets ${met.length} of ${requirements.length} requirements`,
    ...matchedDetails.map(m =>
      `${m.meets === m.name ? m.name : `${m.meets} through ${m.name}`} (${m.type}, ${m.proficiency}/5)`),
    ...(missing.length > 0 ? [`Missing: ${missing.join(', ')}`] : []),
    `Formal skills alone would score ${traditionalScore}%`
  ].join('. ');

  return { score, traditionalScore, rationale, biasFlags, matchedDetails, missing };
}

/** What a skill is worth for one requirement, out of 100. */
function pointsFor(skill, strength) {
  return strength * (TYPE_WEIGHT[skill.type] ?? 1) * 90 + (skill.proficiency || 3) * 2;
}

function scoreOf(requirements) {
  if (requirements.length === 0) return 0;
  const points = requirements.reduce((sum, r) => sum + (r.skill ? pointsFor(r.skill, r.strength) : 0), 0);
  return Math.min(100, Math.round(points / requirements.length));
}

/**
 * Main agent execution function.
 */
async function execute({ workerID, jobID, db, marketIntelligenceOutput }) {
  const { WorkerProfiles, Jobs, Applications } = db.entities('One_True_Friend_Win');

  // 1. Load worker's skills with type info
  const worker = await SELECT.one.from(WorkerProfiles).columns('ID', 'status').where({ ID: workerID });
  const workerSkills = await loadWorkerSkills(workerID, db);

  if (workerSkills.length === 0) {
    return {
      status: 'completed',
      outputData: { matches: [], message: 'No skills on profile' },
      resultSummary: 'No skills available for matching',
      confidence: 0,
      flags: 'no-skills',
      requiresHumanReview: false
    };
  }

  // 2. Determine target jobs
  let targetJobs = [];
  if (jobID) {
    const job = await SELECT.one.from(Jobs).where({ ID: jobID });
    if (job) targetJobs = [job];
  } else if (marketIntelligenceOutput && marketIntelligenceOutput.opportunities) {
    const topIDs = marketIntelligenceOutput.opportunities
      .slice(0, 5)
      .map(o => o.jobID)
      .filter(Boolean);
    if (topIDs.length > 0) {
      targetJobs = await SELECT.from(Jobs).where({ ID: { in: topIDs } });
    }
  }

  if (targetJobs.length === 0) {
    // Fall back to all open jobs
    targetJobs = await SELECT.from(Jobs).where({ status: 'open' }).limit(10);
  }

  // 3. Score each job inclusively
  const matches = [];
  for (const job of targetJobs) {
    const result = await computeInclusiveScore(workerSkills, job);
    matches.push({
      jobID: job.ID,
      jobTitle: job.title,
      employer_ID: job.employer_ID,
      ...result
    });
  }

  // Sort by score descending
  matches.sort((a, b) => b.score - a.score);

  // 4. Refresh the score of existing applications, also when it went down, and
  // create applications for good matches. An inactive worker has not
  // agreed to be put forward, so nothing is created for them.
  for (const match of matches) {
    const existing = await SELECT.one.from(Applications)
      .where({ job_ID: match.jobID, worker_ID: workerID });
    if (existing) {
      // Keep the status: a re-run must not undo an interview or a rejection
      if (existing.matchScore !== match.score) {
        await UPDATE(Applications).set({ matchScore: match.score }).where({ ID: existing.ID });
      }
    } else if (match.score >= 40 && worker?.status === 'active') {
      await INSERT.into(Applications).entries({
        ID: cds.utils.uuid(),
        applicationsID: `app-${cds.utils.uuid().substring(0, 8)}`,
        status: 'matched',
        matchScore: match.score,
        job_ID: match.jobID,
        worker_ID: workerID
      });
    }
  }

  // 5. Build result
  const topMatch = matches[0];
  const biasAlertsCount = matches.reduce((c, m) => c + m.biasFlags.length, 0);
  const avgScore = matches.length > 0
    ? Math.round(matches.reduce((s, m) => s + m.score, 0) / matches.length)
    : 0;

  const flags = [];
  if (biasAlertsCount > 0) flags.push(`bias-alerts:${biasAlertsCount}`);
  if (matches.some(m => m.biasFlags.some(f => f.includes('traditional-screening-risk')))) {
    flags.push('traditional-bias-risk');
  }
  const needsReview = flags.includes('traditional-bias-risk');

  return {
    status: 'completed',
    outputData: {
      matches: matches.slice(0, 10),
      biasAlertsCount,
      topMatchScore: topMatch ? topMatch.score : 0
    },
    resultSummary: `${matches.length} jobs scored, top match: ${topMatch ? topMatch.jobTitle : 'none'} (${topMatch ? topMatch.score : 0}%), ${biasAlertsCount} bias alerts`,
    confidence: avgScore,
    flags: flags.join(','),
    requiresHumanReview: needsReview,
    humanReviewNote: needsReview ? 'Traditional screening would have excluded this candidate. Review inclusive match rationale.' : ''
  };
}

module.exports = { execute, computeInclusiveScore };
