/**
 * Learning Pathway Agent
 * 
 * Identifies skill gaps between a worker's current skills and target job
 * requirements, then recommends learning pathways to close those gaps.
 * 
 * AI Integration Boundary:
 *   - The `generateLearningRecommendations` function is the LLM integration point.
 *   - Currently uses deterministic gap analysis + lookup from existing LearningPathways.
 *   - To connect an LLM: replace with a prompt asking for personalized learning plans.
 *   - Input contract:  { gaps: SkillGap[], existingPathways: LearningPathway[] }
 *   - Output contract: { recommendations: LearningRecommendation[] }
 */
const cds = require('@sap/cds');
const { matchRequirements, skillMeets, taxonomySkillsIn, SKILL_TAXONOMY } = require('./skill-taxonomy');
const { loadWorkerSkills } = require('./worker-skills');

// ─── Learning resource templates (deterministic fallback) ───────────
// Links open the provider's own search or catalogue page. The agent does not
// know individual courses, so it never makes up a course address. Durations
// are rough planning values.
const search = base => skillName => base + encodeURIComponent(skillName);
const COURSERA = { provider: 'Coursera', url: search('https://www.coursera.org/search?query=') };
const LINKEDIN = { provider: 'LinkedIn Learning', url: search('https://www.linkedin.com/learning/search?keywords=') };
const UDEMY = { provider: 'Udemy', url: search('https://www.udemy.com/courses/search/?q=') };
const RED_CROSS = { provider: 'Red Cross Training', url: () => 'https://www.redcross.org/take-a-class' };

const LEARNING_TEMPLATES = {
  'Programming':        { ...COURSERA, durationDays: 30 },
  'Design':             { ...COURSERA, durationDays: 21 },
  'Healthcare':         { ...RED_CROSS, durationDays: 14 },
  'Logistics':          { ...LINKEDIN, durationDays: 14 },
  'Marketing':          { ...COURSERA, durationDays: 21 },
  'Data Analysis':      { ...COURSERA, durationDays: 28 },
  'Project Management': { ...COURSERA, durationDays: 35 },
  'Finance':            { ...COURSERA, durationDays: 21 },
  'Soft Skills':        { ...LINKEDIN, durationDays: 7 },
};
const DEFAULT_TEMPLATE = { ...UDEMY, durationDays: 14 };

/**
 * AI Integration Point — generateLearningRecommendations
 * 
 * @param {Array<{skillName: string, category: string, severity: string}>} gaps
 * @param {Array<{name: string, provider: string, durationDays: number}>} existingPathways
 * @returns {Promise<Array<{skillName: string, pathwayName: string, provider: string, durationDays: number, url: string, priority: string}>>}
 */
async function generateLearningRecommendations(gaps, existingPathways) {
  const recommendations = [];

  for (const gap of gaps) {
    // Reuse a pathway that is already in the catalogue for this skill
    const existing = existingPathways.find(p => skillMeets(p.name.replace(/ Fundamentals$/, ''), gap.skillName) === 1);
    const template = LEARNING_TEMPLATES[gap.category] || DEFAULT_TEMPLATE;

    recommendations.push({
      skillName: gap.skillName,
      pathwayName: existing?.name || `${gap.skillName} Fundamentals`,
      provider: existing?.provider || template.provider,
      durationDays: existing?.durationDays || template.durationDays,
      url: existing?.url || template.url(gap.skillName),
      priority: gap.severity,
      source: existing ? 'existing-pathway' : 'generated'
    });
  }

  // Sort: high severity first
  const severityOrder = { high: 0, medium: 1, low: 2 };
  recommendations.sort((a, b) => (severityOrder[a.priority] ?? 2) - (severityOrder[b.priority] ?? 2));

  return recommendations;
}

/**
 * Identify the job requirements that none of the worker's skills cover.
 */
function identifyGaps(workerSkills, job, allSkills) {
  return matchRequirements(workerSkills, job).filter(r => !r.skill).map(({ requirement }) => {
    const catalogSkill = allSkills.find(s => skillMeets(s.name, requirement) === 1);
    const taxonomyName = taxonomySkillsIn(requirement)[0];
    return {
      skillName: requirement,
      skillID: catalogSkill?.ID || null,
      category: catalogSkill?.categoryName
        || SKILL_TAXONOMY.find(entry => entry.name === taxonomyName)?.category
        || 'General',
      severity: 'medium' // default; raised below when it blocks a good match
    };
  });
}

/**
 * Main agent execution function.
 */
