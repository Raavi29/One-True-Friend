/**
 * Market Intelligence Agent
 * 
 * Analyzes available jobs against a worker's skill profile to determine
 * market demand, skill relevance, and opportunity fit.
 * 
 * AI Integration Boundary:
 *   - The `analyzeMarketFit` function is the LLM integration point.
 *   - Currently scores the share of a job's requirements the worker already meets.
 *   - To connect an LLM: replace `analyzeMarketFit` body with a prompt
 *     that asks the model to score job-skill alignment and market trends.
 *   - Input contract:  { workerSkills: string[], jobs: Job[] }
 *   - Output contract: { opportunities: ScoredOpportunity[], marketInsights: string[] }
 */
const { matchRequirements } = require('./skill-taxonomy');
const { loadWorkerSkills } = require('./worker-skills');

/**
 * AI Integration Point — analyzeMarketFit
 * 
 * @param {Array<{name: string, type: string, proficiency: number}>} workerSkills
 * @param {Array<{ID: string, title: string, description: string, requiredSkills: string, status: string, employerName: string}>} jobs
 * @returns {Promise<{opportunities: Array, marketInsights: string[]}>}
 */
async function analyzeMarketFit(workerSkills, jobs) {
  const opportunities = [];

  for (const job of jobs) {
    if (job.status !== 'open') continue;

    // Fit = share of what the job asks for that the worker can already do.
    // Extra skills never lower it.
    const requirements = matchRequirements(workerSkills, job);
    const met = requirements.filter(r => r.skill);
    if (met.length === 0) continue;

    const fitScore = Math.round(met.reduce((sum, r) => sum + r.strength, 0) / requirements.length * 100);
    opportunities.push({
      jobID: job.ID,
      jobTitle: job.title,
      employerName: job.employerName || 'Unknown',
      fitScore,
      matchedSkills: [...new Set(met.map(r => r.skill.name))],
      missingSkills: requirements.filter(r => !r.skill).map(r => r.requirement),
      demandSignal: fitScore >= 60 ? 'high' : fitScore >= 30 ? 'medium' : 'low'
    });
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
  const { Jobs, Employers } = db.entities('One_True_Friend_Win');

  // 1. Load worker's skills
  const workerSkills = await loadWorkerSkills(workerID, db);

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
