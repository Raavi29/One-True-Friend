/**
 * Skills Discovery Agent
 * 
 * The deepest functional agent in the orchestration pipeline.
 * Accepts non-traditional worker information (narrative text, informal experience)
 * and produces structured skills including transferable and informal skills.
 * 
 * AI Integration Boundary:
 *   - The `extractSkillsFromNarrative` function is the LLM integration point.
 *   - Currently implements deterministic keyword/pattern matching.
 *   - To connect an LLM: replace the body of `extractSkillsFromNarrative`
 *     with a call to SAP AI Core / GenAI Hub / any LLM endpoint.
 *   - Input contract:  { narrative: string, existingSkills: string[] }
 *   - Output contract: { skills: DiscoveredSkill[] }
 */
const cds = require('@sap/cds');

// ─── Skill taxonomy used for deterministic matching ─────────────────
const SKILL_TAXONOMY = [
  // Formal / technical
  { pattern: /javascript|js|node|typescript|react|angular|vue/i, name: 'JavaScript', category: 'Programming', type: 'formal' },
  { pattern: /python|django|flask|pandas|numpy/i, name: 'Python', category: 'Programming', type: 'formal' },
  { pattern: /java\b|spring|hibernate/i, name: 'Java', category: 'Programming', type: 'formal' },
  { pattern: /sql|database|postgres|mysql|hana/i, name: 'Database Management', category: 'Programming', type: 'formal' },
  { pattern: /html|css|web\s*design|frontend/i, name: 'Web Development', category: 'Programming', type: 'formal' },
  { pattern: /photoshop|illustrator|figma|sketch|design/i, name: 'Graphic Design', category: 'Design', type: 'formal' },
  { pattern: /video\s*edit|premiere|final\s*cut|davinci/i, name: 'Video Editing', category: 'Design', type: 'formal' },
  { pattern: /cpr|first\s*aid|medical|nursing|health\s*care/i, name: 'Healthcare Skills', category: 'Healthcare', type: 'formal' },
  { pattern: /supply\s*chain|logistics|warehouse|inventory|shipping/i, name: 'Supply Chain Management', category: 'Logistics', type: 'formal' },
  { pattern: /seo|marketing|social\s*media|content\s*creat|advertis/i, name: 'Digital Marketing', category: 'Marketing', type: 'formal' },
  { pattern: /data\s*analy|statistics|excel|spreadsheet|tableau|power\s*bi/i, name: 'Data Analysis', category: 'Data Analysis', type: 'formal' },
  { pattern: /project\s*manag|agile|scrum|kanban|jira/i, name: 'Project Management', category: 'Project Management', type: 'formal' },
  { pattern: /accounting|bookkeep|financ|budget/i, name: 'Financial Management', category: 'Finance', type: 'formal' },
  { pattern: /machine\s*learn|ai\b|artificial\s*intellig|deep\s*learn/i, name: 'Machine Learning', category: 'Data Analysis', type: 'formal' },
  { pattern: /cloud|aws|azure|gcp|devops|docker|kubernetes/i, name: 'Cloud Computing', category: 'Programming', type: 'formal' },
  { pattern: /sap\b|abap|fiori|s\/4|hana/i, name: 'SAP Technologies', category: 'Programming', type: 'formal' },

  // Transferable skills (extracted from non-traditional experience)
  { pattern: /coach|mentor|train|teach|tutor|instruct/i, name: 'Training & Mentoring', category: 'Soft Skills', type: 'transferable' },
  { pattern: /lead|manag|supervis|coordinat|direct|organiz/i, name: 'Team Leadership', category: 'Soft Skills', type: 'transferable' },
  { pattern: /communicat|present|public\s*speak|negotiat|persuad/i, name: 'Communication', category: 'Soft Skills', type: 'transferable' },
  { pattern: /problem\s*solv|troubleshoot|debug|diagnos|analyz/i, name: 'Problem Solving', category: 'Soft Skills', type: 'transferable' },
  { pattern: /customer\s*serv|client|hospitality|retail|sales/i, name: 'Customer Service', category: 'Soft Skills', type: 'transferable' },
  { pattern: /time\s*manag|deadline|prioriti|multitask|schedul/i, name: 'Time Management', category: 'Soft Skills', type: 'transferable' },
  { pattern: /team\s*work|collaborat|cross.?functional|partner/i, name: 'Teamwork', category: 'Soft Skills', type: 'transferable' },
  { pattern: /adapt|flexib|resilien|change\s*manag/i, name: 'Adaptability', category: 'Soft Skills', type: 'transferable' },
  { pattern: /creat|innovat|ideation|brainstorm|design\s*think/i, name: 'Creative Thinking', category: 'Soft Skills', type: 'transferable' },
  { pattern: /conflict\s*resolut|mediat|diplomat/i, name: 'Conflict Resolution', category: 'Soft Skills', type: 'transferable' },

  // Informal skills (community, volunteer, life experience)
  { pattern: /volunteer|community|nonprofit|charity|civic/i, name: 'Community Engagement', category: 'Soft Skills', type: 'informal' },
  { pattern: /caregiv|childcare|elder\s*care|family|parenting/i, name: 'Caregiving', category: 'Healthcare', type: 'informal' },
  { pattern: /bilingual|multilingual|translat|interpret|language/i, name: 'Multilingual Communication', category: 'Soft Skills', type: 'informal' },
  { pattern: /craft|handmade|artisan|sewing|woodwork|repair/i, name: 'Craftsmanship', category: 'Trades', type: 'informal' },
  { pattern: /cook|bak|food\s*prep|culinary|kitchen/i, name: 'Culinary Skills', category: 'Hospitality', type: 'informal' },
  { pattern: /driv|transport|delivery|ride/i, name: 'Transportation', category: 'Logistics', type: 'informal' },
  { pattern: /garden|farm|agricultur|harvest|landscap/i, name: 'Agriculture & Gardening', category: 'Trades', type: 'informal' },
  { pattern: /event\s*plan|party|wedding|festival|organiz.*event/i, name: 'Event Planning', category: 'Soft Skills', type: 'informal' },
];

