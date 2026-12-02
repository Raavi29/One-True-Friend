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

// ─── Learning resource templates (deterministic fallback) ───────────
const LEARNING_TEMPLATES = {
  'Programming':     { provider: 'SAP Learning Hub', durationDays: 30, urlBase: 'https://learning.sap.com/courses/' },
  'Design':          { provider: 'Coursera', durationDays: 21, urlBase: 'https://coursera.org/learn/' },
  'Healthcare':      { provider: 'Red Cross Training', durationDays: 14, urlBase: 'https://redcross.org/training/' },
  'Logistics':       { provider: 'LinkedIn Learning', durationDays: 14, urlBase: 'https://linkedin.com/learning/' },
  'Marketing':       { provider: 'Google Digital Garage', durationDays: 21, urlBase: 'https://learndigital.withgoogle.com/' },
  'Data Analysis':   { provider: 'DataCamp', durationDays: 28, urlBase: 'https://datacamp.com/courses/' },
  'Project Management': { provider: 'PMI', durationDays: 35, urlBase: 'https://pmi.org/learning/' },
  'Soft Skills':     { provider: 'Udemy', durationDays: 7, urlBase: 'https://udemy.com/course/' },
  'Finance':         { provider: 'Khan Academy', durationDays: 21, urlBase: 'https://khanacademy.org/economics-finance/' },
  'Trades':          { provider: 'Local Training Center', durationDays: 14, urlBase: 'https://training.example.com/' },
  'Hospitality':     { provider: 'ServSafe', durationDays: 7, urlBase: 'https://servsafe.com/courses/' },
};

/**
 * AI Integration Point — generateLearningRecommendations
 * 
 * @param {Array<{skillName: string, category: string, severity: string}>} gaps
 * @param {Array<{name: string, provider: string, durationDays: number}>} existingPathways
 * @returns {Promise<Array<{skillName: string, pathwayName: string, provider: string, durationDays: number, url: string, priority: string}>>}
 */
async function generateLearningRecommendations(gaps, existingPathways) {
  const recommendations = [];
  const existingByName = {};
  for (const p of existingPathways) {
    existingByName[p.name.toLowerCase()] = p;
  }

  for (const gap of gaps) {
    // Check if an existing pathway already covers this gap
    const existingMatch = existingPathways.find(p =>
      p.name.toLowerCase().includes(gap.skillName.toLowerCase()) ||
      gap.skillName.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
    );

    if (existingMatch) {
      recommendations.push({
        skillName: gap.skillName,
        pathwayName: existingMatch.name,
        provider: existingMatch.provider || 'Existing Program',
        durationDays: existingMatch.durationDays || 14,
        url: existingMatch.url || '',
        priority: gap.severity,
        source: 'existing-pathway'
      });
    } else {
      // Generate from template
      const template = LEARNING_TEMPLATES[gap.category] || LEARNING_TEMPLATES['Soft Skills'];
      const slug = gap.skillName.toLowerCase().replace(/\s+/g, '-');
      recommendations.push({
        skillName: gap.skillName,
        pathwayName: `${gap.skillName} Fundamentals`,
        provider: template.provider,
        durationDays: template.durationDays,
        url: `${template.urlBase}${slug}`,
        priority: gap.severity,
        source: 'generated'
      });
    }
  }

  // Sort: high severity first
  const severityOrder = { high: 0, medium: 1, low: 2 };
  recommendations.sort((a, b) => (severityOrder[a.priority] || 2) - (severityOrder[b.priority] || 2));

  return recommendations;
}

/**
 * Identify skill gaps between worker skills and job requirements.
 */
function identifyGaps(workerSkillNames, jobRequiredSkills, allSkills) {
  const gaps = [];
  const workerLower = new Set(workerSkillNames.map(s => s.toLowerCase()));

  if (!jobRequiredSkills) return gaps;

  const requiredTokens = jobRequiredSkills.split(/[,;|]+/).map(s => s.trim()).filter(s => s.length > 1);

  for (const req of requiredTokens) {
    const reqLower = req.toLowerCase();
    // Check if worker has this skill (fuzzy match)
    const hasSkill = [...workerLower].some(ws => ws.includes(reqLower) || reqLower.includes(ws));
    if (!hasSkill) {
      // Try to find the skill in the catalog for category info
      const catalogSkill = allSkills.find(s => s.name.toLowerCase().includes(reqLower) || reqLower.includes(s.name.toLowerCase()));
      gaps.push({
        skillName: req,
        category: catalogSkill ? (catalogSkill.categoryName || 'General') : 'General',
        severity: 'medium' // default; could be enhanced with LLM
      });
    }
  }

  return gaps;
}

/**
 * Main agent execution function.
 */
async function execute({ workerID, jobID, db, marketIntelligenceOutput }) {
  const { WorkerSkills, Skills, SkillCategories, Jobs, SkillGaps, LearningPathways } = db.entities('One_True_Friend_Win');

  // 1. Load worker's current skills
  const workerSkillLinks = await SELECT.from(WorkerSkills).where({ worker_ID: workerID });
  const skillIDs = workerSkillLinks.map(ws => ws.skill_ID);
  let workerSkills = [];
  if (skillIDs.length > 0) {
    workerSkills = await SELECT.from(Skills).where({ ID: { in: skillIDs } });
  }
  const workerSkillNames = workerSkills.map(s => s.name);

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
    const jobGaps = identifyGaps(workerSkillNames, job.requiredSkills, allSkills);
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
        worker_ID: workerID
      });
    }
  }

  // 6. Load existing learning pathways
  const existingPathways = await SELECT.from(LearningPathways)
    .columns('ID', 'name', 'provider', 'durationDays', 'url');

  // 7. Generate recommendations (AI integration point)
  const recommendations = await generateLearningRecommendations(allGaps, existingPathways);

  // 8. Persist new learning pathways
  for (const rec of recommendations) {
    if (rec.source === 'generated') {
      // Find the corresponding skill gap
      const skillGap = await SELECT.one.from(SkillGaps)
        .where({ worker_ID: workerID, gapDescription: rec.skillName });
      if (skillGap) {
        const existing = await SELECT.one.from(LearningPathways)
          .where({ name: rec.pathwayName });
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
    requiresHumanReview: highGaps > 3
  };
}

module.exports = { execute, generateLearningRecommendations, identifyGaps };
