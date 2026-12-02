/**
 * Inclusive Matching Agent
 * 
 * Matches workers to opportunities using skill overlap, transferable skills,
 * and bias-aware scoring that values non-traditional experience.
 * 
 * AI Integration Boundary:
 *   - The `computeInclusiveScore` function is the LLM integration point.
 *   - Currently uses weighted multi-factor scoring.
 *   - To connect an LLM: replace with a prompt that evaluates holistic fit
 *     considering transferable skills, potential, and diversity factors.
 *   - Input contract:  { worker: WorkerProfile, job: Job, skills: Skill[] }
 *   - Output contract: { score: number, rationale: string, biasFlags: string[] }
 */
const cds = require('@sap/cds');

/**
 * AI Integration Point — computeInclusiveScore
 * 
 * Scores a worker-job match inclusively, weighting transferable and informal
 * skills alongside formal qualifications.
 */
async function computeInclusiveScore(workerSkills, job) {
  const jobText = `${job.title} ${job.description || ''} ${job.requiredSkills || ''}`.toLowerCase();

  let formalMatches = 0, transferableMatches = 0, informalMatches = 0;
  let formalTotal = 0, transferableTotal = 0, informalTotal = 0;
  const matchedDetails = [];

  for (const ws of workerSkills) {
    const type = ws.type || 'formal';
    if (type === 'formal') formalTotal++;
    else if (type === 'transferable') transferableTotal++;
    else informalTotal++;

    const skillWords = ws.name.toLowerCase().split(/\s+/);
    const matches = skillWords.some(word => word.length > 2 && jobText.includes(word));

    if (matches) {
      if (type === 'formal') formalMatches++;
      else if (type === 'transferable') transferableMatches++;
      else informalMatches++;
      matchedDetails.push({ name: ws.name, type, proficiency: ws.proficiency || 3 });
    }
  }

  // Inclusive scoring weights:
  //   Formal skills:       40% weight
  //   Transferable skills: 35% weight (valued almost equally)
  //   Informal skills:     25% weight (recognized, not dismissed)
  const formalScore = formalTotal > 0 ? (formalMatches / formalTotal) * 100 : 0;
  const transferableScore = transferableTotal > 0 ? (transferableMatches / transferableTotal) * 100 : 0;
  const informalScore = informalTotal > 0 ? (informalMatches / informalTotal) * 100 : 0;

  const weightedScore = Math.round(
    formalScore * 0.40 +
    transferableScore * 0.35 +
    informalScore * 0.25
  );

  // Proficiency bonus: higher proficiency in matched skills boosts score
  const avgProficiency = matchedDetails.length > 0
    ? matchedDetails.reduce((s, m) => s + m.proficiency, 0) / matchedDetails.length
    : 0;
  const proficiencyBonus = Math.round(avgProficiency * 2); // max +10

  const finalScore = Math.min(100, weightedScore + proficiencyBonus);

  // Bias flags: detect if traditional-only scoring would have excluded this worker
  const biasFlags = [];
  const traditionalScore = formalTotal > 0 ? Math.round((formalMatches / formalTotal) * 100) : 0;
  if (finalScore - traditionalScore > 15) {
    biasFlags.push('inclusive-uplift: transferable/informal skills significantly improved match');
  }
  if (formalTotal === 0 && (transferableTotal > 0 || informalTotal > 0)) {
    biasFlags.push('non-traditional-candidate: no formal credentials but relevant experience');
  }
  if (traditionalScore < 30 && finalScore >= 50) {
    biasFlags.push('traditional-screening-risk: would be filtered out by keyword-only matching');
  }

  // Build rationale
  const rationale = [
    `Formal: ${formalMatches}/${formalTotal} skills matched`,
    `Transferable: ${transferableMatches}/${transferableTotal} skills matched`,
    `Informal: ${informalMatches}/${informalTotal} skills matched`,
    `Avg proficiency of matches: ${avgProficiency.toFixed(1)}/5`,
    biasFlags.length > 0 ? `Bias notes: ${biasFlags.join('; ')}` : 'No bias flags'
  ].join('. ');

  return { score: finalScore, rationale, biasFlags, matchedDetails };
}

/**
 * Main agent execution function.
 */
async function execute({ workerID, jobID, db, marketIntelligenceOutput }) {
  const { WorkerSkills, Skills, Jobs, Applications, Employers } = db.entities('One_True_Friend_Win');

  // 1. Load worker's skills with type info
  const workerSkillLinks = await SELECT.from(WorkerSkills).where({ worker_ID: workerID });
  const skillIDs = workerSkillLinks.map(ws => ws.skill_ID);
  let skillEntities = [];
  if (skillIDs.length > 0) {
    skillEntities = await SELECT.from(Skills).where({ ID: { in: skillIDs } });
  }
  const skillMap = {};
  for (const s of skillEntities) skillMap[s.ID] = s;

  const workerSkills = workerSkillLinks.map(ws => {
    const skill = skillMap[ws.skill_ID];
    return {
      name: skill ? skill.name : 'Unknown',
      type: skill ? (skill.skillType || 'formal') : 'formal',
      proficiency: ws.proficiency || 3
    };
  });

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

  // 4. Create/update applications for top matches
  for (const match of matches.filter(m => m.score >= 40)) {
    const existing = await SELECT.one.from(Applications)
      .where({ job_ID: match.jobID, worker_ID: workerID });
    if (!existing) {
      await INSERT.into(Applications).entries({
        ID: cds.utils.uuid(),
        applicationsID: `app-${cds.utils.uuid().substring(0, 8)}`,
        status: 'matched',
        matchScore: match.score,
        job_ID: match.jobID,
        worker_ID: workerID
      });
    } else if (existing.matchScore !== match.score) {
      await UPDATE(Applications).set({ matchScore: match.score, status: 'matched' }).where({ ID: existing.ID });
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