/**
 * AI Integration Point — extractSkillsFromNarrative
 * 
 * Replace this function body with an LLM call when AI is available.
 * 
 * @param {string} narrative - Free-text worker background
 * @param {string[]} existingSkillNames - Already-known skill names to avoid duplicates
 * @returns {Promise<Array<{name: string, category: string, type: string, confidence: number, evidence: string}>>}
 */
async function extractSkillsFromNarrative(narrative, existingSkillNames) {
  if (!narrative || narrative.trim().length === 0) {
    return [];
  }

  const existingLower = new Set(existingSkillNames.map(s => s.toLowerCase()));
  const discovered = [];
  const seen = new Set();

  for (const entry of SKILL_TAXONOMY) {
    if (entry.pattern.test(narrative) && !existingLower.has(entry.name.toLowerCase()) && !seen.has(entry.name)) {
      seen.add(entry.name);

      // Extract the matching context for evidence
      const match = narrative.match(entry.pattern);
      const matchIndex = match ? match.index : 0;
      const contextStart = Math.max(0, matchIndex - 40);
      const contextEnd = Math.min(narrative.length, matchIndex + match[0].length + 40);
      const evidenceSnippet = narrative.substring(contextStart, contextEnd).trim();

      // Confidence: based on how specific the match is and how much context surrounds it
      let confidence = 60; // base confidence for keyword match
      // Boost if multiple related terms appear
      const relatedMatches = narrative.match(new RegExp(entry.pattern, 'gi'));
      if (relatedMatches && relatedMatches.length > 1) confidence += 10;
      if (relatedMatches && relatedMatches.length > 2) confidence += 10;
      // Transferable and informal get slightly lower base confidence
      if (entry.type === 'transferable') confidence -= 5;
      if (entry.type === 'informal') confidence -= 10;
      confidence = Math.min(95, Math.max(30, confidence));

      discovered.push({
        name: entry.name,
        category: entry.category,
        type: entry.type,
        confidence,
        evidence: `"...${evidenceSnippet}..."`
      });
    }
  }

  // Sort by confidence descending
  discovered.sort((a, b) => b.confidence - a.confidence);
  return discovered;
}

