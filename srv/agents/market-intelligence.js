/**
 * Market Intelligence Agent
 * 
 * Analyzes available jobs against a worker's skill profile to determine
 * market demand, skill relevance, and opportunity fit.
 * 
 * AI Integration Boundary:
 *   - The `analyzeMarketFit` function is the LLM integration point.
 *   - Currently uses deterministic keyword overlap scoring.
 *   - To connect an LLM: replace `analyzeMarketFit` body with a prompt
 *     that asks the model to score job-skill alignment and market trends.
 *   - Input contract:  { workerSkills: string[], jobs: Job[] }
 *   - Output contract: { opportunities: ScoredOpportunity[], marketInsights: string[] }
 */

/**
 * AI Integration Point — analyzeMarketFit
 * 
 * @param {Array<{name: string, type: string, proficiency: number}>} workerSkills
 * @param {Array<{ID: string, title: string, description: string, requiredSkills: string, status: string, employerName: string}>} jobs
 * @returns {Promise<{opportunities: Array, marketInsights: string[]}>}
 */
async function analyzeMarketFit(workerSkills, jobs) {
  const workerSkillNames = workerSkills.map(s => s.name.toLowerCase());
  const opportunities = [];

  for (const job of jobs) {
    if (job.status !== 'open') continue;

    // Build searchable text from job
    const jobText = `${job.title} ${job.description || ''} ${job.requiredSkills || ''}`.toLowerCase();

    // Score: how many worker skills match the job text
    let matchCount = 0;
    const matchedSkills = [];
    const missingSkills = [];

    for (const ws of workerSkills) {
      const skillLower = ws.name.toLowerCase();
      // Check if skill name or related terms appear in job text
      const skillWords = skillLower.split(/\s+/);
      const matches = skillWords.some(word => word.length > 2 && jobText.includes(word));
      if (matches) {
        matchCount++;
        matchedSkills.push(ws.name);
      }
    }

    // Also check what the job requires that the worker doesn't have
    if (job.requiredSkills) {
      const requiredTokens = job.requiredSkills.split(/[,;|]+/).map(s => s.trim().toLowerCase());
      for (const req of requiredTokens) {
        if (req.length < 2) continue;
        const workerHas = workerSkillNames.some(ws => ws.includes(req) || req.includes(ws));
        if (!workerHas) {
          missingSkills.push(req);
        }
      }
    }

    const totalSkills = workerSkills.length || 1;
    const fitScore = Math.round((matchCount / totalSkills) * 100);
    // Boost score if job title words match any skill
    const titleWords = job.title.toLowerCase().split(/\s+/);
    const titleBoost = titleWords.some(tw => workerSkillNames.some(ws => ws.includes(tw))) ? 15 : 0;
    const finalScore = Math.min(100, fitScore + titleBoost);

    if (finalScore > 0) {
      opportunities.push({
        jobID: job.ID,
        jobTitle: job.title,
        employerName: job.employerName || 'Unknown',
        fitScore: finalScore,
        matchedSkills,
        missingSkills: missingSkills.slice(0, 5),
        demandSignal: finalScore >= 60 ? 'high' : finalScore >= 30 ? 'medium' : 'low'
      });
    }
  }

  // Sort by fit score descending
  opportunities.sort((a, b) => b.fitScore - a.fitScore);

  // Generate market insights from aggregate data
  const marketInsights = [];
  const openJobCount = jobs.filter(j => j.status === 'open').length;
  const highFitCount = opportunities.filter(o => o.fitScore >= 60).length;
  const topCategories = {};

  for (const opp of opportunities) {
    for (const skill of opp.matchedSkills) {
      topCategories[skill] = (topCategories[skill] || 0) + 1;
    }
  }

  marketInsights.push(`${openJobCount} open positions analyzed`);
  if (highFitCount > 0) {
    marketInsights.push(`${highFitCount} high-fit opportunities identified`);
  }

  const topSkill = Object.entries(topCategories).sort((a, b) => b[1] - a[1])[0];
  if (topSkill) {
    marketInsights.push(`Most in-demand skill: ${topSkill[0]} (matches ${topSkill[1]} jobs)`);
  }

  if (opportunities.length === 0) {
    marketInsights.push('No matching opportunities found — consider upskilling');
  }

  return { opportunities: opportunities.slice(0, 10), marketInsights };
}

/**
 * Main agent execution function.
 */
async function execute({ workerID, jobID, db }) {
  const { WorkerProfiles, WorkerSkills, Skills, Jobs, Employers } = db.entities('One_True_Friend_Win');

  // 1. Load worker's skills
  const workerSkillLinks = await SELECT.from(WorkerSkills)
    .where({ worker_ID: workerID });

  const skillIDs = workerSkillLinks.map(ws => ws.skill_ID);
  let skills = [];
  if (skillIDs.length > 0) {
    skills = await SELECT.from(Skills).where({ ID: { in: skillIDs } });
  }

  const workerSkills = workerSkillLinks.map(ws => {
    const skill = skills.find(s => s.ID === ws.skill_ID);
    return {
      name: skill ? skill.name : 'Unknown',
      type: skill ? (skill.skillType || 'formal') : 'formal',
      proficiency: ws.proficiency || 3
    };
  });

  if (workerSkills.length === 0) {
    return {
      status: 'completed',
      outputData: { opportunities: [], marketInsights: ['No skills on profile — run Skills Discovery first'] },
      resultSummary: 'No skills found on worker profile',
      confidence: 0,
      flags: 'no-skills-available',
      requiresHumanReview: false
    };
  }

  // 2. Load jobs (if specific job provided, focus on that; otherwise scan all open)
  let jobsQuery = SELECT.from(Jobs).columns('ID', 'jobsID', 'title', 'description', 'requiredSkills', 'status', 'employer_ID');
  if (jobID) {
    jobsQuery = jobsQuery.where({ ID: jobID });
  }
  const jobs = await jobsQuery;

  // Enrich with employer names
  const employerIDs = [...new Set(jobs.filter(j => j.employer_ID).map(j => j.employer_ID))];
  let employers = [];
  if (employerIDs.length > 0) {
    employers = await SELECT.from(Employers).where({ ID: { in: employerIDs } });
  }
  const employerMap = {};
  for (const emp of employers) employerMap[emp.ID] = emp.name;

  const enrichedJobs = jobs.map(j => ({
    ...j,
    employerName: employerMap[j.employer_ID] || 'Unknown'
  }));

  // 3. Analyze market fit (AI integration point)
  const { opportunities, marketInsights } = await analyzeMarketFit(workerSkills, enrichedJobs);

  // 4. Build result
  const avgFit = opportunities.length > 0
    ? Math.round(opportunities.reduce((s, o) => s + o.fitScore, 0) / opportunities.length)
    : 0;

  const flags = [];
  if (opportunities.length === 0) flags.push('no-matches');
  if (avgFit < 30) flags.push('low-market-fit');

  return {
    status: 'completed',
    outputData: { opportunities, marketInsights, workerSkillCount: workerSkills.length },
    resultSummary: `${opportunities.length} opportunities found, avg fit ${avgFit}%. ${marketInsights[0] || ''}`,
    confidence: avgFit,
    flags: flags.join(','),
    requiresHumanReview: false
  };
}

module.exports = { execute, analyzeMarketFit };