async function execute({ workerID, jobID, db, marketIntelligenceOutput }) {
  const { Skills, SkillCategories, Jobs, SkillGaps, LearningPathways } = db.entities('One_True_Friend_Win');

  // 1. Load worker's current skills
  const workerSkills = await loadWorkerSkills(workerID, db);

  // 2. Determine target jobs (from market intelligence output or direct jobID)
  let targetJobs = [];
  if (jobID) {
    const job = await SELECT.one.from(Jobs).where({ ID: jobID });
    if (job) targetJobs = [job];
  } else if (marketIntelligenceOutput && marketIntelligenceOutput.opportunities) {
    // Use top 3 opportunities from market intelligence
    const topOppIDs = marketIntelligenceOutput.opportunities
      .slice(0, 3)
      .map(o => o.jobID)
      .filter(Boolean);
    if (topOppIDs.length > 0) {
      targetJobs = await SELECT.from(Jobs).where({ ID: { in: topOppIDs } });
    }
  }

  // 3. Load all skills for category lookup
  const allSkills = await SELECT.from(Skills)
    .columns('ID', 'name', 'skillType', 'category_ID');
  const allCategories = await SELECT.from(SkillCategories);
  const catMap = {};
  for (const c of allCategories) catMap[c.ID] = c.name;
  for (const s of allSkills) s.categoryName = catMap[s.category_ID] || 'General';

  // 4. Identify gaps across target jobs
  const allGaps = [];
  const seenGaps = new Set();
  for (const job of targetJobs) {
    const jobGaps = identifyGaps(workerSkills, job, allSkills);
    for (const gap of jobGaps) {
      if (!seenGaps.has(gap.skillName.toLowerCase())) {
        seenGaps.add(gap.skillName.toLowerCase());
        // Mark high severity if gap appears in a high-fit job
        if (marketIntelligenceOutput && marketIntelligenceOutput.opportunities) {
          const opp = marketIntelligenceOutput.opportunities.find(o => o.jobID === job.ID);
          if (opp && opp.fitScore >= 60) gap.severity = 'high';
        }
        allGaps.push(gap);
      }
    }
  }

  // 5. Persist skill gaps
  for (const gap of allGaps) {
    const existing = await SELECT.one.from(SkillGaps)
      .where({ worker_ID: workerID, gapDescription: gap.skillName });
    if (!existing) {
      await INSERT.into(SkillGaps).entries({
        ID: cds.utils.uuid(),
        skillGapsID: `gap-${cds.utils.uuid().substring(0, 8)}`,
        gapDescription: gap.skillName,
        severity: gap.severity,
        worker_ID: workerID,
        skill_ID: gap.skillID
      });
    } else if (existing.severity !== gap.severity) {
      await UPDATE(SkillGaps).set({ severity: gap.severity }).where({ ID: existing.ID });
    }
  }

  // 6. Load existing learning pathways
  const existingPathways = await SELECT.from(LearningPathways)
    .columns('ID', 'name', 'provider', 'durationDays', 'url');

  // 7. Generate recommendations (AI integration point)
  const recommendations = await generateLearningRecommendations(allGaps, existingPathways);

  // 8. Persist one pathway per skill gap, so each worker sees their own
  for (const rec of recommendations) {
    const skillGap = await SELECT.one.from(SkillGaps)
      .where({ worker_ID: workerID, gapDescription: rec.skillName });
    const existing = await SELECT.one.from(LearningPathways)
      .where({ name: rec.pathwayName, skillGap_ID: skillGap.ID });
    if (!existing) {
      await INSERT.into(LearningPathways).entries({
        ID: cds.utils.uuid(),
        learningPathwaysID: `lp-${cds.utils.uuid().substring(0, 8)}`,
        name: rec.pathwayName,
        provider: rec.provider,
        durationDays: rec.durationDays,
        url: rec.url,
        skillGap_ID: skillGap.ID
      });
    }
  }

  // 9. Build result
  const highGaps = allGaps.filter(g => g.severity === 'high').length;
  const totalDays = recommendations.reduce((s, r) => s + (r.durationDays || 0), 0);

  const flags = [];
  if (allGaps.length === 0) flags.push('no-gaps-identified');
  if (targetJobs.length === 0) flags.push('no-target-jobs');
  if (highGaps > 3) flags.push('many-critical-gaps');

  return {
    status: 'completed',
    outputData: {
      gaps: allGaps,
      recommendations,
      targetJobCount: targetJobs.length,
      estimatedLearningDays: totalDays
    },
    resultSummary: `${allGaps.length} skill gaps found (${highGaps} high), ${recommendations.length} pathways recommended (~${totalDays} days)`,
    confidence: allGaps.length > 0 ? 70 : 50,
    flags: flags.join(','),
    requiresHumanReview: highGaps > 3,
    humanReviewNote: highGaps > 3 ? `${highGaps} critical skill gaps. Check that the target job is realistic.` : ''
  };
}

module.exports = { execute, generateLearningRecommendations, identifyGaps };