/**
 * Analyze existing worker skills to infer transferable skills.
 * E.g., if a worker has "JavaScript" and "Python", infer "Problem Solving".
 */
function inferTransferableSkills(existingSkillNames) {
  const inferred = [];
  const namesLower = existingSkillNames.map(s => s.toLowerCase());

  // Multiple programming skills → Problem Solving
  const progSkills = namesLower.filter(s =>
    /javascript|python|java|sql|web|cloud|sap/.test(s)
  );
  if (progSkills.length >= 2 && !namesLower.includes('problem solving')) {
    inferred.push({
      name: 'Problem Solving',
      category: 'Soft Skills',
      type: 'transferable',
      confidence: 70,
      evidence: `Inferred from ${progSkills.length} technical skills: ${progSkills.join(', ')}`
    });
  }

  // Management + any other skill → Communication
  if (namesLower.some(s => /lead|manag|project/.test(s)) && !namesLower.includes('communication')) {
    inferred.push({
      name: 'Communication',
      category: 'Soft Skills',
      type: 'transferable',
      confidence: 65,
      evidence: 'Inferred from leadership/management experience'
    });
  }

  // Customer-facing + technical → Adaptability
  const hasCustomer = namesLower.some(s => /customer|sales|retail|hospitality/.test(s));
  const hasTechnical = namesLower.some(s => /programming|javascript|python|data|cloud/.test(s));
  if (hasCustomer && hasTechnical && !namesLower.includes('adaptability')) {
    inferred.push({
      name: 'Adaptability',
      category: 'Soft Skills',
      type: 'transferable',
      confidence: 60,
      evidence: 'Inferred from cross-domain experience (customer-facing + technical)'
    });
  }

  return inferred;
}

/**
 * Main agent execution function.
 * 
 * @param {object} params
 * @param {string} params.workerID - Worker profile ID
 * @param {object} params.db - CDS database connection
 * @returns {Promise<{status: string, outputData: object, resultSummary: string, confidence: number, flags: string, requiresHumanReview: boolean}>}
 */
async function execute({ workerID, db }) {
  const { WorkerProfiles, WorkerSkills, Skills, SkillCategories } = db.entities('One_True_Friend_Win');

  // 1. Load worker profile with existing skills
  const worker = await SELECT.one.from(WorkerProfiles)
    .where({ ID: workerID })
    .columns('ID', 'workerProfilesID', 'backgroundNarrative', 'status');

  if (!worker) {
    return {
      status: 'failed',
      outputData: { error: 'Worker profile not found' },
      resultSummary: `Worker ${workerID} not found`,
      confidence: 0,
      flags: 'worker-not-found',
      requiresHumanReview: false
    };
  }

  // 2. Load existing skills for this worker
  const existingWorkerSkills = await SELECT.from(WorkerSkills)
    .where({ worker_ID: workerID })
    .columns('skill_ID', 'proficiency', 'source');

  const existingSkillIDs = existingWorkerSkills.map(ws => ws.skill_ID);
  let existingSkills = [];
  if (existingSkillIDs.length > 0) {
    existingSkills = await SELECT.from(Skills).where({ ID: { in: existingSkillIDs } });
  }
  const existingSkillNames = existingSkills.map(s => s.name);

  // 3. Extract skills from narrative (AI integration point)
  const narrativeSkills = await extractSkillsFromNarrative(
    worker.backgroundNarrative || '',
    existingSkillNames
  );

  // 4. Infer transferable skills from existing skill combinations
  const allKnownNames = [...existingSkillNames, ...narrativeSkills.map(s => s.name)];
  const inferredSkills = inferTransferableSkills(allKnownNames);

  // 5. Combine all discovered skills
  const allDiscovered = [...narrativeSkills, ...inferredSkills];

  // 6. Persist discovered skills to the database
  const allCategories = await SELECT.from(SkillCategories);
  const categoryMap = {};
  for (const cat of allCategories) {
    categoryMap[cat.name.toLowerCase()] = cat.ID;
  }

  const persistedSkills = [];
  for (const disc of allDiscovered) {
    // Find or create category
    let catID = categoryMap[disc.category.toLowerCase()];
    if (!catID) {
      const newCatID = cds.utils.uuid();
      await INSERT.into(SkillCategories).entries({
        ID: newCatID,
        skillCategoriesID: `cat-${disc.category.toLowerCase().replace(/\s+/g, '-')}`,
        name: disc.category
      });
      catID = newCatID;
      categoryMap[disc.category.toLowerCase()] = newCatID;
    }

    // Find or create skill
    let skill = await SELECT.one.from(Skills).where({ name: disc.name });
    if (!skill) {
      const newSkillID = cds.utils.uuid();
      await INSERT.into(Skills).entries({
        ID: newSkillID,
        skillsID: `skill-${disc.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: disc.name,
        skillType: disc.type,
        category_ID: catID
      });
      skill = { ID: newSkillID, name: disc.name };
    }

    // Check if worker already has this skill link
    const existingLink = await SELECT.one.from(WorkerSkills)
      .where({ worker_ID: workerID, skill_ID: skill.ID });

    if (!existingLink) {
      const wsID = cds.utils.uuid();
      await INSERT.into(WorkerSkills).entries({
        ID: wsID,
        worker_ID: workerID,
        skill_ID: skill.ID,
        proficiency: Math.round(disc.confidence / 20), // map 0-100 to 1-5
        source: 'agent-discovered'
      });
    }

    persistedSkills.push({
      name: disc.name,
      type: disc.type,
      category: disc.category,
      confidence: disc.confidence,
      evidence: disc.evidence
    });
  }

  // 7. Build result
  const formalCount = persistedSkills.filter(s => s.type === 'formal').length;
  const transferableCount = persistedSkills.filter(s => s.type === 'transferable').length;
  const informalCount = persistedSkills.filter(s => s.type === 'informal').length;
  const totalExisting = existingSkillNames.length;
  const totalNew = persistedSkills.length;

  const avgConfidence = totalNew > 0
    ? Math.round(persistedSkills.reduce((sum, s) => sum + s.confidence, 0) / totalNew)
    : 0;

  const flags = [];
  if (totalNew === 0 && (!worker.backgroundNarrative || worker.backgroundNarrative.trim().length === 0)) {
    flags.push('no-narrative-provided');
  }
  if (totalNew === 0) flags.push('no-new-skills-found');
  if (informalCount > formalCount) flags.push('predominantly-informal');
  if (avgConfidence < 50) flags.push('low-confidence');
  const needsReview = flags.includes('low-confidence') || flags.includes('predominantly-informal');

  return {
    status: 'completed',
    outputData: {
      existingSkillCount: totalExisting,
      discoveredSkills: persistedSkills,
      summary: {
        formal: formalCount,
        transferable: transferableCount,
        informal: informalCount,
        total: totalNew
      }
    },
    resultSummary: `Discovered ${totalNew} skills (${formalCount} formal, ${transferableCount} transferable, ${informalCount} informal) from ${totalExisting} existing`,
    confidence: avgConfidence,
    flags: flags.join(','),
    requiresHumanReview: needsReview
  };
}

module.exports = { execute, extractSkillsFromNarrative, inferTransferableSkills };
